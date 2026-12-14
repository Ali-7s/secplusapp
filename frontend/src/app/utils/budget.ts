/**
 * The daily time budget: how many minutes you have for study, and how the day's cards fit into them. CARD_SHARE of
 * the minutes is kept for cards (due reviews, new cards, firewall rules, drill questions), the rest for lessons and practice exams:
 * at an hour a day that is 24 minutes of cards and room for a 35-minute practice set.
 *
 * Time is estimated from what was answered, not timed: a review takes about REVIEW_SECONDS, a new card
 * NEW_CARD_SECONDS (its repeats on the first day included) and a firewall rule RULE_SECONDS. Review mode
 * shows the cards you are most likely to forget first, so stopping when the card time is used leaves the safest ones.
 */

import { PORTS_TRAINER_SLUG, ProgressData } from './progress';
import { dayKey, isSrsCard } from './srs';
import { DRILL_FACTS, DRILL_SECONDS, DRILL_SLUG, drillFamilyOf } from './drill-cards';

export const REVIEW_SECONDS = 12;
export const NEW_CARD_SECONDS = 45;
export const RULE_SECONDS = 25;
/** Share of the day's minutes kept for cards. */
export const CARD_SHARE = 0.4;
/** The choices offered for minutes a day. */
export const MINUTE_CHOICES = [15, 30, 45, 60, 90, 120, 180, 240] as const;

/** The minutes a day you set, or null for no limit. */
export function minutesPerDay(d: Pick<ProgressData, 'plan'>): number | null {
  const m = d.plan.minutesPerDay;
  return typeof m === 'number' && Number.isFinite(m) && m >= 5 && m <= 720 ? Math.round(m) : null;
}

export interface CardTime {
  /** Seconds of the day kept for cards. */
  share: number;
  /** Seconds spent on cards today, estimated from what was answered. */
  used: number;
  /** Seconds the cards due now would take. */
  due: number;
  dueCards: number;
  dueRules: number;
  /** Endless drill questions due (log analysis, risk maths). */
  dueDrills: number;
  /** New cards first studied today. */
  learned: number;
  /** New cards there is still room for today, once everything due is done. */
  newRoom: number;
  /** You chose to keep studying cards today past the card time. */
  keepGoing: boolean;
  /** Today's card time is used and you have not chosen to keep going. */
  spent: boolean;
}

/** How today's cards stand against the card share of the minutes a day, or null when no minutes are set. */
export function cardTime(d: ProgressData, now: number): CardTime | null {
  const minutes = minutesPerDay(d);
  if (minutes === null) return null;
  const today = dayKey(now);
  let reviewed = 0, learned = 0, dueCards = 0, rules = 0, dueRules = 0;
  for (const c of Object.values(d.cards)) {
    if (c.due <= now) dueCards++;
    if (dayKey(c.at) !== today) continue;
    if (c.first !== undefined && dayKey(c.first) === today) learned++;
    else reviewed++;
  }
  for (const [key, saved] of Object.entries(d.lessons[PORTS_TRAINER_SLUG]?.work ?? {})) {
    const c = saved.v;
    if (!isSrsCard(c)) continue;
    // Firewall rules are reviewed here; a port's TCP or UDP card is drill time spent on cards too.
    const rule = key.startsWith('fw:m:');
    if (!rule && !key.startsWith('tr:')) continue;
    if (rule && c.due <= now) dueRules++;
    if (dayKey(c.at) !== today) continue;
    if (rule) rules++;
    else reviewed++;
  }
  // Drill facts due now, and drill questions answered today, each at its family's time.
  let dueDrills = 0, drillDue = 0, drillUsed = 0;
  for (const [key, saved] of Object.entries(d.lessons[DRILL_SLUG]?.work ?? {})) {
    const family = drillFamilyOf(key), c = saved.v;
    // A card for a fact the drills no longer ask can never be cleared, so it never counts.
    if (!family || !isSrsCard(c) || !DRILL_FACTS[family].includes(key.split(':')[2])) continue;
    if (c.due <= now) { dueDrills++; drillDue += DRILL_SECONDS[family]; }
    if (dayKey(c.at) === today) drillUsed += DRILL_SECONDS[family];
  }
  const share = minutes * 60 * CARD_SHARE;
  const used = reviewed * REVIEW_SECONDS + learned * NEW_CARD_SECONDS + rules * RULE_SECONDS + drillUsed;
  const due = dueCards * REVIEW_SECONDS + dueRules * RULE_SECONDS + drillDue;
  const keepGoing = d.review.pastBudget === today;
  return {
    share, used, due, dueCards, dueRules, dueDrills, learned, keepGoing,
    newRoom: Math.max(0, Math.floor((share - used - due) / NEW_CARD_SECONDS)),
    spent: used >= share && !keepGoing,
  };
}

/** "45 min", "1 h", "1 h 30 min". */
export function formatMinutes(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60), rest = m % 60;
  return rest ? `${h} h ${rest} min` : `${h} h`;
}
