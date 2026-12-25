import { DestroyRef, Injectable, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { ProgressService } from '../../services/progress.service';
import { coverIsOn } from '../cover/cover-state';

/** The part being read: its number (the self-check comes after the last part) and estimated minutes. */
export interface ClockTarget {
  slug: string;
  part: number;
  check: boolean;
  minutes: number;
}

/** How often the clock looks at what you are doing. */
export const CLOCK_TICK = 5_000;
/** This long with no scrolling, clicking, typing or pointer movement counts as away from the lesson. */
export const CLOCK_IDLE = 3 * 60_000;
/** Time counted is saved this often, and whenever you change part, leave the lesson or hide the tab. */
const SAVE_EVERY = 2 * 60_000;
/** The most one tick can add, so a computer waking from sleep does not count the time it slept. */
const MOST_PER_TICK = 15_000;

const INPUTS = ['scroll', 'wheel', 'pointerdown', 'pointermove', 'keydown', 'touchstart'] as const;

const keyOf = (t: ClockTarget) => (t.check ? 'check' : String(t.part));
const same = (a: ClockTarget, b: ClockTarget) => a.slug === b.slug && keyOf(a) === keyOf(b);

/**
 * Times how long you spend on each part of a lesson you have not finished yet, so the estimates can fit your pace
 * (see pace.ts). Only time with the lesson on screen counts: not while the tab is hidden, the cover screen is up, or
 * you have been away for a few minutes. Moving on to a later part finishes the parts before it.
 */
@Injectable()
export class LessonClock {
  private progress = inject(ProgressService);
  private doc = inject(DOCUMENT);
  private find: () => ClockTarget | null = () => null;
  /** The part being timed and the time counted on it that is not saved yet. */
  private current: ClockTarget | null = null;
  private unsaved = 0;
  private lastTick = Date.now();
  private lastInput = Date.now();
  private lastSave = Date.now();

  constructor() {
    const onInput = () => { this.lastInput = Date.now(); };
    const onVisibility = () => { if (this.doc.visibilityState === 'hidden') this.save(); };
    const onPageHide = () => this.save();
    for (const type of INPUTS) this.doc.addEventListener(type, onInput, { passive: true, capture: true });
    this.doc.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    const timer = setInterval(() => this.tick(), CLOCK_TICK);
    inject(DestroyRef).onDestroy(() => {
      this.save();
      clearInterval(timer);
      for (const type of INPUTS) this.doc.removeEventListener(type, onInput, { capture: true });
      this.doc.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
    });
  }

  /** Tells the clock how to find the part on screen. */
  follow(find: () => ClockTarget | null) { this.find = find; }

  /** Looks at what you are doing and counts the time since the last look. */
  tick() {
    const now = Date.now();
    const step = Math.min(Math.max(0, now - this.lastTick), MOST_PER_TICK);
    this.lastTick = now;
    const target = this.find();
    if (target && this.current && !same(target, this.current)) {
      // A different part: save the last one, and if you went forward in the same lesson, it and those before it are done.
      const forward = target.slug === this.current.slug && target.part > this.current.part;
      this.save(forward ? target.part : undefined);
    }
    if (target) this.current = target;
    const away = this.doc.visibilityState !== 'visible' || now - this.lastInput >= CLOCK_IDLE || coverIsOn();
    if (!target || away || this.progress.lessonRecord(target.slug)?.completedAt) return;
    this.unsaved += step;
    if (now - this.lastSave >= SAVE_EVERY) this.save();
  }

  /** Saves the time counted so far; `passed` marks the parts before that one finished. */
  save(passed?: number) {
    this.lastSave = Date.now();
    const target = this.current;
    if (!target) return;
    const seconds = Math.floor(this.unsaved / 1000);
    this.unsaved -= seconds * 1000;
    this.progress.recordLessonTime(target.slug, seconds > 0 ? { key: keyOf(target), seconds, minutes: target.minutes } : null, passed);
  }
}
