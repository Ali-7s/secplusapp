import { LessonBody } from '../../networking.model';
import { exam, h, mcq, p, recap, table, trap, words } from '../dsl';

export const MONITORING: LessonBody = {
  goals: [
    'Say what to monitor on systems, applications and infrastructure',
    'Explain log aggregation, alerting, reporting and archiving, and how alerts are tuned and answered',
    'Tell a SIEM from antivirus, DLP, SNMP traps and NetFlow',
    'Explain SCAP, benchmarks, and agent-based versus agentless monitoring',
  ],
  blocks: [
    recap('Networking lesson 8 showed what attacks look like in firewall and server logs, and module 10 covered vulnerability scanning. This module is about the system around those logs: collecting them, turning them into alerts, and the tools that feed them.'),
    words(
      ['Log', 'A timestamped record of an event, such as a sign-in, a blocked connection or an error'],
      ['Log aggregation', 'Collecting logs from many sources into one place, in a common format'],
      ['SIEM', 'Security information and event management: a system that aggregates logs, links related events and raises alerts'],
      ['Alert tuning', 'Adjusting rules and thresholds so alerts catch real attacks without drowning analysts in false ones'],
      ['Quarantine', 'Isolating a suspicious file or device so it cannot do harm while it is investigated'],
      ['Agent', 'Software installed on a device to report on it or protect it'],
      ['Benchmark', 'A published list of secure settings to compare systems against'],
      ['NetFlow', 'A record of network conversations: who talked to whom, when, on which ports, and how much data, without the contents'],
    ),

    h('What to monitor', { objective: '4.4', keep: 'Monitor systems (servers and endpoints), applications (sign-ins, errors, transactions) and infrastructure (network devices, firewalls, cloud). Send it all to one place.' }),
    table(
      ['Resource', 'Examples of what to watch'],
      [
        ['**Systems**', 'Servers and endpoints: sign-ins, new accounts, processes started, CPU and disk use, security tool alerts'],
        ['**Applications**', 'Sign-ins and failures, errors, unusual transactions, admin actions'],
        ['**Infrastructure**', 'Firewalls, routers, switches, access points and cloud services: blocked traffic, configuration changes, device health'],
      ],
    ),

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
    table(
      ['Activity', 'What it involves'],
      [
        ['**Log aggregation**', 'Gathering logs into one place with synchronized clocks (NTP), so events from different devices line up'],
        ['**Alerting**', 'Rules and thresholds that notify analysts when something needs attention'],
        ['**Scanning**', 'Regular vulnerability and configuration scans, whose results also feed monitoring'],
        ['**Reporting**', 'Summaries for analysts and management: alert volumes, incidents, compliance status'],
        ['**Archiving**', 'Keeping logs for as long as policy and law require, on cheaper storage, protected from changes'],
        ['**Quarantine**', 'Isolating an infected file or host so it cannot spread while it is investigated'],
        ['**Alert tuning**', 'Fixing rules that fire too often (false positives) or not at all (false negatives)'],
      ],
    ),
    trap('Too many alerts is a security problem, not just an annoyance: analysts start ignoring them (alert fatigue) and miss the real one. Tuning is part of monitoring, not an optional extra.'),

    h('The tools', { objective: '4.4', keep: 'SIEM: aggregates and correlates logs and alerts. Antivirus: finds malware on a host. DLP: stops sensitive data leaving. SNMP traps: devices push alerts. NetFlow: who talked to whom and how much. SCAP and benchmarks: check settings automatically.' }),
    table(
      ['Tool', 'What it does'],
      [
        ['**SIEM**', 'Aggregates logs from everything, correlates related events across sources, alerts and reports. The center of a security operations team'],
        ['**Antivirus**', 'Finds and removes malware on a device, by signatures and by behavior'],
        ['**Data loss prevention (DLP)**', 'Spots sensitive data, such as card numbers, leaving by email, upload or USB, and blocks or reports it'],
        ['**SNMP traps**', 'Network devices push an alert to a management server the moment something happens, such as a port going down, instead of waiting to be asked'],
        ['**NetFlow**', 'Records each conversation\'s addresses, ports, times and size, without contents. Good for spotting unusual traffic, such as a huge upload at night'],
        ['**Vulnerability scanners**', 'Check systems for known flaws and weak settings on a schedule'],
        ['**SCAP**', 'Security Content Automation Protocol: a standard way to write security checks so tools can test settings and patch levels automatically'],
        ['**Benchmarks**', 'Published secure settings to check against, such as the CIS Benchmarks and the US government\'s STIGs'],
      ],
    ),
    p('Monitoring can be **agent-based** (software installed on each device, which sees in detail and works off the network) or **agentless** (the device is checked remotely, such as by a scan or by reading its logs, with nothing to install). Agents see more; agentless is easier to roll out and works where agents cannot be installed.'),
    exam('Match the need to the tool: "correlate events from many sources" is a **SIEM**; "stop customer data leaving by email" is **DLP**; "see which internal host sent 40 GB out last night, without capturing packets" is **NetFlow**; "the switch should tell the monitoring server the moment a port fails" is an **SNMP trap**.'),
    {
      type: 'cta', to: '/lessons/logs', icon: 'touch_app',
      label: 'Practice it hands-on: logs, alerts and packet captures',
      note: 'Hunt through SIEM events and tune noisy rules without missing the attack.',
    },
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
      'Agentless monitoring, such as remote scans', ['An EDR agent installed on each of the devices', 'A host-based antivirus agent on every device', 'Nothing, because they cannot be monitored'],
      'Agentless monitoring checks devices remotely, so nothing needs installing on them.'),
  ],
};
