/**
 * How the generated drills (log analysis, risk maths) are saved: one spaced repetition card per fact ("password
 * spraying", "ALE for once every N years") under its own key, plus the question in progress, all in the lesson work
 * of a slug of their own, so devices merge fact by fact. This file knows only the fact ids, not the generators, which
 * keeps it small enough for the Today page and the budget to count due drills.
 */

import { isSrsCard } from './srs';

export type DrillFamily = 'logs' | 'risk';
export const DRILL_FAMILIES: DrillFamily[] = ['logs', 'risk'];

/** Where drill work is kept in the progress data (it is not a lesson, as the Ports trainer's is not). */
export const DRILL_SLUG = 'exam-drills';

/** The facts each family schedules, in teaching order (look-alikes side by side). drills.spec.ts checks the generators match. */
export const DRILL_FACTS: Record<DrillFamily, string[]> = {
  logs: ['spray', 'brute', 'portscan', 'synflood', 'beacon', 'exfil', 'tunnel', 'dga', 'arp', 'macflood', 'dhcp', 'ransom', 'sqli'],
  risk: ['sle', 'ale', 'aro', 'control', 'rpo', 'rto', 'mttr', 'mtbf', 'matrix'],
};

export const DRILL_NAMES: Record<DrillFamily, string> = { logs: 'Log analysis', risk: 'Risk maths' };

/** Rough time one answer takes, for the daily plan and budget. */
export const DRILL_SECONDS: Record<DrillFamily, number> = { logs: 90, risk: 45 };

const PREFIX = 'gen:';
export const drillCardKey = (family: DrillFamily, fact: string) => `${PREFIX}${family}:${fact}`;
/** The question being worked on, so a refresh shows it again with its answer. */
export const drillCurrentKey = (family: DrillFamily) => `cur:${family}`;

/** The family a saved key belongs to, if it is a drill card. */
export function drillFamilyOf(key: string): DrillFamily | null {
  if (!key.startsWith(PREFIX)) return null;
  const family = key.slice(PREFIX.length).split(':')[0] as DrillFamily;
  return DRILL_FAMILIES.includes(family) ? family : null;
}

export interface DrillCounts { due: number; started: number; total: number }

/** Due and started facts per family, counted straight from the saved work. */
export function savedDrillCounts(work: Record<string, { v: unknown }> | undefined, now: number): Record<DrillFamily, DrillCounts> {
  const out = Object.fromEntries(DRILL_FAMILIES.map(f => [f, { due: 0, started: 0, total: DRILL_FACTS[f].length }])) as Record<DrillFamily, DrillCounts>;
  for (const [key, saved] of Object.entries(work ?? {})) {
    const family = drillFamilyOf(key);
    if (!family || !isSrsCard(saved?.v) || !DRILL_FACTS[family].includes(key.split(':')[2])) continue;
    out[family].started++;
    if (saved.v.due <= now) out[family].due++;
  }
  return out;
}
