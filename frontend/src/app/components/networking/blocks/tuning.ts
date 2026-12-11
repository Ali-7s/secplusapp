/**
 * The SIEM tuning lab's engine: choose which logs the SIEM aggregates, tune seven alert rules and set log
 * retention, then run a week with seven attacks hidden in normal noise. Two analysts can read 40 alerts a day; past
 * that, alerts are closed unread. Pure, for the spec.
 */

export type SourceId = 'dc' | 'fw' | 'netflow' | 'snmp' | 'edr' | 'scap';

export const SOURCES: { id: SourceId; name: string; short: string }[] = [
  { id: 'dc', name: 'Domain controllers (Windows security logs)', short: 'domain controller logs' },
  { id: 'fw', name: 'Firewalls', short: 'firewall logs' },
  { id: 'netflow', name: 'NetFlow from the core switch', short: 'NetFlow records' },
  { id: 'snmp', name: 'SNMP traps from the switches', short: 'SNMP traps' },
  { id: 'edr', name: 'Endpoint agents (antivirus and EDR)', short: 'endpoint agent logs' },
  { id: 'scap', name: 'Nightly SCAP scans of the servers against the hardening benchmark', short: 'SCAP scan results' },
];

export interface Rule {
  id: string;
  name: string;
  source: SourceId;
  /** Each setting and how many alerts a day it raises in a normal week. */
  options: { id: string; name: string; perDay: number }[];
}

export const RULES: Rule[] = [
  { id: 'signin', name: 'Failed sign-ins', source: 'dc', options: [
    { id: 'every', name: 'Alert on every failure', perDay: 380 },
    { id: 'five', name: '5 failures on one account in 10 minutes', perDay: 6 },
    { id: 'off', name: 'Off', perDay: 0 }] },
  { id: 'scan', name: 'Port scan', source: 'fw', options: [
    { id: 'all', name: 'Any source', perDay: 120 },
    { id: 'host', name: 'Except the vulnerability scanner\'s address', perDay: 2 },
    { id: 'subnet', name: 'Except the whole server subnet', perDay: 1 },
    { id: 'off', name: 'Off', perDay: 0 }] },
  { id: 'upload', name: 'Large upload to the internet', source: 'fw', options: [
    { id: '10', name: 'Over 10 MB', perDay: 90 },
    { id: '500', name: 'Over 500 MB', perDay: 3 },
    { id: 'off', name: 'Off', perDay: 0 }] },
  { id: 'admin', name: 'Account added to an admin group', source: 'dc', options: [
    { id: 'on', name: 'On', perDay: 1 }, { id: 'off', name: 'Off', perDay: 0 }] },
  { id: 'beacon', name: 'Regular calls to the same outside address', source: 'netflow', options: [
    { id: 'on', name: 'On', perDay: 4 }, { id: 'off', name: 'Off', perDay: 0 }] },
  { id: 'port', name: 'Device connected to an unused switch port', source: 'snmp', options: [
    { id: 'on', name: 'On', perDay: 1 }, { id: 'off', name: 'Off', perDay: 0 }] },
  { id: 'drift', name: 'Server no longer matches the benchmark', source: 'scap', options: [
    { id: 'on', name: 'On', perDay: 2 }, { id: 'off', name: 'Off', perDay: 0 }] },
  { id: 'pup', name: 'Unwanted software found (low risk)', source: 'edr', options: [
    { id: 'alert', name: 'Raise an alert', perDay: 70 },
    { id: 'report', name: 'Put it in the weekly report', perDay: 0 },
    { id: 'off', name: 'Off', perDay: 0 }] },
];

export const CAPACITY = 40;

export interface TuningPlan { sources: SourceId[]; rules: Record<string, string>; archive: boolean }

export const TUNING_START: TuningPlan = {
  sources: [],
  rules: { signin: 'every', scan: 'all', upload: '10', admin: 'off', beacon: 'off', port: 'off', drift: 'off', pup: 'alert' },
  archive: false,
};

interface Attack { id: string; when: string; what: string; rule: string; catches: string[]; caught: string; missed: string }

export const ATTACKS: Attack[] = [
  { id: 'brute', when: 'Monday 01:00', what: '300 password guesses against the finance director\'s account', rule: 'signin', catches: ['every', 'five'],
    caught: 'The failed sign-in rule fired within ten minutes, and the account was locked and its owner called.',
    missed: 'Nothing alerted on the guesses, and the 301st worked.' },
  { id: 'scan', when: 'Tuesday 14:00', what: 'A compromised web server in the server subnet scans the office network', rule: 'scan', catches: ['all', 'host'],
    caught: 'The scan rule fired. Excluding only the scanner\'s own address kept the real scan visible.',
    missed: 'No alert. Excluding a whole subnet hides an attacker inside it too: exclude the one address that causes the noise.' },
  { id: 'exfil', when: 'Wednesday 03:00', what: '4 GB uploaded to an unknown file-sharing site', rule: 'upload', catches: ['10', '500'],
    caught: 'The large upload rule fired at 03:05, and the transfer was blocked half way.',
    missed: 'The upload finished unseen. The data was found for sale a month later.' },
  { id: 'admin', when: 'Wednesday 09:30', what: 'A new account is added to the domain admins group', rule: 'admin', catches: ['on'],
    caught: 'The admin group rule fired within a minute. Nobody had requested the change, so the account was disabled.',
    missed: 'The attacker kept a domain admin account for weeks.' },
  { id: 'beacon', when: 'All week', what: 'Malware on a laptop calls the same outside address every 60 seconds', rule: 'beacon', catches: ['on'],
    caught: 'NetFlow showed the steady rhythm of calls, and the rule flagged it. The laptop was isolated.',
    missed: 'Each call was small and normal-looking. Only flow data shows the pattern, and no rule looked at it.' },
  { id: 'rogue', when: 'Thursday 11:00', what: 'A small device is plugged into an empty meeting room network port', rule: 'port', catches: ['on'],
    caught: 'The switch sent an SNMP trap as the unused port came up, and someone found the device within the hour.',
    missed: 'Nothing watched the switch ports. The device sat on the network for a month.' },
  { id: 'drift', when: 'Friday 16:00', what: 'An admin turns off a file server\'s host firewall "for a quick test" and goes home', rule: 'drift', catches: ['on'],
    caught: 'That night\'s SCAP scan checked every server against the benchmark in the same standard way, flagged the disabled firewall, and it was back on by Saturday morning.',
    missed: 'Nothing compared the servers with the benchmark. The firewall stayed off for months.' },
];

export interface AttackResult { id: string; when: string; what: string; ok: boolean; text: string }
export interface TuningWeek { perDay: number; overloaded: boolean; attacks: AttackResult[]; archive: { ok: boolean; text: string } }

const rule = (id: string) => RULES.find(r => r.id === id)!;

export function alertsPerDay(p: TuningPlan): number {
  return RULES.reduce((n, r) => n + (p.sources.includes(r.source) ? r.options.find(o => o.id === p.rules[r.id])?.perDay ?? 0 : 0), 0);
}

export function runTuning(p: TuningPlan): TuningWeek {
  const perDay = alertsPerDay(p);
  const overloaded = perDay > CAPACITY;
  const attacks = ATTACKS.map(a => {
    const r = rule(a.rule);
    const base = { id: a.id, when: a.when, what: a.what };
    if (!p.sources.includes(r.source)) {
      const src = SOURCES.find(s => s.id === r.source)!.short;
      return { ...base, ok: false, text: `The SIEM never saw it: log aggregation left out the ${src}, so no rule could fire.` };
    }
    if (!a.catches.includes(p.rules[a.rule])) return { ...base, ok: false, text: a.missed };
    if (overloaded) return { ...base, ok: false, text: `The rule fired, but with ${perDay} alerts a day and time for ${CAPACITY}, analysts were closing alerts unread. This one went with them.` };
    return { ...base, ok: true, text: a.caught };
  });
  const archive = p.archive
    ? { ok: true, text: 'In May, a breach investigation needed January\'s sign-in logs. They came back from the archive in an hour.' }
    : { ok: false, text: 'In May, a breach investigation needed January\'s sign-in logs. They had been deleted after 30 days.' };
  return { perDay, overloaded, attacks, archive };
}

export type TuningMission = 'fatigue' | 'exclude' | 'sources' | 'archive' | 'perfect';
export const TUNING_MISSIONS: { id: TuningMission; text: string }[] = [
  { id: 'fatigue', text: `Run a week with more than ${CAPACITY} alerts a day, and see what happens` },
  { id: 'exclude', text: 'Silence the vulnerability scanner without hiding the real scan' },
  { id: 'sources', text: 'Catch the attacks that only show in NetFlow, SNMP traps and SCAP scans' },
  { id: 'archive', text: 'Have January\'s logs when the investigation needs them' },
  { id: 'perfect', text: `Catch all seven attacks with ${CAPACITY} alerts a day or fewer, and keep the logs` },
];

export function tuningMissions(p: TuningPlan): TuningMission[] {
  const w = runTuning(p);
  const ok = (id: string) => w.attacks.find(a => a.id === id)!.ok;
  const out: TuningMission[] = [];
  if (w.overloaded) out.push('fatigue');
  if (p.rules['scan'] === 'host' && ok('scan')) out.push('exclude');
  if (ok('beacon') && ok('rogue') && ok('drift')) out.push('sources');
  if (w.archive.ok) out.push('archive');
  if (w.attacks.every(a => a.ok) && w.archive.ok) out.push('perfect');
  return out;
}
