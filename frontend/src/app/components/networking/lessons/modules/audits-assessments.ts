import { LessonBody } from '../../networking.model';
import { exam, h, mcq, p, recap, table, trap, words } from '../dsl';

export const AUDITS_ASSESSMENTS: LessonBody = {
  goals: [
    'Explain attestation, and tell internal audits and self-assessments from external ones',
    'Name the external kinds: regulatory, examinations, assessments and independent third-party audits',
    'Tell red, blue and purple teams apart, and offensive, defensive and physical testing',
    'Choose a known, partially known or unknown environment test, and passive or active reconnaissance',
  ],
  blocks: [
    recap('Module 20 showed that compliance must be **proven**, and module 12 introduced **penetration testing** as a way to find vulnerabilities. This module covers who does the checking, for whom, and how penetration tests are set up.'),
    words(
      ['Audit', 'A formal, independent check of controls against a standard, law or policy'],
      ['Assessment', 'A less formal review of how well controls are working, often to find improvements'],
      ['Attestation', 'A formal statement, often by an auditor, that controls are in place and working'],
      ['Audit committee', 'A group of the board that oversees audits and makes sure findings are fixed'],
      ['Penetration test', 'An authorized, simulated attack to find and prove weaknesses'],
      ['Reconnaissance', 'Gathering information about a target before attacking or testing it'],
      ['Scope', 'What a test may and may not touch, agreed in advance'],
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
    p('**Attestation** is the formal result: a signed statement that controls are in place and working. Customers often ask a vendor for an outside auditor\'s attestation report instead of auditing the vendor themselves.'),
    exam('If others outside the company must **trust** the result, such as customers or a regulator, the answer is an **independent third-party** or **external** audit. If the aim is to prepare or improve, an **internal** audit or **self-assessment** fits.'),

    h('Penetration testing teams', { objective: '5.5', keep: 'Red team: attackers (offensive). Blue team: defenders (defensive). Purple team: both working together and sharing what they learn (integrated). Physical testing tries doors, badges and people.' }),
    table(
      ['Kind', 'What it does'],
      [
        ['**Offensive (red team)**', 'Plays the attacker, trying to break in and reach a goal without being caught'],
        ['**Defensive (blue team)**', 'Defends: detects the attack, responds and blocks it'],
        ['**Integrated (purple team)**', 'Red and blue work together, sharing each technique and whether it was caught, so defenses improve quickly'],
        ['**Physical**', 'Tests buildings and people: tailgating through doors, cloning badges, talking past reception'],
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
        ['**Passive**', 'Gathers information without touching the target\'s systems', 'Searching public records, job ads, social media, DNS records'],
        ['**Active**', 'Interacts with the target directly, which can be logged', 'Port scans, ping sweeps, probing a web server'],
      ],
    ),
    trap('A port scan is **active**, even though it does not break anything: it sends packets to the target, which can see and log them. Passive means the target never receives anything from you.'),
    {
      type: 'cta', to: '/lessons/audits', icon: 'touch_app',
      label: 'Practice it hands-on: audits and penetration tests',
      note: 'Scope a penetration test and choose the right audit for each need.',
    },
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
