/**
 * Guards the practice exam pool (public/data/practice-exam.json).
 *
 * Every option, firewall rule, match prompt and ordering step carries its own explanation, because the review
 * explains what the learner picked as well as the right answer. Options are shuffled at run time, so nothing may
 * refer to a letter or to another option, and the correct option must not be a giveaway by being the longest.
 */
import { EXAM_SPECS, buildExam, normalizePort } from './exam-engine';
import { QuestionRecord, recordQuestion, weakSpots } from './progress';
import { RETIRED_TOPICS } from '../components/networking/lessons/retired-topics';
import { LESSON_META } from '../components/networking/lessons/lesson-index';
import { LESSON_BODIES } from '../components/networking/lessons/lessons';
import { ChoiceQuestion, ExamDomain, ExamQuestion, NO_ATTACK, OBJECTIVE_NAMES, isPbq } from '../models/exam.model';
import { PORTS } from '../components/reference/reference-data';
import { portNumbers } from '../components/ports/firewall-scenarios';
import { checkCommand, runOnHost } from '../components/soc/engine/host-world';
import { ATTACK_CHOICES } from '../components/practice-exam/drills/log-drills';

describe('practice exam pool', () => {
  let pool: ExamQuestion[];
  const words = (text: string) => text.trim().split(/\s+/).length;
  const choicesOf = (pool: ExamQuestion[]) => pool.filter((q): q is ChoiceQuestion => q.kind === 'single' || q.kind === 'multi');

  beforeAll(async () => {
    const response = await fetch('/data/practice-exam.json');
    expect(response.ok).toBeTrue();
    pool = (await response.json()) as ExamQuestion[];
  });

  it('has unique ids, a domain, an objective in that domain and a takeaway', () => {
    const problems: string[] = [];
    const ids = new Set<string>();
    for (const q of pool) {
      if (ids.has(q.id)) problems.push(`${q.id}: duplicate id`);
      ids.add(q.id);
      if (![1, 2, 3, 4, 5].includes(q.domain)) problems.push(`${q.id}: bad domain`);
      if (!new RegExp(`^${q.domain}\\.\\d$`).test(q.objective)) problems.push(`${q.id}: objective ${q.objective}`);
      if (words(q.takeaway) < 8) problems.push(`${q.id}: short takeaway`);
      if (words(`${q.scenario ?? ''} ${q.stem}`) < 12) problems.push(`${q.id}: short stem`);
    }
    expect(problems).toEqual([]);
  });

  it('has enough questions for a full exam in every domain, plus enough PBQs', () => {
    const spec = EXAM_SPECS.full;
    expect(pool.filter(isPbq).length).toBeGreaterThanOrEqual(spec.pbqs * 2);
    for (const d of [1, 2, 3, 4, 5] as ExamDomain[]) {
      expect(pool.filter(q => !isPbq(q) && q.domain === d).length).withContext(`domain ${d}`).toBeGreaterThanOrEqual(spec.perDomain[d]);
    }
    expect(pool.some(q => q.kind === 'firewall')).toBeTrue();
    expect(pool.some(q => q.kind === 'order')).toBeTrue();
    expect(pool.some(q => q.kind === 'match')).toBeTrue();
    expect(pool.filter(q => q.kind === 'cli').length).toBeGreaterThanOrEqual(5);
    expect(pool.filter(q => q.kind === 'investigate').length).toBeGreaterThanOrEqual(4);
  });

  it('asks every objective at least once in every full exam and quick set', () => {
    const objectives = Object.keys(OBJECTIVE_NAMES);
    expect(objectives.length).toBe(28);
    const byId = new Map(pool.map(q => [q.id, q]));
    for (const length of ['full', 'quick'] as const) {
      for (let seed = 1; seed <= 25; seed++) {
        // The multiple choice alone covers them all; the PBQs come on top.
        const asked = new Set(buildExam(pool, length, seed).slice(EXAM_SPECS[length].pbqs).map(i => byId.get(i.id)!.objective));
        expect(objectives.filter(o => !asked.has(o))).withContext(`${length} seed ${seed}`).toEqual([]);
      }
    }
  });

  it('fills a domain exam for every domain, asking every objective of the domain each time', () => {
    const byId = new Map(pool.map(q => [q.id, q]));
    const spec = EXAM_SPECS.domain;
    for (const d of [1, 2, 3, 4, 5] as ExamDomain[]) {
      const own = pool.filter(q => q.domain === d);
      const objectives = Object.keys(OBJECTIVE_NAMES).filter(o => o.startsWith(`${d}.`));
      for (let seed = 1; seed <= 25; seed++) {
        const items = buildExam(own, 'domain', seed).map(i => byId.get(i.id)!);
        expect(items.length).withContext(`domain ${d}`).toBe(spec.pbqs + spec.choices);
        expect(items.slice(0, spec.pbqs).every(isPbq)).withContext(`domain ${d}`).toBeTrue();
        const asked = new Set(items.slice(spec.pbqs).map(q => q.objective));
        expect(objectives.filter(o => !asked.has(o))).withContext(`domain ${d} seed ${seed}`).toEqual([]);
      }
    }
  });

  it('is large enough that back to back exams are mostly new questions', () => {
    // At least four full exams' worth per domain before the rotation has to repeat anything.
    for (const d of [1, 2, 3, 4, 5] as ExamDomain[]) {
      const n = pool.filter(q => !isPbq(q) && q.domain === d).length;
      expect(n).withContext(`domain ${d}`).toBeGreaterThanOrEqual(EXAM_SPECS.full.perDomain[d] * 4);
    }
    expect(pool.filter(isPbq).length).toBeGreaterThanOrEqual(40);
    expect(pool.filter(q => q.kind === 'firewall').length).toBeGreaterThanOrEqual(8);
  });

  it('has enough networking questions for the drill, each linked to a real lesson', () => {
    // A question may also be tagged with a hands-on lab source, whose parts now sit in modules (RETIRED_TOPICS).
    const slugs = new Set([...LESSON_META.map(l => l.slug), ...Object.keys(RETIRED_TOPICS)]);
    expect(pool.filter(q => q.lesson && !slugs.has(q.lesson)).map(q => q.id)).toEqual([]);
    const networking = new Set(LESSON_META.filter(l => l.track === 'networking').map(l => l.slug));
    const linked = pool.filter(q => q.lesson && networking.has(q.lesson));
    expect(linked.filter(q => !isPbq(q)).length).toBeGreaterThanOrEqual(EXAM_SPECS.network.choices);
    expect(linked.filter(isPbq).length).toBeGreaterThanOrEqual(EXAM_SPECS.network.pbqs);
    expect(linked.some(q => q.kind === 'firewall')).toBeTrue();
  });

  it('has PBQs for every lesson that offers exam-level PBQ practice', () => {
    for (const [slug, body] of Object.entries(LESSON_BODIES)) {
      for (const b of body.blocks) {
        if (b.type !== 'pbqs') continue;
        expect(pool.filter(q => isPbq(q) && (q.practice ?? q.lesson) === b.lesson).length).withContext(`${slug} offers ${b.lesson}`).toBeGreaterThan(0);
      }
    }
  });

  it('moves a PBQ only to a lesson that offers exam-level PBQ practice', () => {
    const offered = new Set(Object.values(LESSON_BODIES).flatMap(body => body.blocks.filter(b => b.type === 'pbqs').map(b => b.lesson)));
    expect(pool.filter(q => isPbq(q) && q.practice && !offered.has(q.practice)).map(q => q.id)).toEqual([]);
  });

  it('gives single answer questions four options with one correct, and multi select the count its stem asks for', () => {
    const problems: string[] = [];
    for (const q of choicesOf(pool)) {
      const correct = q.options.filter(o => o.correct).length;
      if (q.kind === 'single' && (q.options.length !== 4 || correct !== 1)) problems.push(q.id);
      if (q.kind === 'multi') {
        const asked = /Select (TWO|THREE)/.exec(q.stem)?.[1];
        if (!asked || correct !== (asked === 'TWO' ? 2 : 3) || q.options.length < 5) problems.push(q.id);
      }
      if (new Set(q.options.map(o => o.text.toLowerCase())).size !== q.options.length) problems.push(`${q.id}: duplicate option`);
    }
    expect(problems).toEqual([]);
  });

  it('explains every option and never refers to letters or other options', () => {
    const problems: string[] = [];
    const crossRef = /\b(all|none|both) of the above\b|\boption [A-H]\b|\b[A-H] and [A-H]\b/i;
    for (const q of choicesOf(pool)) {
      for (const o of q.options) {
        if (words(o.why) < 8) problems.push(`${q.id}: short why on "${o.text}"`);
        if (crossRef.test(o.text) || crossRef.test(o.why)) problems.push(`${q.id}: cross reference`);
        if (/\.$/.test(o.text)) problems.push(`${q.id}: trailing period`);
      }
    }
    expect(problems).toEqual([]);
  });

  it('keeps PBQ answers inside their choices and explains every row, prompt and step', () => {
    const problems: string[] = [];
    for (const q of pool) {
      if (q.kind === 'firewall') {
        if (q.rows.length !== q.requirements.length) problems.push(`${q.id}: rows and requirements differ`);
        if (!q.choices['Protocol']?.includes('ICMP')) problems.push(`${q.id}: ICMP missing from the Protocol list`);
        q.rows.forEach((row, r) => {
          for (const c of q.columns) if (!q.choices[c]?.includes(row.answer[c])) problems.push(`${q.id}: rule ${r + 1} ${c}`);
          // Ports are typed, so the answer has to be something a learner can write.
          if (!/^(any|not applicable|\d+(-\d+)?)$/.test(normalizePort(row.answer['Port'] ?? 'any'))) problems.push(`${q.id}: rule ${r + 1} port`);
          if (words(row.why) < 8) problems.push(`${q.id}: rule ${r + 1} why`);
        });
      } else if (q.kind === 'match') {
        // When each answer is used once, a spare chip keeps the last answer from being given away.
        const answers = new Set(q.prompts.map(p => p.answer));
        if (q.choices && !q.prompts.some(p => p.choices) && answers.size === q.prompts.length && q.choices.length <= answers.size) {
          problems.push(`${q.id}: needs a spare answer`);
        }
        q.prompts.forEach(p => {
          if (!(p.choices ?? q.choices ?? []).includes(p.answer)) problems.push(`${q.id}: ${p.label}`);
          if (words(p.why) < 8) problems.push(`${q.id}: ${p.label} why`);
        });
      } else if (q.kind === 'order') {
        if (q.items.length < 4) problems.push(`${q.id}: too few steps`);
        q.items.forEach(it => { if (words(it.why) < 8) problems.push(`${q.id}: ${it.text} why`); });
      } else if (q.kind === 'logs') {
        // Picking every line or none must never pay, so each log needs both kinds, and enough lines to choose from.
        const bad = q.lines.filter(l => l.malicious).length;
        if (q.lines.length < 6 || bad < 2 || q.lines.length - bad < 2) problems.push(`${q.id}: needs 6+ lines, 2+ malicious, 2+ normal`);
        if (new Set(q.lines.map(l => l.text)).size !== q.lines.length) problems.push(`${q.id}: repeated line`);
        q.lines.forEach((l, i) => { if (words(l.why) < 8) problems.push(`${q.id}: line ${i + 1} why`); });
        if (q.attacks.length < 4 || q.attacks.filter(a => a.correct).length !== 1) problems.push(`${q.id}: needs 4+ attacks, one correct`);
        // Every log offers No attack detected (wrong here, since each written log has an attack), so seeing it gives nothing away.
        if (q.attacks.filter(a => a.text === NO_ATTACK && !a.correct).length !== 1) problems.push(`${q.id}: needs No attack detected once`);
        // Logs list as many choices as the generated ones (the phishing emails keep their shorter list of social engineering types).
        if (!q.id.startsWith('pbq6-email') && q.attacks.length !== ATTACK_CHOICES) problems.push(`${q.id}: needs ${ATTACK_CHOICES} choices`);
        if (new Set(q.attacks.map(a => a.text)).size !== q.attacks.length) problems.push(`${q.id}: repeated attack`);
        q.attacks.forEach(a => { if (words(a.why) < 8) problems.push(`${q.id}: ${a.text} why`); });
        if (!q.source.trim()) problems.push(`${q.id}: no source`);
      } else if (q.kind === 'cli') {
        // Each typed model answer must pass its own check and do something: print output, or change the machine.
        q.tasks.forEach((t, i) => {
          const untouched = runOnHost(q.world, 'true', t.before).signature;
          if (words(t.why) < 8) problems.push(`${q.id}: task ${i + 1} why`);
          if (t.options) {
            if (t.options.length !== 4 || new Set(t.options).size !== 4 || !t.options.includes(t.answer)) problems.push(`${q.id}: task ${i + 1} options`);
            // An option that is another task's answer would give that task away.
            if (t.options.some(o => q.tasks.some((u, j) => j !== i && (u.answer === o || u.alt?.includes(o))))) problems.push(`${q.id}: task ${i + 1} gives away another`);
            return;
          }
          const run = runOnHost(q.world, t.answer, t.before);
          if (!checkCommand(q.world, t, t.answer)) problems.push(`${q.id}: task ${i + 1} model answer fails`);
          for (const alt of t.alt ?? []) if (!checkCommand(q.world, t, alt)) problems.push(`${q.id}: task ${i + 1} alt ${alt} fails`);
          if (t.check === 'state' ? run.signature === untouched : !run.out.trim()) problems.push(`${q.id}: task ${i + 1} does nothing`);
          if (checkCommand(q.world, t, `echo ${JSON.stringify(run.out.trim().split('\n')[0] ?? '')}`)) problems.push(`${q.id}: task ${i + 1} passes an echo`);
        });
        if (q.tasks.filter(t => !t.options).length < 3) problems.push(`${q.id}: needs 3+ typed tasks`);
      } else if (q.kind === 'investigate') {
        const zones = new Set(q.zones.map(z => z.name));
        if (new Set(q.hosts.map(h => h.id)).size !== q.hosts.length) problems.push(`${q.id}: repeated host id`);
        for (const h of q.hosts) {
          if (!zones.has(h.zone)) problems.push(`${q.id}: ${h.name} zone`);
          if (!h.panels.length && !h.shell) problems.push(`${q.id}: ${h.name} shows nothing`);
          if (h.answer && (!q.classes?.includes(h.answer) || words(h.why ?? '') < 8)) problems.push(`${q.id}: ${h.name} class or why`);
        }
        const graded = q.hosts.filter(h => h.answer);
        // Classifying needs every class in play, so "all clean" or "all infected" never pays.
        if (q.classes && (graded.length < 6 || q.classes.some(c => !graded.some(h => h.answer === c)))) problems.push(`${q.id}: classes`);
        if (!q.classes && !q.flows) problems.push(`${q.id}: nothing to answer`);
        if (q.hosts.filter(h => h.shell).length > 2) problems.push(`${q.id}: more terminals than fit`);
        if (q.flows) {
          const lines = q.flows.lines, bad = lines.filter(l => l.malicious).length;
          if (lines.length < 6 || bad < 2 || lines.length - bad < 2) problems.push(`${q.id}: needs 6+ flows, 2+ malicious, 2+ normal`);
          if (new Set(lines.map(l => l.text)).size !== lines.length) problems.push(`${q.id}: repeated flow`);
          lines.forEach((l, i) => { if (words(l.why) < 8) problems.push(`${q.id}: flow ${i + 1} why`); });
        }
      }
    }
    expect(problems).toEqual([]);
  });

  it('only asks a firewall table for ports the Ports trainer teaches', () => {
    // The learner studies ports in the trainer; a PBQ must never need one it has not taught (SRTP did once).
    const taught = new Set(PORTS.flatMap(e => portNumbers(e.port)));
    for (const q of pool) {
      if (q.kind !== 'firewall') continue;
      q.rows.forEach((r, i) => {
        const port = normalizePort(r.answer['Port'] ?? '');
        if (!/^\d+(-\d+)?$/.test(port)) return;
        for (const n of port.split('-').map(Number)) expect(taught.has(n)).withContext(`${q.id} rule ${i + 1}: ${n}`).toBeTrue();
      });
    }
  });

  it('keeps every PBQ to real-exam size', () => {
    // Real firewall tables have five or six rules; the Linux PBQ reported from the real exam took four commands.
    // An investigation asks one thing: pick the flows, or classify the hosts (each is a whole PBQ on the real exam).
    const problems: string[] = [];
    for (const q of pool) {
      if (q.kind === 'firewall' && q.rows.length > 6) problems.push(`${q.id}: ${q.rows.length} rules`);
      if (q.kind === 'cli' && q.tasks.length > 5) problems.push(`${q.id}: ${q.tasks.length} commands`);
      if (q.kind === 'investigate' && !!q.flows === q.hosts.some(h => h.answer)) problems.push(`${q.id}: asks for flows and classes, or neither`);
      if (q.kind === 'match' && q.prompts.length > 10) problems.push(`${q.id}: ${q.prompts.length} prompts`);
      if (q.kind === 'order' && q.items.length > 7) problems.push(`${q.id}: ${q.items.length} steps`);
    }
    expect(problems).toEqual([]);
  });

  it('names every acronym on CompTIA\'s SY0-701 list in a question or its options', async () => {
    // The real exam may use any acronym on CompTIA's list, often as a bare option, so each must turn up somewhere other
    // than an explanation. The acronym deck also holds these, which are not on CompTIA's list.
    const notOnList = new Set(['AD', 'BLE', 'C2', 'CAB', 'CCPA', 'CI/CD', 'CIDR', 'CIS', 'CMDB', 'CPU', 'CSF', 'CSIRT', 'CWE',
      'DH', 'DMZ', 'DNSSEC', 'DR', 'DRM', 'DSS', 'ECDH', 'EF', 'EMM', 'EOL', 'EOS', 'ERM', 'FISMA', 'FedRAMP', 'GRC', 'HIPAA',
      'IPv4', 'IPv6', 'IRM', 'ITAM', 'ITIL', 'KMS', 'LDAPS', 'MAM', 'MDR', 'MITM', 'NDR', 'NIC', 'NOC', 'NVD', 'NetFlow', 'OIDC',
      'OSI', 'OWASP', 'PCI', 'RCA', 'RCE', 'RF', 'RFC', 'RMF', 'SCSI', 'SMB', 'SOX', 'SSID', 'STIG', 'TCP', 'TTPs', 'UEBA',
      'WPA2', 'WPA3', 'XCCDF', 'XaaS', 'ZTNA']);
    // How the questions spell a few of them.
    const spelled: Record<string, string[]> = {
      'IPSec': ['IPsec'], 'OAUTH': ['OAuth'], 'BASH': ['bash', 'Bash'], 'SE Linux': ['SELinux'], 'TOC': ['TOC/TOU'], 'TOU': ['TOC/TOU'],
    };
    const deck = (await (await fetch('/data/acronyms.json')).json()) as { acronym: string }[];
    const explanation = new Set(['why', 'takeaway', 'teach', 'id', 'objective', 'lesson', 'kind', 'practice', 'icon', 'style']);
    const texts: string[] = [];
    const walk = (v: unknown, key = ''): void => {
      if (explanation.has(key)) return;
      if (typeof v === 'string') texts.push(v);
      else if (Array.isArray(v)) v.forEach(x => walk(x, key));
      else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, k);
    };
    pool.forEach(q => walk(q));
    const text = texts.join('\n');
    const named = (s: string) => new RegExp(`(?<![A-Za-z0-9])${s.replace(/[.*+?^${}()|[\]\\/&]/g, '\\$&')}(?:s|es)?(?![A-Za-z0-9])`).test(text);
    const missing = deck.map(a => a.acronym).filter(a => !notOnList.has(a) && !named(a) && !(spelled[a] ?? []).some(named));
    expect(missing).toEqual([]);
  });

  it('gives nothing away by option length', () => {
    // Where the correct answer ranks by length: 0 when every distractor is shorter, 3 when none is. Each rank should
    // come up about a quarter of the time, so neither "pick the longest" nor "never the longest" pays.
    const singles = choicesOf(pool).filter(q => q.kind === 'single');
    const ranks = [0, 0, 0, 0];
    const outsized: string[] = [];
    for (const q of singles) {
      const correct = q.options.find(o => o.correct)!.text.length;
      const others = q.options.filter(o => !o.correct).map(o => o.text.length);
      ranks[others.filter(n => n >= correct).length]++;
      if (correct > 1.5 * Math.max(...others)) outsized.push(q.id);
    }
    const share = ranks.map(n => n / singles.length);
    expect(share[0]).withContext('correct answer is the longest').toBeGreaterThanOrEqual(0.15);
    share.forEach((s, rank) => expect(s).withContext(`length rank ${rank}`).toBeLessThanOrEqual(0.35));
    expect(outsized).withContext('correct answer far longer than every distractor').toEqual([]);

    // In a multiple-select question, the right options must not simply be the longest ones.
    const multis = choicesOf(pool).filter(q => q.kind === 'multi');
    const longestSet = multis.filter(q => {
      const right = q.options.filter(o => o.correct).map(o => o.text.length);
      const wrong = q.options.filter(o => !o.correct).map(o => o.text.length);
      return Math.min(...right) > Math.max(...wrong);
    });
    expect(longestSet.length / multis.length).withContext(longestSet.map(q => q.id).join(', ')).toBeLessThanOrEqual(0.15);
  });

  it('gives a weak-spots exam a new question on the topic of every missed one, and never the missed one', () => {
    const now = Date.UTC(2026, 11, 31);
    // A learner who missed every seventh question and got the rest of every third one right.
    const questions: Record<string, QuestionRecord> = {};
    pool.forEach((q, i) => {
      if (i % 7 === 0) questions[q.id] = recordQuestion(undefined, false, now);
      else if (i % 3 === 0) questions[q.id] = recordQuestion(undefined, true, now);
    });
    const missed = pool.filter(q => questions[q.id]?.last === false);
    const { ranks, ready } = weakSpots(questions, pool, isPbq, now);
    expect(ready).toBeTrue();
    expect(missed.filter(q => ranks.has(q.id)).map(q => q.id)).withContext('missed questions asked again').toEqual([]);
    const standIns = pool.filter(q => (ranks.get(q.id) ?? 9) <= 1);
    const samePart = (q: ExamQuestion) => standIns.some(s => s.teach === q.teach && isPbq(s) === isPbq(q));
    const sameObjective = (q: ExamQuestion) => standIns.some(s => s.objective === q.objective);
    expect(missed.filter(q => !sameObjective(q)).map(q => q.id)).withContext('missed with no stand-in').toEqual([]);
    // Nearly every missed question gets one from its own lesson part; the rest fall back to its objective.
    expect(missed.filter(samePart).length / missed.length).toBeGreaterThan(0.8);
    const items = buildExam(pool.filter(q => ranks.has(q.id)), 'weak', 7, {}, ranks);
    expect(items.some(it => missed.some(q => q.id === it.id))).toBeFalse();
  });
});
