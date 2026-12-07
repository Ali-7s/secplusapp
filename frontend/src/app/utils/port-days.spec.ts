import { TestBed } from '@angular/core/testing';
import { ProgressService } from '../services/progress.service';
import { DAYS_KEPT, PORTS_TRAINER_SLUG, ProgressData, countPortDay, emptyProgress, parseProgress, portAnswersBetween } from './progress';
import { SrsCard, dayKey } from './srs';
import { mergeProgress } from './sync';

const card = (right: number, wrong: number): SrsCard =>
  ({ state: 'review', step: 0, interval: 1, ease: 2.5, due: 0, reps: right + wrong, lapses: 0, right, wrong, at: 1 });

const progress = (change: (d: ProgressData) => void = () => {}): ProgressData => {
  const d = emptyProgress();
  change(d);
  return d;
};
const transport = (d: ProgressData, port: string, c: SrsCard | null) => {
  const lesson = (d.lessons[PORTS_TRAINER_SLUG] ??= { pbqs: {} });
  (lesson.work ??= {})[`tr:${port}`] = { v: c, at: 1 };
};

describe('Ports trainer answers per day', () => {
  it('reads answers from the port cards: each direction and the TCP/UDP card', () => {
    const before = progress(d => { d.cards['ref:port:22'] = card(3, 1); d.cards['acr:PKI'] = card(1, 0); });
    const after = progress(d => {
      d.cards['ref:port:22'] = card(4, 1);       // port to name, right
      d.cards['ref:proto:DNS'] = card(0, 1);     // name to port, first answer, wrong
      d.cards['acr:PKI'] = card(2, 0);           // not a port card
      transport(d, '53', card(1, 0));            // TCP, UDP or both, right
    });
    expect(portAnswersBetween(before, after)).toEqual({ name: [1, 0], number: [0, 1], transport: [1, 0] });
  });

  it('takes an undone answer back, moves an overruled one from wrong to right, and ignores resets', () => {
    const one = progress(d => { d.cards['ref:port:22'] = card(1, 0); });
    expect(portAnswersBetween(one, progress())).toEqual({ name: [-1, 0] });
    const marked = progress(d => { d.cards['ref:port:22'] = card(3, 2); });
    const overruled = progress(d => { d.cards['ref:port:22'] = card(4, 1); });
    expect(portAnswersBetween(marked, overruled)).toEqual({ name: [1, -1] });
    const many = progress(d => { d.cards['ref:port:22'] = card(20, 5); transport(d, '22', card(9, 3)); });
    expect(portAnswersBetween(many, progress(d => transport(d, '22', null)))).toEqual({});
  });

  it('adds to the day, never below zero, drops empty days and keeps the last days only', () => {
    const d = progress();
    countPortDay(d, '2026-12-06', { name: [1, 0] });
    countPortDay(d, '2026-12-06', { name: [1, -1], number: [0, 1] });
    expect(d.portDays).toEqual({ '2026-12-06': { name: [2, 0], number: [0, 1] } });
    countPortDay(d, '2026-12-06', { name: [-2, 0], number: [0, -1] });
    expect(d.portDays).toBeUndefined();

    for (let i = 0; i < DAYS_KEPT + 5; i++) countPortDay(d, dayKey(new Date(2026, 0, 1 + i).getTime()), { name: [1, 0] });
    const kept = Object.keys(d.portDays!).sort();
    expect(kept.length).toBe(DAYS_KEPT);
    expect(kept[0]).toBe(dayKey(new Date(2026, 0, 6).getTime()));
  });

  it('survives a save and drops malformed days', () => {
    const stored = JSON.stringify({ portDays: { '2026-12-06': { name: [3, 1], number: [1], transport: 'x' }, junk: { name: [1, 1] }, '2026-12-05': {} } });
    expect(parseProgress(stored).portDays).toEqual({ '2026-12-06': { name: [3, 1] } });
    expect('portDays' in parseProgress('{}')).toBeFalse();
  });

  it('merges two devices by keeping the larger count for each day and type, and drops days before a reset', () => {
    const a = progress(d => { d.portDays = { '2026-12-05': { name: [4, 1] }, '2026-12-06': { name: [1, 0], number: [2, 2] } }; });
    const b = progress(d => { d.portDays = { '2026-12-06': { name: [5, 1], number: [1, 0] }, '2026-12-07': { transport: [0, 2] } }; });
    expect(mergeProgress(a, b).portDays).toEqual({
      '2026-12-05': { name: [4, 1] }, '2026-12-06': { name: [5, 1], number: [2, 2] }, '2026-12-07': { transport: [0, 2] },
    });
    const reset = progress(d => { d.resetAt = new Date(2026, 11, 6, 12).getTime(); });
    expect(Object.keys(mergeProgress(a, reset).portDays!)).toEqual(['2026-12-06']);
    expect('portDays' in mergeProgress(progress(), progress())).toBeFalse();
  });
});

describe('ProgressService counting port answers', () => {
  const KEY = 'sp-progress';
  let service: ProgressService;
  const today = () => service.data().portDays?.[dayKey(Date.now())];

  beforeEach(() => {
    localStorage.removeItem(KEY);
    service = TestBed.inject(ProgressService);
  });
  afterEach(() => localStorage.removeItem(KEY));

  it('counts answers made here, wherever they come from, and not other decks', () => {
    service.answerCard('ref', 'port:22', 'good');                               // Review mode
    service.answerCard('ref', 'proto:DNS', 'again');
    service.recordCards('ref', [{ name: 'port:443', known: true }]);           // a firewall table
    service.saveCards('ref', { 'proto:DNS': { ...service.card('ref', 'proto:DNS')!, right: 1 } }, 1); // a drill
    service.setLessonWork(PORTS_TRAINER_SLUG, 'tr:53', card(0, 1));            // a TCP/UDP drill
    service.answerCard('acr', 'PKI', 'good');
    expect(today()).toEqual({ name: [2, 0], number: [1, 1], transport: [0, 1] });
  });

  it('starts again from nothing after a reset', () => {
    service.answerCard('ref', 'port:22', 'good');
    service.resetAll();
    expect(service.data().portDays).toBeUndefined();
  });

  it('does not count answers that arrive from another tab', () => {
    const theirs = progress(d => { d.cards['ref:port:22'] = card(5, 0); d.portDays = { '2026-12-01': { name: [5, 0] } }; });
    localStorage.setItem(KEY, JSON.stringify(theirs));
    window.dispatchEvent(new StorageEvent('storage', { key: KEY, newValue: JSON.stringify(theirs) }));
    expect(service.data().portDays).toEqual({ '2026-12-01': { name: [5, 0] } });
    service.setExamDate('2026-12-30');
    expect(service.data().portDays).toEqual({ '2026-12-01': { name: [5, 0] } });
  });
});
