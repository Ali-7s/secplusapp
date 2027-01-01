import {
  ChangeDetectionStrategy, Component, DestroyRef, ElementRef, HostListener, computed, effect, inject, input, output, signal, untracked,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { CardKind, ProgressService, cardKey } from '../../services/progress.service';
import { Coverage, buildRubric, highlight, rate } from '../../utils/key-points';
import { StudyCard } from '../../utils/study-card';
import { ContentService } from '../../services/content.service';
import { CardRecord, mixupWaiting, studyPrefs } from '../../utils/progress';
import { cardTime, formatMinutes, minutesPerDay } from '../../utils/budget';
import { RouterLink } from '@angular/router';
import {
  LEECH_LAPSES, RETENTION_CHOICES, Rating, SrsCard, clampRetention, formatDelay, isLeech, nextCard, previewIntervals, recallNow,
} from '../../utils/srs';
import { AnswerCheck, Verdict, expansionWords, meaningsCheck } from '../../utils/typed-answer';
import { CardLessonComponent } from '../card-lesson/card-lesson.component';
import { coverIsOn } from '../cover/cover.component';

const RATINGS: ReadonlyArray<{ id: Rating; label: string; key: string }> = [
  { id: 'again', label: 'Again', key: '1' },
  { id: 'hard', label: 'Hard', key: '2' },
  { id: 'good', label: 'Good', key: '3' },
  { id: 'easy', label: 'Easy', key: '4' },
];

const DAY = 24 * 60 * 60 * 1000;

/** What you typed for the card on screen (and which key points you ticked), kept so a refresh does not lose it. */
interface TypedDraft { id: string; text: string; checked: boolean; countedRight?: boolean; ticks?: number[] }

/** Which ratings each checklist result allows: a key term explained badly cannot be rated Good. */
const ALLOWED: Record<Coverage, ReadonlySet<Rating>> = {
  missed: new Set(['again']),
  partly: new Set(['again', 'hard']),
  nailed: new Set(['again', 'hard', 'good', 'easy']),
};
const ALL_RATINGS: ReadonlySet<Rating> = ALLOWED.nailed;

const PROMPTS = { acr: 'What does it stand for?', term: 'What does it mean? Put it in your own words.', ref: 'Type your answer.' };

/**
 * Review mode: a spaced repetition session over the deck the page is showing. Each card shows its name, you recall
 * the answer, reveal it, and rate how it went. The rating decides when the card comes back (see utils/srs.ts), so
 * a session only holds cards that are due plus a daily allowance of new ones, and it ends when nothing is due.
 *
 * With "type answers" on (the default) you type your answer before the card turns over. An acronym is marked
 * against its expansion and most Reference cards against their own check; a wrong answer can only be rated Again.
 * A Key Terms answer is an explanation, which no word check can mark, so its key points are
 * shown as a checklist: you tick what your answer covered, and the share ticked limits the ratings (see ALLOWED).
 *
 * Keys: Enter checks a typed answer (Space or Enter shows the answer when typing is off), then 1 to 4 rate it
 * (Space is Good, or Again after a wrong answer), and Ctrl+Z undoes.
 */
@Component({
  selector: 'app-review',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, RouterLink, CardLessonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './review.component.html',
  styleUrl: './review.component.scss',
})
export class ReviewComponent {
  /** The cards on offer, already narrowed by the page's search and category filters. */
  readonly cards = input.required<StudyCard[]>();
  readonly kind = input.required<CardKind>();
  /** The glossary deck on show, whose cards link to the lesson part that explains them; null for Reference cards. */
  readonly glossaryKind = computed(() => { const k = this.kind(); return k === 'ref' ? null : k; });
  /** Each rated card, and each rating taken back, for a page whose cards are also tracked somewhere else. */
  readonly answered = output<{ id: string; rating: Rating }>();
  readonly undone = output<string>();

  readonly progress = inject(ProgressService);
  private readonly content = inject(ContentService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly cardEl = viewChild<ElementRef<HTMLElement>>('card');
  private readonly answerEl = viewChild<ElementRef<HTMLInputElement>>('answerInput');

  readonly ratings = RATINGS;
  /** The card whose answer is showing; any other card starts face down. */
  private readonly revealedId = signal<string | null>(null);
  readonly reviewedThisSession = signal(0);
  readonly showSettings = signal(false);
  /** The clock the queue is worked out against; it moves on after each answer and every 30 seconds. */
  private readonly now = signal(Date.now());
  private lastAnswer: { name: string; card: CardRecord | undefined; draft: TypedDraft | null } | null = null;
  readonly canUndo = signal(false);

  constructor() {
    const timer = setInterval(() => this.now.set(Date.now()), 30_000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
    // A new card on screen: bring back what was typed for it before a refresh, or start with an empty box.
    effect(() => {
      const id = this.card()?.id;
      untracked(() => this.restoreDraft(id));
    });
    // Key Terms are explanations, marked against their key points.
    const destroyRef = inject(DestroyRef);
    effect(() => {
      if (this.kind() !== 'term' || this.pointsRequested) return;
      this.pointsRequested = true;
      untracked(() => this.content.getKeyPoints().pipe(takeUntilDestroyed(destroyRef)).subscribe(p => this.points.set(p)));
    });
  }

  // ── Typing the answer ─────────────────────────────────────────────────

  readonly typing = computed(() => this.progress.data().review.typeAnswers !== false);
  readonly typed = signal('');
  /** Set once the typed answer is checked: the card turns over and shows how it went. */
  readonly checked = signal(false);
  private readonly countedRight = signal(false);

  readonly prompt = computed(() => this.card()?.prompt ?? PROMPTS[this.kind()]);

  /** Every word of the deck's expansions, so the check knows a typed word that is a different real word. */
  private readonly knownWords = computed(() => expansionWords(this.cards().flatMap(c => [c.expansion ?? '', ...(c.alsoAccepts ?? [])])));

  /** How the current card marks a typed answer, or null when you compare it yourself. */
  private readonly check = computed<AnswerCheck | null>(() => {
    const c = this.card();
    if (!c) return null;
    if (c.check) return c.check;
    return this.kind() === 'acr' && c.expansion ? meaningsCheck(c.expansion, c.alsoAccepts ?? [], this.knownWords()) : null;
  });

  /** The mark for the typed answer: null before checking, or for a card you compare yourself. */
  readonly verdict = computed<Verdict | null>(() => {
    if (!this.typing() || !this.checked()) return null;
    if (!this.typed().trim()) return { right: false, note: 'No answer given.' };
    const check = this.check();
    if (!check) return null;
    if (this.countedRight()) return { right: true, note: 'You counted this as right.' };
    return check(this.typed());
  });
  readonly selfCompare = computed(() => this.typing() && this.checked() && !this.verdict());
  /** After a wrong answer only Again is allowed, so a miss always comes back soon. */
  readonly onlyAgain = computed(() => this.verdict()?.right === false);

  // ── Marking an explanation (Key Terms) ──────────────────────────────────

  private pointsRequested = false;
  /** Key points by term, or null until they have loaded. */
  private readonly points = signal<Record<string, string[]> | null>(null);
  /** Which checklist items are ticked, by position. */
  readonly ticks = signal<number[]>([]);
  /** A Key Terms card whose answer is showing and was not left blank: it is marked by ticking its key points. */
  readonly checklistActive = computed(() => this.kind() === 'term' && this.revealed() && !this.onlyAgain());
  readonly pointsReady = computed(() => this.points() !== null);
  readonly rubric = computed(() => {
    const card = this.card();
    const points = this.points();
    return card && points ? buildRubric(card, points[card.id]) : [];
  });
  /** The checklist with the words you also typed marked. */
  readonly checklist = computed(() => this.rubric().map(item => highlight(item.text, this.typed())));
  readonly coverage = computed<Coverage>(() => rate(this.ticks().length, this.rubric().length));
  readonly allowed = computed<ReadonlySet<Rating>>(() => {
    if (this.onlyAgain()) return ALLOWED.missed;
    return this.checklistActive() ? ALLOWED[this.coverage()] : ALL_RATINGS;
  });
  /** What Space picks: Good when allowed, else the best rating that is. */
  private readonly spaceRating = computed<Rating>(() => (['good', 'hard', 'again'] as Rating[]).find(r => this.allowed().has(r))!);

  toggleTick(i: number) {
    this.ticks.update(t => (t.includes(i) ? t.filter(x => x !== i) : [...t, i].sort((a, b) => a - b)));
    this.saveDraft();
  }

  private draftKey() { return `sp-review-typed-${this.kind()}`; }

  private saveDraft() {
    const id = this.card()?.id;
    try {
      if (!id || (!this.typed() && !this.checked())) localStorage.removeItem(this.draftKey());
      else {
        const draft: TypedDraft = { id, text: this.typed(), checked: this.checked(), countedRight: this.countedRight() };
        if (this.ticks().length) draft.ticks = this.ticks();
        localStorage.setItem(this.draftKey(), JSON.stringify(draft));
      }
    } catch { /* storage unavailable */ }
  }

  private readDraft(): TypedDraft | null {
    try {
      const d = JSON.parse(localStorage.getItem(this.draftKey()) ?? 'null') as TypedDraft | null;
      return d && typeof d.id === 'string' && typeof d.text === 'string' ? d : null;
    } catch {
      return null;
    }
  }

  private restoreDraft(id: string | undefined, draft = this.readDraft()) {
    const mine = id && draft?.id === id ? draft : null;
    this.typed.set(mine?.text ?? '');
    this.checked.set(!!mine?.checked);
    this.countedRight.set(!!mine?.countedRight);
    this.ticks.set(Array.isArray(mine?.ticks) ? mine.ticks.filter(n => Number.isInteger(n)) : []);
    if (mine?.checked) { this.revealedId.set(id!); this.bringRatingsIntoView(); }
    else if (this.typing()) queueMicrotask(() => this.answerEl()?.nativeElement.focus({ preventScroll: true }));
  }

  setTyped(event: Event) {
    this.typed.set((event.target as HTMLInputElement).value);
    this.saveDraft();
  }

  /** Checks the typed answer and turns the card over. An empty box counts as not knowing it. */
  submit(giveUp = false) {
    if (!this.card() || this.checked()) return;
    if (giveUp) this.typed.set('');
    this.checked.set(true);
    this.saveDraft();
    this.reveal();
    this.focusCard();
  }

  /** For an answer the check got wrong (a synonym it does not know): you vouch for it and may rate it normally. */
  countAsRight() {
    this.countedRight.set(true);
    this.saveDraft();
  }

  setTypeAnswers(event: Event) {
    this.progress.setTypeAnswers((event.target as HTMLInputElement).checked);
  }

  readonly noun = computed(() => ({ acr: 'acronym', term: 'term', ref: 'card' })[this.kind()]);

  /** This deck's study records, by card id. */
  private readonly records = computed(() => {
    const all = this.progress.data().cards;
    const out: Record<string, SrsCard> = {};
    for (const c of this.cards()) {
      const r = all[cardKey(this.kind(), c.id)];
      if (r) out[c.id] = r;
    }
    return out;
  });

  readonly newLeft = computed(() => {
    this.progress.data();
    this.now();
    return Math.max(0, this.progress.newAllowedNow(this.kind()));
  });
  /** With minutes a day set: today's card time against them (see budget.ts). */
  readonly cardTime = computed(() => cardTime(this.progress.data(), this.now()));
  /** Today's card time is used: the cards still due are the least likely to be forgotten, so they can wait. */
  readonly timeUsed = computed(() => !!this.cardTime()?.spent);
  /** New cards held back because the exam is less than two weeks away. */
  readonly newHeldByExam = computed(() => {
    this.progress.data();
    return this.unseenCount() > 0 && this.progress.newCardsPaused(this.now());
  });
  /** New cards held back by the day's card time rather than by the daily limit. */
  readonly newHeldByTime = computed(() => {
    this.progress.data();
    return this.unseenCount() > 0 && !this.newHeldByExam() && this.newLeft() === 0 && this.progress.newLeftToday(this.kind()) > 0;
  });
  readonly cardMinutes = computed(() => formatMinutes((this.cardTime()?.share ?? 0) / 60));
  readonly otherMinutes = computed(() => formatMinutes((minutesPerDay(this.progress.data()) ?? 0) - (this.cardTime()?.share ?? 0) / 60));

  /** When each card's twin was last answered, for cards that have one (see StudyCard.sibling). */
  private readonly siblingAt = computed(() => {
    const all = this.progress.data().cards;
    const twins = new Map(this.cards().filter(c => c.sibling).map(c => [c.id, c.sibling!]));
    return (id: string) => {
      const twin = twins.get(id);
      return twin ? all[cardKey(this.kind(), twin)]?.at : undefined;
    };
  });

  /** Flashcards a practice exam showed you mixing up, shown first until answered again (see mixups.ts). */
  private readonly mixupFirst = computed(() => {
    const flagged = this.progress.data().mixups ?? {};
    const records = this.records();
    return (id: string) => mixupWaiting(flagged[cardKey(this.kind(), id)], records[id]);
  });

  readonly queue = computed(() => nextCard(this.cards().map(c => c.id), this.records(), this.now(), this.newLeft(), this.siblingAt(), this.mixupFirst()));
  readonly card = computed(() => {
    // A card on screen stays until it is answered; the stop comes between cards.
    if (this.timeUsed() && !this.revealedId()) return undefined;
    const id = this.queue().next;
    return id ? this.cards().find(c => c.id === id) : undefined;
  });
  readonly revealed = computed(() => !!this.card() && this.revealedId() === this.card()!.id);
  readonly record = computed(() => (this.card() ? this.records()[this.card()!.id] : undefined));
  /** Which counter the current card belongs to, underlined. */
  readonly cardQueue = computed<'new' | 'learning' | 'review' | null>(() => {
    if (!this.card()) return null;
    const r = this.record();
    return !r ? 'new' : r.state === 'review' ? 'review' : 'learning';
  });
  readonly retention = computed(() => clampRetention(this.progress.data().review.retention));
  readonly retentionChoices = RETENTION_CHOICES;
  readonly intervals = computed(() => {
    const card = this.card();
    return previewIntervals(this.record(), this.now(), { ...studyPrefs(this.progress.data()), id: card ? cardKey(this.kind(), card.id) : undefined });
  });
  /** Forgotten again and again: repeating it the same way is not working. */
  readonly leech = computed(() => isLeech(this.record()));
  readonly leechLapses = LEECH_LAPSES;
  /** A port card, whose fix is the Ports trainer's memory hooks. */
  readonly isPortCard = computed(() => this.kind() === 'ref' && /^(port|proto):/.test(this.card()?.id ?? ''));

  // ── The finished screen ───────────────────────────────────────────────

  readonly unseenCount = computed(() => this.cards().filter(c => !this.records()[c.id]).length);
  readonly studiedCount = computed(() => Object.keys(this.records()).length);
  readonly dueTomorrow = computed(() => {
    const end = this.now() + DAY;
    return Object.values(this.records()).filter(r => r.due <= end).length;
  });
  /** The average chance you would recall a studied card in this deck right now, as a whole percent. */
  readonly recallPercent = computed(() => {
    const chances = Object.values(this.records()).map(r => recallNow(r, this.now()) ?? 0);
    return chances.length ? Math.round((chances.reduce((a, b) => a + b, 0) / chances.length) * 100) : null;
  });
  /** When the next card in this deck falls due, as "3h" or "2d". */
  readonly nextDueIn = computed(() => {
    const dues = Object.values(this.records()).map(r => r.due).filter(d => d > this.now());
    return dues.length ? formatDelay(Math.min(...dues) - this.now()) : null;
  });

  // ── Actions ───────────────────────────────────────────────────────────

  reveal() {
    const card = this.card();
    if (!card) return;
    this.revealedId.set(card.id);
    // Without typing, remember that the answer is showing, so a refresh keeps it (and any ticks) on screen.
    if (!this.typing() && !this.checked()) {
      this.checked.set(true);
      this.saveDraft();
    }
    this.bringRatingsIntoView();
  }

  /**
   * Once the answer shows, scroll the card to the top of the page when the ratings would be off screen, so the
   * verdict and the four ratings are visible without scrolling (the page's search and mode controls scroll away).
   */
  private bringRatingsIntoView() {
    setTimeout(() => {
      const ratings = this.host.nativeElement.querySelector('.ratings');
      const card = this.cardEl()?.nativeElement;
      if (ratings && card && ratings.getBoundingClientRect().bottom > window.innerHeight) card.scrollIntoView({ block: 'start' });
    });
  }

  answer(rating: Rating) {
    const card = this.card();
    if (!card || !this.revealed() || !this.allowed().has(rating)) return;
    this.lastAnswer = { name: card.id, card: this.record(), draft: this.readDraft() };
    try { localStorage.removeItem(this.draftKey()); } catch { /* storage unavailable */ }
    this.canUndo.set(true);
    this.progress.answerCard(this.kind(), card.id, rating);
    this.answered.emit({ id: card.id, rating });
    this.reviewedThisSession.update(n => n + 1);
    this.revealedId.set(null);
    // Cleared here too: when the same card comes straight back, the screen does not change cards.
    this.typed.set('');
    this.checked.set(false);
    this.countedRight.set(false);
    this.ticks.set([]);
    this.now.set(Date.now());
    this.focusCard();
  }

  undo() {
    const last = this.lastAnswer;
    if (!last) return;
    this.progress.restoreCard(this.kind(), last.name, last.card);
    this.undone.emit(last.name);
    this.lastAnswer = null;
    this.canUndo.set(false);
    this.reviewedThisSession.update(n => Math.max(0, n - 1));
    this.now.set(Date.now());
    // The undone card is due again, so it comes straight back; show its answer and your typed answer as they were.
    if (last.draft) {
      try { localStorage.setItem(this.draftKey(), JSON.stringify(last.draft)); } catch { /* storage unavailable */ }
    }
    this.restoreDraft(last.name, last.draft);
    this.revealedId.set(last.name);
  }

  keepGoing() {
    this.progress.keepGoingToday();
  }

  studyMore(extra: number) {
    this.progress.studyMoreNew(this.kind(), extra);
    this.now.set(Date.now());
  }

  setRetention(event: Event) {
    const value = Number((event.target as HTMLSelectElement).value);
    if (Number.isFinite(value)) this.progress.setRetention(value);
  }

  readonly percent = (r: number) => Math.round(r * 100);

  setNewPerDay(event: Event) {
    const input = event.target as HTMLInputElement;
    const value = input.value.trim() === '' ? NaN : Number(input.value);
    if (Number.isFinite(value) && value >= 0) this.progress.setNewPerDay(value);
    // An empty or invalid box changes nothing: show the limit that still applies.
    input.value = String(this.progress.data().review.newPerDay);
  }

  @HostListener('document:keydown', ['$event'])
  onKey(e: KeyboardEvent) {
    // Keys already handled (the cover screen's Escape, an open menu) or meant for a select list or the cover are not ratings.
    if (e.defaultPrevented || coverIsOn()) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
    if (target?.closest('[role=combobox], [role=listbox], [role=option], .mat-mdc-select, .cdk-overlay-container')) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      if (this.canUndo()) { e.preventDefault(); this.undo(); }
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey || !this.card()) return;
    // Let Space and Enter on a focused button click that button instead.
    if ((e.key === ' ' || e.key === 'Enter') && target?.closest('button, a')) return;
    if (!this.revealed()) {
      if (this.typing()) { if (e.key.length === 1 || e.key === 'Enter') this.answerEl()?.nativeElement.focus(); return; }
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); this.reveal(); }
      return;
    }
    const rating = e.key === ' ' || e.key === 'Enter' ? this.spaceRating() : RATINGS.find(r => r.key === e.key)?.id;
    if (rating) { e.preventDefault(); this.answer(rating); }
  }

  private focusCard() {
    // Keep focus off the rating button just pressed, so Space does not press it again.
    queueMicrotask(() => this.cardEl()?.nativeElement.focus({ preventScroll: true }));
  }
}
