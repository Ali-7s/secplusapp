import { Component, OnInit, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { LessonWork } from '../lesson-work.service';
import { RACE_MISSIONS, ROUNDS, RaceCode, RaceMission, RaceRound, RaceRun, codeOf, lineText, raceMissions, runOrder } from './race';

interface Saved { round: RaceRound; code: Record<RaceRound, RaceCode>; order: Record<RaceRound, string[]>; done: RaceMission[] }

/** Two things run at once and you are the scheduler: pick whose next line runs, and watch a check go stale. */
@Component({
  selector: 'app-race',
  standalone: true,
  imports: [MatIconModule],
  template: `
    <section class="w" aria-label="Race condition lab">
      <header class="head">
        <div class="title"><mat-icon aria-hidden="true">sync_problem</mat-icon> Race condition lab</div>
        <div class="count" aria-live="polite">{{ done.length }} of {{ missions.length }} missions</div>
      </header>
      <p class="intro">Two things run at the same time. You are the processor: pick whose next line runs.</p>

      <ol class="missions">
        @for (m of missions; track m.id) {
          <li [class.done]="done.includes(m.id)"><mat-icon aria-hidden="true">{{ done.includes(m.id) ? 'check_circle' : 'radio_button_unchecked' }}</mat-icon> {{ m.text }}</li>
        }
      </ol>

      <div class="tabs" role="tablist" aria-label="Scenario">
        @for (r of rounds; track r.id) {
          <button type="button" role="tab" class="tab" [class.on]="round === r.id" [attr.aria-selected]="round === r.id" (click)="pick(r.id)">{{ r.name }}</button>
        }
      </div>

      <div class="cols">
        <div class="panel">
          <div class="state mono" aria-live="polite">
            @if (round === 'bank') { Balance <strong>\${{ run.balance }}</strong> · Paid out <strong [class.red]="run.paid > 100">\${{ run.paid }}</strong> }
            @else { /tmp/report leads to <strong [class.red]="run.link">{{ run.link ? '/etc/shadow' : "jo's report" }}</strong> }
          </div>
          <div class="actors">
            @for (a of actors; track a.id) {
              <div class="actor">
                <div class="a-name">{{ a.name }}</div>
                <ol class="code-lines mono">
                  @for (l of lines[a.id]; track $index) {
                    <li [class.now]="!run.ended[a.id] && run.pc[a.id] === $index" [class.past]="$index < run.pc[a.id] || (run.ended[a.id] && $index <= run.pc[a.id])">{{ text(l) }}</li>
                  }
                </ol>
                <button type="button" class="btn" [class.primary]="!run.ended[a.id]" [attr.aria-disabled]="!!run.ended[a.id]" (click)="step(a.id)">
                  <mat-icon aria-hidden="true">{{ run.ended[a.id] ? 'check' : 'play_arrow' }}</mat-icon> {{ run.ended[a.id] ? 'Finished' : 'Run next line' }}
                </button>
              </div>
            }
          </div>
          @if (run.log.length) {
            <ol class="log">
              @for (l of run.log; track $index) { <li [class.ok]="l.bad" [class.no]="l.wait">{{ l.text }}</li> }
            </ol>
          }
          @if (run.done) {
            <div class="why" [class.bad]="run.outcome === 'double' || run.outcome === 'leak'" [class.good]="run.outcome !== 'double' && run.outcome !== 'leak'" role="status">{{ verdict }}</div>
          }
          <div class="controls"><button type="button" class="btn ghost" (click)="restart()"><mat-icon aria-hidden="true">replay</mat-icon> Start again</button></div>
        </div>
        <fieldset class="panel">
          <legend>How the code is written</legend>
          @for (c of codes; track c.id) {
            <label class="opt" [class.on]="code[round] === c.id">
              <input type="radio" [name]="'race-' + round" [checked]="code[round] === c.id" (change)="setCode(c.id)" />
              <span class="body"><span class="nm">{{ c.name }}</span></span>
            </label>
          }
        </fieldset>
      </div>

      @if (done.length === missions.length) {
        <div class="result" role="status"><mat-icon aria-hidden="true">emoji_events</mat-icon>
          <span><strong>All seven.</strong> A check is only true at the moment it runs. Close the gap: make the check and the use one step, hold a lock across both, or check the very thing you then use.</span>
        </div>
      }
    </section>
  `,
  styleUrls: ['./forgery.component.scss', './sim.scss'],
})
export class RaceComponent implements OnInit {
  private work = inject(LessonWork, { optional: true });
  readonly missions = RACE_MISSIONS;
  readonly rounds = ROUNDS;
  round: RaceRound = 'bank';
  code: Record<RaceRound, RaceCode> = { bank: 'plain', file: 'check-open' };
  order: Record<RaceRound, string[]> = { bank: [], file: [] };
  done: RaceMission[] = [];
  run!: RaceRun;

  ngOnInit() {
    const s = this.work?.get<Saved>('race');
    if (s) {
      if (s.round === 'file') this.round = 'file';
      for (const r of ROUNDS) {
        if (r.codes.some(c => c.id === s.code?.[r.id])) this.code[r.id] = s.code[r.id];
        const ids = r.actors.map(a => a.id);
        if (Array.isArray(s.order?.[r.id])) this.order[r.id] = s.order[r.id].filter(id => ids.includes(id)).slice(0, 40);
      }
      this.done = (Array.isArray(s.done) ? s.done : []).filter(id => RACE_MISSIONS.some(m => m.id === id));
    }
    this.refresh();
  }

  get actors() { return ROUNDS.find(r => r.id === this.round)!.actors; }
  get codes() { return ROUNDS.find(r => r.id === this.round)!.codes; }
  get lines() { return codeOf(this.round, this.code[this.round]).lines; }
  text(step: string) { return lineText(this.round, step); }

  get verdict(): string {
    switch (this.run.outcome) {
      case 'double': return `$${this.run.paid} paid out of a $100 balance. Both requests checked before either paid, so both checks passed on a balance that was about to change.`;
      case 'one': return `One withdrawal paid, one refused. $${this.run.paid} paid out of $100.`;
      case 'leak': return 'print-report checked one file and opened another. The check was true when it ran and false by the time the file was used.';
      case 'report': return 'print-report printed jo\'s own report. Nothing leaked.';
      default: return 'print-report refused. Nothing leaked.';
    }
  }

  pick(r: RaceRound) { this.round = r; this.refresh(); this.save(); }
  setCode(c: RaceCode) { this.code[this.round] = c; this.order[this.round] = []; this.refresh(); this.save(); }
  restart() { this.order[this.round] = []; this.refresh(); this.save(); }

  step(actor: string) {
    if (this.run.ended[actor]) return;
    this.order[this.round] = [...this.order[this.round], actor];
    this.refresh();
    if (this.run.done) {
      const got = raceMissions(this.round, this.code[this.round], this.order[this.round]);
      this.done = RACE_MISSIONS.map(m => m.id).filter(id => got.includes(id) || this.done.includes(id));
    }
    this.save();
  }

  private refresh() {
    this.run = runOrder(this.round, this.code[this.round], this.order[this.round]);
  }

  save() { this.work?.set('race', { round: this.round, code: this.code, order: this.order, done: this.done }); }
}
