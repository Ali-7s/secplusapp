import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { LogQuestion } from '../../models/exam.model';
import { logLine } from './exhibit-text';

/**
 * The answer area of a log PBQ: the log as it would appear on screen, each line a toggle, and the attack type as a
 * list below it, as on the real exam. Used by the practice exam.
 */
@Component({
  selector: 'app-log-pick',
  standalone: true,
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <figure class="window">
      <figcaption><mat-icon aria-hidden="true">receipt_long</mat-icon><span>{{ question().source }}</span></figcaption>
      <ol class="lines" role="group" [attr.aria-label]="question().source + ': select the malicious lines'">
        @for (l of parsed(); track $index; let i = $index) {
          <li>
            <button type="button" class="line" [class.on]="selected().includes(i)" [attr.aria-pressed]="selected().includes(i)"
              [disabled]="disabled()" (click)="toggled.emit(i)">
              <span class="n" aria-hidden="true">{{ i + 1 }}</span>
              <span class="t">@for (p of l.parts; track $index) {@if (p.k) {<span [class]="p.k">{{ p.t }}</span>} @else {{{ p.t }}}}</span>
            </button>
          </li>
        }
      </ol>
    </figure>
    <label class="attack">
      <span>Attack type</span>
      <select [value]="attack() ?? ''" [disabled]="disabled()" (change)="attackPicked.emit(+$any($event.target).value)">
        <option value="" disabled [selected]="attack() === undefined">Select</option>
        @for (oi of order(); track oi) { <option [value]="oi" [selected]="attack() === oi">{{ question().attacks[oi].text }}</option> }
      </select>
    </label>
  `,
  styleUrl: './log-pick.component.scss',
})
export class LogPickComponent {
  readonly question = input.required<LogQuestion>();
  /** Indexes of the selected lines. */
  readonly selected = input<number[]>([]);
  /** Index of the attack picked, if any. */
  readonly attack = input<number | undefined>(undefined);
  /** Display order of the attack types (indexes into `attacks`). */
  readonly order = input<number[]>([]);
  readonly disabled = input(false);

  readonly toggled = output<number>();
  readonly attackPicked = output<number>();

  readonly parsed = computed(() => this.question().lines.map(l => logLine(l.text)));
}
