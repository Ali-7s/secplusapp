import { Component, OnInit, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { LessonWork } from '../lesson-work.service';
import { DISPOSAL_MISSIONS, DisposalMission, ITEMS, Judgement, METHODS, Method, Picks, disposalMissions, judge } from './disposal';

interface Saved { picks: Picks; ran: boolean; done: DisposalMission[] }

/** Seven items leaving service: choose how each one's data goes, then see what recovery, audit and court find. */
@Component({
  selector: 'app-disposal',
  standalone: true,
  imports: [MatIconModule],
  template: `
    <section class="w" aria-label="Disposal lab">
      <header class="head">
        <div class="title"><mat-icon aria-hidden="true">delete_forever</mat-icon> Disposal desk</div>
        <div class="count" aria-live="polite">{{ done.length }} of {{ missions.length }} missions</div>
      </header>
      <p class="intro">Choose what happens to each item, tick a certificate where you want one, then send it all out.</p>

      <ol class="missions">
        @for (m of missions; track m.id) {
          <li [class.done]="done.includes(m.id)"><mat-icon aria-hidden="true">{{ done.includes(m.id) ? 'check_circle' : 'radio_button_unchecked' }}</mat-icon> {{ m.text }}</li>
        }
      </ol>

      <ul class="items">
        @for (it of items; track it.id) {
          @let r = ran ? result(it.id) : null;
          <li class="item" [class.good]="r?.status === 'good'" [class.bad]="r && r.status !== 'good'">
            <div class="i-head">
              <mat-icon aria-hidden="true">{{ it.icon }}</mat-icon>
              <div><div class="i-name">{{ it.name }}</div><div class="i-sub">{{ it.detail }}</div></div>
            </div>
            <div class="picks" role="radiogroup" [attr.aria-label]="'What happens to the ' + it.name">
              @for (m of methods; track m.id) {
                <button type="button" role="radio" class="pick" [class.on]="picks[it.id].method === m.id" [attr.aria-checked]="picks[it.id].method === m.id"
                  [title]="m.sub" (click)="setMethod(it.id, m.id)">{{ m.name }}</button>
              }
            </div>
            <label class="check"><input type="checkbox" [checked]="picks[it.id].cert" (change)="toggleCert(it.id)" /> Get a certificate of sanitization or destruction</label>
            @if (r) { <div class="outcome" [class.good]="r.status === 'good'" [class.bad]="r.status !== 'good'" role="status">{{ r.text }}</div> }
          </li>
        }
      </ul>

      <div class="controls">
        <button type="button" class="btn primary" [attr.aria-disabled]="!ready" (click)="send()"><mat-icon aria-hidden="true">local_shipping</mat-icon> Send it all out</button>
        @if (!ready) { <span class="defs">Choose something for all seven first.</span> }
        <span class="spacer"></span>
        <button type="button" class="btn ghost" (click)="reset()">Start over</button>
      </div>
      @if (ran) {
        <div class="metrics">
          <div class="metric" [class.good]="safe === items.length" [class.bad]="safe < items.length"><span class="v">{{ safe }} of {{ items.length }}</span><span class="l">handled correctly</span></div>
        </div>
      }

      @if (done.length === missions.length) {
        <div class="result" role="status"><mat-icon aria-hidden="true">emoji_events</mat-icon>
          <span><strong>All six.</strong> Match the method to the media and to what happens next: overwrite a working hard drive, cryptographically erase encrypted flash, shred or degauss what is broken or done with, keep what is on hold, and get proof for anything that leaves.</span>
        </div>
      }
    </section>
  `,
  styleUrls: ['./forgery.component.scss', './sim.scss'],
})
export class DisposalComponent implements OnInit {
  private work = inject(LessonWork, { optional: true });
  readonly missions = DISPOSAL_MISSIONS;
  readonly items = ITEMS;
  readonly methods = METHODS;
  picks: Picks = Object.fromEntries(ITEMS.map(i => [i.id, { method: null, cert: false }]));
  ran = false;
  done: DisposalMission[] = [];

  ngOnInit() {
    const s = this.work?.get<Saved>('disposal');
    if (!s) return;
    const ids = METHODS.map(m => m.id);
    for (const i of ITEMS) {
      const p = s.picks?.[i.id];
      if (p) this.picks[i.id] = { method: ids.includes(p.method as Method) ? p.method : null, cert: !!p.cert };
    }
    this.ran = !!s.ran && this.ready;
    this.done = (Array.isArray(s.done) ? s.done : []).filter(id => DISPOSAL_MISSIONS.some(m => m.id === id));
  }

  get ready() { return ITEMS.every(i => this.picks[i.id].method); }
  get safe() { return ITEMS.filter(i => this.result(i.id)?.status === 'good').length; }

  result(id: string): Judgement | null {
    const item = ITEMS.find(i => i.id === id)!;
    const p = this.picks[id];
    return p.method ? judge(item, p.method, p.cert) : null;
  }

  setMethod(id: string, m: Method) { this.picks[id] = { ...this.picks[id], method: m }; this.ran = false; this.save(); }
  toggleCert(id: string) { this.picks[id] = { ...this.picks[id], cert: !this.picks[id].cert }; this.ran = false; this.save(); }

  send() {
    if (!this.ready) return;
    this.ran = true;
    const got = disposalMissions(this.picks);
    this.done = DISPOSAL_MISSIONS.map(m => m.id).filter(id => got.includes(id) || this.done.includes(id));
    this.save();
  }

  reset() {
    this.picks = Object.fromEntries(ITEMS.map(i => [i.id, { method: null, cert: false }]));
    this.ran = false;
    this.done = [];
    this.work?.clear('disposal');
  }

  save() { this.work?.set('disposal', { picks: this.picks, ran: this.ran, done: this.done }); }
}
