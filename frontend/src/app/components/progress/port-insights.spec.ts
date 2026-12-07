import { SrsCard } from '../../utils/srs';
import { PORTS } from '../reference/reference-data';
import { nameCard, numberCard } from '../ports/port-memory';
import { GROUPS, transportCard } from '../ports/ports-trainer';
import { SOLID_RECALL, WEEK_MIN, portInsights, weekTallies } from './port-insights';
import { dayKey } from '../../utils/srs';

const DAY = 86_400_000;
const NOW = new Date(2026, 10, 29, 12).getTime();

const card = (over: Partial<SrsCard> = {}): SrsCard => ({
  state: 'review', step: 0, interval: 10, ease: 2.5, due: NOW + DAY, reps: 3, lapses: 0, right: 3, wrong: 0,
  at: NOW, last: NOW, stability: 30, difficulty: 5, ...over,
});

const lookup = (cards: Record<string, SrsCard>) => (id: string) => cards[id];

describe('port insights (Today page)', () => {
  it('adds up right and answered for each question type', () => {
    const s = portInsights(lookup({
      [nameCard('22')]: card({ right: 5, wrong: 1 }),
      [numberCard('22')]: card({ right: 2, wrong: 2 }),
      [transportCard('22')]: card({ right: 1, wrong: 3 }),
      [numberCard('53')]: card({ right: 4, wrong: 0 }),
    }), NOW);
    expect(s.byKind.name).toEqual({ right: 5, answered: 6 });
    expect(s.byKind.number).toEqual({ right: 6, answered: 8 });
    expect(s.byKind.transport).toEqual({ right: 1, answered: 4 });
    expect(s.started).toBe(2);
    expect(s.total).toBe(PORTS.length);
  });

  it('calls a port solid only when both cards hold until the day asked about, and lists the rest core first', () => {
    const examAt = NOW + 2 * DAY;
    const s = portInsights(lookup({
      [nameCard('22')]: card(), [numberCard('22')]: card(),                          // solid
      [nameCard('1194')]: card({ stability: 0.3 }), [numberCard('1194')]: card(),    // not core, weak name card
      [nameCard('161/162')]: card(), [numberCard('161/162')]: card({ stability: 0.5 }), // core, weak number card
      [nameCard('389')]: card(),                                                     // core, number never answered
    }), examAt);
    expect(s.solid).toBe(1);
    expect(s.studyNext.map(a => a.port)).toEqual(['389', '161/162', '1194']);
    expect(s.studyNext.find(a => a.port === '161/162')!.kinds).toEqual(['number']);
    expect(s.studyNext.find(a => a.port === '1194')!.kinds).toEqual(['name']);
    expect(s.studyNext.every(a => a.recall < SOLID_RECALL)).toBeTrue();
  });

  it('reads the same cards for a later day, so a port fades from solid to at risk', () => {
    const cards = lookup({ [nameCard('22')]: card({ stability: 3 }), [numberCard('22')]: card({ stability: 3 }) });
    expect(portInsights(cards, NOW + DAY).solid).toBe(1);
    expect(portInsights(cards, NOW + 10 * DAY).solid).toBe(0);
  });

  it('ranks study next by the forecast, not lifetime misses: a port missed often but known now drops off', () => {
    const s = portInsights(lookup({
      [nameCard('587')]: card(), [numberCard('587')]: card({ right: 20, wrong: 23, stability: 60 }), // fixed since
      [nameCard('22')]: card(), [numberCard('22')]: card({ right: 9, wrong: 1, stability: 0.2 }),   // missed just now
      [nameCard('53')]: card(), [numberCard('53')]: card({ right: 5, wrong: 2, stability: 3 }),
      [nameCard('443')]: card(), [numberCard('443')]: card({ stability: 3, difficulty: 8 }),          // same forecast, harder
    }), NOW + 5 * DAY);
    expect(s.studyNext.map(a => a.port)).toEqual(['22', '443', '53']);
    expect(s.studyNext.map(a => a.recall)).toEqual([...s.studyNext.map(a => a.recall)].sort((a, b) => a - b));
  });

  it('ranks TCP/UDP cards the same way and leaves out the ones that will hold', () => {
    const s = portInsights(lookup({
      [transportCard('53')]: card({ right: 7, wrong: 14, stability: 90 }),
      [transportCard('1194')]: card({ right: 6, wrong: 3, stability: 0.5 }),
      [transportCard('500')]: card({ right: 6, wrong: 1, stability: 4 }),
    }), NOW + 5 * DAY);
    expect(s.transportNext.map(m => m.port)).toEqual(['1194', '500']);
    expect(s.transportNext[0]).toEqual(jasmine.objectContaining({ right: 6, wrong: 3 }));
    expect(s.started).toBe(0);
  });

  it('counts only port to name and name to port answers per set', () => {
    const mail = GROUPS.find(g => g.id === 'mail')!;
    const s = portInsights(lookup({
      [numberCard('587')]: card({ right: 20, wrong: 23 }),
      [nameCard('465')]: card({ right: 12, wrong: 7 }),
      [transportCard('110')]: card({ right: 2, wrong: 5 }),
    }), NOW);
    expect(s.bySet.find(t => t.id === 'mail')).toEqual({ id: 'mail', title: mail.title, right: 32, answered: 62 });
    expect(s.bySet.map(t => t.id)).toEqual(GROUPS.map(g => g.id));
  });

  it('never shows a port number or transport next to a protocol name', () => {
    const cards: Record<string, SrsCard> = {};
    for (const { port } of PORTS) {
      cards[nameCard(port)] = card({ stability: 0.2, wrong: 2, right: 1 });
      cards[numberCard(port)] = card({ stability: 0.2, wrong: 2, right: 1 });
      cards[transportCard(port)] = card({ stability: 0.2, wrong: 2, right: 1 });
    }
    const s = portInsights(lookup(cards), NOW + DAY);
    const named = [...s.studyNext, ...s.transportNext];
    expect(named.length).toBeGreaterThan(PORTS.length);
    for (const a of named) {
      for (const n of a.port.split(/[/-]/)) expect(a.name).withContext(a.port).not.toContain(n);
      expect(a.name).not.toMatch(/\b(TCP|UDP)\b/);
    }
  });

  it('sets the last 7 days against the answers before them', () => {
    const ago = (n: number) => dayKey(new Date(2026, 10, 29 - n, 12).getTime());
    const portDays = {
      [ago(0)]: { name: [9, 1] as [number, number], number: [3, 1] as [number, number] },
      [ago(6)]: { name: [9, 1] as [number, number], transport: [5, 5] as [number, number] },
      [ago(7)]: { name: [100, 100] as [number, number] },   // eight days ago: not this week
    };
    const all = { name: { right: 118, answered: 220 }, number: { right: 80, answered: 100 }, transport: { right: 30, answered: 50 } };
    const w = weekTallies(portDays, all, NOW);
    expect(w.name).toEqual({ right: 18, answered: 20, before: 50, trend: 'up' });
    expect(w.number).toEqual({ right: 3, answered: 4, before: 80, trend: null });         // too few this week
    expect(w.transport).toEqual({ right: 5, answered: 10, before: 63, trend: 'down' });
    expect(4).toBeLessThan(WEEK_MIN);
  });

  it('calls a small change the same, and has nothing to compare with before any history', () => {
    const portDays = { [dayKey(NOW)]: { name: [16, 4] as [number, number] } };
    expect(weekTallies(portDays, { name: { right: 97, answered: 120 }, number: { right: 0, answered: 0 }, transport: { right: 0, answered: 0 } }, NOW).name.trend).toBe('same');
    const fresh = weekTallies(portDays, { name: { right: 16, answered: 20 }, number: { right: 0, answered: 0 }, transport: { right: 0, answered: 0 } }, NOW);
    expect(fresh.name).toEqual({ right: 16, answered: 20, before: null, trend: null });
    expect(fresh.number).toEqual({ right: 0, answered: 0, before: null, trend: null });
  });
});
