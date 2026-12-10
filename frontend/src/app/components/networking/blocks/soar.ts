/**
 * The SOAR lab's engine: a playbook for emails that users report as phishing, run against a test day of seven
 * reports. Shows what automation buys (reaction time, analyst time) and what it costs when a step is wrong, a guard
 * rail is missing or the threat intel API it depends on goes down. Pure, for the spec.
 */

export type CleanRoute = 'close' | 'analyst';
export type UnknownRoute = 'analyst' | 'close' | 'malicious';
export type DownRoute = 'analyst' | 'close' | 'wait';

export interface Playbook {
  /** Look the email up with the threat intel API. Without it every report counts as unknown. */
  enrich: boolean;
  /** When the email is treated as malicious. */
  pull: boolean; block: boolean; reset: boolean;
  onClean: CleanRoute;
  onUnknown: UnknownRoute;
  /** When the threat intel API does not answer. */
  intelDown: DownRoute;
  ticket: boolean; reply: boolean;
  /** Guard rail: never block our own domain or an allow-listed partner. */
  guard: boolean;
}

export const START: Playbook = {
  enrich: false, pull: false, block: false, reset: false, onClean: 'analyst', onUnknown: 'analyst', intelDown: 'wait', ticket: false, reply: false, guard: false,
};

export interface Report {
  id: string; time: string; subject: string; from: string; domain: string;
  truth: 'malicious' | 'clean';
  /** What the threat intel API says. 'down' means it did not answer. */
  intel: 'malicious' | 'clean' | 'unknown' | 'down';
  copies: number; clicked: number;
  /** More people who click while it stays in inboxes. */
  moreClicks: number;
  internal?: boolean; partner?: boolean;
  /** The sender sends a second wave later unless it is blocked. */
  wave?: number;
}

export const REPORTS: Report[] = [
  { id: 'r1', time: '09:05', subject: 'Invoice overdue: pay today', from: 'billing@invoices-pay.example', domain: 'invoices-pay.example',
    truth: 'malicious', intel: 'malicious', copies: 40, clicked: 3, moreClicks: 6, wave: 30 },
  { id: 'r2', time: '09:40', subject: 'Monthly product news', from: 'news@supplier.example', domain: 'supplier.example',
    truth: 'clean', intel: 'clean', copies: 120, clicked: 0, moreClicks: 0 },
  { id: 'r3', time: '10:15', subject: 'Signed contract, version 3', from: 'legal@partner.example (an allow-listed partner)', domain: 'partner.example',
    truth: 'clean', intel: 'unknown', copies: 6, clicked: 0, moreClicks: 0, partner: true },
  { id: 'r4', time: '11:30', subject: 'Updated holiday rota', from: 'j.diaz@corp.example (our own domain)', domain: 'corp.example',
    truth: 'malicious', intel: 'malicious', copies: 25, clicked: 1, moreClicks: 3, internal: true },
  { id: 'r5', time: '13:05', subject: 'Your password expires today', from: 'it-desk@corp-helpdesk.example (registered yesterday)', domain: 'corp-helpdesk.example',
    truth: 'malicious', intel: 'unknown', copies: 30, clicked: 2, moreClicks: 4 },
  { id: 'r6', time: '14:10', subject: 'Parcel held: confirm delivery', from: 'track@parcel-notice.example', domain: 'parcel-notice.example',
    truth: 'malicious', intel: 'down', copies: 35, clicked: 1, moreClicks: 3 },
  { id: 'r7', time: '15:20', subject: 'Planned maintenance on Saturday', from: 'it@corp.example (our own domain)', domain: 'corp.example',
    truth: 'clean', intel: 'clean', copies: 300, clicked: 0, moreClicks: 0, internal: true },
];

/** How long an escalation takes: the on-call analyst picks it up, checks it and contains it by hand. */
export const ANALYST_MINUTES = 15;
const ANALYST_CONTAIN = 20;
/** The threat intel API is down from 14:00 to 16:00, so a queued report at 14:10 waits 110 minutes. */
const WAIT = 110;

export type Route = 'auto' | 'close' | 'analyst' | 'wait';
export interface ReportResult {
  report: Report;
  verdict: string;
  route: Route;
  did: string[];
  harms: string[];
  /** Minutes from the report until every copy was pulled; null if it never was. */
  containedIn: number | null;
  analyst: number;
  ownBlock: boolean;
}

function route(pb: Playbook, r: Report): { verdict: string; route: Route } {
  const unknown = (): Route => pb.onUnknown === 'malicious' ? 'auto' : pb.onUnknown;
  if (!pb.enrich) return { verdict: 'not looked up', route: unknown() };
  if (r.intel === 'down') return { verdict: 'no answer from the API', route: pb.intelDown === 'wait' ? 'wait' : pb.intelDown };
  if (r.intel === 'malicious') return { verdict: 'malicious', route: 'auto' };
  if (r.intel === 'clean') return { verdict: 'clean', route: pb.onClean };
  return { verdict: 'unknown', route: unknown() };
}

const people = (n: number) => `${n} ${n === 1 ? 'person' : 'people'}`;

export function runReport(pb: Playbook, r: Report): ReportResult {
  const { verdict, route: rt } = route(pb, r);
  const malicious = r.truth === 'malicious';
  const did: string[] = []; const harms: string[] = [];
  let containedIn: number | null = null; let analyst = 0; let ownBlock = false;

  if (rt === 'analyst') {
    analyst = ANALYST_MINUTES;
    if (malicious) {
      containedIn = ANALYST_CONTAIN;
      did.push(`An analyst confirmed the phish and contained it by hand in ${ANALYST_CONTAIN} minutes`);
    } else did.push('An analyst checked it and closed it as safe');
  } else if (rt === 'close') {
    did.push('Closed as safe');
    if (malicious) harms.push(`It was a phish. It stayed in ${r.copies} inboxes and ${people(r.moreClicks)} more clicked.`);
  } else {
    const delay = rt === 'wait' ? WAIT : 0;
    if (rt === 'wait') did.push('Queued until the API came back at 16:00');
    if (pb.pull) {
      did.push(`Pulled ${r.copies} copies from mailboxes`);
      if (malicious) containedIn = delay || 1;
      else harms.push(`A legitimate email was pulled from ${r.copies} inboxes.`);
      if (malicious && delay) harms.push(`While it waited, ${people(r.moreClicks)} more clicked.`);
    } else if (malicious) harms.push(`Nothing pulled it. It stayed in ${r.copies} inboxes and ${people(r.moreClicks)} more clicked.`);

    if (pb.block) {
      if ((r.internal || r.partner) && pb.guard) did.push(`Block skipped by the guard rail: ${r.domain} is ${r.internal ? 'our own domain' : 'an allow-listed partner'}`);
      else if (r.internal) { ownBlock = true; harms.push(`It blocked ${r.domain}, our own domain. Internal email stopped for two hours.`); }
      else if (malicious) did.push(`Blocked ${r.domain}`);
      else harms.push(`It blocked ${r.domain}, so its real emails now bounce.`);
    } else if (malicious && r.wave) harms.push(`The sender was not blocked, and a second wave of ${r.wave} emails arrived at 10:30.`);

    if (malicious) {
      const clickers = r.clicked === 1 ? 'the person who clicked' : `the ${r.clicked} people who clicked`;
      const who = r.internal ? `${clickers}, and of j.diaz's account that sent it` : clickers;
      if (pb.reset) did.push(`Reset the passwords of ${who}`);
      else harms.push(`Nothing was reset, so the attacker kept using the stolen passwords of ${who}.`);
    }
  }

  if (pb.ticket) did.push('Opened a ticket');
  if (pb.reply) did.push(rt === 'close' || (rt === 'analyst' && !malicious) ? 'Told the reporter it was safe' : 'Thanked the reporter');
  return { report: r, verdict, route: rt, did, harms, containedIn, analyst, ownBlock };
}

export interface DayResult {
  results: ReportResult[];
  contained: number;
  phish: number;
  slowest: number | null;
  analyst: number;
  harms: number;
}

export function runDay(pb: Playbook): DayResult {
  const results = REPORTS.map(r => runReport(pb, r));
  const phish = results.filter(x => x.report.truth === 'malicious');
  const times = phish.map(x => x.containedIn);
  return {
    results,
    contained: times.filter(t => t !== null).length,
    phish: phish.length,
    slowest: times.includes(null) ? null : Math.max(...(times as number[])),
    analyst: results.reduce((s, x) => s + x.analyst, 0),
    harms: results.reduce((s, x) => s + x.harms.length, 0),
  };
}

export const minutesText = (m: number | null) => m === null ? 'never' : m <= 1 ? 'under a minute' : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;

export type SoarMission = 'fast' | 'outage' | 'down' | 'minutes' | 'noharm' | 'records' | 'perfect';
export const SOAR_MISSIONS: { id: SoarMission; text: string }[] = [
  { id: 'fast', text: 'Pull every copy of the 09:05 phish within a minute of the report' },
  { id: 'outage', text: 'Block the sender of every phish with no guard rail, and see what happens at 11:30' },
  { id: 'down', text: 'Contain the 14:10 phish within 30 minutes, while the threat intel API is down' },
  { id: 'minutes', text: 'Contain all four phish with under an hour of analyst time (by hand it takes 105 minutes)' },
  { id: 'noharm', text: 'Pull or block nothing legitimate' },
  { id: 'records', text: 'Give every report a ticket and a reply' },
  { id: 'perfect', text: 'A perfect day: all of the above except the outage, with no harm at all' },
];

export function soarMissions(pb: Playbook): SoarMission[] {
  const day = runDay(pb);
  const by = (id: string) => day.results.find(x => x.report.id === id)!;
  const out: SoarMission[] = [];
  const fast = by('r1').containedIn !== null && by('r1').containedIn! <= 1;
  const down = pb.enrich && by('r6').containedIn !== null && by('r6').containedIn! <= 30;
  const minutes = day.contained === day.phish && day.analyst < 60;
  const noharm = day.results.filter(x => x.report.truth === 'clean').every(x => x.harms.length === 0);
  const records = pb.ticket && pb.reply;
  if (fast) out.push('fast');
  if (day.results.some(x => x.ownBlock)) out.push('outage');
  if (down) out.push('down');
  if (minutes) out.push('minutes');
  if (noharm) out.push('noharm');
  if (records) out.push('records');
  if (fast && down && minutes && records && day.harms === 0) out.push('perfect');
  return out;
}
