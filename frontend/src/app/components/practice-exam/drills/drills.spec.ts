import { ChoiceQuestion, ExhibitTable, LogQuestion, NO_ATTACK } from '../../../models/exam.model';
import { PORTS } from '../../reference/reference-data';
import { portNumbers } from '../../ports/firewall-scenarios';
import { DRILL_FACTS, DRILL_SLUG, drillCardKey, drillFamilyOf, generatedObjective, generatedRecordId, parseGeneratedId, savedDrillCounts } from '../../../utils/drill-cards';
import { ExamItem, GradedQuestion, gradeQuestion, isAnswered } from '../../../utils/exam-engine';
import { ExamQuestion } from '../../../models/exam.model';
import { objectiveScores } from '../../../utils/progress';
import { Vector, cvssScore, severity, vectorString } from '../../networking/blocks/cvss';
import { CVSS_FACTS, buildCvssQuestion } from './cvss-drills';
import { SUBNET_FACTS, TypedQuestion, buildSubnetQuestion, gradeTyped, normalize } from './subnet-drills';
import { analyse, formatIpv4, parseIpv4 } from '../../networking/blocks/cidr';
import { buildPlan } from '../../../utils/plan';
import { SrsCard, schedule } from '../../../utils/srs';
import { DrillMemory, GENERATED_SHARE, MAX_GENERATED, buildDrill, buildTypedDrill, drillRating, generatedQuestion, isDrillState, mixGenerated, nextFact, optionOrder, rateFact } from './drills';
import { ATTACK_CHOICES, LOG_FACTS, SIGNS, buildLogQuestion, signWhy } from './log-drills';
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
      // A clean log has nothing malicious in it; every other log needs both kinds of line.
      const clean = fact.answer.text === NO_ATTACK;
      if (clean ? q.lines.length < 6 || bad : q.lines.length < 6 || bad < 2 || q.lines.length - bad < 2) problems.push(`${at}: needs 6+ lines, 2+ malicious, 2+ normal (none malicious when clean)`);
      const none = q.attacks.filter(a => a.text === NO_ATTACK);
      if (none.length !== 1 || !!none[0].correct !== clean) problems.push(`${at}: No attack detected must be offered once, and right only on a clean log`);
      if (q.attacks.length !== ATTACK_CHOICES) problems.push(`${at}: ${ATTACK_CHOICES} choices, clean or not, so the count gives nothing away`);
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
    // The first time on the line, on a 24-hour clock (a Windows event's 01:27:27 PM is 13:27:27).
    const clockOf = (text: string) => {
      const m = text.match(/\b(\d{2}):(\d{2}:\d{2})\b(?: (AM|PM))?/);
      if (!m) return '';
      const h = m[3] ? (Number(m[1]) % 12) + (m[3] === 'PM' ? 12 : 0) : Number(m[1]);
      return `${String(h).padStart(2, '0')}:${m[2]}`;
    };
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
        for (const m of l.text.matchAll(/dstport=(\d+)/g)) if (!taught.has(Number(m[1]))) problems.push(`${fact.id}: port ${m[1]}`);
      }
    }
    expect(problems).toEqual([]);
  });

  it('carry attack text only in SQL injection\'s own lines, and only its textbook indicators', () => {
    // Quoted field values (Message="...", action="deny") and the quotes round a web request are the formats' own.
    const own = (text: string) => text.replace(/\w+="[^"]*"/g, '').replace(/"/g, '');
    const attackText = /'|<|>|;|`|\.\.\/|\.\.\\|--|%2e|%27|union[\s+]|select[\s+]|script|\$\(/i;
    for (const fact of LOG_FACTS) for (const seed of SEEDS) {
      for (const l of buildLogQuestion(fact, seed).lines) {
        const sqli = fact.id === 'sqli' && !!l.malicious;
        expect(attackText.test(own(l.text))).withContext(`${fact.id}: ${l.text}`).toBe(sqli);
        // Even there: a stray quote, ORDER BY, OR 1=1 or UNION SELECT, never script, traversal or shell text.
        if (sqli) expect(/[<>;`|]|\.\.\/|script|\$\(/i.test(own(l.text))).withContext(l.text).toBeFalse();
      }
    }
  });

  it('rebuild the same question from the same seed, and a different one from another', () => {
    for (const fact of LOG_FACTS) {
      expect(buildLogQuestion(fact, 42)).toEqual(buildLogQuestion(fact, 42));
      expect(buildLogQuestion(fact, 42).lines).not.toEqual(buildLogQuestion(fact, 43).lines);
    }
  });

  it('include clean logs that look like an attack, one for each of four look-alikes', () => {
    const clean = LOG_FACTS.filter(f => f.answer.text === NO_ATTACK).map(f => f.id);
    expect(clean).toEqual(['vulnscan', 'forgotpass', 'backup', 'updates']);
    for (const f of LOG_FACTS.filter(x => clean.includes(x.id))) {
      expect(f.others.length).withContext(f.id).toBe(5);
      expect(f.others.some(o => LOG_FACTS.some(a => a.answer.text === o.text))).withContext(`${f.id} offers its look-alike`).toBeTrue();
    }
  });

  it('fill every log to eight attack types from other kinds of log, never one it names or avoids', () => {
    // Every attack a log can be is in the shared list, so web attacks turn up under network logs and the other way round.
    for (const f of LOG_FACTS) if (f.answer.text !== NO_ATTACK) expect(SIGNS[f.answer.text]).withContext(f.id).toBeTruthy();
    for (const f of LOG_FACTS) for (const t of f.avoid ?? []) expect(SIGNS[t]).withContext(`${f.id} avoids ${t}`).toBeTruthy();
    const seen = new Set<string>();
    for (const fact of LOG_FACTS) for (const seed of SEEDS) {
      const q = buildLogQuestion(fact, seed);
      const own = new Set([fact.answer.text, ...fact.others.map(o => o.text)]);
      const extra = q.attacks.filter(a => !own.has(a.text) && a.text !== NO_ATTACK);
      expect(extra.length).withContext(`${fact.id}/${seed}`).toBeGreaterThanOrEqual(3);
      for (const a of extra) {
        expect(fact.avoid ?? []).withContext(`${fact.id}/${seed}`).not.toContain(a.text);
        expect(a.why).toBe(signWhy(a.text));
        seen.add(a.text);
      }
    }
    expect([...seen].sort()).toEqual(Object.keys(SIGNS).sort());
  });

  it('keep the choices a log had before the list was filled, so saved answers still point at them', () => {
    for (const fact of LOG_FACTS) for (const seed of SEEDS.slice(0, 40)) {
      const q = buildLogQuestion(fact, seed);
      const none = q.attacks.findIndex(a => a.text === NO_ATTACK);
      const clean = fact.answer.text === NO_ATTACK;
      // The look-alikes and No attack detected come first, the filled-in types after them.
      const before = clean ? q.attacks.findIndex(a => !!SIGNS[a.text] && !fact.others.some(o => o.text === a.text)) : none + 1;
      expect(q.attacks.slice(before).every(a => a.why === signWhy(a.text))).withContext(`${fact.id}/${seed}`).toBeTrue();
      expect(q.attacks.slice(1, before).every(a => a.text === NO_ATTACK || fact.others.some(o => o.text === a.text))).withContext(`${fact.id}/${seed}`).toBeTrue();
    }
  });

  it('show No attack detected last, whatever the seed', () => {
    for (const fact of LOG_FACTS) for (const seed of SEEDS.slice(0, 40)) {
      const q = buildLogQuestion(fact, seed);
      const order = optionOrder(q, seed);
      expect([...order].sort()).toEqual(q.attacks.map((_, i) => i));
      expect(q.attacks[order.at(-1)!].text).withContext(`${fact.id}/${seed}`).toBe(NO_ATTACK);
    }
  });

  it('grade a clean log: no lines and No attack detected is right, and a flagged line costs the lines half', () => {
    const fact = LOG_FACTS.find(f => f.id === 'vulnscan')!;
    const q = buildLogQuestion(fact, 9);
    const none = q.attacks.findIndex(a => a.text === NO_ATTACK);
    const scan = q.attacks.findIndex(a => a.text !== NO_ATTACK);
    expect(isAnswered(q, { lines: [], choices: [none] })).toBeTrue();
    expect(isAnswered(q, { lines: [], choices: [scan] })).toBeFalse();
    expect(gradeQuestion(q, { lines: [], choices: [none] }).correct).toBeTrue();
    const share = (g: GradedQuestion) => g.earned / g.max;
    expect(share(gradeQuestion(q, { lines: [0], choices: [none] }))).toBe(0.5);
    expect(share(gradeQuestion(q, { lines: [0, 1], choices: [scan] }))).toBe(0);
    // On a log with an attack, No attack detected is a wrong answer.
    const attack = buildLogQuestion(LOG_FACTS[0], 9);
    const bad = attack.lines.flatMap((l, i) => (l.malicious ? [i] : []));
    expect(share(gradeQuestion(attack, { lines: bad, choices: [attack.attacks.findIndex(a => a.text === NO_ATTACK)] }))).toBe(0.5);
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

  it('show every sum by hand, ending on the answer, with no step left to a calculator', () => {
    const problems: string[] = [];
    for (const fact of RISK_FACTS) for (const seed of SEEDS) {
      if (fact.id === 'rpo' || fact.id === 'matrix') continue;
      const q = buildRiskQuestion(fact, seed);
      const ok = q.options.find(o => o.correct)!;
      const hand = ok.why.split('By hand: ')[1] ?? '';
      const at = `${fact.id}/${seed}`;
      if (!hand) { problems.push(`${at}: no by-hand steps`); continue; }
      // Only the RTO and MTTR checks, small sums of minutes or hours, may still add or multiply plainly.
      if (!['rto', 'mttr', 'mtbf'].includes(fact.id) && /[×÷]/.test(hand)) problems.push(`${at}: ${hand}`);
      const end = { sle: `${ok.text}.`, ale: `${ok.text}.`, aro: `${ok.text}.`, mtbf: `${ok.text.replace(' h', '')}.` }[fact.id as 'sle'];
      if (end && !hand.endsWith(end)) problems.push(`${at}: ends "${hand}", not ${end}`);
    }
    expect(problems).toEqual([]);
  });

  it('rebuild the same question from the same seed', () => {
    for (const fact of RISK_FACTS) expect(buildRiskQuestion(fact, 99)).toEqual(buildRiskQuestion(fact, 99));
  });
});

describe('generated CVSS questions', () => {
  const parse = (text: string): Vector => Object.fromEntries(text.replace('CVSS:3.1/', '').split('/').map(p => p.split(':'))) as Vector;
  const table = (q: ChoiceQuestion) => q.blocks![0] as ExhibitTable;
  const vectorOf = (q: ChoiceQuestion) => parse(table(q).rows.find(r => r[0] === 'CVSS vector')![1]);
  const right = (q: ChoiceQuestion) => q.options.find(o => o.correct)!;
  const RANK: Record<'AV' | 'PR' | 'UI', string> = { AV: 'NALP', PR: 'NLH', UI: 'NR' };

  it('cover exactly the facts the drills schedule, in the same order', () => {
    expect(CVSS_FACTS.map(f => f.id)).toEqual(DRILL_FACTS.cvss);
  });

  it('offer four different answers, one right, each with a reason, around real vectors', () => {
    const problems: string[] = [];
    for (const fact of CVSS_FACTS) for (const seed of SEEDS) {
      const q = buildCvssQuestion(fact, seed);
      const at = `${fact.id}/${seed}`;
      if (q.options.length !== 4 || q.options.filter(o => o.correct).length !== 1) problems.push(`${at}: four options, one right`);
      if (new Set(q.options.map(o => o.text)).size !== 4) problems.push(`${at}: repeated option`);
      q.options.forEach(o => { if (words(o.why) < 8) problems.push(`${at}: ${o.text} why`); });
      if (words(q.takeaway) < 8) problems.push(`${at}: takeaway`);
      const vectors = table(q).rows.map(r => r.find(c => c.startsWith('CVSS:3.1/'))).filter((c): c is string => !!c);
      if (!vectors.length) problems.push(`${at}: no vector`);
      for (const text of vectors) {
        const v = parse(text);
        if (vectorString(v) !== text || !(cvssScore(v) > 0)) problems.push(`${at}: bad vector ${text}`);
      }
      if (/undefined|NaN/.test(JSON.stringify(q))) problems.push(`${at}: undefined`);
    }
    expect(problems).toEqual([]);
  });

  it('mark the answer the vector gives as right, and never make a look-alike option true', () => {
    const problems: string[] = [];
    for (const fact of CVSS_FACTS) for (const seed of SEEDS) {
      const q = buildCvssQuestion(fact, seed);
      const at = `${fact.id}/${seed}`;
      const ok = right(q);
      if (fact.id === 'match') {
        // The right finding meets the threat; every other one asks for more on exactly one of AV, PR and UI.
        const rows = table(q).rows.map(r => ({ id: r[0], v: parse(r[1]) }));
        const target = rows.find(r => r.id === ok.text)!;
        for (const d of rows.filter(r => r !== target)) {
          const off = (['AV', 'PR', 'UI'] as const).filter(k => d.v[k] !== target.v[k]);
          if (off.length !== 1 || RANK[off[0]].indexOf(d.v[off[0]]) <= RANK[off[0]].indexOf(target.v[off[0]])) problems.push(`${at}: ${d.id} is not harder on one metric`);
        }
        continue;
      }
      const v = vectorOf(q);
      const expectStart: Record<string, string> = { av: `AV:${v.AV}`, pr: `PR:${v.PR}`, impact: `C:${v.C}/I:${v.I}/A:${v.A}` };
      if (expectStart[fact.id] && !ok.why.startsWith(expectStart[fact.id])) problems.push(`${at}: right answer ${ok.why}`);
      if (fact.id === 'ac' && (ok.text.startsWith('It works reliably') !== (v.AC === 'L') || v.PR === 'H' || v.UI !== 'N')) problems.push(`${at}: ac`);
      if (fact.id === 'pr' && v.AV === 'P') problems.push(`${at}: physical look-alike is true`);
      if (fact.id === 'ui' && (ok.text.startsWith('No:') !== (v.UI === 'N') || v.PR !== 'N' || v.AV === 'A')) problems.push(`${at}: ui`);
      if (fact.id === 'scope' && (ok.text.startsWith('The damage stays') !== (v.S === 'U') || v.UI !== 'N' || v.AV === 'A')) problems.push(`${at}: scope`);
      if (fact.id === 'severity' && ok.text !== severity(cvssScore(v))) problems.push(`${at}: severity ${ok.text}`);
    }
    expect(problems).toEqual([]);
  });

  it('ask every severity band, low ones included', () => {
    const fact = CVSS_FACTS.find(f => f.id === 'severity')!;
    const bands = new Set(SEEDS.map(seed => right(buildCvssQuestion(fact, seed)).text));
    expect([...bands].sort()).toEqual(['Critical', 'High', 'Low', 'Medium']);
  });

  it('rebuild the same question from the same seed', () => {
    for (const fact of CVSS_FACTS) expect(buildCvssQuestion(fact, 77)).toEqual(buildCvssQuestion(fact, 77));
  });
});

describe('generated subnetting questions', () => {
  const table = (q: TypedQuestion) => q.blocks[0] as ExhibitTable;
  const row = (q: TypedQuestion, label: string) => table(q).rows.find(r => r[0] === label)?.[1];
  const answer = (q: TypedQuestion, label: string) => q.fields.find(f => f.label === label)!.answer;
  const bits = (mask: string) => parseIpv4(mask)!.toString(2).replace(/0/g, '').length;
  const usable = (p: number) => 2 ** (32 - p) - 2;
  /** An address and prefix, from "a.b.c.d/p" or an address with a separate mask. */
  const device = (q: TypedQuestion, label: string) => {
    const [ip, p] = row(q, label)!.split('/');
    return { ip, p: p ? Number(p) : bits(row(q, 'Subnet mask')!) };
  };

  it('cover exactly the facts the drills schedule, in the same order', () => {
    expect(SUBNET_FACTS.map(f => f.id)).toEqual(DRILL_FACTS.subnet);
  });

  it('ask for typed values only, with real addresses, slips that are really wrong, and the working', () => {
    const problems: string[] = [];
    for (const fact of SUBNET_FACTS) for (const seed of SEEDS) {
      const q = buildSubnetQuestion(fact, seed);
      const at = `${fact.id}/${seed}`;
      if (!q.fields.length || q.fields.some(f => !f.answer)) problems.push(`${at}: fields`);
      for (const f of q.fields) {
        for (const slip of f.slips) {
          if (normalize(f.kind, slip.value) === normalize(f.kind, f.answer)) problems.push(`${at}: slip ${slip.value} is the answer`);
          if (words(slip.why) < 8) problems.push(`${at}: slip ${slip.value} why`);
        }
      }
      if (q.working.length < 2 || q.working.some(w => words(w) < 4)) problems.push(`${at}: working`);
      if (words(q.takeaway) < 8 || !q.stem.endsWith('?')) problems.push(`${at}: takeaway or stem`);
      const all = JSON.stringify(q);
      if (/undefined|NaN/.test(all)) problems.push(`${at}: undefined`);
      for (const quad of all.match(/\b\d+\.\d+\.\d+\.\d+\b/g) ?? []) if (parseIpv4(quad) === null) problems.push(`${at}: bad address ${quad}`);
    }
    expect(problems).toEqual([]);
  });

  it('expect the values the subnet maths gives', () => {
    const problems: string[] = [];
    for (const fact of SUBNET_FACTS) for (const seed of SEEDS) {
      const q = buildSubnetQuestion(fact, seed);
      const at = `${fact.id}/${seed}`;
      const is = (label: string, value: string | undefined) => { if (answer(q, label) !== value) problems.push(`${at}: ${label} ${answer(q, label)} should be ${value}`); };
      switch (fact.id) {
        case 'mask': {
          const cidr = row(q, 'Subnet');
          if (cidr) is('Subnet mask', analyse(cidr).mask); else is('Prefix', `/${bits(row(q, 'Subnet mask')!)}`);
          break;
        }
        case 'hosts': is('Usable hosts', analyse(row(q, 'Network')!).hosts); break;
        case 'fit': {
          const need = Number(row(q, 'Hosts needed')), p = Number(answer(q, 'Prefix').slice(1));
          if (!(usable(p) >= need && usable(p + 1) < need)) problems.push(`${at}: /${p} is not the smallest for ${need}`);
          is('Subnet mask', analyse(`10.0.0.0/${p}`).mask);
          break;
        }
        case 'network': case 'broadcast': case 'range': {
          const { ip, p } = device(q, 'IPv4 address');
          const a = analyse(`${ip}/${p}`);
          if (fact.id === 'network') is('Network address', a.network);
          if (fact.id === 'broadcast') is('Broadcast address', a.broadcast);
          if (fact.id === 'range') { is('First host', a.firstHost); is('Last host', a.lastHost); }
          break;
        }
        case 'same': {
          const { ip, p } = device(q, 'This device');
          const mine = analyse(`${ip}/${p}`).network, theirs = analyse(`${row(q, 'Other address')}/${p}`).network;
          is('Network of this device', mine);
          is('Network of the other address', theirs);
          is('Same subnet?', mine === theirs ? 'yes' : 'no');
          break;
        }
        case 'next': {
          const rows = table(q).rows;
          const hosts = rows.map(r => Number(r[1]));
          if (hosts.some((h, i) => i && h > hosts[i - 1])) problems.push(`${at}: not biggest first`);
          const prev = analyse(rows[1][2]);
          let p = 30;
          while (usable(p) < hosts[2]) p--;
          const next = parseIpv4(prev.broadcast!)! + 1;
          is('Network address', `${prev.broadcast!.split('.').slice(0, 3).join('.')}.${next & 255}`);
          is('Prefix', `/${p}`);
          if ((next & 255) % 2 ** (32 - p)) problems.push(`${at}: next subnet does not line up`);
          break;
        }
        case 'count': {
          const m = Number(row(q, 'Network to split')!.split('/')[1]), n = Number(row(q, 'Each new subnet')!.slice(1));
          is('Number of subnets', (2 ** (n - m)).toLocaleString('en-US'));
          break;
        }
        case 'breakdown': {
          const { ip, p } = device(q, 'IPv4 address');
          const a = analyse(`${ip}/${p}`);
          const labels = q.fields.map(x => x.label);
          const want = [row(q, 'Subnet mask') ? 'Prefix' : 'Subnet mask', 'Network address', 'First host', 'Last host', 'Broadcast address', 'Usable hosts'];
          if (labels.join() !== want.join()) problems.push(`${at}: fields ${labels.join()}`);
          if (row(q, 'Subnet mask')) is('Prefix', `/${p}`); else is('Subnet mask', a.mask);
          is('Network address', a.network); is('First host', a.firstHost); is('Last host', a.lastHost);
          is('Broadcast address', a.broadcast); is('Usable hosts', a.hosts);
          break;
        }
        case 'ends': {
          const first = row(q, 'First host'), last = row(q, 'Last host');
          const net = row(q, 'Network address') ?? formatIpv4(parseIpv4(first!)! - 1);
          const bc = row(q, 'Broadcast address') ?? formatIpv4(parseIpv4(last!)! + 1);
          const p = 32 - Math.log2(parseIpv4(bc)! - parseIpv4(net)! + 1);
          const a = Number.isInteger(p) ? analyse(`${net}/${p}`) : null;
          if (!a || a.network !== net || a.broadcast !== bc) { problems.push(`${at}: ${net} to ${bc} is not a subnet`); break; }
          is('Subnet mask', a.mask); is('Usable hosts', a.hosts);
          if (first) { is('Network address', net); is('Broadcast address', bc); } else { is('First host', a.firstHost); is('Last host', a.lastHost); }
          break;
        }
        case 'frombroadcast': {
          const { ip: bc, p } = device(q, 'Broadcast address');
          const a = analyse(`${bc}/${p}`);
          if (a.broadcast !== bc) problems.push(`${at}: ${bc} is not a /${p} broadcast`);
          is('Network address', a.network); is('First host', a.firstHost); is('Last host', a.lastHost); is('Usable hosts', a.hosts);
          break;
        }
        case 'fromhosts': {
          const net = row(q, 'Network address')!, p = 32 - Math.log2(Number(row(q, 'Usable hosts')!.replace(/,/g, '')) + 2);
          const a = Number.isInteger(p) ? analyse(`${net}/${p}`) : null;
          if (!a || a.network !== net) { problems.push(`${at}: ${net} with that many hosts is not a subnet`); break; }
          if (q.fields[0].label === 'Prefix') is('Prefix', `/${p}`); else is('Subnet mask', a.mask);
          is('First host', a.firstHost); is('Last host', a.lastHost); is('Broadcast address', a.broadcast);
          break;
        }
        case 'wide': {
          const { ip, p } = device(q, 'IPv4 address');
          const a = analyse(`${ip}/${p}`);
          is('Network address', a.network);
          is('Broadcast address', a.broadcast);
          break;
        }
      }
    }
    expect(problems).toEqual([]);
  });

  it('accept the answer however it is typed, and name the slip behind a wrong one', () => {
    const q = buildSubnetQuestion(SUBNET_FACTS.find(f => f.id === 'fit')!, 5);
    const [prefix, mask] = q.fields;
    expect(gradeTyped(q, [` ${prefix.answer.slice(1)} `, mask.answer]).correct).toBeTrue();
    expect(gradeTyped(q, [prefix.answer, mask.answer.replace(/\b(\d)\b/g, '00$1')]).correct).toBeTrue();
    const slip = prefix.slips[0];
    const g = gradeTyped(q, [slip.value, '']);
    expect(g.correct).toBeFalse();
    expect(g.fields[0].slip).toEqual(slip);
    expect(g.fields[1].ok).toBeFalse();
    expect(normalize('number', '1,022')).toBe(normalize('number', '1022'));
    expect(normalize('yesno', 'Y')).toBe('yes');
    expect(gradeTyped(q, ['', '']).right).toBe(0);
  });

  it('ask both directions of prefix and mask, and both answers to same subnet', () => {
    const fact = (id: string) => SUBNET_FACTS.find(f => f.id === id)!;
    for (const id of ['mask', 'breakdown', 'fromhosts']) {
      expect(new Set(SEEDS.map(seed => buildSubnetQuestion(fact(id), seed).fields[0].label))).toEqual(new Set(['Prefix', 'Subnet mask']));
    }
    expect(new Set(SEEDS.map(seed => buildSubnetQuestion(fact('ends'), seed).blocks[0]).map(b => (b as ExhibitTable).rows[0][0])))
      .toEqual(new Set(['First host', 'Network address']));
    expect(new Set(SEEDS.map(seed => buildSubnetQuestion(fact('same'), seed).fields[2].answer))).toEqual(new Set(['yes', 'no']));
  });

  it('cover masks that end in the second, third and fourth octets, not only /24 to /30', () => {
    for (const id of ['mask', 'breakdown', 'ends', 'frombroadcast', 'fromhosts']) {
      const octets = new Set(SEEDS.map(seed => {
        const q = buildSubnetQuestion(SUBNET_FACTS.find(f => f.id === id)!, seed);
        const mask = q.fields.find(x => x.label === 'Subnet mask')?.answer ?? (q.blocks[0] as ExhibitTable).rows.find(r => r[0] === 'Subnet mask')?.[1]
          ?? analyse(`10.0.0.0${q.fields.find(x => x.label === 'Prefix')?.answer ?? '/' + String((q.blocks[0] as ExhibitTable).rows.find(r => /\//.test(r[1]))?.[1].split('/')[1])}`).mask
          ?? '';
        return mask.split('.').findIndex(o => o !== '255');
      }));
      expect([...octets].sort()).withContext(id).toEqual([1, 2, 3]);
    }
  });

  it('rebuild the same question from the same seed, and never join an exam', () => {
    for (const fact of SUBNET_FACTS) expect(buildSubnetQuestion(fact, 91)).toEqual(buildSubnetQuestion(fact, 91));
    expect(buildDrill('subnet', 'network', 4)).toBeNull();
    expect(buildTypedDrill('subnet', 'network', 4)!.id).toBe('gen-subnet-network-4');
    expect(generatedQuestion('gen-subnet-network-4')).toBeNull();
    expect(isDrillState({ fact: 'network', seed: 4, typed: ['10.0.0.0'] }, 'subnet')).toBeTrue();
    expect(isDrillState({ fact: 'network', seed: 4, answer: { choices: [1] }, checked: true }, 'subnet')).toBeFalse();
    expect(isDrillState({ fact: 'kind', seed: 4 }, 'subnet')).toBeFalse();
  });
});

describe('generated questions in exams', () => {
  const choice = (id: string, objective: string): ExamQuestion => ({
    id, kind: 'single', domain: Number(objective[0]) as 1, objective, scenario: 's', stem: 'q?', takeaway: 't',
    options: [{ text: 'a', correct: true, why: 'w' }, { text: 'b', why: 'w' }, { text: 'c', why: 'w' }, { text: 'd', why: 'w' }],
  });
  const logPbq = (id: string): ExamQuestion => ({ ...buildDrill('logs', 'spray', 1)!, id });
  const bank = [
    ...Array.from({ length: 10 }, (_, i) => choice(`r${i}`, '5.2')),
    ...Array.from({ length: 10 }, (_, i) => choice(`c${i}`, '4.3')),
    ...Array.from({ length: 10 }, (_, i) => choice(`o${i}`, '1.1')),
    ...Array.from({ length: 4 }, (_, i) => logPbq(`l${i}`)),
    choice('s0', '2.4'),
  ];
  const byId = new Map(bank.map(q => [q.id, q]));
  const items: ExamItem[] = bank.map(q => ({ id: q.id }));
  const empty = { logs: {}, risk: {}, cvss: {}, subnet: {} };

  it('swaps about its share of each family\'s objective for generated questions of the same kind', () => {
    const counts = { logs: 0, risk: 0, cvss: 0, subnet: 0 };
    for (const seed of SEEDS) {
      const out = mixGenerated(items, id => byId.get(id), 'full', seed, empty, NOW);
      expect(out.length).toBe(items.length);
      const facts: Record<string, string[]> = { logs: [], risk: [], cvss: [], subnet: [] };
      out.forEach((it, i) => {
        const g = parseGeneratedId(it.id);
        if (!g) { expect(it.id).toBe(items[i].id); return; }
        const was = byId.get(items[i].id)!, q = generatedQuestion(it.id)!;
        expect(q.objective).toBe(was.objective);
        expect(q.kind === 'logs').toBe(was.kind === 'logs');
        expect(facts[g.family].length).toBeLessThan(MAX_GENERATED);
        const n = q.kind === 'logs' ? q.attacks.length : (q as ChoiceQuestion).options.length;
        expect([...it.optionOrder!].sort((a, b) => a - b)).toEqual(Array.from({ length: n }, (_, k) => k));
        facts[g.family].push(g.fact);
        counts[g.family]++;
      });
      for (const f of Object.values(facts)) expect(new Set(f).size).toBe(f.length);
      expect(out).toEqual(mixGenerated(items, id => byId.get(id), 'full', seed, empty, NOW));
    }
    // 4 log PBQs and 10 CVSS questions per exam, times the share, on average over the seeds; risk's 10 hit the cap.
    expect(counts.logs / SEEDS.length).toBeCloseTo(4 * GENERATED_SHARE.logs, 0);
    expect(counts.cvss / SEEDS.length).toBeCloseTo(10 * GENERATED_SHARE.cvss, 0);
    expect(counts.risk / SEEDS.length).toBe(MAX_GENERATED);
  });

  it('leaves the weak-spots and networking drills on the bank, and asks due facts first', () => {
    expect(mixGenerated(items, id => byId.get(id), 'weak', 5, empty, NOW)).toEqual(items);
    expect(mixGenerated(items, id => byId.get(id), 'network', 5, empty, NOW)).toEqual(items);
    const due = { ...empty, risk: { mtbf: { ...schedule(undefined, 'good', NOW - 60 * MIN), state: 'review' as const, due: NOW - MIN } } };
    const out = mixGenerated(items, id => byId.get(id), 'objective', 9, due, NOW);
    const risk = out.map(it => parseGeneratedId(it.id)).filter(g => g?.family === 'risk').map(g => g!.fact);
    // Three risk slots (the cap): the due fact, then new ones in teaching order.
    expect(risk.sort()).toEqual(['ale', 'mtbf', 'sle']);
  });

  it('keeps subnetting out of every exam, the networking drill included', () => {
    const net = Array.from({ length: 6 }, (_, i) => ({ ...choice(`a${i}`, '3.2'), lesson: 'addresses' }));
    const netById = new Map(net.map(q => [q.id, q]));
    const netItems = net.map(q => ({ id: q.id }));
    for (const length of ['network', 'full', 'objective'] as const) {
      expect(mixGenerated(netItems, id => netById.get(id), length, 7, empty, NOW)).toEqual(netItems);
    }
  });

  it('keeps exam results on generated questions one record per fact, counted in its objective', () => {
    expect(parseGeneratedId('gen-risk-sle-123')).toEqual({ family: 'risk', fact: 'sle', seed: 123 });
    expect(parseGeneratedId('gen-cvss-av')).toEqual({ family: 'cvss', fact: 'av' });
    expect(parseGeneratedId('gen-risk-gone-1')).toBeNull();
    expect(parseGeneratedId('d4c-rbac')).toBeNull();
    expect(generatedRecordId('cvss', 'av')).toBe('gen-cvss-av');
    expect(generatedObjective('gen-logs-spray')).toEqual({ objective: '2.4', domain: 2 });
    const scores = objectiveScores({ 'gen-cvss-av': { seen: 3, right: 3, last: true, at: NOW, score: 1 } }, () => undefined, 1, NOW);
    expect(scores.map(s => s.objective)).toEqual(['4.3']);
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
