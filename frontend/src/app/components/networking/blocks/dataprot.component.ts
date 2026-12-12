import { Component, OnInit, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { LessonWork } from '../lesson-work.service';
import { DATA_CHOICES, DATA_MISSIONS, DataMission, DataPicks, dataMissions, dataResult } from './dataprot';

interface Saved { picks: DataPicks; ran: boolean; done: DataMission[] }

/** Protect a customer table's columns, test copy, backups and permissions, then run a month of use and attacks. */
@Component({
  selector: 'app-dataprot',
  standalone: true,
  imports: [MatIconModule],
  template: `
    <section class="w" aria-label="Data protection lab">
      <header class="head">
        <div class="title"><mat-icon aria-hidden="true">enhanced_encryption</mat-icon> Protect the customer table</div>
        <div class="count" aria-live="polite">{{ done.length }} of {{ missions.length }} missions</div>
      </header>
      <p class="intro">Choose how each part is protected, then run the month.</p>

      <ol class="missions">
        @for (m of missions; track m.id) {
          <li [class.done]="done.includes(m.id)"><mat-icon aria-hidden="true">{{ done.includes(m.id) ? 'check_circle' : 'radio_button_unchecked' }}</mat-icon> {{ m.text }}</li>
        }
      </ol>

      <ul class="items">
        @for (c of choices; track c.id) {
          @let r = ran && picks[c.id] ? result(c.id) : null;
          <li class="item" [class.good]="r?.ok" [class.bad]="r && !r.ok">
            <div class="i-head">
              <mat-icon aria-hidden="true">{{ c.icon }}</mat-icon>
              <div><div class="i-name">{{ c.name }}</div><div class="i-sub">{{ c.detail }}</div></div>
            </div>
            <div class="picks" role="radiogroup" [attr.aria-label]="c.name">
              @for (o of c.options; track o.id) {
                <button type="button" role="radio" class="pick" [class.on]="picks[c.id] === o.id" [attr.aria-checked]="picks[c.id] === o.id" (click)="choose(c.id, o.id)">{{ o.name }}</button>
              }
            </div>
            @if (c.sample && picks[c.id]; as p) {
              <div class="i-sub">Stored as: <code class="stored">{{ c.sample[p] }}</code></div>
            }
            @if (r) { <div class="outcome" [class.good]="r.ok" [class.bad]="!r.ok" role="status">{{ r.text }}</div> }
          </li>
        }
      </ul>

      <div class="controls">
        <button type="button" class="btn primary" [attr.aria-disabled]="!ready" (click)="run()"><mat-icon aria-hidden="true">calendar_month</mat-icon> Run the month</button>
        @if (!ready) { <span class="defs">Choose something for all seven first.</span> }
        <span class="spacer"></span>
        <button type="button" class="btn ghost" (click)="reset()">Start over</button>
      </div>
      @if (ran) {
        <div class="metrics">
          <div class="metric" [class.good]="right === choices.length" [class.bad]="right < choices.length"><span class="v">{{ right }} of {{ choices.length }}</span><span class="l">protected and still working</span></div>
        </div>
      }

      @if (done.length === missions.length) {
        <div class="result" role="status"><mat-icon aria-hidden="true">emoji_events</mat-icon>
          <span><strong>All five.</strong> Hash what you only check, tokenize what someone else needs back, mask what people only partly need to see, give developers masked copies, keep data where the law says, let a storage bucket's policy name who may read it, and grant access by role.</span>
        </div>
      }
    </section>
  `,
  styles: [`.stored { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; color: var(--c-text); overflow-wrap: anywhere; }`],
  styleUrls: ['./forgery.component.scss', './sim.scss'],
})
export class DataprotComponent implements OnInit {
  private work = inject(LessonWork, { optional: true });
  readonly missions = DATA_MISSIONS;
  readonly choices = DATA_CHOICES;
  picks: DataPicks = Object.fromEntries(DATA_CHOICES.map(c => [c.id, null]));
  ran = false;
  done: DataMission[] = [];

  ngOnInit() {
    const s = this.work?.get<Saved>('dataprot');
    if (!s) return;
    for (const c of DATA_CHOICES) {
      const o = s.picks?.[c.id];
      this.picks[c.id] = c.options.some(x => x.id === o) ? o! : null;
    }
    this.ran = !!s.ran && this.ready;
    this.done = (Array.isArray(s.done) ? s.done : []).filter(id => DATA_MISSIONS.some(m => m.id === id));
  }

  get ready() { return DATA_CHOICES.every(c => this.picks[c.id]); }
  get right() { return DATA_CHOICES.filter(c => this.picks[c.id] && this.result(c.id).ok).length; }
  result(id: string) { return dataResult(id, this.picks[id]!); }

  choose(id: string, o: string) { this.picks = { ...this.picks, [id]: o }; this.ran = false; this.save(); }

  run() {
    if (!this.ready) return;
    this.ran = true;
    const got = dataMissions(this.picks);
    this.done = DATA_MISSIONS.map(m => m.id).filter(id => got.includes(id) || this.done.includes(id));
    this.save();
  }

  reset() {
    this.picks = Object.fromEntries(DATA_CHOICES.map(c => [c.id, null]));
    this.ran = false;
    this.done = [];
    this.work?.clear('dataprot');
  }

  save() { this.work?.set('dataprot', { picks: this.picks, ran: this.ran, done: this.done }); }
}
