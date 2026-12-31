import {
  CardRecord, DEFAULT_NEW_PER_DAY, capDues, emptyProgress, moveTopicWork, isBenchmark, liveRemovals, newCardsLeft, objectiveScores, parseProgress, questionScore,
  recentRate, recordQuestion, smartOrder, weakQuestionRanks, weakSpots,
} from './progress';

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2026, 9, 26);

describe('progress storage', () => {
  it('starts empty and survives missing, broken or partial data', () => {
    expect(parseProgress(null)).toEqual(emptyProgress());
    expect(parseProgress('{not json')).toEqual(emptyProgress());
    expect(parseProgress('{"exams":[{"scaled":700}]}').exams.length).toBe(1);
    expect(parseProgress('{"exams":[{"scaled":700}]}').cards).toEqual({});
    expect(parseProgress('{"exams":[]}').review.newPerDay).toBe(DEFAULT_NEW_PER_DAY);
  });

  it('deletes the lesson times an earlier build saved and keeps the rest of the lesson', () => {
    const saved = JSON.stringify({ lessons: { dns: { at: 5, pbqs: { p1: 1 }, completedAt: 4, timing: { 0: [30, 1, 1] } } } });
    expect(parseProgress(saved).lessons).toEqual({ dns: { at: 5, pbqs: { p1: 1 }, completedAt: 4 } } as any);
  });

  it('gives a deck added since the last save a zero count of new cards today', () => {
    const saved = JSON.stringify({ review: { newPerDay: 15, day: '2026-10-28', newToday: { acr: 4, term: 2 } } });
    expect(parseProgress(saved).review).toEqual({ newPerDay: 15, day: '2026-10-28', newToday: { acr: 4, term: 2, ref: 0 } });
  });

  it('drops card records saved in an older shape', () => {
    const card = { state: 'review', step: 0, interval: 3, ease: 2.5, due: NOW, reps: 3, lapses: 0, right: 3, wrong: 0, at: NOW };
    const parsed = parseProgress(JSON.stringify({ cards: { 'acr:PKI': card, 'acr:AES': { box: 3, due: NOW, right: 1, wrong: 0, at: NOW } } }));
    expect(Object.keys(parsed.cards)).toEqual(['acr:PKI']);
  });
});

describe('capping saved cards', () => {
  const card = (at: number, dueIn: number): CardRecord =>
    ({ state: 'review', step: 0, interval: dueIn, ease: 2.5, due: at + dueIn * DAY, reps: 3, lapses: 0, right: 3, wrong: 0, at, last: at });

  it('brings in Review cards and lesson work cards scheduled weeks out, and leaves the rest as it is', () => {
    const d = emptyProgress();
    d.cards['ref:port:22'] = card(NOW, 48);
    d.cards['acr:PKI'] = card(NOW, 2);
    d.lessons['ports-trainer'] = { pbqs: {}, work: { 'tr:22': { v: card(NOW, 40), at: NOW }, 'fw:m:x': { v: card(NOW, 3), at: NOW }, 'pos': { v: { due: 'x' }, at: NOW } } };
    const capped = capDues(d);
    expect(capped.cards['ref:port:22'].due).toBe(NOW + 7 * DAY);
    expect(capped.cards['acr:PKI']).toBe(d.cards['acr:PKI']);
    expect((capped.lessons['ports-trainer'].work!['tr:22'].v as CardRecord).due).toBe(NOW + 7 * DAY);
    expect(capped.lessons['ports-trainer'].work!['tr:22'].at).withContext('times unchanged, so sync still picks the latest answer').toBe(NOW);
    expect(capped.lessons['ports-trainer'].work!['fw:m:x']).toBe(d.lessons['ports-trainer'].work!['fw:m:x']);
    expect(capped.lessons['ports-trainer'].work!['pos'].v).toEqual({ due: 'x' });
    expect(d.cards['ref:port:22'].due).withContext('the original is not changed').toBe(NOW + 48 * DAY);
    expect(capDues(capped)).withContext('nothing left to change').toBe(capped);
  });

  it('counts down to the exam date once one is set', () => {
    const d = emptyProgress();
    d.cards['ref:port:22'] = card(NOW, 48);
    const exam = new Date(NOW + 10 * DAY);
    d.plan.examDate = `${exam.getFullYear()}-${String(exam.getMonth() + 1).padStart(2, '0')}-${String(exam.getDate()).padStart(2, '0')}`;
    const examAt = new Date(exam.getFullYear(), exam.getMonth(), exam.getDate()).getTime();
    expect(capDues(d).cards['ref:port:22'].due).toBe(NOW + (examAt - NOW) / 3);
  });
});

describe('moving work from the retired hands-on topics', () => {
  it('copies a topic\'s lab work and PBQ scores to the modules that hold its parts, never over what is there', () => {
    const d = emptyProgress();
    d.lessons['logs'] = { pbqs: { 'pbq3-log-proxy': 0.5 }, at: 10, work: {
      'hunt:Night': { v: { pins: [3] }, at: 9 }, check: { v: [1, 2], at: 9 }, 'pbq:old': { v: 'theirs', at: 8 } } };
    d.lessons['monitoring'] = { pbqs: { 'pbq3-log-proxy': 1 }, at: 20, work: { 'pbq:old': { v: null, at: 15 } } };
    const moved = moveTopicWork(d);
    expect(moved.lessons['investigation-data'].work?.['hunt:Night']).toEqual({ v: { pins: [3] }, at: 9 });
    expect(moved.lessons['investigation-data'].pbqs['pbq3-log-proxy']).toBe(0.5);
    expect(moved.lessons['investigation-data'].work?.['check']).withContext('a self-check stays with its own questions').toBeUndefined();
    expect(moved.lessons['monitoring'].work?.['hunt:Night']?.v).toEqual({ pins: [3] });
    expect(moved.lessons['monitoring'].work?.['pbq:old']?.v).withContext('a reset in the module stays reset').toBeNull();
    expect(moved.lessons['monitoring'].pbqs['pbq3-log-proxy']).withContext('the better score stays').toBe(1);
    expect(moveTopicWork(moved)).withContext('nothing left to move').toBe(moved);
    expect(moveTopicWork(emptyProgress()).lessons).toEqual({});
  });
});

describe('smart order', () => {
  const card = (state: CardRecord['state'], due: number, ease = 2.5): CardRecord =>
    ({ state, step: 0, interval: state === 'review' ? 3 : 0, ease, due, reps: 2, lapses: 0, right: 1, wrong: 1, at: NOW });

  it('orders a deck: due cards (learning, then hardest), then new cards, then the rest by due date', () => {
    const cards: Record<string, CardRecord> = {
      dueEasy: card('review', NOW - DAY, 2.5),
      dueHard: card('review', NOW - DAY, 1.8),
      learning: card('learning', NOW),
      later: card('review', NOW + 9 * DAY),
      soon: card('review', NOW + 2 * DAY),
    };
    const deck = ['later', 'newA', 'dueEasy', 'soon', 'newB', 'dueHard', 'learning'];
    expect(smartOrder(deck, k => k, cards, NOW)).toEqual(['learning', 'dueHard', 'dueEasy', 'newA', 'newB', 'soon', 'later']);
  });
});

describe('weak spots', () => {
  const meta: Record<string, { objective: string; domain: number }> = {
    a: { objective: '2.4', domain: 2 }, b: { objective: '2.4', domain: 2 },
    c: { objective: '4.5', domain: 4 }, d: { objective: '1.4', domain: 1 },
  };

  it('scores objectives weakest first and ignores ones seen too rarely', () => {
    const q = {
      a: { seen: 2, right: 0, last: false, at: NOW },
      b: { seen: 2, right: 1, last: true, at: NOW },
      c: { seen: 3, right: 3, last: true, at: NOW },
      d: { seen: 1, right: 0, last: false, at: NOW },
    };
    // Scored at the records' own time, so the result does not drift with the real clock.
    const scores = objectiveScores(q, id => meta[id], 3, NOW);
    expect(scores.map(s => s.objective)).toEqual(['2.4', '4.5']);
    // a never right (0); b right last time after a miss ((1/2 + 1) / 2 = 0.75).
    expect(scores[0].rate).toBe(0.375);
  });

  it('keeps objectives with equal scores in a steady order as the clock moves', () => {
    // Both score 0.3; the more answered one comes first, whatever rounding the time weighting adds.
    const rec = (score: number, seen: number) => ({ seen, right: 0, last: false, at: NOW, score });
    const q = { a: rec(0.7, 1), b: rec(0.1, 1), d: rec(0.1, 1), c: rec(0.3, 2), e: rec(0.3, 2), f: rec(0.3, 2) };
    const where: Record<string, { objective: string; domain: number }> = {
      a: { objective: '2.4', domain: 2 }, b: { objective: '2.4', domain: 2 }, d: { objective: '2.4', domain: 2 },
      c: { objective: '4.5', domain: 4 }, e: { objective: '4.5', domain: 4 }, f: { objective: '4.5', domain: 4 },
    };
    for (let i = 0; i < 200; i++) {
      expect(objectiveScores(q, id => where[id], 3, NOW + i * 37_000_000).map(s => s.objective)).withContext(`step ${i}`).toEqual(['4.5', '2.4']);
    }
  });

  it('never asks a missed question again: a new one on the same topic stands in for it', () => {
    const q = { a: recordQuestion(undefined, false, NOW), c: recordQuestion(undefined, true, NOW) };
    const pool = [{ id: 'a', objective: '2.4' }, { id: 'b', objective: '2.4' }, { id: 'c', objective: '4.5' }, { id: 'd', objective: '1.4' }];
    expect(Object.fromEntries(weakQuestionRanks(q, pool, ['2.4']))).toEqual({ b: 1 });
  });

  it('gives a partly right PBQ partial credit, and lets the latest answers count most', () => {
    const pbq = recordQuestion(undefined, false, NOW, 5 / 6);
    expect(pbq.last).toBeFalse();
    expect(questionScore(pbq)).toBeCloseTo(5 / 6);
    let q = recordQuestion(undefined, false, NOW);
    q = recordQuestion(q, false, NOW);
    q = recordQuestion(q, false, NOW);
    for (let i = 0; i < 3; i++) q = recordQuestion(q, true, NOW);
    expect(questionScore(q)).toBeCloseTo(0.875);
    // An older record is estimated from its counts and its last answer.
    expect(questionScore({ seen: 4, right: 1, last: true, at: NOW })).toBeCloseTo(0.625);
  });

  it('weights an objective toward its recent results', () => {
    const old = { ...recordQuestion(undefined, false, NOW - 60 * DAY) };
    const recent = recordQuestion(undefined, true, NOW);
    // Sixty days is two half-lives, so the old miss counts a quarter as much as today's right answer.
    expect(recentRate([old, recent], NOW)).toBeCloseTo(0.8);
    expect(recentRate([], NOW)).toBeNull();
    const meta: Record<string, { objective: string; domain: number }> = { a: { objective: '2.4', domain: 2 }, b: { objective: '2.4', domain: 2 }, c: { objective: '2.4', domain: 2 } };
    const scores = objectiveScores({ a: old, b: recent, c: recordQuestion(undefined, false, NOW, 0.5) }, id => meta[id], 3, NOW);
    expect(scores[0].rate).toBeCloseTo((0.25 * 0 + 1 + 0.5) / 2.25);
  });

  it('is ready for a weak-spots drill only with five multiple-choice questions to draw on', () => {
    // Each objective has one missed question and one to stand in for it, and too few answers to be judged weak.
    const pool = [1, 2, 3, 4, 5].flatMap(i => [
      { id: `m${i}`, objective: `1.${i}`, domain: 1, pbq: false }, { id: `s${i}`, objective: `1.${i}`, domain: 1, pbq: false },
    ]).concat([{ id: 'pbq', objective: '1.1', domain: 1, pbq: true }, { id: 'pbq2', objective: '1.1', domain: 1, pbq: true }]);
    const missed = (ids: string[]) => Object.fromEntries(ids.map(id => [id, recordQuestion(undefined, false, NOW)]));
    const isPbq = (q: { pbq: boolean }) => q.pbq;
    // A PBQ's stand-in is a PBQ, which does not count toward the five.
    const four = weakSpots(missed(['m1', 'm2', 'm3', 'm4', 'pbq']), pool, isPbq, NOW);
    expect(four.ready).toBeFalse();
    expect(four.ranks.get('pbq2')).toBe(1);
    expect(weakSpots(missed(['m1', 'm2', 'm3', 'm4', 'm5']), pool, isPbq, NOW).ready).toBeTrue();
  });

  it('ranks stand-ins for questions missed more than once first, then missed once, then new, then shaky', () => {
    const twice = recordQuestion(recordQuestion(undefined, false, NOW), false, NOW);
    const q = { once: recordQuestion(undefined, false, NOW), twice, shaky: recordQuestion(undefined, true, NOW),
      solid: recordQuestion(recordQuestion(undefined, true, NOW), true, NOW), fixed: recordQuestion(twice, true, NOW),
      oldRight: recordQuestion(undefined, true, NOW - 10 * DAY) };
    const pool = [
      { id: 'twice', objective: '2.4', teach: 'p#One' }, { id: 'twiceNew', objective: '2.4', teach: 'p#One' },
      { id: 'once', objective: '2.4', teach: 'p#Two' }, { id: 'oldRight', objective: '2.4', teach: 'p#Two' }, { id: 'onceNew', objective: '2.4', teach: 'p#Two' },
      ...['fresh', 'shaky', 'solid', 'fixed'].map(id => ({ id, objective: '2.4' })), { id: 'elsewhere', objective: '1.1' },
    ];
    const ranks = weakQuestionRanks(q, pool, ['2.4']);
    // The missed questions themselves are left out; the never-answered question of each part stands in.
    expect(Object.fromEntries(ranks)).toEqual({ twiceNew: 0, onceNew: 1, fresh: 2, shaky: 3, fixed: 3, oldRight: 3 });
  });

  it('takes the stand-in answered longest ago when a part has no new question, or the objective when it has none free', () => {
    const q = {
      miss: recordQuestion(undefined, false, NOW), old: recordQuestion(undefined, true, NOW - 20 * DAY), recent: recordQuestion(undefined, true, NOW - DAY),
      alone: recordQuestion(undefined, false, NOW), twin: recordQuestion(undefined, false, NOW),
    };
    const pool = [
      { id: 'miss', objective: '3.1', teach: 'p#A' }, { id: 'recent', objective: '3.1', teach: 'p#A' }, { id: 'old', objective: '3.1', teach: 'p#A' },
      // Both questions of part B are missed, so a question of the same objective stands in.
      { id: 'alone', objective: '4.2', teach: 'p#B' }, { id: 'twin', objective: '4.2', teach: 'p#B' }, { id: 'other', objective: '4.2' },
      { id: 'other2', objective: '4.2' },
    ];
    expect(Object.fromEntries(weakQuestionRanks(q, pool, []))).toEqual({ old: 1, other: 1, other2: 1 });
  });

  it('needs no stand-in once a question on the same topic is answered right after the miss', () => {
    const q = { miss: recordQuestion(undefined, false, NOW - 2 * DAY), later: recordQuestion(undefined, true, NOW) };
    const pool = [{ id: 'miss', objective: '1.2', teach: 'p#C' }, { id: 'later', objective: '1.2', teach: 'p#C' }, { id: 'unseen', objective: '1.2', teach: 'p#C' }];
    expect(weakQuestionRanks(q, pool, []).has('unseen')).toBeFalse();
    // A right answer from before the miss does not cover it.
    const early = { miss: recordQuestion(undefined, false, NOW), later: recordQuestion(undefined, true, NOW - DAY) };
    expect(Object.fromEntries(weakQuestionRanks(early, pool, []))).toEqual({ unseen: 1 });
  });

  it('counts new cards left today from the limit, the extra allowance and the cards introduced', () => {
    const review = { newPerDay: 20, day: '2026-10-28', newToday: { acr: 20, term: 5, ref: 0 }, extraToday: { acr: 10, term: 0, ref: 0 } };
    expect(newCardsLeft(review, 'acr', '2026-10-28')).toBe(10);
    expect(newCardsLeft(review, 'term', '2026-10-28')).toBe(15);
    // A new day starts from the plain limit.
    expect(newCardsLeft(review, 'acr', '2026-10-29')).toBe(20);
  });

  it('reads the extra allowance and card deletions defensively', () => {
    const saved = JSON.stringify({ review: { newPerDay: 20, day: 'x', newToday: {}, extraToday: { acr: 5, term: 'no', ref: -2 } }, removed: { 'acr:PKI': 5, bad: 'x' } });
    const d = parseProgress(saved);
    expect(d.review.extraToday).toEqual({ acr: 5, term: 0, ref: 0 });
    expect(d.removed).toEqual({ 'acr:PKI': 5 });
  });

  it('forgets a card deletion once the card is answered again after it', () => {
    const card = { at: 10 } as CardRecord;
    expect(liveRemovals({ 'acr:A': 5, 'acr:B': 20 }, { 'acr:A': card, 'acr:B': card })).toEqual({ 'acr:B': 20 });
  });
});

describe('exam scores', () => {
  it('counts only full exams and quick sets as exam scores, never drills', () => {
    expect(['full', 'quick'].every(length => isBenchmark({ length }))).toBeTrue();
    expect(['objective', 'network', 'weak'].some(length => isBenchmark({ length }))).toBeFalse();
  });
});
