/**
 * Practice exam content (public/data/practice-exam.json).
 *
 * Every choice carries its own "why", so the review can explain the option the learner picked as well as the
 * right one. Option order is shuffled at run time, so explanations never refer to letters.
 */
export type ExamDomain = 1 | 2 | 3 | 4 | 5;

export interface ExamOption {
  text: string;
  correct?: boolean;
  why: string;
}

/** The attack type every log PBQ offers, always shown last: the right answer when every line is normal. */
export const NO_ATTACK = 'No attack detected';

/** A device or address range in a network diagram. */
export interface NetHost {
  name: string;
  ip?: string;
  /** What it is or listens on, listed under the diagram ("SQL Server (TCP 1433)"). */
  role?: string;
  icon?: 'server' | 'pc' | 'device' | 'wifi' | 'printer' | 'phone' | 'camera' | 'threat';
}

/** A network segment behind the firewall, drawn as a shaded box holding its hosts. */
export interface NetZone {
  name: string;
  subnet?: string;
  role?: string;
  hosts: NetHost[];
}

/** A firewall PBQ's network: the firewall in the middle, the outside world as a cloud, and the zones around it. */
export interface NetDiagram {
  firewall: string;
  /** The untrusted side, drawn as a cloud ("Internet", "Site-to-site VPN"), with the outside parties named in the task. */
  outside?: { label: string; note?: string; hosts?: NetHost[] };
  zones: NetZone[];
  /** Facts that belong to no one box, listed under the diagram. */
  notes?: string[];
}

/**
 * A table in an exhibit. Without `columns` it is a list of settings, with the first cell of each row as the label.
 * A row with a single cell spans the table (an "... 250 more" line). `mono` lists the columns holding addresses,
 * ports and other values to set in code type.
 */
export interface ExhibitTable {
  title?: string;
  columns?: string[];
  rows: string[][];
  mono?: number[];
  /** A line under the table, such as the implicit deny at the end of a rule list. */
  note?: string;
}

/**
 * Text kept as text, styled as what it is: `log` lines with their timestamps, a `terminal` session, a `file`
 * (config or code), a `message` (email or HTTP headers and body) or a `document` excerpt.
 */
export interface ExhibitText {
  style: 'log' | 'terminal' | 'file' | 'message' | 'document';
  title?: string;
  text: string;
}

export type ExhibitBlock = ({ kind: 'table' } & ExhibitTable) | ({ kind: 'text' } & ExhibitText);

export type TopoIcon = 'cloud' | 'firewall' | 'router' | 'switch' | 'sensor' | 'server' | 'pc' | 'laptop' | 'wifi' | 'threat';

/** A network in a line from the internet inward, with networks hanging off some of the devices. */
export interface Topology {
  chain: TopoNode[];
}

export interface TopoNode {
  name: string;
  icon: TopoIcon;
  note?: string;
  branches?: TopoBranch[];
}

export interface TopoBranch {
  name: string;
  subnet?: string;
  note?: string;
  hosts?: { name: string; ip?: string; icon?: TopoIcon }[];
}

interface ExamQuestionBase {
  id: string;
  domain: ExamDomain;
  /** SY0-701 objective, such as "4.5". */
  objective: string;
  scenario?: string;
  stem: string;
  /** Monospace block shown above the answer area: logs, configs, command output, a network map. */
  exhibit?: string;
  /** A network drawn as a diagram, shown instead of the exhibit (firewall PBQs). The exhibit stays as a text fallback. */
  diagram?: NetDiagram;
  /** Any other network drawing, shown instead of the exhibit. The exhibit stays as a text fallback. */
  topology?: Topology;
  /** The exhibit as it would appear on screen: tables, logs, terminals, files, messages. Shown instead of the text. */
  blocks?: ExhibitBlock[];
  /** The one-line lesson, shown after the per-option reasons. */
  takeaway: string;
  /** Slug of the lesson that teaches the background. Questions tagged with a Networking Basics lesson make up the networking drill. */
  lesson?: string;
  /** The lesson whose exam-level practice shows this PBQ, when it is not `lesson`: the question needs words a later lesson teaches. */
  practice?: string;
  /**
   * The lesson part that teaches what the question tests, as "slug#Part title". Missed questions link there, and the
   * Exam Review module is built from these parts. Every bank question has one (teach.spec.ts); generated drill
   * questions are linked by family in teach.ts instead.
   */
  teach?: string;
}

export interface ChoiceQuestion extends ExamQuestionBase {
  kind: 'single' | 'multi';
  options: ExamOption[];
}

export interface FirewallRow {
  answer: Record<string, string>;
  why: string;
}

/** PBQ: fill in a rule table. Rules are evaluated top to bottom; row N implements requirement N. */
export interface FirewallQuestion extends ExamQuestionBase {
  kind: 'firewall';
  requirements: string[];
  columns: string[];
  /** Each column's list. The Port list is not shown, since ports are typed (see isTypedColumn). */
  choices: Record<string, string[]>;
  rows: FirewallRow[];
}

export interface MatchPrompt {
  label: string;
  /** Optional section heading shown above this prompt and the ones after it. */
  group?: string;
  /** Choices for this prompt only; otherwise the question's shared choices are used. */
  choices?: string[];
  answer: string;
  why: string;
}

/** PBQ: pick a value for each prompt (matching, placement, configuration forms, log classification). */
export interface MatchQuestion extends ExamQuestionBase {
  kind: 'match';
  choices?: string[];
  /** Prompts are log lines or requests: shown in monospace on their own line, with the choice underneath. */
  codeLabels?: boolean;
  prompts: MatchPrompt[];
}

export interface OrderItem {
  text: string;
  why: string;
}

/** PBQ: put the items in order. `items` is stored in the correct order and scrambled at run time. */
export interface OrderQuestion extends ExamQuestionBase {
  kind: 'order';
  items: OrderItem[];
}

export interface LogEntry {
  text: string;
  /** A line that shows the attack. The rest is the normal traffic around it. */
  malicious?: boolean;
  why: string;
}

/** PBQ: select the log lines that show malicious activity, then name the attack they show. */
export interface LogQuestion extends ExamQuestionBase {
  kind: 'logs';
  /** Where the lines come from, shown above them ("Web server access log"). */
  source: string;
  /** A line the log starts with that names its columns (a W3C #Fields line): shown above the entries, not one of them. */
  header?: string;
  lines: LogEntry[];
  /** The attack types offered; exactly one is correct. */
  attacks: ExamOption[];
}

/** A file on a PBQ host: its text, and optionally its mode ("640"), owner and group (root by default). */
export interface HostFile {
  text: string;
  mode?: string;
  owner?: string;
  group?: string;
}

export interface HostProc {
  pid: number;
  ppid?: number;
  user: string;
  /** The command line, as ps shows it. */
  cmd: string;
  cpu?: number;
  mem?: number;
  /** Start time, HH:MM. */
  start?: string;
  /** The program file it runs (lsof's txt), when the command line does not start with it. */
  exe?: string;
  /** The folder it runs in (lsof's cwd); / when not given. */
  cwd?: string;
}

/** A socket, as ss and netstat show it. Addresses are "ip:port", with * for any port. */
export interface HostSock {
  proto: 'tcp' | 'udp';
  state: 'LISTEN' | 'ESTAB' | 'UNCONN' | 'TIME-WAIT' | 'SYN-SENT' | 'CLOSE-WAIT';
  local: string;
  peer: string;
  proc?: string;
  pid?: number;
}

export interface HostService {
  /** Unit name without .service. */
  name: string;
  desc: string;
  active: boolean;
  enabled: boolean;
  /** The process that runs it, so stopping the service ends the process and its sockets. */
  pid?: number;
}

export interface ScanPort {
  port: number;
  proto?: 'tcp' | 'udp';
  state: 'open' | 'closed' | 'filtered';
  service: string;
  /** Shown with -sV. */
  version?: string;
}

/**
 * A Linux machine in a terminal PBQ, as data. The learner is "analyst" with sudo; files in ~ are theirs, the rest
 * belong to root unless a file says otherwise. The terminal's commands read and change this machine only.
 */
export interface HostWorld {
  /** The name in the prompt (analyst@web01). */
  host: string;
  ip?: string;
  /** Folder the terminal starts in (default ~). */
  cwd?: string;
  /** Path to text or HostFile. ~ means /home/analyst. */
  files: Record<string, string | HostFile>;
  procs?: HostProc[];
  socks?: HostSock[];
  services?: HostService[];
  /** The analyst's crontab (crontab -l). Root's scheduled jobs belong in /etc/crontab or /etc/cron.d. */
  crontab?: string;
  /** What nmap finds, by target address. */
  scan?: Record<string, ScanPort[]>;
  /** iptables rules already in place, as the words after "iptables" (-A INPUT -p tcp --dport 22 -j ACCEPT). */
  rules?: string[];
  /** Output of last (recent logins). */
  last?: string;
}

/**
 * One task of a Linux command PBQ. With `options` it is picked from a list; otherwise the learner types a command,
 * which is run on a fresh copy of the host and marked against the model answer's output (or, for a command that
 * changes something, against the machine it leaves behind).
 */
export interface CliTask {
  prompt: string;
  /** The model command for a typed task, or the right option of a picked one. */
  answer: string;
  options?: string[];
  /** Typed tasks: marked by what the command prints (default), or by what it changes on the host. */
  check?: 'output' | 'state';
  /**
   * How printed output is compared: the same lines in order (default), in any order, the first number, or the first
   * word of each line (a hash or a count, whatever file name follows it).
   */
  compare?: 'exact' | 'set' | 'number' | 'first';
  /** Other commands whose output also counts (netstat for ss, say). */
  alt?: string[];
  /** Commands a typed answer must use (default: the model's first command), so echoing the result does not count. */
  uses?: string[];
  /** Commands already run on the host before this task is marked (the kill, for a task that checks it worked). */
  before?: string[];
  why: string;
}

/** PBQ: a terminal on a Linux host and a list of tasks, each answered by typing a command or picking one. */
export interface CliQuestion extends ExamQuestionBase {
  kind: 'cli';
  world: HostWorld;
  tasks: CliTask[];
}

/** A machine in an investigation PBQ. Clicking it opens its panels; a host with a shell can open a terminal. */
export interface InvHost {
  id: string;
  name: string;
  ip: string;
  /** The zone it is drawn in (one of the question's zones). */
  zone: string;
  icon?: TopoIcon;
  role?: string;
  /** What the host shows when opened: its logs, heuristic findings, installed software and file versions. */
  panels: ExhibitBlock[];
  shell?: HostWorld;
  /** Its class, when the question asks to classify the hosts. */
  answer?: string;
  why?: string;
}

/**
 * PBQ: a network to investigate. Click hosts to read their logs and details, open up to two terminals, then pick
 * the malicious traffic flows, classify the hosts, or both.
 */
export interface InvestigateQuestion extends ExamQuestionBase {
  kind: 'investigate';
  /** Drawn in this order, outside first. */
  zones: { name: string; subnet?: string }[];
  hosts: InvHost[];
  /** The classes offered for every host with an answer ("Clean", "Infected", "Source of infection"). */
  classes?: string[];
  /** Flows to judge: select the malicious ones. */
  flows?: { source: string; lines: LogEntry[] };
}

export type ExamQuestion = ChoiceQuestion | FirewallQuestion | MatchQuestion | OrderQuestion | LogQuestion | CliQuestion | InvestigateQuestion;

export const DOMAIN_NAMES: Record<ExamDomain, string> = {
  1: 'General Security Concepts',
  2: 'Threats, Vulnerabilities and Mitigations',
  3: 'Security Architecture',
  4: 'Security Operations',
  5: 'Security Program Management and Oversight',
};

export function isPbq(q: ExamQuestion): boolean {
  return q.kind === 'firewall' || q.kind === 'match' || q.kind === 'order' || q.kind === 'logs' || q.kind === 'cli' || q.kind === 'investigate';
}

/** Short names for the SY0-701 exam objectives, for progress and weak-spot lists. */
export const OBJECTIVE_NAMES: Record<string, string> = {
  '1.1': 'Security controls',
  '1.2': 'Fundamental security concepts',
  '1.3': 'Change management',
  '1.4': 'Cryptographic solutions',
  '2.1': 'Threat actors and motivations',
  '2.2': 'Threat vectors and attack surfaces',
  '2.3': 'Types of vulnerabilities',
  '2.4': 'Indicators of malicious activity',
  '2.5': 'Mitigation techniques',
  '3.1': 'Architecture models',
  '3.2': 'Securing enterprise infrastructure',
  '3.3': 'Protecting data',
  '3.4': 'Resilience and recovery',
  '4.1': 'Securing computing resources',
  '4.2': 'Asset management',
  '4.3': 'Vulnerability management',
  '4.4': 'Alerting and monitoring',
  '4.5': 'Enterprise security capabilities',
  '4.6': 'Identity and access management',
  '4.7': 'Automation and orchestration',
  '4.8': 'Incident response',
  '4.9': 'Data sources for investigations',
  '5.1': 'Security governance',
  '5.2': 'Risk management',
  '5.3': 'Third-party risk',
  '5.4': 'Security compliance',
  '5.5': 'Audits and assessments',
  '5.6': 'Security awareness',
};
