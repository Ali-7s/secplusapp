import { MatchQuestion } from '../../../../models/exam.model';
import { LessonBody } from '../../networking.model';
import { analogy, controlSorter, exam, examPbqs, h, list, mcq, p, pbq, recap, table, trap, words } from '../dsl';

/** Which plane each part of a zero trust request belongs to, grouped as the SY0-701 outline groups them. */
const ZT_PLANES: MatchQuestion = {
  id: 'topic-zt-planes', domain: 1, objective: '1.2', kind: 'match',
  scenario: 'Dana, a finance analyst, opens the payroll app from a hotel abroad. The company uses a zero trust architecture.',
  stem: 'Which plane does each part of her request belong to?',
  choices: ['Control plane', 'Data plane'],
  prompts: [
    { label: 'Dana, on her company laptop, asks to open the payroll app (the subject and system)', answer: 'Data plane',
      why: 'The subject and the system it uses are where traffic starts. They sit in the data plane and only send and receive; they decide nothing about access.' },
    { label: 'The policy engine weighs her role, the laptop\'s patch level and threat intelligence, and decides to grant access', answer: 'Control plane',
      why: 'Making the access decision is the core job of the control plane, and the policy engine is the part that makes it.' },
    { label: 'Because the sign-in comes from a new country at 3 a.m., she is asked for a stronger MFA step (adaptive identity)', answer: 'Control plane',
      why: 'Adaptive identity changes how much proof is needed based on context. That is part of deciding access, so the outline puts it in the control plane.' },
    { label: 'The gateway in front of the payroll app holds her connection until it is told to let it through (the policy enforcement point)', answer: 'Data plane',
      why: 'The enforcement point sits in the traffic path and acts on a decision made elsewhere. It enforces, but it does not decide, so it belongs to the data plane.' },
    { label: 'The policy administrator creates a short-lived session token and tells the gateway to open the session', answer: 'Control plane',
      why: 'The policy administrator turns the engine\'s decision into a session. Together they form the policy decision point, the heart of the control plane.' },
    { label: 'She is granted the payroll app only, not the whole finance network (threat scope reduction)', answer: 'Control plane',
      why: 'Choosing to grant as little as possible is a decision about access, so threat scope reduction is listed under the control plane.' },
    { label: 'Access is written as policy: finance staff, on a managed device, may use payroll (policy-driven access control)', answer: 'Control plane',
      why: 'The written policy is what the policy engine evaluates. Policy-driven access control is how the control plane makes consistent decisions.' },
    { label: 'Behind the gateway, the payroll servers sit in a small segment where they trust each other (an implicit trust zone)', answer: 'Data plane',
      why: 'An implicit trust zone is an area of the network where traffic flows without further checks. It is about where data travels, so it is in the data plane.' },
    { label: 'Her payroll data travels between the laptop and the app over the approved session', answer: 'Data plane',
      why: 'The actual traffic is exactly what the data plane carries, only along the paths the control plane has allowed.' },
  ],
  takeaway: 'Deciding and setting up access is the control plane; carrying the traffic is the data plane. The enforcement point stands in the traffic, so it is data plane, even though it enforces.',
};

export const CONTROLS: LessonBody = {
  goals: [
    'Sort any security control by category: technical, managerial, operational or physical',
    'Sort it by type: preventive, deterrent, detective, corrective, compensating or directive',
    'Tell apart the look-alike pairs that cause most wrong answers, such as deterrent and preventive, or corrective and compensating',
    'Follow a request through a zero trust architecture: subject, policy engine, policy administrator and enforcement point',
    'Place every zero trust component in the control plane or the data plane, as the exam outline does',
    'Explain adaptive identity, threat scope reduction, policy-driven access control and implicit trust zones',
  ],
  blocks: [
    recap('From topic 1: every control exists to protect **confidentiality, integrity or availability**. From Networking lesson 8: a firewall **allows or blocks** traffic by rules, and an IDS **detects** while an IPS **prevents**. This topic names the kinds of control those are, then shows how zero trust checks every request instead of trusting the network.'),
    words(
      ['Security control', 'Anything that reduces a risk: a device, a setting, a policy, a person\'s job, a lock'],
      ['Control category', 'How a control is put in place: technical, managerial, operational or physical'],
      ['Control type', 'What a control does: prevent, deter, detect, correct, compensate or direct'],
      ['Compensating control', 'A substitute used when the normal control is not possible'],
      ['Zero trust', 'Never trust a request because of where it comes from; check every one'],
      ['Implicit trust zone', 'An area where anything inside is trusted, such as an old internal network'],
      ['Policy engine', 'The part of zero trust that decides whether a request is allowed'],
      ['Policy administrator', 'The part that carries out the decision, setting up or ending the session'],
      ['Policy enforcement point', 'The gateway in the data path that lets the connection through or blocks it'],
      ['Control plane', 'Where decisions about access are made'],
      ['Data plane', 'Where the actual traffic flows'],
    ),

    h('Try it: sort twelve controls', { objective: '1.1', keep: 'Ask two questions: who or what puts it in place (category), and does it stop, discourage, find, fix, stand in for or tell (type)? Some controls fit two types; pick the best.' }),
    controlSorter(),
    exam('Questions often describe a control and ask for its type. Look for the verb: **stops** is preventive, **discourages** is deterrent, **alerts** or **reveals** is detective, **restores** is corrective, **instead of** is compensating, **requires** or **instructs** is directive.'),

    h('The pairs that trip people up', { objective: '1.1', keep: 'Can a determined attacker ignore it? Deterrent, else preventive. Warn or instruct? Deterrent or directive. Find or fix? Detective or corrective. After an incident or instead of a control? Corrective or compensating. Policy or daily work? Managerial or operational.' }),
    p('Most wrong answers come from a handful of look-alike pairs. For each pair there is one question that settles it:'),
    table(
      ['Pair', 'Ask', 'Example'],
      [
        ['Preventive or deterrent', 'Could a determined attacker simply ignore it? Then it only deters.', 'A locked gate prevents; a "Trespassers will be prosecuted" sign deters'],
        ['Deterrent or directive', 'Does it warn of a consequence, or tell people what to do?', '"Trespassers will be prosecuted" deters; "Authorized personnel only" directs'],
        ['Detective or corrective', 'Does it find the problem, or fix it?', 'An intrusion detection system (IDS) alert detects; restoring from backup corrects'],
        ['Corrective or compensating', 'Is it fixing things after an incident, or standing in for a control you cannot have?', 'Patching after a break-in corrects; isolating a server that cannot be patched compensates'],
        ['Preventive or corrective', 'Before the incident, or after it? The same action can be either.', 'Monthly patching prevents; an emergency patch after an exploit corrects'],
        ['Managerial or operational', 'Is it a decision or document from management, or work people do every day?', 'A security policy is managerial; guards and awareness training are operational'],
        ['Physical or technical', 'Can you touch it, or does a system enforce it?', 'Bollards, fences and signs are physical; firewall rules and multifactor authentication (MFA) are technical'],
      ],
      { caption: 'Look-alike pairs and the question that separates them' },
    ),
    trap('One control can be several types depending on what it is doing. A visible camera **deters**; reviewing its recording after a theft **detects**. Antivirus that blocks a download **prevents**; antivirus that quarantines a file already on disk **corrects**. Read what the control does in the scenario.'),
    controlSorter('tricky'),

    h('Zero trust: check every request', { objective: '1.2', keep: 'Zero trust never trusts a request because of its network location. Every request is checked against identity, device health and context, and only the smallest necessary access is granted, then rechecked.' }),
    p('Old networks had a hard shell and a soft middle: once you were inside, on the office network or the VPN, you were trusted. That inside area is an **implicit trust zone**, and attackers love it, because one phished laptop can reach everything. **Zero trust** removes it:'),
    list(
      '**Never trust, always verify**: every request is checked, from inside or outside.',
      '**Adaptive identity**: how hard the sign-in is depends on context, such as location, time, device and behavior.',
      '**Threat scope reduction**: grant the least access, to one application rather than the whole network, so a compromise reaches as little as possible.',
      '**Policy-driven access control**: decisions come from written policy that combines who, what device, from where and how risky.',
    ),
    p('Zero trust splits the work into two planes. The **control plane** makes decisions; the **data plane** carries the traffic. Step through one request:'),
    {
      type: 'sequence',
      title: 'Zero trust: one request to the payroll app',
      steps: [
        { from: 'Subject', to: 'Policy enforcement point', label: 'Request: open payroll', note: 'The **subject** (Dana, a finance analyst) on her **system** (a company laptop) asks for the payroll application. The request reaches a **policy enforcement point (PEP)**, a gateway in the data plane. Nothing passes it without a decision.' },
        { from: 'Policy enforcement point', to: 'Policy engine', label: 'Should this be allowed?', note: 'The PEP asks the control plane. The **policy engine** gathers what it needs: Dana\'s role, the laptop\'s patch level and endpoint detection and response (EDR) status, her location and threat intelligence.' },
        { from: 'Policy engine', to: 'Subject', label: 'Prove it: stronger MFA', note: 'She is signing in from a new country at an unusual hour, so **adaptive identity** asks for a stronger MFA step than it would in the office. She passes, the laptop is healthy, and policy allows finance staff to use payroll. The engine decides: **grant**, to payroll only.' },
        { from: 'Policy engine', to: 'Policy administrator', label: 'Grant: payroll only', note: 'The **policy administrator** carries out the decision. It creates a short-lived session token or credential for this one connection. Together, the engine and administrator are the **policy decision point**.' },
        { from: 'Policy administrator', to: 'Policy enforcement point', label: 'Open session', note: 'The administrator tells the PEP to let this session through. If the laptop later fails a health check, it can tell the PEP to cut the session.' },
        { from: 'Subject', to: 'Payroll app', label: 'Traffic flows', note: 'Dana reaches payroll and **only** payroll: that is **threat scope reduction**. She cannot see file servers or other apps, and the decision is re-evaluated as conditions change.' },
      ],
    },
    table(
      ['Plane', 'Components', 'Job'],
      [
        ['Control plane', 'Policy engine and policy administrator (together the policy decision point), plus adaptive identity, threat scope reduction and policy-driven access control', 'Decides who gets what access, and sets it up'],
        ['Data plane', 'Subject and system, policy enforcement point, implicit trust zones, and the resources themselves', 'Carries the traffic, but only as the control plane allows'],
      ],
      { caption: 'The two planes of zero trust, grouped as the exam outline groups them' },
    ),
    exam('Match the job to the part: **decides** is the policy engine, **creates the session or token** is the policy administrator, **allows or blocks the connection** is the policy enforcement point. "Context changes how hard sign-in is" is **adaptive identity**.'),

    h('Control plane or data plane?', { objective: '1.2', keep: 'The control plane decides: policy engine, policy administrator, adaptive identity, threat scope reduction, policy-driven access control. The data plane carries: subject and system, policy enforcement point, implicit trust zones. The enforcement point enforces but does not decide, so it is data plane.' }),
    p('The exam outline splits zero trust into two planes and lists what belongs to each. The test is simple: does it **decide** about access, or does it **carry or sit in** the traffic?'),
    analogy('An airport. The **control tower** decides who may take off and land: that is the control plane. The **runways and aircraft** carry the passengers: the data plane. The **gate agent** checking boarding passes stands in the passengers\' path and acts on decisions made elsewhere: the policy enforcement point, which is why it belongs to the data plane.'),
    trap('The **policy enforcement point** is the classic trick. It enforces access, so it sounds like control, but it sits in the traffic path and only carries out the decision. It is **data plane**. The **policy administrator**, which sets up the session, is control plane.'),
    pbq('Which plane?', ZT_PLANES, { intro: 'Answers repeat: there are only two planes.' }),

    h('Practice: zero trust components', { objective: '1.2', keep: 'Subject and system request; the policy engine decides; the policy administrator sets up the session; the policy enforcement point allows or blocks; adaptive identity and threat scope reduction make each grant small and context-aware.' }),
    examPbqs('controls'),
  ],
  check: [
    mcq('A company cannot patch an old manufacturing controller, so it places it on an isolated network segment that only one jump box can reach. What type of control is the isolation?',
      'Compensating', ['Corrective', 'Deterrent', 'Directive'],
      'The normal control, patching, is not possible, so something else reduces the same risk instead. That substitute is a compensating control.'),
    mcq('Which pair is an operational, detective control?',
      'Guards patrolling the site at night and reporting open doors', ['A firewall that blocks inbound connections and logs each one it drops', 'A written acceptable use policy', 'A lock on the server room door'],
      'Patrols are carried out by people (operational) and find problems rather than stopping them (detective). The others are technical preventive, managerial directive and physical preventive.'),
    mcq('In a zero trust architecture, which component decides whether a request should be granted?',
      'Policy engine', ['Policy enforcement point', 'Policy administrator', 'Subject'],
      'The policy engine evaluates the request against policy and context and makes the decision. The administrator carries it out, and the enforcement point lets the traffic through or blocks it.'),
    mcq('A user signing in from a new country is asked for an extra verification step that the same user is not asked for in the office. What is this?',
      'Adaptive identity', ['Threat scope reduction', 'An implicit trust zone', 'Separation of duties'],
      'Adaptive identity raises or lowers the authentication required based on context such as location, time and device.'),
    mcq('In a zero trust architecture, which of these belongs to the data plane?',
      'Policy enforcement point', ['Policy engine', 'Policy administrator', 'Adaptive identity'],
      'The policy enforcement point sits in the traffic path and carries out decisions, so it is data plane. The policy engine, policy administrator and adaptive identity all decide or set up access, which is the control plane.'),
  ],
};
