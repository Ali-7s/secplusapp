/**
 * How the generated drills (log analysis, risk maths, CVSS vectors, subnetting) are saved: one spaced repetition card per fact ("password
 * spraying", "ALE for once every N years") under its own key, plus the question in progress, all in the lesson work
 * of a slug of their own, so devices merge fact by fact. This file knows only the fact ids, not the generators, which
 * keeps it small enough for the Today page and the budget to count due drills.
 */

import { isSrsCard } from './srs';

export type DrillFamily = 'logs' | 'risk' | 'cvss' | 'subnet';
export const DRILL_FAMILIES: DrillFamily[] = ['logs', 'risk', 'cvss', 'subnet'];

/** Where drill work is kept in the progress data (it is not a lesson, as the Ports trainer's is not). */
export const DRILL_SLUG = 'exam-drills';

/** The facts each family schedules, in teaching order (look-alikes side by side). drills.spec.ts checks the generators match. */
export const DRILL_FACTS: Record<DrillFamily, string[]> = {
  logs: ['spray', 'brute', 'portscan', 'synflood', 'beacon', 'exfil', 'tunnel', 'dga', 'arp', 'macflood', 'dhcp', 'ransom', 'sqli', 'vulnscan', 'forgotpass', 'backup', 'updates'],
  risk: ['sle', 'ale', 'aro', 'control', 'rpo', 'rto', 'mttr', 'mtbf', 'matrix'],
  cvss: ['av', 'ac', 'pr', 'ui', 'scope', 'impact', 'severity', 'match'],
  subnet: ['mask', 'hosts', 'fit', 'network', 'broadcast', 'range', 'wide', 'breakdown', 'ends', 'frombroadcast', 'fromhosts', 'same', 'next', 'count'],
};

export const DRILL_NAMES: Record<DrillFamily, string> = { logs: 'Log analysis', risk: 'Risk maths', cvss: 'CVSS vectors', subnet: 'Subnetting' };

/** Rough time one answer takes, for the daily plan and budget. */
export const DRILL_SECONDS: Record<DrillFamily, number> = { logs: 90, risk: 45, cvss: 40, subnet: 90 };

/** The objective each family's questions belong to, so exam results on them count there. */
export const DRILL_OBJECTIVE: Record<DrillFamily, { objective: string; domain: number }> = {
  logs: { objective: '2.4', domain: 2 },
  risk: { objective: '5.2', domain: 5 },
  cvss: { objective: '4.3', domain: 4 },
  // The networking groundwork the bank files under 3.2 (the Addresses lesson).
  subnet: { objective: '3.2', domain: 3 },
};

/**
 * A generated question's id, "gen-risk-sle-12345" (family, fact, seed), or the id its exam results are kept under,
 * "gen-risk-sle" (one per fact, so records do not pile up with every new seed).
 */
export function parseGeneratedId(id: string): { family: DrillFamily; fact: string; seed?: number } | null {
  const m = /^gen-([a-z]+)-([a-z0-9]+)(?:-(\d+))?$/.exec(id);
  if (!m) return null;
  const family = m[1] as DrillFamily;
  if (!DRILL_FAMILIES.includes(family) || !DRILL_FACTS[family].includes(m[2])) return null;
  return { family, fact: m[2], ...(m[3] ? { seed: Number(m[3]) } : {}) };
}

export const generatedRecordId = (family: DrillFamily, fact: string) => `gen-${family}-${fact}`;

/** The objective a generated question or its record belongs to. */
export function generatedObjective(id: string): { objective: string; domain: number } | undefined {
  const g = parseGeneratedId(id);
  return g ? DRILL_OBJECTIVE[g.family] : undefined;
}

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
