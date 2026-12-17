import { ChangeDetectionStrategy, Component, ViewChild, computed, input, output, untracked } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { CliQuestion } from '../../models/exam.model';
import { GuessToggleComponent } from '../guess-toggle/guess-toggle.component';
import { SocTerminalComponent } from '../soc/terminal.component';
import { WELCOME, hostSession, withRun } from './host-terminal';

/**
 * The answer area of a Linux command PBQ: a terminal on the host to try things in, and the tasks, each answered by
 * typing a command (Run shows what it prints) or by picking one from a list. Typed answers are marked by what they do,
 * so any command that does the job counts.
 */
@Component({
  selector: 'app-cli-pbq',
  standalone: true,
  imports: [MatIconModule, GuessToggleComponent, SocTerminalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (s of [session()]; track question().id) {
      <app-soc-terminal class="cli-term" [shell]="s.host.shell" [saved]="s.saved" [hostName]="question().world.host" [welcome]="welcome"
        (ran)="ranChange.emit(withRun(runs(), $event.line))" />
    }
    <ol class="tasks">
      @for (t of question().tasks; track $index; let i = $index) {
        <li class="task" [class.guess]="guessed().includes(i)">
          <span class="tnum" aria-hidden="true">{{ i + 1 }}</span>
          <div class="tbody">
            <p class="tprompt" [id]="ids + '-' + i">{{ t.prompt }}</p>
            @if (t.options) {
              <select class="mono" [value]="pickAt(i)" [disabled]="disabled()" [attr.aria-labelledby]="ids + '-' + i"
                (change)="picked.emit({ index: i, value: $any($event.target).value })">
                <option value="" disabled [selected]="!picks()[i]">Select a command</option>
                @for (o of sorted()[i]; track o) { <option [value]="o" [selected]="picks()[i] === o">{{ o }}</option> }
              </select>
            } @else {
              <div class="typed">
                <span class="ps mono" aria-hidden="true">$</span>
                <input class="mono" type="text" [value]="pickAt(i)" [disabled]="disabled()" placeholder="Type the command" maxlength="300"
                  autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" [attr.aria-labelledby]="ids + '-' + i"
                  (input)="picked.emit({ index: i, value: $any($event.target).value })" (keydown.enter)="run(i)" />
                <button type="button" class="run" [disabled]="!pickAt(i).trim()" (click)="run(i)" [attr.aria-label]="'Run the command for task ' + (i + 1)">
                  <mat-icon aria-hidden="true">play_arrow</mat-icon> Run
                </button>
              </div>
            }
          </div>
          @if (guessable() && picks()[i]) {
            <app-guess-toggle compact class="tguess" [on]="guessed().includes(i)" [disabled]="disabled()" [part]="'task ' + (i + 1)" (toggled)="guessToggled.emit(i)" />
          }
        </li>
      }
    </ol>
  `,
  styleUrl: './cli-pbq.component.scss',
})
export class CliPbqComponent {
  private static next = 0;
  readonly ids = `cli-${++CliPbqComponent.next}`;
  readonly welcome = WELCOME;
  readonly withRun = withRun;

  readonly question = input.required<CliQuestion>();
  /** One answer per task: the command typed, or the option picked. */
  readonly picks = input<string[]>([]);
  /** A task's answer so far; tasks not yet answered have no entry. */
  pickAt = (i: number): string => this.picks()[i] ?? '';
  /** Commands run in the terminal so far, replayed when the question opens again. */
  readonly runs = input<string[]>([]);
  readonly disabled = input(false);
  readonly guessable = input(false);
  readonly guessed = input<readonly number[]>([]);

  readonly picked = output<{ index: number; value: string }>();
  readonly ranChange = output<string[]>();
  readonly guessToggled = output<number>();

  @ViewChild(SocTerminalComponent) private term?: SocTerminalComponent;

  /** A fresh host for each question, with the saved commands run again. Later commands are the terminal's own. */
  readonly session = computed(() => {
    const q = this.question();
    return untracked(() => hostSession(q.world, this.runs()));
  });

  /** Picked commands in alphabetical order: the data lists the right one first. */
  readonly sorted = computed(() => this.question().tasks.map(t => [...(t.options ?? [])].sort((a, b) => a.localeCompare(b))));

  /** Runs a typed answer in the terminal, so the learner sees what it prints. */
  run(i: number) {
    const cmd = this.picks()[i]?.trim();
    if (!cmd || !this.term) return;
    this.term.value = cmd;
    this.term.submit();
    this.term.focus();
  }
}
