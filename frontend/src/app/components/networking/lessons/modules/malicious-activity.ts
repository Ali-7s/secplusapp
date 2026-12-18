import { LessonBody } from '../../networking.model';
import { decide, exam, h, mcq, p, recap, table, trap, tryIt, words } from '../dsl';
import { handsOn, wordsFrom } from '../hands-on';

export const MALICIOUS_ACTIVITY: LessonBody = {
  goals: [
    'Name the nine kinds of malware from what they do and the clues they leave',
    'Recognize physical, network, application, cryptographic and password attacks',
    'Read the indicators of malicious activity, from impossible travel to missing logs',
  ],
  blocks: [
    recap('Networking lesson 7 showed **Domain Name System (DNS)** and **Address Resolution Protocol (ARP) poisoning**, and lesson 8 showed how scans, floods, brute force, password spraying and impossible travel look in logs. The 2.2 and 2.3 modules covered how attackers get in and the weaknesses they use. This module names the attacks themselves and the signs they leave.'),
    words(
      ['Malware', 'Malicious software: any program written to harm, spy or take control'],
      ['Payload', 'What malware does once it runs, such as encrypting files'],
      ['Indicator', 'A sign in logs or behavior that something malicious may be happening'],
      ['Spoofing', 'Faking where something comes from, such as a false source Internet Protocol (IP) address'],
      ['Session token', 'The value a website gives you after sign-in, so it knows each request is yours'],
      ['Hash collision', 'Two different inputs that produce the same hash'],
      ...wordsFrom('malware', 'Persistence', 'Command and control (C2)', 'Signature', 'EDR', 'Allow list'),
      ...wordsFrom('attacks', 'Botnet', 'Reflection', 'Amplification', 'Resolver', 'ARP', 'HSTS', 'NTLM'),
      ...wordsFrom('app-attacks', 'Root', 'Vertical escalation', 'Horizontal escalation', 'Session cookie', 'Metadata service', 'Path traversal'),
    ),

    h('Malware', { objective: '2.4', keep: 'Virus: needs a person to run it. Worm: spreads by itself. Trojan: looks legitimate. Ransomware: encrypts and demands payment. Spyware and keyloggers: watch and steal. Rootkit: hides deep in the system. Logic bomb: waits for a trigger. Bloatware: unwanted preinstalled software.' }),
    table(
      ['Malware', 'What it does', 'Clue'],
      [
        ['**Ransomware**', 'Encrypts files and demands payment for the key', 'Files renamed with a new extension, a ransom note, mass file changes'],
        ['**Trojan** (Trojan horse)', 'Pretends to be useful software while doing harm. A remote access Trojan (RAT) gives the attacker control', 'A "free" tool, then outbound connections to an unknown server'],
        ['**Worm**', 'Spreads across the network by itself, with no one opening anything', 'Many hosts infected fast, scanning traffic between them'],
        ['**Virus**', 'Attaches to a file or program and spreads when a person runs it', 'Infection follows someone opening a file'],
        ['**Spyware**', 'Secretly watches activity and sends it to the attacker', 'Unexplained outbound data, browser changes'],
        ['**Keylogger**', 'Records every key pressed, capturing passwords', 'Accounts taken over after typing passwords on one machine'],
        ['**Backdoor**', 'A hidden way back in that skips the normal sign-in, left by malware, an attacker or a careless developer', 'A service listening on an odd port, an account nobody created'],
        ['**Logic bomb**', 'Waits for a trigger, such as a date or an account being deleted, then strikes', 'Damage at a set moment, often planted by an insider'],
        ['**Rootkit**', 'Hides deep in the operating system or firmware, with full control, and hides other malware', 'Security tools see nothing wrong, yet the system misbehaves'],
        ['**Bloatware**', 'Unneeded software preinstalled by the maker. Not malicious itself, but extra code to attack', 'Unknown apps on a new device'],
        ['**Adware**', 'Shows unwanted adverts, often bundled with free software. Antivirus tools call it a **potentially unwanted program (PUP)**: not quite malware, but nothing you want', 'Pop-ups, a changed home page, new browser extensions'],
      ],
    ),
    p('Two more names to know. A **bootkit** is a rootkit that infects the **master boot record (MBR)**, the first sector of a disk that starts the operating system, so it loads before any security tool; secure boot stops it. Malicious Office documents usually carry their code as **Visual Basic for Applications (VBA)** macros, which is why macros from the internet are blocked. And a **botnet**\'s infected machines need orders: older ones listened on **Internet Relay Chat (IRC)** channels, newer ones use web or DNS traffic.'),
    trap('A **virus** needs a person to run it; a **worm** does not. If the question says it spread overnight with nobody clicking anything, it is a worm.'),
    ...handsOn('malware', 'Investigate: six infected machines'),
    ...handsOn('malware', 'Investigate: the ones that hide'),
    ...handsOn('malware', 'Outbreak: what stops each one?'),
    ...handsOn('malware', 'Respond: a worm with a ransomware payload'),

    h('Physical attacks', { objective: '2.4', keep: 'Brute force breaks in by force. RFID cloning copies a badge from a short distance. Environmental attacks target power, cooling or fire systems to cause an outage.' }),
    table(
      ['Attack', 'What happens'],
      [
        ['**Brute force**', 'Forcing a way in physically: breaking a lock, a door or a window'],
        ['**Radio frequency identification (RFID) cloning**', 'Reading a badge\'s radio signal from close by, often from a pocket, and copying it onto a blank card'],
        ['**Environmental**', 'Attacking the building\'s systems, such as heating, ventilation and air conditioning (HVAC), power or fire suppression, so equipment overheats or shuts down'],
        ['**Card skimming**', 'A hidden reader fitted over a card slot, at a door, cash machine or till, copying each card as it is used'],
      ],
    ),
    tryIt(['security-concepts', 'Secure the site']),

    h('Network attacks', { objective: '2.4', keep: 'Reflected DDoS spoofs the victim\'s address so replies hit the victim; amplified DDoS sends small requests that get huge replies. On-path attackers sit between two parties. Credential replay reuses captured credentials or hashes. Wireless attacks fake or jam access points.' }),
    table(
      ['Attack', 'What happens'],
      [
        ['**Distributed denial of service (DDoS)**', 'Many machines, usually a botnet, flood a target until it cannot serve real users. A **denial of service (DoS)** from one machine is easier to block'],
        ['**Reflected**', 'The attacker sends requests with the **victim\'s** address as the source, so servers send their replies to the victim'],
        ['**Amplified**', 'Each small request triggers a much larger reply, such as a DNS query returning a huge answer, multiplying the flood. Usually combined with reflection'],
        ['**DNS attacks**', 'Poisoning a DNS cache with false answers, hijacking a domain\'s registration, or abusing DNS for amplification or tunneling data out'],
        ['**Wireless**', 'An **evil twin** copies a real network\'s name; a **rogue access point** is plugged in without approval; **deauthentication** knocks users off so they reconnect to the attacker; **wireless jamming** drowns the signal'],
        ['**On-path** (man-in-the-middle attack)', 'The attacker sits between two parties, reading or changing traffic, for example after ARP poisoning'],
        ['**Credential replay**', 'Reusing captured credentials, a session token or a password hash (pass-the-hash) to sign in as the victim, without knowing the password'],
        ['**Malicious code**', 'Harmful scripts and macros, including fileless malware that runs only in memory using built-in tools'],
      ],
    ),
    p('When a flood is too big for the victim\'s own link, the provider steps in. A **remotely triggered black hole (RTBH)** tells the provider\'s routers to drop all traffic for the attacked address at the edge of their network, which saves everything else at the cost of the target going dark. Scrubbing services are gentler: they filter the flood and pass the clean traffic on.'),
    ...handsOn('attacks', 'DDoS: take it down, then keep it up'),
    ...handsOn('attacks', 'DNS attacks: find where the lie comes from'),
    ...handsOn('attacks', 'On-path: ARP poisoning on the office LAN'),
    ...handsOn('attacks', 'Credential replay: reuse what you captured'),

    h('Application attacks', { objective: '2.4', keep: 'Injection makes input run as a command. Buffer overflow writes past memory limits. Replay reuses a valid request or token. Privilege escalation gains higher rights. Forgery tricks a browser (CSRF) or server (SSRF) into sending a request. Directory traversal uses ../ to escape a folder.' }),
    table(
      ['Attack', 'What happens', 'Clue'],
      [
        ['**Injection**', 'Input is run as a command: Structured Query Language (SQL) injection against a database, command injection against the operating system, memory injection into a running program', '\' OR 1=1 or ; rm in a form field or log'],
        ['**Buffer overflow**', 'Input longer than the program expects overwrites nearby memory, to crash it or run code', 'Very long strings of the same character, crashes'],
        ['**Replay attack**', 'A captured valid request or session token is sent again to repeat an action or take over a session (**session hijacking**)', 'The same request or token used twice, from a new place'],
        ['**Privilege escalation**', 'Gaining higher rights than granted: **vertical** (user to admin) or **horizontal** (into another user\'s account)', 'A normal account suddenly running admin commands'],
        ['**Forgery**', '**Cross-site request forgery (CSRF)**, also written XSRF, makes the victim\'s browser send a request to a site they are signed in to; **server-side request forgery (SSRF)** makes a server fetch an address the attacker chooses', 'Requests the user never meant to make; a server fetching internal addresses'],
        ['**Directory traversal**', 'Using ../ in a file path to climb out of the allowed folder and read other files', '../../etc/passwd in a web log'],
      ],
    ),
    ...handsOn('app-attacks', 'Privilege escalation: from jo to root'),
    ...handsOn('app-attacks', 'CSRF: the victim\'s browser sends it'),
    ...handsOn('app-attacks', 'SSRF: the server fetches it'),
    ...handsOn('app-attacks', 'Directory traversal: climb out of the folder'),
    ...handsOn('app-attacks', 'Buffer overflow: overfill the name box'),

    h('Cryptographic and password attacks', { objective: '2.4', keep: 'Downgrade forces a weaker protocol. Collision finds two inputs with the same hash; the birthday attack makes that far easier than expected. Spraying tries one password on many accounts; brute force tries many passwords on one.' }),
    table(
      ['Attack', 'What happens'],
      [
        ['**Downgrade**', 'Forcing a connection to use an older, weaker protocol or cipher it can still fall back to, then breaking that'],
        ['**Collision**', 'Finding two different inputs with the same hash, so a forged document can carry a genuine signature'],
        ['**Birthday**', 'Uses the math of the birthday problem: finding any matching pair takes far fewer tries than matching one given hash, so short hashes are unsafe'],
        ['**Password spraying**', 'One or two common passwords tried against many accounts, slowly, to stay under lockout limits'],
        ['**Brute force**', 'Many passwords tried against one account, every combination or a list of likely words (a dictionary attack)'],
      ],
    ),
    p('The same security information and event management (SIEM) system, two different attacks. Read the account column first:'),
    table(
      ['Brute force: one account, many tries', 'Password spraying: many accounts, one try each'],
      [
        ['02:11:04 FAIL j.novak from 203.0.113.50', '02:11:04 FAIL a.patel from 198.51.100.23'],
        ['02:11:05 FAIL j.novak from 203.0.113.50', '02:11:19 FAIL j.novak from 198.51.100.23'],
        ['02:11:05 FAIL j.novak from 203.0.113.50', '02:11:33 FAIL r.diaz from 198.51.100.23'],
        ['... 40 more in one minute ...', '... 37 more accounts, 15 seconds apart ...'],
        ['02:12:01 LOCKOUT j.novak', '02:21:48 SUCCESS m.okafor from 198.51.100.23'],
      ],
      { mono: [0, 1] },
    ),
    p('Brute force sets off a lockout almost at once. Spraying stays under the lockout limit on every account, so the only clue is one source trying many accounts, and the one success at the end.'),
    exam('Many failed sign-ins on **one** account is brute force and usually triggers lockouts. A few failures on **many** accounts from one source, with no lockouts, is spraying.'),
    tryIt(['identity-access', 'Passwords that hold up']),
    ...handsOn('attacks', 'Birthday attack: two contracts, one fingerprint'),

    h('Indicators of malicious activity', { objective: '2.4', keep: 'Watch for lockouts, one account signed in twice at once, blocked content, impossible travel, sudden resource use, services going down, logs written at odd times, logs missing, and your organization named in published reports.' }),
    table(
      ['Indicator', 'What you see', 'What it may mean'],
      [
        ['**Account lockout**', 'Accounts locked after too many failed sign-ins', 'Brute force against those accounts'],
        ['**Concurrent session usage**', 'One account signed in from two places at once', 'Stolen credentials or token in use'],
        ['**Blocked content**', 'Filters stopping downloads or sites for a user', 'Malware trying to fetch more tools, or a phishing click'],
        ['**Impossible travel**', 'Sign-ins from two countries minutes apart', 'Someone else using the account'],
        ['**Resource consumption**', 'Central processing unit (CPU), memory, disk or bandwidth suddenly maxed out', 'Cryptomining, data theft or a DDoS'],
        ['**Resource inaccessibility**', 'Files or services that suddenly cannot be reached', 'Ransomware encrypting them, or a DDoS'],
        ['**Out-of-cycle logging**', 'Log entries at times nothing should run, such as 3 a.m. admin activity', 'An attacker working while staff sleep'],
        ['**Missing logs**', 'Gaps in logs, or logs cleared', 'An attacker covering their tracks'],
        ['**Published or documented**', 'Your data, flaw or breach described online or in a threat report', 'A breach you have not found yet'],
      ],
    ),
    table(
      ['Indicator', 'What it looks like in a log', 'What it may mean'],
      [
        ['**Impossible travel**', '09:02 a.patel sign-in, office; 09:20 a.patel sign-in, 203.0.113.9, another continent', 'A stolen password or session in use'],
        ['**Concurrent session usage**', 'j.novak has active sessions from two countries at once', 'Someone else is using the account'],
        ['**Out-of-cycle logging**', 'Event 1102: the security log was cleared, at 03:14 on a Sunday', 'An intruder hiding their tracks'],
        ['**Resource consumption**', 'app01 CPU at 100% for 6 hours; outbound traffic to 203.0.113.77:3333', 'A cryptominer'],
        ['**Account lockout**', '40 accounts locked within 5 minutes', 'A brute force or spraying attack'],
      ],
      { mono: [1] },
    ),
    trap('**Missing logs** are an indicator in themselves. Attackers delete logs to hide; a gap is a reason to look harder, not a sign that nothing happened.'),
    tryIt(['investigation-data', 'Hunt through a night of events']),
    ...handsOn('app-attacks', 'Indicators of malicious activity: a day of logs'),

    h('Name the attack', { objective: '2.4', keep: 'Spread with no clicks: worm. One try on many accounts: spraying. Spoofed requests with replies far bigger than the requests: amplified DDoS. Waits for a date or event: logic bomb. Log cleared at an odd hour: an indicator.' }),
    decide('Fernco\'s security operations center (SOC): what is it?', [
      {
        situation: 'Overnight, malware reached 60 servers through an unpatched file sharing service. Nobody opened anything or clicked any link.',
        question: 'What kind of malware is this?',
        options: [
          { text: 'A virus', feedback: 'A virus needs a person to run it. Here nobody opened or clicked anything.' },
          { text: 'A Trojan', feedback: 'A Trojan poses as legitimate software that someone chooses to install; nobody installed anything.' },
          { text: 'A worm', best: true, feedback: 'Right. It spread on its own from machine to machine through a vulnerable service, which is what a worm does.' },
        ],
      },
      {
        situation: 'One address tried a single common password against 300 accounts, ten seconds apart. No account locked.',
        question: 'Which attack is this?',
        options: [
          { text: 'Password spraying', best: true, feedback: 'Right. One or two guesses per account, spread out to stay under the lockout limit, is spraying.' },
          { text: 'Brute force', feedback: 'Brute force hammers one account with many guesses and usually triggers a lockout quickly.' },
          { text: 'Credential replay', feedback: 'Replay reuses a captured valid credential or token; this is guessing passwords.' },
        ],
      },
      {
        situation: 'The web shop is flooded with large DNS replies. Small DNS queries were sent to open resolvers with the shop\'s address as the source.',
        question: 'What makes this an amplified attack?',
        options: [
          { text: 'The shop\'s address was spoofed as the source', feedback: 'Spoofing the source is what makes it reflected. The question asks what makes it amplified.' },
          { text: 'Each small query produced a much larger reply', best: true, feedback: 'Right. Amplification means a small request triggers a far larger response aimed at the victim.' },
          { text: 'Many machines took part', feedback: 'Many sources make it distributed. Amplification is about the size of the replies.' },
        ],
      },
      {
        situation: 'Code planted by a former developer deleted the customer database on the first day of the quarter, months after they left.',
        question: 'What was planted?',
        options: [
          { text: 'A rootkit', feedback: 'A rootkit hides an attacker\'s presence deep in the system; this code waited for a date and then acted.' },
          { text: 'Ransomware', feedback: 'Ransomware encrypts data and demands payment; nothing was demanded here.' },
          { text: 'A logic bomb', best: true, feedback: 'Right. Code that stays quiet until a date or event, then does damage, is a logic bomb.' },
        ],
      },
    ], 'Name the attack in each alert.'),
  ],
  check: [
    mcq('Hundreds of workstations were infected overnight, though nobody opened an attachment or clicked a link. Which malware is most likely?',
      'A worm', ['A virus', 'A Trojan', 'A logic bomb'],
      'A worm spreads by itself across the network. A virus needs a person to run it.'),
    mcq('A web server log shows requests for /download?file=../../../etc/passwd. Which attack is this?',
      'Directory traversal', ['SQL injection', 'Cross-site request forgery', 'A buffer overflow'],
      'The ../ sequences climb out of the allowed folder to reach a system file.'),
    mcq('One password, "Spring2024!", was tried once against 500 accounts from one address, with no lockouts. What attack is this?',
      'Password spraying', ['Brute force', 'Credential replay', 'A birthday attack'],
      'Spraying tries one common password across many accounts, staying under lockout limits.'),
    mcq('An attacker sends small DNS queries with the victim\'s address as the source, and the servers send large answers to the victim. What kind of DDoS is this?',
      'Reflected and amplified', ['On-path', 'Deauthentication', 'Downgrade'],
      'Spoofing the source reflects the replies to the victim, and large answers to small queries amplify the flood.'),
    mcq('A former administrator left code that deletes the payroll database if their account is ever removed. What is it?',
      'A logic bomb', ['A rootkit', 'Spyware', 'Bloatware'],
      'A logic bomb waits for a trigger, here the account being removed, before doing harm.'),
  ],
};
