/**
 * The endless drills: which fact comes next, how an answer rates it, and the question a fact and seed build.
 * Facts are scheduled like firewall rules (firewall-memory.ts): FSRS-6 decides when each is due, missed ones come
 * back within minutes, and known ones after days that grow each time.
 */

import { ExamQuestion } from '../../../models/exam.model';
import { ExamAnswer, ExamItem, ExamLength, GradedQuestion } from '../../../utils/exam-engine';
import { DRILL_FACTS, DRILL_FAMILIES, DRILL_OBJECTIVE, DrillFamily, drillCardKey, parseGeneratedId } from '../../../utils/drill-cards';
import { Rating, ScheduleOptions, SrsCard, isSrsCard, recallNow, schedule } from '../../../utils/srs';
import { CVSS_FACTS, buildCvssQuestion } from './cvss-drills';
import { Rand } from './gen-util';
import { LOG_FACTS, buildLogQuestion } from './log-drills';
import { RISK_FACTS, buildRiskQuestion } from './risk-drills';
import { SUBNET_FACTS, TypedQuestion, buildSubnetQuestion } from './subnet-drills';

/** Each fact's card, by fact id. */
export type DrillMemory = Record<string, SrsCard>;

/** The question being worked on, saved so a refresh shows it again. */
export interface DrillState {
  fact: string;
  seed: number;
  answer?: ExamAnswer;
  /** Typed answers, one per field, for the families answered by typing (subnetting). */
  typed?: string[];
  guessed?: boolean;
  /** Checked and rated; the next question comes when the learner asks for it. */
  checked?: boolean;
}

export function isDrillState(v: unknown, family: DrillFamily): v is DrillState {
  const s = v as DrillState | null | undefined;
  if (!s || typeof s !== 'object' || typeof s.seed !== 'number' || !Number.isInteger(s.seed) || !DRILL_FACTS[family].includes(s.fact)) return false;
  // A picked answer left from when a typed family was multiple choice belongs to a question that no longer exists.
  return !TYPED_FAMILIES.includes(family) || (s.answer === undefined && (s.typed === undefined || isStrings(s.typed)));
}

const isStrings = (v: unknown): v is string[] => Array.isArray(v) && v.every(x => typeof x === 'string');

export function buildDrill(family: DrillFamily, fact: string, seed: number): ExamQuestion | null {
  if (family === 'logs') {
    const f = LOG_FACTS.find(x => x.id === fact);
    return f ? buildLogQuestion(f, seed) : null;
  }
  if (family === 'cvss') {
    const f = CVSS_FACTS.find(x => x.id === fact);
    return f ? buildCvssQuestion(f, seed) : null;
  }
  if (family === 'subnet') return null;
  const f = RISK_FACTS.find(x => x.id === fact);
  return f ? buildRiskQuestion(f, seed) : null;
}

export function factLabel(family: DrillFamily, fact: string): string {
  const facts: { id: string; label: string }[] = { logs: LOG_FACTS, risk: RISK_FACTS, cvss: CVSS_FACTS, subnet: SUBNET_FACTS }[family];
  return facts.find(x => x.id === fact)?.label ?? fact;
}

/** Families answered by typing every value, with nothing to pick from. */
export const TYPED_FAMILIES: readonly DrillFamily[] = ['subnet'];

/** A typed question (subnetting), or null for the families answered by choosing. */
export function buildTypedDrill(family: DrillFamily, fact: string, seed: number): TypedQuestion | null {
  if (family !== 'subnet') return null;
  const f = SUBNET_FACTS.find(x => x.id === fact);
  return f ? buildSubnetQuestion(f, seed) : null;
}

/** A generated question rebuilt from its id ("gen-risk-sle-12345"), as an exam or a saved review needs it. */
export function generatedQuestion(id: string): ExamQuestion | null {
  const g = parseGeneratedId(id);
  return g?.seed !== undefined ? buildDrill(g.family, g.fact, g.seed) : null;
}

/** A family's fact cards from the saved drill work. */
export function drillMemory(work: Record<string, { v: unknown }> | undefined, family: DrillFamily): DrillMemory {
  const out: DrillMemory = {};
  for (const fact of DRILL_FACTS[family]) {
    const card = work?.[drillCardKey(family, fact)]?.v;
    if (isSrsCard(card)) out[fact] = card;
  }
  return out;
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
export function nextFact(family: DrillFamily, memory: DrillMemory, now: number, last?: string, skip?: ReadonlySet<string>): string {
  const left = DRILL_FACTS[family].filter(f => !skip?.has(f));
  const facts = left.length ? left : DRILL_FACTS[family];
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

/** The share of an exam's matching slots that a family's generated questions take. */
export const GENERATED_SHARE: Record<DrillFamily, number> = { logs: 0.5, risk: 0.4, cvss: 0.3, subnet: 0 };
/** At most this many per family in one exam, so an objective drill still asks the rest of its objective. */
export const MAX_GENERATED = 3;
const SECURITY_PLUS: readonly ExamLength[] = ['full', 'quick', 'domain', 'objective', 'pbq'];
const isChoice = (q: ExamQuestion) => q.kind === 'single' || q.kind === 'multi';
/**
 * Which exams each family joins and which questions it may stand in for. Weak-spots drills stay on the bank's own
 * questions. Subnetting is answered by typing, which exams have no question kind for, so it stays in its own drill.
 */
const MIX: Record<DrillFamily, { lengths: readonly ExamLength[]; fits: (q: ExamQuestion) => boolean }> = {
  logs: { lengths: SECURITY_PLUS, fits: q => q.objective === DRILL_OBJECTIVE.logs.objective && q.kind === 'logs' },
  risk: { lengths: SECURITY_PLUS, fits: q => q.objective === DRILL_OBJECTIVE.risk.objective && isChoice(q) },
  cvss: { lengths: SECURITY_PLUS, fits: q => q.objective === DRILL_OBJECTIVE.cvss.objective && isChoice(q) },
  subnet: { lengths: [], fits: () => false },
};

/**
 * Swaps some of an exam's questions for generated ones of the same objective and kind (a log PBQ for a 2.4 log PBQ, a
 * risk sum for a 5.2 question, a CVSS reading for a 4.3 question), about
 * GENERATED_SHARE of them and at most MAX_GENERATED, so exams never run out of new questions. Facts are picked as the
 * drills pick them (due and forgotten first), each once per exam. The items carry the seed in their id, so a resumed
 * or reviewed attempt rebuilds the same questions.
 */
export function mixGenerated(
  items: readonly ExamItem[], questionOf: (id: string) => ExamQuestion | undefined, length: ExamLength, seed: number,
  memory: Record<DrillFamily, DrillMemory>, now: number,
): ExamItem[] {
  const out = [...items];
  const rand = new Rand((seed ^ 0x2545f491) >>> 0);
  for (const family of DRILL_FAMILIES) {
    if (!MIX[family].lengths.includes(length)) continue;
    const slots = out.flatMap((it, i) => {
      const q = questionOf(it.id);
      return q && !parseGeneratedId(q.id) && MIX[family].fits(q) ? [i] : [];
    });
    const want = GENERATED_SHARE[family] * slots.length;
    const count = Math.min(MAX_GENERATED, Math.floor(want) + (rand.float() < want - Math.floor(want) ? 1 : 0));
    const used = new Set<string>();
    let last: string | undefined;
    for (const i of rand.shuffle(slots).slice(0, count)) {
      const fact = nextFact(family, memory[family] ?? {}, now, last, used);
      const qSeed = Math.floor(rand.float() * 2 ** 31);
      const q = buildDrill(family, fact, qSeed);
      if (!q) continue;
      used.add(fact);
      last = fact;
      out[i] = { id: q.id, optionOrder: optionOrder(q, qSeed) };
    }
  }
  return out;
}
