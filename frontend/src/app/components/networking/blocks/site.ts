/**
 * The site security lab's engine: buy physical controls and decoys for a small office with a server room, then
 * run nine attempts, one of them on the server room's cooling. Each attempt is stopped or caught only by the controls that really work on it.
 * Pure, for the spec.
 */

export type SiteControl = 'bollards' | 'fence' | 'lighting' | 'video' | 'guard' | 'badges' | 'vestibule' | 'infrared' | 'environment'
  | 'honeypot' | 'honeynet' | 'honeyfile' | 'honeytoken';

export const SITE_CONTROLS: { id: SiteControl; name: string; sub: string; cost: number; area: string }[] = [
  { id: 'bollards', name: 'Bollards', sub: 'Posts in front of the glass lobby', cost: 20, area: 'Outside' },
  { id: 'fence', name: 'Fencing', sub: 'A 2.4 m fence around the back car park', cost: 30, area: 'Outside' },
  { id: 'lighting', name: 'Lighting', sub: 'Floodlights on the back of the building', cost: 10, area: 'Outside' },
  { id: 'video', name: 'Video surveillance', sub: 'Cameras on every door, watched from reception', cost: 15, area: 'Outside' },
  { id: 'guard', name: 'Security guard', sub: 'At the staff entrance in office hours', cost: 60, area: 'Entrances' },
  { id: 'vestibule', name: 'Access control vestibule', sub: 'Two doors at the staff entrance; one opens at a time, one badge per person', cost: 40, area: 'Entrances' },
  { id: 'badges', name: 'Access badges', sub: 'Badge readers on the internal doors', cost: 25, area: 'Inside' },
  { id: 'infrared', name: 'Infrared sensors', sub: 'Detect body heat moving in the server room', cost: 8, area: 'Inside' },
  { id: 'environment', name: 'Environmental sensors', sub: 'Temperature and water alarms in the server room, reporting to the alarm company, not through the building system', cost: 5, area: 'Inside' },
  { id: 'honeypot', name: 'Honeypot', sub: 'One decoy server that no real user ever touches', cost: 5, area: 'On the network' },
  { id: 'honeynet', name: 'Honeynet', sub: 'A whole decoy network to watch how an attacker moves', cost: 25, area: 'On the network' },
  { id: 'honeyfile', name: 'Honeyfile', sub: 'A tempting decoy file that alerts when opened', cost: 1, area: 'On the network' },
  { id: 'honeytoken', name: 'Honeytoken', sub: 'A fake password and key planted in a config file; alerts when used', cost: 1, area: 'On the network' },
];

export const SITE_BUDGET = 155;

export type Verdict = 'stopped' | 'caught' | 'missed';

export interface Attempt {
  id: string;
  when: string;
  what: string;
  /** Tried in order: the first rule whose controls are all in place decides the outcome. */
  rules: { needs: SiteControl[]; verdict: Exclude<Verdict, 'missed'>; text: string }[];
  /** What happens with none of them, and why the obvious-looking controls did not help. */
  missed: string;
}

export const ATTEMPTS: Attempt[] = [
  {
    id: 'ram', when: 'Sunday 03:10', what: 'A van reverses at the glass lobby to grab the laptops inside.',
    rules: [{ needs: ['bollards'], verdict: 'stopped', text: 'The van hit the bollards and the glass held. Bollards are the one control that stops a vehicle.' }],
    missed: 'The van went through the glass and was gone in two minutes. Cameras and guards record a ram raid; only bollards stop one.',
  },
  {
    id: 'tailgate', when: 'Monday 08:50', what: 'A man in a hi-vis vest carrying boxes follows staff through the staff entrance.',
    rules: [
      { needs: ['vestibule'], verdict: 'stopped', text: 'The vestibule let one badge through per opening. He was left between the two doors with no badge, and turned back.' },
      { needs: ['guard'], verdict: 'stopped', text: 'The guard asked to see his badge and sent him to reception, where he left.' },
    ],
    missed: 'A helpful employee held the door. A badge reader on a door that someone holds open stops nobody: tailgating needs a vestibule or a person to challenge.',
  },
  {
    id: 'wander', when: 'Monday 11:20', what: 'A visitor waiting at reception walks down the corridor towards the server room.',
    rules: [{ needs: ['badges'], verdict: 'stopped', text: 'The server room door needed a badge he did not have. He went back to reception.' }],
    missed: 'The internal doors were unlocked, and he walked into the server room. The guard and the vestibule only watch the staff entrance.',
  },
  {
    id: 'climb', when: 'Tuesday 01:30', what: 'Someone comes over the back wall to break in through the loading door.',
    rules: [
      { needs: ['fence'], verdict: 'stopped', text: 'The 2.4 m fence kept him out of the car park, and he gave up.' },
      { needs: ['video', 'lighting'], verdict: 'caught', text: 'The floodlit camera showed him clearly, and reception called the police while he was still at the door.' },
    ],
    missed: 'Nobody saw him. A camera in the dark records a blur, and lights with no camera or fence just light his way.',
  },
  {
    id: 'hide', when: 'Wednesday 02:00', what: 'A contractor hid in the server room at closing time and moves around in the dark.',
    rules: [{ needs: ['infrared'], verdict: 'caught', text: 'The infrared sensor picked up body heat moving in an empty, dark room, and the alarm company called the police.' }],
    missed: 'In the dark, with the doors locked from inside, nothing noticed him. Cameras need light; infrared sensors detect body heat with none.',
  },
  {
    id: 'scan', when: 'Thursday 10:15', what: 'An attacker on a phished PC scans the network for servers to break into.',
    rules: [
      { needs: ['honeynet'], verdict: 'caught', text: 'The scan touched the decoy network. You watched which tools the attacker tried from server to server, then cut the PC off.' },
      { needs: ['honeypot'], verdict: 'caught', text: 'The scan touched the decoy server. No real user ever does, so the alert had no false positives, and the PC was cut off.' },
    ],
    missed: 'The scan blended in with normal traffic, and the attacker found a real server to work on.',
  },
  {
    id: 'file', when: 'Thursday 14:40', what: 'The attacker browses the file share and opens "Salaries 2026.xlsx".',
    rules: [{ needs: ['honeyfile'], verdict: 'caught', text: 'The file was a honeyfile. Opening it raised an alert naming the account that opened it.' }],
    missed: 'Real salary files look like every other file read, so nothing stood out.',
  },
  {
    id: 'token', when: 'Friday 09:05', what: 'The attacker finds a database password in an old config file and tries it.',
    rules: [{ needs: ['honeytoken'], verdict: 'caught', text: 'The password was a honeytoken that no real system uses. The first sign-in with it raised the alarm.' }],
    missed: 'The password was real and old, so the attacker kept trying others until one worked.',
  },
  {
    id: 'hvac', when: 'Saturday 22:40', what: 'Someone signs in with the air-conditioning contractor\'s shared remote login and switches off the server room\'s cooling.',
    rules: [{ needs: ['environment'], verdict: 'caught', text: 'The temperature alarm went off at 32°C. The on-call engineer shut the servers down cleanly and had the cooling back on within the hour. Hitting the cooling or power that systems depend on is an environmental attack.' }],
    missed: 'By morning the room was at 45°C and two servers had cut out, corrupting the order database. Locks, cameras and decoys watch people; an environmental attack goes after the cooling or power instead.',
  },
];

export interface AttemptResult { attempt: Attempt; verdict: Verdict; text: string }

export function runSite(on: SiteControl[]): AttemptResult[] {
  return ATTEMPTS.map(a => {
    const rule = a.rules.find(r => r.needs.every(n => on.includes(n)));
    return rule ? { attempt: a, verdict: rule.verdict, text: rule.text } : { attempt: a, verdict: 'missed', text: a.missed };
  });
}

export const spend = (on: SiteControl[]) => SITE_CONTROLS.filter(c => on.includes(c.id)).reduce((n, c) => n + c.cost, 0);

export type SiteMission = 'tailgate' | 'dark' | 'decoys' | 'all' | 'budget';
export const SITE_MISSIONS: { id: SiteMission; text: string }[] = [
  { id: 'tailgate', text: 'Stop the tailgater without hiring a guard' },
  { id: 'dark', text: 'Catch the night climber on camera' },
  { id: 'decoys', text: 'Catch all three network intruders with decoys' },
  { id: 'all', text: 'Stop or catch all nine attempts' },
  { id: 'budget', text: `Stop or catch all nine for $${SITE_BUDGET}k or less` },
];

export function siteMissions(on: SiteControl[]): SiteMission[] {
  const r = runSite(on);
  const v = (id: string) => r.find(x => x.attempt.id === id)!;
  const out: SiteMission[] = [];
  if (!on.includes('guard') && v('tailgate').verdict === 'stopped') out.push('tailgate');
  if (v('climb').verdict === 'caught') out.push('dark');
  if (['scan', 'file', 'token'].every(id => v(id).verdict === 'caught')) out.push('decoys');
  const all = r.every(x => x.verdict !== 'missed');
  if (all) out.push('all');
  if (all && spend(on) <= SITE_BUDGET) out.push('budget');
  return out;
}
