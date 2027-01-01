import { Component, DestroyRef, Injector, OnInit, afterNextRender, computed, effect, inject, signal } from '@angular/core';
import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ContentService } from '../../services/content.service';
import { CardKind, ProgressService, cardKey } from '../../services/progress.service';
import { SyncService } from '../../services/sync.service';
import { SocStore } from '../soc/soc-store';
import { SHIFT_INDEX } from '../soc/shift-index';
import { DOMAIN_NAMES, ExamDomain, ExamQuestion, OBJECTIVE_NAMES } from '../../models/exam.model';
import { EXAM_SPECS, ExamLength, PASSING_SCALED, lowerLabel } from '../../utils/exam-engine';
import { CardRecord, ExamRecord, countsAsScore, isBenchmark, isBlankAttempt, objectiveScores, weakSpots } from '../../utils/progress';
import { conceptIndex, conceptParts, recentMixups } from '../../utils/mixups';
import { QuestionSummary } from '../../utils/today-index';
import { MINUTE_CHOICES, cardTime, formatMinutes, minutesPerDay } from '../../utils/budget';
import { examStart, isDueCard, isLearning, isMature } from '../../utils/srs';
import { DeckState, Plan, averageScore, buildPlan, localDate } from '../../utils/plan';
import { SY0_701_RETIRES } from '../../content/objectives';
import { LESSON_META, TRACKS, TRACK_ORDER, lessonLabel, trackLessons } from '../networking/lessons/lesson-index';
import type { TeachLink } from '../networking/lessons/teach';
import { referenceCards } from '../reference/reference-cards';
import { MAX_LEVEL, transportCard } from '../ports/ports-trainer';
import { adoptOldLevels, isDue, isNew, nameCard, numberCard, portLevel, trainerCards } from '../ports/port-memory';
import { savedRuleCounts } from '../ports/rule-cards';
import { DRILL_SLUG, DrillFamily, savedDrillCounts } from '../../utils/drill-cards';
import { PORTS } from '../reference/reference-data';
import { KIND_LABELS, InsightKind, WEEK_MIN, WeekTally, portInsights, weekTallies } from './port-insights';

/** Answers an objective needs before its score is judged (weak spots, readiness, drills). */
const MIN_ANSWERS = 3;

interface DeckStats { total: number; studied: number; learning: number; young: number; mature: number; due: number; last?: number }

/**
 * The Today page: a plan for the day toward your exam date, a readiness estimate, and below it everything the app
 * remembers about your studying: exam scores over time, weak objectives and
 * cards, flashcard and lesson progress, plus sync between devices and reset.
 */
@Component({
  selector: 'app-progress',
  standalone: true,
  imports: [DatePipe, NgTemplateOutlet, FormsModule, RouterLink, MatButtonModule, MatIconModule],
  templateUrl: './progress.component.html',
  styleUrl: './progress.component.scss',
})
export class ProgressComponent implements OnInit {
  private content = inject(ContentService);
  readonly progress = inject(ProgressService);
  readonly sync = inject(SyncService);

  readonly passing = PASSING_SCALED;
  readonly domains = [1, 2, 3, 4, 5] as ExamDomain[];
  readonly domainNames = DOMAIN_NAMES;
  readonly lessons = LESSON_META;
  /** The lesson sections, each listed with its own progress. */
  readonly tracks = TRACK_ORDER.map(id => ({ id, ...TRACKS[id], lessons: trackLessons(id) }));
  private readonly soc = inject(SocStore);
  readonly shiftCount = SHIFT_INDEX.length;
  /** SOC Lab shifts finished at least once, and the next one to work. */
  readonly socShifts = computed(() => {
    this.progress.data();
    const done = SHIFT_INDEX.filter(s => this.soc.finished(s.id)).length;
    return { done, next: SHIFT_INDEX.find(s => !this.soc.finished(s.id)) };
  });

  private pool = signal<QuestionSummary[]>([]);
  /** The full question bank, for the mix-ups, which read the answers you picked. Loaded after the plan, and only for someone with missed questions. */
  private bank = signal<ExamQuestion[]>([]);
  private acronymNames = signal<string[]>([]);
  private readonly refIds = referenceCards().map(c => c.id);
  private termNames = signal<string[]>([]);
  /** Finds the lesson part that teaches a question or card. Loaded once there is a weak spot to link, since it brings every lesson with it. */
  private teach = signal<typeof import('../networking/lessons/teach') | null>(null);
  message = signal<{ kind: 'ok' | 'error'; text: string } | null>(null);

  readonly retires = SY0_701_RETIRES;
  /** The page's clock: it moves on every minute and when the tab comes back into view, so a page left open stays current. */
  private readonly now = signal(Date.now());
  readonly today = computed(() => localDate(this.now()));
  private route = inject(ActivatedRoute);
  private injector = inject(Injector);

  constructor() {
    // Port levels come from the Review cards; levels the drills kept before that are turned into cards first.
    adoptOldLevels(this.progress);
    // The page's clock moves on every minute and when the tab comes back into view.
    const tick = () => this.now.set(Date.now());
    const onVisible = () => { if (document.visibilityState === 'visible') tick(); };
    const timer = setInterval(tick, 60_000);
    document.addEventListener('visibilitychange', onVisible);
    inject(DestroyRef).onDestroy(() => { clearInterval(timer); document.removeEventListener('visibilitychange', onVisible); });
    // What only some people need comes after the plan, so nobody waits for it. Without it those links and the mix-ups are left out.
    effect(() => {
      if (!this.wantsBank() || this.bankAsked) return;
      this.bankAsked = true;
      this.content.getPracticeExam().subscribe({ next: pool => this.bank.set(pool), error: () => (this.bankAsked = false) });
    });
    effect(() => {
      if (!this.weakObjectives().length && !this.mixups().length || this.teachAsked) return;
      this.teachAsked = true;
      import('../networking/lessons/teach').then(m => this.teach.set(m), () => (this.teachAsked = false));
    });
  }
  private bankAsked = false;
  private teachAsked = false;
  /** Whether a saved attempt could hold a mix-up: one that kept its answers, with a question still not answered right since. */
  private readonly wantsBank = computed(() => this.pool().length > 0 && this.missedCount() > 0 && this.attempts().some(e => e.review));

  ngOnInit() {
    this.content.getTodayIndex().subscribe({
      next: ({ questions, acronyms, terms }) => {
        this.pool.set(questions);
        this.acronymNames.set(acronyms);
        this.termNames.set(terms);
        this.jumpToPastExams();
      },
      error: () => {
        this.message.set({ kind: 'error', text: 'Some study data could not be loaded, so parts of this page may be empty.' });
        this.jumpToPastExams();
      },
    });
  }

  /** "Past exams" on an exam's results comes back to the list of attempts, once the page above it has filled in. */
  private jumpToPastExams() {
    if (this.route.snapshot.fragment !== 'past-exams') return;
    const jump = () => document.getElementById('past-exams')?.scrollIntoView({ block: 'start' });
    afterNextRender(() => {
      jump();
      // The page slides up as it appears (fadeInUp), so land again once it has.
      const page = document.getElementById('past-exams')?.closest('.page-container');
      void Promise.all(page?.getAnimations().map(a => a.finished) ?? []).then(jump, () => undefined);
    }, { injector: this.injector });
  }

  // ── Today ─────────────────────────────────────────────────────────────

  readonly examDate = computed(() => this.progress.data().plan.examDate ?? null);

  private deckState(kind: CardKind, names: string[], label: string, path: string): DeckState {
    const cards = this.progress.data().cards;
    const now = this.now();
    let studied = 0, due = 0;
    for (const name of names) {
      const c = cards[cardKey(kind, name)];
      if (!c) continue;
      studied++;
      if (isDueCard(c, now)) due++;
    }
    return { label, path, total: names.length, studied, due, newLeftToday: Math.max(0, this.progress.newLeftToday(kind)) };
  }

  /** Objectives with too few answers to judge (the readiness rule: three), fewest first, then in exam order. */
  readonly untestedObjectives = computed(() => {
    const answered = this.progress.questions();
    const seen = new Map<string, number>();
    for (const q of this.pool()) seen.set(q.objective, (seen.get(q.objective) ?? 0) + (answered[q.id]?.seen ?? 0));
    const ids = Object.keys(OBJECTIVE_NAMES);
    return ids.filter(id => (seen.get(id) ?? 0) < MIN_ANSWERS).sort((a, b) => (seen.get(a) ?? 0) - (seen.get(b) ?? 0) || ids.indexOf(a) - ids.indexOf(b));
  });

  readonly plan = computed<Plan | null>(() => {
    if (!this.pool().length) return null;
    const d = this.progress.data();
    const next = this.lessons.find(l => !d.lessons[l.slug]?.completedAt);
    const other = next && this.lessons.find(l => l.track !== next.track && !d.lessons[l.slug]?.completedAt);
    const now = this.now();
    return buildPlan({
      now,
      examDate: d.plan.examDate,
      decks: [
        this.deckState('acr', this.acronymNames(), 'Acronyms', '/acronyms'),
        this.deckState('term', this.termNames(), 'Key Terms', '/terms'),
        this.deckState('ref', this.refIds, 'Reference', '/reference'),
      ],
      newPerDay: d.review.newPerDay,
      nextLesson: next && { slug: next.slug, label: lessonLabel(next), section: TRACKS[next.track].title, title: next.title, minutes: next.minutes },
      otherLesson: other && { slug: other.slug, label: lessonLabel(other), title: other.title },
      exams: d.exams,
      weakObjectives: this.weakObjectives().map(o => o.objective),
      weakLesson: this.weakLesson(),
      untestedObjectives: this.untestedObjectives(),
      weakSpotsReady: this.weakReady(),
      lessonsDone: this.lessons.filter(l => d.lessons[l.slug]?.completedAt).length,
      days: d.days,
      rulesDue: this.portStats().rules.due,
      drillsDue: Object.fromEntries(Object.entries(savedDrillCounts(d.lessons[DRILL_SLUG]?.work, now)).map(([f, c]) => [f, c.due])) as Record<DrillFamily, number>,
      minutesPerDay: minutesPerDay(d),
      cardTime: cardTime(d, now),
    }, this.objectives().length, Object.keys(OBJECTIVE_NAMES).length);
  });

  setExamDate(event: Event) {
    const value = (event.target as HTMLInputElement).value;
    this.progress.setExamDate(/^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null);
  }

  clearExamDate() { this.progress.setExamDate(null); }

  readonly minuteChoices = MINUTE_CHOICES;
  readonly minutesPerDay = computed(() => minutesPerDay(this.progress.data()));
  readonly formatMinutes = formatMinutes;
  setMinutesPerDay(event: Event) {
    const n = Number((event.target as HTMLSelectElement).value);
    this.progress.setMinutesPerDay(Number.isFinite(n) && n > 0 ? n : null);
  }
  /** Today's tasks that fit, then the ones for a day with more time. */
  readonly todayTasks = computed(() => this.plan()?.tasks.filter(t => !t.later) ?? []);
  readonly laterTasks = computed(() => this.plan()?.tasks.filter(t => t.later) ?? []);

  setNewPerDay(n: number) { this.progress.setNewPerDay(n); }

  verdictLabel(v: Plan['readiness']['verdict']): string {
    return { unknown: 'Not enough data yet', 'not-yet': 'Not ready yet', borderline: 'Borderline', ready: 'Looking ready' }[v];
  }

  // ── Exams ─────────────────────────────────────────────────────────────

  /** Every graded attempt, drills included, for the history table. */
  readonly attempts = computed(() => this.progress.data().exams);
  readonly recentExams = computed(() => [...this.attempts()].reverse().slice(0, 10));
  /** Only full exams and quick sets that were really taken: a drill's or a blank attempt's score says nothing about the whole exam. */
  readonly exams = computed(() => this.attempts().filter(countsAsScore));
  readonly isBenchmark = isBenchmark;
  readonly isBlankAttempt = isBlankAttempt;
  readonly bestScore = computed(() => Math.max(0, ...this.exams().map(e => e.scaled)));
  /** Average of the last three scores without lucky guesses, the same figure readiness goes by. */
  readonly recentAverage = computed(() => averageScore(this.exams().slice(-3)) ?? 0);
  /** Whether lucky guesses were taken out of any of the last three scores. */
  readonly recentGuessesOut = computed(() => this.exams().slice(-3).some(e => e.knownScaled !== undefined && e.knownScaled !== e.scaled));

  /** Per-domain percent averaged over the last five full exams or quick sets. */
  readonly domainAverages = computed(() => this.domains.map(d => {
    const values = this.exams().map(e => e.byDomain[d]).filter((v): v is number => v !== null && v !== undefined).slice(-5);
    return { domain: d, name: this.domainNames[d], value: values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : null };
  }));

  /** Points for the score chart: x spread across the width, y from 100 (bottom) to 900 (top). */
  readonly chart = computed(() => {
    const exams = this.exams().slice(-20);
    const w = 600, h = 200, pad = 28;
    const x = (i: number) => exams.length === 1 ? w / 2 : pad + (i * (w - 2 * pad)) / (exams.length - 1);
    const y = (score: number) => h - pad - ((score - 100) / 800) * (h - 2 * pad);
    const passY = y(PASSING_SCALED);
    // The pass label sits at the right end, where the newest score's dot is: put it on the other side of the line.
    const newest = exams.at(-1);
    const labelBelow = !!newest && newest.scaled >= PASSING_SCALED;
    return {
      w, h, passY,
      labelY: labelBelow ? passY + 16 : passY - 6,
      points: exams.map((e, i) => ({ x: x(i), y: y(e.scaled), e })),
      line: exams.map((e, i) => `${x(i)},${y(e.scaled)}`).join(' '),
    };
  });

  readonly lower = lowerLabel;

  /** "23:40": how long a stopwatch-timed attempt (the PBQ pack) took, or '' for other attempts. */
  timeTaken(e: ExamRecord): string {
    if (!e.seconds?.length) return '';
    const total = e.seconds.reduce((a, b) => a + b, 0);
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
  }

  lengthLabel(e: ExamRecord): string {
    if (e.length === 'objective' && e.objective) return `Objective ${e.objective} drill`;
    if (e.length === 'domain' && e.domain) return `Domain ${e.domain} exam`;
    return e.length in EXAM_SPECS ? EXAM_SPECS[e.length as ExamLength].label : 'Practice exam';
  }

  // ── Weak spots ────────────────────────────────────────────────────────

  readonly objectives = computed(() => {
    const byId = new Map(this.pool().map(q => [q.id, q]));
    return objectiveScores(this.progress.questions(), id => byId.get(id), MIN_ANSWERS, this.now());
  });
  readonly weakObjectives = computed(() => this.objectives().filter(o => o.rate < 0.75).slice(0, 8));
  readonly answeredCount = computed(() => Object.keys(this.progress.questions()).length);
  readonly missedCount = computed(() => Object.values(this.progress.questions()).filter(q => !q.last).length);
  /** Whether the Practice Exam page has enough to build a weak-spots drill (the same rule it uses). */
  readonly weakReady = computed(() => weakSpots(this.progress.questions(), this.pool(), q => q.pbq, this.now()).ready);

  objectiveName(o: string): string { return OBJECTIVE_NAMES[o] ?? 'Objective ' + o; }

  /**
   * For each weak objective, the lesson part that teaches most of the questions you last missed there, or its first
   * part that explains it in writing when none are missed (see teach.ts).
   */
  readonly weakLessons = computed(() => {
    const teach = this.teach(), records = this.progress.questions();
    const out = new Map<string, TeachLink | null>();
    if (!teach) return out;
    for (const o of this.weakObjectives()) {
      const missed = this.pool().filter(q => q.objective === o.objective && records[q.id] && !records[q.id].last);
      out.set(o.objective, teach.teachMissed(missed)[0]?.link ?? teach.teachObjective(o.objective));
    }
    return out;
  });

  /** The lesson part for the weakest objective, for the plan's weak-spots task. */
  private readonly weakLesson = computed(() => {
    const first = this.weakObjectives()[0];
    const l = first && this.weakLessons().get(first.objective);
    return l ? { slug: l.slug, part: l.part, label: l.label, title: l.partTitle } : null;
  });

  private readonly concepts = computed(() => conceptIndex(this.acronymNames(), this.termNames()));

  /** What you picked instead of the right answer on exam questions not yet answered right since (see mixups.ts). */
  readonly mixups = computed(() => {
    const pool = this.bank();
    if (!pool.length) return [];
    const byId = new Map(pool.map(q => [q.id, q]));
    return recentMixups(this.progress.data().exams, this.progress.questions(), id => byId.get(id), this.concepts()).slice(0, 10).map(m => {
      const picked = conceptParts(m.picked), right = conceptParts(m.right);
      const lesson = this.teach()?.teachCard(right) ?? null;
      return { ...m, pickedName: picked.name, rightName: right.name, link: right.kind === 'acr' ? '/acronyms' : '/terms', lesson };
    });
  });

  /** Glossary cards you get wrong most, for a targeted review. */
  readonly troubleCards = computed(() => Object.entries(this.progress.data().cards)
    .filter(([key, c]) => /^(acr|term):/.test(key) && c.wrong > 0 && !isMature(c) && (c.lapses > 0 || c.state !== 'review' || c.ease < 2.5))
    .sort(([, a], [, b]) => b.wrong - a.wrong || a.ease - b.ease)
    .slice(0, 16)
    .map(([key, c]) => {
      const [kind, ...rest] = key.split(':');
      const name = rest.join(':');
      return { kind, name, card: c, link: kind === 'acr' ? '/acronyms' : '/terms' };
    }));

  // ── Flashcards ────────────────────────────────────────────────────────

  readonly acronymStats = computed(() => this.deckStats('acr', this.acronymNames()));
  readonly termStats = computed(() => this.deckStats('term', this.termNames()));
  readonly refStats = computed(() => this.deckStats('ref', this.refIds));
  /** The Ports trainer: how many ports are mastered and started, and how its firewall rules stand in their spaced repetition. */
  readonly portStats = computed(() => {
    const cardOf = trainerCards(this.progress);
    const now = this.now();
    const levels = PORTS.map(p => portLevel(p.port, cardOf));
    const rules = savedRuleCounts(this.progress.lessonRecord('ports-trainer')?.work, now);
    return {
      total: levels.length, mastered: levels.filter(l => l >= MAX_LEVEL).length,
      started: PORTS.filter((p, i) => !isNew(p.port, cardOf) && levels[i] < MAX_LEVEL).length,
      due: PORTS.filter(p => isDue(p.port, cardOf, now)).length, rules,
      last: Math.max(0, ...PORTS.flatMap(p => [nameCard(p.port), numberCard(p.port), transportCard(p.port)]).map(id => cardOf(id)?.at ?? 0)) || undefined,
    };
  });

  // ── Ports trainer stats ───────────────────────────────────────────────

  /** The start of exam day while it is still ahead, so the stats can say what will hold until then. */
  private readonly examAt = computed(() => {
    const at = examStart(this.examDate() ?? undefined);
    return at !== undefined && at > this.now() ? at : undefined;
  });
  readonly examAhead = computed(() => this.examAt() !== undefined);
  /** Recomputed from the port cards whenever they change, here or in another tab. */
  readonly insights = computed(() => portInsights(trainerCards(this.progress), this.examAt() ?? this.now()));
  readonly kindLabels = KIND_LABELS;
  readonly accuracy = computed(() => (['name', 'number', 'transport'] as InsightKind[]).map(kind => ({ kind, ...this.insights().byKind[kind] })));
  readonly portAnswers = computed(() => this.accuracy().reduce((n, a) => n + a.answered, 0));
  /** The last 7 days of each question type, against the answers before them. */
  readonly week = computed(() => weekTallies(this.progress.data().portDays, this.insights().byKind, this.now()));
  readonly weekMin = WEEK_MIN;
  trendText(w: WeekTally): string {
    const was = `${w.before}% before this week`;
    return w.trend === 'up' ? `Up from ${was}` : w.trend === 'down' ? `Down from ${was}` : `About the same as ${was}`;
  }
  readonly coreNext = computed(() => this.insights().studyNext.filter(a => a.core));
  readonly otherNext = computed(() => this.insights().studyNext.filter(a => !a.core));
  riskLabel(kinds: InsightKind[]): string { return kinds.length > 1 ? 'both ways' : KIND_LABELS[kinds[0]].toLowerCase(); }
  /** The forecast behind a chip's place in the list, for its tooltip. */
  recallTitle(recall: number): string {
    return `About ${Math.round(recall * 100)}% likely to be recalled ${this.examAhead() ? 'on exam day' : 'now'}`;
  }
  /** "today", "yesterday" or the date. */
  studiedOn(at: number): string {
    const day = localDate(at);
    if (day === this.today()) return 'today';
    if (day === localDate(this.now() - 86_400_000)) return 'yesterday';
    return new Date(at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }

  private deckStats(kind: CardKind, names: string[]): DeckStats {
    const cards = this.progress.data().cards;
    const now = this.now();
    let studied = 0, learning = 0, young = 0, mature = 0, due = 0, last = 0;
    for (const name of names) {
      const c: CardRecord | undefined = cards[cardKey(kind, name)];
      if (!c) continue;
      studied++;
      if (isLearning(c)) learning++;
      else if (isMature(c)) mature++;
      else young++;
      if (isDueCard(c, now)) due++;
      last = Math.max(last, c.at);
    }
    return { total: names.length, studied, learning, young, mature, due, last: last || undefined };
  }

  pct(part: number, whole: number): number { return whole ? Math.round((part / whole) * 100) : 0; }

  // ── Lessons ───────────────────────────────────────────────────────────

  lessonsDoneIn(lessons: readonly { slug: string }[]): number {
    return lessons.filter(l => this.progress.lessonRecord(l.slug)?.completedAt).length;
  }
  /** The first lesson of a track not yet completed, if any. */
  nextLessonIn<T extends { slug: string }>(lessons: readonly T[]): T | undefined {
    return lessons.find(l => !this.progress.lessonRecord(l.slug)?.completedAt);
  }

  // ── Reset ─────────────────────────────────────────────────────────────

  reset() {
    const where = this.sync.code() ? 'on every device you sync with' : 'in this browser';
    if (!confirm(`This deletes all saved progress ${where}: exam history, flashcard progress and lesson progress. This cannot be undone. Delete everything?`)) return;
    if (this.sync.code()) {
      this.progress.resetAll();
      void this.sync.syncNow().then(() => location.reload());
      return;
    }
    this.progress.resetAll();
    location.reload();
  }

  // ── Sync ──────────────────────────────────────────────────────────────

  syncCodeInput = '';
  readonly syncBusy = signal(false);
  readonly codeShown = signal(false);

  /** Jumps to the sync card and puts the cursor in the code box, for a device that has nothing yet. */
  goToSync() {
    const card = document.getElementById('sync');
    card?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    card?.querySelector<HTMLInputElement>('.code-input')?.focus({ preventScroll: true });
  }

  async turnOnSync() {
    this.syncBusy.set(true);
    await this.sync.turnOn();
    this.syncBusy.set(false);
    this.codeShown.set(true);
  }

  async connectSync() {
    this.syncBusy.set(true);
    const error = await this.sync.connect(this.syncCodeInput);
    this.syncBusy.set(false);
    if (error) {
      this.message.set({ kind: 'error', text: error });
      return;
    }
    this.syncCodeInput = '';
    this.message.set({ kind: 'ok', text: 'Connected. Your progress from your other devices is here, and changes now sync both ways.' });
  }

  async copyCode() {
    const code = this.sync.code();
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      this.message.set({ kind: 'ok', text: 'Sync code copied.' });
    } catch {
      this.codeShown.set(true);
    }
  }

  turnOffSync() {
    if (!confirm('Stop syncing on this device? Your progress stays here and on your other devices, but changes here will no longer reach them.')) return;
    this.sync.turnOff();
    this.codeShown.set(false);
  }

  async forgetDevice() {
    if (!confirm('Remove your progress from this device? Anything not yet synced is sent first, so nothing is lost. Your other devices keep everything.')) return;
    this.syncBusy.set(true);
    if (await this.sync.turnOffAndForget()) {
      location.reload();
      return;
    }
    this.syncBusy.set(false);
    this.message.set({ kind: 'error', text: 'Nothing was removed: your latest progress could not be synced first. Try again when you are online.' });
  }
}
