/**
 * Generated subnetting questions with typed answers: the learner works each value out and types it, with nothing to
 * pick from. Each fact is one step of the Addresses lesson's method (prefix and mask, usable hosts, hosts to prefix,
 * network, broadcast, usable range, blocks wider than the last octet, same subnet, placing the next subnet, counting
 * subnets), plus the full breakdown of an address in any octet and the same values worked backwards (from the first
 * and last host, from the broadcast, from the host count). The numbers come from a seed and every answer is exact. A typed value that matches a common
 * slip (the first usable address given as the network, a /24 habit, one bit too many) gets that slip's reason.
 * Networking groundwork under objective 3.2.
 */

import { ChoiceQuestion, ExhibitBlock } from '../../../models/exam.model';
import { formatIpv4, parseIpv4 } from '../../networking/blocks/cidr';
import { Rand } from './gen-util';

export type FieldKind = 'address' | 'prefix' | 'number' | 'yesno';

/** A wrong value people often reach, and what went wrong. */
export interface Slip { value: string; why: string }

export interface TypedField {
  label: string;
  kind: FieldKind;
  answer: string;
  slips: Slip[];
}

export interface TypedQuestion {
  id: string;
  domain: 3;
  objective: '3.2';
  lesson: 'addresses';
  scenario: string;
  stem: string;
  blocks: ExhibitBlock[];
  fields: TypedField[];
  /** How the answers are worked out, one step per entry. */
  working: string[];
  takeaway: string;
}

interface Built {
  scenario: string;
  stem: string;
  title: string;
  /** A settings list (label, value), or rows under `columns`. */
  rows: string[][];
  columns?: string[];
  fields: TypedField[];
  working: string[];
}

export interface SubnetFact {
  id: string;
  label: string;
  takeaway: string;
  build(r: Rand): Built;
}

// ── Typed answers ────────────────────────────────────────────────────────────

/** Forgiving comparison: spaces, a slash before a prefix, commas in numbers, leading zeros and case do not matter. */
export function normalize(kind: FieldKind, text: string): string {
  const t = text.trim().toLowerCase().replace(/\s+/g, '');
  if (kind === 'prefix') return t.replace(/^\//, '');
  if (kind === 'number') return t.replace(/,/g, '');
  if (kind === 'yesno') return t.startsWith('y') ? 'yes' : t.startsWith('n') ? 'no' : t;
  const ip = parseIpv4(t);
  return ip === null ? t : formatIpv4(ip);
}

export interface GradedField { field: TypedField; given: string; ok: boolean; slip?: Slip }
export interface GradedTyped { fields: GradedField[]; right: number; correct: boolean }

export function gradeTyped(q: TypedQuestion, given: readonly string[]): GradedTyped {
  const fields = q.fields.map((field, i) => {
    const text = given[i] ?? '';
    const mine = normalize(field.kind, text);
    const ok = !!mine && mine === normalize(field.kind, field.answer);
    const slip = ok ? undefined : field.slips.find(s => normalize(field.kind, s.value) === mine);
    return { field, given: text.trim(), ok, ...(slip ? { slip } : {}) };
  });
  const right = fields.filter(f => f.ok).length;
  return { fields, right, correct: right === fields.length };
}

/** The question as the lesson finder reads questions: its answers and working stand in for a right option. */
export function teachable(q: TypedQuestion): ChoiceQuestion {
  return {
    id: q.id, kind: 'single', domain: q.domain, objective: q.objective, lesson: q.lesson,
    scenario: q.scenario, stem: q.stem, takeaway: q.takeaway,
    options: [{ text: q.fields.map(f => f.answer).join(' '), correct: true, why: q.working.join(' ') }],
  };
}

// ── Subnet maths ─────────────────────────────────────────────────────────────

const size = (p: number) => 2 ** (32 - p);
const usable = (p: number) => size(p) - 2;
const num = (n: number) => n.toLocaleString('en-US');
const maskBits = (p: number) => (p === 0 ? 0 : (0xffffffff << (32 - p)) >>> 0);
const maskOf = (p: number) => formatIpv4(maskBits(p));
const ORDINAL = ['first', 'second', 'third', 'fourth'];
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** "0, 32, 64, 96, 128 and so on". */
function starts(block: number): string {
  const n = 256 / block;
  return Array.from({ length: Math.min(n, 5) }, (_, i) => i * block).join(', ') + (n > 5 ? ' and so on' : '');
}

const BASES: [number, number][] = [[192, 168], [10, 20], [10, 1], [172, 16], [172, 20], [10, 40], [172, 30]];
const DEVICES = ['laptop', 'printer', 'IP camera', 'VoIP phone', 'workstation', 'barcode scanner', 'file server'];
const NETS = ['the staff VLAN', 'the guest Wi-Fi', 'the camera VLAN', 'the server subnet', 'the lab network', 'the printer VLAN', 'the voice VLAN', 'the warehouse network'];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/** A network address inside one of the private ranges (10.0.0.0/8 for prefixes shorter than /16). */
function network(r: Rand, p: number): string {
  const [a, b] = p < 16 ? [10, r.int(0, 255)] : r.pick(BASES);
  const ip = ((a << 24) | (b << 16) | (r.int(0, 255) << 8) | r.int(0, 255)) >>> 0;
  return formatIpv4((ip & maskBits(p)) >>> 0);
}

/** An address in a /25 to /30 subnet: the first three octets, the last octet and where its block starts and ends. */
interface Host { base: string; d: number; p: number; block: number; start: number; end: number }

function blockOf(base: string, d: number, p: number): Host {
  const block = size(p), start = Math.floor(d / block) * block;
  return { base, d, p, block, start, end: start + block - 1 };
}

/** A device address in a /25 to /30 subnet, never the network or broadcast address itself. */
function host(r: Rand, prefixes = [25, 26, 26, 27, 27, 27, 28, 28, 28, 29, 29, 30]): Host {
  const [a, b] = r.pick(BASES);
  const p = r.pick(prefixes);
  const block = size(p);
  const start = r.int(0, 256 / block - 1) * block;
  return blockOf(`${a}.${b}.${r.int(0, 254)}`, start + r.int(1, block - 2), p);
}

/** The address rows a device shows: with the prefix, or with a dotted mask (the exam uses both). */
function addressRows(h: Host, withMask: boolean, label = 'IPv4 address'): string[][] {
  return withMask ? [[label, `${h.base}.${h.d}`], ['Subnet mask', maskOf(h.p)]] : [[label, `${h.base}.${h.d}/${h.p}`]];
}

/** The lesson's steps for an address in the last octet: block size, which block, network, broadcast, usable range. */
function blockSteps(h: Host, withMask: boolean): string[] {
  const at = (x: number) => `${h.base}.${x}`;
  return [
    withMask
      ? `The mask ends in ${256 - h.block}, and 256 − ${256 - h.block} = ${h.block}, so each block holds ${h.block} addresses (a /${h.p}).`
      : `/${h.p} leaves 32 − ${h.p} = ${32 - h.p} host bits, so each block holds 2 to the power of ${32 - h.p} = ${h.block} addresses.`,
    `Blocks start at multiples of ${h.block}: ${starts(h.block)}. ${h.d} falls in the block that starts at ${h.start}.`,
    `The network address is the start of the block, ${at(h.start)}. The broadcast is the last address: ${h.start} + ${h.block} − 1 = ${h.end}, so ${at(h.end)}.`,
    `Devices can use everything in between: ${at(h.start + 1)} to ${at(h.end - 1)}.`,
  ];
}

/** The slips people make finding the network address of an address in the last octet. */
function networkSlips(h: Host): Slip[] {
  const at = (x: number) => `${h.base}.${x}`;
  const out: Slip[] = [
    { value: at(h.start + 1), why: `That is the first usable address, one after the network address ${at(h.start)}.` },
    { value: at(h.end), why: `That is the broadcast address, the last of the block ${h.start} to ${h.end}. The network address is the first.` },
  ];
  if (h.start) out.push({ value: at(0), why: `That would be right for a /24. A /${h.p} cuts the last octet into blocks of ${h.block}, so this one starts at ${h.start}.` });
  const big = Math.floor(h.d / (2 * h.block)) * 2 * h.block;
  if (big !== h.start) out.push({ value: at(big), why: `That uses blocks of ${2 * h.block}, which is a /${h.p - 1}. A /${h.p} uses blocks of ${h.block}.` });
  const half = h.block / 2, small = Math.floor(h.d / half) * half;
  if (h.p < 30 && small !== h.start) out.push({ value: at(small), why: `That uses blocks of ${half}, which is a /${h.p + 1}. A /${h.p} uses blocks of ${h.block}.` });
  if (h.end < 255) out.push({ value: at(h.end + 1), why: `That is the next block's network address. This block runs from ${h.start} to ${h.end}.` });
  return out;
}

function broadcastSlips(h: Host): Slip[] {
  const at = (x: number) => `${h.base}.${x}`;
  const out: Slip[] = [
    { value: at(h.end - 1), why: `That is the last usable address, one before the broadcast address ${at(h.end)}.` },
    { value: at(h.start), why: `That is the network address, the first of the block ${h.start} to ${h.end}. The broadcast is the last.` },
  ];
  if (h.end < 255) {
    out.push({ value: at(h.end + 1), why: `That is one past the broadcast: the next block's network address. ${h.start} + ${h.block} − 1 = ${h.end}.` });
    out.push({ value: at(255), why: `That would be right for a /24. A /${h.p} block of ${h.block} starting at ${h.start} ends at ${h.end}.` });
  }
  const bigEnd = Math.floor(h.d / (2 * h.block)) * 2 * h.block + 2 * h.block - 1;
  if (bigEnd !== h.end) out.push({ value: at(bigEnd), why: `That uses blocks of ${2 * h.block}, which is a /${h.p - 1}. A /${h.p} uses blocks of ${h.block}.` });
  const half = h.block / 2, smallEnd = Math.floor(h.d / half) * half + half - 1;
  if (h.p < 30 && smallEnd !== h.end) out.push({ value: at(smallEnd), why: `That uses blocks of ${half}, which is a /${h.p + 1}. A /${h.p} uses blocks of ${h.block}.` });
  return out;
}

/** Slips that land on the right answer are not slips, and the first reason given for a value wins. */
const real = (answer: string, kind: FieldKind, slips: Slip[]) => slips.filter((s, i) =>
  normalize(kind, s.value) !== normalize(kind, answer) && slips.findIndex(o => normalize(kind, o.value) === normalize(kind, s.value)) === i);
const field = (label: string, kind: FieldKind, answer: string, slips: Slip[] = []): TypedField => ({ label, kind, answer, slips: real(answer, kind, slips) });

/** A mask with the octet where the prefix ends set to another value: the slips of a wrong block size. */
function maskWith(p: number, value: number): string {
  const octets = maskOf(p).split('.');
  octets[Math.ceil(p / 8) - 1] = String(value);
  return octets.join('.');
}

/** Wrong masks for a prefix that ends inside an octet. */
function maskSlips(p: number): Slip[] {
  const block = 2 ** (8 - (p % 8)), value = 256 - block, other = p > 24 ? p - 8 : p + 8;
  return [
    { value: maskOf(p - 1), why: `That is the mask for /${p - 1}, which has one network bit fewer than /${p}.` },
    { value: maskOf(p + 1), why: `That is the mask for /${p + 1}, which has one network bit more than /${p}.` },
    { value: maskOf(other), why: `That puts ${value} in the wrong octet, which makes it a /${other}.` },
    { value: maskWith(p, block), why: `${block} is the block size, not the mask. The mask octet is 256 − ${block} = ${value}.` },
  ];
}

/** Wrong prefixes for a mask that ends inside an octet. */
function prefixSlips(p: number): Slip[] {
  const full = Math.floor(p / 8), rem = p % 8, value = 256 - 2 ** (8 - rem), other = p > 24 ? p - 8 : p + 8;
  return [
    { value: `/${p - 1}`, why: `/${p - 1} would be ${maskOf(p - 1)}, with one network bit fewer.` },
    { value: `/${p + 1}`, why: `/${p + 1} would be ${maskOf(p + 1)}, with one network bit more.` },
    { value: `/${other}`, why: `/${other} would be ${maskOf(other)}: the same partial octet in a different place.` },
    { value: `/${full * 8}`, why: `That counts only the octets of 255 and misses the ${plural(rem, 'bit')} that make ${value}.` },
    { value: `/${32 - p}`, why: `That is the number of host bits. The prefix is the network bits: 32 − ${32 - p} = ${p}.` },
  ];
}

/** Wrong usable-host counts for a prefix. */
function usableSlips(p: number): Slip[] {
  const bits = 32 - p;
  const out: Slip[] = [
    { value: num(size(p)), why: 'That counts every address in the block, including the network and broadcast addresses, which no device can use.' },
    { value: num(size(p) - 1), why: 'Only one address was taken away, but both the network address and the broadcast address are reserved.' },
    { value: num(usable(p - 1)), why: `That is a /${p - 1}: one more host bit doubles the size of the block.` },
    { value: num(bits), why: `That is the number of host bits. Each bit doubles the count, so it is 2 to the power of ${bits}, minus 2.` },
  ];
  if (p < 30) out.push({ value: num(usable(p + 1)), why: `That is a /${p + 1}: one fewer host bit halves the size of the block.` });
  return out;
}

// ── Facts ────────────────────────────────────────────────────────────────────

const BITS_TABLE = '1 bit makes 128, 2 make 192, 3 make 224, 4 make 240, 5 make 248, 6 make 252 and 7 make 254.';

const MASK: SubnetFact = {
  id: 'mask',
  label: 'Prefix and mask',
  takeaway: 'Each 255 is 8 prefix bits. A partial octet is 256 minus the block size: 128, 192, 224, 240, 248, 252 or 254.',
  build(r) {
    const p = r.pick([10, 11, 12, 13, 14, 15, 17, 18, 19, 20, 21, 22, 23, 25, 26, 26, 27, 27, 28, 28, 29, 30]);
    const full = Math.floor(p / 8), rem = p % 8, block = 2 ** (8 - rem), value = 256 - block;
    const net = r.pick(NETS);
    if (r.chance(0.5)) {
      // Prefix to mask. Writing the block size where the mask value belongs is the classic slip.
      return {
        scenario: `A change request lists ${net} as a /${p}, but the firewall's form asks for a dotted subnet mask.`,
        title: 'Change request', rows: [['Subnet', `${network(r, p)}/${p}`]],
        stem: 'What subnet mask should be entered?',
        fields: [field('Subnet mask', 'address', maskOf(p), maskSlips(p))],
        working: [
          `/${p} means ${p} network bits. ${plural(full, 'full octet')} of 255 cover ${full * 8} of them.`,
          `That leaves ${plural(rem, 'bit')} for the ${ORDINAL[full]} octet. ${BITS_TABLE}`,
          `So the ${ORDINAL[full]} octet is ${value} (also 256 − ${block}), the rest are 0, and the mask is ${maskOf(p)}.`,
        ],
      };
    }
    return {
      scenario: `A device in ${net} shows the subnet mask below.`,
      title: 'Interface settings', rows: [['Subnet mask', maskOf(p)]],
      stem: 'What is that mask in CIDR notation?',
      fields: [field('Prefix', 'prefix', `/${p}`, prefixSlips(p))],
      working: [
        `Each 255 is 8 bits, so ${plural(full, 'octet')} of 255 make ${full * 8}.`,
        `${value} is ${plural(rem, 'bit')} switched on from the left. ${BITS_TABLE}`,
        `${full * 8} + ${rem} = ${p}, so the prefix is /${p}.`,
      ],
    };
  },
};

const HOSTS: SubnetFact = {
  id: 'hosts',
  label: 'Usable hosts',
  takeaway: 'Usable hosts are 2 to the power of the host bits, minus 2 for the network and broadcast addresses.',
  build(r) {
    const p = r.pick([10, 12, 13, 14, 15, 16, 18, 19, 20, 21, 22, 22, 23, 23, 24, 25, 26, 26, 27, 27, 28, 28, 29, 30]);
    const bits = 32 - p;
    return {
      scenario: `${cap(r.pick(NETS))} is assigned the subnet below.`,
      title: 'Subnet', rows: [['Network', `${network(r, p)}/${p}`]],
      stem: 'How many usable host addresses does it have?',
      fields: [field('Usable hosts', 'number', num(usable(p)), usableSlips(p))],
      working: [
        `32 − ${p} = ${bits} host bits.`,
        `Each host bit doubles the count, so the block holds 2 to the power of ${bits} = ${num(size(p))} addresses.`,
        `Two are reserved, the network and broadcast addresses, so ${num(size(p))} − 2 = ${num(usable(p))} are usable.`,
      ],
    };
  },
};

const FIT: SubnetFact = {
  id: 'fit',
  label: 'Hosts to prefix',
  takeaway: 'Pick the smallest prefix whose usable count, not its block size, covers the hosts needed.',
  build(r) {
    const p = 32 - r.pick([3, 4, 5, 5, 6, 6, 7, 7, 8, 9, 10]);
    // Often sit on the edge, where the next prefix's block looks big enough but its usable count is not.
    const need = r.chance(0.35) ? r.pick([usable(p + 1) + 1, size(p + 1)]) : r.int(usable(p + 1) + 1, usable(p));
    const tooSmall = (x: number) => `A /${x} has only ${num(usable(x))} usable addresses${need <= size(x) ? ` (its block of ${size(x)} includes the 2 reserved ones)` : ''}, too few for ${need}.`;
    const tooBig = (x: number) => `A /${x} fits, with ${num(usable(x))} usable, but it is ${p - x === 1 ? 'twice' : `${2 ** (p - x)} times`} as big as needed.`;
    const prefixes = [p + 1, p + 2, p - 1, p - 2].filter(x => x >= 16 && x <= 30);
    return {
      scenario: `${cap(r.pick(NETS))} needs room for ${need} hosts, including its default gateway.`,
      title: 'Subnet request', rows: [['Hosts needed', String(need)]],
      stem: 'What is the smallest subnet that fits, as a prefix and as a mask?',
      fields: [
        field('Prefix', 'prefix', `/${p}`, prefixes.map(x => ({ value: `/${x}`, why: x > p ? tooSmall(x) : tooBig(x) }))),
        field('Subnet mask', 'address', maskOf(p), prefixes.map(x => ({ value: maskOf(x), why: `That is the mask for /${x}. ${x > p ? tooSmall(x) : tooBig(x)}` }))),
      ],
      working: [
        `Compare the usable count, not the block size, with the ${need} hosts needed.`,
        `/${p + 1} has ${size(p + 1)} addresses but only ${num(usable(p + 1))} usable: too few.`,
        `/${p} has ${num(size(p))} addresses and ${num(usable(p))} usable: enough, and the smallest that is.`,
        `/${p} leaves ${32 - p} host bits, so the mask is ${maskOf(p)}.`,
      ],
    };
  },
};

const NETWORK: SubnetFact = {
  id: 'network',
  label: 'Network address',
  takeaway: 'The network address is where the block starts, at the multiple of the block size at or below the host. No device can use it.',
  build(r) {
    const h = host(r), withMask = r.chance(0.5);
    return {
      scenario: `A ${r.pick(DEVICES)} in ${r.pick(NETS)} has these settings.`,
      title: 'Interface settings', rows: addressRows(h, withMask),
      stem: 'What is the network address of its subnet?',
      fields: [field('Network address', 'address', `${h.base}.${h.start}`, networkSlips(h))],
      working: blockSteps(h, withMask).slice(0, 3),
    };
  },
};

const BROADCAST: SubnetFact = {
  id: 'broadcast',
  label: 'Broadcast address',
  takeaway: 'The broadcast is the last address of the block: network plus block size minus one. The next block starts right after it.',
  build(r) {
    const h = host(r), withMask = r.chance(0.5);
    return {
      scenario: `A ${r.pick(DEVICES)} in ${r.pick(NETS)} has these settings.`,
      title: 'Interface settings', rows: addressRows(h, withMask),
      stem: 'What is the broadcast address of its subnet?',
      fields: [field('Broadcast address', 'address', `${h.base}.${h.end}`, broadcastSlips(h))],
      working: blockSteps(h, withMask).slice(0, 3),
    };
  },
};

const RANGE: SubnetFact = {
  id: 'range',
  label: 'Usable range',
  takeaway: 'Usable addresses run from the network address plus one to the broadcast address minus one; both ends are reserved.',
  build(r) {
    const h = host(r), withMask = r.chance(0.5);
    const at = (x: number) => `${h.base}.${x}`;
    const big = Math.floor(h.d / (2 * h.block)) * 2 * h.block;
    const half = h.block / 2, small = Math.floor(h.d / half) * half;
    const wrongSize = (p: number, block: number) => `That belongs to a /${p}, with blocks of ${block}. A /${h.p} uses blocks of ${h.block}, here ${h.start} to ${h.end}.`;
    const first: Slip[] = [
      { value: at(h.start), why: 'That is the network address, the first of the block, so no device can use it.' },
      { value: at(1), why: `That would be right for a /24. This block starts at ${h.start}, so its first usable address is ${h.start + 1}.` },
      { value: at(big + 1), why: wrongSize(h.p - 1, 2 * h.block) },
    ];
    const last: Slip[] = [
      { value: at(h.end), why: 'That is the broadcast address, the last of the block, so no device can use it.' },
      { value: at(254), why: `That would be right for a /24. This block ends at ${h.end}, so its last usable address is ${h.end - 1}.` },
      { value: at(big + 2 * h.block - 2), why: wrongSize(h.p - 1, 2 * h.block) },
    ];
    if (h.p < 30) {
      first.push({ value: at(small + 1), why: wrongSize(h.p + 1, half) });
      last.push({ value: at(small + half - 2), why: wrongSize(h.p + 1, half) });
    }
    return {
      scenario: `A ${r.pick(DEVICES)} in ${r.pick(NETS)} has these settings.`,
      title: 'Interface settings', rows: addressRows(h, withMask),
      stem: 'Which addresses on its subnet can be given to devices?',
      fields: [field('First host', 'address', at(h.start + 1), first), field('Last host', 'address', at(h.end - 1), last)],
      working: blockSteps(h, withMask),
    };
  },
};

const SAME: SubnetFact = {
  id: 'same',
  label: 'Same subnet',
  takeaway: 'Two addresses share a subnet only when their network addresses match. Work out both, then compare.',
  build(r) {
    const h = host(r, [25, 26, 26, 27, 27, 28, 28, 29]), withMask = r.chance(0.5);
    const [a, b, c] = h.base.split('.').map(Number);
    // The other address: inside the block about half the time, otherwise just outside it in one of the usual ways.
    const way = r.pick(['inside', 'inside', 'inside', 'sibling', 'past', 'before', 'octet']);
    const sibling = h.start % (2 * h.block) === 0 ? h.start + h.block : h.start - h.block;
    const offset = r.int(1, h.block - 2);
    let o: Host;
    if (way === 'sibling') o = blockOf(h.base, sibling + offset, h.p);
    else if (way === 'past' && h.end + 3 <= 254) o = blockOf(h.base, h.end + r.int(2, 3), h.p);
    else if (way === 'before' && h.start >= 8) o = blockOf(h.base, h.start - r.int(2, 3), h.p);
    else if (way === 'octet') o = blockOf(`${a}.${b}.${c === 254 ? c - 1 : c + 1}`, h.start + offset, h.p);
    else {
      let d = h.d;
      while (d === h.d) d = h.start + r.int(1, h.block - 2);
      o = blockOf(h.base, d, h.p);
    }
    const same = o.base === h.base && o.start === h.start;
    return {
      scenario: `A ${r.pick(DEVICES)} in ${r.pick(NETS)} needs to reach the other address below.`,
      title: 'Interface settings', rows: [...addressRows(h, withMask, 'This device'), ['Other address', `${o.base}.${o.d}`]],
      stem: 'Work out the network address of each. Are the two addresses on the same subnet?',
      fields: [
        field('Network of this device', 'address', `${h.base}.${h.start}`, networkSlips(h)),
        field('Network of the other address', 'address', `${o.base}.${o.start}`, networkSlips(o)),
        field('Same subnet?', 'yesno', same ? 'yes' : 'no'),
      ],
      working: [
        ...blockSteps(h, withMask).slice(0, 2),
        `So this device's network is ${h.base}.${h.start}.`,
        o.base !== h.base
          ? `The other address, ${o.base}.${o.d}, has a different third octet, so its network is ${o.base}.${o.start}.`
          : `The other address ends in ${o.d}, which falls in the block ${o.start} to ${o.end}, so its network is ${o.base}.${o.start}.`,
        same ? 'The network addresses match, so they are on the same subnet and can talk directly.' : 'The network addresses differ, so they are on different subnets and need a router between them.',
      ],
    };
  },
};

const NAMES = ['Staff', 'Wi-Fi', 'Servers', 'Cameras', 'Printers', 'Lab', 'Voice', 'Guests'];

const NEXT: SubnetFact = {
  id: 'next',
  label: 'Placing the next subnet',
  takeaway: 'Place subnets biggest first: each starts one address after the previous broadcast, on a multiple of its own block size.',
  build(r) {
    const [a, b] = r.pick(BASES);
    const base = `${a}.${b}.${r.int(0, 254)}`;
    const p1 = r.int(25, 27), p2 = r.int(Math.max(p1, 26), 28), p3 = r.int(Math.max(p2, 27), 29);
    const need = (p: number) => r.int(usable(p + 1) + 1, usable(p));
    // Sorted, so the plan stays biggest first when two subnets share a prefix.
    const [n1, n2, n3] = [need(p1), need(p2), need(p3)].sort((u, v) => v - u);
    const s2 = size(p1), s3 = s2 + size(p2);
    const [x, y, z] = r.some(NAMES, 3);
    const at = (s: number) => `${base}.${s}`;
    return {
      scenario: `${base}.0/24 is being split into subnets, biggest first, each placed right after the one before.`,
      title: 'Subnet plan', columns: ['Subnet', 'Hosts', 'Assigned'],
      rows: [[x, String(n1), `${at(0)}/${p1}`], [y, String(n2), `${at(s2)}/${p2}`], [z, String(n3), 'Next']],
      stem: `What network address and prefix should ${z} get?`,
      fields: [
        field('Network address', 'address', at(s3), [
          { value: at(s3 + 1), why: `${s3 + 1} is the first usable address. A subnet is named by its network address, ${s3}.` },
          { value: at(s3 - 1), why: `${s3 - 1} is the broadcast address of ${y}. The next subnet starts one after it, at ${s3}.` },
          { value: at(s3 + size(p3)), why: `That leaves a gap. ${z} can start right after ${y}, at ${s3}, which is a multiple of ${size(p3)}.` },
          { value: at(s2 + size(p3)), why: `That starts inside ${y}, which runs from ${s2} to ${s3 - 1}.` },
        ]),
        field('Prefix', 'prefix', `/${p3}`, [
          { value: `/${p3 + 1}`, why: `A /${p3 + 1} has only ${usable(p3 + 1)} usable addresses, too few for ${n3}.` },
          { value: `/${p3 - 1}`, why: `A /${p3 - 1} fits, with ${usable(p3 - 1)} usable, but it is twice as big as needed.` },
        ]),
      ],
      working: [
        `${z} needs ${n3} hosts. /${p3 + 1} has only ${usable(p3 + 1)} usable and /${p3} has ${usable(p3)}, so it is a /${p3}, a block of ${size(p3)}.`,
        `${y} is ${at(s2)}/${p2}, a block of ${size(p2)}, so it ends at ${s2} + ${size(p2)} − 1 = ${s3 - 1}.`,
        `${z} starts one after that, at ${s3}. ${s3} is a multiple of ${size(p3)}, so the block lines up: ${at(s3)}/${p3}.`,
      ],
    };
  },
};

const COUNT: SubnetFact = {
  id: 'count',
  label: 'Counting subnets',
  takeaway: 'Each bit added to the prefix doubles the number of subnets. Never subtract 2 from a count of subnets.',
  build(r) {
    const m = r.pick([16, 20, 22, 23, 24, 24, 24]);
    const n = r.int(m + 1, Math.min(m + 6, 30));
    const k = n - m, count = 2 ** k;
    const slips: Slip[] = [
      { value: num(k), why: `That is the number of extra prefix bits. Each bit doubles the count, so it is 2 to the power of ${k}.` },
      { value: num(count * 2), why: `That is how many /${n + 1} subnets there would be, one prefix bit more than the plan uses.` },
      { value: num(usable(n)), why: `That is how many usable hosts each /${n} holds, not how many subnets there are.` },
      { value: num(size(n)), why: `That is how many addresses each /${n} holds, not how many subnets there are.` },
    ];
    if (count - 2 > 0) slips.push({ value: num(count - 2), why: 'Subtracting 2 applies to the host addresses inside a subnet, not to the number of subnets.' });
    if (k >= 2) slips.push({ value: num(count / 2), why: `That is how many /${n - 1} subnets there would be, one prefix bit fewer than the plan uses.` });
    return {
      scenario: `${cap(r.pick(NETS))} will be split into equal subnets.`,
      title: 'Subnet plan', rows: [['Network to split', `${network(r, m)}/${m}`], ['Each new subnet', `/${n}`]],
      stem: 'How many subnets will there be?',
      fields: [field('Number of subnets', 'number', num(count), slips)],
      working: [
        `/${n} is ${n} − ${m} = ${plural(k, 'bit')} longer than /${m}.`,
        `Each extra prefix bit doubles the number of subnets: 2 to the power of ${k} = ${num(count)}.`,
      ],
    };
  },
};

const WIDE: SubnetFact = {
  id: 'wide',
  label: 'Blocks past the last octet',
  takeaway: 'Below /24 the third octet moves in blocks of 2 to the power of (24 minus the prefix), and every block ends on .255.',
  build(r) {
    const p = r.int(17, 23);
    const [a, b] = r.pick(BASES);
    const step = 2 ** (24 - p);
    const c = r.int(0, 255), d = r.int(1, 254);
    const s = Math.floor(c / step) * step, e = s + step - 1;
    const ip = (x: number, y: number) => `${a}.${b}.${x}.${y}`;
    const big = Math.floor(c / (2 * step)) * 2 * step;
    const half = step / 2, small = Math.floor(c / half) * half;
    const net: Slip[] = [
      { value: ip(c, 0), why: `That treats it as a /24. A /${p} spans ${step} values of the third octet, starting at ${s}.` },
      { value: ip(s, 1), why: 'That is the first usable address. The network address is the one before it, ending in 0.' },
      { value: ip(big, 0), why: `That uses blocks of ${2 * step} in the third octet, which is a /${p - 1}.` },
    ];
    const bc: Slip[] = [
      { value: ip(c, 255), why: `That treats it as a /24. A /${p} spans ${step} values of the third octet, ending at ${e}.` },
      { value: ip(e, 254), why: 'That is the last usable address. The broadcast is the one after it, ending in 255.' },
      { value: ip(e, 0), why: 'The last octet is all host bits, so the broadcast ends in 255, not 0.' },
      { value: ip(big + 2 * step - 1, 255), why: `That uses blocks of ${2 * step} in the third octet, which is a /${p - 1}.` },
    ];
    if (e < 255) bc.push({ value: ip(s + step, 255), why: `That runs one too far: a block of ${step} starting at ${s} ends at ${e}.` });
    if (step >= 4) {
      net.push({ value: ip(small, 0), why: `That uses blocks of ${half} in the third octet, which is a /${p + 1}.` });
      bc.push({ value: ip(small + half - 1, 255), why: `That uses blocks of ${half} in the third octet, which is a /${p + 1}.` });
    }
    const withMask = r.chance(0.5);
    return {
      scenario: `A ${r.pick(DEVICES)} has these settings.`,
      title: 'Interface settings',
      rows: withMask ? [['IPv4 address', ip(c, d)], ['Subnet mask', maskOf(p)]] : [['IPv4 address', `${ip(c, d)}/${p}`]],
      stem: 'What are the network and broadcast addresses of its subnet?',
      fields: [field('Network address', 'address', ip(s, 0), net), field('Broadcast address', 'address', ip(e, 255), bc)],
      working: [
        withMask
          ? `The mask's third octet is ${256 - step}, and 256 − ${256 - step} = ${step}, so the third octet moves in blocks of ${step} (a /${p}).`
          : `/${p} leaves ${32 - p} host bits: all 8 of the last octet and ${24 - p} in the third, so the third octet moves in blocks of 2 to the power of ${24 - p} = ${step}.`,
        `Blocks start at ${starts(step)}. ${c} falls in the block ${s} to ${e}.`,
        `The last octet is all host bits, so the network ends in 0 and the broadcast in 255: ${ip(s, 0)} and ${ip(e, 255)}.`,
      ],
    };
  },
};

// ── Any octet, forwards and backwards ────────────────────────────────────────

/** A subnet in whichever octet its prefix ends: that octet, its block size there, and where this block starts and ends. */
interface Sub { p: number; net: number; bc: number; i: number; B: number; s: number; e: number }

const f = formatIpv4;
const netOf = (ip: number, p: number) => (ip & maskBits(p)) >>> 0;
const bcOf = (ip: number, p: number) => (netOf(ip, p) | (~maskBits(p) >>> 0)) >>> 0;
const octet = (ip: number, i: number) => (ip >>> (24 - 8 * i)) & 255;
/** The octet boundary before a prefix: /24 for a /26, /16 for a /20. */
const down = (p: number) => 8 * Math.floor(p / 8);
/** The octet boundary after a prefix shorter than /24: /24 for a /20, /16 for a /12. */
const up = (p: number) => 8 * Math.ceil(p / 8);
/** The slip of treating the address as if its mask ended on the next octet boundary. */
const upWhy = (u: Sub) => `That treats it as a /${up(u.p)}. A /${u.p} block spans ${u.B} values of the ${ORDINAL[u.i]} octet, ${u.s} to ${u.e}.`;

function sub(ip: number, p: number): Sub {
  const i = Math.ceil(p / 8) - 1, B = 2 ** (8 * (i + 1) - p), net = netOf(ip, p), s = octet(net, i);
  return { p, net, bc: bcOf(ip, p), i, B, s, e: s + B - 1 };
}

/** Prefixes that end inside the second, third or fourth octet, weighted to the ones met most. */
const ANY_PREFIX = [9, 10, 11, 12, 13, 14, 15, 17, 18, 19, 19, 20, 20, 21, 21, 22, 22, 23, 23, 25, 26, 26, 27, 27, 28, 28, 29, 30];

/** A device address in a private range, never the network or broadcast address itself. */
function anyHost(r: Rand, p: number): number {
  const [a, b] = p < 16 ? [10, r.int(0, 255)] : r.pick(BASES);
  const net = netOf(((a << 24) | (b << 16) | (r.int(0, 255) << 8) | r.int(0, 255)) >>> 0, p);
  return net + r.int(1, size(p) - 2);
}

/** The steps of the method, for a subnet in any octet. */
function blockLine(u: Sub, withMask: boolean): string {
  const ord = ORDINAL[u.i], m = 256 - u.B, h = 8 * (u.i + 1) - u.p;
  return withMask
    ? `The mask's ${ord} octet, ${m}, is the last one that is not 0. 256 − ${m} = ${u.B}, so blocks in the ${ord} octet go up in ${u.B}.`
    : `/${u.p} is ${plural(u.i, 'full octet')} of network bits plus ${u.p - 8 * u.i} in the ${ord} octet. That leaves ${plural(h, 'host bit')} there, so blocks in the ${ord} octet go up in 2 to the power of ${h} = ${u.B}.`;
}
function maskLine(u: Sub, withMask: boolean): string {
  const ord = ORDINAL[u.i], m = 256 - u.B;
  return withMask
    ? `Counting the bits: ${plural(u.i, 'octet')} of 255 make ${8 * u.i}, and ${m} adds ${u.p - 8 * u.i}, so the prefix is /${u.p}.`
    : `The mask's ${ord} octet is 256 − ${u.B} = ${m}, with 255 before it${u.i < 3 ? ' and 0 after it' : ''}: ${maskOf(u.p)}.`;
}
const blocksLine = (u: Sub, x: number) => `Blocks start at ${starts(u.B)}. The address's ${ORDINAL[u.i]} octet is ${x}, which falls in the block ${u.s} to ${u.e}.`;
const endsLine = (u: Sub) => u.i === 3
  ? `The network address is the start of the block, ${f(u.net)}, and the broadcast is its end, ${f(u.bc)}.`
  : `Network: ${u.s} in the ${ORDINAL[u.i]} octet and 0 in every octet after it, so ${f(u.net)}. Broadcast: ${u.e} in the ${ORDINAL[u.i]} octet and 255 after it, so ${f(u.bc)}.`;
const hostsLine = (u: Sub) => `First host: the network plus one, ${f(u.net + 1)}. Last host: the broadcast minus one, ${f(u.bc - 1)}.`;
const usableLine = (p: number) => `Usable hosts: 32 − ${p} = ${32 - p} host bits, 2 to the power of ${32 - p} = ${num(size(p))}, minus 2 = ${num(usable(p))}.`;

/** The usual wrong answers for each address of a subnet in any octet. `ip` is the device address when one is shown. */
function anyNetworkSlips(u: Sub, ip?: number): Slip[] {
  const ref = ip ?? u.net + 1, ord = ORDINAL[u.i];
  const out: Slip[] = [
    { value: f(u.net + 1), why: 'That is the first host, one after the network address.' },
    { value: f(u.bc), why: 'That is the broadcast address, the last of the block. The network address is the first.' },
  ];
  if (ip !== undefined) out.push({ value: f(ip), why: "That is the device's own address. The network address is where its block starts." });
  if (ip !== undefined && u.i < 3) out.push({ value: f(netOf(ip, up(u.p))), why: upWhy(u) });
  out.push({ value: f(netOf(ref, down(u.p))), why: `That would be right for a /${down(u.p)}. A /${u.p} also cuts the ${ord} octet into blocks of ${u.B}.` });
  out.push({ value: f(netOf(ref, u.p - 1)), why: `That is the network address for a /${u.p - 1}, whose blocks are twice as big.` });
  if (u.p < 30) out.push({ value: f(netOf(ref, u.p + 1)), why: `That is the network address for a /${u.p + 1}, whose blocks are half as big.` });
  if (u.bc < 0xffffffff) out.push({ value: f(u.bc + 1), why: `That is the next block's network address. This block runs from ${u.s} to ${u.e} in the ${ord} octet.` });
  return out;
}
function anyBroadcastSlips(u: Sub, ip?: number): Slip[] {
  const ref = ip ?? u.net + 1, ord = ORDINAL[u.i];
  const out: Slip[] = [
    { value: f(u.bc - 1), why: 'That is the last host, one before the broadcast address.' },
    { value: f(u.net), why: 'That is the network address, the first of the block. The broadcast is the last.' },
    ...(ip !== undefined && u.i < 3 ? [{ value: f(bcOf(ip, up(u.p))), why: upWhy(u) }] : []),
    { value: f(bcOf(ref, down(u.p))), why: `That would be right for a /${down(u.p)}. A /${u.p} block ends at ${u.e} in the ${ord} octet.` },
    { value: f(bcOf(ref, u.p - 1)), why: `That is the broadcast for a /${u.p - 1}, whose blocks are twice as big.` },
  ];
  if (u.p < 30) out.push({ value: f(bcOf(ref, u.p + 1)), why: `That is the broadcast for a /${u.p + 1}, whose blocks are half as big.` });
  if (u.bc < 0xffffffff) out.push({ value: f(u.bc + 1), why: "That is one past the broadcast: the next block's network address." });
  if (u.i < 3) out.push({ value: f(u.net + (u.B - 1) * 2 ** (24 - 8 * u.i)), why: `The octets after the ${ord} are all host bits, so the broadcast fills them with 255, not 0.` });
  return out;
}
function firstSlips(u: Sub, ip?: number): Slip[] {
  const ref = ip ?? u.net + 1;
  const out: Slip[] = [{ value: f(u.net), why: 'That is the network address itself. The first host is one after it.' }];
  if (ip !== undefined) out.push({ value: f(ip), why: "That is the device's own address, not the first host of its block." });
  if (ip !== undefined && u.i < 3) out.push({ value: f(netOf(ip, up(u.p)) + 1), why: upWhy(u) });
  out.push({ value: f(netOf(ref, down(u.p)) + 1), why: `That would be right for a /${down(u.p)}. A /${u.p} block starts at ${u.s} in the ${ORDINAL[u.i]} octet.` });
  out.push({ value: f(netOf(ref, u.p - 1) + 1), why: `That is the first host for a /${u.p - 1}, whose blocks are twice as big.` });
  if (u.p < 30) out.push({ value: f(netOf(ref, u.p + 1) + 1), why: `That is the first host for a /${u.p + 1}, whose blocks are half as big.` });
  return out;
}
function lastSlips(u: Sub, ip?: number): Slip[] {
  const ref = ip ?? u.net + 1;
  const out: Slip[] = [
    { value: f(u.bc), why: 'That is the broadcast address itself. The last host is one before it.' },
    ...(ip !== undefined && u.i < 3 ? [{ value: f(bcOf(ip, up(u.p)) - 1), why: upWhy(u) }] : []),
    { value: f(bcOf(ref, down(u.p)) - 1), why: `That would be right for a /${down(u.p)}. A /${u.p} block ends at ${u.e} in the ${ORDINAL[u.i]} octet.` },
    { value: f(bcOf(ref, u.p - 1) - 1), why: `That is the last host for a /${u.p - 1}, whose blocks are twice as big.` },
  ];
  if (u.p < 30) out.push({ value: f(bcOf(ref, u.p + 1) - 1), why: `That is the last host for a /${u.p + 1}, whose blocks are half as big.` });
  return out;
}

const BREAKDOWN: SubnetFact = {
  id: 'breakdown',
  label: 'Full breakdown',
  takeaway: 'Find the octet where the mask stops being 255 and the block size there. The network, broadcast, first and last host and host count all follow.',
  build(r) {
    const p = r.pick(ANY_PREFIX), ip = anyHost(r, p), u = sub(ip, p), withMask = r.chance(0.5);
    return {
      scenario: `A ${r.pick(DEVICES)} in ${r.pick(NETS)} has these settings.`,
      title: 'Interface settings',
      rows: withMask ? [['IPv4 address', f(ip)], ['Subnet mask', maskOf(p)]] : [['IPv4 address', `${f(ip)}/${p}`]],
      stem: `What are its subnet's ${withMask ? 'prefix' : 'mask'}, addresses and usable host count?`,
      fields: [
        withMask ? field('Prefix', 'prefix', `/${p}`, prefixSlips(p)) : field('Subnet mask', 'address', maskOf(p), maskSlips(p)),
        field('Network address', 'address', f(u.net), anyNetworkSlips(u, ip)),
        field('First host', 'address', f(u.net + 1), firstSlips(u, ip)),
        field('Last host', 'address', f(u.bc - 1), lastSlips(u, ip)),
        field('Broadcast address', 'address', f(u.bc), anyBroadcastSlips(u, ip)),
        field('Usable hosts', 'number', num(usable(p)), usableSlips(p)),
      ],
      working: [blockLine(u, withMask), maskLine(u, withMask), blocksLine(u, octet(ip, u.i)), endsLine(u), hostsLine(u), usableLine(p)],
    };
  },
};

const ENDS: SubnetFact = {
  id: 'ends',
  label: 'Back from the ends',
  takeaway: 'Backwards: the network and broadcast first differ in the octet where the mask ends. That span is the block size, and 256 minus it is the mask octet.',
  build(r) {
    const p = r.pick(ANY_PREFIX), u = sub(anyHost(r, p), p), fromHosts = r.chance(0.5);
    const ord = ORDINAL[u.i], m = 256 - u.B;
    const mask = field('Subnet mask', 'address', maskOf(p), [
      ...maskSlips(p),
      { value: maskWith(p, m + 1), why: `That uses ${u.e} − ${u.s} = ${u.B - 1} as the block. Count both ends: ${u.e} − ${u.s} + 1 = ${u.B}.` },
      ...(u.i === 3 && u.B > 2 ? [{ value: maskWith(p, m + 2), why: `That counts from the first host to the last. Count from the network address to the broadcast: ${u.B} addresses.` }] : []),
    ]);
    const hosts = field('Usable hosts', 'number', num(usable(p)), [
      ...usableSlips(p),
      { value: num(usable(p) - 1), why: 'That is the gap between the first and last host. Count both of them: one more.' },
    ]);
    return {
      scenario: `An old address plan lists only the ${fromHosts ? 'first and last host' : 'network and broadcast addresses'} of ${r.pick(NETS)}.`,
      title: 'Address plan',
      rows: fromHosts ? [['First host', f(u.net + 1)], ['Last host', f(u.bc - 1)]] : [['Network address', f(u.net)], ['Broadcast address', f(u.bc)]],
      stem: fromHosts ? 'What are its mask, network and broadcast addresses, and usable host count?' : 'What are its mask, first and last hosts, and usable host count?',
      fields: fromHosts
        ? [mask, field('Network address', 'address', f(u.net), anyNetworkSlips(u)), field('Broadcast address', 'address', f(u.bc), anyBroadcastSlips(u)), hosts]
        : [mask, field('First host', 'address', f(u.net + 1), firstSlips(u)), field('Last host', 'address', f(u.bc - 1), lastSlips(u)), hosts],
      working: [
        ...(fromHosts ? [`The network address is one before the first host, ${f(u.net)}, and the broadcast is one after the last host, ${f(u.bc)}.`] : []),
        u.i === 3
          ? `${f(u.net)} and ${f(u.bc)} differ only in the fourth octet: ${u.s} to ${u.e}, a block of ${u.e} − ${u.s} + 1 = ${u.B}.`
          : `${f(u.net)} and ${f(u.bc)} first differ in the ${ord} octet: ${u.s} to ${u.e}, a block of ${u.e} − ${u.s} + 1 = ${u.B}. The octets after it run from 0 to 255, so they are all host bits.`,
        `The mask's ${ord} octet is 256 − ${u.B} = ${m}, so the mask is ${maskOf(p)}, a /${p}.`,
        ...(fromHosts ? [] : [hostsLine(u)]),
        usableLine(p),
      ],
    };
  },
};

const FROMBROADCAST: SubnetFact = {
  id: 'frombroadcast',
  label: 'Back from the broadcast',
  takeaway: 'Backwards from a broadcast: its octet is the end of a block, so the block starts at that value minus the block size, plus one.',
  build(r) {
    const p = r.pick(ANY_PREFIX), u = sub(anyHost(r, p), p), withMask = r.chance(0.5);
    const ord = ORDINAL[u.i], step = 2 ** (24 - 8 * u.i);
    const network = [
      ...(u.s > 0 ? [{ value: f(u.net - step), why: `That is ${u.e} − ${u.B} = ${u.s - 1}. The block includes ${u.e} itself, so it starts one later, at ${u.s}.` }] : []),
      ...anyNetworkSlips(u),
    ];
    return {
      scenario: `A capture on ${r.pick(NETS)} shows broadcasts sent to the address below.`,
      title: 'Capture details',
      rows: withMask ? [['Broadcast address', f(u.bc)], ['Subnet mask', maskOf(p)]] : [['Broadcast address', `${f(u.bc)}/${p}`]],
      stem: 'What are the network address, first and last hosts, and usable host count of that subnet?',
      fields: [
        field('Network address', 'address', f(u.net), network),
        field('First host', 'address', f(u.net + 1), firstSlips(u)),
        field('Last host', 'address', f(u.bc - 1), lastSlips(u)),
        field('Usable hosts', 'number', num(usable(p)), usableSlips(p)),
      ],
      working: [
        blockLine(u, withMask),
        `The broadcast's ${ord} octet, ${u.e}, is the end of a block, so the block starts at ${u.e} − ${u.B} + 1 = ${u.s}.`,
        u.i === 3 ? `The network address is ${f(u.net)}.` : `Network: ${u.s} in the ${ord} octet and 0 in every octet after it, so ${f(u.net)}.`,
        hostsLine(u),
        usableLine(p),
      ],
    };
  },
};

const FROMHOSTS: SubnetFact = {
  id: 'fromhosts',
  label: 'Back from the host count',
  takeaway: 'Backwards from a host count: add the 2 reserved addresses to get the block, a power of 2. Its exponent is the host bits, and 32 minus that is the prefix.',
  build(r) {
    const p = r.pick(ANY_PREFIX), u = sub(anyHost(r, p), p), h = 32 - p, wantPrefix = r.chance(0.4);
    const ord = ORDINAL[u.i];
    return {
      scenario: `${cap(r.pick(NETS))} was sized for exactly the number of usable hosts below.`,
      title: 'Address plan', rows: [['Network address', f(u.net)], ['Usable hosts', num(usable(p))]],
      stem: `What are its ${wantPrefix ? 'prefix' : 'mask'}, first and last hosts, and broadcast address?`,
      fields: [
        wantPrefix ? field('Prefix', 'prefix', `/${p}`, prefixSlips(p)) : field('Subnet mask', 'address', maskOf(p), maskSlips(p)),
        field('First host', 'address', f(u.net + 1), firstSlips(u)),
        field('Last host', 'address', f(u.bc - 1), [
          ...lastSlips(u),
          { value: f(u.bc - 2), why: `That is one short. Hosts run from the network plus 1 to the network plus ${num(usable(p))}.` },
        ]),
        field('Broadcast address', 'address', f(u.bc), anyBroadcastSlips(u)),
      ],
      working: [
        `Add the 2 reserved addresses: ${num(usable(p))} + 2 = ${num(size(p))}, which is 2 to the power of ${h}. So there are ${h} host bits and the prefix is 32 − ${h} = /${p}.`,
        `In the ${ord} octet that is a block of ${u.B}, so the mask's ${ord} octet is 256 − ${u.B} = ${256 - u.B}: ${maskOf(p)}.`,
        `The block starts at ${u.s} in the ${ord} octet and ends at ${u.s} + ${u.B} − 1 = ${u.e}${u.i < 3 ? ', with 255 in every octet after it' : ''}, so the broadcast is ${f(u.bc)}.`,
        hostsLine(u),
      ],
    };
  },
};

/** In teaching order: the order the Addresses lesson builds the method, then the full breakdown and working backwards. */
export const SUBNET_FACTS: SubnetFact[] = [MASK, HOSTS, FIT, NETWORK, BROADCAST, RANGE, WIDE, BREAKDOWN, ENDS, FROMBROADCAST, FROMHOSTS, SAME, NEXT, COUNT];

export function buildSubnetQuestion(fact: SubnetFact, seed: number): TypedQuestion {
  const built = fact.build(new Rand(seed));
  return {
    id: `gen-subnet-${fact.id}-${seed}`, domain: 3, objective: '3.2', lesson: 'addresses',
    scenario: built.scenario,
    stem: built.stem,
    blocks: [{ kind: 'table', title: built.title, ...(built.columns ? { columns: built.columns, mono: [2] } : { mono: [1] }), rows: built.rows }],
    fields: built.fields,
    working: built.working,
    takeaway: fact.takeaway,
  };
}
