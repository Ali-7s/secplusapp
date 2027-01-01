/**
 * Writes public/data/today.json: the little the Today page needs from the question bank and the two glossaries, so the
 * home page does not wait for all three. Run `npm run today-index` after changing any of them; today-index.spec.ts
 * fails until you do. Each question is [id, objective, index into parts], with a 1 at the end for a PBQ.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const data = new URL('../public/data/', import.meta.url);
const read = name => JSON.parse(readFileSync(new URL(name, data), 'utf8'));

const pool = read('practice-exam.json');
const parts = [...new Set(pool.map(q => q.teach))];
const at = new Map(parts.map((p, i) => [p, i]));
const choice = new Set(['single', 'multi']);

writeFileSync(new URL('today.json', data), JSON.stringify({
  acronyms: read('acronyms.json').map(a => a.acronym),
  terms: read('terms.json').map(t => t.term),
  parts,
  questions: pool.map(q => [q.id, q.objective, at.get(q.teach), ...(choice.has(q.kind) ? [] : [1])]),
}));
