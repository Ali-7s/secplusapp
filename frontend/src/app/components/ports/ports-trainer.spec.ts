import { PORTS } from '../reference/reference-data';
import { PORT_NAMES, referenceCards } from '../reference/reference-cards';
import {
  Asked, GROUPS, MAX_LEVEL, NUMBER_ASKS, PARTS, PORT_HOOKS, PortState, QKind, ROUND, SECURE_SWAPS, SITUATIONS, TRANSPORT_PARTS, buildQuestion,
  kindsFor, pickRound, transportCard,
} from './ports-trainer';
import { TRANSPORT_WHY } from './transport-why';
import { mentions } from '../../utils/typed-answer';

/** A seeded random, so round tests are repeatable. */
function seeded(seed: number) {
  return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
}

describe('Ports trainer', () => {
  const all = PORTS.map(p => p.port);
  /** Every number a port uses: "137-139" is 137, 138 and 139. */
  const numbersOf = (port: string) => {
    const [a, b] = port.split(/[/-]/).map(Number);
    return port.includes('-') ? Array.from({ length: b - a + 1 }, (_, i) => String(a + i)) : port.split('/');
  };
  const partsOf = (port: string) => (PARTS[port] ? PARTS[port].map((_, i) => i) : [undefined]);

  it('puts every port in exactly one set', () => {
    const grouped = GROUPS.flatMap(g => g.ports);
    expect(new Set(grouped).size).withContext('a port is in two sets').toBe(grouped.length);
    expect([...grouped].sort()).toEqual([...all].sort());
  });

  it('keeps sets small and gives each one memory hooks', () => {
    for (const g of GROUPS) {
      expect(g.ports.length).withContext(g.id).toBeGreaterThanOrEqual(2);
      expect(g.ports.length).withContext(g.id).toBeLessThanOrEqual(8);
      expect(g.hooks.length).withContext(g.id).toBeGreaterThan(0);
    }
  });

  it('has a situation for every port, and swaps only for ports that need one', () => {
    for (const p of all) expect(SITUATIONS[p] ?? PARTS[p]).withContext(p).toBeTruthy();
    for (const p of Object.keys(SECURE_SWAPS)) {
      expect(all).withContext(p).toContain(p);
      expect(SECURE_SWAPS[p].to).withContext(p).not.toContain(Number(p));
    }
  });

  it('asks a port with several numbers about one at a time, so every typed answer fits a phone\'s number pad', () => {
    for (const p of all.filter(x => /[/-]/.test(x))) {
      const parts = PARTS[p];
      expect(parts).withContext(p).toBeDefined();
      const [a, b] = p.split(/[/-]/).map(Number);
      const numbers = p.includes('-') ? Array.from({ length: b - a + 1 }, (_, i) => a + i) : [a, b];
      expect(parts.map(x => x.n).sort((x, y) => x - y)).withContext(p).toEqual(numbers);
      expect(new Set(parts.map(x => x.situation)).size).withContext(p).toBe(parts.length);
    }
    expect(Object.keys(PARTS).every(p => all.includes(p))).toBeTrue();
  });

  it('accepts the right answer to every question it can ask', () => {
    for (const p of PORTS) {
      for (const kind of kindsFor(p.port)) {
        for (const part of PARTS[p.port] && kind !== 'transport' && kind !== 'secure' ? PARTS[p.port].map((_, i) => i) : [undefined]) {
          const q = buildQuestion({ kind, port: p.port, part });
          const n = part === undefined ? p.port : String(PARTS[p.port][part].n);
          const right: Record<QKind, string> = {
            name: PORT_NAMES[p.port]?.[0] ?? p.protocol,
            number: n,
            transport: q.answer,
            secure: String(SECURE_SWAPS[p.port]?.to[0]),
            situation: n,
          };
          const at = `${kind} ${p.port} ${part ?? ''}: "${right[kind]}"`;
          expect(q.check(right[kind]).right).withContext(at).toBeTrue();
          expect(q.prompt.trim()).withContext(at).toBeTruthy();
          if (part !== undefined && kind !== 'name') expect(q.prompt).withContext(at).not.toContain(n);
        }
      }
    }
  });

  it('marks the other number of a pair wrong, and says what that number is for', () => {
    const client = buildQuestion({ kind: 'situation', port: '67/68', part: 1 });
    expect(client.check('68').right).toBeTrue();
    expect(client.check('67').right).toBeFalse();
    expect(client.check('67').note).toBe('67 is for the DHCP server.');
    expect(client.check('6768').right).toBeFalse();
    const traps = buildQuestion({ kind: 'number', port: '161/162', part: 1 });
    expect(traps.prompt).toBe('Which port is for SNMP traps?');
    expect(traps.check('161').note).toBe('161 is for SNMP polling.');
    expect(traps.check('161 162').right).toBeFalse();
    expect(buildQuestion({ kind: 'name', port: '1812/1813', part: 1 }).prompt).toBe('Port 1813: which protocol?');
    // A round saved before pairs were split still opens, on the first number.
    expect(buildQuestion({ kind: 'number', port: '67/68' }).answer).toBe('67');
  });

  it('never gives away another port\'s number, in a question or in what is shown after it', () => {
    const owner = new Map(PORTS.flatMap(p => numbersOf(p.port).map(n => [n, p.port] as const)));
    for (const p of PORTS) {
      const own = new Set(numbersOf(p.port));
      const hook = PORT_HOOKS[p.port];
      expect(hook).withContext(p.port).toBeTruthy();
      expect(numbersOf(p.port).some(n => new RegExp(`\\b${n}\\b`).test(hook ?? ''))).withContext(`${p.port} hook names its number`).toBeTrue();
      const prompts = kindsFor(p.port).flatMap(kind =>
        (PARTS[p.port] ? PARTS[p.port].map((_, i) => i) : [undefined]).map(part => buildQuestion({ kind, port: p.port, part }).prompt));
      for (const text of [...prompts, p.notes, p.role, p.use, hook ?? '', TRANSPORT_WHY[p.port] ?? '']) {
        const others = (text.match(/\b\d{2,5}\b/g) ?? []).filter(n => owner.has(n) && !own.has(n));
        expect(others).withContext(`${p.port}: "${text}"`).toEqual([]);
      }
    }
    expect(Object.keys(PORT_HOOKS).every(p => all.includes(p))).toBeTrue();
  });

  it('says another port\'s answer is wrong without saying whose it is', () => {
    const escape = (x: string) => x.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
    for (const p of PORTS) {
      for (const kind of kindsFor(p.port).filter(k => k !== 'transport')) {
        for (const part of partsOf(p.port)) {
          const q = buildQuestion({ kind, port: p.port, part });
          for (const o of PORTS.filter(x => x.port !== p.port)) {
            const names = [...(PORT_NAMES[o.port] ?? []), o.protocol];
            const tries = kind === 'name' ? names : numbersOf(o.port);
            for (const typed of tries) {
              const note = q.check(typed).note ?? '';
              const at = `${kind} ${p.port} ${part ?? ''}, typed "${typed}": "${note}"`;
              if (kind === 'name') expect(numbersOf(o.port).filter(n => new RegExp(`\\b${n}\\b`).test(note))).withContext(at).toEqual([]);
              else expect(names.filter(n => new RegExp(`(^|\\W)${escape(n)}($|\\W)`, 'i').test(note))).withContext(at).toEqual([]);
            }
          }
        }
      }
    }
  });

  it('rejects clear wrong answers', () => {
    expect(buildQuestion({ kind: 'name', port: '5900' }).check('RDP').right).toBeFalse();
    const ssh = buildQuestion({ kind: 'number', port: '22' });
    expect(ssh.check('23').right).toBeFalse();
    expect(ssh.check('23').note).toBe('23 is another protocol\'s port.');
    expect(ssh.check('5800').note).toBe('5800 is not one of its ports.');
    const telnet = buildQuestion({ kind: 'secure', port: '23' });
    expect(telnet.check('23').right).toBeFalse();
    expect(telnet.check('').right).toBeFalse();
    expect(buildQuestion({ kind: 'transport', port: '22' }).check('UDP').right).toBeFalse();
  });

  it('asks TCP or UDP by the protocol\'s name alone, not its port number', () => {
    const prompts = PORTS.map(p => buildQuestion({ kind: 'transport', port: p.port }).prompt);
    expect(prompts[PORTS.findIndex(p => p.port === '5060/5061')]).toBe('SIP: TCP, UDP or both?');
    expect(new Set(prompts).size).withContext('two protocols asked the same way').toBe(prompts.length);
    PORTS.forEach((p, i) => {
      for (const n of numbersOf(p.port)) expect(new RegExp(`\\b${n}\\b`).test(prompts[i])).withContext(prompts[i]).toBeFalse();
    });
  });

  it('asks the zone transfer on its own: TCP only, on the DNS transport card', () => {
    const zone = buildQuestion({ kind: 'transport', port: '53', part: 0 });
    expect(zone.prompt).toContain('zone transfer');
    expect(zone.check('TCP').right).toBeTrue();
    expect(zone.check('Both').right).toBeFalse();
    expect(zone.check('UDP').right).toBeFalse();
    expect(zone.card).toBe(transportCard('53'));
    expect(buildQuestion({ kind: 'transport', port: '53' }).answer).toBe('Both');
    for (const [port, jobs] of Object.entries(TRANSPORT_PARTS)) {
      jobs.forEach((job, part) => {
        const q = buildQuestion({ kind: 'transport', port, part });
        for (const n of numbersOf(port)) {
          for (const text of [q.prompt, job.why]) expect(new RegExp(`\\b${n}\\b`).test(text)).withContext(text).toBeFalse();
        }
      });
    }
    const st = (asked?: Asked): PortState => ({ level: 2, wants: { name: false, number: false, transport: false }, asked });
    const asks = Array.from({ length: 200 }, (_, s) => pickRound(['53'], () => st({ kind: 'name' }), seeded(s + 1))[0]);
    expect(asks.some(a => a.kind === 'transport' && a.part === 0)).withContext('never asks the zone transfer').toBeTrue();
    expect(asks.some(a => a.kind === 'transport' && a.part === undefined)).withContext('never asks DNS as a whole').toBeTrue();
  });

  it('never leaks one question\'s answer into another about the same port', () => {
    const transportWords = /\b(TCP|UDP)\b|connection(less|-based)|without a connection|reliabl|guarantee|resend|handshake|forgotten|fire.and.forget|broadcasts a/i;
    const has = (text: string, n: string) => new RegExp(`\\b${n}\\b`).test(text);
    for (const p of PORTS) {
      // TCP or UDP is only for its own question: not in other prompts, nor in what is shown after them.
      const others = kindsFor(p.port).filter(k => k !== 'transport')
        .flatMap(kind => partsOf(p.port).map(part => buildQuestion({ kind, port: p.port, part }).prompt));
      for (const text of [...others, p.role, p.use, PORT_HOOKS[p.port]]) expect(transportWords.test(text)).withContext(`${p.port}: "${text}"`).toBeFalse();
      // The port's number is never shown where it is not the question or the answer.
      const numberless = [buildQuestion({ kind: 'transport', port: p.port }).prompt, TRANSPORT_WHY[p.port]];
      if (SECURE_SWAPS[p.port]) numberless.push(buildQuestion({ kind: 'secure', port: p.port }).prompt);
      for (const text of numberless) expect(numbersOf(p.port).filter(n => has(text, n))).withContext(`${p.port}: "${text}"`).toEqual([]);
    }
  });

  it('counts answers in the Reference deck, and TCP or UDP on a card of its own', () => {
    const ids = new Set(referenceCards().map(c => c.id));
    for (const p of PORTS) {
      for (const kind of kindsFor(p.port)) {
        const card = buildQuestion({ kind, port: p.port }).card;
        if (kind === 'transport') expect(card).toBe(transportCard(p.port));
        else if (card) expect(ids.has(card)).withContext(card).toBeTrue();
      }
    }
  });

  it('says why each port uses TCP, UDP or both', () => {
    expect(Object.keys(TRANSPORT_WHY).sort()).toEqual([...all].sort());
    for (const p of PORTS) expect(TRANSPORT_WHY[p.port].length).withContext(p.port).toBeGreaterThan(40);
  });

  it('names no other protocol when it says why a port uses TCP or UDP, so it cannot answer that protocol\'s question', () => {
    for (const p of PORTS) {
      const text = TRANSPORT_WHY[p.port];
      const own = [...(PORT_NAMES[p.port] ?? []), p.protocol];
      for (const o of PORTS.filter(x => x.port !== p.port)) {
        // "SMTP" inside "SMTP submission" is this port's own name, not another's.
        const named = [...(PORT_NAMES[o.port] ?? []), o.protocol]
          .filter(n => !own.includes(n) && mentions(text, n) && !own.some(w => mentions(w, n) && mentions(text, w)));
        expect(named).withContext(`${p.port} names ${o.port}: "${text}"`).toEqual([]);
      }
    }
  });

  it('asks "which port?" by a short name, never by a number or TCP or UDP', () => {
    for (const p of PORTS.filter(x => !PARTS[x.port])) {
      expect(NUMBER_ASKS[p.port]).withContext(p.port).toBeTruthy();
      const prompt = buildQuestion({ kind: 'number', port: p.port }).prompt;
      expect(prompt).toBe(`${NUMBER_ASKS[p.port]}: which port?`);
      expect(prompt.match(/\d{2,}/g)).withContext(prompt).toBeNull();
      expect(/\b(TCP|UDP)\b/.test(prompt)).withContext(prompt).toBeFalse();
    }
    expect(Object.keys(NUMBER_ASKS).every(p => all.includes(p) && !PARTS[p])).toBeTrue();
  });

  it('shows no answer that names another port of the same round', () => {
    const owner = new Map(PORTS.flatMap(p => numbersOf(p.port).map(n => [n, p.port] as const)));
    const rounds = [...GROUPS.map(g => g.ports), all];
    let swaps = 0;
    for (const ports of rounds) {
      for (let s = 1; s <= 40; s++) {
        const round = pickRound(ports, () => st(3), seeded(s));
        const asked = new Set(round.map(r => r.port));
        for (const ref of round) {
          const q = buildQuestion(ref);
          if (ref.kind === 'secure') swaps++;
          const leaked = (q.answer.match(/\b\d{2,5}\b/g) ?? []).filter(n => owner.has(n) && owner.get(n) !== ref.port && asked.has(owner.get(n)!));
          expect(leaked).withContext(`${ref.kind} ${ref.port}: "${q.answer}" in a round with ${[...asked].join(', ')}`).toEqual([]);
        }
      }
    }
    // Secure replacements are still asked, when their answer names no port of the round.
    expect(swaps).toBeGreaterThan(0);
  });

  /** A port's state for a round: its level, which cards want a review, and how it was last asked. */
  type Wants = PortState['wants'];
  const none: Wants = { name: false, number: false, transport: false };
  const st = (level: number, wants: Partial<Wants> = {}, asked?: Asked): PortState => ({ level, wants: { ...none, ...wants }, asked });
  const fresh = () => st(0, { name: 'new', number: 'new', transport: 'new' });

  it('asks every port of a set once, and nothing from other sets', () => {
    for (const g of GROUPS) {
      for (let s = 1; s <= 20; s++) {
        const round = pickRound(g.ports, fresh, seeded(s)).map(r => r.port);
        expect([...round].sort()).withContext(`${g.id} ${s}`).toEqual([...g.ports].sort());
      }
    }
  });

  it('asks each port at most once when there are more ports than questions, and picks weak and due ports most', () => {
    const known = new Set(all.slice(0, 20));
    let weak = 0;
    for (let s = 1; s <= 30; s++) {
      const round = pickRound(all, p => (known.has(p) ? st(MAX_LEVEL) : st(1, { name: 'due' })), seeded(s)).map(r => r.port);
      expect(round.length).toBe(ROUND);
      expect(new Set(round).size).toBe(ROUND);
      weak += round.filter(p => !known.has(p)).length;
    }
    expect(weak / (30 * ROUND)).toBeGreaterThan(0.8);
  });

  it('asks about the card that is due: the name for "port 22: which protocol?", a number or situation for "SSH: which port?"', () => {
    for (let s = 1; s <= 30; s++) {
      expect(pickRound(['22'], () => st(3, { name: 'due' }), seeded(s))[0].kind).toBe('name');
      expect(['number', 'situation']).toContain(pickRound(['22'], () => st(3, { number: 'due' }), seeded(s))[0].kind);
    }
    // With nothing due, a known port may be asked any way at all, TCP or UDP and its secure replacement included.
    const kinds = new Set(Array.from({ length: 60 }, (_, s) => pickRound(['23'], () => st(3), seeded(s + 1))[0].kind));
    expect(kinds).toEqual(new Set(kindsFor('23')));
  });

  it('asks TCP or UDP about half the time when nothing is due, but never twice in a row', () => {
    for (const port of ['22', '23', '53', '67/68']) {
      let transport = 0;
      for (let s = 1; s <= 400; s++) if (pickRound([port], () => st(3, {}, { kind: 'name' }), seeded(s))[0].kind === 'transport') transport++;
      expect(transport / 400).withContext(port).toBeGreaterThan(0.4);
      expect(transport / 400).withContext(port).toBeLessThan(0.65);
      for (let s = 1; s <= 50; s++) expect(pickRound([port], () => st(3, {}, { kind: 'transport' }), seeded(s))[0].kind).not.toBe('transport');
    }
    // A due card still comes first.
    for (let s = 1; s <= 50; s++) expect(pickRound(['22'], () => st(3, { name: 'due' }), seeded(s))[0].kind).toBe('name');
  });

  it('asks a port a different way from last time', () => {
    for (const kind of ['name', 'number', 'situation'] as QKind[]) {
      for (let s = 1; s <= 20; s++) expect(pickRound(['22'], () => st(0, { name: 'new', number: 'new', transport: 'new' }, { kind }), seeded(s))[0].kind).withContext(`${kind} ${s}`).not.toBe(kind);
    }
  });

  it('asks about the other number of a pair next time', () => {
    for (const part of [0, 1]) {
      for (let s = 1; s <= 20; s++) {
        const next = pickRound(['67/68'], () => st(1, { name: 'due', number: 'due' }, { kind: 'situation', part }), seeded(s))[0];
        expect(next.kind).withContext(`${part} ${s}`).not.toBe('situation');
        expect(next.part).withContext(`${part} ${s}`).toBe(1 - part);
      }
    }
  });

  it('asks new ports anything but their secure replacement, TCP or UDP included', () => {
    const kinds = new Set<QKind>();
    for (let s = 1; s <= 10; s++) {
      for (const r of pickRound(all, fresh, seeded(s))) kinds.add(r.kind);
      for (const r of pickRound(all, () => st(1), seeded(s))) kinds.add(r.kind);
    }
    expect(kinds).toEqual(new Set<QKind>(['name', 'number', 'situation', 'transport']));
  });

  it('asks TCP or UDP when its card is new or due, but a due review first', () => {
    for (let s = 1; s <= 30; s++) {
      expect(pickRound(['22'], () => st(MAX_LEVEL, { transport: 'new' }), seeded(s))[0].kind).toBe('transport');
      expect(pickRound(['22'], () => st(MAX_LEVEL, { transport: 'due', name: 'due' }, { kind: 'name' }), seeded(s))[0].kind).toBe('transport');
      expect(pickRound(['22'], () => st(2, { transport: 'new', name: 'due' }), seeded(s))[0].kind).toBe('name');
      expect(['number', 'situation']).toContain(pickRound(['22'], () => st(2, { transport: 'new', number: 'due' }), seeded(s))[0].kind);
    }
  });
});
