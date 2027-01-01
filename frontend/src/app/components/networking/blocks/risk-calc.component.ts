import { Component, Input, OnInit, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { LessonWork } from '../lesson-work.service';
import { aroSteps, cash, netSteps, percentSteps, savedSteps, shareSteps, timesSteps } from './by-hand';
import { MdPipe } from './md.pipe';

/** How often something happens: once every N years, or N times a year. */
type Rate = { mode: 'every' | 'per'; n: number };

interface AleState { av: number; ef: number; rate: Rate; cost: number; ef2: number; rate2: Rate }
interface UpState { mtbf: number; mttr: number; sla: number; a: number; b: number }

const ALE_DEFAULTS: AleState = {
  av: 400000, ef: 50, rate: { mode: 'every', n: 5 },
  cost: 20000, ef2: 50, rate2: { mode: 'every', n: 25 },
};
const UP_DEFAULTS: UpState = { mtbf: 1990, mttr: 10, sla: 99.9, a: 99.9, b: 99.5 };

/** One line of the working: the question it answers, the sum, and how to do that sum by hand. */
interface Line {
  n: number;
  name: string;
  ask: string;
  sum: string;
  answer: string;
  steps: string[];
  /** A bar of ten boxes, each 10% of the asset, filled up to the exposure factor. */
  bar?: number;
  /** One box for each year that shares an event's cost, or for each event in a year: what it holds, or its number when there are many. */
  boxes?: string[];
  /** What the picture shows. */
  caption?: string;
}

/**
 * Risk calculators you can play with. `ale` works out SLE and ALE and whether a control pays for itself;
 * `availability` works out uptime from MTBF and MTTR, an SLA's downtime allowance, and chains and redundant pairs.
 */
@Component({
  selector: 'app-risk-calc',
  standalone: true,
  imports: [MatIconModule, MdPipe],
  template: `
    <section class="w" [attr.aria-label]="show === 'ale' ? 'Risk calculator' : 'Availability calculator'">
      @if (show === 'ale') {
        <header class="head"><div class="title"><mat-icon aria-hidden="true">calculate</mat-icon> Risk calculator: is the control worth it?</div>
          <button type="button" class="btn ghost" (click)="resetAle()">Reset</button></header>
        <p class="intro">Change any number. Open a line to see it worked by hand, with no calculator.</p>

        <div class="grid">
          <fieldset>
            <legend>The risk today</legend>
            <label><span>Asset value (AV), $</span><input type="number" min="0" step="1000" [value]="a.av" (input)="typeA('av', $event)" /></label>
            <label><span>Exposure factor (EF): share lost in one event, %</span><input type="number" min="0" max="100" [value]="a.ef" (input)="typeA('ef', $event, 100)" /></label>
            <div class="rate">
              <span>How often it happens</span>
              <div class="rate-row">
                <select [attr.aria-label]="'How often'" (change)="setRate('rate', 'mode', $any($event.target).value)">
                  <option value="every" [selected]="a.rate.mode === 'every'">Once every … years</option>
                  <option value="per" [selected]="a.rate.mode === 'per'">Times per year</option>
                </select>
                <input type="number" min="0" step="any" [value]="a.rate.n" (input)="typeRate('rate', $event)" />
              </div>
            </div>
          </fieldset>
          <fieldset>
            <legend>With the control</legend>
            <label><span>Yearly cost of the control, $</span><input type="number" min="0" step="1000" [value]="a.cost" (input)="typeA('cost', $event)" /></label>
            <label><span>Exposure factor with it, %</span><input type="number" min="0" max="100" [value]="a.ef2" (input)="typeA('ef2', $event, 100)" /></label>
            <div class="rate">
              <span>How often it happens with it</span>
              <div class="rate-row">
                <select [attr.aria-label]="'How often'" (change)="setRate('rate2', 'mode', $any($event.target).value)">
                  <option value="every" [selected]="a.rate2.mode === 'every'">Once every … years</option>
                  <option value="per" [selected]="a.rate2.mode === 'per'">Times per year</option>
                </select>
                <input type="number" min="0" step="any" [value]="a.rate2.n" (input)="typeRate('rate2', $event)" />
              </div>
            </div>
          </fieldset>
        </div>

        @for (g of groups; track g.title) {
          <div class="group">
            <h3 class="sub">{{ g.title }}</h3>
            @if ($first) { <button type="button" class="btn ghost" (click)="toggleAll()">{{ open.length === 8 ? 'Hide all steps' : 'Show all steps' }}</button> }
          </div>
          <ol class="work" [start]="g.lines[0].n">
            @for (l of g.lines; track l.n) {
              <li>
                <button type="button" class="top" [attr.aria-expanded]="open.includes(l.n)" (click)="toggle(l.n)">
                  <span class="n" aria-hidden="true">{{ l.n }}</span>
                  <span class="f">{{ l.name }} <span class="v">{{ l.sum }}</span></span>
                  <strong class="ans">{{ l.answer }}</strong>
                  <mat-icon class="chev" aria-hidden="true">expand_more</mat-icon>
                </button>
                @if (open.includes(l.n)) {
                  <div class="by-hand">
                    <p class="ask">{{ l.ask }}</p>
                    @if (l.bar !== undefined) {
                      <div class="bar" aria-hidden="true"><span [style.width.%]="l.bar"></span></div>
                    }
                    @if (l.boxes; as boxes) {
                      <div class="boxes" aria-hidden="true">
                        @for (x of boxes; track $index) { <span>{{ x }}</span> }
                      </div>
                    }
                    @if (l.caption) { <p class="cap">{{ l.caption }}</p> }
                    <ol class="steps">
                      @for (step of l.steps; track $index) { <li [innerHTML]="step | md"></li> }
                    </ol>
                  </div>
                }
              </li>
            }
          </ol>
        }
        <p class="verdict" role="status" [class.ok]="net > 0" [class.warn]="net <= 0">
          <mat-icon aria-hidden="true">{{ net > 0 ? 'thumb_up' : 'thumb_down' }}</mat-icon>
          @if (net > 0) {
            <span><strong>Worth it.</strong> The control saves more each year than it costs. This is <strong>mitigation</strong>.</span>
          } @else {
            <span><strong>Not worth it.</strong> The control costs more than the loss it prevents. Consider <strong>accepting</strong> the risk, or <strong>transferring</strong> it (insurance).</span>
          }
        </p>
      } @else {
        <header class="head"><div class="title"><mat-icon aria-hidden="true">speed</mat-icon> Availability calculator</div>
          <button type="button" class="btn ghost" (click)="resetUp()">Reset</button></header>

        <h3 class="sub">From MTBF and MTTR</h3>
        <div class="row">
          <label><span>MTBF, hours</span><input type="number" min="0" [value]="u.mtbf" (input)="typeU('mtbf', $event)" /></label>
          <label><span>MTTR, hours</span><input type="number" min="0" [value]="u.mttr" (input)="typeU('mttr', $event)" /></label>
        </div>
        <p class="line">Availability = MTBF ÷ (MTBF + MTTR) = {{ fmt(u.mtbf) }} ÷ {{ fmt(u.mtbf + u.mttr) }} = <strong>{{ pct(fromMtbf) }}</strong></p>

        <h3 class="sub">What an SLA allows</h3>
        <div class="row">
          <label><span>Promised availability, %</span><input type="number" min="0" max="100" step="0.01" [value]="u.sla" (input)="typeU('sla', $event, 100)" /></label>
        </div>
        <p class="line">Downtime allowed: <strong>{{ dur(downMonth) }}</strong> in a 30-day month (43,200 minutes × {{ fmt(100 - u.sla) }}%),
          or <strong>{{ dur(downYear) }}</strong> in a year.</p>

        <h3 class="sub">Chains and redundant pairs</h3>
        <div class="row">
          <label><span>Component A, %</span><input type="number" min="0" max="100" step="0.01" [value]="u.a" (input)="typeU('a', $event, 100)" /></label>
          <label><span>Component B, %</span><input type="number" min="0" max="100" step="0.01" [value]="u.b" (input)="typeU('b', $event, 100)" /></label>
        </div>
        <ul class="pairs">
          <li><mat-icon aria-hidden="true">link</mat-icon>
            <span><strong>In series</strong> (both must be up): A × B = {{ pct(u.a / 100) }} × {{ pct(u.b / 100) }} = <strong>{{ pct(series) }}</strong>. Always below the weaker one.</span></li>
          <li><mat-icon aria-hidden="true">call_split</mat-icon>
            <span><strong>B doubled up</strong> (either copy will do): 1 − (1 − B)² = 1 − {{ fmt4(1 - u.b / 100) }}² = <strong>{{ pct(pairB) }}</strong>. Both copies have to fail at once.</span></li>
          <li><mat-icon aria-hidden="true">hub</mat-icon>
            <span><strong>A in series with doubled-up B</strong>: {{ pct(u.a / 100) }} × {{ pct(pairB) }} = <strong>{{ pct(u.a / 100 * pairB) }}</strong>. The chain is now limited by A.</span></li>
        </ul>
      }
    </section>
  `,
  styleUrl: './risk-calc.component.scss',
})
export class RiskCalcComponent implements OnInit {
  private work = inject(LessonWork, { optional: true });

  @Input() show: 'ale' | 'availability' = 'ale';

  a: AleState = structuredClone(ALE_DEFAULTS);
  u: UpState = { ...UP_DEFAULTS };
  /** The lines whose steps are showing. None to start with: the steps are for those who want them. */
  open: number[] = [];

  ngOnInit() {
    this.open = this.work?.get<number[]>('risk:steps') ?? [];
    this.a = { ...structuredClone(ALE_DEFAULTS), ...this.work?.get<AleState>('risk:ale') };
    this.u = { ...UP_DEFAULTS, ...this.work?.get<UpState>('risk:up') };
  }

  // ── ALE ──────────────────────────────────────────────────────────
  get sle() { return this.a.av * this.a.ef / 100; }
  get aro() { return aro(this.a.rate); }
  get ale() { return this.sle * this.aro; }
  get sle2() { return this.a.av * this.a.ef2 / 100; }
  get aro2() { return aro(this.a.rate2); }
  get ale2() { return this.sle2 * this.aro2; }
  get net() { return this.ale - this.ale2 - this.a.cost; }

  toggle(n: number) { this.setOpen(this.open.includes(n) ? this.open.filter(x => x !== n) : [...this.open, n]); }
  toggleAll() { this.setOpen(this.open.length === 8 ? [] : [1, 2, 3, 4, 5, 6, 7, 8]); }

  private setOpen(lines: number[]) {
    this.open = lines;
    if (lines.length) this.work?.set('risk:steps', lines);
    else this.work?.clear('risk:steps');
  }

  private worked?: { from: AleState; groups: { title: string; lines: Line[] }[] };

  /** The eight lines, worked by hand. `a` is replaced on every change, so it tells when to work them out again. */
  get groups() {
    if (this.worked?.from !== this.a) this.worked = { from: this.a, groups: this.work8() };
    return this.worked.groups;
  }

  private work8() {
    const a = this.a, saved = this.ale - this.ale2;
    const sameLoss = a.ef2 === a.ef, sameRate = this.aro2 === this.aro;
    return [
      { title: 'The risk today', lines: [
        this.sleLine(1, 'SLE = AV × EF', 'What does one event cost?', a.ef),
        this.aroLine(2, 'ARO', 'How many times a year does it happen?', a.rate),
        this.aleLine(3, 'ALE = SLE × ARO', 'So what does it cost in a normal year?', this.sle, a.rate),
      ] },
      { title: 'The same three lines with the control', lines: [
        sameLoss
          ? this.same(4, 'SLE with the control', 'What does one event cost now?', `${cash(a.av)} × ${a.ef2}%`, cash(this.sle2), `The exposure factor is still ${a.ef2}%, so one event does the same damage as in line 1: **${cash(this.sle2)}**. Nothing to work out.`)
          : this.sleLine(4, 'SLE with the control', 'What does one event cost now?', a.ef2),
        sameRate
          ? this.same(5, 'ARO with the control', 'How many times a year does it happen now?', this.rateText(a.rate2), this.fmt(this.aro2), `It happens as often as before, so this is the same as line 2: **${this.fmt(this.aro2)}**. Nothing to work out.`)
          : this.aroLine(5, 'ARO with the control', 'How many times a year does it happen now?', a.rate2),
        sameLoss && sameRate
          ? this.same(6, 'ALE with the control', 'So what does a normal year cost now?', `${cash(this.sle2)} × ${this.fmt(this.aro2)}`, cash(this.ale2), `Neither number changed, so this is the same as line 3: **${cash(this.ale2)}**.`)
          : this.aleLine(6, 'ALE with the control', 'So what does a normal year cost now?', this.sle2, a.rate2),
      ] },
      { title: 'Is the control worth it?', lines: [
        { n: 7, name: 'Loss it prevents', ask: 'How much less do you lose each year? Line 3 minus line 6.', sum: `${cash(this.ale)} − ${cash(this.ale2)}`, answer: this.signed(saved), steps: savedSteps(this.ale, this.ale2) },
        { n: 8, name: 'Minus its yearly cost', ask: 'The control is not free. What is left once you have paid for it?', sum: `${this.signed(saved)} − ${cash(a.cost)}`, answer: `${this.net > 0 ? '+' : ''}${this.signed(this.net)}`, steps: netSteps(saved, a.cost) },
      ] },
    ] as { title: string; lines: Line[] }[];
  }

  private sleLine(n: number, name: string, ask: string, ef: number): Line {
    const av = this.a.av;
    return {
      n, name, ask, sum: `${cash(av)} × ${ef}%`, answer: cash(av * ef / 100), steps: percentSteps(av, ef),
      bar: ef, caption: `The whole bar is ${cash(av)}. Each box is 10% of it, ${cash(av / 10)}. One event wipes out the filled part.`,
    };
  }

  private aroLine(n: number, name: string, ask: string, r: Rate): Line {
    return {
      n, name, ask, sum: this.rateText(r), answer: this.fmt(aro(r)),
      steps: r.mode === 'every' ? aroSteps(r.n) : [`It is already a count for one year, so just write it down: **${this.fmt(r.n)}**.`],
    };
  }

  private aleLine(n: number, name: string, ask: string, sle: number, r: Rate): Line {
    const line: Line = {
      n, name, ask, sum: `${cash(sle)} × ${this.fmt(aro(r))}`, answer: cash(sle * aro(r)),
      steps: r.mode === 'every' && r.n > 0 ? shareSteps(sle, r.n) : timesSteps(sle, aro(r)),
    };
    if (!Number.isInteger(r.n) || r.n < 2 || !sle) return line;
    if (r.mode === 'every' && r.n <= 50) {
      return { ...line, boxes: this.boxes(r.n, cash(sle / r.n)), caption: `Each box is a year. All ${r.n} share one ${cash(sle)} event, so each year carries ${cash(sle / r.n)}.` };
    }
    if (r.mode === 'per' && r.n <= 20) {
      return { ...line, boxes: this.boxes(r.n, cash(sle)), caption: `Each box is one event in the same year, and every one costs ${cash(sle)}.` };
    }
    return line;
  }

  /** A line the control leaves as it was, so there is no sum to do. */
  private same(n: number, name: string, ask: string, sum: string, answer: string, why: string): Line {
    return { n, name, ask, sum, answer, steps: [why] };
  }

  private boxes(n: number, amount: string): string[] { return Array.from({ length: n }, (_, i) => (n <= 5 ? amount : String(i + 1))); }

  private signed(v: number): string { return `${v < 0 ? '−' : ''}${cash(v)}`; }

  rateText(r: Rate): string {
    return r.mode === 'every' ? `1 ÷ ${this.fmt(r.n)} years` : `${this.fmt(r.n)} time${r.n === 1 ? '' : 's'} a year`;
  }

  setA<K extends keyof AleState>(key: K, value: AleState[K]) {
    this.a = { ...this.a, [key]: value };
    this.work?.set('risk:ale', this.a);
  }

  setRate(which: 'rate' | 'rate2', key: keyof Rate, value: string | number) {
    this.setA(which, { ...this.a[which], [key]: value } as Rate);
  }

  resetAle() { this.a = structuredClone(ALE_DEFAULTS); this.work?.clear('risk:ale'); }

  // ── Availability ─────────────────────────────────────────────────
  get fromMtbf() { return this.u.mtbf + this.u.mttr > 0 ? this.u.mtbf / (this.u.mtbf + this.u.mttr) : 0; }
  get downMonth() { return 43200 * (100 - this.u.sla) / 100; }
  get downYear() { return 525600 * (100 - this.u.sla) / 100; }
  get series() { return (this.u.a / 100) * (this.u.b / 100); }
  get pairB() { return 1 - (1 - this.u.b / 100) ** 2; }

  setU<K extends keyof UpState>(key: K, value: UpState[K]) {
    this.u = { ...this.u, [key]: value };
    this.work?.set('risk:up', this.u);
  }

  resetUp() { this.u = { ...UP_DEFAULTS }; this.work?.clear('risk:up'); }

  // ── Formatting ───────────────────────────────────────────────────
  /**
   * The number typed, kept between 0 and max. Null while the box is empty or half-typed: the last number stays in use and
   * the box is left alone, so clearing it to type a new number does not put a 0 back.
   */
  num(e: Event, max = Infinity): number | null {
    const input = e.target as HTMLInputElement;
    const v = parseFloat(input.value);
    if (!Number.isFinite(v)) return null;
    const kept = Math.min(Math.max(v, 0), max);
    if (kept !== v) input.value = String(kept);
    return kept;
  }

  typeA(key: 'av' | 'ef' | 'cost' | 'ef2', e: Event, max?: number) {
    const v = this.num(e, max);
    if (v !== null) this.setA(key, v);
  }

  typeRate(which: 'rate' | 'rate2', e: Event) {
    const v = this.num(e);
    if (v !== null) this.setRate(which, 'n', v);
  }

  typeU(key: keyof UpState, e: Event, max?: number) {
    const v = this.num(e, max);
    if (v !== null) this.setU(key, v);
  }
  fmt(v: number) { return Number.isFinite(v) ? +v.toFixed(4) + '' : '–'; }
  fmt4(v: number) { return v.toFixed(4).replace(/0+$/, '').replace(/\.$/, ''); }
  pct(v: number) { return `${+(v * 100).toFixed(4)}%`; }

  /** Minutes as "43.2 minutes" or "8.76 hours". */
  dur(min: number) { return min < 120 ? `${+min.toFixed(1)} minutes` : `${+(min / 60).toFixed(2)} hours`; }
}

function aro(r: Rate): number {
  if (r.mode === 'per') return r.n;
  return r.n > 0 ? 1 / r.n : 0;
}
