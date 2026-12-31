/**
 * Generated log analysis PBQs: an endless supply, one attack pattern ("fact") at a time. Each fact builds a log of
 * normal traffic with the attack's lines mixed in, every value (names, addresses, times, counts, which normal lines
 * appear) drawn from a seed, so the same seed always rebuilds the same question.
 *
 * The facts come in look-alike groups (spraying and brute force, scan and SYN flood, beaconing and exfiltration,
 * tunneling and DGA, ARP poisoning, MAC flooding and rogue DHCP), and each one offers its look-alikes as the wrong
 * attack types, so telling them apart is what gets practised. Addresses are RFC 5737 or private, names are .example,
 * and ports are ones the Ports trainer teaches. Only SQL injection's own lines carry attack text: the textbook
 * indicators the exam expects you to spot (a stray quote, OR 1=1, UNION SELECT), as the exam bank's SQL injection
 * PBQ shows them.
 *
 * Four more facts are clean logs that look like one of those attacks (an approved scan, a forgotten password, the
 * nightly backup, update checks on a timer): no line is malicious and No attack detected is right. Every log offers
 * No attack detected, so its presence gives nothing away.
 *
 * Every log offers every attack type in SIGNS, in alphabetical order, with No attack detected last, so the list never
 * hints at which family a log belongs to. A wrong pick's why comes from the log's own look-alikes, or from `close` when
 * the pick is true as far as it goes (a SYN flood from many addresses is a denial of service), or else says how that
 * attack would have shown.
 */

import { ExamOption, LogEntry, LogQuestion, NO_ATTACK } from '../../../models/exam.model';
import { Day, Rand, USERS, clientPort, clock, isoTime, outsideIp, randomDay, syslogTime } from './gen-util';

interface Line { at: number; text: string; bad?: boolean; why: string }

interface Built {
  source: string;
  scenario: string;
  /** What the log is, for the stem ("jump server authentication log"). */
  what: string;
  lines: Line[];
}

export interface LogFact {
  id: string;
  /** The pattern's name ("Password spraying"). A clean log's answer is NO_ATTACK. */
  label: string;
  answer: { text: string; why: string };
  /** Look-alike attack types, each with why it does not fit here. */
  others: { text: string; why: string }[];
  /**
   * Attack types that are true as far as they go on this log, an umbrella or an outcome of the answer (DNS tunneling
   * does carry data out), each with why the answer is the more specific one.
   */
  close?: Record<string, string>;
  takeaway: string;
  build(r: Rand): Built;
}

// ── Shared pieces ────────────────────────────────────────────────────────────

const NIGHT = (r: Rand) => r.int(1, 4) * 3600 + r.int(0, 3599);
const WORKDAY = (r: Rand) => r.int(9, 15) * 3600 + r.int(0, 3599);
const mac = (r: Rand) => Array.from({ length: 6 }, (_, i) => (i === 0 ? r.pick([0x00, 0x3c, 0x58, 0x7a, 0xa4]) : r.int(0, 255)).toString(16).padStart(2, '0')).join(':');
/** An outside address that is never in the web server's own range (198.51.100.0/24 here). */
const farIp = (r: Rand) => `${r.pick(['192.0.2', '203.0.113'])}.${r.int(2, 254)}`;
const ordinal = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'];

/** Different made-up accounts, never the same twice in one log. */
function people(r: Rand, n: number): string[] { return r.some(USERS, n); }

/** A Windows Security log line. */
const win = (d: Day) => (s: number, body: string) => `${isoTime(d, s)} ${body}`;

const PORT_NAMES: Record<number, string> = {
  21: 'FTP', 22: 'SSH', 23: 'Telnet', 25: 'SMTP', 110: 'POP3', 135: 'RPC', 139: 'NetBIOS', 143: 'IMAP', 445: 'SMB',
  1433: 'SQL Server', 3306: 'MySQL', 3389: 'RDP', 5900: 'VNC', 8080: 'HTTP alternate',
};

// ── Password attacks ─────────────────────────────────────────────────────────

const SPRAY: LogFact = {
  id: 'spray',
  label: 'Password spraying',
  answer: { text: 'Password spraying', why: 'One source tries one password against many different accounts, staying under each account\'s lockout limit.' },
  others: [
    { text: 'Brute force', why: 'Brute force throws many passwords at one account; here every account gets a single try.' },
    { text: 'Credential replay', why: 'Replay reuses a captured hash or token, so it shows a success with no run of failed guesses first.' },
    { text: 'Privilege escalation', why: 'Escalation raises rights after someone is already signed in; these lines are sign-in attempts.' },
    { text: 'On-path attack', why: 'An on-path attacker relays traffic between two parties; it does not leave failed sign-ins from one source.' },
  ],
  takeaway: 'One source trying one password across many accounts, under the lockout, is password spraying; many passwords against one account is brute force.',
  build(r) {
    const d = randomDay(r);
    const host = r.pick(['jump01', 'bastion02', 'sftp01', 'gw-ssh1']);
    const line = (s: number, body: string, daemon = 'sshd') => `${syslogTime(d, s)} ${host} ${daemon}[${r.int(2000, 9999)}]: ${body}`;
    const attacker = outsideIp(r);
    const start = NIGHT(r) + 1800;
    const [ok, typo] = people(r, 2);
    const targets = r.some(['admin', 'backup', 'svc-deploy', 'test', ...USERS.filter(u => u !== ok && u !== typo)], r.int(3, 4));
    const lines: Line[] = [];
    let t = start;
    targets.forEach((acct, i) => {
      t += i ? r.int(8, 40) : 0;
      lines.push({
        at: t, bad: true, text: line(t, `Failed password for ${acct} from ${attacker} port ${clientPort(r)} ssh2`),
        why: i === 0
          ? `An internet address fails a password sign-in as ${acct}, the first of several different accounts it tries in a row.`
          : `Seconds later the same address tries a different account, ${acct}: one guess per account never trips the lockout.`,
      });
    });
    if (r.chance(0.6)) {
      const victim = r.pick(USERS.filter(u => !targets.includes(u) && u !== ok && u !== typo));
      t += r.int(10, 40);
      lines.push({
        at: t, bad: true, text: line(t, `Accepted password for ${victim} from ${attacker} port ${clientPort(r)} ssh2`),
        why: `The same outside address now gets in as ${victim}: the sprayed password matched an account with a weak one.`,
      });
    }
    const inside = () => `10.10.5.${r.int(10, 60)}`;
    const okAt = start - r.int(900, 3000), okFrom = inside();
    lines.push({ at: okAt, text: line(okAt, `Accepted publickey for ${ok} from ${okFrom} port ${clientPort(r)} ssh2`), why: 'A key-based sign-in from the internal on-call network, the normal way the team connects.' });
    if (r.chance(0.6)) {
      const offAt = okAt + r.int(300, 800);
      lines.push({ at: offAt, text: line(offAt, `Disconnected from user ${ok} ${okFrom} port ${clientPort(r)}`), why: 'The on-call engineer\'s SSH session from inside the network ending normally after their work.' });
    }
    const typoAt = t + r.int(600, 2400), typoFrom = inside();
    lines.push({ at: typoAt, text: line(typoAt, `Failed password for ${typo} from ${typoFrom} port ${clientPort(r)} ssh2`), why: 'One wrong password from an internal address, the kind of typo everyone makes now and then.' });
    const retryAt = typoAt + r.int(8, 20);
    lines.push({ at: retryAt, text: line(retryAt, `Accepted password for ${typo} from ${typoFrom} port ${clientPort(r)} ssh2`), why: 'The same person signs in seconds later from the same internal address: they retyped the password.' });
    const cronAt = Math.floor(start / 3600) * 3600 + 1;
    lines.push({ at: cronAt, text: line(cronAt, 'pam_unix(cron:session): session opened for user root by (uid=0)', 'CRON'), why: 'A scheduled job starting as root through cron, routine housekeeping that runs at the same time every night.' });
    return {
      source: `/var/log/auth.log (${host})`, what: 'SSH server authentication log', lines,
      scenario: `${host} accepts SSH from the internet for the on-call team. Accounts lock after five failed sign-ins in ten minutes.`,
    };
  },
};

const BRUTE: LogFact = {
  id: 'brute',
  label: 'Brute force',
  answer: { text: 'Brute force', why: 'Rapid guess after guess against one account from one source is brute force: a tool working through a password list.' },
  others: [
    { text: 'Password spraying', why: 'Spraying spreads one password across many accounts; here a single account takes every guess.' },
    { text: 'Credential replay', why: 'Replay reuses a captured hash or token and succeeds first time, with no run of wrong passwords.' },
    { text: 'Privilege escalation', why: 'Escalation raises rights after a sign-in; these lines are the attempts to sign in at all.' },
    { text: 'On-path attack', why: 'An on-path attacker sits between client and server; it does not hammer one account with guesses.' },
  ],
  takeaway: 'Rapid failures on one account from one source, ending in a lockout or a success, is brute force; one try each across many accounts is spraying.',
  build(r) {
    const d = randomDay(r);
    const host = r.pick(['DC01', 'DC02', 'RDS01']);
    const line = win(d);
    const acct = r.pick(['administrator', 'admin', ...USERS]);
    const [a, c] = r.some(USERS.filter(u => u !== acct), 2);
    const attacker = outsideIp(r);
    const start = NIGHT(r) + 600;
    const lines: Line[] = [];
    const n = r.int(3, 4);
    let t = start;
    for (let i = 0; i < n; i++) {
      const step = i ? r.int(1, 2) : 0;
      t += step;
      lines.push({
        at: t, bad: true, text: line(t, `4625 Logon failure. Account=${acct} Source=${attacker} LogonType=10 Reason=BadPassword`),
        why: i === 0
          ? `A failed Remote Desktop sign-in to ${acct} from an internet address in the middle of the night.`
          : `Another wrong password for ${acct} from the same address ${step === 1 ? 'one second' : 'two seconds'} later: no person types that fast.`,
      });
    }
    t += r.int(3, 8);
    if (r.chance(0.5)) {
      lines.push({ at: t, bad: true, text: line(t, `4740 Account locked out. Account=${acct} Caller=${host}`), why: 'The lockout is the result of the guessing; an account lockout is itself an indicator worth investigating.' });
    } else {
      lines.push({ at: t, bad: true, text: line(t, `4624 Logon success. Account=${acct} Source=${attacker} LogonType=10`), why: `The same internet address finally signs in as ${acct}: one of the guessed passwords was right.` });
    }
    const desk = `10.1.4.${r.int(10, 90)}`;
    const aAt = start - r.int(600, 3000);
    lines.push({ at: aAt, text: line(aAt, `4624 Logon success. Account=${a} Source=10.1.4.${r.int(100, 200)} LogonType=3`), why: 'A network logon from an internal workstation, such as a mapped drive reconnecting: background activity.' });
    if (r.chance(0.5)) {
      const offAt = aAt + r.int(600, 1500);
      lines.push({ at: offAt, text: line(offAt, `4634 Logoff. Account=${a} LogonType=3`), why: 'That internal network session ending normally a while later, nothing unusual about it.' });
    }
    const svcAt = Math.min(86000, start + r.int(3600, 7200));
    lines.push({ at: svcAt, text: line(svcAt, '4624 Logon success. Account=svc-backup Source=10.1.9.5 LogonType=5'), why: 'A service logon by the backup service account from the backup server at its scheduled time.' });
    const morning = 8 * 3600 + r.int(0, 3000);
    lines.push({ at: morning, text: line(morning, `4625 Logon failure. Account=${c} Source=${desk} LogonType=2 Reason=BadPassword`), why: 'One failure at a desk at the start of the working day, the kind of typo everyone makes.' });
    lines.push({ at: morning + 14, text: line(morning + 14, `4624 Logon success. Account=${c} Source=${desk} LogonType=2`), why: 'The same user signs in at the same desk seconds later: they simply retyped the password.' });
    return {
      source: `Windows Security log (${host})`, what: 'Windows Security log', lines,
      scenario: `Remote Desktop on ${host} was left reachable from the internet after a firewall change last week.`,
    };
  },
};

// ── Scans and floods ─────────────────────────────────────────────────────────

const SCAN: LogFact = {
  id: 'portscan',
  label: 'Port scan',
  answer: { text: 'Port scan (reconnaissance)', why: 'One source probing port after port within seconds is mapping which services answer: a port scan.' },
  others: [
    { text: 'SYN flood (denial of service)', why: 'A SYN flood sends masses of handshakes to one open port from many sources, not one to each closed port.' },
    { text: 'DNS amplification', why: 'Amplification bounces large DNS replies off open resolvers at a victim; these are TCP probes to many ports.' },
    { text: 'Brute force', why: 'Brute force repeats sign-in attempts against one service; this source never stays on any one port.' },
    { text: 'On-path attack', why: 'An on-path attacker relays traffic between two parties; it does not knock on closed ports one by one.' },
  ],
  takeaway: 'One source touching many ports in seconds is a port scan; many sources hammering one port is a flood.',
  build(r) {
    const d = randomDay(r);
    const line = (s: number, body: string) => `${isoTime(d, s)} ${body}`;
    const web = `198.51.100.${r.int(10, 60)}`;
    const attacker = `${r.pick(['192.0.2', '203.0.113'])}.${r.int(2, 254)}`;
    const ports = r.some([21, 22, 23, 25, 110, 135, 139, 143, 445, 1433, 3306, 3389, 5900, 8080], r.int(4, 5)).sort((x, y) => x - y);
    const start = r.int(1, 22) * 3600 + r.int(0, 3500);
    const sport = clientPort(r);
    const lines: Line[] = ports.map((p, i) => {
      const at = start + Math.floor(i / 3);
      return {
        at, bad: true, text: line(at, `DENY TCP src=${attacker}:${sport} dst=${web}:${p} flags=SYN`),
        why: i === 0
          ? `An internet address tries TCP ${p} (${PORT_NAMES[p]}) on the web server, a port that is closed to the internet.`
          : `The same source and source port tries TCP ${p} (${PORT_NAMES[p]}) moments later: a tool stepping through ports.`,
      };
    });
    const visitors = r.int(2, 3);
    for (let i = 0; i < visitors; i++) {
      const at = start + r.int(-1800, 1800);
      lines.push({ at, text: line(at, `ALLOW TCP src=${farIp(r)}:${clientPort(r)} dst=${web}:443 flags=SYN`), why: 'A visitor opening a connection to the public web server on HTTPS, the one service allowed in.' });
    }
    const dnsAt = start + r.int(-900, 900);
    lines.push({ at: dnsAt, text: line(dnsAt, `ALLOW UDP src=10.0.1.5:${clientPort(r)} dst=${farIp(r)}:53`), why: 'The internal DNS resolver looking a name up on the internet, allowed outbound as usual.' });
    if (r.chance(0.6)) {
      const proxyAt = start + r.int(-1200, 1200);
      lines.push({ at: proxyAt, text: line(proxyAt, `ALLOW TCP src=10.0.2.20:${clientPort(r)} dst=${farIp(r)}:443 flags=SYN`), why: 'The web proxy fetching a page for a member of staff: ordinary outbound HTTPS.' });
    }
    return {
      source: 'Perimeter firewall log (FW-EDGE)', what: 'perimeter firewall log', lines,
      scenario: `Only HTTPS to the public web server ${web} is allowed in from the internet; everything else inbound is denied and logged.`,
    };
  },
};

const FLOOD: LogFact = {
  id: 'synflood',
  close: {
    'Distributed denial of service': 'It is a denial of service from many addresses, but the log shows the specific technique, half-open SYN handshakes, so SYN flood is the better answer.',
  },
  label: 'SYN flood',
  answer: { text: 'SYN flood (denial of service)', why: 'Masses of half-open handshakes from many addresses fill the server\'s connection table so real visitors cannot connect.' },
  others: [
    { text: 'Port scan (reconnaissance)', why: 'A scan touches many ports from one source; these all hit one port from many sources.' },
    { text: 'DNS amplification', why: 'Amplification floods a victim with large UDP DNS replies; these are TCP handshakes that never finish.' },
    { text: 'Brute force', why: 'Brute force needs finished connections to try passwords; these handshakes never complete at all.' },
    { text: 'On-path attack', why: 'An on-path attacker relays real sessions; it does not leave piles of half-open connections behind.' },
  ],
  takeaway: 'Many sources leaving half-open handshakes on one port is a SYN flood; one source touching many ports is a scan.',
  build(r) {
    const d = randomDay(r);
    const line = (s: number, body: string) => `${isoTime(d, s)} ${body}`;
    const web = `198.51.100.${r.int(10, 60)}`;
    const start = WORKDAY(r);
    const n = r.int(4, 5);
    const whys = [
      'A handshake to the web shop that never finished: the SYN arrived, the reply went out, and no ACK came back.',
      'Another half-open handshake in the same second from a different address, again with nothing sent.',
      'A third source, the same port and the same empty half-open state: the sources are working together.',
      'Still more half-open entries from yet more addresses: together they fill the server\'s connection table.',
      'And another, all within a second or two: real visitors finish their handshakes and send data.',
    ];
    const lines: Line[] = Array.from({ length: n }, (_, i) => {
      const at = start + Math.floor(i / 3);
      return { at, bad: true, text: line(at, `TIMEOUT TCP src=${farIp(r)}:${r.int(1024, 65000)} dst=${web}:443 state=SYN_RECV bytes=0`), why: whys[i] };
    });
    const visitors = r.int(2, 3);
    for (let i = 0; i < visitors; i++) {
      const at = start - r.int(60, 1800);
      lines.push({ at, text: line(at, `CLOSE TCP src=${farIp(r)}:${clientPort(r)} dst=${web}:443 bytes=${r.int(9000, 240000)} duration=${r.int(4, 120)}s`), why: 'A visitor\'s HTTPS session that completed and closed normally after moving real data both ways.' });
    }
    const outAt = start + r.int(-1200, 600);
    lines.push({ at: outAt, text: line(outAt, `CLOSE TCP src=10.0.5.${r.int(10, 90)}:${clientPort(r)} dst=${farIp(r)}:443 bytes=${r.int(20000, 900000)} duration=${r.int(10, 300)}s`), why: 'A member of staff\'s outbound HTTPS session closing normally after a download.' });
    const hhmm = clock(start).slice(0, 5);
    return {
      source: 'Edge firewall session log (FW-EDGE)', what: 'edge firewall session log', lines,
      scenario: `Customers say the web shop at ${web} stopped loading at about ${hhmm}. The web server's CPU and disks look quiet.`,
    };
  },
};

// ── Traffic leaving the network ──────────────────────────────────────────────

const proxy = (d: Day) => (s: number, host: string, req: string, status: number, sent: string, recv: string) =>
  `${isoTime(d, s)} ${host} ${req} ${status} sent=${sent} recv=${recv}`;

const BEACON: LogFact = {
  id: 'beacon',
  label: 'Beaconing',
  answer: { text: 'Malware beaconing to a command-and-control server', why: 'Small requests to the same odd host at an exact, steady interval are an implant checking in for orders.' },
  others: [
    { text: 'Data exfiltration', why: 'Exfiltration moves large amounts of data out; these requests are tiny and so are the replies.' },
    { text: 'Watering hole attack', why: 'A watering hole infects a site the victims visit; it does not make one host call out on a timer.' },
    { text: 'Distributed denial of service', why: 'A DDoS floods a target from many sources; this is one host sending one small request at a time.' },
    { text: 'Credential harvesting', why: 'Harvesting collects typed passwords on a fake sign-in page; no sign-in form is involved here.' },
  ],
  takeaway: 'Small, identical requests to one odd domain on an exact timer are beaconing; huge uploads at odd hours are exfiltration.',
  build(r) {
    const d = randomDay(r);
    const line = proxy(d);
    const host = `10.0.15.${r.int(20, 99)}`;
    const others = [`10.0.15.${r.int(100, 140)}`, `10.0.15.${r.int(141, 180)}`, `10.0.15.${r.int(181, 220)}`];
    const domain = r.pick(['telemetry.updates-cdn.example', 'sync.cloud-metrics.example', 'status.edge-check.example.net', 'api.statsync.example.org']);
    const id = Array.from({ length: 4 }, () => r.pick([...'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'])).join('');
    const every = r.pick([60, 120, 300]);
    const gap = { 60: 'one minute', 120: 'two minutes', 300: 'five minutes' }[every];
    const start = WORKDAY(r);
    const n = r.int(4, 5);
    const lines: Line[] = Array.from({ length: n }, (_, i) => {
      const at = start + i * every;
      return {
        at, bad: true, text: line(at, host, `GET https://${domain}/check?id=${id}`, 200, '0.3KB', '0.2KB'),
        why: i === 0
          ? 'The flagged workstation asks an unfamiliar domain for instructions, sending a fixed identifier and getting a tiny reply.'
          : i === n - 1
            ? 'Again exactly on time and identical in every way: the implant checking in for its next command.'
            : `Exactly ${gap} later, the same request with the same identifier and the same tiny reply: a machine on a timer.`,
      };
    });
    const span = n * every;
    const normal: Line[] = [];
    const at = () => start + r.int(5, span);
    let s = at();
    normal.push({ at: s, text: line(s, others[0], 'GET https://www.example.com/news/', 200, '0.6KB', `${r.int(60, 140)}KB`), why: 'A colleague reading a news site: a large page at an irregular time, as real browsing produces.' });
    s = at();
    normal.push({ at: s, text: line(s, others[1], 'GET https://intranet.fernco.example/timesheets', 200, '1.1KB', `${r.int(20, 60)}KB`), why: 'Someone opening the company\'s own intranet during working hours, normal business use.' });
    s = at();
    normal.push({ at: s, text: line(s, others[2], 'POST https://mail.fernco.example/send', 200, `${r.int(12, 60)}KB`, '1KB'), why: 'A user sending an email through the company webmail, ordinary outbound traffic sized like a message.' });
    s = at();
    normal.push({ at: s, text: line(s, others[0], 'GET https://docs.example.org/guide.pdf', 200, '0.5KB', `${(r.int(12, 48) / 10).toFixed(1)}MB`), why: 'A one-off download of a vendor\'s PDF guide: large, and never repeated on a schedule.' });
    lines.push(...r.some(normal, r.int(3, 4)));
    return {
      source: 'Web proxy log (PROXY01)', what: 'web proxy log', lines,
      scenario: `An endpoint alert flagged an unsigned program that started on ${host} after a user opened an invoice attachment.`,
    };
  },
};

const EXFIL: LogFact = {
  id: 'exfil',
  label: 'Data exfiltration',
  answer: { text: 'Data exfiltration', why: 'Gigabytes sent in parts at night to an unknown file-drop site are company data being carried out.' },
  others: [
    { text: 'Malware beaconing to a command-and-control server', why: 'Beacons are small check-ins on a steady timer; these are huge uploads.' },
    { text: 'Distributed denial of service', why: 'A DDoS floods a target from many sources; this is one host sending its own data out.' },
    { text: 'Watering hole attack', why: 'A watering hole infects a site the victims visit; nothing here is a visit to a compromised site.' },
    { text: 'Credential harvesting', why: 'Harvesting collects passwords on a fake sign-in page; these requests carry gigabytes, not a typed password.' },
  ],
  takeaway: 'Large uploads at odd hours to an unknown destination are exfiltration; small, regular check-ins are beaconing.',
  build(r) {
    const d = randomDay(r);
    const line = proxy(d);
    const host = `10.0.15.${r.int(20, 99)}`;
    const domain = r.pick(['files.share-drop.example', 'upload.quickvault.example.net', 'drop.filestash.example.org']);
    const token = Array.from({ length: 6 }, () => r.pick([...'abcdefghjkmnpqrstuvwxyz23456789'])).join('');
    let t = r.int(1, 3) * 3600 + r.int(0, 3000);
    const lines: Line[] = [];
    if (r.chance(0.5)) {
      lines.push({ at: t, bad: true, text: line(t, host, `POST https://${domain}/login`, 200, '0.6KB', '3KB'), why: 'A workstation signs in to an unknown file-sharing site in the middle of the night, the first step before the uploads.' });
      t += r.int(30, 120);
    }
    const parts = r.int(3, 4);
    for (let i = 1; i <= parts; i++) {
      lines.push({
        at: t, bad: true, text: line(t, host, `PUT https://${domain}/u/${token}/part-0${i}`, 201, `${(r.int(14, 20) / 10).toFixed(1)}GB`, '0.2KB'),
        why: i === 1
          ? 'Over a gigabyte sent to an unknown file-drop site at night: far more going out than coming back.'
          : `The ${ordinal[i - 1]} large part to the same site minutes later: the data is being split up and carried out.`,
      });
      t += r.int(400, 900);
    }
    const backupAt = 3600 + r.int(0, 300);
    lines.push({ at: backupAt, text: line(backupAt, '10.0.20.5', 'PUT https://backup.fernco.example/nightly/fs01.vhdx', 201, `${(r.int(28, 46) / 10).toFixed(1)}GB`, '0.3KB'), why: 'The nightly backup from the file server to the company\'s approved backup service, as the scenario describes.' });
    {
      const patchAt = backupAt + r.int(600, 4000);
      lines.push({ at: patchAt, text: line(patchAt, '10.0.20.8', `GET https://updates.example.net/patch-${r.int(4000, 4999)}.msu`, 200, '0.4KB', `${r.int(120, 480)}MB`), why: 'A large download coming in, not going out: a server fetching its monthly patches overnight.' });
    }
    const early = 7 * 3600 + r.int(1800, 3500);
    lines.push({ at: early, text: line(early, `10.0.15.${r.int(100, 200)}`, 'GET https://intranet.fernco.example/', 200, '0.9KB', `${r.int(30, 60)}KB`), why: 'An early starter opening the company intranet at the start of the day, ordinary browsing.' });
    return {
      source: 'Web proxy log (PROXY01)', what: 'web proxy log', lines,
      scenario: 'Nightly backups from the file server (10.0.20.5) go to backup.fernco.example. A data loss prevention alert fired overnight.',
    };
  },
};

// ── DNS ──────────────────────────────────────────────────────────────────────

const dns = (d: Day) => (s: number, client: string, query: string, type: string, response: string) =>
  `${isoTime(d, s)} client=${client} query=${query} type=${type} response=${response}`;

/** Ordinary lookups from other clients, and a typo looked up again correctly: the NXDOMAIN that is not an attack. */
function normalDns(r: Rand, line: ReturnType<typeof dns>, around: number): Line[] {
  const c = () => `10.0.20.${r.int(10, 99)}`;
  const out: Line[] = [];
  let s = around + r.int(-600, 600);
  out.push({ at: s, text: line(s, c(), 'intranet.fernco.example', 'A', 'NOERROR'), why: 'An internal client looking up the company intranet, an everyday query with a normal answer.' });
  s = around + r.int(-600, 600);
  out.push({ at: s, text: line(s, '10.0.0.25', r.pick(['example.org', 'example.net']), 'MX', 'NOERROR'), why: 'The mail server looking up where to deliver a message: an MX lookup, normal mail traffic.' });
  s = around + r.int(-600, 600);
  out.push({ at: s, text: line(s, c(), 'www.example.com', 'AAAA', 'NOERROR'), why: 'A browser asking for a website\'s IPv6 address, an ordinary lookup that got its answer.' });
  if (r.chance(0.7)) {
    const who = c();
    s = around + r.int(-900, 900);
    const typo = r.pick(['intarnet', 'inrtanet', 'intranett']);
    out.push({ at: s, text: line(s, who, `${typo}.fernco.example`, 'A', 'NXDOMAIN'), why: 'One lookup for a misspelled intranet name that does not exist: a single typo, not a pattern.' });
    const fixed = s + r.int(3, 9);
    out.push({ at: fixed, text: line(fixed, who, 'intranet.fernco.example', 'A', 'NOERROR'), why: 'The same client asking again with the name spelled right seconds later: a person fixing the typo.' });
  }
  return out;
}

const randomLabel = (r: Rand, chars: string, lo: number, hi: number) => Array.from({ length: r.int(lo, hi) }, () => r.pick([...chars])).join('');

const TUNNEL: LogFact = {
  id: 'tunnel',
  close: {
    'Data exfiltration': 'Data is leaving, but the log shows how: encoded labels inside DNS queries, so DNS tunneling is the more specific answer.',
    'Malware beaconing to a command-and-control server': 'Tunneled queries can carry commands, but the sign here is data packed into long DNS labels, which is DNS tunneling.',
  },
  label: 'DNS tunneling',
  answer: { text: 'DNS tunneling', why: 'Long encoded labels under one domain, often in TXT lookups, carry data inside the queries themselves.' },
  others: [
    { text: 'Domain generation algorithm (DGA) malware', why: 'DGA malware tries many different short random domains that mostly fail; here one domain gets long encoded subdomains.' },
    { text: 'DNS cache poisoning', why: 'Poisoning plants false answers in a resolver; it shows up as wrong replies, not odd queries from one client.' },
    { text: 'DNS amplification', why: 'Amplification uses small spoofed queries to aim big replies at a victim outside; these queries carry the data.' },
    { text: 'Domain hijacking', why: 'Hijacking takes over a domain\'s registration; it leaves no trace in one client\'s lookups.' },
  ],
  takeaway: 'Long encoded labels under one domain carry data through DNS (tunneling); bursts of random names that fail are DGA malware.',
  build(r) {
    const d = randomDay(r);
    const line = dns(d);
    const client = `10.0.20.${r.int(100, 199)}`;
    const domain = r.pick(['t.cdn-sync.example', 'q.metrics-relay.example.net', 'x.dns-cache.example.org']);
    const start = WORKDAY(r);
    const n = r.int(4, 5);
    const whys = [
      'A TXT lookup with a long, random-looking label under one domain: data encoded inside the name itself.',
      'Seconds later another long encoded label under the same domain: data leaving the network a chunk at a time.',
      'More of the same from the same client: the label keeps changing, the domain never does.',
      'One host, one domain, label after long label: the steady stream of a tunnel through the resolver.',
      'Yet another chunk: the proxy is never involved, because DNS is carrying the traffic out.',
    ];
    const lines: Line[] = Array.from({ length: n }, (_, i) => {
      const at = start + i * r.int(1, 3);
      return { at, bad: true, text: line(at, client, `${randomLabel(r, 'abcdefghijklmnopqrstuvwxyz234567', 38, 52)}.${domain}`, 'TXT', 'NOERROR'), why: whys[i] };
    });
    lines.push(...normalDns(r, line, start));
    return {
      source: 'DNS query log (NS01)', what: 'internal DNS server log', lines,
      scenario: r.pick([
        'Workstations may reach the internet only through the web proxy, but DNS queries leave through the internal resolver.',
        'The proxy shows nothing unusual, but outbound traffic from the internal resolver has grown tenfold this week.',
      ]),
    };
  },
};

const DGA: LogFact = {
  id: 'dga',
  close: {
    'Malware beaconing to a command-and-control server': 'The malware is hunting for its command server, but beaconing is steady check-ins to one known host; bursts of random names that fail are DGA.',
  },
  label: 'DGA malware',
  answer: { text: 'Domain generation algorithm (DGA) malware', why: 'Bursts of random-looking names that mostly do not exist are malware hunting for today\'s command server.' },
  others: [
    { text: 'DNS tunneling', why: 'Tunneling packs data into long labels under one domain; these are short random domains that fail.' },
    { text: 'Typosquatting', why: 'Typosquats are near misses of real names that people mistype; these names look like no real name at all.' },
    { text: 'DNS cache poisoning', why: 'Poisoning plants false answers in a resolver; here the queries themselves are what is odd.' },
    { text: 'DNS amplification', why: 'Amplification aims big replies at a victim outside; these are one client\'s own failed lookups.' },
  ],
  takeaway: 'Bursts of random names that mostly return NXDOMAIN are DGA malware seeking its server; long encoded labels under one domain are tunneling.',
  build(r) {
    const d = randomDay(r);
    const line = dns(d);
    const client = `10.0.20.${r.int(100, 199)}`;
    const start = WORKDAY(r);
    const tlds = ['example', 'example.net', 'example.org', 'example.com'];
    const n = r.int(4, 5);
    const whys = [
      'A lookup for a random-looking name that does not exist, with no person behind a name like that.',
      'Another made-up name a moment later, also NXDOMAIN, under a different domain.',
      'Still more random names that fail: the malware works down a generated list looking for one that answers.',
      'Yet another random name from the same client within seconds, failing like the rest.',
    ];
    const lines: Line[] = [];
    let t = start;
    for (let i = 0; i < n - 1; i++) {
      lines.push({ at: t, bad: true, text: line(t, client, `${randomLabel(r, 'abcdefghijklmnopqrstuvwxyz0123456789', 10, 16)}.${r.pick(tlds)}`, 'A', 'NXDOMAIN'), why: whys[i] });
      t += r.int(0, 2);
    }
    const found = r.chance(0.7);
    lines.push({
      at: t, bad: true, text: line(t, client, `${randomLabel(r, 'abcdefghijklmnopqrstuvwxyz0123456789', 10, 16)}.${r.pick(tlds)}`, 'A', found ? 'NOERROR' : 'NXDOMAIN'),
      why: found
        ? 'Then one random name does resolve: the command server the attacker registered for today.'
        : 'One more random name, one more failure: the malware will keep trying until a generated name answers.',
    });
    lines.push(...normalDns(r, line, start));
    return {
      source: 'DNS query log (NS01)', what: 'internal DNS server log', lines,
      scenario: `Endpoint protection on ${client} quarantined a file a few minutes ago. The analyst checks the internal resolver's log.`,
    };
  },
};

// ── Local network ────────────────────────────────────────────────────────────

/** Ordinary switch events: leases from the approved server, ports coming up, users passing 802.1X. */
function normalSwitch(r: Rand, sw: string, line: (s: number, body: string) => string, around: number, taken: number[]): Line[] {
  const port = () => { let p; do p = r.int(2, 46); while (taken.includes(p)); taken.push(p); return p; };
  const out: Line[] = [];
  for (let i = 0; i < 2; i++) {
    const s = around + r.int(-1800, 1800);
    out.push({ at: s, text: line(s, `${sw} DHCP-SNOOP: lease 10.0.40.${r.int(20, 199)} from 10.0.40.2 bound to ${mac(r)} on Gi1/0/${port()}`), why: 'A normal lease from the approved DHCP server 10.0.40.2, recorded by snooping for a desk port.' });
  }
  let s = around + r.int(-1800, 1800);
  out.push({ at: s, text: line(s, `${sw} LINK: Gi1/0/${port()} up 1000 Mbps`), why: 'A desk port coming up when someone plugs in or wakes a laptop, ordinary link activity.' });
  if (r.chance(0.7)) {
    s = around + r.int(-1800, 1800);
    out.push({ at: s, text: line(s, `${sw} 802.1X: ${r.pick(USERS)} authenticated on Gi1/0/${port()}`), why: 'A user passing port-based network access control: an expected, healthy sign-in to the network.' });
  }
  return out;
}

const LAN_OTHERS = {
  arp: { text: 'ARP poisoning for an on-path attack', why: 'ARP poisoning has one MAC lie about an IP address, such as the gateway\'s, to pull traffic through it.' },
  flood: { text: 'MAC flooding', why: 'MAC flooding fills the switch\'s table with thousands of fake MAC addresses from one port.' },
  dhcp: { text: 'Rogue DHCP server', why: 'A rogue DHCP server answers clients with offers that name a fake gateway or DNS server.' },
  dns: { text: 'DNS cache poisoning', why: 'Poisoning plants false DNS answers in a resolver; these entries are about the local network, not DNS.' },
  ddos: { text: 'Distributed denial of service', why: 'A DDoS overwhelms a service from many outside sources; this is one device on one desk port.' },
};

const ARP: LogFact = {
  id: 'arp',
  close: {
    'On-path attack': 'The poisoning does put the attacker on-path, but the answer that names how, ARP poisoning for an on-path attack, is the more specific one.',
  },
  label: 'ARP poisoning',
  answer: { text: LAN_OTHERS.arp.text, why: 'Unsolicited ARP replies claiming the gateway\'s address pull the floor\'s traffic through the attacker\'s MAC.' },
  others: [
    { text: LAN_OTHERS.flood.text, why: 'MAC flooding fills the table with thousands of fake MACs; here one MAC lies about an IP address.' },
    { text: LAN_OTHERS.dhcp.text, why: 'A rogue DHCP server hands out leases with a fake gateway; these are ARP replies, not DHCP offers.' },
    LAN_OTHERS.dns,
    LAN_OTHERS.ddos,
  ],
  takeaway: 'One MAC claiming the gateway\'s IP is ARP poisoning; thousands of MACs on one port is MAC flooding; offers from a desk port are a rogue DHCP server.',
  build(r) {
    const d = randomDay(r);
    const sw = r.pick(['SW2', 'SW3', 'ACCESS-SW4']);
    const line = (s: number, body: string) => `${isoTime(d, s)} ${body}`;
    const ap = r.int(2, 46), am = mac(r), gw = mac(r);
    const aip = `10.0.40.${r.int(20, 199)}`;
    let victim; do victim = `10.0.40.${r.int(20, 199)}`; while (victim === aip);
    const start = WORKDAY(r);
    const lines: Line[] = [
      { at: start, bad: true, text: line(start, `IDS: gratuitous ARP from ${am} on Gi1/0/${ap}: 10.0.40.1 is-at ${am}`), why: 'An unrequested ARP reply from a desk port claiming the gateway\'s address: it wants the floor\'s traffic.' },
      { at: start + 2, bad: true, text: line(start + 2, `IDS: MAC for gateway 10.0.40.1 changed from ${gw} to ${am}`), why: 'The gateway\'s MAC address just changed to the desk device\'s: hosts now send their traffic through it.' },
    ];
    if (r.chance(0.6)) lines.push({ at: start + 5, bad: true, text: line(start + 5, `IDS: gratuitous ARP from ${am} on Gi1/0/${ap}: ${victim} is-at ${am}`), why: 'Now it claims a coworker\'s address too, so traffic to that host also passes through the attacker.' });
    lines.push({ at: start + 9, bad: true, text: line(start + 9, `IDS: ${am} claims 10.0.40.1 and ${aip}`), why: 'One MAC answering for two addresses, its own and the gateway\'s, is the fingerprint of ARP poisoning.' });
    lines.push(...normalSwitch(r, sw, line, start, [ap]));
    return {
      source: `Switch and IDS log (${sw})`, what: 'access switch and IDS log', lines,
      scenario: r.pick([
        'Users on one floor say their connections have become slow and a few sites show certificate warnings.',
        'Several users on VLAN 40 were signed out of the HR portal at the same moment this afternoon.',
      ]),
    };
  },
};

const MACFLOOD: LogFact = {
  id: 'macflood',
  close: {
    'On-path attack': 'Flooding lets the attacker capture copies of traffic, but nothing is rerouted through them; the switch table being filled is MAC flooding.',
  },
  label: 'MAC flooding',
  answer: { text: LAN_OTHERS.flood.text, why: 'Thousands of fake MACs on one port fill the switch\'s table, so it floods every frame out of every port where it can be captured.' },
  others: [
    { text: LAN_OTHERS.arp.text, why: 'ARP poisoning has one MAC lie about one IP address; it does not fill the table with thousands of MACs.' },
    { text: LAN_OTHERS.dhcp.text, why: 'A rogue DHCP server answers with fake offers; nothing here is a DHCP offer.' },
    LAN_OTHERS.dns,
    LAN_OTHERS.ddos,
  ],
  takeaway: 'Thousands of MACs on one port is MAC flooding; one MAC claiming the gateway\'s IP is ARP poisoning; offers from a desk port are a rogue DHCP server.',
  build(r) {
    const d = randomDay(r);
    const sw = r.pick(['SW2', 'SW3', 'ACCESS-SW4']);
    const line = (s: number, body: string) => `${isoTime(d, s)} ${body}`;
    const ap = r.int(2, 46);
    const start = WORKDAY(r);
    const n1 = r.int(3000, 9000);
    const lines: Line[] = [
      { at: start, bad: true, text: line(start, `${sw} MAC-TABLE: ${n1.toLocaleString('en-US')} new addresses learned on Gi1/0/${ap} in 10 s`), why: 'Thousands of new MAC addresses on one desk port in seconds: no single device has that many, so they are fake.' },
      { at: start + 11, bad: true, text: line(start + 11, `${sw} MAC-TABLE: table full (8,192/8,192), unknown unicast flooded to all ports`), why: 'The table is full, so the switch now sends frames out of every port, where anyone can capture them.' },
    ];
    if (r.chance(0.6)) lines.push({ at: start + 25, bad: true, text: line(start + 25, `${sw} MAC-TABLE: ${r.int(3000, 9000).toLocaleString('en-US')} new addresses learned on Gi1/0/${ap} in 10 s`), why: 'A second burst from the same port keeps the table full as the older fake entries age out.' });
    lines.push({ at: start + 40, bad: true, text: line(start + 40, `IDS: host on Gi1/0/${ap} receiving traffic for ${r.int(40, 200)} other hosts`), why: 'The device on that port now sees traffic meant for many others: the whole point of flooding the table.' });
    lines.push(...normalSwitch(r, sw, line, start, [ap]));
    return {
      source: `Switch and IDS log (${sw})`, what: 'access switch and IDS log', lines,
      scenario: r.pick([
        'Network staff see one access switch\'s CPU spike while users on the floor report slow transfers.',
        'A contractor connected a laptop at a hot desk this morning. Soon after, users on that floor reported slow transfers.',
      ]),
    };
  },
};

const ROGUE_DHCP: LogFact = {
  id: 'dhcp',
  close: {
    'On-path attack': 'A fake gateway would put the attacker on-path, but the log shows how it starts: offers from an unapproved device, a rogue DHCP server.',
  },
  label: 'Rogue DHCP',
  answer: { text: LAN_OTHERS.dhcp.text, why: 'Offers from a device that is not the approved server would hand clients a fake gateway and DNS server.' },
  others: [
    { text: LAN_OTHERS.arp.text, why: 'ARP poisoning uses forged ARP replies; these lines are DHCP offers from a desk port.' },
    { text: LAN_OTHERS.flood.text, why: 'MAC flooding fills the switch\'s table with fake MACs; nothing here floods the table.' },
    { text: LAN_OTHERS.dns.text, why: 'Poisoning plants false answers in a DNS resolver; these are DHCP offers handed out on the LAN.' },
    LAN_OTHERS.ddos,
  ],
  takeaway: 'Offers from a desk port are a rogue DHCP server; one MAC claiming the gateway\'s IP is ARP poisoning; thousands of MACs on one port is MAC flooding.',
  build(r) {
    const d = randomDay(r);
    const sw = r.pick(['SW2', 'SW3', 'ACCESS-SW4']);
    const line = (s: number, body: string) => `${isoTime(d, s)} ${body}`;
    const rp = r.int(2, 46);
    const rogue = `10.0.40.${r.int(200, 250)}`;
    const start = WORKDAY(r);
    const lines: Line[] = [
      { at: start, bad: true, text: line(start, `${sw} DHCP-SNOOP: DHCPOFFER from ${rogue} dropped on untrusted port Gi1/0/${rp}`), why: 'A DHCP offer from a desk port, where no DHCP server should be: snooping dropped it.' },
      { at: start + 60, bad: true, text: line(start + 60, `IDS: unknown DHCP server ${rogue} offering router ${rogue} and DNS ${rogue}`), why: 'The offer names the device itself as gateway and DNS server: a set-up to sit in the middle of traffic.' },
    ];
    lines.push({ at: start + 120, bad: true, text: line(start + 120, `${sw} DHCP-SNOOP: DHCPOFFER from ${rogue} dropped on untrusted port Gi1/0/${rp}`), why: 'Another offer from the same desk port two minutes later: the device keeps answering clients\' requests.' });
    lines.push(...normalSwitch(r, sw, line, start, [rp]));
    return {
      source: `Switch and IDS log (${sw})`, what: 'access switch and IDS log', lines,
      scenario: r.pick([
        'The approved DHCP server is 10.0.40.2 on the uplink. A few laptops on VLAN 40 briefly showed a different gateway.',
        'The approved DHCP server is 10.0.40.2. A visitor plugged a small travel router into a meeting room socket.',
      ]),
    };
  },
};

// ── Malware on a file share ──────────────────────────────────────────────────

const FILES = ['Q3-forecast.xlsx', 'Payroll-Nov.xlsx', 'Supplier-list.csv', 'Invoices-2026.xlsx', 'Board-pack.pptx', 'Contracts.zip', 'Cashflow.xlsx', 'Audit-notes.docx'];

const RANSOM: LogFact = {
  id: 'ransom',
  label: 'Ransomware',
  answer: { text: 'Ransomware', why: 'One account rewriting file after file with a new extension in seconds, then leaving a note, is encryption for ransom.' },
  others: [
    { text: 'Data exfiltration', why: 'Exfiltration copies data out and leaves the files as they were; here files are rewritten in place.' },
    { text: 'Worm', why: 'A worm spreads itself from host to host over the network; this log shows files changed on one share.' },
    { text: 'Keylogger', why: 'A keylogger quietly records keystrokes; it does not touch shared files at all.' },
    { text: 'Bloatware', why: 'Bloatware is unwanted software that came preinstalled; it does not rename a share\'s files.' },
  ],
  takeaway: 'One account renaming many files with a new extension in seconds, then dropping a note, is ransomware.',
  build(r) {
    const d = randomDay(r);
    const line = (s: number, body: string) => `${isoTime(d, s)} FS01 ${body}`;
    const [victim, a, b, c] = people(r, 4);
    const ext = r.pick(['.locked', '.crypt', '.enc1']);
    const files = r.some(FILES, r.int(3, 4));
    const start = WORKDAY(r);
    const lines: Line[] = files.map((f, i) => {
      const at = start + Math.floor(i / 2);
      return {
        at, bad: true, text: line(at, `user=${victim} op=rename share=Finance file=${f} new=${f}${ext}`),
        why: i === 0
          ? `An account renames a file by adding ${ext} to its name; working files do not normally get a suffix like that.`
          : 'The same account rewrites another file within a second, with the same new extension: software, not a person.',
      };
    });
    if (r.chance(0.7)) {
      const at = start + files.length;
      lines.push({ at, bad: true, text: line(at, `user=${victim} op=create share=Finance file=RESTORE_FILES.txt`), why: 'A text file left in the share right after the renames: the ransom note telling staff how to pay.' });
    }
    let s = start - r.int(300, 2400);
    lines.push({ at: s, text: line(s, `user=${a} op=write share=Finance file=Budget-2027.xlsx`), why: 'A colleague saving a spreadsheet they are working on, at a human pace and with its usual name.' });
    s = start - r.int(60, 2400);
    lines.push({ at: s, text: line(s, `user=${b} op=read share=HR file=Holiday-rota.docx`), why: 'Someone opening a document to read it, ordinary use of a file share during the day.' });
    s = start + r.int(-1800, 1800);
    lines.push({ at: s, text: line(s, `user=${c} op=rename share=Sales file=Proposal-draft.docx new=Proposal-final.docx`), why: 'A person renaming their own draft to final: one rename, a normal name and no odd extension.' });
    if (r.chance(0.5)) {
      s = r.int(1, 3) * 3600 + r.int(0, 1800);
      lines.push({ at: s, text: line(s, 'user=svc-backup op=read share=Finance file=Q2-actuals.xlsx'), why: 'The backup service account reading files overnight at its scheduled time so it can copy them.' });
    }
    return {
      source: 'File server audit log (FS01)', what: 'file server audit log', lines,
      scenario: 'The help desk took three calls in five minutes from Finance staff who cannot open their shared files.',
    };
  },
};

// ── Web application attacks ──────────────────────────────────────────────────

/** Pages of a made-up shop whose number parameter goes into a database query. */
const SHOP_PAGES = [
  { path: '/products.php', param: 'id', what: 'product' },
  { path: '/catalog/item', param: 'id', what: 'catalogue item' },
  { path: '/news/article', param: 'id', what: 'news article' },
  { path: '/orders/view', param: 'order', what: 'order' },
];

const SQLI: LogFact = {
  id: 'sqli',
  close: {
    'Data exfiltration': 'Data may leave in the replies, but the log shows how: SQL keywords in a parameter, so SQL injection is the more specific answer.',
  },
  label: 'SQL injection',
  answer: { text: 'SQL injection', why: 'Quotes and SQL keywords typed into a parameter that should hold a plain number are attempts to rewrite the database query.' },
  others: [
    { text: 'Cross-site scripting', why: 'Cross-site scripting plants script tags for other visitors\' browsers to run; these requests carry SQL aimed at the database.' },
    { text: 'Directory traversal', why: 'Traversal climbs out of the web folder with dot-dot-slash sequences to read files; nothing here asks for a file path.' },
    { text: 'Brute force', why: 'Brute force repeats sign-ins with password after password; these requests change a page\'s query, not a password.' },
    { text: 'Server-side request forgery', why: 'Request forgery makes the server fetch an address the attacker chooses; no request here names another address to fetch.' },
  ],
  takeaway: 'A quote that makes the page fail, then OR 1=1 or UNION SELECT in a parameter with an oversized response, is SQL injection; script tags would be cross-site scripting.',
  build(r) {
    const d = randomDay(r);
    const site = r.pick(['shop.example.com', 'store.example.net', 'catalog.example.org']);
    const page = r.pick(SHOP_PAGES);
    const ips = new Set<string>();
    while (ips.size < 7) ips.add(outsideIp(r));
    // The attacker, then one visitor for each normal line, so no shopper's visit happens in an odd order.
    const [attacker, v1, v2, v3, v4, v5, v6] = [...ips];
    const line = (s: number, ip: string, request: string, status: number, bytes: number) => `${isoTime(d, s)} ${ip} ${request} ${status} ${bytes}`;
    const url = (value: string) => `${page.path}?${page.param}=${value}`;
    const n = r.int(12, 480);
    const start = WORKDAY(r);
    const lines: Line[] = [];
    let t = start;
    lines.push({
      at: t, bad: true, text: line(t, attacker, `GET ${url(`${n}'`)}`, 500, r.int(280, 520)),
      why: 'A single quote after the number breaks the database query and the page fails with a 500 error: a test of whether input reaches SQL.',
    });
    // Without quotes the parameter is treated as a number, so the attacker sticks to that form once it is found.
    const numeric = r.chance(0.5);
    if (numeric) {
      t += r.int(15, 60);
      lines.push({
        at: t, bad: true, text: line(t, attacker, `GET ${url(`${n} ORDER BY 3--`)}`, 500, r.int(280, 520)),
        why: 'ORDER BY 3 fails, telling the attacker the query has two columns, the number a UNION SELECT must then ask for.',
      });
    }
    t += r.int(20, 90);
    const always = numeric ? `${n} OR 1=1--` : r.pick([`${n}' OR '1'='1`, `${n}' OR 1=1--`]);
    lines.push({
      at: t, bad: true, text: line(t, attacker, `GET ${url(always)}`, 200, r.int(60000, 160000)),
      why: `OR 1=1 is always true, so the query returns every row: the response is many times the size of a normal ${page.what} page.`,
    });
    t += r.int(30, 120);
    const table = r.pick(['users', 'customers', 'members', 'staff']);
    lines.push({
      at: t, bad: true, text: line(t, attacker, `GET ${url(`0 UNION SELECT username,password FROM ${table}--`)}`, 200, r.int(3000, 7000)),
      why: `UNION SELECT adds rows from another table to the page, here the user names and passwords from the ${table} table.`,
    });
    const around = () => Math.max(60, start + r.int(-2400, 2400));
    const normal: (() => Line)[] = [
      () => { const s = around(); return { at: s, text: line(s, v1, `GET ${url(String(r.int(12, 480)))}`, 200, r.int(4200, 9800)), why: `A visitor opening a ${page.what} page with an ordinary number in the parameter and a normal page size.` }; },
      () => { const s = around(); return { at: s, text: line(s, v2, `GET /search?q=${r.pick(['office+chair', 'usb+c+cable', 'printer+toner', 'desk+lamp'])}`, 200, r.int(4200, 9800)), why: 'A shopper searching with plain words; the plus signs are only the spaces between them.' }; },
      () => { const s = around(); return { at: s, text: line(s, v3, 'GET /images/logo.png', 200, r.int(15000, 22000)), why: 'A browser loading the site logo, one of the images every page on the site asks for.' }; },
      () => { const s = around(); return { at: s, text: line(s, v4, `GET ${r.pick(['/contcat', '/abuot-us', '/delivry'])}`, 404, r.int(180, 240)), why: 'A visitor mistyping an address gets page not found; one 404 with nothing but letters in it is ordinary.' }; },
      () => { const s = around(); return { at: s, text: line(s, v5, 'POST /checkout', 302, 0), why: 'A shopper placing an order and being sent on to the confirmation page: normal checkout traffic.' }; },
      () => { const s = around(); return { at: s, text: line(s, v6, `GET /cart?add=${r.int(12, 480)}&qty=${r.int(1, 3)}`, 200, r.int(700, 900)), why: 'A shopper adding an item to the cart, with ordinary numbers in both parameters.' }; },
    ];
    lines.push(...r.some(normal, r.int(3, 5)).map(make => make()));
    return {
      source: `Web server access log (${site})`, what: 'web server access log', lines,
      scenario: r.pick([
        'Monitoring flagged a run of server errors on the online shop, followed by one unusually large response.',
        `The ${site} team wants to know why one visitor's requests set off an alert on the web server.`,
      ]),
    };
  },
};

// ── Normal activity that looks like an attack ────────────────────────────────
// Each has a look-alike above. Nothing in these logs is malicious: the scenario says why the alarming part is normal.

/** Why No attack detected is wrong on a log with an attack in it. */
const NOT_CLEAN = 'Some of these lines do not fit normal activity for this system, so there is an attack to name.';

const SCAN_OK: LogFact = {
  id: 'vulnscan',
  close: {
    'Worm': 'A worm spreads from host to host on its own; here one approved scanner checks the servers in its window and nothing spreads.',
  },
  label: 'Approved vulnerability scan',
  answer: { text: NO_ATTACK, why: 'The traffic to many ports comes from the approved vulnerability scanner inside its scheduled window: the organization checking its own servers.' },
  others: [
    { text: 'Port scan (reconnaissance)', why: 'It is a scan, but from the approved scanner at its scheduled time, so it is a vulnerability scan, not an attacker mapping services.' },
    { text: 'SYN flood (denial of service)', why: 'A SYN flood hits one port from many sources; this is one known source touching a few ports once each.' },
    { text: 'Brute force', why: 'Brute force repeats sign-in attempts against one service; this source never stays on any one port.' },
    { text: 'On-path attack', why: 'An on-path attacker relays traffic between two parties; nothing here sits between a client and a server.' },
    { text: 'DNS amplification', why: 'Amplification bounces large DNS replies off open resolvers at a victim; these are TCP connections to a few ports.' },
  ],
  takeaway: 'Check a scan\'s source and time against what is approved: the organization\'s own scanner in its window is a vulnerability scan, and any other source is reconnaissance.',
  build(r) {
    const d = randomDay(r);
    const line = (s: number, body: string) => `${isoTime(d, s)} ${body}`;
    const scanner = '10.0.9.20';
    const server = `10.0.30.${r.int(10, 60)}`;
    const ports = r.some([21, 22, 23, 25, 110, 135, 139, 143, 445, 1433, 3306, 3389, 5900, 8080], r.int(4, 5)).sort((x, y) => x - y);
    const start = 2 * 3600 + r.int(300, 3000);
    const sport = clientPort(r);
    const lines: Line[] = ports.map((p, i) => {
      const at = start + Math.floor(i / 3);
      return {
        at, text: line(at, `ALLOW TCP src=${scanner}:${sport} dst=${server}:${p} flags=SYN`),
        why: i === 0
          ? `The approved vulnerability scanner checks TCP ${p} (${PORT_NAMES[p]}) on the server, inside its 02:00 to 04:00 window.`
          : `The same scanner moves on to TCP ${p} (${PORT_NAMES[p]}): stepping through ports is what its nightly scan does.`,
      };
    });
    let s = start - r.int(600, 1800);
    lines.push({ at: s, text: line(s, `ALLOW TCP src=10.0.9.5:${clientPort(r)} dst=${server}:445 flags=SYN`), why: 'The backup server connecting over SMB to collect the night\'s backup, as it does every night.' });
    s = start + r.int(-1200, 1200);
    lines.push({ at: s, text: line(s, `ALLOW UDP src=${server}:${clientPort(r)} dst=10.0.0.53:53`), why: 'The server asking the internal DNS server to look a name up, an everyday query.' });
    if (r.chance(0.7)) {
      s = start + r.int(-1500, 1500);
      lines.push({ at: s, text: line(s, `ALLOW TCP src=10.0.9.30:${clientPort(r)} dst=${server}:443 flags=SYN`), why: 'The monitoring server checking that the server\'s HTTPS service still answers, a check it runs every few minutes.' });
    }
    return {
      source: 'Internal firewall log (FW-CORE)', what: 'internal firewall log', lines,
      scenario: `The vulnerability scanner (${scanner}) scans the server network every night from 02:00 to 04:00. A SIEM rule flagged connections to many ports on ${server}.`,
    };
  },
};

const LOGIN_OK: LogFact = {
  id: 'forgotpass',
  label: 'Forgotten password',
  answer: { text: NO_ATTACK, why: 'A few slow failures at the user\'s own desk, under the lockout, then a success there: a person who forgot or mistyped a password.' },
  others: [
    { text: 'Brute force', why: 'Brute force guesses fast, often from outside; these are a few tries seconds apart at the user\'s own desk, under the lockout.' },
    { text: 'Password spraying', why: 'Spraying tries one password on many accounts; only one account fails here, at its owner\'s desk.' },
    { text: 'Credential replay', why: 'Replay reuses a stolen hash or token and succeeds at once; this is a person typing a password until it is right.' },
    { text: 'Privilege escalation', why: 'Escalation raises rights after a sign-in; nothing here gains more rights than the account already had.' },
    { text: 'On-path attack', why: 'An on-path attacker relays traffic between two parties; it does not leave failed sign-ins at a desk.' },
  ],
  takeaway: 'A few failures at human speed from the user\'s usual desk, under the lockout and then a success, is a forgotten password; rapid failures from a strange source are brute force.',
  build(r) {
    const d = randomDay(r);
    const host = r.pick(['DC01', 'DC02']);
    const line = win(d);
    const [u, a, helper] = people(r, 3);
    const desk = `10.1.4.${r.int(10, 90)}`;
    const start = 8 * 3600 + r.int(1800, 3300);
    const n = r.int(3, 4);
    const lines: Line[] = [];
    let t = start;
    for (let i = 0; i < n; i++) {
      const gap = i ? r.int(15, 50) : 0;
      t += gap;
      lines.push({
        at: t, text: line(t, `4625 Logon failure. Account=${u} Source=${desk} LogonType=2 Reason=BadPassword`),
        why: i === 0
          ? `A failed sign-in for ${u} typed at a desk inside the office as the working day starts.`
          : `Another try at the same desk ${gap} seconds later: the pace of a person retyping, and still under the lockout of five.`,
      });
    }
    if (r.chance(0.5)) {
      t += r.int(240, 600);
      lines.push({ at: t, text: line(t, `4724 Password reset. Account=${u} By=${helper}`), why: `${helper} on the help desk resets the password for ${u}, the way the scenario says forgotten passwords are handled.` });
      t += r.int(60, 180);
      lines.push({ at: t, text: line(t, `4624 Logon success. Account=${u} Source=${desk} LogonType=2`), why: `${u} signs in at the same desk with the new password, and the failures stop.` });
    } else {
      t += r.int(20, 60);
      lines.push({ at: t, text: line(t, `4624 Logon success. Account=${u} Source=${desk} LogonType=2`), why: 'The same person gets the password right at the same desk: a mistyped password, not guessing.' });
    }
    const aAt = start - r.int(600, 3000);
    lines.push({ at: aAt, text: line(aAt, `4624 Logon success. Account=${a} Source=10.1.4.${r.int(100, 200)} LogonType=3`), why: 'A network logon from an internal workstation, such as a mapped drive reconnecting: background activity.' });
    if (r.chance(0.5)) {
      const offAt = aAt + r.int(300, 900);
      lines.push({ at: offAt, text: line(offAt, `4634 Logoff. Account=${a} LogonType=3`), why: 'That internal network session ending normally a few minutes later, nothing unusual about it.' });
    }
    const svcAt = 3600 + r.int(0, 3000);
    lines.push({ at: svcAt, text: line(svcAt, '4624 Logon success. Account=svc-backup Source=10.1.9.5 LogonType=5'), why: 'A service logon by the backup service account from the backup server at its scheduled time.' });
    return {
      source: `Windows Security log (${host})`, what: 'Windows Security log', lines,
      scenario: `A SIEM alert fired for repeated failed sign-ins on ${u}. Accounts lock after five failures in ten minutes, and the help desk resets forgotten passwords.`,
    };
  },
};

const BACKUP_OK: LogFact = {
  id: 'backup',
  label: 'Nightly backup',
  answer: { text: NO_ATTACK, why: 'The large uploads go from the file server to the approved backup service at night, exactly the backup the scenario describes.' },
  others: [
    { text: 'Data exfiltration', why: 'Exfiltration sends data to an unknown destination; these uploads go from the file server to the approved backup service.' },
    { text: 'Malware beaconing to a command-and-control server', why: 'Beacons are small check-ins on a steady timer; these are large uploads made once a night.' },
    { text: 'Distributed denial of service', why: 'A DDoS floods a target from many sources; this is one server sending its own backup out.' },
    { text: 'Watering hole attack', why: 'A watering hole infects a site the victims visit; nothing here is a visit to a compromised site.' },
    { text: 'Credential harvesting', why: 'Harvesting collects passwords on a fake sign-in page; these requests carry a backup, not a typed password.' },
  ],
  takeaway: 'Large uploads at night are exfiltration only when the source or destination is wrong: the file server sending to the approved backup service is the backup.',
  build(r) {
    const d = randomDay(r);
    const line = proxy(d);
    const parts = r.int(3, 4);
    let t = 3600 + r.int(0, 600);
    const lines: Line[] = [];
    for (let i = 1; i <= parts; i++) {
      lines.push({
        at: t, text: line(t, '10.0.20.5', `PUT https://backup.fernco.example/nightly/fs01-part-0${i}.vhdx`, 201, `${(r.int(14, 20) / 10).toFixed(1)}GB`, '0.3KB'),
        why: i === 1
          ? 'The file server starts its nightly backup to the approved backup service, as the scenario describes.'
          : `The ${ordinal[i - 1]} part of the same backup to the same approved service: a large backup is sent in parts.`,
      });
      t += r.int(400, 900);
    }
    const patchAt = t + r.int(600, 3000);
    lines.push({ at: patchAt, text: line(patchAt, '10.0.20.8', `GET https://updates.example.net/patch-${r.int(4000, 4999)}.msu`, 200, '0.4KB', `${r.int(120, 480)}MB`), why: 'A large download coming in, not going out: a server fetching its monthly patches overnight.' });
    const early = 7 * 3600 + r.int(1800, 3500);
    lines.push({ at: early, text: line(early, `10.0.15.${r.int(100, 200)}`, 'GET https://intranet.fernco.example/', 200, '0.9KB', `${r.int(30, 60)}KB`), why: 'An early starter opening the company intranet at the start of the day, ordinary browsing.' });
    const mailAt = early + r.int(300, 1500);
    lines.push({ at: mailAt, text: line(mailAt, `10.0.15.${r.int(20, 99)}`, 'POST https://mail.fernco.example/send', 200, `${r.int(12, 60)}KB`, '1KB'), why: 'A user sending an email through the company webmail, ordinary outbound traffic sized like a message.' });
    return {
      source: 'Web proxy log (PROXY01)', what: 'web proxy log', lines,
      scenario: 'Nightly backups from the file server (10.0.20.5) go to backup.fernco.example. A data loss prevention alert fired overnight.',
    };
  },
};

const UPDATE_OK: LogFact = {
  id: 'updates',
  label: 'Scheduled update checks',
  answer: { text: NO_ATTACK, why: 'Every laptop checks the update server the scenario names, once an hour: the endpoint protection agent doing its job.' },
  others: [
    { text: 'Malware beaconing to a command-and-control server', why: 'Beaconing is an infected host calling an unknown domain; here every laptop calls the vendor\'s update server the scenario names.' },
    { text: 'Data exfiltration', why: 'Exfiltration sends large amounts out; these send almost nothing and sometimes download new signatures.' },
    { text: 'Distributed denial of service', why: 'A DDoS floods one target from many sources; these are a few spaced requests an hour.' },
    { text: 'Credential harvesting', why: 'Harvesting collects passwords on a fake sign-in page; no sign-in form is involved here.' },
    { text: 'Watering hole attack', why: 'A watering hole infects a site the victims visit; these are an agent\'s own checks, not visits by people.' },
  ],
  takeaway: 'Requests on a timer are beaconing only to an unknown destination from an infected host; every laptop checking its known update server is normal.',
  build(r) {
    const d = randomDay(r);
    const line = proxy(d);
    const [a, b, c, o1, o2] = r.some(Array.from({ length: 80 }, (_, i) => `10.0.15.${i + 20}`), 5);
    const url = 'GET https://updates.avsecure.example/defs/latest';
    const start = WORKDAY(r);
    const tiny = () => `0.${r.int(1, 3)}KB`;
    const lines: Line[] = [
      { at: start, text: line(start, a, url, 200, '0.4KB', tiny()), why: 'A laptop\'s endpoint protection agent asks the update server the scenario names whether new signatures are out.' },
      { at: start + 3600, text: line(start + 3600, a, url, 200, '0.4KB', tiny()), why: 'The same laptop checks again exactly an hour later, the schedule the scenario gives for the agent.' },
    ];
    let s = start + r.int(300, 3300);
    lines.push({ at: s, text: line(s, b, url, 200, '0.4KB', tiny()), why: 'A different laptop makes the same check at its own minute past the hour: every managed laptop does this.' });
    s = start + r.int(300, 3300);
    lines.push({ at: s, text: line(s, c, url, 200, '0.4KB', `${r.int(3, 9)}.${r.int(0, 9)}MB`), why: 'Another laptop\'s check finds new signatures and downloads them, so the replies are not all the same size.' });
    const normal: Line[] = [];
    s = start + r.int(60, 3500);
    normal.push({ at: s, text: line(s, o1, 'GET https://www.example.com/news/', 200, '0.6KB', `${r.int(60, 140)}KB`), why: 'A colleague reading a news site: a large page at an irregular time, as real browsing produces.' });
    s = start + r.int(60, 3500);
    normal.push({ at: s, text: line(s, o2, 'GET https://intranet.fernco.example/timesheets', 200, '1.1KB', `${r.int(20, 60)}KB`), why: 'Someone opening the company\'s own intranet during working hours, normal business use.' });
    s = start + r.int(60, 3500);
    normal.push({ at: s, text: line(s, o1, 'POST https://mail.fernco.example/send', 200, `${r.int(12, 60)}KB`, '1KB'), why: 'A user sending an email through the company webmail, ordinary outbound traffic sized like a message.' });
    lines.push(...r.some(normal, r.int(2, 3)));
    return {
      source: 'Web proxy log (PROXY01)', what: 'web proxy log', lines,
      scenario: 'A SIEM rule for requests sent on a fixed timer fired for several laptops. The endpoint protection agent on every laptop checks updates.avsecure.example for new signatures every hour.',
    };
  },
};

// ── Every attack type ────────────────────────────────────────────────────────

/**
 * Every attack type a log can be or be mistaken for, with how it shows. Every log offers all of them, so each log's
 * look-alikes, `close` types and answer must be among them (the spec checks).
 */
export const SIGNS: Record<string, string> = {
  'Password spraying': 'Password spraying shows as one source trying the same password against many different accounts',
  'Brute force': 'Brute force shows as rapid failed logins against one account from one source',
  'Credential replay': 'Credential replay shows as a stolen password or session token reused from a new place',
  'Replay attack': 'A replay attack shows as a captured request or token sent again unchanged',
  'Privilege escalation': 'Privilege escalation shows as an account gaining admin rights it was never given, such as joining an admin group',
  'Credential harvesting': 'Credential harvesting shows as users typing their passwords into a fake sign-in page',
  'Port scan (reconnaissance)': 'A port scan shows as one source probing port after port within seconds',
  'SYN flood (denial of service)': 'A SYN flood shows as masses of half-open connections from many addresses at once',
  'Distributed denial of service': 'A distributed denial of service shows as a flood of traffic from many outside sources that overwhelms one service',
  'DNS amplification': 'DNS amplification shows as floods of large DNS replies sent to one victim in answer to small spoofed queries',
  'On-path attack': 'An on-path attack shows as traffic between two parties passing through a device that should not be in the middle',
  'Malware beaconing to a command-and-control server': 'Beaconing shows as small requests to the same unusual host at an exact, steady interval',
  'Data exfiltration': 'Exfiltration shows as large uploads to an unknown outside site, often at night',
  'Watering hole attack': 'A watering hole attack shows as many users catching malware from a trusted site they all visit',
  'DNS tunneling': 'DNS tunneling shows as DNS queries with long encoded labels under one domain',
  'Domain generation algorithm (DGA) malware': 'DGA malware shows as bursts of DNS lookups for random-looking names that mostly do not exist',
  'DNS cache poisoning': 'DNS cache poisoning shows as a resolver handing out false answers for a real name',
  'Domain hijacking': 'Domain hijacking shows as a domain\'s registration or name servers changed without the owner\'s approval',
  'Typosquatting': 'Typosquatting shows as visits to near-miss spellings of a real domain',
  [LAN_OTHERS.arp.text]: 'ARP poisoning shows as unsolicited ARP replies in which one MAC claims another device\'s IP address',
  [LAN_OTHERS.flood.text]: 'MAC flooding shows as thousands of new MAC addresses learned on one switch port',
  [LAN_OTHERS.dhcp.text]: 'A rogue DHCP server shows as DHCP offers from a device that is not the approved server',
  'Ransomware': 'Ransomware shows as one account rewriting file after file with a new extension, then leaving a note',
  'Worm': 'A worm shows as one host after another scanning its neighbors and spreading on its own',
  'Keylogger': 'A keylogger shows as software on a host recording every keystroke',
  'Bloatware': 'Bloatware shows as unwanted software that came preinstalled on a device',
  'SQL injection': 'SQL injection shows as quotes and SQL keywords such as OR 1=1 or UNION SELECT inside web request parameters',
  'Cross-site scripting': 'Cross-site scripting shows as script tags or JavaScript inside web request parameters',
  'Cross-site request forgery': 'Cross-site request forgery shows as a signed-in user\'s browser sending a request they never meant to, from another site',
  'Directory traversal': 'Directory traversal shows as ../ sequences in web requests that reach for files outside the web folder',
  'Server-side request forgery': 'Server-side request forgery shows as web requests that make the server fetch an internal address or cloud metadata URL',
};

/** Why an attack type is wrong on a log where nothing like it happens. */
export const signWhy = (text: string) => `${SIGNS[text]}, and nothing in this log looks like that.`;

/** How many choices every log offers: every attack type, then No attack detected. */
export const ATTACK_CHOICES = Object.keys(SIGNS).length + 1;

export const LOG_FACTS: LogFact[] = [SPRAY, BRUTE, SCAN, FLOOD, BEACON, EXFIL, TUNNEL, DGA, ARP, MACFLOOD, ROGUE_DHCP, RANSOM, SQLI, SCAN_OK, LOGIN_OK, BACKUP_OK, UPDATE_OK];

/**
 * The log question for a fact and seed. Lines are put in time order (the attack mixed in with the rest), and two lines
 * that came out the same (vanishingly rare) are kept once, so every line can be selected on its own.
 */
export function buildLogQuestion(fact: LogFact, seed: number): LogQuestion {
  const r = new Rand(seed);
  const built = fact.build(r);
  const lines = [...built.lines].sort((x, y) => x.at - y.at);
  const seen = new Set<string>();
  const entries: LogEntry[] = lines
    .filter(l => !seen.has(l.text) && !!seen.add(l.text))
    .map(l => ({ text: l.text, ...(l.bad ? { malicious: true } : {}), why: l.why }));
  // The look-alikes drawn here, the answer and No attack detected come first, as they did when a log offered only
  // those, so an answer saved then still points at the same choice. Every other attack type follows; the order shown
  // is alphabetical (attackOrder), so this order is never seen.
  const clean = fact.answer.text === NO_ATTACK;
  const drawn = r.some(fact.others, clean ? r.int(4, 5) : r.int(3, 4));
  const listed = new Set([fact.answer.text, ...drawn.map(o => o.text)]);
  const own = new Map(fact.others.map(o => [o.text, o.why]));
  const rest: ExamOption[] = Object.keys(SIGNS).filter(t => !listed.has(t))
    .map(t => ({ text: t, why: own.get(t) ?? fact.close?.[t] ?? signWhy(t) }));
  return {
    id: `gen-logs-${fact.id}-${seed}`, kind: 'logs', domain: 2, objective: '2.4',
    scenario: built.scenario,
    stem: `Review the ${built.what} entries, select every line that shows malicious activity, if any, and then select the type of attack.`,
    source: built.source,
    lines: entries,
    attacks: [{ text: fact.answer.text, correct: true, why: fact.answer.why }, ...drawn.map(o => ({ text: o.text, why: o.why })), ...(clean ? [] : [{ text: NO_ATTACK, why: NOT_CLEAN }]), ...rest],
    takeaway: fact.takeaway,
  };
}
