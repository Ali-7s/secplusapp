/**
 * The race condition lab's engine. Two things run at once and you decide which one takes its next step. A bank
 * withdrawal checks the balance and pays later; a root helper checks a file and opens it later. Pure, so the spec
 * can try every order.
 */

export type RaceRound = 'bank' | 'file';
export type BankCode = 'plain' | 'recheck' | 'lock' | 'atomic';
export type FileCode = 'check-open' | 'open-check' | 'drop';
export type RaceCode = BankCode | FileCode;

export interface RaceActor { id: string; name: string }
export interface CodeChoice { id: RaceCode; name: string; lines: Record<string, string[]> }

export const ROUNDS: { id: RaceRound; name: string; actors: RaceActor[]; codes: CodeChoice[] }[] = [
  {
    id: 'bank', name: 'Two withdrawals',
    actors: [{ id: 'A', name: 'Request 1' }, { id: 'B', name: 'Request 2' }],
    codes: [
      { id: 'plain', name: 'Check, then pay', lines: { A: ['read', 'check', 'pay'], B: ['read', 'check', 'pay'] } },
      { id: 'recheck', name: 'Check again just before paying', lines: { A: ['read', 'check', 'reread', 'recheck', 'pay'], B: ['read', 'check', 'reread', 'recheck', 'pay'] } },
      { id: 'lock', name: 'Lock the account for the whole withdrawal', lines: { A: ['lock', 'read', 'check', 'pay', 'unlock'], B: ['lock', 'read', 'check', 'pay', 'unlock'] } },
      { id: 'atomic', name: 'Check and pay in one step', lines: { A: ['debit'], B: ['debit'] } },
    ],
  },
  {
    id: 'file', name: 'The report printer',
    actors: [{ id: 'P', name: 'print-report (runs as root)' }, { id: 'X', name: 'jo\'s script' }],
    codes: [
      { id: 'check-open', name: 'Check the path, then open it as root', lines: { P: ['check', 'open'], X: ['swap'] } },
      { id: 'open-check', name: 'Open it, then check the file it opened', lines: { P: ['open', 'checkOpened'], X: ['swap'] } },
      { id: 'drop', name: 'Open it as jo, not as root', lines: { P: ['check', 'openAsJo'], X: ['swap'] } },
    ],
  },
];

/** What each line of code says, for the code panel. */
export const LINE_TEXT: Record<string, string> = {
  read: 'balance = read_balance()',
  check: 'if balance < 80: refuse()',
  reread: 'balance = read_balance()',
  recheck: 'if balance < 80: refuse()',
  pay: 'pay_out(80); save_balance(balance - 80)',
  lock: 'lock(account)',
  unlock: 'unlock(account)',
  debit: 'UPDATE accounts SET balance = balance - 80 WHERE balance >= 80',
  swap: 'ln -sf /etc/shadow /tmp/report',
};
const FILE_TEXT: Record<string, string> = {
  check: 'if not jo_may_read("/tmp/report"): refuse()',
  open: 'f = open("/tmp/report")',
  checkOpened: 'if owner(f) != "jo": refuse(); print(f)',
  openAsJo: 'f = open_as("jo", "/tmp/report"); print(f)',
};
export const lineText = (round: RaceRound, step: string) => (round === 'file' && FILE_TEXT[step]) || LINE_TEXT[step];

export type Outcome = 'double' | 'one' | 'leak' | 'report' | 'refused';
export interface LogLine { actor: string; text: string; bad?: boolean; wait?: boolean }
export interface RaceRun {
  log: LogLine[];
  pc: Record<string, number>;
  ended: Record<string, string | null>;
  /** The actor that holds the lock, if any (bank round with the lock). */
  lockedBy: string | null;
  balance: number;
  paid: number;
  /** Where /tmp/report points (file round). */
  link: boolean;
  printed: 'report' | 'shadow' | null;
  done: boolean;
  outcome?: Outcome;
  /** Whether some actor tried to step while another held the lock. */
  waited: boolean;
  /** Whether the swap ran between the helper's first and second step. */
  swappedBetween: boolean;
}

export const codeOf = (round: RaceRound, code: RaceCode) => ROUNDS.find(r => r.id === round)!.codes.find(c => c.id === code)!;

function start(round: RaceRound): RaceRun {
  const actors = ROUNDS.find(r => r.id === round)!.actors;
  return {
    log: [], pc: Object.fromEntries(actors.map(a => [a.id, 0])), ended: Object.fromEntries(actors.map(a => [a.id, null])),
    lockedBy: null, balance: 100, paid: 0, link: false, printed: null, done: false, waited: false, swappedBetween: false,
  };
}

/** Runs the actors' steps in the order given. A pick for an actor that has finished is ignored. */
export function runOrder(round: RaceRound, code: RaceCode, order: string[]): RaceRun {
  const run = start(round);
  const lines = codeOf(round, code).lines;
  const seen: Record<string, number> = {};
  let handle: 'report' | 'shadow' | null = null;
  const name = (id: string) => ROUNDS.find(r => r.id === round)!.actors.find(a => a.id === id)!.name;
  const end = (id: string, how: string) => { run.ended[id] = how; };

  for (const id of order) {
    if (!(id in run.pc) || run.ended[id]) continue;
    const step = lines[id][run.pc[id]];
    const who = name(id);
    if (round === 'bank') {
      if (step === 'lock' && run.lockedBy && run.lockedBy !== id) {
        run.waited = true;
        run.log.push({ actor: id, text: `${who} waits: the account is locked by the other request.`, wait: true });
        continue;
      }
      switch (step) {
        case 'lock': run.lockedBy = id; run.log.push({ actor: id, text: `${who} locks the account.` }); break;
        case 'unlock': run.lockedBy = null; run.log.push({ actor: id, text: `${who} unlocks the account.` }); break;
        case 'read': case 'reread':
          seen[id] = run.balance; run.log.push({ actor: id, text: `${who} reads the balance: $${run.balance}.` }); break;
        case 'check': case 'recheck':
          if (seen[id] >= 80) run.log.push({ actor: id, text: `${who} checks: $${seen[id]} is enough for $80.` });
          else {
            run.log.push({ actor: id, text: `${who} checks: $${seen[id]} is not enough. Refused.` });
            if (code === 'lock') { run.lockedBy = null; run.log.push({ actor: id, text: `${who} unlocks the account.` }); }
            end(id, 'refused');
          }
          break;
        case 'pay':
          run.paid += 80;
          run.balance = seen[id] - 80;
          run.log.push({ actor: id, text: `${who} pays out $80 and saves the balance as $${seen[id] - 80}.`, bad: run.paid > 100 });
          break;
        case 'debit':
          if (run.balance >= 80) { run.balance -= 80; run.paid += 80; run.log.push({ actor: id, text: `${who}: the database finds $${run.balance + 80}, takes $80 and pays out, in one step.` }); }
          else { run.log.push({ actor: id, text: `${who}: the database finds $${run.balance}, which is not enough. Refused.` }); end(id, 'refused'); }
          break;
      }
    } else {
      switch (step) {
        case 'swap':
          run.link = true;
          if (run.pc['P'] === 1) run.swappedBetween = true;
          run.log.push({ actor: id, text: `${who} replaces /tmp/report with a link to /etc/shadow.` }); break;
        case 'check':
          if (run.link) { run.log.push({ actor: id, text: `${who} checks /tmp/report: it leads to /etc/shadow, which jo may not read. Refused.` }); end(id, 'refused'); }
          else run.log.push({ actor: id, text: `${who} checks /tmp/report: jo owns it, so jo may read it.` });
          break;
        case 'open':
          handle = run.link ? 'shadow' : 'report';
          if (code === 'check-open') {
            run.printed = handle;
            run.log.push({ actor: id, text: handle === 'shadow' ? `${who} opens /tmp/report as root, follows the link and prints /etc/shadow: every password hash.` : `${who} opens /tmp/report and prints jo's report.`, bad: handle === 'shadow' });
          } else run.log.push({ actor: id, text: `${who} opens /tmp/report${handle === 'shadow' ? ', which now leads to /etc/shadow' : ''}.` });
          break;
        case 'checkOpened':
          if (handle === 'shadow') { run.log.push({ actor: id, text: `${who} checks the file it actually opened: it belongs to root, not jo. Refused.` }); end(id, 'refused'); }
          else { run.printed = 'report'; run.log.push({ actor: id, text: `${who} checks the file it opened: it is jo's. It prints the report.` }); }
          break;
        case 'openAsJo':
          if (run.link) { run.log.push({ actor: id, text: `${who} opens /tmp/report as jo: it leads to /etc/shadow, so permission is denied.` }); end(id, 'refused'); }
          else { run.printed = 'report'; run.log.push({ actor: id, text: `${who} opens /tmp/report as jo and prints the report.` }); }
          break;
      }
    }
    if (!run.ended[id]) {
      run.pc[id]++;
      if (run.pc[id] >= lines[id].length) end(id, 'finished');
    }
  }

  run.done = Object.values(run.ended).every(Boolean);
  if (run.done) {
    if (round === 'bank') run.outcome = run.paid > 100 ? 'double' : 'one';
    else run.outcome = run.printed === 'shadow' ? 'leak' : run.printed === 'report' ? 'report' : 'refused';
  }
  return run;
}

/** The next line each actor would run, or null once it has finished. */
export function nextLines(round: RaceRound, code: RaceCode, run: RaceRun): Record<string, string | null> {
  const lines = codeOf(round, code).lines;
  return Object.fromEntries(Object.keys(run.pc).map(id => [id, run.ended[id] ? null : lines[id][run.pc[id]]]));
}

/** Every finished order of steps, for the spec: each actor's steps stay in order, interleaved every possible way. */
export function allOrders(round: RaceRound, code: RaceCode): string[][] {
  const lines = codeOf(round, code).lines;
  const ids = Object.keys(lines);
  const out: string[][] = [];
  const walk = (order: string[]) => {
    const run = runOrder(round, code, order);
    if (run.done) { out.push(order); return; }
    for (const id of ids) {
      if (run.ended[id]) continue;
      // Do not try a step that would only wait: it changes nothing.
      const next = runOrder(round, code, [...order, id]);
      if (next.log.length === run.log.length || next.log[next.log.length - 1].wait) continue;
      walk([...order, id]);
    }
  };
  walk([]);
  return out;
}

export type RaceMission = 'double' | 'serial' | 'recheck' | 'lock' | 'atomic' | 'leak' | 'fixfile';
export const RACE_MISSIONS: { id: RaceMission; round: RaceRound; text: string }[] = [
  { id: 'serial', round: 'bank', text: 'Run the two withdrawals one after the other, and see the second refused' },
  { id: 'double', round: 'bank', text: 'Get both $80 withdrawals paid out of a $100 balance' },
  { id: 'recheck', round: 'bank', text: 'With "check again just before paying", still get both paid' },
  { id: 'lock', round: 'bank', text: 'With the lock, start both at once: watch Request 2 wait, then be refused' },
  { id: 'atomic', round: 'bank', text: 'With check and pay in one step, run them together and see one refused' },
  { id: 'leak', round: 'file', text: 'Make print-report show you /etc/shadow' },
  { id: 'fixfile', round: 'file', text: 'Fix print-report, swap at the same moment again, and see it stay safe' },
];

/** Whether the first actor to move finished before the other took a step. */
export function isSerial(round: RaceRound, code: RaceCode, order: string[]): boolean {
  const k = order.findIndex(id => id !== order[0]);
  return k < 0 || !!runOrder(round, code, order.slice(0, k)).ended[order[0]];
}

export function raceMissions(round: RaceRound, code: RaceCode, order: string[]): RaceMission[] {
  const run = runOrder(round, code, order);
  if (!run.done) return [];
  const out: RaceMission[] = [];
  if (round === 'bank') {
    if (run.outcome === 'one' && isSerial(round, code, order)) out.push('serial');
    if (run.outcome === 'double' && code === 'plain') out.push('double');
    if (run.outcome === 'double' && code === 'recheck') out.push('recheck');
    if (code === 'lock' && run.waited && run.outcome === 'one') out.push('lock');
    if (code === 'atomic' && run.outcome === 'one') out.push('atomic');
  } else {
    if (run.outcome === 'leak') out.push('leak');
    if (code !== 'check-open' && run.swappedBetween && run.outcome !== 'leak') out.push('fixfile');
  }
  return out;
}
