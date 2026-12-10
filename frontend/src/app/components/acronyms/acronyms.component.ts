import { Component, OnInit, inject, DoCheck } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { ContentService } from '../../services/content.service';
import { Acronym, variantsSearchText } from '../../models/glossary.model';
import { StudyCard, acronymToCard } from '../../utils/study-card';
import { LessonMeta } from '../networking/networking.model';
import { lessonHint, lessonsForCard } from '../networking/lessons/lesson-index';
import { ReviewComponent } from '../review/review.component';
import { GuessToggleComponent } from '../guess-toggle/guess-toggle.component';
import { FcMode, FcModeSwitchComponent } from '../review/fc-mode-switch.component';
import { rankBySearch, searchRank } from '../../utils/search-rank';
import { ProgressService, cardKey } from '../../services/progress.service';
import { isDue, smartOrder } from '../../utils/progress';
import {
  DeckSession, QuickAnswer, loadDeckSession, loadQuickAnswers, loadQuickGuesses, restoreDeck, saveDeckSession, saveQuickAnswers,
  saveQuickGuesses, sessionSignature,
} from '../../utils/study-session';

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');

@Component({
  selector: 'app-acronyms',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, MatCardModule, MatButtonModule, MatIconModule,
    MatInputModule, MatFormFieldModule, MatProgressSpinnerModule, MatProgressBarModule,
    MatSelectModule, MatTooltipModule, MatSlideToggleModule, ReviewComponent, FcModeSwitchComponent, GuessToggleComponent],
  templateUrl: './acronyms.component.html',
  styleUrl: './acronyms.component.scss'
})
export class AcronymsComponent implements OnInit, DoCheck {
  private contentService = inject(ContentService);
  private sanitizer = inject(DomSanitizer);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  allAcronyms: Acronym[] = [];
  private byName = new Map<string, Acronym>();
  filteredAcronyms: Acronym[] = [];
  loading = false;
  error = '';
  searchText = '';
  selectedCategory = 'All';
  categories: string[] = ['All'];

  flashcardMode = false;
  expandedAcronym: string | null = null;
  quizSelected = new Map<string, string>();
  /** Quick Checks marked "I'm guessing" before answering: a right guess counts as not known yet. */
  quizGuessing = loadQuickGuesses('acr');
  /** Quick Checks answered on an earlier visit stay answered (with a Try again button). */
  private readonly savedQuick = loadQuickAnswers('acr');

  private progress = inject(ProgressService);

  /** The flashcard deck: the filtered cards in smart order (due and struggling first) or A to Z. */
  deck: Acronym[] = [];
  fcOrder: 'smart' | 'az' = 'smart';

  // Carousel state
  fcIndex = 0;
  fcFlipped = false;
  fcDone = new Set<number>();
  /** The last card has been rated: the result shows until the deck is restarted. */
  fcFinished = false;

  // Flip and Review are two ways through the same filtered cards.
  fcMode: FcMode = 'flip';
  /** The filtered cards in the shape Review works with. */
  studyCards: StudyCard[] = [];

  ngOnInit() {
    for (const [name, answer] of this.savedQuick) {
      this.quizSelected.set(name, answer.letter);
      if (answer.guess) this.quizGuessing.add(name);
    }
    this.load();
  }

  load() {
    this.loading = true;
    this.contentService.getAcronyms().subscribe({
      next: a => {
        this.allAcronyms = a.sort((x, y) => x.acronym.localeCompare(y.acronym));
        this.byName = new Map(a.map(x => [x.acronym, x]));
        this.linkPatterns.clear();
        this.linked.clear();
        const cats = [...new Set(a.map(x => x.category).filter(Boolean))].sort();
        this.categories = ['All', ...cats];
        this.filter();
        this.loading = false;
        this.openFromLink();
        this.sessionReady = true;
      },
      error: e => { this.error = e.message; this.loading = false; }
    });
  }

  filter() {
    // Best matches first: searching "PKI" lists the PKI card before cards that only mention PKI.
    const inCategory = this.allAcronyms.filter(a => this.selectedCategory === 'All' || a.category === this.selectedCategory);
    this.filteredAcronyms = rankBySearch(inCategory, a => searchRank(this.searchText, a.acronym, a.expansion, [a.definition, variantsSearchText(a)]));
    if (this.expandedAcronym && !this.filteredAcronyms.some(a => a.acronym === this.expandedAcronym)) {
      this.expandedAcronym = null;
    }
    this.buildDeck();
    this.studyCards = this.filteredAcronyms.map(acronymToCard);
    this.fcIndex = 0;
    this.fcFlipped = false;
    this.fcFinished = false;
  }

  toggleFlashcardMode() {
    this.flashcardMode = !this.flashcardMode;
    this.expandedAcronym = null;
    this.fcReset();
  }

  setFcMode(mode: FcMode) {
    // Review answers reschedule cards, so smart order starts over with the new due dates.
    const fromReview = this.fcMode === 'review' && mode !== 'review';
    this.fcMode = mode;
    if (fromReview) this.fcReset();
    this.fcFlipped = false;
  }

  fcFlip() { this.fcFlipped = !this.fcFlipped; }

  fcNext(known: boolean) {
    if (this.fcFinished) return;
    this.rememberCard(known);
    if (known) this.fcDone.add(this.fcIndex);
    this.fcFlipped = false;
    if (this.fcIndex < this.deck.length - 1) this.fcIndex++;
    else this.fcFinished = true;
  }

  fcPrev() {
    if (this.fcIndex > 0) { this.fcIndex--; this.fcFlipped = false; }
  }

  fcReset() {
    this.buildDeck();
    this.fcIndex = 0;
    this.fcFlipped = false;
    this.fcFinished = false;
    this.fcDone.clear();
  }

  /** Moves on without rating the card (the Next button). */
  fcSkip() {
    this.fcFlipped = false;
    if (this.fcIndex < this.deck.length - 1) this.fcIndex++;
  }

  setFcOrder(order: 'smart' | 'az') {
    this.fcOrder = order;
    this.fcReset();
  }

  /** Cards in the current deck that are due for review today. */
  get fcDueCount(): number {
    const now = Date.now();
    return this.deck.filter(a => isDue(this.progress.card('acr', a.acronym), now)).length;
  }

  private buildDeck() {
    this.deck = this.fcOrder === 'smart'
      ? smartOrder(this.filteredAcronyms, a => cardKey('acr', a.acronym), this.progress.data().cards, Date.now())
      : [...this.filteredAcronyms];
  }

  private rememberCard(known: boolean) {
    const card = this.deck[this.fcIndex];
    if (card) this.progress.recordCard('acr', card.acronym, known);
  }

  toggleExpand(acronym: Acronym, event: Event) {
    event.stopPropagation();
    this.expandedAcronym = this.expandedAcronym === acronym.acronym ? null : acronym.acronym;
  }

  selectQuizOption(acronym: string, letter: string, event: MouseEvent) {
    event.stopPropagation();
    if (this.quizSelected.has(acronym)) return;
    this.quizSelected.set(acronym, letter);
    this.saveQuick();
    const answer = this.byName.get(acronym)?.detail?.quizAnswer;
    if (answer) this.progress.recordCard('acr', acronym, letter === answer && !this.quizGuessing.has(acronym));
  }

  toggleQuizGuess(acronym: string) {
    if (this.quizSelected.has(acronym)) return;
    this.quizGuessing.has(acronym) ? this.quizGuessing.delete(acronym) : this.quizGuessing.add(acronym);
    saveQuickGuesses('acr', this.quizGuessing);
  }

  /** Clears an answered Quick Check so it can be taken again. */
  retryQuiz(acronym: string, event: MouseEvent) {
    event.stopPropagation();
    this.quizSelected.delete(acronym);
    this.quizGuessing.delete(acronym);
    this.saveQuick();
    saveQuickGuesses('acr', this.quizGuessing);
  }

  private saveQuick() {
    const answers = new Map<string, QuickAnswer>();
    for (const [name, letter] of this.quizSelected) answers.set(name, { letter, guess: this.quizGuessing.has(name) });
    saveQuickAnswers('acr', answers);
  }

  // ── Picking up where you left off ─────────────────────────────────────

  private sessionReady = false;
  private lastSignature = '';

  /** Saves the flashcard place and filters whenever they change, so a refresh comes back to the same card. */
  ngDoCheck() {
    if (!this.sessionReady) return;
    const session = this.currentSession();
    const signature = sessionSignature(session);
    if (signature === this.lastSignature) return;
    this.lastSignature = signature;
    saveDeckSession('acr', session);
  }

  private currentSession(): DeckSession {
    return {
      flashcards: this.flashcardMode,
      mode: this.fcMode,
      order: this.fcOrder,
      category: this.selectedCategory,
      search: this.searchText,
      deck: this.deck.map(a => a.acronym),
      index: this.fcIndex,
      done: [...this.fcDone].map(i => this.deck[i]).filter(Boolean).map(a => a.acronym),
      flipped: this.fcFlipped,
      finished: this.fcFinished,
    };
  }

  /**
   * Carries on where the last visit stopped, then follows a link to one card (?q=PKI) or to Review mode
   * (?mode=review, from Today). The link is then dropped from the address, so a refresh keeps the place.
   */
  private openFromLink() {
    const params = this.route.snapshot.queryParamMap;
    const q = params.get('q');
    const review = params.get('mode') === 'review';
    const saved = loadDeckSession('acr');
    // Review from Today covers the whole deck, so a session narrowed by a filter is not brought back for it.
    if (saved && !(review && ((saved.category && saved.category !== 'All') || saved.search))) this.restoreSession(saved);
    if (review) {
      this.flashcardMode = true;
      this.fcMode = 'review';
    }
    if (q) this.navigateToAcronym(q);
    if (params.has('q') || params.has('mode')) {
      void this.router.navigate([], { relativeTo: this.route, queryParams: { q: null, mode: null }, queryParamsHandling: 'merge', replaceUrl: true });
    }
  }

  private restoreSession(saved: DeckSession) {
    if (this.categories.includes(saved.category)) this.selectedCategory = saved.category;
    this.searchText = typeof saved.search === 'string' ? saved.search : '';
    this.fcOrder = saved.order === 'az' ? 'az' : 'smart';
    this.filter();
    this.flashcardMode = !!saved.flashcards;
    this.fcMode = saved.mode === 'review' ? 'review' : 'flip';
    const restored = restoreDeck(saved, this.filteredAcronyms, a => a.acronym);
    if (restored) {
      this.deck = restored.deck;
      this.fcIndex = restored.index;
      this.fcDone = restored.done;
      this.fcFlipped = !!saved.flipped;
      this.fcFinished = !!saved.finished && restored.index === restored.deck.length - 1;
    }
  }

  isQuizCorrect(acronym: string): boolean {
    const selected = this.quizSelected.get(acronym);
    return !!selected && selected === this.byName.get(acronym)?.detail?.quizAnswer;
  }

  /** Opens one card in browse mode. Takes an exact name from a related chip, or any capitalization from a link (?q=vlan). */
  navigateToAcronym(name: string, event?: Event) {
    event?.stopPropagation();
    const target = this.byName.get(name) ?? this.allAcronyms.find(a => a.acronym.toLowerCase() === name.toLowerCase());
    if (!target) return;
    const acr = target.acronym;
    this.flashcardMode = false;
    // Filters that would hide the card are cleared; otherwise the flashcard deck and its place stay as they are.
    if (this.searchText || this.selectedCategory !== 'All') {
      this.searchText = '';
      this.selectedCategory = 'All';
      this.filter();
    }
    this.expandedAcronym = acr;
    setTimeout(() => {
      document.getElementById('acr-' + acr)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
  }

  /** Networking lessons that explain this acronym, so a card can say "new to this? start here". */
  readonly lessonHint = lessonHint;

  lessonsFor(acronym: string): LessonMeta[] {
    return lessonsForCard('acr', acronym).slice(0, 2);
  }

  /** A click, or Enter, on an acronym link in a card's text opens that card. */
  onDetailClick(event: Event) {
    const el = (event.target as HTMLElement).closest('[data-acr]') as HTMLElement | null;
    if (el?.dataset['acr']) {
      event.preventDefault();
      this.navigateToAcronym(el.dataset['acr'], event);
    }
  }

  /** One pattern per open card matching every other acronym, longest first ("PCI DSS" before "PCI"). */
  private linkPatterns = new Map<string, RegExp>();
  /** Linked text by card and text, so the same HTML object is handed back on every check. */
  private linked = new Map<string, SafeHtml>();

  linkify(text: string, currentAcronym: string): SafeHtml {
    const key = `${currentAcronym}\u0000${text}`;
    let html = this.linked.get(key);
    if (!html) {
      html = this.sanitizer.bypassSecurityTrustHtml(this.linkHtml(text ?? '', currentAcronym));
      this.linked.set(key, html);
    }
    return html;
  }

  /** The text with other acronyms made into links, in one pass so a link is never matched again inside another. */
  private linkHtml(text: string, currentAcronym: string): string {
    let re = this.linkPatterns.get(currentAcronym);
    if (!re) {
      const names = this.allAcronyms.map(a => a.acronym).filter(n => n !== currentAcronym).sort((a, b) => b.length - a.length);
      re = new RegExp(`(?<![\\w/])(?:${names.map(escapeRegExp).join('|')})(?![\\w/])`, 'g');
      this.linkPatterns.set(currentAcronym, re);
    }
    let out = '';
    let last = 0;
    for (const m of text.matchAll(re)) {
      const name = escapeHtml(m[0]);
      out += `${escapeHtml(text.slice(last, m.index))}<span class="acr-link" role="link" tabindex="0" data-acr="${name}">${name}</span>`;
      last = m.index + m[0].length;
    }
    return out + escapeHtml(text.slice(last));
  }

  getRelatedList(relatedAcronyms: string): string[] {
    if (!relatedAcronyms) return [];
    return relatedAcronyms.split(/[,;]/).map(s => s.trim()).filter(Boolean);
  }
}
