import { ChoiceQuestion, CliQuestion, ExamDomain, ExamOption, ExamQuestion, InvestigateQuestion, LogQuestion, MatchQuestion, NO_ATTACK, isPbq } from '../models/exam.model';
import { lessonBySlug } from '../components/networking/lessons/lesson-index';

export interface ExamSpec {
  label: string;
  minutes: number;
  pbqs: number;
  /** Multiple choice per domain, following the SY0-701 weights. */
  perDomain?: Record<ExamDomain, number>;
  /** Or a flat count drawn from the whole (filtered) pool. */
  choices?: number;
  /** Only questions linked to a Networking Basics lesson. */
  networking?: boolean;
  /** One PBQ of each kind (firewall, ordering, log, matching, Linux commands, investigation) before any kind repeats. */
  everyKind?: boolean;
  /** Timed by a stopwatch per question instead of a deadline, to gauge how long PBQs take (`minutes` is unused). */
  stopwatch?: boolean;
  /** A flat `choices` draw that still asks every objective in the pool before a second question from any. */
  everyObjective?: boolean;
}

/** How each exam is assembled. PBQs come first, as on the real exam; the rest follows the SY0-701 domain weights. */
export const EXAM_SPECS = {
  full: { label: 'Full exam', minutes: 90, pbqs: 5, perDomain: { 1: 10, 2: 19, 3: 15, 4: 24, 5: 17 } },
  /**
   * One slot at least for each objective (Domain 1 has 4, Domain 4 has 9), still close to the real domain weights.
   * 32 questions in 35 minutes is still a little more time per question than the real exam's 90 in 90.
   */
  quick: { label: 'Quick set', minutes: 35, pbqs: 2, perDomain: { 1: 4, 2: 6, 3: 5, 4: 9, 5: 6 } },
  /** Five PBQs and nothing else, timed question by question, to see how long the real exam's PBQs will take. */
  pbq: { label: 'PBQ pack', minutes: 0, pbqs: 5, choices: 0, everyKind: true, stopwatch: true },
  network: { label: 'Networking drill', minutes: 30, pbqs: 2, choices: 23, networking: true },
  /** Built from the learner's history: the caller passes only the questions to draw from. */
  weak: { label: 'Weak spots', minutes: 35, pbqs: 2, choices: 28 },
  /** One exam objective, opened from the Objectives page: the caller passes only that objective's questions. */
  objective: { label: 'Objective drill', minutes: 25, pbqs: 1, choices: 15 },
  /** One domain, picked on the exam page: the caller passes only that domain's questions. Every objective comes first. */
  domain: { label: 'Domain exam', minutes: 35, pbqs: 2, choices: 28, everyObjective: true },
  /**
   * Opened from an attempt's results: new questions on the lesson parts it missed or guessed (see followUpQuestions).
   * The page builds the items; `pbqs` is the most PBQs it may hold.
   */
  followup: { label: 'Follow-up exam', minutes: 35, pbqs: 2, choices: 28 },
} satisfies Record<string, ExamSpec>;
export type ExamLength = keyof typeof EXAM_SPECS;

/** A length's label inside a sentence ("Start full exam"); an acronym stays in capitals ("Start PBQ pack"). */
export const lowerLabel = (label: string) => label.replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase());

export function examSize(length: ExamLength): number {
  const spec: ExamSpec = EXAM_SPECS[length];
  return spec.pbqs + (spec.choices ?? Object.values(spec.perDomain ?? {}).reduce((s, n) => s + n, 0));
}

/** PBQs are worth more than a multiple choice question and earn partial credit; multiple choice is all or nothing. */
export const PBQ_POINTS = 3;
/** CompTIA reports 100 to 900 and passes at 750. Its scaling is not public, so this is a straight-line estimate. */
export const PASSING_SCALED = 750;
/** The real exam: 90 minutes for at most 90 questions. */
export const REAL_EXAM_MINUTES = 90;
export const REAL_EXAM_QUESTIONS = 90;

/**
 * What a PBQ pace leaves for the rest of the real exam: the minutes left once `pbqs` PBQs have taken `seconds`, the
 * questions still to answer, and the seconds each of those gets. Seconds left are never below zero.
 */
export function paceAfterPbqs(seconds: number, pbqs: number): { minutesLeft: number; others: number; perQuestion: number } {
  const left = Math.max(0, REAL_EXAM_MINUTES * 60 - seconds);
  const others = REAL_EXAM_QUESTIONS - pbqs;
  return { minutesLeft: Math.floor(left / 60), others, perQuestion: Math.floor(left / others) };
}

export interface ExamItem {
  id: string;
  /** Display order of a choice question's options (indexes into `options`). */
  optionOrder?: number[];
  /** Starting order of an ordering PBQ (indexes into `items`). */
  itemOrder?: number[];
}

export interface ExamAnswer {
  /** Option indexes (original, not display) for single and multi. */
  choices?: number[];
  /** Firewall cells, one record per row keyed by column. */
  cells?: Record<string, string>[];
  /** Match picks, one per prompt. */
  picks?: string[];
  /** Ordering PBQ: item indexes in the learner's order. */
  order?: number[];
  /** Log PBQ: the lines selected as malicious. The attack type picked is `choices[0]`. Investigation: the flows selected. */
  lines?: number[];
  /**
   * Terminal PBQs: the commands run in each terminal, by host id ("" for a Linux command PBQ's own terminal). They are
   * replayed when the page comes back, so the terminal shows what it showed. Not part of the answer.
   */
  runs?: Record<string, string[]>;
  /** Investigation PBQ: the hosts whose terminals are open, and the host whose details are showing. */
  open?: string[];
  view?: string;
}

/** Commands kept per terminal, and the longest command kept, so a saved attempt stays small. */
export const MAX_RUNS = 60;
export const MAX_RUN_LENGTH = 400;

export interface GradedPart {
  label: string;
  given: string;
  expected: string;
  ok: boolean;
  why: string;
  /** The label is a log line, shown in code type. */
  code?: boolean;
  /** The answers are commands, shown in code type. */
  mono?: boolean;
  /** For a wrong typed command: what was wrong with it, worked out from the command itself. */
  miss?: string;
}

export interface GradedQuestion {
  id: string;
  earned: number;
  max: number;
  /** True only for full marks. */
  correct: boolean;
  answered: boolean;
  /** Per row, prompt or position breakdown for PBQs. */
  parts: GradedPart[];
}

export interface ExamGrade {
  earned: number;
  max: number;
  percent: number;
  scaled: number;
  passed: boolean;
  correctCount: number;
  byDomain: Record<ExamDomain, { earned: number; max: number }>;
  results: GradedQuestion[];
}

/** Small seeded generator (mulberry32) so an exam can be rebuilt from its seed after a page reload. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffled<T>(list: readonly T[], rand: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** A log PBQ's attack types in display order: shuffled, except No attack detected, which always comes last. */
export function attackOrder(attacks: readonly ExamOption[], shuffle: (indexes: number[]) => number[]): number[] {
  const none = attacks.findIndex(o => o.text === NO_ATTACK);
  const rest = shuffle(range(attacks.length).filter(i => i !== none));
  return none < 0 ? rest : [...rest, none];
}

/** How many past attempts each question appeared in, keyed by question id. */
export type SeenCounts = Record<string, number>;

/** The PBQs that take longest to answer, at about real-exam pace 7 to 12 minutes each. */
export const LONG_PBQ_KINDS: ReadonlySet<ExamQuestion['kind']> = new Set(['firewall', 'cli', 'investigate']);

/**
 * At most this many long PBQs in one exam, so the PBQs never use up most of the time before the first multiple choice
 * question: two in a full exam (the firewall table and one more), one when an exam has one or two PBQs. The PBQ pack
 * is exempt: it exists to time one of every kind.
 */
export const maxLongPbqs = (pbqs: number) => Math.ceil(pbqs / 3);

/**
 * Draws an exam from the pool: PBQs first, then multiple choice spread by domain weight, every objective of a domain
 * at least once when it has the slots (full exam, quick set and domain exam), in random order. `rank`, for a weak-spots exam, puts questions with a lower rank first (see
 * weakQuestionRanks); otherwise, and within a rank, the least-seen questions come first.
 */
export function buildExam(
  pool: readonly ExamQuestion[], length: ExamLength, seed: number, seen: SeenCounts = {}, rank?: ReadonlyMap<string, number>,
): ExamItem[] {
  const spec: ExamSpec = EXAM_SPECS[length];
  const rand = seededRandom(seed);
  const rankOf = (q: ExamQuestion) => rank?.get(q.id) ?? 0;
  // Random order, then a stable sort by rank and times seen: unseen first, ties stay random.
  const freshFirst = (list: ExamQuestion[]) => shuffled(list, rand).sort((a, b) => rankOf(a) - rankOf(b) || (seen[a.id] ?? 0) - (seen[b.id] ?? 0));
  if (spec.networking) pool = pool.filter(q => lessonBySlug(q.lesson)?.track === 'networking');
  // Every exam gets at least one firewall rule table, the PBQ type learners most need practice on. Exams with room
  // for more also get an ordering task, so drag and drop is always practiced.
  // A ranked exam takes its PBQs in rank order instead: a missed PBQ matters more than practicing each kind.
  const allPbqs = freshFirst(pool.filter(isPbq));
  const firewall = rank ? undefined : allPbqs.find(q => q.kind === 'firewall');
  const ordering = !rank && spec.pbqs >= 3 ? allPbqs.find(q => q.kind === 'order') : undefined;
  // A PBQ pack takes the least-seen PBQ of every kind, so each pack mixes the kinds and rotates through the bank.
  const first: ExamQuestion[] = spec.everyKind
    // The kinds seen least in past attempts go first, so a pack of five rotates through all six kinds even while
    // every kind still has unseen PBQs.
    ? (['firewall', 'order', 'logs', 'match', 'cli', 'investigate'] as const).flatMap(kind => allPbqs.find(q => q.kind === kind) ?? [])
      .map(q => ({ q, n: allPbqs.reduce((sum, o) => sum + (o.kind === q.kind ? (seen[o.id] ?? 0) : 0), 0) }))
      .sort((a, b) => a.n - b.n || (seen[a.q.id] ?? 0) - (seen[b.q.id] ?? 0))
      .map(k => k.q)
    : [...(firewall ? [firewall] : []), ...(ordering ? [ordering] : [])];
  const picked = [...first, ...allPbqs.filter(q => !first.includes(q))];
  const cap = spec.everyKind ? Infinity : maxLongPbqs(spec.pbqs);
  const chosen: ExamQuestion[] = [];
  let long = 0;
  for (const q of picked) {
    if (chosen.length >= spec.pbqs) break;
    if (LONG_PBQ_KINDS.has(q.kind) && long++ >= cap) continue;
    chosen.push(q);
  }
  // Too few short PBQs to fill the slots (a small pool): take long ones after all.
  for (const q of picked) if (chosen.length < spec.pbqs && !chosen.includes(q)) chosen.push(q);
  const pbqs = shuffled(chosen, rand);
  // The least-seen question of every objective first, so an objective with few questions is never crowded out by one
  // with many (2.4 has seven times the questions of 4.7); the rest of the slots are least-seen.
  const everyObjectiveFirst = (fresh: ExamQuestion[]) => {
    const met = new Set<string>(), firsts = new Set<ExamQuestion>();
    for (const q of fresh) if (!met.has(q.objective)) { met.add(q.objective); firsts.add(q); }
    return [...firsts, ...fresh.filter(q => !firsts.has(q))];
  };
  const choices: ExamQuestion[] = [];
  if (spec.perDomain) {
    for (const domain of [1, 2, 3, 4, 5] as ExamDomain[]) {
      choices.push(...everyObjectiveFirst(freshFirst(pool.filter(q => !isPbq(q) && q.domain === domain))).slice(0, spec.perDomain[domain]));
    }
  } else {
    const fresh = freshFirst(pool.filter(q => !isPbq(q)));
    choices.push(...(spec.everyObjective ? everyObjectiveFirst(fresh) : fresh).slice(0, spec.choices));
  }
  return [...pbqs, ...shuffled(choices, rand)].map(q => examItem(q, rand));
}

/** A question as an exam holds it: its options, attack types or steps in a random order. */
export function examItem(q: ExamQuestion, rand: () => number): ExamItem {
  const item: ExamItem = { id: q.id };
  if (q.kind === 'single' || q.kind === 'multi') item.optionOrder = shuffled(range(q.options.length), rand);
  if (q.kind === 'logs') item.optionOrder = attackOrder(q.attacks, xs => shuffled(xs, rand));
  if (q.kind === 'order') {
    let order = shuffled(range(q.items.length), rand);
    // Never hand out an ordering PBQ that is already solved.
    while (q.items.length > 1 && order.every((v, i) => v === i)) order = shuffled(order, rand);
    item.itemOrder = order;
  }
  return item;
}

/** Part of a matching question: prompts shown together, over one answer bank or (with no pool) as dropdowns. */
export interface MatchSegment { pool: string[] | null; prompts: number[] }

/** Fewest prompts in a row sharing their answers that makes a drag-and-drop board worth having. */
const MIN_BOARD_PROMPTS = 3;

/**
 * Splits a matching question into drag-and-drop boards and dropdowns. A run of prompts with the same answers is a
 * board. A prompt with answers of its own stays a dropdown, as a configuration form does on the real exam.
 */
export function matchSegments(q: MatchQuestion): MatchSegment[] {
  const answers = (i: number) => q.prompts[i].choices ?? q.choices ?? [];
  const key = (i: number) => [...answers(i)].sort().join('\u0000');
  // The bank is shown in alphabetical order, never as stored: the data lists answers in the order of the prompts.
  const bank = (i: number) => [...answers(i)].sort((a, b) => a.localeCompare(b, 'en', { numeric: true, sensitivity: 'base' }));
  const out: MatchSegment[] = [];
  let run: number[] = [];
  const flush = () => {
    if (run.length >= MIN_BOARD_PROMPTS) out.push({ pool: bank(run[0]), prompts: run });
    else for (const i of run) out.push({ pool: null, prompts: [i] });
    run = [];
  };
  q.prompts.forEach((_, i) => {
    if (run.length && key(run[0]) !== key(i)) flush();
    run.push(i);
  });
  flush();
  return out;
}

export function correctIndexes(q: ChoiceQuestion): number[] {
  return q.options.map((o, i) => (o.correct ? i : -1)).filter(i => i >= 0);
}

export function isAnswered(q: ExamQuestion, a: ExamAnswer | undefined): boolean {
  if (!a) return false;
  switch (q.kind) {
    case 'single':
      return (a.choices?.length ?? 0) > 0;
    case 'multi':
      // "Select TWO" with one pick is started, not answered.
      return (a.choices?.length ?? 0) >= correctIndexes(q).length;
    case 'firewall':
      return q.rows.every((_, r) => q.columns.every(c => !!a.cells?.[r]?.[c]?.trim()));
    case 'match':
      return q.prompts.every((_, i) => !!a.picks?.[i]);
    case 'order':
      return (a.order?.length ?? 0) === q.items.length;
    case 'logs':
      // Saying there was no attack is a whole answer with no lines selected.
      return (a.choices?.length ?? 0) > 0 && ((a.lines?.length ?? 0) > 0 || q.attacks[a.choices![0]]?.text === NO_ATTACK);
    case 'cli':
      return q.tasks.every((_, i) => !!a.picks?.[i]?.trim());
    case 'investigate':
      return classified(q).every(i => !!a.picks?.[i]) && (!q.flows || (a.lines?.length ?? 0) > 0);
  }
}

/** The hosts an investigation PBQ asks to classify, by index. */
export const classified = (q: InvestigateQuestion) => q.hosts.flatMap((h, i) => (h.answer ? [i] : []));

/**
 * Marks a typed command for a task of a Linux command PBQ. The shell that runs it is large, so it is not part of this
 * file: utils/cli-check.ts sets it, and every page that shows these PBQs imports that file.
 */
let commandCheck: ((q: CliQuestion, task: number, typed: string) => boolean) | null = null;
const checked = new Map<string, boolean>();
export function useCommandCheck(fn: (q: CliQuestion, task: number, typed: string) => boolean,
  diagnose?: (q: CliQuestion, task: number, typed: string) => string) { commandCheck = fn; commandDiagnose = diagnose ?? null; }
let commandDiagnose: ((q: CliQuestion, task: number, typed: string) => string) | null = null;
const diagnosed = new Map<string, string>();

/** What was wrong with a typed command, kept so the review does not rerun it on every redraw. */
function typedMiss(q: CliQuestion, task: number, typed: string): string {
  if (!commandDiagnose) return '';
  const key = `${q.id}\u0000${task}\u0000${typed}`;
  let miss = diagnosed.get(key);
  if (miss === undefined) {
    miss = commandDiagnose(q, task, typed);
    if (diagnosed.size > 2000) diagnosed.clear();
    diagnosed.set(key, miss);
  }
  return miss;
}

/** A typed command's mark, remembered: change detection asks for grades many times. */
function typedOk(q: CliQuestion, task: number, typed: string): boolean {
  const key = `${q.id}\u0000${task}\u0000${typed}`;
  let ok = checked.get(key);
  if (ok === undefined) {
    if (!commandCheck) throw new Error('Linux command PBQs need utils/cli-check imported first');
    ok = commandCheck(q, task, typed);
    if (checked.size > 2000) checked.clear();
    checked.set(key, ok);
  }
  return ok;
}

/** Has the learner touched the question at all (used for partially filled PBQs in the navigator). */
export function isStarted(q: ExamQuestion, a: ExamAnswer | undefined): boolean {
  if (!a) return false;
  return (a.choices?.length ?? 0) > 0 || (a.picks ?? []).some(Boolean)
    || (a.cells ?? []).some(row => !!row && Object.values(row).some(Boolean)) || !!a.order || (a.lines?.length ?? 0) > 0;
}

const same = (x: string | undefined, y: string) => (x ?? '').trim().toLowerCase() === y.trim().toLowerCase();

/** The firewall column the learner types into, because knowing the number is the point. The others are lists. */
export const isTypedColumn = (column: string) => column === 'Port';

/** A typed port in one form, so "any" and "*", "n/a" and "Not applicable", or "16384 - 32767" and "16384-32767" compare equal. */
export function normalizePort(text: string): string {
  // The protocol has its own column, so "TCP 443", "443/tcp" and "port 443" all mean port 443 here.
  const t = text.trim().toLowerCase()
    .replace(/^(?:(?:tcp|udp)\s*[/:]?\s*)?(?:ports?\s*[:#]?\s*)?/, '')
    .replace(/\s*[/:]?\s*(?:tcp|udp)$/, '').trim();
  if (t === 'any' || t === 'all' || t === '*') return 'any';
  if (t === 'n/a' || t === 'na' || t === 'none' || t === 'not applicable') return 'not applicable';
  const m = /^(\d+)(?:\s*(?:-|–|—|to)\s*(\d+))?$/.exec(t);
  if (!m) return t;
  return m[2] ? `${Number(m[1])}-${Number(m[2])}` : String(Number(m[1]));
}

export function gradeQuestion(q: ExamQuestion, a: ExamAnswer | undefined, item?: ExamItem): GradedQuestion {
  const answered = isStarted(q, a);
  if (q.kind === 'single' || q.kind === 'multi') {
    const want = correctIndexes(q);
    const got = [...new Set(a?.choices ?? [])].sort((x, y) => x - y);
    const correct = got.length === want.length && got.every((v, i) => v === want[i]);
    return { id: q.id, earned: correct ? 1 : 0, max: 1, correct, answered, parts: [] };
  }
  if (q.kind === 'logs') return gradeLogs(q, a, answered);
  if (q.kind === 'cli') return gradeCli(q, a, answered);
  if (q.kind === 'investigate') return gradeInvestigation(q, a, answered);
  let parts: GradedPart[] = [];
  if (q.kind === 'firewall') {
    let okCells = 0;
    parts = q.rows.map((row, r) => {
      const cell = (c: string) => a?.cells?.[r]?.[c] ?? '';
      const cellOk = (c: string) => isTypedColumn(c) ? normalizePort(cell(c)) === normalizePort(row.answer[c]) : same(cell(c), row.answer[c]);
      const rowOk = q.columns.filter(cellOk).length;
      okCells += rowOk;
      return {
        label: `Rule ${r + 1}`,
        given: q.columns.map(c => cell(c).trim() || '(blank)').join(' | '),
        expected: q.columns.map(c => row.answer[c]).join(' | '),
        ok: rowOk === q.columns.length,
        why: row.why,
      };
    });
    return finish(q.id, okCells / (q.rows.length * q.columns.length), parts, answered);
  }
  if (q.kind === 'match') {
    parts = q.prompts.map((p, i) => ({
      label: p.label,
      given: a?.picks?.[i] || '(blank)',
      expected: p.answer,
      ok: same(a?.picks?.[i], p.answer),
      why: p.why,
    }));
  } else if (q.kind === 'order') {
    // An order never touched is not an answer: the shuffled starting order would otherwise score by chance.
    const order = a?.order;
    parts = q.items.map((it, pos) => ({
      label: `Position ${pos + 1}`,
      given: (order && q.items[order[pos]]?.text) || '(blank)',
      expected: it.text,
      ok: !!order && order[pos] === pos,
      why: it.why,
    }));
  }
  return finish(q.id, parts.filter(p => p.ok).length / parts.length, parts, answered);
}

/**
 * A log PBQ is worth half for the lines and half for the attack type. Each malicious line found earns its share of
 * the lines' half and each normal line selected takes one share away, so selecting everything earns nothing.
 */
function gradeLogs(q: LogQuestion, a: ExamAnswer | undefined, answered: boolean): GradedQuestion {
  const picked = new Set(a?.lines ?? []);
  const label = (bad: boolean) => (bad ? 'Malicious' : 'Normal');
  const lines: GradedPart[] = q.lines.map((l, i) => ({
    label: l.text, code: true, given: label(picked.has(i)), expected: label(!!l.malicious), ok: picked.has(i) === !!l.malicious, why: l.why,
  }));
  const bad = q.lines.filter(l => l.malicious).length;
  const found = q.lines.filter((l, i) => l.malicious && picked.has(i)).length;
  const falseAlarms = q.lines.filter((l, i) => !l.malicious && picked.has(i)).length;
  // With nothing to find, the lines are right only if none was selected.
  const lineScore = bad ? Math.max(0, found - falseAlarms) / bad : falseAlarms ? 0 : 1;
  const right = q.attacks.find(o => o.correct)!;
  const mine = q.attacks[a?.choices?.[0] ?? -1];
  const attackOk = !!mine?.correct;
  const attack: GradedPart = {
    label: 'Attack type', given: mine?.text ?? '(blank)', expected: right.text, ok: attackOk,
    why: attackOk || !mine ? right.why : `${mine.why} ${right.why}`,
  };
  return finish(q.id, (lineScore + (attackOk ? 1 : 0)) / 2, [...lines, attack], answered);
}

/** Each task is one part: a typed command marked by what it does, a picked one by the option. */
function gradeCli(q: CliQuestion, a: ExamAnswer | undefined, answered: boolean): GradedQuestion {
  const parts: GradedPart[] = q.tasks.map((t, i) => {
    const given = a?.picks?.[i]?.trim() ?? '';
    const ok = !!given && (t.options ? given === t.answer : typedOk(q, i, given));
    // A different command that does the same job is right: show theirs, and the model answer with the reason.
    const other = ok && !t.options && given !== t.answer;
    const miss = !ok && given && !t.options ? typedMiss(q, i, given) : '';
    return { label: t.prompt, given: given || '(blank)', expected: other ? given : t.answer, ok, mono: true, why: other ? `${t.why} The model answer was ${t.answer}` : t.why, ...(miss ? { miss } : {}) };
  });
  return finish(q.id, parts.filter(p => p.ok).length / parts.length, parts, answered);
}

/**
 * An investigation is worth its classified hosts and its flows equally, when it has both. The flows score as a log
 * PBQ's lines do: each malicious flow found earns its share and each normal one selected takes one away.
 */
function gradeInvestigation(q: InvestigateQuestion, a: ExamAnswer | undefined, answered: boolean): GradedQuestion {
  const hosts = classified(q);
  const hostParts: GradedPart[] = hosts.map(i => {
    const h = q.hosts[i];
    const given = a?.picks?.[i] ?? '';
    return { label: `${h.name} (${h.ip})`, given: given || '(blank)', expected: h.answer!, ok: same(given, h.answer!), why: h.why ?? '' };
  });
  const picked = new Set(a?.lines ?? []);
  const label = (bad: boolean) => (bad ? 'Malicious' : 'Normal');
  const flows = q.flows?.lines ?? [];
  const flowParts: GradedPart[] = flows.map((l, i) => ({
    label: l.text, code: true, given: label(picked.has(i)), expected: label(!!l.malicious), ok: picked.has(i) === !!l.malicious, why: l.why,
  }));
  const sections: number[] = [];
  if (hostParts.length) sections.push(hostParts.filter(p => p.ok).length / hostParts.length);
  if (flows.length) {
    const bad = flows.filter(l => l.malicious).length;
    const found = flows.filter((l, i) => l.malicious && picked.has(i)).length;
    const falseAlarms = flows.filter((l, i) => !l.malicious && picked.has(i)).length;
    sections.push(bad ? Math.max(0, found - falseAlarms) / bad : 0);
  }
  const fraction = sections.length ? sections.reduce((x, y) => x + y, 0) / sections.length : 0;
  return finish(q.id, fraction, [...hostParts, ...flowParts], answered);
}

/**
 * Parts of a question that can each be marked "I'm guessing": the options picked in a multiple choice question (by
 * option index), and otherwise the parts of its grade (GradedQuestion.parts): firewall rows, matching prompts, and log
 * lines with the attack type after them. An ordering PBQ has none: its order is one answer.
 */
export const hasGuessParts = (q: ExamQuestion) => q.kind !== 'single' && q.kind !== 'order';

/**
 * An answer with the right guesses taken out, so they grade as blank. Wrong guesses stay: a wrong extra pick or a
 * normal log line selected costs points, and taking it out would score the answer without guesses above the answer.
 */
export function withoutGuesses(q: ExamQuestion, a: ExamAnswer | undefined, parts: readonly number[]): ExamAnswer | undefined {
  if (!a || !parts.length) return a;
  const g = new Set(parts);
  switch (q.kind) {
    case 'single':
    case 'multi': return { ...a, choices: (a.choices ?? []).filter(i => !g.has(i) || !q.options[i]?.correct) };
    case 'firewall': return { ...a, cells: (a.cells ?? []).map((row, r) => (g.has(r) ? {} : row)) };
    case 'match': return { ...a, picks: (a.picks ?? []).map((p, i) => (g.has(i) ? '' : p)) };
    case 'logs': return { ...a, lines: (a.lines ?? []).filter(i => !g.has(i) || !q.lines[i]?.malicious), choices: g.has(q.lines.length) ? [] : a.choices };
    case 'cli': return { ...a, picks: (a.picks ?? []).map((p, i) => (g.has(i) ? '' : p)) };
    case 'investigate': {
      // Parts are the classified hosts, then the flows.
      const hosts = classified(q);
      const blankHosts = new Set(hosts.filter((_, k) => g.has(k)));
      return {
        ...a,
        picks: (a.picks ?? []).map((p, i) => (blankHosts.has(i) ? '' : p)),
        lines: (a.lines ?? []).filter(i => !g.has(hosts.length + i) || !q.flows?.lines[i]?.malicious),
      };
    }
    default: return a;
  }
}

/** How many parts marked as guesses were right. A multiple choice question is all or nothing, so it counts once. */
export function luckyParts(q: ExamQuestion, g: GradedQuestion, parts: readonly number[]): number {
  if (!parts.length) return 0;
  if (q.kind === 'single' || q.kind === 'multi') return g.correct ? 1 : 0;
  return parts.filter(k => g.parts[k]?.ok).length;
}

function finish(id: string, fraction: number, parts: GradedPart[], answered: boolean): GradedQuestion {
  const earned = Math.round(fraction * PBQ_POINTS * 100) / 100;
  return { id, earned, max: PBQ_POINTS, correct: fraction === 1, answered, parts };
}

export function scaledScore(fraction: number): number {
  return Math.round(100 + 800 * Math.max(0, Math.min(1, fraction)));
}

export function gradeExam(pool: readonly ExamQuestion[], items: readonly ExamItem[], answers: Record<string, ExamAnswer>): ExamGrade {
  const byId = new Map(pool.map(q => [q.id, q]));
  const byDomain = { 1: { earned: 0, max: 0 }, 2: { earned: 0, max: 0 }, 3: { earned: 0, max: 0 }, 4: { earned: 0, max: 0 }, 5: { earned: 0, max: 0 } } as ExamGrade['byDomain'];
  const results: GradedQuestion[] = [];
  let earned = 0, max = 0;
  for (const item of items) {
    const q = byId.get(item.id);
    if (!q) continue;
    const g = gradeQuestion(q, answers[q.id], item);
    results.push(g);
    earned += g.earned; max += g.max;
    byDomain[q.domain].earned += g.earned;
    byDomain[q.domain].max += g.max;
  }
  const fraction = max ? earned / max : 0;
  const scaled = scaledScore(fraction);
  return {
    earned: Math.round(earned * 100) / 100, max, percent: fraction * 100, scaled, passed: scaled >= PASSING_SCALED,
    correctCount: results.filter(r => r.correct).length, byDomain, results,
  };
}
