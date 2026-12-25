import { emptyProgress, ProgressData } from './progress';
import { SrsCard } from './srs';
import {
  SyncPayload, deriveSyncKeys, formatSyncCode, mergeProgress, mergeSynced, newSyncCode, normalizeSyncCode, parsePayload,
  seal, stableStringify, unseal,
} from './sync';

const card = (at: number, interval = 1): SrsCard =>
  ({ state: 'review', step: 0, interval, ease: 2.5, due: at + interval * 86_400_000, reps: 1, lapses: 0, right: 1, wrong: 0, at });

const progress = (change: (d: ProgressData) => void): ProgressData => {
  const d = emptyProgress();
  change(d);
  return d;
};

describe('mergeProgress', () => {
  it('brings in cards scheduled too far out in the combined copy, keeping their times', () => {
    const a = progress(d => { d.cards['ref:port:22'] = card(100, 40); });
    const b = progress(d => { d.plan.examDate = '2026-12-01'; d.settingsAt = 200; });
    const merged = mergeProgress(a, b);
    expect(merged.plan.examDate).toBe('2026-12-01');
    expect(merged.cards['ref:port:22'].due).toBe(100 + 7 * 86_400_000);
    expect(merged.cards['ref:port:22'].at).toBe(100);
  });

  it('keeps the most recent result for each card and question, and every card from both', () => {
    const a = progress(d => {
      d.cards['acr:AH'] = card(100, 1);
      d.cards['acr:ESP'] = card(500, 3);
      d.questions['q1'] = { seen: 1, right: 0, last: false, at: 100 };
    });
    const b = progress(d => {
      d.cards['acr:AH'] = card(200, 4);
      d.cards['term:Hashing'] = card(50);
      d.questions['q1'] = { seen: 2, right: 2, last: true, at: 300 };
    });
    const m = mergeProgress(a, b);
    expect(m.cards['acr:AH'].interval).toBe(4);
    expect(m.cards['acr:ESP'].interval).toBe(3);
    expect(m.cards['term:Hashing']).toBeDefined();
    expect(m.questions['q1'].last).toBeTrue();
  });

  it('keeps exams from both devices once each, in time order', () => {
    const exam = (at: number) => ({ at, length: 'quick', mode: 'exam' as const, scaled: 700, percent: 70, correct: 7, total: 10,
      byDomain: { 1: null, 2: null, 3: null, 4: null, 5: null } });
    const a = progress(d => { d.exams = [exam(100), exam(300)]; });
    const b = progress(d => { d.exams = [exam(100), exam(200)]; });
    expect(mergeProgress(a, b).exams.map(e => e.at)).toEqual([100, 200, 300]);
  });

  it('keeps the saved answers of an attempt from whichever copy has them, for the newest 20 attempts only', () => {
    const review = { q: ['x'], o: [''], a: [0 as const] };
    const exam = (at: number, withReview: boolean) => ({ at, length: 'quick', mode: 'exam' as const, scaled: 700, percent: 70, correct: 7,
      total: 10, byDomain: { 1: null, 2: null, 3: null, 4: null, 5: null }, ...(withReview ? { review } : {}) });
    const a = progress(d => { d.exams = [exam(100, false), ...Array.from({ length: 20 }, (_, i) => exam(1000 + i, true))]; });
    const b = progress(d => { d.exams = [exam(100, true), exam(5000, true)]; });
    const merged = mergeProgress(a, b).exams;
    expect(merged.length).toBe(22);
    expect(merged.filter(e => e.review).length).toBe(20);
    expect(merged.find(e => e.at === 5000)?.review).toEqual(review);
    // The oldest saved answers make room for the newest.
    expect(merged.find(e => e.at === 100)?.review).toBeUndefined();
    expect(merged.find(e => e.at === 1000)?.review).toBeUndefined();
    expect(mergeProgress(b, progress(() => undefined)).exams.find(e => e.at === 100)?.review).toEqual(review);
  });

  it('keeps mix-up flashcards flagged on either device until they are answered, and the earlier due of a card brought forward', () => {
    const a = progress(d => { d.cards['acr:IDS'] = card(100, 10); d.mixups = { 'acr:IDS': 500, 'acr:IPS': 300 }; });
    const forward = { ...card(100, 10), due: 500 };
    const b = progress(d => { d.cards['acr:IDS'] = forward; d.cards['acr:IPS'] = card(400); d.mixups = { 'term:Worm': 200 }; });
    for (const merged of [mergeProgress(a, b), mergeProgress(b, a)]) {
      expect(merged.cards['acr:IDS'].due).toBe(500);
      // IPS was answered (at 400) after the exam flagged it (at 300), so it no longer waits.
      expect(merged.mixups).toEqual({ 'acr:IDS': 500, 'term:Worm': 200 });
    }
  });

  it('combines lessons: best PBQ scores, the latest self-check and the first completion', () => {
    const a = progress(d => { d.lessons['vlans'] = { pbqs: { p1: 1, p2: 0.5 }, check: { score: 3, total: 5, at: 100 }, completedAt: 100, part: 2, at: 100 }; });
    const b = progress(d => { d.lessons['vlans'] = { pbqs: { p2: 0.8 }, check: { score: 5, total: 5, at: 400 }, completedAt: 400, part: 6, at: 400 }; });
    const l = mergeProgress(a, b).lessons['vlans'];
    expect(l.pbqs).toEqual({ p1: 1, p2: 0.8 });
    expect(l.check?.score).toBe(5);
    expect(l.completedAt).toBe(100);
    expect(l.part).toBe(6);
  });

  it('keeps the reading position from whichever device read the lesson last', () => {
    const a = progress(d => { d.lessons['vlans'] = { pbqs: {}, part: 2, scroll: { part: 2, i: 7, f: 0.4 }, at: 300 }; });
    const b = progress(d => { d.lessons['vlans'] = { pbqs: {}, part: 1, scroll: { part: 1, i: 3, f: 0 }, at: 200 }; });
    const l = mergeProgress(a, b).lessons['vlans'];
    expect(l.part).toBe(2);
    expect(l.scroll).toEqual({ part: 2, i: 7, f: 0.4 });
  });

  it('keeps the larger time on each lesson part, and a part finished on either device finished', () => {
    const a = progress(d => { d.lessons['vlans'] = { pbqs: {}, at: 100, timing: { '1': [300, 5, 1], '2': [40, 6], check: [90, 3] } }; });
    const b = progress(d => { d.lessons['vlans'] = { pbqs: {}, at: 200, timing: { '1': [200, 5], '2': [120, 6], '3': [10, 4] } }; });
    expect(mergeProgress(a, b).lessons['vlans'].timing).toEqual({ '1': [300, 5, 1], '2': [120, 6], '3': [10, 4], check: [90, 3] });
    expect(mergeProgress(b, a).lessons['vlans'].timing).toEqual({ '1': [300, 5, 1], '2': [120, 6], '3': [10, 4], check: [90, 3] });
  });

  it('keeps the latest saved work on each lesson exercise from either device', () => {
    const a = progress(d => { d.lessons['vlans'] = { pbqs: {}, at: 100, work: { check: { v: [0, null], at: 100 }, 'harden:Switch': { v: [1], at: 300 } } }; });
    const b = progress(d => { d.lessons['vlans'] = { pbqs: {}, at: 200, work: { check: { v: [0, 2], at: 200 } } }; });
    const work = mergeProgress(a, b).lessons['vlans'].work!;
    expect(work['check'].v).toEqual([0, 2]);
    expect(work['harden:Switch'].v).toEqual([1]);
  });

  it('takes settings from the device that changed them last', () => {
    const a = progress(d => { d.plan.examDate = '2026-12-01'; d.review.newPerDay = 10; d.review.retention = 0.95; d.settingsAt = 500; });
    const b = progress(d => { d.plan.examDate = '2026-11-15'; d.review.newPerDay = 30; d.review.retention = 0.85; d.settingsAt = 200; });
    const m = mergeProgress(a, b);
    expect(m.plan.examDate).toBe('2026-12-01');
    expect(m.review.newPerDay).toBe(10);
    expect(m.review.retention).toBe(0.95);
    expect(mergeProgress(b, a).review.retention).toBe(0.95);
    expect(m.settingsAt).toBe(500);
  });

  it('counts the new cards both devices introduced today, and keeps each day studied', () => {
    const a = progress(d => { d.review.day = '2026-10-28'; d.review.newToday = { acr: 5, term: 0, ref: 3 }; d.days = { '2026-10-27': 10, '2026-10-28': 3 }; });
    const b = progress(d => { d.review.day = '2026-10-28'; d.review.newToday = { acr: 2, term: 4, ref: 0 }; d.days = { '2026-10-28': 8 }; });
    const m = mergeProgress(a, b);
    expect(m.review.newToday).toEqual({ acr: 5, term: 4, ref: 3 });
    expect(m.days).toEqual({ '2026-10-27': 10, '2026-10-28': 8 });
  });

  it('keeps extra new cards allowed today on one device, so the larger count of cards introduced does not cancel them', () => {
    // The cloud copy has hit the limit of 20; this device then allowed 10 more.
    const cloud = progress(d => { d.review.day = '2026-10-28'; d.review.newToday = { acr: 20, term: 0, ref: 0 }; });
    const here = progress(d => { d.review.day = '2026-10-28'; d.review.newToday = { acr: 20, term: 0, ref: 0 }; d.review.extraToday = { acr: 10, term: 0, ref: 0 }; });
    expect(mergeProgress(here, cloud).review.extraToday).toEqual({ acr: 10, term: 0, ref: 0 });
    expect(mergeProgress(cloud, here).review.extraToday).toEqual({ acr: 10, term: 0, ref: 0 });
    // A new day on either copy starts without any.
    const tomorrow = progress(d => { d.review.day = '2026-10-29'; });
    expect(mergeProgress(here, tomorrow).review.extraToday).toBeUndefined();
  });

  it('keeps a card deleted on one device deleted, unless it was answered again afterwards', () => {
    const cloud = progress(d => { d.cards['acr:PKI'] = card(100); d.cards['acr:AES'] = card(100); });
    const here = progress(d => { d.cards['acr:AES'] = card(100); d.removed = { 'acr:PKI': 150 }; });
    const m = mergeProgress(here, cloud);
    expect(m.cards['acr:PKI']).toBeUndefined();
    expect(m.removed).toEqual({ 'acr:PKI': 150 });
    expect(stableStringify(mergeProgress(cloud, here))).toBe(stableStringify(m));
    // Answered again on another device after the deletion: the answer wins and the deletion is forgotten.
    const later = progress(d => { d.cards['acr:PKI'] = card(200); });
    const again = mergeProgress(m, later);
    expect(again.cards['acr:PKI'].at).toBe(200);
    expect(again.removed).toBeUndefined();
  });

  it('lets a reset on one device clear the older progress of another', () => {
    const resetAt = new Date(2026, 9, 28, 12).getTime();
    const wiped = progress(d => { d.resetAt = resetAt; });
    const old = progress(d => {
      d.cards['acr:AH'] = card(resetAt - 1000);
      d.cards['acr:ESP'] = card(resetAt + 1000);
      d.lessons['vlans'] = { pbqs: { p1: 1 }, at: resetAt - 1000 };
      d.days = { '2026-10-20': 5 };
    });
    old.plan.examDate = '2026-12-01';
    old.settingsAt = resetAt - 1000;
    wiped.settingsAt = resetAt;
    const m = mergeProgress(old, wiped);
    expect(m.plan).toEqual({});
    expect(Object.keys(m.cards)).toEqual(['acr:ESP']);
    expect(m.lessons).toEqual({});
    expect(m.days).toEqual({});
    expect(m.resetAt).toBe(resetAt);
  });

  it('gives the same result whichever side is first, and changes nothing when merged with itself', () => {
    const a = progress(d => { d.cards['acr:AH'] = card(100); d.days = { '2026-10-28': 2 }; });
    const b = progress(d => { d.cards['acr:ESP'] = card(200); d.settingsAt = 5; d.plan.examDate = '2026-12-01'; });
    expect(stableStringify(mergeProgress(a, b))).toBe(stableStringify(mergeProgress(b, a)));
    const m = mergeProgress(a, b);
    expect(stableStringify(mergeProgress(m, m))).toBe(stableStringify(m));
  });
});

describe('mergeSynced', () => {
  it('merges the progress of both devices', () => {
    const a: SyncPayload = { progress: progress(d => { d.cards['acr:AH'] = card(100); }) };
    const b: SyncPayload = { progress: progress(d => { d.cards['acr:ESP'] = card(200); }) };
    expect(Object.keys(mergeSynced(a, b).progress.cards).sort()).toEqual(['acr:AH', 'acr:ESP']);
  });

  it('reads an older cloud copy that also held brain dump ratings, and drops them', () => {
    const old = parsePayload({ progress: emptyProgress(), braindump: { at: 70, ratings: { acronyms: { AH: 'nailed' } } } });
    expect(Object.keys(old)).toEqual(['progress']);
  });
});

describe('stableStringify', () => {
  it('ignores key order and undefined values', () => {
    expect(stableStringify({ b: 1, a: [{ y: 2, x: undefined, w: null }] })).toBe(stableStringify({ a: [{ w: null, y: 2 }], b: 1 }));
  });
});

describe('sync codes', () => {
  it('makes 12-character codes that read back unchanged', () => {
    const code = newSyncCode();
    expect(code).toMatch(/^[0-9A-HJKMNP-TV-Z]{12}$/);
    expect(normalizeSyncCode(formatSyncCode(code))).toBe(code);
    expect(newSyncCode()).not.toBe(code);
  });

  it('forgives case, spaces, dashes and look-alike letters', () => {
    expect(normalizeSyncCode(' k7p2-9xma qr4t ')).toBe('K7P29XMAQR4T');
    expect(normalizeSyncCode('O0IL-0000-0000')).toBe('001100000000');
    expect(formatSyncCode('K7P29XMAQR4T')).toBe('K7P2-9XMA-QR4T');
  });

  it('rejects anything that cannot be a code', () => {
    expect(normalizeSyncCode('')).toBeNull();
    expect(normalizeSyncCode('K7P2-9XMA')).toBeNull();
    expect(normalizeSyncCode('K7P2-9XMA-QR4U')).toBeNull();
  });
});

describe('encryption', () => {
  const payload: SyncPayload = {
    progress: progress(d => { d.cards['acr:AH'] = card(100); d.plan.examDate = '2026-12-01'; }),
  };

  it('derives the same document id on every device, and a different one for another code', async () => {
    const a = await deriveSyncKeys('K7P29XMAQR4T');
    const b = await deriveSyncKeys('K7P29XMAQR4T');
    const c = await deriveSyncKeys('K7P29XMAQR4V');
    expect(a.id).toMatch(/^[0-9a-f]{64}$/);
    expect(a.id).toBe(b.id);
    expect(a.id).not.toBe(c.id);
  });

  it('reads back what it sealed, and refuses the wrong code', async () => {
    const keys = await deriveSyncKeys('K7P29XMAQR4T');
    const sealed = await seal(keys, payload);
    expect(atob(sealed.data)).not.toContain('examDate');
    expect(stableStringify(await unseal(keys, sealed))).toBe(stableStringify(parsePayload(payload)));
    await expectAsync(unseal(await deriveSyncKeys('K7P29XMAQR4V'), sealed)).toBeRejected();
  });
});
