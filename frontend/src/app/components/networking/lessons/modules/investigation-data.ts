import { LessonBody } from '../../networking.model';
import { decide, exam, h, mcq, p, recap, table, trap, tryIt, words } from '../dsl';
import { handsOn, wordsFrom } from '../hands-on';

export const INVESTIGATION_DATA: LessonBody = {
  goals: [
    'Follow one incident through every log it touches, and say what each source adds',
    'Read a real line from firewall, application, endpoint, operating system (OS) security, intrusion detection and prevention system (IDS/IPS) and network logs',
    'Read email headers and file metadata to answer who, when and where',
    'Pick the right data source for a question: logs, NetFlow, vulnerability scans, reports, dashboards or packet captures',
  ],
  blocks: [
    recap('Networking lesson 8 showed what attacks look like in logs, lesson 12 taught packet captures, and the 4.4 module covered collecting logs in a security information and event management (SIEM) system. This module is about choosing the source that answers an investigator\'s question.'),
    words(
      ['Log', 'A timestamped record of an event'],
      ['Metadata', 'Data about data, such as a file\'s author and dates or an email\'s sending servers'],
      ['Syslog', 'The standard way network devices and Linux systems send log messages to a central server'],
      ['Event ID', 'The number Windows gives each kind of security event: 4625 is a failed sign-in, 4624 a successful one'],
      ['NetFlow', 'A record of each conversation (addresses, ports, bytes, times) without its content'],
      ['Email header', 'The lines above an email\'s body: sender, recipients, and a Received line added by every server it passed'],
      ['Dashboard', 'A live screen of charts and counts summarizing security data'],
      ...wordsFrom('logs', 'SIEM', 'Correlation', 'Password spraying', 'Beaconing', 'Exfiltration', 'Packet capture'),
      ...wordsFrom('linux', '`sudo`', '`grep`', '`|` (pipe)', '`sort | uniq -c`', '`head` and `tail`', '`ss -tuln`', '`ps aux` and `kill`', 'Heuristic detection', 'Source of infection'),
    ),

    h('One incident, every log', { objective: '4.9', keep: 'No single log tells the story: headers show the sender, firewall the download, endpoint what ran, OS security who signed in, IDS the attack, NetFlow how much left.' }),
    p('Tuesday at Fernco, R Garcia in accounts opens an invoice email. Each step leaves a record in a different place; the investigation stitches them back together by **time** and **address**.'),
    {
      type: 'sequence', title: 'The invoice email, as the logs saw it',
      steps: [
        { from: 'Attacker', to: 'Mail gateway', label: 'Email from billing@fernco-invoices.example',
          note: '**Email metadata**: the header\'s Received lines show it came from `203.0.113.45`, and the authentication result says `spf=fail`. The look-alike domain is not Fernco\'s.' },
        { from: 'Laptop', to: 'Firewall', label: 'Download invoice_0412.zip',
          note: '**Firewall or proxy log**: `09:41:20 ALLOW TCP 10.0.4.14:53110 -> 192.0.2.44:443`. It proves the laptop fetched something, not what it was.' },
        { from: 'Mail client', to: 'Laptop', label: 'Opens invoice_0412.pdf.exe',
          note: '**Endpoint log** (endpoint detection and response, EDR): the process, its parent (the mail client) and the file it wrote. Only the device itself sees this.' },
        { from: 'Laptop', to: 'File server', label: 'Sign in as rgarcia',
          note: '**OS security log** on the file server: event `4624`, a successful sign-in for rgarcia from `10.0.4.14` at 09:44, the first time ever from that laptop to that server.' },
        { from: 'Laptop', to: 'Firewall', label: 'Calls out every 60 seconds',
          note: '**IDS/IPS log**: `ET TROJAN beacon to 203.0.113.9` matched a signature. **NetFlow** adds the size: 4 KB out each minute, then 380 MB at 10:20.' },
      ],
    },
    exam('Questions give you one fact and ask for the source that adds the **next** fact. "The alert names a laptop; what ran on it?" is the **endpoint** log. "We know the laptop connected; how much left?" is **NetFlow**.'),

    h('What each log looks like', { objective: '4.9', keep: 'Firewall logs: allowed and blocked connections. Application logs: what users did in an app. Endpoint logs: processes, files and alerts on a device. OS-specific security logs: sign-ins and privilege use. IDS/IPS logs: matched attacks. Network logs: device events and traffic records.' }),
    p('Log lines look cryptic, but most carry the same few pieces: **when**, **what happened**, **who or what** did it, **from where** and **to where**. Each line below is taken apart piece by piece.'),
    {
      type: 'logs',
      items: [
        {
          pattern: '**Firewall log**: did the traffic get through, to where, and on which port?',
          source: 'Perimeter firewall',
          log: ['10:02:44 DENY TCP 198.51.100.61:50433 -> 10.0.2.10:3389'],
          parts: [
            { log: '10:02:44', means: 'When, to the second. Matching times across different logs is how you follow one event through all of them.' },
            { log: 'DENY', means: 'What the firewall did: **blocked** it. A line for traffic let through says ALLOW (some firewalls write ACCEPT).' },
            { log: 'TCP', means: 'The transport: this was a TCP connection attempt.' },
            { log: '198.51.100.61:50433', means: 'The **source**, who sent it: a public internet address, then the random high port its computer picked for this one connection.' },
            { log: '->', means: 'Toward.' },
            { log: '10.0.2.10:3389', means: 'The **destination**: a server on the inside network (10. addresses are private), on port **3389**, Remote Desktop Protocol (RDP).' },
          ],
          is: '**So:** someone on the internet tried to open a Remote Desktop session on an inside server, and the firewall blocked it.',
        },
        {
          pattern: '**Application log**: what did the user do inside the app?',
          source: 'Payroll app log',
          log: ['2026-11-18 09:50:12 user=rgarcia action=export report=payroll rows=4120'],
          parts: [
            { log: '2026-11-18 09:50:12', means: 'When: the date, then the time.' },
            { log: 'user=rgarcia', means: 'Who: the account that did it. Many logs write **name=value** pairs: the word before the = says what the value after it is.' },
            { log: 'action=export', means: 'What they did: **exported**, that is, downloaded a copy out of the app.' },
            { log: 'report=payroll', means: 'What they exported: the payroll report.' },
            { log: 'rows=4120', means: 'How much: 4,120 rows, about one per employee.' },
          ],
          is: '**So:** rgarcia downloaded the whole payroll report. Normal for someone who runs payroll; a sign of data theft for anyone else.',
        },
        {
          pattern: '**Endpoint log**: what ran on this machine, and what started it?',
          source: 'Endpoint agent on pc-14',
          log: ['process=invoice_0412.pdf.exe parent=mailclient.exe path=C:\\Users\\rgarcia\\Downloads'],
          parts: [
            { log: 'process=invoice_0412.pdf.exe', means: 'What ran. The name **ends in `.exe`**, so it is a program, not a document: the `.pdf` in the middle is a disguise.' },
            { log: 'parent=mailclient.exe', means: 'What started it, called the **parent** process: here the email app. So it was opened straight from an email attachment.' },
            { log: 'path=C:\\Users\\rgarcia\\Downloads', means: 'Where the file sat on disk: rgarcia\'s Downloads folder.' },
          ],
          is: '**So:** rgarcia opened an email attachment that was a program dressed up as an invoice. A program started by the email app is a classic sign of phishing.',
        },
        {
          pattern: '**OS-specific security log** (Windows): who signed in or failed, and who gained admin rights?',
          source: 'Windows Security log',
          log: ['EventID 4625 Account: admin Source: 203.0.113.50 Failure: bad password'],
          parts: [
            { log: 'EventID 4625', means: 'Windows gives each kind of event a number. **4625 is a failed sign-in**; the table below lists the numbers worth knowing.' },
            { log: 'Account: admin', means: 'The account someone tried to sign in as.' },
            { log: 'Source: 203.0.113.50', means: 'The address the attempt came from.' },
            { log: 'Failure: bad password', means: 'Why it failed: the account exists, but the password was wrong.' },
          ],
          is: '**So:** someone at 203.0.113.50 tried to sign in as admin with the wrong password. One is a typo; hundreds in a few minutes is a brute-force attack.',
        },
        {
          pattern: '**OS-specific security log** (Linux): the same question on a Linux server.',
          source: '/var/log/auth.log',
          log: ['sshd[5388]: Accepted password for mlee from 198.51.100.23'],
          parts: [
            { log: 'sshd', means: 'The program that wrote the line: the Secure Shell (SSH) server, which handles remote sign-ins. The d stands for daemon, the Linux word for a background service.' },
            { log: '[5388]', means: 'Its process ID (PID): the number Linux gave this running copy of sshd.' },
            { log: 'Accepted password', means: 'The sign-in **worked**, using a password rather than a key. A wrong password writes `Failed password` instead.' },
            { log: 'for mlee', means: 'The account.' },
            { log: 'from 198.51.100.23', means: 'The address it came from.' },
          ],
          is: '**So:** someone signed in to this server as mlee, with mlee\'s password, from 198.51.100.23. If mlee never connects from there, the password may be stolen.',
        },
        {
          pattern: '**IDS/IPS log**: which attack was tried, and was it stopped?',
          source: 'IPS alert',
          log: ['[1:2019401] SQL injection attempt 203.0.113.77 -> 10.0.2.10:443 action=blocked'],
          parts: [
            { log: '[1:2019401]', means: 'The **signature** (rule) that matched, by number, so you can look up exactly what it checks for.' },
            { log: 'SQL injection attempt', means: 'The signature\'s name, which is the attack it recognized: Structured Query Language (SQL) injection, database commands hidden in what someone types into a website.' },
            { log: '203.0.113.77 -> 10.0.2.10:443', means: 'From an internet address to the inside server on port 443: its Hypertext Transfer Protocol Secure (HTTPS) website.' },
            { log: 'action=blocked', means: 'What happened: **blocked**. Only an IPS can block, because it sits in the path of the traffic. An IDS only watches, so its line would say alert.' },
          ],
          is: '**So:** an internet address tried SQL injection on the company website, and the IPS stopped it. Still check whether the same address tried anything the signatures missed.',
        },
        {
          pattern: '**Network log** from the Dynamic Host Configuration Protocol (DHCP) server: which device had this address at that time?',
          source: 'DHCP server log',
          log: ['DHCPACK 10.0.4.14 to aa:bb:cc:12:34:56 (pc-14)'],
          parts: [
            { log: 'DHCPACK', means: 'DHCP Acknowledge, the last step of Discover, Offer, Request, Acknowledge (DORA): the server confirms the address is now this device\'s.' },
            { log: '10.0.4.14', means: 'The Internet Protocol (IP) address handed out.' },
            { log: 'to aa:bb:cc:12:34:56', means: 'Who got it: the device\'s media access control (MAC) address, the fixed hardware address of its network card.' },
            { log: '(pc-14)', means: 'The name the device gave itself.' },
          ],
          is: '**So:** from this moment, 10.0.4.14 was pc-14. Addresses change hands, so when another log shows only an IP address, the DHCP log for that time says which machine it was.',
        },
        {
          pattern: '**Network log** from the Domain Name System (DNS) server: which names did a device look up?',
          source: 'DNS server query log',
          log: ['client 10.0.4.14#53211: query: update-check.example.net IN A'],
          parts: [
            { log: 'client 10.0.4.14', means: 'Who asked: 10.0.4.14, which the DHCP line above says is pc-14.' },
            { log: '#53211', means: 'The random high port it asked from.' },
            { log: 'query: update-check.example.net', means: 'The name it looked up.' },
            { log: 'IN A', means: '`IN` means internet, and is on almost every lookup. `A` asks for the name\'s Internet Protocol version 4 (IPv4) address (an A record).' },
          ],
          is: '**So:** pc-14, the machine that ran the fake invoice, asked where update-check.example.net is. Malware finds its attacker\'s server by name, so a name nobody knows, looked up by an infected machine, is worth blocking even when the traffic after it is encrypted.',
        },
      ],
    },
    table(
      ['Windows event ID', 'Means', 'Watch for'],
      [
        ['4624', 'Successful sign-in', 'A sign-in at an odd hour or from an odd machine'],
        ['4625', 'Failed sign-in', 'Many in a row: brute force; one per account: spraying'],
        ['4672', 'Admin rights given at sign-in', 'An account that should never be admin'],
        ['4720', 'Account created', 'A new account nobody requested (persistence)'],
        ['4732', 'Added to a security group', 'A user added to Administrators'],
      ],
      { mono: [0] },
    ),
    p('A cloud provider\'s **control plane** audit log records every change to the account itself: who created, changed or deleted what. After an access key leaks, watch it for:'),
    table(
      ['Cloud audit log entry', 'What it may mean'],
      [
        ['Logging turned off, or a log trail deleted', 'An intruder hiding what comes next'],
        ['A storage or access policy with a `*` principal', 'Data opened to anyone on the internet'],
        ['An identity granting itself admin rights, or a new user or access key', 'Privilege escalation and a way back in'],
        ['Servers launched in a region the company never uses, or in unusual numbers', 'Cryptomining on the company\'s bill'],
        ['Any sign-in to the root account', 'It should almost never be used'],
      ],
    ),
    p('The hunt and the practice questions below name attacker techniques by the marks they leave. Most come from the 2.4 module; these are new, or look different in a log:'),
    table(
      ['Technique', 'What it does and leaves'],
      [
        ['**Fileless malware** (2.4)', 'Runs code in memory through PowerShell. **Endpoint log:** PowerShell with an encoded command (`-enc`), often started by `wmiprvse.exe`, the Windows Management Instrumentation (WMI) service'],
        ['**Domain generation algorithm (DGA)**', 'Malware makes up hundreds of random domain names a day and tries them until one answers. **DNS log:** one host looking up many nonsense names, most answered **NXDOMAIN** (no such domain)'],
        ['**Kerberoasting**', 'Asks the domain controller for Kerberos service tickets for service accounts, then cracks them offline to learn those accounts\' passwords. **Domain controller log:** event 4769 for many service accounts in minutes, often asking for weak Rivest Cipher 4 (RC4) encryption'],
        ['**Credential dumping**', 'Copies the memory of the Local Security Authority Subsystem Service (`lsass.exe`), the Windows process that holds signed-in users\' password hashes and tickets. **Endpoint log:** a memory dump of `lsass.exe`, for example by `rundll32` with `comsvcs.dll MiniDump`'],
        ['**Living off the land**', 'Uses tools already on the system, so there is no new program to catch. **Endpoint log:** built-in tools such as `certutil` or PowerShell downloading files from the internet'],
        ['**Inhibiting recovery**', 'Deletes the snapshots Windows keeps of files (volume shadow copies) and turns off recovery, just before ransomware encrypts. **Endpoint log:** `vssadmin` deleting the shadows, and `bcdedit` setting `recoveryenabled no`'],
        ['**Extensible Markup Language (XML) external entity (XXE) injection**', 'Uploads an XML document that tells the server\'s XML reader to fetch a local file or an internal address. **Web log:** a request body containing `<!DOCTYPE` and `SYSTEM "file:///etc/passwd"`'],
        ['**Lightweight Directory Access Protocol (LDAP) injection**', 'Types directory query characters such as `*`, `(` and `)` into a login or search box to change the query. **Web log:** a user name such as `*)(uid=*`'],
      ],
    ),
    trap('A **firewall ALLOW** line is not proof the traffic was safe, and a **DENY** is not proof of an attack. Firewalls judge addresses and ports, not content: the IDS/IPS and endpoint logs say whether it was malicious.'),
    ...handsOn('logs', 'Hunt through a night of events'),
    ...handsOn('logs', 'Practice: logs from the practice exam'),
    ...handsOn('linux', 'Read an attack in a log'),
    {
      type: 'cta', to: '/exam/drills/logs', icon: 'manage_search',
      label: 'Practice reading logs: log analysis drill',
      note: 'Endless log excerpts to read and name, one pattern at a time.',
    },

    h('Metadata: who, when and where', { objective: '4.9', keep: 'Read Received lines from the bottom up: the lowest is the first server. Trust only the lines your own servers added. SPF, DKIM and DMARC results say whether the sender\'s domain vouched for it. File metadata shows author, dates and sometimes location.' }),
    p('An email header for the invoice message. Each server adds its **Received** line at the top, so the oldest hop is at the bottom.'),
    table(
      ['Header line', 'What it tells you'],
      [
        ['Received: from mx1.fernco.example by mail.fernco.example; 09:38:12', 'Last hop: Fernco\'s own servers passing it inward. Trustworthy, because Fernco wrote it.'],
        ['Received: from mailer.fernco-invoices.example (203.0.113.45) by mx1.fernco.example; 09:38:10', 'The hop that matters: the address that actually handed the message to Fernco.'],
        ['Received: from laptop-77 (192.168.1.20) by mailer.fernco-invoices.example', 'Written by the sender\'s server, so it can be faked. A hint, not proof.'],
        ['Authentication-Results: spf=fail dkim=none dmarc=fail', 'Sender Policy Framework (SPF) failed: the domain did not authorize 203.0.113.45. DomainKeys Identified Mail (DKIM) found no signature, so Domain-based Message Authentication, Reporting and Conformance (DMARC) failed too.'],
        ['Reply-To: payments@quick-pay.example', 'Replies go somewhere other than the From address: a classic invoice fraud sign.'],
      ],
      { mono: [0] },
    ),
    p('The attachment and the target add two more clues. A file named **invoice.pdf.exe** has a **double extension**: Windows hides the last part by default, so it looks like a document but runs as a program. A message sent only to the chief executive is **whaling**, phishing aimed at the most senior people.'),
    p('Files carry metadata too. The invoice\'s ZIP listed an author of **admin**, a creation time two hours before the email, and a document template from another company. Photos can carry the global positioning system (GPS) location where they were taken.'),
    exam('"Trace the email to the server that sent it" means **email headers**, the metadata. "Was the sender\'s domain authorized?" means the **Sender Policy Framework (SPF)** result in those headers.'),

    h('Other data sources', { objective: '4.9', keep: 'Vulnerability scans show which weakness was open. Automated reports summarize on a schedule; dashboards show live status. NetFlow shows who talked to whom and how much, kept for months. Packet captures hold the full content, but only where and when they were recording.' }),
    table(
      ['Source', 'Useful for'],
      [
        ['**Vulnerability scans**', 'Showing whether the system the attacker used had a known flaw at the time'],
        ['**Automated reports**', 'Scheduled summaries from the SIEM or scanners, such as weekly failed sign-ins, for trends and compliance'],
        ['**Dashboards**', 'A live overview that shows a spike or an unusual pattern at a glance, where an investigation often starts'],
        ['**Packet captures**', 'The full content of traffic: exactly what was sent, which no log can show'],
      ],
    ),
    table(
      ['', 'NetFlow', 'Packet capture'],
      [
        ['Records', 'Addresses, ports, bytes, start and end time', 'Every byte, content included'],
        ['Size for a day of traffic', 'Small: kept for months', 'Huge: kept for hours or days'],
        ['Encrypted traffic (Hypertext Transfer Protocol Secure, HTTPS)', 'Still shows who, when and how much', 'Shows the same, but not the content'],
        ['Answers', '"How much data went to 203.0.113.9 last month?"', '"Exactly which file was sent at 10:20?"'],
      ],
    ),
    trap('A packet capture only holds what crossed **that point** while it was **recording**. For older events or other segments, rely on logs and NetFlow.'),
    tryIt(['captures', 'Try it: five captures']),

    h('Tracing an attack from host to host', { objective: '4.9', keep: 'Source of infection: the attack\'s first step. Infected: the same thing, after a connection from the source. Clean: blocked it, never got it, or just busy. Follow one address or account through every hop; judge other flows by size, time and destination.' }),
    p('An investigation hands you several hosts and their logs, and asks where the attack began, where it spread and which traffic was part of it. Every host gets one of three verdicts:'),
    table(
      ['Verdict', 'What you find on the host', 'Example'],
      [
        ['**Source of infection**', 'The attack\'s first step, before it shows up anywhere else: the exploit request, the macro, the first download. Often next to an old, unpatched version that explains how it got in', 'A web server running an old plugin version, with the exploit request in its log at 01:12'],
        ['**Infected**', 'The same thing the source has (the same cryptocurrency miner, beacon or dropped file), appearing after a connection or sign-in from the source or another infected host', 'A server running the same miner a few minutes after the shared deploy account signed in from the source'],
        ['**Clean**', 'No sign of the attack: endpoint protection blocked the file, or the connection never arrived, for example because the host has its own key or a firewall rule stopped it. A busy host doing its normal job is still clean', 'A build server at 100% processor every night because that is when builds run'],
      ],
    ),
    p('Flows are judged the same way. Start from the one fact you are sure of, such as the attacker\'s address or a stolen account, and follow it: where the account normally signs in from, where it signed in from this time, and everywhere it went next. Then judge the remaining flows by size, time and destination. A normal port proves nothing: 18 GB leaving a database server for the internet at 03:00 is theft even on port 443.'),
    ...handsOn('linux', 'Investigate a network'),

    h('Choose the source', { objective: '4.9', keep: 'Ask what the next question is, then go to the one source that records it: content needs a capture, volume needs NetFlow, a process needs the endpoint, a sign-in needs the OS security log, a sender needs the headers.' }),
    decide('The Tuesday invoice investigation', [
      {
        situation: 'The security operations center (SOC) dashboard shows a spike in outbound traffic from 10.0.4.14 at 10:20. You need to know which device that is.',
        question: 'Where do you look first?',
        options: [
          { text: 'The DHCP log, for which device held 10.0.4.14 at 10:20', best: true, feedback: 'Right. Addresses change; DHCP records which media access control (MAC) address (pc-14) leased it at that time.' },
          { text: 'A packet capture of the internet link', feedback: 'A capture shows content, but the question is which device owns an address. And it only exists if one was running.' },
          { text: 'The vulnerability scan from last week', feedback: 'A scan lists weaknesses, not which device used an address at 10:20.' },
        ],
      },
      {
        situation: 'pc-14 belongs to R Garcia. EDR is installed on it.',
        question: 'Which source shows what started the outbound traffic?',
        options: [
          { text: 'The firewall log', feedback: 'The firewall saw the connection leave, but not the program behind it.' },
          { text: 'The endpoint log on pc-14', best: true, feedback: 'Right. EDR records the process (invoice_0412.pdf.exe), its parent (the mail client) and the files it touched.' },
          { text: 'The application log of the payroll app', feedback: 'That shows what users did inside payroll, not what ran on the laptop.' },
        ],
      },
      {
        situation: 'Legal asks how much data left for 203.0.113.9 since Sunday. No packet capture was running.',
        question: 'Which source answers it?',
        options: [
          { text: 'NetFlow records from the edge router', best: true, feedback: 'Right. NetFlow keeps addresses and byte counts for months, even for encrypted traffic: 380 MB at 10:20 plus 4 KB a minute.' },
          { text: 'The IDS log', feedback: 'The IDS names the beacon signature, but does not total the bytes sent.' },
          { text: 'The OS security log on pc-14', feedback: 'That records sign-ins and privilege use on the laptop, not network volume.' },
        ],
      },
      {
        situation: 'The chief information security officer (CISO) wants to know whether the attacker used rgarcia\'s account anywhere else.',
        question: 'What do you search?',
        options: [
          { text: 'Email headers of the invoice', feedback: 'They trace the message, not where the account signed in later.' },
          { text: 'The dashboard\'s traffic chart', feedback: 'A chart shows volume, not which account signed in where.' },
          { text: 'OS security logs (4624 events) for rgarcia across all servers, in the SIEM', best: true, feedback: 'Right. Successful sign-ins for that account from pc-14 show every server it reached: the lateral movement.' },
        ],
      },
    ], 'Each answer leads to the next question.'),
  ],
  check: [
    mcq('An investigator needs to know exactly what data was sent to an attacker\'s server, not just that a connection happened. Which source can show this?',
      'A packet capture', ['A firewall log', 'NetFlow records', 'A dashboard'],
      'Only a packet capture holds the content; logs and NetFlow record that a connection happened.'),
    mcq('Which source answers "which program started on the laptop just before the alert"?',
      'Endpoint logs', ['Firewall logs', 'DNS logs', 'An automated weekly report'],
      'Endpoint logs, often from EDR, record processes started and files changed on the device.'),
    mcq('A phishing email must be traced to the server that handed it to the company. Which header line should the investigator trust MOST?',
      'The Received line added by the company\'s own mail server', ['The From line naming the sender', 'The lowest Received line in the header', 'The Reply-To line chosen by the sender'],
      'Only lines your own servers wrote cannot be forged by the sender. From, Reply-To and the sender\'s own Received lines are all written by the attacker.'),
    mcq('Which log shows that a user account was added to the administrators group on a Windows server?',
      'The Windows Security event log', ['The firewall log', 'The web proxy log', 'A packet capture of the internet link'],
      'OS-specific security logs record sign-ins and changes to privileges, such as group membership (event 4732).'),
  ],
};
