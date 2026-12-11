import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { LessonWork } from '../lesson-work.service';
import {
  ATTACK, CODE, DEFENCES, Defence, End, FIXED, Layout, MEM_LEN, NAME_LEN, OVERFLOW_MISSIONS, OverflowMission, ROLE_LEN, Run,
  addressAt, overflowMissions, randomLayout, run, write,
} from './overflow';

interface Attempt { input: string; defences: Defence[]; end: End; admin: boolean }
interface Saved { input: string; defences: Defence[]; done: OverflowMission[]; log: Attempt[] }

const END_TEXT: Record<End, string> = { menu: 'signed in', crash: 'crashed', dep: 'stopped by DEP', missed: 'missed (ASLR)', takeover: 'taken over' };

/** Type a name into a sign-in service and watch it fill an 8-character box in memory, and what lies past it. */
@Component({
  selector: 'app-overflow',
  standalone: true,
  imports: [MatIconModule, FormsModule],
  template: `
    <section class="w" aria-label="Buffer overflow lab">
      <header class="head">
        <div class="title"><mat-icon aria-hidden="true">memory</mat-icon> Overfill the name box</div>
        <div class="count" aria-live="polite">{{ done.length }} of {{ missions.length }} missions</div>
      </header>
      <p class="intro">The sign-in service copies your name into an 8-character box. Your role and the address it returns to sit right after it.</p>

      <ol class="missions">
        @for (m of missions; track m.id) {
          <li [class.done]="done.includes(m.id)"><mat-icon aria-hidden="true">{{ done.includes(m.id) ? 'check_circle' : 'radio_button_unchecked' }}</mat-icon> {{ m.text }}</li>
        }
      </ol>

      <div class="mem" role="img" [attr.aria-label]="memLabel">
        <div class="grp">
          <span class="g-l">Name box · {{ layout.box }}</span>
          <span class="cells">@for (c of mem.name; track $index) { <span class="cell" [class.ins]="c === code">{{ c }}</span> }</span>
        </div>
        <div class="grp">
          <span class="g-l">Role · {{ addr(8) }}</span>
          <span class="cells">@for (c of mem.role; track $index) { <span class="cell" [class.over]="$index < mem.spilled" [class.ins]="c === code">{{ c }}</span> }</span>
        </div>
        <div class="grp">
          <span class="g-l">Return to · {{ addr(13) }}</span>
          <span class="cells">@for (c of mem.ret; track $index) { <span class="cell" [class.over]="$index + roleLen < mem.spilled" [class.ins]="c === code">{{ c }}</span> }</span>
        </div>
        @if (mem.cut) {
          <div class="grp">
            <span class="g-l">Left out</span>
            <span class="cells">@for (c of leftOut; track $index) { <span class="cell cut" [class.ins]="c === code">{{ c }}</span> }</span>
          </div>
        }
      </div>
      <div class="key">Menu code at {{ layout.menu }}@if (aslrOn) { · ASLR moves both addresses every start }</div>

      <div class="cols">
        <div class="panel">
          <form class="box" (ngSubmit)="go()">
            <label class="lbl" for="of-name">Name</label>
            <div class="row">
              <input id="of-name" name="name" class="mono" [(ngModel)]="input" (ngModelChange)="edited()" [attr.maxlength]="maxLen" placeholder="Sam" autocomplete="off" spellcheck="false" />
              <button type="submit" class="btn primary"><mat-icon aria-hidden="true">login</mat-icon> Sign in</button>
            </div>
          </form>
          <button type="button" class="btn go" (click)="replay()"><mat-icon aria-hidden="true">history</mat-icon> Replay the attacker's request</button>
          @if (result; as r) {
            <div class="card" [class.ok]="bad(r)" [class.no]="good(r)" aria-live="polite">
              <ol class="steps">
                @for (s of r.steps; track $index) { <li><span class="s-l">{{ s.label }}</span><span>{{ s.value }}</span></li> }
              </ol>
              <div class="status"><strong>{{ r.status }}</strong></div>
            </div>
          }
        </div>
        <fieldset class="panel">
          <legend>Defences</legend>
          @for (d of defenceList; track d.id) {
            <label class="opt" [class.on]="defences.includes(d.id)">
              <input type="checkbox" [checked]="defences.includes(d.id)" (change)="toggle(d.id)" />
              <span class="body"><span class="nm">{{ d.name }}</span><span class="sub">{{ d.sub }}</span></span>
            </label>
          }
        </fieldset>
      </div>

      @if (log.length) {
        <div class="log-h"><span>Sign-ins, newest first</span><span class="spacer"></span><button type="button" class="btn ghost" (click)="reset()">Start over</button></div>
        <ol class="log compact">
          @for (a of recent; track $index) {
            <li><button type="button" class="again mono" (click)="putBack(a)" title="Put this name and these defences back">{{ a.input || '(blank)' }}</button>
              <span class="defs">{{ defNames(a.defences) }} · {{ endText(a) }}</span></li>
          }
        </ol>
      }

      @if (done.length === missions.length) {
        <div class="result" role="status"><mat-icon aria-hidden="true">emoji_events</mat-icon>
          <span><strong>All seven.</strong> A buffer overflow writes past a fixed-size box into the memory next to it: it can change data, crash the program or run the attacker's instructions. DEP and ASLR only stop the instructions running, so the service still crashes and nearby data still changes. Bounds checking stops the overflow itself, and memory-safe languages check every write for you.</span>
        </div>
      }
    </section>
  `,
  styleUrls: ['./forgery.component.scss', './sim.scss'],
  styles: [`
    .mem { display: flex; flex-wrap: wrap; gap: 8px 10px; margin: 0 0 4px; }
    .grp { display: grid; gap: 3px; min-width: 0; }
    .g-l { font-size: 11px; font-weight: 800; letter-spacing: .3px; color: var(--c-text-2); white-space: nowrap; }
    .cells { display: flex; gap: 2px; }
    .cell { width: 20px; height: 26px; display: inline-flex; align-items: center; justify-content: center; border-radius: 4px;
      border: 1px solid var(--c-border-dark); background: var(--c-surface); color: var(--c-text);
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 13px; font-weight: 700;
      &.over { background: var(--c-error-light); border-color: var(--c-error); }
      &.ins { color: var(--c-accent-solid); }
      &.cut { background: var(--c-surface-2); color: var(--c-text-2); text-decoration: line-through; border-style: dashed; } }
    .key { font-size: 12px; color: var(--c-text-2); margin: 0 0 10px; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
    .row input { min-width: 0; flex: 1; }
  `],
})
export class OverflowComponent implements OnInit {
  private work = inject(LessonWork, { optional: true });
  readonly missions = OVERFLOW_MISSIONS;
  readonly defenceList = DEFENCES;
  readonly code = CODE;
  readonly roleLen = ROLE_LEN;
  readonly maxLen = MEM_LEN;

  input = 'Sam';
  defences: Defence[] = [];
  layout: Layout = FIXED;
  done: OverflowMission[] = [];
  log: Attempt[] = [];
  result?: Run;

  ngOnInit() {
    const s = this.work?.get<Saved>('overflow');
    if (!s) return;
    const ids = DEFENCES.map(d => d.id);
    const defs = (x: unknown) => (Array.isArray(x) ? x : []).filter((d): d is Defence => ids.includes(d));
    if (typeof s.input === 'string') this.input = Array.from(s.input).slice(0, MEM_LEN).join('');
    this.defences = defs(s.defences);
    this.layout = this.aslrOn ? randomLayout() : FIXED;
    this.done = (Array.isArray(s.done) ? s.done : []).filter(id => OVERFLOW_MISSIONS.some(m => m.id === id));
    this.log = (Array.isArray(s.log) ? s.log : []).filter(a => typeof a?.input === 'string' && typeof a?.end === 'string' && a.end in END_TEXT)
      .map(a => ({ ...a, defences: defs(a.defences) })).slice(-8);
    const last = this.log[this.log.length - 1];
    if (last && last.input === this.input && this.same(last.defences)) this.result = run(this.input, this.defences, this.layout);
  }

  get aslrOn() { return this.defences.includes('aslr'); }
  get mem() { return write(this.input, this.defences, this.layout); }
  get leftOut() { return Array.from(this.input).slice(NAME_LEN, MEM_LEN); }
  get recent() { return [...this.log].reverse(); }
  get memLabel() {
    const m = this.mem;
    return `Name box: ${m.name.join('') || 'empty'}. Role: ${m.role.join('')}. Return address: ${m.ret.join('')}.`;
  }
  addr(offset: number) { return addressAt(this.layout, offset); }
  bad(r: Run) { return r.end === 'crash' || r.end === 'takeover' || r.admin; }
  good(r: Run) { return r.end === 'menu' && !r.admin; }
  defNames(d: Defence[]) { return d.length ? DEFENCES.filter(x => d.includes(x.id)).map(x => x.name.split(' (')[0]).join(', ') : 'no defences'; }
  endText(a: Attempt) { return a.admin && a.end === 'menu' ? 'admin' : END_TEXT[a.end]; }
  private same(d: Defence[]) { return d.length === this.defences.length && d.every(x => this.defences.includes(x)); }

  edited() { this.result = undefined; this.save(); }

  toggle(d: Defence) {
    this.defences = this.defences.includes(d) ? this.defences.filter(x => x !== d) : DEFENCES.map(x => x.id).filter(x => x === d || this.defences.includes(x));
    this.layout = this.aslrOn ? randomLayout() : FIXED;
    this.result = undefined;
    this.save();
  }

  /** Each sign-in is a fresh start of the service, so ASLR picks new addresses for it. */
  go() {
    const input = Array.from(this.input).slice(0, MEM_LEN).join('');
    this.input = input;
    if (this.aslrOn) this.layout = randomLayout();
    const r = run(input, this.defences, this.layout);
    this.result = r;
    const got = overflowMissions(input, this.defences, r);
    this.done = OVERFLOW_MISSIONS.map(m => m.id).filter(id => got.includes(id) || this.done.includes(id));
    this.log = [...this.log, { input, defences: [...this.defences], end: r.end, admin: r.admin }].slice(-8);
    this.save();
  }

  replay() { this.input = ATTACK; this.go(); }

  putBack(a: Attempt) {
    this.input = a.input;
    this.defences = [...a.defences];
    this.layout = this.aslrOn ? randomLayout() : FIXED;
    this.result = undefined;
    this.save();
  }

  reset() {
    this.input = 'Sam'; this.defences = []; this.layout = FIXED; this.done = []; this.log = []; this.result = undefined;
    this.work?.clear('overflow');
  }

  save() { this.work?.set('overflow', { input: this.input, defences: this.defences, done: this.done, log: this.log }); }
}
