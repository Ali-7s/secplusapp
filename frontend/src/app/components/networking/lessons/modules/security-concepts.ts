import { LessonBody } from '../../networking.model';
import { analogy, exam, h, mcq, p, recap, table, trap, tryIt, words } from '../dsl';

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
    tryIt(['cia', 'Try it: attacks and the three goals'], ['cia', 'Try it: controls and the three goals'], ['cia', 'Balancing the three']),

    h('AAA: authentication, authorization and accounting', { objective: '1.2', keep: 'Authentication proves identity; authorization decides what that identity may do; accounting records what it did. People authenticate with passwords, MFA and biometrics; systems with certificates and 802.1X.' }),
    p('**AAA** is the order every access request follows. First you prove who you are (**authentication**), then the system decides what you may do (**authorization**), and everything you do is recorded (**accounting**).'),
    analogy('A hotel. Showing your ID at the front desk is authentication. The key card that opens only your room and the gym is authorization. The door log that records each time your card opened a door is accounting.'),
    table(
      ['', 'People', 'Systems'],
      [
        ['**How they authenticate**', 'Something you know (password), have (phone, security key) or are (fingerprint). Two different kinds together is **multifactor authentication** (MFA)', 'A **certificate** that proves the device\'s identity, or **802.1X**, which makes a device prove itself before a switch or Wi-Fi lets it on the network'],
        ['**How they are authorized**', 'Usually by **role** (role-based access control: what your job needs) or by **attributes** (attribute-based access control: rules on department, location, time and more)', 'The same models, applied to service accounts and devices'],
      ],
    ),
    p('The outline calls the two columns **authenticating people** and **authenticating systems**. Role-based and attribute-based access control are two of the **authorization models**; the 4.6 module covers them all.'),
    trap('Authentication answers "who are you?". Authorization answers "what may you do?". A user who signs in successfully but is refused a file passed authentication and failed authorization.'),
    tryIt(['cia', 'Non-repudiation and AAA']),

    h('Gap analysis', { objective: '1.2', keep: 'A gap analysis compares the current state with a target, often a framework or standard, and lists the gaps to close, in priority order.' }),
    p('A **gap analysis** compares where an organization\'s security is today with where it wants to be, usually measured against a published framework or standard. The result is a list of the gaps, each with what it would take to close it, which becomes the plan and the budget request. It is often the first step before a compliance audit.'),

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
    exam('Remember the order: the **engine decides**, the **administrator tells**, the **enforcement point does**.'),
    tryIt(['controls', 'Zero trust: check every request'], ['controls', 'Control plane or data plane?'], ['controls', 'Practice: zero trust components']),

    h('Physical security', { objective: '1.2', keep: 'Bollards stop vehicles; fences mark and slow; lighting and cameras deter and detect; guards and badges control entry; a vestibule stops tailgating. Sensors: infrared (heat), pressure (weight), microwave and ultrasonic (movement).' }),
    table(
      ['Control', 'What it does'],
      [
        ['**Bollards**', 'Short, strong posts that stop vehicles from driving into a building or entrance'],
        ['**Fencing**', 'Marks the boundary, slows intruders and funnels people to controlled entrances'],
        ['**Lighting**', 'Deters intruders and helps guards and cameras see'],
        ['**Video surveillance**', 'Cameras that deter, record what happens and let guards watch many places at once'],
        ['**Security guard**', 'A person who checks identities, responds to alarms and can make judgments a machine cannot'],
        ['**Access badge**', 'A card that opens doors and shows who someone is. Badge readers log each entry'],
        ['**Access control vestibule**', 'A small room between two doors where only one opens at a time, so nobody can follow someone in (tailgating)'],
      ],
    ),
    p('**Sensors** detect intruders. **Infrared** sensors detect body heat, **pressure** sensors detect weight on a floor or mat, and **microwave** and **ultrasonic** sensors send out signals and detect movement from the changes in what bounces back.'),

    h('Deception and disruption', { objective: '1.2', keep: 'Honeypot: a decoy system. Honeynet: a network of them. Honeyfile: a decoy file that alerts when opened. Honeytoken: fake data, such as a fake account or key, that alerts when used.' }),
    p('Decoys waste an attacker\'s time and raise an alert, because nobody legitimate should ever touch them:'),
    table(
      ['Decoy', 'What it is'],
      [
        ['**Honeypot**', 'A single decoy system that looks valuable, to attract attackers and study what they do'],
        ['**Honeynet**', 'A whole network of honeypots, to study an attacker across several systems'],
        ['**Honeyfile**', 'A tempting decoy file, such as "passwords.xlsx", that raises an alert when opened'],
        ['**Honeytoken**', 'A piece of fake data, such as a fake account, API key or customer record, that alerts when used or appears where it should not'],
      ],
    ),
    tryIt(['physical', 'Secure the site']),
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
