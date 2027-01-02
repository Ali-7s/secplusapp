/**
 * A Linux host for terminal PBQs, built from a HostWorld in the question data: files with owners and modes, processes,
 * sockets, services, firewall rules, scheduled jobs and what a port scan finds, plus the commands that read and change
 * them (ps, kill, ss, netstat, lsof, ip, chmod, chown, stat, md5sum, systemctl, crontab, nmap, iptables, usermod, passwd,
 * userdel, gpasswd, last, sudo). Everything else is the shared shell in shell.ts and commands.ts. A fresh host is built for every run, so
 * marking a typed command never depends on what the learner tried before.
 */

import type { CliTask, HostProc, HostService, HostSock, HostWorld, ScanPort } from '../../../models/exam.model';
import { COMMANDS, Cmd, CmdCtx, modeString } from './commands';
import { Result, Shell, ShellHost } from './shell';
import { joinLines, lines, md5, sha256 } from './text';
import { HOME, Vfs } from './vfs';

const ok = (out = ''): Result => ({ out, code: 0 });
const fail = (c: CmdCtx, msg: string, code = 1): Result => { c.sh.err += `${c.name}: ${msg}\n`; return { out: '', code }; };

/** Port names, as ss, netstat and iptables print them without -n. Only ports the Ports trainer teaches. */
const PORT_NAMES: Record<number, string> = {
  20: 'ftp-data', 21: 'ftp', 22: 'ssh', 23: 'telnet', 25: 'smtp', 53: 'domain', 67: 'bootps', 68: 'bootpc', 69: 'tftp', 80: 'http',
  88: 'kerberos', 110: 'pop3', 123: 'ntp', 143: 'imap2', 161: 'snmp', 162: 'snmp-trap', 389: 'ldap', 443: 'https', 445: 'microsoft-ds',
  465: 'submissions', 514: 'syslog', 587: 'submission', 636: 'ldaps', 993: 'imaps', 995: 'pop3s', 1433: 'ms-sql-s', 1812: 'radius',
  3306: 'mysql', 3389: 'ms-wbt-server', 5060: 'sip', 5061: 'sips', 6514: 'syslog-tls',
};

interface Rule { chain: string; target: string; proto: string; src: string; dst: string; dport?: string; sport?: string; state?: string }

/** What a host's commands change. Files live in the Vfs; the rest lives here. */
export class HostState {
  procs: HostProc[];
  socks: HostSock[];
  services: HostService[];
  rules: Rule[] = [];
  policy: Record<string, string> = { INPUT: 'ACCEPT', FORWARD: 'ACCEPT', OUTPUT: 'ACCEPT' };
  crontab: string;
  root = false;
  /** The processes and sockets a stopped service had, so starting it again brings them back. */
  private stopped = new Map<string, { procs: HostProc[]; socks: HostSock[] }>();

  constructor(readonly world: HostWorld, readonly vfs: Vfs) {
    this.procs = (world.procs ?? []).map(p => ({ ...p }));
    this.socks = (world.socks ?? []).map(s => ({ ...s }));
    this.services = (world.services ?? []).map(s => ({ ...s }));
    this.crontab = world.crontab ?? '';
    for (const r of world.rules ?? []) {
      const w = r.trim().split(/\s+/);
      const rule = parseRule(w.slice(2), w[1]);
      if (typeof rule !== 'string') this.rules.push(rule);
    }
  }

  user() { return this.root ? 'root' : 'analyst'; }

  /** Ends a process, and with it its sockets and the service it ran. */
  end(pid: number) {
    const gone = this.procs.filter(p => p.pid === pid || p.ppid === pid);
    const pids = new Set(gone.map(p => p.pid));
    this.procs = this.procs.filter(p => !pids.has(p.pid));
    const socks = this.socks.filter(s => s.pid !== undefined && pids.has(s.pid));
    this.socks = this.socks.filter(s => !(s.pid !== undefined && pids.has(s.pid)));
    for (const svc of this.services) if (svc.pid !== undefined && pids.has(svc.pid)) { svc.active = false; this.stopped.set(svc.name, { procs: gone, socks }); }
  }

  start(svc: HostService) {
    if (svc.active) return;
    svc.active = true;
    const back = this.stopped.get(svc.name);
    if (back) { this.procs.push(...back.procs); this.socks.push(...back.socks); this.stopped.delete(svc.name); }
  }

  stop(svc: HostService) {
    if (!svc.active) return;
    if (svc.pid !== undefined && this.procs.some(p => p.pid === svc.pid)) this.end(svc.pid);
    svc.active = false;
  }
}

export interface Host { shell: Shell; state: HostState }

const isRoot = (c: CmdCtx) => c.sh.vfs.root;

/** Builds the host. Files without an owner belong to root (mode 644), except those in ~, which are the analyst's. */
export function buildHost(world: HostWorld): Host {
  const vfs = new Vfs(() => 9 * 3600);
  for (const d of ['/etc', '/var/log', '/tmp', '/opt', '/usr/bin', HOME]) vfs.mkdirp(d);
  for (const [raw, f] of Object.entries(world.files)) {
    const path = raw === '~' || raw.startsWith('~/') ? HOME + raw.slice(1) : raw;
    const file = typeof f === 'string' ? { text: f } : f;
    const mine = path.startsWith(HOME + '/');
    const mode = file.mode ?? (mine ? '644' : '644');
    vfs.add(path, { text: file.text, mode, owner: file.owner ?? (mine ? 'analyst' : 'root'), group: file.group ?? file.owner ?? (mine ? 'analyst' : 'root'), exec: (parseInt(mode.slice(-3)[0], 8) & 1) === 1, mtime: 8 * 3600 + 12 * 60 });
  }
  vfs.dirMeta.set(HOME, { mode: '750', owner: 'analyst', group: 'analyst' });
  const state = new HostState(world, vfs);
  const host: HostShellHost = { now: () => 9 * 3600, lookup: () => undefined, commands: hostCommands(state), state };
  const shell = new Shell(vfs, host);
  shell.vars.set('HOSTNAME', world.host);
  if (world.cwd) shell.cwd = vfs.resolve(HOME, world.cwd);
  return { shell, state };
}

/** The prompt, as the host shows it. */
export function hostPrompt(h: Host): string {
  const cwd = h.shell.cwd;
  const shown = cwd === HOME ? '~' : cwd.startsWith(HOME + '/') ? '~' + cwd.slice(HOME.length) : cwd;
  return `analyst@${h.state.world.host}:${shown}$ `;
}

/** Everything a command can change on the host, as one string, so two hosts can be compared. */
export function hostSignature(h: Host): string {
  const { vfs } = h.shell;
  const s = h.state;
  const files = vfs.walk('/').filter(p => vfs.isFile(p)).map(p => { const f = vfs.file(p)!; return [p, vfs.read(p), f.mode, f.owner, f.group]; });
  const dirs = [...vfs.dirMeta].sort(([a], [b]) => a.localeCompare(b));
  return JSON.stringify({
    files, dirs, procs: s.procs.map(p => p.pid).sort((a, b) => a - b), socks: s.socks.map(k => `${k.proto} ${k.local} ${k.peer} ${k.state}`).sort(),
    services: s.services.map(v => `${v.name}:${v.active}:${v.enabled}`), rules: s.rules, policy: s.policy, crontab: s.crontab,
  });
}

/** Runs a command line on a fresh host, after the `before` commands (whose output is dropped). */
export function runOnHost(world: HostWorld, src: string, before: readonly string[] = []): { out: string; err: string; signature: string } {
  const h = buildHost(world);
  for (const b of before) h.shell.run(b);
  const r = h.shell.run(src);
  return { out: r.out, err: r.err, signature: hostSignature(h) };
}

/** The commands a line runs: the first word of each piece between pipes and ; && ||, past sudo and VAR=value. */
export function commandsIn(src: string): string[] {
  const names: string[] = [];
  for (const piece of src.split(/\|\||&&|[|;&\n]|\$\(|`/)) {
    const words = piece.trim().split(/\s+/).filter(Boolean);
    let i = 0;
    while (i < words.length && (/^[A-Za-z_]\w*=/.test(words[i]) || words[i] === 'sudo' || words[i] === 'time' || (words[i - 1] === 'sudo' && words[i].startsWith('-')))) i++;
    if (words[i]) names.push(words[i].replace(/^.*\//, '').replace(/^["']|["']$/g, ''));
  }
  return names;
}

const normLines = (text: string) => lines(text).map(l => l.trim().replace(/\s+/g, ' ')).filter(Boolean);

/** Whether two outputs say the same, compared the task's way. */
export function sameOutput(mine: string, model: string, compare: CliTask['compare'] = 'exact'): boolean {
  if (compare === 'number') {
    const a = /-?\d+(?:\.\d+)?/.exec(mine), b = /-?\d+(?:\.\d+)?/.exec(model);
    return !!a && !!b && Number(a[0]) === Number(b[0]);
  }
  const first = (l: string) => l.split(' ')[0];
  const u = normLines(mine).map(l => (compare === 'first' ? first(l) : l)), r = normLines(model).map(l => (compare === 'first' ? first(l) : l));
  if (!r.length || u.length !== r.length) return false;
  if (compare === 'set') { const su = [...u].sort(), sr = [...r].sort(); return su.every((l, i) => l === sr[i]); }
  return u.every((l, i) => l === r[i]);
}

/**
 * Marks a typed command for a task: it must use one of the task's commands, and print what the model answer prints
 * (or, for a task that changes the host, leave the host as the model answer leaves it).
 */
export function checkCommand(world: HostWorld, task: CliTask, typed: string): boolean {
  if (!typed.trim() || task.options) return false;
  const uses = task.uses ?? commandsIn(task.answer).slice(0, 1);
  if (!commandsIn(typed).some(n => uses.includes(n))) return false;
  const mine = runOnHost(world, typed, task.before);
  return [task.answer, ...(task.alt ?? [])].some(answer => {
    const model = runOnHost(world, answer, task.before);
    return task.check === 'state' ? mine.signature === model.signature : sameOutput(mine.out, model.out, task.compare);
  });
}

/**
 * Why a typed command did not do the task, for the review: the first differences from the closest accepted answer
 * (wrong capitals, a different value, a missing or extra part, no sudo, the wrong command) and the error it printed.
 * Empty when there is nothing useful to add.
 */
export function diagnoseCommand(world: HostWorld, task: CliTask, typed: string): string {
  if (!typed.trim() || task.options) return '';
  const uses = task.uses ?? commandsIn(task.answer).slice(0, 1);
  const ran = commandsIn(typed);
  const notes: string[] = [];
  if (!ran.some(n => uses.includes(n))) {
    notes.push(`This task needs ${uses.map(quoted).join(' or ')}, and your command runs ${ran.length ? ran.map(quoted).join(' and ') : 'nothing'}.`);
  } else {
    const mine = words(typed);
    const diffs = [task.answer, ...(task.alt ?? [])].map(a => wordDiff(mine, words(a)));
    const best = diffs.reduce((x, y) => (y.size < x.size ? y : x));
    notes.push(...best.notes);
  }
  const mine = runOnHost(world, typed, task.before);
  const error = lines(mine.err)[0]?.trim();
  if (error) notes.push(`Your command printed an error: "${error}".`);
  else if (!notes.length) notes.push(task.check === 'state'
    ? 'It ran, but it did not leave the server the way the task asks.'
    : 'It ran, but it printed something different from what the task asks for.');
  return notes.join(' ');
}

const quoted = (w: string) => `"${w}"`;
/** A command's words, with quoted strings kept together. */
const words = (src: string) => (src.match(/"[^"]*"|'[^']*'|\S+/g) ?? []);
const kindOf = (w: string) =>
  /^\d{1,3}(\.\d{1,3}){3}(\/\d+)?(:\d+)?$/.test(w) ? 'address' : /^\d+$/.test(w) ? 'number' : w.startsWith('-') ? 'option' : w.includes('/') ? 'path' : 'word';

/** What separates a typed command from one answer, as at most two short notes, and how many words differ. */
function wordDiff(mine: string[], answer: string[]): { size: number; notes: string[] } {
  const extra = [...mine];
  const missing: string[] = [];
  for (const w of answer) {
    const i = extra.indexOf(w);
    if (i >= 0) extra.splice(i, 1); else missing.push(w);
  }
  const size = extra.length + missing.length;
  const notes: string[] = [];
  if (!size) {
    if (mine.join(' ') !== answer.join(' ')) notes.push(`The parts are right but in a different order: the answer is "${answer.join(' ')}".`);
    return { size, notes };
  }
  const take = (pred: (m: string, e: string) => boolean, say: (e: string, m: string) => string) => {
    for (let i = 0; i < missing.length; i++) {
      const j = extra.findIndex(e => pred(missing[i], e));
      if (j < 0) continue;
      notes.push(say(extra[j], missing[i]));
      extra.splice(j, 1);
      missing.splice(i--, 1);
    }
  };
  if (missing.includes('sudo')) { notes.push('It needs sudo in front: without it the server refuses the change.'); missing.splice(missing.indexOf('sudo'), 1); }
  take((m, e) => m.toLowerCase() === e.toLowerCase(), (e, m) => `Linux is case-sensitive: you typed "${e}" where the answer has "${m}".`);
  take((m, e) => kindOf(m) === kindOf(e), (e, m) => `You typed "${e}" where the answer has "${m}".`);
  if (missing.length) notes.push(`Missing: ${missing.map(quoted).join(' ')}.`);
  if (extra.length) notes.push(`Not in the answer: ${extra.map(quoted).join(' ')}.`);
  return { size, notes: notes.slice(0, 2) };
}

// ── Options ───────────────────────────────────────────────────────────────

/** Short flags (-tulnp), long flags kept whole, and values for the letters in `withVal`. */
function opts(args: string[], withVal = '') {
  const f = new Set<string>(), long = new Set<string>(), vals = new Map<string, string>(), rest: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a.startsWith('--')) {
      const [k, v] = a.slice(2).split(/=(.*)/s);
      long.add(k);
      if (v !== undefined) vals.set(k, v);
    } else if (a.startsWith('-') && a.length > 1 && !/^-\d/.test(a)) {
      for (let j = 1; j < a.length; j++) {
        if (withVal.includes(a[j])) { vals.set(a[j], a.slice(j + 1) || args[++i] || ''); break; }
        f.add(a[j]);
      }
    } else rest.push(a);
  }
  return { f, long, vals, rest };
}

function table(rows: string[][]): string {
  const w = rows[0].map((_, i) => Math.max(...rows.map(r => (r[i] ?? '').length)));
  return joinLines(rows.map(r => r.map((cell, i) => (i === r.length - 1 ? cell : cell.padEnd(w[i]))).join('  ').trimEnd()));
}

const portOf = (addr: string) => addr.slice(addr.lastIndexOf(':') + 1);
const ipOf = (addr: string) => addr.slice(0, addr.lastIndexOf(':'));
const named = (addr: string, numeric: boolean) => {
  const p = portOf(addr);
  return numeric || !PORT_NAMES[+p] ? addr : `${ipOf(addr)}:${PORT_NAMES[+p]}`;
};

// ── Processes ─────────────────────────────────────────────────────────────

const ps: Cmd = c => {
  const s = stateOf(c);
  const words = c.args.join(' ');
  // -p PID[,PID]: just those processes (ps -fp 4120 for the full line).
  const pidArg = /(?:^|\s)(?:-\w*p|--pid)(?:=|\s+)?([\d,]+)/.exec(words);
  if (pidArg) {
    const want = new Set(pidArg[1].split(',').filter(Boolean).map(Number));
    const hits = s.procs.filter(p => want.has(p.pid)).sort((a, b) => a.pid - b.pid);
    const full = /-\w*f/.test(words);
    const rows = hits.map(p => (full ? [p.user, String(p.pid), String(p.ppid ?? 1), p.start ?? '08:00', p.cmd] : [String(p.pid), '?', '00:00:00', procName(p)]));
    return { out: table([full ? ['UID', 'PID', 'PPID', 'STIME', 'CMD'] : ['PID', 'TTY', 'TIME', 'CMD'], ...rows]), code: hits.length ? 0 : 1 };
  }
  const all = /a|e|x/.test(words.replace(/-o\s+\S+/, ''));
  if (!all) {
    return ok(table([['PID', 'TTY', 'TIME', 'CMD'], ['2210', 'pts/0', '00:00:00', 'bash'], ['2291', 'pts/0', '00:00:00', 'ps']]));
  }
  const procs = [...s.procs].sort((a, b) => a.pid - b.pid);
  if (/-\w*f/.test(words)) {
    return ok(table([['UID', 'PID', 'PPID', 'STIME', 'CMD'], ...procs.map(p => [p.user, String(p.pid), String(p.ppid ?? 1), p.start ?? '08:00', p.cmd])]));
  }
  return ok(table([['USER', 'PID', '%CPU', '%MEM', 'START', 'COMMAND'],
    ...procs.map(p => [p.user, String(p.pid), (p.cpu ?? 0).toFixed(1), (p.mem ?? 0.1).toFixed(1), p.start ?? '08:00', p.cmd])]));
};

const kill: Cmd = c => {
  const s = stateOf(c);
  const pids = c.args.filter(a => !a.startsWith('-') && a !== 'KILL' && a !== 'TERM');
  if (!pids.length) return fail(c, 'usage: kill [-s sigspec | -signum] pid ...', 2);
  let code = 0;
  for (const a of pids) {
    const pid = Number(a);
    const p = s.procs.find(x => x.pid === pid);
    if (!p) { c.sh.err += `bash: kill: (${a}) - No such process\n`; code = 1; continue; }
    if (p.user !== 'analyst' && !isRoot(c)) { c.sh.err += `bash: kill: (${a}) - Operation not permitted\n`; code = 1; continue; }
    s.end(pid);
  }
  return { out: '', code };
};

/** pkill and killall: by name (pkill -f matches the whole command line). */
const pkill: Cmd = c => {
  const s = stateOf(c);
  const o = opts(c.args, 'u');
  const name = o.rest[0], user = o.vals.get('u');
  if (!name && !user) return fail(c, 'no process name specified', 2);
  const hits = s.procs.filter(p => (!user || p.user === user) && (!name || (o.f.has('f') ? p.cmd.includes(name) : p.cmd.split(/\s+/)[0].replace(/^.*\//, '') === name)));
  if (!hits.length) return c.name === 'killall' ? fail(c, `${name}: no process found`) : { out: '', code: 1 };
  if (hits.some(p => p.user !== 'analyst') && !isRoot(c)) return fail(c, `killing pid ${hits[0].pid} failed: Operation not permitted`);
  for (const p of hits) s.end(p.pid);
  return ok();
};

// ── Sockets ───────────────────────────────────────────────────────────────

function pickSocks(s: HostState, f: Set<string>) {
  const kind = f.has('t') || f.has('u') ? s.socks.filter(k => (f.has('t') && k.proto === 'tcp') || (f.has('u') && k.proto === 'udp')) : s.socks;
  const listening = (k: HostSock) => k.state === 'LISTEN' || k.state === 'UNCONN';
  return kind.filter(k => (f.has('a') ? true : f.has('l') ? listening(k) : !listening(k)));
}

/** Process details: root sees every socket's process; the analyst only their own. */
const procOf = (c: CmdCtx, s: HostState, k: HostSock) => {
  const owner = s.procs.find(p => p.pid === k.pid)?.user;
  return k.proc && (isRoot(c) || owner === 'analyst') ? k : undefined;
};

const ss: Cmd = c => {
  const s = stateOf(c);
  const o = opts(c.args);
  const n = o.f.has('n');
  const both = o.f.has('t') === o.f.has('u');
  const rows = pickSocks(s, o.f).map(k => {
    const p = o.f.has('p') ? procOf(c, s, k) : undefined;
    return [...(both ? [k.proto] : []), k.state, '0', k.state === 'LISTEN' ? '128' : '0', named(k.local, n), named(k.peer, n), p ? `users:(("${p.proc}",pid=${p.pid},fd=3))` : ''];
  });
  return ok(table([[...(both ? ['Netid'] : []), 'State', 'Recv-Q', 'Send-Q', 'Local Address:Port', 'Peer Address:Port', 'Process'], ...rows]));
};

const netstat: Cmd = c => {
  const s = stateOf(c);
  const o = opts(c.args);
  if (o.f.has('r')) return ip({ ...c, args: ['route'] });
  const n = o.f.has('n');
  const state = (k: HostSock) => (k.proto === 'udp' ? '' : k.state === 'ESTAB' ? 'ESTABLISHED' : k.state);
  const rows = pickSocks(s, o.f).map(k => {
    const p = procOf(c, s, k);
    return [k.proto, '0', '0', named(k.local, n), named(k.peer, n), state(k), ...(o.f.has('p') ? [p ? `${p.pid}/${p.proc}` : '-'] : [])];
  });
  const head = ['Proto', 'Recv-Q', 'Send-Q', 'Local Address', 'Foreign Address', 'State', ...(o.f.has('p') ? ['PID/Program name'] : [])];
  return ok((o.f.has('l') ? 'Active Internet connections (only servers)\n' : 'Active Internet connections (servers and established)\n') + table([head, ...rows]));
};

// ── Open files ────────────────────────────────────────────────────────────

/** A process's short name, as lsof and ps -p print it: "httpd: worker process" is httpd, "-bash" is bash. */
function procName(p: HostProc): string {
  const first = p.cmd.trim().split(/\s+/)[0] ?? '';
  return first.replace(/:$/, '').replace(/^-/, '').replace(/^.*\//, '');
}

const KNOWN_EXE: Record<string, string> = { init: '/sbin/init', sshd: '/usr/sbin/sshd', httpd: '/usr/sbin/httpd', cron: '/usr/sbin/cron', inetd: '/usr/sbin/inetd', bash: '/usr/bin/bash', sh: '/usr/bin/dash' };

/** The program file a process runs. */
function exeOf(p: HostProc): string {
  if (p.exe) return p.exe;
  const first = p.cmd.trim().split(/\s+/)[0] ?? '';
  return first.startsWith('/') ? first : KNOWN_EXE[procName(p)] ?? `/usr/bin/${procName(p)}`;
}

/** A stable made-up inode number, so the same file always shows the same NODE. */
const inode = (path: string) => 100000 + ([...path].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7) % 900000);

const LSOF_STATE: Record<string, string> = { ESTAB: 'ESTABLISHED', LISTEN: 'LISTEN', 'TIME-WAIT': 'TIME_WAIT', 'SYN-SENT': 'SYN_SENT', 'CLOSE-WAIT': 'CLOSE_WAIT' };

interface LsofRow { p: HostProc; fd: string; type: string; device: string; size: string; node: string; name: string; sock?: HostSock }

/** Every open file of a process: its folder, the root folder, its program file and its sockets. */
function lsofRows(c: CmdCtx, s: HostState, p: HostProc, numericPorts: boolean): LsofRow[] {
  const { vfs } = c.sh;
  const exe = exeOf(p), cwd = p.cwd ?? '/';
  const size = (path: string) => (vfs.isFile(path) ? String((vfs.read(path) ?? '').length) : String(1000000 + (inode(path) % 4000000)));
  const rows: LsofRow[] = [
    { p, fd: 'cwd', type: 'DIR', device: '253,0', size: '4096', node: String(inode(cwd)), name: cwd },
    { p, fd: 'rtd', type: 'DIR', device: '253,0', size: '4096', node: '2', name: '/' },
    { p, fd: 'txt', type: 'REG', device: '253,0', size: size(exe), node: String(inode(exe)), name: exe },
  ];
  const addr = (a: string) => { const host = ipOf(a) === '0.0.0.0' ? '*' : ipOf(a); return `${host}:${named(a, numericPorts).slice(ipOf(a).length + 1)}`; };
  s.socks.filter(k => k.pid === p.pid).forEach((k, i) => {
    const state = k.proto === 'udp' ? '' : ` (${LSOF_STATE[k.state] ?? k.state})`;
    const name = k.state === 'LISTEN' || k.state === 'UNCONN' ? addr(k.local) + state : `${addr(k.local)}->${addr(k.peer)}${state}`;
    rows.push({ p, fd: `${3 + i}u`, type: k.local.includes('[') ? 'IPv6' : 'IPv4', device: String(40000 + inode(k.local + k.peer) % 50000), size: '0t0', node: k.proto.toUpperCase(), name, sock: k });
  });
  return rows;
}

/** Parses an -i selector: 4, 6, TCP, UDP, :port, @host, @host:port, TCP:port, in any combination. */
function inetSpec(spec: string): ((k: HostSock) => boolean) | null {
  const m = /^([46])?(tcp|udp)?(?:@([^:]+))?(?::(\S+))?$/i.exec(spec);
  if (!m) return null;
  const [, , proto, host, port] = m;
  const ports = port === undefined ? null : port.split(',').flatMap(x => {
    const r = /^(\d+)-(\d+)$/.exec(x);
    if (r) return [{ lo: +r[1], hi: +r[2] }];
    const n = /^\d+$/.test(x) ? +x : +(Object.entries(PORT_NAMES).find(([, v]) => v === x)?.[0] ?? NaN);
    return [{ lo: n, hi: n }];
  });
  const portOk = (a: string) => !ports || ports.some(r => +portOf(a) >= r.lo && +portOf(a) <= r.hi);
  return k => (!proto || k.proto === proto.toLowerCase())
    && (!host || ipOf(k.local) === host || ipOf(k.peer) === host)
    && (!ports || portOk(k.local) || (k.state !== 'LISTEN' && portOk(k.peer)));
}

/**
 * lsof: list open files. -p PIDs, -u USER, -c NAME, -i [selector] (network files) and file names select; any of them
 * matches unless -a asks for all. -t prints only PIDs, -n and -P keep addresses and ports as numbers. Without sudo you
 * see only your own processes, as on a real server.
 */
const lsof: Cmd = c => {
  const s = stateOf(c);
  const flags = new Set<string>();
  const inets: ((k: HostSock) => boolean)[] = [];
  let anyInet = false;
  const pids: number[] = [], users: string[] = [], names: string[] = [], paths: string[] = [];
  const args = c.args;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (!a.startsWith('-') || a === '-') { paths.push(c.sh.vfs.resolve(c.sh.cwd, a)); continue; }
    const letters = a.slice(1);
    for (let j = 0; j < letters.length; j++) {
      const ch = letters[j];
      if ('puc'.includes(ch)) {
        const v = letters.slice(j + 1) || args[++i] || '';
        if (!v) return fail(c, `-${ch} requires a value`);
        if (ch === 'p') pids.push(...v.split(',').map(Number));
        else if (ch === 'u') users.push(...v.split(','));
        else names.push(v);
        break;
      }
      if (ch === 'i') {
        let spec = letters.slice(j + 1);
        if (!spec && args[i + 1] && /^([46]|tcp|udp|@|:)/i.test(args[i + 1])) spec = args[++i];
        anyInet = true;
        if (spec) {
          const test = inetSpec(spec);
          if (!test) return fail(c, `unacceptable Internet address: ${spec}`);
          inets.push(test);
        }
        break;
      }
      if (!'tnPaVl'.includes(ch)) return fail(c, `unknown option: -${ch}\nTry 'man lsof' for the options this server supports.`);
      flags.add(ch);
    }
  }
  const numeric = flags.has('P');
  const root = isRoot(c);
  const out: LsofRow[] = [];
  for (const p of [...s.procs].sort((x, y) => x.pid - y.pid)) {
    const mine = root || p.user === 'analyst';
    const byProc = [pids.length ? pids.includes(p.pid) : null, users.length ? users.includes(p.user) : null, names.length ? names.some(n => procName(p).startsWith(n)) : null];
    if (!mine) {
      // Someone else's process: lsof can name it but not read its files.
      if (byProc[0] && !anyInet) for (const fd of ['cwd', 'rtd', 'txt']) out.push({ p, fd, type: 'unknown', device: '', size: '', node: '', name: `/proc/${p.pid}/${fd === 'txt' ? 'exe' : fd === 'rtd' ? 'root' : fd} (readlink: Permission denied)` });
      continue;
    }
    for (const row of lsofRows(c, s, p, numeric)) {
      const tests: (boolean | null)[] = [...byProc,
        anyInet ? !!row.sock && (!inets.length || inets.some(t => t(row.sock!))) : null,
        paths.length ? paths.includes(row.name) : null];
      const asked = tests.filter((t): t is boolean => t !== null);
      if (!asked.length || (flags.has('a') ? asked.every(Boolean) : asked.some(Boolean))) out.push(row);
    }
  }
  if (!out.length) return { out: '', code: 1 };
  if (flags.has('t')) return ok(joinLines([...new Set(out.filter(r => r.type !== 'unknown').map(r => String(r.p.pid)))]));
  return ok(table([['COMMAND', 'PID', 'USER', 'FD', 'TYPE', 'DEVICE', 'SIZE/OFF', 'NODE', 'NAME'],
    ...out.map(r => [procName(r.p).slice(0, 9), String(r.p.pid), r.p.user, r.fd, r.type, r.device, r.size, r.node, r.name])]));
};

/** The /24 the host's address is in, its gateway (.1) and broadcast (.255). */
function addressing(ip: string) {
  const base = ip.split('.').slice(0, 3).join('.');
  return { net: `${base}.0/24`, gw: `${base}.1`, bcast: `${base}.255` };
}

const ip: Cmd = c => {
  const s = stateOf(c);
  const addr = s.world.ip ?? '10.0.2.10';
  const { net, gw, bcast } = addressing(addr);
  const sub = c.args.filter(a => !a.startsWith('-'))[0] ?? '';
  if (/^r/.test(sub)) return ok(`default via ${gw} dev eth0 proto static\n${net} dev eth0 proto kernel scope link src ${addr}\n`);
  if (c.args.includes('-br') || c.args.includes('-brief')) return ok(`lo               UNKNOWN        127.0.0.1/8\neth0             UP             ${addr}/24\n`);
  if (!sub || /^a/.test(sub)) {
    return ok(`1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN group default qlen 1000
    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00
    inet 127.0.0.1/8 scope host lo
2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc fq_codel state UP group default qlen 1000
    link/ether 52:54:00:3a:${addr.split('.').slice(2).map(x => (+x).toString(16).padStart(2, '0')).join(':')} brd ff:ff:ff:ff:ff:ff
    inet ${addr}/24 brd ${bcast} scope global eth0
`);
  }
  return fail(c, `Object "${sub}" is unknown, try "ip addr" or "ip route".`, 255);
};

const ifconfig: Cmd = c => {
  const addr = stateOf(c).world.ip ?? '10.0.2.10';
  return ok(`eth0: flags=4163<UP,BROADCAST,RUNNING,MULTICAST>  mtu 1500
        inet ${addr}  netmask 255.255.255.0  broadcast ${addressing(addr).bcast}

lo: flags=73<UP,LOOPBACK,RUNNING>  mtu 65536
        inet 127.0.0.1  netmask 255.0.0.0
`);
};

// ── Files: permissions, owners, hashes ────────────────────────────────────

/** A file's or folder's owner, group and mode, wherever they are kept. */
function metaOf(vfs: Vfs, p: string): { mode?: string; owner?: string; group?: string } | undefined {
  if (vfs.isDir(p)) {
    if (!vfs.dirMeta.has(p)) vfs.dirMeta.set(p, { mode: '755', owner: p.startsWith(HOME) ? 'analyst' : 'root', group: p.startsWith(HOME) ? 'analyst' : 'root' });
    return vfs.dirMeta.get(p);
  }
  const f = vfs.file(p);
  // A file made in this session (cmd > file) is owned by whoever made it: the analyst, in their own folders.
  if (f && !f.owner) { const mine = p.startsWith(HOME + '/') || p.startsWith('/tmp/'); f.owner = f.group = mine ? 'analyst' : 'root'; f.mode ??= '644'; }
  return f;
}

/** Applies "640", "u+x", "go-rwx" or "u=rw,g=r,o=" to a mode. */
export function applyMode(current: string, spec: string): string | null {
  if (/^[0-7]{3,4}$/.test(spec)) return spec.slice(-3);
  const bits = [...current.padStart(3, '0').slice(-3)].map(d => parseInt(d, 8));
  for (const clause of spec.split(',')) {
    const m = /^([ugoa]*)([+\-=])([rwx]*)$/.exec(clause);
    if (!m) return null;
    const who = !m[1] || m[1].includes('a') ? [0, 1, 2] : [...m[1]].map(ch => 'ugo'.indexOf(ch));
    const val = [...m[3]].reduce((v, ch) => v | (ch === 'r' ? 4 : ch === 'w' ? 2 : 1), 0);
    for (const i of who) bits[i] = m[2] === '+' ? bits[i] | val : m[2] === '-' ? bits[i] & ~val : val;
  }
  return bits.join('');
}

const chmod: Cmd = c => {
  const o = opts(c.args);
  const [spec, ...files] = o.rest;
  if (!spec || !files.length) return fail(c, `missing operand\nTry 'man chmod'.`);
  const { vfs } = c.sh;
  let code = 0;
  for (const f of files) {
    const p = vfs.resolve(c.sh.cwd, f);
    const targets = o.f.has('R') && vfs.isDir(p) ? vfs.walk(p) : [p];
    for (const t of targets) {
      const meta = vfs.exists(t) ? metaOf(vfs, t) : undefined;
      if (!meta) { c.sh.err += `chmod: cannot access '${f}': No such file or directory\n`; code = 1; continue; }
      if (meta.owner !== 'analyst' && !isRoot(c)) { c.sh.err += `chmod: changing permissions of '${f}': Operation not permitted\n`; code = 1; continue; }
      const next = applyMode(meta.mode ?? '644', spec);
      if (!next) return fail(c, `invalid mode: '${spec}'`);
      meta.mode = next;
      const file = vfs.file(t);
      if (file) file.exec = (parseInt(next[0], 8) & 1) === 1;
    }
  }
  return { out: '', code };
};

const chown: Cmd = c => {
  const o = opts(c.args);
  const [who, ...files] = o.rest;
  if (!who || !files.length) return fail(c, 'missing operand');
  const [owner, group] = c.name === 'chgrp' ? [undefined, who] : who.split(':');
  const { vfs } = c.sh;
  let code = 0;
  for (const f of files) {
    const p = vfs.resolve(c.sh.cwd, f);
    for (const t of o.f.has('R') && vfs.isDir(p) ? vfs.walk(p) : [p]) {
      const meta = vfs.exists(t) ? metaOf(vfs, t) : undefined;
      if (!meta) { c.sh.err += `${c.name}: cannot access '${f}': No such file or directory\n`; code = 1; continue; }
      if (!isRoot(c)) { c.sh.err += `${c.name}: changing ownership of '${f}': Operation not permitted\n`; code = 1; continue; }
      if (owner) meta.owner = owner;
      if (group !== undefined && group !== '') meta.group = group;
    }
  }
  return { out: '', code };
};

const stat: Cmd = c => {
  const o = opts(c.args, 'c');
  const fmt = o.vals.get('c') ?? o.vals.get('format');
  const { vfs } = c.sh;
  const out: string[] = [];
  let code = 0;
  for (const f of o.rest) {
    const p = vfs.resolve(c.sh.cwd, f);
    const meta = vfs.exists(p) ? metaOf(vfs, p) : undefined;
    if (!meta) { c.sh.err += `stat: cannot statx '${f}': No such file or directory\n`; code = 1; continue; }
    const mode = meta.mode ?? '644', dir = vfs.isDir(p), size = dir ? 4096 : (vfs.read(p) ?? '').length;
    if (fmt) {
      out.push(fmt.replace(/%([aAUGns%])/g, (_, k: string) => ({ a: mode, A: modeString(mode, dir), U: meta.owner ?? 'root', G: meta.group ?? 'root', n: f, s: String(size), '%': '%' })[k]!));
      continue;
    }
    out.push(`  File: ${f}`, `  Size: ${size}\t\t${dir ? 'directory' : 'regular file'}`, `Access: (0${mode}/${modeString(mode, dir)})  Uid: ${meta.owner ?? 'root'}   Gid: ${meta.group ?? 'root'}`);
  }
  return { out: joinLines(out), code };
};

/** md5sum and sha256sum, with -c to check files against a list of published hashes. */
const digest: Cmd = c => {
  const hash = c.name === 'md5sum' ? md5 : sha256;
  const files = c.args.filter(a => !a.startsWith('-'));
  const { vfs } = c.sh;
  if (c.args.includes('-c') || c.args.includes('--check')) {
    const list = files[0] ? vfs.read(vfs.resolve(c.sh.cwd, files[0])) : undefined;
    if (list === undefined) return fail(c, `${files[0] ?? '-'}: No such file or directory`);
    const out: string[] = [];
    let bad = 0;
    for (const l of lines(list)) {
      const m = /^([0-9a-f]+)\s+\*?(.+)$/i.exec(l.trim());
      if (!m) continue;
      const t = vfs.read(vfs.resolve(c.sh.cwd, m[2]));
      const good = t !== undefined && hash(t) === m[1].toLowerCase();
      if (!good) bad++;
      out.push(`${m[2]}: ${t === undefined ? 'FAILED open or read' : good ? 'OK' : 'FAILED'}`);
    }
    if (bad) c.sh.err += `${c.name}: WARNING: ${bad} computed checksum${bad === 1 ? '' : 's'} did NOT match\n`;
    return { out: joinLines(out), code: bad ? 1 : 0 };
  }
  if (!files.length) { const t = c.stdin.text.slice(c.stdin.pos); c.stdin.pos = c.stdin.text.length; return ok(`${hash(t)}  -\n`); }
  const out: string[] = [];
  let code = 0;
  for (const f of files) {
    const p = vfs.resolve(c.sh.cwd, f);
    if (vfs.denied(p)) { c.sh.err += `${c.name}: ${f}: Permission denied\n`; code = 1; continue; }
    const t = vfs.read(p);
    if (t === undefined) { c.sh.err += `${c.name}: ${f}: No such file or directory\n`; code = 1; continue; }
    out.push(`${hash(t)}  ${f}`);
  }
  return { out: joinLines(out), code };
};

// ── Services and scheduled jobs ───────────────────────────────────────────

const systemctl: Cmd = c => {
  const s = stateOf(c);
  const o = opts(c.args);
  const [verb, ...names] = o.rest;
  const unit = (n: string) => s.services.find(v => v.name === n.replace(/\.service$/, ''));
  if (!verb || verb === 'list-units') {
    // Like systemctl: the running units, or every unit with --all.
    const shown = s.services.filter(v => v.active || (o.long.has('all') && o.vals.get('state') !== 'running'));
    return ok(table([['UNIT', 'LOAD', 'ACTIVE', 'SUB', 'DESCRIPTION'], ...shown.map(v => [`${v.name}.service`, 'loaded', v.active ? 'active' : 'inactive', v.active ? 'running' : 'dead', v.desc])]));
  }
  if (verb === 'list-unit-files') return ok(table([['UNIT FILE', 'STATE'], ...s.services.map(v => [`${v.name}.service`, v.enabled ? 'enabled' : 'disabled'])]));
  if (!names.length) return fail(c, `Too few arguments.`);
  let out = '', code = 0;
  for (const n of names) {
    const v = unit(n);
    if (!v) { c.sh.err += `${verb === 'status' ? `Unit ${n.replace(/\.service$/, '')}.service could not be found.` : `Failed to ${verb} ${n.replace(/\.service$/, '')}.service: Unit not found.`}\n`; code = verb === 'status' ? 4 : 5; continue; }
    switch (verb) {
      case 'status': {
        const p = s.procs.find(x => x.pid === v.pid);
        out += `● ${v.name}.service - ${v.desc}\n     Loaded: loaded (/lib/systemd/system/${v.name}.service; ${v.enabled ? 'enabled' : 'disabled'})\n     Active: ${v.active ? 'active (running) since Thu 2026-11-05 08:00:12 UTC' : 'inactive (dead)'}\n${v.active && p ? `   Main PID: ${p.pid} (${p.cmd.split(/\s+/)[0].replace(/^.*\//, '')})\n` : ''}`;
        if (!v.active) code = 3;
        break;
      }
      case 'is-active': out += (v.active ? 'active' : 'inactive') + '\n'; if (!v.active) code = 3; break;
      case 'is-enabled': out += (v.enabled ? 'enabled' : 'disabled') + '\n'; if (!v.enabled) code = 1; break;
      case 'start': case 'stop': case 'restart': case 'enable': case 'disable': case 'mask': {
        if (!isRoot(c)) { c.sh.err += `Failed to ${verb} ${v.name}.service: Interactive authentication required.\n`; code = 1; continue; }
        if (verb === 'stop' || ((verb === 'disable' || verb === 'mask') && o.long.has('now'))) s.stop(v);
        if (verb === 'start' || verb === 'restart' || (verb === 'enable' && o.long.has('now'))) s.start(v);
        if (verb === 'enable') v.enabled = true;
        if (verb === 'disable' || verb === 'mask') { v.enabled = false; out += `Removed "/etc/systemd/system/multi-user.target.wants/${v.name}.service".\n`; }
        break;
      }
      default: return fail(c, `Unknown command verb '${verb}'.`);
    }
  }
  return { out, code };
};

/** service NAME status|start|stop, the older way to run systemctl. */
const service: Cmd = c => systemctl({ ...c, name: 'systemctl', args: [c.args[1] ?? 'status', c.args[0] ?? ''] });

const crontab: Cmd = c => {
  const s = stateOf(c);
  const o = opts(c.args, 'u');
  const user = o.vals.get('u') ?? s.user();
  if (user !== s.user() && !isRoot(c)) return fail(c, 'must be privileged to use -u');
  const path = `/var/spool/cron/crontabs/${user}`;
  const text = user === 'analyst' ? s.crontab : c.sh.vfs.read(path) ?? '';
  if (o.f.has('l')) return text.trim() ? ok(text.endsWith('\n') ? text : text + '\n') : fail(c, `no crontab for ${user}`);
  if (o.f.has('r')) {
    if (!text.trim()) return fail(c, `no crontab for ${user}`);
    if (user === 'analyst') s.crontab = '';
    else c.sh.vfs.remove(path);
    return ok();
  }
  return fail(c, 'usage: crontab -l (list) or crontab -r (remove); editing is not part of this exercise');
};

// ── Network scanning and the host firewall ────────────────────────────────

function inRange(ipAddr: string, target: string): boolean {
  if (!target.includes('/')) return ipAddr === target;
  const [net, bits] = target.split('/');
  const num = (x: string) => x.split('.').reduce((v, o) => v * 256 + Number(o), 0);
  const size = 2 ** (32 - Number(bits));
  return Math.floor(num(ipAddr) / size) === Math.floor(num(net) / size);
}

function portList(spec: string | undefined): ((p: number) => boolean) {
  if (!spec || spec === '-') return () => true;
  const parts = spec.split(',').map(x => x.replace(/^[TU]:/, ''));
  return p => parts.some(x => (x.includes('-') ? p >= +x.split('-')[0] && p <= +x.split('-')[1] : p === +x));
}

const nmap: Cmd = c => {
  const s = stateOf(c);
  const o = opts(c.args, 'p');
  const has = (re: RegExp) => c.args.some(a => re.test(a));
  const udp = has(/^-sU$/), versions = has(/^-(sV|A)$/), pingOnly = has(/^-sn$/);
  if (has(/^-(sS|sU|O|A)$/) && !isRoot(c)) return fail(c, 'You requested a scan type which requires root privileges.\nQUITTING!');
  const targets = o.rest.filter(t => !/^T\d$/.test(t));
  if (!targets.length) return fail(c, 'No targets were specified, so 0 hosts scanned.');
  const scan = s.world.scan ?? {};
  const hosts = Object.keys(scan).filter(h => targets.some(t => h === t || inRange(h, t)));
  const want = portList(o.vals.get('p'));
  const out = [`Starting Nmap 7.94 at 2026-11-05 09:00 UTC`];
  for (const h of hosts) {
    out.push(`Nmap scan report for ${h}`, 'Host is up (0.00051s latency).');
    if (pingOnly) continue;
    const ports = scan[h].filter((p: ScanPort) => (p.proto ?? 'tcp') === (udp ? 'udp' : 'tcp') && want(p.port));
    out.push(`Not shown: ${Math.max(0, 1000 - ports.length)} closed ${udp ? 'udp' : 'tcp'} ports`);
    const rows = [['PORT', 'STATE', 'SERVICE', ...(versions ? ['VERSION'] : [])], ...ports.map((p: ScanPort) => [`${p.port}/${p.proto ?? 'tcp'}`, p.state, p.service, ...(versions ? [p.version ?? ''] : [])])];
    if (ports.length) out.push(table(rows).trimEnd());
    out.push('');
  }
  out.push(`Nmap done: ${targets.some(t => t.includes('/')) ? 256 : targets.length} IP address${targets.length === 1 && !targets[0].includes('/') ? '' : 'es'} (${hosts.length} host${hosts.length === 1 ? '' : 's'} up) scanned in 1.42 seconds`);
  return ok(joinLines(out));
};

function parseRule(words: string[], chain: string): Rule | string {
  const r: Rule = { chain, target: '', proto: 'all', src: '0.0.0.0/0', dst: '0.0.0.0/0' };
  for (let i = 0; i < words.length; i++) {
    const w = words[i], v = words[i + 1];
    switch (w) {
      case '-p': case '--protocol': r.proto = v; i++; break;
      case '-s': case '--source': r.src = v.includes('/') ? v : v; i++; break;
      case '-d': case '--destination': r.dst = v; i++; break;
      case '--dport': case '--destination-port': r.dport = v; i++; break;
      case '--sport': case '--source-port': r.sport = v; i++; break;
      case '-j': case '--jump': r.target = v; i++; break;
      case '-i': case '-o': i++; break;
      case '-m': i++; break;
      case '--state': case '--ctstate': r.state = v; i++; break;
      default: return `Bad argument \`${w}'`;
    }
  }
  if (!r.target) return 'a rule needs a target: -j ACCEPT, DROP or REJECT';
  // Targets are case-sensitive, as on a real server: -j drop is refused.
  if (!['ACCEPT', 'DROP', 'REJECT', 'LOG'].includes(r.target)) return `Couldn't load target \`${r.target}': targets are uppercase: ACCEPT, DROP or REJECT`;
  if ((r.dport || r.sport) && r.proto === 'all') return 'unknown option "--dport": a port needs -p tcp or -p udp';
  return r;
}

const ruleText = (r: Rule, numeric: boolean) => {
  const addr = (a: string) => (a === '0.0.0.0/0' && !numeric ? 'anywhere' : a);
  const port = (p: string) => (numeric || !PORT_NAMES[+p] ? p : PORT_NAMES[+p]);
  const extra = [r.state ? `state ${r.state}` : '', r.dport ? `${r.proto} dpt:${port(r.dport)}` : '', r.sport ? `${r.proto} spt:${port(r.sport)}` : ''].filter(Boolean).join(' ');
  return [r.target, r.proto, '--', addr(r.src), addr(r.dst), extra];
};

const iptables: Cmd = c => {
  const s = stateOf(c);
  if (!isRoot(c)) return fail(c, 'iptables v1.8.10 (nf_tables): Permission denied (you must be root)', 4);
  const a = c.args;
  const numeric = a.includes('-n') || a.includes('-nL') || a.includes('-Ln');
  const lineNumbers = a.includes('--line-numbers');
  const list = a.find(x => /^-[nv]*L[nv]*$/.test(x) || x === '--list');
  if (list) {
    const only = a[a.indexOf(list) + 1];
    const chains = ['INPUT', 'FORWARD', 'OUTPUT'].filter(ch => !only || only.startsWith('-') || only === ch);
    const out: string[] = [];
    for (const ch of chains) {
      const rules = s.rules.filter(r => r.chain === ch);
      out.push(`Chain ${ch} (policy ${s.policy[ch]})`);
      const rows = [[...(lineNumbers ? ['num'] : []), 'target', 'prot', 'opt', 'source', 'destination', ''], ...rules.map((r, i) => [...(lineNumbers ? [String(i + 1)] : []), ...ruleText(r, numeric)])];
      out.push(table(rows).trimEnd(), '');
    }
    return ok(joinLines(out.slice(0, -1)));
  }
  const op = a[0];
  const chain = a[1];
  if (op === '-F' || op === '--flush') { s.rules = chain ? s.rules.filter(r => r.chain !== chain) : []; return ok(); }
  if (op === '-P' || op === '--policy') { if (!s.policy[chain] || !['ACCEPT', 'DROP'].includes(a[2])) return fail(c, 'usage: iptables -P CHAIN ACCEPT|DROP', 2); s.policy[chain] = a[2]; return ok(); }
  if (!['INPUT', 'FORWARD', 'OUTPUT'].includes(chain ?? '')) return fail(c, `Couldn't load target or chain \`${chain ?? ''}': try INPUT, FORWARD or OUTPUT`, 2);
  if (op === '-D' || op === '--delete') {
    const mine = s.rules.filter(r => r.chain === chain);
    if (/^\d+$/.test(a[2] ?? '')) {
      const r = mine[+a[2] - 1];
      if (!r) return fail(c, 'Index of deletion too big.', 1);
      s.rules.splice(s.rules.indexOf(r), 1);
      return ok();
    }
    const spec = parseRule(a.slice(2), chain);
    if (typeof spec === 'string') return fail(c, spec, 2);
    const i = s.rules.findIndex(r => JSON.stringify(r) === JSON.stringify(spec));
    if (i < 0) return fail(c, 'Bad rule (does a matching rule exist in that chain?).', 1);
    s.rules.splice(i, 1);
    return ok();
  }
  if (op === '-A' || op === '--append' || op === '-I' || op === '--insert') {
    const at = (op === '-I' || op === '--insert') && /^\d+$/.test(a[2] ?? '') ? +a[2] : op.startsWith('-I') || op === '--insert' ? 1 : 0;
    const spec = parseRule(a.slice(at && /^\d+$/.test(a[2] ?? '') ? 3 : 2), chain);
    if (typeof spec === 'string') return fail(c, spec, 2);
    if (!at) s.rules.push(spec);
    else {
      const mine = s.rules.filter(r => r.chain === chain);
      const before = mine[at - 1];
      s.rules.splice(before ? s.rules.indexOf(before) : s.rules.length, 0, spec);
    }
    return ok();
  }
  return fail(c, `unknown option "${op ?? ''}": use -L to list, -A or -I to add, -D to delete, -F to flush`, 2);
};

// ── Accounts ──────────────────────────────────────────────────────────────

/** Rewrites the line of one user in /etc/passwd, /etc/shadow or /etc/group. */
function editLines(c: CmdCtx, path: string, fn: (fields: string[]) => string[] | null, match: (fields: string[]) => boolean): boolean {
  const text = c.sh.vfs.read(path);
  if (text === undefined) return false;
  let hit = false;
  const next = lines(text).flatMap(l => {
    const f = l.split(':');
    if (!match(f)) return [l];
    hit = true;
    const out = fn(f);
    return out ? [out.join(':')] : [];
  });
  if (hit) {
    const file = c.sh.vfs.file(path)!;
    file.text = joinLines(next);
  }
  return hit;
}

const userExists = (c: CmdCtx, user: string) => lines(c.sh.vfs.read('/etc/passwd') ?? '').some(l => l.split(':')[0] === user);

const usermod: Cmd = c => {
  const user = c.args[c.args.length - 1];
  if (!isRoot(c)) return fail(c, 'Permission denied.\nusermod: cannot lock /etc/passwd; try again later.');
  if (!user || !userExists(c, user)) return fail(c, `user '${user ?? ''}' does not exist`, 6);
  const a = c.args;
  if (a.includes('-L') || a.includes('--lock')) editLines(c, '/etc/shadow', f => { if (!f[1].startsWith('!')) f[1] = '!' + f[1]; return f; }, f => f[0] === user);
  if (a.includes('-U') || a.includes('--unlock')) editLines(c, '/etc/shadow', f => { f[1] = f[1].replace(/^!+/, ''); return f; }, f => f[0] === user);
  const shell = a[a.indexOf('-s') + 1];
  if (a.includes('-s') && shell) editLines(c, '/etc/passwd', f => { f[6] = shell; return f; }, f => f[0] === user);
  const e = a.indexOf('-e');
  if (e >= 0) editLines(c, '/etc/shadow', f => { f[7] = a[e + 1] === '1' || a[e + 1] === '' ? '1' : a[e + 1]; return f; }, f => f[0] === user);
  return ok();
};

const passwd: Cmd = c => {
  const o = opts(c.args);
  const user = o.rest[0] ?? 'analyst';
  if (!o.f.size) return fail(c, 'setting a password is not part of this exercise (use passwd -l USER to lock, -S to see the status)');
  if (!isRoot(c) && (user !== 'analyst' || !o.f.has('S'))) return fail(c, 'You may not view or modify password information for ' + user + '.');
  if (!userExists(c, user)) return fail(c, `user '${user}' does not exist`, 3);
  if (o.f.has('l')) { editLines(c, '/etc/shadow', f => { if (!f[1].startsWith('!')) f[1] = '!' + f[1]; return f; }, f => f[0] === user); return ok('passwd: password changed.\n'); }
  if (o.f.has('u')) { editLines(c, '/etc/shadow', f => { f[1] = f[1].replace(/^!+/, ''); return f; }, f => f[0] === user); return ok('passwd: password changed.\n'); }
  if (o.f.has('S')) {
    const f = lines(c.sh.vfs.read('/etc/shadow') ?? '').map(l => l.split(':')).find(x => x[0] === user);
    return ok(`${user} ${f?.[1].startsWith('!') ? 'L' : f?.[1] === '' ? 'NP' : 'P'} 2026-10-01 0 99999 7 -1\n`);
  }
  return fail(c, 'unknown option');
};

const userdel: Cmd = c => {
  const o = opts(c.args);
  const user = o.rest[0];
  if (!isRoot(c)) return fail(c, 'Permission denied.\nuserdel: cannot lock /etc/passwd; try again later.', 1);
  if (!user || !userExists(c, user)) return fail(c, `user '${user ?? ''}' does not exist`, 6);
  editLines(c, '/etc/passwd', () => null, f => f[0] === user);
  editLines(c, '/etc/shadow', () => null, f => f[0] === user);
  editLines(c, '/etc/group', f => { f[3] = (f[3] ?? '').split(',').filter(u => u && u !== user).join(','); return f; }, f => (f[3] ?? '').split(',').includes(user));
  if (o.f.has('r')) c.sh.vfs.walk(`/home/${user}`).filter(p => c.sh.vfs.isFile(p)).forEach(p => c.sh.vfs.remove(p));
  return ok();
};

/** gpasswd -d USER GROUP and deluser USER GROUP take a user out of a group (sudo, say). */
const leaveGroup: Cmd = c => {
  const a = c.args.filter(x => x !== '-d');
  const [user, group] = a;
  if (!isRoot(c)) return fail(c, 'Permission denied.');
  if (!user || !group) return fail(c, `usage: ${c.name === 'gpasswd' ? 'gpasswd -d USER GROUP' : 'deluser USER GROUP'}`, 2);
  const hit = editLines(c, '/etc/group', f => { f[3] = (f[3] ?? '').split(',').filter(u => u && u !== user).join(','); return f; }, f => f[0] === group && (f[3] ?? '').split(',').includes(user));
  if (!hit) return fail(c, `user '${user}' is not a member of '${group}'`, 3);
  return ok(c.name === 'gpasswd' ? `Removing user ${user} from group ${group}\n` : `Removing user \`${user}' from group \`${group}' ...\nDone.\n`);
};

// ── Who am I ──────────────────────────────────────────────────────────────

const sudo: Cmd = c => {
  const args = [...c.args];
  if (args[0] === '-l') return ok(`User analyst may run the following commands on ${stateOf(c).world.host}:\n    (ALL : ALL) ALL\n`);
  while (args[0]?.startsWith('-')) args.shift();
  if (!args.length) return fail(c, 'usage: sudo COMMAND');
  if (args[0] === 'su' || args[0] === '-i' || args[0] === 'bash' || args[0] === 'sh') return fail(c, 'this terminal runs one command at a time: put sudo in front of each command that needs root');
  const s = stateOf(c), vfs = c.sh.vfs;
  const was = vfs.root;
  vfs.root = true; s.root = true;
  try { return c.sh.command(args, c.stdin); } finally { vfs.root = was; s.root = was; }
};

const unavailable = (what: string): Cmd => c => fail(c, `${what} is not needed in this exercise: the evidence is in this host's files, processes and connections`, 127);

const HOST_MAN: Record<string, string> = {
  ps: 'ps [aux | -ef | -fp PID]\n  Running processes. ps alone: only your terminal. ps aux: every process with its user, CPU and memory. ps -ef: with the parent PID (PPID).\n  ps -fp 4120 or ps -fp 4120,4121: just those processes, in full.   ps aux | grep nginx',
  kill: 'kill [-9] PID...\n  Ends a process. -9 (SIGKILL) cannot be ignored; the default (SIGTERM) asks it to stop. Other users\' processes need sudo.\n  pkill NAME / killall NAME end processes by name; pkill -f matches the whole command line; pkill -u USER ends all of a user\'s.',
  ss: 'ss [-t] [-u] [-l] [-a] [-n] [-p]\n  Sockets. -t TCP, -u UDP, -l listening only, -a all, -n numbers instead of names, -p the process (needs sudo for others\').\n  ss -tuln: what this host listens on.   sudo ss -tnp: established connections and the programs behind them.',
  netstat: 'netstat [-t] [-u] [-l] [-a] [-n] [-p] [-r]\n  The older tool for the same: netstat -tulnp, netstat -antp. -r prints the routing table.',
  lsof: 'lsof [-p PID] [-u USER] [-c NAME] [-i [@HOST][:PORT]] [-t] [-n] [-P] [-a] [FILE]\n  List open files: for each process, its folder (cwd), its program file (txt) and its network connections. Needs sudo for other users\' processes.\n  sudo lsof -p 4120: everything process 4120 has open.   sudo lsof -i @203.0.113.9: connections to or from that address.\n  sudo lsof -i :443: connections on port 443.   -t prints only the PIDs: sudo kill $(sudo lsof -t -i @203.0.113.9).\n  Selections are joined with OR; add -a to need all of them. -n and -P keep addresses and ports as numbers.',
  ip: 'ip addr (ip a)   ip route (ip r)   ip -br a\n  This host\'s addresses and routes. ifconfig is the older tool for addresses.',
  chmod: 'chmod MODE FILE...   (-R for a folder and everything in it)\n  Numbers: read 4 + write 2 + execute 1, for owner, group and others: 640 = rw- r-- ---.\n  Letters: u g o a, then + - =, then r w x: chmod go-rwx file, chmod u+x script.sh, chmod o= file.',
  chown: 'chown OWNER[:GROUP] FILE...   chgrp GROUP FILE...\n  Change who owns a file (needs sudo). chown www-data:www-data /var/www/index.html',
  stat: "stat FILE    stat -c '%a %U %G' FILE\n  A file's mode, owner and size. %a mode as a number, %A as letters, %U owner, %G group, %n name.",
  md5sum: 'md5sum FILE...   sha256sum FILE...   sha256sum -c SHA256SUMS\n  A file\'s hash. Compare it with the hash the publisher lists: any change to the file changes the hash.\n  -c reads a list of published hashes and says OK or FAILED for each file. Prefer SHA-256: MD5 collisions can be forged.',
  systemctl: 'systemctl status|start|stop|restart|enable|disable NAME   systemctl list-units --type=service\n  Services. stop ends it now; disable stops it starting at boot; disable --now does both (needs sudo).\n  systemctl is-active NAME, systemctl is-enabled NAME.',
  crontab: 'crontab -l    crontab -r    sudo crontab -u USER -l\n  Scheduled jobs: minute hour day month weekday command. Also look in /etc/crontab and /etc/cron.d.',
  nmap: 'nmap [-sS|-sT|-sU] [-sV] [-p PORTS] [-Pn] [-sn] TARGET\n  Port scan. -sS SYN scan (needs sudo), -sT full connect, -sU UDP (needs sudo), -sV service versions,\n  -p 22,80 or -p 1-1024 or -p- (all), -sn just find hosts that are up. Only scan what you are authorized to scan.',
  iptables: 'iptables -L -n [--line-numbers]          list rules\n  iptables -A INPUT -s 203.0.113.9 -j DROP   append a rule (-I INPUT inserts at the top)\n  iptables -A INPUT -p tcp --dport 22 -s 10.0.8.0/24 -j ACCEPT\n  iptables -D INPUT 3   delete rule 3.   Rules are read top to bottom; the first match wins. Needs sudo.',
  usermod: 'usermod -L USER (lock)   usermod -U USER (unlock)   usermod -s /usr/sbin/nologin USER\n  Change an account (needs sudo). A locked account has ! before its hash in /etc/shadow.',
  passwd: 'passwd -l USER (lock)   passwd -u USER (unlock)   passwd -S USER (status: L locked, P password set)',
  userdel: 'userdel [-r] USER\n  Delete an account; -r also removes its home folder. Needs sudo.',
  gpasswd: 'gpasswd -d USER GROUP   (or deluser USER GROUP)\n  Take a user out of a group, such as sudo. Groups are listed in /etc/group.',
  last: 'last\n  Recent logins: user, terminal, where from, and when.',
  sudo: 'sudo COMMAND\n  Run one command as root. You (analyst) may run any command with sudo here. sudo -l lists what you may run.',
};

const help: Cmd = c => ok(`Commands on ${stateOf(c).world.host} (try "man <command>"):

  Files        pwd  ls -l  cd  cat  less  head  tail  wc  find  file  stat  md5sum  sha256sum
  Searching    grep  egrep  cut  awk  sed  sort  uniq  tr  column
  Permissions  chmod  chown  chgrp  sudo  id  whoami
  Processes    ps  kill  pkill  killall  lsof
  Services     systemctl  service  crontab
  Network      ip  ifconfig  ss  netstat  nmap  iptables
  Accounts     usermod  passwd  userdel  gpasswd  deluser  last
  Other        echo  history  clear  hostname  uname  date

  Pipes: cmd1 | cmd2     Save output: cmd > file     Root: sudo cmd
`);

const man: Cmd = c => {
  const n = c.args[0];
  const page = HOST_MAN[n] ?? (n === 'pkill' || n === 'killall' ? HOST_MAN['kill'] : n === 'chgrp' ? HOST_MAN['chown'] : n === 'sha256sum' ? HOST_MAN['md5sum'] : n === 'ifconfig' ? HOST_MAN['ip'] : n === 'service' ? HOST_MAN['systemctl'] : n === 'deluser' ? HOST_MAN['gpasswd'] : undefined);
  if (page) return ok(page + '\n');
  return (COMMANDS['man'])(c);
};

/** Each host keeps its state on its ShellHost, so two terminals never share one. */
type HostShellHost = ShellHost & { state: HostState };
const stateOf = (c: CmdCtx): HostState => (c.sh.host as HostShellHost).state;

function hostCommands(state: HostState): Record<string, Cmd> {
  const cmds: Record<string, Cmd> = {
    ps, kill, pkill, killall: pkill, ss, netstat, lsof, ip, ifconfig, chmod, chown, chgrp: chown, stat, md5sum: digest, sha256sum: digest, systemctl, service, crontab, nmap, iptables,
    usermod, passwd, userdel, gpasswd: leaveGroup, deluser: leaveGroup, sudo, help, man,
    last: () => ok(state.world.last ?? 'wtmp begins Thu Nov  5 08:00:00 2026\n'),
    whoami: () => ok(state.user() + '\n'),
    id: () => ok(state.root ? 'uid=0(root) gid=0(root) groups=0(root)\n' : 'uid=1000(analyst) gid=1000(analyst) groups=1000(analyst),4(adm),27(sudo)\n'),
    hostname: c => ok(c.args.includes('-I') ? `${state.world.ip ?? '10.0.2.10'}\n` : `${state.world.host}\n`),
    uname: c => ok(c.args.includes('-a') ? `Linux ${state.world.host} 6.8.0-45-generic #45-Ubuntu SMP x86_64 GNU/Linux\n` : 'Linux\n'),
    nano: unavailable('Editing'), vi: unavailable('Editing'), vim: unavailable('Editing'), edit: unavailable('Editing'), code: unavailable('Editing'),
    su: c => fail(c, 'put sudo in front of each command that needs root'),
  };
  for (const n of ['ping', 'traceroute', 'tracepath', 'dig', 'nslookup', 'host', 'tcpdump', 'whois', 'intel', 'arp', 'route', 'ssh', 'curl', 'wget', 'nc']) cmds[n] = unavailable(n);
  return cmds;
}

