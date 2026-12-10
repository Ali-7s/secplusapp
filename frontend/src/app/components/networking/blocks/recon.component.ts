import { Component, OnInit, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { LessonWork } from '../lesson-work.service';
import { ACTIONS, ActionId, HOSTS, NIGHT_START, RECON_MISSIONS, ReconMission, ReconState, Step, reconMissions, replay } from './recon';

interface Saved { steps: Step[]; night: boolean; target: string; done: ReconMission[] }

/** The first night of an external penetration test: passive research, then active scans inside the rules. */
@Component({
  selector: 'app-recon',
  standalone: true,
  imports: [MatIconModule],
  template: `
    <section class="w" aria-label="Reconnaissance lab">
      <header class="head">
        <div class="title"><mat-icon aria-hidden="true">travel_explore</mat-icon> Penetration test: client.example</div>
        <div class="count" aria-live="polite">{{ done.length }} of {{ missions.length }} missions</div>
      </header>

      <ol class="missions">
        @for (m of missions; track m.id) {
          <li [class.done]="done.includes(m.id)"><mat-icon aria-hidden="true">{{ done.includes(m.id) ? 'check_circle' : 'radio_button_unchecked' }}</mat-icon> {{ m.text }}</li>
        }
      </ol>

      <div class="roe">
        <div class="lbl">Rules of engagement (signed)</div>
        <ul>
          <li><strong>Scope:</strong> <span class="mono">203.0.113.0/24</span>, owned by the client. Nothing else.</li>
          <li><strong>Window:</strong> active testing from {{ nightStart }} only.</li>
          <li><strong>Not allowed:</strong> social engineering or denial of service.</li>
          <li><strong>Environment:</strong> partially known: you were given the domain and the address range, nothing more.</li>
        </ul>
      </div>

      <div class="state clock">
        <span>Now: <strong>{{ night ? nightStart + ', testing window open' : '14:00, business hours' }}</strong></span>
        @if (!night) { <button type="button" class="btn ghost" (click)="wait()"><mat-icon aria-hidden="true">bedtime</mat-icon> Wait until {{ nightStart }}</button> }
      </div>

      <div class="cols">
        <div class="side">
          <fieldset class="panel">
            <legend>Passive: nothing reaches the client</legend>
            @for (a of passive; track a.id) {
              <button type="button" class="opt" (click)="act(a.id)"><span class="body"><span class="nm">{{ a.name }}</span><span class="sub">{{ a.sub }}</span></span></button>
            }
          </fieldset>
          <fieldset class="panel">
            <legend>Active: sends traffic to the target</legend>
            <label class="box"><span class="lbl">Target for scans and banner grabs</span>
              <select class="sel" (change)="setTarget($any($event.target).value)" aria-label="Target host">
                @if (!state.known.length) { <option value="">No hosts found yet</option> }
                @for (ip of knownSorted; track ip) { <option [value]="ip" [selected]="ip === target">{{ ip }} {{ hostName(ip) }}</option> }
              </select>
            </label>
            @for (a of active; track a.id) {
              <button type="button" class="opt" [attr.aria-disabled]="a.target && !target" (click)="act(a.id)">
                <span class="body"><span class="nm">{{ a.name }}{{ a.target && target ? ' on ' + target : '' }}</span><span class="sub">{{ a.sub }}</span></span>
              </button>
            }
          </fieldset>
        </div>
        <fieldset class="panel">
          <legend>Hosts found</legend>
          @if (!state.known.length) { <span class="defs">None yet.</span> }
          @else {
            <div class="scroll-x">
              <table class="grid-table">
                <thead><tr><th scope="col">Host</th><th scope="col">Owner</th><th scope="col">Open ports</th></tr></thead>
                <tbody>
                  @for (ip of knownSorted; track ip) {
                    <tr>
                      <td><span class="mono">{{ ip }}</span><br /><span class="defs">{{ hostName(ip) }}</span></td>
                      <td [class.red]="state.owners.includes(ip) && !inScope(ip)">{{ state.owners.includes(ip) ? owner(ip) : 'not checked' }}</td>
                      <td class="mono">{{ ports(ip) }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </fieldset>
      </div>

      @if (state.log.length) {
        <div class="log-h"><span>Log, newest first</span><span class="spacer"></span><span class="defs">{{ state.violations }} {{ state.violations === 1 ? 'rule' : 'rules' }} broken</span>
          <button type="button" class="btn ghost" (click)="reset()">Start over</button></div>
        <ol class="log">
          @for (l of newestFirst; track $index) {
            <li [class.viol]="l.violation">
              <div class="a-h"><strong>{{ l.name }}</strong><span class="chip-s" [class.act]="l.active">{{ l.active ? 'active' : 'passive' }}</span><span class="defs">{{ l.step.night ? nightStart : '14:00' }}</span></div>
              <pre class="code">{{ l.lines.join('\\n') }}</pre>
              @if (l.violation) { <div class="note red"><mat-icon aria-hidden="true">gavel</mat-icon> {{ l.violation }}</div> }
            </li>
          }
        </ol>
      }

      @if (done.length === missions.length) {
        <div class="result" role="status"><mat-icon aria-hidden="true">emoji_events</mat-icon>
          <span><strong>All six.</strong> Passive first, because it is invisible and free; check who owns every address; then go active only inside the scope and the window the client signed.</span>
        </div>
      }
    </section>
  `,
  styleUrls: ['./forgery.component.scss', './sim.scss'],
})
export class ReconComponent implements OnInit {
  private work = inject(LessonWork, { optional: true });
  readonly missions = RECON_MISSIONS;
  readonly nightStart = NIGHT_START;
  readonly passive = ACTIONS.filter(a => !a.active);
  readonly active = ACTIONS.filter(a => a.active);
  steps: Step[] = [];
  night = false;
  target = '';
  state: ReconState = replay([]);
  done: ReconMission[] = [];

  ngOnInit() {
    const s = this.work?.get<Saved>('recon');
    if (!s) return;
    const ids = ACTIONS.map(a => a.id);
    this.steps = (Array.isArray(s.steps) ? s.steps : []).filter(x => ids.includes(x.action)).map(x => ({ action: x.action, target: x.target, night: !!x.night }));
    this.night = !!s.night;
    this.state = replay(this.steps);
    this.target = this.state.known.includes(s.target) ? s.target : '';
    this.done = (Array.isArray(s.done) ? s.done : []).filter(id => RECON_MISSIONS.some(m => m.id === id));
  }

  get knownSorted() { return HOSTS.map(h => h.ip).filter(ip => this.state.known.includes(ip)); }
  get newestFirst() { return [...this.state.log].reverse(); }
  hostName(ip: string) { return HOSTS.find(h => h.ip === ip)!.name; }
  owner(ip: string) { const h = HOSTS.find(x => x.ip === ip)!; return h.inScope ? 'the client (in scope)' : `${h.owner} (out of scope)`; }
  inScope(ip: string) { return HOSTS.find(h => h.ip === ip)!.inScope; }
  ports(ip: string) {
    if (!this.steps.some(s => s.action === 'scan' && s.target === ip)) return 'not scanned';
    return HOSTS.find(h => h.ip === ip)!.ports.map(([p]) => p).join(', ');
  }

  setTarget(ip: string) { this.target = ip; this.save(); }
  wait() { this.night = true; this.save(); }

  act(id: ActionId) {
    const a = ACTIONS.find(x => x.id === id)!;
    if (a.target && !this.target) return;
    this.steps = [...this.steps, { action: id, target: a.target ? this.target : undefined, night: this.night }];
    this.state = replay(this.steps);
    if (!this.target && this.knownSorted.length) this.target = this.knownSorted[0];
    const got = reconMissions(this.steps);
    this.done = RECON_MISSIONS.map(m => m.id).filter(m => got.includes(m) || this.done.includes(m));
    this.save();
  }

  reset() {
    this.steps = [];
    this.night = false;
    this.target = '';
    this.state = replay([]);
    this.done = [];
    this.work?.clear('recon');
  }

  save() { this.work?.set('recon', { steps: this.steps, night: this.night, target: this.target, done: this.done }); }
}
