/**
 * Points a missed exam question, a weak objective or a mixed-up card at the lesson part that teaches it.
 *
 * A question is matched on the topics of its objective's official outline. Topics named in a right answer count
 * most, then those in the scenario, stem or takeaway, and topics only a wrong option names count a little. A part
 * scores for each topic it covers, more if its title names a right answer, plus the rare words it shares with the question.
 * Parts tagged with the question's objective are the candidates, along with the lesson the question is tagged with.
 * Lives in the lessons chunk, so pages load it on demand.
 */
import { ExamQuestion } from '../../../models/exam.model';
import { OBJECTIVE_OUTLINES } from '../../../content/objectives';
import { ObjectiveTopic, abbreviations, buildObjectives, collectText, mentions, normalize, topicNames } from '../../../utils/coverage';
import { PICKLABS } from '../blocks/picklabs';
import { CardRef } from '../networking.model';
import { LESSON_META, RETIRED_TOPICS, lessonLabel, lessonsForCard } from './lesson-index';
import { LESSON_BODIES } from './lessons';
import { isHandsOn, lessonParts } from './parts';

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

interface PartInfo extends TeachLink {
  /** Normalized title and text (see normalize). */
  title: string;
  text: string;
  words: Set<string>;
  /** The lesson's place in LESSON_META. */
  order: number;
}

/** Words too common in lessons and questions to say what either is about. */
const COMMON = new Set(('which what when where while with without that this these those there their them they then than from into onto '
  + 'have been each every both more most best only also does should would could will must such other same some your about after before '
  + 'over under because just like make need using used uses following first next company team user users system systems data new one two').split(' '));

/** The distinct words of normalized text worth comparing. */
function keywords(text: string): Set<string> {
  return new Set(text.split(' ').filter(w => w.length > 3 && !COMMON.has(w) && !/^\d+$/.test(w)));
}

let partsCache: PartInfo[] | null = null;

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
        title: normalize(part.title), text, words: keywords(text),
      });
    });
  });
  return (partsCache = out);
}

let idfCache: Map<string, number> | null = null;

/** How rare each word is across all lesson parts: a shared rare word says more than a shared common one. */
function idf(): Map<string, number> {
  if (idfCache) return idfCache;
  const parts = allParts();
  const df = new Map<string, number>();
  for (const p of parts) for (const w of p.words) df.set(w, (df.get(w) ?? 0) + 1);
  return (idfCache = new Map([...df].map(([w, n]) => [w, Math.log(parts.length / n)])));
}

let topicsCache: Map<string, string[][]> | null = null;

/** For each objective, its outline's leaf topics, each as the normalized names it could go by. */
function objectiveTopics(): Map<string, string[][]> {
  if (topicsCache) return topicsCache;
  const out = new Map<string, string[][]>();
  for (const o of buildObjectives(OBJECTIVE_OUTLINES)) {
    const leaves: string[][] = [];
    const walk = (topics: ObjectiveTopic[], parent?: string) => {
      for (const t of topics) {
        if (t.sub?.length) { walk(t.sub, t.name); continue; }
        const names = new Set([...topicNames(t.name, parent), ...abbreviations(t.name).map(normalize), ...(t.see ?? []).map(normalize)]);
        // "Salting" is taught as "a salt", "Sandboxing" as "a sandbox".
        for (const n of [...names]) if (/\w{3}ing\b/.test(n)) names.add(n.replace(/(\w{3,})ing\b/g, '$1'));
        leaves.push([...names].filter(n => n.length > 1));
      }
    };
    walk(o.topics);
    out.set(o.id, leaves);
  }
  return (topicsCache = out);
}

/** The right answers: what the question is really about. */
function answerText(q: ExamQuestion): string {
  if (q.kind === 'single' || q.kind === 'multi') return q.options.filter(o => o.correct).map(o => o.text).join(' ');
  if (q.kind === 'logs') return q.attacks.filter(o => o.correct).map(o => o.text).join(' ');
  if (q.kind === 'match') return q.prompts.map(p => p.answer).join(' ');
  if (q.kind === 'order') return q.items.map(i => i.text).join(' ');
  if (q.kind === 'cli') return q.tasks.map(t => t.prompt).join(' ');
  if (q.kind === 'investigate') return [...q.hosts.flatMap(h => (h.answer ? [h.answer, h.role ?? ''] : [])), ...(q.flows?.lines ?? []).filter(l => l.malicious).map(l => l.why)].join(' ');
  return '';
}

/** The scenario, stem, takeaway and why the right answers are right. */
function contextText(q: ExamQuestion): string {
  const out = [q.scenario ?? '', q.stem, q.takeaway];
  if (q.kind === 'single' || q.kind === 'multi') out.push(...q.options.filter(o => o.correct).map(o => o.why));
  return out.join(' ');
}

const toLink = (p: PartInfo): TeachLink => ({
  slug: p.slug, part: p.part, label: p.label, lessonTitle: p.lessonTitle, partTitle: p.partTitle, objective: p.objective, handsOn: p.handsOn,
});

/** The lesson part that best teaches a question, or null if no lesson covers its objective. */
export function teachQuestion(q: ExamQuestion): TeachLink | null {
  // A question tagged with a retired topic belongs to the modules that now hold that topic's parts.
  const tagged = new Set(q.lesson ? RETIRED_TOPICS[q.lesson] ?? [q.lesson] : []);
  const parts = allParts().filter(p => p.objective === q.objective || tagged.has(p.slug));
  if (!parts.length) return null;
  const answer = normalize(answerText(q));
  const context = normalize(contextText(q));
  const all = normalize(collectText(q));
  const weight = (names: string[]) =>
    names.some(n => mentions(answer, n)) ? 3 : names.some(n => mentions(context, n)) ? 2 : names.some(n => mentions(all, n)) ? 0.5 : 0;
  const topics = (objectiveTopics().get(q.objective) ?? []).map(names => ({ names, w: weight(names) })).filter(t => t.w > 0);
  const main = Math.max(2, ...topics.map(t => t.w));
  const rare = idf();
  const asked = [...keywords(`${answer} ${context}`)];
  const total = asked.reduce((n, w) => n + (rare.get(w) ?? 0), 0) || 1;
  const scored = parts.map(p => {
    // A part named after the question's main topic (a right answer when one names a topic) is the one to study.
    const onTopic = topics.reduce((n, t) => n + (t.names.some(name => mentions(p.text, name)) ? t.w : 0)
      + (t.w === main && t.names.some(name => mentions(p.title, name)) ? t.w : 0), 0);
    const shared = asked.reduce((n, w) => n + (p.words.has(w) ? rare.get(w) ?? 0 : 0), 0) / total;
    const related = onTopic > 0 || shared > 0.25;
    const score = onTopic + 8 * shared + (related && tagged.has(p.slug) ? 1.5 : 0)
      + (p.objective === q.objective ? 0.5 : 0) + (p.handsOn ? 0.25 : 0);
    return { p, score };
  });
  scored.sort((a, b) => b.score - a.score || a.p.order - b.p.order || a.p.part - b.p.part);
  return toLink(scored[0].p);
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

/** The first hands-on part tagged with an objective (or its first part), for an objective with no missed questions to go on. */
export function teachObjective(objective: string): TeachLink | null {
  const parts = allParts().filter(p => p.objective === objective);
  const p = parts.find(x => x.handsOn) ?? parts[0];
  return p ? toLink(p) : null;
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
