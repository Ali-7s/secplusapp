import { LessonBody } from '../../networking.model';
import { exam, h, mcq, p, recap, table, trap, words } from '../dsl';

export const SECURITY_AUTOMATION: LessonBody = {
  goals: [
    'Name the security tasks the exam says to automate, from user provisioning to continuous integration',
    'Explain the benefits: speed, enforced baselines, standard configurations, safe scaling, retention, reaction time',
    'Weigh the costs: complexity, cost, single points of failure, technical debt and ongoing support',
  ],
  blocks: [
    recap('Module 12 covered **provisioning** accounts, and networking lesson 10 covered **secure baselines**. Doing those by hand is slow and error-prone. This module is about having scripts and tools do them, and joining tools together so they act as one (orchestration).'),
    words(
      ['Automation', 'Having a script or tool do a task without a person doing each step'],
      ['Orchestration', 'Coordinating many automated tasks across different tools into one workflow'],
      ['Script', 'A short program that carries out a task, such as creating 50 accounts'],
      ['API (application programming interface)', 'A defined way for one program to ask another to do something or give it data'],
      ['SOAR', 'Security orchestration, automation and response: a platform that runs playbooks across security tools'],
      ['Infrastructure as code (IaC)', 'Describing servers, networks and settings in files, so they are built the same way every time'],
      ['CI/CD', 'Continuous integration and delivery: code changes are built and tested automatically every time they are saved'],
      ['Guard rail', 'An automated limit that stops people from making an unsafe change, such as making storage public'],
      ['Technical debt', 'The future cost of a shortcut taken now, such as a quick script nobody documented'],
    ),

    h('What to automate', { objective: '4.7', keep: 'Automate user and resource provisioning, guard rails, security groups, tickets and escalation, enabling and disabling services and access, continuous integration and testing, and connections between tools through APIs.' }),
    table(
      ['Use case', 'Example'],
      [
        ['**User provisioning**', 'An HR system triggers account creation with the right groups on day one, and removal on the last day'],
        ['**Resource provisioning**', 'Servers and networks built from infrastructure as code, identical and hardened every time'],
        ['**Guard rails**', 'A cloud rule that blocks any storage bucket from being made public, whoever tries'],
        ['**Security groups**', 'Firewall rules for cloud servers added and removed automatically as servers are created and deleted'],
        ['**Ticket creation**', 'Every SIEM alert opens a ticket with the evidence already attached'],
        ['**Escalation**', 'An alert nobody has picked up in 15 minutes is passed to the on-call manager'],
        ['**Enabling and disabling services and access**', 'A compromised account is disabled, or a risky service turned off, within seconds of an alert'],
        ['**Continuous integration and testing**', 'Every code change is built and security-tested automatically before it can go live'],
        ['**Integrations and APIs**', 'Tools talk to each other: the SIEM asks the firewall, through its API, to block an address'],
      ],
    ),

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
    trap('Automation spreads mistakes as fast as it spreads fixes. A wrong rule pushed by automation reaches every system in seconds, so automated changes still need testing, change management and a way to roll back.'),
    {
      type: 'cta', to: '/lessons/automation', icon: 'touch_app',
      label: 'Practice it hands-on: SOAR playbooks',
      note: 'Build a phishing playbook, run it against a test day and decide what else is worth automating.',
    },
  ],
  check: [
    mcq('A cloud team wants to make it impossible for anyone to create a storage bucket open to the public, even by mistake. What should they set up?',
      'A guard rail', ['An escalation rule', 'A ticket creation rule', 'A security awareness campaign'],
      'A guard rail is an automated limit that blocks the unsafe action itself, whoever tries it.'),
    mcq('The only engineer who understood the company\'s account scripts has left, and nobody can safely change them. What problem is this?',
      'Technical debt and poor ongoing supportability', ['A single point of failure in the network', 'A lack of standard configurations', 'Too slow a reaction time'],
      'Undocumented automation with no owner is technical debt, and nobody can support it as things change.'),
    mcq('A SIEM alert should automatically disable the affected account and open a ticket for an analyst. Which kind of tool runs this?',
      'SOAR', ['DLP', 'NetFlow', 'A vulnerability scanner'],
      'SOAR runs playbooks across tools: it disables the account through one API and opens the ticket through another.'),
    mcq('What is the main security benefit of building servers from infrastructure as code?',
      'Every server is built the same, hardened way', ['Servers no longer need any patching', 'Attackers cannot read the code files', 'The servers never fail or need restarting'],
      'Code produces identical, standard configurations every time, so no server misses a hardening step.'),
  ],
};
