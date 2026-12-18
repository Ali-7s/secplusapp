/**
 * Two promises the lessons keep about the Review cards and the words they use:
 *  1. Every card (Acronym, Key Term and Reference) is taught in some lesson, so nothing in
 *     the decks comes from nowhere.
 *  2. The first time a lesson uses an acronym, it writes the full name first, as
 *     "Full name (ACR)". After that the bare acronym is fine.
 * Both read a lesson the way the learner does: goals, then every part in order (each part's
 * key point at its end), then the self-check. Exhibits (logs, terminal files, certificate
 * fields, hunt rows), diagram labels and exam PBQs placed in a lesson are not teaching text.
 */
import { LessonBody } from '../networking.model';
import { LESSON_BODIES } from './lessons';
import { ACRONYM_EXEMPT, ACRONYM_NAMES } from './acronym-names';
import {
  ACCESS_MODELS, ATTACK_FRAMEWORKS, BACKUP_TYPES, BCDR_METRICS, CLOUD_MODELS, DATA_CLASSIFICATIONS, IR_PHASES,
  MFA_FACTORS, PORTS, RAID_LEVELS, REPLACEMENTS, RISK_FORMULAS, SITE_TYPES, WIRELESS,
} from '../../reference/reference-data';

const SKIP = new Set(['type', 'icon', 'tone', 'id', 'direction', 'kind', 'objective', 'answer', 'best', 'keep', 'lesson', 'show',
  'round', 'log', 'world', 'files', 'chain', 'cells', 'example', 'expect', 'accept', 'lab', 'group', 'when', 'to', 'from', 'query',
  'set', 'look', 'verbs', 'domain']);
const TERMINAL_TEXT = new Set(['title', 'scenario', 'stem', 'prompt', 'why', 'hint']);

function walk(v: unknown, out: string[], key: string, type: string): void {
  if (typeof v === 'string') {
    if (SKIP.has(key) || /^[/~]/.test(key)) return;
    if (type === 'spot' && key === 'text') return;
    if (type === 'termlab' && !TERMINAL_TEXT.has(key)) return;
    out.push(v);
    return;
  }
  if (Array.isArray(v)) { v.forEach(x => walk(x, out, key, type)); return; }
  if (v && typeof v === 'object') {
    for (const [k, x] of Object.entries(v)) {
      if (type === 'hunt' && (k === 'rows' || k === 'columns')) continue;
      if (type === 'sequence' && (k === 'label' || k === 'snapshots')) continue;
      walk(x, out, k, type);
    }
  }
}

/** The lesson's text in reading order. */
function readingOrder(body: LessonBody): string[] {
  const seq = [...body.goals];
  let keep: string | undefined;
  for (const b of body.blocks as unknown as Record<string, unknown>[]) {
    if (b['type'] === 'try' || b['type'] === 'pbq') continue;
    if (b['type'] === 'h') { if (keep) seq.push(keep); keep = b['keep'] as string | undefined; }
    walk(b, seq, '', b['type'] as string);
  }
  if (keep) seq.push(keep);
  walk(body.check, seq, '', 'check');
  return seq;
}

const ORDER: Record<string, string[]> = Object.fromEntries(Object.entries(LESSON_BODIES).map(([slug, body]) => [slug, readingOrder(body)]));
const ALL_TEXT = Object.values(ORDER).flat().join('\n');

/** Lowercase words with a plural s dropped, so "access points" matches "access point". */
function words(s: string): string {
  return s.toLowerCase().replace(/\*\*/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').map(w => w.replace(/s$/, '')).join(' ');
}
const ALL_WORDS = ' ' + words(ALL_TEXT) + ' ';
const WORD_SET = new Set(ALL_WORDS.split(' '));

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** An acronym as a word: plural (VLANs), version (SNMPv3, SHA-256) allowed; part of a hyphenated word (EAP-TLS) is not. */
function tokenRe(acr: string): RegExp {
  if (acr === 'SOC') return /(?<![A-Za-z0-9-])SOC(s)?(?![A-Za-z0-9]|-[A-Za-z0-9]| [12]\b)/g;
  return new RegExp(`(?<![A-Za-z0-9-])${esc(acr)}(s|v?\\d+[a-z]?|-\\d+)?(?![A-Za-z0-9]|-[A-Za-z0-9])`, 'g');
}
const MULTI = ['PCI DSS', 'USB OTG', 'CI/CD', 'TCP/IP', 'S/MIME', 'SD-WAN', 'TACACS+'];

/** Places an acronym does not count: code, an official name written out before its own acronym
 *  ("SSH File Transfer Protocol (SFTP)"), and the inside of a longer acronym (PCI in PCI DSS). */
function ignoredSpans(s: string, acr: string): [number, number][] {
  const spans: [number, number][] = [];
  for (const m of s.matchAll(/`[^`]*`/g)) spans.push([m.index!, m.index! + m[0].length]);
  for (const m of s.matchAll(/\(\**([A-Za-z0-9/+&-]+(?: [A-Z0-9]+)?)/g)) {
    const other = ACRONYM_NAMES[m[1]] ? m[1] : m[1].split(' ')[0];
    const before = s.slice(0, m.index!).replace(/[\s*]+$/, '');
    for (const name of ACRONYM_NAMES[other] ?? []) {
      if (before.toLowerCase().endsWith(name.toLowerCase())) spans.push([before.length - name.length, before.length]);
    }
  }
  for (const mw of MULTI) {
    if (mw === acr || !mw.includes(acr)) continue;
    for (const m of s.matchAll(new RegExp(esc(mw), 'g'))) spans.push([m.index!, m.index! + mw.length]);
  }
  return spans;
}

function firstUse(seq: string[], acr: string): { text: string; at: number } | undefined {
  for (const text of seq) {
    const spans = ignoredSpans(text, acr);
    for (const m of text.matchAll(tokenRe(acr))) {
      if (!spans.some(([a, b]) => m.index! >= a && m.index! < b)) return { text, at: m.index! };
    }
  }
  return undefined;
}

describe('Lessons and the cards', () => {
  let acronyms: { acronym: string; expansion: string }[] = [];
  let terms: { term: string }[] = [];
  beforeAll(async () => {
    acronyms = await (await fetch('/data/acronyms.json')).json();
    terms = await (await fetch('/data/terms.json')).json();
  });

  it('give every acronym in the deck a full name to write', () => {
    const missing = acronyms.map(a => a.acronym).filter(a => !ACRONYM_NAMES[a] && !ACRONYM_EXEMPT.has(a));
    expect(missing).withContext('add these to acronym-names.ts').toEqual([]);
  });

  it('write each acronym\'s full name the first time a lesson uses it', () => {
    const problems: string[] = [];
    for (const [slug, seq] of Object.entries(ORDER)) {
      for (const [acr, names] of Object.entries(ACRONYM_NAMES)) {
        if (ACRONYM_EXEMPT.has(acr)) continue;
        const use = firstUse(seq, acr);
        if (!use) continue;
        const before = words(use.text.slice(Math.max(0, use.at - 160), use.at));
        if (!names.some(n => before.includes(words(n)))) {
          problems.push(`${slug}: ${acr} first appears without "${names[0]} (${acr})": …${use.text.slice(Math.max(0, use.at - 50), use.at + acr.length + 30)}…`);
        }
      }
    }
    expect(problems).toEqual([]);
  });

  // The deck spells a few acronyms differently from the lessons.
  const SPELLED: Record<string, string> = { 'IPSec': 'IPsec', 'OAUTH': 'OAuth', 'SE Linux': 'SELinux' };

  it('teach every Acronym card, by its letters and by its meaning', () => {
    const missing: string[] = [];
    for (const { acronym, expansion } of acronyms) {
      const written = SPELLED[acronym] ?? acronym;
      if (!tokenRe(written).test(ALL_TEXT)) missing.push(`${acronym}: never used`);
      const names = [expansion, ...(ACRONYM_NAMES[acronym] ?? [])];
      if (!ACRONYM_EXEMPT.has(acronym) && !names.some(n => ALL_WORDS.includes(' ' + words(n) + ' '))) {
        missing.push(`${acronym}: "${expansion}" is never taught`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('teach every Key Term card', () => {
    const missing = terms.map(t => t.term).filter(t => {
      const plain = t.replace(/\s*\([^)]*\)/g, '').trim();
      return ![t, plain].some(x => ALL_WORDS.includes(' ' + words(x) + ' '));
    });
    expect(missing).toEqual([]);
  });

  it('teach every Reference card', () => {
    const missing: string[] = [];
    // a subject is taught if all the words of one of its names appear in the lessons
    const taught = (subject: string) => subject.replace(/\([^)]*\)/g, ' ').split(/\s+(?:vs|or)\s+|\s*[/+]\s*/i)
      .some(alt => { const w = words(alt).split(' ').filter(x => x.length > 1); return w.length > 0 && w.every(x => WORD_SET.has(x)); });
    for (const p of PORTS) {
      const num = p.port.split(/[/-]/)[0].replace(/\D.*$/, '');
      const name = p.protocol.split(/[/ ]/)[0].replace(/-(DATA|Alt|TLS)$/i, '').replace(/^MSSQL$/, 'Microsoft');
      const near = new RegExp(`${esc(name)}[^.]{0,80}?\\b${num}\\b|\\b${num}\\b[^.]{0,60}?${esc(name)}`, 'i');
      if (!near.test(ALL_TEXT)) missing.push(`port ${p.port} ${p.protocol}`);
    }
    for (const r of REPLACEMENTS) for (const side of [r.from, r.to]) if (!taught(side.name)) missing.push(`replacement ${side.name}`);
    const named: [string, { name?: string }[]][] = [['wireless', WIRELESS], ['backup', BACKUP_TYPES], ['cloud', CLOUD_MODELS],
      ['risk', RISK_FORMULAS], ['data', DATA_CLASSIFICATIONS], ['access', ACCESS_MODELS], ['mfa', MFA_FACTORS], ['framework', ATTACK_FRAMEWORKS]];
    for (const [table, rows] of named) for (const x of rows) if (x.name && !taught(x.name)) missing.push(`${table} ${x.name}`);
    for (const x of IR_PHASES) if (!taught(x.phase)) missing.push(`incident phase ${x.phase}`);
    for (const x of BCDR_METRICS) if (!taught(x.abbr)) missing.push(`metric ${x.abbr}`);
    for (const x of RAID_LEVELS) if (!taught(x.level)) missing.push(`RAID ${x.level}`);
    for (const x of SITE_TYPES) if (!taught(x.type)) missing.push(`site ${x.type}`);
    expect(missing).toEqual([]);
  });
});
