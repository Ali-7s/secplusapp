import { Component, OnInit, inject } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { LessonWork } from '../lesson-work.service';
import { BIRTHDAY_MISSIONS, BITS, BirthdayMission, Bits, FAIR, Search, TARGET_CAP, UNFAIR, birthdayMissions, hex, pairSearch, targetSearch, variant } from './birthday';

interface Saved { bits: Bits; done: BirthdayMission[]; log: Search[] }

/** Make look-alike versions of a fair and an unfair contract until two share a fingerprint, then try matching a signed one. */
@Component({
  selector: 'app-birthday',
  standalone: true,
  imports: [MatIconModule, DecimalPipe],
  template: `
    <section class="w" aria-label="Birthday attack lab">
      <header class="head">
        <div class="title"><mat-icon aria-hidden="true">cake</mat-icon> Two contracts, one fingerprint</div>
        <div class="count" aria-live="polite">{{ done.length }} of {{ missions.length }} missions</div>
      </header>
      <p class="intro">Lee will sign the fair contract. Each version adds extra spaces nobody notices, which changes its fingerprint.</p>

      <ol class="missions">
        @for (m of missions; track m.id) {
          <li [class.done]="done.includes(m.id)"><mat-icon aria-hidden="true">{{ done.includes(m.id) ? 'check_circle' : 'radio_button_unchecked' }}</mat-icon> {{ m.text }}</li>
        }
      </ol>

      <div class="deal">
        <div class="contract"><span class="lbl">Fair, for Lee to sign</span><span>{{ fair }}</span></div>
        <div class="contract bad"><span class="lbl">Unfair, to swap in later</span><span>{{ unfair }}</span></div>
      </div>

      <div class="picks" role="radiogroup" aria-label="Fingerprint length">
        <span class="plbl">Fingerprint length</span>
        @for (b of bitsList; track b) {
          <button type="button" role="radio" class="pick" [class.on]="bits === b" [attr.aria-checked]="bits === b" (click)="setBits(b)">{{ b }} bits</button>
        }
      </div>

      <div class="controls">
        <button type="button" class="btn primary" (click)="go('pair')"><mat-icon aria-hidden="true">compare_arrows</mat-icon> Find any matching pair</button>
        <button type="button" class="btn" (click)="go('target')"><mat-icon aria-hidden="true">my_location</mat-icon> Match the signed contract</button>
      </div>

      @if (log.length) {
        <div class="log-h"><span>Searches, newest first</span><span class="spacer"></span><button type="button" class="btn ghost" (click)="reset()">Start over</button></div>
        <ol class="log" aria-live="polite">
          @for (s of recent; track $index) {
            <li [class.ok]="s.found" [class.no]="!s.found">
              <div class="a-h"><mat-icon aria-hidden="true">{{ s.found ? 'link' : 'link_off' }}</mat-icon>
                <strong>{{ s.bits }} bits, {{ s.kind === 'pair' ? 'any pair' : 'the signed contract' }}: {{ s.tries | number }} versions</strong></div>
              @if (s.kind === 'pair' && s.found) {
                <div>Fair version {{ s.fair }} and unfair version {{ s.unfair }} both have fingerprint <code>{{ code(s) }}</code>. Lee signs the fair one, and the signature fits the unfair one too. A birthday attack needs only about 2<sup>{{ s.bits / 2 }}</sup> = {{ half(s.bits) | number }} versions of each.</div>
                <div class="pair">
                  <span class="mono">{{ shown(fairText, s.fair!) }}</span>
                  <span class="mono bad">{{ shown(unfairText, s.unfair!) }}</span>
                </div>
              } @else if (s.found) {
                <div>Unfair version {{ s.unfair }} matches the fingerprint Lee signed, <code>{{ code(s) }}</code>. Matching one fixed fingerprint needs about 2<sup>{{ s.bits }}</sup> = {{ full(s.bits) | number }} tries, far more than a pair.</div>
              } @else {
                <div>No match after {{ cap | number }} versions. Matching one fixed {{ s.bits }}-bit fingerprint needs about 2<sup>{{ s.bits }}</sup> = {{ full(s.bits) | number }} tries.</div>
              }
            </li>
          }
        </ol>
      }

      @if (done.length === missions.length) {
        <div class="result" role="status"><mat-icon aria-hidden="true">emoji_events</mat-icon>
          <span><strong>All four.</strong> Finding any two inputs that match takes about the square root of the work of matching one given input: 2<sup>n/2</sup> instead of 2<sup>n</sup>. That is why a hash needs twice the bits you might expect, why MD5 and SHA-1 fall to collisions, and why signatures use SHA-256 or longer.</span>
        </div>
      }
    </section>
  `,
  styleUrls: ['./forgery.component.scss', './sim.scss'],
  styles: [`
    .deal { display: grid; gap: 6px; margin: 0 0 10px; }
    .contract { display: grid; gap: 2px; padding: 8px 10px; border-radius: 8px; border-left: 4px solid var(--c-success); background: var(--c-surface-2);
      font-size: 13.5px; line-height: 1.5; color: var(--c-text);
      &.bad { border-left-color: var(--c-error); } }
    .pair { display: grid; gap: 4px; margin-top: 6px; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; line-height: 1.5; padding: 4px 8px; border-radius: 6px;
      background: var(--c-surface); border: 1px solid var(--c-border); color: var(--c-text); overflow-wrap: anywhere;
      &.bad { border-color: var(--c-error); } }
    code { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-weight: 700; }
  `],
})
export class BirthdayComponent implements OnInit {
  private work = inject(LessonWork, { optional: true });
  readonly missions = BIRTHDAY_MISSIONS;
  readonly bitsList = BITS;
  readonly fair = FAIR;
  readonly unfair = UNFAIR;
  readonly fairText = FAIR;
  readonly unfairText = UNFAIR;
  readonly cap = TARGET_CAP;

  bits: Bits = 16;
  done: BirthdayMission[] = [];
  log: Search[] = [];

  ngOnInit() {
    const s = this.work?.get<Saved>('birthday');
    if (!s) return;
    if (BITS.includes(s.bits)) this.bits = s.bits;
    this.done = (Array.isArray(s.done) ? s.done : []).filter(id => BIRTHDAY_MISSIONS.some(m => m.id === id));
    this.log = Array.isArray(s.log) ? s.log.filter(x => BITS.includes(x?.bits)).slice(-12) : [];
  }

  get recent() { return [...this.log].reverse(); }
  code(s: Search) { return hex(s.print!, s.bits); }
  half(bits: number) { return 2 ** (bits / 2); }
  full(bits: number) { return 2 ** bits; }
  /** A version with each extra space shown as a dot, so the difference can be seen. */
  shown(text: string, i: number) { return variant(text, i).replace(/ {2}/g, ' · '); }

  setBits(b: Bits) { this.bits = b; this.save(); }

  go(kind: 'pair' | 'target') {
    const s = kind === 'pair' ? pairSearch(this.bits) : targetSearch(this.bits);
    const got = birthdayMissions(s);
    this.done = BIRTHDAY_MISSIONS.map(m => m.id).filter(id => got.includes(id) || this.done.includes(id));
    this.log = [...this.log, s].slice(-12);
    this.save();
  }

  reset() {
    this.done = []; this.log = [];
    this.work?.clear('birthday');
  }

  save() { this.work?.set('birthday', { bits: this.bits, done: this.done, log: this.log }); }
}
