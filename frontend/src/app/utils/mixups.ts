import { ExamQuestion } from '../models/exam.model';
import { ExamAnswer } from './exam-engine';
import { openReview } from './exam-review';
import type { ExamRecord, QuestionRecord } from './progress';

/**
 * Mix-ups: the glossary concepts behind a wrong answer. When you pick "an inline IPS" where "a network IDS" was
 * right, you mixed up IPS and IDS, so both flashcards are worth seeing again. Concepts are found by name in the
 * answer text: acronyms as written ("IDS"), key terms in any case ("password spraying", plural allowed).
 */

/** Card keys, as in ProgressData.cards: "acr:IDS" or "term:Password spraying". */
export type ConceptKey = string;

/** Terms that are also everyday words in answer text ("switch to Argon2id", "the risk of"), so they say nothing. */
const EVERYDAY = new Set(['term:Switch', 'term:Risk']);

/** More concepts than this on either side and the answer is about something broader than a mix-up. */
const MAX_SIDE = 2;

export interface ConceptIndex {
  /** The concepts named in a piece of text, longest match first where names overlap ("AES-256", not also "AES"). */
  find(text: string): ConceptKey[];
}

const WORD = /[A-Za-z0-9]+/g;
const isAlnum = (c: string | undefined) => !!c && /[A-Za-z0-9]/.test(c);

export function conceptIndex(acronyms: readonly string[], terms: readonly string[]): ConceptIndex {
  // Names grouped by their first word, so each word in the text is checked against a handful of names.
  const byWord = new Map<string, { name: string; key: ConceptKey; anyCase: boolean }[]>();
  const add = (name: string, key: ConceptKey, anyCase: boolean) => {
    const first = name.match(/[A-Za-z0-9]+/)?.[0];
    if (!first || EVERYDAY.has(key)) return;
    const k = anyCase ? first.toLowerCase() : first;
    byWord.set(k, [...(byWord.get(k) ?? []), { name, key, anyCase }]);
  };
  for (const a of acronyms) add(a, `acr:${a}`, false);
  for (const t of terms) add(t, `term:${t}`, true);
  const memo = new Map<string, ConceptKey[]>();

  return {
    find(text: string): ConceptKey[] {
      const known = memo.get(text);
      if (known) return known;
      const hits: { start: number; end: number; key: ConceptKey }[] = [];
      for (const m of text.matchAll(WORD)) {
        const start = m.index!;
        // Acronyms by the word as written; terms by the word in any case, or without a plural "s" ("Worms").
        const lower = m[0].toLowerCase();
        const terms = [...(byWord.get(lower) ?? []), ...(lower.endsWith('s') ? byWord.get(lower.slice(0, -1)) ?? [] : [])].filter(c => c.anyCase);
        for (const c of [...(byWord.get(m[0]) ?? []).filter(c => !c.anyCase), ...terms]) {
          const here = text.slice(start, start + c.name.length);
          if (c.anyCase ? here.toLowerCase() !== c.name.toLowerCase() : here !== c.name) continue;
          let end = start + c.name.length;
          if (c.anyCase && text[end] === 's' && !isAlnum(text[end + 1])) end++;
          if (!isAlnum(text[end])) hits.push({ start, end, key: c.key });
        }
      }
      const inside = (h: typeof hits[number]) =>
        hits.some(o => o !== h && o.start <= h.start && o.end >= h.end && o.end - o.start > h.end - h.start);
      const found = [...new Set(hits.filter(h => !inside(h)).map(h => h.key))];
      memo.set(text, found);
      return found;
    },
  };
}

export interface QuestionMixup {
  /** "You picked X where Y was right": the concepts in your wrong pick and in the right answer you passed over. */
  pairs: { picked: ConceptKey; right: ConceptKey }[];
  /** Every card involved, to bring back in Review. */
  cards: ConceptKey[];
}

const NONE: QuestionMixup = { pairs: [], cards: [] };

/**
 * The mix-ups in one answer to a multiple choice question or a log PBQ's attack type. Concepts named on both sides
 * are left out (they are not what was confused), and so is an answer that names too many to say which one it was.
 */
export function questionMixup(q: ExamQuestion, a: ExamAnswer | undefined, index: ConceptIndex): QuestionMixup {
  const picked = new Set(a?.choices ?? []);
  let options: { text: string; correct?: boolean }[];
  if (q.kind === 'single' || q.kind === 'multi') options = q.options;
  else if (q.kind === 'logs') options = q.attacks;
  else return NONE;
  if (!picked.size) return NONE;
  const wrongPicks = options.filter((o, i) => picked.has(i) && !o.correct);
  const missedRight = options.filter((o, i) => !picked.has(i) && o.correct);
  if (!wrongPicks.length && !missedRight.length) return NONE;

  const named = (list: typeof options) => new Set(list.flatMap(o => index.find(o.text)));
  const pickedRight = named(options.filter((o, i) => picked.has(i) && o.correct));
  const anyRight = named(options.filter(o => o.correct));
  const inWrong = named(wrongPicks);
  const wrong = [...inWrong].filter(k => !anyRight.has(k));
  const right = [...named(missedRight)].filter(k => !pickedRight.has(k) && !inWrong.has(k));
  if (wrong.length > MAX_SIDE || right.length > MAX_SIDE) return NONE;
  return {
    pairs: wrong.flatMap(w => right.map(r => ({ picked: w, right: r }))),
    cards: [...right, ...wrong],
  };
}

/** "acr:IDS" as its deck and name. */
export function conceptParts(key: ConceptKey): { kind: 'acr' | 'term'; name: string } {
  const at = key.indexOf(':');
  return { kind: key.slice(0, at) === 'acr' ? 'acr' : 'term', name: key.slice(at + 1) };
}

export interface MixupCount {
  picked: ConceptKey;
  right: ConceptKey;
  /** Answers with this mix-up. */
  count: number;
  /** The latest of them. */
  at: number;
}

/** Mix-ups counted across answers, the most frequent first, then the most recent. */
export function countMixups(found: readonly { picked: ConceptKey; right: ConceptKey; at: number }[]): MixupCount[] {
  const by = new Map<string, MixupCount>();
  for (const f of found) {
    const key = `${f.picked}>${f.right}`;
    const had = by.get(key);
    by.set(key, had ? { ...had, count: had.count + 1, at: Math.max(had.at, f.at) } : { picked: f.picked, right: f.right, count: 1, at: f.at });
  }
  return [...by.values()].sort((a, b) => b.count - a.count || b.at - a.at);
}

/**
 * Mix-ups across the saved attempts (see exam-review.ts), for questions you have not got right since: once you
 * answer a question right, its mix-up is behind you.
 */
export function recentMixups(
  exams: readonly ExamRecord[], questions: Record<string, QuestionRecord>, question: (id: string) => ExamQuestion | undefined, index: ConceptIndex,
): MixupCount[] {
  const found: { picked: ConceptKey; right: ConceptKey; at: number }[] = [];
  for (const e of exams) {
    const opened = e.review ? openReview(e.review, question) : null;
    for (const item of opened?.items ?? []) {
      const q = question(item.id);
      if (!q || questions[item.id]?.last !== false) continue;
      for (const p of questionMixup(q, opened!.answers[item.id], index).pairs) found.push({ ...p, at: e.at });
    }
  }
  return countMixups(found);
}
