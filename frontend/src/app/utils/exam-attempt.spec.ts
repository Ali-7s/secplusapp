import { TestBed } from '@angular/core/testing';
import { SavedAttempt, UnfinishedExam, endAttempt, keepAttempt, mergeAttempt, mergeUnfinished, parseUnfinished } from './exam-attempt';
import { emptyProgress, parseProgress } from './progress';
import { mergeProgress, stableStringify } from './sync';
import { ProgressService } from '../services/progress.service';

const attempt = (seed: number, edit: Partial<SavedAttempt> = {}): SavedAttempt => ({
  length: 'quick', mode: 'exam', seed, items: [{ id: 'q1' }, { id: 'q2' }, { id: 'q3' }], answers: {}, flagged: [], guessed: [],
  guessedParts: {}, checked: [], index: 0, deadline: 1_000_000, ...edit,
});

describe('an exam in progress across devices', () => {
  it('keeps the answers each copy made, the newer winning where both answered', () => {
    const laptop = attempt(7, { answers: { q1: { choices: [0] }, q2: { choices: [1] } }, flagged: ['q2'], index: 1 });
    const phone = attempt(7, { answers: { q1: { choices: [2] }, q3: { choices: [3] } }, index: 2, checked: ['q3'] });
    const merged = mergeAttempt(laptop, phone);
    expect(merged.answers).toEqual({ q1: { choices: [2] }, q2: { choices: [1] }, q3: { choices: [3] } });
    expect(merged.flagged).toEqual(['q2']);
    expect(merged.index).toBe(2);
    expect(merged.checked).toEqual(['q3']);
  });

  it('lets the newer copy unflag a question it answered, and combines parts of one answer', () => {
    const older = attempt(7, { answers: { q1: { choices: [0] } }, flagged: ['q1'], guessed: ['q1'], guessedParts: { q2: [1] } });
    const newer = attempt(7, { answers: { q1: { choices: [0], runs: { '': ['ls'] } } } });
    const merged = mergeAttempt(older, newer);
    expect(merged.flagged).toEqual([]);
    expect(merged.guessed).toEqual([]);
    expect(merged.guessedParts).toEqual({ q2: [1] });
    expect(merged.answers['q1']).toEqual({ choices: [0], runs: { '': ['ls'] } });
  });

  it('keeps the larger time spent on each question', () => {
    const merged = mergeAttempt(attempt(7, { spent: { q1: 9000, q2: 100 } }), attempt(7, { spent: { q1: 4000 } }));
    expect(merged.spent).toEqual({ q1: 9000, q2: 100 });
  });

  it('takes the exam saved last when the devices hold different ones', () => {
    const a: UnfinishedExam = { at: 10, attempt: attempt(1, { answers: { q1: { choices: [0] } } }) };
    const b: UnfinishedExam = { at: 20, attempt: attempt(2) };
    expect(mergeUnfinished(a, b)?.attempt?.seed).toBe(2);
    expect(mergeUnfinished(b, a)?.attempt?.seed).toBe(2);
  });

  it('never brings back an exam finished or discarded elsewhere, even from a copy saved later', () => {
    const phone = endAttempt({ at: 10, attempt: attempt(5) }, 5, 20);
    expect(phone.attempt).toBeUndefined();
    const laptop: UnfinishedExam = { at: 30, attempt: attempt(5, { answers: { q1: { choices: [1] } } }) };
    expect(mergeUnfinished(phone, laptop)?.attempt).toBeUndefined();
    expect(mergeUnfinished(laptop, phone)?.attempt).toBeUndefined();
    // Saving it again on this device does not bring it back either.
    expect(keepAttempt(phone, attempt(5), 40).attempt).toBeUndefined();
  });

  it('ends the exam a new one replaces', () => {
    const replaced = keepAttempt({ at: 10, attempt: attempt(1) }, attempt(2), 20);
    expect(replaced.attempt?.seed).toBe(2);
    expect(replaced.ended?.['1']).toBe(20);
    expect(mergeUnfinished(replaced, { at: 15, attempt: attempt(1) })?.attempt?.seed).toBe(2);
  });

  it('combines to the same result whichever device merges, and again to the same', () => {
    const a: UnfinishedExam = { at: 10, attempt: attempt(3, { answers: { q1: { choices: [0] } }, flagged: ['q3'], spent: { q1: 5 } }) };
    const b: UnfinishedExam = { at: 20, attempt: attempt(3, { answers: { q2: { lines: [1] } }, flagged: ['q2'], index: 1 }), ended: { 9: 4 } };
    const ab = mergeUnfinished(a, b)!, ba = mergeUnfinished(b, a)!;
    expect(stableStringify(ab)).toBe(stableStringify(ba));
    expect(stableStringify(mergeUnfinished(ab, a))).toBe(stableStringify(ab));
    expect(stableStringify(mergeUnfinished(b, ab))).toBe(stableStringify(ab));
    // Saved at the same moment, the copies still agree.
    const c: UnfinishedExam = { ...a, at: 20 };
    expect(stableStringify(mergeUnfinished(b, c))).toBe(stableStringify(mergeUnfinished(c, b)));
  });

  it('reads stored copies defensively and remembers only the newest ended exams', () => {
    expect(parseUnfinished(null)).toBeUndefined();
    expect(parseUnfinished({ at: 'x' })).toBeUndefined();
    expect(parseUnfinished({ at: 5, attempt: { seed: 1 } })).toEqual({ at: 5 });
    const ended = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [String(i), i]));
    expect(Object.keys(parseUnfinished({ at: 5, ended })!.ended!).length).toBe(20);
    expect(parseUnfinished({ at: 5, ended })!.ended!['29']).toBe(29);
  });

  it('travels with the progress and is dropped by a reset made after it', () => {
    const mine = { ...emptyProgress(), unfinished: { at: 10, attempt: attempt(4) } };
    expect(parseProgress(JSON.stringify(mine)).unfinished?.attempt?.seed).toBe(4);
    expect(mergeProgress(emptyProgress(), mine).unfinished?.attempt?.seed).toBe(4);
    const reset = { ...emptyProgress(), resetAt: 50 };
    expect(mergeProgress(mine, reset).unfinished).toBeUndefined();
  });
});

describe('an exam in progress saved by an earlier build', () => {
  afterEach(() => { localStorage.removeItem('sp-exam'); localStorage.removeItem('sp-progress'); });

  it('moves to the synced progress and leaves the old key', () => {
    localStorage.removeItem('sp-progress');
    localStorage.setItem('sp-exam', JSON.stringify(attempt(8, { answers: { q1: { choices: [1] } } })));
    const progress = TestBed.inject(ProgressService);
    expect(progress.unfinishedExam()?.attempt?.seed).toBe(8);
    expect(progress.unfinishedExam()?.attempt?.answers).toEqual({ q1: { choices: [1] } });
    expect(localStorage.getItem('sp-exam')).toBeNull();
  });
});
