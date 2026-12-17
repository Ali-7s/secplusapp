import { LessonBody } from '../../networking.model';
import { exam, h, mcq, p, recap, table, trap, tryIt, words } from '../dsl';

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
    trap('Containment comes **before** eradication. Wiping one infected machine while the attacker still has access elsewhere just alerts them. Stop the spread first, then clean up.'),
    p('**Lessons learned** is a meeting soon after the incident: what happened, what worked, what did not, and what to change. Its output feeds back into **preparation**, which is why the process is drawn as a cycle in many books.'),
    tryIt(['incident-response', 'Work through an incident']),

    h('Training and testing', { objective: '4.8', keep: 'Train the team on its roles and playbooks. Test with tabletop exercises (talking through a scenario) and simulations (acting one out with real tools), then fix the gaps they reveal.' }),
    table(
      ['Activity', 'What it is'],
      [
        ['**Training**', 'Teaching responders their roles, the playbooks and the tools, and teaching all staff how to report an incident'],
        ['**Tabletop exercise**', 'The team sits together and talks through a scenario, step by step, with no systems touched. Cheap and good at finding gaps in the plan'],
        ['**Simulation**', 'A realistic practice incident, such as a staged ransomware attack on test systems, where people act as they would for real'],
      ],
    ),

    h('Root cause analysis and threat hunting', { objective: '4.8', keep: 'Root cause analysis looks back to find why an incident happened, so it cannot happen again. Threat hunting looks for attackers who have not set off any alert yet.' }),
    table(
      ['', 'Root cause analysis', 'Threat hunting'],
      [
        ['**When**', 'After an incident', 'Any time, with no alert'],
        ['**Question**', 'Why did this happen?', 'Is an attacker already here, unnoticed?'],
        ['**Example**', 'Ransomware got in through a remote access server missing a patch from March', 'Searching every host for a tool a new threat report says attackers are using'],
      ],
    ),
    p('Fixing only the symptom brings the incident back. If ransomware is removed but the unpatched server that let it in is not fixed, the attacker can walk straight back in.'),
    tryIt(['incident-response', 'Hunt from an intel report']),

    h('Digital forensics', { objective: '4.8', keep: 'Put a legal hold on relevant data. Acquire evidence in order of volatility, hash it, and keep a chain of custody. Preserve originals and work on copies. Report findings; e-discovery is finding and handing over electronic evidence for a legal case.' }),
    table(
      ['Step', 'What it involves'],
      [
        ['**Legal hold**', 'An order to keep all data that might be relevant, overriding normal deletion schedules'],
        ['**Acquisition**', 'Collecting evidence in **order of volatility**: CPU and memory first, then running processes and network connections, then disk, then backups and logs stored elsewhere'],
        ['**Preservation**', 'Copying evidence bit for bit, hashing the original and the copy to prove they match, and working only on the copy'],
        ['**Chain of custody**', 'Recording every person who handled the evidence, when, where and why, so nobody can claim it was tampered with'],
        ['**Reporting**', 'A clear account of what was found, how, and what it shows, written for managers, lawyers or a court'],
        ['**E-discovery**', 'Finding, collecting and handing over electronic information as part of a legal case'],
      ],
    ),
    exam('If a question asks what to collect **first**, pick the most volatile: **memory** (RAM) before the hard disk, and never switch the machine off first, because that loses the memory.'),
    tryIt(['incident-response', 'Review the forensic report'], ['incident-response', 'Practice: forensics and the response order']),
  ],
  check: [
    mcq('A worm is spreading between workstations. The team has identified it. What should they do next?',
      'Isolate the infected workstations from the network', ['Hold a lessons learned meeting', 'Reimage the first infected workstation now', 'Restore every workstation from backup'],
      'Containment comes before eradication and recovery. Isolating the hosts stops the spread.'),
    mcq('Which should a forensic investigator collect first from a running, compromised server?',
      'The contents of memory', ['The hard disk image', 'Last month\'s backups', 'The firewall logs on the SIEM'],
      'Memory is the most volatile evidence and is lost when the machine powers off, so it comes first.'),
    mcq('Weeks after an incident, a lawyer asks who had the seized laptop on each day and why. What document answers this?',
      'The chain of custody', ['The legal hold notice', 'The lessons learned report', 'The incident response policy'],
      'The chain of custody records every person who handled the evidence, when and why.'),
    mcq('Analysts search all servers for signs of a new attack technique, although no alert has fired. What is this?',
      'Threat hunting', ['Root cause analysis', 'A tabletop exercise', 'E-discovery'],
      'Searching for undetected attackers without an alert is threat hunting.'),
  ],
};
