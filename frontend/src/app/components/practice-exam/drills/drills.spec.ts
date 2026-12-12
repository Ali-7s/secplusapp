import { ChoiceQuestion, ExhibitTable, LogQuestion } from '../../../models/exam.model';
import { PORTS } from '../../reference/reference-data';
import { portNumbers } from '../../ports/firewall-scenarios';
import { DRILL_FACTS, DRILL_SLUG, drillCardKey, drillFamilyOf, savedDrillCounts } from '../../../utils/drill-cards';
import { GradedQuestion, gradeQuestion } from '../../../utils/exam-engine';
import { buildPlan } from '../../../utils/plan';
import { SrsCard, schedule } from '../../../utils/srs';
import { DrillMemory, buildDrill, drillRating, isDrillState, nextFact, optionOrder, rateFact } from './drills';
import { LOG_FACTS, buildLogQuestion } from './log-drills';
import { RISK_FACTS, buildRiskQuestion } from './risk-drills';

const SEEDS = Array.from({ length: 150 }, (_, i) => i * 7919 + 13);
const words = (text: string) => text.trim().split(/\s+/).length;
const NOW = new Date(2026, 11, 12, 12).getTime();
const MIN = 60_000;

describe('generated log questions', () => {
  it('cover exactly the facts the drills schedule, in the same order', () => {
    expect(LOG_FACTS.map(f => f.id)).toEqual(DRILL_FACTS.logs);
    expect(RISK_FACTS.map(f => f.id)).toEqual(DRILL_FACTS.risk);
  });

  it('meet the log PBQ rules for every seed', () => {
    const problems: string[] = [];
    for (const fact of LOG_FACTS) for (const seed of SEEDS) {
      const q = buildLogQuestion(fact, seed);
      const at = `${fact.id}/${seed}`;
      const bad = q.lines.filter(l => l.malicious).length;
      if (q.lines.length < 6 || bad < 2 || q.lines.length - bad < 2) problems.push(`${at}: needs 6+ lines, 2+ malicious, 2+ normal`);
      if (new Set(q.lines.map(l => l.text)).size !== q.lines.length) problems.push(`${at}: repeated line`);
      q.lines.forEach((l, i) => { if (words(l.why) < 8) problems.push(`${at}: line ${i + 1} why`); });
      if (q.attacks.length < 4 || q.attacks.filter(a => a.correct).length !== 1) problems.push(`${at}: needs 4+ attacks, one correct`);
      if (new Set(q.attacks.map(a => a.text)).size !== q.attacks.length) problems.push(`${at}: repeated attack`);
      q.attacks.forEach(a => { if (words(a.why) < 8) problems.push(`${at}: ${a.text} why`); });
      if (words(q.takeaway) < 8 || !q.scenario || !q.source) problems.push(`${at}: takeaway, scenario or source`);
    }
    expect(problems).toEqual([]);
  });

  it('keep every line in time order', () => {
    const clockOf = (text: string) => text.match(/\b(\d{2}:\d{2}:\d{2})\b/)?.[1] ?? '';
    for (const fact of LOG_FACTS) for (const seed of SEEDS) {
      const times = buildLogQuestion(fact, seed).lines.map(l => clockOf(l.text));
      expect(times.every(t => t)).withContext(`${fact.id}/${seed} has a line with no time`).toBeTrue();
      expect(times).withContext(`${fact.id}/${seed}`).toEqual([...times].sort());
    }
  });

  it('use only documentation and private addresses, .example names and ports the trainer teaches', () => {
    const taught = new Set(PORTS.flatMap(e => portNumbers(e.port)));
    const problems: string[] = [];
    for (const fact of LOG_FACTS) for (const seed of SEEDS) {
      for (const l of buildLogQuestion(fact, seed).lines) {
        for (const ip of l.text.match(/\b\d{1,3}(?:\.\d{1,3}){3}\b/g) ?? []) {
          if (!/^(10\.|192\.0\.2\.|198\.51\.100\.|203\.0\.113\.)/.test(ip)) problems.push(`${fact.id}: ${ip}`);
        }
        // Anything that ends like a real domain must be a reserved .example name (account names such as a.khan do not).
        for (const host of l.text.match(/\b[a-z0-9.-]+\.(?:com|net|org|io|co|uk|de|info|biz|ru|cn|xyz|top|example)\b/gi) ?? []) {
          if (!/(^|\.)example(\.(com|net|org))?$/.test(host)) problems.push(`${fact.id}: ${host}`);
        }
        for (const m of l.text.matchAll(/dst=[\d.]+:(\d+)/g)) if (!taught.has(Number(m[1]))) problems.push(`${fact.id}: port ${m[1]}`);
      }
    }
    expect(problems).toEqual([]);
  });

  it('carry attack text only in SQL injection\'s own lines, and only its textbook indicators', () => {
    const attackText = /['"<>;`|]|\.\.\/|\.\.\\|--|%2e|union\s|select\s|script|\$\(/i;
    for (const fact of LOG_FACTS) for (const seed of SEEDS) {
      for (const l of buildLogQuestion(fact, seed).lines) {
        const sqli = fact.id === 'sqli' && !!l.malicious;
        expect(attackText.test(l.text)).withContext(`${fact.id}: ${l.text}`).toBe(sqli);
        // Even there: a stray quote, ORDER BY, OR 1=1 or UNION SELECT, never script, traversal or shell text.
        if (sqli) expect(/[<>;`|"]|\.\.\/|script|\$\(/i.test(l.text)).withContext(l.text).toBeFalse();
      }
    }
  });

  it('rebuild the same question from the same seed, and a different one from another', () => {
    for (const fact of LOG_FACTS) {
      expect(buildLogQuestion(fact, 42)).toEqual(buildLogQuestion(fact, 42));
      expect(buildLogQuestion(fact, 42).lines).not.toEqual(buildLogQuestion(fact, 43).lines);
    }
  });

  it('grade the attack lines and the attack type like a practice exam log PBQ', () => {
    const q = buildLogQuestion(LOG_FACTS[0], 5);
    const bad = q.lines.flatMap((l, i) => (l.malicious ? [i] : []));
    const right = q.attacks.findIndex(a => a.correct);
    expect(gradeQuestion(q, { lines: bad, choices: [right] }).correct).toBeTrue();
    expect(gradeQuestion(q, { lines: bad, choices: [right === 0 ? 1 : 0] }).correct).toBeFalse();
  });
});

describe('generated risk maths questions', () => {
  const table = (q: ChoiceQuestion) => (q.blocks![0] as ExhibitTable);
  const value = (q: ChoiceQuestion, label: string) => table(q).rows.find(r => r[0] === label)?.[1] ?? '';
  const num = (text: string) => Number(text.replace(/[$,%h ]/g, ''));
  const right = (q: ChoiceQuestion) => q.options.find(o => o.correct)!.text;
  const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
  const freq = (text: string) => {
    const every = text.match(/^Once every (\d+) years$/);
    if (every) return 1 / Number(every[1]);
    return ({ 'Twice a year': 2, 'Three times a year': 3, 'Four times a year': 4, 'Every two months': 6 } as Record<string, number>)[text];
  };
  const minutes = (text: string) => {
    const h = Number(text.match(/(\d+) h/)?.[1] ?? 0), m = Number(text.match(/(\d+) min/)?.[1] ?? 0);
    return h * 60 + m;
  };

  it('offer four different answers, one right, each with a reason, for every seed', () => {
    const problems: string[] = [];
    for (const fact of RISK_FACTS) for (const seed of SEEDS) {
      const q = buildRiskQuestion(fact, seed);
      const at = `${fact.id}/${seed}`;
      if (q.options.length !== 4 || q.options.filter(o => o.correct).length !== 1) problems.push(`${at}: four options, one right`);
      if (new Set(q.options.map(o => o.text)).size !== 4) problems.push(`${at}: repeated option ${q.options.map(o => o.text).join(' | ')}`);
      q.options.forEach(o => { if (words(o.why) < 8) problems.push(`${at}: ${o.text} why`); });
      const all = JSON.stringify(q);
      if (/NaN|undefined|Infinity|\$-|-\$/.test(all)) problems.push(`${at}: bad number in ${all}`);
    }
    expect(problems).toEqual([]);
  });

  it('mark the answer the formula gives as right', () => {
    for (const seed of SEEDS) {
      const by = (id: string) => buildRiskQuestion(RISK_FACTS.find(f => f.id === id)!, seed);
      let q = by('sle');
      const sle = (x: ChoiceQuestion) => num(value(x, 'Asset value (AV)')) * num(value(x, 'Exposure factor (EF)')) / 100;
      expect(right(q)).toBe(money(sle(q)));
      q = by('ale');
      expect(right(q)).toBe(money(sle(q) * freq(value(q, 'How often'))));
      q = by('aro');
      expect(right(q)).toBe(money(sle(q) * freq(value(q, 'How often'))));
      q = by('control');
      const s = sle(q), drop = s * (num(value(q, 'ARO today')) - num(value(q, 'ARO with the control')));
      expect(right(q).startsWith(drop - num(value(q, 'Control cost per year')) > 0 ? 'Yes' : 'No')).withContext(`control/${seed}`).toBeTrue();
      q = by('rpo');
      const every = Number(value(q, 'Backups').match(/Every (\d+) h/)![1]);
      expect(right(q).startsWith(every <= num(value(q, 'RPO')) ? 'Yes' : 'No')).withContext(`rpo/${seed}`).toBeTrue();
      q = by('rto');
      const total = ['Get a replacement server ready', 'Restore from backup', 'Test before reopening'].reduce((t, k) => t + minutes(value(q, k)), 0);
      expect(right(q).startsWith(total <= num(value(q, 'RTO')) * 60 ? 'Met' : 'Missed')).withContext(`rto/${seed}`).toBeTrue();
      for (const id of ['mttr', 'mtbf']) {
        q = by(id);
        const repairs = value(q, 'Repair times').split(', ').map(num);
        const n = num(value(q, 'Failures')), sum = repairs.reduce((a, b) => a + b, 0);
        expect(repairs.length).toBe(n);
        expect(right(q)).toBe(`${(id === 'mttr' ? sum / n : (8760 - sum) / n).toLocaleString('en-US')} h`);
      }
      q = by('matrix');
      const scores = table(q).rows.map(r => ({ name: r[0], s: Number(r[1]) * Number(r[2]) }));
      const top = Math.max(...scores.map(x => x.s));
      expect(scores.filter(x => x.s === top).map(x => x.name)).toEqual([right(q)]);
    }
  });

  it('rebuild the same question from the same seed', () => {
    for (const fact of RISK_FACTS) expect(buildRiskQuestion(fact, 99)).toEqual(buildRiskQuestion(fact, 99));
  });
});

describe('drill scheduling', () => {
  const card = (over: Partial<SrsCard>): SrsCard => ({ ...schedule(undefined, 'good', NOW - 60 * MIN), ...over });

  it('asks new facts in teaching order, skipping the one just asked', () => {
    expect(nextFact('logs', {}, NOW)).toBe('spray');
    expect(nextFact('logs', {}, NOW, 'spray')).toBe('brute');
  });

  it('asks due learning facts first, then the due review likeliest forgotten, then new ones, then the soonest due', () => {
    const m: DrillMemory = {
      spray: card({ state: 'review', due: NOW - DAY(1), stability: 10, last: NOW - DAY(12) }),
      brute: card({ state: 'review', due: NOW - DAY(1), stability: 2, last: NOW - DAY(12) }),
      portscan: card({ state: 'learning', due: NOW - MIN }),
    };
    expect(nextFact('logs', m, NOW)).toBe('portscan');
    expect(nextFact('logs', m, NOW, 'portscan')).toBe('brute');
    const later: DrillMemory = Object.fromEntries(DRILL_FACTS.risk.map((f, i) => [f, card({ state: 'review', due: NOW + (i + 1) * DAY(1) })]));
    later['rto'] = card({ state: 'review', due: NOW + 5 * MIN });
    expect(nextFact('risk', later, NOW)).toBe('rto');
  });

  it('rates full marks Good, a right attack with some lines Hard, and misses and guesses Again', () => {
    const q = buildLogQuestion(LOG_FACTS[1], 3);
    const g = (over: Partial<GradedQuestion>): GradedQuestion => ({ id: q.id, earned: 0, max: 3, correct: false, answered: true, parts: [], ...over });
    expect(drillRating(q, g({ correct: true, earned: 3 }), false)).toBe('good');
    expect(drillRating(q, g({ correct: true, earned: 3 }), true)).toBe('again');
    expect(drillRating(q, g({ earned: 2, parts: [{ label: '', given: '', expected: '', ok: true, why: '' }] }), false)).toBe('hard');
    expect(drillRating(q, g({ earned: 1.5, parts: [{ label: '', given: '', expected: '', ok: false, why: '' }] }), false)).toBe('again');
  });

  it('only counts a right answer on a fact that is not due yet, but a miss always reschedules', () => {
    const waiting = card({ state: 'review', due: NOW + DAY(3), right: 4 });
    expect(rateFact(waiting, 'good', NOW)).toEqual({ ...waiting, right: 5, at: NOW });
    expect(rateFact(waiting, 'again', NOW).due).toBeLessThan(NOW + 30 * MIN);
    expect(rateFact(undefined, 'good', NOW).due).toBeGreaterThan(NOW);
  });

  it('keeps a saved question only while its fact exists, and keeps its option order across rebuilds', () => {
    expect(isDrillState({ fact: 'spray', seed: 4 }, 'logs')).toBeTrue();
    expect(isDrillState({ fact: 'spray', seed: 4 }, 'risk')).toBeFalse();
    expect(isDrillState({ fact: 'gone', seed: 4 }, 'logs')).toBeFalse();
    const q = buildDrill('risk', 'ale', 8)!;
    expect(optionOrder(q, 8)).toEqual(optionOrder(buildDrill('risk', 'ale', 8)!, 8));
    expect([...optionOrder(q, 8)].sort()).toEqual([0, 1, 2, 3]);
  });

  it('counts due and started facts from the saved work, and Today lists the due ones with the reviews', () => {
    const due = card({ state: 'review', due: NOW - MIN }), later = card({ state: 'review', due: NOW + DAY(2) });
    const work = {
      [drillCardKey('logs', 'spray')]: { v: due }, [drillCardKey('logs', 'brute')]: { v: later },
      [drillCardKey('risk', 'sle')]: { v: due }, 'cur:logs': { v: { fact: 'spray', seed: 1 } }, 'gen:logs:gone': { v: due },
    };
    expect(drillFamilyOf('gen:risk:sle')).toBe('risk');
    expect(drillFamilyOf('cur:logs')).toBeNull();
    const counts = savedDrillCounts(work, NOW);
    expect(counts.logs).toEqual({ due: 1, started: 2, total: DRILL_FACTS.logs.length });
    expect(counts.risk).toEqual({ due: 1, started: 1, total: DRILL_FACTS.risk.length });
    expect(DRILL_SLUG).toBe('exam-drills');

    const base = { now: NOW, decks: [], newPerDay: 20, exams: [], weakObjectives: [], untestedObjectives: [], weakSpotsReady: false, lessonsDone: 0, days: {} };
    const plan = buildPlan({ ...base, rulesDue: 2, drillsDue: { logs: 3, risk: 1 } }, 0, 28).tasks[0];
    expect(plan.title).toBe('Review 2 due firewall rules and 4 drill questions');
    expect(plan.links.slice(1)).toEqual([{ label: 'Log analysis (3)', path: '/exam/drills/logs' }, { label: 'Risk maths (1)', path: '/exam/drills/risk' }]);
    expect(buildPlan({ ...base, drillsDue: { risk: 1 } }, 0, 28).tasks[0].title).toBe('Review 1 due drill question');
  });
});

function DAY(n: number) { return n * 24 * 60 * MIN; }

// Typed only so the spec fails to compile if the generators stop returning these shapes.
export type _Shapes = [LogQuestion, ChoiceQuestion];
