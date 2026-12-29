/**
 * Points a missed exam question, a weak objective or a mixed-up card at the lesson part that teaches it.
 *
 * Every bank question names its part in `teach` ("slug#Part title"), chosen by hand so the part really teaches what
 * the question tests. teach.spec.ts checks each one resolves to a part that explains in writing, not only an
 * exercise. Generated drill questions are linked by family and fact below. The same links build the Exam Review
 * module. Lives in the lessons chunk, so pages load it on demand.
 */
import { ExamQuestion } from '../../../models/exam.model';
import { collectText, normalize } from '../../../utils/coverage';
import { parseGeneratedId } from '../../../utils/drill-cards';
import { OUTSIDE_MISSES, OutsideMiss } from '../../../content/outside-misses';
import { ReviewPlan } from '../../../utils/review-module';
import { PICKLABS } from '../blocks/picklabs';
import { CardRef } from '../networking.model';
import { LESSON_META, lessonLabel, lessonsForCard } from './lesson-index';
import { LESSON_BODIES } from './lessons';
import { LessonPart, isHandsOn, lessonParts } from './parts';

export interface TeachLink {
  slug: string;
  /** Index for `?part=`; 0 is the lesson's introduction. */
  part: number;
  /** "Module 17" or "Lesson 8". */
  label: string;
  lessonTitle: string;
  partTitle: string;
  objective: string | null;
  handsOn: boolean;
}

/** The blocks that explain in writing. Everything else (labs, drills, practice questions, links) is something to do. */
const TEACHING_BLOCKS = new Set(['p', 'table', 'list', 'logs', 'callout', 'flow', 'sequence', 'nested']);

/** A part with fewer words of explanation than this is an exercise, and does not count as teaching an idea. */
export const MIN_TEACHING_WORDS = 80;

/** Words of written explanation in a part, leaving out its exercises. */
export function teachingWords(part: LessonPart): number {
  return collectText(part.blocks.filter(b => TEACHING_BLOCKS.has(b.type))).split(/\s+/).filter(Boolean).length;
}

interface PartInfo extends TeachLink {
  /** Normalized title and text (see normalize). */
  title: string;
  text: string;
  /** The lesson's place in LESSON_META. */
  order: number;
  source: LessonPart;
}

/**
 * Where the generated drills are taught, by "family:fact", falling back to the family. Log patterns are read in
 * the Networking lesson on security logs unless another part takes that pattern apart.
 */
export const DRILL_TEACH: Record<string, string> = {
  logs: 'security-devices#Reading security logs: what attacks look like',
  'logs:dga': 'investigation-data#What each log looks like',
  'logs:arp': 'helpers#ARP: finding the MAC address',
  'logs:macflood': 'devices#How to secure it: switches and routers',
  'logs:dhcp': 'helpers#DHCP: getting an address',
  'logs:ransom': 'malicious-activity#Malware',
  'logs:sqli': 'malicious-activity#Application attacks',
  risk: 'risk-management#Putting a price on risk: SLE, ARO and ALE',
  'risk:rpo': 'risk-management#Business impact: RTO, RPO, MTBF and MTTR',
  'risk:rto': 'risk-management#Business impact: RTO, RPO, MTBF and MTTR',
  'risk:mttr': 'risk-management#Business impact: RTO, RPO, MTBF and MTTR',
  'risk:mtbf': 'risk-management#Business impact: RTO, RPO, MTBF and MTTR',
  'risk:matrix': 'risk-management#Qualitative and quantitative analysis',
  cvss: 'vulnerability-management#CVSS: scoring how bad a flaw is',
  subnet: 'addresses#Carving a network into subnets',
};

let partsCache: PartInfo[] | null = null;
let byRef: Map<string, PartInfo> | null = null;

/** Every lesson part after the introduction, in teaching order, with its normalized text. */
function allParts(): PartInfo[] {
  if (partsCache) return partsCache;
  const out: PartInfo[] = [];
  LESSON_META.forEach((meta, order) => {
    const body = LESSON_BODIES[meta.slug];
    if (!body) return;
    lessonParts(body).forEach((part, index) => {
      if (part.intro) return;
      // A choose-and-run lab keeps its words in picklabs.ts, so they are added here.
      const text = normalize([part.title, part.keep ?? '', collectText(part.blocks),
        ...part.blocks.map(b => (b.type === 'picklab' ? collectText(PICKLABS[b.lab]) : ''))].join(' '));
      out.push({
        slug: meta.slug, part: index, label: lessonLabel(meta), lessonTitle: meta.title, partTitle: part.title,
        objective: part.objective ?? null, handsOn: isHandsOn(part), order,
        title: normalize(part.title), text, source: part,
      });
    });
  });
  byRef = new Map(out.map(p => [`${p.slug}#${p.partTitle}`, p]));
  return (partsCache = out);
}

const toLink = (p: PartInfo): TeachLink => ({
  slug: p.slug, part: p.part, label: p.label, lessonTitle: p.lessonTitle, partTitle: p.partTitle, objective: p.objective, handsOn: p.handsOn,
});

function partFor(ref: string): PartInfo | undefined {
  allParts();
  return byRef!.get(ref);
}

/** Resolves "slug#Part title" to its part, or null when no lesson has that part. */
export function teachRef(ref: string): TeachLink | null {
  const p = partFor(ref);
  return p ? toLink(p) : null;
}

/** The part a question names, or for a generated drill question the part its fact is taught in. */
export function teachRefOf(q: Pick<ExamQuestion, 'id' | 'teach'>): string | null {
  if (q.teach) return q.teach;
  const g = parseGeneratedId(q.id);
  return g ? DRILL_TEACH[`${g.family}:${g.fact}`] ?? DRILL_TEACH[g.family] ?? null : null;
}

/** The lesson part that teaches a question. Every bank question and drill fact has one (teach.spec.ts). */
export function teachQuestion(q: ExamQuestion): TeachLink | null {
  const ref = teachRefOf(q);
  return ref ? teachRef(ref) : null;
}

/** Lesson parts for a set of missed questions, most-missed first, with the questions each one teaches. */
export function teachMissed(questions: ExamQuestion[]): { link: TeachLink; questions: string[] }[] {
  const groups = new Map<string, { link: TeachLink; questions: string[]; order: number }>();
  for (const q of questions) {
    const link = teachQuestion(q);
    if (!link) continue;
    const key = `${link.slug}#${link.part}`;
    const g = groups.get(key) ?? { link, questions: [], order: allParts().findIndex(p => p.slug === link.slug && p.part === link.part) };
    g.questions.push(q.id);
    groups.set(key, g);
  }
  return [...groups.values()].sort((a, b) => b.questions.length - a.questions.length || a.order - b.order)
    .map(({ link, questions: ids }) => ({ link, questions: ids }));
}

/**
 * The first part tagged with an objective that explains it in writing, for a weak objective with no missed questions
 * to go on. With none long enough, the one with the most explanation.
 */
export function teachObjective(objective: string): TeachLink | null {
  const parts = allParts().filter(p => p.objective === objective);
  const p = parts.find(x => teachingWords(x.source) >= MIN_TEACHING_WORDS)
    ?? [...parts].sort((a, b) => teachingWords(b.source) - teachingWords(a.source))[0];
  return p ? toLink(p) : null;
}

/** One part of the Exam Review module: the lesson part itself, where it comes from, and what it covers. */
export interface ReviewPart {
  part: LessonPart;
  from: TeachLink;
  /** Questions it teaches from the exam here. */
  questions: number;
  /** What it teaches that was missed in practice exams elsewhere (OUTSIDE_MISSES), one idea per question. */
  outside: string[];
}

/**
 * The Exam Review module's parts, in teaching order: those for an exam here (none without a plan) and those for
 * questions missed elsewhere, a part both name shown once. Parts a newer version of the site renamed or removed are
 * left out.
 */
export function examReviewParts(plan: ReviewPlan | null, outside: OutsideMiss[] = OUTSIDE_MISSES): ReviewPart[] {
  const byPart = new Map<string, { p: PartInfo; questions: number; outside: string[] }>();
  const entry = (ref: string) => {
    const p = partFor(ref);
    if (!p) return undefined;
    const e = byPart.get(ref) ?? { p, questions: 0, outside: [] };
    byPart.set(ref, e);
    return e;
  };
  for (const [ref, questions] of plan?.parts ?? []) { const e = entry(ref); if (e) e.questions += questions; }
  for (const miss of outside) for (const [ref, idea] of miss) entry(ref)?.outside.push(idea);
  return [...byPart.values()]
    .sort((a, b) => a.p.order - b.p.order || a.p.part - b.p.part)
    .map(({ p, questions, outside: ideas }) => ({ part: p.source, from: toLink(p), questions, outside: ideas }));
}

/**
 * The part that says most about a glossary card, among the lessons that list it: a part named after it first,
 * then the one that mentions it most, its main lesson winning ties. When only a word list names it, the link opens
 * that lesson's introduction, where the list is.
 */
export function teachCard(card: CardRef): TeachLink | null {
  const lessons = lessonsForCard(card.kind, card.name);
  if (!lessons.length) return null;
  const name = normalize(card.name.replace(/\([^)]*\)/g, ' '));
  const count = (text: string) => ` ${text} `.split(` ${name} `).length - 1;
  const hits = allParts()
    .filter(p => lessons.some(l => l.slug === p.slug))
    .map(p => ({ p, score: 3 * Math.min(count(p.title), 1) + Math.min(count(p.text), 6) + (p.slug === lessons[0].slug ? 0.5 : 0) }))
    .filter(h => h.score >= 1);
  hits.sort((a, b) => b.score - a.score || a.p.order - b.p.order || a.p.part - b.p.part);
  if (hits.length) return toLink(hits[0].p);
  const meta = lessons[0];
  return { slug: meta.slug, part: 0, label: lessonLabel(meta), lessonTitle: meta.title, partTitle: 'Before you start', objective: null, handsOn: false };
}
