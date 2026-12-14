/**
 * Generated subnetting questions, for the networking groundwork under objective 3.2 (taught in the Addresses lesson).
 * Each fact is one step of the lesson's method: prefix and mask, usable hosts, hosts to prefix, network, broadcast,
 * usable range, same subnet, placing the next subnet, counting subnets, blocks wider than the last octet, and address
 * types. The numbers come from a seed and the answer is worked out exactly. Each wrong option is the answer a common
 * slip gives (the first usable address for the network, a /24 habit, one bit too many), with a reason naming the slip.
 */

import { ChoiceQuestion, ExamOption } from '../../../models/exam.model';
import { describeAddress, formatIpv4, parseIpv4 } from '../../networking/blocks/cidr';
import { Rand } from './gen-util';

interface Built {
  scenario: string;
  stem: string;
  title: string;
  /** A settings list (label, value), or rows under `columns`. */
  rows: string[][];
  columns?: string[];
  options: ExamOption[];
}

export interface SubnetFact {
  id: string;
  label: string;
  takeaway: string;
  build(r: Rand): Built;
}

const ok = (text: string, why: string): ExamOption => ({ text, correct: true, why });
const no = (text: string, why: string): ExamOption => ({ text, why });

/** The right option and the first three wrong ones with different text (two slips can land on the same value). */
function four(right: ExamOption, wrong: ExamOption[]): ExamOption[] {
  const out = [right];
  for (const w of wrong) if (out.length < 4 && !out.some(o => o.text === w.text)) out.push(w);
  return out;
}

const size = (p: number) => 2 ** (32 - p);
const usable = (p: number) => size(p) - 2;
const num = (n: number) => n.toLocaleString('en-US');
const maskBits = (p: number) => (p === 0 ? 0 : (0xffffffff << (32 - p)) >>> 0);
const maskOf = (p: number) => formatIpv4(maskBits(p));
const ORDINAL = ['first', 'second', 'third', 'fourth'];

/** How a prefix turns into a mask, in words. */
function maskWorking(p: number): string {
  const full = Math.floor(p / 8), rem = p % 8;
  const fulls = `${full} full octet${full === 1 ? '' : 's'} of 255`;
  if (!rem) return `/${p} is ${fulls}, and the rest are 0: ${maskOf(p)}.`;
  const block = 2 ** (8 - rem);
  return `/${p} is ${fulls} (${full * 8} bits) plus ${rem} more bit${rem === 1 ? '' : 's'} in the ${ORDINAL[full]} octet, which is 256 − ${block} = ${256 - block}. So the mask is ${maskOf(p)}.`;
}

/** "0, 32, 64, 96, 128 and so on". */
function starts(block: number): string {
  const n = 256 / block;
  return Array.from({ length: Math.min(n, 5) }, (_, i) => i * block).join(', ') + (n > 5 ? ' and so on' : '');
}

const BASES: [number, number][] = [[192, 168], [10, 20], [10, 1], [172, 16], [172, 20], [10, 40], [172, 30]];
const DEVICES = ['laptop', 'printer', 'IP camera', 'VoIP phone', 'workstation', 'barcode scanner', 'file server'];
const NETS = ['the staff VLAN', 'the guest Wi-Fi', 'the camera VLAN', 'the server subnet', 'the lab network', 'the printer VLAN', 'the voice VLAN', 'the warehouse network'];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/** A network address for a prefix of /16 or longer, inside one of the private ranges. */
function network(r: Rand, p: number): string {
  const [a, b] = r.pick(BASES);
  const ip = ((a << 24) | (b << 16) | (r.int(0, 255) << 8) | r.int(0, 255)) >>> 0;
  return formatIpv4((ip & maskBits(p)) >>> 0);
}

interface Host { base: string; d: number; p: number; block: number; start: number; end: number }

/** A device address in a /25 to /30 subnet, never the network or broadcast address itself. */
function host(r: Rand, prefixes = [25, 26, 26, 27, 27, 27, 28, 28, 28, 29, 29, 30]): Host {
  const [a, b] = r.pick(BASES);
  const base = `${a}.${b}.${r.int(0, 254)}`;
  const p = r.pick(prefixes);
  const block = size(p);
  const start = r.int(0, 256 / block - 1) * block;
  return { base, d: start + r.int(1, block - 2), p, block, start, end: start + block - 1 };
}

/** What a device shows: its address with the prefix, or with a dotted mask (the exam uses both). */
function settings(r: Rand, h: Host): Pick<Built, 'scenario' | 'title' | 'rows'> {
  const rows = r.chance(0.5)
    ? [['IPv4 address', `${h.base}.${h.d}/${h.p}`]]
    : [['IPv4 address', `${h.base}.${h.d}`], ['Subnet mask', maskOf(h.p)]];
  return { scenario: `A ${r.pick(DEVICES)} in ${r.pick(NETS)} has these settings.`, title: 'Interface settings', rows };
}

/** "A /27 (mask 255.255.255.224) cuts the last octet into blocks of 32, starting at 0, 32, 64... 77 falls in 64 to 95". */
const blockText = (h: Host) =>
  `A /${h.p} (mask ${maskOf(h.p)}) cuts the last octet into blocks of ${h.block}, starting at ${starts(h.block)}. ${h.d} falls in the block ${h.start} to ${h.end}`;

const MASK: SubnetFact = {
  id: 'mask',
  label: 'Prefix and mask',
  takeaway: 'Each 255 is 8 prefix bits. A partial octet is 256 minus the block size: 128, 192, 224, 240, 248, 252 or 254.',
  build(r) {
    const p = r.pick([18, 19, 20, 21, 22, 23, 25, 26, 26, 27, 27, 28, 28, 29, 30]);
    const rem = p % 8, block = 2 ** (8 - rem);
    const other = p > 24 ? p - 8 : p + 8;
    const net = r.pick(NETS);
    if (r.chance(0.5)) {
      // Prefix to mask. Swapping the partial octet for the block size is the classic slip.
      const octets = maskOf(p).split('.');
      octets[Math.floor(p / 8)] = String(block);
      return {
        scenario: `A change request lists ${net} as a /${p}, but the firewall's form asks for a dotted subnet mask.`,
        title: 'Change request', rows: [['Subnet', `${network(r, p)}/${p}`]],
        stem: 'Which subnet mask should be entered?',
        options: four(ok(maskOf(p), maskWorking(p)), r.shuffle([
          no(maskOf(p - 1), `That is the mask for /${p - 1}, which has one network bit fewer than /${p}.`),
          no(maskOf(p + 1), `That is the mask for /${p + 1}, which has one network bit more than /${p}.`),
          no(maskOf(other), `That puts ${256 - block} in the wrong octet, which makes it a /${other}.`),
          no(octets.join('.'), `${block} is the block size, not the mask. The mask octet is 256 − ${block} = ${256 - block}.`),
        ])),
      };
    }
    const fulls = Math.floor(p / 8) * 8;
    return {
      scenario: `A device in ${net} shows the subnet mask below.`,
      title: 'Interface settings', rows: [['Subnet mask', maskOf(p)]],
      stem: 'What is that mask in CIDR notation?',
      options: four(ok(`/${p}`, maskWorking(p)), r.shuffle([
        no(`/${p - 1}`, `/${p - 1} would be ${maskOf(p - 1)}, with one network bit fewer.`),
        no(`/${p + 1}`, `/${p + 1} would be ${maskOf(p + 1)}, with one network bit more.`),
        no(`/${other}`, `/${other} would be ${maskOf(other)}: the same partial octet in a different place.`),
        no(`/${fulls}`, `That counts only the octets of 255 and misses the ${rem} bit${rem === 1 ? '' : 's'} that make ${256 - block}.`),
      ])),
    };
  },
};

const HOSTS: SubnetFact = {
  id: 'hosts',
  label: 'Usable hosts',
  takeaway: 'Usable hosts are 2 to the power of the host bits, minus 2 for the network and broadcast addresses.',
  build(r) {
    const p = r.pick([16, 18, 20, 21, 22, 22, 23, 23, 24, 25, 26, 26, 27, 27, 28, 28, 29, 30]);
    const bits = 32 - p;
    const wrong = [
      no(num(size(p)), 'That counts every address in the block, including the network and broadcast addresses, which no device can use.'),
      no(num(size(p) - 1), 'Only one address was taken away, but both the network address and the broadcast address are reserved.'),
      no(num(usable(p - 1)), `That is a /${p - 1}: one more host bit doubles the size of the block.`),
      no(num(bits), `That is the number of host bits. Each bit doubles the count, so it is 2 to the power of ${bits}, minus 2.`),
    ];
    if (p < 30) wrong.push(no(num(usable(p + 1)), `That is a /${p + 1}: one fewer host bit halves the size of the block.`));
    return {
      scenario: `${cap(r.pick(NETS))} is assigned the subnet below.`,
      title: 'Subnet', rows: [['Network', `${network(r, p)}/${p}`]],
      stem: 'How many usable host addresses does it have?',
      options: four(ok(num(usable(p)), `32 − ${p} = ${bits} host bits, and 2 to the power of ${bits} is ${num(size(p))} addresses. Take away the network and broadcast addresses and ${num(usable(p))} are left for devices.`), r.shuffle(wrong)),
    };
  },
};

const FIT: SubnetFact = {
  id: 'fit',
  label: 'Hosts to prefix',
  takeaway: 'Pick the smallest prefix whose usable count, not its block size, covers the hosts needed.',
  build(r) {
    const p = 32 - r.pick([3, 4, 5, 5, 6, 6, 7, 7, 8, 9, 10]);
    // Often sit on the edge, where the block of the next prefix looks big enough but its usable count is not.
    const need = r.chance(0.35) ? r.pick([usable(p + 1) + 1, size(p + 1)]) : r.int(usable(p + 1) + 1, usable(p));
    const label = (x: number) => `/${x} (${maskOf(x)})`;
    const wrong = [p + 1, p + 2, p - 1, p - 2].filter(x => x >= 16 && x <= 30).map(x => x > p
      ? no(label(x), `A /${x} has only ${num(usable(x))} usable addresses${need <= size(x) ? ` (its block of ${size(x)} includes the 2 reserved ones)` : ''}, too few for ${need}.`)
      : no(label(x), `A /${x} fits, with ${num(usable(x))} usable, but it is ${2 ** (p - x)} times bigger than needed. The smallest that fits is /${p}.`));
    return {
      scenario: `${cap(r.pick(NETS))} needs room for ${need} hosts, including its default gateway.`,
      title: 'Subnet request', rows: [['Hosts needed', String(need)]],
      stem: 'What is the smallest subnet that fits?',
      options: four(ok(label(p), `A /${p} has ${num(usable(p))} usable addresses, enough for ${need}. The next size down, /${p + 1}, has only ${num(usable(p + 1))}.`), r.shuffle(wrong)),
    };
  },
};

const NETWORK: SubnetFact = {
  id: 'network',
  label: 'Network address',
  takeaway: 'The network address is where the block starts, at the multiple of the block size at or below the host. No device can use it.',
  build(r) {
    const h = host(r);
    const at = (x: number) => `${h.base}.${x}`;
    const wrong = [
      no(at(h.start + 1), `That is the first usable address, one after the network address ${at(h.start)}.`),
      no(at(h.end), `That is the broadcast address, the last address of the block ${h.start} to ${h.end}.`),
    ];
    if (h.start) wrong.push(no(at(0), `That would be right for a /24. A /${h.p} cuts the last octet into blocks of ${h.block}, so this one starts at ${h.start}.`));
    const big = Math.floor(h.d / (2 * h.block)) * 2 * h.block;
    if (big !== h.start) wrong.push(no(at(big), `That uses blocks of ${2 * h.block}, which is a /${h.p - 1}. A /${h.p} uses blocks of ${h.block}.`));
    const half = h.block / 2, small = Math.floor(h.d / half) * half;
    if (h.p < 30 && small !== h.start) wrong.push(no(at(small), `That uses blocks of ${half}, which is a /${h.p + 1}. A /${h.p} uses blocks of ${h.block}.`));
    if (h.end < 255) wrong.push(no(at(h.end + 1), `That is the next block's network address. This block runs from ${h.start} to ${h.end}.`));
    return {
      ...settings(r, h),
      stem: 'What is the network address of its subnet?',
      options: four(ok(at(h.start), `${blockText(h)}, so the network address is ${at(h.start)}.`), r.shuffle(wrong)),
    };
  },
};

const BROADCAST: SubnetFact = {
  id: 'broadcast',
  label: 'Broadcast address',
  takeaway: 'The broadcast is the last address of the block: network plus block size minus one. The next block starts right after it.',
  build(r) {
    const h = host(r);
    const at = (x: number) => `${h.base}.${x}`;
    const wrong = [
      no(at(h.end - 1), `That is the last usable address, one before the broadcast address ${at(h.end)}.`),
      no(at(h.start), `That is the network address, the first address of the block ${h.start} to ${h.end}.`),
    ];
    if (h.end < 255) {
      wrong.push(no(at(h.end + 1), `That is one past the broadcast: the next block's network address. ${h.start} + ${h.block} − 1 = ${h.end}.`));
      wrong.push(no(at(255), `That would be right for a /24. A /${h.p} block of ${h.block} starting at ${h.start} ends at ${h.end}.`));
    }
    if (h.start) wrong.push(no(at(h.start - 1), `That is the previous block's broadcast. This block starts at ${h.start} and ends at ${h.end}.`));
    const bigEnd = Math.floor(h.d / (2 * h.block)) * 2 * h.block + 2 * h.block - 1;
    if (bigEnd !== h.end) wrong.push(no(at(bigEnd), `That uses blocks of ${2 * h.block}, which is a /${h.p - 1}. A /${h.p} uses blocks of ${h.block}.`));
    const half = h.block / 2, smallEnd = Math.floor(h.d / half) * half + half - 1;
    if (h.p < 30 && smallEnd !== h.end) wrong.push(no(at(smallEnd), `That uses blocks of ${half}, which is a /${h.p + 1}. A /${h.p} uses blocks of ${h.block}.`));
    return {
      ...settings(r, h),
      stem: 'What is the broadcast address of its subnet?',
      options: four(ok(at(h.end), `${blockText(h)}. The broadcast is the last address: ${h.start} + ${h.block} − 1 = ${h.end}, so ${at(h.end)}.`), r.shuffle(wrong)),
    };
  },
};

const RANGE: SubnetFact = {
  id: 'range',
  label: 'Usable range',
  takeaway: 'Usable addresses run from the network address plus one to the broadcast address minus one; both ends are reserved.',
  build(r) {
    const h = host(r);
    const span = (a: number, b: number) => `${h.base}.${a} to ${h.base}.${b}`;
    const wrong = [
      no(span(h.start, h.end), `That is the whole block. ${h.start} is the network address and ${h.end} the broadcast, so devices cannot use them.`),
      no(span(h.start + 1, h.end), `${h.end} is the broadcast address, the last of the block, so no device can use it.`),
      no(span(h.start, h.end - 1), `${h.start} is the network address, the first of the block, so no device can use it.`),
    ];
    const big = Math.floor(h.d / (2 * h.block)) * 2 * h.block;
    wrong.push(no(span(big + 1, big + 2 * h.block - 2), `That is the usable range of a /${h.p - 1}, which has blocks of ${2 * h.block}. A /${h.p} uses blocks of ${h.block}.`));
    if (h.p < 30) {
      const half = h.block / 2, small = Math.floor(h.d / half) * half;
      wrong.push(no(span(small + 1, small + half - 2), `That is the usable range of a /${h.p + 1}, which has blocks of ${half}. A /${h.p} uses blocks of ${h.block}.`));
    }
    return {
      ...settings(r, h),
      stem: 'Which addresses on its subnet can be given to devices?',
      options: four(ok(span(h.start + 1, h.end - 1), `${blockText(h)}. ${h.start} is the network address and ${h.end} the broadcast, so devices get ${h.start + 1} to ${h.end - 1}.`), r.shuffle(wrong)),
    };
  },
};

const SAME: SubnetFact = {
  id: 'same',
  label: 'Same subnet',
  takeaway: 'Two addresses share a subnet only if every network bit matches: the same block, between its network and broadcast addresses.',
  build(r) {
    const h = host(r, [25, 26, 26, 27, 27, 28, 28, 29]);
    const [a, b, c] = h.base.split('.').map(Number);
    let e = h.d;
    while (e === h.d) e = h.start + r.int(1, h.block - 2);
    const at = (x: number) => `${h.base}.${x}`;
    const sibling = h.start % (2 * h.block) === 0 ? h.start + h.block : h.start - h.block;
    const wrong = [
      no(at(sibling + (e - h.start)), `It would share a /${h.p - 1}, but a /${h.p} block runs only from ${h.start} to ${h.end}.`),
      no(`${a}.${b}.${c === 254 ? c - 1 : c + 1}.${e}`, 'The last octet fits the block, but the third octet differs, so it is a different network.'),
    ];
    // Just outside the block, at a different offset from the sibling address so the two never coincide.
    const off = e - h.start;
    const past = h.end + 1 + (off === 1 ? 2 : 1), before = h.start - 1 - (off === h.block - 2 ? 2 : 1);
    if (past <= 254) wrong.push(no(at(past), `That is past this block's broadcast address at ${h.end}, so it is in the next subnet.`));
    if (before >= 1) wrong.push(no(at(before), `That is before this block's network address at ${h.start}, so it is in the previous subnet.`));
    return {
      ...settings(r, h),
      stem: 'Which of these addresses is on the same subnet as this device?',
      options: four(ok(at(e), `${blockText(h)}, from network ${h.start} to broadcast ${h.end}. ${e} is a usable address inside it.`), r.shuffle(wrong)),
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
    const at = (s: number, p: number) => `${base}.${s}/${p}`;
    const wrong = [
      no(at(s3 + 1, p3), `${s3 + 1} is the first usable address. A subnet is named by its network address, ${s3}.`),
      no(at(s3 - 1, p3), `${s3 - 1} is the broadcast address of ${y}. The next subnet starts one after it, at ${s3}.`),
      no(at(s3 + size(p3), p3), `That leaves a gap. ${z} can start right after ${y}, at ${s3}, which is a multiple of ${size(p3)}.`),
      no(at(s3, p3 + 1), `A /${p3 + 1} has only ${usable(p3 + 1)} usable addresses, too few for ${n3}.`),
    ];
    return {
      scenario: `${base}.0/24 is being split into subnets, biggest first, each placed right after the one before.`,
      title: 'Subnet plan', columns: ['Subnet', 'Hosts', 'Assigned'],
      rows: [[x, String(n1), at(0, p1)], [y, String(n2), at(s2, p2)], [z, String(n3), 'Next']],
      stem: `Which network address and prefix should ${z} get?`,
      options: four(ok(at(s3, p3), `${z} needs ${n3} hosts, so a /${p3} (${usable(p3)} usable). ${y} ends at ${s3 - 1}, so ${z} starts at ${s3}, a multiple of its block of ${size(p3)}.`), r.shuffle(wrong)),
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
    const wrong = [
      no(num(k), `That is the number of extra prefix bits. Each bit doubles the count, so it is 2 to the power of ${k}.`),
      no(num(count * 2), `That is how many /${n + 1} subnets there would be, one prefix bit more than the plan uses.`),
      no(num(usable(n)), `That is how many usable hosts each /${n} holds, not how many subnets there are.`),
    ];
    if (count - 2 > 0) wrong.push(no(num(count - 2), 'Subtracting 2 applies to the host addresses inside a subnet, not to the number of subnets.'));
    if (k >= 2) wrong.push(no(num(count / 2), `That is how many /${n - 1} subnets there would be, one prefix bit fewer than the plan uses.`));
    return {
      scenario: `${cap(r.pick(NETS))} will be split into equal subnets.`,
      title: 'Subnet plan', rows: [['Network to split', `${network(r, m)}/${m}`], ['Each new subnet', `/${n}`]],
      stem: 'How many subnets will there be?',
      options: four(ok(num(count), `Each bit added to the prefix doubles the number of subnets. /${n} is ${k} bit${k === 1 ? '' : 's'} longer than /${m}, and 2 to the power of ${k} is ${num(count)}.`), r.shuffle(wrong)),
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
    const rule = r.chance(0.5);
    const c = r.int(0, 255);
    const s = Math.floor(c / step) * step, e = s + step - 1;
    const c0 = rule ? s : c;
    const span = (x: number, y: number, first = 0, last = 255) => `${a}.${b}.${x}.${first} to ${a}.${b}.${y}.${last}`;
    const whole = `the network address ${a}.${b}.${s}.0 to the broadcast ${a}.${b}.${e}.255`;
    const wrong = [
      no(span(c0, c0), `That is only one /24. A /${p} spans ${step} values of the third octet.`),
      no(span(s, e, 1, 254), rule
        ? `That is the usable range. A rule's block covers every address in it, from ${whole}.`
        : `That is the usable range. The block itself runs from ${whole}.`),
    ];
    if (e < 255) wrong.push(no(span(s, s + step), `That runs one too far: a block of ${step} starting at ${s} ends at ${e}.`));
    const big = Math.floor(c0 / (2 * step)) * 2 * step;
    wrong.push(no(span(big, big + 2 * step - 1), `That is a /${p - 1}, twice as many addresses as a /${p}.`));
    if (step >= 4) {
      const half = step / 2, small = Math.floor(c0 / half) * half;
      wrong.push(no(span(small, small + half - 1), `That is a /${p + 1}, half as many addresses as a /${p}.`));
    }
    const why = `A /${p} leaves ${32 - p} host bits: all 8 of the last octet and ${24 - p} in the third, so the third octet moves in blocks of ${step}.`;
    return rule
      ? {
        scenario: 'A firewall rule allows traffic from the source below.',
        title: 'Firewall rule', rows: [['Source', `${a}.${b}.${s}.0/${p}`]],
        stem: 'Which range of addresses does the rule cover?',
        options: four(ok(span(s, e), `${why} Starting at ${s}, the block ends at ${s} + ${step} − 1 = ${e}.`), r.shuffle(wrong)),
      }
      : {
        scenario: `A ${r.pick(DEVICES)} has the address below.`,
        title: 'Interface settings', rows: [['IPv4 address', `${a}.${b}.${c}.${r.int(1, 254)}/${p}`]],
        stem: 'Which block does its subnet span, from network address to broadcast?',
        options: four(ok(span(s, e), `${why} ${c} falls in the block ${s} to ${e}.`), r.shuffle(wrong)),
      };
  },
};

const RULE: Record<string, string> = {
  'Private (RFC 1918)': 'Private addresses are 10.x.x.x, 172.16 to 172.31, and 192.168.x.x.',
  Public: 'Public addresses are the ones outside every special range.',
  Loopback: 'Loopback addresses start with 127 and always mean this computer itself.',
  'Link-local (APIPA)': 'Link-local (APIPA) addresses start with 169.254: a device gives itself one when DHCP fails.',
  Multicast: 'Multicast addresses have 224 to 239 as the first octet and reach a group of listeners.',
};
const TYPES = Object.keys(RULE);

const KIND: SubnetFact = {
  id: 'kind',
  label: 'Address types',
  takeaway: 'Private: 10, 172.16 to 172.31, 192.168. Loopback: 127. APIPA: 169.254. Multicast: 224 to 239. The rest is public.',
  build(r) {
    const o = () => r.int(0, 255), h = () => r.int(1, 254);
    // Public addresses sit just outside a special range, since those are the ones questions use as traps.
    const NEAR: { make: () => string; near: string; type: string }[] = [
      { make: () => `172.${r.chance(0.6) ? r.int(32, 40) : r.int(1, 15)}.${o()}.${h()}`, near: 'the private block 172.16 to 172.31', type: 'Private (RFC 1918)' },
      { make: () => `192.${r.pick([167, 169])}.${o()}.${h()}`, near: 'the private block 192.168', type: 'Private (RFC 1918)' },
      { make: () => `${r.pick([9, 11])}.${o()}.${o()}.${h()}`, near: 'the private block 10', type: 'Private (RFC 1918)' },
      { make: () => `169.${r.pick([253, 255])}.${o()}.${h()}`, near: 'the link-local block 169.254', type: 'Link-local (APIPA)' },
      { make: () => `${r.pick([126, 128])}.${o()}.${o()}.${h()}`, near: 'the loopback block 127', type: 'Loopback' },
      { make: () => `223.${o()}.${o()}.${h()}`, near: 'the multicast range 224 to 239', type: 'Multicast' },
    ];
    const kind = r.pick(['private', 'private', 'public', 'public', 'public', 'loopback', 'apipa', 'multicast']);
    let ip: string, near: (typeof NEAR)[number] | undefined;
    if (kind === 'public') { near = r.pick(NEAR); ip = near.make(); }
    else if (kind === 'private') ip = r.pick([() => `10.${o()}.${o()}.${h()}`, () => `172.${r.int(16, 31)}.${o()}.${h()}`, () => `192.168.${o()}.${h()}`])();
    else if (kind === 'loopback') ip = `127.${o()}.${o()}.${h()}`;
    else if (kind === 'apipa') ip = `169.254.${r.int(1, 254)}.${h()}`;
    else ip = `${r.int(224, 239)}.${o()}.${o()}.${h()}`;
    const type = describeAddress(parseIpv4(ip)!).type;
    const others = r.shuffle(TYPES.filter(t => t !== type));
    if (near) others.unshift(near.type);
    return {
      scenario: 'A packet capture shows traffic involving the address below.',
      title: 'Packet capture', rows: [['Address', ip]],
      stem: 'What kind of address is it?',
      options: four(
        ok(type, near ? `${RULE[type]} ${ip} sits just outside ${near.near}, so it is an ordinary public address.` : `${RULE[type]} ${ip} is in that range.`),
        others.map(t => no(t, t === 'Public' ? `${RULE[t]} ${ip} is inside one of them, so it is not public.` : `${RULE[t]} ${ip} is not one of them.`)),
      ),
    };
  },
};

/** In teaching order: the order the Addresses lesson builds the method. */
export const SUBNET_FACTS: SubnetFact[] = [MASK, HOSTS, FIT, NETWORK, BROADCAST, RANGE, SAME, NEXT, COUNT, WIDE, KIND];

export function buildSubnetQuestion(fact: SubnetFact, seed: number): ChoiceQuestion {
  const built = fact.build(new Rand(seed));
  return {
    id: `gen-subnet-${fact.id}-${seed}`, kind: 'single', domain: 3, objective: '3.2', lesson: 'addresses',
    scenario: built.scenario,
    stem: built.stem,
    blocks: [{ kind: 'table', title: built.title, ...(built.columns ? { columns: built.columns, mono: [2] } : { mono: [1] }), rows: built.rows }],
    options: built.options,
    takeaway: fact.takeaway,
  };
}
