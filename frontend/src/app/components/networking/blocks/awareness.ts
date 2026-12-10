/**
 * The awareness lab's engine: a year of a security awareness program. Training, phishing simulations, how clicks
 * are handled and a report button shape two numbers each month: how many staff click a phish and how many report
 * it. Eight real incidents test whether the right topics were taught recently enough. Pure, for the spec.
 */

export type Cadence = 'yearly' | 'quarterly' | 'monthly';
export type Sims = 'none' | 'quarterly' | 'monthly';
export type OnClick = 'shame' | 'teach' | 'discipline';
export type Topic = 'social' | 'media' | 'situational' | 'passwords' | 'opsec' | 'remote' | 'insider';

export interface Program { onboarding: boolean; cadence: Cadence; sims: Sims; onClick: OnClick; button: boolean; topics: Topic[] }

export const START: Program = { onboarding: false, cadence: 'yearly', sims: 'none', onClick: 'shame', button: false, topics: [] };

export const TOPICS: { id: Topic; name: string }[] = [
  { id: 'social', name: 'Social engineering, including calls and texts' },
  { id: 'media', name: 'Removable media and cables' },
  { id: 'situational', name: 'Situational awareness: tailgating, visitors' },
  { id: 'passwords', name: 'Password managers and reuse' },
  { id: 'opsec', name: 'Operational security: what not to post' },
  { id: 'remote', name: 'Hybrid and remote work' },
  { id: 'insider', name: 'Insider threat: what to report' },
];

export interface Incident { month: number; what: string; topic: Topic | 'report'; good: string; bad: string }

export const INCIDENTS: Incident[] = [
  { month: 2, topic: 'social', what: 'A caller "from IT" asks a buyer to read out the code on their authenticator app.',
    good: 'The buyer recognises vishing, hangs up and reports the call.', bad: 'The buyer reads out the code, and the caller signs in as them.' },
  { month: 3, topic: 'media', what: 'A USB stick labelled "Bonuses 2027" is found in the car park.',
    good: 'It goes to IT unopened.', bad: 'Someone plugs it in to see the bonuses, and malware runs.' },
  { month: 5, topic: 'report', what: 'A real phishing email reaches 400 staff at 09:00.',
    good: 'Dozens report it in minutes, and the SOC pulls every copy by 09:10.', bad: 'Hardly anyone reports it. It sits in inboxes all morning, and 30 people enter their passwords.' },
  { month: 6, topic: 'situational', what: 'A stranger carrying boxes follows staff through the badge door.',
    good: 'Staff ask to see a badge and walk them to reception.', bad: 'Someone holds the door. The stranger walks out with a laptop.' },
  { month: 7, topic: 'passwords', what: 'A shopping site leaks its passwords, and some staff used the same password at work.',
    good: 'Staff use a password manager with a different password everywhere, so the leak opens nothing at work.', bad: 'Attackers try the leaked passwords on the VPN, and three work.' },
  { month: 8, topic: 'opsec', what: 'A team posts a celebration photo with the network diagram on the whiteboard behind them.',
    good: 'They check the background first and crop it out.', bad: 'The diagram, with server names and addresses, is public for a week.' },
  { month: 10, topic: 'remote', what: 'A remote worker joins public Wi-Fi in a café and works on customer files.',
    good: 'They use the VPN and a privacy screen, and lock the laptop when they step away.', bad: 'Customer files cross an open network, and the screen is visible to the next table.' },
  { month: 11, topic: 'insider', what: 'An engineer who has resigned starts copying the customer database to a personal drive.',
    good: 'A colleague recognises the warning sign and reports it. The copy is stopped.', bad: 'A colleague notices but says nothing. The data leaves with the engineer.' },
];

export interface Month { month: number; sim: boolean; trained: boolean; click: number; report: number }
export interface YearResult { months: Month[]; incidents: { incident: Incident; ok: boolean }[]; click: number; report: number }

const trainedIn = (p: Program, m: number) => p.cadence === 'monthly' || (p.cadence === 'quarterly' && m % 3 === 1) || (p.cadence === 'yearly' && m === 1);
const simIn = (p: Program, m: number) => p.sims === 'monthly' || (p.sims === 'quarterly' && m % 3 === 0);

export function runYear(p: Program): YearResult {
  let s = 0.3; let r = 0.03; const months: Month[] = [];
  // How many staff will ever report: a report button makes it easy; punishing clicks makes people hide them.
  const fear = p.sims === 'none' || p.onClick === 'teach' ? 1 : p.onClick === 'discipline' ? 0.45 : 0.3;
  const cap = (p.button ? 0.85 : 0.3) * fear;
  for (let m = 1; m <= 12; m++) {
    const trained = trainedIn(p, m); const sim = simIn(p, m);
    if (trained) s *= p.topics.includes('social') ? 0.8 : 0.9;
    if (sim) s *= p.onClick === 'teach' ? 0.7 : p.onClick === 'shame' ? 0.85 : 0.8;
    s += (0.3 - s) * 0.06;
    if (!p.onboarding) s += 0.012;
    r += (cap - r) * (sim ? 0.3 : 0.06);
    months.push({ month: m, sim, trained, click: s, report: r });
  }
  const lastTrained = (m: number) => { for (let k = m; k >= 1; k--) if (trainedIn(p, k)) return k; return -99; };
  const incidents = INCIDENTS.map(incident => ({
    incident,
    ok: incident.topic === 'report'
      ? months[incident.month - 1].report >= 0.4
      : p.topics.includes(incident.topic) && incident.month - lastTrained(incident.month) <= 3,
  }));
  return { months, incidents, click: s, report: r };
}

export const pct = (x: number) => `${Math.round(x * 100)}%`;

export type AwarenessMission = 'shame' | 'click' | 'report' | 'incidents' | 'perfect';
export const AWARENESS_MISSIONS: { id: AwarenessMission; text: string }[] = [
  { id: 'shame', text: 'Name and shame everyone who clicks a simulation, and watch what happens to reporting' },
  { id: 'click', text: 'Get the click rate under 5% by month 12' },
  { id: 'report', text: 'Get the report rate over 60% by month 12' },
  { id: 'incidents', text: 'Stop all eight real incidents' },
  { id: 'perfect', text: 'All three at once in one year' },
];

export function awarenessMissions(p: Program): AwarenessMission[] {
  const y = runYear(p);
  const out: AwarenessMission[] = [];
  const click = y.click < 0.05; const report = y.report > 0.6; const incidents = y.incidents.every(i => i.ok);
  if (p.onClick === 'shame' && p.sims !== 'none') out.push('shame');
  if (click) out.push('click');
  if (report) out.push('report');
  if (incidents) out.push('incidents');
  if (click && report && incidents) out.push('perfect');
  return out;
}
