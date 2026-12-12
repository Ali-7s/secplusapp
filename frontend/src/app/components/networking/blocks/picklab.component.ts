import { Component, Input, OnInit, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { PickKind } from '../networking.model';
import { LessonWork } from '../lesson-work.service';
import { PickLabDef, PickOption, PickPanel, PickResult, pickClean, pickCost, pickMissions, pickStart, pickToggle, runPick } from './picklab';
import { PICKLABS } from './picklabs';

interface Saved { on: string[]; ran: boolean; done: string[] }

/** A "choose, then run" lab: options in panels, then a run of events that each show what the choices did. */
@Component({
  selector: 'app-picklab',
  standalone: true,
  imports: [MatIconModule],
  template: `
    <section class="w" [attr.aria-label]="def.aria">
      <header class="head">
        <div class="title"><mat-icon aria-hidden="true">{{ def.icon }}</mat-icon> {{ def.title }}</div>
        <div class="count" aria-live="polite">{{ done.length }} of {{ def.missions.length }} missions</div>
      </header>
      <p class="intro">{{ def.intro }}</p>

      <ol class="missions">
        @for (m of def.missions; track m.id) {
          <li [class.done]="done.includes(m.id)"><mat-icon aria-hidden="true">{{ done.includes(m.id) ? 'check_circle' : 'radio_button_unchecked' }}</mat-icon> {{ m.text }}</li>
        }
      </ol>

      <div class="flow">
        @for (pn of def.panels; track pn.name) {
          <fieldset class="panel">
            <legend class="lbl">{{ pn.name }}</legend>
            @if (pn.note) { <p class="pnote">{{ pn.note }}</p> }
            @if (pn.one) {
              <div class="choices" role="radiogroup" [attr.aria-label]="pn.name">
                @for (o of pn.options; track o.id) {
                  <button type="button" role="radio" class="choice" [class.on]="on.includes(o.id)" [attr.aria-checked]="on.includes(o.id)" (click)="toggle(o.id)">
                    <strong>{{ o.name }}</strong>{{ price(o, pn) }}@if (o.sub) {<span class="csub">: {{ o.sub }}</span>}
                  </button>
                }
              </div>
            } @else {
              @for (o of pn.options; track o.id) {
                <label class="check"><input type="checkbox" [checked]="on.includes(o.id)" (change)="toggle(o.id)" />
                  <span><strong>{{ o.name }}</strong>{{ price(o, pn) }}@if (o.sub) {: {{ o.sub }}}</span></label>
              }
            }
          </fieldset>
        }
      </div>

      <div class="controls">
        <button type="button" class="btn primary" (click)="run()"><mat-icon aria-hidden="true">{{ def.run.icon }}</mat-icon> {{ def.run.label }}</button>
        @if (def.budget) {
          <span class="state" aria-live="polite">Spent <strong [class.red]="cost > def.budget">\${{ cost }}k</strong> of \${{ def.budget }}k</span>
        }
        <span class="spacer"></span>
        <button type="button" class="btn ghost" (click)="reset()">Start over</button>
      </div>

      @if (results; as rs) {
        <div class="metrics">
          <div class="metric" [class.good]="handled === rs.length" [class.bad]="handled < rs.length"><span class="v">{{ handled }} of {{ rs.length }}</span><span class="l">{{ def.tally }}</span></div>
        </div>
        <ul class="items day">
          @for (r of rs; track r.event.id) {
            <li class="item" [class.good]="r.verdict !== 'missed'" [class.bad]="r.verdict === 'missed'">
              <div class="i-head">
                <mat-icon aria-hidden="true">{{ r.verdict === 'missed' ? 'cancel' : 'check_circle' }}</mat-icon>
                <div><div class="i-name">{{ r.event.when }}: {{ def.verdicts[r.verdict] }}</div><div class="i-sub">{{ r.event.what }}</div></div>
              </div>
              <div class="outcome" [class.good]="r.verdict !== 'missed'" [class.bad]="r.verdict === 'missed'">{{ r.text }}</div>
            </li>
          }
        </ul>
      }

      @if (done.length === def.missions.length) {
        <div class="result" role="status"><mat-icon aria-hidden="true">emoji_events</mat-icon>
          <span><strong>All {{ countWord }}.</strong> {{ def.win }}</span>
        </div>
      }
    </section>
  `,
  styleUrls: ['./forgery.component.scss', './sim.scss'],
  styles: [`
    .pnote { margin: 0 0 6px; font-size: 12.5px; line-height: 1.45; color: var(--c-text-2); }
    .choices { display: grid; gap: 6px; }
    .choice { font: inherit; font-size: 12.5px; line-height: 1.4; text-align: left; padding: 6px 10px; border-radius: 8px; cursor: pointer;
      border: 2px solid var(--c-border); background: var(--c-surface); color: var(--c-text);
      &:hover { border-color: var(--c-accent); }
      &.on { border-color: var(--c-accent-solid); background: var(--c-accent-light); }
      strong { font-weight: 800; } }
    .csub { color: var(--c-text-2); }
    .choice.on .csub { color: var(--c-text); }
  `],
})
export class PicklabComponent implements OnInit {
  private work = inject(LessonWork, { optional: true });
  @Input({ required: true }) kind!: PickKind;
  def!: PickLabDef;
  on: string[] = [];
  results: PickResult[] | null = null;
  done: string[] = [];

  /** "All five." and the like, for however many missions this lab has. */
  get countWord(): string {
    const n = this.def.missions.length;
    return ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] ?? String(n);
  }

  ngOnInit() {
    this.def = PICKLABS[this.kind];
    this.on = pickStart(this.def);
    const s = this.work?.get<Saved>(this.kind);
    if (!s) return;
    this.on = pickClean(this.def, s.on);
    this.results = s.ran ? runPick(this.def, this.on) : null;
    this.done = (Array.isArray(s.done) ? s.done : []).filter(id => this.def.missions.some(m => m.id === id));
  }

  get cost() { return pickCost(this.def, this.on); }
  get handled() { return this.results?.filter(r => r.verdict !== 'missed').length ?? 0; }

  /** Costs show only in labs with a budget; a free choice in a pick-one panel needs no label. */
  price(o: PickOption, pn: PickPanel) {
    if (!this.def.budget || o.cost === undefined) return '';
    if (o.cost === 0) return pn.one ? '' : ' (free)';
    return ` ($${o.cost}k)`;
  }

  toggle(id: string) {
    this.on = pickToggle(this.def, this.on, id);
    this.results = null;
    this.save();
  }

  run() {
    this.results = runPick(this.def, this.on);
    const got = pickMissions(this.def, this.on);
    this.done = this.def.missions.map(m => m.id).filter(id => got.includes(id) || this.done.includes(id));
    this.save();
  }

  reset() {
    this.on = pickStart(this.def);
    this.results = null;
    this.done = [];
    this.work?.clear(this.kind);
  }

  save() { this.work?.set(this.kind, { on: this.on, ran: !!this.results, done: this.done }); }
}
