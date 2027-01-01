import { LessonBody } from '../../networking.model';
import { analogy, decide, exam, h, mcq, p, recap, table, trap, words } from '../dsl';
import { handsOn, wordsFrom } from '../hands-on';

export const SECURITY_CONCEPTS: LessonBody = {
  goals: [
    'Explain confidentiality, integrity, availability and non-repudiation, and the controls behind each',
    'Tell authentication, authorization and accounting apart, for people and for systems',
    'Describe a gap analysis',
    'Explain zero trust: the control plane, the data plane and the parts in each',
    'Name the physical controls and sensors, and the four kinds of deception technology',
  ],
  blocks: [
    recap('The 1.1 module sorted **controls** into four categories (technical, managerial, operational, physical) and six types (preventive, deterrent, detective, corrective, compensating, directive). This module covers the ideas those controls protect, and the main families of control the exam expects you to know by name.'),
    words(
      ['Confidentiality', 'Only the people allowed to read information can read it'],
      ['Integrity', 'Information is correct and has not been changed without permission'],
      ['Availability', 'Information and systems are there when people need them'],
      ['Non-repudiation', 'Proof that someone did something, such as sending a message, that they cannot later deny'],
      ['Authentication', 'Proving who you are'],
      ['Authorization', 'Deciding what you are allowed to do once your identity is proven'],
      ['Accounting', 'Recording what each identity did, so it can be reviewed later'],
      ['Gap analysis', 'Comparing where security is now with where it should be, and listing the differences'],
      ['Zero trust', 'A model that trusts nothing by default, inside or outside the network, and checks every request'],
      ['Honeypot', 'A decoy system that looks real, set up to attract and study attackers'],
      ...wordsFrom('cia', 'CIA triad', 'DAD triad', 'Authenticity'),
      ...wordsFrom('controls', 'Implicit trust zone', 'Policy engine', 'Policy administrator', 'Policy enforcement point', 'Control plane', 'Data plane'),
      ...wordsFrom('physical', 'Bollard', 'Fencing', 'Lighting', 'Video surveillance', 'Security guard', 'Access badge', 'Access control vestibule', 'Tailgating', 'Sensors', 'Honeynet', 'Honeyfile', 'Honeytoken'),
    ),

    h('The CIA triad and non-repudiation', { objective: '1.2', keep: 'Confidentiality: encryption and access control. Integrity: hashing and signatures. Availability: redundancy, backups and patching. Non-repudiation: a digital signature proves who sent something.' }),
    p('Every security control protects at least one of three goals, together called the **CIA triad**:'),
    table(
      ['Goal', 'Attacked by', 'Protected by'],
      [
        ['**Confidentiality**: only allowed people can read it', 'Data theft, eavesdropping, shoulder surfing', 'Encryption, access control, multifactor sign-in'],
        ['**Integrity**: it is correct and unchanged', 'Tampering, on-path changes, malware altering files', 'Hashing, digital signatures, change control'],
        ['**Availability**: it is there when needed', 'Denial of service, ransomware, power cuts', 'Redundancy, backups, patching, load balancing'],
      ],
    ),
    p('**Non-repudiation** means someone cannot deny an action they took. A **digital signature** provides it: only the sender holds the private key that made the signature, so the signature proves they sent the message (the 1.4 module shows how). A shared password cannot, because anyone who knows it could have used it.'),
    ...handsOn('cia', 'Try it: attacks and the three goals'),
    ...handsOn('cia', 'Try it: controls and the three goals'),
    ...handsOn('cia', 'Balancing the three'),

    h('Authentication, authorization and accounting (AAA)', { objective: '1.2', keep: 'Authentication proves identity; authorization decides what that identity may do; accounting records what it did. People authenticate with passwords, MFA and biometrics; systems with certificates and 802.1X.' }),
    p('**AAA** is the order every access request follows. First you prove who you are (**authentication**), then the system decides what you may do (**authorization**), and everything you do is recorded (**accounting**).'),
    analogy('A hotel. Showing your ID at the front desk is authentication. The key card that opens only your room and the gym is authorization. The door log that records each time your card opened a door is accounting.'),
    trap('**Accounting** records what an account did; it does not prove which person did it, since a log entry can be disputed ("someone used my account"). "Cannot deny sending or receiving" is **non-repudiation**, which needs a digital signature.'),
    table(
      ['', 'People', 'Systems'],
      [
        ['**How they authenticate**', 'Something you know (password), have (phone, security key) or are (fingerprint). Two different kinds together is **multifactor authentication** (MFA)', 'A **certificate** that proves the device\'s identity, or **802.1X**, which makes a device prove itself before a switch or Wi-Fi lets it on the network'],
        ['**How they are authorized**', 'Usually by **role** (role-based access control: what your job needs) or by **attributes** (attribute-based access control: rules on department, location, time and more)', 'The same models, applied to service accounts and devices'],
      ],
    ),
    p('Accounting only works if every account belongs to one person. When five engineers share one admin login, the log shows the account but never who acted, however good the logging is. Systems need their own credentials too: each smart meter or server gets its own certificate, and both ends check each other\'s over **mutual Transport Layer Security (TLS)**, so one stolen device can be revoked without touching the rest.'),
    p('The outline calls the two columns **authenticating people** and **authenticating systems**. Role-based and attribute-based access control are two of the **authorization models**; the 4.6 module covers them all.'),
    trap('Authentication answers "who are you?". Authorization answers "what may you do?". A user who signs in successfully but is refused a file passed authentication and failed authorization.'),
    ...handsOn('cia', 'Non-repudiation and AAA'),

    h('Gap analysis', { objective: '1.2', keep: 'A gap analysis compares the current state with a target, often a framework or standard, and lists the gaps to close, in priority order.' }),
    p('A **gap analysis** compares where an organization\'s security is today with where it wants to be, usually measured against a published framework or standard. The result is a list of the gaps, each with what it would take to close it, which becomes the plan and the budget request. It is often the first step before a compliance audit.'),

    table(
      ['Framework control', 'Today', 'Target', 'Gap', 'Priority'],
      [
        ['MFA for all remote access', 'VPN only; webmail has none', 'Every remote sign-in', 'Add MFA to webmail and the admin portal', 'High'],
        ['Asset inventory', 'Spreadsheet, updated yearly', 'Automatic, updated daily', 'Deploy discovery scanning feeding the configuration management database (CMDB)', 'Medium'],
        ['Security awareness', 'One video at hiring', 'Monthly training and phishing campaigns', 'Build the program', 'Medium'],
        ['Encrypted laptops', 'All laptops encrypted', 'All laptops encrypted', 'None', '(met)'],
      ],
    ),

    h('Zero trust', { objective: '1.2', keep: 'Zero trust checks every request. The control plane decides: the policy engine makes the decision and the policy administrator carries it out. The data plane enforces: the policy enforcement point lets the subject reach the resource, or not.' }),
    p('Older networks trusted anything inside the firewall. **Zero trust** removes that: being on the company network earns nothing, and every request is checked every time, using who is asking, from what device, from where, and for what. The model has two halves:'),
    table(
      ['Part', 'Plane', 'What it does'],
      [
        ['**Policy engine**', 'Control', 'Makes the decision: allow, deny or ask for more proof, based on policy and signals such as device health and location'],
        ['**Policy administrator**', 'Control', 'Carries out the engine\'s decision: sets up or tears down the session and gives the enforcement point its instructions'],
        ['**Policy enforcement point**', 'Data', 'The gate in the path of the traffic that lets the request through or blocks it'],
        ['**Subject or system**', 'Data', 'The user or device asking for access'],
        ['**Implicit trust zone**', 'Data', 'The area behind the enforcement point. Zero trust keeps these as small as possible'],
      ],
    ),
    p('The **control plane** decides and the **data plane** carries the traffic. The control plane uses three ideas the exam names: **adaptive identity** (the checks change with the risk, so a sign-in from a new country must pass extra proof), **threat scope reduction** (give only the access needed, so a stolen account reaches little), and **policy-driven access control** (decisions come from written policy, not from where you happen to be connected).'),
    {
      type: 'sequence', title: 'A contractor opens the payroll app under zero trust',
      steps: [
        { from: 'Contractor laptop', to: 'Enforcement point', label: 'Request: open payroll',
          note: 'The **subject** asks for the resource. Being on the office Wi-Fi earns nothing.' },
        { from: 'Enforcement point', to: 'Policy engine', label: 'Should this be allowed?',
          note: 'The **policy enforcement point** holds the request and asks the control plane.' },
        { from: 'Policy engine', to: 'Identity and device data', label: 'Weigh the signals',
          note: 'Identity: valid contractor account. Device: managed, but the operating system (OS) is two patches behind. Time: normal hours. Policy: contractors need MFA for human resources (HR) systems.' },
        { from: 'Policy engine', to: 'Contractor laptop', label: 'Ask for more proof',
          note: '**Adaptive identity**: because the device is behind on patches, the engine demands a fresh MFA prompt.' },
        { from: 'Policy administrator', to: 'Enforcement point', label: 'Open a narrow session',
          note: '**Threat scope reduction**: read-only access to the contractor\'s own timesheets, for 8 hours, nothing else in payroll.' },
        { from: 'Enforcement point', to: 'Payroll app', label: 'Traffic allowed',
          note: 'The **data plane** carries the session. Every new request is checked again.' },
      ],
    },
    exam('Remember the order: the **engine decides**, the **administrator tells**, the **enforcement point does**.'),
    ...handsOn('controls', 'Zero trust: check every request'),
    ...handsOn('controls', 'Control plane or data plane?'),
    ...handsOn('controls', 'Practice: zero trust components'),

    h('Physical security', { objective: '1.2', keep: 'Bollards stop vehicles; fences mark and slow; lighting and cameras deter and detect; guards and badges control entry; a vestibule stops tailgating. Sensors: infrared (heat), pressure (weight), microwave and ultrasonic (movement).' }),
    table(
      ['Control', 'What it does'],
      [
        ['**Bollards**', 'Short, strong posts that stop vehicles from driving into a building or entrance'],
        ['**Fencing**', 'Marks the boundary, slows intruders and funnels people to controlled entrances'],
        ['**Lighting**', 'Deters intruders and helps guards and cameras see'],
        ['**Video surveillance**', 'Cameras, also called **closed-circuit television (CCTV)**, that deter, record what happens and let guards watch many places at once. A **pan-tilt-zoom (PTZ)** camera can be turned to follow someone'],
        ['**Security guard**', 'A person who checks identities, responds to alarms and can make judgments a machine cannot'],
        ['**Access badge**', 'A card that opens doors and shows who someone is. Badge readers log each entry'],
        ['**Access control vestibule**', 'A small room between two doors where only one opens at a time, so nobody can follow someone in (tailgating)'],
      ],
    ),
    p('**Physical security sensors** detect intruders. **Infrared** sensors detect body heat, **pressure** sensors detect weight on a floor or mat, and **microwave** and **ultrasonic** sensors send out signals and detect movement from the changes in what bounces back.'),
    p('Drones, or **unmanned aerial vehicles (UAV)**, cut both ways: a guard team can fly one to patrol a large site, and an attacker can fly one over the fence to film screens or carry a wireless attack tool close to the building.'),
    p('Cables need protecting along their whole length, not just where they enter a building. A link between two buildings is safest in a **conduit buried underground**, out of reach of weather, accidents and anyone trying to cut or tap it; overhead poles and pipes on the ground leave it exposed.'),

    h('Deception and disruption', { objective: '1.2', keep: 'Honeypot: a decoy system. Honeynet: a network of them. Honeyfile: a decoy file that alerts when opened. Honeytoken: fake data, such as a fake account or key, that alerts when used.' }),
    p('Decoys waste an attacker\'s time and raise an alert, because nobody legitimate should ever touch them:'),
    table(
      ['Decoy', 'What it is'],
      [
        ['**Honeypot**', 'A single decoy system that looks valuable, to attract attackers and study what they do'],
        ['**Honeynet**', 'A whole network of honeypots, to study an attacker across several systems'],
        ['**Honeyfile**', 'A tempting decoy file, such as "passwords.xlsx", that raises an alert when opened'],
        ['**Honeytoken**', 'A piece of fake data, such as a fake account, application programming interface (API) key or customer record, that alerts when used or appears where it should not'],
      ],
    ),
    p('A decoy is meant to be attacked, so contain it: keep it apart from production systems and real accounts, and restrict its outbound traffic so a compromised honeypot cannot be used to attack anything else.'),
    ...handsOn('physical', 'Secure the site'),

    h('Concept calls', { objective: '1.2', keep: 'Changed data: integrity. Proof a person cannot deny: a digital signature. Following someone through a door: a vestibule. Fake data that alerts when used: a honeytoken. Signed in but refused: authorization failed.' }),
    decide('Fernco\'s security questions', [
      {
        situation: 'An attacker on the network edits supplier invoices so payments go to a different account. Nobody\'s data was read or deleted.',
        question: 'Which goal of the CIA triad was attacked?',
        options: [
          { text: 'Confidentiality', feedback: 'Nothing secret was read or exposed; the problem is that the data is now wrong.' },
          { text: 'Integrity', best: true, feedback: 'Right. The invoices were changed without permission, so they can no longer be trusted as correct.' },
          { text: 'Availability', feedback: 'The invoices were still there and usable; they were altered, not made unavailable.' },
        ],
      },
      {
        situation: 'A manager approved a large payment, and later claims someone else used the shared finance login to do it.',
        question: 'What would have prevented that denial?',
        options: [
          { text: 'A longer shared password', feedback: 'Anyone who knows a shared password could have used it, so it proves nothing about who acted.' },
          { text: 'An audit log of the shared login', feedback: 'The log records the shared account, not which of the people who know it acted.' },
          { text: 'Individual accounts with approvals digitally signed', best: true, feedback: 'Right. Only the manager holds their private key, so a signed approval provides non-repudiation.' },
        ],
      },
      {
        situation: 'Staff badge into the server room, but visitors keep walking in behind them before the door closes.',
        question: 'Which physical control fixes this best?',
        options: [
          { text: 'An access control vestibule', best: true, feedback: 'Right. Only one door opens at a time, so nobody can follow someone through on the same badge.' },
          { text: 'More lighting', feedback: 'Lighting deters and helps cameras see, but it does not stop someone walking in behind a colleague.' },
          { text: 'A pressure sensor on the floor', feedback: 'A sensor can detect someone, but it does not stop the tailgating that is the actual problem.' },
        ],
      },
      {
        situation: 'Security plants a fake admin account that no person or system ever uses, and alerts on any sign-in attempt with it.',
        question: 'What is this decoy called?',
        options: [
          { text: 'A honeypot', feedback: 'A honeypot is a whole decoy system. This is a single piece of fake data.' },
          { text: 'A honeytoken', best: true, feedback: 'Right. Fake data, such as an unused account, that raises an alert whenever it is used is a honeytoken.' },
          { text: 'A honeyfile', feedback: 'A honeyfile is a decoy document. This is a decoy account.' },
        ],
      },
    ], 'Answer each question.'),
  ],
  check: [
    mcq('A user signs in successfully but gets "access denied" when opening the finance share. Which part of AAA refused them?',
      'Authorization', ['Authentication', 'Accounting', 'Auditing'],
      'Signing in proved who they are (authentication). Deciding they may not open the share is authorization.'),
    mcq('In a zero trust design, which component decides whether a request is allowed?',
      'The policy engine', ['The policy enforcement point', 'The policy administrator', 'The implicit trust zone'],
      'The policy engine makes the decision. The administrator passes it on, and the enforcement point carries it out on the traffic.'),
    mcq('A company plants a fake "admin_backup" account that nobody uses, and alerts on any sign-in to it. What is this?',
      'A honeytoken', ['A honeypot', 'A honeynet', 'A honeyfile'],
      'Fake data, such as an account or key, that alerts when used is a honeytoken. A honeypot is a whole decoy system.'),
    mcq('Which control gives non-repudiation for an email?',
      'A digital signature made with the sender\'s private key', ['Encrypting the email with a key shared by the team', 'A hash of the email stored with the message', 'Sending the email over a TLS connection'],
      'Only the sender holds their private key, so a signature proves they sent it. A shared key or a bare hash could come from anyone.'),
  ],
};
