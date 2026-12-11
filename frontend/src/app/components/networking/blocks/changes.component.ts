import { Component, OnInit, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { LessonWork } from '../lesson-work.service';
import { CHANGES, CHANGE_MISSIONS, ChangeMission, ChangePicks, DECISIONS, Decision, changeMissions, changeResult } from './changes';

interface Saved { picks: ChangePicks; ran: boolean; done: ChangeMission[] }

/** Chair the change advisory board for a week: read six requests, decide each, then see how the week went. */
@Component({
  selector: 'app-changes',
  standalone: true,
  imports: [MatIconModule],
  template: `
    <section class="w" aria-label="Change board lab">
      <header class="head">
        <div class="title"><mat-icon aria-hidden="true">fact_check</mat-icon> Change advisory board</div>
        <div class="count" aria-live="polite">{{ done.length }} of {{ missions.length }} missions</div>
      </header>
      <p class="intro">Read each request, decide it, then run the week. The maintenance window is Saturday 02:00 to 04:00.</p>

      <ol class="missions">
        @for (m of missions; track m.id) {
          <li [class.done]="done.includes(m.id)"><mat-icon aria-hidden="true">{{ done.includes(m.id) ? 'check_circle' : 'radio_button_unchecked' }}</mat-icon> {{ m.text }}</li>
        }
      </ol>

      <ul class="items">
        @for (c of changes; track c.id) {
          @let r = ran && picks[c.id] ? result(c.id) : null;
          <li class="item" [class.good]="r?.status === 'good'" [class.bad]="r && r.status !== 'good'">
            <div class="i-head">
              <mat-icon aria-hidden="true">{{ c.icon }}</mat-icon>
              <div class="i-name">{{ c.title }}</div>
            </div>
            <dl class="form">
              @for (f of c.fields; track f[0]) {
                <div><dt>{{ f[0] }}</dt><dd>{{ f[1] }}</dd></div>
              }
            </dl>
            <div class="picks" role="radiogroup" [attr.aria-label]="'Decision on: ' + c.title">
              @for (d of decisions; track d.id) {
                <button type="button" role="radio" class="pick" [class.on]="picks[c.id] === d.id" [attr.aria-checked]="picks[c.id] === d.id" (click)="decide(c.id, d.id)">{{ d.name }}</button>
              }
            </div>
            @if (r) { <div class="outcome" [class.good]="r.status === 'good'" [class.bad]="r.status !== 'good'" role="status">{{ r.text }}</div> }
          </li>
        }
      </ul>

      <div class="controls">
        <button type="button" class="btn primary" [attr.aria-disabled]="!ready" (click)="run()"><mat-icon aria-hidden="true">event_available</mat-icon> Run the week</button>
        @if (!ready) { <span class="defs">Decide all six first.</span> }
        <span class="spacer"></span>
        <button type="button" class="btn ghost" (click)="reset()">Start over</button>
      </div>
      @if (ran) {
        <div class="metrics">
          <div class="metric" [class.good]="right === changes.length" [class.bad]="right < changes.length"><span class="v">{{ right }} of {{ changes.length }}</span><span class="l">decided well</span></div>
        </div>
      }

      @if (done.length === missions.length) {
        <div class="result" role="status"><mat-icon aria-hidden="true">emoji_events</mat-icon>
          <span><strong>All five.</strong> Approve complete, low-risk changes; put restarts in the window; send back anything missing tests, a backout plan, a dependency check or documentation; and let a real emergency through now, with the paperwork after.</span>
        </div>
      }
    </section>
  `,
  styles: [`
    .form { margin: 0; display: grid; gap: 2px; font-size: 12.5px; line-height: 1.45; }
    .form div { display: grid; grid-template-columns: 130px 1fr; gap: 8px; }
    .form dt { color: var(--c-text-2); font-weight: 700; }
    .form dd { margin: 0; color: var(--c-text); min-width: 0; overflow-wrap: anywhere; }
    @media (max-width: 480px) { .form div { grid-template-columns: 1fr; gap: 0; } .form div + div { margin-top: 4px; } }
  `],
  styleUrls: ['./forgery.component.scss', './sim.scss'],
})
export class ChangesComponent implements OnInit {
  private work = inject(LessonWork, { optional: true });
  readonly missions = CHANGE_MISSIONS;
  readonly changes = CHANGES;
  readonly decisions = DECISIONS;
  picks: ChangePicks = Object.fromEntries(CHANGES.map(c => [c.id, null]));
  ran = false;
  done: ChangeMission[] = [];

  ngOnInit() {
    const s = this.work?.get<Saved>('changes');
    if (!s) return;
    for (const c of CHANGES) {
      const d = s.picks?.[c.id];
      this.picks[c.id] = DECISIONS.some(x => x.id === d) ? d! : null;
    }
    this.ran = !!s.ran && this.ready;
    this.done = (Array.isArray(s.done) ? s.done : []).filter(id => CHANGE_MISSIONS.some(m => m.id === id));
  }

  get ready() { return CHANGES.every(c => this.picks[c.id]); }
  get right() { return CHANGES.filter(c => this.picks[c.id] && this.result(c.id).status === 'good').length; }

  result(id: string) { return changeResult(id, this.picks[id]!); }

  decide(id: string, d: Decision) { this.picks = { ...this.picks, [id]: d }; this.ran = false; this.save(); }

  run() {
    if (!this.ready) return;
    this.ran = true;
    const got = changeMissions(this.picks);
    this.done = CHANGE_MISSIONS.map(m => m.id).filter(id => got.includes(id) || this.done.includes(id));
    this.save();
  }

  reset() {
    this.picks = Object.fromEntries(CHANGES.map(c => [c.id, null]));
    this.ran = false;
    this.done = [];
    this.work?.clear('changes');
  }

  save() { this.work?.set('changes', { picks: this.picks, ran: this.ran, done: this.done }); }
}
