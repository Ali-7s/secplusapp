import { LessonBody } from '../../networking.model';
import { exam, h, mcq, p, recap, table, trap, tryIt, words } from '../dsl';

export const COMPUTING_RESOURCES: LessonBody = {
  goals: [
    'Establish, deploy and maintain a secure baseline, and harden each kind of target',
    'Plan wireless with site surveys and heat maps, and secure it with WPA3, RADIUS and the right protocols',
    'Choose a mobile deployment model and manage devices with MDM',
    'Explain input validation, secure cookies, static code analysis, code signing, sandboxing and monitoring',
  ],
  blocks: [
    recap('Networking lesson 10 covered hardening devices, lesson 8 covered Wi-Fi security, and the 3.1 module covered ICS, embedded and IoT systems. This module covers the rest of 4.1: baselines, mobile devices and application security.'),
    words(
      ['Secure baseline', 'The approved, hardened set of settings every system of one kind must match'],
      ['Site survey', 'Walking a building to measure wireless signal, interference and the best places for access points'],
      ['Heat map', 'A floor plan colored by signal strength, produced by a site survey'],
      ['MDM', 'Mobile device management: central control of phones and tablets, such as enforcing a passcode and wiping a lost device'],
      ['Code signing', 'Digitally signing software so users can check who made it and that nobody changed it'],
      ['Sandbox', 'An isolated space where a program runs without being able to touch the rest of the system'],
    ),

    h('Secure baselines and hardening targets', { objective: '4.1', keep: 'Establish a baseline from a benchmark, deploy it automatically to every system, and maintain it by scanning for drift and updating it. Every target, from phones to RTOS, gets its own hardening steps.' }),
    table(
      ['Step', 'What happens'],
      [
        ['**Establish**', 'Write the baseline, usually starting from a published benchmark such as CIS, and test it'],
        ['**Deploy**', 'Apply it to every system automatically, with Group Policy, MDM or infrastructure as code'],
        ['**Maintain**', 'Scan regularly for drift, fix it, and update the baseline as threats and software change'],
      ],
    ),
    table(
      ['Target', 'Key hardening steps'],
      [
        ['**Mobile devices**', 'Passcode, encryption, MDM, updates, apps only from approved stores'],
        ['**Workstations and servers**', 'Patching, endpoint protection, host firewall, remove unneeded software and services'],
        ['**Switches and routers**', 'Change defaults, manage over SSH only, disable unused ports, port security'],
        ['**Cloud infrastructure**', 'Least privilege accounts, MFA, no public storage, logging on, follow the responsibility matrix'],
        ['**ICS/SCADA, embedded, RTOS, IoT**', 'Segment them, change default passwords, update firmware where possible, compensating controls where not'],
      ],
    ),
    tryIt(['hardening', 'Keeping devices hardened over time']),

    h('Wireless: planning and settings', { objective: '4.1', keep: 'Survey the site and use heat maps to place access points so coverage stays inside the building. Use WPA3; in the enterprise, authenticate each user through 802.1X and RADIUS with EAP.' }),
    p('Before installing access points, a **site survey** measures signal strength and interference, and its **heat map** shows where coverage is strong, weak or leaking into the parking lot. Good placement gives staff a signal and gives attackers outside less of one.'),
    table(
      ['Setting', 'What it means'],
      [
        ['**WPA3**', 'The current Wi-Fi security standard. Personal mode uses SAE, which resists password guessing; it replaces WPA2\'s weaker handshake'],
        ['**Cryptographic protocols**', 'What encrypts the traffic: AES-based CCMP for WPA2, and stronger GCMP options in WPA3'],
        ['**Authentication protocols**', 'How users prove who they are in enterprise mode: 802.1X with an EAP type such as EAP-TLS (certificates) or PEAP (password inside a TLS tunnel)'],
        ['**AAA / RADIUS**', 'A central RADIUS server authenticates each user, authorizes them and records their sessions, so access is per person, not one shared password'],
      ],
    ),
    tryIt(['security-devices', 'Wi-Fi basics'], ['wireless', 'Survey the office']),

    h('Mobile solutions', { objective: '4.1', keep: 'BYOD: the user owns the phone. COPE: the company owns it, personal use allowed. CYOD: the user picks from approved company phones. MDM enforces settings and can wipe. Cellular, Wi-Fi and Bluetooth each need securing.' }),
    table(
      ['Model', 'Who owns it', 'Trade-off'],
      [
        ['**BYOD (bring your own device)**', 'The employee', 'Cheap and popular, but least company control; usually only work apps are managed'],
        ['**COPE (corporate-owned, personally enabled)**', 'The company', 'Full control, with personal use allowed'],
        ['**CYOD (choose your own device)**', 'The company', 'The user picks from an approved list, so support stays manageable'],
      ],
    ),
    p('**MDM** enforces passcodes and encryption, pushes apps and updates, separates work data from personal data, and can lock or wipe a lost device. Connections need care too: **cellular** data is separate from company Wi-Fi monitoring, **Wi-Fi** should be WPA3 and avoid open hotspots without a VPN, and **Bluetooth** should be off or non-discoverable when not in use.'),
    trap('With **BYOD**, wiping the whole phone deletes the owner\'s personal photos too. MDM on personal phones usually wipes only the work container.'),
    tryIt(['endpoints', 'Mobile device management'], ['wireless', 'Phones for the field']),

    h('Application security, sandboxing and monitoring', { objective: '4.1', keep: 'Validate input on the server. Mark cookies Secure and HttpOnly. Scan source code with static analysis. Sign code so tampering shows. Run untrusted code in a sandbox, and monitor it all.' }),
    table(
      ['Technique', 'What it does'],
      [
        ['**Input validation**', 'Checks every input on the server against what is allowed, stopping injection and overflow attacks'],
        ['**Secure cookies**', 'Session cookies marked **Secure** (sent only over HTTPS), **HttpOnly** (hidden from scripts) and **SameSite** (not sent by other sites)'],
        ['**Static code analysis**', 'Scans the source code for flaws before the program runs'],
        ['**Code signing**', 'A digital signature on software proves who published it and that it has not been changed'],
        ['**Sandboxing**', 'Runs untrusted code or files in an isolated space, so any harm stays inside'],
        ['**Monitoring**', 'Logs and alerts from applications and devices, sent to a SIEM, catch what the other controls miss'],
      ],
    ),
    exam('"Make sure the update really came from the vendor and was not altered" is **code signing**. "Open the suspicious attachment safely to see what it does" is a **sandbox**.'),
    tryIt(['app-attacks', 'Harden the order form']),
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
