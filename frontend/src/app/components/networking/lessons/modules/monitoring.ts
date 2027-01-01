import { LessonBody } from '../../networking.model';
import { decide, exam, h, list, mcq, p, recap, table, trap, tryIt, words } from '../dsl';
import { handsOn, wordsFrom } from '../hands-on';

export const MONITORING: LessonBody = {
  goals: [
    'Say what to monitor on systems, applications and infrastructure',
    'Explain log aggregation, alerting, reporting and archiving, and how alerts are tuned and answered',
    'Tell a security information and event management (SIEM) from antivirus, data loss prevention (DLP), Simple Network Management Protocol (SNMP) traps and NetFlow',
    'Explain Security Content Automation Protocol (SCAP), benchmarks, and agent-based versus agentless monitoring',
  ],
  blocks: [
    recap('Networking lesson 8 showed what attacks look like in firewall and server logs, and the 4.3 module covered vulnerability scanning. This module is about the system around those logs: collecting them, turning them into alerts, and the tools that feed them.'),
    words(
      ['Log', 'A timestamped record of an event, such as a sign-in, a blocked connection or an error'],
      ['Log aggregation', 'Collecting logs from many sources into one place, in a common format'],
      ['SIEM', 'Security information and event management: a system that aggregates logs, links related events and raises alerts'],
      ['Alert tuning', 'Adjusting rules and thresholds so alerts catch real attacks without drowning analysts in false ones'],
      ['Quarantine', 'Isolating a suspicious file or device so it cannot do harm while it is investigated'],
      ['Agent', 'Software installed on a device to report on it or protect it'],
      ['Benchmark', 'A published list of secure settings to compare systems against'],
      ['NetFlow', 'A record of network conversations: who talked to whom, when, on which ports, and how much data, without the contents'],
      ...wordsFrom('logs', 'Correlation', 'Alert', 'Baseline', 'Signature-based', 'Anomaly-based', 'False positive', 'False negative', 'Alert fatigue', 'SNMP trap', 'Archiving'),
    ),

    h('What to monitor', { objective: '4.4', keep: 'Monitor systems (servers and endpoints), applications (sign-ins, errors, transactions) and infrastructure (network devices, firewalls, cloud). Send it all to one place.' }),
    table(
      ['Resource', 'Examples of what to watch'],
      [
        ['**Systems**', 'Servers and endpoints: sign-ins, new accounts, processes started, central processing unit (CPU) and disk use, security tool alerts'],
        ['**Applications**', 'Sign-ins and failures, errors, unusual transactions, admin actions'],
        ['**Infrastructure**', 'Firewalls, routers, switches, access points and cloud services: blocked traffic, configuration changes, device health'],
      ],
    ),
    tryIt(['investigation-data', 'Hunt through a night of events']),

    h('The monitoring cycle', { objective: '4.4', keep: 'Aggregate logs, alert on what matters, scan for weaknesses, report trends and archive for the retention period. Answer alerts by quarantining and fixing, validate the fix, and tune rules to cut false positives.' }),
    {
      type: 'flow', direction: 'down',
      caption: 'From raw events to a closed alert.',
      nodes: [
        { label: 'Collect and aggregate', sub: 'Logs from systems, apps and infrastructure, into one place and one format', tone: 'neutral' },
        { label: 'Alert', sub: 'Rules spot patterns, such as 50 failed sign-ins in a minute', tone: 'warn' },
        { label: 'Respond', sub: 'Investigate, quarantine what is infected, fix the cause', tone: 'danger' },
        { label: 'Validate', sub: 'Confirm the fix worked and the threat is gone', tone: 'safe' },
        { label: 'Report, archive and tune', sub: 'Show trends, keep logs for the retention period, adjust noisy rules', tone: 'accent' },
      ],
    },
    p('Logs come from three kinds of computing resource. **Systems** are the servers and workstations, which record operating system events such as sign-ins and services starting. **Applications** are the programs running on them, which record their own errors and failed transactions. **Infrastructure** is the shared network equipment, such as switches, routers and firewalls. If one kind sends nothing, you cannot see an attack there.'),
    table(
      ['Activity', 'What it involves'],
      [
        ['**Log aggregation**', 'Gathering logs into one place with synchronized clocks (Network Time Protocol, NTP), so events from different devices line up'],
        ['**Alerting**', 'Rules and thresholds that notify analysts when something needs attention'],
        ['**Scanning**', 'Regular vulnerability and configuration scans, whose results also feed monitoring'],
        ['**Reporting**', 'Summaries for analysts and management: alert volumes, incidents, compliance status'],
        ['**Archiving**', 'Keeping logs for as long as policy and law require, on cheaper storage, protected from changes, while the SIEM keeps only the recent months searchable'],
        ['**Quarantine**', 'Isolating an infected file or host so it cannot spread while it is investigated'],
        ['**Alert tuning**', 'Fixing rules that fire too often (false positives) or not at all (false negatives)'],
      ],
    ),
    p('Most of this cycle runs inside a **SIEM** (security information and event management). Inside it, each event goes through five steps:'),
    list(
      '**Aggregation**: logs arrive from every system, usually by **syslog** or an installed agent, so one search covers them all. An attacker who wipes one machine\'s logs cannot wipe the copies already sent.',
      '**Normalization**: every source writes logs differently, so the SIEM turns them into common fields (time, source address, user, host, action). Then one search for `user = m.lee` finds that user in the firewall, the virtual private network (VPN) and the domain controller at once.',
      '**Correlation**: rules join events that belong together into one story, such as many failed sign-ins followed by a success from the same address, or a VPN sign-in from abroad while the same badge is used in the office.',
      '**Alerting**: a match raises an alert, with the events that caused it attached, for an analyst to investigate.',
      '**Retention, reporting and dashboards**: events are kept for investigations and for as long as law and policy require, and dashboards show the state at a glance.',
    ),
    trap('Too many alerts is a security problem, not just an annoyance: analysts start ignoring them (alert fatigue) and miss the real one. Tuning is part of monitoring, not an optional extra.'),
    ...handsOn('logs', 'Alerts: right and wrong'),
    ...handsOn('logs', 'Tune the SIEM'),

    h('Correlation and tuning, worked through', { objective: '4.4', keep: 'Correlation joins events from different sources into one story worth an alert. Tuning fixes the cause of noisy alerts, narrows rules and adds context, but never just switches a rule off.' }),
    p('No single log below is alarming. The SIEM\'s correlation rule joins them because they share one user within 20 minutes:'),
    {
      type: 'sequence', title: 'Three quiet events, one alert',
      steps: [
        { from: 'VPN', to: 'SIEM', label: '01:52 sign-in for j.novak from abroad',
          note: 'J Novak has never connected from this country. On its own: unusual, low priority.' },
        { from: 'Domain controller', to: 'SIEM', label: '01:58 j.novak added to Backup Operators',
          note: 'Group changes happen every day. On its own: routine.' },
        { from: 'NetFlow', to: 'SIEM', label: '02:09 18 GB out from FS-01 to 198.51.100.77',
          note: 'Large uploads happen during backups. On its own: possibly normal.' },
        { from: 'SIEM', to: 'Analyst', label: 'Correlated alert: critical',
          note: 'Rule: "new country sign-in, then privilege change, then large upload, same user, within 30 minutes". One alert with all three events attached.' },
      ],
    },
    p('Tuning, worked through. The rule "5 failed sign-ins in 10 minutes" fired 412 times last week, and analysts stopped reading it:'),
    table(
      ['Finding', 'Tuning change', 'Alerts per week'],
      [
        ['390 came from one backup service account with an old saved password', 'Fix the account\'s saved password (fix the cause, not the rule)', '22'],
        ['15 were staff mistyping after a password change', 'Ignore failures followed by a success within 2 minutes from the same device', '7'],
        ['7 were real: one password spray across 40 accounts', 'Keep, and add a rule for many accounts failing from one source', '7 real'],
      ],
    ),
    trap('Turning a noisy rule **off** swaps false positives for false negatives. Tune it: fix the cause, narrow the rule, add context.'),

    h('The tools', { objective: '4.4', keep: 'SIEM: aggregates and correlates logs and alerts. Antivirus: finds malware on a host. DLP: stops sensitive data leaving. SNMP traps: devices push alerts. NetFlow: who talked to whom and how much. SCAP and benchmarks: check settings automatically.' }),
    table(
      ['Tool', 'What it does'],
      [
        ['**SIEM**', 'Aggregates logs from everything, correlates related events across sources, alerts and reports. The center of a **security operations center (SOC)**, just as the **network operations center (NOC)** watches network health. Many SIEMs use **machine learning (ML)**, a branch of **artificial intelligence (AI)**, to learn the baseline of normal'],
        ['**Antivirus**', 'Finds and removes malware on a device, by signatures and by behavior. Signatures need regular updates: an isolated network gets them through a controlled transfer of hash-verified files, never by connecting it to the internet'],
        ['**Data loss prevention (DLP)**', 'Spots sensitive data, such as card numbers, leaving by email, upload or Universal Serial Bus (USB), and blocks or reports it. Network DLP can read uploads over Hypertext Transfer Protocol Secure (HTTPS) only if the proxy decrypts them (Transport Layer Security (TLS) inspection); otherwise it sees nothing'],
        ['**SNMP traps**', 'Network devices push an alert to a management server the moment something happens, such as a port going down, instead of waiting to be asked'],
        ['**NetFlow**', 'Records each conversation\'s addresses, ports, times and size, without contents. Good for spotting unusual traffic, such as a huge upload at night'],
        ['**Vulnerability scanners**', 'Check systems for known flaws and weak settings on a schedule'],
        ['**SCAP**', 'Security Content Automation Protocol: a standard way to write security checks so tools can test settings and patch levels automatically. Its parts include the **Extensible Configuration Checklist Description Format (XCCDF)** for checklists and the **Open Vulnerability and Assessment Language (OVAL)** for testing a system against them'],
        ['**Benchmarks**', 'Published secure settings to check against, such as the Center for Internet Security (CIS) Benchmarks and the US government\'s Security Technical Implementation Guides (STIGs)'],
      ],
    ),
    p('Monitoring can be **agent-based** (software installed on each device, which sees in detail and works off the network) or **agentless** (the device is checked remotely, such as by a scan or by reading its logs, with nothing to install). Agents see more; agentless is easier to roll out and works where agents cannot be installed.'),
    table(
      ['', 'Agent-based', 'Agentless'],
      [
        ['How', 'Software on each device reports to the server', 'The server checks the device remotely, or reads logs it sends'],
        ['Sees', 'Processes, files and activity in detail, even off the network', 'What can be reached remotely'],
        ['Best for', 'Laptops and servers you manage', 'Printers, appliances, operational technology (OT) devices that cannot run an agent'],
      ],
    ),
    exam('Match the need to the tool: "correlate events from many sources" is a **SIEM**; "stop customer data leaving by email" is **DLP**; "see which internal host sent 40 GB out last night, without capturing packets" is **NetFlow**; "the switch should tell the monitoring server the moment a port fails" is an **SNMP trap**.'),
    tryIt(['enterprise-capabilities', 'Switch on the security tools']),

    h('Monitoring calls', { objective: '4.4', keep: 'Clocks off: fix NTP. Logs needed for years: archive them. Device cannot run an agent: monitor agentless. Noisy rule: fix the cause and tune. Data leaving: DLP. Who talked to whom: NetFlow.' }),
    decide('Fernco\'s SOC backlog', [
      {
        situation: 'Firewall events show up seven minutes after the matching server events, so the SIEM\'s rules miss the link.',
        question: 'What is the best fix?',
        options: [
          { text: 'Widen every correlation window by ten minutes', feedback: 'That hides the problem and makes every rule less precise. Fix the clocks instead.' },
          { text: 'Synchronize all device clocks with NTP', best: true, feedback: 'Right. Aggregated logs only line up when every source uses the same time, which is what NTP provides.' },
          { text: 'Send firewall logs to a separate system', feedback: 'Splitting the logs makes correlation impossible rather than fixing it.' },
        ],
      },
      {
        situation: 'Policy says firewall logs must be kept for a year, but the SIEM only has room for 30 days.',
        question: 'What fits?',
        options: [
          { text: 'Delete logs older than 30 days', feedback: 'That breaks the retention policy, and old logs are often what an investigation needs.' },
          { text: 'Keep only the alerts, not the logs', feedback: 'Investigations need the raw events behind alerts, and the policy says logs.' },
          { text: 'Archive older logs to cheaper, tamper-proof storage', best: true, feedback: 'Right. Archiving keeps logs for the retention period without filling the SIEM, protected from changes.' },
        ],
      },
      {
        situation: 'The building\'s door controllers and heating, ventilation and air conditioning (HVAC) units cannot have software installed, but must be monitored.',
        question: 'Which approach works?',
        options: [
          { text: 'Agentless monitoring: collect their logs and check them remotely', best: true, feedback: 'Right. When an agent cannot be installed, agentless monitoring reads logs, SNMP traps or scans from outside.' },
          { text: 'Install antivirus on them', feedback: 'Antivirus is an agent, and these devices cannot run installed software.' },
          { text: 'Leave them unmonitored', feedback: 'Devices that cannot run agents are often the least protected, so they need watching most.' },
        ],
      },
      {
        situation: 'Management asks how to find which internal host sent unusually large amounts of data out last month. Packet captures were not kept.',
        question: 'Which data source answers that?',
        options: [
          { text: 'SNMP traps', feedback: 'Traps report device events such as a port failing, not who sent how much data.' },
          { text: 'NetFlow records', best: true, feedback: 'Right. NetFlow keeps who talked to whom, when and how much, without contents, so it suits long-term traffic questions.' },
          { text: 'Antivirus logs', feedback: 'Antivirus reports malware on a host, not the volume of data it sent.' },
        ],
      },
    ], 'Clear the backlog.'),
  ],
  check: [
    mcq('A security team needs one place that collects logs from firewalls, servers and cloud apps and links related events into a single alert. What do they need?',
      'A SIEM', ['NetFlow', 'An antivirus console', 'SNMP traps'],
      'Aggregating logs from many sources and correlating them into alerts is the job of a SIEM.'),
    mcq('Analysts get 4,000 alerts a day, almost all harmless, and have started ignoring them. What should be done first?',
      'Tune the alert rules and thresholds', ['Archive the logs to cheaper storage', 'Add more log sources to the SIEM', 'Replace the SIEM with antivirus software'],
      'Tuning cuts false positives so real alerts stand out. Adding more sources would only add noise.'),
    mcq('Which tool shows that one workstation sent 40 GB to an unknown address overnight, without recording what was in the traffic?',
      'NetFlow', ['DLP', 'SCAP', 'A credentialed scan'],
      'NetFlow records who talked to whom and how much, without the contents.'),
    mcq('Devices in a factory cannot have any software installed on them. How can they still be monitored?',
      'Agentless monitoring, such as remote scans', ['An endpoint detection and response (EDR) agent installed on each of the devices', 'A host-based antivirus agent on every device', 'Nothing, because they cannot be monitored'],
      'Agentless monitoring checks devices remotely, so nothing needs installing on them.'),
  ],
};
