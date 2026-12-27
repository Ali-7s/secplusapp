/**
 * Teach before use: nothing a lesson asks you to do may need a word no lesson has taught yet.
 *
 * Reads the course in study order (Networking Basics, then the Security+ modules), the way the
 * cards spec reads one lesson: goals, then every part (its key point at its end), then the
 * self-check. Teaching blocks (text, tables, lists, callouts, diagrams, hardening checklists) add to
 * what has been taught. Everything else is an activity (labs, PBQs, exercises, decisions, the
 * exam-level PBQs a lesson offers, the self-check), and each is checked against what came before it.
 *
 * An acronym passes if a lesson taught it earlier, or if the activity writes its full name just
 * before it ("Universal Serial Bus (USB) stick"). A Key Term passes if it, or a wording the lessons
 * use for it, was taught earlier, or if it explains itself where it is used.
 *
 * When this fails, teach the word in a part before the activity, write its full name or a short
 * explanation in the activity, or (for an exam-level PBQ) give the question `practice: '<lesson>'`
 * so a later lesson offers it.
 */
import { LessonBody } from '../networking.model';
import { LESSON_META } from './lesson-index';
import { LESSON_BODIES } from './lessons';
import { ACRONYM_EXEMPT, ACRONYM_NAMES } from './acronym-names';
import { PICKLABS } from '../blocks/picklabs';
import { LABS } from '../blocks/labs';
import { DNS_ROUND } from '../blocks/dns-lab';
import { CSRF_GUARDS, CSRF_MISSIONS, PAYLOADS, SSRF_GUARDS, SSRF_MISSIONS } from '../blocks/forgery';
import * as awareness from '../blocks/awareness';
import * as birthday from '../blocks/birthday';
import * as changes from '../blocks/changes';
import * as cloud from '../blocks/cloud';
import * as contract from '../blocks/contract';
import * as cvss from '../blocks/cvss';
import * as dataprot from '../blocks/dataprot';
import * as ddos from '../blocks/ddos';
import * as disposal from '../blocks/disposal';
import * as drtest from '../blocks/drtest';
import * as onpath from '../blocks/onpath';
import * as outbreak from '../blocks/outbreak';
import * as overflow from '../blocks/overflow';
import * as privesc from '../blocks/privesc';
import * as race from '../blocks/race';
import * as recon from '../blocks/recon';
import * as register from '../blocks/register';
import * as replay from '../blocks/replay';
import * as site from '../blocks/site';
import * as soar from '../blocks/soar';
import * as survey from '../blocks/survey';
import * as traversal from '../blocks/traversal';
import * as tuning from '../blocks/tuning';
import * as netlab from '../blocks/network-lab/scenarios';
import * as capture from '../blocks/capture/captures';

/** Blocks that teach. Every other block type is something the learner does. */
const TEACHING = new Set(['h', 'p', 'list', 'callout', 'table', 'flow', 'ports', 'nested', 'sequence', 'layers', 'cidr', 'bytes',
  'logs', 'harden', 'cta', 'try']);

/** The data a lab block draws its text from, beyond the block itself. */
const LAB_DATA: Record<string, unknown> = {
  awareness, birthday, changes, cloud, contract, cvss, dataprot, ddos, disposal, drtest, onpath, outbreak, overflow, privesc,
  race, recon, register, replay, site, soar, survey, traversal, tuning, netlab, capture,
  csrf: [PAYLOADS, CSRF_GUARDS, CSRF_MISSIONS], ssrf: [SSRF_GUARDS, SSRF_MISSIONS],
};
function labData(b: Record<string, unknown>): unknown {
  if (b['type'] === 'picklab') return PICKLABS[b['lab'] as keyof typeof PICKLABS];
  if (b['type'] === 'mlab') return b['round'] === 'dns' ? DNS_ROUND : LABS[b['round'] as keyof typeof LABS];
  return LAB_DATA[b['type'] as string];
}

/** Keys that hold no words a learner reads as text: ids, tags and code. */
const SKIP = new Set(['type', 'id', 'icon', 'tone', 'kind', 'objective', 'domain', 'lesson', 'practice', 'teach', 'code']);
function walk(v: unknown, out: string[], key = ''): string[] {
  if (typeof v === 'string') { if (!SKIP.has(key)) out.push(v); }
  else if (Array.isArray(v)) v.forEach(x => walk(x, out, key));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, out, k);
  return out;
}

/** Lowercase words with a plural s dropped, so "access points" matches "access point". */
function words(s: string): string {
  return ' ' + s.toLowerCase().replace(/\*\*/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').map(w => w.replace(/s$/, '')).join(' ') + ' ';
}
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** An acronym as a word: plural (VLANs), version (SNMPv3, SHA-256) allowed; part of a hyphenated word (EAP-TLS) is not. */
function tokenRe(acr: string): RegExp {
  if (acr === 'SOC') return /(?<![A-Za-z0-9-])SOC(s)?(?![A-Za-z0-9]|-[A-Za-z0-9]| [12]\b)/g;
  return new RegExp(`(?<![A-Za-z0-9-])${esc(acr)}(s|v?\\d+[a-z]?|-\\d+)?(?![A-Za-z0-9]|-[A-Za-z0-9])`, 'g');
}

/** Other wordings the lessons teach a Key Term by. */
const TAUGHT_AS: Record<string, string[]> = {
  'Network port': ['port'],
  'Load balancing': ['load balancer'],
  'Proxy server': ['proxy'],
  'Network tap': ['test access point'],
  'Web filter': ['web filtering'],
  'Port mirroring': ['mirror port'],
  'Baseline configuration': ['baseline'],
  'Brute force attack': ['brute force'],
  'Directive control': ['directive'],
  'Application allow list': ['application allow listing'],
  'Wildcard certificate': ['wildcard'],
  'Watering hole attack': ['watering hole'],
  'Supply chain attack': ['supply chain'],
  'Air-gapped network': ['air gap', 'air gapped'],
  'Data in transit': ['in transit'],
  'Data in use': ['in use'],
  'Data classification': ['classification'],
  'Warm site': ['warm'],
  'Risk avoidance': ['avoid'],
};
/** Key Terms whose own words say what they are, or that the activity explains where it uses them. */
const SELF_EXPLAINED = new Set([
  'Backup', 'Need to know', 'Packet filtering', 'Security policy', 'Security awareness training', 'Card skimming', 'External audit',
  'Smart card', 'Code signing', 'Self-assessment', 'Right to be forgotten', 'Shadow IT',
]);


describe('Teach before use', () => {
  let terms: { term: string }[] = [];
  let pool: Record<string, unknown>[] = [];
  beforeAll(async () => {
    terms = await (await fetch('/data/terms.json')).json();
    pool = await (await fetch('/data/practice-exam.json')).json();
  });

  it('teaches every acronym and Key Term before an activity needs it', () => {
    const acronyms = Object.keys(ACRONYM_NAMES).filter(a => !ACRONYM_EXEMPT.has(a) && a !== 'NetFlow');
    const acrRe = new Map(acronyms.map(a => [a, tokenRe(a)]));
    const phrases = terms.map(t => ({ term: t.term, forms: [t.term.replace(/\s*\([^)]*\)/g, '').trim(), ...(TAUGHT_AS[t.term] ?? [])].map(words) }));
    const taughtAcr = new Set<string>();
    const taughtTerm = new Set<string>();
    const learn = (texts: string[]) => {
      const all = texts.join('\n');
      for (const a of acronyms) if (!taughtAcr.has(a) && all.includes(a) && new RegExp(acrRe.get(a)!.source).test(all)) taughtAcr.add(a);
      const w = words(all);
      for (const p of phrases) if (!taughtTerm.has(p.term) && p.forms.some(f => w.includes(f))) taughtTerm.add(p.term);
    };
    /** "Universal Serial Bus (USB)": the full name written just before the acronym. */
    const named = (text: string, at: number, acr: string) => {
      const before = words(text.slice(Math.max(0, at - 160), at));
      return (ACRONYM_NAMES[acr] ?? []).some(n => before.includes(words(n).trimEnd()));
    };
    /** SHA-256 counts as taught once SHA is. */
    const known = (acr: string) => taughtAcr.has(acr) || (/-\d+$/.test(acr) && taughtAcr.has(acr.replace(/-\d+$/, '')));

    const problems: string[] = [];
    const check = (slug: string, where: string, texts: string[]) => {
      for (const a of acronyms) {
        if (known(a)) continue;
        for (const t of texts) {
          if (!t.includes(a)) continue;
          const miss = [...t.matchAll(acrRe.get(a)!)].find(m => !named(t, m.index!, a));
          if (miss) { problems.push(`${slug} · ${where}: ${a} before it is taught: …${t.slice(Math.max(0, miss.index! - 40), miss.index! + a.length + 30)}…`); break; }
        }
      }
      const w = words(texts.join('\n'));
      for (const p of phrases) {
        if (taughtTerm.has(p.term) || SELF_EXPLAINED.has(p.term)) continue;
        if (w.includes(p.forms[0])) problems.push(`${slug} · ${where}: "${p.term}" before it is taught`);
      }
    };

    for (const meta of LESSON_META) {
      const body: LessonBody = LESSON_BODIES[meta.slug];
      learn(body.goals);
      let part = '(start)';
      let keep: string | undefined;
      for (const block of body.blocks as unknown as Record<string, unknown>[]) {
        const type = block['type'] as string;
        if (type === 'h') {
          if (keep) learn([keep]);
          keep = block['keep'] as string | undefined;
          part = block['text'] as string;
          learn([part]);
        } else if (TEACHING.has(type)) {
          learn(walk(block, []));
        } else if (type === 'pbqs') {
          for (const q of pool) {
            if (q['kind'] === 'logs' || (q['practice'] ?? q['lesson']) !== block['lesson']) continue;
            check(meta.slug, `${part}, exam-level PBQ ${q['id']}`, walk(q, []));
          }
        } else {
          check(meta.slug, `${part}, ${type} ${(block['title'] ?? block['lab'] ?? '') as string}`.trim(), walk([block, labData(block)], []));
        }
      }
      if (keep) learn([keep]);
      check(meta.slug, 'self-check', walk(body.check, []));
    }
    expect(problems).toEqual([]);
  });
});
