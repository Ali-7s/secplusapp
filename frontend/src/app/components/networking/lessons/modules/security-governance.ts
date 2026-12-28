import { LessonBody } from '../../networking.model';
import { analogy, decide, exam, h, mcq, p, recap, table, trap, tryIt, words } from '../dsl';
import { handsOn, wordsFrom } from '../hands-on';

export const SECURITY_GOVERNANCE: LessonBody = {
  goals: [
    'Tell a policy, a standard, a procedure and a guideline apart by how it is worded',
    'Name the policies, standards and procedures the exam lists, and what each one covers',
    'Explain how laws, regulations and industry rules shape a company\'s policies, and when policies are revised',
    'Describe boards, committees and government entities, and centralized versus decentralized governance',
    'Say who owns, controls, processes, runs and looks after a set of data',
  ],
  blocks: [
    recap('Security protects the **confidentiality**, **integrity** and **availability** of information (the CIA triad). Firewalls, encryption and backups are **technical** controls. This module is about the **managerial** side: the written rules and the people who decide them. A written rule is a **directive** control, because it tells people what to do.'),
    words(
      ['Governance', 'How an organization directs and controls security: who decides, what the rules are, and how they are checked'],
      ['Policy', 'A short, high-level, mandatory statement of what must happen and why, approved by leadership'],
      ['Standard', 'Specific, mandatory values or technologies that carry out a policy, such as a minimum password length'],
      ['Procedure', 'Mandatory step-by-step instructions for one task'],
      ['Guideline', 'Recommended advice that staff may adapt. Not mandatory'],
      ['Playbook', 'A procedure for one kind of incident, such as ransomware or a phishing report'],
      ['Regulation', 'A rule with the force of law, written and enforced by a government agency (a regulator)'],
      ['Board of directors', 'The group at the top of a company that is accountable for it, security included'],
      ['Committee', 'A smaller group given one area to oversee, such as risk or audit'],
      ['Data owner', 'The senior person accountable for a set of data, who classifies it and approves access'],
      ['Data custodian', 'The team, usually IT, that runs the data day to day: storage, backups and access settings'],
      ['Data controller', 'Under privacy law, the organization that decides why and how personal data is used'],
      ['Data processor', 'An organization that handles personal data only on a controller\'s instructions'],
      ...wordsFrom('governance', 'Data subject'),
    ),

    h('Governance: from law to steps', { objective: '5.1', keep: 'Laws and contracts shape policies. A policy says what must happen and why; standards give the exact required values; procedures give the steps; guidelines give advice that is not required.' }),
    p('**Governance** answers three questions: who makes the security decisions, what the rules are, and how anyone knows they are followed. The rules are written down in layers. Each layer is more specific than the one above it and changes more often.'),
    {
      type: 'flow', direction: 'down',
      caption: 'The document layers, from the outside world down to the person doing the work.',
      nodes: [
        { label: 'Laws, regulations and contracts', sub: 'Rules from outside the company that it must follow', tone: 'warn' },
        { label: 'Policies', sub: 'What must happen and why. Mandatory, high level, approved by leadership', tone: 'accent' },
        { label: 'Standards', sub: 'The exact values and technologies that carry out a policy. Mandatory', tone: 'neutral' },
        { label: 'Procedures', sub: 'The steps for one task, in order. Mandatory', tone: 'neutral' },
        { label: 'Guidelines', sub: 'Advice and good practice. Recommended, not required', tone: 'safe' },
      ],
    },
    analogy('A city\'s building rules. The law says buildings must be safe from fire (the policy). The building code says doors on escape routes must be at least 36 inches wide and open outward (the standard). The fire drill card on the wall gives the steps (the procedure). The leaflet suggesting you keep a flashlight by the bed is advice (the guideline).'),

    h('Policies: what must happen, and why', { objective: '5.1', keep: 'Policies are short, mandatory and approved by leadership. The exam names seven: acceptable use, information security, business continuity, disaster recovery, incident response, software development lifecycle and change management.' }),
    p('A **policy** is short and high level. It says what must happen and why, not how. Senior leadership approves it, a named person owns it, and it changes rarely because it does not name products or settings. Everyone it applies to must follow it. The exam names seven:'),
    table(
      ['Policy', 'What it covers'],
      [
        ['**Acceptable use policy (AUP)**', 'What staff may and may not do with company devices, networks and data. Every user agrees to it, usually on the first day'],
        ['**Information security policy**', 'The top security policy: the company\'s security goals, who is responsible for what, and which other policies sit under it'],
        ['**Business continuity**', 'How the business keeps its critical work going during a disruption, such as taking orders by phone while systems are down'],
        ['**Disaster recovery**', 'How IT systems and data are restored after a disaster, such as a fire or ransomware, and in what order'],
        ['**Incident response**', 'How security incidents are reported, handled and learned from, and who is on the response team'],
        ['**Software development life cycle (SDLC)**', 'How the company builds software safely: security requirements, code review and testing at each stage, ending in **user acceptance testing (UAT)** by the people who will use it. The policy names a **software development lifecycle methodology (SDLM)**: a step-by-step waterfall, agile sprints, or **rapid application development (RAD)** built on quick prototypes'],
        ['**Change management**', 'That every change to systems is requested, reviewed, approved, tested and recorded before it happens'],
      ],
    ),
    trap('**Business continuity** keeps the **business** running during the disruption, often without the systems. **Disaster recovery** brings the **IT systems** back afterward. A question about working on paper while the servers are down is continuity; one about restoring servers at another site is recovery.'),

    h('Standards: the exact required values', { objective: '5.1', keep: 'A standard turns a policy into specific, measurable, mandatory values that an auditor can check yes or no. The exam names password, access control, physical security and encryption standards.' }),
    p('A **standard** turns a policy into specific values that everyone must meet. Because it names numbers and technologies, an auditor can check it yes or no, and it changes more often than the policy as technology moves on. The exam names four:'),
    table(
      ['Standard', 'Example of what it says'],
      [
        ['**Password**', 'At least 14 characters; checked against a list of breached passwords; the account locks after 10 failed attempts'],
        ['**Access control**', 'Access is approved by the data owner, follows least privilege, and is reviewed every quarter'],
        ['**Physical security**', 'Server rooms need a badge and a PIN; visitors sign in and are escorted; cameras cover every entrance'],
        ['**Encryption**', 'Laptops use Advanced Encryption Standard with 256-bit keys (AES-256) full disk encryption; data in transit uses Transport Layer Security (TLS) 1.2 or newer'],
      ],
    ),
    p('Companies often adopt published standards and frameworks instead of writing every value themselves:'),
    table(
      ['Framework', 'What it gives'],
      [
        ['**National Institute of Standards and Technology (NIST) Cybersecurity Framework (CSF)**', 'From the US **National Institute of Standards and Technology (NIST)**: outcomes grouped as govern, identify, protect, detect, respond and recover'],
        ['**NIST Risk Management Framework (RMF)**', 'Steps for choosing, putting in and authorizing security controls on a system, used across US government'],
        ['**International Organization for Standardization (ISO) 27001**', 'The **International Organization for Standardization (ISO)** standard for running a security program, which companies can be certified against'],
        ['**Information Technology Infrastructure Library (ITIL)**', 'Good practice for running IT services, including change and incident management'],
      ],
    ),

    h('Procedures and guidelines: the steps, and the advice', { objective: '5.1', keep: 'Procedures are mandatory steps: change management, onboarding and offboarding, and playbooks for incidents. Guidelines are advice, worded with should, consider or recommended.' }),
    p('A **procedure** (a **security procedure** when it covers a security task) gives the steps for one task, in order, and they must be followed. The exam names three:'),
    table(
      ['Procedure', 'The steps'],
      [
        ['**Change management**', 'Raise a request, assess the risk, get approval from the change advisory board, test, make the change in the agreed window with a way to undo it, then record it'],
        ['**Onboarding** (the start of **onboarding and offboarding**)', 'Create the account from the human resources (HR) record, sign the AUP and a non-disclosure agreement, issue devices and a badge, give only the access the role needs, assign security training'],
        ['**Offboarding**', 'Disable the accounts the day the person leaves, collect devices and badges, remove access everywhere, hand their data to their manager'],
        ['**Playbook**', 'The steps for one kind of incident, such as "suspected ransomware: isolate the computer, disable the account, call the incident lead". Tools that run playbooks automatically are called security orchestration, automation and response (SOAR)'],
      ],
    ),
    p('A **guideline** (a **security guideline**) is advice. It is not mandatory, so staff may adapt it, and it uses soft words: "should", "consider", "we recommend". For example: "When working in a café, consider a privacy screen."'),
    table(
      ['If the document...', 'It is a'],
      [
        ['States a goal or rule in general terms with "must", and names an owner', '**Policy**'],
        ['Gives numbers, products or settings that everyone must meet', '**Standard**'],
        ['Gives numbered steps for a task', '**Procedure**'],
        ['Uses "should", "consider" or "recommended"', '**Guideline**'],
      ],
      { caption: 'Telling them apart by their wording.' },
    ),
    p('One requirement, followed down every level. Fernco\'s card processor contract requires Payment Card Industry Data Security Standard (PCI DSS), which requires multifactor authentication (MFA) for access to card systems:'),
    table(
      ['Level', 'What Fernco wrote'],
      [
        ['**Policy**', '"All access to systems that store or process card data requires multifactor authentication." Approved by the board'],
        ['**Standard**', 'MFA by security key or authenticator app; Short Message Service (SMS) codes not permitted; sessions time out after 15 minutes idle'],
        ['**Procedure**', '1. Request the role in the access portal. 2. Manager approves. 3. IT checks photo ID and issues a security key in person. 4. User registers it and signs in once while IT watches'],
        ['**Guideline**', 'Keep your backup security key somewhere safe at home, separate from your laptop bag'],
      ],
    ),
    trap('Change management appears twice on purpose. The **change management policy** says every change must be approved. The **change management procedure** gives the steps to get one approved.'),
    ...handsOn('governance', 'Policies, standards, procedures and guidelines'),

    h('Rules from outside the company', { objective: '5.1', keep: 'Policies must satisfy outside rules: regulatory, legal, industry (such as PCI DSS, enforced by contract), local or regional, national and global (such as GDPR, which follows EU residents\' data anywhere). Policies are monitored and revised yearly and after big changes.' }),
    p('A company cannot write its rules from nothing. Its policies must satisfy rules set from outside, which the exam calls **external considerations**:'),
    table(
      ['Kind', 'What it means', 'Example'],
      [
        ['**Regulatory**', 'Rules written and enforced by a government regulator for one sector', 'A banking regulator requiring yearly security testing'],
        ['**Legal**', 'Laws, court orders and contracts the company is bound by', 'Keeping invoices for seven years for tax law'],
        ['**Industry**', 'Rules a whole industry sets for itself, enforced by contract rather than by law', 'PCI DSS, the card industry\'s rules for anyone who takes card payments'],
        ['**Local or regional**', 'Laws of one state, province or city', 'A state law on telling residents about a data breach'],
        ['**National**', 'Laws of one country', 'Health Insurance Portability and Accountability Act (HIPAA), the US law protecting health information. US agencies follow the **Federal Information Security Management Act (FISMA)**, and cloud services they buy need **Federal Risk and Authorization Management Program (FedRAMP)** approval'],
        ['**Global**', 'Rules that reach across borders', 'General Data Protection Regulation (GDPR), the EU privacy law, which applies to any company handling EU residents\' data, wherever it is based'],
      ],
    ),
    p('Privacy laws come in two shapes. A **horizontal** law covers personal data in every sector: GDPR, and in the US the **California Consumer Privacy Act (CCPA)**, a state law. A **sectoral** (vertical) law covers one industry: HIPAA for health care, the **Gramm-Leach-Bliley Act (GLBA)** for banks and other financial firms, and FISMA for federal agencies.'),
    p('**Monitoring and revision** keep the rules alive. Monitoring checks that people really follow them, through audits, compliance reports and automated checks. Revision means reviewing each policy on a schedule, usually every year, and also whenever something big changes: a new law, a lesson from an incident, an audit finding, new technology or a merger.'),
    tryIt(['compliance', 'Which rules apply?']),

    h('Who governs: boards, committees and government', { objective: '5.1', keep: 'The board is accountable and sets direction; committees oversee one area; government entities make and enforce laws. Centralized governance is consistent but slow; decentralized fits local needs but risks gaps.' }),
    table(
      ['Structure', 'Its part in governance'],
      [
        ['**Board of directors**', 'Accountable for the company, security included. Sets how much risk is acceptable, approves the top policies, and receives regular reports'],
        ['**Committees**', 'Smaller groups that oversee one area for the board or management, such as a risk committee, an audit committee, a security steering committee, or the change advisory board that meets each week to review and approve major changes'],
        ['**Government entities**', 'Lawmakers and regulators that write and enforce the rules a company must follow. Government bodies also govern their own security the same way'],
      ],
    ),
    p('Governance can be organized two ways:'),
    table(
      ['', 'Centralized', 'Decentralized'],
      [
        ['**Who sets the rules**', 'One central team, for every business unit and country', 'Each business unit or region sets its own'],
        ['**Strengths**', 'Consistent rules, one place to check, easier audits', 'Faster decisions, rules that fit local laws and needs'],
        ['**Weaknesses**', 'Slower, and may not fit every local need', 'Inconsistent rules, gaps between units, duplicated effort'],
      ],
    ),
    exam('Clues: "the same rules across every business unit" or "one place to oversee" means **centralized**. "Each region adapts to its own laws" or "business units decide for themselves" means **decentralized**.'),

    h('Roles for systems and data', { objective: '5.1', keep: 'Owner: senior and accountable, classifies and approves access. Custodian: runs it day to day. Steward: keeps it accurate and properly used. Controller: decides why personal data is used. Processor: acts on the controller\'s instructions.' }),
    p('Every system and every set of data needs named people responsible for it. Two families of role exist. The first is about **who looks after any data** inside the company:'),
    table(
      ['Role', 'Who it usually is', 'What they do'],
      [
        ['**Owner**', 'A senior business manager, such as the head of HR for staff records', 'Accountable for the data. Decides its classification and approves who may access it'],
        ['**Custodian**', 'The IT team that runs the system', 'Carries out the owner\'s decisions day to day: storage, backups, encryption and access settings'],
        ['**Steward**', 'Someone on the business side who works with the data', 'Keeps the data accurate, labeled and used the way the policy says'],
      ],
    ),
    p('The second family comes from **privacy law** and is about **personal data** (data about a person, who is called the **data subject**):'),
    table(
      ['Role', 'What they do', 'Example'],
      [
        ['**Controller**', 'Decides why and how personal data is collected and used, and answers to the regulator for it', 'An online shop that collects customer addresses for deliveries'],
        ['**Processor**', 'Handles the personal data only on the controller\'s instructions', 'The delivery firm or cloud service the shop hands the addresses to'],
      ],
    ),
    p('Some laws also require a **data protection officer (DPO)**: an independent person inside the controller who checks it follows privacy law and talks to the regulator. Above them sit the executives: the **chief information officer (CIO)** runs IT, the **chief technology officer (CTO)** leads the technology itself, and the **chief information security officer (CISO)**, or **chief security officer (CSO)**, runs security. On a single system, an **information system security officer (ISSO)** makes sure its controls are in place day to day.'),
    {
      type: 'sequence', title: 'Who does what for the customer database',
      steps: [
        { from: 'Head of Sales', to: 'Customer database', label: 'Owner: classifies and approves',
          note: 'The **owner** labels it Confidential and approves every request for access. Accountable if it goes wrong.' },
        { from: 'Database admin', to: 'Customer database', label: 'Custodian: runs it',
          note: 'The **custodian**, here the **database administrator (DBA)**, applies the owner\'s decisions: grants the approved access, patches, backs up and encrypts.' },
        { from: 'Sales operations analyst', to: 'Customer database', label: 'Steward: keeps it right',
          note: 'The **data steward** keeps the data accurate and used as intended: merges duplicates, checks fields, flags misuse.' },
        { from: 'Fernco', to: 'Email service', label: 'Controller and processor',
          note: 'Fernco, as **controller**, decides why customer data is used. The email service, as **processor**, sends newsletters only as Fernco instructs.' },
      ],
    },
    trap('The owner **decides**; the custodian **carries it out**. And a controller stays accountable even when its processor causes the breach, so it must choose and check its processors carefully.'),
    ...handsOn('governance', 'Who is who'),

    h('Governance calls', { objective: '5.1', keep: '"Should" is a guideline. Exact values are a standard. Numbered steps are a procedure. Short, mandatory and approved by leadership is a policy. The owner decides; the custodian carries it out.' }),
    decide('Fernco\'s document review', [
      {
        situation: 'A document says: "Passwords must be at least 14 characters, and the last 24 may not be reused."',
        question: 'What kind of document is this?',
        options: [
          { text: 'A policy', feedback: 'A policy says what must happen and why; it does not set exact values like 14 and 24.' },
          { text: 'A standard', best: true, feedback: 'Right. Exact, measurable, mandatory values that an auditor can check yes or no are a standard.' },
          { text: 'A guideline', feedback: 'Guidelines are advice, worded as "should". These are mandatory values.' },
        ],
      },
      {
        situation: 'A page on the intranet says: "When travelling, you should use a privacy screen on your laptop."',
        question: 'What kind of document is this?',
        options: [
          { text: 'A procedure', feedback: 'A procedure gives mandatory numbered steps; this is a single piece of advice.' },
          { text: 'A standard', feedback: 'Standards are mandatory, but the word "should" makes this optional advice.' },
          { text: 'A guideline', best: true, feedback: 'Right. Recommended, not required, worded as "should": that is a guideline.' },
        ],
      },
      {
        situation: 'The database admin wants to give a new analyst access to the customer database.',
        question: 'Who must approve it?',
        options: [
          { text: 'The data owner', best: true, feedback: 'Right. The owner decides who gets access; the admin, as custodian, carries out the decision.' },
          { text: 'The database admin, as custodian', feedback: 'The custodian runs the system but does not decide who may see the data.' },
          { text: 'The data steward', feedback: 'The steward keeps the data accurate and properly used, but approval belongs to the owner.' },
        ],
      },
      {
        situation: 'Each regional office writes its own security rules to fit its local laws, with no common baseline.',
        question: 'Which governance structure is this, and its main risk?',
        options: [
          { text: 'Centralized; one rule set may not fit every country', feedback: 'Centralized means one place sets the rules for all. Here each region decides for itself.' },
          { text: 'Decentralized; rules and protection become inconsistent', best: true, feedback: 'Right. Regions decide for themselves, which adapts well to local law but makes oversight and consistency hard.' },
          { text: 'Decentralized; it is slow to react to local law', feedback: 'Reacting to local law is the strength of decentralized governance, not its weakness.' },
        ],
      },
    ], 'Review each document and decision.'),
  ],
  check: [
    mcq('A document says: "Staff should consider using a privacy screen when working in public places." What kind of document is this?',
      'A guideline', ['A policy', 'A standard', 'A procedure'],
      'The words "should consider" make it advice that staff may adapt. Policies, standards and procedures are all mandatory.'),
    mcq('Which policy says how the company keeps its critical work going, such as taking orders by phone, while its main systems are down?',
      'The business continuity policy', ['The disaster recovery policy', 'The incident response policy', 'The change management policy'],
      'Keeping the business running during a disruption is continuity. Disaster recovery is about restoring the IT systems afterward.'),
    mcq('The head of HR decides who may read staff records. The IT team sets the access rights and runs the backups. Which roles are these?',
      'HR head is the owner, IT is the custodian', ['HR head is the custodian, IT is the owner', 'HR head is the processor, IT is the controller', 'HR head is the steward, IT is the processor'],
      'The senior person who is accountable and approves access is the owner. The team that carries out those decisions day to day is the custodian.'),
    mcq('Each regional office of a company writes its own security policies to fit its local laws. What is the main risk of this approach?',
      'Inconsistent rules and gaps between regions', ['Slow decisions made by one central team', 'Policies that ignore the local laws', 'Losing the board\'s accountability for security'],
      'This is decentralized governance. It fits local needs, but each region can set different rules, leaving gaps and making oversight harder.'),
  ],
};
