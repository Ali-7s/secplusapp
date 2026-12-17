import { LessonBody } from '../../networking.model';
import { exam, h, mcq, p, recap, table, trap, tryIt, words } from '../dsl';

export const ENTERPRISE_CAPABILITIES: LessonBody = {
  goals: [
    'Change firewall rules, access lists, ports and screened subnets to meet a requirement',
    'Tell signature from trend-based detection, and configure web and DNS filtering',
    'Explain Group Policy, SELinux and choosing secure protocols, ports and transport',
    'Explain SPF, DKIM, DMARC and email gateways',
    'Say what FIM, DLP, NAC, EDR, XDR and user behavior analytics each add',
  ],
  blocks: [
    recap('Networking lesson 4 paired each insecure protocol with its secure version, and lesson 8 covered firewalls, rule lists, IDS and IPS, and screened subnets. The 2.5 module named the mitigations. This module covers the tools a 4.5 scenario asks you to change or add.'),
    words(
      ['Signature', 'A known pattern of an attack, such as a byte sequence or a request, that detection tools match against'],
      ['Web filter', 'A tool that allows or blocks websites by address, category or reputation'],
      ['Group Policy', 'The Windows domain feature that pushes settings to every computer and user centrally'],
      ['SELinux', 'Security-Enhanced Linux: mandatory access control on Linux that confines what each program may do'],
      ['FIM', 'File integrity monitoring: alerts when important files change'],
      ['NAC', 'Network access control: checks a device\'s identity and health before letting it join the network'],
    ),

    h('Firewalls and IDS/IPS', { objective: '4.5', keep: 'Firewall rules and access lists are read top down, first match wins, implicit deny last. Open only the ports and protocols needed, and keep public servers in the screened subnet. Signatures catch known attacks; trend or anomaly detection catches the unusual.' }),
    table(
      ['Capability', 'What to change'],
      [
        ['**Rules and access lists**', 'Add, remove or reorder allow and deny rules. Specific rules go above general ones; anything not allowed falls to the implicit deny'],
        ['**Ports and protocols**', 'Allow only the ports a service needs, such as TCP 443, and only from the sources that need them'],
        ['**Screened subnets**', 'Put internet-facing servers in their own zone, so a breached web server cannot reach the internal network'],
        ['**IDS/IPS signatures**', 'Match known attack patterns. Accurate, but blind to new attacks, so keep signatures updated'],
        ['**IDS/IPS trends**', 'Learn what is normal and flag changes, such as traffic spikes. Catches new attacks, with more false positives'],
      ],
    ),
    tryIt(['security-devices', 'Firewalls: the rule-based guard']),

    h('Web and DNS filtering', { objective: '4.5', keep: 'Agent-based filters travel with each laptop; a centralized proxy filters a site\'s traffic. Filters scan URLs, block by category, apply block rules and check reputation. DNS filtering refuses to look up bad domains for every device.' }),
    table(
      ['Feature', 'What it does'],
      [
        ['**Agent-based**', 'Software on each device filters wherever it is, at home or on hotel Wi-Fi'],
        ['**Centralized proxy**', 'All web traffic from a site goes through one proxy that filters it; devices off site are not covered'],
        ['**URL scanning**', 'Checks each requested address and the page behind it for malicious content'],
        ['**Content categorization**', 'Sorts sites into categories, such as gambling or malware, so whole categories can be blocked'],
        ['**Block rules**', 'Specific sites or patterns an administrator always blocks or allows'],
        ['**Reputation**', 'Scores sites and domains by past behavior, blocking new or known-bad ones'],
        ['**DNS filtering**', 'The DNS resolver refuses to answer for bad domains, protecting every device that uses it, whatever the app'],
      ],
    ),
    exam('Laptops that leave the office need an **agent-based** filter. Phones, printers and IoT devices that cannot run an agent are covered by **DNS filtering**.'),

    h('Operating system security and secure protocols', { objective: '4.5', keep: 'Group Policy pushes settings to every Windows machine; SELinux confines Linux programs with mandatory rules. Choose the secure protocol, its port and an encrypted transport such as TLS or IPsec.' }),
    table(
      ['Item', 'What it means'],
      [
        ['**Group Policy**', 'Central Windows settings: password rules, disabling USB storage, locking screens, applied to every computer in the domain'],
        ['**SELinux**', 'Labels every file and process and allows only what the policy permits, so a hacked web server cannot read files outside its role'],
        ['**Protocol selection**', 'Pick the secure protocol: SSH not Telnet, SFTP not FTP, HTTPS not HTTP, LDAPS not LDAP'],
        ['**Port selection**', 'Use and allow the secure protocol\'s port, such as TCP 22 or 443, and close the insecure one'],
        ['**Transport method**', 'Encrypt the connection itself, with TLS for applications or IPsec for whole networks'],
      ],
    ),
    tryIt(['ports-to-know', 'Memory hooks']),

    h('Email security', { objective: '4.5', keep: 'SPF lists the servers allowed to send for a domain. DKIM signs each message. DMARC tells receivers what to do when SPF or DKIM fails, and sends reports. An email gateway filters mail coming in and going out.' }),
    table(
      ['Control', 'What it does'],
      [
        ['**SPF (Sender Policy Framework)**', 'A DNS record listing the mail servers allowed to send for the domain'],
        ['**DKIM (DomainKeys Identified Mail)**', 'The sending server signs each message; the receiver checks it with a public key in DNS, proving it was not altered'],
        ['**DMARC**', 'A DNS policy telling receivers what to do when SPF and DKIM fail: nothing, quarantine or reject, plus reports to the domain owner'],
        ['**Email gateway**', 'Filters inbound and outbound mail for spam, malware, phishing and data loss'],
      ],
    ),
    trap('SPF and DKIM alone do not tell a receiver what to do with a failing message. **DMARC** is the policy that says quarantine or reject.'),
    tryIt(['phishing', 'Try it: deliver, quarantine or reject'], ['phishing', 'Practice: email records at exam level']),

    h('Monitoring and response tools', { objective: '4.5', keep: 'FIM spots changed files. DLP stops sensitive data leaving. NAC checks devices before they join. EDR watches and responds on endpoints; XDR links endpoint, network, email and cloud. User behavior analytics flags accounts acting unusually.' }),
    table(
      ['Tool', 'What it adds'],
      [
        ['**File integrity monitoring (FIM)**', 'Alerts when system or important files change, such as a modified web page or system binary'],
        ['**DLP**', 'Spots sensitive data leaving by email, upload or USB, and blocks or reports it'],
        ['**NAC**', 'Checks each device\'s identity and health, such as patches and antivirus, before giving it access; unhealthy devices go to a quarantine network'],
        ['**EDR**', 'Endpoint detection and response: records activity on each device, detects attacks and can isolate the device'],
        ['**XDR**', 'Extended detection and response: links EDR with network, email and cloud data to see a whole attack'],
        ['**User behavior analytics**', 'Learns each user\'s normal behavior and flags changes, such as a clerk downloading the whole customer database'],
      ],
    ),
    tryIt(['endpoints', 'Switch on the security tools']),
  ],
  check: [
    mcq('Spoofed emails claim to come from the company\'s domain. Which record tells receiving servers to reject messages that fail authentication?',
      'DMARC', ['SPF', 'DKIM', 'An MX record'],
      'SPF and DKIM let receivers check a message; DMARC is the policy saying what to do when the checks fail.'),
    mcq('Sales laptops are often used at home and in hotels. Which web filter keeps protecting them there?',
      'An agent-based web filter', ['A centralized proxy at head office', 'A screened subnet', 'A layer 4 firewall rule'],
      'An agent on the laptop filters wherever it goes; a centralized proxy only covers traffic passing through it.'),
    mcq('An administrator must disable USB storage on all 2,000 Windows computers in the domain. What is the most efficient way?',
      'Group Policy', ['SELinux', 'File integrity monitoring', 'DNS filtering'],
      'Group Policy pushes one setting to every computer in a Windows domain.'),
    mcq('A new attack has no signature yet. Which detection method is most likely to notice it?',
      'Trend or anomaly-based detection', ['Signature-based detection', 'A block list of known sites', 'An SPF record'],
      'Trend-based detection flags changes from normal behavior, so it can catch attacks nobody has a signature for.'),
  ],
};
