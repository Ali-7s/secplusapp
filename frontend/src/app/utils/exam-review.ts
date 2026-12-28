import { ExamQuestion } from '../models/exam.model';
import { ExamAnswer, ExamItem } from './exam-engine';
import { ANSWERS_VERSION, alignOldAnswer, alignOldParts } from './trimmed-parts';

/** How many finished attempts keep their answers for review. Older attempts keep only their scores. */
export const MAX_SAVED_REVIEWS = 20;

/**
 * One answer in compact form. Choices, picked lines and orders are strings of index characters (see toChars);
 * a log answer is [lines, attack type]; a matching or Linux command answer is the picks; an investigation is
 * [flows, ...classes]; a firewall answer is each rule's cells in column order. 0 means unanswered. Terminal
 * histories are not kept: a review shows answers.
 */
type PackedAnswer = string | string[] | string[][] | 0;

/**
 * A finished attempt's answers, kept so it can be looked at again. Only ids, display orders and answers are kept,
 * by position in the exam: the questions and their explanations come from the question bank, so a full exam fits
 * in a few kilobytes.
 */
export interface SavedReview {
  /** Question ids in exam order. */
  q: string[];
  /** Each question's option order (choice and log questions) or starting order (ordering PBQs), "" if none. */
  o: string[];
  a: PackedAnswer[];
  /** Positions flagged, and positions marked "I'm guessing" as a whole. */
  f?: number[];
  g?: number[];
  /** Parts marked "I'm guessing", by position. */
  p?: Record<string, number[]>;
  /** ANSWERS_VERSION when saved. Older saves number some PBQs' parts the old way (see trimmed-parts.ts). */
  v?: number;
}

/** What a saved review opens back into: the exam as it was answered. */
export interface OpenedReview {
  items: ExamItem[];
  answers: Record<string, ExamAnswer>;
  flagged: Set<string>;
  guessed: Set<string>;
  guessedParts: Record<string, number[]>;
}

/** Index lists as one character each ("0" is 0, "9" is 9), which is far shorter than a JSON array. */
const toChars = (xs: readonly number[] = []) => String.fromCharCode(...xs.map(i => 48 + i));
const fromChars = (s: unknown): number[] => (typeof s === 'string' ? [...s].map(c => c.charCodeAt(0) - 48) : []);
const isStrings = (v: unknown): v is string[] => Array.isArray(v) && v.every(x => typeof x === 'string');

function packAnswer(q: ExamQuestion, a: ExamAnswer | undefined): PackedAnswer {
  if (!a) return 0;
  switch (q.kind) {
    case 'single':
    case 'multi': return toChars(a.choices);
    case 'order': return a.order ? toChars(a.order) : 0;
    case 'logs': return [toChars(a.lines), toChars(a.choices)];
    case 'match':
    case 'cli': return Array.from(a.picks ?? [], p => p ?? '');
    case 'investigate': return [toChars(a.lines), ...Array.from(a.picks ?? [], p => p ?? '')];
    case 'firewall': return Array.from(a.cells ?? [], row => q.columns.map(c => row?.[c] ?? ''));
  }
}

function unpackAnswer(q: ExamQuestion, v: unknown): ExamAnswer | undefined {
  if (v === 0 || v === undefined || v === null) return undefined;
  switch (q.kind) {
    case 'single':
    case 'multi': return typeof v === 'string' ? { choices: fromChars(v) } : undefined;
    case 'order': return typeof v === 'string' ? { order: fromChars(v) } : undefined;
    case 'logs': return isStrings(v) ? { lines: fromChars(v[0]), choices: fromChars(v[1]) } : undefined;
    case 'match':
    case 'cli': return isStrings(v) ? { picks: v } : undefined;
    case 'investigate': return isStrings(v) && v.length ? { lines: fromChars(v[0]), picks: v.slice(1) } : undefined;
    case 'firewall':
      if (!Array.isArray(v) || !v.every(isStrings)) return undefined;
      return { cells: v.map(row => Object.fromEntries(q.columns.flatMap((c, i) => (row[i] ? [[c, row[i]]] : [])))) };
  }
}

/** The order a question's options or steps were shown in, if they were shuffled. */
function orderOf(q: ExamQuestion, item: ExamItem): number[] | undefined {
  return q.kind === 'order' ? item.itemOrder : item.optionOrder;
}

/** A display order that still fits the question, or the question's own order if the saved one does not. */
function validOrder(saved: unknown, size: number): number[] {
  const order = fromChars(saved);
  const ok = order.length === size && new Set(order).size === size && order.every(i => i >= 0 && i < size);
  return ok ? order : Array.from({ length: size }, (_, i) => i);
}

export function packReview(
  items: readonly ExamItem[], question: (id: string) => ExamQuestion | undefined, answers: Record<string, ExamAnswer>,
  flagged: ReadonlySet<string>, guessed: ReadonlySet<string>, guessedParts: Record<string, number[]>,
): SavedReview {
  const r: SavedReview = { q: [], o: [], a: [], v: ANSWERS_VERSION };
  const f: number[] = [], g: number[] = [], p: Record<string, number[]> = {};
  items.forEach((item, i) => {
    const q = question(item.id);
    r.q.push(item.id);
    r.o.push(q ? toChars(orderOf(q, item)) : '');
    r.a.push(q ? packAnswer(q, answers[item.id]) : 0);
    if (flagged.has(item.id)) f.push(i);
    if (guessed.has(item.id)) g.push(i);
    if (guessedParts[item.id]?.length) p[i] = guessedParts[item.id];
  });
  if (f.length) r.f = f;
  if (g.length) r.g = g;
  if (Object.keys(p).length) r.p = p;
  return r;
}

/**
 * Opens a saved review against today's question bank. A question removed from the bank since is left out; a saved
 * value that does not fit is treated as unanswered, so an old or damaged save never breaks the page.
 */
export function openReview(saved: unknown, question: (id: string) => ExamQuestion | undefined): OpenedReview | null {
  const r = saved as Partial<SavedReview> | null;
  if (!r || !isStrings(r.q)) return null;
  const out: OpenedReview = { items: [], answers: {}, flagged: new Set(), guessed: new Set(), guessedParts: {} };
  const at = (list: unknown) => new Set(Array.isArray(list) ? list : []);
  const flagged = at(r.f), guessed = at(r.g), seen = new Set<string>();
  const old = (typeof r.v === 'number' ? r.v : 1) < ANSWERS_VERSION;
  r.q.forEach((id, i) => {
    const q = question(id);
    if (!q || seen.has(id)) return;
    seen.add(id);
    const item: ExamItem = { id };
    const shown = Array.isArray(r.o) ? r.o[i] : undefined;
    if (q.kind === 'single' || q.kind === 'multi') item.optionOrder = validOrder(shown, q.options.length);
    if (q.kind === 'logs') item.optionOrder = validOrder(shown, q.attacks.length);
    if (q.kind === 'order') item.itemOrder = validOrder(shown, q.items.length);
    out.items.push(item);
    const a = unpackAnswer(q, Array.isArray(r.a) ? r.a[i] : undefined);
    if (a) out.answers[id] = old ? alignOldAnswer(q, a) : a;
    if (flagged.has(i)) out.flagged.add(id);
    if (guessed.has(i)) out.guessed.add(id);
    const parts = r.p?.[i];
    const valid = Array.isArray(parts) && parts.every(n => typeof n === 'number') ? (old ? alignOldParts(q, parts) : parts) : [];
    if (valid.length) out.guessedParts[id] = valid;
  });
  return out.items.length ? out : null;
}
