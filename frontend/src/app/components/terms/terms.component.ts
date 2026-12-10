import { Component, OnInit, inject, DoCheck } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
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
import { Term, variantsSearchText } from '../../models/glossary.model';
import { StudyCard, termToCard } from '../../utils/study-card';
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

@Component({
  selector: 'app-terms',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, MatCardModule, MatButtonModule, MatIconModule,
    MatInputModule, MatFormFieldModule, MatProgressSpinnerModule, MatProgressBarModule,
    MatSelectModule, MatTooltipModule, MatSlideToggleModule, ReviewComponent, FcModeSwitchComponent, GuessToggleComponent],
  templateUrl: './terms.component.html',
  styleUrl: './terms.component.scss'
})
export class TermsComponent implements OnInit, DoCheck {
  private contentService = inject(ContentService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  allTerms: Term[] = [];
  private byName = new Map<string, Term>();
  filteredTerms: Term[] = [];
  loading = false;
  error = '';
  searchText = '';
  selectedCategory = 'All';
  categories: string[] = ['All'];

  flashcardMode = false;
  expandedTerm: string | null = null;
  quizSelected = new Map<string, string>();
  /** Quick Checks marked "I'm guessing" before answering: a right guess counts as not known yet. */
  quizGuessing = loadQuickGuesses('term');
  /** Quick Checks answered on an earlier visit stay answered (with a Try again button). */
  private readonly savedQuick = loadQuickAnswers('term');

  private progress = inject(ProgressService);

  /** The flashcard deck: the filtered cards in smart order (due and struggling first) or A to Z. */
  deck: Term[] = [];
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
      next: list => {
        this.acronyms = new Map(list.map(a => [a.acronym.toLowerCase(), a.acronym]));
      },
      error: () => { /* related acronyms simply stay unlinked */ },
    });
    this.contentService.getTerms().subscribe({
      next: t => {
        this.allTerms = t.sort((a, b) => a.term.localeCompare(b.term));
        this.byName = new Map(t.map(x => [x.term, x]));
        this.rebuildCategories();
        this.filter();
        this.loading = false;
        this.openFromLink();
        this.sessionReady = true;
      },
      error: e => { this.error = e.message; this.loading = false; }
    });
  }

  private rebuildCategories() {
    const cats = [...new Set(this.allTerms.map(x => x.category).filter(Boolean))].sort();
    this.categories = ['All', ...cats];
  }

  filter() {
    // Best matches first: searching "PKI" lists the PKI card before cards that only mention PKI.
    const inCategory = this.allTerms.filter(t => this.selectedCategory === 'All' || t.category === this.selectedCategory);
    this.filteredTerms = rankBySearch(inCategory, t => searchRank(this.searchText, t.term, '', [t.definition, t.analogy, variantsSearchText(t)]));
    if (this.expandedTerm && !this.filteredTerms.some(t => t.term === this.expandedTerm)) {
      this.expandedTerm = null;
    }
    this.buildDeck();
    this.studyCards = this.filteredTerms.map(termToCard);
    this.fcIndex = 0;
    this.fcFlipped = false;
    this.fcFinished = false;
  }

  toggleFlashcardMode() {
    this.flashcardMode = !this.flashcardMode;
    this.expandedTerm = null;
    this.fcReset();
  }

  toggleExpand(term: Term, event: Event) {
    event.stopPropagation();
    this.expandedTerm = this.expandedTerm === term.term ? null : term.term;
  }

  selectQuizOption(term: string, letter: string, event: MouseEvent) {
    event.stopPropagation();
    if (this.quizSelected.has(term)) return;
    this.quizSelected.set(term, letter);
    this.saveQuick();
    const answer = this.byName.get(term)?.detail?.quizAnswer;
    if (answer) this.progress.recordCard('term', term, letter === answer && !this.quizGuessing.has(term));
  }

  toggleQuizGuess(term: string) {
    if (this.quizSelected.has(term)) return;
    this.quizGuessing.has(term) ? this.quizGuessing.delete(term) : this.quizGuessing.add(term);
    saveQuickGuesses('term', this.quizGuessing);
  }

  /** Clears an answered Quick Check so it can be taken again. */
  retryQuiz(term: string, event: MouseEvent) {
    event.stopPropagation();
    this.quizSelected.delete(term);
    this.quizGuessing.delete(term);
    this.saveQuick();
    saveQuickGuesses('term', this.quizGuessing);
  }

  private saveQuick() {
    const answers = new Map<string, QuickAnswer>();
    for (const [name, letter] of this.quizSelected) answers.set(name, { letter, guess: this.quizGuessing.has(name) });
    saveQuickAnswers('term', answers);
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
    saveDeckSession('term', session);
  }

  private currentSession(): DeckSession {
    return {
      flashcards: this.flashcardMode,
      mode: this.fcMode,
      order: this.fcOrder,
      category: this.selectedCategory,
      search: this.searchText,
      deck: this.deck.map(t => t.term),
      index: this.fcIndex,
      done: [...this.fcDone].map(i => this.deck[i]).filter(Boolean).map(t => t.term),
      flipped: this.fcFlipped,
      finished: this.fcFinished,
    };
  }

  /**
   * Carries on where the last visit stopped, then follows a link to one card (?q=Phishing) or to Review mode
   * (?mode=review, from Today). The link is then dropped from the address, so a refresh keeps the place.
   */
  private openFromLink() {
    const params = this.route.snapshot.queryParamMap;
    const q = params.get('q');
    const review = params.get('mode') === 'review';
    const saved = loadDeckSession('term');
    // Review from Today covers the whole deck, so a session narrowed by a filter is not brought back for it.
    if (saved && !(review && ((saved.category && saved.category !== 'All') || saved.search))) this.restoreSession(saved);
    if (review) {
      this.flashcardMode = true;
      this.fcMode = 'review';
    }
    if (q) this.navigateToTerm(q);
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
    const restored = restoreDeck(saved, this.filteredTerms, t => t.term);
    if (restored) {
      this.deck = restored.deck;
      this.fcIndex = restored.index;
      this.fcDone = restored.done;
      this.fcFlipped = !!saved.flipped;
      this.fcFinished = !!saved.finished && restored.index === restored.deck.length - 1;
    }
  }

  isQuizCorrect(term: string): boolean {
    const selected = this.quizSelected.get(term);
    return !!selected && selected === this.byName.get(term)?.detail?.quizAnswer;
  }

  getRelatedList(relatedTerms: string): string[] {
    if (!relatedTerms) return [];
    return relatedTerms.split(/[,;]/).map(s => s.trim()).filter(Boolean);
  }

  /** Returns true if this related-term name has a card to link to. */
  hasCard(name: string): boolean {
    return this.allTerms.some(t => t.term.toLowerCase() === name.toLowerCase());
  }

  /** Acronyms by lower-case name, so a related name with no term card can link to its acronym card instead. */
  private acronyms = new Map<string, string>();
  /** The acronym card's own spelling for a related name, if there is one. */
  acronymFor(name: string): string | undefined {
    return this.acronyms.get(name.toLowerCase());
  }

  /** Networking lessons that explain this term, so a card can say "new to this? start here". */
  readonly lessonHint = lessonHint;

  lessonsFor(term: string): LessonMeta[] {
    return lessonsForCard('term', term).slice(0, 2);
  }

  /** Opens one card in browse mode, from a related chip or a link (?q=phishing). */
  navigateToTerm(name: string, event?: Event) {
    event?.stopPropagation();
    const target = this.allTerms.find(t => t.term.toLowerCase() === name.toLowerCase());
    if (!target) return;
    this.flashcardMode = false;
    // Filters that would hide the card are cleared; otherwise the flashcard deck and its place stay as they are.
    if (this.searchText || this.selectedCategory !== 'All') {
      this.searchText = '';
      this.selectedCategory = 'All';
      this.filter();
    }
    this.expandedTerm = target.term;
    setTimeout(() => {
      document.getElementById('term-' + target.term)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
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
    return this.deck.filter(t => isDue(this.progress.card('term', t.term), now)).length;
  }

  private buildDeck() {
    this.deck = this.fcOrder === 'smart'
      ? smartOrder(this.filteredTerms, t => cardKey('term', t.term), this.progress.data().cards, Date.now())
      : [...this.filteredTerms];
  }

  private rememberCard(known: boolean) {
    const card = this.deck[this.fcIndex];
    if (card) this.progress.recordCard('term', card.term, known);
  }
}
