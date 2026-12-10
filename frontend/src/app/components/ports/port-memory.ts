/**
 * A port's memory, shared by the drills, Review mode and the firewall tables: the two Reference deck cards every port
 * has, "Port 22: which protocol?" and "SSH: which port, and TCP or UDP?", both scheduled by FSRS-6. A drill question
 * is a review of one of them, so a port answered in a drill is not asked again in Review mode until it is due, and
 * the other way round.
 *
 * The drills add a third card, "SSH: TCP, UDP or both?" (transportCard), kept in the trainer's work. It is
 * scheduled the same way, but has no say in the level.
 *
 * Its level, 0 to 4, is read from the weaker of the two Review cards:
 * - 0: never studied;
 * - 1: in its first learning steps after a right answer (in the drills 1 minute, then 20 minutes and a round of
 *   another set: DRILL_LEARN_STEPS), or relearning after a miss;
 * - 2: learned, but recall would fall below 90% within a week;
 * - 3: it would last a week or more;
 * - 4, mastered: three weeks or more.
 */

import { ProgressService, cardKey } from '../../services/progress.service';
import { PORTS_TRAINER_SLUG } from '../../utils/progress';
import { Rating, ScheduleOptions, SrsCard, isDueCard, recallNow, schedule, stabilityOf } from '../../utils/srs';
import { SpeedRating } from './answer-speed';
import { PORTS } from '../reference/reference-data';
import { Asked, GROUPS, MAX_LEVEL, PortState, QKind, Want, entryOf, isTransportCard, transportCard } from './ports-trainer';

/** Finds a port's card by its id: a Reference deck card ("port:22"), or a TCP or UDP card ("tr:22"). */
export type CardLookup = (id: string) => SrsCard | undefined;

/** Looks up a port's cards: Review cards in the Reference deck, TCP or UDP cards in the trainer's work. */
export function trainerCards(progress: ProgressService): CardLookup {
  return id => (isTransportCard(id)
    ? (progress.lessonWork(PORTS_TRAINER_SLUG, id) as SrsCard | null | undefined) ?? undefined
    : progress.data().cards[cardKey('ref', id)]);
}

/** "Port 22: which protocol?" */
export const nameCard = (port: string) => `port:${port}`;
/** "SSH: which port, and TCP or UDP?" */
export const numberCard = (port: string) => `proto:${entryOf(port).protocol}`;

/**
 * A new port's learning steps in the drills: 1 minute, then 20 (Review mode keeps 1 and 10). The last step also
 * needs a finished round of another set since the one before, so a port reaches level 2 only when it is recalled
 * twenty minutes later with other ports in between, not while it is fresh in mind.
 */
export const DRILL_LEARN_STEPS = [60_000, 20 * 60_000];

/** The stability, in days, a card needs for level 3 and for level 4. */
export const LEVEL_DAYS = { 3: 7, 4: 21 } as const;

export function cardLevel(card: SrsCard | undefined): number {
  if (!card) return 0;
  // A first answer that was wrong starts the card but is no level yet.
  if (card.state !== 'review') return card.right > 0 ? 1 : 0;
  const s = stabilityOf(card);
  return s >= LEVEL_DAYS[4] ? MAX_LEVEL : s >= LEVEL_DAYS[3] ? 3 : 2;
}

const cardsOf = (port: string, cardOf: CardLookup) => [cardOf(nameCard(port)), cardOf(numberCard(port))];

export const portLevel = (port: string, cardOf: CardLookup) => Math.min(...cardsOf(port, cardOf).map(cardLevel));

/** A card wants a review when it is new or due. */
const want = (card: SrsCard | undefined, now: number): Want => (!card ? 'new' : card.due <= now ? 'due' : false);
const wants = (card: SrsCard | undefined, now: number) => !!want(card, now);

/**
 * What a round needs to know about a port. Given when each set's last round finished (`practiced`), a card that
 * waits for a round of another set (waitsForOtherSet) wants nothing yet: a drill answer would only be counted.
 */
export function portState(port: string, cardOf: CardLookup, now: number, asked?: Asked, practiced?: Record<string, number>): PortState {
  const [name, number] = cardsOf(port, cardOf);
  const transport = cardOf(transportCard(port));
  const wantNow = (card: SrsCard | undefined): Want => (practiced && waitsForOtherSet(port, card, practiced) ? false : want(card, now));
  return {
    level: Math.min(cardLevel(name), cardLevel(number)),
    wants: { name: wantNow(name), number: wantNow(number), transport: wantNow(transport) },
    asked,
  };
}

/**
 * A port with a card that wants a review: started, with a Review card due or its other one still new, or with its TCP
 * or UDP card due. A TCP or UDP card never studied does not make a port due; rounds ask it when the port comes up.
 */
export function isDue(port: string, cardOf: CardLookup, now: number): boolean {
  const [name, number] = cardsOf(port, cardOf);
  return ((!!name || !!number) && (wants(name, now) || wants(number, now))) || isDueCard(cardOf(transportCard(port)), now);
}

/**
 * A card at its last learning step with no round of another set finished since the step before: a right answer in
 * the drills would only be counted (drillAnswer), so the drills leave it until such a round is done.
 */
export const waitsForOtherSet = (port: string, card: SrsCard | undefined, practiced: Record<string, number>) =>
  !!card && atLastStep(card) && !otherSetSince(port, card, practiced);

/** Like isDue, for the drills: cards that wait for a round of another set do not count. */
export function isDrillDue(port: string, cardOf: CardLookup, now: number, practiced: Record<string, number>): boolean {
  const [name, number] = cardsOf(port, cardOf);
  const ready = (card: SrsCard | undefined) => wants(card, now) && !waitsForOtherSet(port, card, practiced);
  const transport = cardOf(transportCard(port));
  return ((!!name || !!number) && (ready(name) || ready(number))) || (isDueCard(transport, now) && !waitsForOtherSet(port, transport, practiced));
}

/** Whether any of the port's cards waits for a round of another set. */
export const portWaits = (port: string, cardOf: CardLookup, practiced: Record<string, number>) =>
  [...cardsOf(port, cardOf), cardOf(transportCard(port))].some(c => waitsForOtherSet(port, c, practiced));

/** A port never studied in either direction. */
export const isNew = (port: string, cardOf: CardLookup) => cardsOf(port, cardOf).every(c => !c);

/**
 * How close to forgotten a due port is: the lowest recall chance among its due cards (a new Review card counts as 1).
 */
export function urgency(port: string, cardOf: CardLookup, now: number): number {
  const transport = cardOf(transportCard(port));
  const due = [...cardsOf(port, cardOf).filter(c => wants(c, now)), ...(isDueCard(transport, now) ? [transport] : [])];
  return Math.min(...due.map(c => (c ? recallNow(c, now) ?? 1 : 1)));
}

/** When the port's next card falls due, its TCP or UDP card included, or undefined if it has never been studied. */
export function nextDue(port: string, cardOf: CardLookup): number | undefined {
  const due = [...cardsOf(port, cardOf), cardOf(transportCard(port))].filter((c): c is SrsCard => !!c).map(c => c.due);
  return due.length ? Math.min(...due) : undefined;
}

/** Like nextDue, for the drills: a card that waits for a round of another set has no time to wait for. */
export function nextDrillDue(port: string, cardOf: CardLookup, practiced: Record<string, number>): number | undefined {
  const due = [...cardsOf(port, cardOf), cardOf(transportCard(port))]
    .filter((c): c is SrsCard => !!c && !waitsForOtherSet(port, c, practiced)).map(c => c.due);
  return due.length ? Math.min(...due) : undefined;
}

/** When the port was last answered anywhere. */
export function lastAnswered(port: string, cardOf: CardLookup): number | undefined {
  const at = cardsOf(port, cardOf).filter((c): c is SrsCard => !!c).map(c => c.at);
  return at.length ? Math.max(...at) : undefined;
}

/**
 * A drill answer on one of a port's cards. Wrong always counts in full (Again). Right is a review, rated by how fast
 * it came (`speed`, see answer-speed.ts), except in two cases, where only the answer is counted:
 * - the card is in a learning step that is not due yet, so drilling a new set three times in five minutes cannot rush
 *   it through its steps;
 * - the card is at its last learning step and no round of another set has been finished since the step before
 *   (`otherSet` false), so it stays at level 1, and due, until one has.
 * Easy only applies to a learned card: on a card still learning it would skip the steps, so it counts as Good there.
 * Hard on a learning card repeats its step. A learned card answered before it is due is still a review: the memory
 * model gives it less credit the fresher it is.
 */
export function drillAnswer(
  card: SrsCard | undefined, right: boolean, now: number, opts: ScheduleOptions = {}, otherSet = true, speed: SpeedRating = 'good',
): { card: SrsCard; review: boolean } {
  const o = { ...opts, learnSteps: DRILL_LEARN_STEPS };
  if (!right) return { card: schedule(card, 'again', now, o), review: true };
  const waiting = !!card && card.state !== 'review' && card.due > now;
  if (card && (waiting || (atLastStep(card) && !otherSet))) return { card: { ...card, right: card.right + 1, at: now }, review: false };
  const rating: Rating = card?.state === 'review' || speed !== 'easy' ? speed : 'good';
  return { card: schedule(card, rating, now, o), review: true };
}

/** A new card whose next right answer would graduate it, to level 2. */
export const atLastStep = (card: SrsCard | undefined) => card?.state === 'learning' && card.step + 1 >= DRILL_LEARN_STEPS.length;

/** The set a port is in. */
export const groupOf = (port: string) => GROUPS.find(g => g.ports.includes(port))?.id;

/** In a round across sets, how many of a set's ports it must ask before it counts as a round of that set. */
const MIN_TO_COUNT = 2;

/** The sets a finished round counts for: a set round its own set, a round across sets each set it asked enough of. */
export function setsPracticed(set: string, ports: string[]): string[] {
  if (GROUPS.some(g => g.id === set)) return [set];
  const counts = new Map<string, number>();
  for (const p of ports) {
    const g = groupOf(p);
    if (g) counts.set(g, (counts.get(g) ?? 0) + 1);
  }
  return [...counts].filter(([, n]) => n >= MIN_TO_COUNT).map(([g]) => g);
}

/**
 * Whether a round of a set other than the port's own was finished after the card's last step, given when each set's
 * last round finished. A card never studied needs none.
 */
export function otherSetSince(port: string, card: SrsCard | undefined, practiced: Record<string, number>): boolean {
  if (!card) return true;
  const since = card.last ?? card.at;
  const own = groupOf(port);
  return Object.entries(practiced).some(([set, at]) => set !== own && at > since);
}

// ── Levels from before the drills used FSRS ──────────────────────────────────

/** A port's level as the drills kept it before they used the Review cards, saved under lessonWork 'mastery'. */
export interface OldPortLevel { level: number; right: number; wrong: number; at: number; asked?: QKind; askedPart?: number }

const DAY = 86_400_000;
/**
 * The stability an old level stands for. Lower than the level would now need: old levels could rise every hour, so
 * all four might have come in one day, which FSRS would barely count.
 */
const OLD_LEVEL_DAYS = [0, 0, 2.5, 4, 8];

/**
 * Cards for the ports' old levels, for each card that is weaker than its port's old level says. A level 1 port gets a
 * card in its learning steps; a higher one a learned card, timed from when the port was last drilled, so a port not
 * drilled for a while is due straight away. Stronger cards are left as they are.
 */
export function cardsFromOldLevels(old: Record<string, OldPortLevel>, cardOf: CardLookup, now: number): Record<string, SrsCard> {
  const out: Record<string, SrsCard> = {};
  for (const [port, o] of Object.entries(old)) {
    if (!PORTS.some(p => p.port === port) || !(o?.level >= 1)) continue;
    const last = Math.min(o.at || now, now);
    const level = Math.min(MAX_LEVEL, Math.round(o.level));
    for (const id of [nameCard(port), numberCard(port)]) {
      const existing = cardOf(id);
      const s = OLD_LEVEL_DAYS[level];
      const target: SrsCard = level === 1
        ? schedule(undefined, 'good', last)
        : {
          state: 'review', step: 0, interval: Math.round(s), ease: 2.5, due: last + s * DAY, reps: level, lapses: 0,
          right: level, wrong: 0, at: last, first: last, stability: s, difficulty: existing?.difficulty ?? 5, last,
        };
      if (cardLevel(existing) >= cardLevel(target)) continue;
      // Stamped now, so sync keeps it over an older copy of the card.
      out[id] = { ...target, right: Math.max(target.right, existing?.right ?? 0), wrong: existing?.wrong ?? 0, first: existing?.first ?? last, at: now };
    }
  }
  return out;
}

/** How the drills last asked each port, carried over from the old levels. */
export function askedFromOldLevels(old: Record<string, OldPortLevel>): Record<string, Asked> {
  return Object.fromEntries(Object.entries(old).filter(([, o]) => o?.asked).map(([port, o]) => [port, o.askedPart === undefined ? { kind: o.asked! } : { kind: o.asked!, part: o.askedPart }]));
}

/**
 * The drills used to keep their own level for each port. Turns those levels into the port's Review cards once (only
 * where a card is weaker than the old level), then drops them, with the record of which sets were practiced. It lives
 * here rather than in PortLinks so the Progress page can run it without loading the firewall rules.
 */
export function adoptOldLevels(progress: ProgressService) {
  const slug = PORTS_TRAINER_SLUG;
  const old = progress.lessonWork(slug, 'mastery') as Record<string, OldPortLevel> | null | undefined;
  if (!old || typeof old !== 'object') return;
  const cards = progress.data().cards;
  progress.saveCards('ref', cardsFromOldLevels(old, id => cards[cardKey('ref', id)], Date.now()));
  const asked = (progress.lessonWork(slug, 'asked') as Record<string, Asked> | undefined) ?? {};
  progress.setLessonWorks(slug, { mastery: null, practiced: null, asked: { ...askedFromOldLevels(old), ...asked } });
}
