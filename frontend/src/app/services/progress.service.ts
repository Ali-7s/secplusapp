import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import {
  CardKind, CardRecord, DAYS_KEPT, ExamRecord, LessonRecord, ProgressData, QuestionRecord, capDues, capReviews, liveMixups, countPortDay,
  countedQuestions, mixupWaiting, newCardsLeft, noNewToday, parseProgress, portAnswersBetween, recordQuestion, studyPrefs,
} from '../utils/progress';
import { cardTime } from '../utils/budget';
import { Rating, answerOutsideQueue, bringForward, clampRetention, dayKey, newCardsPausedFor, schedule } from '../utils/srs';
import { ScrollSpot, sameSpot } from '../utils/scroll-spot';
import { mergeProgress, stableStringify } from '../utils/sync';
import { SavedAttempt, UnfinishedExam, endAttempt, keepAttempt, parseAttempt } from '../utils/exam-attempt';
import { EXAM_REVIEW_SLUG, ExamRetry, REVIEW_PLAN_KEY, RETRY_PREFIX, ReviewPlan, isExamRetry, isReviewPlan, retryKey } from '../utils/review-module';

const KEY = 'sp-progress';
/** Where earlier builds kept the exam in progress, on this device only. */
const OLD_EXAM_KEY = 'sp-exam';

export type { CardKind };
export const cardKey = (kind: CardKind, name: string) => `${kind}:${name}`;

/**
 * The app's memory. Progress lives in this browser's localStorage under "sp-progress", so studying works offline
 * and every answer saves instantly. With sync on (SyncService) an encrypted copy keeps every device alike.
 *
 * Each open tab holds its own copy and writes the whole of it back on every change, so two tabs would overwrite each
 * other's work. Instead, when another tab saves, this one combines that copy with its own, by the same rules sync uses.
 */
@Injectable({ providedIn: 'root' })
export class ProgressService {
  private readonly state = signal<ProgressData>(capDues(parseProgress(this.read(KEY))));
  readonly data = this.state.asReadonly();
  readonly hasProgress = computed(() => {
    const d = this.state();
    return d.exams.length > 0 || Object.keys(d.questions).length > 0 || Object.keys(d.cards).length > 0 || Object.keys(d.lessons).length > 0;
  });
  /** Practice exam question records, without the ones only a blank attempt made (see countedQuestions). */
  readonly questions = computed<Record<string, QuestionRecord>>(() => countedQuestions(this.state()));
  private askedToPersist = false;
  /** Counts changes made on this device, so sync knows when there is something to send. */
  readonly changes = signal(0);
  /** A save to this browser's storage failed (storage full or blocked): progress made now is lost on a refresh. */
  readonly saveFailed = signal(false);
  /** The practice exam in progress, on this device or another. */
  readonly unfinishedExam = computed<UnfinishedExam | undefined>(() => this.state().unfinished);

  constructor() {
    const onStorage = (e: StorageEvent) => this.fromOtherTab(e);
    window.addEventListener('storage', onStorage);
    inject(DestroyRef).onDestroy(() => window.removeEventListener('storage', onStorage));
    this.moveOldExam();
  }

  // ── The practice exam in progress ─────────────────────────────────────

  /** Saves the exam in progress, so a refresh or another device carries on with it. Starting another ends this one. */
  saveExam(attempt: SavedAttempt) {
    const copy = structuredClone(attempt);
    this.update(d => { d.unfinished = keepAttempt(d.unfinished, copy, Date.now()); });
  }

  /** Ends an exam in progress, finished or discarded, on every device. */
  endExam(seed: number) {
    this.update(d => { d.unfinished = endAttempt(d.unfinished, seed, Date.now()); });
  }

  /** Earlier builds kept the exam in progress on this device only, under "sp-exam": move it to the synced progress. */
  private moveOldExam() {
    const raw = this.read(OLD_EXAM_KEY);
    if (raw === null) return;
    let old: SavedAttempt | undefined;
    try { old = parseAttempt(JSON.parse(raw)); } catch { /* unreadable: dropped */ }
    if (old && !this.state().unfinished?.attempt) this.saveExam(old);
    try { localStorage.removeItem(OLD_EXAM_KEY); } catch { /* storage unavailable */ }
  }

  // ── Recording ─────────────────────────────────────────────────────────

  /** A graded practice exam, plus the result of every question in it. */
  /** Records a graded attempt and returns its time, which identifies it for a later review. */
  recordExam(exam: Omit<ExamRecord, 'at'>, results: { id: string; correct: boolean; credit?: number }[]): number {
    const now = Date.now();
    this.update(d => {
      d.exams = capReviews([...d.exams, { ...exam, at: now }]);
      for (const r of results) d.questions[r.id] = recordQuestion(d.questions[r.id], r.correct, now, r.credit);
      this.studied(d, now, results.length);
    });
    return now;
  }

  /**
   * Flashcards a practice exam showed you mixing up (see mixups.ts): studied ones are due at once, and Review shows
   * them all first until each is answered again.
   */
  recordMixups(keys: readonly string[]) {
    if (!keys.length) return;
    const now = Date.now();
    this.update(d => {
      const flagged = { ...d.mixups };
      for (const key of keys) {
        flagged[key] = now;
        if (d.cards[key]) d.cards[key] = bringForward(d.cards[key], now);
      }
      d.mixups = liveMixups(flagged, d.cards);
    });
  }

  /**
   * A flashcard rated in flip mode (got it is Good, still learning is Again), or a Quick Check answered
   * right or wrong. These happen outside Review mode's queue, so remembering a card early never pushes it out.
   */
  recordCard(kind: CardKind, name: string, known: boolean) {
    const key = cardKey(kind, name);
    const now = Date.now();
    this.update(d => {
      d.cards[key] = answerOutsideQueue(d.cards[key], known ? 'good' : 'again', now, { ...studyPrefs(d), id: key });
      this.studied(d, now);
    });
  }

  /**
   * Several cards answered at once somewhere other than Review mode, such as the ports a checked firewall table
   * asked about. An answer marked `review` was typed, checked and tested the whole card, so it counts as a review
   * even when the card was not due yet; the others follow the rule above.
   */
  recordCards(kind: CardKind, answers: { name: string; known: boolean; review?: boolean }[]) {
    if (!answers.length) return;
    const now = Date.now();
    this.update(d => {
      for (const a of answers) {
        const key = cardKey(kind, a.name);
        const opts = { ...studyPrefs(d), id: key };
        d.cards[key] = a.review ? schedule(d.cards[key], a.known ? 'good' : 'again', now, opts) : answerOutsideQueue(d.cards[key], a.known ? 'good' : 'again', now, opts);
      }
      this.studied(d, now, answers.length);
    });
  }

  /** An answer in Review mode. A card seen for the first time counts toward today's new-card limit. */
  answerCard(kind: CardKind, name: string, rating: Rating) {
    const key = cardKey(kind, name);
    const now = Date.now();
    this.update(d => {
      if (!d.cards[key]) {
        this.rollDay(d, now);
        d.review.newToday[kind]++;
      }
      d.cards[key] = schedule(d.cards[key], rating, now, { ...studyPrefs(d), id: key });
      this.studied(d, now);
    });
  }

  /** The exam date the Today page plans toward ("2026-12-15"), or null to clear it. */
  setExamDate(date: string | null) {
    this.update(d => {
      if (date) d.plan.examDate = date;
      else delete d.plan.examDate;
      d.settingsAt = Date.now();
      Object.assign(d, capDues(d));
    });
  }

  /**
   * Puts a card back as it was before an answer, for Review mode's undo. A card answered for the first time is deleted
   * (sync keeps it deleted) and its place in today's new cards is given back. Settings are left as they are now.
   */
  restoreCard(kind: CardKind, name: string, card: CardRecord | undefined) {
    const key = cardKey(kind, name);
    const now = Date.now();
    this.update(d => {
      if (card) {
        // The restored card is stamped now, so sync treats the undo as the latest answer. A mix-up flag it still had
        // before the answer is renewed, since that answer no longer counts.
        const at = Math.max(now, (d.cards[key]?.at ?? 0) + 1);
        d.cards[key] = { ...card, at };
        const flagged = d.mixups?.[key];
        if (flagged !== undefined && mixupWaiting(flagged, card)) d.mixups = { ...d.mixups, [key]: at + 1 };
        return;
      }
      if (!d.cards[key]) return;
      delete d.cards[key];
      d.removed = { ...d.removed, [key]: now };
      this.rollDay(d, now);
      const extra = { ...noNewToday(), ...d.review.extraToday };
      extra[kind]++;
      d.review.extraToday = extra;
    });
  }

  /**
   * Cards worked out elsewhere, saved as they are: the Ports trainer schedules a port's Reference cards by its own
   * rules (see port-memory.ts). `answers` counts toward today's study activity; null removes a card.
   */
  saveCards(kind: CardKind, cards: Record<string, CardRecord | null>, answers = 0) {
    if (!Object.keys(cards).length && !answers) return;
    this.update(d => {
      for (const [name, card] of Object.entries(cards)) {
        const key = cardKey(kind, name);
        if (card) d.cards[key] = card;
        else if (d.cards[key]) {
          delete d.cards[key];
          d.removed = { ...d.removed, [key]: Date.now() };
        }
      }
      if (answers) this.studied(d, Date.now(), answers);
    });
  }

  /** New cards Review mode may still introduce today in a deck. */
  newLeftToday(kind: CardKind): number {
    return newCardsLeft(this.state().review, kind, dayKey(Date.now()));
  }

  /** Whether new cards are paused: the last two weeks before the exam date (the Today plan's review and final days). */
  newCardsPaused(now = Date.now()): boolean {
    return newCardsPausedFor(this.state().plan.examDate, now);
  }

  /**
   * New cards Review mode may introduce now: none in the last two weeks before the exam, else what is left of the
   * deck's daily limit, and with minutes a day set, no more than the day's card time still has room for once
   * everything due is done (see budget.ts).
   */
  newAllowedNow(kind: CardKind): number {
    const now = Date.now();
    if (this.newCardsPaused(now)) return 0;
    const left = this.newLeftToday(kind);
    const t = cardTime(this.state(), now);
    return !t || t.keepGoing ? left : Math.min(left, t.newRoom);
  }

  /** The minutes you have for study each day, or null for no limit. */
  setMinutesPerDay(minutes: number | null) {
    this.update(d => {
      if (minutes && minutes > 0) d.plan.minutesPerDay = Math.round(minutes);
      else delete d.plan.minutesPerDay;
      d.settingsAt = Date.now();
    });
  }

  /** Keep studying cards today after the day's card time is used. */
  keepGoingToday() {
    this.update(d => { d.review.pastBudget = dayKey(Date.now()); });
  }

  setNewPerDay(n: number) {
    this.update(d => {
      d.review.newPerDay = Math.max(0, Math.min(999, Math.round(n)));
      d.settingsAt = Date.now();
    });
  }

  /** Whether Review mode asks you to type each answer before showing it. */
  setTypeAnswers(on: boolean) {
    this.update(d => {
      d.review.typeAnswers = on;
      d.settingsAt = Date.now();
    });
  }

  /** The recall chance Review mode times reviews for (0.8 to 0.95). */
  setRetention(r: number) {
    this.update(d => {
      d.review.retention = clampRetention(r);
      d.settingsAt = Date.now();
    });
  }

  /** Raises today's new-card limit for one deck. */
  studyMoreNew(kind: CardKind, extra: number) {
    if (!(extra > 0)) return;
    this.update(d => {
      this.rollDay(d, Date.now());
      const counts = { ...noNewToday(), ...d.review.extraToday };
      counts[kind] += Math.round(extra);
      d.review.extraToday = counts;
    });
  }

  card(kind: CardKind, name: string): CardRecord | undefined {
    return this.state().cards[cardKey(kind, name)];
  }

  /** A finished end-of-lesson self-check. Finishing it marks the lesson complete. */
  recordLessonCheck(slug: string, score: number, total: number) {
    const now = Date.now();
    this.update(d => {
      const l = this.lesson(d, slug);
      l.check = { score, total, at: now };
      l.completedAt ??= now;
      this.studied(d, now, total);
    });
  }

  /** A checked PBQ inside a lesson; keeps the best result. */
  recordLessonPbq(slug: string, id: string, fraction: number) {
    this.update(d => {
      const l = this.lesson(d, slug);
      l.pbqs[id] = Math.max(l.pbqs[id] ?? 0, fraction);
      this.studied(d, Date.now());
    });
  }

  /** Remembers the part of a lesson being read. Reading position is not study activity, so it does not count toward streaks. */
  setLessonPart(slug: string, part: number) {
    if (this.state().lessons[slug]?.part === part) return;
    this.update(d => { this.lesson(d, slug).part = part; });
  }

  /** Saves where you are reading. The part goes with it, so switching between one part at a time and the whole lesson keeps your place. */
  setLessonScroll(slug: string, spot: ScrollSpot) {
    const record = this.state().lessons[slug];
    if (sameSpot(record?.scroll, spot) && record?.part === spot.part) return;
    this.update(d => {
      const lesson = this.lesson(d, slug);
      lesson.scroll = spot;
      lesson.part = spot.part;
    });
  }

  /** Saved work on one of a lesson's exercises, or undefined when there is none (or it was reset). */
  lessonWork(slug: string, key: string): unknown {
    return this.state().lessons[slug]?.work?.[key]?.v ?? undefined;
  }

  /** Saves work on one of a lesson's exercises; null records a reset, so other devices drop their copy too. */
  setLessonWork(slug: string, key: string, value: unknown) {
    this.update(d => {
      const work = (this.lesson(d, slug).work ??= {});
      work[key] = { v: value == null ? null : structuredClone(value), at: Date.now() };
    });
  }

  /** Saves several pieces of a lesson's work in one go, each under its own key. `answers` counts toward today's study (a checked drill). */
  setLessonWorks(slug: string, values: Record<string, unknown>, answers = 0) {
    const at = Date.now();
    this.update(d => {
      const work = (this.lesson(d, slug).work ??= {});
      for (const [key, value] of Object.entries(values)) work[key] = { v: value == null ? null : structuredClone(value), at };
      if (answers) this.studied(d, at, answers);
    });
  }

  /**
   * Saves the Exam Review module's plan. A different plan (another attempt, or the same one after more parts were
   * linked) starts the module from the top; reopening the same plan keeps your place.
   */
  openExamReview(plan: ReviewPlan) {
    const old = this.lessonWork(EXAM_REVIEW_SLUG, REVIEW_PLAN_KEY);
    if (isReviewPlan(old) && old.at === plan.at && JSON.stringify(old.parts) === JSON.stringify(plan.parts)) return;
    // The same parts with question numbers added (a plan saved before they were kept) is still the same module.
    const same = isReviewPlan(old) && old.at === plan.at && old.parts.length === plan.parts.length
      && old.parts.every(([ref, n], i) => ref === plan.parts[i][0] && n === plan.parts[i][1]);
    this.update(d => {
      const lesson = this.lesson(d, EXAM_REVIEW_SLUG);
      (lesson.work ??= {})[REVIEW_PLAN_KEY] = { v: structuredClone(plan), at: Date.now() };
      if (same) return;
      lesson.part = 0;
      lesson.scroll = { part: 0, i: -1, f: 0 };
    });
  }

  /** What has been answered in an attempt's review to the questions left blank in it. */
  examRetry(at: number): ExamRetry | undefined {
    const v = this.lessonWork(EXAM_REVIEW_SLUG, retryKey(at));
    return isExamRetry(v) ? v : undefined;
  }

  /** Saves those answers. Answers for attempts whose review is no longer kept are dropped at the same time. */
  saveExamRetry(at: number, retry: ExamRetry) {
    const kept = new Set(this.state().exams.filter(e => e.review).map(e => retryKey(e.at)));
    const values: Record<string, unknown> = { [retryKey(at)]: retry };
    for (const [key, saved] of Object.entries(this.state().lessons[EXAM_REVIEW_SLUG]?.work ?? {})) {
      if (key.startsWith(RETRY_PREFIX) && saved?.v != null && !kept.has(key) && key !== retryKey(at)) values[key] = null;
    }
    this.setLessonWorks(EXAM_REVIEW_SLUG, values);
  }

  lessonRecord(slug: string): LessonRecord | undefined {
    return this.state().lessons[slug];
  }

  // ── Reset ─────────────────────────────────────────────────────────────

  /**
   * Forgets all study progress (keeps the light or dark theme and sync). The reset is dated so that, with sync on,
   * other devices drop their older copies too instead of bringing them back.
   */
  resetAll() {
    try {
      for (const k of Object.keys(localStorage)) if (k.startsWith('sp-') && k !== 'sp-theme' && k !== 'sp-sync') localStorage.removeItem(k);
    } catch { /* storage unavailable */ }
    this.update(d => {
      Object.assign(d, parseProgress(null));
      delete d.portDays;
      delete d.mixups;
      delete d.removed;
      delete d.unfinished;
      // Settings are reset too, so they count as changed now and win over other devices' older choices.
      d.resetAt = d.settingsAt = Date.now();
    });
  }

  /** Forgets everything on this device without telling other devices, for leaving a borrowed computer clean. */
  forgetThisDevice() {
    try {
      for (const k of Object.keys(localStorage)) if (k.startsWith('sp-') && k !== 'sp-theme') localStorage.removeItem(k);
    } catch { /* storage unavailable */ }
    this.state.set(parseProgress(null));
  }

  /** Takes in progress combined with another device's copy. It is not a change made here, so it does not count as one. */
  replaceFromSync(data: ProgressData) {
    data = capDues(data);
    this.state.set(data);
    this.write(KEY, JSON.stringify(data));
  }

  // ── Other tabs ────────────────────────────────────────────────────────

  /**
   * Another tab of the app changed the stored progress. The browser tells every tab except the one that wrote, so
   * this never answers its own writes. Changes made in the other tab were counted there, so they are not counted here.
   */
  private fromOtherTab(e: StorageEvent) {
    if (e.key !== KEY && e.key !== null) return;
    if (e.newValue === null || e.key === null) {
      // The other tab forgot this device (or storage was cleared). Follow it, or the next save here would bring the data back.
      if (this.read(KEY) === null) this.state.set(parseProgress(null));
      return;
    }
    const theirs = parseProgress(e.newValue);
    const merged = mergeProgress(this.state(), theirs);
    const text = stableStringify(merged);
    if (text !== stableStringify(this.state())) this.state.set(merged);
    // This tab had something the other did not: store the combination. The other tab then finds nothing new, so it stops there.
    if (text !== stableStringify(theirs)) this.write(KEY, JSON.stringify(merged));
  }

  // ── Internals ─────────────────────────────────────────────────────────

  /** Counts study activity on today's date, keeping the last 120 days. */
  private studied(d: ProgressData, now: number, amount = 1) {
    const today = dayKey(now);
    d.days[today] = (d.days[today] ?? 0) + amount;
    const keys = Object.keys(d.days).sort();
    for (const k of keys.slice(0, Math.max(0, keys.length - DAYS_KEPT))) delete d.days[k];
  }

  /** Starts fresh new-card counts on a new day. */
  private rollDay(d: ProgressData, now: number) {
    const today = dayKey(now);
    if (d.review.day === today) return;
    d.review = { ...d.review, day: today, newToday: noNewToday() };
    delete d.review.extraToday;
  }

  private lesson(d: ProgressData, slug: string): LessonRecord {
    const lesson = (d.lessons[slug] ??= { pbqs: {} });
    lesson.at = Date.now();
    return lesson;
  }

  private update(change: (d: ProgressData) => void) {
    const before = this.state();
    const next = structuredClone(before);
    change(next);
    // Every answer made here passes through this point; copies from other tabs and devices do not, so none counts twice.
    if (next.resetAt === before.resetAt) {
      const answers = portAnswersBetween(before, next);
      if (Object.keys(answers).length) countPortDay(next, dayKey(Date.now()), answers);
    }
    this.state.set(next);
    this.write(KEY, JSON.stringify(next));
    this.changes.update(n => n + 1);
    this.persist();
  }

  /** Asks the browser not to clear this site's storage when space runs low. */
  private persist() {
    if (this.askedToPersist) return;
    this.askedToPersist = true;
    try { void navigator.storage?.persist?.(); } catch { /* not supported */ }
  }

  private read(key: string): string | null {
    try { return localStorage.getItem(key); } catch { return null; }
  }

  private write(key: string, value: string) {
    try {
      localStorage.setItem(key, value);
      if (this.saveFailed()) this.saveFailed.set(false);
    } catch {
      this.saveFailed.set(true);
    }
  }
}

