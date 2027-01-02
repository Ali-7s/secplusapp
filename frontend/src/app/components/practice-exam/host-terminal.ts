import type { HostWorld } from '../../models/exam.model';
import { Host, buildHost, hostPrompt } from '../soc/engine/host-world';
import type { TermLine } from '../soc/terminal.component';
import { MAX_RUNS, MAX_RUN_LENGTH } from '../../utils/exam-engine';

/** A PBQ terminal: its host, and the screen the saved commands left on it. */
export interface HostSession {
  host: Host;
  saved: { lines: TermLine[]; history: string[]; cwd: string };
}

/**
 * Builds a host and runs the commands saved with the answer again, so after a refresh the terminal shows what it
 * showed and the host is in the state those commands left it in (a process killed stays killed).
 */
export function hostSession(world: HostWorld, runs: readonly string[] = []): HostSession {
  const host = buildHost(world);
  const lines: TermLine[] = [];
  for (const cmd of runs) {
    lines.push({ k: 'in', t: hostPrompt(host) + cmd });
    const r = host.shell.run(cmd);
    if (r.clear) lines.length = 0;
    const body = r.display.endsWith('\n') ? r.display.slice(0, -1) : r.display;
    if (body) lines.push({ k: r.code === 0 || r.out ? 'out' : 'err', t: body });
  }
  host.shell.history = [...runs];
  return { host, saved: { lines, history: [...runs], cwd: host.shell.cwd } };
}

/** The saved commands with one more, trimmed to what an attempt keeps. */
export const withRun = (runs: readonly string[], line: string) => [...runs, line.slice(0, MAX_RUN_LENGTH)].slice(-MAX_RUNS);

export const WELCOME = 'You are analyst, with sudo. Type help for the commands, man <command> for the options.';
