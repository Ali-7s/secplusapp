import { Component, OnInit, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { LessonWork } from '../lesson-work.service';
import { AWARENESS_MISSIONS, AwarenessMission, Cadence, OnClick, Program, START, Sims, TOPICS, Topic, YearResult, awarenessMissions, pct, runYear } from './awareness';

interface Saved { p: Program; ran: boolean; done: AwarenessMission[] }

/** Design a year of security awareness, then see the click and report rates and eight real incidents. */
@Component({
  selector: 'app-awareness',
  standalone: true,
  imports: [MatIconModule],
  template: `
    <section class="w" aria-label="Security awareness lab">
      <header class="head">
        <div class="title"><mat-icon aria-hidden="true">school</mat-icon> A year of security awareness</div>
        <div class="count" aria-live="polite">{{ done.length }} of {{ missions.length }} missions</div>
      </header>
      <p class="intro">Design the program for 400 staff, then run the year.</p>

      <ol class="missions">
        @for (m of missions; track m.id) {
          <li [class.done]="done.includes(m.id)"><mat-icon aria-hidden="true">{{ done.includes(m.id) ? 'check_circle' : 'radio_button_unchecked' }}</mat-icon> {{ m.text }}</li>
        }
      </ol>

      <div class="flow">
        <fieldset class="panel">
          <legend class="lbl">New staff</legend>
          <label class="check"><input type="checkbox" [checked]="p.onboarding" (change)="set({ onboarding: !p.onboarding })" /> Train every new hire in their first week</label>
        </fieldset>
        <fieldset class="panel">
          <legend class="lbl">Training for everyone</legend>
          <div class="picks" role="radiogroup" aria-label="Training for everyone">
            @for (o of cadences; track o.id) {
              <button type="button" role="radio" class="pick" [class.on]="p.cadence === o.id" [attr.aria-checked]="p.cadence === o.id" (click)="set({ cadence: o.id })">{{ o.name }}</button>
            }
          </div>
        </fieldset>
        <fieldset class="panel">
          <legend class="lbl">Phishing simulations</legend>
          <div class="picks" role="radiogroup" aria-label="Phishing simulations">
            @for (o of simOpts; track o.id) {
              <button type="button" role="radio" class="pick" [class.on]="p.sims === o.id" [attr.aria-checked]="p.sims === o.id" (click)="set({ sims: o.id })">{{ o.name }}</button>
            }
          </div>
        </fieldset>
        <fieldset class="panel">
          <legend class="lbl">When someone clicks a simulation</legend>
          <div class="picks" role="radiogroup" aria-label="When someone clicks a simulation">
            @for (o of clickOpts; track o.id) {
              <button type="button" role="radio" class="pick" [class.on]="p.onClick === o.id" [attr.aria-checked]="p.onClick === o.id" (click)="set({ onClick: o.id })">{{ o.name }}</button>
            }
          </div>
        </fieldset>
        <fieldset class="panel">
          <legend class="lbl">Reporting</legend>
          <label class="check"><input type="checkbox" [checked]="p.button" (change)="set({ button: !p.button })" /> A report button in email, and a thank-you to everyone who reports</label>
        </fieldset>
        <fieldset class="panel">
          <legend class="lbl">Topics in the training</legend>
          @for (t of topics; track t.id) {
            <label class="check"><input type="checkbox" [checked]="p.topics.includes(t.id)" (change)="toggleTopic(t.id)" /> {{ t.name }}</label>
          }
        </fieldset>
      </div>

      <div class="controls">
        <button type="button" class="btn primary" (click)="run()"><mat-icon aria-hidden="true">calendar_month</mat-icon> Run the year</button>
        <span class="spacer"></span>
        <button type="button" class="btn ghost" (click)="reset()">Start over</button>
      </div>

      @if (year; as y) {
        <div class="metrics" aria-live="polite">
          <div class="metric" [class.good]="y.click < 0.05" [class.bad]="y.click >= 0.05"><span class="v">{{ pc(y.click) }}</span><span class="l">would click a phish in month 12</span></div>
          <div class="metric" [class.good]="y.report > 0.6" [class.bad]="y.report <= 0.6"><span class="v">{{ pc(y.report) }}</span><span class="l">would report it</span></div>
          <div class="metric" [class.good]="stopped === y.incidents.length" [class.bad]="stopped < y.incidents.length"><span class="v">{{ stopped }} of {{ y.incidents.length }}</span><span class="l">real incidents stopped</span></div>
        </div>
        <div class="scroll-x day">
          <table class="grid-table">
            <caption class="sr-only">Click and report rates by month</caption>
            <thead><tr><th scope="col">Month</th><th scope="col">Trained</th><th scope="col">Phish test</th><th scope="col">Click</th><th scope="col">Report</th></tr></thead>
            <tbody>
              @for (m of y.months; track m.month) {
                <tr><td class="num">{{ m.month }}</td><td>{{ m.trained ? 'Yes' : '' }}</td><td>{{ m.sim ? 'Yes' : '' }}</td><td class="num">{{ pc(m.click) }}</td><td class="num">{{ pc(m.report) }}</td></tr>
              }
            </tbody>
          </table>
        </div>
        <ul class="items day">
          @for (x of y.incidents; track x.incident.month) {
            <li class="item" [class.good]="x.ok" [class.bad]="!x.ok">
              <div class="i-head">
                <mat-icon aria-hidden="true">{{ x.ok ? 'check_circle' : 'cancel' }}</mat-icon>
                <div><div class="i-name">Month {{ x.incident.month }}</div><div class="i-sub">{{ x.incident.what }}</div></div>
              </div>
              <div class="outcome" [class.good]="x.ok" [class.bad]="!x.ok">{{ x.ok ? x.incident.good : x.incident.bad }}</div>
            </li>
          }
        </ul>
      }

      @if (done.length === missions.length) {
        <div class="result" role="status"><mat-icon aria-hidden="true">emoji_events</mat-icon>
          <span><strong>All five.</strong> Train new hires straight away, keep training short and regular, cover the topics attacks really use, practise with simulations, teach instead of punishing, and make reporting easy and thanked.</span>
        </div>
      }
    </section>
  `,
  styleUrls: ['./forgery.component.scss', './sim.scss'],
})
export class AwarenessComponent implements OnInit {
  private work = inject(LessonWork, { optional: true });
  readonly missions = AWARENESS_MISSIONS;
  readonly topics = TOPICS;
  readonly cadences: { id: Cadence; name: string }[] = [{ id: 'yearly', name: 'Once a year' }, { id: 'quarterly', name: 'Every quarter' }, { id: 'monthly', name: 'A few minutes every month' }];
  readonly simOpts: { id: Sims; name: string }[] = [{ id: 'none', name: 'None' }, { id: 'quarterly', name: 'Every quarter' }, { id: 'monthly', name: 'Every month' }];
  readonly clickOpts: { id: OnClick; name: string }[] = [{ id: 'shame', name: 'Name them on a leaderboard' }, { id: 'teach', name: 'A two-minute lesson on the spot' }, { id: 'discipline', name: 'A formal warning from HR' }];
  p: Program = { ...START, topics: [] };
  year: YearResult | null = null;
  done: AwarenessMission[] = [];

  ngOnInit() {
    const s = this.work?.get<Saved>('awareness');
    if (!s) return;
    const q = s.p ?? START;
    this.p = {
      onboarding: !!q.onboarding, button: !!q.button,
      cadence: this.cadences.some(o => o.id === q.cadence) ? q.cadence : START.cadence,
      sims: this.simOpts.some(o => o.id === q.sims) ? q.sims : START.sims,
      onClick: this.clickOpts.some(o => o.id === q.onClick) ? q.onClick : START.onClick,
      topics: TOPICS.map(t => t.id).filter(id => Array.isArray(q.topics) && q.topics.includes(id)),
    };
    this.year = s.ran ? runYear(this.p) : null;
    this.done = (Array.isArray(s.done) ? s.done : []).filter(id => AWARENESS_MISSIONS.some(m => m.id === id));
  }

  get stopped() { return this.year?.incidents.filter(i => i.ok).length ?? 0; }
  pc(x: number) { return pct(x); }

  set(change: Partial<Program>) { this.p = { ...this.p, ...change }; this.year = null; this.save(); }
  toggleTopic(id: Topic) {
    const on = this.p.topics.includes(id);
    this.set({ topics: TOPICS.map(t => t.id).filter(x => x === id ? !on : this.p.topics.includes(x)) });
  }

  run() {
    this.year = runYear(this.p);
    const got = awarenessMissions(this.p);
    this.done = AWARENESS_MISSIONS.map(m => m.id).filter(id => got.includes(id) || this.done.includes(id));
    this.save();
  }

  reset() {
    this.p = { ...START, topics: [] };
    this.year = null;
    this.done = [];
    this.work?.clear('awareness');
  }

  save() { this.work?.set('awareness', { p: this.p, ran: !!this.year, done: this.done }); }
}
