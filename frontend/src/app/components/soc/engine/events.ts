/**
 * The SOC lab's events: one record per log line, with the fields the SIEM searches on and the raw text the
 * terminal shows. Times are seconds since midnight on the shift's day; every shift happens on 5 November 2026.
 */

export type Source = 'auth' | 'web' | 'fw' | 'dns' | 'proxy' | 'edr' | 'win' | 'idp' | 'ids';

export interface Ev {
  t: number;
  source: Source;
  host: string;
  f: Record<string, string>;
  raw: string;
}

/** The columns of the proxy log, named by the line at the top of the file (the W3C extended log format). */
export const PROXY_FIELDS = '#Fields: date time c-ip cs-username cs-method cs-uri sc-status sc-bytes cs-categories sc-filter-result';

/** Where each source's log lives on the analyst workstation, what it is, and the line the file starts with, if any. */
export const LOG_FILES: Record<Source, { path: string; what: string; header?: string }> = {
  auth: { path: '/var/log/auth.log', what: 'Linux sign-ins, sudo and cron on web01 (syslog format)' },
  web: { path: '/var/log/access.log', what: 'Web server requests on web01 (combined log format)' },
  fw: { path: '/var/log/firewall.log', what: 'Edge firewall traffic: one name=value line per connection (srcip, dstip, dstport, action, sentbyte...)' },
  dns: { path: '/var/log/dns.log', what: 'Replies from the internal resolver dns01: client, name, record type, result code, seconds taken, 1 if cached, reply size' },
  proxy: { path: '/var/log/proxy.log', what: 'Web proxy requests made by staff (W3C extended format: the #Fields line names the columns; DENIED means blocked)', header: PROXY_FIELDS },
  edr: { path: '/var/log/edr.log', what: 'Endpoint detection and response: processes, files and registry on laptops' },
  win: { path: '/var/log/security.log', what: 'Windows security events from the domain controller dc01, as the SIEM shows them (EventCode and named fields)' },
  idp: { path: '/var/log/signin.log', what: 'Cloud identity provider sign-ins, one JSON object per line' },
  ids: { path: '/var/log/ids.log', what: 'Network intrusion detection on sensor01, which watches mirror ports on the floor 2 and server switches' },
};

export const DAY = '2026-11-05';

export const hms = (t: number) => {
  const s = Math.max(0, Math.floor(t));
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(Math.floor(s / 3600) % 24)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`;
};
export const iso = (t: number) => `${DAY}T${hms(t)}Z`;
const syslog = (t: number) => `Nov  5 ${hms(t)}`;
const clf = (t: number) => `[05/Nov/2026:${hms(t)} +0000]`;
/** "11/05/2026 02:05:12 AM": the 12-hour clock a SIEM shows Windows events with. */
const winTime = (t: number) => {
  const h = Math.floor(t / 3600) % 24;
  return `11/05/2026 ${String(h % 12 || 12).padStart(2, '0')}${hms(t).slice(2)} ${h < 12 ? 'AM' : 'PM'}`;
};

/**
 * A number that depends only on the text, for details a real line carries that the shift never chooses (a reply's
 * size, a session's length). Drawing them from the shift's random numbers would change every other event.
 */
function stable(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** "08:20" or "08:20:15" to seconds since midnight. */
export const at = (clock: string) => {
  const [h, m, s] = clock.split(':').map(Number);
  return h * 3600 + m * 60 + (s || 0);
};

const kv = (f: Record<string, string>) =>
  Object.entries(f).map(([k, v]) => (/[\s"]/.test(v) ? `${k}="${v.replace(/"/g, '\\"')}"` : `${k}=${v}`)).join(' ');

/** A key=value line, the format most of the lab's sources use. */
const kvEvent = (t: number, source: Source, host: string, f: Record<string, string>): Ev =>
  ({ t, source, host, f, raw: `${iso(t)} ${host} ${kv(f)}` });

// ── Linux auth log (web01) ────────────────────────────────────────────────

let pid = 2200;
/** Process ids restart for every build so a shift's logs come out the same each time. */
export const resetPids = () => { pid = 2200; };
const nextPid = () => (pid = pid >= 32000 ? 2200 : pid + 1 + (pid % 7));

export const auth = {
  failed(t: number, user: string, src: string, port: number, invalid: boolean, host = 'web01'): Ev[] {
    const p = nextPid();
    const out: Ev[] = [];
    if (invalid) out.push({
      t, source: 'auth', host, f: { prog: 'sshd', action: 'invalid_user', user, src, port: String(port) },
      raw: `${syslog(t)} ${host} sshd[${p}]: Invalid user ${user} from ${src} port ${port}`,
    });
    out.push({
      t, source: 'auth', host, f: { prog: 'sshd', action: 'failed', method: 'password', user, src, port: String(port) },
      raw: `${syslog(t)} ${host} sshd[${p}]: Failed password for ${invalid ? 'invalid user ' : ''}${user} from ${src} port ${port} ssh2`,
    });
    return out;
  },
  accepted(t: number, user: string, src: string, port: number, method: 'password' | 'publickey', host = 'web01'): Ev[] {
    const p = nextPid();
    return [
      { t, source: 'auth', host, f: { prog: 'sshd', action: 'accepted', method, user, src, port: String(port) },
        raw: `${syslog(t)} ${host} sshd[${p}]: Accepted ${method} for ${user} from ${src} port ${port} ssh2` },
      { t, source: 'auth', host, f: { prog: 'sshd', action: 'session_opened', user },
        raw: `${syslog(t)} ${host} sshd[${p}]: pam_unix(sshd:session): session opened for user ${user}(uid=${uid(user)}) by (uid=0)` },
    ];
  },
  closed(t: number, user: string, host = 'web01'): Ev {
    return { t, source: 'auth', host, f: { prog: 'sshd', action: 'session_closed', user },
      raw: `${syslog(t)} ${host} sshd[${nextPid()}]: pam_unix(sshd:session): session closed for user ${user}` };
  },
  sudo(t: number, user: string, command: string, host = 'web01'): Ev {
    return { t, source: 'auth', host, f: { prog: 'sudo', action: 'sudo', user, command },
      raw: `${syslog(t)} ${host} sudo: ${user.padStart(8)} : TTY=pts/0 ; PWD=/home/${user} ; USER=root ; COMMAND=${command}` };
  },
  cron(t: number, command: string, host = 'web01'): Ev {
    return { t, source: 'auth', host, f: { prog: 'CRON', action: 'cron', user: 'root', command },
      raw: `${syslog(t)} ${host} CRON[${nextPid()}]: (root) CMD (${command})` };
  },
};

const UIDS: Record<string, number> = { root: 0, deploy: 1001, 's.ito': 1002, 'l.moreau': 1003, 'p.harris': 1004, support2: 1005 };
const uid = (user: string) => UIDS[user] ?? 1100;

// ── Web server access log (web01) ─────────────────────────────────────────

export function web(t: number, src: string, method: string, path: string, status: number, bytes: number, ua: string, ref = '-'): Ev {
  return {
    t, source: 'web', host: 'web01',
    f: { src, method, path, status: String(status), bytes: String(bytes), ua },
    raw: `${src} - - ${clf(t)} "${method} ${path} HTTP/1.1" ${status} ${bytes} "${ref}" "${ua}"`,
  };
}

// ── Edge firewall: name=value traffic log ─────────────────────────────────

/** The service name the firewall gives a port; one it has no name for shows as "tcp/8080". */
const SERVICE: Record<number, string> = {
  21: 'FTP', 22: 'SSH', 23: 'TELNET', 25: 'SMTP', 53: 'DNS', 80: 'HTTP', 110: 'POP3', 143: 'IMAP', 443: 'HTTPS', 445: 'SMB', 3389: 'RDP', 5900: 'VNC',
};

/**
 * One connection through the edge firewall. A denied one is logged as it is refused; an allowed one when it ends,
 * with its length and the bytes each side sent: "close" for a TCP session, "accept" for UDP. `bytes` is what the
 * source sent, or with dir 'down' what came back to it (browsing downloads far more than it sends).
 */
export function fw(t: number, action: 'allow' | 'deny', src: string, spt: number, dst: string, dpt: number, bytes: number, proto = 'tcp', dir: 'up' | 'down' = 'up'): Ev {
  const f: Record<string, string> = {
    srcip: src, srcport: String(spt), dstip: dst, dstport: String(dpt), proto: proto === 'udp' ? '17' : '6',
    action: action === 'deny' ? 'deny' : proto === 'udp' ? 'accept' : 'close', service: SERVICE[dpt] ?? `${proto}/${dpt}`,
  };
  if (action === 'allow') {
    const k = stable(`${t}${src}${spt}${dst}`);
    const other = Math.round(bytes * 0.02) + 180 + (k % 320);
    const [sent, rcvd] = dir === 'up' ? [bytes, other] : [other, bytes];
    f['duration'] = String(Math.max(1, Math.round(Math.max(sent, rcvd) / 2_000_000)) + (k % 5));
    f['sentbyte'] = String(sent);
    f['rcvdbyte'] = String(rcvd);
  }
  const shown = Object.entries(f).map(([key, v]) => (key === 'action' || key === 'service' ? `${key}="${v}"` : `${key}=${v}`)).join(' ');
  return { t, source: 'fw', host: 'fw-edge', f, raw: `date=${DAY} time=${hms(t)} devname="fw-edge" ${shown}` };
}

// ── DNS resolver replies ──────────────────────────────────────────────────

/**
 * The resolver's reply log: who asked, the name (ending in a dot), its type and class, the result code, the seconds
 * it took, 1 if the answer came from the cache, and the reply's size. `answer` only sizes the reply: like real
 * resolver logs, the line does not show it.
 */
export function dns(t: number, client: string, query: string, qtype: string, answer: string, rcode = 'NOERROR'): Ev {
  const k = stable(`${t}${client}${query}`);
  const local = /(^|\.)fernco\.example$/.test(query) && rcode === 'NOERROR';
  const cached = local || (qtype === 'A' && rcode === 'NOERROR' && k % 3 === 0);
  const took = cached ? '0.000000' : rcode === 'SERVFAIL' ? (3 + (k % 90) / 1000).toFixed(6) : ((k % 160000 + 9000) / 1e6).toFixed(6);
  const size = (rcode === 'NOERROR' ? 48 + query.length + (answer === '-' ? 0 : answer.length + 12) : rcode === 'NXDOMAIN' ? 90 + query.length : 30 + query.length) + (k % 6);
  return {
    t, source: 'dns', host: 'dns01', f: { client, query, qtype, rcode },
    raw: `${syslog(t)} dns01 unbound: [812:0] reply: ${client} ${query}. ${qtype} IN ${rcode} ${took} ${cached ? 1 : 0} ${size}`,
  };
}

/** A network intrusion detection event from sensor01. */
export function ids(t: number, f: Record<string, string>): Ev {
  return kvEvent(t, 'ids', 'sensor01', f);
}

/** A proxy log line in the W3C extended format, its columns in the order PROXY_FIELDS names them. */
export function proxy(t: number, user: string, src: string, method: string, url: string, status: number, bytes: number, category: string, action = 'allowed'): Ev {
  const result = action === 'blocked' ? 'DENIED' : 'OBSERVED';
  return {
    t, source: 'proxy', host: 'proxy01',
    f: { c_ip: src, cs_username: user || '-', cs_method: method, cs_uri: url, sc_status: String(status), sc_bytes: String(bytes), cs_categories: category, sc_filter_result: result },
    raw: `${DAY} ${hms(t)} ${src} ${user || '-'} ${method} ${url} ${status} ${bytes} ${category} ${result}`,
  };
}

export function edr(t: number, host: string, f: Record<string, string>): Ev {
  return kvEvent(t, 'edr', host, f);
}

const WIN_MESSAGE: Record<string, string> = {
  '4624': 'An account was successfully logged on.',
  '4625': 'An account failed to log on.',
  '4634': 'An account was logged off.',
  '4720': 'A user account was created.',
  '4722': 'A user account was enabled.',
  '4728': 'A member was added to a security-enabled global group.',
};

/**
 * A Windows security event from dc01, as a SIEM shows it: time, EventCode, Windows' own message, then the named
 * fields that event carries. Takes the short form the shifts write ({ EventID, user, src, logon_type, target, member, group }).
 */
export function win(t: number, e: Record<string, string>): Ev {
  const code = e['EventID'];
  const f: Record<string, string> = { EventCode: code, Message: WIN_MESSAGE[code] };
  if (code === '4720' || code === '4722' || code === '4728') {
    Object.assign(f, { Subject_Account_Name: e['user'], Subject_Account_Domain: 'FERNCO' });
    if (code === '4728') Object.assign(f, { Member_Name: e['member'], Group_Name: e['group'] });
    else Object.assign(f, { Target_Account_Name: e['target'], Target_Account_Domain: 'FERNCO' });
  } else {
    Object.assign(f, { Account_Name: e['user'], Account_Domain: 'FERNCO', Logon_Type: e['logon_type'] ?? '3' });
    if (code !== '4634') f['Source_Network_Address'] = e['src'];
    if (code === '4625') f['Failure_Reason'] = 'Unknown user name or bad password.';
  }
  return { t, source: 'win', host: 'dc01', f, raw: `${winTime(t)} ${kv(f)}` };
}

/** A cloud identity provider sign-in: one JSON object per line, as these services export them. */
export function idp(t: number, f: Record<string, string>): Ev {
  const all = { event: 'sign_in', ...f };
  return { t, source: 'idp', host: 'idp', f: all, raw: JSON.stringify({ time: iso(t), ...all }) };
}
