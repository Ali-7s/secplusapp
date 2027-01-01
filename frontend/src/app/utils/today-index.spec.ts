/** Guards public/data/today.json, which must say the same as the question bank and glossaries it is made from. */
import { ExamQuestion, isPbq } from '../models/exam.model';
import { TodayFile, TodayIndex, readTodayIndex } from './today-index';
import { weakSpots } from './progress';

const load = async (name: string) => (await fetch(`/data/${name}.json`)).json();

describe('the Today page index', () => {
  let pool: ExamQuestion[] = [];
  let index: TodayIndex;
  beforeAll(async () => {
    pool = await load('practice-exam');
    index = readTodayIndex((await load('today')) as TodayFile);
  });

  it('matches the question bank (run `npm run today-index` if this fails)', () => {
    expect(index.questions).toEqual(pool.map(q => ({ id: q.id, objective: q.objective, domain: q.domain, teach: q.teach!, pbq: isPbq(q) })));
  });

  it('matches the glossaries (run `npm run today-index` if this fails)', async () => {
    expect(index.acronyms).toEqual((await load('acronyms')).map((a: { acronym: string }) => a.acronym));
    expect(index.terms).toEqual((await load('terms')).map((t: { term: string }) => t.term));
  });

  it('gives the same weak spots as the full bank', () => {
    const now = Date.now();
    const answered = Object.fromEntries(pool.filter((_, i) => i % 7 === 0).map((q, i) => [q.id, { seen: 1, right: i % 3 ? 0 : 1, last: i % 3 === 0, at: now - i * 60_000 }]));
    const records = answered as unknown as Parameters<typeof weakSpots>[0];
    const full = weakSpots(records, pool, isPbq, now), small = weakSpots(records, index.questions, q => q.pbq, now);
    expect(small.objectives).toEqual(full.objectives);
    expect(small.ready).toBe(full.ready);
    expect([...small.ranks]).toEqual([...full.ranks]);
    expect(full.objectives.length).toBeGreaterThan(0);
  });
});
