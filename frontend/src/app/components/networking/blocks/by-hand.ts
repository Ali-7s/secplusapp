/**
 * Risk sums worked without a calculator, one small step at a time, for someone who finds percentages hard. Every step
 * is a halving, a doubling, dropping a zero, adding or counting up. The lesson teaches the same moves
 * (topics/risk.ts), and the risk calculator shows them for whatever numbers are typed in.
 */

const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const cents = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 });
const plain = new Intl.NumberFormat('en-US', { maximumFractionDigits: 4 });

/** Takes off the dust floating point leaves, so 0.1 + 0.2 counts as 0.3. */
const tidy = (v: number) => Math.round(v * 1e6) / 1e6;

/** "$12,500", or "$1,562.50" when it does not come out whole. */
export function cash(v: number): string {
  const r = Math.round(v * 100) / 100;
  return (Number.isInteger(r) ? dollars : cents).format(Math.abs(r));
}

const num = (v: number) => plain.format(v);
const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const andList = (items: string[]) => items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;

/** How many zeros can be covered on every amount at once. Whole groups of three where it can be, so it ends at a comma. */
function coverable(amounts: number[]): number {
  const zeros = amounts.filter(a => a !== 0).map(a => {
    if (!Number.isInteger(a)) return 0;
    let z = 0;
    for (let v = a; v % 10 === 0; v /= 10) z++;
    return z;
  });
  const z = zeros.length ? Math.min(...zeros) : 0;
  return z >= 3 ? z - (z % 3) : z;
}

/**
 * An awkward number as easy ones, one per digit: 250 is 200 and 50. For halving, a 3, 7 or 9 is split again so that
 * every half is easy: 70 is 60 and 10. Null when the number is easy already, or needs too many pieces to help.
 */
function pieces(k: number, halving: boolean): number[] | null {
  if (!Number.isInteger(k) || k < 10) return null;
  const out = [...String(k)].flatMap((c, i, all) => {
    const d = Number(c), mag = 10 ** (all.length - 1 - i);
    return halving && [3, 7, 9].includes(d) && mag > 1 ? [(d - 1) * mag, mag] : d ? [d * mag] : [];
  });
  return out.length > 1 && out.length <= 5 ? out : null;
}

/** The steps of one sum. Each move adds a step and returns the amount it reached. */
class Sheet {
  readonly steps: string[] = [];

  say(text: string) { this.steps.push(text); }

  /** A sum on the small numbers left once the zeros are covered, then the zeros put back. */
  private small(lead: string, inputs: number[], result: number, sum: (k: number[], r: number) => string): number {
    const z = coverable([...inputs, result]);
    const text = sum(inputs.map(a => tidy(a / 10 ** z)), tidy(result / 10 ** z));
    this.say(z
      ? `${lead} Cover the last ${z === 1 ? 'zero' : `${COUNT[z]} zeros`}: ${text}. Uncover ${z === 1 ? 'it' : 'them'}: **${cash(result)}**.`
      : `${lead} ${cap(text)}: **${cash(result)}**.`);
    return result;
  }

  halve(v: number, lead: string): number { return this.scale(v, 0.5, 'half of', lead); }
  double(v: number, lead: string): number { return this.scale(v, 2, 'double', lead); }

  private scale(v: number, by: 0.5 | 2, word: string, lead: string): number {
    return this.small(lead, [v], tidy(v * by), ([k], r) => {
      const split = pieces(k, by < 1);
      return split
        ? `split ${num(k)} into ${split.map(num).join(' + ')} and ${by < 1 ? 'halve' : 'double'} each: ${split.map(x => num(x * by)).join(' + ')} = ${num(r)}`
        : `${word} ${num(k)} is ${num(r)}`;
    });
  }

  add(amounts: number[], lead: string): number {
    return this.small(lead, amounts, tidy(amounts.reduce((s, a) => s + a, 0)), (k, r) => `${k.map(num).join(' + ')} = ${num(r)}`);
  }

  /** A tenth (one zero) or a hundredth (two zeros). */
  drop(v: number, zeros: 1 | 2, lead: string): number {
    const out = tidy(v / 10 ** zeros);
    const how = v % 10 ** zeros === 0 ? `Drop ${COUNT[zeros]} zero${zeros > 1 ? 's' : ''}` : `Move the decimal point ${COUNT[zeros]} place${zeros > 1 ? 's' : ''} left`;
    this.say(`${lead} ${how}: ${cash(v)} becomes **${cash(out)}**.`);
    return out;
  }

  /** Shares between a number with no easy trick (3, 7 and the like) by building up to the amount in lots of it. */
  shareOut(v: number, between: number): number {
    const out = v / between;
    let z = coverable([v]);
    while (z > 0 && v / 10 ** z / between < 10) z--;
    const k = tidy(v / 10 ** z), q = Math.floor(tidy(k / between)), over = tidy(k - q * between);
    const lots = [...String(q)].map((c, i, all) => Number(c) * 10 ** (all.length - 1 - i)).filter(Boolean);
    if (!Number.isInteger(k) || !lots.length || lots.length > 4) { this.say(`Share between ${between}: ${cash(v)} ÷ ${between} is about **${cash(out)}**.`); return out; }
    this.say(`Share between ${between}.${z ? ` Cover the last ${z === 1 ? 'zero' : `${COUNT[z]} zeros`}.` : ''} How many ${between}s make ${num(k)}? ${lots.map(l => `${num(l)} of them make ${num(l * between)}`).join(', ')}.`
      + ` ${lots.length > 1 ? `${lots.map(num).join(' + ')} = ${num(q)}` : `That is ${num(q)}`}${over ? `, with ${num(over)} left over, so a little more than ${num(q)}` : ''}.`
      + ` ${z ? `Uncover the zero${z === 1 ? '' : 's'}: ` : 'That is '}${over ? 'about ' : ''}**${cash(out)}**.`);
    return out;
  }

  /** Subtracts by counting up from the smaller number, stopping at round numbers on the way. */
  takeAway(from: number, take: number, lead = ''): number {
    const out = tidy(from - take);
    const z = coverable([from, take]);
    const a = tidy(take / 10 ** z), b = tidy(from / 10 ** z);
    const start = lead ? `${lead} ` : '';
    if (take === 0) { this.say(`${start}There is nothing to take away, so it stays **${cash(from)}**.`); return out; }
    if (out === 0) { this.say(`${start}The two are the same, so nothing is left: **$0**.`); return out; }
    if (!Number.isInteger(a) || !Number.isInteger(b)) { this.say(`${start}${cash(from)} − ${cash(take)} = **${cash(out)}**.`); return out; }
    this.say(z ? `${start}Cover the last ${z === 1 ? 'zero' : `${COUNT[z]} zeros`} on both numbers: ${num(b)} − ${num(a)}.` : `${start}The sum is ${num(b)} − ${num(a)}.`);
    // Up to the next ten, then the next hundred, and so on, then to the last round number before the end.
    const top = 10 ** (String(b).length - 1);
    const round = [Math.floor(b / top) * top];
    for (let m = 10 ** Math.max(1, String(a).length - 2), at = a; m <= top; m *= 10) round.push(at = Math.ceil(at / m) * m);
    const stops = [...new Set(round)].filter(s => s > a && s < b).sort((x, y) => x - y).concat(b);
    const hops = stops.map((s, i) => s - (i ? stops[i - 1] : a));
    // A long climb is not worth it when each digit can simply be taken from the one above it, as in 2,625 − 5.
    const under = String(a).padStart(String(b).length, '0');
    const direct = hops.length > 3 && [...String(b)].every((d, i) => Number(d) >= Number(under[i]));
    this.say(direct
      ? `Every digit is big enough to take from, so go one digit at a time: ${num(b)} − ${num(a)} = **${num(b - a)}**.`
      : stops.length === 1
      ? `Start at ${num(a)} and count up to ${num(b)}: that is **${num(hops[0])}**.`
      : `Start at ${num(a)} and count up to ${num(b)}: ${stops.map((s, i) => `${num(hops[i])} more makes ${num(s)}`).join(', then ')}. Add the jumps: ${hops.map(num).join(' + ')} = **${num(b - a)}**.`);
    if (z) this.say(`Uncover the zero${z === 1 ? '' : 's'}: **${cash(out)}**.`);
    return out;
  }
}

// ── Percentages ──────────────────────────────────────────────────────────────

/** A percentage as pieces that are easy to find: 35 is 30 and 5, 60 is 50 and 10. */
function percentPieces(pct: number): number[] {
  if (pct === 25) return [25];
  if (pct === 75) return [50, 25];
  const tens = Math.floor(pct / 10) * 10, ones = pct % 10;
  return [...(tens === 60 ? [50, 10] : tens === 70 ? [50, 20] : tens ? [tens] : []), ...(ones >= 5 ? [5] : []), ...(ones % 5 ? [ones % 5] : [])];
}

/** Steps for a percentage of an amount (the SLE). Whole percentages are built from 10%, 1% and halves. */
export function percentSteps(v: number, pct: number): string[] {
  if (pct <= 0 || v === 0) return [v === 0 ? 'The asset is worth nothing, so there is nothing to lose: **$0**.' : '0% means nothing is lost: **$0**.'];
  if (pct >= 100) return [`100% means all of it is lost: **${cash(v)}**.`];
  const s = new Sheet();
  if (!Number.isInteger(pct)) {
    const one = s.drop(v, 2, 'Find 1% first.');
    s.say(`Take ${num(pct)} of those: **${cash((v * pct) / 100)}**. Rounding to ${Math.round(pct)}% gets you close enough to pick an answer (1% is ${cash(one)}).`);
    return s.steps;
  }

  let tenth = 0, hundredth = 0, half = 0;
  const ten = () => tenth ||= s.drop(v, 1, '10% is a tenth.');
  const one = () => hundredth ||= s.drop(v, 2, '1% is a hundredth.');
  /** The amount for one piece, with its steps. */
  const find = (p: number): number => {
    switch (p) {
      case 50: return half = s.halve(v, '50% means 50 out of every 100, which is half.');
      case 25: return s.halve(half ||= s.halve(v, 'Find half first, which is 50%.'), '25% is half of that.');
      case 10: return ten();
      case 20: return s.double(ten(), '20% is two lots of 10%, so double it.');
      case 30: return s.add([ten(), tenth, tenth], '30% is three lots of 10%, so add it three times.');
      case 40: return s.double(s.double(ten(), '20% is double that.'), '40% is double again.');
      case 80: return s.double(s.double(s.double(ten(), '20% is double that.'), '40% is double again.'), '80% is double once more.');
      case 5: return s.halve(ten(), '5% is half of 10%.');
      case 1: return one();
      case 2: return s.double(one(), '2% is two lots of 1%, so double it.');
      case 3: return s.add([one(), hundredth, hundredth], '3% is three lots of 1%.');
      default: return s.double(s.double(one(), '2% is double that.'), '4% is double again.');
    }
  };
  /** Finds each piece and adds them up. */
  const build = (p: number): number => {
    const parts = percentPieces(p);
    if (parts.length === 1) return find(parts[0]);
    s.say(`${p}% is ${andList(parts.map(x => `${x}%`))} put together, so find each one.`);
    return s.add(parts.map(find), 'Add them up.');
  };

  if (pct >= 90) {
    const rest = 100 - pct;
    s.say(`${pct}% is everything except ${rest}%, so find ${rest}% and take it away.`);
    s.takeAway(v, build(rest), 'Now take it away from the whole amount.');
  } else build(pct);
  return s.steps;
}

// ── How often ────────────────────────────────────────────────────────────────

/** Steps for the ARO of "once every n years", by sharing one dollar between the years. */
export function aroSteps(years: number): string[] {
  if (years <= 0) return ['Type how many years there are between events.'];
  if (years === 1) return ['Once every year is **1** a year. There is nothing to work out.'];
  const rate = 1 / years;
  if (years < 1) return [`Less than a year apart means more than once a year: 1 ÷ ${num(years)} = **${num(rate)}**.`];
  const exact = Math.abs(rate * 10000 - Math.round(rate * 10000)) < 1e-9;
  const shown = exact ? num(rate) : String(Number(rate.toPrecision(2)));
  const each = `${exact ? '' : 'about '}${num(tidy(Number(shown) * 100))} cent${shown === '0.01' ? '' : 's'}`;
  return [
    `Picture one dollar shared between ${num(years)} years. Each year gets ${each}.`,
    `${cap(each)} is written $${shown.padEnd(4, '0')}, so the ARO is ${exact ? '' : 'about '}**${shown}**.`,
    'Check: it happens less than once a year, so the ARO has to be below 1.',
  ];
}

/** Steps for a cost shared between n years (the ALE of "once every n years"). */
export function shareSteps(v: number, years: number): string[] {
  if (v === 0) return ['One event costs nothing, so a year costs nothing: **$0**.'];
  if (years === 1) return [`It happens once a year, so a year costs the same as one event: **${cash(v)}**.`];
  if (!Number.isInteger(years) || years < 1 || years > 1000) return [`Share the cost between the years: ${cash(v)} ÷ ${num(years)} = **${cash(v / years)}**.`];
  const s = new Sheet();
  s.say(`Forget the decimal. Once every ${years} years means ${years} years share the cost of one event, so divide by ${years}.`);
  switch (years) {
    case 2: s.halve(v, 'Two years share it, so each carries half.'); return s.steps;
    case 4: s.halve(s.halve(v, 'Sharing between 4 is halving twice.'), 'Halve again.'); return s.steps;
    case 5: s.double(s.drop(v, 1, 'Sharing between 10 years would be easy.'), '5 years is half as many, so each carries twice as much. Double it.'); return s.steps;
    case 8: s.halve(s.halve(s.halve(v, 'Sharing between 8 is halving three times.'), 'Halve again.'), 'Halve once more.'); return s.steps;
    case 10: s.drop(v, 1, 'Sharing between 10 is the easy one.'); return s.steps;
    case 20: s.halve(s.drop(v, 1, 'Share between 10 years first.'), '20 years is twice as many, so each carries half.'); return s.steps;
    case 25: s.double(s.double(s.drop(v, 2, 'Sharing between 100 years would be easy.'), '25 years is a quarter as many, so each carries four times as much. Double it, then double again.'), 'Double again.'); return s.steps;
    case 50: s.double(s.drop(v, 2, 'Sharing between 100 years would be easy.'), '50 years is half as many, so each carries twice as much. Double it.'); return s.steps;
    case 100: s.drop(v, 2, 'Sharing between 100 is an easy one.'); return s.steps;
  }
  // Any other number of years: peel off tens, twos and fives, then share what is left.
  let left = years, at = v;
  while (left > 1) {
    if (left % 10 === 0) { at = s.drop(at, 1, 'Share between 10.'); left /= 10; }
    else if (left % 2 === 0) { at = s.halve(at, 'Share between 2.'); left /= 2; }
    else if (left % 5 === 0) { at = s.double(s.drop(at, 1, 'Share between 5: start with 10.'), 'Five is half as many, so double it.'); left /= 5; }
    else { at = s.shareOut(at, left); left = 1; }
  }
  return s.steps;
}

/** Steps for a cost that comes n times a year (the ALE when the ARO is 1 or more). */
export function timesSteps(v: number, n: number): string[] {
  if (n === 0) return ['It never happens, so there is nothing to lose: **$0**.'];
  if (v === 0) return ['One event costs nothing, so a year costs nothing: **$0**.'];
  if (n === 1) return [`It happens once a year, so a year costs the same as one event: **${cash(v)}**.`];
  const years = tidy(1 / n);
  if (n < 1 && Number.isInteger(years)) return shareSteps(v, years);
  if (!Number.isInteger(n) || n > 99) return [`${cash(v)} for each event, ${num(n)} times: **${cash(v * n)}**.`];
  const s = new Sheet();
  let tenOf = 0;
  const ten = () => {
    if (!tenOf) { tenOf = v * 10; s.say(`Ten events: add a zero. ${cash(v)} becomes **${cash(tenOf)}**.`); }
    return tenOf;
  };
  /** One to nine lots of an amount; `each` names a lot. */
  const lots = (a: number, k: number, what: (k: number) => string): number => {
    switch (k) {
      case 1: return a;
      case 2: return s.double(a, `${what(2)}: double it.`);
      case 3: return s.add([a, a, a], `${what(3)}: add it three times.`);
      case 4: return s.double(s.double(a, `${what(2)}: double it.`), `${what(4)}: double again.`);
      case 6: return s.double(s.add([a, a, a], `${what(3)}: add it three times.`), `${what(6)}: double that.`);
      case 8: return s.double(s.double(s.double(a, `${what(2)}: double it.`), `${what(4)}: double again.`), `${what(8)}: double once more.`);
      case 5: {
        const all = a === v ? ten() : tidy(a * 10);
        return s.halve(all, `${what(5)}: half of ten.`);
      }
      case 7: return s.add([lots(a, 5, what), lots(a, 2, what)], `${what(7)}: add the five and the two.`);
      default: {
        const all = a === v ? ten() : tidy(a * 10);
        return s.takeAway(all, a, `${what(9)}: one short of ten, so take one away from ten.`);
      }
    }
  };
  const events = (k: number) => `${cap(COUNT[k])} event${k === 1 ? '' : 's'}`;
  const tens = Math.floor(n / 10), ones = n % 10;
  if (!tens) { lots(v, ones, events); return s.steps; }
  const big = lots(ten(), tens, k => `${k * 10} events`);
  if (ones) s.add([big, lots(v, ones, events)], `All ${n}: add the ${tens * 10} and the ${ones}.`);
  return s.steps;
}

// ── Is the control worth it? ─────────────────────────────────────────────────

/** Steps for the loss a control prevents each year: the yearly loss before it, minus the yearly loss with it. */
export function savedSteps(before: number, after: number): string[] {
  const s = new Sheet();
  if (after > before) {
    s.takeAway(after, before, 'The loss is bigger with the control, so this comes out below zero. Take the smaller from the bigger.');
    s.say(`Put a minus sign in front: **−${cash(after - before)}**.`);
  } else s.takeAway(before, after);
  return s.steps;
}

/** Steps for what is left of the saving once the control has been paid for. */
export function netSteps(saved: number, cost: number): string[] {
  const s = new Sheet();
  if (saved < 0) {
    if (cost) s.add([-saved, cost], 'You already lose more with the control, and its cost goes on top.');
    s.say(`Put a minus sign in front: **−${cash(cost - saved)}**.`);
  } else if (cost > saved) {
    s.takeAway(cost, saved, 'The cost is bigger than the saving, so this comes out below zero. Take the smaller from the bigger.');
    s.say(`Put a minus sign in front: **−${cash(cost - saved)}**.`);
  } else s.takeAway(saved, cost);
  return s.steps;
}
