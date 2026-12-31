import type { ExamAnswer } from './exam-engine';

/**
 * The Exam Review module: every lesson part that teaches what one practice exam got wrong or only guessed right,
 * gathered on one page at /lessons/exam-review. The exam results page saves the plan when you open it; the lesson
 * page builds the module from it (teach.ts). The plan lives in the progress data like a lesson's work, so it
 * survives a refresh and syncs, and the module keeps its own reading position.
 */

export const EXAM_REVIEW_SLUG = 'exam-review';

/** Where the plan is kept in the Exam Review's lesson work. */
export const REVIEW_PLAN_KEY = 'plan';

export interface ReviewPlan {
  /** The attempt it was made from (its `at`), so the results link goes back to it. */
  at: number;
  /**
   * Each part as "slug#Part title", with how many of the attempt's questions it teaches and their numbers in it
   * ("Question 12"), so the module links to each one. Plans saved before the numbers were kept have none.
   */
  parts: [ref: string, questions: number, numbers?: number[]][];
}

export function isReviewPlan(v: unknown): v is ReviewPlan {
  const p = v as ReviewPlan | null;
  return !!p && typeof p.at === 'number' && Array.isArray(p.parts)
    && p.parts.every(x => Array.isArray(x) && typeof x[0] === 'string' && typeof x[1] === 'number'
      && (x[2] === undefined || (Array.isArray(x[2]) && x[2].every(n => Number.isInteger(n) && n > 0))));
}

/**
 * Answers given in an exam's results review to questions left blank in the exam: kept apart from the attempt, so the
 * score never changes, and saved by attempt (`retryKey`) in the same record as the plan.
 */
export interface ExamRetry {
  answers: Record<string, ExamAnswer>;
  /** Questions whose answer has been checked, so their answer and explanations show. */
  checked: string[];  /** ANSWERS_VERSION when saved. Older saves number some PBQs' parts the old way (see trimmed-parts.ts). */
  v?: number;
}

export const RETRY_PREFIX = 'try:';
export const retryKey = (at: number) => `${RETRY_PREFIX}${at}`;

export function isExamRetry(v: unknown): v is ExamRetry {
  const r = v as ExamRetry | null;
  return !!r && typeof r.answers === 'object' && r.answers !== null && Array.isArray(r.checked) && r.checked.every(id => typeof id === 'string');
}
