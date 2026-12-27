import { MatchQuestion } from '../../../../models/exam.model';
import { LessonBody } from '../../networking.model';
import { cvssCalc, exam, examPbqs, h, mcq, p, pbq, pick, recap, words } from '../dsl';

const PRIORITIZE: MatchQuestion = {
  id: 'topic-vulnerabilities-prioritize', domain: 4, objective: '4.3', kind: 'match',
  scenario: 'This week\'s scans produced the findings below. The company\'s policy: anything exposed and actively exploited is fixed within 24 hours, other confirmed findings within 30 days, and a risk the business accepts needs a documented exception with an owner and an end date.',
  blocks: [
    { kind: 'table', title: 'Scan findings', columns: ['ID', 'Finding', 'CVSS', 'Internet-facing', 'Known exploited'], rows: [
      ['F1', 'Remote code execution in the VPN gateway', '9.8', 'Yes', 'Yes'],
      ['F2', 'Script injection on the public customer portal', '6.1', 'Yes', 'Yes'],
      ['F3', 'Privilege escalation on the internal file server', '7.8', 'No', 'No'],
      ['F4', 'Old Secure Shell (SSH) version reported from the banner of a web server; the package changelog shows the vendor backported the fix', '8.1', 'Yes', 'No'],
      ['F5', 'Remote code execution on an isolated lab machine with no data, being retired in two weeks', '9.1', 'No', 'No'],
    ] },
  ],
  stem: 'Choose the right response to each finding, then name the scanning problem in the last item.',
  choices: ['Fix within 24 hours', 'Fix within 30 days', 'Accept with a documented exception', 'False positive: close it with evidence'],
  prompts: [
    { label: 'F1: the VPN gateway', answer: 'Fix within 24 hours',
      why: 'Critical, reachable from the internet and already being exploited: this is the most urgent finding on the list.' },
    { label: 'F2: the customer portal', answer: 'Fix within 24 hours',
      why: 'Only a medium score, but it is exposed and attackers are using it now, so it goes ahead of higher-scored internal findings.' },
    { label: 'F3: the internal file server', answer: 'Fix within 30 days',
      why: 'High severity but internal and not known to be exploited, so it is patched in the normal cycle.' },
    { label: 'F4: the web server\'s SSH banner', answer: 'False positive: close it with evidence',
      why: 'The scanner judged by the version string, but the fix was backported. Record the changelog as evidence so it is not reopened.' },
    { label: 'F5: the lab machine', answer: 'Accept with a documented exception',
      why: 'It is isolated, holds no data and is about to be retired, so fixing it costs more than the risk. Document the exception with an end date.' },
    { label: 'A non-credentialed scan missed a vulnerable library inside an application that a credentialed scan later found. What was the first result?',
      choices: ['A false negative', 'A false positive', 'A true positive', 'A true negative'], answer: 'A false negative',
      why: 'The flaw was there and the scan said nothing: a false negative. Credentialed scans sign in and see installed software, so they miss far less.' },
  ],
  takeaway: 'Severity is only the start: exposure, active exploitation and the value of the asset decide the order, false positives are closed with evidence, and accepted risks get a documented exception.',
};

export const VULNERABILITIES: LessonBody = {
  goals: [
    'Score a vulnerability with CVSS 3.1 and read its vector string',
    'Prioritize findings using exposure, exploitation and asset value, not the score alone',
    'Choose how flaws are found: code analysis, package monitoring, scans, threat feeds, penetration tests and bug bounties',
    'Choose a response, from patching to a documented exception, and validate that it worked',
  ],
  blocks: [
    recap('From topic 7: risk is likelihood times impact, and you can mitigate, transfer, avoid or accept it. From topic 12: patching on a schedule is part of hardening. Vulnerability management is the loop that finds what needs patching and decides what comes first.'),
    words(
      ['Vulnerability', 'A weakness that could be exploited, such as a software bug or a misconfiguration'],
      ['Exploit', 'Code or a technique that takes advantage of a vulnerability'],
      ['CVE', 'Common Vulnerabilities and Exposures: the public ID for a known flaw, such as CVE-2021-44228'],
      ['CVSS', 'Common Vulnerability Scoring System: a 0 to 10 severity score'],
      ['National Vulnerability Database (NVD)', 'The US database of CVEs with their scores'],
      ['Credentialed scan', 'A scan that signs in to each system, so it can see installed software and settings'],
      ['False positive', 'The scanner reports a flaw that is not really there'],
      ['False negative', 'The scanner misses a flaw that is there'],
      ['Exception', 'A documented decision to accept a vulnerability for a time, with an owner'],
      ['Zero-day', 'A flaw attackers know about before a fix exists'],
      ['Static code analysis', 'Reading an application\'s source code for flaws without running it'],
      ['Dynamic analysis', 'Testing a running application from outside, as an attacker would'],
      ['Package monitoring', 'Tracking the open-source packages an application includes, and new flaws found in them'],
      ['Threat feed', 'A stream of news about current threats: OSINT, paid feeds, sector groups and dark web monitoring'],
      ['Information Sharing and Analysis Center (ISAC)', 'Organizations in one sector sharing what is attacking them'],
      ['Bug bounty', 'A program that pays outside researchers for reporting flaws responsibly'],
    ),

    h('CVSS: scoring how bad a flaw is', { objective: '4.3', keep: 'CVSS 3.1 scores a flaw from 0 to 10 from eight base metrics: how it is reached, how hard it is, privileges, user interaction, scope, and impact on confidentiality, integrity and availability. 9.0 and above is critical.' }),
    p('A **CVSS base score** describes a flaw the same way for everyone. The **exploitability** metrics say how easy the attack is; the **impact** metrics say how much damage it does; **scope** says whether it reaches beyond the vulnerable component. The result comes with a **vector string** that records every choice, such as `CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H` (9.8, critical).'),
    p('The base score stays as the vendor published it. **Environmental metrics** adjust it for your own systems, such as a tool reachable from only two admin workstations and holding no confidential data, and **temporal metrics** (called threat metrics in CVSS 4.0) track whether exploits and fixes exist yet. Prioritize on your environmental result.'),
    cvssCalc(),
    exam('Know the bands: **0.1 to 3.9 low, 4.0 to 6.9 medium, 7.0 to 8.9 high, 9.0 to 10.0 critical**. Network vector, low complexity, no privileges and no user interaction push a score up.'),

    h('Try it: a week of scan findings', { objective: '4.3', keep: 'Order findings by exposure and active exploitation first, then severity and asset value. Close false positives with evidence, and accept low-value risks only with a documented exception.' }),
    pbq('Try it: prioritize this week\'s findings', PRIORITIZE),

    h('Find the flaws first', { objective: '4.3', keep: 'Static analysis reads code; dynamic analysis tests the running app; package monitoring watches open-source parts; a software bill of materials lists what bought software contains; credentialed scans check servers; threat feeds bring outside news, peers first; people find logic flaws; a rescan proves the fix.' }),
    p('Eight flaws turn up in the shop over one year. Each way of looking finds only some of them. A supplier\'s **software bill of materials (SBOM)** is its list of what is inside the software it sells you.'),
    exam('A **penetration test** is a point-in-time attack by hired testers under **rules of engagement** (the agreed limits on what, when and how they may test); a **bug bounty** runs all year and pays only for valid findings. Both are forms of **responsible disclosure**: a set way for flaws to reach you before attackers use them.'),
    pick('flaws'),

    h('Practice: the full process', { objective: '4.3', keep: 'Identify, confirm, prioritize, remediate through change management, rescan to validate, and report.' }),
    examPbqs('vulnerabilities'),
  ],
  check: [
    mcq('A scanner reports a critical flaw, but the vendor\'s changelog shows the fix was backported into the installed package. What is the finding?',
      'A false positive', ['A false negative', 'A zero-day', 'A compensating control'],
      'The scanner reported a flaw that is not present, a false positive. Record the evidence and close it.'),
    mcq('Which finding should be fixed first?',
      'CVSS 6.5, internet-facing and on a known exploited list', ['CVSS 9.0 on an isolated test machine', 'CVSS 7.2 on an internal server, not known to be exploited', 'CVSS 8.0 on a system already scheduled for retirement'],
      'Exposure and active exploitation make the medium flaw the most likely to be used against you right now.'),
    mcq('A legacy system cannot be patched. Which response reduces the risk without a patch?',
      'Move it to an isolated network segment with tightly limited access', ['Rescan it every day so that any attempt to exploit it is spotted at once', 'Lower its CVSS score', 'Delete the finding from the report'],
      'Segmentation is a compensating control: it limits who can reach the flaw. Rescanning only confirms the flaw is still there.'),
    mcq('What does AV:N mean in a CVSS vector?',
      'The flaw can be exploited over the network', ['No attack vector exists', 'No privileges are needed', 'There is no impact on availability'],
      'AV is attack vector, and N is Network: the most exposed value, reachable from anywhere that can connect.'),
  ],
};
