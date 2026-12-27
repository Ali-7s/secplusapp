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
  /** Each part as "slug#Part title", with how many of the attempt's questions it teaches. */
  parts: [ref: string, questions: number][];
}

export function isReviewPlan(v: unknown): v is ReviewPlan {
  const p = v as ReviewPlan | null;
  return !!p && typeof p.at === 'number' && Array.isArray(p.parts)
    && p.parts.every(x => Array.isArray(x) && typeof x[0] === 'string' && typeof x[1] === 'number');
}
