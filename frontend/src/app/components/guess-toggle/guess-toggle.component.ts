import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

/**
 * "I'm guessing": ticked before answering a multiple choice question. A right answer marked as a guess still
 * scores, but the app remembers it as not known yet, so a lucky guess never counts as learned. `compact` is the
 * icon-only version for one part of a question (a rule, a prompt, a pick); `part` names that part for screen readers.
 */
@Component({
  selector: 'app-guess-toggle',
  standalone: true,
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" class="guess" [class.on]="on()" [class.compact]="compact()" [attr.aria-pressed]="on()" [disabled]="disabled()"
      [attr.aria-label]="label()" [title]="title()"
      (click)="toggled.emit(); $event.stopPropagation()">
      <mat-icon aria-hidden="true">{{ on() ? 'help' : 'help_outline' }}</mat-icon>
      @if (!compact()) { <span>I'm guessing</span> }
    </button>
  `,
  styles: [`
    :host { display: inline-flex; }
    .guess {
      display: inline-flex; align-items: center; gap: 5px; height: 32px; padding: 0 12px 0 9px; border-radius: 16px;
      border: 1px solid var(--c-border-dark); background: var(--c-surface); color: var(--c-text-2);
      font: inherit; font-size: 13px; font-weight: 600; cursor: pointer; white-space: nowrap;
      transition: background .15s, border-color .15s, color .15s;
    }
    .guess mat-icon { font-size: 18px; width: 18px; height: 18px; }
    .guess:hover:not(:disabled) { border-color: var(--c-warning); color: var(--c-text); }
    .guess.on { background: var(--c-warning-light); border-color: var(--c-warning); color: var(--c-text); }
    .guess.on mat-icon { color: var(--c-warning); }
    .guess.compact { width: 32px; padding: 0; justify-content: center; }
    .guess.compact:not(.on) { border-color: var(--c-border); background: transparent; color: var(--c-muted); }
    .guess:disabled { cursor: default; opacity: .6; }
    .guess:focus-visible { outline: 2px solid var(--c-accent); outline-offset: 2px; }
    @media (prefers-reduced-motion: reduce) { .guess { transition: none; } }
  `],
})
export class GuessToggleComponent {
  readonly on = input(false);
  readonly disabled = input(false);
  readonly compact = input(false, { transform: booleanAttribute });
  /** What the compact toggle is for, read out after "I'm guessing" ("rule 2"). */
  readonly part = input('');
  readonly toggled = output<void>();

  /** The compact toggle has no text, so it says what it is for. */
  protected readonly label = computed(() => (this.compact() ? `I'm guessing ${this.part()}`.trim() : null));
  protected readonly title = computed(() => this.compact()
    ? 'I\'m guessing this one. If it is right, it still counts as not known yet.'
    : 'Tick this before answering if you are not sure. A right guess then counts as not known yet and comes back for review.');
}
