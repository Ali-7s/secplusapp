import { Component, OnInit, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { LessonWork } from '../lesson-work.service';
import { Ap, CHANNELS, MAX_APS, POWERS, Power, SPOTS, SURVEY_H, SURVEY_MISSIONS, SURVEY_W, SurveyMission, SurveyResult, cellKind, cleanAps, newAp, runSurvey, surveyMissions } from './survey';

interface Saved { aps: Ap[]; ran: boolean; done: SurveyMission[] }

/** Place access points on an office floor plan, set power and channel, then walk a survey that draws a heat map. */
@Component({
  selector: 'app-survey',
  standalone: true,
  imports: [MatIconModule],
  template: `
    <section class="w" aria-label="Wireless site survey lab">
      <header class="head">
        <div class="title"><mat-icon aria-hidden="true">wifi</mat-icon> Survey the office</div>
        <div class="count" aria-live="polite">{{ done.length }} of {{ missions.length }} missions</div>
      </header>
      <p class="intro">Place up to {{ max }} access points on the ceiling spots, set them, then walk the survey.</p>

      <ol class="missions">
        @for (m of missions; track m.id) {
          <li [class.done]="done.includes(m.id)"><mat-icon aria-hidden="true">{{ done.includes(m.id) ? 'check_circle' : 'radio_button_unchecked' }}</mat-icon> {{ m.text }}</li>
        }
      </ol>

      <div class="map" role="group" aria-label="Office floor plan, with the car park along the bottom">
        @for (c of cells; track c.key) {
          <div class="cell" [class.park]="c.kind === 'park'" [class.core]="c.kind === 'core'"
               [class.strong]="levelAt(c.x, c.y) === 'strong'" [class.weak]="levelAt(c.x, c.y) === 'weak'"
               [class.leak]="c.kind === 'park' && levelAt(c.x, c.y) !== null && levelAt(c.x, c.y) !== 'none'">
            @if (c.spot; as sp) {
              <button type="button" class="spot" [class.ap]="apAt(sp)" [disabled]="!apAt(sp) && aps.length >= max"
                      [attr.aria-pressed]="!!apAt(sp)" [attr.aria-label]="spotLabel(sp)" (click)="toggleSpot(sp)">
                {{ sp }}@if (apAt(sp); as a) {<small>{{ a.channel }}</small>}
              </button>
            } @else if (c.kind === 'core') {
              <span class="core-l" aria-hidden="true">lift</span>
            } @else if (c.kind === 'park' && c.x === 0) {
              <mat-icon class="park-i" aria-hidden="true">local_parking</mat-icon>
            }
          </div>
        }
      </div>
      <div class="legend" aria-hidden="true">
        <span><i class="sw strong"></i> Strong</span><span><i class="sw weak"></i> Weak</span><span><i class="sw none"></i> None</span>
        <span><i class="sw leak"></i> Usable in the car park</span><span>The small number on an access point is its channel</span>
      </div>

      @if (aps.length) {
        <ul class="items day">
          @for (a of aps; track a.spot) {
            <li class="item">
              <div class="i-head">
                <mat-icon aria-hidden="true">router</mat-icon>
                <div class="i-name">Access point at spot {{ a.spot }}</div>
                <span class="spacer"></span>
                <button type="button" class="btn ghost small" (click)="toggleSpot(a.spot)">Remove</button>
              </div>
              <div class="picks" role="radiogroup" [attr.aria-label]="'Power of the access point at ' + a.spot">
                <span class="plbl">Power</span>
                @for (p of powers; track p.id) {
                  <button type="button" role="radio" class="pick" [class.on]="a.power === p.id" [attr.aria-checked]="a.power === p.id" (click)="setPower(a.spot, p.id)">{{ p.name }}</button>
                }
              </div>
              <div class="picks" role="radiogroup" [attr.aria-label]="'Channel of the access point at ' + a.spot">
                <span class="plbl">Channel</span>
                @for (ch of channels; track ch) {
                  <button type="button" role="radio" class="pick" [class.on]="a.channel === ch" [attr.aria-checked]="a.channel === ch" (click)="setChannel(a.spot, ch)">{{ ch }}</button>
                }
              </div>
            </li>
          }
        </ul>
      }

      <div class="controls">
        <button type="button" class="btn primary" [disabled]="!aps.length" (click)="run()"><mat-icon aria-hidden="true">network_check</mat-icon> Walk the survey</button>
        <span class="state" aria-live="polite">{{ aps.length }} of {{ max }} access points</span>
        <span class="spacer"></span>
        <button type="button" class="btn ghost" (click)="reset()">Start over</button>
      </div>

      @if (result; as r) {
        <div class="metrics">
          <div class="metric" [class.good]="r.covered === r.desks" [class.bad]="r.covered < r.desks"><span class="v">{{ r.covered }} of {{ r.desks }}</span><span class="l">desk squares with a strong signal</span></div>
          <div class="metric" [class.good]="r.leak === 0" [class.bad]="r.leak > 0"><span class="v">{{ r.leak }}</span><span class="l">car park squares where the network is usable</span></div>
          <div class="metric" [class.good]="!r.clashes.length" [class.bad]="r.clashes.length"><span class="v">{{ r.clashes.length }}</span><span class="l">channel clashes</span></div>
        </div>
        @if (r.clashes.length) {
          <ul class="items day">
            @for (c of r.clashes; track c.a + c.b) {
              <li class="outcome bad">{{ clashText(c.a, c.b, c.same) }}</li>
            }
          </ul>
        }
      }

      @if (done.length === missions.length) {
        <div class="result" role="status"><mat-icon aria-hidden="true">emoji_events</mat-icon>
          <span><strong>All five.</strong> A site survey shows where the signal really goes. Turn power down near outside walls instead of up, place access points away from them, and give neighbours that hear each other the channels that do not overlap: 1, 6 and 11.</span>
        </div>
      }
    </section>
  `,
  styleUrls: ['./forgery.component.scss', './sim.scss'],
  styles: [`
    .map { display: grid; grid-template-columns: repeat(10, 1fr); gap: 2px; max-width: 460px; margin: 4px 0 6px; }
    .cell { aspect-ratio: 1; border-radius: 4px; background: var(--c-surface-2); border: 1px solid var(--c-border); display: grid; place-items: center; min-width: 0; position: relative; }
    .cell.park { background: var(--c-surface); border-style: dashed; }
    .cell.core { background: repeating-linear-gradient(45deg, var(--c-surface-2), var(--c-surface-2) 4px, var(--c-border) 4px, var(--c-border) 6px); }
    .cell.strong { background: var(--c-success-light); }
    .cell.weak { background: var(--c-warning-light); }
    .cell.leak { background: var(--c-error-light); border: 2px solid var(--c-error); }
    .core-l { font-size: 9px; font-weight: 800; text-transform: uppercase; color: var(--c-text-2); background: var(--c-surface); padding: 0 2px; border-radius: 3px; }
    .park-i { font-size: 18px; width: 18px; height: 18px; color: var(--c-text-2); }
    .spot { font: inherit; font-size: 12px; font-weight: 800; width: 80%; aspect-ratio: 1; border-radius: 50%; cursor: pointer; padding: 0; line-height: 1;
      border: 2px dashed var(--c-border-dark); background: var(--c-surface); color: var(--c-text-2); display: grid; place-content: center; }
    .spot small { font-size: 9px; font-weight: 700; }
    .spot.ap { border: 2px solid var(--c-accent-solid); background: var(--c-accent-solid); color: var(--c-on-accent); }
    .spot:disabled { opacity: .45; cursor: default; }
    .legend { display: flex; flex-wrap: wrap; gap: 4px 12px; font-size: 12px; color: var(--c-text-2); margin-bottom: 8px; }
    .legend span { display: inline-flex; align-items: center; gap: 4px; }
    .sw { width: 12px; height: 12px; border-radius: 3px; border: 1px solid var(--c-border); display: inline-block; }
    .sw.strong { background: var(--c-success-light); } .sw.weak { background: var(--c-warning-light); } .sw.none { background: var(--c-surface-2); }
    .sw.leak { background: var(--c-error-light); border: 2px solid var(--c-error); }
    .plbl { font-size: 12px; font-weight: 700; color: var(--c-text-2); min-width: 56px; }
    .btn.small { padding: 2px 8px; font-size: 12px; }
  `],
})
export class SurveyComponent implements OnInit {
  private work = inject(LessonWork, { optional: true });
  readonly missions = SURVEY_MISSIONS;
  readonly max = MAX_APS;
  readonly powers = POWERS;
  readonly channels = CHANNELS;
  readonly cells = Array.from({ length: SURVEY_W * SURVEY_H }, (_, i) => {
    const x = i % SURVEY_W, y = Math.floor(i / SURVEY_W);
    return { key: i, x, y, kind: cellKind(x, y), spot: SPOTS.find(s => s.x === x && s.y === y)?.id ?? null };
  });
  aps: Ap[] = [];
  result: SurveyResult | null = null;
  done: SurveyMission[] = [];

  ngOnInit() {
    const s = this.work?.get<Saved>('survey');
    if (!s) return;
    this.aps = cleanAps(s.aps);
    this.result = s.ran && this.aps.length ? runSurvey(this.aps) : null;
    this.done = (Array.isArray(s.done) ? s.done : []).filter(id => SURVEY_MISSIONS.some(m => m.id === id));
  }

  apAt(spot: string) { return this.aps.find(a => a.spot === spot); }
  levelAt(x: number, y: number) { return this.result?.cells[y * SURVEY_W + x].level ?? null; }
  spotLabel(spot: string) {
    const a = this.apAt(spot);
    return a ? `Spot ${spot}: access point, ${POWERS.find(p => p.id === a.power)!.name.toLowerCase()} power, channel ${a.channel}. Remove it`
      : `Spot ${spot}: empty. Place an access point`;
  }
  clashText(a: string, b: string, same: boolean) {
    const ca = this.apAt(a)!.channel, cb = this.apAt(b)!.channel;
    return same ? `${a} and ${b} are both on channel ${ca} and can hear each other, so they take turns to talk.`
      : `${a} (channel ${ca}) and ${b} (channel ${cb}) can hear each other on overlapping channels. In 2.4 GHz only 1, 6 and 11 do not overlap.`;
  }

  toggleSpot(spot: string) {
    if (this.apAt(spot)) this.aps = this.aps.filter(a => a.spot !== spot);
    else if (this.aps.length < MAX_APS) this.aps = SPOTS.map(s => s.id).flatMap(id => id === spot ? [newAp(id)] : this.aps.filter(a => a.spot === id));
    this.changed();
  }
  setPower(spot: string, power: Power) { this.aps = this.aps.map(a => a.spot === spot ? { ...a, power } : a); this.changed(); }
  setChannel(spot: string, channel: number) { this.aps = this.aps.map(a => a.spot === spot ? { ...a, channel } : a); this.changed(); }
  private changed() { this.result = null; this.save(); }

  run() {
    if (!this.aps.length) return;
    this.result = runSurvey(this.aps);
    const got = surveyMissions(this.aps);
    this.done = SURVEY_MISSIONS.map(m => m.id).filter(id => got.includes(id) || this.done.includes(id));
    this.save();
  }

  reset() {
    this.aps = [];
    this.result = null;
    this.done = [];
    this.work?.clear('survey');
  }

  save() { this.work?.set('survey', { aps: this.aps, ran: !!this.result, done: this.done }); }
}
