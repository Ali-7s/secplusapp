import { MatchQuestion } from '../../../../models/exam.model';
import { LessonBody } from '../../networking.model';
import { decide, exam, h, lab, mcq, p, pbq, recap, step, words } from '../dsl';

const TRADEOFFS: MatchQuestion = {
  id: 'topic-automation-tradeoffs', domain: 4, objective: '4.7', kind: 'match',
  scenario: 'A security manager reviews a year of automation work before asking for next year\'s budget.',
  stem: 'Choose the benefit or consideration of automation each finding shows.',
  choices: ['Enforcing baselines', 'Standard infrastructure configurations', 'Scaling in a secure manner', 'Employee retention', 'Workforce multiplier', 'Complexity', 'Cost', 'Single point of failure', 'Technical debt', 'Ongoing supportability'],
  prompts: [
    { label: 'A nightly job checks every server against the hardening standard and puts back any setting that has drifted.', answer: 'Enforcing baselines',
      why: 'Automation compares each system with the approved secure baseline and corrects drift, every night, without anyone remembering to look.' },
    { label: 'Every new branch router is built from the same template, so no two are set up differently.', answer: 'Standard infrastructure configurations',
      why: 'Building from one template gives identical, known-good configurations, with no hand-typed differences for an attacker to find.' },
    { label: 'In a sales peak, new web servers start on their own, each with the same firewall rules and monitoring as the rest.', answer: 'Scaling in a secure manner',
      why: 'The extra servers come up already secured, so growing fast does not mean growing unprotected.' },
    { label: 'Analysts no longer spend their nights closing the same false alarms, and fewer of them leave.', answer: 'Employee retention',
      why: 'Automating repetitive, boring work keeps skilled staff doing work they value, so they are less likely to burn out and quit.' },
    { label: 'One engineer\'s playbooks now do the triage that used to take four analysts.', answer: 'Workforce multiplier',
      why: 'Automation multiplies what each person can do, so a small team handles the work of a much bigger one.' },
    { label: 'The only engineer who understood the onboarding scripts left, and now nobody can fix them.', answer: 'Ongoing supportability',
      why: 'Automation has to be documented and maintained by more than one person, or it becomes something nobody can support.' },
    { label: 'Quick scripts written in a rush years ago break whenever anything changes, and nobody has time to rewrite them.', answer: 'Technical debt',
      why: 'Shortcuts taken to ship fast pile up as work owed later. The longer they stay, the more they cost to keep running.' },
    { label: 'When the orchestration server went down, account creation and alert handling stopped across the whole company.', answer: 'Single point of failure',
      why: 'Everything ran through one server with no fallback, so its failure stopped every process that depended on it.' },
    { label: 'The platform licence, plus the engineers to build playbooks, cost more than the first year saved.', answer: 'Cost',
      why: 'Automation tools and the people to build them cost money up front, so the savings have to be weighed against that.' },
    { label: 'Playbooks call other playbooks in such a tangle that nobody can predict what one change will do.', answer: 'Complexity',
      why: 'Every automated step adds moving parts. Past a point, the system is too complex to understand, test or change safely.' },
  ],
  takeaway: 'The benefits are speed, consistency and doing more with fewer people; the considerations are what it costs, how complex it gets, who will keep it running, and what stops when it breaks.',
};

export const AUTOMATION: LessonBody = {
  goals: [
    'Build a SOAR playbook that contains a phish in under a minute, without harming legitimate email',
    'Add guard rails and escalation for what automation cannot safely decide, and a fallback for when an API it depends on goes down',
    'Choose what to automate: accounts, resources, security groups, tests in the pipeline, tickets and escalation',
    'Weigh the benefits of automation against its cost, complexity, technical debt and single points of failure',
  ],
  blocks: [
    recap('From topic 6: a **playbook** lists the steps for one kind of incident. From topic 10: a **SIEM** raises the alerts. From topic 13: how to spot a **phishing** email. This topic hands those steps to software.'),
    words(
      ['SOAR', 'Security orchestration, automation and response: a platform that runs playbooks automatically across security tools'],
      ['Orchestration', 'Making several tools work together in one flow, such as email, threat intel and accounts'],
      ['Playbook', 'The steps to follow for one kind of incident; in SOAR, steps that run on their own'],
      ['Enrichment', 'Adding context to an alert automatically, such as looking up a domain with threat intelligence'],
      ['Guard rail', 'A limit on what automation may do, so a wrong decision cannot cause serious harm'],
      ['Escalation', 'Handing a case to a person, or a more senior one, when it cannot be settled automatically'],
      ['API', 'Application programming interface: how one program asks another for data or actions'],
      ['Provisioning', 'Creating accounts or resources, with the right access, automatically'],
      ['CI/CD', 'Continuous integration and delivery: code is built, tested and released automatically'],
      ['Technical debt', 'Work owed later because of shortcuts taken now'],
    ),

    h('Build a phishing playbook', { objective: '4.7', keep: 'Automate the certain cases (pull, block, reset, ticket, reply); escalate the unknown to a person; add guard rails so it cannot block your own domain or a partner; plan a fallback for when an API it depends on goes down.' }),
    p('Each report takes an analyst about 15 minutes by hand. A playbook does the certain ones in seconds.'),
    lab('soar'),
    exam('SOAR use cases on the exam: **ticket creation**, **escalation**, **enabling or disabling** accounts and services, **guard rails**, and connecting tools through **APIs**. The benefits it shows: **reaction time** and **efficiency** (time saved).'),

    h('What else to automate', { objective: '4.7', keep: 'Provision and deprovision accounts from the HR system, create resources from templates with security groups attached, run security tests on every build (CI), and disable access or services automatically when a trigger fires.' }),
    decide('A year of automation at a growing company', [
      step(
        { phase: 'Accounts', situation: 'The company hires 30 people a month. Help desk staff create each account by hand from an email, and leavers are sometimes still active weeks later.', question: 'What should be automated first?' },
        { text: 'Provision accounts from the HR system when a hire is entered, with access set by role, and disable them when HR records the leaving date', feedback: 'User provisioning and deprovisioning from one source of truth gives every hire the right access on day one and removes leavers on time, with no email to forget.' },
        { text: 'A script that gives every new account the same broad access, so nobody waits for permissions', feedback: 'That is fast but breaks least privilege. Automation should apply the right role, not the widest one.' },
        { text: 'A reminder email to the help desk every Friday to check for leavers', feedback: 'A reminder still depends on a person acting. The leaver problem stays because the step is still manual.' },
      ),
      step(
        { phase: 'Resources', situation: 'Developers create cloud servers by hand. Last month one came up with remote desktop open to the internet.', question: 'Which change should be automated?' },
        { text: 'Create servers only from templates that attach approved security groups, so an open remote desktop port is never part of the build', feedback: 'Resource provisioning from a template gives standard configurations: every server comes up with the same approved security groups, which also lets the company scale securely.' },
        { text: 'Let developers click through the cloud console as before, and scan for open ports once a month', feedback: 'A monthly scan finds the mistake weeks after it was made. Automation should stop it being made at all.' },
        { text: 'Have the security team create every server by hand instead', feedback: 'That is slower and still manual. People make the same mistakes; templates do not.' },
      ),
      step(
        { phase: 'Software', situation: 'The developers release new code every day. A library with a known critical flaw reached production last quarter.', question: 'What should be automated?' },
        { text: 'Run security tests and a library scan in the build pipeline on every change, and stop the release if they fail', feedback: 'Continuous integration and testing checks every change automatically, so a known-bad library fails the build before it ever reaches production.' },
        { text: 'A yearly penetration test of the application', feedback: 'A test once a year cannot keep up with daily releases. The flaw could be live for months before it is found.' },
        { text: 'Ask developers to check their libraries before each release', feedback: 'A manual check is easy to skip on a busy day. The point is to make the check impossible to skip.' },
      ),
      step(
        { phase: 'Response', situation: 'The SIEM sees an account signing in from two countries an hour apart, at 03:00. The on-call analyst takes 40 minutes to wake up and respond.', question: 'What would you automate?' },
        { text: 'Disable the account and revoke its sessions automatically, open a ticket, and escalate to the on-call analyst to confirm', feedback: 'Disabling access in seconds is the reaction time a person at 03:00 cannot match. The ticket and escalation keep a human in the loop to re-enable it if it was legitimate.' },
        { text: 'Delete the account automatically', feedback: 'Deletion cannot be undone if the sign-ins were legitimate, and it destroys evidence. Disabling stops the attacker just as well.' },
        { text: 'Wait for the analyst, since automation should never change accounts', feedback: 'Forty minutes is a long time for an attacker with a working account. Disabling access is a standard automated action, with a guard rail and escalation around it.' },
      ),
    ]),

    h('Benefits and considerations', { objective: '4.7', keep: 'Benefits: efficiency, enforcing baselines, standard configurations, scaling securely, employee retention, reaction time, a workforce multiplier. Considerations: complexity, cost, single points of failure, technical debt and ongoing supportability.' }),
    pbq('Was it worth it?', TRADEOFFS),
  ],
  check: [
    mcq('A SOAR playbook could block the sender of every phishing email automatically. Which control stops it blocking the company\'s own domain?',
      'A guard rail', ['An escalation', 'A workforce multiplier', 'A ticket'],
      'A guard rail limits what automation may do, such as never blocking your own domain or an allow-listed partner, so one wrong verdict cannot cause an outage.'),
    mcq('Every playbook depends on one threat intelligence API. When it goes down, nothing is processed. What does this describe?',
      'A single point of failure', ['Technical debt', 'Ongoing supportability', 'Complexity'],
      'One component everything depends on, with no fallback, is a single point of failure. A playbook needs a path, such as escalating to an analyst, for when it fails.'),
    mcq('Which is the BEST reason to provision accounts automatically from the HR system?',
      'Joiners get the right access on day one and leavers lose it on time', ['It removes the need for multifactor authentication', 'It gives every new account administrator rights', 'It lets each new user choose their own access level on day one'],
      'Driving provisioning and deprovisioning from one source of truth means access follows the person\'s role and leaving date, with no manual step to forget.'),
  ],
};
