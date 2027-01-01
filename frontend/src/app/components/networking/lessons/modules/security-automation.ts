import { LessonBody } from '../../networking.model';
import { decide, exam, h, mcq, p, recap, table, trap, words } from '../dsl';
import { handsOn, wordsFrom } from '../hands-on';

export const SECURITY_AUTOMATION: LessonBody = {
  goals: [
    'Name the security tasks the exam says to automate, from user provisioning to continuous integration',
    'Explain the benefits: speed, enforced baselines, standard configurations, safe scaling, retention, reaction time',
    'Weigh the costs: complexity, cost, single points of failure, technical debt and ongoing support',
  ],
  blocks: [
    recap('The 4.6 module covered **provisioning** accounts, and networking lesson 10 covered **secure baselines**. Doing those by hand is slow and error-prone. This module is about having scripts and tools do them, and joining tools together so they act as one (orchestration).'),
    words(
      ['Automation', 'Having a script or tool do a task without a person doing each step'],
      ['Orchestration', 'Coordinating many automated tasks across different tools into one workflow'],
      ['Script', 'A short program that carries out a task, such as creating 50 accounts'],
      ['Application programming interface (API)', 'A defined way for one program to ask another to do something or give it data'],
      ['Security orchestration, automation and response (SOAR)', 'A platform that runs playbooks across security tools'],
      ['Infrastructure as code (IaC)', 'Describing servers, networks and settings in files, so they are built the same way every time'],
      ['Continuous integration and continuous delivery (CI/CD)', 'Continuous integration and delivery: code changes are built and tested automatically every time they are saved'],
      ['Guard rail', 'An automated limit that stops people from making an unsafe change, such as making storage public'],
      ['Technical debt', 'The future cost of a shortcut taken now, such as a quick script nobody documented'],
      ...wordsFrom('automation', 'Playbook', 'Enrichment', 'Escalation', 'Provisioning'),
    ),

    h('What to automate', { objective: '4.7', keep: 'Automate user and resource provisioning, guard rails, security groups, tickets and escalation, enabling and disabling services and access, continuous integration and testing, and connections between tools through APIs.' }),
    p('**Automation and orchestration** go together. **Automation** makes one task run by itself, such as disabling an account. **Orchestration** chains many automated tasks across different tools into one workflow, such as a playbook that blocks an address, isolates a laptop and opens a ticket. The tool that does this for a security team is a **security orchestration, automation and response (SOAR)** platform. The jobs worth automating:'),
    table(
      ['Use case', 'Example'],
      [
        ['**User provisioning**', 'A human resources (HR) system triggers account creation with the right groups on day one, and removal on the last day'],
        ['**Resource provisioning**', 'Servers and networks built from infrastructure as code, identical and hardened every time'],
        ['**Guard rails**', 'A cloud rule that blocks any storage bucket from being made public, whoever tries'],
        ['**Security groups**', 'Firewall rules for cloud servers added and removed automatically as servers are created and deleted'],
        ['**Ticket creation**', 'Every security information and event management (SIEM) alert opens a ticket with the evidence already attached'],
        ['**Escalation**', 'An alert nobody has picked up in 15 minutes is passed to the on-call manager'],
        ['**Enabling and disabling services and access**', 'A compromised account is disabled, or a risky service turned off, within seconds of an alert'],
        ['**Continuous integration and testing**', 'Every code change is built and security-tested automatically before it can go live. With **continuous delivery** added, the tested change is also released automatically: together they are **CI/CD**'],
        ['**Integrations and APIs**', 'Tools talk to each other: the SIEM asks the firewall, through its API, to block an address'],
      ],
    ),

    h('Each use case, done well', { objective: '4.7', keep: 'Provision from HR records and role templates. Build from versioned templates. Block or undo unsafe settings. Attach security groups by role. Group and enrich tickets. Escalate by time and risk. Switch access off fast, on only when approved. Fail the build on critical findings.' }),
    p('Exam questions name a problem and ask which automation fixes it. Each use case has a right way to do it:'),
    table(
      ['Use case', 'Done well', 'The failure it prevents'],
      [
        ['**User provisioning**', 'The HR system is the source. A start date creates the account from a **role template**; a move rebuilds access from the new role, removing the old rights rather than only adding new ones; a leaving date or contract end date disables the account by itself', 'New hires waiting days with the wrong groups; movers piling up rights (**privilege creep**); leavers and contractors keeping access for weeks'],
        ['**Resource provisioning**', 'Servers, and whole environments, are built from versioned templates. Changes go into the template and are redeployed, never made by hand. Every resource carries an owner and an end date, and is removed automatically once that date passes', 'Servers drifting apart after hand fixes; a recovery region that takes days to build; forgotten test servers left running unpatched'],
        ['**Guard rails**', 'Preventive rules reject an unsafe change as it is made: an unencrypted volume, a database in an unapproved region, a database port open to the internet. Corrective rules undo one within minutes: a bucket made public is set private again and its owner is told', 'Unsafe settings found only at the next audit, weeks later'],
        ['**Security groups**', 'Rules are attached by role tag when a server launches, not written for its Internet Protocol (IP) address. A quarantine group cuts a compromised server off from everything except the forensics workstation while it keeps running, so its memory survives. A regular job removes rules that point at servers no longer running', '"Allow any" rules on new servers; whole subnets opened because addresses keep changing; hundreds of stale rules'],
        ['**Ticket creation**', 'One ticket per problem, updated as related alerts arrive, and filled in on creation with the host\'s owner, how critical it is and its other alerts. Each scan finding becomes an assigned ticket due by severity. A ticket the automation closes records every action and its evidence, so it can be audited', 'Thousands of duplicate tickets; analysts looking things up by hand; scan reports nobody tracks; automated work nobody can check'],
        ['**Escalation**', 'By time: an unanswered page goes to the backup, then to the manager. By risk: a privileged user, sensitive data or a crossed threshold (600 failed sign-ins, not 6) raises the priority and pages a person at once', 'A critical alert waiting all night; an attack sitting in the low-priority queue'],
        ['**Enabling and disabling services and access**', 'Off fast, everywhere: a likely compromised account has its sessions revoked and sign-in blocked, and a risky service is disabled across the fleet with approved exceptions. On only when approved, and only for as long as needed: admin rights for a planned change, a vendor\'s remote access for its maintenance window', 'An attacker keeping a session; standing admin rights; a vendor account left on all the time'],
        ['**Continuous integration and testing**', 'Every change runs static application security testing (SAST), dependency scans, secret scans, checks on infrastructure templates and tests in a staging copy. A critical finding **fails the build**, so the change cannot deploy', 'Flaws found only at the yearly penetration test; warnings nobody reads; an API key committed to the code and used weeks later'],
        ['**Scaling securely**', 'New servers receive short-lived secrets when they launch, never a password built into the server image. Removed servers have their Domain Name System (DNS) records deleted and their keys revoked', 'One password copied into every image; old DNS names pointing at addresses someone else now owns'],
      ],
    ),
    ...handsOn('automation', 'Build a phishing playbook'),
    table(
      ['', 'Automation', 'Orchestration'],
      [
        ['Scope', 'One task, often in one tool', 'Many tasks across many tools, in order, with decisions'],
        ['Example', 'A script that disables an account', 'A playbook: check the sender, search mailboxes, delete the email, reset the password, open a ticket'],
        ['Usually built with', 'Scripts and scheduled jobs', 'A SOAR platform calling each tool\'s API'],
      ],
    ),

    h('A playbook at 3 a.m.', { objective: '4.7', keep: 'Detection opens a ticket, the playbook gathers evidence and checks reputation through APIs, acts within seconds, and escalates to a person only for the decision that needs judgment.' }),
    {
      type: 'sequence', title: 'Fernco\'s phishing playbook, 46 seconds end to end',
      steps: [
        { from: 'Mail gateway', to: 'SOAR', label: 'User reports a phish',
          note: 'An employee clicks Report. **Ticket creation**: the SOAR platform opens a ticket with the email attached.' },
        { from: 'SOAR', to: 'Threat intel', label: 'Check the link and sender',
          note: '**Integrations and APIs**: the link\'s domain was registered yesterday and appears on a threat feed. Verdict: malicious.' },
        { from: 'SOAR', to: 'Mail server', label: 'Find every copy',
          note: 'The same email reached 37 mailboxes. All 37 copies are deleted, and the sender\'s domain is blocked.' },
        { from: 'SOAR', to: 'Proxy logs', label: 'Who clicked?',
          note: 'Two users opened the link. **Disabling access**: both sessions are revoked and their passwords reset; multifactor authentication (MFA) is re-registered on their next sign-in.' },
        { from: 'SOAR', to: 'On-call analyst', label: 'Escalate the judgment call',
          note: '**Escalation**: one of the two typed a password on the fake page. Should finance be warned about a possible payment fraud? A person decides.' },
      ],
    },
    p('By hand, that is about an hour of an analyst\'s night: 46 seconds is **reaction time**, and one analyst covering the queue is the **workforce multiplier**.'),

    h('Why automate', { objective: '4.7', keep: 'Automation saves time, enforces baselines and standard configurations, scales safely, reacts in seconds, multiplies a small team and keeps staff by removing dull work.' }),
    table(
      ['Benefit', 'What it means'],
      [
        ['**Efficiency and time saving**', 'Tasks that took an hour take seconds'],
        ['**Enforcing baselines**', 'Every system is checked against the secure baseline and fixed automatically when it drifts'],
        ['**Standard infrastructure configurations**', 'Built from the same code, so no server is the odd one out with a forgotten setting'],
        ['**Scaling in a secure manner**', 'A hundred new servers get exactly the same hardening as the first'],
        ['**Reaction time**', 'A playbook blocks an attack in seconds, at 3 a.m., without waiting for a person'],
        ['**Workforce multiplier**', 'A small team handles the work of a much larger one'],
        ['**Employee retention**', 'Analysts spend time on interesting investigation instead of repetitive clicking, so they stay'],
      ],
    ),
    exam('If a question asks how to make sure every new server is configured identically and securely, the answer is **automation** with **infrastructure as code** and a **secure baseline**, not a longer checklist.'),
    ...handsOn('automation', 'What else to automate'),

    h('What it costs', { objective: '4.7', keep: 'Automation adds complexity and cost, can become a single point of failure, builds technical debt when rushed, and needs ongoing support as the tools around it change.' }),
    table(
      ['Consideration', 'The risk'],
      [
        ['**Complexity**', 'Many connected scripts and tools are hard to understand and troubleshoot'],
        ['**Cost**', 'Tools, licenses and the staff time to build and test automation'],
        ['**Single point of failure**', 'If the automation platform or one key script fails, everything that depends on it stops, or a bad change spreads everywhere at once'],
        ['**Technical debt**', 'Quick, undocumented scripts become a burden that someone must fix later'],
        ['**Ongoing supportability**', 'Every API and tool it touches will change, so automation needs owners, documentation and maintenance'],
      ],
    ),
    p('A real example of the single point of failure: Fernco\'s guard rail script removed "unused" firewall rules every night. One night the cloud provider\'s API returned an empty list by mistake, so the script decided **every** rule was unused and deleted them all. The fix was not to stop automating, but to add limits:'),
    table(
      ['Safeguard', 'What it would have done'],
      [
        ['Sanity limit', 'Refuse to delete more than 5% of rules in one run'],
        ['Dry run first', 'Report what it would change, and wait for approval on large changes'],
        ['Change management', 'Treat the script\'s change like any other: tested, reviewed, logged'],
        ['Rollback', 'Keep the last good rule set and restore it in one step'],
      ],
    ),
    trap('Automation spreads mistakes as fast as it spreads fixes. A wrong rule pushed by automation reaches every system in seconds, so automated changes still need testing, change management and a way to roll back.'),
    ...handsOn('automation', 'Benefits and considerations'),

    h('Automate it or not?', { objective: '4.7', keep: 'Automate what is frequent, repeatable and well understood. Keep a person on decisions that need judgment. Give every automation an owner, documentation, tests and a rollback.' }),
    decide('Fernco\'s automation backlog', [
      {
        situation: 'Each new hire waits two days for accounts, and three of the last ten got the wrong groups.',
        question: 'What should be automated?',
        options: [
          { text: 'User provisioning triggered by the HR system', best: true, feedback: 'Right. A repeatable, rules-based task is ideal: the right groups on day one, and removal on the last day.' },
          { text: 'Escalation of help desk tickets', feedback: 'Faster escalation would not stop the wrong groups being assigned; the provisioning itself is the problem.' },
          { text: 'Nothing; write a longer checklist', feedback: 'Checklists still depend on people clicking correctly, which is what went wrong three times already.' },
        ],
      },
      {
        situation: 'Developers keep making cloud storage buckets public by accident. Training has not stopped it.',
        question: 'Which automation fits?',
        options: [
          { text: 'A weekly report of public buckets', feedback: 'A report finds the problem days later; the data may already be exposed.' },
          { text: 'A guard rail that blocks making any bucket public', best: true, feedback: 'Right. A guard rail stops the unsafe change from happening at all, whoever tries it.' },
          { text: 'Disable the developers\' accounts', feedback: 'That stops all their work. The aim is to block one unsafe action, not every action.' },
        ],
      },
      {
        situation: 'An analyst wrote a clever script that blocks attacker addresses. Only they know how it works, and they are leaving.',
        question: 'What is the risk, and the fix?',
        options: [
          { text: 'Cost; buy a commercial tool', feedback: 'Cost is not the problem here; the script works but nobody else can maintain it.' },
          { text: 'Complexity; delete the script', feedback: 'Deleting it throws away a useful control. Make it supportable instead.' },
          { text: 'Technical debt; document it, add tests and assign a new owner', best: true, feedback: 'Right. Undocumented automation with one owner becomes debt; documentation, tests and an owner give it ongoing supportability.' },
        ],
      },
      {
        situation: 'A playbook could automatically wire money back when it detects a fraudulent payment.',
        question: 'Should the playbook act alone?',
        options: [
          { text: 'No: gather the evidence and escalate to a person to decide', best: true, feedback: 'Right. Moving money is high impact and hard to undo, so the playbook prepares the case and a person approves.' },
          { text: 'Yes: faster is always better', feedback: 'Speed matters less than getting a high-impact, hard-to-undo action right.' },
          { text: 'No: turn the playbook off completely', feedback: 'The evidence gathering is still valuable. Only the final decision needs a person.' },
        ],
      },
    ], 'Decide what to automate.'),
  ],
  check: [
    mcq('A cloud team wants to make it impossible for anyone to create a storage bucket open to the public, even by mistake. What should they set up?',
      'A guard rail', ['An escalation rule', 'A ticket creation rule', 'A security awareness campaign'],
      'A guard rail is an automated limit that blocks the unsafe action itself, whoever tries it.'),
    mcq('The only engineer who understood the company\'s account scripts has left, and nobody can safely change them. What problem is this?',
      'Technical debt and poor ongoing supportability', ['A single point of failure in the network', 'A lack of standard configurations', 'Too slow a reaction time'],
      'Undocumented automation with no owner is technical debt, and nobody can support it as things change.'),
    mcq('A SIEM alert should automatically disable the affected account and open a ticket for an analyst. Which kind of tool runs this?',
      'SOAR', ['Data loss prevention (DLP)', 'NetFlow', 'A vulnerability scanner'],
      'SOAR runs playbooks across tools: it disables the account through one API and opens the ticket through another.'),
    mcq('What is the main security benefit of building servers from infrastructure as code?',
      'Every server is built the same, hardened way', ['Servers no longer need any patching', 'Attackers cannot read the code files', 'The servers never fail or need restarting'],
      'Code produces identical, standard configurations every time, so no server misses a hardening step.'),
  ],
};
