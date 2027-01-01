import { LessonBody } from '../../networking.model';
import { decide, exam, h, mcq, p, recap, table, trap, tryIt, words } from '../dsl';
import { handsOn, wordsFrom } from '../hands-on';

export const COMPUTING_RESOURCES: LessonBody = {
  goals: [
    'Establish, deploy and maintain a secure baseline, and harden each kind of target',
    'Plan wireless with site surveys and heat maps, and secure it with Wi-Fi Protected Access 3 (WPA3), Remote Authentication Dial-In User Service (RADIUS) and the right protocols',
    'Choose a mobile deployment model and manage devices with mobile device management (MDM)',
    'Explain input validation, secure cookies, static code analysis, code signing, sandboxing and monitoring',
  ],
  blocks: [
    recap('Networking lesson 10 covered hardening devices, lesson 8 covered Wi-Fi security, and the 3.1 module covered industrial control system (ICS), embedded and Internet of Things (IoT) systems. This module covers the rest of 4.1: baselines, mobile devices and application security.'),
    words(
      ['Secure baseline', 'The approved, hardened set of settings every system of one kind must match'],
      ['Site survey', 'Walking a building to measure wireless signal, interference and the best places for access points'],
      ['Heat map', 'A floor plan colored by signal strength, produced by a site survey'],
      ['MDM', 'Mobile device management: central control of phones and tablets, such as enforcing a passcode and wiping a lost device'],
      ['Code signing', 'Digitally signing software so users can check who made it and that nobody changed it'],
      ['Sandbox', 'An isolated space where a program runs without being able to touch the rest of the system'],
      ...wordsFrom('endpoints', 'BYOD', 'Containerization', 'Geofencing', 'Sideloading'),
      ...wordsFrom('app-attacks', 'Session cookie'),
      ...wordsFrom('wireless', 'Access point', 'Transmit power', 'Channel', 'Co-channel interference', 'COPE', 'CYOD', 'Bluejacking and bluesnarfing', 'SIM swapping'),
    ),

    h('Secure baselines and hardening targets', { objective: '4.1', keep: 'Establish a baseline from a benchmark, deploy it automatically to every system, and maintain it by scanning for drift and updating it. Every target, from phones to RTOS, gets its own hardening steps.' }),
    table(
      ['Step', 'What happens'],
      [
        ['**Establish**', 'Write the **baseline configuration**, the approved secure settings, usually starting from a published benchmark such as Center for Internet Security (CIS), and test it'],
        ['**Deploy**', 'Apply it to every system automatically, with Group Policy, MDM or infrastructure as code. Many teams bake it into a **golden image**, a hardened, approved image every new system is built from, so each one starts in a known secure state (it still needs patching and drift checks)'],
        ['**Maintain**', 'Scan regularly for drift, fix it, and update the baseline as threats and software change'],
      ],
    ),
    table(
      ['Target', 'Key hardening steps'],
      [
        ['**Mobile devices**', 'Passcode, encryption, MDM, updates, apps only from approved stores'],
        ['**Workstations and servers**', 'Patching, endpoint protection, host firewall, remove unneeded software and services, and turn off **autorun** so nothing on a plugged-in Universal Serial Bus (USB) drive runs by itself'],
        ['**Switches and routers**', 'Change defaults, manage over Secure Shell (SSH) only, disable unused ports, port security'],
        ['**Cloud infrastructure**', 'Least privilege accounts, multifactor authentication (MFA), no public storage, logging on, follow the responsibility matrix. The provider\'s **root account** can do anything: give it MFA, lock it away for rare emergencies, and give each admin their own named, least-privilege identity for daily work'],
        ['**Printers**', 'A **multifunction printer (MFP)**, or **multifunction device (MFD)**, scans, copies, prints and emails, and stores copies on its own disk. Change its defaults, update its firmware, encrypt or wipe its disk'],
        ['**Industrial control systems (ICS) and supervisory control and data acquisition (SCADA), embedded, real-time operating system (RTOS), Internet of Things (IoT)**', 'Segment them, change default passwords, update firmware where possible, compensating controls where not. Never run an aggressive scan against controllers during production, because it can crash them; use passive monitoring or a maintenance window. Do not install extra agents, such as endpoint detection and response (EDR), on an RTOS or a medical device: its strict timing and its vendor-certified, fixed firmware can break when other software is added, so protect it from outside instead'],
      ],
    ),
    {
      type: 'sequence', title: 'A web server baseline at Fernco',
      steps: [
        { from: 'Security', to: 'Benchmark', label: 'Establish: start from a benchmark',
          note: 'The team starts from a published benchmark for the server\'s operating system: about 250 settings, such as no root login over SSH, password hashing, audit logging and unused services off.' },
        { from: 'Security', to: 'Lab server', label: 'Test it',
          note: 'One setting blocks the payroll app\'s old connector. It is recorded as a documented exception with a compensating control, not silently dropped.' },
        { from: 'Pipeline', to: '60 servers', label: 'Deploy with infrastructure as code',
          note: 'Every new and existing server is built from the same code, so all 60 match. Nobody configures one by hand.' },
        { from: 'Scanner', to: '60 servers', label: 'Maintain: nightly drift scan',
          note: 'Server web-14 has SSH password login turned back on after a late-night fix. The scan flags it and the setting is put back automatically.' },
        { from: 'Security', to: 'Baseline', label: 'Update it',
          note: 'A new operating system (OS) version ships with new settings. The baseline gets a new version, is tested again and rolled out the same way.' },
      ],
    },
    tryIt(['hardening', 'Keeping devices hardened over time']),
    ...handsOn('endpoints', 'Exercise: what is this server running?'),

    h('Wireless: planning and settings', { objective: '4.1', keep: 'Survey the site and use heat maps to place access points so coverage stays inside the building. Use WPA3; in the enterprise, authenticate each user through 802.1X and RADIUS with EAP.' }),
    p('Before installing access points, a **site survey** measures signal strength and interference, and its **heat map** shows where coverage is strong, weak or leaking into the parking lot. Good placement gives staff a signal and gives attackers outside less of one, including anyone **war driving**: touring an area with a laptop or phone to map the wireless networks it can hear.'),
    table(
      ['Setting', 'What it means'],
      [
        ['**WPA3**', 'The current Wi-Fi security standard. Personal mode uses Simultaneous Authentication of Equals (SAE), which resists password guessing; it replaces Wi-Fi Protected Access 2 (WPA2)\'s weaker handshake. WPA2/WPA3 **transition mode** lets older devices join, but it keeps WPA2 alive for an attacker to downgrade clients to, so switch to WPA3 only once every device supports it'],
        ['**Cryptographic protocols**', 'What encrypts the traffic: AES-based Counter Mode Cipher Block Chaining Message Authentication Code Protocol (CCMP) for WPA2, and stronger Galois/Counter Mode Protocol (GCMP) options in WPA3'],
        ['**Authentication protocols**', 'How users prove who they are in enterprise mode: 802.1X with an Extensible Authentication Protocol (EAP) type such as EAP-TLS (certificates) or Protected Extensible Authentication Protocol (PEAP, password inside a Transport Layer Security (TLS) tunnel). An old vendor-specific method, the **Lightweight Extensible Authentication Protocol (LEAP)**, is broken. PEAP and EAP-TTLS protect the password only if each device checks the RADIUS server\'s certificate; a device that accepts any certificate hands its login to an evil twin'],
        ['**Authentication, authorization and accounting (AAA) / RADIUS**', 'A central RADIUS server authenticates each user, authorizes them and records their sessions, so access is per person, not one shared password. In 802.1X terms the device is the **supplicant**, the access point or switch the **authenticator**, and the RADIUS server the **authentication server**'],
      ],
    ),
    table(
      ['', 'WPA3-Personal', 'WPA3-Enterprise'],
      [
        ['How users join', 'One shared passphrase, protected by SAE', 'Each user signs in through 802.1X to a RADIUS server'],
        ['When someone leaves', 'Change the passphrase on every device', 'Disable that one account'],
        ['Who did what', 'Unknown: everyone looks the same', 'RADIUS records each user\'s sessions (accounting)'],
        ['Fits', 'Homes and small offices', 'Businesses with staff accounts'],
      ],
    ),
    tryIt(['security-devices', 'Wi-Fi basics']),
    ...handsOn('wireless', 'Survey the office'),

    h('Mobile solutions', { objective: '4.1', keep: 'BYOD: the user owns the phone. COPE: the company owns it, personal use allowed. CYOD: the user picks from approved company phones. MDM enforces settings and can wipe. Cellular, Wi-Fi and Bluetooth each need securing.' }),
    table(
      ['Model', 'Who owns it', 'Trade-off'],
      [
        ['**Bring your own device (BYOD)**', 'The employee', 'Cheap and popular, but least company control; usually only work apps are managed. Covers any **personal electronic device (PED)**, from a phone to a smartwatch'],
        ['**COPE (corporate-owned, personally enabled)**', 'The company', 'Full control, with personal use allowed'],
        ['**CYOD (choose your own device)**', 'The company', 'The user picks from an approved list, so support stays manageable'],
      ],
    ),
    p('**MDM** enforces passcodes and encryption, pushes apps and updates, separates work data from personal data, and can lock or wipe a lost device. The **mobile connection methods** need care too: **cellular** data is separate from company Wi-Fi monitoring, **Wi-Fi** should be WPA3 and avoid open hotspots without a virtual private network (VPN), and **Bluetooth**, including the **Bluetooth Low Energy (BLE)** used by wearables and tags, should be off or non-discoverable when not in use. **Near Field Communication (NFC)** works only a few centimeters away, for tap-to-pay and door badges, so the threat is someone close enough to read it. All of them are **radio frequency (RF)** links that anyone nearby can try to listen to.'),
    p('Phones also get **over-the-air (OTA)** updates from the carrier or maker, which MDM can require before a phone reaches work data. Each phone has a hardware identity, an **electronic serial number (ESN)** on older networks, that a carrier can block if it is stolen. Its phone number lives on a **subscriber identity module (SIM)** card. In **SIM swapping**, an attacker talks the carrier into moving the number to a SIM of their own, and the victim\'s sign-in codes arrive there instead. **USB On-The-Go (USB OTG)** lets a phone act as a computer for Universal Serial Bus (USB) drives and keyboards, so MDM often disables it to stop data walking out on a stick. The wider tools for all of this are **enterprise mobility management (EMM)**, MDM plus control of apps and content. (Early phones encrypted web traffic with **Wireless TLS (WTLS)**; today\'s phones use ordinary TLS.)'),
    table(
      ['MDM feature', 'What it does'],
      [
        ['Containerization', 'Keeps work apps and data in a separate, encrypted space that can be wiped alone'],
        ['Remote wipe and lock', 'Erases or locks a lost device: the whole phone, or only the work container on BYOD'],
        ['Enforced passcode and encryption', 'The phone cannot reach work data unless both are on'],
        ['App control', 'Pushes approved apps and blocks banned ones on company phones'],
        ['Compliance checks', 'Blocks a jailbroken or out-of-date phone from email until it is fixed'],
      ],
    ),
    trap('With **BYOD**, wiping the whole phone deletes the owner\'s personal photos too. MDM on personal phones usually wipes only the work container.'),
    ...handsOn('endpoints', 'Mobile device management'),
    ...handsOn('wireless', 'Phones for the field'),

    h('Application security, sandboxing and monitoring', { objective: '4.1', keep: 'Validate input on the server. Mark cookies Secure and HttpOnly. Scan source code with static analysis. Sign code so tampering shows. Run untrusted code in a sandbox, and monitor it all.' }),
    table(
      ['Technique', 'What it does'],
      [
        ['**Input validation**', 'Checks every input on the server against what is allowed, stopping injection and overflow attacks. That includes input to application programming interfaces (APIs), whether modern representational state transfer (REST) or the older **Simple Object Access Protocol (SOAP)**, which sends its data as **Extensible Markup Language (XML)**: text in labeled tags, such as `<name>Ana</name>`'],
        ['**Secure cookies**', 'Session cookies marked **Secure** (sent only over HTTPS), **HttpOnly** (hidden from scripts) and **SameSite** (not sent by other sites)'],
        ['**Secure development**', 'Developers follow the **Open Web Application Security Project (OWASP)** guides and its Top 10 list of web flaws, and check every **software development kit (SDK)** and library they build on, since its flaws become theirs'],
        ['**Static code analysis**', 'Scans the source code for flaws before the program runs. Its partner, **dynamic code analysis**, tests the program while it runs, such as by fuzzing it with random input'],
        ['**Code signing**', 'A digital signature on software proves who published it and that it has not been changed'],
        ['**Sandboxing**', 'Runs untrusted code or files in an isolated space, so any harm stays inside'],
        ['**Monitoring**', 'Logs and alerts from applications and devices, sent to a security information and event management (SIEM), catch what the other controls miss'],
      ],
    ),
    p('A secure session cookie, as the server sends it:'),
    table(
      ['Part of the header', 'Stops'],
      [
        ['Set-Cookie: session=8f3a91c2', 'The session ID itself, random and long so it cannot be guessed'],
        ['Secure', 'Sending the cookie over plain Hypertext Transfer Protocol (HTTP), where anyone on the network could read it'],
        ['HttpOnly', 'Scripts reading the cookie, so a cross-site scripting flaw cannot steal it'],
        ['SameSite=Strict', 'Other sites making the browser send it, which blocks cross-site request forgery'],
      ],
      { mono: [0] },
    ),
    exam('"Make sure the update really came from the vendor and was not altered" is **code signing**. "Stop devices running unauthorized firmware images" is **secure boot** with signature verification, which checks that signature on the device itself. "Open the suspicious attachment safely to see what it does" is a **sandbox**.'),

    h('Hardening a web server: TLS settings and headers', { objective: '4.1', keep: 'Allow TLS 1.2 and 1.3 only, with ECDHE key exchange and AEAD ciphers. Send HSTS for a year with includeSubDomains, a Content-Security-Policy without unsafe-inline, X-Frame-Options DENY, nosniff and Secure, HttpOnly, SameSite cookies, and hide the server version.' }),
    p('A web server is hardened in two places: the Transport Layer Security (TLS) settings that protect the connection, and the response headers that tell the browser how to treat each page. TLS replaced **Secure Sockets Layer (SSL)**, which is now broken, though people still say "SSL certificate" and mean TLS. A configuration question gives the requirements and asks for the value of each setting:'),
    table(
      ['Setting', 'Secure value', 'Why'],
      [
        ['TLS versions', 'TLS 1.2 and 1.3 only', 'SSL 3.0, TLS 1.0 and TLS 1.1 are deprecated. Keep 1.2 only while older clients still need it'],
        ['Cipher suites', 'Elliptic Curve Diffie-Hellman Ephemeral (ECDHE) key exchange, with Advanced Encryption Standard (AES) in Galois/Counter Mode (GCM) or ChaCha20-Poly1305', 'ECDHE gives **forward secrecy**: a stolen server key cannot decrypt past sessions. GCM and ChaCha20-Poly1305 are **authenticated encryption with associated data (AEAD)**, which also detects tampering. Suites without ECDHE, or with Cipher Block Chaining (CBC) mode, Rivest Cipher 4 (RC4) or Triple Data Encryption Standard (3DES), fail one test or the other'],
        ['**Strict-Transport-Security**', 'max-age=31536000; includeSubDomains', 'HTTP Strict Transport Security (HSTS): after one visit, the browser refuses plain HTTP for a year (31,536,000 seconds), on every subdomain too. max-age=0 switches the rule off'],
        ['**Content-Security-Policy**', 'script-src \'self\'', 'Scripts may load only from the site\'s own origin. Leaving out \'unsafe-inline\' also blocks scripts written into the page, which is where most injected cross-site scripting (XSS) lives'],
        ['**X-Frame-Options**', 'DENY', 'No site may show the page inside a frame, which stops **clickjacking**: a hidden copy of the page laid under a fake one, so the victim\'s clicks land on it. SAMEORIGIN still lets the site frame its own pages'],
        ['**X-Content-Type-Options**', 'nosniff', 'The browser must not guess a file\'s type, so an uploaded "image" cannot be run as a script'],
        ['Session cookie', 'Secure; HttpOnly; SameSite=Strict', 'Sent only over HTTPS, hidden from scripts, and never sent with requests started by other sites (see the cookie table above)'],
        ['Version banner', 'Hidden, such as server_tokens off', 'Responses stop naming the server software and its version, which would tell an attacker which flaws to try'],
      ],
    ),
    ...handsOn('app-attacks', 'Harden the order form'),

    h('Hardening calls', { objective: '4.1', keep: 'Lost BYOD phone: wipe the work container. Signal in the parking lot: survey and adjust the access points. Shared Wi-Fi password: move to 802.1X with RADIUS. Untrusted attachment: sandbox. Altered update: code signing.' }),
    decide('Fernco\'s endpoint desk', [
      {
        situation: 'An employee lost their own phone on a train. It holds their family photos and the company email app, managed by MDM.',
        question: 'What should IT do?',
        options: [
          { text: 'Wipe only the work container', best: true, feedback: 'Right. On BYOD, MDM removes company data and leaves the owner\'s personal data alone.' },
          { text: 'Wipe the whole phone', feedback: 'That deletes the owner\'s personal photos, which BYOD policies usually forbid. Only work data is the company\'s.' },
          { text: 'Do nothing; the phone has a passcode', feedback: 'A passcode slows an attacker down, but company data on a lost device should still be removed.' },
        ],
      },
      {
        situation: 'A walk around the building shows a strong office Wi-Fi signal across the visitor parking lot.',
        question: 'What is the best next step?',
        options: [
          { text: 'Hide the network name', feedback: 'Hidden names are easy to find with any scanner; the signal still reaches attackers outside.' },
          { text: 'Use the site survey heat map to move access points and lower their power', best: true, feedback: 'Right. Placement and power keep coverage inside the building, so attackers outside get a weaker signal.' },
          { text: 'Switch from WPA3 to WPA2', feedback: 'That weakens security. The issue is where the signal goes, not the encryption.' },
        ],
      },
      {
        situation: 'All 300 staff join Wi-Fi with one shared password. A contractor who knows it was let go yesterday.',
        question: 'What fixes this for good?',
        options: [
          { text: 'Change the shared password every month', feedback: 'Better than nothing, but every departure still forces a change on 300 devices.' },
          { text: 'WPA3-Personal with a new, longer passphrase', feedback: 'Still one shared secret: the next person who leaves forces the same change on every device.' },
          { text: 'WPA3-Enterprise with 802.1X and RADIUS', best: true, feedback: 'Right. Each person signs in with their own account, so removing one person means disabling one account.' },
        ],
      },
      {
        situation: 'A vendor emails a link to a firmware update for the door controllers.',
        question: 'How should IT confirm the file is genuine before installing it?',
        options: [
          { text: 'Check the code signature against the vendor\'s certificate', best: true, feedback: 'Right. Code signing proves who published the file and that nobody changed it after signing.' },
          { text: 'Open it in a sandbox first', feedback: 'A sandbox shows what a file does, but cannot prove who made it or whether it was altered.' },
          { text: 'Trust it because it came by email', feedback: 'Email is easy to fake; anyone can send a link that looks like it came from the vendor.' },
        ],
      },
    ], 'Decide each case at the endpoint desk.'),
  ],
  check: [
    mcq('Employees will use their own phones for work email, and the company wants to wipe only work data if a phone is lost. Which combination fits?',
      'BYOD with MDM managing a work container', ['COPE with a full device wipe', 'CYOD with no management', 'BYOD with WPA3 only'],
      'On personal phones, MDM manages a separate work area that can be wiped without touching personal data.'),
    mcq('Before installing access points, a company wants to see where the signal will reach and where it leaks outside. What should it do?',
      'A site survey with a heat map', ['A static code analysis', 'A code signing check', 'A sandbox test'],
      'A site survey measures coverage, and its heat map shows signal strength across the floor plan.'),
    mcq('Which setting stops a script injected into a page from reading the session cookie?',
      'The HttpOnly flag', ['The Secure flag', 'Code signing', 'Static code analysis'],
      'HttpOnly hides the cookie from scripts. Secure only makes sure it is sent over HTTPS.'),
    mcq('A company wants every server to match its approved hardened settings, with any change spotted and fixed. Which step of the secure baseline is this?',
      'Maintain', ['Establish', 'Deploy', 'Decommission'],
      'Maintaining a baseline means scanning for drift and putting settings back, and updating the baseline itself over time.'),
  ],
};
