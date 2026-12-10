/**
 * Checking a typed answer in Review mode. A card can carry its own check (the Reference deck's ports, RAID
 * levels and so on); an acronym card is checked against its expansion. Cards whose answer is an explanation,
 * such as Key Terms, have no check: you still type your answer, then compare it with the card yourself.
 */

export interface Verdict {
  right: boolean;
  /** Why, when it helps: "Missing: TCP", "HTTP is port 80". */
  note?: string;
  /** How many words of the answer were not found, for checks that count them. */
  missing?: number;
}

export type AnswerCheck = (typed: string) => Verdict;

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function phraseRegExp(phrase: string): RegExp | null {
  const parts = phrase.split(/[^A-Za-z0-9]+/).filter(Boolean).map(escapeRegExp);
  if (!parts.length) return null;
  // Parts may be joined by any separator or none, so "sha256", "SHA 256" and "SHA-256" all match "SHA-256".
  return new RegExp(`(?<![A-Za-z0-9])${parts.join(String.raw`[^A-Za-z0-9]*`)}(?![A-Za-z0-9])`, 'i');
}

/** Where `text` mentions `phrase` as whole words, or -1. "POP3" is not found in "POP3S". */
export function mentionAt(text: string, phrase: string): number {
  const re = phraseRegExp(phrase);
  return re ? text.search(re) : -1;
}

export const mentions = (text: string, phrase: string) => mentionAt(text, phrase) >= 0;

export const mentionsAny = (text: string, phrases: readonly string[]) => phrases.some(p => mentions(text, p));

const NUMBER_WORDS: Record<string, number> = {
  zero: 0, none: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7,
};

/**
 * The numbers in `text`, written as digits or (with `words`) as words up to ten. The 3 in "POP3" is not one, but a
 * port glued to its protocol or to "port" is: "tcp443" and "port22" read as 443 and 22.
 */
export function numbersIn(text: string, words = false): number[] {
  const re = words ? /(?<![a-z])\d+|[a-z]+/gi : /(?<![a-z])\d+/gi;
  const out: number[] = [];
  for (const m of text.replace(/(?<![a-z])(tcp|udp|ports?)(?=\d)/gi, '$1 ').match(re) ?? []) {
    if (/^\d+$/.test(m)) out.push(Number(m));
    else if (m.toLowerCase() in NUMBER_WORDS) out.push(NUMBER_WORDS[m.toLowerCase()]);
  }
  return out;
}

// ── Expansions ("Authentication Header") ─────────────────────────────────────

const STOP_WORDS = new Set(['a', 'an', 'and', 'as', 'at', 'by', 'for', 'from', 'in', 'of', 'on', 'or', 'over', 'the', 'to', 'with']);

const words = (s: string) => s.toLowerCase().replace(/\([^)]*\)/g, ' ').split(/[^a-z0-9]+/).filter(w => w && !STOP_WORDS.has(w));

const isNumber = (w: string) => /^\d+$/.test(w);

/**
 * Real words a typo check would otherwise take for each other ("Advanced Transaction..." is not a misspelt
 * "Translation"). Words from all expansions can be passed to the check as well (see expansionWords).
 */
const DIFFERENT_WORDS = new Set([
  'aerial', 'analysis', 'analytics', 'black', 'block', 'border', 'decryption', 'description', 'detection', 'encryption', 'exception',
  'execution', 'injection', 'order', 'plain', 'plan', 'rejection', 'serial', 'transaction', 'translation',
]);

/** Every word used in some expansions, so a typo check knows a typed word that is a different real word. */
export function expansionWords(expansions: readonly string[]): Set<string> {
  return new Set(expansions.flatMap(words).filter(w => !isNumber(w)));
}

/** Edit distance with swaps of neighbouring letters counted once ("hedaer" is one away from "header"). */
function distance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

const sharedStart = (a: string, b: string) => {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return i;
};

/**
 * Whether a typed word is the wanted one: same word, a plural, or a small typo in a longer word. A typo keeps the
 * first letter, and a typed word that is itself a different real word only passes as another form of the same word
 * ("encrypting" for "encryption"), never as a look-alike ("decryption", "transaction" for "translation").
 */
function sameWord(got: string, want: string, known?: ReadonlySet<string>): 'same' | 'typo' | null {
  if (got === want || got === `${want}s` || want === `${got}s`) return 'same';
  if (want.length < 5 || got[0] !== want[0] || isNumber(got) || isNumber(want)) return null;
  if ((DIFFERENT_WORDS.has(got) || known?.has(got)) && sharedStart(got, want) < Math.max(5, want.length - 3)) return null;
  return distance(got, want) <= (want.length >= 9 ? 2 : 1) ? 'typo' : null;
}

/** A word of an expansion as typed: "Wi-Fi" is one, wanted as "wi" and "fi" or as "wifi". */
interface WordGroup { parts: string[]; joined: string[] }

/** The wanted words of an expansion. "bit" after a number may be left out ("256" for "256-bit"). */
function wordGroups(expansion: string): WordGroup[] {
  const out: WordGroup[] = [];
  let afterNumber = false;
  for (const chunk of expansion.toLowerCase().replace(/\([^)]*\)/g, ' ').split(/\s+/)) {
    const raw = chunk.split(/[^a-z0-9]+/).filter(Boolean);
    if (!raw.length) continue;
    const parts = raw.filter((w, i) => !STOP_WORDS.has(w) && !((i ? isNumber(raw[i - 1]) : afterNumber) && /^bits?$/.test(w)));
    afterNumber = isNumber(raw[raw.length - 1]);
    if (!parts.length) continue;
    const joined = raw.length > 1 ? [...new Set([raw.join(''), raw.filter(w => !STOP_WORDS.has(w)).join('')])].filter(j => j.length >= 4) : [];
    out.push({ parts, joined });
  }
  return out;
}

const RANK = { same: 2, typo: 1 } as const;
const best = (matches: ('same' | 'typo' | null)[]) =>
  matches.reduce<'same' | 'typo' | null>((a, b) => ((b ? RANK[b] : 0) > (a ? RANK[a] : 0) ? b : a), null);

/**
 * Right when every word of the expansion is there, in any order and ignoring small words like "of". Small typos
 * in longer words pass, with a note. A hyphenated word may be typed as one ("WiFi", "multifactor"). `known` is
 * every word of the deck's expansions (expansionWords), so a different real word is not taken for a typo.
 */
export function expansionCheck(expansion: string, known?: ReadonlySet<string>): AnswerCheck {
  const groups = wordGroups(expansion);
  return typed => {
    const got = words(typed);
    const squashed = typed.toLowerCase().replace(/[^a-z0-9]+/g, '');
    const missing: string[] = [];
    const typos: string[] = [];
    for (const g of groups) {
      const found = g.parts.map(p => best(got.map(w => sameWord(w, p, known))));
      if (found.every(m => m === 'same') || g.joined.some(j => squashed.includes(j))) continue;
      if (found.every(Boolean)) { typos.push(...g.parts.filter((_, i) => found[i] === 'typo')); continue; }
      const joinedTypo = g.joined.find(j => got.some(w => sameWord(w, j, known) === 'typo'));
      if (joinedTypo) { typos.push(joinedTypo); continue; }
      missing.push(...g.parts.filter((_, i) => !found[i]));
    }
    if (missing.length) return { right: false, note: `Missing: ${missing.join(', ')}.`, missing: missing.length };
    return typos.length ? { right: true, note: `Close enough. Check the spelling of ${typos.join(', ')}.`, missing: 0 } : { right: true, missing: 0 };
  };
}

/**
 * An acronym with several official meanings (MAC, PAM, RA, RBAC, SAN): any of them is right, with a note naming the
 * card's main one. A wrong answer is marked against whichever meaning it came closest to.
 */
export function meaningsCheck(main: string, others: readonly string[], known?: ReadonlySet<string>): AnswerCheck {
  const first = expansionCheck(main, known);
  if (!others.length) return first;
  const rest = others.map(o => expansionCheck(o, known));
  return typed => {
    const v = first(typed);
    if (v.right) return v;
    const alts = rest.map(check => check(typed));
    const hit = alts.find(a => a.right);
    if (hit) return { right: true, note: [`One of its meanings; the card's main one is ${main}.`, hit.note].filter(Boolean).join(' '), missing: 0 };
    return alts.reduce((a, b) => ((b.missing ?? Infinity) < (a.missing ?? Infinity) ? b : a), v);
  };
}
