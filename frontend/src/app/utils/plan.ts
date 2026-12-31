/**
 * The Today page's study plan: what to do today, whether the pace will cover everything before the exam date,
 * and an honest readiness estimate. Pure functions over numbers the page gathers, so they can be unit tested.
 */

import { ExamRecord, countsAsScore, isBlankAttempt } from './progress';
import { CARD_SHARE, CardTime, NEW_CARD_SECONDS, REVIEW_SECONDS, RULE_SECONDS } from './budget';
import { EXAM_SPECS, examSize } from './exam-engine';
import { REVIEW_WINDOW_DAYS, daysToDate } from './srs';
import { DRILL_FAMILIES, DRILL_NAMES, DRILL_SECONDS, DrillFamily } from './drill-cards';

export { REVIEW_WINDOW_DAYS };
/** Whole days from today to a local date ("2026-12-15"); 0 on the day itself, negative once it has passed. */
export const daysUntil = daysToDate;

const DAY = 24 * 60 * 60 * 1000;

/** Readiness wants a margin over the 750 pass mark, because practice scores are only an estimate. */
export const READY_SCORE = 800;
export const PASS_SCORE = 750;

export type Phase = 'none' | 'learn' | 'review' | 'final' | 'past';

export interface DeckState {
  label: string;
  /** Route of the glossary page, such as "/acronyms". */
  path: string;
  total: number;
  studied: number;
  due: number;
  /** New cards Review mode will still introduce today. */
  newLeftToday: number;
}

export interface PlanInput {
  now: number;
  /** Local date, "2026-12-15". */
  examDate?: string;
  decks: DeckState[];
  newPerDay: number;
  /** The next lesson to do, with its label ("Lesson 3", "Module 2"), the name of its section and its length. */
  nextLesson?: { slug: string; label: string; section: string; title: string; minutes: number };
  /** The next lesson in the other track, offered beside it, so the modules need not wait for Networking. */
  otherLesson?: { slug: string; label: string; title: string };
  exams: ExamRecord[];
  /** Objectives scoring under 75%, weakest first. */
  weakObjectives: string[];
  /** The lesson part that teaches what you miss most in the weakest objective (see teach.ts), linked beside the drill. */
  weakLesson?: { slug: string; part: number; label: string; title: string } | null;
  /** Objectives with too few answers to judge (fewer than three), fewest first. */
  untestedObjectives: string[];
  /** Whether a weak-spots drill can be built (see weakSpots in progress.ts). */
  weakSpotsReady: boolean;
  /** Lessons completed so far. Until one is, and before any exam score, the next lesson comes before the baseline. */
  lessonsDone: number;
  /** Study activity per local day. */
  days: Record<string, number>;
  /** Firewall rules in the Ports trainer whose review time has come. */
  rulesDue?: number;
  /** Facts in the endless drills (log analysis, risk maths) whose review time has come. */
  drillsDue?: Partial<Record<DrillFamily, number>>;
  /** Minutes a day for study, and today's cards against them (budget.ts); none means no limit. */
  minutesPerDay?: number | null;
  cardTime?: CardTime | null;
}

/** "a", "a and b", "a, b and c". */
const andList = (items: string[]) => (items.length < 3 ? items.join(' and ') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

export interface TaskLink {
  label: string;
  path: string;
  query?: Record<string, string>;
}

export interface PlanTask {
  id: 'reviews' | 'new' | 'lesson' | 'practice' | 'objective' | 'rest';
  icon: string;
  title: string;
  detail: string;
  links: TaskLink[];
  done: boolean;
  /** Roughly how long what is left of it takes. */
  minutes: number;
  /** It does not fit in today's minutes. */
  later?: boolean;
}

/** Less time than this left for a lesson is not worth opening it. */
export const MIN_LESSON_MINUTES = 15;

export interface Pace {
  unseen: number;
  /** Days left to meet new material before the review window starts. */
  learnDays: number;
  /** New cards per day, per deck, needed to see every card before the review window. */
  neededPerDay: number;
  onTrack: boolean;
}

export interface Readiness {
  verdict: 'unknown' | 'not-yet' | 'borderline' | 'ready';
  /** Average of the last three full or quick exams, using the score without lucky guesses when recorded. */
  average: number | null;
  /** Whether lucky guesses were taken out of any of those scores. */
  guessesOut: boolean;
  examsCounted: number;
  testedObjectives: number;
  studiedShare: number;
  reasons: string[];
}

export interface Plan {
  daysLeft: number | null;
  phase: Phase;
  tasks: PlanTask[];
  /** Minutes a day (null for no limit), the minutes the tasks that fit today take, and card minutes already spent. */
  time: { budget: number | null; planned: number; used: number };
  pace: Pace | null;
  readiness: Readiness;
  streak: number;
  activeLast7: number;
}

/** Local calendar date for a timestamp, "2026-10-26". */
export function localDate(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function phaseFor(daysLeft: number | null): Phase {
  if (daysLeft === null) return 'none';
  if (daysLeft < 0) return 'past';
  if (daysLeft <= 2) return 'final';
  if (daysLeft <= REVIEW_WINDOW_DAYS) return 'review';
  return 'learn';
}

/** Consecutive days with study, counting back from today (or from yesterday when today has none yet). */
export function streak(days: Record<string, number>, now: number): number {
  let n = 0;
  let t = (days[localDate(now)] ?? 0) > 0 ? now : now - DAY;
  while ((days[localDate(t)] ?? 0) > 0) {
    n++;
    t -= DAY;
  }
  return n;
}

export function activeDays(days: Record<string, number>, now: number, span = 7): number {
  let n = 0;
  for (let i = 0; i < span; i++) if ((days[localDate(now - i * DAY)] ?? 0) > 0) n++;
  return n;
}

/** New cards per day, per deck, needed to meet every card before the last two weeks. */
export function pace(decks: DeckState[], daysLeft: number | null, newPerDay: number): Pace | null {
  if (daysLeft === null || daysLeft < 0) return null;
  const unseen = decks.reduce((s, d) => s + d.total - d.studied, 0);
  const learnDays = Math.max(1, daysLeft - REVIEW_WINDOW_DAYS);
  const neededPerDay = Math.max(0, ...decks.map(d => Math.ceil((d.total - d.studied) / learnDays)));
  return { unseen, learnDays, neededPerDay, onTrack: neededPerDay <= newPerDay };
}

export function readiness(input: Pick<PlanInput, 'exams' | 'decks'>, testedObjectives: number, totalObjectives: number): Readiness {
  const recent = input.exams.filter(countsAsScore).slice(-3);
  const average = averageScore(recent);
  const total = input.decks.reduce((s, d) => s + d.total, 0);
  const studiedShare = total ? input.decks.reduce((s, d) => s + d.studied, 0) / total : 0;
  const reasons: string[] = [];
  let verdict: Readiness['verdict'];
  if (average === null) {
    verdict = 'unknown';
    reasons.push('Take a full exam or a quick set to get a score to judge by.');
  } else {
    if (average >= READY_SCORE) verdict = 'ready';
    else if (average >= PASS_SCORE) verdict = 'borderline';
    else verdict = 'not-yet';
    reasons.push(`Your last ${recent.length === 1 ? 'practice score is' : recent.length + ' practice scores average'} ${average}; aim for ${READY_SCORE} or more to leave a margin over ${PASS_SCORE}.`);
    if (recent.length < 3) reasons.push('A single score swings a lot. Three full or quick exams give a steadier picture.');
  }
  if (testedObjectives < totalObjectives) {
    reasons.push(`${totalObjectives - testedObjectives} of ${totalObjectives} objectives have not been tested enough to judge.`);
    if (verdict === 'ready' && testedObjectives < totalObjectives * 0.85) verdict = 'borderline';
  }
  return { verdict, average, guessesOut: recent.some(e => e.knownScaled !== undefined && e.knownScaled !== e.scaled), examsCounted: recent.length, testedObjectives, studiedShare, reasons };
}

/** The average scaled score of some exams, each without its lucky guesses when recorded, or null for none. */
export function averageScore(exams: readonly ExamRecord[]): number | null {
  const scores = exams.map(e => e.knownScaled ?? e.scaled);
  return scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
}

/** Today's tasks, most important first. */
export function planTasks(input: PlanInput, phase: Phase, daysLeft: number | null): PlanTask[] {
  const today = localDate(input.now);
  const on = (ms?: number) => !!ms && localDate(ms) === today;
  const tasks: PlanTask[] = [];

  if (phase === 'final') {
    tasks.push({
      id: 'rest', icon: 'bedtime', done: false,
      title: daysLeft === 0 ? 'Exam day: you have done the work' : 'Light review only',
      detail: daysLeft === 0
        ? 'Skim the reference sheet over breakfast if it calms you, read every question to its last sentence, and flag hard ones to revisit.'
        : 'Do your due reviews and skim the reference sheet. No new material and no full exams now; sleep does more for your score than cramming.',
      links: [{ label: 'Reference sheet', path: '/reference' }],
      minutes: 0,
    });
  }

  // ── Cards: due reviews first, then new cards with the card time left ──
  const t = input.minutesPerDay ? input.cardTime ?? null : null;
  const due = input.decks.reduce((s, d) => s + d.due, 0);
  const rules = input.rulesDue ?? 0;
  const drillsDue = DRILL_FAMILIES.map(f => ({ f, n: input.drillsDue?.[f] ?? 0 })).filter(x => x.n > 0);
  const drills = drillsDue.reduce((s, x) => s + x.n, 0);
  const dueSeconds = due * REVIEW_SECONDS + rules * RULE_SECONDS + drillsDue.reduce((s, x) => s + x.n * DRILL_SECONDS[x.f], 0);
  const cardLeft = t && !t.keepGoing ? Math.max(0, t.share - t.used) : Infinity;
  const reviewSeconds = Math.min(dueSeconds, cardLeft);
  const reviewDecks = input.decks.filter(d => d.due > 0);
  const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? '' : 's'}`;
  const waiting = [
    due ? count(due, 'due card') : '',
    rules ? `${count(rules, `${due ? '' : 'due '}firewall rule`)}` : '',
    drills ? count(drills, `${due || rules ? '' : 'due '}drill question`) : '',
  ].filter(Boolean);
  const reviews: PlanTask = {
    id: 'reviews', icon: 'event_repeat', done: !waiting.length, minutes: Math.ceil(reviewSeconds / 60),
    title: waiting.length ? `Review ${andList(waiting)}` : 'Reviews: all caught up',
    detail: waiting.length
      ? 'Do these first.'
      : 'Nothing is due right now.',
    links: [
      ...reviewDecks.map(d => ({ label: `${d.label} (${d.due})`, path: d.path, query: { mode: 'review' } })),
      ...(rules ? [{ label: `Firewall rules (${rules})`, path: '/ports', query: { view: 'firewalls' } }] : []),
      ...drillsDue.map(x => ({ label: `${DRILL_NAMES[x.f]} (${x.n})`, path: `/exam/drills/${x.f}` })),
    ],
  };
  if (waiting.length && t?.spent) {
    Object.assign(reviews, {
      done: true, minutes: 0, title: 'Reviews: today\'s card time is used',
      detail: `The ${count(due + rules + drills, 'review')} still due wait for tomorrow.`,
    });
  } else if (waiting.length && dueSeconds > cardLeft) {
    // Review mode shows the likeliest to be forgotten first and stops when the card time is used.
    const share = cardLeft / dueSeconds;
    const today = [
      due ? `${Math.max(1, Math.round(due * share))} of ${due} due cards` : '',
      rules && Math.round(rules * share) ? `${Math.round(rules * share)} of ${rules} firewall rules` : '',
      drills ? `${Math.max(1, Math.round(drills * share))} of ${drills} drill questions` : '',
    ].filter(Boolean);
    reviews.title = `Review about ${andList(today)}`;
    reviews.detail = 'Review mode stops when today\'s card time is used.';
  }
  tasks.push(reviews);

  let newSeconds = 0;
  if (phase === 'learn' || phase === 'none' || phase === 'past') {
    const unseen = input.decks.filter(d => d.total > d.studied);
    if (unseen.length) {
      const byLimit = input.decks.reduce((s, d) => s + Math.min(d.newLeftToday, d.total - d.studied), 0);
      const left = t && !t.keepGoing ? Math.min(byLimit, t.newRoom) : byLimit;
      newSeconds = left * NEW_CARD_SECONDS;
      const task: PlanTask = {
        id: 'new', icon: 'add_card', done: left === 0, minutes: Math.ceil(newSeconds / 60),
        title: left ? `Learn up to ${count(left, 'new card')}` : 'New cards: today\'s limit reached',
        detail: left
          ? `Up to ${input.newPerDay} new cards a day in each deck.`
          : 'More tomorrow, or raise the limit in Review settings.',
        links: left ? unseen.filter(d => d.newLeftToday > 0).map(d => ({ label: d.label, path: d.path, query: { mode: 'review' } })) : [],
      };
      if (t && !left && byLimit) {
        // New cards are not out of the daily limit; the card time is.
        task.title = t.learned ? 'New cards: today\'s share learned' : 'No new cards today';
        task.detail = t.learned ? 'That is all today\'s card time has room for. More tomorrow.' : 'Due reviews fill today\'s card time.';
      } else if (t && left) {
        task.detail = 'As many as today\'s card time has room for after your reviews.';
      }
      tasks.push(task);
    }
  }

  if (input.nextLesson && phase !== 'final') {
    const l = input.nextLesson;
    tasks.push({
      id: 'lesson', icon: 'lan', done: false, minutes: l.minutes,
      title: `${l.label}: ${l.title}`,
      detail: `The next ${l.section} lesson. Finishing its self-check marks it complete.`,
      links: [
        { label: 'Open the lesson', path: `/lessons/${l.slug}` },
        // The title up to any colon ("The CIA triad"), so the link stays one line on a phone.
        ...(input.otherLesson ? [{ label: `Or ${input.otherLesson.label}: ${input.otherLesson.title.split(':')[0]}`, path: `/lessons/${input.otherLesson.slug}` }] : []),
      ],
    });
  }

  if (phase !== 'final') {
    const benchmarks = input.exams.filter(countsAsScore);
    const lastFull = benchmarks.filter(e => e.length === 'full').pop();
    const practicedToday = [...input.exams].reverse().find(e => on(e.at) && (countsAsScore(e) || ((e.length === 'weak' || e.length === 'followup') && !isBlankAttempt(e))));
    const practice: PlanTask = { id: 'practice', icon: 'assignment', done: false, title: '', detail: '', links: [], minutes: 0 };
    if (practicedToday) {
      const name = { full: 'full exam', quick: 'quick set', weak: 'weak spots set', followup: 'follow-up exam' }[practicedToday.length as 'full' | 'quick' | 'weak' | 'followup'];
      practice.done = true;
      // A drill shows its percent: only full exams and quick sets estimate the real score.
      const score = countsAsScore(practicedToday) ? practicedToday.knownScaled ?? practicedToday.scaled : `${practicedToday.percent}%`;
      practice.title = `Practice done: ${score} on today's ${name}`;
      practice.detail = 'Read the explanations for anything you missed while it is fresh. Tomorrow picks the next set from your results.';
    } else if (!benchmarks.length) {
      practice.title = 'Take a quick set for a baseline';
      practice.detail = `${examSize('quick')} questions in ${EXAM_SPECS.quick.minutes} minutes. Your score and weak objectives shape the rest of the plan.`;
      practice.links = [{ label: 'Start a quick set', path: '/exam', query: { length: 'quick' } }];
    } else if (phase === 'review' && (!lastFull || input.now - lastFull.at > 3 * DAY)) {
      practice.title = 'Take a full timed exam';
      practice.detail = '90 questions in 90 minutes, like the real thing. Build stamina and check your readiness.';
      practice.links = [{ label: 'Start a full exam', path: '/exam', query: { length: 'full' } }];
    } else if (input.weakSpotsReady) {
      const list = input.weakObjectives.slice(0, 3).join(', ');
      practice.title = 'Practice your weak spots';
      practice.detail = list ? `New questions on what you missed, then more from your weakest objectives (${list}).` : 'New questions on the topics you missed, never the same ones again.';
      practice.links = [{ label: 'Start weak spots', path: '/exam', query: { length: 'weak' } }];
      const l = input.weakLesson;
      if (l) practice.links.push({ label: `Learn it: ${l.label}, ${l.title}`, path: `/lessons/${l.slug}`, query: { part: String(l.part) } });
    } else {
      practice.title = 'Take a quick set';
      practice.detail = 'Keep your exam skills warm and your readiness estimate current.';
      practice.links = [{ label: 'Start a quick set', path: '/exam', query: { length: 'quick' } }];
    }
    const length = practice.links[0]?.query?.['length'] as keyof typeof EXAM_SPECS | undefined;
    if (!practice.done && length) practice.minutes = EXAM_SPECS[length].minutes;
    tasks.push(practice);

    const drilled = [...input.exams].reverse().find(e => on(e.at) && e.length === 'objective');
    const next = input.untestedObjectives[0];
    if (drilled) {
      tasks.push({
        id: 'objective', icon: 'checklist', done: true, minutes: 0,
        title: drilled.objective ? `Objective ${drilled.objective} drilled today` : 'Objective drilled today',
        detail: 'Its questions now count toward your weak spots and readiness.',
        links: [{ label: 'All objectives', path: '/objectives' }],
      });
    } else if (next && benchmarks.length) {
      tasks.push({
        id: 'objective', icon: 'checklist', done: false, minutes: EXAM_SPECS.objective.minutes,
        title: `Drill objective ${next}`,
        detail: `${input.untestedObjectives.length} objective${input.untestedObjectives.length === 1 ? ' has' : 's have'} too few answers to judge.`,
        links: [{ label: `Drill ${next}`, path: '/exam', query: { objective: next } }, { label: 'All objectives', path: '/objectives' }],
      });
    }
  }
  // Someone who has not finished a lesson or taken an exam is taught before being tested.
  const lessonFirst = !input.lessonsDone && !input.exams.some(countsAsScore);
  if (input.minutesPerDay) fitPractice(tasks, input.minutesPerDay, (t ? Math.max(0, cardLeft - reviewSeconds - newSeconds) : 0) / 60, lessonFirst);
  return tasks;
}

/**
 * Fits lessons and practice into the part of the day not kept for cards, plus any card time nothing needs today.
 * Practice exams come first, then an objective drill, then the next lesson, which can be read in part: it reopens
 * where you stop. Before the first lesson and the first exam, the lesson comes first. What does not fit is marked for
 * another day.
 */
function fitPractice(tasks: PlanTask[], minutesPerDay: number, spareCardMinutes: number, lessonFirst = false) {
  let left = minutesPerDay * (1 - CARD_SHARE) + spareCardMinutes;
  const order = lessonFirst ? ['lesson', 'practice', 'objective'] as const : ['practice', 'objective', 'lesson'] as const;
  for (const id of order) {
    const task = tasks.find(x => x.id === id);
    if (!task || task.done) continue;
    if (task.minutes <= left) { left -= task.minutes; continue; }
    if (id === 'lesson' && left >= MIN_LESSON_MINUTES) {
      const part = Math.floor(left);
      task.detail = `About ${part} of its ${task.minutes} minutes today; it reopens where you stop.`;
      task.minutes = part;
      left = 0;
      continue;
    }
    task.later = true;
  }
}

export function buildPlan(input: PlanInput, testedObjectives: number, totalObjectives: number): Plan {
  const daysLeft = input.examDate ? daysUntil(input.examDate, input.now) : null;
  const phase = phaseFor(daysLeft);
  const tasks = planTasks(input, phase, daysLeft);
  const budget = input.minutesPerDay ?? null;
  return {
    daysLeft,
    phase,
    tasks,
    time: {
      budget,
      planned: tasks.filter(t => !t.later).reduce((s, t) => s + t.minutes, 0),
      used: budget && input.cardTime ? Math.round(input.cardTime.used / 60) : 0,
    },
    pace: phase === 'learn' ? pace(input.decks, daysLeft, input.newPerDay) : null,
    readiness: readiness(input, testedObjectives, totalObjectives),
    streak: streak(input.days, input.now),
    activeLast7: activeDays(input.days, input.now),
  };
}
