import { Component, OnInit, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { LessonWork } from '../lesson-work.service';
import { CLOUD_MISSIONS, CloudMission, CloudPlan, CloudYear, MODELS, Model, WORKLOADS, cloudMissions, runCloud } from './cloud';

interface Saved { plan: CloudPlan; ran: boolean; done: CloudMission[] }

/** Place six workloads on-premises or in the cloud, then run a year with a sale, an internet outage and a region outage. */
@Component({
  selector: 'app-cloud',
  standalone: true,
  imports: [MatIconModule],
  template: `
    <section class="w" aria-label="Architecture lab">
      <header class="head">
        <div class="title"><mat-icon aria-hidden="true">cloud</mat-icon> Where should it run?</div>
        <div class="count" aria-live="polite">{{ done.length }} of {{ missions.length }} missions</div>
      </header>
      <p class="intro">Place each workload, then run the year.</p>

      <ol class="missions">
        @for (m of missions; track m.id) {
          <li [class.done]="done.includes(m.id)"><mat-icon aria-hidden="true">{{ done.includes(m.id) ? 'check_circle' : 'radio_button_unchecked' }}</mat-icon> {{ m.text }}</li>
        }
      </ol>

      <ul class="items">
        @for (w of workloads; track w.id) {
          @let row = rowFor(w.id);
          <li class="item" [class.good]="row?.fit === 'good'" [class.bad]="row?.fit === 'fail'">
            <div class="i-head">
              <mat-icon aria-hidden="true">{{ w.icon }}</mat-icon>
              <div><div class="i-name">{{ w.name }}</div><div class="i-sub">{{ w.detail }}</div></div>
            </div>
            <div class="picks" role="radiogroup" [attr.aria-label]="'Where the ' + w.name + ' runs'">
              @for (m of models; track m.id) {
                <button type="button" role="radio" class="pick" [class.on]="plan.place[w.id] === m.id" [attr.aria-checked]="plan.place[w.id] === m.id" (click)="place(w.id, m.id)">{{ m.name }}</button>
              }
            </div>
            @if (plan.place[w.id]; as m) {
              <div class="i-sub"><strong>You look after:</strong> {{ model(m).you }}. <strong>The provider:</strong> {{ model(m).provider }}.</div>
            }
            @if (row) { <div class="outcome" [class.good]="row.fit === 'good'" [class.bad]="row.fit !== 'good'" role="status">{{ row.text }}</div> }
          </li>
        }
      </ul>

      <fieldset class="panel day">
        <legend class="lbl">How the cloud setup is built</legend>
        <label class="check"><input type="checkbox" [checked]="plan.iac" (change)="setIac(!plan.iac)" /> Define networks, servers and settings as code (infrastructure as code)</label>
      </fieldset>

      <div class="controls">
        <button type="button" class="btn primary" [attr.aria-disabled]="!ready" (click)="run()"><mat-icon aria-hidden="true">calendar_month</mat-icon> Run the year</button>
        @if (!ready) { <span class="defs">Place all six first.</span> }
        <span class="spacer"></span>
        <button type="button" class="btn ghost" (click)="reset()">Start over</button>
      </div>

      @if (year; as y) {
        <div class="metrics">
          <div class="metric" [class.good]="good === y.rows.length" [class.bad]="good < y.rows.length"><span class="v">{{ good }} of {{ y.rows.length }}</span><span class="l">placed where they fit best</span></div>
        </div>
        <div class="outcome day" [class.good]="plan.iac || !y.inCloud.length" [class.bad]="!plan.iac && y.inCloud.length" role="status">{{ y.outage }}</div>
      }

      @if (done.length === missions.length) {
        <div class="result" role="status"><mat-icon aria-hidden="true">emoji_events</mat-icon>
          <span><strong>All five.</strong> Keep anything that needs instant answers or must survive an internet outage on-premises, move what cannot be rebuilt onto VMs, use a platform or serverless for your own code that scales, buy SaaS for what is not special, and define it all as code.</span>
        </div>
      }
    </section>
  `,
  styleUrls: ['./forgery.component.scss', './sim.scss'],
})
export class CloudComponent implements OnInit {
  private work = inject(LessonWork, { optional: true });
  readonly missions = CLOUD_MISSIONS;
  readonly workloads = WORKLOADS;
  readonly models = MODELS;
  plan: CloudPlan = { place: Object.fromEntries(WORKLOADS.map(w => [w.id, null])), iac: false };
  year: CloudYear | null = null;
  done: CloudMission[] = [];

  ngOnInit() {
    const s = this.work?.get<Saved>('cloud');
    if (!s) return;
    for (const w of WORKLOADS) {
      const m = s.plan?.place?.[w.id];
      this.plan.place[w.id] = MODELS.some(x => x.id === m) ? m! : null;
    }
    this.plan.iac = !!s.plan?.iac;
    this.year = s.ran ? runCloud(this.plan) : null;
    this.done = (Array.isArray(s.done) ? s.done : []).filter(id => CLOUD_MISSIONS.some(m => m.id === id));
  }

  get ready() { return WORKLOADS.every(w => this.plan.place[w.id]); }
  get good() { return this.year?.rows.filter(r => r.fit === 'good').length ?? 0; }
  model(id: Model) { return MODELS.find(m => m.id === id)!; }
  rowFor(id: string) { return this.year?.rows.find(r => r.workload.id === id) ?? null; }

  place(id: string, m: Model) { this.plan = { ...this.plan, place: { ...this.plan.place, [id]: m } }; this.year = null; this.save(); }
  setIac(on: boolean) { this.plan = { ...this.plan, iac: on }; this.year = null; this.save(); }

  run() {
    if (!this.ready) return;
    this.year = runCloud(this.plan);
    const got = cloudMissions(this.plan);
    this.done = CLOUD_MISSIONS.map(m => m.id).filter(id => got.includes(id) || this.done.includes(id));
    this.save();
  }

  reset() {
    this.plan = { place: Object.fromEntries(WORKLOADS.map(w => [w.id, null])), iac: false };
    this.year = null;
    this.done = [];
    this.work?.clear('cloud');
  }

  save() { this.work?.set('cloud', { plan: this.plan, ran: !!this.year, done: this.done }); }
}
