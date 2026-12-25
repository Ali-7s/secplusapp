/**
 * Your reading pace: how long lesson parts really take you against their estimates, so the minutes shown on
 * lessons and in the Today plan fit you. The time itself is never shown; only the adjusted estimates are.
 *
 * A part counts once you have moved on past it, or once its lesson is complete. A part left after under a fifth of
 * its estimate was skipped or skimmed, not read, so it is left out; a part that took over three times its estimate
 * counts as three times, so a long break with the tab open cannot swing the result.
 */

import { LessonRecord, LessonTiming } from './progress';

/** Under this share of its estimate, a part was skipped rather than read. */
const SKIPPED = 0.2;
/** A part counts as at most this many times its estimate. */
const CAP = 3;
/** Estimated minutes of finished parts before the pace is trusted fully; until then it leans toward the estimates. */
const TRUSTED_AFTER = 60;
/** The pace never goes outside this range. */
const SLOWEST = 3, FASTEST = 0.4;

const valid = (t: unknown): t is LessonTiming =>
  Array.isArray(t) && typeof t[0] === 'number' && t[0] >= 0 && typeof t[1] === 'number' && t[1] > 0;

/** How many times the estimates your lessons take: 1.25 means a 40-minute lesson takes you about 50. */
export function lessonPace(lessons: Record<string, LessonRecord>): number {
  let spent = 0, planned = 0;
  for (const lesson of Object.values(lessons)) {
    for (const t of Object.values(lesson?.timing ?? {})) {
      if (!valid(t) || !(t[2] || lesson.completedAt)) continue;
      const [seconds, minutes] = t;
      if (seconds < minutes * 60 * SKIPPED) continue;
      spent += Math.min(seconds / 60, minutes * CAP);
      planned += minutes;
    }
  }
  if (!planned) return 1;
  const trust = Math.min(1, planned / TRUSTED_AFTER);
  const pace = 1 + (spent / planned - 1) * trust;
  return Math.min(SLOWEST, Math.max(FASTEST, pace));
}

/** An estimate in minutes, fitted to your pace. */
export const pacedMinutes = (minutes: number, pace: number) => Math.max(1, Math.round(minutes * pace));
