import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ChoiceQuestion, ExamQuestion, LogQuestion } from '../../../models/exam.model';
import { ProgressService } from '../../../services/progress.service';
import { DRILL_FAMILIES, DRILL_NAMES, DRILL_SLUG, DrillFamily, drillCardKey, drillCurrentKey, savedDrillCounts } from '../../../utils/drill-cards';
import { ExamAnswer, gradeQuestion, isStarted } from '../../../utils/exam-engine';
import { studyPrefs } from '../../../utils/progress';
import { SrsCard, formatDelay } from '../../../utils/srs';
import type { TeachLink } from '../../networking/lessons/teach';
import { ExhibitComponent } from '../exhibit.component';
import { GuessToggleComponent } from '../../guess-toggle/guess-toggle.component';
import { LogPickComponent } from '../log-pick.component';
import { DrillMemory, DrillState, buildDrill, buildTypedDrill, drillMemory, drillRating, factLabel, isDrillState, nextFact, optionOrder, rateFact } from './drills';
import { FieldKind, TypedQuestion, gradeTyped, teachable } from './subnet-drills';
import { newSeed } from './gen-util';

const NO_LINES: number[] = [];

/**
 * An endless drill of generated questions, one at a time: log analysis PBQs, risk maths and CVSS vectors to choose
 * from, and subnetting to work out and type. Each question practises one fact, chosen by spaced repetition, and is
 * rebuilt from a saved seed, so a refresh shows the same question with its answer. Drills never count as exam scores.
 */
@Component({
  selector: 'app-drill',
  standalone: true,
  imports: [RouterLink, MatButtonModule, MatIconModule, ExhibitComponent, GuessToggleComponent, LogPickComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './drill.component.html',
  styleUrls: ['../practice-exam.component.scss', './drill.component.scss'],
})
export class DrillComponent {
  private progress = inject(ProgressService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private document = inject(DOCUMENT);

  readonly letters = ['A', 'B', 'C', 'D', 'E', 'F'];

  readonly family = toSignal(this.route.paramMap.pipe(map(p => p.get('family'))), { initialValue: this.route.snapshot.paramMap.get('family') });
  /** The family, once the address names a real one. */
  readonly fam = computed<DrillFamily | null>(() => { const f = this.family(); return DRILL_FAMILIES.includes(f as DrillFamily) ? f as DrillFamily : null; });
  readonly name = computed(() => { const f = this.fam(); return f ? DRILL_NAMES[f] : ''; });
  readonly icon = computed(() => ({ logs: 'receipt_long', risk: 'calculate', cvss: 'speed', subnet: 'grid_on' } as Record<DrillFamily, string>)[this.fam() ?? 'logs']);

  private readonly work = computed(() => this.progress.data().lessons[DRILL_SLUG]?.work);
  readonly state = computed<DrillState | null>(() => {
    const f = this.fam();
    if (!f) return null;
    const saved = this.work()?.[drillCurrentKey(f)]?.v;
    return isDrillState(saved, f) ? saved : null;
  });
  readonly question = computed<ExamQuestion | null>(() => {
    const f = this.fam(), s = this.state();
    return f && s ? buildDrill(f, s.fact, s.seed) : null;
  });
  /** A question answered by typing every value (subnetting). */
  readonly typed = computed<TypedQuestion | null>(() => {
    const f = this.fam(), s = this.state();
    return f && s ? buildTypedDrill(f, s.fact, s.seed) : null;
  });
  readonly typedGrade = computed(() => {
    const t = this.typed(), s = this.state();
    return t && s?.checked ? gradeTyped(t, s.typed ?? []) : null;
  });
  readonly order = computed(() => { const q = this.question(), s = this.state(); return q && s ? optionOrder(q, s.seed) : []; });
  readonly memory = computed<DrillMemory>(() => { const f = this.fam(); return f ? drillMemory(this.work(), f) : {}; });
  /** Re-read when the saved work changes, which every answer does. */
  readonly counts = computed(() => { const f = this.fam(); return f ? savedDrillCounts(this.work(), Date.now())[f] : null; });
  readonly graded = computed(() => {
    const q = this.question(), s = this.state();
    return q && s?.checked ? gradeQuestion(q, s.answer) : null;
  });
  readonly card = computed<SrsCard | undefined>(() => { const s = this.state(); return s ? this.memory()[s.fact] : undefined; });

  /** Finds the lesson part that teaches a question. Loaded on demand, since it brings every lesson with it. */
  private readonly teach = signal<typeof import('../../networking/lessons/teach') | null>(null);
  readonly lesson = computed<TeachLink | null>(() => {
    const t = this.teach(), q = this.question() ?? (this.typed() ? teachable(this.typed()!) : null);
    return q && t ? t.teachQuestion(q) : null;
  });

  constructor() {
    void import('../../networking/lessons/teach').then(m => this.teach.set(m));
    // A wrong address goes back to the exam page; a missing or unreadable question (first visit, a reset) gets a new one.
    effect(() => {
      const f = this.family();
      if (f !== null && !this.fam()) { void this.router.navigate(['/exam']); return; }
      const fam = this.fam();
      if (fam && !this.state()) this.save(fam, { fact: nextFact(fam, this.memory(), Date.now()), seed: newSeed() });
    });
  }

  asLogs(q: ExamQuestion): LogQuestion | null { return q.kind === 'logs' ? q : null; }
  asChoice(q: ExamQuestion): ChoiceQuestion { return q as ChoiceQuestion; }

  lines(): number[] { return this.state()?.answer?.lines ?? NO_LINES; }
  attack(): number | undefined { return this.state()?.answer?.choices?.[0]; }
  chosen(i: number): boolean { return !!this.state()?.answer?.choices?.includes(i); }
  get checked(): boolean { return !!this.state()?.checked; }
  get canCheck(): boolean {
    const t = this.typed(), given = this.state()?.typed ?? [];
    if (t) return t.fields.every((_, i) => !!given[i]?.trim());
    const q = this.question();
    return !!q && isStarted(q, this.state()?.answer);
  }

  given(i: number): string { return this.state()?.typed?.[i] ?? ''; }
  shown(value: string): string { return value === 'yes' ? 'Yes' : value === 'no' ? 'No' : value; }
  placeholder(kind: FieldKind): string { return { address: 'a.b.c.d', prefix: '/n', number: 'a number', yesno: '' }[kind]; }
  /** Keeps every keystroke, so a refresh shows what was typed. */
  type(i: number, value: string) {
    const f = this.fam(), s = this.state(), t = this.typed();
    if (!f || !s || !t || s.checked) return;
    const typed = t.fields.map((_, k) => (k === i ? value : s.typed?.[k] ?? ''));
    this.save(f, { ...s, typed });
  }
  /** Enter checks the answer, and after that moves on. */
  enter(event: Event) {
    event.preventDefault();
    if (this.checked) this.next();
    else if (this.canCheck) this.check();
  }

  toggleLine(i: number) {
    const a = this.state()?.answer ?? {};
    const lines = a.lines ?? [];
    this.answer({ ...a, lines: lines.includes(i) ? lines.filter(x => x !== i) : [...lines, i].sort((x, y) => x - y) });
  }
  pickAttack(i: number) { this.answer({ ...(this.state()?.answer ?? {}), choices: [i] }); }
  choose(i: number) { this.answer({ choices: [i] }); }
  toggleGuess() {
    const f = this.fam(), s = this.state();
    if (f && s && !s.checked) this.save(f, { ...s, guessed: !s.guessed });
  }

  /** Grades the question, rates its fact and keeps both, so a refresh shows the result. */
  check() {
    const f = this.fam(), s = this.state(), q = this.question(), t = this.typed();
    if (!f || !s || (!q && !t) || s.checked || !this.canCheck) return;
    const now = Date.now();
    // A typed answer cannot be a lucky pick: every value right is Good, anything wrong comes back soon.
    const rating = t ? (gradeTyped(t, s.typed ?? []).correct ? 'good' : 'again') : drillRating(q!, gradeQuestion(q!, s.answer), !!s.guessed);
    const card = rateFact(this.memory()[s.fact], rating, now, { ...studyPrefs(this.progress.data()), id: drillCardKey(f, s.fact) });
    this.progress.setLessonWorks(DRILL_SLUG, { [drillCardKey(f, s.fact)]: card, [drillCurrentKey(f)]: { ...s, checked: true } }, 1);
  }

  next() {
    const f = this.fam(), s = this.state();
    if (!f) return;
    this.save(f, { fact: nextFact(f, this.memory(), Date.now(), s?.fact), seed: newSeed() });
    // Ready to type the next answer straight away.
    if (this.typed()) setTimeout(() => this.document.querySelector<HTMLInputElement>('.tfield input')?.focus({ preventScroll: true }));
  }

  /** "Right", "Partly right" or "Missed", for the line under a checked question. */
  get verdict(): { text: string; icon: string; tone: 'ok' | 'part' | 'miss' } | null {
    const tg = this.typedGrade();
    if (tg) {
      if (tg.correct) return { text: 'Right', icon: 'check_circle', tone: 'ok' };
      return tg.right ? { text: `${tg.right} of ${tg.fields.length} right`, icon: 'adjust', tone: 'part' } : { text: 'Missed', icon: 'cancel', tone: 'miss' };
    }
    const g = this.graded(), s = this.state();
    if (!g || !s) return null;
    if (g.correct) return s.guessed ? { text: 'Right, but a guess, so it counts as not known yet', icon: 'help', tone: 'part' } : { text: 'Right', icon: 'check_circle', tone: 'ok' };
    if (g.earned > 0) return { text: 'Partly right', icon: 'adjust', tone: 'part' };
    return { text: 'Missed', icon: 'cancel', tone: 'miss' };
  }

  /** "Password spraying comes back in 4d." */
  get comesBack(): string {
    const f = this.fam(), s = this.state(), c = this.card();
    if (!f || !s || !c) return '';
    const wait = c.due - Date.now();
    return `${factLabel(f, s.fact)} comes back ${wait <= 0 ? 'now' : `in ${formatDelay(wait)}`}.`;
  }

  private answer(a: ExamAnswer) {
    const f = this.fam(), s = this.state();
    if (f && s && !s.checked) this.save(f, { ...s, answer: a });
  }

  private save(f: DrillFamily, s: DrillState) { this.progress.setLessonWork(DRILL_SLUG, drillCurrentKey(f), s); }
}
