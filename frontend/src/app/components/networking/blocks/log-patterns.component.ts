import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ExhibitComponent, ExhibitSource } from '../../practice-exam/exhibit.component';
import { LogPattern } from '../networking.model';
import { MdPipe } from './md.pipe';

/**
 * Logs to learn: what to look for, an example excerpt shown as the exam shows logs, optionally the line taken apart
 * piece by piece, and what it is.
 */
@Component({
  selector: 'app-log-patterns',
  standalone: true,
  imports: [MatIconModule, MdPipe, ExhibitComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ol class="pats">
      @for (x of items(); track $index) {
        <li>
          <p class="pattern" [innerHTML]="x.pattern | md"></p>
          <app-exhibit [source]="sources()[$index]" />
          @if (x.parts?.length) {
            <dl class="parts">
              @for (piece of x.parts; track $index) {
                <dt>{{ breakable(piece.log) }}</dt>
                <dd [innerHTML]="piece.means | md"></dd>
              }
            </dl>
          }
          <p class="is"><mat-icon aria-hidden="true">arrow_forward</mat-icon><span [innerHTML]="x.is | md"></span></p>
        </li>
      }
    </ol>
  `,
  styles: [`
    :host { display: block; margin: 16px 0 20px; }
    .pats { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; }
    li { border: 1px solid var(--c-border); border-radius: var(--r-md); background: var(--c-surface); padding: 12px 14px; }
    .pattern { margin: 0 0 8px; font-size: 14.5px; line-height: 1.5; color: var(--c-text); }
    .is { margin: 8px 0 0; display: flex; gap: 6px; align-items: flex-start; font-size: 14.5px; line-height: 1.5; color: var(--c-text); }
    .is mat-icon { flex: none; width: 18px; height: 18px; font-size: 18px; margin-top: 2px; color: var(--c-accent); }
    .parts { margin: 10px 0 0; display: grid; grid-template-columns: fit-content(42%) 1fr; gap: 6px 14px; font-size: 14px; line-height: 1.5; }
    .parts dt { font-family: 'Courier New', monospace; font-weight: 700; color: var(--c-accent-solid); overflow-wrap: anywhere; }
    .parts dd { margin: 0; color: var(--c-text); }
    @media (max-width: 600px) {
      li { padding: 10px; }
      .parts { grid-template-columns: 1fr; gap: 0; }
      .parts dd { margin-bottom: 8px; }
    }
  `],
})
export class LogPatternsComponent {
  readonly items = input.required<LogPattern[]>();
  /** Lets a long path wrap after a folder instead of in the middle of a name. */
  breakable(piece: string): string { return piece.replace(/[\\/]/g, '$&\u200B'); }
  readonly sources = computed<ExhibitSource[]>(() =>
    this.items().map(x => ({ blocks: [{ kind: 'text', style: 'log', title: x.source, text: x.log.join('\n') }] })));
}
