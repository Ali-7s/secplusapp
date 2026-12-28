import { LessonBody } from '../../networking.model';
import { decide, exam, h, mcq, p, recap, table, trap, words } from '../dsl';
import { handsOn, wordsFrom } from '../hands-on';

export const AUDITS_ASSESSMENTS: LessonBody = {
  goals: [
    'Explain attestation, and tell internal audits and self-assessments from external ones',
    'Name the external kinds: regulatory, examinations, assessments and independent third-party audits',
    'Tell red, blue and purple teams apart, and offensive, defensive and physical testing',
    'Choose a known, partially known or unknown environment test, and passive or active reconnaissance',
  ],
  blocks: [
    recap('The 5.4 module showed that compliance must be **proven**, and the 4.3 module introduced **penetration testing** as a way to find vulnerabilities. This module covers who does the checking, for whom, and how penetration tests are set up.'),
    words(
      ['Audit', 'A formal, independent check of controls against a standard, law or policy'],
      ['Assessment', 'A less formal review of how well controls are working, often to find improvements'],
      ['Attestation', 'A formal statement, often by an auditor, that controls are in place and working'],
      ['Audit committee', 'A group of the board that oversees audits and makes sure findings are fixed'],
      ['Penetration test', 'An authorized, simulated attack to find and prove weaknesses'],
      ['Reconnaissance', 'Gathering information about a target before attacking or testing it'],
      ['Scope', 'What a test may and may not touch, agreed in advance'],
      ...wordsFrom('audits', 'Internal audit', 'External audit', 'Regulatory examination', 'Self-assessment', 'Known environment', 'Partially known environment', 'Unknown environment', 'Passive reconnaissance', 'Active reconnaissance', 'Rules of engagement'),
    ),

    h('Internal and external audits', { objective: '5.5', keep: 'Internal audits and self-assessments are done by the organization for its own management, overseen by the audit committee. External audits are done by outsiders: regulators, examiners, assessors and independent third-party auditors. Attestation is the formal statement that controls work.' }),
    table(
      ['', 'Internal', 'External'],
      [
        ['**Who does it**', 'The organization\'s own audit or compliance team', 'Regulators or an independent outside firm'],
        ['**For whom**', 'Management and the board\'s **audit committee**', 'Regulators, customers, partners and the public'],
        ['**Kinds**', '**Compliance** checks against the rules; **self-assessments** where teams review their own controls', '**Regulatory** audits and **examinations** by a regulator; **assessments** and **independent third-party audits** by outside firms'],
        ['**Strength**', 'Frequent, cheap and knows the business', 'Independent, so others trust the result'],
      ],
    ),
    p('**Attestation** is the formal result: a signed statement confirming that controls are in place and working, or that a compliance report is accurate and complete. It is the statement, not the inspection: a regulator\'s inspection is an **examination**. Customers often ask a vendor for an outside auditor\'s attestation report instead of auditing the vendor themselves. A **bridge letter** covering the months since the last report is signed by the vendor\'s own management: an assertion, not an attestation, because no auditor tested it.'),
    exam('If others outside the company must **trust** the result, such as customers or a regulator, the answer is an **independent third-party** or **external** audit. If the aim is to prepare or improve, an **internal** audit or **self-assessment** fits.'),

    h('An audit, step by step', { objective: '5.5', keep: 'Agree the scope and standard, collect evidence, test a sample, write findings (condition, criteria, cause, effect, recommendation), get management\'s plan, track it at the audit committee, then attest.' }),
    p('An outside auditor checks Fernco\'s access controls for the annual payment card review. Auditors do not take anyone\'s word for it: they **sample** and **test**.'),
    {
      type: 'sequence', title: 'Fernco\'s access control audit',
      steps: [
        { from: 'Auditor', to: 'Fernco', label: 'Agree scope and criteria',
          note: 'Which systems (payroll and payments), which period (the last 12 months) and which **criteria**: the standard or policy the controls are measured against.' },
        { from: 'Fernco', to: 'Auditor', label: 'Evidence: lists, tickets, logs',
          note: 'The list of everyone who left this year, the access tickets, and the account logs. Evidence must come from the system, not from a spreadsheet someone typed.' },
        { from: 'Auditor', to: 'Fernco', label: 'Test a sample of 25 leavers',
          note: 'For each leaver, was the account disabled within one day? 22 were. 3 kept access for two to five weeks, and one signed in after leaving.' },
        { from: 'Auditor', to: 'Audit committee', label: 'Report the finding',
          note: 'The finding states the condition, the criteria, the cause (human resources (HR) emails IT by hand), the effect (ex-staff could reach payroll) and a recommendation (automate disabling from the HR system).' },
        { from: 'Fernco', to: 'Audit committee', label: 'Management response and plan',
          note: 'Management accepts and writes a **corrective action report (CAR)**: the fix, an owner and a date. The **audit committee** tracks it until the auditor confirms the fix at the next audit.' },
        { from: 'Auditor', to: 'Customers', label: 'Attestation',
          note: 'The signed **attestation** says which controls work, and lists exceptions. Customers rely on it instead of auditing Fernco themselves.' },
      ],
    },
    table(
      ['Part of a finding', 'In the leaver example'],
      [
        ['**Condition** (what was found)', '3 of 25 leavers kept access for 2 to 5 weeks'],
        ['**Criteria** (what should be)', 'Policy: disable accounts within one business day of leaving'],
        ['**Cause** (why)', 'HR tells IT by email, and emails get missed'],
        ['**Effect** (so what)', 'Former staff could reach payroll data; one did sign in'],
        ['**Recommendation**', 'Disable accounts automatically when HR records the leaving date'],
      ],
    ),
    exam('Auditors **test a sample** against **criteria** and need **evidence**. "Interviewing the admin" alone is not evidence; system records are.'),

    h('Penetration testing teams', { objective: '5.5', keep: 'Red team: attackers (offensive). Blue team: defenders (defensive). Purple team: both working together and sharing what they learn (integrated). Physical testing tries doors, badges and people.' }),
    table(
      ['Kind', 'What it does', 'What it produces'],
      [
        ['**Offensive (red team)**', 'Plays a real attacker, often quietly, trying to reach a goal such as the customer database without being caught. The point is to test whether detection and response work, not only to find holes', 'A report of attack paths, above all the ones nobody detected'],
        ['**Defensive (blue team)**', 'Defends: monitors, investigates, detects the attack, responds and contains it. Defensive testing replays known attacks, such as a malware sample or a technique the red team used, to check that the alerts fire', 'New and improved detection rules, each tested again, and hardening of whatever the exercise exposed'],
        ['**Integrated (purple team)**', 'Red and blue work side by side: red runs one technique, both check together whether it was caught, and blue fixes the gap before the next one', 'Gaps fixed during the exercise itself. The best value for a small team on a tight budget, because every attack doubles as coaching'],
        ['**Physical**', 'Tests buildings and people: tailgating through doors, cloning badges, talking past reception, and dumpster diving to see whether sensitive papers are shredded', 'Proof of where people, doors and disposal, rather than networks, let an attacker in'],
      ],
    ),

    h('How much the testers know', { objective: '5.5', keep: 'Known environment: testers get full details. Partially known: some details, like a normal user. Unknown: nothing, like an outside attacker. Passive reconnaissance gathers information without touching the target; active reconnaissance probes it directly.' }),
    table(
      ['Test', 'What testers are given', 'Like'],
      [
        ['**Known environment**', 'Everything: network maps, source code, accounts', 'An insider. Thorough and fast'],
        ['**Partially known environment**', 'Some details, such as a normal user account', 'A user or contractor'],
        ['**Unknown environment**', 'Nothing beyond the company\'s name or address range', 'An outside attacker. Most realistic, slowest'],
      ],
    ),
    p('Older books call these white box, gray box and black box. Every test starts with **reconnaissance**:'),
    table(
      ['Reconnaissance', 'How', 'Example'],
      [
        ['**Passive**', 'Gathers information without touching the target\'s systems', 'Searching public records, job ads, social media, DNS records, and **certificate transparency logs**: public lists of every certificate issued for a domain, which reveal its subdomains'],
        ['**Active**', 'Interacts with the target directly, which can be logged', 'Port scans, ping sweeps, probing a web server'],
      ],
    ),
    trap('A port scan is **active**, even though it does not break anything: it sends packets to the target, which can see and log them. Passive means the target never receives anything from you.'),
    ...handsOn('audits', 'Plan the year\'s checks'),
    ...handsOn('audits', 'Reconnaissance on the first night'),

    h('A penetration test, step by step', { objective: '5.5', keep: 'Rules of engagement and scope first, then passive reconnaissance, active reconnaissance, exploitation, moving deeper, cleanup, and a report that ranks the findings and how to fix them.' }),
    {
      type: 'sequence', title: 'An unknown environment test of Fernco',
      steps: [
        { from: 'Fernco', to: 'Testers', label: 'Rules of engagement signed',
          note: '**Scope** (the 203.0.113.0/24 range and the main office), dates, banned techniques (no denial of service), how to handle data found, and an emergency contact.' },
        { from: 'Testers', to: 'Internet', label: 'Passive reconnaissance',
          note: 'Job ads mention the firewall brand and the virtual private network (VPN), staff profiles give the email format, public DNS lists vpn.fernco.example. Fernco\'s systems receive nothing.' },
        { from: 'Testers', to: 'Fernco', label: 'Active reconnaissance',
          note: 'A port scan of the range finds the VPN on 443 and an old mail server. Fernco\'s logs can now see the testers.' },
        { from: 'Testers', to: 'Fernco', label: 'Exploit and move deeper',
          note: 'A password spray against the VPN finds one weak password. From inside, the testers reach a file share, proving the impact. They stop at the goal set in scope.' },
        { from: 'Testers', to: 'Fernco', label: 'Clean up and report',
          note: 'Remove test accounts and tools, then report each finding with how it was found, its risk and the fix. The blue team also learns which steps it missed.' },
      ],
    },

    h('Pick the check', { objective: '5.5', keep: 'Outsiders must trust it: external or independent audit. Improve before an audit: self-assessment. See if defenders catch a real attack: red team. Learn fast together: purple team. Doors and badges: physical test. Act like an outsider: unknown environment.' }),
    decide('Fernco\'s assurance calendar', [
      {
        situation: 'The payment card audit is in three months, and the compliance team wants to find gaps before the auditor does.',
        question: 'What fits best?',
        options: [
          { text: 'A self-assessment against the same standard', best: true, feedback: 'Right. An internal self-assessment is cheap and early, so gaps can be fixed before the real audit.' },
          { text: 'An independent third-party audit', feedback: 'That is what the auditor will do. Running one now costs the same and finds the gaps no sooner.' },
          { text: 'A red team exercise', feedback: 'A red team tests detection of an attack, not whether controls meet the audit standard.' },
        ],
      },
      {
        situation: 'The security operations center (SOC) was rebuilt this year. The chief information security officer (CISO) wants to know whether it would notice a real intruder.',
        question: 'Which exercise answers that?',
        options: [
          { text: 'A purple team exercise announced to the SOC', feedback: 'Purple teams teach fast, but the SOC knows each move. The question is whether they notice unaided.' },
          { text: 'A red team exercise the SOC is not told about', best: true, feedback: 'Right. Only an unannounced offensive test shows whether the defenders detect and respond on their own.' },
          { text: 'A vulnerability scan', feedback: 'A scan lists weaknesses; it does not show whether anyone notices an attacker using them.' },
        ],
      },
      {
        situation: 'The board worries that someone could walk into the server room behind an employee.',
        question: 'Which test should be in scope?',
        options: [
          { text: 'A passive reconnaissance review', feedback: 'Passive reconnaissance gathers public information; it never tries a door.' },
          { text: 'A known environment network test', feedback: 'A network test checks systems, not doors, badges and people at reception.' },
          { text: 'A physical penetration test', best: true, feedback: 'Right. Physical testing tries tailgating, badge cloning and talking past reception, with written permission.' },
        ],
      },
      {
        situation: 'A regulator requires a bank partner of Fernco to prove its controls each year.',
        question: 'What will the regulator accept?',
        options: [
          { text: 'An external audit or regulatory examination', best: true, feedback: 'Right. A regulator trusts its own examiners or an independent outside auditor, not the bank\'s own review.' },
          { text: 'An internal compliance check', feedback: 'Useful for the bank, but not independent, so a regulator will not rely on it alone.' },
          { text: 'A purple team report', feedback: 'That shows detection skills, not whether controls meet the regulator\'s requirements.' },
        ],
      },
    ], 'Match each need to the right kind of check.'),
  ],
  check: [
    mcq('Testers are given network diagrams, source code and an admin account before a penetration test. Which kind of test is this?',
      'A known environment test', ['An unknown environment test', 'A partially known environment test', 'A passive reconnaissance test'],
      'A known environment test gives testers full details. An unknown environment test gives them nothing.'),
    mcq('Attackers and defenders work side by side, sharing each technique and whether it was detected. What is this?',
      'A purple team exercise', ['A red team exercise', 'A blue team exercise', 'A regulatory examination'],
      'The purple team integrates offense and defense so the defenders learn from every technique.'),
    mcq('A tester reads the company\'s job ads and public DNS records to learn which systems it uses. What kind of reconnaissance is this?',
      'Passive reconnaissance', ['Active reconnaissance', 'A port scan', 'A physical penetration test'],
      'The target\'s systems never receive anything from the tester, so it is passive.'),
    mcq('Customers want proof that a cloud provider\'s controls work, from someone they can trust. What should the provider offer?',
      'An independent third-party audit report', ['An internal self-assessment', 'A red team\'s private notes', 'An acknowledgement signed by staff'],
      'An outside auditor is independent, so customers can trust the result.'),
  ],
};
