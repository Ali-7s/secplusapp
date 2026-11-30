import { BREAK_MS, LOCK_AFTER, SetPractice, afterAnswer, afterRound, afterSetRound, isRested, lockedSets } from './set-breaks';

const NOW = Date.UTC(2026, 10, 12, 9);
const MIN = 60_000;

/** A set's record after a round of these answers, one a minute from `start`, counted when the round ends. */
function drill(answers: boolean[], rec?: SetPractice, start = NOW) {
  answers.forEach((_, i) => (rec = afterAnswer(rec, start + i * MIN)));
  return afterSetRound(rec!, answers.filter(right => !right).length, answers.length, start + answers.length * MIN);
}

describe('Breaks between sets', () => {
  it('counts a round\'s misses only when more than 80% of its answers were wrong', () => {
    expect(drill([false, false, false, true]).misses).withContext('3 of 4 wrong is 75%').toBe(0);
    expect(drill([false, false, false, false]).misses).toBe(4);
    expect(drill([false, false, false, false, true]).misses).withContext('exactly 80% is not more').toBe(0);
    expect(drill([false, false, false, false, false, true]).misses).withContext('5 of 6').toBe(5);
    expect(drill([true, true]).misses).toBe(0);
  });

  it('locks a set at the end of the failed round that brings it to ten misses', () => {
    const two = drill(Array(4).fill(false), drill(Array(4).fill(false)), NOW + 10 * MIN);
    expect(two.misses).toBe(8);
    expect(two.locked).toBeUndefined();
    expect(drill([false, false, true], two, NOW + 20 * MIN).locked).withContext('a round that went fairly well adds nothing').toBeUndefined();
    const three = drill(Array(4).fill(false), two, NOW + 30 * MIN);
    expect(three.misses).toBe(12);
    expect(three.locked).toBe(NOW + 34 * MIN);
  });

  it('starts the count over after an hour away from the set', () => {
    const before = drill(Array(4).fill(false), drill(Array(4).fill(false)), NOW + 10 * MIN);
    expect(afterAnswer(before, before.at + BREAK_MS).misses).toBe(0);
    expect(afterAnswer(before, before.at + BREAK_MS - MIN).misses).toBe(8);
  });

  it('opens locked sets when a round of another set, rested when it began, is finished', () => {
    const sets = { mail: drill(Array(LOCK_AFTER).fill(false)), web: drill([true]), files: drill([false, true]) };
    expect(afterRound(sets, 'names', true)).toEqual({ mail: { at: sets.mail.at, misses: 0 } });
    expect(afterRound(sets, 'web', false)).withContext('drilled within the hour: not a break').toEqual({});
    expect(afterRound(sets, 'mail', true)).withContext('not by a round of itself').toEqual({});
  });

  it('counts a set as rested after an hour, or if never drilled', () => {
    expect(isRested(undefined, NOW)).toBeTrue();
    expect(isRested({ at: NOW, misses: 0 }, NOW + BREAK_MS - 1)).toBeFalse();
    expect(isRested({ at: NOW, misses: 0 }, NOW + BREAK_MS)).toBeTrue();
  });

  it('never locks every set, which would leave none to open them', () => {
    const lock = { at: NOW, misses: LOCK_AFTER, locked: NOW };
    expect([...lockedSets({ a: lock, b: { at: NOW, misses: 2 } }, ['a', 'b'])]).toEqual(['a']);
    expect([...lockedSets({ a: lock, b: lock }, ['a', 'b'])]).toEqual([]);
  });
});
