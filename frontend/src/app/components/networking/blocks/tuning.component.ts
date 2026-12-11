import { Component, OnInit, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { LessonWork } from '../lesson-work.service';
import { CAPACITY, RULES, SOURCES, SourceId, TUNING_MISSIONS, TUNING_START, TuningMission, TuningPlan, TuningWeek, runTuning, tuningMissions } from './tuning';

interface Saved { p: TuningPlan; ran: boolean; done: TuningMission[] }

/** Choose the SIEM's log sources, tune its rules and retention, then run a week with seven attacks in the noise. */
@Component({
  selector: 'app-tuning',
  standalone: true,
  imports: [MatIconModule],
  template: `
    <section class="w" aria-label="SIEM tuning lab">
      <header class="head">
        <div class="title"><mat-icon aria-hidden="true">tune</mat-icon> Tune the SIEM</div>
        <div class="count" aria-live="polite">{{ done.length }} of {{ missions.length }} missions</div>
      </header>
      <p class="intro">Two analysts can read {{ capacity }} alerts a day. Set up the SIEM, then run the week.</p>

      <ol class="missions">
        @for (m of missions; track m.id) {
          <li [class.done]="done.includes(m.id)"><mat-icon aria-hidden="true">{{ done.includes(m.id) ? 'check_circle' : 'radio_button_unchecked' }}</mat-icon> {{ m.text }}</li>
        }
      </ol>

      <div class="flow">
        <fieldset class="panel">
          <legend class="lbl">Logs sent to the SIEM (log aggregation)</legend>
          @for (s of sources; track s.id) {
            <label class="check"><input type="checkbox" [checked]="p.sources.includes(s.id)" (change)="toggleSource(s.id)" /> {{ s.name }}</label>
          }
        </fieldset>
        <fieldset class="panel">
          <legend class="lbl">Log retention</legend>
          <label class="check"><input type="checkbox" [checked]="p.archive" (change)="set({ archive: !p.archive })" /> Archive logs for a year after 30 days searchable</label>
        </fieldset>
      </div>

      <ul class="items">
        @for (r of rules; track r.id) {
          <li class="item">
            <div class="i-head">
              <mat-icon aria-hidden="true">rule</mat-icon>
              <div><div class="i-name">{{ r.name }}</div><div class="i-sub">Uses: {{ sourceName(r.source) }}</div></div>
            </div>
            <div class="picks" role="radiogroup" [attr.aria-label]="r.name">
              @for (o of r.options; track o.id) {
                <button type="button" role="radio" class="pick" [class.on]="p.rules[r.id] === o.id" [attr.aria-checked]="p.rules[r.id] === o.id" (click)="setRule(r.id, o.id)">{{ o.name }}</button>
              }
            </div>
          </li>
        }
      </ul>

      <div class="controls">
        <button type="button" class="btn primary" (click)="run()"><mat-icon aria-hidden="true">play_arrow</mat-icon> Run the week</button>
        <span class="spacer"></span>
        <button type="button" class="btn ghost" (click)="reset()">Start over</button>
      </div>

      @if (week; as w) {
        <div class="metrics" aria-live="polite">
          <div class="metric" [class.good]="!w.overloaded" [class.bad]="w.overloaded"><span class="v">{{ w.perDay }}</span><span class="l">alerts a day, for {{ capacity }} that can be read</span></div>
          <div class="metric" [class.good]="caught === w.attacks.length" [class.bad]="caught < w.attacks.length"><span class="v">{{ caught }} of {{ w.attacks.length }}</span><span class="l">attacks caught</span></div>
        </div>
        <ul class="items day">
          @for (a of w.attacks; track a.id) {
            <li class="item" [class.good]="a.ok" [class.bad]="!a.ok">
              <div class="i-head">
                <mat-icon aria-hidden="true">{{ a.ok ? 'notifications_active' : 'cancel' }}</mat-icon>
                <div><div class="i-name">{{ a.when }}</div><div class="i-sub">{{ a.what }}</div></div>
              </div>
              <div class="outcome" [class.good]="a.ok" [class.bad]="!a.ok">{{ a.text }}</div>
            </li>
          }
          <li class="item" [class.good]="w.archive.ok" [class.bad]="!w.archive.ok">
            <div class="i-head"><mat-icon aria-hidden="true">inventory_2</mat-icon><div class="i-name">Four months later</div></div>
            <div class="outcome" [class.good]="w.archive.ok" [class.bad]="!w.archive.ok">{{ w.archive.text }}</div>
          </li>
        </ul>
      }

      @if (done.length === missions.length) {
        <div class="result" role="status"><mat-icon aria-hidden="true">emoji_events</mat-icon>
          <span><strong>All five.</strong> Aggregate every log source the rules need, including SCAP scans that check servers against a benchmark the same standard way every night, set thresholds that skip everyday mistakes, exclude only the exact source of known noise, move low-risk findings into reports, and archive logs for investigations.</span>
        </div>
      }
    </section>
  `,
  styleUrls: ['./forgery.component.scss', './sim.scss'],
})
export class TuningComponent implements OnInit {
  private work = inject(LessonWork, { optional: true });
  readonly missions = TUNING_MISSIONS;
  readonly sources = SOURCES;
  readonly rules = RULES;
  readonly capacity = CAPACITY;
  p: TuningPlan = { ...TUNING_START, sources: [], rules: { ...TUNING_START.rules } };
  week: TuningWeek | null = null;
  done: TuningMission[] = [];

  ngOnInit() {
    const s = this.work?.get<Saved>('tuning');
    if (!s) return;
    const q = s.p ?? TUNING_START;
    this.p = {
      sources: SOURCES.map(x => x.id).filter(id => Array.isArray(q.sources) && q.sources.includes(id)),
      rules: Object.fromEntries(RULES.map(r => [r.id, r.options.some(o => o.id === q.rules?.[r.id]) ? q.rules[r.id] : TUNING_START.rules[r.id]])),
      archive: !!q.archive,
    };
    this.week = s.ran ? runTuning(this.p) : null;
    this.done = (Array.isArray(s.done) ? s.done : []).filter(id => TUNING_MISSIONS.some(m => m.id === id));
  }

  get caught() { return this.week?.attacks.filter(a => a.ok).length ?? 0; }
  sourceName(id: SourceId) { return SOURCES.find(s => s.id === id)!.name; }

  set(change: Partial<TuningPlan>) { this.p = { ...this.p, ...change }; this.week = null; this.save(); }
  setRule(id: string, opt: string) { this.set({ rules: { ...this.p.rules, [id]: opt } }); }
  toggleSource(id: SourceId) {
    const on = this.p.sources.includes(id);
    this.set({ sources: SOURCES.map(s => s.id).filter(x => x === id ? !on : this.p.sources.includes(x)) });
  }

  run() {
    this.week = runTuning(this.p);
    const got = tuningMissions(this.p);
    this.done = TUNING_MISSIONS.map(m => m.id).filter(id => got.includes(id) || this.done.includes(id));
    this.save();
  }

  reset() {
    this.p = { ...TUNING_START, sources: [], rules: { ...TUNING_START.rules } };
    this.week = null;
    this.done = [];
    this.work?.clear('tuning');
  }

  save() { this.work?.set('tuning', { p: this.p, ran: !!this.week, done: this.done }); }
}
