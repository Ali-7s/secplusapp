/**
 * The endless drills: which fact comes next, how an answer rates it, and the question a fact and seed build.
 * Facts are scheduled like firewall rules (firewall-memory.ts): FSRS-6 decides when each is due, missed ones come
 * back within minutes, and known ones after days that grow each time.
 */

import { ExamQuestion } from '../../../models/exam.model';
import { ExamAnswer, GradedQuestion } from '../../../utils/exam-engine';
import { DRILL_FACTS, DrillFamily } from '../../../utils/drill-cards';
import { Rating, ScheduleOptions, SrsCard, recallNow, schedule } from '../../../utils/srs';
import { Rand } from './gen-util';
import { LOG_FACTS, buildLogQuestion } from './log-drills';
import { RISK_FACTS, buildRiskQuestion } from './risk-drills';

/** Each fact's card, by fact id. */
export type DrillMemory = Record<string, SrsCard>;

/** The question being worked on, saved so a refresh shows it again. */
export interface DrillState {
  fact: string;
  seed: number;
  answer?: ExamAnswer;
  guessed?: boolean;
  /** Checked and rated; the next question comes when the learner asks for it. */
  checked?: boolean;
}

export function isDrillState(v: unknown, family: DrillFamily): v is DrillState {
  const s = v as DrillState | null | undefined;
  return !!s && typeof s === 'object' && typeof s.seed === 'number' && Number.isInteger(s.seed) && DRILL_FACTS[family].includes(s.fact);
}

export function buildDrill(family: DrillFamily, fact: string, seed: number): ExamQuestion | null {
  if (family === 'logs') {
    const f = LOG_FACTS.find(x => x.id === fact);
    return f ? buildLogQuestion(f, seed) : null;
  }
  const f = RISK_FACTS.find(x => x.id === fact);
  return f ? buildRiskQuestion(f, seed) : null;
}

export function factLabel(family: DrillFamily, fact: string): string {
  return (family === 'logs' ? LOG_FACTS : RISK_FACTS).find(x => x.id === fact)?.label ?? fact;
}

/** The display order of a question's options or attack types, drawn from its seed so a refresh keeps it. */
export function optionOrder(q: ExamQuestion, seed: number): number[] {
  const n = q.kind === 'logs' ? q.attacks.length : q.kind === 'single' || q.kind === 'multi' ? q.options.length : 0;
  return new Rand(seed ^ 0x5bd1e995).shuffle(Array.from({ length: n }, (_, i) => i));
}

/**
 * The next fact to ask: one still in its learning steps that is due (soonest first), then a due review the learner is
 * likeliest to have forgotten, then a fact never asked (in teaching order), and with nothing due, the one due soonest
 * (practice ahead). The fact just asked waits a turn when there is another to ask.
 */
export function nextFact(family: DrillFamily, memory: DrillMemory, now: number, last?: string): string {
  const facts = DRILL_FACTS[family];
  const pool = last && facts.length > 1 ? facts.filter(f => f !== last) : facts;
  const due = pool.filter(f => memory[f] && memory[f].due <= now);
  const learning = due.filter(f => memory[f].state !== 'review').sort((a, b) => memory[a].due - memory[b].due);
  if (learning.length) return learning[0];
  const reviews = due.filter(f => memory[f].state === 'review')
    .sort((a, b) => (recallNow(memory[a], now) ?? 0) - (recallNow(memory[b], now) ?? 0));
  if (reviews.length) return reviews[0];
  const fresh = pool.find(f => !memory[f]);
  if (fresh) return fresh;
  return [...pool].sort((a, b) => memory[a].due - memory[b].due)[0];
}

/**
 * How a checked question rates its fact: full marks Good; a log with the right attack and some of its lines Hard;
 * anything else Again. A guess never counts as known, however it turned out.
 */
export function drillRating(q: ExamQuestion, g: GradedQuestion, guessed: boolean): Rating {
  if (guessed) return 'again';
  if (g.correct) return 'good';
  const attackRight = q.kind === 'logs' && !!g.parts[g.parts.length - 1]?.ok;
  return attackRight && g.earned > g.max / 2 ? 'hard' : 'again';
}

/**
 * The fact's card after an answer. A right answer on a fact that is not due yet (practice ahead, or a learning step
 * still running) is only counted, so answering early never rushes a fact along; a miss always counts in full.
 */
export function rateFact(card: SrsCard | undefined, rating: Rating, now: number, opts: ScheduleOptions = {}): SrsCard {
  if (rating !== 'again' && card && card.due > now) return { ...card, right: card.right + 1, at: now };
  return schedule(card, rating, now, opts);
}
