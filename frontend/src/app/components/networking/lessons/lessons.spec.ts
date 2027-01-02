import { LAB_HIDDEN, LAB_OPTIONS, LAB_SPREAD, LabCase, LabRound, evidence } from '../blocks/malware-lab';
import { LABS } from '../blocks/labs';
import { DNS_CASES, DNS_OPTIONS } from '../blocks/dns-lab';
import { DDOS_CHALLENGES, DEFENCES as DDOS_DEFENCES, DefenceId, METHODS, ddosMet, runDdos } from '../blocks/ddos';
import { MISSIONS as ONPATH_MISSIONS, OnpathAction, START as ONPATH_START, act } from '../blocks/onpath';
import { GUARDS, ITEMS, REPLAY_MISSIONS, ReplayMission, TARGETS, missionsFor, replay } from '../blocks/replay';
import { CMDS, CmdId, FixId, PRIV_MISSIONS, PRIV_START, PrivState, run, toggleFix } from '../blocks/privesc';
import { CSRF_MISSIONS, CsrfGuard, CsrfMission, PAYLOADS, PayloadId, SSRF_MISSIONS, SsrfMission, SsrfTrial, csrf, csrfMissions, preview, ssrfMissions } from '../blocks/forgery';
import { FilterId, RunAs, TRAV_MISSIONS, TravMission, download, normalize, travMissions } from '../blocks/traversal';
import { CHALLENGES, CONTROLS as DEFENCES, ControlId, judge, simulate } from '../blocks/outbreak';
import { RACE_MISSIONS, ROUNDS as RACE_ROUNDS, RaceMission, allOrders, raceMissions, runOrder } from '../blocks/race';
import { DISPOSAL_MISSIONS, ITEMS as DISPOSAL_ITEMS, METHODS as DISPOSAL_METHODS, Picks, disposalMissions, judge as judgeDisposal } from '../blocks/disposal';
import { Playbook, SOAR_MISSIONS, START as SOAR_START, runDay, soarMissions } from '../blocks/soar';
import { CLAUSES, CONTRACT_MISSIONS, ContractMission, DOCS as CONTRACT_DOCS, contractMissions, runContract } from '../blocks/contract';
import { HOSTS as RECON_HOSTS, RECON_MISSIONS, ReconMission, Step as ReconStep, reconMissions, replay as replayRecon } from '../blocks/recon';
import { AWARENESS_MISSIONS, AwarenessMission, Program, TOPICS as AWARENESS_TOPICS, awarenessMissions, runYear } from '../blocks/awareness';
import { CHANGES, CHANGE_MISSIONS, ChangeMission, ChangePicks, changeMissions, changeResult } from '../blocks/changes';
import { ATTEMPTS, SITE_BUDGET, SITE_CONTROLS, SITE_MISSIONS, SiteControl, SiteMission, runSite, siteMissions, spend } from '../blocks/site';
import { CLOUD_MISSIONS, CloudMission, CloudPlan, MODELS, WORKLOADS, cloudMissions } from '../blocks/cloud';
import { DATA_CHOICES, DATA_MISSIONS, DataMission, DataPicks, dataMissions, safeInBreach, works } from '../blocks/dataprot';
import { DR_BUDGET, DR_MISSIONS, DrMission, DrPlan, drCost, drMissions, runDr } from '../blocks/drtest';
import { ATTACKS as TUNING_ATTACKS, CAPACITY, TUNING_MISSIONS, TuningMission, TuningPlan, runTuning, tuningMissions } from '../blocks/tuning';
import { APPETITE, REGISTER_MISSIONS, RESPONSES, RISKS, Register, RegisterMission, registerMissions, reviewRegister, score } from '../blocks/register';
import { PickLabDef, allOptions, everyChoice, pickClean, pickCost, pickMissions, pickToggle, runPick } from '../blocks/picklab';
import { PICKLABS } from '../blocks/picklabs';
import { Ap, CHANNELS, SPOTS, cleanAps, overlaps, runSurvey, surveyMissions } from '../blocks/survey';
import { BIRTHDAY_MISSIONS, FAIR, UNFAIR, birthdayMissions, fingerprint, pairSearch, targetSearch, variant } from '../blocks/birthday';
import { ATTACK, Defence, FIXED, OVERFLOW_MISSIONS, overflowMissions, randomLayout, run as runOverflow, write as writeOverflow } from '../blocks/overflow';
import { Block, CIA_GOALS } from '../networking.model';
import { mcq } from './dsl';
import { LESSON_META, TRACK_ORDER, lessonBySlug, lessonsForCard, trackLessons } from './lesson-index';
import { LESSON_BODIES, getLesson, lessonsByObjective, tryLinks } from './lessons';
import { LAB_SOURCES, handsOn } from './hands-on';
import { RETIRED_LESSONS, RETIRED_TOPICS } from './retired-topics';
import { isHandsOn, lessonMinutes, lessonParts, partObjectives } from './parts';
import { OBJECTIVE_OUTLINES } from '../../../content/objectives';
import { ObjectiveTopic, abbreviations, buildObjectives, collectText, mentions, normalize as normalizeText, topicNames } from '../../../utils/coverage';
import { decidePolicy } from '../blocks/policy-playground.component';
import { CVSS_TASKS, cvssScore, severity, vectorString } from '../blocks/cvss-calc.component';
import { CATEGORIES, CONTROLS, TRICKY_CONTROLS, TYPES } from '../blocks/control-sorter.component';
import { MAILS } from '../blocks/email-inspector.component';
import { CIA_ATTACKS, CIA_CONTROLS, isRight } from '../blocks/cia-sorter.component';

describe('mcq', () => {
  it('keeps the right answer pointing at the right option', () => {
    const q = mcq('Which?', 'right', ['a', 'b', 'c'], 'because');
    expect(q.options.length).toBe(4);
    expect(q.options[q.answer]).toBe('right');
  });

  it('shuffles the same way every time', () => {
    const first = mcq('Same question', 'right', ['a', 'b', 'c'], 'x').options;
    const second = mcq('Same question', 'right', ['a', 'b', 'c'], 'x').options;
    expect(first).toEqual(second);
  });

  it('does not always put the right answer in the same slot', () => {
    const slots = new Set<number>();
    for (let i = 0; i < 40; i++) slots.add(mcq(`Question number ${i}`, 'right', ['a', 'b', 'c'], 'x').answer);
    expect(slots.size).toBeGreaterThan(2);
  });
});

describe('lesson list', () => {
  it('numbers each section\'s lessons 1..n in order, with slugs unique across both', () => {
    for (const track of TRACK_ORDER) {
      const list = trackLessons(track);
      expect(list.length).withContext(track).toBeGreaterThan(0);
      expect(list.map(l => l.number)).withContext(track).toEqual(list.map((_, i) => i + 1));
    }
    expect(new Set(LESSON_META.map(l => l.slug)).size).toBe(LESSON_META.length);
  });

  it('has a body for every lesson and none left over', () => {
    expect(Object.keys(LESSON_BODIES).sort()).toEqual(LESSON_META.map(l => l.slug).sort());
    for (const meta of LESSON_META) expect(getLesson(meta.slug)?.title).toBe(meta.title);
  });

  it('returns nothing for an unknown lesson', () => {
    expect(getLesson('nope')).toBeUndefined();
    expect(getLesson(null)).toBeUndefined();
    expect(lessonBySlug('nope')).toBeUndefined();
  });

  it('can find the lessons for a flashcard', () => {
    expect(lessonsForCard('acr', 'VLAN').map(l => l.slug)).toContain('vlans');
    expect(lessonsForCard('term', 'Hardening').map(l => l.slug)).toContain('hardening');
    expect(lessonsForCard('acr', 'No such card')).toEqual([]);
  });

  it('points a card at the lesson it is mainly about first', () => {
    const first = (kind: 'acr' | 'term', name: string) => lessonsForCard(kind, name)[0]?.slug;
    expect(first('acr', 'VLAN')).toBe('vlans');
    expect(first('acr', 'DNS')).toBe('helpers');
    expect(first('acr', 'ARP')).toBe('helpers');
    expect(first('acr', 'TCP')).toBe('layers');
    expect(first('term', 'Hardening')).toBe('hardening');
    expect(first('term', 'Firewall')).toBe('security-devices');
    expect(first('term', 'Port security')).toBe('devices');
    expect(first('term', 'DNS poisoning')).toBe('helpers');
    expect(first('term', 'ARP poisoning')).toBe('helpers');
    expect(first('term', 'Switch')).toBe('devices');
    expect(first('term', 'Router')).toBe('devices');
    expect(first('term', 'Subnet')).toBe('addresses');
    expect(first('term', 'Default gateway')).toBe('addresses');
    expect(first('term', 'Network port')).toBe('layers');
    expect(first('term', 'Three-way handshake')).toBe('layers');
    expect(first('term', 'Trunk port')).toBe('vlans');
    expect(first('term', 'Encapsulation')).toBe('layers');
    expect(first('term', 'Screened subnet')).toBe('security-devices');
    expect(first('term', 'Stateful inspection')).toBe('security-devices');
    expect(first('term', 'Network segmentation')).toBe('vlans');
    expect(first('acr', 'NAC')).toBe('vlans');
    expect(lessonsForCard('acr', 'TLS').map(l => l.slug)).toContain('web-request');
  });

  it('points cards a module teaches at that module first', () => {
    const first = (kind: 'acr' | 'term', name: string) => lessonsForCard(kind, name)[0]?.slug;
    expect(first('term', 'Hashing')).toBe('cryptography');
    expect(first('term', 'Compensating control')).toBe('control-types');
    expect(first('term', 'Policy Engine')).toBe('security-concepts');
    expect(first('term', 'Data custodian')).toBe('security-governance');
    expect(first('term', 'Data sovereignty')).toBe('protecting-data');
    expect(first('acr', 'RPO')).toBe('resilience');
    expect(first('term', 'Data sanitization')).toBe('asset-management');
    expect(first('acr', 'CVSS')).toBe('vulnerability-management');
    expect(first('acr', 'SIEM')).toBe('monitoring');
    expect(first('acr', 'SAML')).toBe('identity-access');
    expect(first('acr', 'SOAR')).toBe('security-automation');
    expect(first('term', 'Chain of custody')).toBe('responding-to-incidents');
    expect(first('term', 'Typosquatting')).toBe('threat-vectors');
    expect(first('term', 'Responsibility matrix')).toBe('architecture-models');
    expect(first('acr', 'ALE')).toBe('risk-management');
    expect(first('acr', 'MOU')).toBe('third-party-risk');
    expect(first('term', 'Right to be forgotten')).toBe('compliance');
    expect(first('term', 'Purple team')).toBe('audits-assessments');
    expect(first('term', 'Phishing simulation')).toBe('awareness-program');
    expect(first('term', 'Rootkit')).toBe('malicious-activity');
    expect(first('acr', 'HIPS')).toBe('mitigation-techniques');
    expect(first('acr', 'SASE')).toBe('secure-infrastructure');
    expect(first('acr', 'BYOD')).toBe('computing-resources');
    expect(first('acr', 'DMARC')).toBe('enterprise-capabilities');
    expect(first('term', 'Metadata')).toBe('investigation-data');
  });

  it('points cards the hands-on labs practice at the module that now holds the lab', () => {
    const first = (kind: 'acr' | 'term', name: string) => lessonsForCard(kind, name)[0]?.slug;
    expect(first('acr', 'OCSP')).toBe('cryptography');
    expect(first('term', 'Kerberos')).toBe('identity-access');
    expect(first('term', 'Order of volatility')).toBe('responding-to-incidents');
    expect(first('term', 'Differential backup')).toBe('resilience');
    expect(first('term', 'Logic bomb')).toBe('malicious-activity');
    expect(first('term', 'Directory traversal')).toBe('malicious-activity');
    expect(first('term', 'Business email compromise')).toBe('threat-vectors');
  });

  it('links only to flashcards that exist', async () => {
    const [acronyms, terms] = await Promise.all(['acronyms', 'terms'].map(async f => (await fetch(`/data/${f}.json`)).json()));
    const names = new Set([...acronyms.map((a: { acronym: string }) => 'acr:' + a.acronym), ...terms.map((t: { term: string }) => 'term:' + t.term)]);
    const missing = LESSON_META.flatMap(l => l.related.filter(r => !names.has(r.kind + ':' + r.name)).map(r => `${l.slug}: ${r.name}`));
    expect(missing).toEqual([]);
  });

  it('never lets a capstone outrank the lesson a card belongs to', () => {
    const capstones = ['web-request'];
    for (const l of LESSON_META.filter(m => !capstones.includes(m.slug))) {
      for (const card of l.related.slice(0, l.focus)) {
        expect(capstones).withContext(`${card.name} in ${l.slug}`).not.toContain(lessonsForCard(card.kind, card.name)[0].slug);
      }
    }
  });

  it('gives every lesson a summary, an icon, a duration and related cards without repeats', () => {
    for (const l of LESSON_META) {
      expect(l.summary.length).withContext(l.slug).toBeGreaterThan(30);
      // Cards in a row stretch to the tallest, so one long summary leaves the rest of its row with empty space.
      expect(l.summary.split(/\s+/).length).withContext(`${l.slug} summary words`).toBeLessThanOrEqual(32);
      expect(l.icon).withContext(l.slug).toBeTruthy();
      expect(l.minutes).withContext(l.slug).toBeGreaterThan(0);
      expect(l.related.length).withContext(l.slug).toBeGreaterThan(3);
      expect(l.focus).withContext(l.slug + ' focus').toBeLessThanOrEqual(l.related.length);
      const keys = l.related.map(r => r.kind + ':' + r.name);
      expect(new Set(keys).size).withContext(l.slug + ' related cards').toBe(keys.length);
    }
  });
});

describe('lesson content', () => {
  const eachBlock = (visit: (lesson: string, block: Block) => void) => {
    for (const slug of Object.keys(LESSON_BODIES)) for (const b of LESSON_BODIES[slug].blocks) {
      visit(slug, b);
      if (b.type === 'more') for (const inner of b.blocks) visit(slug, inner);
    }
  };

  it('keeps folded-away help to reading, with its own title in each lesson, and out of the lesson time', () => {
    const titles: string[] = [];
    eachBlock((slug, b) => {
      if (b.type !== 'more') return;
      titles.push(`${slug}: ${b.title}`);
      expect(b.blocks.length).withContext(b.title).toBeGreaterThan(0);
      for (const inner of b.blocks) expect(['p', 'list', 'table', 'callout', 'flow', 'nested']).withContext(b.title).toContain(inner.type);
    });
    expect(titles.length).toBeGreaterThan(0);
    expect(new Set(titles).size).toBe(titles.length);
    const body = LESSON_BODIES['risk-management'];
    const without = { ...body, blocks: body.blocks.filter(b => b.type !== 'more') };
    expect(lessonMinutes(body)).toEqual(lessonMinutes(without));
  });

  it('has goals and a self-check of three or four good questions', () => {
    for (const [slug, body] of Object.entries(LESSON_BODIES)) {
      expect(body.goals.length).withContext(slug).toBeGreaterThanOrEqual(3);
      expect(body.check.length).withContext(slug).toBeGreaterThanOrEqual(3);
      expect(body.check.length).withContext(slug).toBeLessThanOrEqual(5);
      for (const q of body.check) {
        expect(q.options.length).withContext(q.question).toBe(4);
        expect(new Set(q.options).size).withContext(q.question).toBe(4);
        expect(q.answer).withContext(q.question).toBeGreaterThanOrEqual(0);
        expect(q.answer).withContext(q.question).toBeLessThan(4);
        expect(q.explanation.length).withContext(q.question).toBeGreaterThan(20);
        // options are reordered, so none may point at another one
        for (const o of q.options) expect(/\b(all|none) of the above\b|\bboth [a-d]\b/i.test(o)).withContext(o).toBeFalse();
      }
    }
  });

  it('opens every lesson with its new words, and reminds later lessons what they build on', () => {
    for (const [slug, body] of Object.entries(LESSON_BODIES)) {
      const glossary = body.blocks.find(b => b.type === 'table' && b.columns[0] === 'Word');
      expect(glossary).withContext(`${slug} has a new words table`).toBeTruthy();
      expect(body.blocks.indexOf(glossary!)).withContext(`${slug} lists its words near the top`).toBeLessThan(3);
      if (slug !== 'start') {
        expect(body.blocks[0].type === 'callout' && body.blocks[0].title === 'From earlier lessons').withContext(`${slug} starts with a recap`).toBeTrue();
      }
    }
  });

  it('gives every guided PBQ a complete answer key with a reason for every part', () => {
    const words = (t: string) => t.trim().split(/\s+/).length;
    eachBlock((slug, b) => {
      if (b.type !== 'pbq') return;
      const q = b.question;
      expect(words(q.takeaway)).withContext(`${slug} ${q.id} takeaway`).toBeGreaterThanOrEqual(8);
      if (q.kind === 'firewall') {
        expect(q.rows.length).withContext(q.id).toBe(q.requirements.length);
        expect(b.given ?? 0).withContext(q.id).toBeLessThan(q.rows.length);
        q.rows.forEach((row, r) => {
          for (const c of q.columns) expect(q.choices[c]).withContext(`${q.id} rule ${r + 1} ${c}`).toContain(row.answer[c]);
          expect(words(row.why)).withContext(`${q.id} rule ${r + 1}`).toBeGreaterThanOrEqual(8);
        });
      } else if (q.kind === 'match') {
        for (const p of q.prompts) {
          expect(p.choices ?? q.choices ?? []).withContext(`${q.id}: ${p.label}`).toContain(p.answer);
          expect(words(p.why)).withContext(`${q.id}: ${p.label}`).toBeGreaterThanOrEqual(8);
        }
      } else {
        expect(q.items.length).withContext(q.id).toBeGreaterThanOrEqual(4);
        for (const it of q.items) expect(words(it.why)).withContext(`${q.id}: ${it.text}`).toBeGreaterThanOrEqual(8);
      }
    });
  });

  it('gives the firewall lesson a guided rule table to fill in', () => {
    expect(LESSON_BODIES['security-devices'].blocks.some(b => b.type === 'pbq' && b.question.kind === 'firewall')).toBeTrue();
  });

  it('gives every key, certificate, scenario, policy and hunt exercise a sound answer key', () => {
    const words = (t: string) => t.trim().split(/\s+/).length;
    eachBlock((slug, b) => {
      if (b.type === 'keys') {
        expect(b.tasks.length).withContext(slug).toBeGreaterThanOrEqual(2);
        for (const t of b.tasks) expect(words(t.why)).withContext(`${slug}: ${t.goal}`).toBeGreaterThanOrEqual(8);
      }
      if (b.type === 'certs') {
        expect(new Set(b.cases.map(c => c.answer)).size).withContext(`${slug} uses several verdicts`).toBeGreaterThan(2);
        for (const c of b.cases) {
          expect(b.options).withContext(`${slug} ${c.name}`).toContain(c.answer);
          expect(c.chain.length).withContext(`${slug} ${c.name}`).toBeGreaterThan(0);
          expect(words(c.why)).withContext(`${slug} ${c.name}`).toBeGreaterThanOrEqual(12);
          if (c.clue) {
            const cert = c.chain[c.clue.cert];
            const fields = ['Subject', 'Issuer', 'Valid from', 'Valid to', ...(cert?.fields ?? []).map(f => f.name), ...(cert?.trusted !== undefined ? ['Trust store'] : [])];
            expect(fields).withContext(`${slug} ${c.name} clue`).toContain(c.clue.field);
          }
          // Each certificate is issued by the one above it in the chain.
          c.chain.slice(0, -1).forEach((cert, i) => expect(cert.issuer).withContext(`${slug} ${c.name}`).toBe(c.chain[i + 1].subject));
        }
      }
      if (b.type === 'decide') {
        expect(b.steps.length).withContext(slug).toBeGreaterThanOrEqual(3);
        for (const s of b.steps) {
          expect(s.options.filter(o => o.best).length).withContext(`${slug}: ${s.question}`).toBe(1);
          expect(s.options.length).withContext(`${slug}: ${s.question}`).toBeGreaterThanOrEqual(3);
          for (const o of s.options) expect(words(o.feedback)).withContext(`${slug}: ${o.text}`).toBeGreaterThanOrEqual(10);
        }
        expect(b.steps.some(s => s.options[0].best)).withContext(`${slug}: best answers are not always first`).toBeTrue();
        expect(b.steps.some(s => !s.options[0].best)).withContext(`${slug}: best answers are not always first`).toBeTrue();
      }
      if (b.type === 'hunt') {
        const ids = new Set(b.rows.map(r => r.id));
        expect(ids.size).withContext(`${slug} ${b.title} row ids`).toBe(b.rows.length);
        for (const r of b.rows) expect(r.cells.length).withContext(`${slug} ${b.title} #${r.id}`).toBe(b.columns.length);
        expect(b.tasks.length).withContext(`${slug} ${b.title}`).toBeGreaterThanOrEqual(3);
        for (const t of b.tasks) {
          expect(t.answer.length).withContext(`${slug}: ${t.ask}`).toBeGreaterThan(0);
          for (const id of t.answer) expect(ids).withContext(`${slug}: ${t.ask}`).toContain(id);
          expect(words(t.why)).withContext(`${slug}: ${t.ask}`).toBeGreaterThanOrEqual(10);
          expect(words(t.hint)).withContext(`${slug}: ${t.ask}`).toBeGreaterThanOrEqual(6);
        }
      }
      if (b.type === 'policy') {
        const names = b.attributes.map(a => a.name);
        for (const r of b.rules) {
          for (const [attr, values] of Object.entries(r.when)) {
            expect(names).withContext(`${slug} ${r.id}`).toContain(attr);
            for (const v of values) expect(b.attributes.find(a => a.name === attr)?.options).withContext(`${slug} ${r.id}`).toContain(v);
          }
        }
        // Every request the widget can build, so each challenge is known to be reachable.
        let picks: Record<string, string>[] = [{}];
        for (const a of b.attributes) picks = picks.flatMap(pk => a.options.map(o => ({ ...pk, [a.name]: o })));
        const outcomes = new Set(picks.map(pk => { const d = decidePolicy(b.rules, pk); return d.effect + ':' + d.by; }));
        for (const c of b.challenges) expect(outcomes).withContext(`${slug}: ${c.goal}`).toContain(c.effect + ':' + c.by);
        expect(b.challenges.some(c => c.by === 'implicit')).withContext(`${slug} teaches the implicit deny`).toBeTrue();
        expect(b.rules.some(r => r.effect === 'Deny')).withContext(`${slug} has an explicit deny`).toBeTrue();
      }
    });
  });

  it('spreads the correct answers over the options', () => {
    const slots = new Set<number>();
    for (const body of Object.values(LESSON_BODIES)) for (const q of body.check) slots.add(q.answer);
    expect(slots.size).toBe(4);
  });

  it('gives nothing away by option length in the self-checks', () => {
    // The same rule as the practice exam: where the right answer ranks by length (0 when every wrong option is
    // shorter) should vary, so "pick the longest" never pays, and the right answer is never far longer than the rest.
    const ranks = [0, 0, 0, 0];
    const outsized: string[] = [];
    let total = 0;
    for (const body of Object.values(LESSON_BODIES)) {
      for (const q of body.check) {
        const correct = q.options[q.answer].length;
        const others = q.options.filter((_, i) => i !== q.answer).map(o => o.length);
        ranks[others.filter(n => n >= correct).length]++;
        if (correct > 1.5 * Math.max(...others)) outsized.push(q.question);
        total++;
      }
    }
    const share = ranks.map(n => n / total);
    expect(share[0]).withContext('right answer is the longest').toBeGreaterThanOrEqual(0.15);
    share.forEach((s, rank) => expect(s).withContext(`length rank ${rank}`).toBeLessThanOrEqual(0.35));
    expect(outsized).withContext('right answer far longer than every wrong one').toEqual([]);
  });

  it('builds every table with rows that match the columns', () => {
    eachBlock((slug, b) => {
      if (b.type !== 'table') return;
      expect(b.columns.length).withContext(slug).toBeGreaterThan(1);
      expect(b.rows.length).withContext(slug).toBeGreaterThan(0);
      for (const row of b.rows) expect(row.length).withContext(`${slug}: ${row[0]}`).toBe(b.columns.length);
      for (const i of b.mono ?? []) expect(i).withContext(slug).toBeLessThan(b.columns.length);
    });
  });

  it('gives every switch-port diagram a legend entry for each port group', () => {
    eachBlock((slug, b) => {
      if (b.type !== 'ports') return;
      const groups = new Set(b.legend.map(l => l.group));
      for (const c of b.cells) expect(groups.has(c.group)).withContext(`${slug}: port ${c.label}`).toBeTrue();
    });
  });

  it('steps through the TCP handshake in the lesson the handshake flashcard points to', () => {
    const steps = LESSON_BODIES['layers'].blocks.flatMap(b => (b.type === 'sequence' ? b.steps.map(s => s.label) : []));
    expect(steps.slice(0, 3)).toEqual(['SYN', 'SYN-ACK', 'ACK']);
  });

  it('gives walkthroughs, flows, checklists and exercises real content', () => {
    eachBlock((slug, b) => {
      if (b.type === 'sequence') {
        expect(b.steps.length).withContext(slug).toBeGreaterThanOrEqual(3);
        for (const s of b.steps) {
          expect(s.from && s.to && s.label && s.note).withContext(`${slug}: ${s.label}`).toBeTruthy();
          for (const snap of s.snapshots ?? []) expect(snap.fields.length).withContext(`${slug}: ${snap.label}`).toBeGreaterThan(0);
        }
      }
      if (b.type === 'flow') expect(b.nodes.length).withContext(slug).toBeGreaterThanOrEqual(2);
      if (b.type === 'nested') expect(b.layers.length).withContext(slug).toBeGreaterThanOrEqual(2);
      if (b.type === 'harden') {
        expect(b.items.length).withContext(slug).toBeGreaterThanOrEqual(4);
        for (const item of b.items) expect(item.action && item.why).withContext(`${slug}: ${item.action}`).toBeTruthy();
      }
      if (b.type === 'spot') {
        const issues = b.lines.filter(l => l.issue);
        expect(issues.length).withContext(slug).toBeGreaterThanOrEqual(3);
        for (const l of b.lines) expect(!!l.issue !== !!l.fine).withContext(`${slug}: ${l.text}`).toBeTrue();
      }
    });
  });

  it('teaches how to secure things: hardening has its own lesson and the device lessons have checklists', () => {
    const hasSecurity = (slug: string) => LESSON_BODIES[slug].blocks.some(b => b.type === 'harden' || (b.type === 'h' && b.tone === 'secure'));
    for (const slug of ['devices', 'vlans', 'helpers', 'security-devices', 'hardening']) expect(hasSecurity(slug)).withContext(slug).toBeTrue();
    expect(LESSON_BODIES['hardening'].blocks.some(b => b.type === 'spot')).toBeTrue();
  });
});

describe('lesson parts', () => {
  it('gives every part a short "Remember this" line', () => {
    const problems: string[] = [];
    for (const [slug, body] of Object.entries(LESSON_BODIES)) {
      for (const part of lessonParts(body).filter(p => !p.intro)) {
        if (!part.keep) problems.push(`${slug}: ${part.title} has no keep`);
        else if (part.keep.split(/\s+/).length > 45) problems.push(`${slug}: ${part.title} keep is too long`);
      }
    }
    expect(problems).toEqual([]);
  });

  it('lists each lesson with the time its content really takes', () => {
    const wrong = LESSON_META
      .map(m => ({ slug: m.slug, listed: [m.minutes, m.optionalMinutes ?? 0], actual: lessonMinutes(LESSON_BODIES[m.slug]) }))
      .filter(r => r.listed[0] !== r.actual.core || r.listed[1] !== r.actual.optional)
      .map(r => `${r.slug}: listed ${r.listed.join('+')}, content ${r.actual.core}+${r.actual.optional}`);
    expect(wrong).toEqual([]);
  });

  it('points every "Try it now" link at a hands-on part of another lesson, and gives every module hands-on work', () => {
    const bad: string[] = [];
    for (const [slug, body] of Object.entries(LESSON_BODIES)) {
      for (const b of body.blocks) {
        if (b.type !== 'try') continue;
        for (const item of b.items) {
          const target = LESSON_BODIES[item.slug];
          const part = target && lessonParts(target).find(p => !p.intro && p.title === item.part);
          if (!part) bad.push(`${slug}: no part "${item.part}" in ${item.slug}`);
          else if (item.slug === slug) bad.push(`${slug}: links to itself`);
          else if (!isHandsOn(part)) bad.push(`${slug}: "${item.part}" in ${item.slug} has nothing to do`);
        }
        const links = tryLinks(b.items);
        if (links.length !== b.items.length) bad.push(`${slug}: a link did not resolve`);
      }
    }
    for (const m of trackLessons('modules')) {
      if (!lessonParts(LESSON_BODIES[m.slug]).some(isHandsOn)) bad.push(`${m.slug}: nothing hands-on`);
    }
    expect(bad).toEqual([]);
  });
});

describe('lesson objectives', () => {
  const ids = new Set(OBJECTIVE_OUTLINES.map(([id]) => id));

  it('tags parts only with real SY0-701 objectives', () => {
    const bad = Object.entries(LESSON_BODIES).flatMap(([slug, body]) =>
      lessonParts(body).filter(p => p.objective && !ids.has(p.objective)).map(p => `${slug}: ${p.title} (${p.objective})`));
    expect(bad).toEqual([]);
  });

  it('ties every hands-on lab part to its objective', () => {
    const untagged = Object.entries(LAB_SOURCES).flatMap(([slug, body]) =>
      lessonParts(body).filter(p => !p.intro && !p.objective).map(p => `${slug}: ${p.title}`));
    expect(untagged).toEqual([]);
  });

  it('puts every hands-on lab part in the module for its objective, exactly once', () => {
    const modules = trackLessons('modules');
    const problems: string[] = [];
    const homes: Record<string, Set<string>> = {};
    for (const [source, body] of Object.entries(LAB_SOURCES)) {
      for (const b of body.blocks) {
        if (b.type !== 'h') continue;
        const holders = Object.entries(LESSON_BODIES).filter(([, l]) => l.blocks.includes(b)).map(([slug]) => slug);
        const home = modules.find(m => m.objectives[0] === b.objective)?.slug;
        if (holders.length !== 1) problems.push(`${source}: "${b.text}" is in ${holders.length} lessons`);
        else if (holders[0] !== home) problems.push(`${source}: "${b.text}" (${b.objective}) is in ${holders[0]}, not ${home}`);
        else (homes[source] ??= new Set()).add(holders[0]);
        if (!isHandsOn(lessonParts({ goals: [], check: [], blocks: handsOn(source, b.text) })[1])) problems.push(`${source}: "${b.text}" has nothing to do`);
      }
    }
    expect(problems).toEqual([]);
    // Lessons that were taken out send old links to a lesson that is still here.
    for (const [old, slug] of Object.entries(RETIRED_LESSONS)) {
      expect(LESSON_BODIES[old]).withContext(old).toBeUndefined();
      expect(LESSON_BODIES[slug]).withContext(`${old} goes to ${slug}`).toBeDefined();
    }
    // Old links and saved work follow RETIRED_TOPICS, so it must name exactly the modules that hold each source's parts.
    expect(Object.keys(RETIRED_TOPICS).sort()).toEqual(Object.keys(LAB_SOURCES).sort());
    for (const [source, list] of Object.entries(RETIRED_TOPICS)) {
      expect([...list].sort()).withContext(source).toEqual([...(homes[source] ?? [])].sort());
    }
  });

  it('keeps each exercise in a module under its own saved-work key', () => {
    const key = (b: Block): string | null => {
      switch (b.type) {
        case 'hunt': case 'decide': case 'keys': case 'certs': case 'spot': case 'harden': case 'policy': return `${b.type}:${b.title}`;
        case 'sequence': return `seq:${b.title}`;
        case 'picklab': return b.lab;
        case 'termlab': return `termlab:${b.question.id}`;
        case 'pbq': return `pbq:${b.question.id}`;
        case 'pbqs': return `bank:${b.lesson}`;
        case 'hashlab': return `hashlab:${b.show}`;
        case 'mlab': return `mlab:${b.round}`;
        case 'cia': return `cia:${b.show}`;
        case 'controls': return `controls:${b.set ?? 'basic'}`;
        case 'riskcalc': return `riskcalc:${b.show}`;
        default: return b.type in { ddos: 1, onpath: 1, replay: 1, privesc: 1, csrf: 1, ssrf: 1, traversal: 1, race: 1, disposal: 1, soar: 1, contract: 1, recon: 1, awareness: 1, changes: 1, site: 1, cloud: 1, dataprot: 1, drtest: 1, tuning: 1, register: 1, survey: 1, birthday: 1, overflow: 1, outbreak: 1, backups: 1, pwpolicy: 1, perms: 1, mdm: 1, email: 1, cvss: 1 } ? b.type : null;
      }
    };
    for (const [slug, body] of Object.entries(LESSON_BODIES)) {
      const keys = body.blocks.map(key).filter((k): k is string => !!k && !k.startsWith('seq:'));
      expect(keys.filter((k, i) => keys.indexOf(k) !== i)).withContext(slug).toEqual([]);
    }
  });

  it('lists each lesson\'s objectives as its parts teach them', () => {
    for (const m of LESSON_META) {
      expect(m.objectives).withContext(m.slug).toEqual(partObjectives(LESSON_BODIES[m.slug]));
    }
  });

  it('teaches every item of the exam outline in a reading part tagged with its objective', () => {
    // Where a lesson words an outline item differently, the phrase it uses instead.
    const SAID_AS: Record<string, string> = {
      'Service restart': 'service and application restarts',
      'Updating diagrams': 'update the network diagrams',
      'Hybrid considerations': 'hybrid cloud',
      'Ease of recovery': 'ease of deployment and of recovery',
      'Selection of effective controls': 'selecting effective controls',
      'Human- and non-human-readable': 'non-human-readable',
      'Multi-cloud systems': 'multi-cloud',
      'Fail over': 'failover',
      'Onsite/offsite': 'off site',
      'Vulnerability classification': 'classified by kind of weakness',
      'Rescanning': 'rescan',
      'Verification': 'verify',
      'Permission assignments and implications': 'permission assignments',
      'Data inventory and retention': 'data inventory',
      'Responding to reported suspicious messages': 'responding to reported messages',
      'Level of sophistication/capability': 'sophistication',
      'Data in transit': 'in transit',
      'Data in use': 'in use',
      'Embedded systems': 'embedded',
      'IoT devices': 'IoT',
      'Prioritize': 'prioritizing',
    };
    const text: Record<string, string> = {};
    // The labs practice what the reading parts teach, so they do not count as teaching it.
    const labHeads = new Set(Object.values(LAB_SOURCES).flatMap(b => b.blocks.filter(x => x.type === 'h')));
    for (const m of LESSON_META) {
      const heads = LESSON_BODIES[m.slug].blocks.filter(b => b.type === 'h');
      for (const [i, p] of lessonParts(LESSON_BODIES[m.slug]).entries()) {
        if (i > 0 && labHeads.has(heads[i - 1])) continue;
        if (p.objective) text[p.objective] = `${text[p.objective] ?? ''} ${normalizeText(`${p.title} ${p.keep ?? ''} ${collectText(p.blocks)}`)}`;
      }
    }
    const missing: string[] = [];
    for (const o of buildObjectives(OBJECTIVE_OUTLINES)) {
      const walk = (topics: ObjectiveTopic[], parent?: string) => {
        for (const t of topics) {
          if (t.sub?.length) { walk(t.sub, t.name); continue; }
          const needles = [...topicNames(t.name, parent), ...abbreviations(t.name).map(normalizeText)];
          if (SAID_AS[t.name]) needles.push(normalizeText(SAID_AS[t.name]));
          if (!needles.some(n => mentions(text[o.id] ?? '', n))) missing.push(`${o.id}: ${t.name}`);
        }
      };
      walk(o.topics);
    }
    expect(missing).toEqual([]);
  });

  it('links each objective to the parts that teach it', () => {
    const map = lessonsByObjective();
    expect(Object.keys(map).every(id => ids.has(id))).toBeTrue();
    expect(map['4.9'].find(l => l.slug === 'investigation-data')?.parts.some(p => p.handsOn)).toBeTrue();
    for (const lessons of Object.values(map)) for (const l of lessons) expect(l.parts.length).withContext(l.slug).toBeGreaterThan(0);
  });
});

describe('hands-on widgets for controls, phishing and vulnerabilities', () => {
  const vec = (s: string) => Object.fromEntries(s.split('/').map(p => p.split(':'))) as Parameters<typeof cvssScore>[0];

  it('computes CVSS 3.1 base scores as the specification does', () => {
    const known: [string, number][] = [
      ['AV:N/AC:L/PR:N/UI:N/S:C/C:H/I:H/A:H', 10], ['AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H', 9.8], ['AV:A/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H', 8.8],
      ['AV:L/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:H', 7.8], ['AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:H', 7.5], ['AV:P/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H', 6.8],
      ['AV:N/AC:H/PR:N/UI:N/S:U/C:H/I:N/A:N', 5.9], ['AV:N/AC:L/PR:L/UI:R/S:C/C:L/I:L/A:N', 5.4], ['AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:N', 0],
    ];
    for (const [v, score] of known) expect(cvssScore(vec(v))).withContext(v).toBe(score);
    expect(severity(9)).toBe('Critical');
    expect(severity(6.9)).toBe('Medium');
    expect(severity(0.1)).toBe('Low');
    expect(vectorString(vec('AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H'))).toBe('CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H');
  });

  it('gives every CVSS task a distinct target and a reason for every metric', () => {
    const targets = CVSS_TASKS.map(t => vectorString(t.target));
    expect(new Set(targets).size).toBe(targets.length);
    for (const t of CVSS_TASKS) for (const why of Object.values(t.why)) expect(why.split(/\s+/).length).withContext(t.name).toBeGreaterThanOrEqual(4);
  });

  it('sorts every control into a real category and types, and uses every type at least once, in both rounds', () => {
    for (const set of [CONTROLS, TRICKY_CONTROLS]) {
      for (const c of set) {
        expect(CATEGORIES).withContext(c.control).toContain(c.category);
        expect(c.types.length).withContext(c.control).toBeGreaterThan(0);
        expect(new Set(c.types).size).withContext(c.control).toBe(c.types.length);
        for (const t of c.types) expect(TYPES).withContext(c.control).toContain(t);
        expect(c.why.split(/\s+/).length).withContext(c.control).toBeGreaterThanOrEqual(10);
      }
      for (const t of TYPES) expect(set.some(c => c.types[0] === t)).withContext(t).toBeTrue();
      for (const cat of CATEGORIES) expect(set.some(c => c.category === cat)).withContext(cat).toBeTrue();
    }
  });

  it('marks every part of every message as a warning sign or fine, with phishing that has signs to find', () => {
    for (const m of MAILS) {
      for (const p of m.parts) expect(!!p.issue !== !!p.fine).withContext(`${m.list}: ${p.text}`).toBeTrue();
      const issues = m.parts.filter(p => p.issue).length;
      if (m.phish) expect(issues).withContext(m.list).toBeGreaterThanOrEqual(2);
      else expect(issues).withContext(m.list).toBe(0);
    }
    expect(MAILS.some(m => !m.phish)).toBeTrue();
  });
});


describe('the CIA triad sorter', () => {
  const sets = { attacks: CIA_ATTACKS, controls: CIA_CONTROLS };

  it('gives every item real goals, a reason, and no goal both needed and extra', () => {
    for (const [name, items] of Object.entries(sets)) {
      for (const c of items) {
        expect(c.hits.length).withContext(c.text).toBeGreaterThan(0);
        for (const g of [...c.hits, ...(c.also ?? [])]) expect(CIA_GOALS).withContext(c.text).toContain(g);
        for (const g of c.also ?? []) expect(c.hits).withContext(c.text).not.toContain(g);
        expect(c.why.split(/\s+/).length).withContext(c.text).toBeGreaterThanOrEqual(12);
      }
      // Each goal is the whole answer at least once, and some items need two.
      for (const g of CIA_GOALS) expect(items.some(c => c.hits.length === 1 && c.hits[0] === g)).withContext(`${name} ${g}`).toBeTrue();
      expect(items.some(c => c.hits.length > 1)).withContext(name).toBeTrue();
    }
  });

  it('marks a pick right only with every needed goal and nothing beyond the fair extras', () => {
    const c = { text: '', why: '', hits: ['I' as const], also: ['A' as const] };
    expect(isRight(c, ['I'])).toBeTrue();
    expect(isRight(c, ['I', 'A'])).toBeTrue();
    expect(isRight(c, ['A'])).toBeFalse();
    expect(isRight(c, ['I', 'C'])).toBeFalse();
    expect(isRight({ text: '', why: '', hits: ['C', 'I'] }, ['C'])).toBeFalse();
  });
});

describe('the CIA triad on every module', () => {
  it('says which goals each module protects, and how', () => {
    for (const l of trackLessons('modules')) {
      expect(l.cia?.goals.length).withContext(l.slug).toBeGreaterThan(0);
      expect(new Set(l.cia!.goals).size).withContext(l.slug).toBe(l.cia!.goals.length);
      expect(l.cia!.how.split(/\s+/).length).withContext(l.slug).toBeGreaterThanOrEqual(10);
    }
  });
});

describe('the malware investigation lab', () => {
  const all: [LabRound, LabCase][] = [...LAB_SPREAD.map((c): [LabRound, LabCase] => [LABS.spread, c]), ...LAB_HIDDEN.map((c): [LabRound, LabCase] => [LABS.hidden, c])];
  const words = (t: string) => t.trim().split(/\s+/).length;

  it('makes every kind of malware the answer on exactly one machine', () => {
    expect(all.map(([, c]) => c.answer).sort()).toEqual([...LAB_OPTIONS].sort());
  });

  it('gives every machine evidence to find, a reason and a look-alike', () => {
    for (const [r, c] of all) {
      expect(evidence(r, c).length).withContext(c.machine).toBeGreaterThan(0);
      expect(words(c.why)).withContext(c.machine).toBeGreaterThanOrEqual(12);
      expect(LAB_OPTIONS).withContext(c.machine).toContain(c.near.option);
      expect(c.near.option).withContext(c.machine).not.toBe(c.answer);
      expect(words(c.near.why)).withContext(c.machine).toBeGreaterThanOrEqual(10);
    }
  });

  it('hides the rootkit and the hardware keylogger from every live tool', () => {
    const tools = (answer: string) => { const [r, c] = all.find(([, x]) => x.answer === answer)!; return [...new Set(evidence(r, c).map(e => e.tool))]; };
    expect(tools('Rootkit')).toEqual(['boot']);
    expect(tools('Keylogger')).toEqual(['hw']);
  });
});

describe('the outbreak simulator', () => {
  const subsets = (max: number): ControlId[][] => {
    let out: ControlId[][] = [[]];
    for (const c of DEFENCES.map(x => x.id)) out = [...out, ...out.filter(s => s.length < max).map(s => [...s, c])];
    return out;
  };

  it('makes every challenge solvable, and none solved with no defences', () => {
    for (const ch of CHALLENGES) {
      expect(subsets(ch.max).some(s => judge(ch, s).ok)).withContext(ch.sample).toBeTrue();
      expect(judge(ch, []).ok).withContext(ch.sample).toBeFalse();
    }
  });

  it('teaches the differences: the defences that do nothing for a sample really do nothing', () => {
    const solves = (sample: string, on: ControlId[]) => judge(CHALLENGES.find(c => c.sample === sample)!, on).ok;
    expect(solves('worm', ['patch'])).toBeTrue();
    expect(solves('worm', ['segment'])).toBeFalse();
    expect(solves('virus', ['macros'])).toBeTrue();
    expect(solves('virus', ['patch'])).toBeFalse();
    expect(solves('virus', ['edr'])).toBeFalse();
    expect(solves('trojan', ['allowlist'])).toBeTrue();
    expect(solves('trojan', ['patch'])).toBeFalse();
    expect(solves('ransomworm', ['patch', 'backups'])).toBeTrue();
    expect(solves('ransomworm', ['backups'])).toBeFalse();
    expect(solves('ransomworm', ['patch'])).toBeFalse();
    expect(solves('logicbomb', ['review'])).toBeTrue();
    expect(solves('logicbomb', ['backups'])).toBeFalse();
    expect(solves('fileless', ['edr'])).toBeTrue();
    expect(solves('fileless', ['allowlist'])).toBeFalse();
  });

  it('explains every chosen defence in every sample', () => {
    for (const ch of CHALLENGES) {
      for (const c of DEFENCES) {
        const r = simulate(ch.sample, [c.id]);
        const mentioned = r.frames.some(f => f.events.some(e => e.control === c.id));
        expect(mentioned).withContext(`${ch.sample} with ${c.id}`).toBeTrue();
      }
    }
  });
});


describe('the DNS investigation', () => {
  const words = (t: string) => t.trim().split(/\s+/).length;

  it('makes every option the answer on exactly one case, each with evidence and a look-alike', () => {
    expect(DNS_CASES.map(c => c.answer).sort()).toEqual([...DNS_OPTIONS].sort());
    for (const c of DNS_CASES) {
      expect(evidence(LABS.dns, c).length).withContext(c.machine).toBeGreaterThan(0);
      expect(words(c.why)).withContext(c.machine).toBeGreaterThanOrEqual(12);
      expect(DNS_OPTIONS).withContext(c.machine).toContain(c.near.option);
      expect(c.near.option).withContext(c.machine).not.toBe(c.answer);
    }
  });
});

describe('the DDoS sandbox', () => {
  const subsets = (ids: DefenceId[], max: number): DefenceId[][] => {
    let out: DefenceId[][] = [[]];
    for (const d of ids) out = [...out, ...out.filter(x => x.length < max).map(x => [...x, d])];
    return out;
  };

  it('makes every challenge solvable, and no defender challenge solved with nothing on', () => {
    for (const c of DDOS_CHALLENGES) {
      if (c.role === 'attacker') {
        expect(METHODS.some(m => ddosMet(c, { method: m.id, bots: c.bots, on: [] }))).withContext(c.id).toBeTrue();
        expect(METHODS.some(m => !ddosMet(c, { method: m.id, bots: c.bots, on: [] }))).withContext(`${c.id} has a wrong method`).toBeTrue();
      } else {
        expect(subsets(c.allowed!, c.max ?? 9).some(on => ddosMet(c, { method: c.method!, bots: c.bots, on }))).withContext(c.id).toBeTrue();
        expect(ddosMet(c, { method: c.method!, bots: c.bots, on: [] })).withContext(c.id).toBeFalse();
      }
    }
  });

  it('teaches the differences: each flood needs its own defence', () => {
    const up = (method: 'http' | 'syn' | 'dns' | 'ntp', bots: number, on: DefenceId[]) => runDdos({ method, bots, on }).up;
    expect(up('ntp', 10000, ['scrub'])).toBeTrue();
    expect(up('ntp', 10000, ['ratelimit'])).toBeFalse();
    expect(up('http', 2000, ['ratelimit'])).toBeTrue();
    expect(up('http', 2000, ['scrub'])).toBeFalse();
    expect(up('syn', 1000, ['syncookies'])).toBeTrue();
    expect(up('syn', 1000, ['ratelimit'])).toBeFalse();
    expect(up('dns', 10000, ['antispoof'])).toBeTrue();
    expect(DDOS_DEFENCES.length).toBe(5);
  });
});

describe('the on-path lab', () => {
  const play = (...actions: OnpathAction[]) => actions.reduce(act, ONPATH_START);

  it('can complete every mission', () => {
    const s = play('intranet', 'poison-victim', 'intranet', 'forward', 'poison-gateway', 'intranet', 'shop', 'strip', 'shop', 'bank', 'dai', 'poison-victim');
    expect([...s.done].sort()).toEqual(ONPATH_MISSIONS.map(m => m.id).sort());
  });

  it('protects HSTS sites and stops poisoning with DAI', () => {
    const s = play('poison-victim', 'poison-gateway', 'forward', 'strip', 'bank');
    expect(s.log.some(l => l.who === 'capture' && l.tone === 'bad')).toBeFalse();
    const d = play('dai', 'poison-victim', 'poison-gateway');
    expect(d.victimPoisoned || d.gatewayPoisoned).toBeFalse();
  });
});

describe('the credential replay console', () => {
  it('works only where each credential came from, and MFA alone stops none', () => {
    for (const i of ITEMS) {
      for (const t of TARGETS) expect(replay(i.id, t.id, []).ok).withContext(`${i.id} at ${t.id}`).toBe(t.id === i.home);
      expect(replay(i.id, i.home, ['mfa']).ok).withContext(i.id).toBeTrue();
    }
  });

  it('stops a cloned badge with a smart card or a PIN, but not with MFA on sign-ins', () => {
    expect(replay('badge', 'door', ['smartcard']).blockedBy).toBe('smartcard');
    expect(replay('badge', 'door', ['pin']).blockedBy).toBe('pin');
    expect(replay('badge', 'door', ['mfa', 'tls', 'sessions', 'nonce', 'kerberos', 'credguard']).ok).toBeTrue();
  });

  it('can complete every mission', () => {
    const done = new Set<ReplayMission>();
    let wins: typeof ITEMS[number]['id'][] = [];
    const go = (item: typeof ITEMS[number]['id'], on: typeof GUARDS[number]['id'][]) => {
      const m = missionsFor(item, ITEMS.find(i => i.id === item)!.home, on, wins);
      wins = m.mfaWins; m.done.forEach(d => done.add(d));
    };
    for (const i of ITEMS) go(i.id, []);
    for (const i of ITEMS) go(i.id, ['mfa']);
    go('hash', ['kerberos']); go('cookie', ['sessions']); go('request', ['nonce']); go('badge', ['smartcard']);
    expect([...done].sort()).toEqual(REPLAY_MISSIONS.map(m => m.id).sort());
  });
});

describe('the privilege escalation lab', () => {
  const play = (steps: (CmdId | FixId)[]) => steps.reduce<PrivState>((s, x) => CMDS.some(c => c.id === x) ? run(s, x as CmdId).s : toggleFix(s, x as FixId), PRIV_START);

  it('can complete every mission', () => {
    const s = play(['id', 'crontab', 'ls-script', 'x-cron', 'sudo-l', 'x-sudo', 'uname', 'x-kernel', 'inv-own', 'inv-other', 'role', 'admin',
      'perms', 'sudo', 'patch', 'x-cron', 'x-sudo', 'x-kernel', 'authz', 'inv-other', 'role']);
    expect([...s.done].sort()).toEqual(PRIV_MISSIONS.map(m => m.id).sort());
  });

  it('closes each root path with its own fix only', () => {
    const fixedBy = (fix: FixId, cmd: CmdId) => run(toggleFix(PRIV_START, fix), cmd).out.tone === 'good';
    expect(fixedBy('perms', 'x-cron')).toBeTrue();
    expect(fixedBy('perms', 'x-sudo')).toBeFalse();
    expect(fixedBy('sudo', 'x-sudo')).toBeTrue();
    expect(fixedBy('sudo', 'x-kernel')).toBeFalse();
    expect(fixedBy('patch', 'x-kernel')).toBeTrue();
    expect(fixedBy('patch', 'x-cron')).toBeFalse();
    expect(fixedBy('authz', 'inv-other')).toBeTrue();
  });

  it('does not count the "all fixed" mission when a fix is switched off part way', () => {
    const s = play(['perms', 'sudo', 'patch', 'x-cron', 'x-sudo', 'patch', 'patch', 'x-kernel']);
    expect(s.done).not.toContain('server-fixed');
  });
});

describe('the CSRF lab', () => {
  it('can complete every mission, and only the token or re-entering the password stops everything alone', () => {
    const done = new Set<CsrfMission>();
    const ids = PAYLOADS.map(p => p.id);
    const all = (on: CsrfGuard[]) => { let stopped: PayloadId[] = []; for (const p of ids) { const m = csrfMissions(p, on, stopped); stopped = m.stopped; m.done.forEach(d => done.add(d)); } };
    all([]); all(['samesite']); all(['token']);
    expect([...done].sort()).toEqual(CSRF_MISSIONS.map(m => m.id).sort());
    const stopsAll = (g: CsrfGuard) => ids.every(p => !csrf(p, [g]).ok);
    expect(stopsAll('token')).toBeTrue();
    expect(stopsAll('reauth')).toBeTrue();
    expect(stopsAll('samesite')).toBeFalse();
    expect(stopsAll('post')).toBeFalse();
  });
});

describe('the SSRF lab', () => {
  const META = 'http://169.254.169.254/latest/meta-data/iam/security-credentials/app-role';

  it('can complete every mission', () => {
    const done = new Set<SsrfMission>();
    let trial: SsrfTrial = { news: false, metaStopped: false };
    const go = (input: string, on: Parameters<typeof preview>[1]) => { const m = ssrfMissions(input, on, trial); trial = m.trial; m.done.forEach(d => done.add(d)); };
    go(META, []); go('http://localhost:8080/admin', []); go('file:///etc/passwd', []);
    go('http://2852039166/latest/meta-data/', ['blocklist']);
    trial = { news: false, metaStopped: false };
    go('https://news.example/story', ['private']); go(META, ['private']);
    expect([...done].sort()).toEqual(SSRF_MISSIONS.map(m => m.id).sort());
  });

  it('lets the block list be spelled around, but not the resolved-address check', () => {
    const tricks = ['http://2852039166/latest/meta-data/', 'http://127.1:8080/admin', 'http://[::1]:8080/admin', 'http://0.0.0.0:8080/admin',
      'http://evil.example/redirect?to=' + encodeURIComponent(META)];
    for (const t of tricks) {
      expect(preview(t, ['blocklist']).ok).withContext(t).toBeTrue();
      expect(preview(t, ['private']).ok).withContext(t).toBeFalse();
    }
    expect(preview('https://news.example/a', ['private', 'allow', 'scheme', 'imdstoken']).reached).toBe('news');
  });

  it('answers a file address with a stray % instead of throwing', () => {
    for (const t of ['file:///etc/%', 'file:///etc/passwd%zz']) {
      expect(() => preview(t, [])).withContext(t).not.toThrow();
      expect(preview(t, []).ok).withContext(t).toBeFalse();
    }
    expect(preview('file:///etc/pass%77d', []).reached).toBe('file');
  });
});

describe('the directory traversal lab', () => {
  it('resolves paths like the operating system', () => {
    expect(normalize('/var/www/files/../../../etc/passwd')).toBe('/etc/passwd');
    expect(normalize('/var/www/files/../../../../../etc/passwd')).toBe('/etc/passwd');
    expect(normalize('/var/www/files//./report.pdf')).toBe('/var/www/files/report.pdf');
  });

  it('can complete every mission', () => {
    const done = new Set<TravMission>();
    const go = (raw: string, f: FilterId, r: RunAs) => travMissions(raw, f, r).forEach(d => done.add(d));
    go('../../../etc/passwd', 'none', 'root');
    go('../app/config.php', 'none', 'www-data');
    go('....//....//....//etc/passwd', 'strip', 'root');
    go('%2e%2e%2f%2e%2e%2f%2e%2e%2fetc%2fpasswd', 'early', 'root');
    go('../../../etc/shadow', 'none', 'root');
    go('../../../etc/shadow', 'none', 'www-data');
    go('....//....//....//etc/passwd', 'canon', 'root');
    expect([...done].sort()).toEqual(TRAV_MISSIONS.map(m => m.id).sort());
  });

  it('beats each weak filter with its own trick, and none beats the real-path check', () => {
    const out = (raw: string, f: FilterId) => download(raw, f, 'root').ok && download(raw, f, 'root').escaped;
    expect(out('../../../etc/passwd', 'strip')).toBeFalse();
    expect(out('../../../etc/passwd', 'early')).toBeFalse();
    expect(out('....//....//....//etc/passwd', 'early')).toBeFalse();
    expect(out('%2e%2e%2f%2e%2e%2f%2e%2e%2fetc%2fpasswd', 'strip')).toBeFalse();
    for (const t of ['../../../etc/passwd', '....//....//....//etc/passwd', '%2e%2e%2f%2e%2e%2f%2e%2e%2fetc%2fpasswd', '..%2f..%2f..%2fetc%2fpasswd']) {
      expect(out(t, 'canon')).withContext(t).toBeFalse();
    }
    expect(download('report.pdf', 'canon', 'www-data').ok).toBeTrue();
  });
});

describe('the race condition lab', () => {
  it('can complete every mission', () => {
    const done = new Set<RaceMission>();
    for (const r of RACE_ROUNDS) for (const c of r.codes) for (const o of allOrders(r.id, c.id)) raceMissions(r.id, c.id, o).forEach(m => done.add(m));
    // The lock mission needs the second request to try while the first holds the lock.
    raceMissions('bank', 'lock', ['A', 'B', 'A', 'A', 'A', 'A', 'B', 'B', 'B']).forEach(m => done.add(m));
    expect([...done].sort()).toEqual(RACE_MISSIONS.map(m => m.id).sort());
  });

  it('pays twice only without a lock or an atomic debit, and leaks only when the check comes before the open', () => {
    const outcomes = (round: 'bank' | 'file', code: string) => new Set(allOrders(round, code as never).map(o => runOrder(round, code as never, o).outcome));
    expect(outcomes('bank', 'plain').has('double')).toBeTrue();
    expect(outcomes('bank', 'recheck').has('double')).toBeTrue();
    expect(outcomes('bank', 'lock').has('double')).toBeFalse();
    expect(outcomes('bank', 'atomic').has('double')).toBeFalse();
    expect(outcomes('file', 'check-open').has('leak')).toBeTrue();
    expect(outcomes('file', 'open-check').has('leak')).toBeFalse();
    expect(outcomes('file', 'drop').has('leak')).toBeFalse();
  });
});

describe('the disposal lab', () => {
  const pick = (over: Record<string, [string, boolean]> = {}): Picks => {
    const best: Record<string, [string, boolean]> = { pc: ['overwrite', false], laptop: ['crypto', true], db: ['shred', true], hold: ['keep', false], old: ['shred', true], phone: ['crypto', true], copier: ['overwrite', true] };
    return Object.fromEntries(DISPOSAL_ITEMS.map(i => { const [m, c] = over[i.id] ?? best[i.id]; return [i.id, { method: m as never, cert: c }]; }));
  };

  it('has one way to get every item right, and it completes every mission', () => {
    const done = new Set(disposalMissions(pick()));
    disposalMissions(pick({ laptop: ['delete', true] })).forEach(m => done.add(m));
    expect([...done].sort()).toEqual(DISPOSAL_MISSIONS.map(m => m.id).sort());
    for (const i of DISPOSAL_ITEMS) {
      const good = DISPOSAL_METHODS.filter(m => judgeDisposal(i, m.id, true).status === 'good').map(m => m.id);
      expect(good.length).withContext(i.id).toBeGreaterThan(0);
    }
  });

  it('never lets a quick format, or a magnet on flash, count as sanitized', () => {
    for (const i of DISPOSAL_ITEMS.filter(x => !x.hold)) expect(judgeDisposal(i, 'delete', true).dataGone).withContext(i.id).toBeFalse();
    for (const i of DISPOSAL_ITEMS.filter(x => x.media === 'ssd' || x.media === 'phone')) {
      expect(judgeDisposal(i, 'degauss', true).dataGone).withContext(i.id).toBeFalse();
      expect(judgeDisposal(i, 'overwrite', true).dataGone).withContext(i.id).toBeFalse();
    }
    expect(judgeDisposal(DISPOSAL_ITEMS.find(i => i.hold)!, 'shred', true).status).toBe('spoliation');
  });
});

describe('the SOAR playbook lab', () => {
  const best: Playbook = { enrich: true, pull: true, block: true, reset: true, onClean: 'close', onUnknown: 'analyst', intelDown: 'analyst', ticket: true, reply: true, guard: true };

  it('can complete every mission', () => {
    const done = new Set(soarMissions(best));
    soarMissions({ ...best, guard: false }).forEach(m => done.add(m));
    expect([...done].sort()).toEqual(SOAR_MISSIONS.map(m => m.id).sort());
  });

  it('contains every phish with no harm only with guard rails and escalation, and costs 105 minutes by hand', () => {
    const day = runDay(best);
    expect(day.contained).toBe(day.phish);
    expect(day.harms).toBe(0);
    expect(runDay(SOAR_START).analyst).toBe(105);
    expect(runDay({ ...best, guard: false }).results.some(r => r.ownBlock)).toBeTrue();
    expect(runDay({ ...best, onUnknown: 'malicious' }).harms).toBeGreaterThan(0);
    expect(runDay({ ...best, intelDown: 'close' }).contained).toBeLessThan(day.phish);
  });
});

describe('the vendor contract lab', () => {
  it('can complete every mission', () => {
    const clauses = CLAUSES.map(c => c.id);
    const done = new Set<ContractMission>(contractMissions({ docs: ['nda', 'msa', 'sow', 'sla'], clauses }));
    contractMissions({ docs: ['mou'], clauses }).forEach(m => done.add(m));
    expect([...done].sort()).toEqual(CONTRACT_MISSIONS.map(m => m.id).sort());
  });

  it('enforces clauses only from a signed MSA, and flags MOUs, MOAs and BPAs', () => {
    const clauses = CLAUSES.map(c => c.id);
    expect(runContract({ docs: ['nda', 'mou', 'sow', 'sla'], clauses }).results.filter(r => !r.ok).length).toBe(clauses.length);
    expect(runContract({ docs: ['nda', 'msa', 'sow', 'sla'], clauses }).results.every(r => r.ok)).toBeTrue();
    expect(CONTRACT_DOCS.filter(d => !d.fits).map(d => d.id).sort()).toEqual(['bpa', 'moa', 'mou']);
  });
});

describe('the reconnaissance lab', () => {
  const day = (action: ReconStep['action'], target?: string): ReconStep => ({ action, target, night: false });
  const night = (action: ReconStep['action'], target?: string): ReconStep => ({ action, target, night: true });
  const inScope = RECON_HOSTS.filter(h => h.inScope).map(h => h.ip);

  it('can complete every mission with no rule broken', () => {
    const steps = [day('dns'), day('ct'), day('whois'), day('jobs'), ...inScope.map(ip => night('scan', ip))];
    expect(reconMissions(steps).sort()).toEqual(RECON_MISSIONS.map(m => m.id).sort() as ReconMission[]);
    expect(replayRecon(steps).violations).toBe(0);
  });

  it('flags active steps in business hours, out-of-scope targets, phishing and floods', () => {
    const st = replayRecon([day('sweep'), night('scan', '198.51.100.77'), night('phish'), night('flood'), night('dns')]);
    expect(st.log.map(l => !!l.violation)).toEqual([true, true, true, true, false]);
  });

  it('only needs ports the Ports trainer teaches', () => {
    const taught = [23, 25, 53, 80, 443, 587, 993];
    for (const h of RECON_HOSTS) for (const [port] of h.ports) expect(taught).withContext(h.ip).toContain(port);
  });
});

describe('the security awareness lab', () => {
  const all = AWARENESS_TOPICS.map(t => t.id);
  const best: Program = { onboarding: true, cadence: 'monthly', sims: 'monthly', onClick: 'teach', button: true, topics: all };

  it('can complete every mission', () => {
    const done = new Set<AwarenessMission>(awarenessMissions(best));
    awarenessMissions({ ...best, onClick: 'shame' }).forEach(m => done.add(m));
    expect([...done].sort()).toEqual(AWARENESS_MISSIONS.map(m => m.id).sort());
  });

  it('shows that punishing clicks lowers reporting, and that yearly training is forgotten', () => {
    expect(runYear({ ...best, onClick: 'shame' }).report).toBeLessThan(runYear(best).report / 2);
    expect(runYear({ ...best, onClick: 'discipline' }).report).toBeLessThan(runYear(best).report);
    expect(runYear({ ...best, cadence: 'yearly' }).incidents.filter(i => !i.ok).length).toBeGreaterThan(3);
    expect(runYear({ ...best, sims: 'none' }).report).toBeLessThan(0.6);
  });
});

describe('the change board lab', () => {
  const best = (): ChangePicks => Object.fromEntries(CHANGES.map(c => [c.id, c.best]));

  it('can complete every mission', () => {
    const done = new Set<ChangeMission>(changeMissions(best()));
    changeMissions({ ...best(), fw: 'asis' }).forEach(m => done.add(m));
    expect([...done].sort()).toEqual(CHANGE_MISSIONS.map(m => m.id).sort());
  });

  it('has one good decision per request, lets only the emergency through at once, and never rewards rejecting', () => {
    for (const c of CHANGES) {
      const good = (['asis', 'window', 'back', 'reject'] as const).filter(d => changeResult(c.id, d).status === 'good');
      expect(good).withContext(c.id).toEqual([c.best]);
    }
    expect(changeResult('vpn', 'window').status).toBe('breach');
    expect(changeResult('web', 'asis').status).toBe('down');
  });
});

describe('the site security lab', () => {
  const lean: SiteControl[] = ['bollards', 'vestibule', 'badges', 'fence', 'infrared', 'environment', 'honeypot', 'honeyfile', 'honeytoken'];

  it('can complete every mission', () => {
    const done = new Set<SiteMission>(siteMissions(lean));
    siteMissions([...lean.filter(c => c !== 'fence'), 'video', 'lighting']).forEach(m => done.add(m));
    expect([...done].sort()).toEqual(SITE_MISSIONS.map(m => m.id).sort());
  });

  it('stops each attempt only with the controls that really work on it, and buying everything is over budget', () => {
    expect(runSite(SITE_CONTROLS.map(c => c.id).filter(c => c !== 'vestibule' && c !== 'guard')).find(r => r.attempt.id === 'tailgate')!.verdict).toBe('missed');
    expect(runSite(['video']).find(r => r.attempt.id === 'climb')!.verdict).toBe('missed');
    expect(runSite(SITE_CONTROLS.map(c => c.id).filter(c => c !== 'environment')).find(r => r.attempt.id === 'hvac')!.verdict).toBe('missed');
    expect(runSite(['environment']).find(r => r.attempt.id === 'hvac')!.verdict).toBe('caught');
    expect(runSite(['honeypot', 'honeynet']).filter(r => r.verdict !== 'missed').map(r => r.attempt.id)).toEqual(['scan']);
    expect(runSite([]).every(r => r.verdict === 'missed')).toBeTrue();
    expect(spend(SITE_CONTROLS.map(c => c.id))).toBeGreaterThan(SITE_BUDGET);
    expect(ATTEMPTS.every(a => runSite(SITE_CONTROLS.map(c => c.id)).find(r => r.attempt.id === a.id)!.verdict !== 'missed')).toBeTrue();
  });
});

describe('the architecture lab', () => {
  const best: CloudPlan = { place: { shop: 'serverless', resize: 'serverless', plc: 'onprem', legacy: 'iaas', mail: 'saas', api: 'paas' }, iac: true };

  it('can complete every mission', () => {
    expect(cloudMissions(best).sort()).toEqual(CLOUD_MISSIONS.map(m => m.id).sort() as CloudMission[]);
  });

  it('gives every workload a good home, keeps the factory line on-premises, and the old app on full VMs', () => {
    for (const w of WORKLOADS) expect(MODELS.some(m => w.fits[m.id].fit === 'good')).withContext(w.id).toBeTrue();
    expect(MODELS.filter(m => WORKLOADS.find(w => w.id === 'plc')!.fits[m.id].fit === 'good').map(m => m.id)).toEqual(['onprem']);
    expect(MODELS.filter(m => WORKLOADS.find(w => w.id === 'legacy')!.fits[m.id].fit === 'good').map(m => m.id)).toEqual(['onprem', 'iaas']);
    expect(cloudMissions({ ...best, iac: false })).not.toContain('iac');
  });
});

describe('the data protection lab', () => {
  const best: DataPicks = { password: 'hash', card: 'token', natid: 'mask', test: 'masked', backups: 'here', exports: 'role', access: 'roles' };

  it('can complete every mission', () => {
    const done = new Set<DataMission>(dataMissions(best));
    dataMissions({ ...best, password: 'encrypt' }).forEach(m => done.add(m));
    expect([...done].sort()).toEqual(DATA_MISSIONS.map(m => m.id).sort());
  });

  it('has one right option per choice, and only right ones both keep working and survive the breach', () => {
    for (const c of DATA_CHOICES) {
      expect(c.options.filter(o => c.results[o.id].ok).map(o => o.id)).withContext(c.id).toEqual([best[c.id]!]);
      if (c.sample) for (const o of c.options) {
        expect(c.results[o.id].ok).withContext(`${c.id} ${o.id}`).toBe(works(c.id, o.id) && safeInBreach(o.id));
      }
    }
  });
});

describe('the resilience lab', () => {
  const best: DrPlan = { power: 'both', site: 'warm', where: 'region', diverse: true, multi: true, second: true, tests: ['tabletop', 'failover', 'parallel'] };
  const ev = (p: DrPlan, id: string) => runDr(p).find(e => e.id === id)!;

  it('can complete every mission, within the budget', () => {
    const done = new Set<DrMission>(drMissions(best));
    drMissions({ ...best, power: 'ups' }).forEach(m => done.add(m));
    expect([...done].sort()).toEqual(DR_MISSIONS.map(m => m.id).sort());
    expect(drCost(best)).toBeLessThanOrEqual(DR_BUDGET);
  });

  it('fails a UPS alone, a site in the same city and a cold site, and prices a hot site over the budget', () => {
    expect(ev({ ...best, power: 'ups' }, 'power').ok).toBeFalse();
    expect(ev({ ...best, where: 'city' }, 'flood').ok).toBeFalse();
    expect(ev({ ...best, site: 'cold' }, 'flood').ok).toBeFalse();
    expect(ev({ ...best, multi: false }, 'cloud').ok).toBeFalse();
    expect(drCost({ ...best, multi: false })).toBeLessThan(drCost(best));
    expect(runDr({ ...best, site: 'hot' }).every(e => e.ok)).toBeTrue();
    expect(drCost({ ...best, site: 'hot' })).toBeGreaterThan(DR_BUDGET);
  });
});

describe('the SIEM tuning lab', () => {
  const tuned: TuningPlan = { sources: ['dc', 'fw', 'netflow', 'snmp', 'edr', 'scap'], rules: { signin: 'five', scan: 'host', upload: '500', admin: 'on', beacon: 'on', port: 'on', drift: 'on', pup: 'report' }, archive: true };

  it('can complete every mission', () => {
    const done = new Set<TuningMission>(tuningMissions(tuned));
    tuningMissions({ ...tuned, rules: { ...tuned.rules, pup: 'alert' } }).forEach(m => done.add(m));
    expect([...done].sort()).toEqual(TUNING_MISSIONS.map(m => m.id).sort());
    expect(runTuning(tuned).perDay).toBeLessThanOrEqual(CAPACITY);
  });

  it('misses everything when overloaded, and misses the scan when a whole subnet is excluded or a source is missing', () => {
    expect(runTuning({ ...tuned, rules: { ...tuned.rules, signin: 'every' } }).attacks.every(a => !a.ok)).toBeTrue();
    expect(runTuning({ ...tuned, rules: { ...tuned.rules, scan: 'subnet' } }).attacks.find(a => a.id === 'scan')!.ok).toBeFalse();
    expect(runTuning({ ...tuned, sources: ['dc', 'fw', 'snmp', 'edr'] }).attacks.find(a => a.id === 'beacon')!.ok).toBeFalse();
    expect(TUNING_ATTACKS.length).toBe(7);
    expect(runTuning({ ...tuned, sources: ['dc', 'fw', 'netflow', 'snmp', 'edr'] }).attacks.find(a => a.id === 'drift')!.ok).toBeFalse();
  });
});

describe('the risk register lab', () => {
  const best = (): Register => Object.fromEntries(RISKS.map(r => [r.id, { l: r.likelihood, i: r.impact, r: r.best }]));

  it('can complete every mission', () => {
    const done = new Set<RegisterMission>(registerMissions(best()));
    registerMissions({ ...best(), ransom: { ...best()['ransom'], r: 'transfer' } }).forEach(m => done.add(m));
    expect([...done].sort()).toEqual(REGISTER_MISSIONS.map(m => m.id).sort());
  });

  it('never accepts a risk above the appetite, uses every response once, and reviews every risk', () => {
    for (const r of RISKS) if (score(r) > APPETITE) expect(r.best).withContext(r.id).not.toBe('accept');
    expect(RISKS.map(r => r.best).sort()).toEqual(RESPONSES.map(r => r.id).sort());
    for (const r of RISKS) for (const o of RESPONSES) expect(r.results[o.id].length).withContext(`${r.id} ${o.id}`).toBeGreaterThan(30);
    expect(reviewRegister(best())!.every(x => x.placed && x.ok)).toBeTrue();
  });
});

describe('the shared choose-and-run labs', () => {
  const labs = Object.entries(PICKLABS) as [string, PickLabDef][];
  const handled = (def: PickLabDef, on: string[]) => runPick(def, on).every(r => r.verdict !== 'missed');

  it('use unique ids, and every option does something or is the starting choice', () => {
    for (const [kind, def] of labs) {
      const ids = allOptions(def).map(o => o.id);
      expect(new Set(ids).size).withContext(kind + ' options').toBe(ids.length);
      expect(new Set(def.events.map(e => e.id)).size).withContext(kind + ' events').toBe(def.events.length);
      expect(new Set(def.missions.map(m => m.id)).size).withContext(kind + ' missions').toBe(def.missions.length);
      const used = new Set(def.events.flatMap(e => e.rules.flatMap(r => r.needs)));
      const starts = def.panels.filter(p => p.one).map(p => p.options[0].id);
      for (const id of ids) expect(used.has(id) || starts.includes(id)).withContext(`${kind}: ${id} is never used`).toBeTrue();
      for (const e of def.events) for (const n of e.rules.flatMap(r => r.needs)) expect(ids).withContext(`${kind} ${e.id}`).toContain(n);
    }
  });

  it('can reach every rule and complete every mission', () => {
    for (const [kind, def] of labs) {
      const choices = everyChoice(def);
      const done = new Set(choices.flatMap(on => pickMissions(def, on)));
      expect([...done].sort()).withContext(kind).toEqual(def.missions.map(m => m.id).sort());
      for (const e of def.events) {
        e.rules.forEach((rule, i) => {
          const reached = choices.some(on => e.rules.findIndex(r => r.needs.every(n => on.includes(n))) === i);
          expect(reached).withContext(`${kind} ${e.id} rule ${i}`).toBeTrue();
        });
      }
    }
  });

  it('give the last mission only when every event is handled, and make any budget matter', () => {
    for (const [kind, def] of labs) {
      const last = def.missions[def.missions.length - 1].id;
      for (const on of everyChoice(def)) {
        if (pickMissions(def, on).includes(last)) expect(handled(def, on)).withContext(`${kind}: ${on.join(' ')}`).toBeTrue();
      }
      if (def.budget) {
        const over = everyChoice(def).some(on => handled(def, on) && pickCost(def, on) > def.budget!);
        expect(over).withContext(kind + ': some full answer should cost too much').toBeTrue();
      }
    }
  });

  it('keep one choice in each pick-one panel and drop unknown saved options', () => {
    for (const [kind, def] of labs) {
      const clean = pickClean(def, ['nonsense', 42, ...allOptions(def).map(o => o.id)]);
      for (const p of def.panels.filter(x => x.one)) {
        expect(p.options.filter(o => clean.includes(o.id)).length).withContext(kind + ' ' + p.name).toBe(1);
        const second = p.options[1].id;
        const after = pickToggle(def, clean, second);
        expect(p.options.filter(o => after.includes(o.id)).map(o => o.id)).withContext(kind + ' ' + p.name).toEqual([second]);
      }
      expect(clean).not.toContain('nonsense');
    }
  });

  it('teaches the differences in the vulnerability lab', () => {
    const def = PICKLABS.flaws;
    const base = ['scan', 'rescan', 'sast', 'sca', 'sbom', 'osint', 'isac', 'dark'];
    expect(handled(def, [...base, 'dast', 'bounty'])).toBeTrue();
    expect(pickCost(def, [...base, 'dast', 'bounty'])).toBeLessThanOrEqual(def.budget!);
    expect(handled(def, [...base, 'pentest'])).toBeTrue();
    expect(pickCost(def, [...base, 'pentest'])).toBeGreaterThan(def.budget!);
    const v = (on: string[], id: string) => runPick(def, on).find(r => r.event.id === id)!.verdict;
    expect(v(['osint'], 'vpn')).toBe('missed');
    expect(v(['scan'], 'patch')).toBe('missed');
    expect(v(['dast', 'pentest'], 'secret')).toBe('missed');
    expect(v(['sca', 'scan'], 'tills')).toBe('missed');
    expect(v(['sbom'], 'tills')).toBe('caught');
  });

  it('teaches the differences in the security tools lab', () => {
    const def = PICKLABS.tools;
    const v = (on: string[], id: string) => runPick(def, on).find(r => r.event.id === id)!.verdict;
    const best = allOptions(def).map(o => o.id).filter(id => !['proxy', 'av', 'edr'].includes(id));
    expect(handled(def, best)).toBeTrue();
    expect(pickCost(def, best)).toBeLessThanOrEqual(def.budget!);
    expect(v(['proxy', 'dns'], 'home')).toBe('missed');
    expect(v(['agent', 'proxy'], 'c2')).toBe('missed');
    expect(v(['selinux'], 'page')).toBe('missed');
    expect(v(['dlp'], 'insider')).toBe('missed');
    expect(v(['dlp'], 'zip')).toBe('missed');
    expect(v(['dlp', 'unread'], 'zip')).toBe('stopped');
    expect(v(['edr'], 'chain')).toBe('missed');
    expect(v(['xdr'], 'chain')).toBe('caught');
    expect(pickCost(def, best.filter(id => id !== 'xdr').concat('edr'))).toBeLessThan(pickCost(def, best));
  });

  it('teaches the differences in the privileged access lab', () => {
    const def = PICKLABS.pam;
    const v = (on: string[], id: string) => runPick(def, on).find(r => r.event.id === id)!.verdict;
    expect(v(['jit', 'vault'], 'night')).toBe('missed');
    expect(v(['jit', 'vault', 'glass'], 'night')).toBe('caught');
    expect(v(['hr'], 'contractor')).toBe('missed');
    expect(v(['review'], 'fired')).toBe('missed');
    expect(v(['monthly', 'hr'], 'leaver')).toBe('missed');
    expect(v(['hr', 'delete'], 'fired')).toBe('stopped');
    expect(v(['hr', 'delete'], 'lawsuit')).toBe('missed');
    expect(v(['hr', 'disable'], 'lawsuit')).toBe('caught');
  });

  it('teaches the differences in the key storage lab', () => {
    const def = PICKLABS.keyhome;
    const v = (on: string[], id: string) => runPick(def, on).find(r => r.event.id === id)!.verdict;
    expect(v(['dbtde'], 'tapes')).toBe('stopped');
    expect(v(['dbtde'], 'dba')).toBe('missed');
    expect(v(['lapfile'], 'laptop')).toBe('missed');
    expect(v(['cloudhsm'], 'rotate')).toBe('missed');
    expect(v(['fspart'], 'disk')).toBe('missed');
    expect(v(['fsvol'], 'disk')).toBe('stopped');
  });

  it('teaches which kind of risk assessment fits each area', () => {
    const def = PICKLABS.assess;
    const right: Record<string, string> = { pay: 'recur', wh: 'once', cloud: 'cont', sup: 'adhoc' };
    for (const area of Object.keys(right)) {
      const works = ['adhoc', 'recur', 'once', 'cont'].filter(t =>
        handled(def, Object.entries(right).map(([a, id]) => a === area ? area + t : a + id)));
      expect(works).withContext(area).toEqual([right[area]]);
    }
    expect(pickMissions(def, ['paycont', 'whonce', 'cloudcont', 'supadhoc'])).toContain('auto');
  });

  it('teaches server-side allow lists, cookie flags and sandboxing in the order form lab', () => {
    const def = PICKLABS.webapp;
    const v = (on: string[], id: string) => runPick(def, on).find(r => r.event.id === id)!.verdict;
    expect(v(['browser', 'allow'], 'negative')).toBe('missed');
    expect(v(['browser', 'allow'], 'long')).toBe('missed');
    expect(v(['both', 'deny'], 'long')).toBe('missed');
    expect(v(['both', 'allow'], 'long')).toBe('stopped');
    expect(v(['secure', 'samesite'], 'script')).toBe('missed');
    expect(v(['httponly'], 'forged')).toBe('missed');
    const fixes = ['param', 'encode', 'frames'];
    expect(handled(def, ['server', 'allow', 'secure', 'httponly', 'samesite', 'sandbox', ...fixes])).toBeTrue();
    expect(handled(def, ['server', 'allow', 'secure', 'httponly', 'samesite', 'direct', ...fixes])).toBeFalse();
    expect(v(['server', 'allow', 'joined'], 'surname')).toBe('missed');
    expect(v(['asis', 'csp'], 'review')).toBe('caught');
    expect(v(['asis'], 'review')).toBe('missed');
    expect(v(['hsts'], 'wifi')).toBe('stopped');
    expect(v(['csp', 'hsts'], 'frame')).toBe('missed');
  });

  it('applies privacy laws by whose data is held, and wastes money on rules that do not apply', () => {
    const def = PICKLABS.laws;
    expect(pickMissions(def, ['gdpr', 'ccpa', 'pci'])).toEqual(def.missions.map(m => m.id));
    expect(handled(def, ['gdpr', 'ccpa', 'pci', 'hipaa'])).toBeFalse();
    expect(handled(def, ['gdpr', 'ccpa', 'pci', 'sox'])).toBeFalse();
    expect(handled(def, ['ccpa', 'pci'])).toBeFalse();
  });

  it('needs both mutual TLS and a list of allowed callers between microservices', () => {
    const def = PICKLABS.mesh;
    const v = (on: string[], id: string) => runPick(def, on).find(r => r.event.id === id)!.verdict;
    expect(handled(def, ['mtls', 'listed'])).toBeTrue();
    expect(v(['mtls', 'anyone'], 'resizer')).toBe('missed');
    expect(v(['apikey', 'listed'], 'resizer')).toBe('missed');
    expect(v(['apikey', 'listed'], 'rogue')).toBe('missed');
    expect(v(['network', 'listed'], 'sniff')).toBe('missed');
  });

  it('teaches the differences in the branch and phone labs', () => {
    const branch = PICKLABS.branch;
    expect(handled(branch, ['sdwan', 'sase', 'separate', 'failclosed'])).toBeFalse();
    expect(handled(branch, ['mpls', 'sase', 'utm', 'failclosed'])).toBeFalse();
    expect(handled(branch, ['sdwan', 'sase', 'utm', 'failclosed'])).toBeTrue();
    const fleet = PICKLABS.fleet;
    const right: Record<string, string> = { con: 'conbyod', eng: 'engcope', exe: 'execyod' };
    for (const group of Object.keys(right)) {
      const works = ['byod', 'cope', 'cyod'].filter(m =>
        handled(fleet, [...Object.entries(right).map(([g, id]) => g === group ? group + m : id), 'btoff', 'nojoin', 'nosms']));
      expect(works).withContext(group).toEqual([right[group].slice(3)]);
    }
  });
});

describe('the wireless site survey lab', () => {
  const ap = (spot: string, power: Ap['power'], channel: number): Ap => ({ spot, power, channel });

  it('lights up the car park when the corners are turned up', () => {
    const loud = ['A', 'C', 'D', 'F'].map((s, i) => ap(s, 'high', [1, 6, 11, 1][i]));
    const r = runSurvey(loud);
    expect(r.covered).toBe(r.desks);
    expect(r.leak).toBeGreaterThan(0);
    expect(surveyMissions(loud)).toContain('loud');
  });

  it('has a plan that covers every desk, keeps the car park dark and clashes on no channel', () => {
    const plan = [ap('A', 'high', 1), ap('B', 'high', 6), ap('C', 'high', 11)];
    expect(surveyMissions(plan).sort()).toEqual(['channels', 'cover', 'leak', 'perfect']);
    const same = plan.map(a => ({ ...a, channel: 6 }));
    expect(runSurvey(same).clashes.length).toBeGreaterThan(0);
    expect(surveyMissions(same)).not.toContain('channels');
  });

  it('treats channels fewer than five apart as overlapping, so 1, 6 and 11 are the clear three', () => {
    for (const a of CHANNELS) for (const b of CHANNELS) expect(overlaps(a, b)).withContext(`${a} and ${b}`).toBe(Math.abs(a - b) < 5);
    expect([[1, 6], [6, 11], [1, 11]].every(([a, b]) => !overlaps(a, b))).toBeTrue();
    expect(overlaps(3, 1) && overlaps(3, 6) && overlaps(9, 6) && overlaps(9, 11)).toBeTrue();
  });

  it('cleans saved work: known spots once each, at most four, with valid settings', () => {
    const saved = [{ spot: 'A', power: 'loud', channel: 7 }, { spot: 'A', power: 'low', channel: 1 }, { spot: 'Z' }, ...SPOTS.slice(1).map(s => ap(s.id, 'low', 1))];
    const aps = cleanAps(saved);
    expect(aps.length).toBe(4);
    expect(aps[0]).toEqual({ spot: 'A', power: 'med', channel: 6 });
    expect(cleanAps('junk')).toEqual([]);
  });
});

describe('the birthday attack lab', () => {
  it('makes versions that read the same but hash differently', () => {
    expect(variant(FAIR, 0)).toBe(FAIR);
    expect(variant(FAIR, 5).replace(/ +/g, ' ')).toBe(FAIR);
    expect(fingerprint(variant(FAIR, 1), 32)).not.toBe(fingerprint(FAIR, 32));
  });

  it('finds a real matching pair far sooner than a match for one fingerprint', () => {
    for (const bits of [16, 24, 32] as const) {
      const p = pairSearch(bits);
      expect(p.found).withContext(`${bits}`).toBeTrue();
      expect(fingerprint(variant(FAIR, p.fair!), bits)).toBe(p.print!);
      expect(fingerprint(variant(UNFAIR, p.unfair!), bits)).toBe(p.print!);
      expect(p.tries).toBeLessThan(2 ** (bits / 2) * 8);
    }
    const t16 = targetSearch(16);
    expect(t16.found).toBeTrue();
    expect(fingerprint(variant(UNFAIR, t16.unfair!), 16)).toBe(fingerprint(FAIR, 16));
    expect(t16.tries).toBeGreaterThan(pairSearch(16).tries * 10);
    expect(targetSearch(32).found).toBeFalse();
  });

  it('can complete every mission', () => {
    const got = new Set([pairSearch(16), targetSearch(16), pairSearch(32), targetSearch(32)].flatMap(birthdayMissions));
    expect([...got].sort()).toEqual(BIRTHDAY_MISSIONS.map(m => m.id).sort());
  });
});

describe('the buffer overflow lab', () => {
  const go = (input: string, d: Defence[] = []) => runOverflow(input, d, d.includes('aslr') ? randomLayout() : FIXED);

  it('keeps a name that fits inside the box, and lets a long one spill into the role and return address', () => {
    expect(go('Sam').end).toBe('menu');
    expect(writeOverflow('Sam', [], FIXED).spilled).toBe(0);
    const admin = go('12345678admin');
    expect(admin.admin).toBeTrue();
    expect(admin.end).toBe('menu');
    expect(go('aaaaaaaaaaaaaaaaa').end).toBe('crash');
  });

  it('runs the captured request, and DEP, ASLR and bounds checking each stop it their own way', () => {
    expect(go(ATTACK).end).toBe('takeover');
    expect(go(ATTACK, ['dep']).end).toBe('dep');
    expect(go(ATTACK, ['aslr']).end).toBe('missed');
    const b = go(ATTACK, ['bounds']);
    expect(b.end).toBe('menu');
    expect(b.mem.spilled).toBe(0);
    expect(b.mem.role.join('')).toBe('guest');
  });

  it('shows DEP and ASLR do not stop the overflow itself', () => {
    expect(go('12345678admin', ['dep', 'aslr']).admin).toBeTrue();
    expect(go('12345678admin', ['bounds']).admin).toBeFalse();
  });

  it('never puts the name box at its usual address under ASLR', () => {
    let n = 0;
    const rand = () => (n++ % 3072) / 3072;
    for (let i = 0; i < 3072; i++) expect(randomLayout(rand).box).not.toBe(FIXED.box);
  });

  it('can complete every mission', () => {
    const tries: [string, Defence[]][] = [['12345678admin', []], ['aaaaaaaaaaaaaaaaa', []], [ATTACK, []], [ATTACK, ['dep']], [ATTACK, ['aslr']],
      ['12345678admin', ['dep', 'aslr']], [ATTACK, ['bounds']]];
    const got = new Set(tries.flatMap(([i, d]) => overflowMissions(i, d, go(i, d))));
    expect([...got].sort()).toEqual(OVERFLOW_MISSIONS.map(m => m.id).sort());
  });
});
