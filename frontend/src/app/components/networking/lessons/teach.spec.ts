/**
 * Guards teach.ts: every practice exam question, weak objective and mixed-up card can be sent to a lesson part
 * that exists, and a few well-known questions go to the part built for them.
 */
import { ExamQuestion } from '../../../models/exam.model';
import { LESSON_META } from './lesson-index';
import { RETIRED_TOPICS } from './retired-topics';
import { LESSON_BODIES } from './lessons';
import { lessonParts } from './parts';
import { teachCard, teachMissed, teachObjective, teachQuestion } from './teach';

describe('lesson links for weak points', () => {
  let pool: ExamQuestion[] = [];
  beforeAll(async () => {
    pool = await (await fetch('/data/practice-exam.json')).json();
  });

  const partTitle = (slug: string, part: number) => lessonParts(LESSON_BODIES[slug])[part]?.title;

  it('sends every exam question to a part that exists, tagged with its objective or in its own lesson', () => {
    expect(pool.length).toBeGreaterThan(500);
    for (const q of pool) {
      const link = teachQuestion(q);
      expect(link).withContext(q.id).not.toBeNull();
      expect(partTitle(link!.slug, link!.part)).withContext(q.id).toBe(link!.partTitle);
      expect(link!.part).withContext(q.id).toBeGreaterThan(0);
      const own = q.lesson ? RETIRED_TOPICS[q.lesson] ?? [q.lesson] : [];
      expect(link!.objective === q.objective || own.includes(link!.slug)).withContext(q.id).toBeTrue();
    }
  });

  it('picks the part built for a question when there is one', () => {
    const at = (id: string) => teachQuestion(pool.find(q => q.id === id)!)!.partTitle;
    expect(at('d1b-key-escrow')).toBe('Where do the keys live?');
    expect(at('d1-static-salt')).toBe('Storing passwords: salting and key stretching');
    expect(at('d4-jit')).toBe('Lock down the admin accounts');
    expect(at('d3-sase')).toBe('Connect the shops');
    expect(at('pbq-risk-math')).toBe('Putting a price on risk: SLE, ARO and ALE');
  });

  it('groups missed questions by part, most questions first', () => {
    const missed = pool.filter(q => q.objective === '1.4').slice(0, 12);
    const groups = teachMissed(missed);
    expect(groups.flatMap(g => g.questions).sort()).toEqual(missed.map(q => q.id).sort());
    for (let i = 1; i < groups.length; i++) expect(groups[i - 1].questions.length).toBeGreaterThanOrEqual(groups[i].questions.length);
    expect(teachMissed([])).toEqual([]);
  });

  it('has a part for every objective a lesson covers', () => {
    const covered = new Set(LESSON_META.flatMap(m => m.objectives));
    for (const o of covered) expect(teachObjective(o)).withContext(o).not.toBeNull();
    expect(teachObjective('9.9')).toBeNull();
  });

  it('opens a mixed-up card at the part that mentions it, or the lesson intro with its word list', () => {
    const hsm = teachCard({ kind: 'acr', name: 'HSM' })!;
    expect(hsm.slug).toBe('cryptography');
    expect(hsm.part).toBeGreaterThan(0);
    expect(teachCard({ kind: 'term', name: 'No such card here' })).toBeNull();
  });
});
