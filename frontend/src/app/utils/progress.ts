/**
 * The study memory: what has been practiced and how it went, kept in the browser (localStorage) and synced
 * between devices when sync is on (see sync.ts). Everything here is pure so it can be unit tested; the
 * ProgressService wraps it with storage.
 */

import { SrsCard, StudyPrefs, capDue, clampRetention, examStart, isSrsCard } from './srs';
import { ScrollSpot } from './scroll-spot';
import { MAX_SAVED_REVIEWS, SavedReview } from './exam-review';
import { generatedObjective } from './drill-cards';
import { UnfinishedExam, parseUnfinished } from './exam-attempt';
import { RETIRED_TOPICS } from '../components/networking/lessons/retired-topics';

export type ExamDomainKey = 1 | 2 | 3 | 4 | 5;

/** One graded practice exam. */
export interface ExamRecord {
  at: number;
  length: string;
  mode: 'exam' | 'study';
  scaled: number;
  percent: number;
  correct: number;
  total: number;
  /** Percent of points per domain, or null when the exam had no questions from that domain. */
  byDomain: Record<ExamDomainKey, number | null>;
  /** Right answers marked "I'm guessing", and the scaled score with those answers taken out. */
  guessedRight?: number;
  knownScaled?: number;
  /** The objective an objective drill covered, such as "4.6". */
  objective?: string;
  /** The domain a domain exam covered. */
  domain?: ExamDomainKey;
  /** Questions answered before it was graded. Missing on attempts saved before it was recorded. */
  answered?: number;
  /** The answers, so the attempt can be reviewed again. Only the newest attempts keep them (see capReviews). */
  review?: SavedReview;
  /**
   * Seconds spent on each question, in the attempt's order, for a stopwatch-timed attempt (the PBQ pack). Only time
   * with the question on screen counts, and in study mode only until it was checked.
   */
  seconds?: number[];
}

/** Keeps the answers of the newest MAX_SAVED_REVIEWS attempts that have them; older attempts keep only their scores. */
export function capReviews(exams: ExamRecord[]): ExamRecord[] {
  let kept = 0;
  const out = [...exams];
  for (let i = out.length - 1; i >= 0; i--) {
    if (!out[i].review) continue;
    if (++kept > MAX_SAVED_REVIEWS) {
      const { review: _, ...rest } = out[i];
      out[i] = rest;
    }
  }
  return out;
}

/**
 * Full exams and quick sets draw from every domain in the real exam's proportions, so only their scaled scores
 * predict the real one. Drills cover one objective, one domain, networking or weak spots: their scores count as practice only.
 */
export const isBenchmark = (e: Pick<ExamRecord, 'length'>) => e.length === 'full' || e.length === 'quick';

/**
 * An attempt graded with fewer than half its questions answered: its score says nothing about what you know.
 * Older attempts did not record how many were answered; one with no question right at all was left blank.
 */
export function isBlankAttempt(e: Pick<ExamRecord, 'answered' | 'correct' | 'total'>): boolean {
  return e.answered !== undefined ? e.answered * 2 < e.total : e.correct === 0 && e.total >= 10;
}

/** A full exam or quick set that was really taken: the only attempts whose scores count toward readiness. */
export const countsAsScore = (e: ExamRecord) => isBenchmark(e) && !isBlankAttempt(e);

/**
 * The question records that say something about you. Attempts saved before unanswered questions were left out
 * recorded every question; a blank one marked all of them missed. A record made only by such an attempt (seen once,
 * at its exact time, never right) is left out, so it neither makes an objective look tested nor weak.
 */
export function countedQuestions(d: Pick<ProgressData, 'questions' | 'exams'>): Record<string, QuestionRecord> {
  const blank = new Set(d.exams.filter(e => e.answered === undefined && isBlankAttempt(e)).map(e => e.at));
  if (!blank.size) return d.questions;
  return Object.fromEntries(Object.entries(d.questions).filter(([, q]) => !(blank.has(q.at) && q.seen === 1 && q.right === 0)));
}

/** How one practice exam question has gone over time. */
export interface QuestionRecord {
  seen: number;
  right: number;
  /** Whether the most recent attempt was fully correct. */
  last: boolean;
  at: number;
  /** How well it is known, 0 to 1, latest answers counting most (see questionScore). Missing on older records. */
  score?: number;
}

/** A glossary card's spaced repetition state (see srs.ts) and its results. */
export type CardRecord = SrsCard;

/** The flashcard decks: acronyms, key terms, and cards made from the Reference tables. */
export type CardKind = 'acr' | 'term' | 'ref';
export const CARD_KINDS: readonly CardKind[] = ['acr', 'term', 'ref'];

/** No new cards yet today in any deck. */
export const noNewToday = (): Record<CardKind, number> => ({ acr: 0, term: 0, ref: 0 });

/** Review mode's daily limit on new cards, and how many each deck has introduced today. */
export interface ReviewSettings {
  newPerDay: number;
  /** The local day the counts below belong to ("2026-10-26"). */
  day: string;
  newToday: Record<CardKind, number>;
  /**
   * New cards added to the day's limit ("10 more new cards", or a first answer taken back). Kept apart from newToday
   * so both only grow during a day, and a sync that keeps the larger of each loses neither. Missing means none.
   */
  extraToday?: Record<CardKind, number>;
  /** False when answers are shown without typing them first. Typing is on unless turned off. */
  typeAnswers?: boolean;
  /** The recall chance reviews are timed for (0.9 if missing). See srs.ts. */
  retention?: number;
  /** The local day you chose to keep studying cards after the day's minutes for cards were used. */
  pastBudget?: string;
}

export const DEFAULT_NEW_PER_DAY = 20;

/** The study plan: the exam date the Today page counts down to. */
export interface StudyPlan {
  /** Local date of the exam, "2026-12-15". */
  examDate?: string;
  /** Minutes you have for study each day; the plan fits today into them. None means no limit. */
  minutesPerDay?: number;
}

export interface LessonRecord {
  /** The end-of-lesson self-check, last finished attempt. */
  check?: { score: number; total: number; at: number };
  /** Best fraction (0 to 1) reached on each PBQ in the lesson, by question id. */
  pbqs: Record<string, number>;
  completedAt?: number;
  /** The part being read in step-by-step mode, so the lesson reopens where you stopped. */
  part?: number;
  /** Where on the page you were reading, so a refresh or another device opens the lesson at the same paragraph. */
  scroll?: ScrollSpot;
  /** When anything in this record last changed, so sync can tell which device's copy is newer. */
  at?: number;
  /**
   * Work in progress on the lesson's exercises (self-check answers, PBQ answers, checklist ticks), keyed by
   * exercise, so it survives a refresh and moves between devices. A value of null means the exercise was reset.
   */
  work?: Record<string, LessonWork>;
}

/** One exercise's saved state and when it was saved. */
export interface LessonWork {
  v: unknown;
  at: number;
}

/** The Ports trainer's question types: port to name, name to port, and TCP, UDP or both. */
export type PortAnswerKind = 'name' | 'number' | 'transport';
export const PORT_ANSWER_KINDS: readonly PortAnswerKind[] = ['name', 'number', 'transport'];
/** Ports trainer answers on one day: [right, wrong] for each question type answered. */
export type PortDay = Partial<Record<PortAnswerKind, [number, number]>>;
/** Where the Ports trainer keeps its work, its TCP or UDP cards ("tr:22") among it. */
export const PORTS_TRAINER_SLUG = 'ports-trainer';
/** Days of history kept for streaks and the Ports trainer's daily answers. */
export const DAYS_KEPT = 120;

export interface ProgressData {
  version: 1;
  exams: ExamRecord[];
  questions: Record<string, QuestionRecord>;
  /** Keyed "acr:PKI", "term:Hardening" or "ref:port:22". */
  cards: Record<string, CardRecord>;
  lessons: Record<string, LessonRecord>;
  review: ReviewSettings;
  plan: StudyPlan;
  /** How many things were studied on each local day ("2026-10-26": 41), for streaks. The last 120 days are kept. */
  days: Record<string, number>;
  /**
   * Ports trainer answers on each local day, by question type, so the Today page can set this week against all
   * time. Counted from the port cards' own right and wrong counts (see portAnswersBetween). The last 120 days are kept.
   */
  portDays?: Record<string, PortDay>;
  /** When the exam date or new-cards-per-day setting last changed, so sync keeps the newest choice. */
  settingsAt?: number;
  /** When all progress was last reset. Sync drops anything older, so a reset reaches every device. */
  resetAt?: number;
  /**
   * Flashcards a practice exam showed you mixing up (see mixups.ts), by card key, with when. Review shows them first
   * until each is answered again.
   */
  mixups?: Record<string, number>;
  /**
   * Cards deleted on purpose (an undone first answer), by card key, with when. Sync drops any copy of the card from
   * before then, so another device or tab does not bring it back.
   */
  removed?: Record<string, number>;
  /** The practice exam in progress, so it can be finished on another device (see exam-attempt.ts). */
  unfinished?: UnfinishedExam;
}

/** The most card deletions remembered for sync; the oldest give way. */
export const MAX_REMOVED_CARDS = 500;

/**
 * Card deletions that still matter, newest kept: a deletion stops mattering once the card has been answered again
 * after it, because the newer answer wins a sync anyway.
 */
export function liveRemovals(removed: Record<string, number> | undefined, cards: Record<string, CardRecord>): Record<string, number> {
  const live = Object.entries(removed ?? {}).filter(([k, at]) => typeof at === 'number' && Number.isFinite(at) && !(cards[k] && cards[k].at > at));
  return Object.fromEntries(live.sort(([, a], [, b]) => b - a).slice(0, MAX_REMOVED_CARDS));
}

/** New cards Review mode may still introduce today in one deck, from the saved daily counts. */
export function newCardsLeft(review: ReviewSettings, kind: CardKind, today: string): number {
  if (review.day !== today) return review.newPerDay;
  return review.newPerDay + (review.extraToday?.[kind] ?? 0) - review.newToday[kind];
}

/** The most mix-up cards kept waiting; the oldest give way. */
export const MAX_MIXUP_CARDS = 300;

/** Whether a card flagged by an exam mix-up is still waiting: not answered since the exam. */
export const mixupWaiting = (flagged: number | undefined, card: CardRecord | undefined) =>
  flagged !== undefined && !(card && card.at >= flagged);

/** The mix-up cards still waiting, newest kept. */
export function liveMixups(mixups: Record<string, number> | undefined, cards: Record<string, CardRecord>): Record<string, number> {
  const waiting = Object.entries(mixups ?? {}).filter(([k, at]) => typeof at === 'number' && Number.isFinite(at) && mixupWaiting(at, cards[k]));
  return Object.fromEntries(waiting.sort(([, a], [, b]) => b - a).slice(0, MAX_MIXUP_CARDS));
}

const emptyReview = (): ReviewSettings => ({ newPerDay: DEFAULT_NEW_PER_DAY, day: '', newToday: noNewToday() });

export const emptyProgress = (): ProgressData => ({ version: 1, exams: [], questions: {}, cards: {}, lessons: {}, review: emptyReview(), plan: {}, days: {} });

/** Reads stored progress, tolerating missing or older fields so a bad save never breaks the app. */
export function parseProgress(raw: string | null): ProgressData {
  if (!raw) return emptyProgress();
  try {
    const d = JSON.parse(raw) as Partial<ProgressData>;
    return {
      version: 1,
      exams: Array.isArray(d.exams) ? d.exams : [],
      questions: d.questions && typeof d.questions === 'object' ? d.questions : {},
      cards: d.cards && typeof d.cards === 'object' ? validCards(d.cards) : {},
      lessons: d.lessons && typeof d.lessons === 'object' ? withoutTiming(d.lessons) : {},
      review: parseReview(d.review),
      plan: d.plan && typeof d.plan === 'object' ? d.plan : {},
      days: d.days && typeof d.days === 'object' ? d.days : {},
      ...validPortDays(d.portDays),
      ...(typeof d.settingsAt === 'number' ? { settingsAt: d.settingsAt } : {}),
      ...(typeof d.resetAt === 'number' ? { resetAt: d.resetAt } : {}),
      ...(d.mixups && typeof d.mixups === 'object' ? { mixups: liveMixups(d.mixups, {}) } : {}),
      ...(d.removed && typeof d.removed === 'object' ? { removed: liveRemovals(d.removed, {}) } : {}),
      ...unfinishedOf(d.unfinished),
    };
  } catch {
    return emptyProgress();
  }
}

function unfinishedOf(v: unknown): { unfinished?: UnfinishedExam } {
  const unfinished = parseUnfinished(v);
  return unfinished ? { unfinished } : {};
}

/** Drops the per-part lesson times an earlier build recorded, so they are deleted here and on synced copies at the next save. */
function withoutTiming(lessons: Record<string, LessonRecord>): Record<string, LessonRecord> {
  const out: Record<string, LessonRecord> = {};
  for (const [slug, lesson] of Object.entries(lessons)) {
    if (lesson && typeof lesson === 'object' && 'timing' in lesson) {
      const { timing: _, ...rest } = lesson as LessonRecord & { timing?: unknown };
      out[slug] = rest;
    } else out[slug] = lesson;
  }
  return out;
}

/** Review settings, with a zero count for any deck added since they were saved. */
function parseReview(r: unknown): ReviewSettings {
  if (!r || typeof r !== 'object') return emptyReview();
  const review = { ...emptyReview(), ...(r as Partial<ReviewSettings>) };
  const counts = noNewToday();
  for (const kind of CARD_KINDS) {
    const n = review.newToday?.[kind];
    if (typeof n === 'number' && Number.isFinite(n)) counts[kind] = n;
  }
  const out: ReviewSettings = { ...review, newToday: counts };
  const extra = noNewToday();
  let anyExtra = false;
  for (const kind of CARD_KINDS) {
    const n = review.extraToday?.[kind];
    if (typeof n === 'number' && Number.isFinite(n) && n > 0) { extra[kind] = n; anyExtra = true; }
  }
  if (anyExtra) out.extraToday = extra;
  else delete out.extraToday;
  if (typeof out.pastBudget !== 'string') delete out.pastBudget;
  if (typeof out.retention !== 'number' || !Number.isFinite(out.retention)) delete out.retention;
  else out.retention = clampRetention(out.retention);
  return out;
}

/** Keeps only cards in the current scheduler's shape (an early build saved simpler records). */
function validCards(cards: Record<string, unknown>): Record<string, CardRecord> {
  const out: Record<string, CardRecord> = {};
  for (const [k, c] of Object.entries(cards)) {
    const card = c as Partial<CardRecord> | null;
    if (card && typeof card === 'object' && typeof card.state === 'string' && typeof card.due === 'number' && typeof card.ease === 'number') {
      out[k] = card as CardRecord;
    }
  }
  return out;
}

// ── Spaced repetition ─────────────────────────────────────────────────────

export const isDue = (card: CardRecord | undefined, now: number) => !!card && card.due <= now;

/** The settings every schedule follows: the target recall chance, and the exam date, which caps how long a review waits. */
export const studyPrefs = (d: ProgressData): StudyPrefs => ({ retention: d.review.retention, examAt: examStart(d.plan.examDate) });

/**
 * Brings every card scheduled past the longest allowed wait (see capDue) back within it: Review cards and the cards
 * kept in lesson work (the Ports trainer's TCP or UDP and firewall rule cards). Run whenever saved progress arrives or
 * the exam date changes. Leaves each card's time alone, so on another device the copy with the latest answer still wins.
 */
export function capDues(d: ProgressData): ProgressData {
  d = moveTopicWork(d);
  const examAt = examStart(d.plan.examDate);
  let changed = false;
  const cards: Record<string, CardRecord> = {};
  for (const [key, card] of Object.entries(d.cards)) {
    cards[key] = capDue(card, examAt);
    changed ||= cards[key] !== card;
  }
  const lessons: Record<string, LessonRecord> = {};
  for (const [slug, lesson] of Object.entries(d.lessons)) {
    lessons[slug] = lesson;
    if (!lesson.work) continue;
    let work: NonNullable<LessonRecord['work']> | undefined;
    for (const [key, saved] of Object.entries(lesson.work)) {
      if (!isSrsCard(saved?.v)) continue;
      const capped = capDue(saved.v, examAt);
      if (capped !== saved.v) (work ??= { ...lesson.work })[key] = { ...saved, v: capped };
    }
    if (work) { lessons[slug] = { ...lesson, work }; changed = true; }
  }
  return changed ? { ...d, cards, lessons } : d;
}

/**
 * The hands-on topics are now parts of modules. Work saved in a topic (a lab's state, a PBQ's answer, a PBQ's best
 * score) is copied to each module that now holds that topic's parts, keeping its time, so sync merges it as before.
 * Nothing already saved in the module is overwritten, a reset included, so running this again changes nothing.
 * The topic's self-check answers stay behind: they belong to that topic's own questions.
 */
export function moveTopicWork(d: ProgressData): ProgressData {
  let lessons: Record<string, LessonRecord> | undefined;
  for (const [topic, modules] of Object.entries(RETIRED_TOPICS)) {
    const old = d.lessons[topic];
    if (!old) continue;
    const work = Object.entries(old.work ?? {}).filter(([key]) => key !== 'check');
    const pbqs = Object.entries(old.pbqs ?? {});
    for (const slug of modules) {
      const cur = (lessons ?? d.lessons)[slug];
      const add = work.filter(([key]) => !cur?.work || !(key in cur.work));
      const better = pbqs.filter(([id, f]) => f > (cur?.pbqs?.[id] ?? -1));
      if (!add.length && !better.length) continue;
      lessons ??= { ...d.lessons };
      lessons[slug] = {
        ...cur,
        pbqs: { ...cur?.pbqs, ...Object.fromEntries(better) },
        ...(cur?.work || add.length ? { work: { ...cur?.work, ...Object.fromEntries(add) } } : {}),
        at: Math.max(cur?.at ?? 0, old.at ?? 0),
      };
    }
  }
  return lessons ? { ...d, lessons } : d;
}

/**
 * Smart order for a flashcard deck: cards due for review first (ones still being learned, then the hardest by
 * ease), then cards never studied, then everything else by when it falls due. Ties keep the deck's own order.
 */
export function smartOrder<T>(items: T[], keyOf: (item: T) => string, cards: Record<string, CardRecord>, now: number): T[] {
  const group = (c: CardRecord | undefined) => (!c ? 1 : c.due <= now ? 0 : 2);
  const learning = (c: CardRecord) => (c.state === 'review' ? 1 : 0);
  return items
    .map((item, i) => ({ item, i, c: cards[keyOf(item)] }))
    .sort((a, b) => {
      const g = group(a.c) - group(b.c);
      if (g) return g;
      if (a.c && b.c) {
        const dueFirst = a.c.due <= now ? learning(a.c) - learning(b.c) || a.c.ease - b.c.ease : 0;
        return dueFirst || a.c.due - b.c.due || a.i - b.i;
      }
      return a.i - b.i;
    })
    .map(x => x.item);
}

// ── Practice exam questions ───────────────────────────────────────────────

/**
 * One more answer to a question. `credit` is the share of its points known: 1 fully right, the fraction for a partly
 * right PBQ, 0 for a wrong answer or a guess. `correct` (fully right and not a guess) decides whether it still counts
 * as missed.
 */
export function recordQuestion(prev: QuestionRecord | undefined, correct: boolean, now: number, credit = correct ? 1 : 0): QuestionRecord {
  const c = Math.min(1, Math.max(0, Number.isFinite(credit) ? credit : 0));
  return {
    seen: (prev?.seen ?? 0) + 1, right: (prev?.right ?? 0) + (correct ? 1 : 0), last: correct, at: now,
    score: prev ? (questionScore(prev) + c) / 2 : c,
  };
}

/**
 * How well a question is known, 0 to 1. Each answer moves it halfway to that answer's credit, so three wrong
 * answers and then three right ones make it about 0.9, not 0.5. Older records without it are estimated.
 */
export function questionScore(r: QuestionRecord): number {
  if (typeof r.score === 'number' && Number.isFinite(r.score)) return Math.min(1, Math.max(0, r.score));
  return r.seen ? (r.right / r.seen + (r.last ? 1 : 0)) / 2 : 0;
}

/** How long until a question's result counts half as much as one answered today, when scoring an objective. */
export const RESULT_HALF_LIFE_DAYS = 30;

/** The score across some questions, each weighted by how recently it was answered, or null for none. */
export function recentRate(records: readonly QuestionRecord[], now: number): number | null {
  let sum = 0, weight = 0;
  for (const r of records) {
    const w = Math.max(1e-6, 0.5 ** (Math.max(0, now - r.at) / (RESULT_HALF_LIFE_DAYS * 86_400_000)));
    sum += w * questionScore(r);
    weight += w;
  }
  return weight ? sum / weight : null;
}

export interface ObjectiveScore {
  objective: string;
  domain: number;
  /** Answers given, across its questions. */
  seen: number;
  right: number;
  /** How well it is known, 0 to 1 (see recentRate): partial credit counts, and recent results count most. */
  rate: number;
}

/**
 * How well each exam objective is known, weakest first. Objectives answered fewer than `minSeen` times are left
 * out, because one unlucky answer is not a weak spot.
 */
export function objectiveScores(
  questions: Record<string, QuestionRecord>,
  objectiveOf: (id: string) => { objective: string; domain: number } | undefined,
  minSeen = 3,
  now = Date.now(),
): ObjectiveScore[] {
  const by = new Map<string, { score: ObjectiveScore; records: QuestionRecord[] }>();
  for (const [id, r] of Object.entries(questions)) {
    // Generated questions in exams are kept one record per fact ("gen-risk-sle"), which the bank does not know.
    const o = objectiveOf(id) ?? generatedObjective(id);
    if (!o) continue;
    const s = by.get(o.objective) ?? { score: { objective: o.objective, domain: o.domain, seen: 0, right: 0, rate: 0 }, records: [] };
    s.score.seen += r.seen;
    s.score.right += r.right;
    s.records.push(r);
    by.set(o.objective, s);
  }
  return [...by.values()]
    .filter(s => s.score.seen >= minSeen)
    .map(s => ({ ...s.score, rate: recentRate(s.records, now) ?? 0 }))
    // Rates equal but for rounding (0.7, 0.1 and 0.1 against 0.3 three times) are a tie: the rounding moves with the
    // clock, so the order would otherwise flip from one moment to the next.
    .sort((a, b) => (Math.abs(a.rate - b.rate) > 1e-9 ? a.rate - b.rate : 0) || b.seen - a.seen
      || a.objective.localeCompare(b.objective, undefined, { numeric: true }));
}

/** The fewest multiple-choice questions a weak-spots drill needs to draw on. */
export const WEAK_SPOTS_MIN = 5;

/**
 * What a weak-spots drill draws on: objectives under 75% (weakest first, at most six) and the ranked questions (see
 * weakQuestionRanks), and whether there are enough to build one. The Practice Exam page and Today both use this, so
 * Today never offers a drill the exam page would refuse.
 */
export function weakSpots<Q extends { id: string; objective: string; domain: number; teach?: string }>(
  questions: Record<string, QuestionRecord>,
  pool: Q[],
  isPbq: (q: Q) => boolean,
  now = Date.now(),
): { objectives: ObjectiveScore[]; ranks: Map<string, number>; ready: boolean } {
  const byId = new Map(pool.map(q => [q.id, q]));
  const objectives = objectiveScores(questions, id => byId.get(id), 3, now).filter(o => o.rate < 0.75).slice(0, 6);
  const ranks = weakQuestionRanks(questions, pool, objectives.map(o => o.objective), isPbq);
  const choice = [...ranks.keys()].filter(id => { const q = byId.get(id); return !!q && !isPbq(q); }).length;
  return { objectives, ranks, ready: choice >= WEAK_SPOTS_MIN };
}

/**
 * What a weak-spots exam draws from, ranked. A question you missed is never asked again here, so its answer cannot
 * just be remembered: another question on the same topic stands in for it, ranked 0 when the missed one was missed
 * more than once and 1 otherwise. The topic is the lesson part that teaches the question (its `teach` link), or its
 * objective when no other question of that part (PBQ for a PBQ, multiple choice for multiple choice) is free, and
 * a question of the other kind when neither has one; a question that is itself missed never stands in. The one never answered comes first, then the one answered longest
 * ago. Once one of them is answered right after the miss, the topic is covered and needs no stand-in. Then the weakest
 * objectives: 2 for questions never answered, 3 for questions answered right but not yet twice. The exam fills its
 * places in that order (see buildExam).
 */
export function weakQuestionRanks<Q extends { id: string; objective: string; teach?: string }>(
  questions: Record<string, QuestionRecord>,
  pool: readonly Q[],
  weakObjectives: string[],
  isPbq: (q: Q) => boolean = () => false,
): Map<string, number> {
  const weak = new Set(weakObjectives);
  const ranks = new Map<string, number>();
  const missed = (q: Q) => questions[q.id]?.last === false;
  const groups = new Map<string, Q[]>();
  const kind = (q: Q) => (isPbq(q) ? 'pbq' : 'choice');
  const add = (key: string, q: Q) => { const list = groups.get(key); if (list) list.push(q); else groups.set(key, [q]); };
  for (const q of pool) {
    if (q.teach) add(`part ${kind(q)} ${q.teach}`, q);
    add(`objective ${kind(q)} ${q.objective}`, q);
  }
  const standIns = (q: Q) => {
    const free = (key: string) => (groups.get(key) ?? []).filter(o => o.id !== q.id && !missed(o));
    // A PBQ with no other PBQ on its topic takes a multiple-choice question on it instead, and the other way round.
    for (const k of [kind(q), kind(q) === 'pbq' ? 'choice' : 'pbq']) {
      const part = q.teach ? free(`part ${k} ${q.teach}`) : [];
      const found = part.length ? part : free(`objective ${k} ${q.objective}`);
      if (found.length) return found;
    }
    return [];
  };
  // Missed more than once first, then the latest misses, so they get the first pick of the stand-ins.
  const misses = pool.filter(missed).map(q => ({ q, r: questions[q.id] }))
    .sort((a, b) => (b.r.seen - b.r.right) - (a.r.seen - a.r.right) || b.r.at - a.r.at);
  for (const { q, r } of misses) {
    const options = standIns(q);
    if (options.some(o => { const s = questions[o.id]; return !!s?.last && s.at > r.at; })) continue;
    const pick = options.filter(o => !ranks.has(o.id))
      .sort((a, b) => (questions[a.id]?.at ?? -1) - (questions[b.id]?.at ?? -1))[0];
    if (pick) ranks.set(pick.id, r.seen - r.right >= 2 ? 0 : 1);
  }
  for (const q of pool) {
    if (ranks.has(q.id) || missed(q) || !weak.has(q.objective)) continue;
    const r = questions[q.id];
    if (!r) ranks.set(q.id, 2);
    else if (r.right < 2) ranks.set(q.id, 3);
  }
  return ranks;
}

// ── Ports trainer answers per day ───────────────────────────────────────────

const PORT_CARDS: [prefix: string, kind: PortAnswerKind][] = [['ref:port:', 'name'], ['ref:proto:', 'number']];
const isPair = (v: unknown): v is [number, number] =>
  Array.isArray(v) && v.length === 2 && v.every(n => typeof n === 'number' && Number.isFinite(n) && n >= 0);

/** Stored daily answers, with anything malformed dropped; nothing when there are none. */
function validPortDays(v: unknown): { portDays?: Record<string, PortDay> } {
  if (!v || typeof v !== 'object') return {};
  const out: Record<string, PortDay> = {};
  for (const [day, value] of Object.entries(v as Record<string, unknown>)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !value || typeof value !== 'object') continue;
    const kinds = Object.fromEntries(PORT_ANSWER_KINDS.map(k => [k, (value as Record<string, unknown>)[k]]).filter(([, t]) => isPair(t)));
    if (Object.keys(kinds).length) out[day] = kinds;
  }
  return Object.keys(out).length ? { portDays: out } : {};
}

function counts(card: unknown): { right: number; wrong: number } {
  const c = card as { right?: unknown; wrong?: unknown } | null | undefined;
  return { right: typeof c?.right === 'number' ? c.right : 0, wrong: typeof c?.wrong === 'number' ? c.wrong : 0 };
}

/**
 * The Ports trainer answers made between two copies of the progress, read from the port cards' right and wrong
 * counts, so every place that answers a port card counts (drills, Review mode, firewall tables), an undo takes its
 * answer back, and an overruled mark moves one answer from wrong to right. One answer moves each count by at most
 * one, so a bigger jump (a reset, old levels turned into cards) is not counted.
 */
export function portAnswersBetween(before: ProgressData, after: ProgressData): PortDay {
  const out: PortDay = {};
  const add = (kind: PortAnswerKind, was: unknown, now: unknown) => {
    const a = counts(was), b = counts(now);
    const right = b.right - a.right, wrong = b.wrong - a.wrong;
    if ((!right && !wrong) || Math.abs(right) > 1 || Math.abs(wrong) > 1) return;
    const t = (out[kind] ??= [0, 0]);
    t[0] += right;
    t[1] += wrong;
  };
  const cardKeys = new Set([...Object.keys(before.cards), ...Object.keys(after.cards)]);
  for (const key of cardKeys) {
    const kind = PORT_CARDS.find(([prefix]) => key.startsWith(prefix))?.[1];
    if (kind) add(kind, before.cards[key], after.cards[key]);
  }
  const was = before.lessons[PORTS_TRAINER_SLUG]?.work ?? {}, now = after.lessons[PORTS_TRAINER_SLUG]?.work ?? {};
  for (const key of new Set([...Object.keys(was), ...Object.keys(now)])) {
    if (key.startsWith('tr:')) add('transport', was[key]?.v, now[key]?.v);
  }
  return out;
}

/** Adds answers to a day's counts (never below zero), keeping the last DAYS_KEPT days. */
export function countPortDay(d: ProgressData, day: string, answers: PortDay) {
  const days = (d.portDays ??= {});
  const counted: PortDay = { ...days[day] };
  for (const kind of PORT_ANSWER_KINDS) {
    const add = answers[kind];
    if (!add) continue;
    const [r, w] = counted[kind] ?? [0, 0];
    counted[kind] = [Math.max(0, r + add[0]), Math.max(0, w + add[1])];
    if (!counted[kind]![0] && !counted[kind]![1]) delete counted[kind];
  }
  if (Object.keys(counted).length) days[day] = counted;
  else delete days[day];
  const keys = Object.keys(days).sort();
  for (const k of keys.slice(0, Math.max(0, keys.length - DAYS_KEPT))) delete days[k];
  if (!Object.keys(days).length) delete d.portDays;
}

