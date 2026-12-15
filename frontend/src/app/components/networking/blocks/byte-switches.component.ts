import { Component, OnInit, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { LessonWork } from '../lesson-work.service';

/** What each of an octet's 8 switches is worth, left to right. */
export const SWITCH_VALUES = [128, 64, 32, 16, 8, 4, 2, 1] as const;

/** The number a row of switches makes: the values of the switches that are on, added up. */
export const byteValue = (on: readonly boolean[]) => on.reduce((n, b, i) => n + (b ? SWITCH_VALUES[i] : 0), 0);

/** The switches for a number from 0 to 255. */
export const byteSwitches = (n: number) => SWITCH_VALUES.map(v => (n & v) !== 0);

/** One octet as 8 switches with their values: flip them and watch the number they make. */
@Component({
  selector: 'app-byte-switches',
  standalone: true,
  imports: [MatIconModule],
  template: `
    <section class="bytes" aria-label="Eight switches make one octet">
      <div class="title"><mat-icon aria-hidden="true">toggle_on</mat-icon> Try it: flip the switches</div>
      <div class="row" role="group" aria-label="Switches worth 128 down to 1">
        @for (v of values; track v; let i = $index) {
          <button type="button" class="sw" [class.on]="on[i]" [attr.aria-pressed]="on[i]"
            [attr.aria-label]="'Switch worth ' + v" (click)="flip(i)">
            <span class="val">{{ v }}</span>
            <span class="bit">{{ on[i] ? 1 : 0 }}</span>
          </button>
        }
      </div>
      <p class="sum" aria-live="polite"><code>{{ pattern }}</code> = {{ working }}<strong>{{ value }}</strong></p>
    </section>
  `,
  styles: [`
    :host { display: block; margin: 18px 0; }
    .bytes { border: 1px solid var(--c-border); border-radius: var(--r-lg); background: var(--c-surface); padding: 16px 18px; }
    .title { display: flex; align-items: center; gap: 8px; font-weight: 700; font-size: 15px; color: var(--c-primary); margin-bottom: 12px; }
    .title mat-icon { color: var(--c-accent); }
    .row { display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 6px; }
    .sw {
      font: inherit; display: flex; flex-direction: column; align-items: center; gap: 2px; min-width: 0; padding: 8px 0;
      border-radius: 10px; border: 2px solid var(--c-border-dark); background: var(--c-surface-2); color: var(--c-text); cursor: pointer;
    }
    .sw:hover { border-color: var(--c-accent); }
    .sw:focus-visible { outline: 2px solid var(--c-accent); outline-offset: 2px; }
    .sw.on { background: var(--c-accent-solid); border-color: var(--c-accent-solid); color: var(--c-on-accent); }
    .val { font-size: 12px; font-weight: 700; color: var(--c-text-2); }
    .sw.on .val { color: var(--c-on-accent); }
    .bit { font-family: 'Courier New', monospace; font-size: 20px; font-weight: 800; }
    .sum { margin: 12px 0 0; font-size: 15px; line-height: 1.6; color: var(--c-text); overflow-wrap: anywhere; }
    .sum code { font-family: 'Courier New', monospace; font-size: 16px; font-weight: 700; letter-spacing: .5px; }
    @media (max-width: 420px) {
      .bytes { padding: 14px 12px; }
      .row { gap: 4px; }
      .val { font-size: 11px; }
      .bit { font-size: 17px; }
    }
  `],
})
export class ByteSwitchesComponent implements OnInit {
  private work = inject(LessonWork, { optional: true });
  private static readonly KEY = 'bytes';

  readonly values = SWITCH_VALUES;
  /** Starts at 11000000, the 192 in a /26 mask. */
  on = byteSwitches(192);

  ngOnInit() {
    const saved = this.work?.get<number>(ByteSwitchesComponent.KEY);
    if (typeof saved === 'number' && saved >= 0 && saved <= 255) this.on = byteSwitches(saved);
  }

  get value() { return byteValue(this.on); }
  get pattern() { return this.on.map(b => (b ? '1' : '0')).join(''); }
  /** "128 + 64 = " before the total, when more than one switch is on. */
  get working() {
    const parts = SWITCH_VALUES.filter((_, i) => this.on[i]);
    return parts.length > 1 ? `${parts.join(' + ')} = ` : '';
  }

  flip(i: number) {
    this.on = this.on.map((b, j) => (j === i ? !b : b));
    this.work?.set(ByteSwitchesComponent.KEY, this.value);
  }
}
