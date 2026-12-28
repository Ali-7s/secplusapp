import { ExamQuestion } from '../models/exam.model';
import type { ExamAnswer } from './exam-engine';

/**
 * Saved answers carry this version. Saves without it were made before some PBQs were cut to real-exam size
 * (2026-12-28), so their parts are still numbered the old way and are moved to the new numbering when read.
 */
export const ANSWERS_VERSION = 2;

/**
 * The parts each PBQ lost on 2026-12-28, by index in the old numbering: firewall rules (rows) or Linux command
 * tasks. pbq-inv-miner lost its flows question instead; its host classes keep their places (see alignOldAnswer).
 */
export const CUT_PARTS: Readonly<Record<string, readonly number[]>> = {
  'pbq2-fw-ot-segment': [3],
  'pbq2-fw-cde': [0],
  'pbq2-fw-branch-mgmt': [3],
  'pbq2-fw-host': [3],
  'pbq3-fw-guest-office': [5],
  'pbq3-fw-rd-gateway': [3],
  'pbq3-fw-mail-gateway': [5, 6],
  'pbq-cli-ioc': [1, 6],
  'pbq6-cli-perms': [4],
  'pbq-cli-c2': [0],
};

const without = <T>(list: readonly T[], cut: readonly number[]): T[] => list.filter((_, i) => !cut.includes(i));

/** An answer saved before the cut, moved to the question's new parts. Anything the question no longer asks is dropped. */
export function alignOldAnswer(q: ExamQuestion, a: ExamAnswer): ExamAnswer {
  const cut = CUT_PARTS[q.id];
  const out: ExamAnswer = { ...a };
  if (cut && q.kind === 'firewall' && a.cells) out.cells = without(a.cells, cut);
  if (cut && q.kind === 'cli' && a.picks) out.picks = without(Array.from(a.picks), cut);
  if (q.kind === 'investigate' && !q.flows) delete out.lines;
  return out;
}

/** Parts marked "I'm guessing" before the cut, renumbered; a part that was cut is dropped. */
export function alignOldParts(q: ExamQuestion, parts: readonly number[]): number[] {
  const cut = CUT_PARTS[q.id] ?? [];
  // An investigation numbers its classified hosts first, then the flows: a flows part goes with the flows question.
  const hosts = q.kind === 'investigate' && !q.flows ? q.hosts.filter(h => h.answer).length : Infinity;
  return parts.filter(p => !cut.includes(p) && p < hosts).map(p => p - cut.filter(c => c < p).length);
}

/** All of a saved attempt's answers and guessed parts, moved to the new numbering. */
export function alignOldAnswers(
  answers: Record<string, ExamAnswer>, guessedParts: Record<string, number[]> | undefined, question: (id: string) => ExamQuestion | undefined,
): { answers: Record<string, ExamAnswer>; guessedParts: Record<string, number[]> } {
  const outAnswers: Record<string, ExamAnswer> = {};
  for (const [id, a] of Object.entries(answers)) {
    const q = question(id);
    outAnswers[id] = q ? alignOldAnswer(q, a) : a;
  }
  const outParts: Record<string, number[]> = {};
  for (const [id, parts] of Object.entries(guessedParts ?? {})) {
    const q = question(id);
    const moved = q ? alignOldParts(q, parts) : parts;
    if (moved.length) outParts[id] = moved;
  }
  return { answers: outAnswers, guessedParts: outParts };
}
