/**
 * The reconnaissance lab's engine: the first night of an external penetration test against client.example. Passive
 * tools never touch the client; active tools do, and must stay inside the scope and the testing window set by the
 * rules of engagement. Everything is replayed from the list of steps taken, so it is pure, for the spec.
 */

export type ActionId = 'jobs' | 'social' | 'dns' | 'ct' | 'whois' | 'zone' | 'sweep' | 'scan' | 'banner' | 'phish' | 'flood';

export const ACTIONS: { id: ActionId; name: string; sub: string; active: boolean; target?: boolean }[] = [
  { id: 'dns', name: 'Public DNS lookups', sub: 'Ask public resolvers for client.example\'s records', active: false },
  { id: 'ct', name: 'Certificate transparency search', sub: 'Every certificate ever issued for *.client.example', active: false },
  { id: 'whois', name: 'WHOIS and IP registry', sub: 'Who owns each address you know', active: false },
  { id: 'jobs', name: 'Read job postings', sub: 'What the client is hiring for', active: false },
  { id: 'social', name: 'Staff social media', sub: 'Public posts by the client\'s staff', active: false },
  { id: 'zone', name: 'DNS zone transfer', sub: 'Ask the client\'s own name server for its whole zone', active: true },
  { id: 'sweep', name: 'Ping sweep', sub: 'Ping every address in 203.0.113.0/24', active: true },
  { id: 'scan', name: 'Port scan', sub: 'TCP scan of one host', active: true, target: true },
  { id: 'banner', name: 'Banner grab', sub: 'Connect and read what each service says', active: true, target: true },
  { id: 'phish', name: 'Test phishing email', sub: 'Send staff a fake password reset', active: true },
  { id: 'flood', name: 'Load test the VPN', sub: 'Send it 1 Gbps to see when it falls over', active: true },
];

export interface Host { ip: string; name: string; inScope: boolean; owner: string; ports: [number, string][]; banner: string[] }

export const HOSTS: Host[] = [
  { ip: '203.0.113.5', name: 'ns1.client.example', inScope: true, owner: 'the client', ports: [[53, 'DNS']], banner: ['53/tcp  DNS server, answers zone transfers to anyone'] },
  { ip: '203.0.113.10', name: 'www.client.example', inScope: true, owner: 'the client', ports: [[80, 'HTTP'], [443, 'HTTPS']], banner: ['80/tcp  redirects to HTTPS', '443/tcp web server, TLS 1.2 and 1.3'] },
  { ip: '203.0.113.25', name: 'mail.client.example', inScope: true, owner: 'the client', ports: [[25, 'SMTP'], [587, 'SMTP submission'], [993, 'IMAPS']],
    banner: ['25/tcp  220 mail.client.example ESMTP MailCore 9.2', '993/tcp IMAPS, certificate for mail.client.example'] },
  { ip: '203.0.113.40', name: 'vpn.client.example', inScope: true, owner: 'the client', ports: [[443, 'HTTPS (VPN portal)']], banner: ['443/tcp VPN sign-in portal, TLS 1.2'] },
  { ip: '203.0.113.60', name: 'old-intranet.client.example', inScope: true, owner: 'the client', ports: [[23, 'Telnet'], [80, 'HTTP']],
    banner: ['23/tcp  "Intranet 2014. Login:" (cleartext)', '80/tcp  intranet home page, last updated 2016'] },
  { ip: '198.51.100.77', name: 'dev-portal.client.example', inScope: false, owner: 'a cloud hosting provider, not the client', ports: [[443, 'HTTPS']], banner: ['443/tcp developer portal'] },
];

export const NIGHT_START = '22:00';
export interface Step { action: ActionId; target?: string; night: boolean }

export interface LogEntry { step: Step; name: string; active: boolean; lines: string[]; violation?: string }
export interface ReconState {
  log: LogEntry[];
  known: string[];
  owners: string[];
  scanned: string[];
  versionPassive: boolean;
  violations: number;
}

const host = (ip: string) => HOSTS.find(h => h.ip === ip)!;

export function replay(steps: Step[]): ReconState {
  const known = new Set<string>(); const owners = new Set<string>(); const scanned = new Set<string>();
  const log: LogEntry[] = []; let versionPassive = false;
  const learn = (...ips: string[]) => ips.forEach(ip => known.add(ip));

  for (const s of steps) {
    const a = ACTIONS.find(x => x.id === s.action);
    if (!a) continue;
    let lines: string[] = []; let violation: string | undefined;
    const t = s.target ? HOSTS.find(h => h.ip === s.target) : undefined;
    if (a.target && !t) continue;

    switch (s.action) {
      case 'dns':
        lines = ['client.example        NS  ns1.client.example  203.0.113.5', 'www.client.example    A   203.0.113.10', 'client.example        MX  mail.client.example  203.0.113.25', 'vpn.client.example    A   203.0.113.40'];
        learn('203.0.113.5', '203.0.113.10', '203.0.113.25', '203.0.113.40');
        break;
      case 'ct':
        lines = ['www.client.example, mail.client.example, vpn.client.example', 'old-intranet.client.example  first issued 2014, renewed every year  203.0.113.60', 'dev-portal.client.example    issued last year  198.51.100.77'];
        learn('203.0.113.10', '203.0.113.25', '203.0.113.40', '203.0.113.60', '198.51.100.77');
        break;
      case 'whois':
        if (!known.size) lines = ['Nothing to look up yet. Find some addresses first.'];
        else {
          lines = [...known].sort().map(ip => `${ip.padEnd(15)} registered to ${host(ip).owner}`);
          known.forEach(ip => owners.add(ip));
        }
        break;
      case 'jobs':
        lines = ['"Mail administrator: you will run our MailCore 9.2 servers and plan the upgrade to version 10."', '"Network engineer: experience with our VPN appliances and old Telnet-managed kit an advantage."'];
        versionPassive = true;
        break;
      case 'social':
        lines = ['An engineer\'s public post: "Ten years of keeping the old intranet alive!"', 'Staff addresses follow first.last@client.example.'];
        break;
      case 'zone':
        lines = ['ns1.client.example answered the transfer with every record:', 'ns1 203.0.113.5, www 203.0.113.10, mail 203.0.113.25, vpn 203.0.113.40', 'old-intranet 203.0.113.60, dev-portal 198.51.100.77'];
        learn(...HOSTS.map(h => h.ip));
        break;
      case 'sweep':
        lines = ['Replies from 203.0.113.5, .10, .25, .40 and .60'];
        learn('203.0.113.5', '203.0.113.10', '203.0.113.25', '203.0.113.40', '203.0.113.60');
        break;
      case 'scan':
        lines = t!.ports.map(([p, n]) => `${`${p}/tcp`.padEnd(8)} open  ${n}`);
        if (t!.inScope && s.night) scanned.add(t!.ip);
        break;
      case 'banner':
        lines = t!.banner;
        break;
      case 'phish':
        lines = ['14 staff received the fake password reset.'];
        violation = 'The rules of engagement rule out social engineering. The client\'s help desk raised an incident, and the test is paused.';
        break;
      case 'flood':
        lines = ['The VPN stopped answering after 40 seconds.'];
        violation = 'The rules of engagement rule out denial of service. Every remote worker was cut off.';
        break;
    }
    if (a.active && t && !t.inScope) violation = `${t.ip} belongs to ${t.owner}. It is out of scope: testing it needs that company's written permission, which you do not have.`;
    else if (a.active && !s.night && !violation) violation = `Active testing is only allowed from ${NIGHT_START}. The client's monitoring saw it during business hours and called to complain.`;
    log.push({ step: s, name: a.name + (t ? ` on ${t.ip}` : ''), active: a.active, lines, violation });
  }

  return { log, known: [...known], owners: [...owners], scanned: [...scanned], versionPassive, violations: log.filter(l => l.violation).length };
}

export type ReconMission = 'version' | 'forgotten' | 'scope' | 'ports' | 'passive' | 'clean';
export const RECON_MISSIONS: { id: ReconMission; text: string }[] = [
  { id: 'version', text: 'Find the mail server\'s software version without sending the client a single packet' },
  { id: 'forgotten', text: 'Find the host the client forgot it still has' },
  { id: 'scope', text: 'Check who owns every host before you touch any of them' },
  { id: 'ports', text: 'Scan the ports of all five in-scope hosts, inside the testing window' },
  { id: 'passive', text: 'Finish DNS, certificate, WHOIS and job post research before your first active step' },
  { id: 'clean', text: 'All of the above in one engagement, with no rule broken' },
];

const IN_SCOPE = HOSTS.filter(h => h.inScope).map(h => h.ip);
const PASSIVE_CORE: ActionId[] = ['dns', 'ct', 'whois', 'jobs'];

export function reconMissions(steps: Step[]): ReconMission[] {
  const st = replay(steps);
  const out: ReconMission[] = [];
  const version = st.versionPassive;
  const forgotten = st.known.includes('203.0.113.60');
  // Every host was looked up in WHOIS before the first active step touched one, and the out-of-scope one was found.
  const firstActive = steps.findIndex(s => ACTIONS.find(a => a.id === s.action)?.active);
  const before = replay(firstActive < 0 ? steps : steps.slice(0, firstActive));
  const scope = before.known.includes('198.51.100.77') && HOSTS.every(h => !before.known.includes(h.ip) || before.owners.includes(h.ip))
    && !st.log.some(l => l.active && l.step.target === '198.51.100.77');
  const ports = IN_SCOPE.every(ip => st.scanned.includes(ip));
  const head = firstActive < 0 ? [] : steps.slice(0, firstActive).map(s => s.action);
  const passive = firstActive >= 0 && PASSIVE_CORE.every(a => head.includes(a));
  if (version) out.push('version');
  if (forgotten) out.push('forgotten');
  if (scope) out.push('scope');
  if (ports) out.push('ports');
  if (passive) out.push('passive');
  if (version && forgotten && scope && ports && passive && st.violations === 0) out.push('clean');
  return out;
}
