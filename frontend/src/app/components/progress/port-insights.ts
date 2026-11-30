/**
 * The Ports trainer stats on the Today page, read straight from the port cards (the two Review cards and the drills'
 * TCP/UDP card), so they change with every answer. Lists name the protocol only, never its number or transport:
 * the page is not a drill, but it must not hand over a drill's answer either.
 */

import { recallNow } from '../../utils/srs';
import { PORTS } from '../reference/reference-data';
import { CardLookup, nameCard, numberCard } from '../ports/port-memory';
import { GROUPS, entryOf, isCore, shortName, transportCard } from '../ports/ports-trainer';

export type InsightKind = 'name' | 'number' | 'transport';
export const INSIGHT_KINDS: InsightKind[] = ['name', 'number', 'transport'];
/** The trainer's own names for its question types. */
export const KIND_LABELS: Record<InsightKind, string> = { name: 'Port to name', number: 'Name to port', transport: 'TCP, UDP or both' };

/** A port is solid when both its cards would still be recalled this surely at the time asked about. */
export const SOLID_RECALL = 0.9;
/** A TCP/UDP card answered right less often than this is a gap. */
export const GAP_RATE = 0.75;

export interface Tally { right: number; answered: number }
export interface AtRisk { port: string; name: string; core: boolean; kinds: InsightKind[]; recall: number }
export interface Missed { port: string; kind: InsightKind; name: string; question: string; right: number; wrong: number }
export interface SetTally extends Tally { id: string; title: string }

export interface PortInsights {
  byKind: Record<InsightKind, Tally>;
  /** Ports with at least one card, and those whose two cards both clear SOLID_RECALL. */
  started: number;
  solid: number;
  total: number;
  /** Started ports that are not solid: core ports first, then the least likely to be recalled. */
  atRisk: AtRisk[];
  /** TCP/UDP cards below GAP_RATE, most misses first. */
  transportGaps: Missed[];
  /** Port to name and name to port answers, per set, in the trainer's order. */
  bySet: SetTally[];
  /** Port to name and name to port cards, most misses first. */
  mostMissed: Missed[];
}

const ids = (port: string): Record<InsightKind, string> => ({ name: nameCard(port), number: numberCard(port), transport: transportCard(port) });

export function questionText(port: string, kind: InsightKind): string {
  const name = shortName(entryOf(port));
  return kind === 'name' ? `Port ${port}: which protocol?` : kind === 'number' ? `${name}: which port?` : `${name}: TCP, UDP or both?`;
}

/** Everything the stats show, as recall stands at `at` (the exam day, or now). */
export function portInsights(cardOf: CardLookup, at: number): PortInsights {
  const byKind = Object.fromEntries(INSIGHT_KINDS.map(k => [k, { right: 0, answered: 0 }])) as Record<InsightKind, Tally>;
  const perPort = new Map<string, Tally>();
  const missed: Missed[] = [];
  const atRisk: AtRisk[] = [];
  let started = 0, solid = 0;

  for (const { port } of PORTS) {
    const id = ids(port);
    const own: Tally = { right: 0, answered: 0 };
    for (const kind of INSIGHT_KINDS) {
      const card = cardOf(id[kind]);
      if (!card) continue;
      byKind[kind].right += card.right;
      byKind[kind].answered += card.right + card.wrong;
      if (kind !== 'transport') { own.right += card.right; own.answered += card.right + card.wrong; }
      if (card.wrong) missed.push({ port, kind, name: shortName(entryOf(port)), question: questionText(port, kind), right: card.right, wrong: card.wrong });
    }
    perPort.set(port, own);

    const recall = (['name', 'number'] as const).map(kind => ({ kind, r: recallNow(cardOf(id[kind]), at) ?? 0 }));
    if (!cardOf(id.name) && !cardOf(id.number)) continue;
    started++;
    const weak = recall.filter(x => x.r < SOLID_RECALL);
    if (!weak.length) { solid++; continue; }
    atRisk.push({ port, name: shortName(entryOf(port)), core: isCore(port), kinds: weak.map(x => x.kind), recall: Math.min(...recall.map(x => x.r)) });
  }

  const rate = (m: { right: number; wrong: number }) => m.right / (m.right + m.wrong);
  return {
    byKind, started, solid, total: PORTS.length,
    atRisk: atRisk.sort((a, b) => Number(b.core) - Number(a.core) || a.recall - b.recall),
    transportGaps: missed.filter(m => m.kind === 'transport' && rate(m) < GAP_RATE).sort((a, b) => b.wrong - a.wrong || rate(a) - rate(b)),
    bySet: GROUPS.map(g => g.ports.reduce<SetTally>((t, p) => {
      const own = perPort.get(p);
      return own ? { ...t, right: t.right + own.right, answered: t.answered + own.answered } : t;
    }, { id: g.id, title: g.title, right: 0, answered: 0 })),
    mostMissed: missed.filter(m => m.kind !== 'transport').sort((a, b) => b.wrong - a.wrong || rate(a) - rate(b)),
  };
}
