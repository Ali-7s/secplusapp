/**
 * A shared engine for "choose, then run" labs: pick options in a few panels (some pick one, some pick any), then run a
 * period of events. Each event tries its rules in order, and the first rule whose options are all chosen decides the
 * outcome. Each lab is plain data (see picklabs.ts), so the spec can try every combination. Pure.
 */

export type PickVerdict = 'stopped' | 'caught' | 'missed';

export interface PickOption { id: string; name: string; sub?: string; cost?: number }

/** `one`: exactly one option is chosen, and the first is the starting choice. Otherwise any number, starting with none. */
export interface PickPanel { name: string; note?: string; one?: boolean; options: PickOption[] }

export interface PickRule {
  needs: string[];
  verdict: PickVerdict;
  text: string;
}

export interface PickEvent {
  id: string;
  when: string;
  what: string;
  /** Tried in order: the first rule whose options are all chosen decides. A rule with no needs always matches. */
  rules: PickRule[];
  /** The outcome when no rule matches, and why the obvious-looking options did not help. */
  missed: string;
}

export interface PickMission { id: string; text: string }

export interface PickLabDef {
  title: string;
  icon: string;
  aria: string;
  intro: string;
  run: { label: string; icon: string };
  budget?: number;
  panels: PickPanel[];
  events: PickEvent[];
  /** What to call each verdict in the results, such as "stopped before release". */
  verdicts: Record<PickVerdict, string>;
  /** The label under the "n of m" figure, such as "found in time". */
  tally: string;
  missions: PickMission[];
  /** Which missions this run completes. `v` gives the verdict of an event by id. */
  check: (on: string[], v: (id: string) => PickVerdict, cost: number) => string[];
  win: string;
}

export interface PickResult { event: PickEvent; verdict: PickVerdict; text: string }

export const allOptions = (def: PickLabDef) => def.panels.flatMap(p => p.options);

export function pickStart(def: PickLabDef): string[] {
  return def.panels.filter(p => p.one).map(p => p.options[0].id);
}

/** Keeps only known options, in panel order, with exactly one chosen in each pick-one panel. */
export function pickClean(def: PickLabDef, saved: unknown): string[] {
  const got = Array.isArray(saved) ? saved.filter((x): x is string => typeof x === 'string') : [];
  return def.panels.flatMap(p => {
    const ids = p.options.map(o => o.id).filter(id => got.includes(id));
    return p.one ? [ids[0] ?? p.options[0].id] : ids;
  });
}

/** Chooses or clears one option, keeping pick-one panels to a single choice. */
export function pickToggle(def: PickLabDef, on: string[], id: string): string[] {
  const panel = def.panels.find(p => p.options.some(o => o.id === id));
  if (!panel) return on;
  if (panel.one) {
    const others = panel.options.map(o => o.id);
    return pickClean(def, [...on.filter(x => !others.includes(x)), id]);
  }
  return pickClean(def, on.includes(id) ? on.filter(x => x !== id) : [...on, id]);
}

export const pickCost = (def: PickLabDef, on: string[]) =>
  allOptions(def).filter(o => on.includes(o.id)).reduce((n, o) => n + (o.cost ?? 0), 0);

export function runPick(def: PickLabDef, on: string[]): PickResult[] {
  return def.events.map(e => {
    const rule = e.rules.find(r => r.needs.every(n => on.includes(n)));
    return rule ? { event: e, verdict: rule.verdict, text: rule.text } : { event: e, verdict: 'missed', text: e.missed };
  });
}

export function pickMissions(def: PickLabDef, on: string[]): string[] {
  const r = runPick(def, on);
  const v = (id: string) => {
    const hit = r.find(x => x.event.id === id);
    if (!hit) throw new Error(`No event ${id}`);
    return hit.verdict;
  };
  const got = def.check(on, v, pickCost(def, on));
  return def.missions.map(m => m.id).filter(id => got.includes(id));
}

/** Every possible set of choices: one per pick-one panel, any subset of the others. For the spec. */
export function everyChoice(def: PickLabDef): string[][] {
  let out: string[][] = [[]];
  for (const p of def.panels) {
    const ids = p.options.map(o => o.id);
    const next: string[][] = [];
    for (const base of out) {
      if (p.one) ids.forEach(id => next.push([...base, id]));
      else {
        for (let mask = 0; mask < 1 << ids.length; mask++) next.push([...base, ...ids.filter((_, i) => mask & (1 << i))]);
      }
    }
    out = next;
  }
  return out;
}
