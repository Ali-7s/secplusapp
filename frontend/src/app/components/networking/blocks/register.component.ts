import { Component, OnInit, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { LessonWork } from '../lesson-work.service';
import { APPETITE, IMPACT, LIKELIHOOD, REGISTER_MISSIONS, RESPONSES, RISKS, Register, RegisterMission, Response, Review, registerMissions, reviewRegister } from './register';

interface Saved { reg: Register; ran: boolean; done: RegisterMission[] }

const empty = (): Register => Object.fromEntries(RISKS.map(r => [r.id, { l: null, i: null, r: null }]));

/** Place six risks on a heat map, choose a response for each, and take the register to the board. */
@Component({
  selector: 'app-register',
  standalone: true,
  imports: [MatIconModule],
  template: `
    <section class="w" aria-label="Risk register lab">
      <header class="head">
        <div class="title"><mat-icon aria-hidden="true">table_chart</mat-icon> The risk register</div>
        <div class="count" aria-live="polite">{{ done.length }} of {{ missions.length }} missions</div>
      </header>
      <p class="intro">The board's appetite is conservative: it accepts risks scoring {{ appetite }} or less. Every system must be supported and patched.</p>

      <ol class="missions">
        @for (m of missions; track m.id) {
          <li [class.done]="done.includes(m.id)"><mat-icon aria-hidden="true">{{ done.includes(m.id) ? 'check_circle' : 'radio_button_unchecked' }}</mat-icon> {{ m.text }}</li>
        }
      </ol>

      <div class="map-wrap">
        <table class="heat" aria-label="Heat map: likelihood down the side, impact along the bottom">
          <tbody>
            @for (l of [5, 4, 3, 2, 1]; track l) {
              <tr>
                <th scope="row">{{ l }}</th>
                @for (i of [1, 2, 3, 4, 5]; track i) {
                  <td [class.low]="l * i <= appetite" [class.mid]="l * i > appetite && l * i < 15" [class.high]="l * i >= 15">
                    @for (n of at(l, i); track n) { <span class="dot">{{ n }}</span> }
                  </td>
                }
              </tr>
            }
            <tr><th></th>@for (i of [1, 2, 3, 4, 5]; track i) { <th scope="col">{{ i }}</th> }</tr>
          </tbody>
        </table>
        <div class="scales">
          <div><strong>Likelihood</strong> (side)@for (t of likelihood; track $index) { <div>{{ $index + 1 }}. {{ t }}</div> }</div>
          <div><strong>Impact</strong> (bottom)@for (t of impact; track $index) { <div>{{ $index + 1 }}. {{ t }}</div> }</div>
        </div>
      </div>

      <ul class="items day">
        @for (risk of risks; track risk.id; let n = $index) {
          @let rv = reviewOf(risk.id);
          @let e = reg[risk.id];
          <li class="item" [class.good]="rv && rv.placed && rv.ok" [class.bad]="rv && !(rv.placed && rv.ok)">
            <div class="i-head">
              <span class="dot">{{ n + 1 }}</span>
              <div><div class="i-name">{{ risk.name }}</div>
                @for (t of risk.lines; track $index) { <div class="i-sub">{{ t }}</div> }</div>
            </div>
            <div class="picks" role="radiogroup" [attr.aria-label]="'Likelihood of: ' + risk.name">
              <span class="defs">Likelihood</span>
              @for (v of [1, 2, 3, 4, 5]; track v) {
                <button type="button" role="radio" class="pick" [class.on]="e.l === v" [attr.aria-checked]="e.l === v" (click)="set(risk.id, { l: v })">{{ v }}</button>
              }
            </div>
            <div class="picks" role="radiogroup" [attr.aria-label]="'Impact of: ' + risk.name">
              <span class="defs">Impact</span>
              @for (v of [1, 2, 3, 4, 5]; track v) {
                <button type="button" role="radio" class="pick" [class.on]="e.i === v" [attr.aria-checked]="e.i === v" (click)="set(risk.id, { i: v })">{{ v }}</button>
              }
              @if (e.l && e.i) { <span class="state">Score <strong>{{ e.l * e.i }}</strong></span> }
            </div>
            <div class="picks" role="radiogroup" [attr.aria-label]="'Response to: ' + risk.name">
              @for (o of responses; track o.id) {
                <button type="button" role="radio" class="pick" [class.on]="e.r === o.id" [attr.aria-checked]="e.r === o.id" (click)="set(risk.id, { r: o.id })">{{ o.name }}</button>
              }
            </div>
            @if (rv) {
              <div class="outcome" [class.good]="rv.placed" [class.bad]="!rv.placed">{{ rv.placedText }}</div>
              <div class="outcome" [class.good]="rv.ok" [class.bad]="!rv.ok">{{ rv.text }}</div>
            }
          </li>
        }
      </ul>

      <div class="controls">
        <button type="button" class="btn primary" [attr.aria-disabled]="!ready" (click)="submit()"><mat-icon aria-hidden="true">how_to_reg</mat-icon> Take it to the board</button>
        @if (!ready) { <span class="defs">Place and answer all six first.</span> }
        <span class="spacer"></span>
        <button type="button" class="btn ghost" (click)="reset()">Start over</button>
      </div>
      @if (review; as rv) {
        <div class="metrics">
          <div class="metric" [class.good]="signed === rv.length" [class.bad]="signed < rv.length"><span class="v">{{ signed }} of {{ rv.length }}</span><span class="l">signed off by the board</span></div>
        </div>
      }

      @if (done.length === missions.length) {
        <div class="result" role="status"><mat-icon aria-hidden="true">emoji_events</mat-icon>
          <span><strong>All five.</strong> Score each risk from the scales, accept only what is inside the appetite, mitigate what controls can reduce, transfer the cost that remains, avoid what you do not need, and use a dated exception or a lasting exemption when policy cannot be met.</span>
        </div>
      }
    </section>
  `,
  styles: [`
    .map-wrap { display: flex; flex-wrap: wrap; gap: 12px; align-items: flex-start; }
    .heat { border-collapse: separate; border-spacing: 3px; font-size: 12px; color: var(--c-text); }
    .heat th { font-weight: 800; color: var(--c-text-2); padding: 0 4px; text-align: center; }
    .heat td { width: 44px; height: 34px; border-radius: 6px; text-align: center; vertical-align: middle; border: 1px solid var(--c-border); }
    .heat td.low { background: var(--c-success-light); }
    .heat td.mid { background: var(--c-warning-light); }
    .heat td.high { background: var(--c-error-light); }
    .dot { display: inline-grid; place-items: center; min-width: 20px; height: 20px; padding: 0 4px; margin: 1px; border-radius: 999px; font-size: 11.5px; font-weight: 800;
      background: var(--c-accent-solid); color: var(--c-on-accent); flex: none; }
    .scales { display: grid; gap: 8px; font-size: 12px; line-height: 1.45; color: var(--c-text-2); min-width: 0; flex: 1 1 220px; }
    .scales strong { color: var(--c-text); }
    .picks .defs { min-width: 72px; }
  `],
  styleUrls: ['./forgery.component.scss', './sim.scss'],
})
export class RegisterComponent implements OnInit {
  private work = inject(LessonWork, { optional: true });
  readonly missions = REGISTER_MISSIONS;
  readonly risks = RISKS;
  readonly responses = RESPONSES;
  readonly likelihood = LIKELIHOOD;
  readonly impact = IMPACT;
  readonly appetite = APPETITE;
  reg: Register = empty();
  review: Review[] | null = null;
  done: RegisterMission[] = [];

  ngOnInit() {
    const s = this.work?.get<Saved>('register');
    if (!s) return;
    const n = (v: unknown) => (typeof v === 'number' && v >= 1 && v <= 5 ? v : null);
    for (const r of RISKS) {
      const e = s.reg?.[r.id];
      this.reg[r.id] = { l: n(e?.l), i: n(e?.i), r: RESPONSES.some(o => o.id === e?.r) ? e!.r : null };
    }
    this.review = s.ran ? reviewRegister(this.reg) : null;
    this.done = (Array.isArray(s.done) ? s.done : []).filter(id => REGISTER_MISSIONS.some(m => m.id === id));
  }

  get ready() { return RISKS.every(r => this.reg[r.id].l && this.reg[r.id].i && this.reg[r.id].r); }
  get signed() { return this.review?.filter(x => x.placed && x.ok).length ?? 0; }
  reviewOf(id: string) { return this.review?.find(x => x.risk.id === id) ?? null; }
  at(l: number, i: number) { return RISKS.map((r, n) => (this.reg[r.id].l === l && this.reg[r.id].i === i ? n + 1 : 0)).filter(Boolean); }

  set(id: string, change: Partial<{ l: number; i: number; r: Response }>) {
    this.reg = { ...this.reg, [id]: { ...this.reg[id], ...change } };
    this.review = null;
    this.save();
  }

  submit() {
    if (!this.ready) return;
    this.review = reviewRegister(this.reg);
    const got = registerMissions(this.reg);
    this.done = REGISTER_MISSIONS.map(m => m.id).filter(id => got.includes(id) || this.done.includes(id));
    this.save();
  }

  reset() {
    this.reg = empty();
    this.review = null;
    this.done = [];
    this.work?.clear('register');
  }

  save() { this.work?.set('register', { reg: this.reg, ran: !!this.review, done: this.done }); }
}
