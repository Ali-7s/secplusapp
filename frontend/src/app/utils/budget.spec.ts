import { TestBed } from '@angular/core/testing';
import { ProgressService } from '../services/progress.service';
import { CARD_SHARE, NEW_CARD_SECONDS, REVIEW_SECONDS, RULE_SECONDS, cardTime, formatMinutes, minutesPerDay } from './budget';
import { ExamRecord, PORTS_TRAINER_SLUG, ProgressData, countedQuestions, countsAsScore, emptyProgress, isBlankAttempt } from './progress';
import { SrsCard, dayKey } from './srs';
import { mergeProgress } from './sync';

const NOW = new Date(2026, 11, 6, 15).getTime();
const DAY = 86_400_000;
const card = (over: Partial<SrsCard> = {}): SrsCard =>
  ({ state: 'review', step: 0, interval: 5, ease: 2.5, due: NOW + DAY, reps: 3, lapses: 0, right: 3, wrong: 0, at: NOW - 3 * DAY, first: NOW - 9 * DAY, ...over });
const progress = (change: (d: ProgressData) => void = () => {}): ProgressData => {
  const d = emptyProgress();
  change(d);
  return d;
};
const work = (d: ProgressData, key: string, c: SrsCard) => {
  const l = (d.lessons[PORTS_TRAINER_SLUG] ??= { pbqs: {} });
  (l.work ??= {})[key] = { v: c, at: c.at };
};

describe('daily time budget', () => {
  it('reads minutes a day only when set to something sensible', () => {
    expect(minutesPerDay(progress())).toBeNull();
    expect(minutesPerDay(progress(d => { d.plan.minutesPerDay = 60; }))).toBe(60);
    expect(minutesPerDay(progress(d => { d.plan.minutesPerDay = -3; }))).toBeNull();
    expect(cardTime(progress(), NOW)).toBeNull();
  });

  it('estimates card time spent today from what was answered, and what is due', () => {
    const d = progress(d => {
      d.plan.minutesPerDay = 60;
      d.cards['acr:PKI'] = card({ at: NOW - 3600_000 });                                // reviewed today
      d.cards['term:Hashing'] = card({ at: NOW - 60_000, first: NOW - 60_000 });       // new today
      d.cards['acr:CA'] = card({ due: NOW - DAY });                                     // due, not answered today
      d.cards['ref:port:22'] = card({ due: NOW - 1, at: NOW - 2 * DAY });               // due
      work(d, 'fw:m:ssh', card({ at: NOW - 600_000, due: NOW + DAY }));                 // rule done today
      work(d, 'fw:m:dns', card({ due: NOW - 5 }));                                      // rule due
      work(d, 'tr:53', card({ at: NOW - 100 }));                                        // TCP/UDP drill today
    });
    const t = cardTime(d, NOW)!;
    expect(t.share).toBe(60 * 60 * CARD_SHARE);
    expect(t.used).toBe(2 * REVIEW_SECONDS + NEW_CARD_SECONDS + RULE_SECONDS);
    expect([t.dueCards, t.dueRules, t.learned]).toEqual([2, 1, 1]);
    expect(t.due).toBe(2 * REVIEW_SECONDS + RULE_SECONDS);
    expect(t.newRoom).toBe(Math.floor((t.share - t.used - t.due) / NEW_CARD_SECONDS));
    expect(t.spent).toBeFalse();
  });

  it('calls the card time spent once used, unless you chose to keep going today', () => {
    const d = progress(d => {
      d.plan.minutesPerDay = 15;
      for (let i = 0; i < 40; i++) d.cards[`acr:A${i}`] = card({ at: NOW - 1000 });
    });
    expect(cardTime(d, NOW)!.spent).toBeTrue();
    expect(cardTime(d, NOW)!.newRoom).toBe(0);
    d.review.pastBudget = dayKey(NOW);
    expect(cardTime(d, NOW)!.spent).toBeFalse();
    d.review.pastBudget = dayKey(NOW - DAY);
    expect(cardTime(d, NOW)!.spent).toBeTrue();
  });

  it('writes minutes the short way', () => {
    expect([formatMinutes(45), formatMinutes(60), formatMinutes(90), formatMinutes(161)]).toEqual(['45 min', '1 h', '1 h 30 min', '2 h 41 min']);
  });
});

describe('blank practice exam attempts', () => {
  const exam = (over: Partial<ExamRecord>): ExamRecord =>
    ({ at: NOW, length: 'quick', mode: 'exam', scaled: 600, percent: 60, correct: 15, total: 30, byDomain: { 1: null, 2: null, 3: null, 4: null, 5: null }, ...over });

  it('do not count as a score: fewer than half answered, or an old attempt with nothing right', () => {
    expect(isBlankAttempt(exam({ answered: 14 }))).toBeTrue();
    expect(isBlankAttempt(exam({ answered: 15 }))).toBeFalse();
    expect(isBlankAttempt(exam({ correct: 0, scaled: 138 }))).toBeTrue();      // saved before answered was recorded
    expect(isBlankAttempt(exam({ correct: 0, answered: 30 }))).toBeFalse();     // answered everything, all wrong
    expect(countsAsScore(exam({}))).toBeTrue();
    expect(countsAsScore(exam({ correct: 0, scaled: 138 }))).toBeFalse();
    expect(countsAsScore(exam({ length: 'weak' }))).toBeFalse();
  });

  it('leave out the question records only an old blank attempt made', () => {
    const blankAt = NOW - DAY;
    const d = progress(d => {
      d.exams = [exam({ at: blankAt, correct: 0, scaled: 138 })];
      d.questions = {
        q1: { seen: 1, right: 0, last: false, at: blankAt },          // only the blank attempt: left out
        q2: { seen: 2, right: 1, last: true, at: NOW },               // answered again since
        q3: { seen: 1, right: 0, last: false, at: NOW - 2 * DAY },    // another attempt
      };
    });
    expect(Object.keys(countedQuestions(d))).toEqual(['q2', 'q3']);
    d.exams[0].answered = 2;   // a newer blank attempt only recorded the questions it answered
    expect(Object.keys(countedQuestions(d))).toEqual(['q1', 'q2', 'q3']);
  });
});

describe('ProgressService with minutes a day', () => {
  const KEY = 'sp-progress';
  let service: ProgressService;
  beforeEach(() => {
    localStorage.removeItem(KEY);
    service = TestBed.inject(ProgressService);
  });
  afterEach(() => localStorage.removeItem(KEY));

  it('lets Review mode introduce only as many new cards as the card time has room for', () => {
    service.setNewPerDay(41);
    expect(service.newAllowedNow('acr')).toBe(41);
    service.setMinutesPerDay(15);   // 6 minutes for cards: 8 new cards
    expect(service.newAllowedNow('acr')).toBe(Math.floor(15 * 60 * CARD_SHARE / NEW_CARD_SECONDS));
    service.keepGoingToday();
    expect(service.newAllowedNow('acr')).toBe(41);
    service.setMinutesPerDay(null);
    expect(service.data().plan.minutesPerDay).toBeUndefined();
  });

  it('keeps minutes a day and the keep-going day through sync', () => {
    const a = progress(d => { d.plan.minutesPerDay = 45; d.settingsAt = 2; d.review.pastBudget = '2026-12-05'; });
    const b = progress(d => { d.plan.minutesPerDay = 90; d.settingsAt = 1; d.review.pastBudget = '2026-12-06'; });
    const m = mergeProgress(a, b);
    expect(m.plan.minutesPerDay).toBe(45);
    expect(m.review.pastBudget).toBe('2026-12-06');
  });
});
