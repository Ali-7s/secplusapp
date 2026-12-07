/**
 * The Ports trainer stats on the Today page, read straight from the port cards (the two Review cards and the drills'
 * TCP/UDP card), so they change with every answer. Lists name the protocol only, never its number or transport:
 * the page is not a drill, but it must not hand over a drill's answer either.
 *
 * The lists rank by the memory model's forecast for the day asked about, not by lifetime misses: a miss cuts a card's
 * stability, so a recent miss ranks high, and a port missed often long ago but answered well since drops off.
 */

import { PortDay } from '../../utils/progress';
import { SrsCard, dayKey, difficultyOf, recallNow } from '../../utils/srs';
import { PORTS } from '../reference/reference-data';
import { CardLookup, nameCard, numberCard } from '../ports/port-memory';
import { GROUPS, entryOf, isCore, shortName, transportCard } from '../ports/ports-trainer';

export type InsightKind = 'name' | 'number' | 'transport';
export const INSIGHT_KINDS: InsightKind[] = ['name', 'number', 'transport'];
/** The trainer's own names for its question types. */
export const KIND_LABELS: Record<InsightKind, string> = { name: 'Port to name', number: 'Name to port', transport: 'TCP, UDP or both' };

/** A card is solid when it would still be recalled this surely at the time asked about; a port, when both its Review cards are. */
export const SOLID_RECALL = 0.9;

export interface Tally { right: number; answered: number }
/** This week's answers of one type, and whether they beat the answers before this week. */
export interface WeekTally extends Tally {
  /** Percent right before this week, or null when there were too few answers to compare. */
  before: number | null;
  trend: 'up' | 'down' | 'same' | null;
}

/** Fewest answers that make a percentage worth comparing. */
export const WEEK_MIN = 10;
/** Percentage points this week must differ by to count as up or down. */
export const TREND_POINTS = 3;
interface Ranked {
  port: string;
  name: string;
  /** Chance of recalling it at the time asked about: the weaker direction for a port. */
  recall: number;
  /** The memory model's difficulty, 1 to 10, which rises with each miss: breaks ties. */
  difficulty: number;
}
/** A started port that is not solid, and which of its two directions are not. */
export interface StudyItem extends Ranked { core: boolean; kinds: InsightKind[] }
/** A TCP/UDP card that is not solid. */
export interface TransportItem extends Ranked { right: number; wrong: number }
export interface SetTally extends Tally { id: string; title: string }

export interface PortInsights {
  byKind: Record<InsightKind, Tally>;
  /** Ports with at least one card, and those whose two cards both clear SOLID_RECALL. */
  started: number;
  solid: number;
  total: number;
  /** Started ports that are not solid: core ports first, each group likeliest to be forgotten first. */
  studyNext: StudyItem[];
  /** TCP/UDP cards that are not solid, likeliest to be forgotten first. */
  transportNext: TransportItem[];
  /** Port to name and name to port answers, per set, in the trainer's order. */
  bySet: SetTally[];
}

const byRisk = (a: Ranked, b: Ranked) => a.recall - b.recall || b.difficulty - a.difficulty;

/** Everything the stats show, as recall stands at `at` (the exam day, or now). */
export function portInsights(cardOf: CardLookup, at: number): PortInsights {
  const byKind = Object.fromEntries(INSIGHT_KINDS.map(k => [k, { right: 0, answered: 0 }])) as Record<InsightKind, Tally>;
  const perPort = new Map<string, Tally>();
  const studyNext: StudyItem[] = [];
  const transportNext: TransportItem[] = [];
  let started = 0, solid = 0;
  const recallOf = (card: SrsCard | undefined) => recallNow(card, at) ?? 0;

  for (const { port } of PORTS) {
    const name = shortName(entryOf(port));
    const cards: Record<InsightKind, SrsCard | undefined> = {
      name: cardOf(nameCard(port)), number: cardOf(numberCard(port)), transport: cardOf(transportCard(port)),
    };
    const own: Tally = { right: 0, answered: 0 };
    for (const kind of INSIGHT_KINDS) {
      const card = cards[kind];
      if (!card) continue;
      byKind[kind].right += card.right;
      byKind[kind].answered += card.right + card.wrong;
      if (kind !== 'transport') { own.right += card.right; own.answered += card.right + card.wrong; }
    }
    perPort.set(port, own);

    const tr = cards.transport;
    if (tr && recallOf(tr) < SOLID_RECALL) {
      transportNext.push({ port, name, recall: recallOf(tr), difficulty: difficultyOf(tr), right: tr.right, wrong: tr.wrong });
    }

    if (!cards.name && !cards.number) continue;
    started++;
    // A direction never answered counts as not known yet.
    const recall = (['name', 'number'] as const).map(kind => ({ kind, r: recallOf(cards[kind]) }));
    const weak = recall.filter(x => x.r < SOLID_RECALL);
    if (!weak.length) { solid++; continue; }
    const difficulty = Math.max(...(['name', 'number'] as const).map(k => cards[k]).filter((c): c is SrsCard => !!c).map(difficultyOf));
    studyNext.push({ port, name, core: isCore(port), kinds: weak.map(x => x.kind), recall: Math.min(...recall.map(x => x.r)), difficulty });
  }

  return {
    byKind, started, solid, total: PORTS.length,
    studyNext: studyNext.sort((a, b) => Number(b.core) - Number(a.core) || byRisk(a, b)),
    transportNext: transportNext.sort(byRisk),
    bySet: GROUPS.map(g => g.ports.reduce<SetTally>((t, p) => {
      const own = perPort.get(p);
      return own ? { ...t, right: t.right + own.right, answered: t.answered + own.answered } : t;
    }, { id: g.id, title: g.title, right: 0, answered: 0 })),
  };
}

/**
 * The last 7 days (today included) of each question type, set against everything answered before them. `all` is the
 * all-time count from the cards, which takes in this week too.
 */
export function weekTallies(portDays: Record<string, PortDay> | undefined, all: Record<InsightKind, Tally>, now: number): Record<InsightKind, WeekTally> {
  const today = new Date(now);
  const days = Array.from({ length: 7 }, (_, i) => dayKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() - i).getTime()));
  const pct = (t: Tally) => (t.right / t.answered) * 100;
  return Object.fromEntries(INSIGHT_KINDS.map(kind => {
    const week: Tally = { right: 0, answered: 0 };
    for (const day of days) {
      const t = portDays?.[day]?.[kind];
      if (t) { week.right += t[0]; week.answered += t[0] + t[1]; }
    }
    const earlier: Tally = { right: all[kind].right - week.right, answered: all[kind].answered - week.answered };
    const before = earlier.answered >= WEEK_MIN ? Math.round(pct(earlier)) : null;
    let trend: WeekTally['trend'] = null;
    if (before !== null && week.answered >= WEEK_MIN) {
      const diff = pct(week) - pct(earlier);
      trend = diff >= TREND_POINTS ? 'up' : diff <= -TREND_POINTS ? 'down' : 'same';
    }
    return [kind, { ...week, before, trend }];
  })) as Record<InsightKind, WeekTally>;
}

