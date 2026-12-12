import { Component, Input, OnInit, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { LessonWork } from '../lesson-work.service';

type Algo = 'SHA-1' | 'SHA-256' | 'SHA-512';

interface HashLabState { a: string; b: string; algo: Algo; pw: string; salted: boolean; doc: string; signer: 'alice' | 'other' }

/** The text Alice signed in the signature half. */
const SIGNED = 'Fernco pays Harbour Textiles $4,000 for 200 jackets, due 30 June.';

const DEFAULTS: HashLabState = {
  a: 'Pay Bob $100', b: 'Pay Bob $900', algo: 'SHA-256', pw: 'Summer2026!', salted: false, doc: SIGNED, signer: 'alice',
};

const PARAGRAPH = 'The quick brown fox jumps over the lazy dog. A hash function takes input of any length, a word or a whole '
  + 'disk image, and always returns a digest of the same fixed length. Change a single character anywhere and about half '
  + 'of the bits in the digest flip, so the two digests look completely unrelated.';

/** Demo salts. Real ones are random bytes made when the password is set, stored next to the hash. */
const USERS = [{ name: 'alice', salt: 'q8Fz1Lw2' }, { name: 'bob', salt: 'M3vT9aXe' }];

const ALGOS: { id: Algo; label: string; note: string }[] = [
  { id: 'SHA-1', label: 'SHA-1', note: '160 bits, 40 hex characters. Broken: collisions have been made, so do not use it.' },
  { id: 'SHA-256', label: 'SHA-256', note: '256 bits, 64 hex characters. The everyday choice.' },
  { id: 'SHA-512', label: 'SHA-512', note: '512 bits, 128 hex characters.' },
];

/**
 * A hands-on hash demo: the same text always gives the same digest, one changed character changes about half of
 * it, and a per-user salt makes the same password store as different hashes. The signature half shows a check
 * failing when the text changes or the signing key does not match the certificate. Uses the browser's own SHA
 * functions; the signature itself is simulated, since only its outcome matters here.
 */
@Component({
  selector: 'app-hash-lab',
  standalone: true,
  imports: [MatIconModule],
  template: `
    <section class="w" aria-label="Hash lab">
      <header class="head"><div class="title"><mat-icon aria-hidden="true">{{ show === 'sign' ? 'draw' : 'fingerprint' }}</mat-icon> {{ titles[show] }}</div></header>
      @if (!supported) {
        <p class="intro">This browser does not offer its hash functions here (they need a secure https page), so the lab cannot run.</p>
      } @else if (show === 'digest') {
        <p class="intro">Edit either message. Each one is hashed as you type. Characters of message B's hash that differ from message A's are highlighted.</p>

        <div class="algos" role="radiogroup" aria-label="Hash algorithm">
          @for (x of algos; track x.id) {
            <button type="button" role="radio" [attr.aria-checked]="s.algo === x.id" [class.on]="s.algo === x.id" (click)="setAlgo(x.id)">{{ x.label }}</button>
          }
        </div>
        <p class="algo-note">{{ algoNote }}</p>

        <label class="field">
          <span class="lbl">Message A</span>
          <textarea rows="2" [value]="s.a" (input)="set('a', $any($event.target).value)" spellcheck="false"></textarea>
        </label>
        <div class="digest"><span class="dl">Hash of A</span><code class="mono hex">{{ hashA }}</code></div>

        <label class="field">
          <span class="lbl">Message B</span>
          <textarea rows="2" [value]="s.b" (input)="set('b', $any($event.target).value)" spellcheck="false"></textarea>
        </label>
        <div class="digest"><span class="dl">Hash of B</span>
          <code class="mono hex">@for (c of diffB; track $index) {<span [class.diff]="c.diff">{{ c.ch }}</span>}</code>
        </div>

        <p class="verdict" role="status">
          @if (s.a === s.b) {
            <mat-icon aria-hidden="true">drag_handle</mat-icon> Same text, same hash, every time. That is how a download or a file is checked: hash it again and compare.
          } @else {
            <mat-icon aria-hidden="true">shuffle</mat-icon> {{ diffCount }} of {{ hashA.length }} characters differ. Underneath, {{ bitDiff }} of {{ hashA.length * 4 }} bits
            flipped ({{ bitPct }}%), about half, as a good hash should. The hash is the same length as before, and nothing in it hints at what changed.
          }
        </p>
        <div class="controls">
          <button type="button" class="btn" (click)="set('a', paragraph)">Make A a whole paragraph</button>
          <button type="button" class="btn" (click)="set('b', s.a)">Copy A into B</button>
          <span class="spacer"></span>
          <button type="button" class="btn ghost" (click)="reset()">Start over</button>
        </div>
      } @else if (show === 'sign') {
        <p class="intro">Alice signed this contract and sent it to Bob. Change what arrives, or whose key signed it, and watch Bob's check.</p>
        <div class="algos" role="radiogroup" aria-label="Who signed it">
          <button type="button" role="radio" [attr.aria-checked]="s.signer === 'alice'" [class.on]="s.signer === 'alice'" (click)="set('signer', 'alice')">Signed with Alice's private key</button>
          <button type="button" role="radio" [attr.aria-checked]="s.signer === 'other'" [class.on]="s.signer === 'other'" (click)="set('signer', 'other')">Signed with someone else's</button>
        </div>
        <label class="field">
          <span class="lbl">Contract as Bob receives it</span>
          <textarea rows="2" [value]="s.doc" (input)="set('doc', $any($event.target).value)" spellcheck="false"></textarea>
        </label>
        <div class="digest"><span class="dl">Signature that came with it</span><code class="mono hex">{{ sig }}</code></div>
        <div class="digest"><span class="dl">1. Hash inside the signature, opened with the public key in Alice's certificate</span><code class="mono hex">{{ recovered }}</code></div>
        <div class="digest"><span class="dl">2. SHA-256 of the contract Bob received</span>
          <code class="mono hex">@for (c of diffDoc; track $index) {<span [class.diff]="c.diff">{{ c.ch }}</span>}</code>
        </div>
        <p class="verdict" role="status" [class.ok]="signValid" [class.warn]="!signValid">
          @if (signValid) {
            <mat-icon aria-hidden="true">verified</mat-icon> Valid. The hashes match, so the contract is exactly what was signed (integrity), and only the
            private key that matches Alice's certificate could have made the signature (authentication and non-repudiation).
          } @else if (s.signer === 'other') {
            <mat-icon aria-hidden="true">gpp_bad</mat-icon> Invalid. The signature was not made with the private key that matches Alice's certificate, so her
            public key opens it to a meaningless value. Someone else signed it, or the wrong certificate came with it: do not trust it.
          } @else {
            <mat-icon aria-hidden="true">gpp_bad</mat-icon> Invalid. The contract changed after Alice signed it, so its hash no longer matches the one inside
            her signature. A signature covers one exact text, and cannot be moved to another.
          }
        </p>
        <div class="controls">
          <button type="button" class="btn" (click)="set('doc', signed)">Put back the text Alice signed</button>
          <span class="spacer"></span>
          <button type="button" class="btn ghost" (click)="reset()">Start over</button>
        </div>
      } @else {
        <p class="intro">A site never stores your password, only its hash. When you sign in it hashes what you typed and compares. But what if two people pick the same password?</p>
        <label class="field">
          <span class="lbl">Password both users chose</span>
          <input type="text" [value]="s.pw" (input)="set('pw', $any($event.target).value)" spellcheck="false" autocomplete="off" />
        </label>
        <label class="toggle">
          <input type="checkbox" [checked]="s.salted" (change)="set('salted', $any($event.target).checked)" />
          <span>Add a random salt for each user before hashing</span>
        </label>
        <div class="users">
          @for (u of users; track u.name; let i = $index) {
            <div class="user">
              <div class="u-name"><mat-icon aria-hidden="true">person</mat-icon> {{ u.name }}</div>
              @if (s.salted) {
                <div class="digest"><span class="dl">Salt (stored in the clear)</span><code class="mono">{{ u.salt }}</code></div>
                <div class="digest"><span class="dl">Stored: SHA-256(salt + password)</span><code class="mono hex">{{ userHashes[i] }}</code></div>
              } @else {
                <div class="digest"><span class="dl">Stored: SHA-256(password)</span><code class="mono hex">{{ userHashes[i] }}</code></div>
              }
            </div>
          }
        </div>
        <p class="verdict" role="status" [class.warn]="!s.salted" [class.ok]="s.salted">
          @if (s.salted) {
            <mat-icon aria-hidden="true">verified_user</mat-icon> Different hashes for the same password. A precomputed table of hashes is useless,
            and cracking alice's password tells the attacker nothing about bob's.
          } @else {
            <mat-icon aria-hidden="true">warning</mat-icon> Identical hashes. Anyone with the stolen table sees that both users share a password, and a
            rainbow table (precomputed hashes of common passwords) finds it in moments.
          }
        </p>
      }
    </section>
  `,
  styleUrl: './hash-lab.component.scss',
})
export class HashLabComponent implements OnInit {
  private work = inject(LessonWork, { optional: true });
  /** Both halves once shared this key, so one half's save could undo the other's. Each now has its own. */
  private static readonly OLD_KEY = 'hashlab';

  /** Which half of the lab to show. Each half saves its own work. */
  @Input() show: 'digest' | 'salt' | 'sign' = 'digest';

  readonly titles = { digest: 'Hash lab: change one character', salt: 'Hash lab: two users, one password', sign: 'Signature check: did Alice sign this?' };
  readonly signed = SIGNED;

  readonly supported = typeof crypto !== 'undefined' && !!crypto.subtle;
  readonly algos = ALGOS;
  readonly users = USERS;
  readonly paragraph = PARAGRAPH;

  s: HashLabState = { ...DEFAULTS };
  hashA = '';
  hashB = '';
  userHashes: string[] = ['', ''];
  sig = '';
  recovered = '';
  hashDoc = '';
  /** Bumped on every change so a slow hash of old text never overwrites a newer one. */
  private run = 0;

  private get key(): string { return `hashlab:${this.show}`; }

  ngOnInit() {
    this.moveOldSave();
    const saved = this.work?.get<Partial<HashLabState>>(this.key);
    this.s = { ...DEFAULTS, ...saved };
    this.update();
  }

  /** Copies work saved under the old shared key to both halves' keys (unless they have their own), then drops it. */
  private moveOldSave() {
    const old = this.work?.get<Partial<HashLabState>>(HashLabComponent.OLD_KEY);
    if (!old || !this.work) return;
    for (const half of ['digest', 'salt']) {
      if (this.work.get(`hashlab:${half}`) === undefined) this.work.set(`hashlab:${half}`, old);
    }
    this.work.clear(HashLabComponent.OLD_KEY);
  }

  get algoNote(): string { return ALGOS.find(a => a.id === this.s.algo)?.note ?? ''; }

  get diffB(): { ch: string; diff: boolean }[] {
    return [...this.hashB].map((ch, i) => ({ ch, diff: ch !== this.hashA[i] }));
  }

  get diffDoc(): { ch: string; diff: boolean }[] {
    return [...this.hashDoc].map((ch, i) => ({ ch, diff: ch !== this.recovered[i] }));
  }

  get signValid(): boolean { return this.s.signer === 'alice' && this.s.doc === SIGNED; }

  get diffCount(): number { return this.diffB.filter(c => c.diff).length; }

  /** Bits that differ between the two digests. Each hex character is four bits. */
  get bitDiff(): number {
    let n = 0;
    for (let i = 0; i < this.hashA.length; i++) {
      let x = parseInt(this.hashA[i], 16) ^ parseInt(this.hashB[i] ?? '0', 16);
      for (; x; x >>= 1) n += x & 1;
    }
    return n;
  }

  get bitPct(): number { return this.hashA.length ? Math.round((100 * this.bitDiff) / (this.hashA.length * 4)) : 0; }

  setAlgo(algo: Algo) { this.set('algo', algo); }

  set<K extends keyof HashLabState>(key: K, value: HashLabState[K]) {
    this.s = { ...this.s, [key]: value };
    this.work?.set(this.key, this.s);
    this.update();
  }

  reset() {
    this.s = { ...DEFAULTS };
    this.work?.clear(this.key);
    this.update();
  }

  private async update() {
    if (!this.supported) return;
    const run = ++this.run;
    const { a, b, algo, pw, salted, doc, signer } = this.s;
    // A stand-in for the real maths: Alice's public key opens her signature to the hash of what she signed, while a
    // signature made with any other key opens to a value unrelated to it.
    const [ha, hb, sig, rec, hd, ...hu] = await Promise.all([
      digest(algo, a), digest(algo, b),
      digest('SHA-256', `${signer} private key|${SIGNED}`),
      signer === 'alice' ? digest('SHA-256', SIGNED) : digest('SHA-256', `opened with the wrong key|${SIGNED}`),
      digest('SHA-256', doc),
      ...USERS.map(u => digest('SHA-256', (salted ? u.salt : '') + pw)),
    ]);
    if (run !== this.run) return;
    this.hashA = ha;
    this.hashB = hb;
    this.sig = sig;
    this.recovered = rec;
    this.hashDoc = hd;
    this.userHashes = hu;
  }
}

async function digest(algo: Algo, text: string): Promise<string> {
  const bytes = await crypto.subtle.digest(algo, new TextEncoder().encode(text));
  return [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');
}
