import { LessonBody } from '../../networking.model';
import { exam, h, mcq, p, recap, table, trap, tryIt, words } from '../dsl';

export const INVESTIGATION_DATA: LessonBody = {
  goals: [
    'Say what each kind of log records: firewall, application, endpoint, OS security, IDS/IPS and network',
    'Use metadata to answer who, when and where without the content',
    'Pick the right data source: vulnerability scans, automated reports, dashboards or packet captures',
  ],
  blocks: [
    recap('Networking lesson 8 showed what attacks look like in logs, lesson 12 taught packet captures, and the 4.4 module covered collecting logs in a SIEM. This module is about choosing the source that answers an investigator\'s question.'),
    words(
      ['Log', 'A timestamped record of an event'],
      ['Metadata', 'Data about data, such as a file\'s author and dates or an email\'s sending servers'],
      ['Syslog', 'The standard way network devices and Linux systems send log messages to a central server'],
      ['Event ID', 'The number Windows gives each kind of security event, such as a failed sign-in'],
      ['Dashboard', 'A live screen of charts and counts summarizing security data'],
    ),

    h('Log data', { objective: '4.9', keep: 'Firewall logs: allowed and blocked connections. Application logs: what users did in an app. Endpoint logs: processes, files and alerts on a device. OS security logs: sign-ins and privilege use. IDS/IPS logs: matched attacks. Network logs: device events and traffic records. Metadata: who, when, where.' }),
    table(
      ['Log', 'What it records', 'Answers'],
      [
        ['**Firewall logs**', 'Each allowed or blocked connection: source, destination, port, action', 'Did the traffic get through?'],
        ['**Application logs**', 'Events inside an app: sign-ins, errors, transactions, admin actions', 'What did the user do in the app?'],
        ['**Endpoint logs**', 'Processes started, files changed, EDR and antivirus alerts on one device', 'What ran on this machine?'],
        ['**OS-specific security logs**', 'The Windows Security log (event IDs for sign-ins and privilege use) or Linux auth logs', 'Who signed in, and did anyone gain admin rights?'],
        ['**IDS/IPS logs**', 'Traffic that matched an attack signature or anomaly, and whether it was blocked', 'Which attack was tried, and was it stopped?'],
        ['**Network logs**', 'Switch, router, DNS and DHCP events, and NetFlow records of who talked to whom', 'Which device had this address, and where did its traffic go?'],
        ['**Metadata**', 'Email headers, file properties, photo location tags', 'Who sent or made it, when and from where?'],
      ],
    ),
    exam('Match the question to the log: "was the connection **blocked**?" is the **firewall** log; "which **process** started?" is the **endpoint** log; "who signed in to the server **as admin**?" is the **OS security** log; "what was **inside** the traffic?" needs a **packet capture**.'),
    tryIt(['logs', 'Hunt through a night of events'], ['logs', 'Practice: logs from the practice exam']),
    {
      type: 'cta', to: '/exam/drills/logs', icon: 'manage_search',
      label: 'Practice reading logs: log analysis drill',
      note: 'Endless log excerpts to read and name, one pattern at a time.',
    },

    h('Other data sources', { objective: '4.9', keep: 'Vulnerability scans show which weakness was open. Automated reports summarize on a schedule; dashboards show live status. Packet captures hold the full content of traffic, but only where and when they were recorded.' }),
    table(
      ['Source', 'Useful for'],
      [
        ['**Vulnerability scans**', 'Showing whether the system the attacker used had a known flaw at the time'],
        ['**Automated reports**', 'Scheduled summaries from the SIEM or scanners, such as weekly failed sign-ins, for trends and compliance'],
        ['**Dashboards**', 'A live overview that shows a spike or an unusual pattern at a glance, where an investigation often starts'],
        ['**Packet captures**', 'The full content of traffic: exactly what was sent, which no log can show'],
      ],
    ),
    trap('A packet capture only holds what crossed **that point** while it was **recording**. For older events or other segments, rely on logs and NetFlow.'),
    tryIt(['captures', 'Try it: five captures']),
  ],
  check: [
    mcq('An investigator needs to know exactly what data was sent to an attacker\'s server, not just that a connection happened. Which source can show this?',
      'A packet capture', ['A firewall log', 'NetFlow records', 'A dashboard'],
      'Only a packet capture holds the content; logs and NetFlow record that a connection happened.'),
    mcq('Which source answers "which program started on the laptop just before the alert"?',
      'Endpoint logs', ['Firewall logs', 'DNS logs', 'An automated weekly report'],
      'Endpoint logs, often from EDR, record processes started and files changed on the device.'),
    mcq('A phishing email must be traced to the servers that sent it. What should the investigator examine?',
      'The email\'s metadata in its headers', ['The IPS signature list', 'The vulnerability scan', 'The Group Policy settings'],
      'Email headers are metadata that record each server the message passed through.'),
    mcq('Which log shows that a user account was added to the administrators group on a Windows server?',
      'The Windows Security event log', ['The firewall log', 'The web proxy log', 'A packet capture of the internet link'],
      'OS-specific security logs record sign-ins and changes to privileges, such as group membership.'),
  ],
};
