import { Component, OnInit, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { LessonWork } from '../lesson-work.service';
import { DIVERSE_COST, MULTI_COST, DR_BUDGET, DR_MISSIONS, DR_START, DrEvent, DrMission, DrPlan, POWER, Power, RTO_HOURS, SECOND_COST, SITES, Site, TESTS, TestId, WHERE, Where, drCost, drMissions, runDr } from './drtest';

interface Saved { p: DrPlan; ran: boolean; done: DrMission[] }

/** Plan power, a recovery site, diversity, people and tests, then run a year with a power cut, a firewall flaw and a flood. */
@Component({
  selector: 'app-drtest',
  standalone: true,
  imports: [MatIconModule],
  template: `
    <section class="w" aria-label="Resilience lab">
      <header class="head">
        <div class="title"><mat-icon aria-hidden="true">flood</mat-icon> A year of disasters</div>
        <div class="count" aria-live="polite">{{ done.length }} of {{ missions.length }} missions</div>
      </header>
      <p class="intro">Plan for the online shop, then run the year.</p>

      <ol class="missions">
        @for (m of missions; track m.id) {
          <li [class.done]="done.includes(m.id)"><mat-icon aria-hidden="true">{{ done.includes(m.id) ? 'check_circle' : 'radio_button_unchecked' }}</mat-icon> {{ m.text }}</li>
        }
      </ol>

      <div class="flow">
        <fieldset class="panel">
          <legend class="lbl">Power</legend>
          <div class="picks" role="radiogroup" aria-label="Power">
            @for (o of power; track o.id) {
              <button type="button" role="radio" class="pick" [class.on]="p.power === o.id" [attr.aria-checked]="p.power === o.id" (click)="set({ power: o.id })">{{ o.name }}@if (o.cost) { (\${{ o.cost }}k)}</button>
            }
          </div>
        </fieldset>
        <fieldset class="panel">
          <legend class="lbl">Second site</legend>
          <div class="picks" role="radiogroup" aria-label="Second site">
            @for (o of sites; track o.id) {
              <button type="button" role="radio" class="pick" [class.on]="p.site === o.id" [attr.aria-checked]="p.site === o.id" (click)="set({ site: o.id })">{{ o.name }}@if (o.cost) { (\${{ o.cost }}k)}</button>
            }
          </div>
          @if (p.site !== 'none') {
            <div class="picks day" role="radiogroup" aria-label="Where the second site is">
              @for (o of where; track o.id) {
                <button type="button" role="radio" class="pick" [class.on]="p.where === o.id" [attr.aria-checked]="p.where === o.id" (click)="set({ where: o.id })">{{ o.name }}</button>
              }
            </div>
          }
        </fieldset>
        <fieldset class="panel">
          <legend class="lbl">Platforms and people</legend>
          <label class="check"><input type="checkbox" [checked]="p.diverse" (change)="set({ diverse: !p.diverse })" /> Make the two firewalls different vendors (\${{ diverseCost }}k)</label>
          <label class="check"><input type="checkbox" [checked]="p.multi" (change)="set({ multi: !p.multi })" /> Run checkout on a second cloud provider too, multi-cloud (\${{ multiCost }}k)</label>
          <label class="check"><input type="checkbox" [checked]="p.second" (change)="set({ second: !p.second })" /> Train a second admin and write a recovery runbook (\${{ secondCost }}k)</label>
        </fieldset>
        <fieldset class="panel">
          <legend class="lbl">Tests before October</legend>
          @for (t of tests; track t.id) {
            <label class="check"><input type="checkbox" [checked]="p.tests.includes(t.id)" (change)="toggleTest(t.id)" /> {{ t.name }} (\${{ t.cost }}k)</label>
          }
        </fieldset>
      </div>

      <div class="controls">
        <button type="button" class="btn primary" (click)="run()"><mat-icon aria-hidden="true">calendar_month</mat-icon> Run the year</button>
        <span class="state" aria-live="polite">Cost <strong [class.red]="cost > budget">\${{ cost }}k</strong> a year of \${{ budget }}k</span>
        <span class="spacer"></span>
        <button type="button" class="btn ghost" (click)="reset()">Start over</button>
      </div>

      @if (events; as ev) {
        <ul class="items day">
          @for (e of ev; track e.id) {
            <li class="item" [class.good]="e.ok" [class.bad]="!e.ok">
              <div class="i-head">
                <mat-icon aria-hidden="true">{{ e.ok ? 'check_circle' : 'cancel' }}</mat-icon>
                <div><div class="i-name">{{ e.when }}</div><div class="i-sub">{{ e.what }}</div></div>
              </div>
              @for (l of e.lines; track $index) {
                <div class="outcome" [class.good]="l.ok" [class.bad]="!l.ok">{{ l.text }}@if (l.hours) { <strong> ({{ hrs(l.hours) }})</strong> }</div>
              }
              @if (e.hours !== undefined) {
                <div class="state"><strong [class.red]="e.hours > rto">Down for {{ hrs(e.hours) }}</strong> against an RTO of {{ rto }} hours</div>
              }
            </li>
          }
        </ul>
      }

      @if (done.length === missions.length) {
        <div class="result" role="status"><mat-icon aria-hidden="true">emoji_events</mat-icon>
          <span><strong>All five.</strong> A UPS bridges seconds and a generator covers hours; a recovery site far enough away and matched to the RTO; different vendors, and a second cloud provider, so one flaw or outage cannot take out both; more than one person who knows the plan; and tests that find the problems before the disaster does.</span>
        </div>
      }
    </section>
  `,
  styleUrls: ['./forgery.component.scss', './sim.scss'],
})
export class DrtestComponent implements OnInit {
  private work = inject(LessonWork, { optional: true });
  readonly missions = DR_MISSIONS;
  readonly power = POWER;
  readonly sites = SITES;
  readonly where = WHERE;
  readonly tests = TESTS;
  readonly budget = DR_BUDGET;
  readonly rto = RTO_HOURS;
  readonly diverseCost = DIVERSE_COST;
  readonly secondCost = SECOND_COST;
  readonly multiCost = MULTI_COST;
  p: DrPlan = { ...DR_START, tests: [] };
  events: DrEvent[] | null = null;
  done: DrMission[] = [];

  ngOnInit() {
    const s = this.work?.get<Saved>('drtest');
    if (!s) return;
    const q = s.p ?? DR_START;
    this.p = {
      power: POWER.some(o => o.id === q.power) ? q.power as Power : DR_START.power,
      site: SITES.some(o => o.id === q.site) ? q.site as Site : DR_START.site,
      where: WHERE.some(o => o.id === q.where) ? q.where as Where : DR_START.where,
      diverse: !!q.diverse, multi: !!q.multi, second: !!q.second,
      tests: TESTS.map(t => t.id).filter(id => Array.isArray(q.tests) && q.tests.includes(id)),
    };
    this.events = s.ran ? runDr(this.p) : null;
    this.done = (Array.isArray(s.done) ? s.done : []).filter(id => DR_MISSIONS.some(m => m.id === id));
  }

  get cost() { return drCost(this.p); }
  hrs(h: number) { return h < 1 ? `${Math.round(h * 60)} minutes` : h >= 48 ? `${Math.round(h / 24)} days` : `${h} hours`; }

  set(change: Partial<DrPlan>) { this.p = { ...this.p, ...change }; this.events = null; this.save(); }
  toggleTest(id: TestId) {
    const on = this.p.tests.includes(id);
    this.set({ tests: TESTS.map(t => t.id).filter(x => x === id ? !on : this.p.tests.includes(x)) });
  }

  run() {
    this.events = runDr(this.p);
    const got = drMissions(this.p);
    this.done = DR_MISSIONS.map(m => m.id).filter(id => got.includes(id) || this.done.includes(id));
    this.save();
  }

  reset() {
    this.p = { ...DR_START, tests: [] };
    this.events = null;
    this.done = [];
    this.work?.clear('drtest');
  }

  save() { this.work?.set('drtest', { p: this.p, ran: !!this.events, done: this.done }); }
}
