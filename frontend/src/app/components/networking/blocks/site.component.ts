import { Component, OnInit, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { LessonWork } from '../lesson-work.service';
import { AttemptResult, SITE_BUDGET, SITE_CONTROLS, SITE_MISSIONS, SiteControl, SiteMission, runSite, siteMissions, spend } from './site';

interface Saved { on: SiteControl[]; ran: boolean; done: SiteMission[] }

/** Buy physical controls and decoys for a small office, then run a week of nine attempts. */
@Component({
  selector: 'app-site',
  standalone: true,
  imports: [MatIconModule],
  template: `
    <section class="w" aria-label="Site security lab">
      <header class="head">
        <div class="title"><mat-icon aria-hidden="true">domain</mat-icon> Secure the site</div>
        <div class="count" aria-live="polite">{{ done.length }} of {{ missions.length }} missions</div>
      </header>
      <p class="intro">Choose what to buy, then run the week.</p>

      <ol class="missions">
        @for (m of missions; track m.id) {
          <li [class.done]="done.includes(m.id)"><mat-icon aria-hidden="true">{{ done.includes(m.id) ? 'check_circle' : 'radio_button_unchecked' }}</mat-icon> {{ m.text }}</li>
        }
      </ol>

      <div class="flow">
        @for (a of areas; track a) {
          <fieldset class="panel">
            <legend class="lbl">{{ a }}</legend>
            @for (c of controlsIn(a); track c.id) {
              <label class="check"><input type="checkbox" [checked]="on.includes(c.id)" (change)="toggle(c.id)" />
                <span><strong>{{ c.name }}</strong> (\${{ c.cost }}k): {{ c.sub }}</span></label>
            }
          </fieldset>
        }
      </div>

      <div class="controls">
        <button type="button" class="btn primary" (click)="run()"><mat-icon aria-hidden="true">play_arrow</mat-icon> Run the week</button>
        <span class="state" aria-live="polite">Spent <strong [class.red]="cost > budget">\${{ cost }}k</strong> of \${{ budget }}k</span>
        <span class="spacer"></span>
        <button type="button" class="btn ghost" (click)="reset()">Start over</button>
      </div>

      @if (results; as rs) {
        <div class="metrics">
          <div class="metric" [class.good]="handled === rs.length" [class.bad]="handled < rs.length"><span class="v">{{ handled }} of {{ rs.length }}</span><span class="l">stopped or caught</span></div>
        </div>
        <ul class="items day">
          @for (r of rs; track r.attempt.id) {
            <li class="item" [class.good]="r.verdict !== 'missed'" [class.bad]="r.verdict === 'missed'">
              <div class="i-head">
                <mat-icon aria-hidden="true">{{ r.verdict === 'stopped' ? 'block' : r.verdict === 'caught' ? 'notifications_active' : 'cancel' }}</mat-icon>
                <div><div class="i-name">{{ r.attempt.when }}: {{ verdictName(r) }}</div><div class="i-sub">{{ r.attempt.what }}</div></div>
              </div>
              <div class="outcome" [class.good]="r.verdict !== 'missed'" [class.bad]="r.verdict === 'missed'">{{ r.text }}</div>
            </li>
          }
        </ul>
      }

      @if (done.length === missions.length) {
        <div class="result" role="status"><mat-icon aria-hidden="true">emoji_events</mat-icon>
          <span><strong>All five.</strong> Each control works on its own kind of attempt: bollards for vehicles, a vestibule or guard for tailgating, badges for internal doors, a fence or a lit camera for the perimeter, infrared in the dark, a different decoy for scans, files and stolen passwords, and environmental sensors for an attack on the cooling.</span>
        </div>
      }
    </section>
  `,
  styleUrls: ['./forgery.component.scss', './sim.scss'],
})
export class SiteComponent implements OnInit {
  private work = inject(LessonWork, { optional: true });
  readonly missions = SITE_MISSIONS;
  readonly budget = SITE_BUDGET;
  readonly areas = [...new Set(SITE_CONTROLS.map(c => c.area))];
  on: SiteControl[] = [];
  results: AttemptResult[] | null = null;
  done: SiteMission[] = [];

  ngOnInit() {
    const s = this.work?.get<Saved>('site');
    if (!s) return;
    this.on = SITE_CONTROLS.map(c => c.id).filter(id => Array.isArray(s.on) && s.on.includes(id));
    this.results = s.ran ? runSite(this.on) : null;
    this.done = (Array.isArray(s.done) ? s.done : []).filter(id => SITE_MISSIONS.some(m => m.id === id));
  }

  get cost() { return spend(this.on); }
  get handled() { return this.results?.filter(r => r.verdict !== 'missed').length ?? 0; }
  controlsIn(area: string) { return SITE_CONTROLS.filter(c => c.area === area); }
  verdictName(r: AttemptResult) { return r.verdict === 'stopped' ? 'stopped' : r.verdict === 'caught' ? 'caught' : 'missed'; }

  toggle(id: SiteControl) {
    this.on = this.on.includes(id) ? this.on.filter(x => x !== id) : SITE_CONTROLS.map(c => c.id).filter(x => x === id || this.on.includes(x));
    this.results = null;
    this.save();
  }

  run() {
    this.results = runSite(this.on);
    const got = siteMissions(this.on);
    this.done = SITE_MISSIONS.map(m => m.id).filter(id => got.includes(id) || this.done.includes(id));
    this.save();
  }

  reset() {
    this.on = [];
    this.results = null;
    this.done = [];
    this.work?.clear('site');
  }

  save() { this.work?.set('site', { on: this.on, ran: !!this.results, done: this.done }); }
}
