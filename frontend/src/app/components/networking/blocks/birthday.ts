/**
 * The birthday attack lab's engine. An attacker makes versions of a fair contract and an unfair one that differ only
 * in extra spaces nobody notices, until one of each shares a fingerprint; or tries to match the one contract already
 * signed. The fingerprint is a hash cut to 16, 24 or 32 bits, so the search finishes in a browser. Pure, for the spec.
 */

export const BITS = [16, 24, 32] as const;
export type Bits = typeof BITS[number];

export const FAIR = 'I, Lee Morgan, agree to pay Fernco the sum of $1,000 for ten wool jackets, to be delivered to the Market Street shop by the end of March.';
export const UNFAIR = 'I, Lee Morgan, agree to pay Fernco the sum of $100,000 for ten wool jackets, to be delivered to the Market Street shop by the end of March.';

/** The most versions one search makes before giving up, per contract. */
export const PAIR_CAP = 1 << 20;
export const TARGET_CAP = 250_000;

const FAIR_WORDS = FAIR.split(' ');
const UNFAIR_WORDS = UNFAIR.split(' ');

/** Version `i` of a contract: bit j of `i` puts a second space after word j. Every version reads the same. */
export function variant(text: string, i: number): string {
  const words = text.split(' ');
  return words.map((w, j) => (j === 0 ? w : ((i >> (j - 1)) & 1 ? '  ' : ' ') + w)).join('');
}

/** A 32-bit FNV-1a hash of a string, cut to its top `bits` bits. */
export function fingerprint(text: string, bits: Bits): number {
  let h = 0x811c9dc5;
  for (let k = 0; k < text.length; k++) {
    h ^= text.charCodeAt(k);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0) >>> (32 - bits);
}

/** The same as fingerprint(variant(...)), without building the string, so a search can make millions. */
function variantPrint(words: string[], i: number, bits: Bits): number {
  let h = 0x811c9dc5;
  const feed = (c: number) => { h ^= c; h = Math.imul(h, 0x01000193); };
  for (let j = 0; j < words.length; j++) {
    if (j > 0) {
      feed(32);
      if ((i >> (j - 1)) & 1) feed(32);
    }
    const w = words[j];
    for (let k = 0; k < w.length; k++) feed(w.charCodeAt(k));
  }
  return (h >>> 0) >>> (32 - bits);
}

export const hex = (print: number, bits: Bits) => print.toString(16).padStart(bits / 4, '0');

export interface Search {
  kind: 'pair' | 'target';
  bits: Bits;
  found: boolean;
  /** Versions made in all. */
  tries: number;
  /** For a pair: the matching versions of each contract. For a target: the unfair version that matched. */
  fair?: number;
  unfair?: number;
  print?: number;
}

/** The birthday attack: make versions of both contracts in turn until any fair one and any unfair one match. */
export function pairSearch(bits: Bits): Search {
  const fairSeen = new Map<number, number>();
  const unfairSeen = new Map<number, number>();
  for (let i = 0; i < PAIR_CAP; i++) {
    const f = variantPrint(FAIR_WORDS, i, bits);
    const u0 = unfairSeen.get(f);
    if (u0 !== undefined) return { kind: 'pair', bits, found: true, tries: 2 * i + 1, fair: i, unfair: u0, print: f };
    if (!fairSeen.has(f)) fairSeen.set(f, i);
    const u = variantPrint(UNFAIR_WORDS, i, bits);
    const f0 = fairSeen.get(u);
    if (f0 !== undefined) return { kind: 'pair', bits, found: true, tries: 2 * i + 2, fair: f0, unfair: i, print: u };
    if (!unfairSeen.has(u)) unfairSeen.set(u, i);
  }
  return { kind: 'pair', bits, found: false, tries: 2 * PAIR_CAP };
}

/** Matching one fixed fingerprint: the fair contract as Lee signed it (version 0). Gives up after TARGET_CAP. */
export function targetSearch(bits: Bits): Search {
  const target = variantPrint(FAIR_WORDS, 0, bits);
  for (let i = 0; i < TARGET_CAP; i++) {
    if (variantPrint(UNFAIR_WORDS, i, bits) === target) return { kind: 'target', bits, found: true, tries: i + 1, unfair: i, print: target };
  }
  return { kind: 'target', bits, found: false, tries: TARGET_CAP };
}

export type BirthdayMission = 'pair16' | 'target16' | 'pair32' | 'target32';
export const BIRTHDAY_MISSIONS: { id: BirthdayMission; text: string }[] = [
  { id: 'pair16', text: 'Find a fair and an unfair version with the same 16-bit fingerprint' },
  { id: 'target16', text: 'Now match the contract Lee already signed, at 16 bits, and compare the effort' },
  { id: 'pair32', text: 'Find a matching pair at 32 bits' },
  { id: 'target32', text: 'Try to match the signed contract at 32 bits' },
];

export function birthdayMissions(s: Search): BirthdayMission[] {
  if (s.bits === 16 && s.found) return [s.kind === 'pair' ? 'pair16' : 'target16'];
  if (s.bits === 32 && s.kind === 'pair' && s.found) return ['pair32'];
  if (s.bits === 32 && s.kind === 'target') return ['target32'];
  return [];
}
