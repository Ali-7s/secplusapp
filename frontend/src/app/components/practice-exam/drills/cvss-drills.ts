/**
 * Generated CVSS questions (objective 4.3): read a CVSS 3.1 base vector one metric at a time, judge its severity band,
 * and pick the finding that fits a threat. Every vector is random, so the questions never repeat; the answer is read
 * straight from the vector, and the wrong options are the metrics people mix up (attack vector against privileges,
 * user interaction against scope).
 */

import { ChoiceQuestion, ExamOption } from '../../../models/exam.model';
import { METRICS, MetricId, Vector, cvssScore, severity, vectorString } from '../../networking/blocks/cvss';
import { Rand } from './gen-util';

interface Built {
  scenario: string;
  stem: string;
  /** A settings list (label, value) for one finding, or rows under `columns` for several. */
  rows: string[][];
  columns?: string[];
  title: string;
  options: ExamOption[];
}

export interface CvssFact {
  id: string;
  label: string;
  takeaway: string;
  build(r: Rand): Built;
}

const ok = (text: string, why: string): ExamOption => ({ text, correct: true, why });
const no = (text: string, why: string): ExamOption => ({ text, why });

const VALUES = Object.fromEntries(METRICS.map(m => [m.id, m.values.map(v => v.v)])) as Record<MetricId, string[]>;
const NAME = Object.fromEntries(METRICS.map(m => [m.id, Object.fromEntries(m.values.map(v => [v.v, v.l]))])) as Record<MetricId, Record<string, string>>;
/** "AV:N (Network)". */
const said = (m: MetricId, v: string) => `${m}:${v} (${NAME[m][v]})`;

/** A random vector with a score above zero, keeping the values given. */
function randomVector(r: Rand, fixed: Partial<Vector> = {}): Vector {
  for (;;) {
    const v = Object.fromEntries(METRICS.map(m => [m.id, fixed[m.id] ?? r.pick(VALUES[m.id])])) as Vector;
    if (cvssScore(v) > 0) return v;
  }
}

const HOSTS = ['web-01', 'vpn-gw', 'mail-02', 'hr-app', 'db-03', 'print-01', 'kiosk-04', 'wiki-01', 'erp-02', 'cam-07'];
/** Finding ids that differ within one question; with hosts ("F-1234 on web-01") where there is room. */
function findingIds(r: Rand, n: number, hosts = true): string[] {
  const ids = new Set<string>();
  while (ids.size < n) ids.add(hosts ? `F-${r.int(1000, 9999)} on ${r.pick(HOSTS)}` : `F-${r.int(1000, 9999)}`);
  return [...ids];
}

const score = (v: Vector) => cvssScore(v).toFixed(1);
/** One finding as a settings list: its id, vector and score (with the rating unless the question asks for it). */
function oneFinding(r: Rand, v: Vector, withRating = true): string[][] {
  return [['Finding', findingIds(r, 1)[0]], ['CVSS vector', vectorString(v)], ['Base score', withRating ? `${score(v)} ${severity(cvssScore(v))}` : score(v)]];
}
const SCAN = 'A vulnerability scan lists this finding with its CVSS 3.1 base vector.';

const AV_TEXT: Record<string, string> = {
  N: 'Anywhere that can reach it over a network, including the internet',
  A: 'On the same local network segment, or within Bluetooth range',
  L: 'Signed in on the machine, or tricking its user into opening a file',
  P: 'Next to the device, with physical access to its ports or storage',
};

const AV_FACT: CvssFact = {
  id: 'av',
  label: 'Attack vector (AV)',
  takeaway: 'AV is where the attacker must be: N network (even the internet), A adjacent (same segment or Bluetooth), L local (on the machine), P physical.',
  build(r) {
    const v = randomVector(r);
    return {
      scenario: SCAN, title: 'Scan finding', rows: oneFinding(r, v),
      stem: 'Based on the vector, where must an attacker be to exploit this flaw?',
      options: VALUES.AV.map(x => x === v.AV
        ? ok(AV_TEXT[x], `${said('AV', x)}: ${AV_TEXT[x].toLowerCase()}. The further away an attacker can be, the higher the score.`)
        : no(AV_TEXT[x], `That would be ${said('AV', x)}. This vector says ${said('AV', v.AV)}.`)),
    };
  },
};

const AC_FACT: CvssFact = {
  id: 'ac',
  label: 'Attack complexity (AC)',
  takeaway: 'AC is about conditions the attacker cannot control: L works reliably, H needs a race, a man-in-the-middle position or similar luck. Accounts are PR; another person acting is UI.',
  build(r) {
    // No privileges needed and no user involved, so the look-alike options are false for this vector too.
    const v = randomVector(r, { PR: r.pick(['N', 'L']), UI: 'N' });
    const low = v.AC === 'L';
    return {
      scenario: SCAN, title: 'Scan finding', rows: oneFinding(r, v),
      stem: 'What does the attack complexity in this vector tell you?',
      options: [
        (low ? ok : no)('It works reliably whenever the attacker tries it', low
          ? 'AC:L (Low): nothing outside the attacker\'s control has to line up, so the attack works every time.'
          : 'That would be AC:L. This vector says AC:H, so the attack depends on conditions the attacker cannot control.'),
        (low ? no : ok)('It needs conditions the attacker cannot control, such as winning a race', low
          ? 'That would be AC:H. This vector says AC:L, so the attack works reliably.'
          : 'AC:H (High): the attacker needs luck or preparation, such as winning a race condition or getting between two parties.'),
        no('The attacker needs an administrator account first', `Accounts are privileges required (PR), and this vector says ${said('PR', v.PR)}. AC is about conditions beyond the attacker's control.`),
        no('A user must click a link or open a file first', 'Another person acting is user interaction (UI), and this vector says UI:N. AC is about conditions beyond the attacker\'s control.'),
      ],
    };
  },
};

const PR_TEXT: Record<string, string> = {
  N: 'None: no account on the system at all',
  L: 'An ordinary user account',
  H: 'An administrator or other privileged account',
};

const PR_FACT: CvssFact = {
  id: 'pr',
  label: 'Privileges required (PR)',
  takeaway: 'PR is the account the attacker needs first: N none, L an ordinary user, H an administrator. Where the attacker must be is AV.',
  build(r) {
    const v = randomVector(r, { AV: r.pick(['N', 'A', 'L']) });
    return {
      scenario: SCAN, title: 'Scan finding', rows: oneFinding(r, v),
      stem: 'What access does the attacker need before exploiting this flaw?',
      options: [
        ...VALUES.PR.map(x => x === v.PR
          ? ok(PR_TEXT[x], `${said('PR', x)}: ${x === 'N' ? 'the attacker needs no account at all' : x === 'L' ? 'any ordinary user account is enough' : 'only an administrator account will do'}. The fewer privileges needed, the higher the score.`)
          : no(PR_TEXT[x], `That would be ${said('PR', x)}. This vector says ${said('PR', v.PR)}.`)),
        no('Physical access to the device', `Physical access is the attack vector AV:P, and this vector says ${said('AV', v.AV)}. PR is about accounts.`),
      ],
    };
  },
};

const UI_FACT: CvssFact = {
  id: 'ui',
  label: 'User interaction (UI)',
  takeaway: 'UI asks whether someone other than the attacker must act (click, open, visit): N none, R required. The attacker\'s own account is PR.',
  build(r) {
    const v = randomVector(r, { PR: 'N', AV: r.pick(['N', 'L', 'P']) });
    const none = v.UI === 'N';
    return {
      scenario: SCAN, title: 'Scan finding', rows: oneFinding(r, v),
      stem: 'Does anyone besides the attacker have to do something for this attack to work?',
      options: [
        (none ? ok : no)('No: the attacker can exploit it without anyone else acting', none
          ? 'UI:N (None): the attacker does it alone, which raises the score.'
          : 'That would be UI:N. This vector says UI:R, so a user has to take an action first.'),
        (none ? no : ok)('Yes: a user has to click, open or visit something first', none
          ? 'That would be UI:R. This vector says UI:N, so no one else has to act.'
          : 'UI:R (Required): the attack only works once a user clicks a link, opens a file or visits a page.'),
        no('Yes: the attacker first needs a user account on the system', 'The attacker\'s own account is privileges required (PR), and this vector says PR:N. UI is about another person taking an action.'),
        no('Yes: the attacker has to be on the same local network', `Where the attacker must be is the attack vector, and this vector says ${said('AV', v.AV)}. UI is about another person taking an action.`),
      ],
    };
  },
};

const SCOPE_FACT: CvssFact = {
  id: 'scope',
  label: 'Scope (S)',
  takeaway: 'S:U means the impact stays within the vulnerable component; S:C means it reaches others, such as a visitor\'s browser or the host under a VM.',
  build(r) {
    const v = randomVector(r, { UI: 'N', AV: r.pick(['N', 'L', 'P']) });
    const changed = v.S === 'C';
    return {
      scenario: SCAN, title: 'Scan finding', rows: oneFinding(r, v),
      stem: 'What does the scope value (S) in this vector mean?',
      options: [
        (changed ? no : ok)('The damage stays within the vulnerable component and what it controls', changed
          ? 'That would be S:U. This vector says S:C, so the impact reaches beyond the vulnerable component.'
          : 'S:U (Unchanged): the flaw and its impact sit in the same component, such as a kernel flaw giving root on that same system.'),
        (changed ? ok : no)('The attack can affect other components beyond the vulnerable one', changed
          ? 'S:C (Changed): the flaw is in one component but the impact lands in another, such as a script running in a visitor\'s browser or an escape from a VM to its host.'
          : 'That would be S:C. This vector says S:U, so the impact stays within the vulnerable component.'),
        no('A user has to take an action for the attack to work', 'That is user interaction (UI), and this vector says UI:N. S is about whether the impact crosses into other components.'),
        no('The attacker must be on the same network segment', `That is the attack vector AV:A, and this vector says ${said('AV', v.AV)}. S is about whether the impact crosses into other components.`),
      ],
    };
  },
};

const C_TEXT: Record<string, string> = { H: 'Read all data', L: 'Read some data', N: 'Read no data' };
const I_TEXT: Record<string, string> = { H: 'change any data', L: 'change some data', N: 'change no data' };
const A_TEXT: Record<string, string> = { H: 'stop the service entirely', L: 'partly disrupt the service', N: 'leave the service running' };
const impactText = (c: string, i: string, a: string) => `${C_TEXT[c]}, ${I_TEXT[i]}, and ${A_TEXT[a]}`;
const impactCode = (c: string, i: string, a: string) => `C:${c}/I:${i}/A:${a}`;

const IMPACT_FACT: CvssFact = {
  id: 'impact',
  label: 'Impact (C, I, A)',
  takeaway: 'C, I and A say how much the attacker can read, change and disrupt: H high (all of it), L low (some), N none.',
  build(r) {
    const v = randomVector(r);
    const right = [v.C, v.I, v.A];
    // Wrong options differ from the vector in exactly one letter, so each one tests reading a single metric.
    const near: string[][] = [];
    right.forEach((x, k) => ['H', 'L', 'N'].filter(y => y !== x).forEach(y => {
      const alt = [...right];
      alt[k] = y;
      if (alt.some(z => z !== 'N')) near.push(alt);
    }));
    const wrong = r.some(near, 3);
    return {
      scenario: SCAN, title: 'Scan finding', rows: oneFinding(r, v),
      stem: 'Which outcome does the impact part of this vector describe?',
      options: [
        ok(impactText(v.C, v.I, v.A), `${impactCode(v.C, v.I, v.A)} rates the impact on confidentiality ${NAME.C[v.C]}, on integrity ${NAME.I[v.I]} and on availability ${NAME.A[v.A]}.`),
        ...wrong.map(w => no(impactText(w[0], w[1], w[2]), `That would be ${impactCode(w[0], w[1], w[2])}. This vector says ${impactCode(v.C, v.I, v.A)}.`)),
      ],
    };
  },
};

const BANDS = ['Low', 'Medium', 'High', 'Critical'] as const;
const RANGE: Record<(typeof BANDS)[number], string> = { Low: '0.1 to 3.9', Medium: '4.0 to 6.9', High: '7.0 to 8.9', Critical: '9.0 to 10.0' };

const SEVERITY_FACT: CvssFact = {
  id: 'severity',
  label: 'Severity bands',
  takeaway: 'CVSS 3.1 bands: 0.1 to 3.9 low, 4.0 to 6.9 medium, 7.0 to 8.9 high, 9.0 to 10.0 critical (0.0 is none).',
  build(r) {
    // Each band equally often, so low scores (rare in random vectors) come up too.
    const band = r.pick(BANDS);
    let v = randomVector(r);
    for (let tries = 0; severity(cvssScore(v)) !== band && tries < 2000; tries++) v = randomVector(r);
    const got = severity(cvssScore(v)) as (typeof BANDS)[number];
    return {
      scenario: SCAN, title: 'Scan finding', rows: oneFinding(r, v, false),
      stem: 'Which severity rating does this base score fall in?',
      options: BANDS.map(b => b === got
        ? ok(b, `${score(v)} is in the ${b.toLowerCase()} band, ${RANGE[b]}.`)
        : no(b, `${b} covers ${RANGE[b]}; ${score(v)} falls in ${got.toLowerCase()} (${RANGE[got]}).`)),
    };
  },
};

type Need = 'AV' | 'PR' | 'UI';
interface Threat { who: string; need: Record<Need, string> }
const THREATS: Threat[] = [
  { who: 'an attacker on the internet with no account who needs no help from any user', need: { AV: 'N', PR: 'N', UI: 'N' } },
  { who: 'an attacker on the internet with no account who can get a user to open a file or link', need: { AV: 'N', PR: 'N', UI: 'R' } },
  { who: 'someone signed in to the machine with an ordinary account who wants more access, with no help from anyone', need: { AV: 'L', PR: 'L', UI: 'N' } },
  { who: 'a visitor on the guest network segment with no account and no help from any user', need: { AV: 'A', PR: 'N', UI: 'N' } },
  { who: 'someone with a few minutes of physical access to the device and no account', need: { AV: 'P', PR: 'N', UI: 'N' } },
  { who: 'a remote attacker holding one stolen ordinary user account, with no help from anyone', need: { AV: 'N', PR: 'L', UI: 'N' } },
];
/**
 * Values that ask for more than the threat has, so a finding with one of them is out of its reach: a closer position,
 * a bigger account, or a user's help it cannot get. (Values asking for less would be within reach too, so they are never
 * used for a wrong finding; nor is any position for someone at the device, which is ambiguous.)
 */
const HARDER: Record<Need, Record<string, string[]>> = {
  AV: { N: ['A', 'L', 'P'], A: ['L', 'P'], L: ['P'], P: [] },
  PR: { N: ['L', 'H'], L: ['H'], H: [] },
  UI: { N: ['R'], R: [] },
};
const PLACE: Record<string, string> = { A: 'on the same local segment', L: 'signed in on the machine', P: 'physically at the device' };
const WHY_OFF: Record<Need, (have: string) => string> = {
  AV: have => `${said('AV', have)} means the attacker must be ${PLACE[have]}, which this attacker is not.`,
  PR: have => `${said('PR', have)} needs ${have === 'L' ? 'an ordinary user account' : 'an administrator account'}, more than this attacker has.`,
  UI: () => 'UI:R (Required) means a user must act first, and this attacker has no user to help.',
};

interface Row { id: string; v: Vector; off?: Need; have?: string }

const MATCH_FACT: CvssFact = {
  id: 'match',
  label: 'Matching a vector to a threat',
  takeaway: 'Read the vector, not just the score: AV shows where the attacker must be, PR the account needed and UI whether a user has to help.',
  build(r) {
    const t = r.pick(THREATS);
    const target = randomVector(r, t.need);
    // Each wrong finding asks for more than the threat has on one metric, a different metric each time where it can.
    const ways = r.shuffle((['AV', 'PR', 'UI'] as const).flatMap(k => HARDER[k][t.need[k]].map(have => ({ k, have }))));
    const byMetric = (['AV', 'PR', 'UI'] as const).map(k => ways.filter(w => w.k === k));
    const picked: { k: Need; have: string }[] = [];
    for (let round = 0; picked.length < 3; round++) for (const list of byMetric) if (list[round] && picked.length < 3) picked.push(list[round]);
    // Short ids, so the finding column stays narrow beside the long vectors on a phone.
    const ids = findingIds(r, 4, false);
    const strings = new Set([vectorString(target)]);
    const decoys: Row[] = picked.map((w, i) => {
      let v = randomVector(r, { ...t.need, [w.k]: w.have });
      while (strings.has(vectorString(v))) v = randomVector(r, { ...t.need, [w.k]: w.have });
      strings.add(vectorString(v));
      return { id: ids[i + 1], v, off: w.k, have: w.have };
    });
    const rows: Row[] = r.shuffle([{ id: ids[0], v: target }, ...decoys]);
    const needText = (['AV', 'PR', 'UI'] as const).map(k => `${k}:${t.need[k]}`).join(', ');
    return {
      scenario: `The security team is most worried about ${t.who}. The scan report lists these findings.`,
      title: 'Scan findings', columns: ['Finding', 'CVSS vector', 'Base score'],
      rows: rows.map(f => [f.id, vectorString(f.v), score(f.v)]),
      stem: 'Which finding matches that threat?',
      options: rows.map(f => f.off
        ? no(f.id, WHY_OFF[f.off](f.have!))
        : ok(f.id, `Its vector has ${needText}, which is exactly what this attacker can do. The score does not decide it; the vector does.`)),
    };
  },
};

/** In teaching order: each metric, then the bands, then reading a whole vector against a threat. */
export const CVSS_FACTS: CvssFact[] = [AV_FACT, AC_FACT, PR_FACT, UI_FACT, SCOPE_FACT, IMPACT_FACT, SEVERITY_FACT, MATCH_FACT];

export function buildCvssQuestion(fact: CvssFact, seed: number): ChoiceQuestion {
  const built = fact.build(new Rand(seed));
  return {
    id: `gen-cvss-${fact.id}-${seed}`, kind: 'single', domain: 4, objective: '4.3',
    scenario: built.scenario,
    stem: built.stem,
    blocks: [{ kind: 'table', title: built.title, ...(built.columns ? { columns: built.columns, mono: [1] } : {}), rows: built.rows }],
    options: built.options,
    takeaway: fact.takeaway,
  };
}
