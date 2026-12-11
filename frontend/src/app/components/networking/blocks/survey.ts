/**
 * The wireless site survey lab's engine: place up to four access points on ceiling spots in an office, set each one's
 * power and 2.4 GHz channel, then walk a survey that draws a heat map. Every desk needs a strong signal, the car park
 * outside must get no usable signal, and access points that hear each other must not share or overlap a channel.
 * Pure, for the spec.
 */

export const SURVEY_W = 10;
export const SURVEY_H = 6;
export const MAX_APS = 4;
/** The outside wall costs this much signal. */
export const WALL_LOSS = 2;
/** Below 0 a signal is weak; below -WEAK it is unusable. */
export const WEAK = 1.5;

export type CellKind = 'desk' | 'core' | 'park';

/** Rows 0 to 4 are the office, with a lift core in the middle; row 5 is the car park outside. */
export function cellKind(x: number, y: number): CellKind {
  if (y === SURVEY_H - 1) return 'park';
  if (y === 2 && (x === 4 || x === 5)) return 'core';
  return 'desk';
}

export type Power = 'low' | 'med' | 'high';
export const POWERS: { id: Power; name: string; reach: number }[] = [
  { id: 'low', name: 'Low', reach: 2 },
  { id: 'med', name: 'Medium', reach: 3 },
  { id: 'high', name: 'High', reach: 4.2 },
];

/** 2.4 GHz channels are 5 apart to avoid overlapping, so only 1, 6 and 11 are clear of each other. */
export const CHANNELS = [1, 3, 6, 9, 11];
export const overlaps = (a: number, b: number) => Math.abs(a - b) < 5;

export const SPOTS: { id: string; x: number; y: number }[] = [
  { id: 'A', x: 1, y: 1 }, { id: 'B', x: 4, y: 0 }, { id: 'C', x: 8, y: 1 }, { id: 'H', x: 2, y: 2 },
  { id: 'G', x: 6, y: 2 }, { id: 'D', x: 1, y: 3 }, { id: 'E', x: 4, y: 4 }, { id: 'F', x: 8, y: 3 },
];

export interface Ap { spot: string; power: Power; channel: number }

/** New access points start at medium power on channel 6, as most do out of the box. */
export const newAp = (spot: string): Ap => ({ spot, power: 'med', channel: 6 });

export function signal(ap: Ap, x: number, y: number): number {
  const s = SPOTS.find(p => p.id === ap.spot)!;
  const reach = POWERS.find(p => p.id === ap.power)!.reach;
  return reach - Math.hypot(s.x - x, s.y - y) - (cellKind(x, y) === 'park' ? WALL_LOSS : 0);
}

export type Level = 'strong' | 'weak' | 'none';
export const levelOf = (s: number): Level => s >= 0 ? 'strong' : s >= -WEAK ? 'weak' : 'none';

export interface SurveyCell { x: number; y: number; kind: CellKind; level: Level }
export interface Clash { a: string; b: string; same: boolean }
export interface SurveyResult { cells: SurveyCell[]; desks: number; covered: number; leak: number; clashes: Clash[] }

export function runSurvey(aps: Ap[]): SurveyResult {
  const cells: SurveyCell[] = [];
  for (let y = 0; y < SURVEY_H; y++) {
    for (let x = 0; x < SURVEY_W; x++) {
      const best = aps.length ? Math.max(...aps.map(a => signal(a, x, y))) : -Infinity;
      cells.push({ x, y, kind: cellKind(x, y), level: levelOf(best) });
    }
  }
  const clashes: Clash[] = [];
  aps.forEach((a, i) => aps.slice(i + 1).forEach(b => {
    if (!overlaps(a.channel, b.channel)) return;
    const hear = cells.some(c => signal(a, c.x, c.y) >= -WEAK && signal(b, c.x, c.y) >= -WEAK);
    if (hear) clashes.push({ a: a.spot, b: b.spot, same: a.channel === b.channel });
  }));
  const desks = cells.filter(c => c.kind === 'desk');
  return {
    cells, clashes,
    desks: desks.length,
    covered: desks.filter(c => c.level === 'strong').length,
    leak: cells.filter(c => c.kind === 'park' && c.level !== 'none').length,
  };
}

export type SurveyMission = 'loud' | 'cover' | 'leak' | 'channels' | 'perfect';
export const SURVEY_MISSIONS: { id: SurveyMission; text: string }[] = [
  { id: 'loud', text: 'Turn every access point up to high, and see where the signal goes' },
  { id: 'cover', text: 'Give every desk a strong signal' },
  { id: 'leak', text: 'Cover every desk with no usable signal in the car park' },
  { id: 'channels', text: 'Cover every desk with no channel clashes' },
  { id: 'perfect', text: 'Cover every desk, keep the car park dark and clash on no channel' },
];

export function surveyMissions(aps: Ap[]): SurveyMission[] {
  const r = runSurvey(aps);
  const cover = r.covered === r.desks;
  const out: SurveyMission[] = [];
  if (aps.length && aps.every(a => a.power === 'high') && r.leak > 0) out.push('loud');
  if (cover) out.push('cover');
  if (cover && r.leak === 0) out.push('leak');
  if (cover && r.clashes.length === 0) out.push('channels');
  if (cover && r.leak === 0 && r.clashes.length === 0) out.push('perfect');
  return out;
}

/** Keeps known spots once each, known powers and channels, and at most four access points, for saved work. */
export function cleanAps(saved: unknown): Ap[] {
  if (!Array.isArray(saved)) return [];
  const out: Ap[] = [];
  for (const a of saved) {
    if (!a || typeof a !== 'object') continue;
    const { spot, power, channel } = a as Partial<Ap>;
    if (!SPOTS.some(s => s.id === spot) || out.some(o => o.spot === spot) || out.length >= MAX_APS) continue;
    out.push({
      spot: spot!,
      power: POWERS.some(p => p.id === power) ? power! : 'med',
      channel: CHANNELS.includes(channel as number) ? channel! : 6,
    });
  }
  return out;
}
