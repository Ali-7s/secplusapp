import { Component, DestroyRef, ElementRef, QueryList, ViewChild, ViewChildren, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { ProgressService, cardKey } from '../../services/progress.service';
import { PORTS, STATUS_LABEL } from '../reference/reference-data';
import { LessonWork } from '../networking/lesson-work.service';
import { PbqPracticeComponent } from '../networking/blocks/pbq-practice.component';
import { ExamAnswer, gradeQuestion, isStarted } from '../../utils/exam-engine';
import { MIXED, PortScenario, SCENARIOS, portOutcomes, portsRight, trainerEntry } from './firewall-scenarios';
import { FACTS, GeneratedRef, RuleMemory, buildTable, newTable } from './firewall-generator';
import { OldRuleHistory, RuleCounts, comesBack, factsIn, loadMemory, memoryFromHistory, memoryKey, newRulesLeft, rateTable, ruleCounts } from './firewall-memory';
import { SrsCard, StudyPrefs, formatDelay } from '../../utils/srs';
import { PORTS_TRAINER_SLUG, studyPrefs } from '../../utils/progress';
import { creditReviewCard, creditRules, factsOfEntry, reviewCardOf, tableCredits } from './port-links';
import {
  CardLookup, adoptOldLevels, drillAnswer, isDrillDue, isNew, lastAnswered, nextDrillDue, otherSetSince, portLevel, portState, portWaits,
  setsPracticed, trainerCards, urgency,
} from './port-memory';
import { Unlocked, unlockedAfter } from './firewall-locks';
import { LOCK_AFTER, SetPractices, afterAnswer, afterRound, afterSetRound, isRested, lockedSets } from './set-breaks';
import {
  Asked, CORE_PORTS, GROUPS, MAX_LEVEL, PORT_HOOKS, PortGroup, PortQuestion, QRef, ROUND, TRANSPORT_PARTS, buildQuestion, entryOf, isCore, isTransportCard, partOf, pickRound,
  shortName, startOrder,
} from './ports-trainer';
import { TRANSPORT_WHY } from './transport-why';
import { PortPhrasesComponent } from './port-phrases.component';
import { SpeedRating, speedRating } from './answer-speed';

/**
 * An answer in a round. `card` is the card it was a review of (none for the secure replacement): a Review card, or the
 * port's TCP or UDP card. It is kept with the card as it was before, so overruling a wrong mark can redo it. `review`
 * is false when it only counted the answer. `ms` is how long it took, which rates a right answer (answer-speed.ts).
 * `rulesBefore` holds the port's firewall rules as they were before a number answer, for the same reason, until the
 * round moves on.
 */
interface Answered {
  typed: string; right: boolean; note?: string; before: number; card?: string; cardBefore?: SrsCard | null; review?: boolean; ms?: number;
  rulesBefore?: Record<string, SrsCard | null>;
}

/** A round in progress. Saved after every answer, so a refresh lands on the same question. */
interface Round {
  set: string; refs: QRef[]; i: number; answers: Answered[]; typed: string;
  /** A set round whose set had not been drilled for an hour when it began, so finishing it opens locked sets. */
  rested?: boolean;
  /** The locked sets it opened, once finished. */
  opened?: string[];
}

const SLUG = PORTS_TRAINER_SLUG;
/** How many ports a round of new ports starts with. */
const NEW_AT_ONCE = 5;

type View = 'drills' | 'firewalls' | 'phrases';
const VIEWS: View[] = ['drills', 'firewalls', 'phrases'];
/** A firewall scenario's state, as PbqPracticeComponent saves it. */
interface SavedScenario { answer?: ExamAnswer; checked?: boolean }

/** Ports in small sets by job: learn a set, drill it five ways, and watch each port's level grow. */
@Component({
  selector: 'app-ports-page',
  standalone: true,
  imports: [MatIconModule, PbqPracticeComponent, PortPhrasesComponent],
  providers: [LessonWork],
  templateUrl: './ports-page.component.html',
  styleUrl: './ports-page.component.scss',
})
export class PortsPageComponent {
  private progress = inject(ProgressService);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private work = inject(LessonWork);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  @ViewChild('answerBox') answerBox?: ElementRef<HTMLInputElement>;
  @ViewChildren('choiceBtn') choiceBtns?: QueryList<ElementRef<HTMLButtonElement>>;
  @ViewChild('nextBtn') nextBtn?: ElementRef<HTMLButtonElement>;

  readonly groups = GROUPS;
  readonly total = PORTS.length;
  readonly shortName = shortName;
  readonly entryOf = entryOf;
  readonly isCore = isCore;
  readonly coreTotal = CORE_PORTS.length;
  /** One bar per level, for the level bars on chips and cards. */
  readonly levels = Array.from({ length: MAX_LEVEL }, (_, i) => i + 1);
  readonly legend = [
    { level: 0, label: 'new' }, { level: 2, label: 'level 2 of 4' }, { level: MAX_LEVEL, label: 'mastered' }, { level: 2, label: 'due', due: true }, { level: 0, label: 'core port', core: true },
  ];
  readonly statusLabel = STATUS_LABEL;
  /** The sets whose Learn panel is open. */
  learning = new Set<string>((this.progress.lessonWork(SLUG, 'learning') as string[] | undefined) ?? []);

  /** How each port was last asked, so the next round asks it another way. */
  asked: Record<string, Asked> = (this.progress.lessonWork(SLUG, 'asked') as Record<string, Asked> | undefined) ?? {};
  /** A port's cards, which hold what the drills remember of it: its two Review cards and its TCP or UDP card. */
  private readonly cardOf: CardLookup = trainerCards(this.progress);
  round: Round | null = (this.progress.lessonWork(SLUG, 'round') as Round | undefined) ?? null;
  /** Each set's misses and lock, so a day does not go on one set (set-breaks.ts). */
  sets: SetPractices = (this.progress.lessonWork(SLUG, 'sets') as SetPractices | undefined) ?? {};
  /** When a round of each set was last finished: a new port's last learning step needs one of another set first. */
  practiced: Record<string, number> = (this.progress.lessonWork(SLUG, 'practicedAt') as Record<string, number> | undefined) ?? {};
  readonly LOCK_AFTER = LOCK_AFTER;
  question: PortQuestion | null = null;
  /** When the question on screen appeared, and how long the page has been hidden since, which does not count. */
  private shownAt = Date.now();
  private hiddenFor = 0;
  private hiddenAt: number | null = null;

  /** The view last used, unless a link asks for one (the Today page sends due firewall rules here with ?view=firewalls). */
  view: View = VIEWS.find(v => v === (this.route.snapshot.queryParamMap.get('view') ?? this.progress.lessonWork(SLUG, 'view'))) ?? 'drills';
  scenario: PortScenario | null = this.restoreScenario();
  /** Failed written scenarios whose Try again has been earned back. */
  unlocked: Unlocked = (this.progress.lessonWork(SLUG, 'fw:unlocked') as Unlocked | undefined) ?? {};
  /** What is remembered of each firewall rule: its spaced repetition card, which decides what the next random table asks. */
  memory: RuleMemory = loadMemory(key => this.progress.lessonWork(SLUG, key));
  /** The time the counts on screen were worked out for. */
  private clock = Date.now();
  /** When each rule of the open random table comes back, once it has been checked. */
  back: ReturnType<typeof comesBack> | null = null;
  readonly ruleTotal = FACTS.length;
  readonly scenarios = SCENARIOS;
  readonly MIXED = MIXED;
  readonly scenarioSets = [...GROUPS.map(g => ({ id: g.id, title: g.title })), { id: MIXED, title: 'Mixed: whole companies' }]
    .map(set => ({ ...set, items: SCENARIOS.filter(s => s.set === set.id) }));

  constructor() {
    const onVisibility = () => {
      const now = Date.now();
      if (document.visibilityState === 'hidden') this.hiddenAt ??= now;
      else if (this.hiddenAt !== null) { this.hiddenFor += now - this.hiddenAt; this.hiddenAt = null; }
    };
    document.addEventListener('visibilitychange', onVisibility);
    inject(DestroyRef).onDestroy(() => document.removeEventListener('visibilitychange', onVisibility));
    this.work.slug = SLUG;
    adoptOldLevels(this.progress);
    this.asked = (this.progress.lessonWork(SLUG, 'asked') as Record<string, Asked> | undefined) ?? {};
    if (this.round && !this.round.refs?.length) this.round = null;
    this.load();
    // A view asked for by a link is remembered like one chosen here.
    if (this.view !== (this.progress.lessonWork(SLUG, 'view') ?? 'drills')) this.progress.setLessonWork(SLUG, 'view', this.view);
    this.adoptOldHistory();
    this.refreshBack();
  }

  /** Tables used to keep a plain history of each rule. Turn it into rule memory once, then drop it. */
  private adoptOldHistory() {
    const history = this.progress.lessonWork(SLUG, 'fw:history') as OldRuleHistory | undefined;
    if (!history) return;
    const saved: Record<string, unknown> = { 'fw:history': null };
    if (!Object.keys(this.memory).length) {
      const lastAt = (port: string) => { const entry = trainerEntry(port); return entry ? lastAnswered(entry, this.cardOf) : undefined; };
      this.memory = memoryFromHistory(history, lastAt, Date.now(), this.prefs);
      for (const [fact, card] of Object.entries(this.memory)) saved[memoryKey(fact)] = card;
    }
    this.progress.setLessonWorks(SLUG, saved);
  }

  private saveRules(rules: RuleMemory) {
    const cards = Object.entries(rules);
    if (cards.length) this.progress.setLessonWorks(SLUG, Object.fromEntries(cards.map(([fact, card]) => [memoryKey(fact), card])));
  }

  /**
   * A drill answer about a port's number also counts for its firewall rules. It gives the number but not the whole
   * rule, so a right answer only starts rules that were new (the next table then asks them instead of treating them
   * as new), and a wrong one sends them back.
   */
  private linkDrillToRules(q: PortQuestion, right: boolean, now: number) {
    if (q.kind !== 'number' && q.kind !== 'situation') return;
    const changed = creditRules(this.memory, q.port, right, 'partial', now, this.prefs, partOf(q)?.n);
    this.memory = { ...this.memory, ...changed };
    this.saveRules(changed);
  }

  /** Schedules follow the recall chance Review mode aims for, and the exam date set on the Today page. */
  private get prefs(): StudyPrefs { return studyPrefs(this.progress.data()); }

  // ── Firewall scenarios ──────────────────────────────────────────────────

  setView(view: View) {
    this.view = view;
    this.clock = Date.now();
    this.progress.setLessonWork(SLUG, 'view', view);
    // A link's ?view= has done its job; left in the address, a refresh would go back to it.
    if (this.route.snapshot.queryParamMap.has('view')) {
      void this.router.navigate([], { relativeTo: this.route, queryParams: { view: null }, queryParamsHandling: 'merge', replaceUrl: true });
    }
  }

  openScenario(s: PortScenario | null) {
    this.scenario = s;
    this.progress.setLessonWork(SLUG, 'fw:open', s?.id ?? null);
    this.refreshBack();
    this.toTop();
  }

  /** Rules due, new and learned among the ones this set's random table draws on. */
  rules(set: string): RuleCounts { return ruleCounts(this.memory, factsIn(set), this.clock); }

  /** What a set's random table has waiting: an unfinished table, rules due, new rules, or the time until the next is due. */
  randomState(set: string): string {
    if (this.randomUnfinished(set)) return 'In progress';
    const r = this.rules(set);
    if (r.due) return `${r.due} due`;
    if (r.fresh) return `${r.fresh} new`;
    return r.next ? `Next due in ${formatDelay(r.next - this.clock)}` : 'New every time';
  }

  /** Works out the "comes back" line for the open table: only a random table whose first check has been counted has one. */
  private refreshBack() {
    this.clock = Date.now();
    const s = this.scenario;
    const ref = s && s.seed !== undefined ? this.randomRef(s.set) : undefined;
    const scored = (this.progress.lessonWork(SLUG, 'fw:scored') as Record<string, string> | undefined) ?? {};
    this.back = s && ref && ref.seed === s.seed && scored[s.id] === String(s.seed) ? comesBack(this.memory, ref.flows, this.clock) : null;
  }

  private savedScenario(s: PortScenario) { return this.work.get<SavedScenario>(`pbq:${s.id}`); }

  private restoreScenario(): PortScenario | null {
    const id = this.progress.lessonWork(SLUG, 'fw:open') as string | null | undefined;
    if (!id) return null;
    if (!id.startsWith('gen-')) return SCENARIOS.find(s => s.id === id) ?? null;
    const ref = this.randomRef(id.slice(4));
    return ref ? buildTable(ref) : null;
  }

  private randomRef(set: string) { return this.progress.lessonWork(SLUG, `fw:gen:${set}`) as GeneratedRef | undefined; }

  /** A random table was started for this set and has not been checked yet. */
  randomUnfinished(set: string) { return !!this.randomRef(set) && !this.work.get<SavedScenario>(`pbq:gen-${set}`)?.checked; }

  /** Carries on with this set's unfinished random table, or builds a new one. Only the latest per set is kept. */
  openRandom(set: string, fresh = false) {
    let ref = this.randomRef(set);
    if (!ref || fresh || !this.randomUnfinished(set)) {
      const now = Date.now();
      const newLeft = newRulesLeft(this.memory, this.progress.data().review.newPerDay, now);
      ref = newTable(set, { level: port => this.level(port), memory: this.memory, now, newLeft }, now % 2 ** 31);
      this.progress.setLessonWork(SLUG, `fw:gen:${set}`, ref);
      this.work.clear(`pbq:gen-${set}`);
    }
    this.openScenario(buildTable(ref));
  }

  /** Rules right on the last check, or null if it has not been checked. */
  rulesRight(s: PortScenario): number | null {
    const saved = this.savedScenario(s);
    return saved?.checked ? gradeQuestion(s, saved.answer).parts.filter(p => p.ok).length : null;
  }
  isBegun(s: PortScenario) { return isStarted(s, this.savedScenario(s)?.answer); }
  get checkedCount() { return SCENARIOS.filter(s => this.savedScenario(s)?.checked).length; }

  get nextScenario(): PortScenario | undefined {
    return this.scenario ? SCENARIOS[SCENARIOS.indexOf(this.scenario) + 1] : undefined;
  }
  get firstUnchecked(): PortScenario | undefined { return SCENARIOS.find(s => !this.savedScenario(s)?.checked); }

  private failed(s: PortScenario) { const right = this.rulesRight(s); return right !== null && right < s.rows.length; }

  /**
   * A written scenario checked with a mistake cannot be tried again until every rule is right on a table from a
   * different category (see firewall-locks.ts).
   */
  locked(s: PortScenario) { return s.seed === undefined && this.failed(s) && !this.unlocked[s.id]; }

  categoryTitle(set: string) { return this.scenarioSets.find(x => x.id === set)?.title ?? ''; }

  /**
   * The category offered for unlocking a scenario: the other set with the most rules due, so the table is worth doing
   * anyway, then the one whose ports are strongest, since only a table with every rule right unlocks.
   */
  unlockSet(s: PortScenario): string {
    const average = (g: PortGroup) => g.ports.reduce((sum, p) => sum + this.level(p), 0) / g.ports.length;
    const better = (a: PortGroup, b: PortGroup) => this.rules(b.id).due - this.rules(a.id).due || average(b) - average(a);
    return GROUPS.filter(g => g.id !== s.set).reduce((a, b) => (better(a, b) > 0 ? b : a)).id;
  }

  /**
   * A random table counts toward the ports' Review cards once, on its first check. So does a written scenario, but
   * only ever once: after that it may just be remembered. A second try comes after reading the answers, so it shows
   * nothing about memory and must neither raise a level nor drop one.
   */
  onScenarioChecked(s: PortScenario) {
    const written = s.seed === undefined;
    const mark = written ? 'done' : String(s.seed);
    const scored = (this.progress.lessonWork(SLUG, 'fw:scored') as Record<string, string> | undefined) ?? {};
    const first = written ? !scored[s.id] : scored[s.id] !== mark;
    const graded = gradeQuestion(s, this.savedScenario(s)?.answer);

    this.unlocked = unlockedAfter(this.unlocked, { id: s.id, set: s.set, written, perfect: graded.correct, first },
      SCENARIOS.filter(x => this.failed(x)).map(x => ({ id: x.id, set: x.set })));
    this.progress.setLessonWork(SLUG, 'fw:unlocked', this.unlocked);
    if (!first) return;

    const now = Date.now();
    this.progress.setLessonWork(SLUG, 'fw:scored', { ...scored, [s.id]: mark });
    if (written) {
      // A written scenario's rows are not rules with memory of their own: its answers count on the Review cards the
      // way an answer outside Review mode does (a miss in full, a right answer only starts a new card).
      this.creditReviewCards(portOutcomes(s, this.savedScenario(s)?.answer?.cells).map(o => ({ ...o, full: false })), now);
    }

    // Each rule of a random table is rated like a Review card, which sets when it comes back.
    const ref = written ? undefined : this.randomRef(s.set);
    if (ref && ref.seed === s.seed && ref.flows.length === s.rows.length) {
      const right = portsRight(s, this.savedScenario(s)?.answer?.cells);
      const changed = rateTable(this.memory, ref.flows, right, now, this.prefs);
      this.memory = { ...this.memory, ...changed };
      this.saveRules(changed);
      // The same answers count on each port's Review card, so Review mode does not ask again what a table just showed.
      this.creditReviewCards(tableCredits(ref.flows, right), now);
    }
    this.refreshBack();
  }

  /** A table's answers on the ports' Review cards (creditReviewCard), each counted as one answer of the day. */
  private creditReviewCards(answers: { port: string; right: boolean; full: boolean }[], now: number) {
    const cards: Record<string, SrsCard> = {};
    let n = 0;
    for (const a of answers) {
      const name = reviewCardOf(a.port);
      if (!name) continue;
      cards[name] = creditReviewCard(cards[name] ?? this.cardOf(name), a.right, a.full, now, { ...this.prefs, id: cardKey('ref', name) });
      n++;
    }
    this.progress.saveCards('ref', cards, n);
  }

  // ── Overview ────────────────────────────────────────────────────────────

  level(port: string) { return portLevel(port, this.cardOf); }
  /**
   * A started port with a card the drills would review now: due, or its other Review card still new. A card waiting
   * for a round of another set does not count (isDrillDue).
   */
  due(port: string, now = Date.now()) { return isDrillDue(port, this.cardOf, now, this.practiced); }
  dueIn(g: PortGroup) { return g.ports.filter(p => this.due(p)).length; }
  /** Due ports outside locked sets, which the main drill can ask. */
  get dueOpen() { return this.openPorts().filter(p => this.due(p)).length; }
  /** Ports never studied, in the order to start them: core ports first. */
  private newPorts() { return startOrder().filter(p => isNew(p, this.cardOf) && !this.lockedPort(p)); }

  // ── Breaks between sets ─────────────────────────────────────────────────

  private get lockedIds() { return lockedSets(this.sets, GROUPS.map(g => g.id)); }
  isLocked(set: string) { return this.lockedIds.has(set); }
  private lockedPort(port: string) { return GROUPS.some(g => g.ports.includes(port) && this.isLocked(g.id)); }
  private openPorts() { return PORTS.map(p => p.port).filter(p => !this.lockedPort(p)); }
  /** Misses in a set's drills since its last break. */
  misses(set: string) { return isRested(this.sets[set], Date.now()) ? 0 : this.sets[set]?.misses ?? 0; }
  /** The locked sets a round of this one would open: it is not locked and has not been drilled for an hour. */
  opens(g: PortGroup): string[] {
    if (this.isLocked(g.id) || !isRested(this.sets[g.id], Date.now())) return [];
    return GROUPS.filter(x => this.isLocked(x.id)).map(x => x.title);
  }
  private saveSets(changed: SetPractices) {
    this.sets = { ...this.sets, ...changed };
    this.progress.setLessonWork(SLUG, 'sets', this.sets);
  }
  /** How long until the next port the main drill can ask falls due, when none is due now. */
  get nextDueIn(): string | null {
    const next = Math.min(...this.openPorts().map(p => nextDrillDue(p, this.cardOf, this.practiced) ?? Infinity));
    return Number.isFinite(next) ? formatDelay(Math.max(0, next - Date.now())) : null;
  }

  private masteredIn(ports: string[]) { return ports.filter(p => this.level(p) >= MAX_LEVEL).length; }
  mastered(g: PortGroup) { return this.masteredIn(g.ports); }
  get masteredAll() { return this.masteredIn(PORTS.map(p => p.port)); }
  get masteredCore() { return this.masteredIn(CORE_PORTS); }
  get started() { return PORTS.some(p => !isNew(p.port, this.cardOf)); }

  /** No port in this set has been drilled yet, so reading it comes before drilling it. */
  untouched(g: PortGroup) { return g.ports.every(p => isNew(p, this.cardOf)); }

  /** Opens the ports of the set taught first and brings them into view. */
  learnFirst() {
    const g = GROUPS.find(x => x.ports.includes(startOrder()[0])) ?? GROUPS[0];
    if (!this.learning.has(g.id)) this.toggleLearn(g);
    setTimeout(() => document.getElementById(`set-${g.id}`)?.scrollIntoView({ block: 'start' }));
  }

  toggleLearn(g: PortGroup) {
    if (this.learning.has(g.id)) this.learning.delete(g.id);
    else this.learning.add(g.id);
    this.progress.setLessonWork(SLUG, 'learning', this.learning.size ? [...this.learning] : null);
  }

  // ── Rounds ──────────────────────────────────────────────────────────────

  setTitle(id: string) {
    const titles: Record<string, string> = { due: 'Due for review', new: 'New ports', all: 'Every port' };
    return titles[id] ?? GROUPS.find(g => g.id === id)?.title ?? '';
  }

  /**
   * The overview's main drill: ports due for review, else ports not started yet, else a round of another set when
   * ports wait for one (their last learning step needs it), else none until something falls due.
   */
  get mainDrill(): { set: string; label: string } | null {
    const due = this.dueOpen;
    if (due) return { set: 'due', label: `Drill what's due (${due})` };
    // Before any port is started, read the first set before being quizzed on it.
    if (this.newPorts().length) return this.started ? { set: 'new', label: 'Learn new ports' } : { set: 'learn', label: 'Learn the first ports' };
    const g = this.breakSet();
    return g ? { set: g.id, label: `Drill ${g.title}` } : null;
  }

  /** The open set whose round frees the most ports waiting for a round of another set: the one with fewest of its own. */
  private breakSet(): PortGroup | undefined {
    const waits = (g: PortGroup) => g.ports.filter(p => portWaits(p, this.cardOf, this.practiced)).length;
    const open = GROUPS.filter(g => !this.isLocked(g.id));
    const total = open.reduce((n, g) => n + waits(g), 0);
    if (!total) return undefined;
    const best = open.reduce((a, b) => (waits(b) < waits(a) ? b : a));
    return waits(best) < total ? best : undefined;
  }

  /** The ports a round of this set would ask now: none for a locked set, or when nothing is due or new. */
  private portsFor(set: string, now: number): string[] {
    if (this.isLocked(set)) return [];
    // The ports closest to forgotten first.
    if (set === 'due') {
      return this.openPorts().filter(p => this.due(p, now))
        .sort((a, b) => urgency(a, this.cardOf, now) - urgency(b, this.cardOf, now)).slice(0, ROUND);
    }
    if (set === 'new') return this.newPorts().slice(0, NEW_AT_ONCE);
    if (set === 'all') return this.openPorts();
    return GROUPS.find(g => g.id === set)?.ports ?? [];
  }

  canStart(set: string) { return this.portsFor(set, Date.now()).length > 0; }

  start(set: string) {
    const now = Date.now();
    const ports = this.portsFor(set, now);
    if (!ports.length) return;
    this.round = {
      set, refs: pickRound(ports, p => portState(p, this.cardOf, now, this.asked[p], this.practiced)), i: 0, answers: [], typed: '',
    };
    if (GROUPS.some(g => g.id === set)) this.round.rested = isRested(this.sets[set], now);
    this.load();
    this.saveRound();
    this.toTop();
    this.focusAnswer();
  }

  get answered(): Answered | undefined { return this.round?.answers[this.round.i]; }
  get finished() { return !!this.round && this.round.i >= this.round.refs.length; }
  get score() { return this.round?.answers.filter(a => a.right).length ?? 0; }

  private load() {
    this.question = this.round && this.round.i < this.round.refs.length ? buildQuestion(this.round.refs[this.round.i]) : null;
    this.shownAt = Date.now();
    this.hiddenFor = 0;
    this.hiddenAt = document.visibilityState === 'hidden' ? this.shownAt : null;
  }

  /** How long the question has been on screen, leaving out time with the page hidden. */
  private timeOnQuestion(now: number) {
    return now - this.shownAt - this.hiddenFor - (this.hiddenAt === null ? 0 : now - this.hiddenAt);
  }

  private speedOf(q: PortQuestion, a: Answered): SpeedRating {
    return speedRating(a.ms, q.prompt, a.typed, !!q.choices);
  }

  setTyped(v: string) {
    if (!this.round) return;
    this.round.typed = v;
    this.saveRound();
  }

  check(choice?: string) {
    const r = this.round, q = this.question;
    if (!r || !q || this.answered) return;
    const typed = choice ?? r.typed;
    if (!typed.trim()) return;
    const v = q.check(typed);
    const now = Date.now();
    const a: Answered = { typed, right: v.right, note: v.note, before: this.level(q.port), ms: this.timeOnQuestion(now) };
    if (q.card) {
      const cardBefore = this.cardOf(q.card);
      Object.assign(a, { card: q.card, cardBefore: cardBefore ?? null, review: this.answerCard(q, q.card, cardBefore, v.right, now, 1, this.speedOf(q, a)) });
    } else {
      this.progress.saveCards('ref', {}, 1);
    }
    r.answers[r.i] = a;
    this.asked = { ...this.asked, [q.port]: q.part === undefined ? { kind: q.kind } : { kind: q.kind, part: q.part } };
    this.progress.setLessonWork(SLUG, 'asked', this.asked);
    if (q.kind === 'number' || q.kind === 'situation') a.rulesBefore = Object.fromEntries(factsOfEntry(q.port).map(f => [f, this.memory[f] ?? null]));
    this.linkDrillToRules(q, v.right, now);
    if (r.rested !== undefined) this.saveSets({ [r.set]: afterAnswer(this.sets[r.set], now) });
    this.saveRound();
    setTimeout(() => this.nextBtn?.nativeElement.focus());
  }

  /** Saves a drill answer on the card it asks about. True when it was a review, false when it only counted. */
  private answerCard(q: PortQuestion, id: string, card: SrsCard | undefined, right: boolean, now: number, count = 1, speed: SpeedRating = 'good'): boolean {
    const transport = isTransportCard(id);
    const fuzzId = transport ? `${SLUG}:${id}` : cardKey('ref', id);
    const result = drillAnswer(card, right, now, { ...this.prefs, id: fuzzId }, otherSetSince(q.port, card, this.practiced), speed);
    if (transport) {
      // Kept in the trainer's work; the answer still counts in the day's reviews.
      this.progress.setLessonWork(SLUG, id, result.card);
      this.progress.saveCards('ref', {}, count);
    } else {
      this.progress.saveCards('ref', { [id]: result.card }, count);
    }
    return result.review;
  }

  /** Overrule a wrong mark (a typo, or an answer the checker did not know): the card is answered again from before. */
  override() {
    const r = this.round, q = this.question, a = this.answered;
    if (!r || !q || !a || a.right) return;
    a.right = true;
    a.note = undefined;
    if (a.card) a.review = this.answerCard(q, a.card, a.cardBefore ?? undefined, true, Date.now(), 0, this.speedOf(q, a));
    this.overruleRules(q, a);
    this.saveRound();
  }

  /** Puts the port's firewall rules back as they were before the wrong mark, then counts the answer as right. */
  private overruleRules(q: PortQuestion, a: Answered) {
    const before = a.rulesBefore;
    if (!before) return;
    a.rulesBefore = undefined;
    const memory: RuleMemory = { ...this.memory };
    for (const [fact, card] of Object.entries(before)) {
      if (card) memory[fact] = card;
      else delete memory[fact];
    }
    this.memory = memory;
    this.progress.setLessonWorks(SLUG, Object.fromEntries(Object.entries(before).map(([fact, card]) => [memoryKey(fact), card])));
    this.linkDrillToRules(q, true, Date.now());
  }

  next() {
    const r = this.round;
    if (!r || !this.answered) return;
    // Past this answer it can no longer be overruled.
    delete r.answers[r.i].rulesBefore;
    r.i++;
    r.typed = '';
    if (this.finished) {
      const now = Date.now();
      this.practiced = { ...this.practiced, ...Object.fromEntries(setsPracticed(r.set, r.refs.map(x => x.port)).map(set => [set, now])) };
      this.progress.setLessonWork(SLUG, 'practicedAt', this.practiced);
    }
    if (this.finished && r.rested !== undefined) {
      this.countMisses(r);
      const opened = afterRound(this.sets, r.set, r.rested);
      r.opened = Object.keys(opened).map(id => this.setTitle(id));
      this.saveSets(opened);
    }
    this.load();
    this.saveRound();
    this.focusAnswer();
  }

  exit() {
    if (this.round && !this.finished) this.countMisses(this.round);
    this.round = null;
    this.question = null;
    this.progress.setLessonWork(SLUG, 'round', null);
    this.toTop();
  }

  private toTop() {
    this.host.nativeElement.closest('mat-sidenav-content')?.scrollTo({ top: 0 });
  }

  /** Enter checks, then moves on. */
  key(e: KeyboardEvent) {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    if (this.answered) this.next();
    else this.check();
  }

  summary() {
    const r = this.round!;
    return r.refs.map((ref, i) => ({ q: buildQuestion(ref), a: r.answers[i] as Answered | undefined }));
  }

  /** Ports in the round, with the level they started at, where they ended, and when they come back. */
  changes() {
    const r = this.round!;
    const first = new Map<string, number>();
    r.refs.forEach((ref, i) => { if (!first.has(ref.port) && r.answers[i]) first.set(ref.port, r.answers[i].before); });
    const now = Date.now();
    return [...first].map(([port, from]) => {
      const next = nextDrillDue(port, this.cardOf, this.practiced);
      const back = next === undefined ? '' : next <= now ? 'due now' : `back in ${formatDelay(next - now)}`;
      return { port, name: shortName(entryOf(port)), from, to: this.level(port), back };
    });
  }

  /** The level on the question card: the port's level, and once answered, where it moved from. */
  cardLevel(q: PortQuestion) {
    const to = this.level(q.port);
    const from = this.answered ? this.answered.before : to;
    return { from, to, text: from === to ? `Level ${to} of ${MAX_LEVEL}` : `Level ${from} → ${to}` };
  }

  /** What the live region reads out once a question is answered. */
  get verdictText(): string {
    const q = this.question, a = this.answered;
    if (!q || !a) return '';
    return [a.right ? 'Right.' : 'Not quite.', a.note, `Answer: ${q.answer}.`].filter(Boolean).join(' ');
  }

  hookForQuestion(q: PortQuestion) { return PORT_HOOKS[q.port]; }
  /** Why the port uses TCP, UDP or both, shown after a TCP or UDP question instead of what the port is for. */
  transportWhy(q: PortQuestion) {
    return (q.part === undefined ? undefined : TRANSPORT_PARTS[q.port]?.[q.part]?.why) ?? TRANSPORT_WHY[q.port];
  }

  /** At the end of a set's round, finished or stopped: its misses go toward the lock if it went badly enough. */
  private countMisses(r: Round) {
    const rec = this.sets[r.set];
    if (r.rested === undefined || !rec) return;
    const answers = r.answers.filter(a => a);
    this.saveSets({ [r.set]: afterSetRound(rec, answers.filter(a => !a.right).length, answers.length, Date.now()) });
  }

  private saveRound() {
    this.progress.setLessonWork(SLUG, 'round', this.round ? JSON.parse(JSON.stringify(this.round)) : null);
  }

  /** Focuses the answer box, or the first choice of a question answered by picking. */
  private focusAnswer() {
    setTimeout(() => (this.answerBox ?? this.choiceBtns?.first)?.nativeElement.focus());
  }

}
