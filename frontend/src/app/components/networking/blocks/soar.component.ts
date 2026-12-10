import { Component, OnInit, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { LessonWork } from '../lesson-work.service';
import { CleanRoute, DayResult, DownRoute, Playbook, SOAR_MISSIONS, START, SoarMission, UnknownRoute, minutesText, runDay, soarMissions } from './soar';

interface Saved { pb: Playbook; ran: boolean; done: SoarMission[] }
type Flag = 'enrich' | 'pull' | 'block' | 'reset' | 'ticket' | 'reply' | 'guard';

/** Build a playbook for reported phishing emails, then run it against a test day of seven reports. */
@Component({
  selector: 'app-soar',
  standalone: true,
  imports: [MatIconModule],
  template: `
    <section class="w" aria-label="SOAR playbook lab">
      <header class="head">
        <div class="title"><mat-icon aria-hidden="true">account_tree</mat-icon> Playbook: a user reports a phishing email</div>
        <div class="count" aria-live="polite">{{ done.length }} of {{ missions.length }} missions</div>
      </header>
      <p class="intro">Build the playbook, then run it against Tuesday's seven reports.</p>

      <ol class="missions">
        @for (m of missions; track m.id) {
          <li [class.done]="done.includes(m.id)"><mat-icon aria-hidden="true">{{ done.includes(m.id) ? 'check_circle' : 'radio_button_unchecked' }}</mat-icon> {{ m.text }}</li>
        }
      </ol>

      <div class="flow">
        <fieldset class="panel">
          <legend class="lbl">1. Check it</legend>
          <label class="check"><input type="checkbox" [checked]="pb.enrich" (change)="flip('enrich')" /> Look up the sender, links and files with the threat intel API</label>
          <span class="defs">Without a lookup, every report counts as unknown.</span>
        </fieldset>
        <fieldset class="panel">
          <legend class="lbl">2. If it is malicious</legend>
          <label class="check"><input type="checkbox" [checked]="pb.pull" (change)="flip('pull')" /> Pull every copy from mailboxes</label>
          <label class="check"><input type="checkbox" [checked]="pb.block" (change)="flip('block')" /> Block the sender's domain</label>
          <label class="check"><input type="checkbox" [checked]="pb.reset" (change)="flip('reset')" /> Reset the passwords of anyone who clicked, and of the sender if it is ours</label>
        </fieldset>
        <fieldset class="panel">
          <legend class="lbl">3. If it is clean</legend>
          <div class="picks" role="radiogroup" aria-label="If it is clean">
            @for (o of cleanOpts; track o.id) {
              <button type="button" role="radio" class="pick" [class.on]="pb.onClean === o.id" [attr.aria-checked]="pb.onClean === o.id" (click)="setClean(o.id)">{{ o.name }}</button>
            }
          </div>
        </fieldset>
        <fieldset class="panel">
          <legend class="lbl">4. If the verdict is unknown</legend>
          <div class="picks" role="radiogroup" aria-label="If the verdict is unknown">
            @for (o of unknownOpts; track o.id) {
              <button type="button" role="radio" class="pick" [class.on]="pb.onUnknown === o.id" [attr.aria-checked]="pb.onUnknown === o.id" (click)="setUnknown(o.id)">{{ o.name }}</button>
            }
          </div>
        </fieldset>
        <fieldset class="panel">
          <legend class="lbl">5. If the threat intel API does not answer</legend>
          <div class="picks" role="radiogroup" aria-label="If the threat intel API does not answer">
            @for (o of downOpts; track o.id) {
              <button type="button" role="radio" class="pick" [class.on]="pb.intelDown === o.id" [attr.aria-checked]="pb.intelDown === o.id" (click)="setDown(o.id)">{{ o.name }}</button>
            }
          </div>
        </fieldset>
        <fieldset class="panel">
          <legend class="lbl">6. Every report</legend>
          <label class="check"><input type="checkbox" [checked]="pb.ticket" (change)="flip('ticket')" /> Open a ticket</label>
          <label class="check"><input type="checkbox" [checked]="pb.reply" (change)="flip('reply')" /> Reply to the person who reported it</label>
        </fieldset>
        <fieldset class="panel">
          <legend class="lbl">Guard rail</legend>
          <label class="check"><input type="checkbox" [checked]="pb.guard" (change)="flip('guard')" /> Never block our own domain or an allow-listed partner</label>
        </fieldset>
      </div>

      <div class="controls">
        <button type="button" class="btn primary" (click)="run()"><mat-icon aria-hidden="true">play_arrow</mat-icon> Run Tuesday</button>
        <span class="spacer"></span>
        <button type="button" class="btn ghost" (click)="reset()">Start over</button>
      </div>

      @if (day; as d) {
        <div class="metrics" aria-live="polite">
          <div class="metric" [class.good]="d.contained === d.phish" [class.bad]="d.contained < d.phish"><span class="v">{{ d.contained }} of {{ d.phish }}</span><span class="l">phish contained</span></div>
          <div class="metric" [class.good]="d.slowest !== null && d.slowest <= 30" [class.bad]="d.slowest === null || d.slowest > 30"><span class="v">{{ time(d.slowest) }}</span><span class="l">slowest to contain</span></div>
          <div class="metric" [class.good]="d.analyst < 60" [class.bad]="d.analyst >= 60"><span class="v">{{ d.analyst }} min</span><span class="l">analyst time</span></div>
          <div class="metric" [class.good]="d.harms === 0" [class.bad]="d.harms > 0"><span class="v">{{ d.harms }}</span><span class="l">{{ d.harms === 1 ? 'thing' : 'things' }} that went wrong</span></div>
        </div>
        <ul class="items day">
          @for (x of d.results; track x.report.id) {
            @let ok = x.harms.length === 0 && (x.report.truth === 'clean' || x.containedIn !== null);
            <li class="item" [class.good]="ok" [class.bad]="!ok">
              <div class="i-head">
                <mat-icon aria-hidden="true">{{ x.report.truth === 'malicious' ? 'report' : 'mail' }}</mat-icon>
                <div>
                  <div class="i-name">{{ x.report.time }} "{{ x.report.subject }}"</div>
                  <div class="i-sub mono">{{ x.report.from }}</div>
                  <div class="i-sub">Threat intel: {{ x.verdict }}. In fact: {{ x.report.truth === 'malicious' ? 'a phish' : 'legitimate' }}.</div>
                </div>
              </div>
              <div class="outcome" [class.good]="ok" [class.bad]="!ok">{{ x.did.join('. ') }}.@if (x.harms.length) { <strong> {{ x.harms.join(' ') }}</strong> }</div>
            </li>
          }
        </ul>
      }

      @if (done.length === missions.length) {
        <div class="result" role="status"><mat-icon aria-hidden="true">emoji_events</mat-icon>
          <span><strong>All seven.</strong> Automate what is certain, escalate what is not, put guard rails on anything that can do damage, and plan for the day an API the playbook depends on goes down.</span>
        </div>
      }
    </section>
  `,
  styleUrls: ['./forgery.component.scss', './sim.scss'],
})
export class SoarComponent implements OnInit {
  private work = inject(LessonWork, { optional: true });
  readonly missions = SOAR_MISSIONS;
  readonly cleanOpts: { id: CleanRoute; name: string }[] = [{ id: 'close', name: 'Close it' }, { id: 'analyst', name: 'Send it to an analyst' }];
  readonly unknownOpts: { id: UnknownRoute; name: string }[] = [{ id: 'analyst', name: 'Send it to an analyst' }, { id: 'close', name: 'Close it' }, { id: 'malicious', name: 'Treat it as malicious' }];
  readonly downOpts: { id: DownRoute; name: string }[] = [{ id: 'analyst', name: 'Send it to an analyst' }, { id: 'close', name: 'Close it' }, { id: 'wait', name: 'Wait for the API' }];
  pb: Playbook = { ...START };
  day: DayResult | null = null;
  done: SoarMission[] = [];

  ngOnInit() {
    const s = this.work?.get<Saved>('soar');
    if (!s) return;
    const p = s.pb ?? START;
    const flag = (k: Flag) => typeof p[k] === 'boolean' ? p[k] : START[k];
    this.pb = {
      enrich: flag('enrich'), pull: flag('pull'), block: flag('block'), reset: flag('reset'), ticket: flag('ticket'), reply: flag('reply'), guard: flag('guard'),
      onClean: this.cleanOpts.some(o => o.id === p.onClean) ? p.onClean : START.onClean,
      onUnknown: this.unknownOpts.some(o => o.id === p.onUnknown) ? p.onUnknown : START.onUnknown,
      intelDown: this.downOpts.some(o => o.id === p.intelDown) ? p.intelDown : START.intelDown,
    };
    this.day = s.ran ? runDay(this.pb) : null;
    this.done = (Array.isArray(s.done) ? s.done : []).filter(id => SOAR_MISSIONS.some(m => m.id === id));
  }

  time(m: number | null) { return minutesText(m); }

  flip(k: Flag) { this.pb = { ...this.pb, [k]: !this.pb[k] }; this.changed(); }
  setClean(v: CleanRoute) { this.pb = { ...this.pb, onClean: v }; this.changed(); }
  setUnknown(v: UnknownRoute) { this.pb = { ...this.pb, onUnknown: v }; this.changed(); }
  setDown(v: DownRoute) { this.pb = { ...this.pb, intelDown: v }; this.changed(); }
  private changed() { this.day = null; this.save(); }

  run() {
    this.day = runDay(this.pb);
    const got = soarMissions(this.pb);
    this.done = SOAR_MISSIONS.map(m => m.id).filter(id => got.includes(id) || this.done.includes(id));
    this.save();
  }

  reset() {
    this.pb = { ...START };
    this.day = null;
    this.done = [];
    this.work?.clear('soar');
  }

  save() { this.work?.set('soar', { pb: this.pb, ran: !!this.day, done: this.done }); }
}
