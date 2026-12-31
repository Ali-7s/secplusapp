import { CardTime } from './budget';
import { ExamRecord } from './progress';
import { DeckState, PlanInput, averageScore, buildPlan, daysUntil, pace, phaseFor, readiness, streak } from './plan';
import { newCardsPausedFor } from './srs';

const NOW = new Date(2026, 9, 26, 12).getTime();
const DAY = 24 * 60 * 60 * 1000;
const day = (offset: number) => {
  const d = new Date(NOW + offset * DAY);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const deck = (over: Partial<DeckState> = {}): DeckState => ({ label: 'Acronyms', path: '/acronyms', total: 400, studied: 100, due: 0, newLeftToday: 20, ...over });
const exam = (length: string, scaled: number, at = NOW - DAY, extra: Partial<ExamRecord> = {}): ExamRecord =>
  ({ at, length, mode: 'exam', scaled, percent: 0, correct: 20, total: 30, byDomain: { 1: null, 2: null, 3: null, 4: null, 5: null }, ...extra });
const lesson = (minutes: number) => ({ slug: 'ports', label: 'Lesson 4', section: 'Networking Basics', title: 'Ports', minutes });
const time = (over: Partial<CardTime> = {}): CardTime =>
  ({ share: 1440, used: 0, due: 0, dueCards: 0, dueRules: 0, dueDrills: 0, learned: 0, newRoom: 0, keepGoing: false, spent: false, ...over });
const input = (over: Partial<PlanInput> = {}): PlanInput => ({
  now: NOW, decks: [deck()], newPerDay: 20, exams: [], weakObjectives: [], untestedObjectives: [], weakSpotsReady: false, lessonsDone: 0, days: {}, ...over,
});

describe('study plan', () => {
  it('counts whole days to the exam date', () => {
    expect(daysUntil(day(0), NOW)).toBe(0);
    expect(daysUntil(day(30), NOW)).toBe(30);
    expect(daysUntil(day(-2), NOW)).toBe(-2);
  });

  it('pauses new cards from two weeks before the exam until the exam day', () => {
    expect(newCardsPausedFor(undefined, NOW)).toBeFalse();
    expect(newCardsPausedFor(day(15), NOW)).toBeFalse();
    expect(newCardsPausedFor(day(14), NOW)).toBeTrue();
    expect(newCardsPausedFor(day(0), NOW)).toBeTrue();
    expect(newCardsPausedFor(day(-1), NOW)).toBeFalse();
  });

  it('moves from learning to review to the final days', () => {
    expect(phaseFor(null)).toBe('none');
    expect(phaseFor(40)).toBe('learn');
    expect(phaseFor(14)).toBe('review');
    expect(phaseFor(2)).toBe('final');
    expect(phaseFor(-1)).toBe('past');
  });

  it('works out the new cards a day needed to meet every card before the last two weeks', () => {
    const p = pace([deck({ total: 400, studied: 100 }), deck({ total: 405, studied: 5 })], 34, 20)!;
    expect(p.learnDays).toBe(20);
    expect(p.neededPerDay).toBe(20);
    expect(p.onTrack).toBeTrue();
    expect(pace([deck()], 24, 20)!.onTrack).toBeFalse();
  });

  it('counts a streak back from today, or from yesterday before studying today', () => {
    expect(streak({ [day(0)]: 3, [day(-1)]: 1, [day(-2)]: 9, [day(-4)]: 2 }, NOW)).toBe(3);
    expect(streak({ [day(-1)]: 1, [day(-2)]: 1 }, NOW)).toBe(2);
    expect(streak({ [day(-2)]: 1 }, NOW)).toBe(0);
  });

  it('judges readiness from full and quick exams only, preferring the score without lucky guesses', () => {
    expect(readiness({ exams: [], decks: [deck()] }, 0, 28).verdict).toBe('unknown');
    const exams = [exam('weak', 400), exam('quick', 820), exam('full', 840, NOW - DAY, { knownScaled: 790 }), exam('quick', 810)];
    const r = readiness({ exams, decks: [deck()] }, 28, 28);
    expect(r.average).toBe(807);
    expect(r.guessesOut).toBeTrue();
    expect(averageScore(exams.slice(1))).toBe(807);
    expect(readiness({ exams: [exam('quick', 820)], decks: [deck()] }, 28, 28).guessesOut).toBeFalse();
    expect(r.verdict).toBe('ready');
    expect(readiness({ exams, decks: [deck()] }, 20, 28).verdict).toBe('borderline');
    expect(readiness({ exams: [exam('quick', 700)], decks: [deck()] }, 28, 28).verdict).toBe('not-yet');
  });

  it('starts with reviews, then new cards, then a baseline exam', () => {
    const plan = buildPlan(input({ examDate: day(60), decks: [deck({ due: 12 })] }), 0, 28);
    expect(plan.phase).toBe('learn');
    expect(plan.tasks.map(t => t.id)).toEqual(['reviews', 'new', 'practice']);
    expect(plan.tasks[0].links[0]).toEqual({ label: 'Acronyms (12)', path: '/acronyms', query: { mode: 'review' } });
    expect(plan.tasks[2].links[0].query).toEqual({ length: 'quick' });
  });

  it('lists firewall rules that are due with the due cards', () => {
    const both = buildPlan(input({ decks: [deck({ due: 12 })], rulesDue: 5 }), 0, 28).tasks[0];
    expect(both.title).toBe('Review 12 due cards and 5 firewall rules');
    expect(both.links[1]).toEqual({ label: 'Firewall rules (5)', path: '/ports', query: { view: 'firewalls' } });
    const rulesOnly = buildPlan(input({ rulesDue: 1 }), 0, 28).tasks[0];
    expect([rulesOnly.title, rulesOnly.done, rulesOnly.links.length]).toEqual(['Review 1 due firewall rule', false, 1]);
    expect(buildPlan(input({ rulesDue: 0 }), 0, 28).tasks[0].done).toBeTrue();
  });

  it('asks for full exams in the review window and drills untested objectives', () => {
    const plan = buildPlan(input({ examDate: day(10), exams: [exam('quick', 700, NOW - 5 * DAY)], untestedObjectives: ['4.2', '5.6'] }), 26, 28);
    expect(plan.tasks.map(t => t.id)).toEqual(['reviews', 'practice', 'objective']);
    expect(plan.tasks[1].links[0].query).toEqual({ length: 'full' });
    expect(plan.tasks[2].links[0].query).toEqual({ objective: '4.2' });
  });

  it('marks practice done only for an exam taken today, and an objective drill separately', () => {
    const drill = exam('objective', 300, NOW, { objective: '1.2' });
    let plan = buildPlan(input({ examDate: day(60), exams: [drill] }), 1, 28);
    expect(plan.tasks.find(t => t.id === 'practice')?.done).toBeFalse();
    expect(plan.tasks.find(t => t.id === 'objective')?.title).toBe('Objective 1.2 drilled today');
    plan = buildPlan(input({ examDate: day(60), exams: [drill, exam('quick', 640, NOW)] }), 1, 28);
    expect(plan.tasks.find(t => t.id === 'practice')).toEqual(jasmine.objectContaining({ done: true, title: "Practice done: 640 on today's quick set" }));
  });

  it('counts a follow-up exam as practice, shown as a percent since it is a drill', () => {
    const plan = buildPlan(input({ examDate: day(60), exams: [exam('quick', 640, NOW - DAY), exam('followup', 820, NOW, { percent: 87 })] }), 1, 28);
    expect(plan.tasks.find(t => t.id === 'practice')).toEqual(jasmine.objectContaining({ done: true, title: "Practice done: 87% on today's follow-up exam" }));
  });

  it('keeps the last days light', () => {
    const plan = buildPlan(input({ examDate: day(1), exams: [exam('full', 800)] }), 28, 28);
    expect(plan.tasks.map(t => t.id)).toEqual(['rest', 'reviews']);
  });

  it('does not count a blank attempt as a score or as today\'s practice', () => {
    const blank = exam('quick', 138, NOW, { correct: 0 });
    expect(readiness({ exams: [blank], decks: [deck()] }, 0, 28).verdict).toBe('unknown');
    const practice = buildPlan(input({ exams: [blank] }), 0, 28).tasks.find(t => t.id === 'practice')!;
    expect([practice.done, practice.title]).toEqual([false, 'Take a quick set for a baseline']);
  });
});

describe('study plan with minutes a day', () => {
  it('gives every task its minutes, and with no limit plans them all', () => {
    const plan = buildPlan(input({ decks: [deck({ due: 12 })], nextLesson: lesson(41) }), 0, 28);
    expect(plan.tasks.map(t => [t.id, t.minutes])).toEqual([['reviews', 3], ['new', 15], ['lesson', 41], ['practice', 35]]);
    expect(plan.time).toEqual({ budget: null, planned: 94, used: 0 });
    expect(plan.tasks.some(t => t.later)).toBeFalse();
  });

  it('reviews only what the card time holds, likeliest to be forgotten first, and puts off what does not fit', () => {
    const plan = buildPlan(input({
      decks: [deck({ due: 105 })], rulesDue: 58, nextLesson: lesson(41), lessonsDone: 1, minutesPerDay: 60, cardTime: time({ dueCards: 105, dueRules: 58 }),
    }), 0, 28);
    const [reviews, fresh, lessonTask, practice] = plan.tasks;
    expect([reviews.title, reviews.minutes]).toEqual(['Review about 56 of 105 due cards and 31 of 58 firewall rules', 24]);
    expect([fresh.title, fresh.done, fresh.minutes]).toEqual(['No new cards today', true, 0]);
    expect([practice.minutes, practice.later]).toEqual([35, undefined]);
    expect(lessonTask.later).toBeTrue();
    expect(plan.time).toEqual({ budget: 60, planned: 59, used: 0 });
  });

  it('leaves the rest of the reviews for tomorrow once the card time is used', () => {
    const t = time({ used: 1500, spent: true, learned: 4 });
    const plan = buildPlan(input({ decks: [deck({ due: 30 })], rulesDue: 2, minutesPerDay: 60, cardTime: t }), 0, 28);
    expect(plan.tasks[0]).toEqual(jasmine.objectContaining({ done: true, minutes: 0, title: 'Reviews: today\'s card time is used' }));
    expect(plan.tasks[0].detail).toContain('The 32 reviews still due');
    expect(plan.tasks[1].title).toBe('New cards: today\'s share learned');
    expect(plan.time.used).toBe(25);
    const going = buildPlan(input({ decks: [deck({ due: 30 })], minutesPerDay: 60, cardTime: { ...t, spent: false, keepGoing: true } }), 0, 28);
    expect([going.tasks[0].title, going.tasks[1].title]).toEqual(['Review 30 due cards', 'Learn up to 20 new cards']);
  });

  it('offers the next lesson of the other track beside the next lesson', () => {
    const plan = buildPlan(input({ nextLesson: lesson(30), otherLesson: { slug: 'cia', label: 'Topic 1', title: 'The CIA triad: what security protects' } }), 0, 28);
    expect(plan.tasks.find(t => t.id === 'lesson')!.links.map(l => [l.label, l.path])).toEqual([
      ['Open the lesson', '/lessons/ports'], ['Or Topic 1: The CIA triad', '/lessons/cia'],
    ]);
  });

  it('links the weak-spots drill to the lesson part that teaches the weakest objective', () => {
    const weak = { exams: [exam('quick', 640)], weakObjectives: ['1.4'], weakSpotsReady: true };
    const plan = buildPlan(input({ ...weak, weakLesson: { slug: 'crypto', part: 6, label: 'Topic 3', title: 'Where do the keys live?' } }), 1, 28);
    expect(plan.tasks.find(t => t.id === 'practice')!.links).toEqual([
      { label: 'Start weak spots', path: '/exam', query: { length: 'weak' } },
      { label: 'Learn it: Topic 3, Where do the keys live?', path: '/lessons/crypto', query: { part: '6' } },
    ]);
    expect(buildPlan(input(weak), 1, 28).tasks.find(t => t.id === 'practice')!.links.length).toBe(1);
  });

  it('teaches the first lesson before the baseline exam', () => {
    const plan = buildPlan(input({ decks: [deck({ due: 0 })], nextLesson: lesson(30), minutesPerDay: 60, cardTime: time() }), 0, 28);
    const lessonTask = plan.tasks.find(t => t.id === 'lesson')!;
    const practice = plan.tasks.find(t => t.id === 'practice')!;
    expect([lessonTask.minutes, lessonTask.later]).toEqual([30, undefined]);
    expect([practice.title, practice.later]).toEqual(['Take a quick set for a baseline', true]);
    // Once a lesson is done, the baseline comes first again.
    const later = buildPlan(input({ decks: [deck({ due: 0 })], nextLesson: lesson(30), lessonsDone: 1, minutesPerDay: 60, cardTime: time() }), 0, 28);
    expect(later.tasks.find(t => t.id === 'practice')!.later).toBeUndefined();
  });

  it('gives card time nothing needs to lessons, and reads part of a lesson that does not fit', () => {
    const plan = buildPlan(input({
      examDate: day(60), decks: [deck({ studied: 400 })], exams: [exam('quick', 700)], nextLesson: lesson(41), minutesPerDay: 60, cardTime: time(),
    }), 1, 28);
    const lessonTask = plan.tasks.find(t => t.id === 'lesson')!;
    expect([lessonTask.minutes, lessonTask.later]).toEqual([25, undefined]);
    expect(lessonTask.detail).toBe('About 25 of its 41 minutes today; it reopens where you stop.');
    expect(plan.time.planned).toBe(60);
  });
});
