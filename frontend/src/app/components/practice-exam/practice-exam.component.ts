import { Component, DestroyRef, HostListener, OnDestroy, OnInit, effect, inject, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DOCUMENT, DatePipe, DecimalPipe, NgTemplateOutlet } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';
import { MatchBoardComponent } from './match-board.component';
import { LogPickComponent } from './log-pick.component';
import { CliPbqComponent } from './cli-pbq.component';
import { InvestigateComponent } from './investigate.component';
import '../../utils/cli-check';
import { ContentService } from '../../services/content.service';
import { ProgressService } from '../../services/progress.service';
import { SyncService } from '../../services/sync.service';
import { ExamMode, SavedAttempt, UnfinishedExam, mergeAttempt } from '../../utils/exam-attempt';
import { ExamRecord, isBenchmark, isBlankAttempt, studyPrefs, weakSpots } from '../../utils/progress';
import { MAX_SAVED_REVIEWS, openReview, packReview } from '../../utils/exam-review';
import { holdInView, isRestoring } from '../../utils/scroll-memory';
import { ANSWERS_VERSION, alignOldAnswers } from '../../utils/trimmed-parts';
import { portOutcomes } from '../ports/firewall-scenarios';
import { reviewCardOf } from '../ports/port-links';
import { ConceptIndex, MixupCount, conceptIndex, conceptParts, countMixups, questionMixup } from '../../utils/mixups';
import { forkJoin } from 'rxjs';
import type { TeachLink } from '../networking/lessons/teach';
import { GuessToggleComponent } from '../guess-toggle/guess-toggle.component';
import { ExhibitComponent } from './exhibit.component';
import {
  ChoiceQuestion, CliQuestion, DOMAIN_NAMES, ExamDomain, ExamQuestion, FirewallQuestion, InvestigateQuestion, LogQuestion, MatchQuestion,
  OBJECTIVE_NAMES, OrderQuestion, isPbq,
} from '../../models/exam.model';
import {
  EXAM_SPECS, ExamAnswer, ExamGrade, ExamItem, ExamLength, ExamSpec, GradedQuestion, PASSING_SCALED, lowerLabel, paceAfterPbqs,
  SeenCounts, buildExam, classified, examItem, examSize, correctIndexes, gradeExam, gradeQuestion, hasGuessParts, isAnswered, isStarted, isTypedColumn, luckyParts,
  seededRandom, shuffled, withoutGuesses,
} from '../../utils/exam-engine';
import { followUpQuestions } from '../../utils/follow-up';
import { DRILL_FAMILIES, DRILL_NAMES, DRILL_SLUG, DrillCounts, DrillFamily, drillCardKey, generatedRecordId, parseGeneratedId, savedDrillCounts } from '../../utils/drill-cards';
import { SrsCard } from '../../utils/srs';
import { buildDrill, drillMemory, drillRating, generatedQuestion, mixGenerated, optionOrder, rateFact } from './drills/drills';

/** `wrong` is answered and wrong; `blank` is left unanswered, whose answers stay hidden until answered in the review. */
type ReviewFilter = 'all' | 'wrong' | 'blank' | 'flagged' | 'guessed';
const FILTERS: readonly ReviewFilter[] = ['all', 'wrong', 'blank', 'flagged', 'guessed'];

/** How long answering waits before saving, so typing a port is not a save per key. Leaving the page saves at once. */
const SAVE_DELAY = 800;
/** Times each question has appeared in a graded attempt, so new attempts draw unseen questions first. */
const SEEN_KEY = 'sp-exam-seen';

/** One shared empty list, so a question with no answers yet does not look changed on every check. */
const NO_PICKS: string[] = [];
const NO_LINES: number[] = [];
const NO_RUNS: Record<string, string[]> = {};

@Component({
  selector: 'app-practice-exam',
  standalone: true,
  imports: [DatePipe, DecimalPipe, NgTemplateOutlet, RouterLink, MatButtonModule, MatIconModule, DragDropModule, MatchBoardComponent, LogPickComponent, CliPbqComponent, InvestigateComponent, GuessToggleComponent, ExhibitComponent],
  templateUrl: './practice-exam.component.html',
  styleUrl: './practice-exam.component.scss',
})
export class PracticeExamComponent implements OnInit, OnDestroy {
  private content = inject(ContentService);
  readonly progress = inject(ProgressService);
  private sync = inject(SyncService);
  private document = inject(DOCUMENT);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  readonly specs = EXAM_SPECS;
  readonly drillFamilies = DRILL_FAMILIES;
  readonly drillNames = DRILL_NAMES;
  readonly drillBlurbs: Record<DrillFamily, string> = {
    logs: 'Pick the malicious lines and name the attack.', risk: 'SLE, ALE, ARO, RPO, RTO, MTTR and MTBF.',
    cvss: 'Read AV, AC, PR, UI, scope and impact, then match a vector to a threat.',
    subnet: 'Work out masks, addresses and host counts yourself, forwards and backwards.',
  };
  readonly drillIcons: Record<DrillFamily, string> = { logs: 'receipt_long', risk: 'calculate', cvss: 'speed', subnet: 'grid_on' };
  readonly isTypedColumn = isTypedColumn;
  readonly lower = lowerLabel;
  readonly lengths: ExamLength[] = ['full', 'quick', 'domain', 'pbq', 'network'];
  readonly domains = [1, 2, 3, 4, 5] as ExamDomain[];
  readonly domainNames = DOMAIN_NAMES;
  readonly passingScaled = PASSING_SCALED;
  readonly maxSavedReviews = MAX_SAVED_REVIEWS;
  readonly letters = 'ABCDEFGH';

  state: 'loading' | 'intro' | 'running' | 'result' | 'error' = 'loading';
  pool: ExamQuestion[] = [];
  private byId = new Map<string, ExamQuestion>();

  length: ExamLength = 'full';
  mode: ExamMode = 'exam';
  /** The attempt as this page last saved or took it in, to tell a copy from another device or tab apart from its own. */
  private savedJson = '';
  private saveTimer?: ReturnType<typeof setTimeout>;
  /** The exam on screen was finished or discarded on another device (or tab). */
  endedElsewhere = false;

  /** The exam in progress, which may have been started on another device. */
  get saved(): SavedAttempt | null {
    const a = this.progress.unfinishedExam()?.attempt;
    return a && Object.hasOwn(this.specs, a.length) ? a : null;
  }

  seed = 0;
  items: ExamItem[] = [];
  answers: Record<string, ExamAnswer> = {};
  flagged = new Set<string>();
  /** Questions marked "I'm guessing": a right answer still scores, but is remembered as not known yet. */
  guessed = new Set<string>();
  /** Parts marked "I'm guessing" in a question with several (a rule, a prompt, a pick), by question id. */
  guessedParts: Record<string, number[]> = {};
  /** Study mode: questions whose answer has been checked (and is now locked). */
  checked = new Set<string>();

  /**
   * The results review. A question left blank in the exam (often for want of time) shows no answer: you can answer it
   * there first. Those answers are kept apart from the attempt's, so the score never changes, and saved by attempt.
   */
  private blankIds = new Set<string>();
  private retry: Record<string, ExamAnswer> = {};
  retryChecked = new Set<string>();
  private retryDirty = false;
  private retryTimer?: ReturnType<typeof setTimeout>;
  index = 0;
  deadline: number | null = null;
  secondsLeft = 0;
  /** The PBQ pack's stopwatch: milliseconds spent on each question, and when the current one came on screen (null while paused). */
  private spent: Record<string, number> = {};
  private since: number | null = null;
  showNavigator = false;
  confirmSubmit = false;

  grade: ExamGrade | null = null;
  reviewFilter: ReviewFilter = 'all';
  /** The finished attempt on show, from "?review=<time>", so a refresh or the Progress page can open it again. */
  shown: ExamRecord | null = null;
  /** A review link to an attempt whose answers are no longer kept. */
  reviewGone = false;
  /** Glossary names, for finding mix-ups in answers (see mixups.ts). */
  private concepts?: ConceptIndex;
  /** Finds the lesson part that teaches a question or card. Loaded on demand, since it brings every lesson with it. */
  private teach?: typeof import('../networking/lessons/teach');
  private timer?: ReturnType<typeof setInterval>;

  constructor() {
    // The exam in progress changed in another tab, or came in from another device.
    effect(() => {
      const u = this.progress.unfinishedExam();
      untracked(() => this.follow(u));
    });
  }

  ngOnInit() {
    import('../networking/lessons/teach').then(m => (this.teach = m));
    const asked = this.route.snapshot.queryParamMap.get('length');
    if (asked && Object.hasOwn(this.specs, asked) && asked !== 'objective' && asked !== 'followup') this.length = asked as ExamLength;
    this.askedWeak = asked === 'weak';
    const objective = this.route.snapshot.queryParamMap.get('objective');
    const domain = Number(this.route.snapshot.queryParamMap.get('domain'));
    this.content.getPracticeExam().subscribe({
      next: pool => {
        this.pool = pool;
        if (objective && pool.some(q => q.objective === objective)) {
          this.focusObjective = objective;
          this.length = 'objective';
        }
        this.byId = new Map(pool.map(q => [q.id, q]));
        if (this.length === 'weak' && !this.weakReady) this.length = 'quick';
        // A domain asked for in the address ("?length=domain&domain=4"), else the one with the weakest objective.
        this.focusDomain = this.domains.find(d => d === domain) ?? (this.weakObjectives[0]?.domain as ExamDomain | undefined) ?? 1;
        this.seen = this.loadSeen();
        this.state = 'intro';
        forkJoin([this.content.getAcronyms(), this.content.getTerms()]).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
          next: ([acronyms, terms]) => (this.concepts = conceptIndex(acronyms.map(a => a.acronym), terms.map(t => t.term))),
          error: () => undefined, // mix-ups are left out; the exam works without them
        });
        this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
          const at = Number(params.get('review'));
          const show = params.get('show') as ReviewFilter;
          const n = Number(params.get('q'));
          if (at && (at !== this.shown?.at || this.state !== 'result')) this.openPast(at, FILTERS.includes(show) ? show : null);
          else if (!at && this.state === 'result') this.showIntro();
          // "&q=12": a link from the Exam Review to one question.
          this.target = 0;
          if (at && n && this.state === 'result') this.goToQuestion(n);
        });
      },
      error: () => (this.state = 'error'),
    });
  }

  ngOnDestroy() {
    clearInterval(this.timer);
    // Leaving the page pauses the stopwatch; the attempt keeps the time spent so far.
    this.stopClock();
    this.flush();
  }

  // ── Stopwatch (PBQ pack: timed without a clock on screen, shown only on the result) ──

  /** Whether an attempt of this length is timed question by question instead of by a deadline. */
  usesStopwatch(length: ExamLength): boolean { return !!(this.specs[length] as ExamSpec).stopwatch; }
  get stopwatch(): boolean { return this.state === 'running' && this.usesStopwatch(this.length); }

  /** Runs the clock for the question on screen: never for a checked one, or while the page is hidden. */
  private startClock() {
    if (!this.stopwatch || this.since !== null || this.document.hidden || this.locked(this.item.id)) return;
    this.since = Date.now();
  }

  /** Stops the clock and adds the time to the question on screen. */
  private stopClock() {
    if (this.since === null) return;
    const id = this.items[this.index]?.id;
    if (id) this.spent[id] = (this.spent[id] ?? 0) + Math.max(0, Date.now() - this.since);
    this.since = null;
  }

  /** Time spent per question, the running stretch included. */
  private spentNow(): Record<string, number> {
    const out = { ...this.spent };
    const id = this.items[this.index]?.id;
    if (this.since !== null && id) out[id] = (out[id] ?? 0) + Math.max(0, Date.now() - this.since);
    return out;
  }

  /** Another tab or app in front, or the screen locked: the time away does not count. */
  @HostListener('document:visibilitychange')
  onVisibility() {
    if (this.document.hidden) { this.stopClock(); this.flush(); } else this.startClock();
  }

  @HostListener('window:pagehide')
  onPageHide() { this.stopClock(); this.flush(); }

  /** "12:04", or "1:02:09" past an hour. */
  clockText(seconds: number): string {
    const h = Math.floor(seconds / 3600), m = Math.floor(seconds / 60) % 60, sec = Math.floor(seconds % 60);
    const two = (n: number) => n.toString().padStart(2, '0');
    return h ? `${h}:${two(m)}:${two(sec)}` : `${m}:${two(sec)}`;
  }

  /**
   * How a finished PBQ pack went against the clock: time per PBQ with its score, the total, and what that pace leaves
   * for the rest of the real exam. Null for attempts without a stopwatch.
   */
  get timing(): { rows: { label: string; seconds: number; percent: number }[]; total: number; average: number; pace: ReturnType<typeof paceAfterPbqs> } | null {
    const secs = this.shown?.seconds;
    if (!this.grade || !secs || secs.length !== this.items.length) return null;
    const rows = this.items.map((it, i) => {
      const r = this.grade!.results[i];
      return { label: this.kindLabel(this.question(it)).replace('PBQ · ', ''), seconds: secs[i], percent: r.max ? Math.round((r.earned / r.max) * 100) : 0 };
    });
    const total = secs.reduce((a, b) => a + b, 0);
    return { rows, total, average: Math.round(total / secs.length), pace: paceAfterPbqs(total, secs.length) };
  }

  // ── Starting, saving and resuming ────────────────────────────────────────

  totalFor(length: ExamLength): number {
    const pool = this.poolFor(length);
    if (!pool) return examSize(length);
    return this.pbqsFor(length) + Math.min(pool.filter(q => !isPbq(q)).length, (this.specs[length] as ExamSpec).choices ?? 0);
  }

  /** PBQs in an attempt of this length: fewer than the spec when its pool has fewer. */
  pbqsFor(length: ExamLength): number {
    const pool = this.poolFor(length), spec = this.specs[length];
    return pool ? Math.min(pool.filter(isPbq).length, spec.pbqs) : spec.pbqs;
  }

  /** The time allowed, scaled down for a drill with fewer questions than its spec. */
  minutesFor(length: ExamLength): number {
    const spec: ExamSpec = this.specs[length];
    if (!this.poolFor(length)) return spec.minutes;
    return Math.max(5, Math.ceil((spec.minutes * this.totalFor(length)) / (spec.pbqs + (spec.choices ?? 0))));
  }

  /** The questions a drill draws on when the page chooses them (weak spots, one objective, one domain); null for the whole bank. */
  private poolFor(length: ExamLength): ExamQuestion[] | null {
    switch (length) {
      case 'weak': return this.weakPool;
      case 'objective': return this.objectivePool;
      case 'domain': return this.domainPool;
      default: return null;
    }
  }

  /** Whether the chosen length has questions to draw. */
  get canStart(): boolean { return (this.length !== 'weak' || this.weakReady) && this.totalFor(this.length) > 0; }

  // ── Objective drill ───────────────────────────────────────────────────

  /** The objective chosen on the Objectives page (from "?objective=4.6"), or null. */
  focusObjective: string | null = null;
  /** The objective of the attempt in progress, when it is an objective drill. */
  private drillObjective?: string;

  get objectivePool(): ExamQuestion[] { return this.pool.filter(q => q.objective === this.focusObjective); }
  get objectiveName(): string { return this.focusObjective ? OBJECTIVE_NAMES[this.focusObjective] ?? '' : ''; }

  // ── Domain exam ───────────────────────────────────────────────────────

  /** The domain picked for a domain exam. */
  focusDomain: ExamDomain = 1;
  /** The domain of the attempt in progress, when it is a domain exam. */
  private drillDomain?: ExamDomain;

  get domainPool(): ExamQuestion[] { return this.pool.filter(q => q.domain === this.focusDomain); }

  /** "Domain 4 exam" for a domain exam, otherwise the length's name in a sentence ("quick set"). */
  startLabel(length: ExamLength, domain?: ExamDomain): string {
    return length === 'domain' && domain ? `Domain ${domain} exam` : lowerLabel(this.specs[length].label);
  }

  /**
   * The length cards on offer: the objective drill only when an objective was chosen, and weak spots only when Today or
   * the Progress page asked for it (an attempt's own misses have the follow-up exam on its results).
   */
  get shownLengths(): ExamLength[] {
    if (this.focusObjective) return ['objective', ...this.lengths];
    return this.askedWeak && this.weakReady ? ['weak', ...this.lengths] : this.lengths;
  }

  /** The page was opened to practice weak spots ("?length=weak"). */
  private askedWeak = false;

  // ── Weak spots ────────────────────────────────────────────────────────

  /** Objectives under 75%, and the questions a weak-spots drill draws on (see weakSpots). */
  private get weak() { return weakSpots(this.progress.questions(), this.pool, isPbq); }

  /** Objectives scoring under 75% across past exams, weakest first (at most six). */
  get weakObjectives() { return this.weak.objectives; }

  /** New questions on the topics you missed first, then unseen or shaky ones in the weakest objectives (see weakQuestionRanks). */
  get weakRanks(): Map<string, number> { return this.weak.ranks; }

  get weakPool(): ExamQuestion[] {
    return [...this.weakRanks.keys()].map(id => this.byId.get(id)!).filter(Boolean);
  }

  /** Enough history for a useful weak-spots exam. */
  get weakReady(): boolean { return this.weak.ready; }

  /** Due and started facts in each endless drill (drills/drills.ts). Drills are practice, never exam scores. */
  get drills(): Record<DrillFamily, DrillCounts> { return savedDrillCounts(this.progress.lessonRecord(DRILL_SLUG)?.work, Date.now()); }

  /** What a weak-spots drill draws on, for its card. */
  get weakSummary(): string {
    const list = this.weakObjectives.map(o => o.objective).join(', ');
    return list ? `New questions on what you missed, then ${list}.` : 'New questions on what you missed.';
  }

  /** "full exam", "Domain 4 exam" and so on, for an attempt saved in the history. */
  lengthLabel(e: Pick<ExamRecord, 'length' | 'domain'>): string {
    return e.length in this.specs ? this.startLabel(e.length as ExamLength, e.domain) : 'practice exam';
  }

  readonly isBenchmark = isBenchmark;
  readonly isBlankAttempt = isBlankAttempt;
  /** Fewer than half the questions answered: graded, but not counted as a score. */
  get blank(): boolean { return isBlankAttempt({ answered: this.answeredCount, correct: this.grade?.correctCount ?? 0, total: this.items.length }); }
  /** A full exam or quick set, whose scaled score estimates the real one; anything else is a drill. */
  get benchmark(): boolean { return isBenchmark({ length: this.length }); }

  get lastExam() {
    const exams = this.progress.data().exams;
    return exams.length ? exams[exams.length - 1] : null;
  }

  seen: SeenCounts = {};
  get seenCount(): number { return this.pool.filter(q => this.seen[q.id]).length; }

  resetSeen() {
    this.seen = {};
    try { localStorage.removeItem(SEEN_KEY); } catch { /* storage unavailable */ }
  }

  private loadSeen(): SeenCounts {
    try { return JSON.parse(localStorage.getItem(SEEN_KEY) ?? '{}') as SeenCounts; } catch { return {}; }
  }

  /** Questions touched in this attempt; one never started stays unseen, so it is drawn first again. */
  private recordSeen() {
    // A generated question is new every time, so it has nothing to count.
    for (const it of this.items) if (!parseGeneratedId(it.id) && isStarted(this.question(it), this.answers[it.id])) this.seen[it.id] = (this.seen[it.id] ?? 0) + 1;
    try { localStorage.setItem(SEEN_KEY, JSON.stringify(this.seen)); } catch { /* storage unavailable */ }
  }

  /** The lesson part that teaches a question's background. */
  lessonFor(q: ExamQuestion): TeachLink | null { return this.teach?.teachQuestion(q) ?? null; }

  /** Starting replaces an unfinished attempt, so with one saved the button first asks. */
  confirmStart = false;

  start() {
    if (!this.canStart) return;
    if (this.saved && !this.confirmStart) { this.confirmStart = true; return; }
    this.confirmStart = false;
    const seed = Math.floor(Math.random() * 2 ** 31);
    this.begin({
      length: this.length, mode: this.mode, seed,
      items: this.length === 'weak'
        ? buildExam(this.weakPool, 'weak', seed, this.seen, this.weakRanks)
        : mixGenerated(buildExam(this.poolFor(this.length) ?? this.pool, this.length, seed, this.seen), id => this.byId.get(id), this.length, seed, this.drillMemories(), Date.now()),
      objective: this.length === 'objective' ? this.focusObjective ?? undefined : undefined,
      domain: this.length === 'domain' ? this.focusDomain : undefined,
      answers: {}, flagged: [], guessed: [], guessedParts: {}, checked: [],
      index: 0, deadline: this.mode === 'exam' && !this.usesStopwatch(this.length) ? Date.now() + this.minutesFor(this.length) * 60_000 : null,
      spent: this.usesStopwatch(this.length) ? {} : undefined,
    });
  }

  resume() {
    this.confirmStart = false;
    if (this.saved) this.begin(this.saved);
  }

  /** An unfinished exam whose time ran out while you were away: resuming grades it. */
  get savedExpired(): boolean { return !!this.saved?.deadline && this.saved.deadline <= Date.now(); }

  discardSaved() {
    this.confirmStart = false;
    const saved = this.saved;
    if (saved) this.progress.endExam(saved.seed);
  }

  private begin(saved: SavedAttempt) {
    // A copy, so answering never changes the stored progress behind its back.
    const a = this.withNewParts(structuredClone(saved));
    this.endedElsewhere = false;
    this.length = a.length;
    this.mode = a.mode;
    this.seed = a.seed;
    // A question removed from the bank since is dropped; the rest of the attempt and its answers stay.
    const kept = a.items?.filter(it => !!this.questionFor(it.id));
    this.items = kept?.length ? kept : buildExam(this.pool, a.length, a.seed);
    if (!this.items.length) { this.progress.endExam(a.seed); this.showIntro(); return; }
    this.answers = a.answers;
    this.flagged = new Set(a.flagged);
    this.drillObjective = a.objective;
    this.drillDomain = a.domain;
    this.guessed = new Set(a.guessed ?? []);
    this.guessedParts = { ...(a.guessedParts ?? {}) };
    this.checked = new Set(a.checked);
    this.index = Math.max(0, Math.min(a.index, this.items.length - 1));
    this.deadline = a.deadline;
    this.spent = { ...(a.spent ?? {}) };
    this.since = null;
    this.grade = null;
    this.confirmSubmit = false;
    this.reviewGone = false;
    this.state = 'running';
    this.startClock();
    this.savedJson = '';
    this.flush();
    clearInterval(this.timer);
    this.tick();
    // An attempt whose time already ran out was graded by tick().
    if (this.state === 'running' && this.deadline) this.timer = setInterval(() => this.tick(), 1000);
  }

  private tick() {
    if (!this.deadline) return;
    this.secondsLeft = Math.max(0, Math.round((this.deadline - Date.now()) / 1000));
    // A page left open in the background waits until it is looked at: the exam may be going on on another device.
    if (this.secondsLeft === 0 && !this.document.hidden) void this.timeUp();
  }

  private grading = false;

  /** Time is up. Takes in the answers made on another device first, so the grade is of the whole attempt. */
  private async timeUp() {
    if (this.grading) return;
    this.grading = true;
    try {
      this.flush();
      await this.sync.syncNow();
      this.follow(this.progress.unfinishedExam());
      if (this.state === 'running') this.submit();
    } finally {
      this.grading = false;
    }
  }

  /** Saves after a short pause, so a burst of changes is one save. */
  private save() {
    if (this.state === 'result') { this.saveRetry(); return; }
    if (this.state !== 'running') return;
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => this.flush(), SAVE_DELAY);
  }

  /** Saves now, with the progress, so the attempt survives a refresh and can be finished on another device. */
  private flush() {
    clearTimeout(this.saveTimer);
    this.saveTimer = undefined;
    this.flushRetry();
    if (this.state !== 'running') return;
    const attempt = this.snapshot();
    const json = JSON.stringify(attempt);
    if (json === this.savedJson) return;
    this.savedJson = json;
    this.progress.saveExam(attempt);
  }

  /** An attempt saved before some PBQs were cut to real-exam size, with its answers moved to their new parts. */
  private withNewParts(a: SavedAttempt): SavedAttempt {
    if ((a.v ?? 1) >= ANSWERS_VERSION) return a;
    return { ...a, ...alignOldAnswers(a.answers, a.guessedParts, id => this.questionFor(id)), v: ANSWERS_VERSION };
  }

  private snapshot(): SavedAttempt {
    return {
      v: ANSWERS_VERSION, length: this.length, mode: this.mode, seed: this.seed, items: this.items, answers: this.answers, flagged: [...this.flagged],
      objective: this.drillObjective, domain: this.drillDomain, guessed: [...this.guessed], guessedParts: this.guessedParts, checked: [...this.checked], index: this.index, deadline: this.deadline,
      spent: this.usesStopwatch(this.length) ? this.spentNow() : undefined,
    };
  }

  /**
   * Keeps the exam on screen in step with the saved one. Another device (or tab) may have moved it on: take that in,
   * with any change made here and not saved yet on top. If it was finished or discarded there, leave it.
   */
  private follow(u: UnfinishedExam | undefined) {
    if (this.state !== 'running') return;
    const a = u?.attempt;
    if (!a || a.seed !== this.seed) {
      clearTimeout(this.saveTimer);
      this.saveTimer = undefined;
      this.stopClock();
      this.showIntro();
      this.endedElsewhere = true;
      return;
    }
    if (JSON.stringify(a) === this.savedJson) return;
    const pending = this.saveTimer !== undefined;
    const next = structuredClone(pending ? mergeAttempt(this.withNewParts(a), this.snapshot()) : this.withNewParts(a));
    this.stopClock();
    const spent = this.spent;
    this.answers = next.answers;
    this.flagged = new Set(next.flagged);
    this.guessed = new Set(next.guessed ?? []);
    this.guessedParts = { ...(next.guessedParts ?? {}) };
    this.checked = new Set(next.checked);
    const index = Math.max(0, Math.min(next.index, this.items.length - 1));
    if (index !== this.index) this.document.querySelector('mat-sidenav-content')?.scrollTo({ top: 0 });
    this.index = index;
    this.spent = { ...next.spent };
    for (const [id, ms] of Object.entries(spent)) this.spent[id] = Math.max(this.spent[id] ?? 0, ms);
    this.startClock();
    this.savedJson = JSON.stringify(a);
    if (pending) this.flush();
  }

  // ── Navigation ─────────────────────────────────────────────────────────

  get item(): ExamItem { return this.items[this.index]; }
  get current(): ExamQuestion { return this.questionFor(this.item.id)!; }
  question(item: ExamItem): ExamQuestion { return this.questionFor(item.id)!; }

  /** A bank question, or a generated one rebuilt from its id (kept, so it is built once). */
  private questionFor(id: string): ExamQuestion | undefined {
    const known = this.byId.get(id);
    if (known) return known;
    const made = generatedQuestion(id);
    if (made) this.byId.set(id, made);
    return made ?? undefined;
  }

  /** Every question grading may need: the bank plus the generated ones built so far. */
  private get gradePool(): ExamQuestion[] { return [...this.byId.values()]; }

  /** The drills' fact cards, so an exam asks the generated facts that are due first. */
  private drillMemories(): Record<DrillFamily, Record<string, SrsCard>> {
    const work = this.progress.lessonRecord(DRILL_SLUG)?.work;
    return Object.fromEntries(DRILL_FAMILIES.map(f => [f, drillMemory(work, f)])) as Record<DrillFamily, Record<string, SrsCard>>;
  }

  go(i: number) {
    const next = Math.max(0, Math.min(this.items.length - 1, i));
    if (next !== this.index) this.document.querySelector('mat-sidenav-content')?.scrollTo({ top: 0 });
    this.stopClock();
    this.index = next;
    this.startClock();
    this.showNavigator = false;
    this.flush();
  }

  toggleFlag(id: string) {
    this.flagged.has(id) ? this.flagged.delete(id) : this.flagged.add(id);
    this.save();
  }

  /** Locked once a study-mode answer is checked: the point is to decide before seeing the result. */
  toggleGuess(id: string) {
    if (this.locked(id)) return;
    this.guessed.has(id) ? this.guessed.delete(id) : this.guessed.add(id);
    this.save();
  }

  /** Part toggles show while the whole question is not marked as a guess, which already covers every part. */
  showsPartGuess(q: ExamQuestion): boolean { return this.state !== 'result' && hasGuessParts(q) && !this.guessed.has(q.id); }
  partGuessed(id: string, part: number): boolean { return !this.guessed.has(id) && (this.guessedParts[id]?.includes(part) ?? false); }
  partsGuessed(id: string): number[] { return this.guessed.has(id) ? NO_LINES : this.guessedParts[id] ?? NO_LINES; }

  togglePartGuess(id: string, part: number) {
    if (this.locked(id)) return;
    this.setPartGuess(id, part, !this.partGuessed(id, part));
    this.save();
  }

  private setPartGuess(id: string, part: number, on: boolean) {
    const parts = new Set(this.guessedParts[id] ?? []);
    on ? parts.add(part) : parts.delete(part);
    if (parts.size) this.guessedParts = { ...this.guessedParts, [id]: [...parts].sort((x, y) => x - y) };
    else { const { [id]: _, ...rest } = this.guessedParts; this.guessedParts = rest; }
  }

  /** Marked as a guess, whole or in part. */
  isGuessed(id: string): boolean { return this.guessed.has(id) || !!this.guessedParts[id]?.length; }
  get guessedCount(): number { return this.items.filter(it => this.isGuessed(it.id)).length; }

  /** A guess that was right: the whole question marked and some of it right, or a marked part that was right. */
  luckyGuess(q: ExamQuestion, g: GradedQuestion): boolean {
    return this.guessed.has(q.id) ? g.earned > 0 : luckyParts(q, g, this.partsGuessed(q.id)) > 0;
  }

  get answeredCount(): number {
    return this.items.filter(it => isAnswered(this.question(it), this.answers[it.id])).length;
  }

  navLabel(it: ExamItem): string {
    return { answered: 'answered', partial: 'started', empty: 'not answered' }[this.navState(it)];
  }

  navState(it: ExamItem): 'answered' | 'partial' | 'empty' {
    const q = this.question(it), a = this.answers[it.id];
    return isAnswered(q, a) ? 'answered' : isStarted(q, a) ? 'partial' : 'empty';
  }

  get timerText(): string {
    const m = Math.floor(this.secondsLeft / 60), s = this.secondsLeft % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  }

  // ── Answering ──────────────────────────────────────────────────────────

  locked(id: string): boolean {
    // In the results review, only a question left blank can be answered, until it is checked.
    if (this.state === 'result') return !this.blankIds.has(id) || this.retryChecked.has(id);
    return this.checked.has(id);
  }
  /** Where a question's answer lives: the review's own for one left blank in the exam, otherwise the attempt's. */
  private slot(id: string): Record<string, ExamAnswer> { return this.state === 'result' && this.blankIds.has(id) ? this.retry : this.answers; }
  private ans(id: string): ExamAnswer | undefined { return this.slot(id)[id]; }
  private answerFor(id: string): ExamAnswer { return (this.slot(id)[id] ??= {}); }

  asChoice(q: ExamQuestion): ChoiceQuestion { return q as ChoiceQuestion; }
  asFirewall(q: ExamQuestion): FirewallQuestion { return q as FirewallQuestion; }
  asMatch(q: ExamQuestion): MatchQuestion { return q as MatchQuestion; }
  asOrder(q: ExamQuestion): OrderQuestion { return q as OrderQuestion; }
  asLogs(q: ExamQuestion): LogQuestion { return q as LogQuestion; }
  asCli(q: ExamQuestion): CliQuestion { return q as CliQuestion; }
  /** Whether any task of a command PBQ is answered by picking from a list rather than typing. */
  cliHasPicks(q: ExamQuestion): boolean { return (q as CliQuestion).tasks.some(t => !!t.options); }
  asInvestigation(q: ExamQuestion): InvestigateQuestion { return q as InvestigateQuestion; }

  needed(q: ChoiceQuestion): number { return correctIndexes(q).length; }

  chosen(id: string, option: number): boolean { return this.ans(id)?.choices?.includes(option) ?? false; }

  choose(q: ChoiceQuestion, option: number) {
    if (this.locked(q.id)) return;
    const a = this.answerFor(q.id);
    if (q.kind === 'single') a.choices = [option];
    else {
      const set = new Set(a.choices ?? []);
      if (set.has(option)) { set.delete(option); this.setPartGuess(q.id, option, false); }
      else set.add(option);
      a.choices = [...set];
    }
    this.save();
  }

  cell(id: string, row: number, col: string): string { return this.ans(id)?.cells?.[row]?.[col] ?? ''; }
  setCell(id: string, row: number, col: string, value: string) {
    if (this.locked(id)) return;
    const a = this.answerFor(id);
    a.cells ??= [];
    a.cells[row] = { ...(a.cells[row] ?? {}), [col]: value };
    this.save();
  }

  picksOf(id: string): string[] { return this.ans(id)?.picks ?? NO_PICKS; }
  setPick(id: string, i: number, value: string) {
    if (this.locked(id)) return;
    const a = this.answerFor(id);
    a.picks ??= [];
    a.picks[i] = value;
    this.save();
  }

  linesOf(id: string): number[] { return this.ans(id)?.lines ?? NO_LINES; }
  toggleLine(id: string, i: number) {
    if (this.locked(id)) return;
    const a = this.answerFor(id);
    const lines = new Set(a.lines ?? []);
    if (lines.has(i)) { lines.delete(i); this.setPartGuess(id, i, false); }
    else lines.add(i);
    a.lines = [...lines].sort((x, y) => x - y);
    this.save();
  }
  /** An investigation's flows: their guess parts come after the classified hosts. */
  toggleFlow(q: InvestigateQuestion, i: number) {
    if (this.locked(q.id)) return;
    const a = this.answerFor(q.id);
    const lines = new Set(a.lines ?? []);
    if (lines.has(i)) { lines.delete(i); this.setPartGuess(q.id, classified(q).length + i, false); }
    else lines.add(i);
    a.lines = [...lines].sort((x, y) => x - y);
    this.save();
  }

  /** Terminal commands are kept even once a question is checked: exploring does not change the answer. */
  runsOf(id: string, host = ''): string[] { return this.ans(id)?.runs?.[host] ?? NO_PICKS; }
  allRunsOf(id: string): Record<string, string[]> { return this.ans(id)?.runs ?? NO_RUNS; }
  setRuns(id: string, host: string, runs: string[]) {
    const a = this.answerFor(id);
    a.runs = { ...(a.runs ?? {}), [host]: runs };
    this.save();
  }
  openOf(id: string): string[] { return this.ans(id)?.open ?? NO_PICKS; }
  setOpen(id: string, open: string[]) { this.answerFor(id).open = open; this.save(); }
  viewOf(id: string): string { return this.ans(id)?.view ?? ''; }
  setView(id: string, view: string) { this.answerFor(id).view = view; this.save(); }

  attackOf(id: string): number | undefined { return this.ans(id)?.choices?.[0]; }
  setAttack(id: string, option: number) {
    if (this.locked(id)) return;
    this.answerFor(id).choices = [option];
    this.save();
  }

  orderOf(q: OrderQuestion): number[] {
    // By id, not the question on screen: the results review shows many.
    return this.ans(q.id)?.order ?? this.items.find(it => it.id === q.id)?.itemOrder ?? q.items.map((_, i) => i);
  }
  private setOrder(q: OrderQuestion, order: number[]) {
    if (this.locked(q.id)) return;
    this.answerFor(q.id).order = order;
    this.save();
  }
  dropOrder(q: OrderQuestion, e: CdkDragDrop<number[]>) {
    const order = [...this.orderOf(q)];
    moveItemInArray(order, e.previousIndex, e.currentIndex);
    this.setOrder(q, order);
  }
  move(q: OrderQuestion, pos: number, delta: number) {
    const order = [...this.orderOf(q)], to = pos + delta;
    if (to < 0 || to >= order.length) return;
    [order[pos], order[to]] = [order[to], order[pos]];
    this.setOrder(q, order);
  }
  /** An untouched ordering PBQ counts as answered once the learner confirms the starting order is their answer. */
  keepOrder(q: OrderQuestion) { this.setOrder(q, [...this.orderOf(q)]); }

  hasOrder(id: string): boolean { return !!this.ans(id)?.order; }

  answered(q: ExamQuestion): boolean { return isAnswered(q, this.ans(q.id)); }

  // ── Study mode checking and grading ─────────────────────────────────────

  check(q: ExamQuestion) {
    if (q.kind === 'order' && !this.ans(q.id)?.order) this.keepOrder(q);
    this.checked.add(q.id);
    // Reading the explanations is not time the real exam would take.
    if (q.id === this.item.id) this.stopClock();
    this.flush();
  }

  graded(q: ExamQuestion, item?: ExamItem): GradedQuestion {
    return gradeQuestion(q, this.ans(q.id), item);
  }

  // ── Answering a blank question in the results review ──────────────────

  isBlank(id: string): boolean { return this.blankIds.has(id); }
  get blankCount(): number { return this.blankIds.size; }

  /** Shows the answer and explanations of a question left blank, once it has been answered in the review. */
  checkRetry(q: ExamQuestion) {
    if (q.kind === 'order' && !this.ans(q.id)?.order) this.keepOrder(q);
    this.retryChecked = new Set(this.retryChecked).add(q.id);
    this.saveRetry();
    this.flushRetry();
  }

  private saveRetry() {
    this.retryDirty = true;
    clearTimeout(this.retryTimer);
    this.retryTimer = setTimeout(() => this.flushRetry(), SAVE_DELAY);
  }

  private flushRetry() {
    clearTimeout(this.retryTimer);
    this.retryTimer = undefined;
    if (!this.retryDirty || !this.shown) return;
    this.retryDirty = false;
    this.progress.saveExamRetry(this.shown.at, { answers: this.retry, checked: [...this.retryChecked], v: ANSWERS_VERSION });
  }

  /** Sets up the review of a graded attempt: which questions were left blank, and what has been answered here since. */
  private startReview(filter: ReviewFilter | null) {
    this.blankIds = new Set(this.items.filter(it => !isStarted(this.question(it), this.answers[it.id])).map(it => it.id));
    const saved = this.shown ? this.progress.examRetry(this.shown.at) : undefined;
    const answers = structuredClone(saved?.answers ?? {});
    this.retry = saved && (saved.v ?? 1) < ANSWERS_VERSION ? alignOldAnswers(answers, {}, id => this.questionFor(id)).answers : answers;
    this.retryChecked = new Set((saved?.checked ?? []).filter(id => this.blankIds.has(id)));
    this.reviewFilter = filter ?? (this.wrongCount ? 'wrong' : this.blankCount ? 'blank' : 'all');
  }

  submit() {
    if (this.state !== 'running') return;
    clearInterval(this.timer);
    clearTimeout(this.saveTimer);
    this.saveTimer = undefined;
    this.stopClock();
    const seconds = this.usesStopwatch(this.length) ? this.items.map(it => Math.round((this.spent[it.id] ?? 0) / 1000)) : undefined;
    this.deadline = null;
    this.grade = gradeExam(this.gradePool, this.items, this.answers);
    this.recordSeen();
    const g = this.grade;
    const review = packReview(this.items, id => this.questionFor(id), this.answers, this.flagged, this.guessed, this.guessedParts);
    const byDomain = Object.fromEntries(this.domains.map(d => [d, g.byDomain[d].max ? Math.round((g.byDomain[d].earned / g.byDomain[d].max) * 100) : null]));
    const at = this.progress.recordExam(
      {
        length: this.length, mode: this.mode, scaled: g.scaled, percent: Math.round(g.percent), correct: g.correctCount,
        total: this.items.length, byDomain: byDomain as Record<ExamDomain, number | null>,
        guessedRight: this.guessedRight, knownScaled: this.knownScaled, objective: this.drillObjective, domain: this.drillDomain,
        answered: this.answeredCount, review, ...(seconds ? { seconds } : {}),
      },
      // A right answer marked as a guess is remembered as not known, so it stays in the weak spots. A question left
      // unanswered says nothing about what you know, so it is not remembered at all and comes back as unseen.
      this.items.flatMap((it, i) => (this.answered(this.question(it))
        ? [{ id: this.recordId(it.id), correct: g.results[i].correct && !this.isGuessed(it.id), credit: this.credit(it, g.results[i]) }] : [])),
    );
    this.rateGenerated(g.results);
    // The ports typed in firewall tables count on the Ports trainer's cards, as a written scenario's do there.
    this.progress.recordCards('ref', this.items.flatMap(it => {
      const q = this.question(it);
      if (q.kind !== 'firewall' || !this.answered(q)) return [];
      const lucky = (row: number) => this.guessed.has(q.id) || this.partGuessed(q.id, row);
      return portOutcomes(q, this.answers[q.id]?.cells, lucky).flatMap(o => {
        const name = reviewCardOf(o.port);
        return name ? [{ name, known: o.right }] : [];
      });
    }));
    // The flashcards behind each mix-up come first in Review.
    if (this.concepts) {
      const index = this.concepts;
      this.progress.recordMixups([...new Set(this.items.flatMap(it => questionMixup(this.question(it), this.answers[it.id], index).cards))]);
    }
    this.state = 'result';
    this.confirmStart = false;
    this.progress.endExam(this.seed);
    this.shown = this.progress.data().exams.find(e => e.at === at) ?? null;
    this.startReview(null);
    this.router.navigate([], { relativeTo: this.route, queryParams: { review: at }, replaceUrl: true });
  }

  /** The id a question's result is kept under: generated questions share one record per fact ("gen-risk-sle"). */
  private recordId(id: string): string {
    const g = parseGeneratedId(id);
    return g ? generatedRecordId(g.family, g.fact) : id;
  }

  /**
   * Generated questions answered in an exam rate their facts as the drills do, so the drills and Today's reviews know
   * what the exam showed. A question left unanswered says nothing, and any guess counts as not known.
   */
  private rateGenerated(results: GradedQuestion[]) {
    const now = Date.now();
    const prefs = studyPrefs(this.progress.data());
    const memories = this.drillMemories();
    const cards: Record<string, SrsCard> = {};
    this.items.forEach((it, i) => {
      const g = parseGeneratedId(it.id), q = this.question(it);
      if (!g || !this.answered(q) || !results[i]) return;
      const key = drillCardKey(g.family, g.fact);
      const guessed = this.isGuessed(it.id) || !!this.guessedParts[it.id]?.length;
      cards[key] = rateFact(cards[key] ?? memories[g.family][g.fact], drillRating(q, results[i], guessed), now, { ...prefs, id: key });
    });
    if (Object.keys(cards).length) this.progress.setLessonWorks(DRILL_SLUG, cards);
  }

  /** Opens a finished attempt again from its saved answers, graded against today's questions. */
  private openPast(at: number, filter: ReviewFilter | null) {
    // Answers given in the review open now belong to it, so they are saved before another attempt opens.
    this.flushRetry();
    const record = this.progress.data().exams.find(e => e.at === at);
    const opened = record?.review ? openReview(record.review, id => this.questionFor(id)) : null;
    if (!record || !opened) {
      this.reviewGone = true;
      this.showIntro();
      return;
    }
    clearInterval(this.timer);
    this.shown = record;
    this.length = record.length in this.specs ? record.length as ExamLength : 'full';
    this.mode = record.mode;
    this.drillObjective = record.objective;
    this.drillDomain = record.domain;
    this.items = opened.items;
    this.answers = opened.answers;
    this.flagged = opened.flagged;
    this.guessed = opened.guessed;
    this.guessedParts = opened.guessedParts;
    this.checked = new Set();
    this.grade = gradeExam(this.gradePool, this.items, this.answers);
    this.startReview(filter);
    this.reviewGone = false;
    this.state = 'result';
    this.document.querySelector('mat-sidenav-content')?.scrollTo({ top: 0 });
  }

  /** The review list shown; kept in the address so a refresh shows the same list. */
  /** The question a link opened (its number in the attempt), outlined in the review; 0 for none. */
  target = 0;

  /** Shows one question of the attempt on show, in the list it belongs to, and scrolls to it. */
  private goToQuestion(n: number) {
    const item = this.items[n - 1];
    if (!item || !this.grade) return;
    const q = this.question(item);
    const g = this.grade.results[n - 1];
    this.reviewFilter = this.blankIds.has(q.id) ? 'blank' : !g.correct ? 'wrong' : this.isGuessed(q.id) ? 'guessed' : 'all';
    this.target = n;
    // Back, Forward or a refresh put back where you had scrolled to instead.
    if (!isRestoring()) holdInView(() => this.document.getElementById(`q${n}`));
  }

  setFilter(f: ReviewFilter) {
    this.reviewFilter = f;
    this.target = 0;
    if (this.shown) this.router.navigate([], { relativeTo: this.route, queryParams: { review: this.shown.at, show: f }, replaceUrl: true });
  }

  /** The share of a question's points you knew: guessed answers and right guessed parts earn nothing. */
  private credit(it: ExamItem, g: GradedQuestion): number {
    if (this.guessed.has(it.id) || !g.max) return 0;
    const parts = this.partsGuessed(it.id);
    if (!parts.length) return g.earned / g.max;
    const q = this.question(it);
    return gradeQuestion(q, withoutGuesses(q, this.answers[it.id], parts), it).earned / g.max;
  }

  /** The Finish button: asks first, with the question in view and its answer button focused. */
  askFinish() {
    this.confirmSubmit = true;
    setTimeout(() => {
      const box = this.document.querySelector<HTMLElement>('.confirm');
      box?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      box?.querySelector<HTMLElement>('.grade-btn')?.focus({ preventScroll: true });
    });
  }

  closeFinish(e: Event) {
    e.preventDefault();
    this.confirmSubmit = false;
  }

  backToIntro() {
    this.showIntro();
    this.router.navigate([], { relativeTo: this.route, queryParams: {} });
  }

  private showIntro() {
    this.flushRetry();
    clearInterval(this.timer);
    this.since = null;
    this.confirmStart = false;
    this.state = 'intro';
    this.grade = null;
    this.items = [];
    this.shown = null;
    this.endedElsewhere = false;
    // An attempt opened from the Progress page may have been a drill that is not on offer here.
    if (!this.shownLengths.includes(this.length)) this.length = 'full';
    if (this.length === 'weak' && !this.weakReady) this.length = 'quick';
  }

  domainPercent(d: ExamDomain): number | null {
    const s = this.grade?.byDomain[d];
    return s && s.max ? Math.round((s.earned / s.max) * 100) : null;
  }

  get reviewList(): { item: ExamItem; q: ExamQuestion; g: GradedQuestion; n: number }[] {
    if (!this.grade) return [];
    return this.items
      .map((item, i) => ({ item, q: this.question(item), g: this.grade!.results[i], n: i + 1 }))
      .filter(r => {
        switch (this.reviewFilter) {
          case 'wrong': return !r.g.correct && !this.blankIds.has(r.q.id);
          case 'blank': return this.blankIds.has(r.q.id);
          case 'flagged': return this.flagged.has(r.q.id);
          case 'guessed': return this.isGuessed(r.q.id);
          default: return true;
        }
      });
  }

  /** Questions with a right (or partly right) answer, or a right part, that was marked as a guess. */
  get guessedRight(): number {
    return this.grade ? this.items.filter((it, i) => this.luckyGuess(this.question(it), this.grade!.results[i])).length : 0;
  }

  /** The scaled score counting only what you knew: guessed answers and guessed parts are taken out and graded as blank. */
  get knownScaled(): number {
    if (!this.grade) return 0;
    const known: Record<string, ExamAnswer> = {};
    for (const it of this.items) {
      const a = this.answers[it.id];
      if (!a || this.guessed.has(it.id)) continue;
      const k = withoutGuesses(this.question(it), a, this.partsGuessed(it.id));
      if (k) known[it.id] = k;
    }
    return gradeExam(this.gradePool, this.items, known).scaled;
  }

  /** The attempt's mix-ups: a wrong pick naming one concept where the right answer named another. */
  get mixups(): MixupCount[] {
    if (!this.grade || !this.concepts) return [];
    if (this.mixupCache?.grade === this.grade && this.mixupCache.index === this.concepts) return this.mixupCache.list;
    const index = this.concepts, at = this.shown?.at ?? 0;
    const list = countMixups(this.items.flatMap(it => questionMixup(this.question(it), this.answers[it.id], index).pairs.map(p => ({ ...p, at }))));
    this.mixupCache = { grade: this.grade, index, list };
    return list;
  }
  private mixupCache?: { grade: ExamGrade; index: ConceptIndex; list: MixupCount[] };

  /**
   * The lesson parts that teach what this attempt got wrong or only guessed right, most questions first. Each
   * question goes to one part (see teach.ts).
   */
  get studyList(): { link: TeachLink; questions: string[] }[] {
    if (!this.grade || !this.teach) return [];
    if (this.studyCache?.grade === this.grade && this.studyCache.checked === this.retryChecked) return this.studyCache.list;
    const list = this.teach.teachMissed(this.missedQuestions);
    this.studyCache = { grade: this.grade, checked: this.retryChecked, list };
    return list;
  }
  private studyCache?: { grade: ExamGrade; checked: Set<string>; list: { link: TeachLink; questions: string[] }[] };

  /** The attempt's questions answered wrong or guessed right, in exam order. */
  private get missedQuestions(): ExamQuestion[] {
    if (!this.grade) return [];
    return this.items
      .map((it, i) => ({ it, q: this.question(it), g: this.grade!.results[i] }))
      // A question left blank counts once it has been answered wrong in the review.
      .filter(({ it, q, g }) => this.blankIds.has(q.id) ? this.retryChecked.has(q.id) && !this.graded(q, it).correct : !g.correct || this.luckyGuess(q, g))
      .map(({ q }) => q);
  }

  /** How many questions the study list covers. */
  get studyCount(): number { return this.studyList.reduce((n, s) => n + s.questions.length, 0); }

  /** Saves this attempt's parts as the Exam Review module, just before the link opens it. */
  startExamReview() {
    // An attempt with nothing answered is not saved, so its review has no results to go back to.
    const at = this.shown?.at ?? Date.now();
    const number = new Map(this.items.map((it, i) => [this.question(it).id, i + 1]));
    this.progress.openExamReview({ at, parts: this.studyList.map(s => [
      `${s.link.slug}#${s.link.partTitle}`, s.questions.length,
      // Numbers only for a saved attempt, whose review the links can open.
      ...(this.shown ? [s.questions.map(id => number.get(id) ?? 0).filter(n => n > 0).sort((x, y) => x - y)] : []),
    ] as [string, number, number[]?]) });
  }

  // ── Follow-up exam ────────────────────────────────────────────────────

  /**
   * What a follow-up exam on this attempt asks (see followUpQuestions): new questions on the lesson parts it missed or
   * guessed, wrong answers before right guesses, never one of its own questions. A generated question missed is asked
   * again as a new one on the same fact.
   */
  get followUp(): { bank: ExamQuestion[]; generated: ExamQuestion[]; count: number; minutes: number } {
    if (this.followCache?.grade === this.grade && this.followCache.checked === this.retryChecked) return this.followCache.plan;
    const spec: ExamSpec = this.specs.followup;
    const size = examSize('followup');
    const results = new Map(this.items.map((it, i) => [it.id, this.grade?.results[i]]));
    const missed = [...this.missedQuestions].sort((a, b) => Number(!!results.get(a.id)?.correct) - Number(!!results.get(b.id)?.correct));
    const generated = missed.filter(q => parseGeneratedId(q.id)).slice(0, size);
    const bank = followUpQuestions(missed.filter(q => !parseGeneratedId(q.id)), this.pool, this.progress.questions(), isPbq,
      new Set(this.items.map(it => it.id)), size - generated.length, Math.max(0, spec.pbqs - generated.filter(isPbq).length));
    const count = bank.length + generated.length;
    const plan = { bank, generated, count, minutes: Math.max(5, Math.ceil((spec.minutes * count) / size)) };
    this.followCache = { grade: this.grade, checked: this.retryChecked, plan };
    return plan;
  }
  private followCache?: { grade: ExamGrade | null; checked: Set<string>; plan: PracticeExamComponent['followUp'] };

  /** Starting a follow-up replaces an unfinished attempt, so with one saved its button first asks. */
  confirmFollowUp = false;

  startFollowUp() {
    const plan = this.followUp;
    if (!plan.count) return;
    if (this.saved && !this.confirmFollowUp) { this.confirmFollowUp = true; return; }
    this.confirmFollowUp = false;
    const seed = Math.floor(Math.random() * 2 ** 31);
    const rand = seededRandom(seed);
    // A missed generated question comes back as a new one on the same fact, built from a seed of its own.
    const generated = plan.generated.flatMap(q => {
      const g = parseGeneratedId(q.id), qSeed = Math.floor(rand() * 2 ** 31);
      const made = g ? buildDrill(g.family, g.fact, qSeed) : null;
      return made ? [{ q: made, item: { id: made.id, optionOrder: optionOrder(made, qSeed) } as ExamItem }] : [];
    });
    const all = [...plan.bank.map(q => ({ q, item: examItem(q, rand) })), ...generated];
    // PBQs first, as on the real exam.
    const items = [...shuffled(all.filter(x => isPbq(x.q)), rand), ...shuffled(all.filter(x => !isPbq(x.q)), rand)].map(x => x.item);
    // Answers given in this review are saved before the follow-up takes the page.
    this.flushRetry();
    this.shown = null;
    this.begin({
      length: 'followup', mode: this.mode, seed, items,
      answers: {}, flagged: [], guessed: [], guessedParts: {}, checked: [],
      index: 0, deadline: this.mode === 'exam' ? Date.now() + plan.minutes * 60_000 : null,
    });
    this.router.navigate([], { relativeTo: this.route, queryParams: {} });
    this.document.querySelector('mat-sidenav-content')?.scrollTo({ top: 0 });
  }

  /** The lesson part that teaches a concept, for a mix-up. */
  conceptLesson(key: string): TeachLink | null { return this.teach?.teachCard(conceptParts(key)) ?? null; }

  /** Where a concept's flashcard is: its deck page, searched for it. */
  conceptLink(key: string) {
    const c = conceptParts(key);
    return { path: c.kind === 'acr' ? '/acronyms' : '/terms', name: c.name };
  }


  /** Answered and wrong: a question left blank is counted apart (`blankCount`). */
  get wrongCount(): number { return this.grade ? this.items.filter((it, i) => !this.grade!.results[i].correct && !this.blankIds.has(it.id)).length : 0; }

  kindLabel(q: ExamQuestion): string {
    switch (q.kind) {
      case 'firewall': return 'PBQ · Firewall rules';
      case 'match': return 'PBQ · Configure / match';
      case 'order': return 'PBQ · Sequence';
      case 'logs': return 'PBQ · Log analysis';
      case 'cli': return 'PBQ · Linux commands';
      case 'investigate': return 'PBQ · Investigation';
      case 'multi': return `Select ${this.needed(q)}`;
      default: return 'Multiple choice';
    }
  }
}
