/**
 * Guards teach.ts: every practice exam question names the lesson part that teaches it, that part exists, every
 * generated drill fact has a part, and the Exam Review module is built from those parts in teaching order.
 */
import { ExamQuestion } from '../../../models/exam.model';
import { DRILL_FACTS, DRILL_FAMILIES, generatedRecordId } from '../../../utils/drill-cards';
import { LESSON_META } from './lesson-index';
import { LESSON_BODIES } from './lessons';
import { lessonParts } from './parts';
import { OUTSIDE_MISSES } from '../../../content/outside-misses';
import { MIN_TEACHING_WORDS, examReviewParts, teachCard, teachMissed, teachObjective, teachQuestion, teachRef, teachRefOf, teachingWords } from './teach';

describe('lesson links for weak points', () => {
  let pool: ExamQuestion[] = [];
  beforeAll(async () => {
    pool = await (await fetch('/data/practice-exam.json')).json();
  });

  const partTitle = (slug: string, part: number) => lessonParts(LESSON_BODIES[slug])[part]?.title;

  it('names a lesson part for every exam question, and the part exists', () => {
    expect(pool.length).toBeGreaterThan(500);
    const bad = pool.filter(q => !q.teach || !teachRef(q.teach)).map(q => `${q.id}: ${q.teach ?? 'no teach link'}`);
    expect(bad).toEqual([]);
    for (const q of pool) {
      const link = teachQuestion(q)!;
      expect(`${link.slug}#${link.partTitle}`).withContext(q.id).toBe(q.teach!);
      expect(link.part).withContext(q.id).toBeGreaterThan(0);
      expect(partTitle(link.slug, link.part)).withContext(q.id).toBe(link.partTitle);
    }
  });

  it('links every question and drill fact to a part that explains it in writing, not only an exercise', () => {
    const refs = new Set(pool.map(q => q.teach!));
    for (const family of DRILL_FAMILIES) for (const fact of DRILL_FACTS[family]) refs.add(teachRefOf({ id: generatedRecordId(family, fact) })!);
    const thin = [...refs].map(ref => ({ ref, link: teachRef(ref) })).filter(x => x.link)
      .map(({ ref, link }) => ({ ref, words: teachingWords(lessonParts(LESSON_BODIES[link!.slug])[link!.part]) }))
      .filter(x => x.words < MIN_TEACHING_WORDS).map(x => `${x.ref} (${x.words} words)`);
    expect(thin).toEqual([]);
  });

  it('keeps part titles unique within each lesson, so a link names one part', () => {
    const dupes = LESSON_META.flatMap(m => {
      const titles = lessonParts(LESSON_BODIES[m.slug]).map(p => p.title);
      return titles.filter((t, i) => titles.indexOf(t) !== i).map(t => `${m.slug}: ${t}`);
    });
    expect(dupes).toEqual([]);
  });

  it('links every generated drill fact to a part that exists', () => {
    for (const family of DRILL_FAMILIES) {
      for (const fact of DRILL_FACTS[family]) {
        const ref = teachRefOf({ id: generatedRecordId(family, fact) });
        expect(ref && teachRef(ref)).withContext(`${family}:${fact}`).toBeTruthy();
      }
    }
  });

  it('sends well-known questions to the part that teaches them', () => {
    const at = (id: string) => teachQuestion(pool.find(q => q.id === id)!)!.partTitle;
    expect(at('d1b-key-escrow')).toBe('Keeping keys safe');
    expect(at('d1-static-salt')).toBe('Storing passwords: salting and key stretching');
    expect(at('d4-jit')).toBe('Passwords and privileged access');
    expect(at('d3-sase')).toBe('Secure communication and access');
    expect(at('pbq-risk-math')).toBe('Putting a price on risk: SLE, ARO and ALE');
  });

  it('groups missed questions by part, most questions first', () => {
    const missed = pool.filter(q => q.objective === '1.4').slice(0, 12);
    const groups = teachMissed(missed);
    expect(groups.flatMap(g => g.questions).sort()).toEqual(missed.map(q => q.id).sort());
    for (let i = 1; i < groups.length; i++) expect(groups[i - 1].questions.length).toBeGreaterThanOrEqual(groups[i].questions.length);
    expect(teachMissed([])).toEqual([]);
  });

  it('builds the Exam Review from the missed parts, in teaching order, skipping parts that no longer exist', () => {
    const parts = examReviewParts({ at: 1, parts: [
      ['risk-management#Putting a price on risk: SLE, ARO and ALE', 2],
      ['addresses#Carving a network into subnets', 1],
      ['cryptography#No such part', 4],
      ['cryptography#Keeping keys safe', 3],
    ] }, []);
    expect(parts.map(p => `${p.from.slug}#${p.part.title}`)).toEqual([
      'addresses#Carving a network into subnets',
      'cryptography#Keeping keys safe',
      'risk-management#Putting a price on risk: SLE, ARO and ALE',
    ]);
    expect(parts.map(p => p.questions)).toEqual([1, 3, 2]);
    expect(parts.every(p => p.part.blocks.length > 0)).toBeTrue();
  });

  it('adds what was missed elsewhere to the Exam Review, a part both name shown once', () => {
    const parts = examReviewParts({ at: 1, parts: [['cryptography#Keeping keys safe', 3]] }, [
      [['cryptography#Keeping keys safe', 'Escrow'], ['addresses#Carving a network into subnets', 'Subnets']],
      [['cryptography#No such part', 'Gone']],
    ]);
    expect(parts.map(p => [p.part.title, p.questions, p.outside])).toEqual([
      ['Carving a network into subnets', 0, ['Subnets']],
      ['Keeping keys safe', 3, ['Escrow']],
    ]);
    expect(examReviewParts(null, []).length).toBe(0);
    expect(examReviewParts(null).length).toBeGreaterThan(0);
  });

  it('links every miss from another practice exam to a part that explains it in writing', () => {
    for (const miss of OUTSIDE_MISSES) {
      expect(miss.length).toBeGreaterThan(0);
      for (const [ref, idea] of miss) {
        const link = teachRef(ref);
        expect(link).withContext(ref).not.toBeNull();
        expect(teachingWords(lessonParts(LESSON_BODIES[link!.slug])[link!.part])).withContext(ref).toBeGreaterThanOrEqual(MIN_TEACHING_WORDS);
        expect(idea.trim().split(/\s+/).length).withContext(idea).toBeLessThanOrEqual(16);
      }
    }
  });

  it('has a written part for every objective a lesson covers', () => {
    const covered = new Set(LESSON_META.flatMap(m => m.objectives));
    for (const o of covered) {
      const link = teachObjective(o);
      expect(link).withContext(o).not.toBeNull();
      expect(teachingWords(lessonParts(LESSON_BODIES[link!.slug])[link!.part])).withContext(o).toBeGreaterThanOrEqual(MIN_TEACHING_WORDS);
    }
    expect(teachObjective('9.9')).toBeNull();
  });

  it('opens a mixed-up card at the part that mentions it, or the lesson intro with its word list', () => {
    const hsm = teachCard({ kind: 'acr', name: 'HSM' })!;
    expect(hsm.slug).toBe('cryptography');
    expect(hsm.part).toBeGreaterThan(0);
    expect(teachCard({ kind: 'term', name: 'No such card here' })).toBeNull();
  });
});
