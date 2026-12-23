import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { CliQuestion, InvestigateQuestion } from '../../../models/exam.model';
import { ExamAnswer, gradeQuestion, isAnswered } from '../../../utils/exam-engine';
import '../../../utils/cli-check';
import { CliPbqComponent } from '../../practice-exam/cli-pbq.component';
import { InvestigateComponent } from '../../practice-exam/investigate.component';
import { LessonWork } from '../lesson-work.service';

interface Saved { a: ExamAnswer; checked?: boolean }

/**
 * A terminal lab in a lesson: a Linux command task list or a network investigation, the same as the exam's PBQs,
 * with a Check button that marks each part and explains it. The answer, the terminal's commands and what is open
 * are saved with the lesson, so a refresh changes nothing.
 */
@Component({
  selector: 'app-term-lab',
  standalone: true,
  imports: [MatIconModule, CliPbqComponent, InvestigateComponent],
  template: `
    @let q = question();
    <div class="w">
    <div class="head"><span class="title"><mat-icon aria-hidden="true">{{ q.kind === 'cli' ? 'terminal' : 'travel_explore' }}</mat-icon> {{ title() }}</span></div>
    @if (q.scenario) { <p class="intro">{{ q.scenario }}</p> }
    <p class="stem">{{ q.stem }}</p>
    @if (q.kind === 'cli' && !checked()) { <p class="how">Type each answer in its box and press Run to see what it prints. Check, after the last task, marks them all.</p> }
    @if (q.kind === 'cli') {
      <app-cli-pbq [question]="q" [picks]="answer().picks ?? []" [runs]="answer().runs?.[''] ?? []" [disabled]="checked()"
        (picked)="setPick($event.index, $event.value)" (ranChange)="setRuns('', $event)" />
    } @else {
      <app-investigate [question]="q" [picks]="answer().picks ?? []" [lines]="answer().lines ?? []" [runs]="answer().runs ?? {}"
        [open]="answer().open ?? []" [view]="answer().view ?? ''" [disabled]="checked()"
        (picked)="setPick($event.index, $event.value)" (flowToggled)="toggleFlow($event)" (ranChange)="setRuns($event.host, $event.runs)"
        (openChange)="patch({ open: $event })" (viewChange)="patch({ view: $event })" />
    }
    @if (!checked()) {
      <div class="controls"><button type="button" class="btn primary" [attr.aria-disabled]="!ready()" (click)="ready() && setChecked(true)">Check</button>
        @if (!ready()) { <span class="todo">Answer every part first.</span> }</div>
    } @else {
      @let g = grade();
      <p class="score" [class.full]="g.correct"><mat-icon aria-hidden="true">{{ g.correct ? 'check_circle' : 'info' }}</mat-icon>
        {{ right() }} of {{ g.parts.length }} right</p>
      <ul class="parts">
        @for (p of g.parts; track $index) {
          <li [class.ok]="p.ok">
            <div class="ph"><mat-icon aria-hidden="true">{{ p.ok ? 'check' : 'close' }}</mat-icon><strong [class.code]="p.code">{{ p.label }}</strong></div>
            @if (p.ok) { <p class="pa" [class.code]="p.mono">{{ p.expected }}</p> }
            @else {
              <p class="pa"><span class="lbl">You:</span> <span [class.code]="p.mono">{{ p.given }}</span></p>
              <p class="pa"><span class="lbl">Correct:</span> <span [class.code]="p.mono">{{ p.expected }}</span></p>
            }
            <p class="why" [class.good]="p.ok" [class.bad]="!p.ok">@if (p.miss) { <span class="miss"><strong>What went wrong:</strong> {{ p.miss }}</span><span class="miss-why"><strong>Why this answer:</strong> {{ p.why }}</span> } @else { {{ p.why }} }</p>
          </li>
        }
      </ul>
      <div class="controls"><button type="button" class="btn" (click)="reset()"><mat-icon aria-hidden="true">replay</mat-icon> Start again</button></div>
    }
    </div>
  `,
  styleUrls: ['./_widget.scss', './term-lab.component.scss'],
})
export class TermLabComponent implements OnInit {
  private work = inject(LessonWork);
  readonly title = input.required<string>();
  readonly question = input.required<CliQuestion | InvestigateQuestion>();
  private readonly key = computed(() => `termlab:${this.question().id}`);

  private readonly saved = signal<Saved>({ a: {} });

  readonly answer = computed(() => this.saved().a);
  readonly checked = computed(() => !!this.saved().checked);
  readonly ready = computed(() => isAnswered(this.question(), this.answer()));
  readonly grade = computed(() => gradeQuestion(this.question(), this.answer()));
  readonly right = computed(() => this.grade().parts.filter(p => p.ok).length);

  /** The lesson sets its slug before its blocks are drawn, so the saved work is there to read. */
  ngOnInit() { this.saved.set(this.work.get<Saved>(this.key()) ?? { a: {} }); }

  private load(): Saved { return this.saved(); }

  private write(next: Saved) {
    this.saved.set(next);
    this.work.set(this.key(), next);
  }

  patch(part: Partial<ExamAnswer>) { const s = this.load(); this.write({ ...s, a: { ...s.a, ...part } }); }

  setPick(i: number, value: string) {
    const picks = [...(this.load().a.picks ?? [])];
    picks[i] = value;
    this.patch({ picks });
  }

  toggleFlow(i: number) {
    const lines = new Set(this.load().a.lines ?? []);
    if (lines.has(i)) lines.delete(i); else lines.add(i);
    this.patch({ lines: [...lines].sort((x, y) => x - y) });
  }

  setRuns(host: string, runs: string[]) { this.patch({ runs: { ...(this.load().a.runs ?? {}), [host]: runs } }); }

  setChecked(on: boolean) { this.write({ ...this.load(), checked: on }); }

  /** Clears the answers and the check, and keeps the terminal history: the commands were the learner's practice. */
  reset() { const s = this.load(); this.write({ a: { runs: s.a.runs } }); }
}
