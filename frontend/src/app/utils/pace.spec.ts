import { LessonRecord } from './progress';
import { lessonPace, pacedMinutes } from './pace';

const lesson = (timing: LessonRecord['timing'], completedAt?: number): LessonRecord => ({ pbqs: {}, timing, ...(completedAt ? { completedAt } : {}) });

describe('lessonPace', () => {
  it('is 1 with nothing timed yet', () => {
    expect(lessonPace({})).toBe(1);
    expect(lessonPace({ a: { pbqs: {} } })).toBe(1);
  });

  it('compares finished parts with their estimates', () => {
    // 60 estimated minutes taken in 90.
    expect(lessonPace({ a: lesson({ '1': [40 * 60, 20, 1], '2': [50 * 60, 40, 1] }) })).toBeCloseTo(1.5);
    expect(lessonPace({ a: lesson({ '1': [30 * 60, 60, 1] }) })).toBeCloseTo(0.5);
  });

  it('leaves out parts still being read, unless the lesson is complete', () => {
    const timing: LessonRecord['timing'] = { '1': [60 * 60, 60, 1], '2': [10 * 60, 30] };
    expect(lessonPace({ a: lesson(timing) })).toBeCloseTo(1);
    expect(lessonPace({ a: lesson(timing, 123) })).toBeCloseTo(70 / 90);
  });

  it('leaves out skipped parts and caps parts left open for a long time', () => {
    // Part 2 was clicked through in a minute; part 3 sat open for ten times its estimate and counts as three.
    const pace = lessonPace({ a: lesson({ '1': [60 * 60, 60, 1], '2': [60, 10, 1], '3': [100 * 60, 10, 1] }) });
    expect(pace).toBeCloseTo((60 + 30) / 70);
  });

  it('leans toward the estimates until an hour of parts is timed', () => {
    // 30 estimated minutes taken in 60: twice as slow, trusted halfway.
    expect(lessonPace({ a: lesson({ '1': [60 * 60, 30, 1] }) })).toBeCloseTo(1.5);
  });

  it('stays within limits and ignores damaged records', () => {
    expect(lessonPace({ a: lesson({ '1': [600 * 60, 120, 1] }) })).toBe(3);
    expect(lessonPace({ a: lesson({ '1': ['x', 5, 1], '2': [100, 0, 1], '3': null } as never) })).toBe(1);
  });
});

describe('pacedMinutes', () => {
  it('scales an estimate and never shows less than a minute', () => {
    expect(pacedMinutes(40, 1.25)).toBe(50);
    expect(pacedMinutes(1, 0.4)).toBe(1);
  });
});
