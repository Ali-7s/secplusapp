/**
 * The practice exam in progress. It is kept with the progress, so it syncs: an exam started on one device can be
 * finished on another. The attempt saved last wins, but an older copy still adds what the newer one lacks, so
 * answers made on a device that had not caught up yet are not lost.
 */

import type { ExamDomain } from '../models/exam.model';
import type { ExamAnswer, ExamItem, ExamLength } from './exam-engine';

export type ExamMode = 'exam' | 'study';

/** What is saved so a refresh, or another device, can carry on with the attempt. */
export interface SavedAttempt {
  length: ExamLength;
  mode: ExamMode;
  seed: number;
  /** The drawn questions. Older saves lack it and are rebuilt from the seed. */
  items?: ExamItem[];
  answers: Record<string, ExamAnswer>;
  flagged: string[];
  /** The objective of an objective drill. */
  objective?: string;
  /** The domain of a domain exam. */
  domain?: ExamDomain;
  /** Questions marked "I'm guessing". Older saves lack it. */
  guessed?: string[];
  /** Parts of questions marked "I'm guessing" (see hasGuessParts), by question id. Older saves lack it. */
  guessedParts?: Record<string, number[]>;
  checked: string[];
  index: number;
  deadline: number | null;
  /** A stopwatch-timed attempt (the PBQ pack): milliseconds spent on each question so far, by question id. */
  spent?: Record<string, number>;  /** ANSWERS_VERSION when saved. Older saves number some PBQs' parts the old way (see trimmed-parts.ts). */
  v?: number;
}

export interface UnfinishedExam {
  /** When the attempt was last saved, or ended. */
  at: number;
  /** The attempt, absent once it is finished or discarded. */
  attempt?: SavedAttempt;
  /** Attempts finished, discarded or replaced, by seed, with when: an old copy from another device cannot bring one back. */
  ended?: Record<string, number>;
}

/** The most ended attempts remembered; the oldest give way. */
export const MAX_ENDED = 20;

const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Reads a stored attempt defensively: anything not shaped like one is dropped. */
export function parseAttempt(v: unknown): SavedAttempt | undefined {
  const a = v as Partial<SavedAttempt> | null;
  if (!a || typeof a !== 'object' || typeof a.length !== 'string' || !isNumber(a.seed) || !isNumber(a.index)) return undefined;
  if (!a.answers || typeof a.answers !== 'object' || !Array.isArray(a.flagged) || !Array.isArray(a.checked)) return undefined;
  if (a.items !== undefined && !Array.isArray(a.items)) return undefined;
  return { ...a, deadline: isNumber(a.deadline) ? a.deadline : null } as SavedAttempt;
}

export function parseUnfinished(v: unknown): UnfinishedExam | undefined {
  const u = v as Partial<UnfinishedExam> | null;
  if (!u || typeof u !== 'object' || !isNumber(u.at)) return undefined;
  const attempt = parseAttempt(u.attempt);
  const ended = capEnded(Object.fromEntries(Object.entries(u.ended && typeof u.ended === 'object' ? u.ended : {}).filter(([, at]) => isNumber(at))));
  return tidy(u.at, attempt, ended);
}

function capEnded(ended: Record<string, number>): Record<string, number> {
  const kept = Object.entries(ended).sort(([p, x], [q, y]) => y - x || (p < q ? -1 : 1)).slice(0, MAX_ENDED);
  return Object.fromEntries(kept);
}

/** An attempt that has ended is never kept, even when an old copy saved it again. */
function tidy(at: number, attempt: SavedAttempt | undefined, ended: Record<string, number>): UnfinishedExam {
  const live = attempt && !Object.hasOwn(ended, String(attempt.seed));
  return { at, ...(live ? { attempt } : {}), ...(Object.keys(ended).length ? { ended } : {}) };
}

/** Saves the attempt in progress. A different attempt saved before it was replaced, so it counts as ended. */
export function keepAttempt(u: UnfinishedExam | undefined, attempt: SavedAttempt, now: number): UnfinishedExam {
  const ended = { ...u?.ended };
  if (u?.attempt && u.attempt.seed !== attempt.seed) ended[u.attempt.seed] = now;
  return tidy(now, attempt, capEnded(ended));
}

/** Ends an attempt (finished or discarded). Another attempt saved since is kept. */
export function endAttempt(u: UnfinishedExam | undefined, seed: number, now: number): UnfinishedExam {
  const attempt = u?.attempt && u.attempt.seed !== seed ? u.attempt : undefined;
  return tidy(now, attempt, capEnded({ ...u?.ended, [seed]: now }));
}

/**
 * Two copies of the same attempt. The newer decides where you are and wins any answer both changed; the older adds
 * the answers, flags and guesses the newer has not touched. Checked answers stay checked, and time spent is the larger.
 */
export function mergeAttempt(older: SavedAttempt, newer: SavedAttempt): SavedAttempt {
  const answers: Record<string, ExamAnswer> = { ...older.answers };
  for (const [id, a] of Object.entries(newer.answers)) answers[id] = { ...older.answers[id], ...a };
  // A question the newer copy has not touched keeps the older copy's marks; one it has touched keeps its own.
  const marks = (pick: (a: SavedAttempt) => string[] | undefined) => {
    const out = new Set(pick(newer) ?? []);
    for (const id of pick(older) ?? []) if (!Object.hasOwn(newer.answers, id)) out.add(id);
    return [...out];
  };
  const guessedParts: Record<string, number[]> = {};
  for (const [id, parts] of Object.entries(older.guessedParts ?? {})) if (!Object.hasOwn(newer.answers, id)) guessedParts[id] = parts;
  Object.assign(guessedParts, newer.guessedParts);
  const out: SavedAttempt = {
    ...newer, answers, flagged: marks(a => a.flagged), guessed: marks(a => a.guessed), guessedParts,
    checked: [...new Set([...newer.checked, ...older.checked])],
  };
  if (newer.spent || older.spent) {
    const spent: Record<string, number> = { ...older.spent };
    for (const [id, ms] of Object.entries(newer.spent ?? {})) spent[id] = Math.max(spent[id] ?? 0, ms);
    out.spent = spent;
  }
  return out;
}

/** Text that orders two copies saved at the same moment the same way on every device. */
const tieBreak = (u: UnfinishedExam) => JSON.stringify(u.attempt ?? null);

/**
 * Two devices' exams in progress. An ended attempt stays ended. Of two different attempts the one saved last wins;
 * two copies of the same attempt are combined (mergeAttempt).
 */
export function mergeUnfinished(a: UnfinishedExam | undefined, b: UnfinishedExam | undefined): UnfinishedExam | undefined {
  if (!a || !b) return a ?? b;
  const ended: Record<string, number> = { ...a.ended };
  for (const [seed, at] of Object.entries(b.ended ?? {})) ended[seed] = Math.max(ended[seed] ?? 0, at);
  const [older, newer] = b.at > a.at || (b.at === a.at && tieBreak(b) > tieBreak(a)) ? [a, b] : [b, a];
  const live = (u: UnfinishedExam) => (u.attempt && !Object.hasOwn(ended, String(u.attempt.seed)) ? u.attempt : undefined);
  const x = live(older), y = live(newer);
  const attempt = x && y ? (x.seed === y.seed ? mergeAttempt(x, y) : y) : y ?? x;
  return tidy(newer.at, attempt, capEnded(ended));
}
