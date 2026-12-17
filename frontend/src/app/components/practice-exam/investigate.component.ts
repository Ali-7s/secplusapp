import { ChangeDetectionStrategy, Component, Injector, afterNextRender, computed, inject, input, output, viewChildren } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { InvHost, InvestigateQuestion } from '../../models/exam.model';
import { GuessToggleComponent } from '../guess-toggle/guess-toggle.component';
import { SocTerminalComponent } from '../soc/terminal.component';
import { ExhibitComponent, ICONS } from './exhibit.component';
import { logLine } from './exhibit-text';
import { HostSession, WELCOME, hostSession, withRun } from './host-terminal';
import { classified } from '../../utils/exam-engine';

/** Terminals open side by side at most, as on the real exam. */
const MAX_TERMINALS = 2;

/**
 * The answer area of an investigation PBQ: the network as zones of hosts. Clicking a host shows its logs, heuristic
 * findings and software; a host with a shell opens a terminal (two at most, side by side). Then the flows are picked,
 * the hosts are classified, or both.
 */
@Component({
  selector: 'app-investigate',
  standalone: true,
  imports: [MatIconModule, GuessToggleComponent, SocTerminalComponent, ExhibitComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let q = question();
    <div class="map" role="group" aria-label="Network: select a host to see its details">
      @for (z of q.zones; track z.name; let first = $first) {
        <section class="zone" [class.outside]="first">
          <header><span class="zname">{{ z.name }}</span>@if (z.subnet) { <span class="mono zsub">{{ z.subnet }}</span> }</header>
          <div class="hosts">
            @for (h of hostsIn(z.name); track h.id) {
              <button type="button" class="host" [class.on]="view() === h.id" [attr.aria-pressed]="view() === h.id" (click)="viewChange.emit(view() === h.id ? '' : h.id)">
                <mat-icon class="hicon" aria-hidden="true">{{ icon(h) }}</mat-icon>
                <span class="htext">
                  <span class="hname">{{ h.name }}</span>
                  <span class="hip mono">{{ h.ip }}</span>
                  @if (h.role) { <span class="hrole">{{ h.role }}</span> }
                </span>
                @if (h.shell) { <mat-icon class="hterm" aria-label="Has a terminal">terminal</mat-icon> }
                @if (classOf(h)) { <span class="hclass">{{ classOf(h) }}</span> }
              </button>
            }
          </div>
        </section>
      }
    </div>

    @if (viewed(); as h) {
      <section class="detail" [attr.aria-label]="h.name + ' details'">
        <header>
          <mat-icon aria-hidden="true">{{ icon(h) }}</mat-icon>
          <strong>{{ h.name }}</strong><span class="mono dip">{{ h.ip }}</span>
          <span class="sp"></span>
          @if (h.shell) {
            <button type="button" class="dbtn" [disabled]="isOpen(h.id)" (click)="openTerminal(h.id)">
              <mat-icon aria-hidden="true">terminal</mat-icon> {{ isOpen(h.id) ? 'Terminal open' : 'Open terminal' }}
            </button>
          }
          <button type="button" class="dbtn icon" aria-label="Close the details" (click)="viewChange.emit('')"><mat-icon aria-hidden="true">close</mat-icon></button>
        </header>
        @if (h.panels.length) { <app-exhibit [source]="{ blocks: h.panels }" /> }
        @else { <p class="empty">Nothing recorded on this host. @if (h.shell) { Open its terminal to look around. } </p> }
      </section>
    }

    @if (open().length) {
      <div class="terms" [class.two]="open().length > 1">
        @for (id of open(); track id) {
          @let s = session(id);
          @if (s) {
            <div class="twin">
              <div class="tbar">
                <mat-icon aria-hidden="true">terminal</mat-icon><span class="mono">{{ hostById(id)?.name }}</span>
                <button type="button" class="tclose" [attr.aria-label]="'Close the terminal on ' + hostById(id)?.name" (click)="closeTerminal(id)"><mat-icon aria-hidden="true">close</mat-icon></button>
              </div>
              <app-soc-terminal class="tterm" [shell]="s.host.shell" [saved]="s.saved" [hostName]="hostById(id)?.shell?.host ?? id" [welcome]="welcome"
                (ran)="ranChange.emit({ host: id, runs: withRun(runsAt(id), $event.line) })" />
            </div>
          }
        }
      </div>
    }

    @if (q.flows; as f) {
      <figure class="window flows">
        <figcaption><mat-icon aria-hidden="true">swap_horiz</mat-icon><span>{{ f.source }}</span></figcaption>
        <ol class="lines" role="group" [attr.aria-label]="f.source + ': select the malicious flows'">
          @for (l of parsedFlows(); track $index; let i = $index) {
            <li [class.guessable]="guessable()">
              <button type="button" class="line" [class.on]="lines().includes(i)" [class.guess]="guessed().includes(flowPart(i))" [attr.aria-pressed]="lines().includes(i)"
                [disabled]="disabled()" (click)="flowToggled.emit(i)">
                <span class="n" aria-hidden="true">{{ i + 1 }}</span>
                <span class="t">@for (p of l.parts; track $index) {@if (p.k) {<span [class]="p.k">{{ p.t }}</span>} @else {{{ p.t }}}}</span>
              </button>
              @if (guessable()) {
                <span class="lguess">
                  @if (lines().includes(i)) { <app-guess-toggle compact [on]="guessed().includes(flowPart(i))" [disabled]="disabled()" [part]="'flow ' + (i + 1)" (toggled)="guessToggled.emit(flowPart(i))" /> }
                </span>
              }
            </li>
          }
        </ol>
      </figure>
    }

    @if (q.classes; as classes) {
      <div class="classify" role="group" aria-label="Classify each host">
        @for (i of toClassify(); track i; let k = $index) {
          @let h = q.hosts[i];
          <div class="crow" [class.guess]="guessed().includes(k)">
            <label class="clabel" [for]="ids + '-' + i"><span class="cname">{{ h.name }}</span> <span class="mono cip">{{ h.ip }}</span></label>
            <select [id]="ids + '-' + i" [value]="pickAt(i)" [disabled]="disabled()" (change)="picked.emit({ index: i, value: $any($event.target).value })">
              <option value="" disabled [selected]="!picks()[i]">Select</option>
              @for (c of classes; track c) { <option [value]="c" [selected]="picks()[i] === c">{{ c }}</option> }
            </select>
            @if (guessable()) {
              <span class="cguess">
                @if (picks()[i]) { <app-guess-toggle compact [on]="guessed().includes(k)" [disabled]="disabled()" [part]="h.name" (toggled)="guessToggled.emit(k)" /> }
              </span>
            }
          </div>
        }
      </div>
    }
  `,
  styleUrls: ['./log-pick.component.scss', './investigate.component.scss'],
})
export class InvestigateComponent {
  private static next = 0;
  readonly ids = `inv-${++InvestigateComponent.next}`;
  readonly welcome = WELCOME;
  readonly withRun = withRun;

  readonly question = input.required<InvestigateQuestion>();
  /** Classes picked, by host index. */
  readonly picks = input<string[]>([]);
  /** A host's class so far; hosts not yet classified have no entry. */
  pickAt = (i: number): string => this.picks()[i] ?? '';
  /** Flows selected as malicious. */
  readonly lines = input<number[]>([]);
  readonly runs = input<Record<string, string[]>>({});
  runsAt = (id: string): string[] => this.runs()[id] ?? [];
  /** Hosts with an open terminal, and the host whose details show. */
  readonly open = input<string[]>([]);
  readonly view = input('');
  readonly disabled = input(false);
  readonly guessable = input(false);
  /** Parts marked as guesses: the classified hosts first, then the flows (see gradeInvestigation). */
  readonly guessed = input<readonly number[]>([]);

  readonly picked = output<{ index: number; value: string }>();
  readonly flowToggled = output<number>();
  readonly ranChange = output<{ host: string; runs: string[] }>();
  readonly openChange = output<string[]>();
  readonly viewChange = output<string>();
  readonly guessToggled = output<number>();

  readonly toClassify = computed(() => classified(this.question()));
  readonly parsedFlows = computed(() => (this.question().flows?.lines ?? []).map(l => logLine(l.text)));
  readonly viewed = computed(() => this.question().hosts.find(h => h.id === this.view()) ?? null);

  /** One terminal session per host, built when it opens and kept while it stays open on this question. */
  private sessions = new Map<string, HostSession>();
  private sessionsFor = '';

  hostsIn(zone: string): InvHost[] { return this.question().hosts.filter(h => h.zone === zone); }
  hostById(id: string): InvHost | undefined { return this.question().hosts.find(h => h.id === id); }
  icon(h: InvHost): string { return ICONS[h.icon ?? 'server']; }
  isOpen(id: string): boolean { return this.open().includes(id); }
  flowPart(i: number): number { return this.toClassify().length + i; }

  classOf(h: InvHost): string {
    const i = this.question().hosts.indexOf(h);
    return h.answer ? this.pickAt(i) : '';
  }

  session(id: string): HostSession | undefined {
    const q = this.question();
    if (this.sessionsFor !== q.id) { this.sessions.clear(); this.sessionsFor = q.id; }
    let s = this.sessions.get(id);
    const world = this.hostById(id)?.shell;
    if (!s && world) { s = hostSession(world, this.runs()[id] ?? []); this.sessions.set(id, s); }
    return s;
  }

  private readonly injector = inject(Injector);
  private readonly terminals = viewChildren(SocTerminalComponent);

  /** Opens a host's terminal beside the other one; a third replaces the one opened first. */
  openTerminal(id: string) {
    if (this.isOpen(id)) return;
    const next = [...this.open(), id];
    for (const gone of next.slice(0, Math.max(0, next.length - MAX_TERMINALS))) this.sessions.delete(gone);
    this.openChange.emit(next.slice(-MAX_TERMINALS));
    // The new terminal is drawn last: put the cursor in it, scrolling it into view on a small screen.
    afterNextRender(() => {
      const term = this.terminals().at(-1);
      if (term) document.getElementById(term.inputId)?.focus();
    }, { injector: this.injector });
  }

  closeTerminal(id: string) {
    this.sessions.delete(id);
    this.openChange.emit(this.open().filter(x => x !== id));
  }
}
