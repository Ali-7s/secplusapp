/**
 * CVSS 3.1 base metrics and scoring, kept apart from the calculator component so the generated CVSS questions (exam
 * drills) can use them without the component.
 */

export type MetricId = 'AV' | 'AC' | 'PR' | 'UI' | 'S' | 'C' | 'I' | 'A';
export type Vector = Record<MetricId, string>;

export interface Metric {
  id: MetricId;
  name: string;
  ask: string;
  values: { v: string; l: string; tip: string }[];
}

const CIA = (what: string): Metric['values'] => [
  { v: 'H', l: 'High', tip: `Total loss of ${what}, or a serious loss of the most important part` },
  { v: 'L', l: 'Low', tip: `Some loss of ${what}, limited in what the attacker can reach` },
  { v: 'N', l: 'None', tip: `No loss of ${what}` },
];

export const METRICS: Metric[] = [
  { id: 'AV', name: 'Attack vector', ask: 'From where can the attacker exploit it?', values: [
    { v: 'N', l: 'Network', tip: 'From anywhere that can reach it, including the internet' },
    { v: 'A', l: 'Adjacent', tip: 'Only from the same local network or Bluetooth range' },
    { v: 'L', l: 'Local', tip: 'Only with a session on the machine, or by tricking its user into opening a file' },
    { v: 'P', l: 'Physical', tip: 'Only by touching the device' },
  ] },
  { id: 'AC', name: 'Attack complexity', ask: 'Does it need conditions the attacker cannot control?', values: [
    { v: 'L', l: 'Low', tip: 'It works every time' },
    { v: 'H', l: 'High', tip: 'It needs a race condition, a man-in-the-middle position or other preparation' },
  ] },
  { id: 'PR', name: 'Privileges required', ask: 'What account does the attacker need first?', values: [
    { v: 'N', l: 'None', tip: 'No account at all' },
    { v: 'L', l: 'Low', tip: 'An ordinary user account' },
    { v: 'H', l: 'High', tip: 'An administrator account' },
  ] },
  { id: 'UI', name: 'User interaction', ask: 'Does someone else have to do something?', values: [
    { v: 'N', l: 'None', tip: 'The attacker does it alone' },
    { v: 'R', l: 'Required', tip: 'A user must click, open or visit something' },
  ] },
  { id: 'S', name: 'Scope', ask: 'Can it affect things beyond the vulnerable component?', values: [
    { v: 'U', l: 'Unchanged', tip: 'Only the vulnerable component and what it controls' },
    { v: 'C', l: 'Changed', tip: 'It breaks out to other components, such as a browser user or the host under a VM' },
  ] },
  { id: 'C', name: 'Confidentiality', ask: 'Can the attacker read data?', values: CIA('confidentiality') },
  { id: 'I', name: 'Integrity', ask: 'Can the attacker change data?', values: CIA('integrity') },
  { id: 'A', name: 'Availability', ask: 'Can the attacker stop it working?', values: CIA('availability') },
];

const AV: Record<string, number> = { N: 0.85, A: 0.62, L: 0.55, P: 0.2 };
const AC: Record<string, number> = { L: 0.77, H: 0.44 };
const UI: Record<string, number> = { N: 0.85, R: 0.62 };
const IMPACT: Record<string, number> = { H: 0.56, L: 0.22, N: 0 };

/** CVSS 3.1's own rounding: up to one decimal place, done in integers to avoid floating-point surprises. */
function roundUp(x: number): number {
  const i = Math.round(x * 100000);
  return i % 10000 === 0 ? i / 100000 : (Math.floor(i / 10000) + 1) / 10;
}

/** The CVSS 3.1 base score, exactly as the specification computes it. */
export function cvssScore(v: Vector): number {
  const changed = v.S === 'C';
  const pr = v.PR === 'N' ? 0.85 : v.PR === 'L' ? (changed ? 0.68 : 0.62) : (changed ? 0.5 : 0.27);
  const iss = 1 - (1 - IMPACT[v.C]) * (1 - IMPACT[v.I]) * (1 - IMPACT[v.A]);
  const impact = changed ? 7.52 * (iss - 0.029) - 3.25 * Math.pow(iss - 0.02, 15) : 6.42 * iss;
  const exploitability = 8.22 * AV[v.AV] * AC[v.AC] * pr * UI[v.UI];
  if (impact <= 0) return 0;
  return roundUp(Math.min((changed ? 1.08 : 1) * (impact + exploitability), 10));
}

export function severity(score: number): 'None' | 'Low' | 'Medium' | 'High' | 'Critical' {
  if (score === 0) return 'None';
  if (score < 4) return 'Low';
  if (score < 7) return 'Medium';
  if (score < 9) return 'High';
  return 'Critical';
}

export const vectorString = (v: Vector) => 'CVSS:3.1/' + METRICS.map(m => `${m.id}:${v[m.id]}`).join('/');
