/** Every Acronym and Key Terms card links to a lesson part that explains it (card-parts.ts). */
import { collectText } from '../../../utils/coverage';
import { PICKLABS } from '../blocks/picklabs';
import { CardRef } from '../networking.model';
import { ACRONYM_NAMES } from './acronym-names';
import { PICKED, SPELLED, acronymRe, cardPart, plainWords } from './card-parts';
import { LESSON_BODIES } from './lessons';
import { lessonParts } from './parts';
import { teachCard } from './teach';

describe('the lesson part each card links to', () => {
  let cards: CardRef[] = [];
  beforeAll(async () => {
    const load = async (name: string) => (await fetch(`/data/${name}.json`)).json();
    cards = [
      ...(await load('acronyms') as { acronym: string }[]).map(a => ({ kind: 'acr' as const, name: a.acronym })),
      ...(await load('terms') as { term: string }[]).map(t => ({ kind: 'term' as const, name: t.term })),
    ];
  });
  const key = (c: CardRef) => `${c.kind}:${c.name}`;

  it('is a part of its own, never a lesson\'s introduction', () => {
    const bad = cards.filter(c => !cardPart(c)?.part || !teachCard(c)).map(key);
    expect(bad).withContext('explain these in a lesson part, or pick one in PICKED').toEqual([]);
  });

  it('says what the card is about', () => {
    const silent = cards.filter(c => {
      const at = cardPart(c)!;
      const part = lessonParts(LESSON_BODIES[at.slug])[at.part];
      const text = [part.title, part.keep ?? '', collectText(part.blocks), ...part.blocks.map(b => (b.type === 'picklab' ? collectText(PICKLABS[b.lab]) : ''))].join(' ');
      if (c.kind === 'acr' && acronymRe(SPELLED[c.name] ?? c.name).test(text)) return false;
      const words = ` ${plainWords(text)} `;
      const names = c.kind === 'acr' ? ACRONYM_NAMES[c.name] ?? [] : [c.name.replace(/\s*\([^)]*\)/g, '')];
      if (names.some(n => words.includes(` ${plainWords(n)} `))) return false;
      // A hand-picked part may word it differently ("Cold" for Cold site), but must share a word of the name.
      return !(PICKED[key(c)] && names.some(n => plainWords(n).split(' ').some(w => w.length > 2 && words.includes(` ${w}`))));
    }).map(key);
    expect(silent).toEqual([]);
  });

  it('has no hand-picked entry for a missing card or part', () => {
    const known = new Set(cards.map(key));
    const refs = new Set(Object.entries(LESSON_BODIES).flatMap(([slug, body]) => lessonParts(body).slice(1).map(p => `${slug}#${p.title}`)));
    expect(Object.keys(PICKED).filter(k => !known.has(k))).toEqual([]);
    expect(Object.values(PICKED).filter(r => !refs.has(r))).toEqual([]);
  });

  it('finds the part a reader would expect', () => {
    const at = (kind: CardRef['kind'], name: string) => { const l = teachCard({ kind, name }); return l && `${l.label}: ${l.partTitle}`; };
    expect(at('acr', 'CBC')).toBe('Module 4: Symmetric and asymmetric encryption');
    expect(at('acr', 'DMZ')).toBe('Lesson 8: Where firewalls sit: zones and the screened subnet');
    expect(at('acr', 'PII')).toBe('Module 12: Data types');
    expect(at('acr', 'MPLS')).toBe('Lesson 5: Links between sites: the WAN');
    expect(at('term', 'Router')).toBe('Lesson 5: What a router does');
    expect(at('term', 'Cold site')).toBe('Module 13: Sites and diversity');
    expect(teachCard({ kind: 'term', name: 'No such card here' })).toBeNull();
  });
});
