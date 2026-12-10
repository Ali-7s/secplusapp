import { Component, OnInit, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { LessonWork } from '../lesson-work.service';
import { CLAUSES, CONTRACT_MISSIONS, Clause, ContractMission, ContractRun, DOCS, Deal, Doc, WRONG_DOC, contractMissions, runContract } from './contract';

interface Saved { deal: Deal; ran: boolean; done: ContractMission[] }

/** Choose the agreements and clauses for a payroll vendor, then live through two years of events. */
@Component({
  selector: 'app-contract',
  standalone: true,
  imports: [MatIconModule],
  template: `
    <section class="w" aria-label="Vendor contract lab">
      <header class="head">
        <div class="title"><mat-icon aria-hidden="true">handshake</mat-icon> Signing a payroll vendor</div>
        <div class="count" aria-live="polite">{{ done.length }} of {{ missions.length }} missions</div>
      </header>
      <p class="intro">Choose what to sign and what goes in the master agreement, then run two years.</p>

      <ol class="missions">
        @for (m of missions; track m.id) {
          <li [class.done]="done.includes(m.id)"><mat-icon aria-hidden="true">{{ done.includes(m.id) ? 'check_circle' : 'radio_button_unchecked' }}</mat-icon> {{ m.text }}</li>
        }
      </ol>

      <div class="flow">
        <fieldset class="panel">
          <legend class="lbl">Documents to sign</legend>
          @for (d of docs; track d.id) {
            <label class="check"><input type="checkbox" [checked]="deal.docs.includes(d.id)" (change)="toggleDoc(d.id)" /> <span><strong>{{ d.name }}</strong> {{ d.sub }}</span></label>
          }
        </fieldset>
        <fieldset class="panel">
          <legend class="lbl">Clauses in the master agreement</legend>
          @for (c of clauses; track c.id) {
            <label class="check"><input type="checkbox" [checked]="deal.clauses.includes(c.id)" (change)="toggleClause(c.id)" /> {{ c.name }}</label>
          }
        </fieldset>
      </div>

      <div class="controls">
        <button type="button" class="btn primary" (click)="run()"><mat-icon aria-hidden="true">fast_forward</mat-icon> Run two years</button>
        <span class="spacer"></span>
        <button type="button" class="btn ghost" (click)="reset()">Start over</button>
      </div>

      @if (result; as r) {
        <div class="metrics" aria-live="polite">
          <div class="metric" [class.good]="passed === r.results.length" [class.bad]="passed < r.results.length"><span class="v">{{ passed }} of {{ r.results.length }}</span><span class="l">events handled</span></div>
          <div class="metric" [class.good]="!r.wrong.length" [class.bad]="r.wrong.length"><span class="v">{{ r.wrong.length }}</span><span class="l">{{ r.wrong.length === 1 ? 'document' : 'documents' }} that did not fit</span></div>
        </div>
        @if (r.looseClauses) {
          <div class="outcome bad" role="status">{{ r.mouOnly ? 'The clauses sit in a memorandum, which is not a binding contract, so the vendor ignores them.' : 'With no master service agreement, the clauses are in nothing you signed, so none of them bind the vendor.' }}</div>
        }
        @for (w of r.wrong; track w) { <div class="outcome bad">{{ wrongText(w) }}</div> }
        <ul class="items day">
          @for (x of r.results; track x.event.id) {
            <li class="item" [class.good]="x.ok" [class.bad]="!x.ok">
              <div class="i-head">
                <mat-icon aria-hidden="true">{{ x.ok ? 'check_circle' : 'cancel' }}</mat-icon>
                <div><div class="i-name">{{ x.event.when }}</div><div class="i-sub">{{ x.event.what }}</div></div>
              </div>
              <div class="outcome" [class.good]="x.ok" [class.bad]="!x.ok">{{ x.ok ? x.event.good : x.event.bad }}</div>
            </li>
          }
        </ul>
      }

      @if (done.length === missions.length) {
        <div class="result" role="status"><mat-icon aria-hidden="true">emoji_events</mat-icon>
          <span><strong>All seven.</strong> NDA before sharing, an MSA for the terms and its clauses, an SOW for each piece of work, and an SLA for the service levels. MOUs, MOAs and BPAs are for other kinds of relationship.</span>
        </div>
      }
    </section>
  `,
  styleUrls: ['./forgery.component.scss', './sim.scss'],
})
export class ContractComponent implements OnInit {
  private work = inject(LessonWork, { optional: true });
  readonly missions = CONTRACT_MISSIONS;
  readonly docs = DOCS;
  readonly clauses = CLAUSES;
  deal: Deal = { docs: [], clauses: [] };
  result: ContractRun | null = null;
  done: ContractMission[] = [];

  ngOnInit() {
    const s = this.work?.get<Saved>('contract');
    if (!s) return;
    this.deal = {
      docs: DOCS.map(d => d.id).filter(id => s.deal?.docs?.includes(id)),
      clauses: CLAUSES.map(c => c.id).filter(id => s.deal?.clauses?.includes(id)),
    };
    this.result = s.ran ? runContract(this.deal) : null;
    this.done = (Array.isArray(s.done) ? s.done : []).filter(id => CONTRACT_MISSIONS.some(m => m.id === id));
  }

  get passed() { return this.result?.results.filter(x => x.ok).length ?? 0; }
  wrongText(d: Doc) { return WRONG_DOC[d as 'mou' | 'moa' | 'bpa']; }

  toggleDoc(id: Doc) {
    const on = this.deal.docs.includes(id);
    this.deal = { ...this.deal, docs: DOCS.map(d => d.id).filter(x => x === id ? !on : this.deal.docs.includes(x)) };
    this.changed();
  }
  toggleClause(id: Clause) {
    const on = this.deal.clauses.includes(id);
    this.deal = { ...this.deal, clauses: CLAUSES.map(c => c.id).filter(x => x === id ? !on : this.deal.clauses.includes(x)) };
    this.changed();
  }
  private changed() { this.result = null; this.save(); }

  run() {
    this.result = runContract(this.deal);
    const got = contractMissions(this.deal);
    this.done = CONTRACT_MISSIONS.map(m => m.id).filter(id => got.includes(id) || this.done.includes(id));
    this.save();
  }

  reset() {
    this.deal = { docs: [], clauses: [] };
    this.result = null;
    this.done = [];
    this.work?.clear('contract');
  }

  save() { this.work?.set('contract', { deal: this.deal, ran: !!this.result, done: this.done }); }
}
