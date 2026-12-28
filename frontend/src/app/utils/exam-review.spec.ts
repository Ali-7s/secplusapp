import { ExamQuestion } from '../models/exam.model';
import { ExamAnswer, ExamItem, buildExam, gradeQuestion } from './exam-engine';
import './cli-check';
import { MAX_SAVED_REVIEWS, openReview, packReview } from './exam-review';
import { ExamRecord, capReviews } from './progress';
import { ANSWERS_VERSION, CUT_PARTS, alignOldAnswer, alignOldParts } from './trimmed-parts';

/** An answer of every shape: some picks right, some wrong, some parts left blank. */
function answerFor(q: ExamQuestion, n: number): ExamAnswer | undefined {
  if (n % 9 === 8) return undefined;
  switch (q.kind) {
    case 'single': return { choices: [n % q.options.length] };
    case 'multi': return { choices: [0, (n % (q.options.length - 1)) + 1] };
    case 'order': return { order: q.items.map((_, i) => i).reverse() };
    case 'logs': return { lines: [0, q.lines.length - 1], choices: [n % q.attacks.length] };
    case 'match': return { picks: q.prompts.map((p, i) => (i === 1 ? '' : p.answer ?? '')) };
    case 'cli': return { picks: q.tasks.map((t, i) => (i === 1 ? '' : i === 2 ? 'ls' : t.answer)) };
    case 'investigate': return { picks: q.hosts.map((h, i) => (i === 1 ? '' : h.answer ?? '')), lines: [0] };
    case 'firewall': {
      const cells: Record<string, string>[] = [];
      q.rows.forEach((r, i) => { if (i !== 1) cells[i] = i === 2 ? { ...r.answer, [q.columns[0]]: 'Any' } : { ...r.answer }; });
      return { cells };
    }
  }
}

describe('saved exam reviews', () => {
  let pool: ExamQuestion[];
  let byId: Map<string, ExamQuestion>;
  const question = (id: string) => byId.get(id);

  beforeAll(async () => {
    pool = (await (await fetch('/data/practice-exam.json')).json()) as ExamQuestion[];
    byId = new Map(pool.map(q => [q.id, q]));
  });

  /** Every question in the bank once, in exam order with shuffled options, answered in every shape. */
  function everyQuestion() {
    const shuffled = buildExam(pool, 'full', 7);
    const orders = new Map(shuffled.map(it => [it.id, it]));
    const items: ExamItem[] = pool.map(q => orders.get(q.id) ?? buildExam([q], 'objective', 3)[0] ?? { id: q.id });
    const answers: Record<string, ExamAnswer> = {};
    pool.forEach((q, n) => { const a = answerFor(q, n); if (a) answers[q.id] = a; });
    return { items, answers };
  }

  describe('answers saved before PBQs were cut to real-exam size', () => {
    it('lists only questions in the bank, at their new size', () => {
      for (const [id, cut] of Object.entries(CUT_PARTS)) {
        const q = byId.get(id);
        expect(q).withContext(id).toBeDefined();
        const parts = q!.kind === 'firewall' ? q!.rows.length : q!.kind === 'cli' ? q!.tasks.length : -1;
        expect(parts).withContext(id).toBe(q!.kind === 'firewall' ? 6 : 5);
        expect(Math.max(...cut)).withContext(id).toBeLessThan(parts + cut.length);
      }
    });

    it('moves an old review onto the new rules, tasks and guessed parts; a new review is left alone', () => {
      const fw = byId.get('pbq3-fw-mail-gateway')!, cli = byId.get('pbq-cli-ioc')!, inv = byId.get('pbq-inv-miner')!;
      if (fw.kind !== 'firewall' || cli.kind !== 'cli' || inv.kind !== 'investigate') throw new Error('wrong kinds');
      const oldRow = (n: number) => ({ Source: `s${n}`, Destination: 'Any', Protocol: 'TCP', Port: String(n), Action: 'Allow' });
      // Eight rules answered the old way; rules 6 and 7 (indexes 5 and 6) were cut.
      const cells = [0, 1, 2, 3, 4, 5, 6, 7].map(oldRow);
      const picks = ['t0', 't1', 't2', 't3', 't4', 't5', 't6'];
      const hosts = inv.hosts.flatMap(h => (h.answer ? [h.answer] : []));
      const answers: Record<string, ExamAnswer> = { [fw.id]: { cells }, [cli.id]: { picks }, [inv.id]: { lines: [0, 2], picks: hosts } };
      const items: ExamItem[] = [{ id: fw.id }, { id: cli.id }, { id: inv.id }];
      const parts = { [fw.id]: [4, 5, 7], [cli.id]: [1, 2], [inv.id]: [0, hosts.length] };
      const packed = JSON.parse(JSON.stringify(packReview(items, question, answers, new Set(), new Set(), parts)));
      expect(packed.v).toBe(ANSWERS_VERSION);
      delete packed.v;
      const old = openReview(packed, question)!;
      expect(old.answers[fw.id].cells!.map(r => r['Port'])).toEqual(['0', '1', '2', '3', '4', '7']);
      expect(old.answers[cli.id].picks).toEqual(['t0', 't2', 't3', 't4', 't5']);
      expect(old.answers[inv.id].lines).toBeUndefined();
      expect(old.answers[inv.id].picks).toEqual(hosts);
      expect(old.guessedParts).toEqual({ [fw.id]: [4, 5], [cli.id]: [1], [inv.id]: [0] });
      // Saved since the cut: nothing moves.
      const fresh = openReview(JSON.parse(JSON.stringify(packReview(items, question, answers, new Set(), new Set(), parts))), question)!;
      expect(fresh.answers[cli.id].picks).toEqual(picks);
      expect(fresh.guessedParts[fw.id]).toEqual([4, 5, 7]);
    });

    it('leaves questions that were not cut as they were', () => {
      const q = pool.find(x => x.kind === 'firewall' && !CUT_PARTS[x.id])!;
      const a: ExamAnswer = { cells: [{ Port: '1' }, { Port: '2' }] };
      expect(alignOldAnswer(q, a)).toEqual(a);
      expect(alignOldParts(q, [0, 1, 5])).toEqual([0, 1, 5]);
    });
  });

  it('opens every kind of question with the same orders, answers and grades it was saved with', () => {
    const { items, answers } = everyQuestion();
    const saved = JSON.parse(JSON.stringify(packReview(items, question, answers, new Set(), new Set(), {})));
    const opened = openReview(saved, question)!;
    expect(opened.items.length).toBe(pool.length);
    const problems: string[] = [];
    items.forEach((item, i) => {
      const q = byId.get(item.id)!;
      const back = opened.items[i];
      if (back.id !== item.id) problems.push(`${item.id}: position moved`);
      if (q.kind !== 'firewall' && q.kind !== 'match' && JSON.stringify(back.optionOrder ?? back.itemOrder) !== JSON.stringify(item.optionOrder ?? item.itemOrder)) {
        problems.push(`${item.id}: order changed`);
      }
      const before = gradeQuestion(q, answers[q.id], item), after = gradeQuestion(q, opened.answers[q.id], back);
      if (JSON.stringify(before) !== JSON.stringify(after)) problems.push(`${item.id}: graded differently`);
    });
    expect(problems).toEqual([]);
  });

  it('keeps flags, whole guesses and guessed parts by question', () => {
    const items = buildExam(pool, 'quick', 11);
    const [a, b, c] = items.map(it => it.id);
    const saved = packReview(items, question, {}, new Set([a]), new Set([b]), { [c]: [0, 2] });
    const opened = openReview(JSON.parse(JSON.stringify(saved)), question)!;
    expect([...opened.flagged]).toEqual([a]);
    expect([...opened.guessed]).toEqual([b]);
    expect(opened.guessedParts).toEqual({ [c]: [0, 2] });
  });

  it('fits a fully answered full exam in a few kilobytes', () => {
    const items = buildExam(pool, 'full', 5);
    const answers: Record<string, ExamAnswer> = {};
    items.forEach((it, n) => { const a = answerFor(byId.get(it.id)!, n); if (a) answers[it.id] = a; });
    const size = JSON.stringify(packReview(items, question, answers, new Set(), new Set(), {})).length;
    expect(size).toBeLessThan(6000);
  });

  it('leaves out questions no longer in the bank, and treats a damaged save as unanswered instead of breaking', () => {
    const q = pool.find(x => x.kind === 'single')!;
    const opened = openReview({ q: ['gone-question', q.id], o: ['', 'zz'], a: [0, { not: 'an answer' }] }, question)!;
    expect(opened.items.map(it => it.id)).toEqual([q.id]);
    expect(opened.items[0].optionOrder).toEqual(q.kind === 'single' ? q.options.map((_, i) => i) : []);
    expect(opened.answers[q.id]).toBeUndefined();
    expect(openReview(null, question)).toBeNull();
    expect(openReview({ q: ['gone-question'] }, question)).toBeNull();
  });

  it('keeps answers on the newest attempts only, and never drops an attempt or its score', () => {
    const exam = (at: number, review: boolean): ExamRecord => ({ at, length: 'quick', mode: 'exam', scaled: 700, percent: 70, correct: 7, total: 10,
      byDomain: { 1: null, 2: null, 3: null, 4: null, 5: null }, ...(review ? { review: { q: [], o: [], a: [] } } : {}) });
    const exams = [exam(1, false), ...Array.from({ length: MAX_SAVED_REVIEWS + 3 }, (_, i) => exam(10 + i, true))];
    const capped = capReviews(exams);
    expect(capped.length).toBe(exams.length);
    expect(capped.map(e => e.scaled)).toEqual(exams.map(e => e.scaled));
    expect(capped.filter(e => e.review).map(e => e.at)).toEqual(exams.slice(-MAX_SAVED_REVIEWS).map(e => e.at));
  });
});
