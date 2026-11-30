import { SrsCard } from '../../utils/srs';
import { PORTS } from '../reference/reference-data';
import { nameCard, numberCard } from '../ports/port-memory';
import { GROUPS, transportCard } from '../ports/ports-trainer';
import { GAP_RATE, SOLID_RECALL, portInsights, questionText } from './port-insights';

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
    expect(s.atRisk.map(a => a.port)).toEqual(['389', '161/162', '1194']);
    expect(s.atRisk.find(a => a.port === '161/162')!.kinds).toEqual(['number']);
    expect(s.atRisk.find(a => a.port === '1194')!.kinds).toEqual(['name']);
    expect(s.atRisk.every(a => a.recall < SOLID_RECALL)).toBeTrue();
  });

  it('reads the same cards for a later day, so a port fades from solid to at risk', () => {
    const cards = lookup({ [nameCard('22')]: card({ stability: 3 }), [numberCard('22')]: card({ stability: 3 }) });
    expect(portInsights(cards, NOW + DAY).solid).toBe(1);
    expect(portInsights(cards, NOW + 10 * DAY).solid).toBe(0);
  });

  it('lists TCP/UDP gaps below the gap rate, most misses first, and leaves the rest out', () => {
    const s = portInsights(lookup({
      [transportCard('53')]: card({ right: 7, wrong: 14 }),
      [transportCard('1194')]: card({ right: 6, wrong: 14 }),
      [transportCard('500')]: card({ right: 6, wrong: 9 }),
      [transportCard('22')]: card({ right: 9, wrong: 1 }),
    }), NOW);
    expect(s.transportGaps.map(m => m.port)).toEqual(['1194', '53', '500']);
    expect(s.transportGaps.every(m => m.right / (m.right + m.wrong) < GAP_RATE)).toBeTrue();
  });

  it('counts only port to name and name to port answers per set, and lists most missed questions', () => {
    const mail = GROUPS.find(g => g.id === 'mail')!;
    const s = portInsights(lookup({
      [numberCard('587')]: card({ right: 20, wrong: 23 }),
      [nameCard('465')]: card({ right: 12, wrong: 7 }),
      [transportCard('110')]: card({ right: 2, wrong: 5 }),
    }), NOW);
    expect(s.bySet.find(t => t.id === 'mail')).toEqual({ id: 'mail', title: mail.title, right: 32, answered: 62 });
    expect(s.bySet.map(t => t.id)).toEqual(GROUPS.map(g => g.id));
    expect(s.mostMissed.map(m => m.question)).toEqual([questionText('587', 'number'), questionText('465', 'name')]);
  });

  it('never shows a port number or transport next to a protocol name', () => {
    const cards: Record<string, SrsCard> = {};
    for (const { port } of PORTS) {
      cards[nameCard(port)] = card({ stability: 0.2, wrong: 2, right: 1 });
      cards[numberCard(port)] = card({ stability: 0.2, wrong: 2, right: 1 });
      cards[transportCard(port)] = card({ wrong: 2, right: 1 });
    }
    const s = portInsights(lookup(cards), NOW + DAY);
    const named = [...s.atRisk, ...s.transportGaps];
    expect(named.length).toBeGreaterThan(PORTS.length);
    for (const a of named) {
      for (const n of a.port.split(/[/-]/)) expect(a.name).withContext(a.port).not.toContain(n);
      expect(a.name).not.toMatch(/\b(TCP|UDP)\b/);
    }
    for (const m of s.mostMissed.filter(x => x.kind === 'number')) {
      for (const n of m.port.split(/[/-]/)) expect(m.question).withContext(m.port).not.toContain(n);
    }
  });
});
