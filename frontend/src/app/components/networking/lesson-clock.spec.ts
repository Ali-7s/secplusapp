import { TestBed } from '@angular/core/testing';
import { Injector, runInInjectionContext } from '@angular/core';
import { ProgressService } from '../../services/progress.service';
import { COVER_KEY } from '../cover/cover-state';
import { CLOCK_IDLE, CLOCK_TICK, ClockTarget, LessonClock } from './lesson-clock';

describe('LessonClock', () => {
  const KEY = 'sp-progress';
  let progress: ProgressService;
  let clock: LessonClock;
  let target: ClockTarget | null;
  let destroy: () => void;

  /** Lets time pass, the clock looking every few seconds, with you scrolling now and then unless `away`. */
  const pass = (ms: number, away = false) => {
    for (let t = 0; t < ms; t += CLOCK_TICK) {
      jasmine.clock().tick(CLOCK_TICK);
      if (!away) document.dispatchEvent(new Event('scroll'));
    }
  };
  const timing = () => progress.lessonRecord('vlans')?.timing ?? {};

  beforeEach(() => {
    localStorage.removeItem(KEY);
    sessionStorage.removeItem(COVER_KEY);
    jasmine.clock().install();
    jasmine.clock().mockDate(new Date(2026, 11, 24, 10));
    progress = TestBed.inject(ProgressService);
    const injector = Injector.create({ providers: [LessonClock], parent: TestBed.inject(Injector) });
    clock = runInInjectionContext(injector, () => injector.get(LessonClock));
    destroy = () => (injector as unknown as { destroy(): void }).destroy();
    target = { slug: 'vlans', part: 1, check: false, minutes: 5 };
    clock.follow(() => target);
  });

  afterEach(() => {
    destroy();
    jasmine.clock().uninstall();
    localStorage.removeItem(KEY);
    sessionStorage.removeItem(COVER_KEY);
  });

  it('counts the time on a part and finishes it when you move on', () => {
    pass(60_000);
    target = { slug: 'vlans', part: 2, check: false, minutes: 6 };
    pass(30_000);
    clock.save();
    expect(timing()['1']).toEqual([60, 5, 1]);
    expect(timing()['2'][0]).toBeCloseTo(30, -1);
    expect(timing()['2'][2]).toBeUndefined();
  });

  it('does not finish a part when you go back to an earlier one', () => {
    target = { slug: 'vlans', part: 3, check: false, minutes: 6 };
    pass(20_000);
    target = { slug: 'vlans', part: 2, check: false, minutes: 6 };
    pass(10_000);
    clock.save();
    expect(timing()['3'][2]).toBeUndefined();
  });

  it('stops counting after a few minutes without input, and while the cover screen is up', () => {
    pass(30_000);
    pass(CLOCK_IDLE + 10 * 60_000, true);
    clock.save();
    const counted = timing()['1'][0];
    expect(counted).toBeLessThanOrEqual(30 + CLOCK_IDLE / 1000 + 5);

    sessionStorage.setItem(COVER_KEY, '1');
    pass(5 * 60_000);
    clock.save();
    expect(timing()['1'][0]).toBe(counted);
  });

  it('counts nothing on a lesson already complete, and does not count toward the streak', () => {
    progress.recordLessonCheck('vlans', 5, 5);
    const days = { ...progress.data().days };
    pass(60_000);
    clock.save();
    expect(timing()).toEqual({});
    expect(progress.data().days).toEqual(days);
  });

  it('saves what it counted when the lesson closes', () => {
    pass(45_000);
    destroy();
    destroy = () => {};
    expect(timing()['1'][0]).toBe(45);
  });
});
