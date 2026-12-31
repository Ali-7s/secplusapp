import { followUpQuestions } from './follow-up';
import type { QuestionRecord } from './progress';

interface Q { id: string; objective: string; teach?: string; pbq?: boolean }

const q = (id: string, objective: string, teach: string, pbq = false): Q => ({ id, objective, teach, pbq });
const isPbq = (x: Q) => !!x.pbq;
const rec = (last: boolean, at: number): QuestionRecord => ({ seen: 1, right: last ? 1 : 0, last, at });
const ids = (list: Q[]) => list.map(x => x.id);

describe('followUpQuestions', () => {
  it('asks a new question on the part of each miss first, never one of the attempt\'s own', () => {
    const missA = q('a1', '2.4', 'mod#A'), missB = q('b1', '3.2', 'mod#B');
    const pool = [missA, q('a2', '2.4', 'mod#A'), q('a3', '2.4', 'mod#A'), missB, q('b2', '3.2', 'mod#B'), q('seen', '2.4', 'mod#A')];
    const picked = followUpQuestions([missA, missB], pool, {}, isPbq, new Set(['a1', 'b1', 'seen']), 2, 2);
    expect(ids(picked)).toEqual(['a2', 'b2']);
  });

  it('then fills up with more on the same parts, then on their objectives', () => {
    const miss = q('a1', '2.4', 'mod#A');
    const pool = [miss, q('a2', '2.4', 'mod#A'), q('a3', '2.4', 'mod#A'), q('o1', '2.4', 'mod#Other'), q('x1', '5.1', 'mod#X')];
    const picked = followUpQuestions([miss], pool, {}, isPbq, new Set(['a1']), 30, 2);
    expect(ids(picked)).toEqual(['a2', 'a3', 'o1']);
  });

  it('stops at the size asked for', () => {
    const misses = [q('a1', '1.1', 'm#A'), q('b1', '1.1', 'm#B'), q('c1', '1.1', 'm#C')];
    const pool = [...misses, q('a2', '1.1', 'm#A'), q('b2', '1.1', 'm#B'), q('c2', '1.1', 'm#C')];
    expect(ids(followUpQuestions(misses, pool, {}, isPbq, new Set(ids(misses)), 2, 2))).toEqual(['a2', 'b2']);
  });

  it('takes the objective only when the part has nothing free', () => {
    const miss = q('a1', '4.6', 'mod#Lonely');
    const pool = [miss, q('o1', '4.6', 'mod#Else')];
    expect(ids(followUpQuestions([miss], pool, {}, isPbq, new Set(['a1']), 1, 2))).toEqual(['o1']);
  });

  it('prefers the same kind, then the other kind on the same part, over the objective', () => {
    const pbqMiss = q('p1', '4.5', 'mod#Fw', true);
    const pool = [pbqMiss, q('p2', '4.5', 'mod#Fw', true), q('c1', '4.5', 'mod#Fw'), q('p3', '4.5', 'mod#Other', true)];
    expect(ids(followUpQuestions([pbqMiss], pool, {}, isPbq, new Set(['p1']), 1, 2))).toEqual(['p2']);
    // With no room for a PBQ, multiple choice on the part stands in.
    expect(ids(followUpQuestions([pbqMiss], pool, {}, isPbq, new Set(['p1']), 1, 0))).toEqual(['c1']);
  });

  it('holds at most the PBQs allowed', () => {
    const misses = [q('p1', '4.5', 'm#A', true), q('p2', '4.5', 'm#B', true), q('p3', '4.5', 'm#C', true)];
    const pool = [...misses, q('pa', '4.5', 'm#A', true), q('pb', '4.5', 'm#B', true), q('pc', '4.5', 'm#C', true), q('cc', '4.5', 'm#C')];
    const picked = followUpQuestions(misses, pool, {}, isPbq, new Set(ids(misses)), 30, 2);
    expect(picked.filter(isPbq).length).toBe(2);
    expect(ids(picked)).toEqual(['pa', 'pb', 'cc']);
  });

  it('asks questions never answered first, then the oldest, and one answered wrong last', () => {
    const miss = q('a1', '2.4', 'mod#A');
    const pool = [miss, q('wrong', '2.4', 'mod#A'), q('recent', '2.4', 'mod#A'), q('old', '2.4', 'mod#A'), q('fresh', '2.4', 'mod#A')];
    const records: Record<string, QuestionRecord> = { wrong: rec(false, 1), recent: rec(true, 300), old: rec(true, 100) };
    expect(ids(followUpQuestions([miss], pool, records, isPbq, new Set(['a1']), 30, 2))).toEqual(['fresh', 'old', 'recent', 'wrong']);
  });
});
