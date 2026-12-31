/**
 * Generated risk maths questions (objective 5.2): one calculation ("fact") at a time, with fresh numbers from a seed.
 * The values sit in a small table, as a risk register or incident record would show them, and each wrong option is the
 * answer a typical slip gives (forgetting the exposure factor, multiplying "once every 4 years" by 4, counting only the
 * restore step against the RTO), with its own why.
 */

import { ChoiceQuestion, ExamOption } from '../../../models/exam.model';
import { Rand, duration, money, whole } from './gen-util';

interface Built {
  scenario: string;
  rows: string[][];
  /** Column headings, for a table of several items (the risk matrix); none for a list of values. */
  columns?: string[];
  stem: string;
  options: ExamOption[];
}

export interface RiskFact {
  id: string;
  label: string;
  takeaway: string;
  build(r: Rand): Built;
}

const ASSETS = [
  { asset: 'file server', event: 'a burst pipe floods the server room' },
  { asset: 'customer database', event: 'ransomware encrypts it' },
  { asset: 'warehouse scanner fleet', event: 'a power surge hits the warehouse' },
  { asset: 'web shop', event: 'a breach forces a rebuild' },
  { asset: 'sales laptops', event: 'thieves break into the sales office' },
  { asset: 'payroll system', event: 'a failed update corrupts it' },
  { asset: 'design archive', event: 'a fire reaches the records room' },
];

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
/** Fifty would make "what is left" equal to the loss, so it is never used. */
const EXPOSURE = [10, 20, 25, 30, 40, 60, 75, 80];

/** An asset, its value and exposure factor, and the single loss expectancy they give. */
function asset(r: Rand) {
  const a = r.pick(ASSETS);
  const av = r.int(4, 50) * 10_000;
  const ef = r.pick(EXPOSURE);
  return { ...a, av, ef, sle: (av * ef) / 100 };
}

const ok = (text: string, why: string): ExamOption => ({ text, correct: true, why });

// ── By hand ─────────────────────────────────────────────────────────────────
// The exam has no calculator, so each answer also shows the sum as halving, doubling and dropping zeros. Amounts
// here are always whole: asset values are multiples of $10,000, so every SLE is a multiple of $100.

/** A percentage of an amount as steps that need no calculator. */
function percentSteps(a: number, pct: number): string {
  const m = money, tenth = a / 10;
  switch (pct) {
    case 10: return `10% is a tenth, so drop a zero: ${m(a)} → ${m(tenth)}`;
    case 20: return `20% is a tenth, doubled: ${m(a)} → ${m(tenth)} → ${m(tenth * 2)}`;
    case 25: return `25% is a quarter, so halve twice: ${m(a)} → ${m(a / 2)} → ${m(a / 4)}`;
    case 30: return `30% is three tenths: ${m(tenth)} + ${m(tenth)} + ${m(tenth)} = ${m(tenth * 3)}`;
    case 40: return `40% is a tenth, doubled twice: ${m(a)} → ${m(tenth)} → ${m(tenth * 2)} → ${m(tenth * 4)}`;
    case 60: return `60% is a half plus a tenth: ${m(a / 2)} + ${m(tenth)} = ${m(a / 2 + tenth)}`;
    case 75: return `75% is a half plus a quarter: ${m(a / 2)} + ${m(a / 4)} = ${m(a / 2 + a / 4)}`;
    case 80: return `80% is a tenth, doubled three times: ${m(a)} → ${m(tenth)} → ${m(tenth * 2)} → ${m(tenth * 4)} → ${m(tenth * 8)}`;
    default: return `${m(a)} × ${pct}% = ${m((a * pct) / 100)}`;
  }
}

/** An amount divided by n, the number of years between events, without a calculator; `what` names the rate. */
function divideSteps(a: number, n: number, what: string): string {
  const m = money;
  switch (n) {
    case 2: return `${what} is a half: ${m(a)} → ${m(a / 2)}`;
    case 4: return `${what} is a quarter, so halve twice: ${m(a)} → ${m(a / 2)} → ${m(a / 4)}`;
    case 5: return `${what} is a fifth: drop a zero (${m(a / 10)}), then double: ${m(a / 5)}`;
    case 10: return `${what} is a tenth, so drop a zero: ${m(a)} → ${m(a / 10)}`;
    case 20: return `${what} is a twentieth: drop a zero (${m(a / 10)}), then halve: ${m(a / 20)}`;
    case 25: return `${what} is a twenty-fifth: drop two zeros (${m(a / 100)}), then double twice: ${m(a / 50)} → ${m(a / 25)}`;
    default: return `${what}: ${m(a)} ÷ ${n} = ${m(a / n)}`;
  }
}

/** An amount times an ARO, without a calculator. */
function rateSteps(a: number, aro: number): string {
  const m = money;
  switch (aro) {
    case 1: return `an ARO of 1 leaves it as it is: ${m(a)}`;
    case 2: return `an ARO of 2 is double: ${m(a)} → ${m(a * 2)}`;
    case 3: return `an ARO of 3 is double plus one more: ${m(a * 2)} + ${m(a)} = ${m(a * 3)}`;
    case 4: return `an ARO of 4 is double twice: ${m(a)} → ${m(a * 2)} → ${m(a * 4)}`;
    case 6: return `an ARO of 6 is double plus one more, doubled again: ${m(a * 2)} + ${m(a)} = ${m(a * 3)} → ${m(a * 6)}`;
    default: return aro < 1 ? divideSteps(a, Math.round(1 / aro), `an ARO of ${aro}`) : `${m(a)} × ${aro} = ${m(a * aro)}`;
  }
}

/** 8,760 hours divided by the number of failures (3 to 6), without a calculator. */
function yearSteps(n: number): string {
  switch (n) {
    case 3: return '8,760 ÷ 3 is 8,700 ÷ 3 = 2,900 plus 60 ÷ 3 = 20, so 2,920';
    case 4: return '8,760 ÷ 4 is halving twice: 4,380 → 2,190';
    case 5: return '8,760 ÷ 5 is doubling and dropping a zero: 17,520 → 1,752';
    case 6: return '8,760 ÷ 6 is halving (4,380), then ÷ 3: 4,200 ÷ 3 = 1,400 plus 180 ÷ 3 = 60, so 1,460';
    default: return `8,760 ÷ ${n} = ${whole(8760 / n)}`;
  }
}
const no = (text: string, why: string): ExamOption => ({ text, why });

const SLE: RiskFact = {
  id: 'sle',
  label: 'Single loss expectancy (SLE)',
  takeaway: 'SLE = AV × EF: the loss from one event. ALE = SLE × ARO: the loss per year.',
  build(r) {
    const a = asset(r);
    const f = r.pick([{ aro: 2, text: 'Twice a year' }, { aro: 3, text: 'Three times a year' }, { aro: 0.5, text: 'Once every 2 years' }, { aro: 0.25, text: 'Once every 4 years' }]);
    return {
      scenario: `Fernco's risk register entry for its ${a.asset}: if ${a.event}, part of its value is lost.`,
      rows: [['Asset', cap(a.asset)], ['Asset value (AV)', money(a.av)], ['Exposure factor (EF)', `${a.ef}%`], ['How often', f.text]],
      stem: 'What is the single loss expectancy (SLE)?',
      options: [
        ok(money(a.sle), `SLE = AV × EF = ${money(a.av)} × ${a.ef}% = ${money(a.sle)}: the loss from one event. By hand: ${percentSteps(a.av, a.ef)}.`),
        no(money(a.av), `That is the whole asset value; one event destroys only ${a.ef}% of it.`),
        no(money(a.av - a.sle), `That is what survives one event (${100 - a.ef}% of the value), not what is lost.`),
        no(money(a.sle * f.aro), 'That multiplies by how often it happens, which gives the ALE, the loss per year, not per event.'),
      ],
    };
  },
};

const ALE: RiskFact = {
  id: 'ale',
  label: 'Annualized loss expectancy (ALE)',
  takeaway: 'ALE = SLE × ARO, and SLE = AV × EF.',
  build(r) {
    const a = asset(r);
    const f = r.pick([{ aro: 2, text: 'Twice a year' }, { aro: 3, text: 'Three times a year' }, { aro: 4, text: 'Four times a year' }, { aro: 6, text: 'Every two months' }]);
    const ale = a.sle * f.aro;
    return {
      scenario: `Fernco's risk register entry for its ${a.asset}: if ${a.event}, part of its value is lost.`,
      rows: [['Asset', cap(a.asset)], ['Asset value (AV)', money(a.av)], ['Exposure factor (EF)', `${a.ef}%`], ['How often', f.text]],
      stem: 'What is the annualized loss expectancy (ALE)?',
      options: [
        ok(money(ale), `SLE = ${money(a.av)} × ${a.ef}% = ${money(a.sle)}, and ALE = SLE × ARO = ${money(a.sle)} × ${f.aro} = ${money(ale)}. By hand: ${percentSteps(a.av, a.ef)} for the SLE; then ${rateSteps(a.sle, f.aro)}.`),
        no(money(a.sle), `That is the SLE, the loss from one event; it happens ${f.aro} times a year, so multiply by the ARO.`),
        no(money(a.av * f.aro), 'That multiplies the whole asset value by the ARO and skips the exposure factor.'),
        no(money(a.sle / f.aro), `That divides by the ARO; ${f.aro} events a year means multiplying the SLE by ${f.aro}.`),
      ],
    };
  },
};

const ARO: RiskFact = {
  id: 'aro',
  label: 'ALE for "once every N years"',
  takeaway: 'Once every N years is an ARO of 1/N: ALE = SLE ÷ N, never SLE × N.',
  build(r) {
    const a = asset(r);
    const n = r.pick([2, 4, 5, 10, 20, 25]);
    const aro = 1 / n;
    const ale = a.sle / n;
    return {
      scenario: `Fernco's risk register entry for its ${a.asset}: if ${a.event}, part of its value is lost.`,
      rows: [['Asset', cap(a.asset)], ['Asset value (AV)', money(a.av)], ['Exposure factor (EF)', `${a.ef}%`], ['How often', `Once every ${n} years`]],
      stem: 'What is the annualized loss expectancy (ALE)?',
      options: [
        ok(money(ale), `Once every ${n} years is an ARO of ${aro}, so ALE = ${money(a.sle)} × ${aro} = ${money(ale)} a year. By hand: ${percentSteps(a.av, a.ef)} for the SLE; then ${divideSteps(a.sle, n, `once every ${n} years`)}.`),
        no(money(a.sle * n), `That multiplies by ${n}; once every ${n} years is an ARO of ${aro}, a fraction, not ${n}.`),
        no(money(a.sle), `That is the SLE, the loss from one event; spread over ${n} years, each year carries only part of it.`),
        no(money(a.av / n), `That divides the whole asset value by ${n} and skips the exposure factor.`),
      ],
    };
  },
};

const CONTROL: RiskFact = {
  id: 'control',
  label: 'Is a control worth it?',
  takeaway: 'A control is worth ALE before − ALE after − its yearly cost; buy it only if that is positive. Some risk always remains.',
  build(r) {
    const a = asset(r);
    const [before, after] = r.pick([[2, 0.5], [1, 0.25], [1, 0.2], [0.5, 0.1], [4, 1], [2, 0.25]]);
    const aleBefore = a.sle * before, aleAfter = a.sle * after;
    const drop = aleBefore - aleAfter;
    let cost = Math.max(1000, Math.round((drop * r.pick([0.4, 0.6, 0.8, 1.25, 1.5])) / 1000) * 1000);
    if (cost === drop) cost += 1000;
    const net = drop - cost;
    const cheaper = cost < aleBefore;
    return {
      scenario: `Fernco's ${a.asset} is at risk if ${a.event}. A proposed control would make that less likely.`,
      rows: [
        ['Asset value (AV)', money(a.av)], ['Exposure factor (EF)', `${a.ef}%`], ['ARO today', String(before)],
        ['ARO with the control', String(after)], ['Control cost per year', money(cost)],
      ],
      stem: 'Should Fernco buy the control?',
      options: [
        ok(net > 0 ? `Yes: it saves ${money(net)} a year more than it costs` : `No: it costs ${money(-net)} a year more than it saves`,
          `SLE = ${money(a.sle)}. The ALE drops from ${money(aleBefore)} to ${money(aleAfter)}, ${money(drop)} a year, against a cost of ${money(cost)} a year. By hand: ${percentSteps(a.av, a.ef)} for the SLE; today ${rateSteps(a.sle, before)}; with the control ${rateSteps(a.sle, after)}.`),
        no(`Yes: it cuts the yearly loss by ${money(drop)}`, `That leaves out the control's own cost; the drop has to be bigger than the ${money(cost)} a year it costs.`),
        no(`${cheaper ? 'Yes' : 'No'}: it costs ${cheaper ? 'less' : 'more'} than the ${money(aleBefore)} ALE`, `Compare the cost with how far the ALE drops, not the whole ALE: the risk stays, at an ARO of ${after}.`),
        no(`No: ${money(aleAfter)} a year is still lost with it`, 'Some risk always remains (residual risk); a control is worth buying when it saves more than it costs.'),
      ],
    };
  },
};

const RPO: RiskFact = {
  id: 'rpo',
  label: 'Recovery point objective (RPO)',
  takeaway: 'The RPO caps how much data may be lost, so backups must run at least that often. Restore time is the RTO; how long backups are kept is retention.',
  build(r) {
    const hours = [1, 2, 4, 6, 8, 12, 24];
    const every = r.pick(hours);
    const rpo = r.pick(hours.filter(h => h !== every));
    const meets = every <= rpo;
    // When the schedule misses the RPO, last night's loss is drawn inside it where it can be, so the lucky night is a trap.
    const lost = r.int(5, Math.max(5, (meets ? every * 60 : Math.min(every * 60, rpo * 60)) - 5));
    const restore = r.int(2, 16) * 30;
    const keep = r.pick([7, 14, 30, 90]);
    const within = (min: number) => min <= rpo * 60;
    return {
      scenario: 'Fernco checks its order database against the business impact analysis after last night\'s failure.',
      rows: [['Backups', `Every ${every} h, kept ${keep} days`], ['RPO', `${rpo} h`], ['Restore takes', duration(restore)], ['Last night\'s failure', `${duration(lost)} after a backup`]],
      stem: 'Does the backup schedule meet the RPO, and why?',
      options: [
        meets
          ? ok(`Yes: at most ${every} h of data can be lost, within the ${rpo} h RPO`, `The RPO is the most data you may lose; with a backup every ${every} h the worst case is ${every} h, inside ${rpo} h.`)
          : ok(`No: up to ${every} h of data could be lost, more than the ${rpo} h RPO`, `A failure just before the next backup loses ${every} h of data, and the RPO allows only ${rpo} h.`),
        no(`${within(lost) ? 'Yes' : 'No'}: last night's failure lost ${duration(lost)} of data`, `One failure's loss depends on luck; the RPO is judged on the worst case, ${every} h between backups.`),
        no(`${within(restore) ? 'Yes' : 'No'}: a restore takes ${duration(restore)}`, 'Restore time is measured against the RTO; the RPO is about how much data is lost.'),
        no(`Yes: backups are kept for ${keep} days, far longer than the RPO`, 'How long backups are kept is retention; the RPO is about the gap between the last backup and a failure.'),
      ],
    };
  },
};

const RTO: RiskFact = {
  id: 'rto',
  label: 'Recovery time objective (RTO)',
  takeaway: 'The RTO is the time until the service is back, counting every step; the RPO is how much data may be lost.',
  build(r) {
    const ready = r.int(1, 6) * 15, restore = r.int(2, 12) * 30, test = r.int(1, 4) * 15;
    const total = ready + restore + test;
    const rto = r.pick([2, 3, 4, 6, 8]);
    const every = r.pick([1, 4, 12, 24]);
    const met = (min: number) => (min <= rto * 60 ? 'Met' : 'Missed');
    return {
      scenario: 'Fernco\'s payroll server has failed, and the team times its recovery plan against the business impact analysis.',
      rows: [['Get a replacement server ready', duration(ready)], ['Restore from backup', duration(restore)], ['Test before reopening', duration(test)], ['RTO', `${rto} h`], ['Backups run', `Every ${every} h`]],
      stem: 'Will the recovery meet the RTO, and why?',
      options: [
        ok(`${met(total)}: the service is back after ${duration(total)}`, `Every step counts: ${duration(ready)} + ${duration(restore)} + ${duration(test)} = ${duration(total)}, against a ${rto} h RTO. By hand: count in minutes, ${ready} + ${restore} + ${test} = ${total} min, and the RTO is ${rto * 60} min.`),
        no(`${met(restore)}: the restore itself takes ${duration(restore)}`, 'The RTO runs until the service is back in use, so getting the server ready and testing count too.'),
        no(`${met(every * 60)}: backups run every ${every} h`, 'How often backups run decides how much data is lost, which is the RPO, not the RTO.'),
        no(`${met(total) === 'Met' ? 'Missed' : 'Met'}: the service is back after ${duration(total)}`, `${duration(total)} is ${total <= rto * 60 ? 'inside' : 'longer than'} the ${rto} h RTO, so the verdict is the other way round.`),
      ],
    };
  },
};

const SYSTEMS = ['order database', 'VPN concentrator', 'warehouse Wi-Fi controller', 'badge system', 'payroll server'];

/** A year of failures: how many, how long each repair took, and the two averages they give. */
function failures(r: Rand) {
  const n = r.int(3, 6);
  const mttr = r.pick([2, 3, 4, 5, 6, 8]);
  let repairs: number[];
  do {
    repairs = Array.from({ length: n - 1 }, () => r.int(1, 2 * mttr - 1));
    repairs.push(n * mttr - repairs.reduce((s, h) => s + h, 0));
  } while (repairs[n - 1] < 1);
  const total = n * mttr;
  // 8,760 divides by 3, 4, 5 and 6, so the running time does too.
  return { system: r.pick(SYSTEMS), n, mttr, repairs, total, uptime: 8760 - total, mtbf: (8760 - total) / n };
}

const failureRows = (f: ReturnType<typeof failures>) => [
  ['System', cap(f.system)], ['Hours in the year', '8,760'], ['Failures', String(f.n)], ['Repair times', f.repairs.map(h => `${h} h`).join(', ')],
];

const MTTR: RiskFact = {
  id: 'mttr',
  label: 'Mean time to repair (MTTR)',
  takeaway: 'MTTR = total repair time ÷ failures; MTBF = running time ÷ failures.',
  build(r) {
    const f = failures(r);
    return {
      scenario: `Fernco's ${f.system} failed ${f.n} times last year.`,
      rows: failureRows(f),
      stem: `What is the ${f.system}'s MTTR?`,
      options: [
        ok(`${f.mttr} h`, `MTTR = total repair time ÷ failures = ${f.total} h ÷ ${f.n} = ${f.mttr} h. By hand: add the repairs, ${f.repairs.join(' + ')} = ${f.total}, then check ${f.n} × ${f.mttr} = ${f.total}.`),
        no(`${f.total} h`, 'That is the total repair time for the year; MTTR is the average for each failure.'),
        no(`${whole(f.mtbf)} h`, 'That is the MTBF, the average running time between failures, not the time to repair one.'),
        no(`${whole(8760 / f.n)} h`, 'That divides the whole year by the failures; it is neither repair time nor running time.'),
      ],
    };
  },
};

const MTBF: RiskFact = {
  id: 'mtbf',
  label: 'Mean time between failures (MTBF)',
  takeaway: 'MTBF = running time ÷ failures; MTTR = total repair time ÷ failures.',
  build(r) {
    const f = failures(r);
    return {
      scenario: `Fernco's ${f.system} failed ${f.n} times last year.`,
      rows: failureRows(f),
      stem: `What is the ${f.system}'s MTBF?`,
      options: [
        ok(`${whole(f.mtbf)} h`, `MTBF = running time ÷ failures = (8,760 − ${f.total}) h ÷ ${f.n} = ${whole(f.mtbf)} h. By hand: that is the same as 8,760 ÷ ${f.n} minus the ${f.mttr} h MTTR. ${yearSteps(f.n)}, and ${whole(8760 / f.n)} − ${f.mttr} = ${whole(f.mtbf)}.`),
        no(`${whole(8760 / f.n)} h`, `That counts the ${f.total} h spent broken as running time; take the repairs out first.`),
        no(`${f.mttr} h`, 'That is the MTTR, the average repair time, not the running time between failures.'),
        no(`${whole(f.uptime)} h`, `That is the total running time for the year; divide it by the ${f.n} failures.`),
      ],
    };
  },
};

const RISKS = ['Laptop theft', 'Phishing that leads to a breach', 'Server room flood', 'Supplier outage', 'Insider data leak', 'Ransomware outbreak', 'Long power cut', 'Website defacement'];

const MATRIX: RiskFact = {
  id: 'matrix',
  label: 'Likelihood × impact',
  takeaway: 'Risk score = likelihood × impact: rank by the product, not by either number alone.',
  build(r) {
    let items: { name: string; l: number; i: number; s: number }[];
    const unique = (key: 'l' | 'i' | 's') => {
      const top = Math.max(...items.map(x => x[key]));
      return items.filter(x => x[key] === top).length === 1 ? items.find(x => x[key] === top)! : null;
    };
    for (;;) {
      items = r.some(RISKS, 4).map(name => { const l = r.int(1, 5), i = r.int(1, 5); return { name, l, i, s: l * i }; });
      const best = unique('s'), likeliest = unique('l'), worst = unique('i');
      if (best && likeliest && worst && likeliest !== best && worst !== best) break;
    }
    const best = unique('s')!, likeliest = unique('l')!, worst = unique('i')!;
    return {
      scenario: 'Fernco scores its top risks from 1 to 5 for likelihood and for impact.',
      columns: ['Risk', 'Likelihood', 'Impact'],
      rows: items.map(x => [x.name, String(x.l), String(x.i)]),
      stem: 'Using likelihood × impact, which risk should Fernco treat first?',
      options: items.map(x => x === best
        ? ok(x.name, `Scores ${x.l} × ${x.i} = ${x.s}, the highest of the four, so it comes first.`)
        : no(x.name, `Scores ${x.l} × ${x.i} = ${x.s}, below ${best.name}'s ${best.s}${x === likeliest ? ': it is the likeliest, but its impact keeps the score lower' : x === worst ? ': its impact is the worst, but its likelihood keeps the score lower' : ''}.`)),
    };
  },
};

export const RISK_FACTS: RiskFact[] = [SLE, ALE, ARO, CONTROL, RPO, RTO, MTTR, MTBF, MATRIX];

/**
 * The question for a fact and seed. Numbers that happen to give two options the same text are drawn again from the
 * same seed, so the rebuild still matches.
 */
export function buildRiskQuestion(fact: RiskFact, seed: number): ChoiceQuestion {
  const r = new Rand(seed);
  let built = fact.build(r);
  for (let tries = 0; new Set(built.options.map(o => o.text)).size < built.options.length && tries < 50; tries++) built = fact.build(r);
  return {
    id: `gen-risk-${fact.id}-${seed}`, kind: 'single', domain: 5, objective: '5.2',
    scenario: built.scenario,
    stem: built.stem,
    blocks: [{ kind: 'table', title: fact.id === 'matrix' ? 'Risk scores' : 'The figures', ...(built.columns ? { columns: built.columns } : {}), rows: built.rows }],
    options: built.options,
    takeaway: fact.takeaway,
  };
}
