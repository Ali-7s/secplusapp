/**
 * The buffer overflow lab's engine. A sign-in service copies the name it is given into an 8-character box in memory.
 * Right after the box sit the account's role and the address the service returns to when it has finished, so a name
 * that is too long writes over them. Bounds checking, DEP and ASLR each change what happens next. Nothing runs here:
 * memory is a row of cells and the "instructions" are a symbol. Pure, for the spec.
 */

export const NAME_LEN = 8;
export const ROLE_LEN = 5;
export const RET_LEN = 4;
export const MEM_LEN = NAME_LEN + ROLE_LEN + RET_LEN;

/** One cell of the attacker's instructions. Only the captured request holds them. */
export const CODE = '◆';

export type Defence = 'bounds' | 'dep' | 'aslr';

export const DEFENCES: { id: Defence; name: string; sub: string }[] = [
  { id: 'bounds', name: 'Bounds checking', sub: 'The code copies at most 8 characters into the name box' },
  { id: 'dep', name: 'DEP (data execution prevention)', sub: 'Memory that holds data, like the name box, cannot run as instructions' },
  { id: 'aslr', name: 'ASLR (address space layout randomization)', sub: 'The service sits at a different address each time it starts' },
];

/** Where the name box starts, and where the menu code is that the service returns to. Four hex digits each. */
export interface Layout { box: string; menu: string }

export const FIXED: Layout = { box: '4000', menu: '7100' };

/** The request found in the web logs: instructions over the name box and role, then the name box's usual address. */
export const ATTACK = CODE.repeat(NAME_LEN + ROLE_LEN) + FIXED.box;

const hex4 = (n: number) => (n & 0xffff).toString(16).toUpperCase().padStart(4, '0');

/** A fresh ASLR layout. Never the usual one, so an address learned from an earlier run is always wrong. */
export function randomLayout(rand: () => number = Math.random): Layout {
  let box = 0x1000 + (Math.floor(rand() * 0xc00) << 4);
  if (box === 0x4000) box += 0x10;
  return { box: hex4(box), menu: hex4(box + 0x3100) };
}

/** The address of the cell `offset` places after the start of the name box. */
export const addressAt = (layout: Layout, offset: number) => hex4(parseInt(layout.box, 16) + offset);

export interface Memory {
  name: string[];
  role: string[];
  ret: string[];
  /** Characters written past the end of the name box. */
  spilled: number;
  /** Characters bounds checking left out. */
  cut: number;
}

/** Copy a name into memory the way the service does. Input past the 17 cells shown is ignored. */
export function write(input: string, defences: Defence[], layout: Layout): Memory {
  const chars = Array.from(input).slice(0, MEM_LEN);
  const cells = [...Array<string>(NAME_LEN).fill(''), ...'guest'.split(''), ...layout.menu.split('')];
  const limit = defences.includes('bounds') ? NAME_LEN : MEM_LEN;
  chars.slice(0, limit).forEach((c, i) => { cells[i] = c; });
  return {
    name: cells.slice(0, NAME_LEN),
    role: cells.slice(NAME_LEN, NAME_LEN + ROLE_LEN),
    ret: cells.slice(NAME_LEN + ROLE_LEN),
    spilled: Math.max(0, Math.min(chars.length, limit) - NAME_LEN),
    cut: Math.max(0, chars.length - limit),
  };
}

/** How the run ended: back at the menu, a crash, DEP stopping the jump, ASLR making it miss, or the attacker in. */
export type End = 'menu' | 'crash' | 'dep' | 'missed' | 'takeover';

export interface Step { label: string; value: string }

export interface Run {
  mem: Memory;
  admin: boolean;
  end: End;
  steps: Step[];
  status: string;
}

/** Sign in with a name: copy it, read the role, then return to whatever address is stored after the role. */
export function run(input: string, defences: Defence[], layout: Layout): Run {
  const mem = write(input, defences, layout);
  const chars = Array.from(input).slice(0, MEM_LEN);
  const role = mem.role.join('');
  const ret = mem.ret.join('').toUpperCase();
  const admin = role.toLowerCase() === 'admin';
  const steps: Step[] = [];

  let copied = `${Math.min(chars.length, NAME_LEN)} of ${chars.length} into the 8-character name box`;
  if (mem.spilled) copied += `, and ${mem.spilled} past its end`;
  if (mem.cut) copied += `. Bounds checking left out the other ${mem.cut}`;
  steps.push({ label: 'Copied', value: copied });

  steps.push({
    label: 'Role read',
    value: admin ? `admin: the admin panel opens`
      : role === 'guest' ? 'guest: ordinary rights'
      : `"${role.replace(/◆/g, '?')}": not a role the service knows, so no rights`,
  });

  let end: End;
  let where: string;
  if (ret === layout.menu.toUpperCase()) {
    end = 'menu';
    where = `${ret}, the menu, as normal`;
  } else if (ret === layout.box.toUpperCase()) {
    if (defences.includes('dep')) {
      end = 'dep';
      where = `${ret}, the name box. DEP marks it as data only, so the processor refused to run it and the service was stopped`;
    } else if (mem.name.every(c => c === CODE)) {
      end = 'takeover';
      where = `${ret}, the name box, and ran the attacker's instructions in it, with the sign-in service's rights`;
    } else {
      end = 'crash';
      where = `${ret}, the name box, and tried to run your letters as instructions. They mean nothing, so the service crashed`;
    }
  } else if (defences.includes('aslr') && ret === FIXED.box) {
    end = 'missed';
    where = `${ret}, where the name box usually is. ASLR put it at ${layout.box} this time, so nothing was there and the service crashed`;
  } else {
    end = 'crash';
    where = `"${ret.replace(/◆/g, '?')}", which holds no code, so the service crashed`;
  }
  steps.push({ label: 'Returned to', value: where });

  const name = mem.name.join('').replace(/◆/g, '?') || '(blank)';
  const status = {
    menu: admin ? `Signed in as ${name} with admin rights, without an admin password.`
      : mem.cut ? `Signed in as ${name}. Nothing outside the name box changed.`
      : `Signed in as ${name}.`,
    crash: 'Service log: "signin stopped: memory access violation". The sign-in page is down until it restarts.',
    dep: 'Service log: "signin stopped: DEP blocked execution". Nothing the attacker sent ran, but the service still went down.',
    missed: 'Service log: "signin stopped: memory access violation". The attacker\'s address was wrong, so nothing ran, but the service still went down.',
    takeover: 'The attacker now runs commands on the sign-in server. Nothing in the service log looks wrong.',
  }[end];

  return { mem, admin, end, steps, status };
}

export type OverflowMission = 'admin' | 'crash' | 'takeover' | 'dep' | 'aslr' | 'still' | 'bounds';

export const OVERFLOW_MISSIONS: { id: OverflowMission; text: string }[] = [
  { id: 'admin', text: 'Type a name long enough to make yourself admin' },
  { id: 'crash', text: 'Crash the sign-in service with a name' },
  { id: 'takeover', text: 'Replay the attacker\'s request and let it take over the service' },
  { id: 'dep', text: 'Stop that takeover with DEP alone' },
  { id: 'aslr', text: 'Stop it with ASLR alone' },
  { id: 'still', text: 'Make yourself admin again with DEP and ASLR both on' },
  { id: 'bounds', text: 'Replay the attack with bounds checking on, so nothing past the name box changes' },
];

/** The missions one run completes. */
export function overflowMissions(input: string, defences: Defence[], r: Run): OverflowMission[] {
  const on = (d: Defence) => defences.includes(d);
  const out: OverflowMission[] = [];
  if (r.admin && r.end === 'menu') {
    out.push('admin');
    if (on('dep') && on('aslr')) out.push('still');
  }
  if (r.end === 'crash') out.push('crash');
  if (r.end === 'takeover') out.push('takeover');
  if (input === ATTACK && !on('bounds')) {
    if (r.end === 'dep' && !on('aslr')) out.push('dep');
    if (r.end === 'missed' && !on('dep')) out.push('aslr');
  }
  if (input === ATTACK && on('bounds') && r.end === 'menu' && !r.mem.spilled) out.push('bounds');
  return out;
}
