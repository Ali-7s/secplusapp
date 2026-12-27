import { LessonBody } from '../../networking.model';
import { decide, exam, h, mcq, p, recap, table, trap, words } from '../dsl';
import { handsOn } from '../hands-on';

export const CONTROL_TYPES: LessonBody = {
  goals: [
    'Sort any control into one of the four categories by who or what puts it in place',
    'Name the six control types by what they do and when they act',
    'Explain why one control can be several types at once',
    'Pick a compensating control when the normal control cannot be used',
  ],
  blocks: [
    recap('Security protects three things about information: that only the right people can read it (**confidentiality**), that it stays correct (**integrity**) and that it is there when needed (**availability**). The 1.2 module covers these in full. Anything put in place to protect them is a **control**.'),
    words(
      ['Control', 'Anything that reduces a risk: a device, a setting, a rule, a process or a person'],
      ['Category', 'How a control is put in place: by technology, by management, by people, or physically'],
      ['Control type', 'What a control does about an attack: stop it, discourage it, spot it, fix it, stand in for another control, or direct people'],
      ['Technical control', 'A control a system carries out, such as a firewall or encryption'],
      ['Managerial control', 'A control that sets direction on paper, such as a policy or a risk assessment'],
      ['Operational control', 'A control people carry out day to day, such as training or a guard checking badges'],
      ['Physical control', 'A control that protects places and hardware, such as a fence or a lock'],
      ['Compensating control', 'A stand-in used when the normal control cannot be, giving similar protection another way'],
    ),

    h('Four categories: who or what puts it in place', { objective: '1.1', keep: 'Technical: systems enforce it. Managerial: documents and planning direct it. Operational: people carry it out. Physical: it protects places and hardware.' }),
    p('The four **control categories** answer one question: who or what carries the control out?'),
    table(
      ['Category', 'Carried out by', 'Examples'],
      [
        ['**Technical**', 'Hardware and software, automatically', 'Firewall rules, encryption, antivirus, multifactor sign-in, an intrusion detection system'],
        ['**Managerial**', 'Management, through documents and planning', 'Security policies, risk assessments, a security awareness program plan, hiring rules'],
        ['**Operational**', 'People, as part of daily work', 'Awareness training sessions, a guard checking badges, reviewing logs, following the change process'],
        ['**Physical**', 'Barriers and devices in the real world', 'Fences, locks, bollards, lighting, badge readers on doors'],
      ],
    ),
    trap('**Managerial** controls are about deciding and documenting (the policy that says training is required). **Operational** controls are about people doing the work (running the training). The same subject can appear in both.'),

    h('Six types: what the control does', { objective: '1.1', keep: 'Preventive stops it; deterrent discourages it; detective spots it; corrective fixes it afterward; compensating stands in for a control that cannot be used; directive tells people what to do.' }),
    p('The **type** answers a different question: what does the control do about an attack, and when? A **preventive control** acts before an event and a **detective control** spots one that got through.'),
    table(
      ['Type', 'What it does', 'Examples'],
      [
        ['**Preventive**', 'Stops the event before it happens', 'A firewall rule that blocks a port, a locked door, account lockout'],
        ['**Deterrent**', 'Discourages an attacker from trying, without stopping them', 'A warning sign, a login banner that says activity is monitored, bright lighting'],
        ['**Detective**', 'Spots and records the event while or after it happens', 'An intrusion detection system, log review, a motion sensor, an audit'],
        ['**Corrective**', 'Limits the damage and restores things afterward', 'Restoring from backup, patching the flaw that was used, antivirus quarantining a file'],
        ['**Compensating**', 'Stands in for a control that cannot be used, giving similar protection another way', 'Isolating an old machine that cannot be patched on its own network'],
        ['**Directive**', 'Tells people what they must or must not do', 'An acceptable use policy, a sign saying "authorized staff only", a procedure'],
      ],
    ),
    exam('Questions usually give one control and ask for **both** labels, or ask which type fits a description. Read the verbs: "stop" or "block" is preventive, "discourage" is deterrent, "identify" or "alert" is detective, "restore" or "recover" is corrective, "instead of" or "cannot be applied" is compensating, "instructs" or "requires" is directive.'),
    ...handsOn('controls', 'Try it: sort twelve controls'),

    h('One control, several labels', { objective: '1.1', keep: 'A control has one category but can be more than one type, depending on what it does: a camera is physical, and both deterrent and detective. Pick the type the question is asking about.' }),
    p('Every control has a category and at least one type, and many have more than one type. Some common ones:'),
    table(
      ['Control', 'Category', 'Types'],
      [
        ['Security camera', 'Physical', 'Detective (records events) and deterrent (people behave when watched)'],
        ['Security guard', 'Operational', 'Preventive (stops entry), deterrent and detective'],
        ['Acceptable use policy', 'Managerial', 'Directive'],
        ['Firewall', 'Technical', 'Preventive'],
        ['Intrusion prevention system', 'Technical', 'Preventive and detective (it spots the attack and blocks it). Set to alert only, the same product is just detective; classify a control by what it does as configured today, as with data loss prevention left in monitor mode while it is tuned'],
        ['Login banner', 'Technical', 'Deterrent'],
        ['Backups', 'Technical', 'Corrective (they restore data after the damage)'],
        ['Fire extinguisher', 'Physical', 'Corrective'],
      ],
    ),
    trap('A sign can be **deterrent** ("Trespassers will be prosecuted") or **directive** ("Visitors must sign in at reception"). A sign that warns of consequences deters; a sign that gives an instruction directs.'),
    ...handsOn('controls', 'The pairs that trip people up'),

    h('Controls in time: one night at the data center', { objective: '1.1', keep: 'Directive and deterrent controls act before an attempt, preventive controls at the moment of it, detective controls during and after, and corrective controls once damage is done.' }),
    p('Someone tries to break into Fernco\'s data center at 1 a.m. Each control acts at a different moment:'),
    {
      type: 'sequence', title: 'A break-in attempt, control by control',
      steps: [
        { from: 'Intruder', to: 'Fence', label: 'Reads the signs',
          note: '"Authorized staff only" is **directive**. "Area under 24-hour video surveillance" is **deterrent**. Both are physical. The intruder carries on anyway.' },
        { from: 'Intruder', to: 'Gate', label: 'Tries the gate',
          note: 'The fence and the locked gate are physical and **preventive**. The intruder climbs the fence at the darkest corner.' },
        { from: 'Motion sensor', to: 'Guard desk', label: 'Movement detected',
          note: 'The sensor and the cameras are physical and **detective**: they do not stop anyone, they make sure someone knows.' },
        { from: 'Guard', to: 'Intruder', label: 'Guard responds',
          note: 'The guard is operational, and acts as **preventive** (blocks the door) and **deterrent** (the intruder runs). A window was broken on the way out.' },
        { from: 'Facilities', to: 'Window', label: 'Repair and review',
          note: 'Fixing the window and the light in the dark corner are **corrective**. The incident report updates the risk assessment, a **managerial** control.' },
      ],
    },

    h('Compensating controls', { objective: '1.1', keep: 'Use a compensating control when the required control cannot be used, for cost, technical or business reasons. It must meet the same goal another way, such as segmenting a machine that cannot be patched.' }),
    p('Sometimes the control a standard requires cannot be used: an old machine cannot run the security agent, a small team cannot separate duties, or the fix is far too expensive for now. A **compensating control** meets the same goal another way, and is recorded so it can be reviewed.'),
    table(
      ['Cannot use', 'Use instead'],
      [
        ['Patch a factory controller the maker no longer supports', 'Put it on its own network segment with a firewall allowing only the traffic it needs'],
        ['Separate duties when only one person runs payroll', 'A manager reviews every payroll run and the logs of changes'],
        ['Multifactor sign-in on an old app that cannot support it', 'Reach the app only through a virtual private network (VPN) that requires multifactor sign-in'],
      ],
    ),

    h('Label the control', { objective: '1.1', keep: 'Name the category by who or what carries it out, then the type by what it does. Read for the verb: stop, discourage, spot, fix, instead of, or instruct.' }),
    decide('Two labels for each control', [
      {
        situation: 'Before signing in, every user sees: "This system is monitored. Unauthorized use will be prosecuted."',
        question: 'Which category and type fit this banner?',
        options: [
          { text: 'Technical and deterrent', best: true, feedback: 'Right. The system displays it (technical), and warning of consequences discourages misuse (deterrent).' },
          { text: 'Managerial and directive', feedback: 'It warns of consequences rather than giving an instruction, and a system shows it, not a document.' },
          { text: 'Technical and preventive', feedback: 'A banner stops nobody; anyone can click past it. It only discourages.' },
        ],
      },
      {
        situation: 'Each month a manager reads the list of admin accounts and flags any that should not exist.',
        question: 'Which category and type fit?',
        options: [
          { text: 'Managerial and preventive', feedback: 'A person does the review as routine work, and it finds problems that already exist.' },
          { text: 'Technical and detective', feedback: 'It finds problems, so detective is right, but a person does the work, not a system.' },
          { text: 'Operational and detective', best: true, feedback: 'Right. People carry it out as daily work (operational), and it spots accounts that should not be there (detective).' },
        ],
      },
      {
        situation: 'A legacy payroll server cannot run the required endpoint agent, so it is placed alone on a virtual local area network (VLAN) that only the payroll app can reach.',
        question: 'Which type is the VLAN here?',
        options: [
          { text: 'Corrective', feedback: 'Nothing has gone wrong yet; it is not repairing damage.' },
          { text: 'Compensating', best: true, feedback: 'Right. It stands in for the required agent that cannot be used, meeting a similar goal another way.' },
          { text: 'Directive', feedback: 'A VLAN enforces separation; it does not tell people what to do.' },
        ],
      },
      {
        situation: 'The information security policy requires all laptops to be encrypted.',
        question: 'Which category and type fit the policy itself?',
        options: [
          { text: 'Managerial and directive', best: true, feedback: 'Right. The policy is a management document (managerial) that tells people what must be done (directive).' },
          { text: 'Technical and preventive', feedback: 'That describes the encryption software. The question asks about the policy that requires it.' },
          { text: 'Operational and preventive', feedback: 'Nobody carries a policy out as daily work, and paper stops nothing by itself.' },
        ],
      },
    ], 'Give each control its category and type.'),
  ],
  check: [
    mcq('A company puts a sign at its parking lot entrance: "This area is monitored. Trespassers will be prosecuted." Which control type is the sign?',
      'Deterrent', ['Detective', 'Preventive', 'Corrective'],
      'The sign warns of consequences to discourage people. It cannot stop anyone (preventive) or record anything (detective).'),
    mcq('An old lab instrument cannot be patched, so the team places it on an isolated network segment. What kind of control is the segment?',
      'A compensating control', ['A corrective control', 'A directive control', 'A deterrent control'],
      'The segment stands in for patching, the control that cannot be used, giving similar protection another way.'),
    mcq('Which of these is an operational control?',
      'Staff running security awareness training each quarter', ['A policy stating that training is required', 'A firewall that blocks unused ports', 'A fence around the data center'],
      'Operational controls are carried out by people as part of their work. The policy is managerial, the firewall technical and the fence physical.'),
    mcq('After ransomware encrypts a file server, the team restores it from last night\'s backup. Which control type is the restore?',
      'Corrective', ['Compensating', 'Detective', 'Preventive'],
      'Restoring after the damage limits its impact and puts things right, which is what corrective controls do.'),
  ],
};
