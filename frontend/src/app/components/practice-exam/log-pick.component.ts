import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { LogQuestion } from '../../models/exam.model';
import { logLine } from './exhibit-text';
import { GuessToggleComponent } from '../guess-toggle/guess-toggle.component';
import { attackOrder } from '../../utils/exam-engine';

/** Gives each log viewer's attack type label its own id. */
let nextId = 0;

/**
 * The answer area of a log PBQ: the log as it would appear on screen, each line a toggle, and the attack type as a
 * list below it, as on the real exam. Used by the practice exam.
 */
@Component({
  selector: 'app-log-pick',
  standalone: true,
  imports: [MatIconModule, GuessToggleComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <figure class="window">
      <figcaption><mat-icon aria-hidden="true">receipt_long</mat-icon><span>{{ question().source }}</span></figcaption>
      @if (question().header; as header) { <div class="fields">{{ header }}</div> }
      <ol class="lines" role="group" [attr.aria-label]="question().source + ': select the malicious lines'">
        @for (l of parsed(); track $index; let i = $index) {
          <li [class.guessable]="guessable()">
            <button type="button" class="line" [class.on]="selected().includes(i)" [class.guess]="guessed().includes(i)" [attr.aria-pressed]="selected().includes(i)"
              [disabled]="disabled()" (click)="toggled.emit(i)">
              <span class="n" aria-hidden="true">{{ i + 1 }}</span>
              <span class="t">@for (p of l.parts; track $index) {@if (p.k) {<span [class]="p.k">{{ p.t }}</span>} @else {{{ p.t }}}}</span>
            </button>
            @if (guessable()) {
              <span class="lguess">
                @if (selected().includes(i)) { <app-guess-toggle compact [on]="guessed().includes(i)" [disabled]="disabled()" [part]="'line ' + (i + 1)" (toggled)="guessToggled.emit(i)" /> }
              </span>
            }
          </li>
        }
      </ol>
    </figure>
    <div class="attack" [class.guess]="guessed().includes(attackPart())">
      <span [id]="labelId">Attack type</span>
      <select [value]="attack() ?? ''" [disabled]="disabled()" [attr.aria-labelledby]="labelId" (change)="attackPicked.emit(+$any($event.target).value)">
        <option value="" disabled [selected]="attack() === undefined">Select</option>
        @for (oi of shown(); track oi) { <option [value]="oi" [selected]="attack() === oi">{{ question().attacks[oi].text }}</option> }
      </select>
      @if (guessable()) { <app-guess-toggle compact [on]="guessed().includes(attackPart())" [disabled]="disabled()" part="the attack type" (toggled)="guessToggled.emit(attackPart())" /> }
    </div>
  `,
  styleUrl: './log-pick.component.scss',
})
export class LogPickComponent {
  readonly labelId = `attack-type-${++nextId}`;
  readonly question = input.required<LogQuestion>();
  /** Indexes of the selected lines. */
  readonly selected = input<number[]>([]);
  /** Index of the attack picked, if any. */
  readonly attack = input<number | undefined>(undefined);
  /** Display order of the attack types (indexes into `attacks`). */
  readonly order = input<number[]>([]);
  /**
   * The order given, unless it names choices this question does not have (an exam saved while logs listed more
   * attack types): then the choices as stored, No attack detected last.
   */
  readonly shown = computed(() => {
    const attacks = this.question().attacks, order = this.order();
    return order.every(i => i >= 0 && i < attacks.length) ? order : attackOrder(attacks, xs => xs);
  });
  readonly disabled = input(false);
  /** Each selected line and the attack type get their own "I'm guessing" toggle. */
  readonly guessable = input(false);
  /** Parts marked as guesses: line indexes, and attackPart() for the attack type. */
  readonly guessed = input<readonly number[]>([]);

  readonly toggled = output<number>();
  readonly attackPicked = output<number>();
  readonly guessToggled = output<number>();

  /** The attack type's part number comes after the lines, as in the grade (see hasGuessParts). */
  readonly attackPart = computed(() => this.question().lines.length);

  readonly parsed = computed(() => this.question().lines.map(l => logLine(l.text)));
}
