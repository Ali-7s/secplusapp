/**
 * The Today page's own small data file (public/data/today.json, written by scripts/today-index.mjs): which objective
 * and lesson part each exam question belongs to, and the names of the glossary cards. The full question bank and
 * glossaries are about 30 times the size, and the plan needs nothing else from them.
 */
import { ExamDomain } from '../models/exam.model';

/** What the plan and the weak spots need to know about a question. */
export interface QuestionSummary {
  id: string;
  objective: string;
  domain: ExamDomain;
  /** The lesson part that teaches it, as in ExamQuestion.teach. */
  teach: string;
  pbq: boolean;
}

export interface TodayIndex { acronyms: string[]; terms: string[]; questions: QuestionSummary[] }

export interface TodayFile {
  acronyms: string[];
  terms: string[];
  parts: string[];
  questions: [id: string, objective: string, part: number, pbq?: 1][];
}

export function readTodayIndex(file: TodayFile): TodayIndex {
  return {
    acronyms: file.acronyms,
    terms: file.terms,
    questions: file.questions.map(([id, objective, part, pbq]) =>
      ({ id, objective, domain: Number(objective[0]) as ExamDomain, teach: file.parts[part], pbq: pbq === 1 })),
  };
}
