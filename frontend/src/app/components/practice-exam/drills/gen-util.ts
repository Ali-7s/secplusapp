/**
 * Small helpers shared by the question generators: a seeded random source with the picks they need, and the
 * formatting of times, money and addresses. Everything comes from the seed, so the same seed rebuilds the same question.
 */

import { seededRandom } from '../../../utils/exam-engine';

export class Rand {
  private readonly next: () => number;
  constructor(seed: number) { this.next = seededRandom(seed); }

  /** A number in [0, 1). */
  float(): number { return this.next(); }
  /** A whole number from lo to hi, both included. */
  int(lo: number, hi: number): number { return lo + Math.floor(this.next() * (hi - lo + 1)); }
  pick<T>(list: readonly T[]): T { return list[Math.floor(this.next() * list.length)]; }
  chance(p: number): boolean { return this.next() < p; }
  shuffle<T>(list: readonly T[]): T[] {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }
  /** `n` different items from the list, in random order. */
  some<T>(list: readonly T[], n: number): T[] { return this.shuffle(list).slice(0, n); }
}

/** A seed for a new question: different every time, small enough to save. */
export const newSeed = () => Math.floor(Math.random() * 2 ** 31);

// ── Time ─────────────────────────────────────────────────────────────────────

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const pad = (n: number) => String(n).padStart(2, '0');

/** A moment in a log, as seconds from midnight on a chosen day. */
export interface Day { month: number; day: number }

export const randomDay = (r: Rand): Day => ({ month: r.int(0, 11), day: r.int(1, 28) });

/** "02:14:07". */
export const clock = (s: number) => `${pad(Math.floor(s / 3600) % 24)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
/** "2026-11-20 03:12:40", as proxies write it (the W3C extended log format's date and time fields). */
export const isoTime = (d: Day, s: number) => `2026-${pad(d.month + 1)}-${pad(d.day)} ${clock(s)}`;
/** "Nov  8 01:58:12", as syslog writes it: a one-digit day is padded with a space, not a zero. */
export const syslogTime = (d: Day, s: number) => `${MONTHS[d.month]} ${String(d.day).padStart(2, ' ')} ${clock(s)}`;
/** "11/20/2026 03:12:40 AM", as a SIEM shows a Windows event's time. */
export const winTime = (d: Day, s: number) => {
  const h = Math.floor(s / 3600) % 24;
  return `${pad(d.month + 1)}/${pad(d.day)}/2026 ${pad(h % 12 || 12)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)} ${h < 12 ? 'AM' : 'PM'}`;
};
/** "[20/Nov/2026:03:12:40 +0000]", as web servers write it in an access log. */
export const clfTime = (d: Day, s: number) => `[${pad(d.day)}/${MONTHS[d.month]}/2026:${clock(s)} +0000]`;
/** "date=2026-11-20 time=03:12:40", as firewalls that log name=value pairs start a line. */
export const kvTime = (d: Day, s: number) => `date=2026-${pad(d.month + 1)}-${pad(d.day)} time=${clock(s)}`;

// ── Addresses ────────────────────────────────────────────────────────────────

/** An internet address from the documentation ranges (RFC 5737). */
export const outsideIp = (r: Rand) => `${r.pick(['192.0.2', '198.51.100', '203.0.113'])}.${r.int(2, 254)}`;
/** A client port the operating system picks. */
export const clientPort = (r: Rand) => r.int(49152, 65000);

/** Made-up staff accounts. */
export const USERS = [
  'a.khan', 'b.osei', 'c.lindqvist', 'd.chen', 'e.novak', 'f.rossi', 'g.mbeki', 'h.tanaka', 'i.silva', 'j.murphy',
  'k.adeyemi', 'l.berg', 'm.haddad', 'n.costa', 'o.walsh', 'p.ivanova', 'r.santos', 's.patel', 't.nguyen', 'v.moreau',
];

// ── Money and numbers ────────────────────────────────────────────────────────

/** "$12,500", or "-$4,000". */
export const money = (n: number) => `${n < 0 ? '-' : ''}$${Math.round(Math.abs(n)).toLocaleString('en-US')}`;
/** "1,234". */
export const whole = (n: number) => Math.round(n).toLocaleString('en-US');
/** "2 h", "1 h 30 min", "45 min", for a number of minutes. */
export function duration(min: number): string {
  const h = Math.floor(min / 60), m = min % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}
