import { TestBed } from '@angular/core/testing';
import { ProgressService } from './progress.service';
import { ProgressData, emptyProgress } from '../utils/progress';
import { EXAM_REVIEW_SLUG, REVIEW_PLAN_KEY, isReviewPlan, retryKey } from '../utils/review-module';

describe('ProgressService with the app open in two tabs', () => {
  const KEY = 'sp-progress';
  let progress: ProgressService;

  /** What the other tab writes: its own whole copy, which knows nothing of this tab's changes. */
  const otherTabCopy = (edit: (d: ProgressData) => void) => {
    const d = emptyProgress();
    edit(d);
    return JSON.stringify(d);
  };
  /** The other tab saves; the browser then tells this tab (never the tab that wrote). */
  const otherTabSaves = (value: string | null) => {
    if (value === null) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, value);
    window.dispatchEvent(new StorageEvent('storage', { key: KEY, newValue: value }));
  };
  const stored = () => JSON.parse(localStorage.getItem(KEY)!) as ProgressData;

  beforeEach(() => {
    localStorage.removeItem(KEY);
    progress = TestBed.inject(ProgressService);
  });

  afterEach(() => localStorage.removeItem(KEY));

  it('keeps work saved in another tab, and keeps it after this tab saves something else', () => {
    progress.setLessonWork('crypto', 'hashlab', { text: 'mine' });
    const later = Date.now() + 1000;
    otherTabSaves(otherTabCopy(d => { d.lessons['pki'] = { pbqs: {}, at: later, work: { certs: { v: { picked: 2 }, at: later } } }; }));

    expect(progress.lessonWork('pki', 'certs')).toEqual({ picked: 2 });
    expect(progress.lessonWork('crypto', 'hashlab')).toEqual({ text: 'mine' });
    // The other tab's copy lacked this tab's work, so the combination was written back.
    expect(stored().lessons['crypto']).toBeDefined();

    progress.setLessonWork('crypto', 'keys', { step: 1 });
    expect(stored().lessons['pki'].work?.['certs'].v).toEqual({ picked: 2 });
    expect(stored().lessons['crypto'].work?.['hashlab'].v).toEqual({ text: 'mine' });
  });

  it('combines work on the same lesson exercise by exercise', () => {
    progress.setLessonWork('logs', 'hunt:Night', { pins: [3] });
    const later = Date.now() + 1000;
    otherTabSaves(otherTabCopy(d => { d.lessons['logs'] = { pbqs: {}, at: later, part: 4, work: { 'hunt:Capture': { v: { pins: [7] }, at: later } } }; }));

    expect(progress.lessonWork('logs', 'hunt:Night')).toEqual({ pins: [3] });
    expect(progress.lessonWork('logs', 'hunt:Capture')).toEqual({ pins: [7] });
    expect(progress.lessonRecord('logs')?.part).toBe(4);
  });

  it('does not write again when the other tab already has everything, so the tabs do not answer each other forever', () => {
    progress.setLessonWork('risk-management', 'riskcalc', { sle: 100 });
    const same = localStorage.getItem(KEY);
    const setItem = spyOn(Storage.prototype, 'setItem').and.callThrough();
    otherTabSaves(same);
    expect(setItem.calls.allArgs().filter(([k]) => k === KEY).length).toBe(1);
  });

  it('does not count another tab\'s changes as its own', () => {
    const before = progress.changes();
    otherTabSaves(otherTabCopy(d => { d.days['2026-11-01'] = 3; }));
    expect(progress.data().days['2026-11-01']).toBe(3);
    expect(progress.changes()).toBe(before);
  });

  it('forgets with the other tab, so its next save does not bring the data back', () => {
    progress.setLessonWork('backups', 'backups', { week: 2 });
    otherTabSaves(null);
    expect(progress.hasProgress()).toBeFalse();
    progress.setLessonPart('pki', 1);
    expect(stored().lessons['backups']).toBeUndefined();
  });

  it('records several cards answered elsewhere at once, and counts only whole, checked answers as early reviews', () => {
    const day = 86_400_000;
    const learned = { state: 'review' as const, step: 0, interval: 5, ease: 2.5, due: Date.now() + 3 * day, reps: 3, lapses: 0, right: 3, wrong: 0, at: Date.now() - 2 * day, stability: 10, difficulty: 5, last: Date.now() - 2 * day };
    otherTabSaves(otherTabCopy(d => { d.cards['ref:proto:RDP'] = { ...learned }; d.cards['ref:proto:SSH / SFTP / SCP'] = { ...learned }; d.cards['ref:proto:Telnet'] = { ...learned }; }));

    progress.recordCards('ref', [{ name: 'proto:RDP', known: true, review: true }, { name: 'proto:SSH / SFTP / SCP', known: true }, { name: 'proto:Telnet', known: false }, { name: 'proto:DNS', known: true }]);

    // A whole answer reviews the card although it was not due; a partial one is only counted.
    expect(progress.card('ref', 'proto:RDP')!.due).toBeGreaterThan(learned.due);
    expect(progress.card('ref', 'proto:SSH / SFTP / SCP')!.due).toBe(learned.due);
    expect(progress.card('ref', 'proto:SSH / SFTP / SCP')!.right).toBe(4);
    expect(progress.card('ref', 'proto:Telnet')!.state).toBe('relearning');
    expect(progress.card('ref', 'proto:DNS')!.state).toBe('learning');
    // Nothing answered here used up Review mode's new cards for today.
    expect(progress.newLeftToday('ref')).toBe(progress.data().review.newPerDay);
    progress.recordCards('ref', []);
  });

  it('brings mix-up flashcards forward and flags them until they are answered again', () => {
    const day = 86_400_000;
    const learned = { state: 'review' as const, step: 0, interval: 10, ease: 2.5, due: Date.now() + 5 * day, reps: 3, lapses: 0, right: 3, wrong: 0, at: Date.now() - 5 * day, stability: 10, difficulty: 5, last: Date.now() - 5 * day };
    otherTabSaves(otherTabCopy(d => { d.cards['acr:IDS'] = { ...learned }; }));
    progress.recordMixups(['acr:IDS', 'acr:IPS']);
    const ids = progress.data().cards['acr:IDS'];
    expect(ids.due).toBeLessThanOrEqual(Date.now());
    expect(ids.right).toBe(3);
    expect(Object.keys(progress.data().mixups ?? {}).sort()).toEqual(['acr:IDS', 'acr:IPS']);
    // A new card is not studied just by being flagged.
    expect(progress.data().cards['acr:IPS']).toBeUndefined();
    progress.recordCard('acr', 'IDS', true);
    progress.recordMixups(['term:Worm']);
    expect(Object.keys(progress.data().mixups ?? {}).sort()).toEqual(['acr:IPS', 'term:Worm']);
  });

  it('ignores other keys', () => {
    progress.setLessonWork('crypto', 'hashlab', { text: 'mine' });
    window.dispatchEvent(new StorageEvent('storage', { key: 'sp-theme', newValue: 'dark' }));
    expect(progress.lessonWork('crypto', 'hashlab')).toEqual({ text: 'mine' });
  });

  it('pulls in cards already scheduled weeks out once an exam date is set', () => {
    const now = Date.now();
    const far = { state: 'review' as const, step: 0, interval: 48, ease: 2.5, due: now + 48 * 86_400_000, reps: 3, lapses: 0, right: 3, wrong: 0, at: now, last: now };
    progress.replaceFromSync({ ...emptyProgress(), cards: { 'ref:port:22': far } });
    expect(progress.data().cards['ref:port:22'].due).withContext('a week at most').toBe(now + 7 * 86_400_000);
    const inThree = new Date(now + 3 * 86_400_000);
    progress.setExamDate(`${inThree.getFullYear()}-${String(inThree.getMonth() + 1).padStart(2, '0')}-${String(inThree.getDate()).padStart(2, '0')}`);
    const examAt = new Date(inThree.getFullYear(), inThree.getMonth(), inThree.getDate()).getTime();
    expect(progress.data().cards['ref:port:22'].due).toBe(now + (examAt - now) / 3);
    expect(stored().cards['ref:port:22'].due).toBe(now + (examAt - now) / 3);
  });

  const dateIn = (days: number) => {
    const d = new Date(Date.now() + days * 86_400_000);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  it('undoes a first answer by deleting the card for good and giving its new-card place back', () => {
    progress.setNewPerDay(5);
    progress.answerCard('acr', 'PKI', 'good');
    expect(progress.newLeftToday('acr')).toBe(4);
    progress.setRetention(0.85);
    progress.restoreCard('acr', 'PKI', undefined);
    expect(progress.card('acr', 'PKI')).toBeUndefined();
    expect(progress.data().removed?.['acr:PKI']).withContext('kept deleted through a sync').toBeDefined();
    expect(progress.newLeftToday('acr')).toBe(5);
    expect(progress.data().review.retention).withContext('a setting changed since stays').toBe(0.85);
  });

  it('keeps extra new cards for today apart from the count, so a sync cannot take them back', () => {
    progress.setNewPerDay(5);
    progress.studyMoreNew('term', 10);
    expect(progress.newLeftToday('term')).toBe(15);
    expect(progress.data().review.newToday.term).toBe(0);
    progress.studyMoreNew('term', 0);
    expect(progress.newLeftToday('term')).toBe(15);
  });

  it('brings in no new cards in the last two weeks before the exam', () => {
    progress.setExamDate(dateIn(30));
    expect(progress.newCardsPaused()).toBeFalse();
    expect(progress.newAllowedNow('acr')).toBeGreaterThan(0);
    progress.setExamDate(dateIn(10));
    expect(progress.newCardsPaused()).toBeTrue();
    expect(progress.newAllowedNow('acr')).toBe(0);
  });

  it('clears mix-ups and deleted-card marks on a reset', () => {
    progress.recordMixups(['acr:IDS']);
    progress.answerCard('acr', 'PKI', 'good');
    progress.restoreCard('acr', 'PKI', undefined);
    expect(progress.data().mixups?.['acr:IDS']).toBeDefined();
    expect(progress.data().removed?.['acr:PKI']).toBeDefined();
    progress.resetAll();
    expect(progress.data().mixups).toBeUndefined();
    expect(progress.data().removed).toBeUndefined();
  });
});

describe('ProgressService and the exam results review', () => {
  const KEY = 'sp-progress';
  let progress: ProgressService;

  beforeEach(() => {
    localStorage.removeItem(KEY);
    progress = TestBed.inject(ProgressService);
  });

  afterEach(() => localStorage.removeItem(KEY));

  it('keeps answers given in a review to questions left blank, by attempt', () => {
    expect(progress.examRetry(5)).toBeUndefined();
    progress.saveExamRetry(5, { answers: { q1: { choices: [2] } }, checked: ['q1'] });
    expect(progress.examRetry(5)).toEqual({ answers: { q1: { choices: [2] } }, checked: ['q1'] });
    expect(progress.examRetry(6)).toBeUndefined();
  });

  it('drops review answers for attempts whose review is no longer saved', () => {
    progress.saveExamRetry(5, { answers: {}, checked: [] });
    // No attempt 5 is saved, so saving attempt 6's answers clears it.
    progress.saveExamRetry(6, { answers: {}, checked: [] });
    expect(progress.examRetry(5)).toBeUndefined();
    expect(progress.lessonWork(EXAM_REVIEW_SLUG, retryKey(5))).toBeUndefined();
    expect(progress.examRetry(6)).toBeDefined();
  });

  it('starts the Exam Review from the top for a new plan, and keeps your place for the same one', () => {
    const plan = { at: 1, parts: [['addresses#Carving a network into subnets', 2]] as [string, number][] };
    progress.openExamReview(plan);
    progress.setLessonPart(EXAM_REVIEW_SLUG, 1);
    progress.openExamReview({ ...plan });
    expect(progress.lessonRecord(EXAM_REVIEW_SLUG)?.part).toBe(1);
    progress.openExamReview({ at: 2, parts: plan.parts });
    expect(progress.lessonRecord(EXAM_REVIEW_SLUG)?.part).toBe(0);
  });

  it('keeps your place in the Exam Review when only question numbers are added to its plan', () => {
    const plan = { at: 1, parts: [['addresses#Carving a network into subnets', 2]] as [string, number, number[]?][] };
    progress.openExamReview(plan);
    progress.setLessonPart(EXAM_REVIEW_SLUG, 1);
    progress.openExamReview({ at: 1, parts: [['addresses#Carving a network into subnets', 2, [4, 17]]] });
    expect(progress.lessonRecord(EXAM_REVIEW_SLUG)?.part).toBe(1);
    expect(progress.lessonWork(EXAM_REVIEW_SLUG, REVIEW_PLAN_KEY)).toEqual({ at: 1, parts: [['addresses#Carving a network into subnets', 2, [4, 17]]] });
    expect(isReviewPlan({ at: 1, parts: [['a#b', 1, [0]]] })).toBeFalse();
  });
});
