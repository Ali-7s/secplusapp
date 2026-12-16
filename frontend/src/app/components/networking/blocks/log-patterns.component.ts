import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ExhibitComponent, ExhibitSource } from '../../practice-exam/exhibit.component';
import { LogPattern } from '../networking.model';
import { MdPipe } from './md.pipe';

/** Attack patterns to recognize in logs: what to look for, an example excerpt shown as the exam shows logs, and what it is. */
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
          <p class="is"><mat-icon aria-hidden="true">arrow_forward</mat-icon><span [innerHTML]="x.is | md"></span></p>
        </li>
      }
    </ol>
  `,
  styles: [`
    :host { display: block; margin: 16px 0 20px; }
    .pats { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; }
    li { border: 1px solid var(--c-border); border-radius: var(--r-md); background: var(--c-surface); padding: 12px 14px; }
    .pattern { margin: 0 0 8px; font-size: 14.5px; line-height: 1.5; color: var(--c-text); }
    .is { margin: 8px 0 0; display: flex; gap: 6px; align-items: flex-start; font-size: 14.5px; line-height: 1.5; color: var(--c-text); }
    .is mat-icon { flex: none; width: 18px; height: 18px; font-size: 18px; margin-top: 2px; color: var(--c-accent); }
    @media (max-width: 600px) { li { padding: 10px; } }
  `],
})
export class LogPatternsComponent {
  readonly items = input.required<LogPattern[]>();
  readonly sources = computed<ExhibitSource[]>(() =>
    this.items().map(x => ({ blocks: [{ kind: 'text', style: 'log', title: x.source, text: x.log.join('\n') }] })));
}
