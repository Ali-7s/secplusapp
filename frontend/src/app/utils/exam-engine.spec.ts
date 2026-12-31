import { ChoiceQuestion, CliQuestion, ExamQuestion, FirewallQuestion, InvestigateQuestion, LogQuestion, MatchQuestion, OrderQuestion, isPbq } from '../models/exam.model';
import './cli-check';
import {
  EXAM_SPECS, PASSING_SCALED, SeenCounts, buildExam, examSize, gradeExam, gradeQuestion, hasGuessParts, isAnswered, lowerLabel, luckyParts, matchSegments,
  normalizePort, paceAfterPbqs, scaledScore, withoutGuesses,
} from './exam-engine';

const why = 'because this explanation is long enough';

function single(id: string, domain: 1 | 2 | 3 | 4 | 5): ChoiceQuestion {
  return {
    id, domain, objective: `${domain}.1`, kind: 'single', stem: 'Which is best?', takeaway: why,
    options: [{ text: 'right', correct: true, why }, { text: 'w1', why }, { text: 'w2', why }, { text: 'w3', why }],
  };
}

const multi: ChoiceQuestion = {
  id: 'multi', domain: 1, objective: '1.1', kind: 'multi', stem: 'Pick two (Select TWO.)', takeaway: why,
  options: [{ text: 'a', correct: true, why }, { text: 'b', correct: true, why }, { text: 'c', why }, { text: 'd', why }, { text: 'e', why }],
};

const firewall: FirewallQuestion = {
  id: 'fw', domain: 3, objective: '3.2', kind: 'firewall', stem: 'Build the rules', takeaway: why,
  requirements: ['web', 'deny'], columns: ['Port', 'Action'],
  choices: { Port: ['443', 'Any'], Action: ['Allow', 'Deny'] },
  rows: [{ answer: { Port: '443', Action: 'Allow' }, why }, { answer: { Port: 'Any', Action: 'Deny' }, why }],
};

const match: MatchQuestion = {
  id: 'match', domain: 4, objective: '4.9', kind: 'match', stem: 'Match them', takeaway: why, choices: ['X', 'Y'],
  prompts: [{ label: 'one', answer: 'X', why }, { label: 'two', answer: 'Y', why }],
};

const order: OrderQuestion = {
  id: 'order', domain: 4, objective: '4.8', kind: 'order', stem: 'Order them', takeaway: why,
  items: [{ text: 'first', why }, { text: 'second', why }, { text: 'third', why }, { text: 'fourth', why }],
};

const logs: LogQuestion = {
  id: 'logs', domain: 2, objective: '2.4', kind: 'logs', stem: 'Pick the bad lines', takeaway: why, source: 'Access log',
  lines: [{ text: 'ok 1', why }, { text: 'bad 1', malicious: true, why }, { text: 'ok 2', why }, { text: 'bad 2', malicious: true, why }],
  attacks: [{ text: 'Brute force', why }, { text: 'Password spraying', correct: true, why: 'spraying why' }, { text: 'Replay', why: 'replay why' }],
};

const cli: CliQuestion = {
  id: 'cli', domain: 4, objective: '4.9', kind: 'cli', stem: 'Type the commands', takeaway: why,
  world: { host: 'web01', files: { '/var/log/auth.log': 'Failed password for root\nAccepted password for mlee\nFailed password for admin\n', '/srv/a.conf': 'secret=1\n' } },
  tasks: [
    { prompt: 'Count the failures', answer: 'grep -c Failed /var/log/auth.log', compare: 'number', uses: ['grep', 'wc'], why },
    { prompt: 'Owner only', answer: 'sudo chmod 600 /srv/a.conf', check: 'state', why },
    { prompt: 'Follow the log', answer: 'tail -f /var/log/auth.log', options: ['tail -f /var/log/auth.log', 'head -n 1 /var/log/auth.log'], why },
  ],
};

const investigate: InvestigateQuestion = {
  id: 'inv', domain: 4, objective: '4.9', kind: 'investigate', stem: 'Classify and pick', takeaway: why,
  zones: [{ name: 'Internet' }, { name: 'Office' }], classes: ['Clean', 'Infected'],
  hosts: [
    { id: 'net', name: '203.0.113.9', ip: '203.0.113.9', zone: 'Internet', panels: [] },
    { id: 'a', name: 'pc-1', ip: '10.0.0.1', zone: 'Office', panels: [], answer: 'Infected', why },
    { id: 'b', name: 'pc-2', ip: '10.0.0.2', zone: 'Office', panels: [], answer: 'Clean', why },
  ],
  flows: { source: 'Firewall', lines: [{ text: 'bad 1', malicious: true, why }, { text: 'ok 1', why }, { text: 'bad 2', malicious: true, why }, { text: 'ok 2', why }] },
};

function pool(): ExamQuestion[] {
  const out: ExamQuestion[] = [multi, firewall, match, order];
  for (let i = 0; i < 6; i++) out.push({ ...firewall, id: `fw${i}` });
  for (const d of [1, 2, 3, 4, 5] as const) for (let i = 0; i < 30; i++) out.push(single(`d${d}-${i}`, d));
  return out;
}

describe('exam engine', () => {
  it('builds a PBQ pack from five PBQs, one of every kind, and rotates through the bank pack after pack', () => {
    const bank: ExamQuestion[] = [
      ...Array.from({ length: 5 }, (_, i) => ({ ...firewall, id: `fw${i}` })),
      ...Array.from({ length: 5 }, (_, i) => ({ ...order, id: `or${i}` })),
      ...Array.from({ length: 5 }, (_, i) => ({ ...logs, id: `lg${i}` })),
      ...Array.from({ length: 10 }, (_, i) => ({ ...match, id: `mt${i}` })),
      ...Array.from({ length: 20 }, (_, i) => single(`mc${i}`, 1)),
    ];
    const kindOf = new Map(bank.map(q => [q.id, q.kind]));
    expect(examSize('pbq')).toBe(5);
    const seen: SeenCounts = {};
    const drawn: string[][] = [];
    for (let pack = 0; pack < 3; pack++) {
      const ids = buildExam(bank, 'pbq', 100 + pack, seen).map(it => it.id);
      expect(ids.length).toBe(5);
      expect(new Set(ids.map(id => kindOf.get(id)))).toEqual(new Set(['firewall', 'order', 'logs', 'match']));
      drawn.push(ids);
      for (const id of ids) seen[id] = (seen[id] ?? 0) + 1;
    }
    // Three packs, fifteen PBQs, none repeated while unseen ones of the same kind remain.
    expect(new Set(drawn.flat()).size).toBe(15);
  });

  it('puts at most two long PBQs (firewall, Linux commands, investigation) in a full exam, and one when there are two', () => {
    const bank: ExamQuestion[] = [
      ...Array.from({ length: 6 }, (_, i) => ({ ...firewall, id: `fw${i}` })),
      ...Array.from({ length: 6 }, (_, i) => ({ ...cli, id: `cl${i}` })),
      ...Array.from({ length: 6 }, (_, i) => ({ ...investigate, id: `iv${i}` })),
      ...Array.from({ length: 3 }, (_, i) => ({ ...order, id: `or${i}` })),
      ...Array.from({ length: 3 }, (_, i) => ({ ...match, id: `mt${i}` })),
      ...([1, 2, 3, 4, 5] as const).flatMap(d => Array.from({ length: 30 }, (_, i) => single(`mc${d}-${i}`, d))),
    ];
    const pbqsOf = (length: 'full' | 'quick', b: ExamQuestion[], seed: number) => buildExam(b, length, seed).map(it => it.id).filter(id => !id.startsWith('mc'));
    const long = (ids: string[]) => ids.filter(id => /^(fw|cl|iv)/.test(id)).length;
    for (let seed = 1; seed <= 40; seed++) {
      const full = pbqsOf('full', bank, seed);
      expect(full.length).toBe(5);
      expect(long(full)).withContext(full.join()).toBe(2);
      expect(full.some(id => id.startsWith('fw'))).toBeTrue();
      const quick = pbqsOf('quick', bank, seed);
      expect(quick.length).toBe(2);
      expect(long(quick)).withContext(quick.join()).toBe(1);
    }
    // With no short PBQs left to draw, the slots are still filled.
    expect(pbqsOf('full', bank.filter(q => !/^(or|mt)/.test(q.id)), 7).length).toBe(5);
  });

  it('rotates a PBQ pack through all six kinds, the least seen kinds first', () => {
    const bank: ExamQuestion[] = [firewall, order, logs, match, cli, investigate].flatMap(q => [0, 1, 2].map(i => ({ ...q, id: `${q.id}${i}` }) as ExamQuestion));
    const kindOf = new Map(bank.map(q => [q.id, q.kind]));
    const seen: SeenCounts = {};
    const kinds = new Set<string>();
    for (let pack = 0; pack < 2; pack++) {
      const ids = buildExam(bank, 'pbq', 7 + pack, seen).map(it => it.id);
      expect(new Set(ids.map(id => kindOf.get(id))).size).toBe(5);
      ids.forEach(id => { kinds.add(kindOf.get(id)!); seen[id] = (seen[id] ?? 0) + 1; });
    }
    expect(kinds.size).toBe(6);
  });

  it('works out what a PBQ pace leaves for the rest of the real exam', () => {
    expect(paceAfterPbqs(25 * 60, 5)).toEqual({ minutesLeft: 65, others: 85, perQuestion: 45 });
    expect(paceAfterPbqs(100 * 60, 5)).toEqual({ minutesLeft: 0, others: 85, perQuestion: 0 });
    expect([lowerLabel('Full exam'), lowerLabel('PBQ pack')]).toEqual(['full exam', 'PBQ pack']);
    expect(EXAM_SPECS.pbq.stopwatch).toBeTrue();
  });

  it('fills a weak-spots exam in rank order, so stand-ins for missed questions come before other new ones', () => {
    const fresh = Array.from({ length: 40 }, (_, i) => single(`fresh${i}`, 2));
    const missed = Array.from({ length: 6 }, (_, i) => single(`missed${i}`, 2));
    const pool = [...fresh, ...missed, { ...firewall, id: 'new-fw' }, { ...logs, id: 'missed-logs' }];
    const rank = new Map<string, number>([...fresh.map(q => [q.id, 3] as const), ...missed.map(q => [q.id, 1] as const), ['new-fw', 3], ['missed-logs', 1]]);
    const seen = Object.fromEntries(missed.map(q => [q.id, 2]).concat([['missed-logs', 1]]));
    for (const seed of [1, 2, 3]) {
      const ids = buildExam(pool, 'weak', seed, seen, rank).map(it => it.id);
      expect(missed.every(q => ids.includes(q.id))).withContext(`seed ${seed}`).toBeTrue();
      // A missed PBQ comes before a new firewall table, though every other exam always has one.
      expect(ids).toContain('missed-logs');
    }
  });

  describe('guessing part of a question', () => {
    it('lets every question with several answers be guessed part by part, but not an ordering task or a single answer', () => {
      expect([multi, firewall, match, logs, cli, investigate].every(hasGuessParts)).toBeTrue();
      expect(hasGuessParts(order)).toBeFalse();
      expect(hasGuessParts(single('s', 1))).toBeFalse();
    });

    it('grades a guessed pick as blank, so a multiple choice answer with a guessed pick is not known', () => {
      const a = { choices: [0, 1] };
      expect(gradeQuestion(multi, a).correct).toBeTrue();
      expect(gradeQuestion(multi, withoutGuesses(multi, a, [1])).correct).toBeFalse();
      expect(luckyParts(multi, gradeQuestion(multi, a), [1])).toBe(1);
      expect(luckyParts(multi, gradeQuestion(multi, { choices: [0, 2] }), [2])).toBe(0);
      // A wrong extra pick marked as a guess still makes the answer wrong.
      expect(gradeQuestion(multi, withoutGuesses(multi, { choices: [0, 1, 2] }, [2])).correct).toBeFalse();
    });

    it('takes only the guessed rule, prompt, line or attack type out of a PBQ, and counts the right ones', () => {
      const fw = { cells: [{ Port: '443', Action: 'Allow' }, { Port: 'Any', Action: 'Deny' }] };
      expect(gradeQuestion(firewall, withoutGuesses(firewall, fw, [1])).earned).toBe(1.5);
      expect(luckyParts(firewall, gradeQuestion(firewall, fw), [1])).toBe(1);

      const picks = { picks: ['X', 'X'] };
      expect(gradeQuestion(match, withoutGuesses(match, picks, [0])).earned).toBe(0);
      expect(luckyParts(match, gradeQuestion(match, picks), [0, 1])).toBe(1);

      const log = { lines: [1, 3], choices: [1] };
      expect(gradeQuestion(logs, withoutGuesses(logs, log, [3])).earned).toBe(2.25);
      // The attack type is the part after the lines.
      expect(gradeQuestion(logs, withoutGuesses(logs, log, [logs.lines.length])).earned).toBe(1.5);
      expect(luckyParts(logs, gradeQuestion(logs, log), [3, logs.lines.length])).toBe(2);
      // A guessed normal line still costs its point: leaving the guess out never scores higher than the answer.
      const falseAlarm = { lines: [0, 1, 3], choices: [1] };
      expect(gradeQuestion(logs, withoutGuesses(logs, falseAlarm, [0])).earned).toBe(gradeQuestion(logs, falseAlarm).earned);
    });

    it('takes a guessed host or flow out of an investigation, and a guessed command out of a terminal PBQ', () => {
      // Part 1 is the second classified host (pc-2, index 2); part 2 is the first flow.
      expect(withoutGuesses(investigate, { picks: ['', 'Infected', 'Clean'], lines: [0, 1, 2] }, [1, 2, 3]))
        .toEqual({ picks: ['', 'Infected', ''], lines: [1, 2] });
      expect(withoutGuesses(cli, { picks: ['a', 'b', 'c'] }, [1])).toEqual({ picks: ['a', '', 'c'] });
    });

    it('leaves an answer with nothing guessed as it was', () => {
      const a = { choices: [0, 1] };
      expect(withoutGuesses(multi, a, [])).toBe(a);
      expect(withoutGuesses(multi, undefined, [1])).toBeUndefined();
    });
  });

  it('builds a full exam with PBQs first and the domain weights after', () => {
    const p = pool();
    const items = buildExam(p, 'full', 42);
    const spec = EXAM_SPECS.full;
    const byId = new Map(p.map(q => [q.id, q]));
    const total = spec.pbqs + Object.values(spec.perDomain).reduce((s, n) => s + n, 0);
    expect(items.length).toBe(total);
    expect(new Set(items.map(i => i.id)).size).toBe(total);
    const kinds = items.map(i => byId.get(i.id)!.kind);
    expect(kinds.slice(0, spec.pbqs).every(k => k === 'firewall' || k === 'match' || k === 'order')).toBeTrue();
    expect(kinds.slice(spec.pbqs).every(k => k === 'single' || k === 'multi')).toBeTrue();
    for (const d of [1, 2, 3, 4, 5] as const) {
      const n = items.slice(spec.pbqs).filter(i => byId.get(i.id)!.domain === d).length;
      expect(n).withContext(`domain ${d}`).toBe(spec.perDomain[d]);
    }
  });

  it('asks every objective of a domain before a second question from any, rotating within each objective', () => {
    // Domain 1 is mostly 1.1; 1.2 to 1.4 have two questions each.
    const p = pool().filter(q => q.domain !== 1);
    for (let i = 0; i < 30; i++) p.push(single(`big-${i}`, 1));
    for (const o of ['1.2', '1.3', '1.4']) for (const n of [1, 2]) p.push({ ...single(`d1-${o}-${n}`, 1), objective: o });
    const byId = new Map(p.map(q => [q.id, q]));
    const domainOne = (items: { id: string }[]) => items.map(i => byId.get(i.id)!).filter(q => q.domain === 1 && !isPbq(q));
    const first = buildExam(p, 'quick', 5);
    expect(new Set(domainOne(first).map(q => q.objective))).toEqual(new Set(['1.1', '1.2', '1.3', '1.4']));
    const seen = Object.fromEntries(first.map(i => [i.id, 1]));
    const second = domainOne(buildExam(p, 'quick', 6, seen));
    expect(new Set(second.map(q => q.objective))).toEqual(new Set(['1.1', '1.2', '1.3', '1.4']));
    expect(second.some(q => seen[q.id])).toBeFalse();
  });

  it('builds a domain exam from the pool it is given, every objective before a second question from any', () => {
    // As the page passes it: one domain's questions, mostly 4.1, with two questions each for 4.2 to 4.9.
    const p: ExamQuestion[] = [match, order, { ...match, id: 'match2' }];
    for (let i = 0; i < 40; i++) p.push(single(`big-${i}`, 4));
    for (let o = 2; o <= 9; o++) for (const n of [1, 2]) p.push({ ...single(`d4-${o}-${n}`, 4), objective: `4.${o}` });
    const byId = new Map(p.map(q => [q.id, q]));
    const items = buildExam(p, 'domain', 3);
    expect(items.length).toBe(examSize('domain'));
    expect(items.slice(0, 2).every(i => isPbq(byId.get(i.id)!))).toBeTrue();
    const choices = items.slice(2).map(i => byId.get(i.id)!);
    expect(new Set(choices.map(q => q.objective))).toEqual(new Set(Array.from({ length: 9 }, (_, i) => `4.${i + 1}`)));
    const seen = Object.fromEntries(items.map(i => [i.id, 1]));
    const second = buildExam(p, 'domain', 4, seen).slice(2).map(i => byId.get(i.id)!);
    expect(new Set(second.map(q => q.objective)).size).toBe(9);
    // Each objective rotates: an objective with a question left unseen asks that one next.
    for (let o = 2; o <= 9; o++) {
      if (p.some(q => q.objective === `4.${o}` && !seen[q.id])) {
        expect(second.some(q => q.objective === `4.${o}` && !seen[q.id])).withContext(`4.${o}`).toBeTrue();
      }
    }
  });

  it('rebuilds the same exam from the same seed and a different one from another seed', () => {
    const p = pool();
    expect(buildExam(p, 'quick', 7)).toEqual(buildExam(p, 'quick', 7));
    expect(buildExam(p, 'quick', 7)).not.toEqual(buildExam(p, 'quick', 8));
  });

  it('builds the networking drill only from questions linked to a Networking Basics lesson', () => {
    const p = pool();
    for (let i = 0; i < 30; i++) p.push({ ...single(`net-${i}`, 3), lesson: 'vlans' });
    for (let i = 0; i < 30; i++) p.push({ ...single(`topic-${i}`, 1), lesson: 'crypto' });
    p.push({ ...firewall, id: 'net-fw', lesson: 'security-devices' }, { ...match, id: 'net-match', lesson: 'helpers' });
    const items = buildExam(p, 'network', 3);
    expect(items.length).toBe(examSize('network'));
    expect(items.every(i => i.id.startsWith('net-'))).toBeTrue();
    expect(items.slice(0, EXAM_SPECS.network.pbqs).map(i => i.id).sort()).toEqual(['net-fw', 'net-match']);
  });

  it('draws questions seen in fewer past attempts first', () => {
    const p = pool();
    const first = buildExam(p, 'quick', 11);
    const seen = Object.fromEntries(first.map(i => [i.id, 1]));
    const second = buildExam(p, 'quick', 12, seen);
    // The pool has 30 per domain, so a second quick set can be made entirely of unseen questions.
    expect(second.slice(EXAM_SPECS.quick.pbqs).some(i => seen[i.id])).toBeFalse();
    expect(second.length).toBe(examSize('quick'));
  });

  it('always includes a firewall rule PBQ', () => {
    const p = pool().filter(q => !q.id.startsWith('fw'));
    p.push({ ...firewall, id: 'fw-only' }, { ...match, id: 'm2' }, { ...match, id: 'm3' }, { ...order, id: 'o2' });
    for (let seed = 0; seed < 100; seed++) {
      expect(buildExam(p, 'quick', seed).slice(0, EXAM_SPECS.quick.pbqs).some(i => i.id === 'fw-only')).toBeTrue();
    }
  });

  it('always includes an ordering PBQ in a full exam, and a firewall table too', () => {
    const p = [...pool(), ...Array.from({ length: 20 }, (_, i) => ({ ...match, id: `m-many-${i}` }))];
    const byId = new Map(p.map(q => [q.id, q]));
    for (let seed = 0; seed < 100; seed++) {
      const kinds = buildExam(p, 'full', seed).slice(0, EXAM_SPECS.full.pbqs).map(i => byId.get(i.id)!.kind);
      expect(kinds).withContext(`seed ${seed}`).toContain('order');
      expect(kinds).withContext(`seed ${seed}`).toContain('firewall');
    }
  });

  it('shows prompts that share their answers as a board and the rest as dropdowns', () => {
    const prompt = (label: string, choices?: string[]) => ({ label, answer: 'A', why, ...(choices ? { choices } : {}) });
    const shared: MatchQuestion = { ...match, choices: ['A', 'B'], prompts: [prompt('1'), prompt('2'), prompt('3')] };
    expect(matchSegments(shared)).toEqual([{ pool: ['A', 'B'], prompts: [0, 1, 2] }]);
    const own: MatchQuestion = { ...match, choices: undefined, prompts: [prompt('1', ['A', 'B']), prompt('2', ['A', 'C']), prompt('3', ['A', 'D'])] };
    expect(matchSegments(own).every(s => s.pool === null)).toBeTrue();
    const runs: MatchQuestion = { ...match, choices: undefined, prompts: [prompt('1', ['A', 'B']), prompt('2', ['B', 'A']), prompt('3', ['A', 'B']), prompt('4', ['A', 'C']), prompt('5', ['A', 'C'])] };
    expect(matchSegments(runs).map(s => s.pool?.length ?? 0)).toEqual([2, 0, 0]);
    expect(matchSegments(runs).map(s => s.prompts)).toEqual([[0, 1, 2], [3], [4]]);
  });

  it('lists a board\'s answers alphabetically, never in the stored order that follows the prompts', () => {
    const answers = ['Vishing', 'smishing', 'Rule 10', 'Rule 2', 'Pretexting'];
    const q: MatchQuestion = { ...match, choices: answers, prompts: answers.slice(0, 3).map(a => ({ label: a, answer: a, why })) };
    expect(matchSegments(q)[0].pool).toEqual(['Pretexting', 'Rule 2', 'Rule 10', 'smishing', 'Vishing']);
    expect(q.choices).toEqual(answers);
  });

  it('never starts an ordering PBQ in the solved order', () => {
    const p: ExamQuestion[] = [order, ...pool().filter(q => q.kind === 'single')];
    for (let seed = 0; seed < 200; seed++) {
      const item = buildExam(p, 'quick', seed).find(i => i.id === 'order');
      if (item) expect(item.itemOrder).not.toEqual([0, 1, 2, 3]);
    }
  });

  it('grades single and multi select all or nothing', () => {
    const q = single('s', 1);
    expect(gradeQuestion(q, { choices: [0] }).correct).toBeTrue();
    expect(gradeQuestion(q, { choices: [2] }).earned).toBe(0);
    expect(gradeQuestion(multi, { choices: [1, 0] }).correct).toBeTrue();
    expect(gradeQuestion(multi, { choices: [0] }).earned).toBe(0);
    expect(gradeQuestion(multi, { choices: [0, 1, 2] }).earned).toBe(0);
  });

  it('gives PBQs partial credit and explains each part', () => {
    const fw = gradeQuestion(firewall, { cells: [{ Port: '443', Action: 'Allow' }, { Port: 'Any', Action: 'Allow' }] });
    expect(fw.earned).toBe(2.25);
    expect(fw.max).toBe(3);
    expect(fw.correct).toBeFalse();
    expect(fw.parts.map(p => p.ok)).toEqual([true, false]);
    expect(fw.parts[1].expected).toBe('Any | Deny');

    const m = gradeQuestion(match, { picks: ['X', 'X'] });
    expect(m.earned).toBe(1.5);
    expect(m.parts[1]).toEqual(jasmine.objectContaining({ given: 'X', expected: 'Y', ok: false, why }));

    expect(gradeQuestion(order, { order: [0, 1, 2, 3] }).correct).toBeTrue();
    expect(gradeQuestion(order, { order: [1, 0, 2, 3] }).earned).toBe(1.5);
  });

  it('grades a log PBQ on the lines found and the attack, with no credit for picking every line', () => {
    const full = gradeQuestion(logs, { lines: [1, 3], choices: [1] });
    expect(full.correct).toBeTrue();
    expect(full.earned).toBe(3);
    expect(full.parts.length).toBe(5);
    expect(full.parts.every(p => p.ok)).toBeTrue();

    const half = gradeQuestion(logs, { lines: [1], choices: [1] });
    expect(half.earned).toBe(2.25);
    expect(half.parts[3]).toEqual(jasmine.objectContaining({ given: 'Normal', expected: 'Malicious', ok: false, code: true }));

    expect(gradeQuestion(logs, { lines: [0, 1, 2, 3], choices: [1] }).earned).toBe(1.5);
    expect(gradeQuestion(logs, { lines: [1, 3], choices: [] }).earned).toBe(1.5);
    expect(gradeQuestion(logs, { lines: [1, 2, 3], choices: [1] }).earned).toBe(2.25);

    const wrongAttack = gradeQuestion(logs, { lines: [1, 3], choices: [2] }).parts[4];
    expect(wrongAttack).toEqual(jasmine.objectContaining({ given: 'Replay', expected: 'Password spraying', ok: false }));
    expect(wrongAttack.why).toBe('replay why spraying why');
  });

  it('grades a typed command by what it does, so any command that does the job counts and an echo does not', () => {
    const model = gradeQuestion(cli, { picks: ['grep -c Failed /var/log/auth.log', 'sudo chmod 600 /srv/a.conf', 'tail -f /var/log/auth.log'] });
    expect(model.correct).toBeTrue();
    expect(model.parts.every(p => p.mono)).toBeTrue();

    const other = gradeQuestion(cli, { picks: ['grep Failed /var/log/auth.log | wc -l', 'sudo chmod u=rw,go= /srv/a.conf', 'tail -f /var/log/auth.log'] });
    expect(other.correct).toBeTrue();
    expect(other.parts[0].expected).toBe('grep Failed /var/log/auth.log | wc -l');
    expect(other.parts[0].why).toContain('The model answer was grep -c Failed /var/log/auth.log');

    const wrong = gradeQuestion(cli, { picks: ['echo 2', 'chmod 600 /srv/a.conf', 'head -n 1 /var/log/auth.log'] });
    expect(wrong.parts.map(p => p.ok)).toEqual([false, false, false]);
    expect(isAnswered(cli, { picks: ['grep -c Failed /var/log/auth.log', '', 'tail -f /var/log/auth.log'] })).toBeFalse();
  });

  it('grades an investigation on its hosts and its flows equally, with no credit for picking every flow', () => {
    // Host answers sit at the host's own index; the outside address is not classified.
    expect(gradeQuestion(investigate, { picks: ['', 'Infected', 'Clean'], lines: [0, 2] }).correct).toBeTrue();
    expect(gradeQuestion(investigate, { picks: ['', 'Infected', 'Infected'], lines: [0, 2] }).earned).toBe(2.25);
    expect(gradeQuestion(investigate, { picks: ['', 'Infected', 'Clean'], lines: [0, 1, 2, 3] }).earned).toBe(1.5);
    expect(isAnswered(investigate, { picks: ['', 'Infected', 'Clean'] })).toBeFalse();
    expect(isAnswered(investigate, { picks: ['', 'Infected', ''], lines: [0] })).toBeFalse();
    expect(isAnswered(investigate, { picks: ['', 'Infected', 'Clean'], lines: [0] })).toBeTrue();
  });

  it('counts a log PBQ as answered once a line and an attack are picked', () => {
    expect(isAnswered(logs, { lines: [1] })).toBeFalse();
    expect(isAnswered(logs, { choices: [1] })).toBeFalse();
    expect(isAnswered(logs, { lines: [1], choices: [0] })).toBeTrue();
  });

  it('marks a typed port by its value, however it was written', () => {
    const right = (port: string, answer = '443') => normalizePort(port) === normalizePort(answer);
    for (const typed of ['443', ' 443 ', '0443', '443/tcp', 'TCP 443', 'tcp/443', 'port 443', 'Port: 443', '443 TCP']) expect(right(typed)).withContext(typed).toBeTrue();
    for (const typed of ['any', 'ANY', '*', 'all']) expect(right(typed, 'Any')).withContext(typed).toBeTrue();
    for (const typed of ['n/a', 'N/A', 'none', 'not applicable']) expect(right(typed, 'Not applicable')).withContext(typed).toBeTrue();
    for (const typed of ['16384-32767', '16384 - 32767', '16384–32767', '16384 to 32767']) expect(right(typed, '16384-32767')).withContext(typed).toBeTrue();
    expect(right('udp 49152-65535', '49152-65535')).toBeTrue();
    for (const typed of ['80', '4430', 'https', '', 'any', 'tcp', 'port', '443/tcp 80']) expect(right(typed)).withContext(typed).toBeFalse();

    const fw = gradeQuestion(firewall, { cells: [{ Port: ' 0443', Action: 'Allow' }, { Port: 'any', Action: 'Deny' }] });
    expect(fw.correct).toBeTrue();
    expect(gradeQuestion(firewall, { cells: [{ Port: 'https', Action: 'Allow' }, { Port: 'any', Action: 'Deny' }] }).parts[0].ok).toBeFalse();
  });

  it('does not count a port of only spaces as filled in', () => {
    expect(isAnswered(firewall, { cells: [{ Port: '443', Action: 'Allow' }, { Port: '  ', Action: 'Deny' }] })).toBeFalse();
    expect(isAnswered(firewall, { cells: [{ Port: '443', Action: 'Allow' }, { Port: 'Any', Action: 'Deny' }] })).toBeTrue();
  });

  it('only counts a PBQ as answered when every part is filled', () => {
    expect(isAnswered(firewall, { cells: [{ Port: '443', Action: 'Allow' }] })).toBeFalse();
    expect(isAnswered(match, { picks: ['X', 'Y'] })).toBeTrue();
    expect(isAnswered(order, undefined)).toBeFalse();
  });

  it('counts "Select TWO" as answered only once two are picked', () => {
    expect(isAnswered(multi, { choices: [0] })).toBeFalse();
    expect(isAnswered(multi, { choices: [0, 3] })).toBeTrue();
    expect(gradeQuestion(multi, { choices: [0] }).correct).toBeFalse();
  });

  it('gives an ordering task left as dealt no credit, even if some steps start in place', () => {
    const untouched = gradeQuestion(order, undefined, { id: 'order', itemOrder: [0, 2, 1, 3] });
    expect(untouched.earned).toBe(0);
    expect(untouched.answered).toBeFalse();
    expect(untouched.parts.every(p => !p.ok && p.given === '(blank)')).toBeTrue();
  });

  it('scales the score from 100 to 900 and passes at 750', () => {
    expect(scaledScore(0)).toBe(100);
    expect(scaledScore(1)).toBe(900);
    const p = [single('a', 1), single('b', 1), single('c', 1), single('d', 1)];
    const items = p.map(q => ({ id: q.id }));
    const pass = gradeExam(p, items, { a: { choices: [0] }, b: { choices: [0] }, c: { choices: [0] }, d: { choices: [0] } });
    expect(pass.scaled).toBe(900);
    expect(pass.passed).toBeTrue();
    const fail = gradeExam(p, items, { a: { choices: [0] }, b: { choices: [0] }, c: { choices: [0] } });
    expect(fail.scaled).toBe(700);
    expect(fail.scaled < PASSING_SCALED).toBeTrue();
    expect(fail.passed).toBeFalse();
    expect(fail.byDomain[1]).toEqual({ earned: 3, max: 4 });
  });
});
