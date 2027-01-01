import { LessonBody } from '../../networking.model';
import { decide, exam, h, list, mcq, p, recap, table, trap, words } from '../dsl';
import { handsOn, wordsFrom } from '../hands-on';

export const RESPONDING_TO_INCIDENTS: LessonBody = {
  goals: [
    'Put the seven incident response phases in order and say what happens in each',
    'Explain how teams train and test: tabletop exercises and simulations',
    'Tell root cause analysis from threat hunting',
    'Handle evidence: legal hold, chain of custody, order of volatility, preservation, reporting and e-discovery',
  ],
  blocks: [
    recap('The **incident response policy** says who responds, and a **playbook** gives the steps for one kind of incident. The 4.4 module covered the monitoring that raises the alarm. This module follows an incident from preparation to lessons learned, and covers handling evidence so it holds up later.'),
    words(
      ['Incident', 'An event that harms, or threatens, the confidentiality, integrity or availability of systems or data'],
      ['Containment', 'Stopping an incident from spreading, such as isolating an infected computer'],
      ['Eradication', 'Removing the cause: the malware, the attacker\'s accounts, the flaw they used'],
      ['Root cause', 'The underlying reason an incident happened, such as an unpatched server'],
      ['Threat hunting', 'Searching proactively for attackers who have not triggered any alert'],
      ['Digital forensics', 'Collecting and analyzing digital evidence in a way that holds up in court'],
      ['Chain of custody', 'A record of everyone who handled a piece of evidence, when and why'],
      ['Order of volatility', 'Collecting evidence that disappears fastest first, such as memory before disk'],
      ...wordsFrom('incident-response', 'Event', 'Indicator of compromise (IoC)', 'CSIRT', 'Playbook', 'Isolation', 'Recovery', 'Forensic image', 'Write blocker', 'Legal hold', 'TTP'),
    ),

    h('The incident response process', { objective: '4.8', keep: 'Preparation, detection, analysis, containment, eradication, recovery, lessons learned. Contain before you eradicate, and never skip lessons learned.' }),
    {
      type: 'flow', direction: 'down',
      caption: 'The seven phases, in order.',
      nodes: [
        { label: 'Preparation', sub: 'Plans, playbooks, trained team, tools and contacts ready before anything happens', tone: 'neutral' },
        { label: 'Detection', sub: 'An alert, a user report or a hunt notices something wrong', tone: 'warn' },
        { label: 'Analysis', sub: 'Is it real? How bad? What is affected? Decide the priority', tone: 'warn' },
        { label: 'Containment', sub: 'Stop the spread: isolate hosts, block addresses, disable accounts', tone: 'danger' },
        { label: 'Eradication', sub: 'Remove the malware, the attacker\'s access and the flaw they used', tone: 'danger' },
        { label: 'Recovery', sub: 'Restore systems from clean backups and watch them closely', tone: 'safe' },
        { label: 'Lessons learned', sub: 'Review what happened and improve plans and controls', tone: 'accent' },
      ],
    },
    {
      type: 'sequence', title: 'One ransomware incident at Fernco, phase by phase',
      steps: [
        { from: 'IR team', to: 'Playbooks', label: 'Preparation (months before)',
          note: 'A ransomware playbook, an on-call rota, offline backups tested each quarter, and the outside forensics firm\'s number on the contact list.' },
        { from: 'EDR', to: 'SOC', label: 'Detection: 02:14',
          note: 'Endpoint detection and response (EDR) alerts: a process on file server FS-02 is renaming hundreds of files to .locked every minute.' },
        { from: 'SOC', to: 'IR lead', label: 'Analysis: 02:20',
          note: 'Real, not a false positive. Two more servers show the same process. Priority: critical. The incident response (IR) lead is paged and the playbook opened.' },
        { from: 'IR team', to: 'Network', label: 'Containment: 02:31',
          note: 'The three servers are isolated on the quarantine network, the account that launched the process is disabled, and the attacker\'s address is blocked at the firewall.' },
        { from: 'IR team', to: 'Servers', label: 'Eradication: day 1',
          note: 'Memory and disks imaged for evidence first. Then the malware, a scheduled task it created and a rogue admin account are removed, and the virtual private network (VPN) flaw it came through is patched.' },
        { from: 'IR team', to: 'Backups', label: 'Recovery: days 1 to 3',
          note: 'Servers rebuilt and data restored from the offline backup taken at midnight, then watched closely for a week in case the attacker returns.' },
        { from: 'IR lead', to: 'Leadership', label: 'Lessons learned: day 10',
          note: 'Root cause: the VPN patch sat untested for six weeks. Changes: a 7-day deadline for critical remote access patches, and multifactor authentication (MFA) on the service account.' },
      ],
    },
    trap('Containment comes **before** eradication. Wiping one infected machine while the attacker still has access elsewhere just alerts them. Stop the spread first, then clean up.'),
    p('**Lessons learned**, also called **post-incident activity**, is a meeting soon after the incident: what happened, what worked, what did not, and what to change. Its output feeds back into **preparation**, which is why the process is drawn as a cycle in many books.'),
    ...handsOn('incident-response', 'Work through an incident'),

    h('Preparation, training and testing', { objective: '4.8', keep: 'Prepare before anything happens: a plan with roles and contacts, a CSIRT, playbooks and runbooks, and tools ready. Train the team on them. Test with tabletop exercises (talking a scenario through) and simulations (acting one out), then fix the gaps.' }),
    p('Preparation is the step that decides how every other step goes, because in the middle of an incident nobody has time to work out who is in charge or where the backups are. Before anything happens, an organization needs:'),
    list(
      'An **incident response plan (IRP)**: who is on the team, who may make which decisions (such as taking the web shop offline), and who must be told: management, legal, regulators, customers and possibly law enforcement. Contact details must work even if email is down.',
      'A **computer security incident response team (CSIRT)**, also called a **computer incident response team (CIRT)**, with clear roles, plus outside help, such as a forensics firm, arranged in advance. National teams that warn about new threats are often called a **computer emergency response team (CERT)**.',
      '**Playbooks** for common incidents (ransomware, phishing, a lost laptop), saying what to do and who decides, and **runbooks**: the detailed technical steps, often automated, such as how to isolate a host in the EDR console.',
      'Tools ready before they are needed: forensic laptops, write blockers, clean storage for evidence, offline backups, and logging turned on everywhere.',
    ),
    table(
      ['Activity', 'What it is'],
      [
        ['**Training**', 'Teaching responders their roles, the playbooks and the tools, and teaching all staff how to report an incident'],
        ['**Tabletop exercise**', 'The team sits together and talks through a scenario, step by step, with no systems touched. Cheap and good at finding gaps in the plan, such as two people both thinking the other calls the regulator'],
        ['**Simulation**', 'A realistic practice incident, such as a staged ransomware attack on test systems, where people act as they would for real. Tests tools, people and timing under pressure'],
      ],
    ),
    p('Each exercise ends with a list of gaps, each with an owner and a date. An exercise that finds problems and fixes none of them was only a meeting.'),

    h('Root cause analysis and threat hunting', { objective: '4.8', keep: 'Root cause analysis looks back to find why an incident happened, so it cannot happen again. Threat hunting looks for attackers who have not set off any alert yet.' }),
    p('**Root cause analysis (RCA)** and threat hunting both dig deeper than one alert, in opposite directions:'),
    table(
      ['', 'Root cause analysis', 'Threat hunting'],
      [
        ['**When**', 'After an incident', 'Any time, with no alert'],
        ['**Question**', 'Why did this happen?', 'Is an attacker already here, unnoticed?'],
        ['**Example**', 'Ransomware got in through a remote access server missing a patch from March', 'Searching every host for a tool a new threat report says attackers are using'],
      ],
    ),
    p('**Threat hunting** turns detection around. Instead of waiting for an alert, a hunter starts from a **hypothesis**. It often comes from **threat intelligence** about how a particular attacker works, known as their **tactics, techniques and procedures (TTPs)**: "an attacker who got in through phishing would run PowerShell on file servers at night". They search logs and endpoints for exactly that, separate it from the normal activity it resembles, and either find an intruder the automatic tools missed or turn the search into a new detection rule.'),
    p('Hunters and responders describe attacks with three common frameworks:'),
    table(
      ['Framework', 'What it describes'],
      [
        ['**MITRE Adversarial Tactics, Techniques, and Common Knowledge (ATT&CK)**', 'A matrix of the tactics (goals, such as persistence) and techniques (methods) real attackers have used. Hunters pick a technique and search for it'],
        ['**Cyber Kill Chain**', 'Seven stages of an attack, from reconnaissance through weaponization, delivery, exploitation, installation and command and control to actions on objectives. Breaking any link stops the attack'],
        ['**Diamond Model**', 'Links four points of every intrusion: the adversary, their infrastructure, their capability and the victim, so one known point leads to the others'],
      ],
    ),
    p('Fixing only the symptom brings the incident back. If ransomware is removed but the unpatched server that let it in is not fixed, the attacker can walk straight back in.'),
    ...handsOn('incident-response', 'Hunt from an intel report'),

    h('Digital forensics', { objective: '4.8', keep: 'Put a legal hold on relevant data. Acquire evidence in order of volatility, hash it, and keep a chain of custody. Preserve originals and work on copies. Report findings; e-discovery is finding and handing over electronic evidence for a legal case.' }),
    table(
      ['Step', 'What it involves'],
      [
        ['**Legal hold**', 'An order to keep all data that might be relevant, overriding normal deletion schedules'],
        ['**Acquisition**', 'Collecting evidence in **order of volatility**: central processing unit (CPU) and memory first, then running processes and network connections, then disk, then backups and logs stored elsewhere'],
        ['**Preservation**', 'Copying evidence bit for bit, hashing the original and the copy to prove they match, and working only on the copy. In the cloud, automation can destroy evidence first: turn on termination protection or detach the server from auto-scaling, isolate it, then capture its memory and snapshot its disks'],
        ['**Chain of custody**', 'Recording every person who handled the evidence, when, where and why, so nobody can claim it was tampered with'],
        ['**Reporting**', 'A clear account of what was found, how, and what it shows, written for managers, lawyers or a court. It states only facts another examiner could reproduce: what was examined, how, what was found and when. Opinions about motive or intent are left out, for the legal process to decide'],
        ['**E-discovery**', 'Finding, collecting and handing over electronic information as part of a legal case'],
      ],
    ),
    table(
      ['Order', 'Evidence', 'Lost when'],
      [
        ['1', 'CPU registers and cache', 'Within nanoseconds'],
        ['2', 'Memory (random access memory, RAM): running processes, network connections, keys', 'The machine is switched off'],
        ['3', 'Temporary files and swap space', 'Overwritten as the machine keeps working'],
        ['4', 'Disk', 'Deleted or overwritten, but lasts far longer'],
        ['5', 'Remote logs and monitoring data', 'Rotated out on a schedule, often days or weeks'],
        ['6', 'Backups and archives', 'Kept for months or years'],
      ],
    ),
    p('A chain of custody form travels with each item. A gap in it lets the other side argue the evidence was swapped or changed:'),
    table(
      ['When', 'Released by', 'Received by', 'Why', 'Hash checked'],
      [
        ['Mar 3 03:05', 'K Osei (responder)', 'Evidence locker 2', 'Disk image of FS-02 stored', 'Yes, matches'],
        ['Mar 4 09:10', 'Evidence locker 2', 'R Diaz (forensics firm)', 'Analysis', 'Yes, matches'],
        ['Mar 9 16:40', 'R Diaz', 'Evidence locker 2', 'Analysis finished', 'Yes, matches'],
      ],
    ),
    exam('If a question asks what to collect **first**, pick the most volatile: **memory** (RAM) before the hard disk, and never switch the machine off first, because that loses the memory.'),
    ...handsOn('incident-response', 'Review the forensic report'),
    ...handsOn('incident-response', 'Practice: forensics and the response order'),

    h('Response calls', { objective: '4.8', keep: 'Contain every affected system before cleaning any. Collect memory before pulling the plug. Every hand-off goes on the chain of custody. Fix the root cause, not just the symptom.' }),
    decide('Fernco\'s incident bridge', [
      {
        situation: 'The attacker has access to three servers. An admin wants to wipe and rebuild the first one straight away.',
        question: 'What should happen first?',
        options: [
          { text: 'Contain all three servers, then eradicate', best: true, feedback: 'Right. Cleaning one while the attacker still holds the others only warns them; stop the spread everywhere first.' },
          { text: 'Rebuild the first server now', feedback: 'The attacker keeps two footholds and learns they were spotted. Eradication comes after containment.' },
          { text: 'Restore all three from backup', feedback: 'Recovery before eradication just gives the attacker clean systems to take over again.' },
        ],
      },
      {
        situation: 'A compromised laptop is still powered on and connected. A manager says to switch it off to stop the damage.',
        question: 'What should the responder do?',
        options: [
          { text: 'Switch it off as asked', feedback: 'Switching off loses memory: running processes, network connections and possibly encryption keys.' },
          { text: 'Disconnect it from the network and capture memory first', best: true, feedback: 'Right. Disconnecting contains it, and memory is the most volatile evidence, so it is collected before anything else.' },
          { text: 'Image the hard disk first', feedback: 'The disk lasts; memory does not. Order of volatility puts memory ahead of disk.' },
        ],
      },
      {
        situation: 'The disk image was handed to an outside analyst at a coffee shop. Nobody wrote it down.',
        question: 'What problem has this created?',
        options: [
          { text: 'None, as long as the analyst is trusted', feedback: 'Trust is not proof. Without a record, the other side can claim the evidence was changed.' },
          { text: 'A legal hold violation', feedback: 'A legal hold is about keeping data; the problem here is the missing record of who handled it.' },
          { text: 'A gap in the chain of custody', best: true, feedback: 'Right. Every hand-off must be recorded with who, when and why, or the evidence may not hold up.' },
        ],
      },
      {
        situation: 'The same phishing kit has infected the finance team three times this year. Each time, the laptops were cleaned.',
        question: 'What has been missing?',
        options: [
          { text: 'Root cause analysis and real lessons learned', best: true, feedback: 'Right. Cleaning fixes the symptom; finding why the email keeps getting through and fixing that stops a fourth time.' },
          { text: 'Faster laptop rebuilds', feedback: 'Faster cleanup still treats only the symptom; the infection will return the same way.' },
          { text: 'More tabletop exercises', feedback: 'Exercises test the plan, but the problem here is an unfixed cause, not an untested plan.' },
        ],
      },
    ], 'Make the call at each stage of the incident.'),
  ],
  check: [
    mcq('A worm is spreading between workstations. The team has identified it. What should they do next?',
      'Isolate the infected workstations from the network', ['Hold a lessons learned meeting', 'Reimage the first infected workstation now', 'Restore every workstation from backup'],
      'Containment comes before eradication and recovery. Isolating the hosts stops the spread.'),
    mcq('Which should a forensic investigator collect first from a running, compromised server?',
      'The contents of memory', ['The hard disk image', 'Last month\'s backups', 'The firewall logs on the security information and event management (SIEM) system'],
      'Memory is the most volatile evidence and is lost when the machine powers off, so it comes first.'),
    mcq('Weeks after an incident, a lawyer asks who had the seized laptop on each day and why. What document answers this?',
      'The chain of custody', ['The legal hold notice', 'The lessons learned report', 'The incident response policy'],
      'The chain of custody records every person who handled the evidence, when and why.'),
    mcq('Analysts search all servers for signs of a new attack technique, although no alert has fired. What is this?',
      'Threat hunting', ['Root cause analysis', 'A tabletop exercise', 'E-discovery'],
      'Searching for undetected attackers without an alert is threat hunting.'),
  ],
};
