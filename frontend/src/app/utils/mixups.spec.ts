import { ChoiceQuestion, ExamQuestion, LogQuestion } from '../models/exam.model';
import { packReview } from './exam-review';
import { conceptIndex, countMixups, questionMixup, recentMixups } from './mixups';
import { ExamRecord, recordQuestion } from './progress';

const why = 'because this explanation is long enough';
const index = conceptIndex(['IDS', 'IPS', 'AES', 'AES-256', 'SIEM', 'EDR', 'XDR'], ['Worm', 'Virus', 'Password spraying', 'Brute force attack', 'Switch']);

const choice = (id: string, options: [string, boolean][], kind: 'single' | 'multi' = 'single'): ChoiceQuestion => ({
  id, domain: 4, objective: '4.5', kind, stem: 'Which is best?', takeaway: why,
  options: options.map(([text, correct]) => ({ text, why, ...(correct ? { correct } : {}) })),
});

const idsQuestion = choice('ids', [['A network IDS that alerts on known exploit signatures', true], ['An inline IPS that drops matching packets', false],
  ['Quarterly access reviews', false], ['Encrypt the backups with AES-256', false]]);

describe('mix-ups', () => {
  it('finds acronyms as written and key terms in any case, plural, longest name first', () => {
    expect(index.find('An inline IPS, not an ids')).toEqual(['acr:IPS']);
    expect(index.find('Worms spread on their own; password spraying tries one password')).toEqual(['term:Worm', 'term:Password spraying']);
    expect(index.find('Encrypt with AES-256')).toEqual(['acr:AES-256']);
    expect(index.find('Wormhole and EDRs')).toEqual([]);
    // An everyday word is not a concept.
    expect(index.find('Switch to a longer key')).toEqual([]);
  });

  it('pairs a wrong pick with the right answer it was picked over', () => {
    expect(questionMixup(idsQuestion, { choices: [1] }, index)).toEqual({ pairs: [{ picked: 'acr:IPS', right: 'acr:IDS' }], cards: ['acr:IDS', 'acr:IPS'] });
    expect(questionMixup(idsQuestion, { choices: [0] }, index)).toEqual({ pairs: [], cards: [] });
    expect(questionMixup(idsQuestion, undefined, index)).toEqual({ pairs: [], cards: [] });
    // A wrong pick naming nothing still brings back the card of the answer you missed.
    expect(questionMixup(idsQuestion, { choices: [2] }, index)).toEqual({ pairs: [], cards: ['acr:IDS'] });
  });

  it('in a "select two", pairs the wrong pick only with the right answer left unpicked', () => {
    const q = choice('two', [['SIEM correlation', true], ['EDR on every laptop', true], ['XDR across the estate', false], ['A worm scanner', false]], 'multi');
    expect(questionMixup(q, { choices: [0, 2] }, index).pairs).toEqual([{ picked: 'acr:XDR', right: 'acr:EDR' }]);
  });

  it('leaves out concepts named on both sides, and answers naming too many to tell', () => {
    const shared = choice('shared', [['IDS with SIEM alerts', true], ['IPS with SIEM alerts', false]]);
    expect(questionMixup(shared, { choices: [1] }, index).pairs).toEqual([{ picked: 'acr:IPS', right: 'acr:IDS' }]);
    const crowded = choice('crowded', [['IDS', true], ['IPS, SIEM, EDR and XDR together', false]]);
    expect(questionMixup(crowded, { choices: [1] }, index)).toEqual({ pairs: [], cards: [] });
  });

  it('finds the attack type mixed up in a log PBQ', () => {
    const q: LogQuestion = {
      id: 'logs', domain: 2, objective: '2.4', kind: 'logs', stem: 'Pick the lines', takeaway: why, source: 'Auth log',
      lines: [{ text: 'bad', malicious: true, why }],
      attacks: [{ text: 'Brute force attack', why }, { text: 'Password spraying', correct: true, why }],
    };
    expect(questionMixup(q, { lines: [0], choices: [0] }, index).pairs).toEqual([{ picked: 'term:Brute force attack', right: 'term:Password spraying' }]);
  });

  it('counts mix-ups across answers, most frequent first, then most recent', () => {
    const a = { picked: 'acr:IPS', right: 'acr:IDS' }, b = { picked: 'term:Virus', right: 'term:Worm' };
    expect(countMixups([{ ...b, at: 9 }, { ...a, at: 1 }, { ...a, at: 5 }])).toEqual([{ ...a, count: 2, at: 5 }, { ...b, count: 1, at: 9 }]);
  });

  it('keeps a saved exam\'s mix-up until that question is answered right', () => {
    const worm = choice('worm', [['A worm', true], ['A virus', false]]);
    const bank = new Map<string, ExamQuestion>([[idsQuestion.id, idsQuestion], [worm.id, worm]]);
    const items = [{ id: 'ids', optionOrder: [0, 1, 2, 3] }, { id: 'worm', optionOrder: [0, 1] }];
    const review = packReview(items, id => bank.get(id), { ids: { choices: [1] }, worm: { choices: [1] } }, new Set(), new Set(), {});
    const exam: ExamRecord = { at: 100, length: 'quick', mode: 'exam', scaled: 500, percent: 0, correct: 0, total: 2,
      byDomain: { 1: null, 2: null, 3: null, 4: null, 5: null }, review };
    const missed = { ids: recordQuestion(undefined, false, 100), worm: recordQuestion(undefined, false, 100) };
    expect(recentMixups([exam], missed, id => bank.get(id), index).map(m => m.right)).toEqual(['acr:IDS', 'term:Worm']);
    const fixed = { ...missed, ids: recordQuestion(missed.ids, true, 200) };
    expect(recentMixups([exam], fixed, id => bank.get(id), index).map(m => m.right)).toEqual(['term:Worm']);
  });
});
