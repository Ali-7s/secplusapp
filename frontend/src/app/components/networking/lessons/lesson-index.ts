import { CardRef, LessonMeta, TrackId } from '../networking.model';

const acr = (...names: string[]): CardRef[] => names.map(name => ({ kind: 'acr', name }));
const term = (...names: string[]): CardRef[] => names.map(name => ({ kind: 'term', name }));

/** The three sets of lessons. Each is numbered from 1 and read in its own order. */
export const TRACKS: Record<TrackId, { title: string; unit: string; icon: string }> = {
  networking: { title: 'Networking Basics', unit: 'Lesson', icon: 'lan' },
  modules: { title: 'Security+ Modules', unit: 'Module', icon: 'auto_stories' },
  topics: { title: 'Hands-on topics', unit: 'Topic', icon: 'touch_app' },
};

/** The tracks in the order the Lessons page shows them. */
export const TRACK_ORDER: readonly TrackId[] = ['networking', 'modules', 'topics'];

const inTrack = (track: TrackId, lessons: Omit<LessonMeta, 'track'>[]): LessonMeta[] => lessons.map(l => ({ ...l, track }));

/** Numbers a track's lessons 1..n in list order, so a module can be added anywhere without renumbering by hand. */
const numbered = (lessons: Omit<LessonMeta, 'track' | 'number'>[]): Omit<LessonMeta, 'track'>[] => lessons.map((l, i) => ({ ...l, number: i + 1 }));

/**
 * Security+ Modules: one reading lesson for each objective that Networking Basics does not teach, in objective order.
 * Each one teaches; the hands-on topic for the same objective is its practice.
 */
const MODULES: Omit<LessonMeta, 'track' | 'number'>[] = [
  {
    slug: 'control-types', minutes: 9, icon: 'tune',
    objectives: ['1.1'],
    title: 'Security controls: categories and types',
    summary: 'The four categories of control (technical, managerial, operational, physical), the six types (preventive, deterrent, detective, corrective, compensating, directive), and how one control can be several types.',
    related: [...term('Technical control', 'Managerial control', 'Operational control', 'Physical control', 'Preventive control', 'Deterrent control', 'Detective control', 'Corrective control', 'Compensating control', 'Directive control'),
      ...term('Security guard', 'Video surveillance'), ...acr('AUP', 'IPS')],
    focus: 10,
  },
  {
    slug: 'security-concepts', minutes: 12, icon: 'lightbulb',
    objectives: ['1.2'],
    title: 'Security concepts: CIA, AAA, zero trust and physical security',
    summary: 'Confidentiality, integrity, availability and non-repudiation; authentication, authorization and accounting; gap analysis; the planes and parts of zero trust; physical controls and sensors; and decoys from honeypots to honeytokens.',
    related: [...term('CIA triad', 'Non-repudiation', 'Authentication', 'Authorization', 'Gap analysis', 'Zero trust', 'Control plane', 'Data plane', 'Policy Engine', 'Policy Administrator', 'Policy Enforcement Point', 'Adaptive identity', 'Threat scope reduction', 'Implicit trust zone',
      'Bollard', 'Access control vestibule', 'Fencing', 'Video surveillance', 'Security guard', 'Access badge', 'Lighting', 'Physical security sensors', 'Honeypot', 'Honeynet', 'Honeyfile', 'Honeytoken'), ...acr('AAA'),
      ...term('Confidentiality', 'Integrity', 'Availability', 'Multifactor authentication', 'Biometrics', 'Role-based access control', 'Attribute-based access control', '802.1X')],
    focus: 27,
  },
  {
    slug: 'managing-change', minutes: 10, icon: 'published_with_changes',
    objectives: ['1.3'],
    title: 'Change management: approvals, impact and records',
    summary: 'How a change goes from request to close: owner, stakeholders, impact analysis, test results, approval by the change board, backout plan and maintenance window; what a change can break; and keeping diagrams and documents current with version control.',
    related: [...term('Change management', 'Backout plan', 'Maintenance window', 'Standard operating procedure', 'Version control', 'Allow list and deny list'), ...acr('CAB')],
    focus: 7,
  },
  {
    slug: 'cryptography', minutes: 17, icon: 'key',
    objectives: ['1.4'],
    title: 'Cryptography: encryption, keys, hashing and certificates',
    summary: 'Symmetric and asymmetric encryption and key exchange, the levels of encryption from disk to field, where keys are kept, hashing, salting and signatures, tokenization and masking, blockchain, and how certificates are issued, trusted and revoked.',
    related: [...term('Symmetric encryption', 'Asymmetric encryption', 'Key exchange', 'Key length', 'Encryption levels', 'Key escrow', 'Secure enclave', 'Hashing', 'Salting', 'Key stretching', 'Digital signature', 'Obfuscation', 'Tokenization', 'Data masking', 'Steganography', 'Blockchain', 'Open public ledger',
      'Certificate authority', 'Root of trust', 'Self-signed certificate', 'Wildcard certificate'), ...acr('PKI', 'TPM', 'HSM', 'CSR', 'CRL', 'OCSP', 'FDE', 'EFS'),
      ...acr('AES', 'RSA', 'ECC', 'DH', 'TLS', 'IPSec'), ...term('Public key', 'Private key', 'Certificate', 'Encryption', 'Collision attack')],
    focus: 29,
  },
  {
    slug: 'threat-actors', minutes: 9, icon: 'groups',
    objectives: ['2.1'],
    title: 'Threat actors and their motivations',
    summary: 'Nation-states, organized crime, hacktivists, insiders, unskilled attackers and shadow IT; how they differ in access, resources and skill; and the motivations that point to each.',
    related: [...term('Threat actor', 'Nation-state actor', 'Organized crime', 'Hacktivist', 'Insider threat', 'Unskilled attacker', 'Shadow IT', 'Advanced persistent threat', 'Exfiltration'), ...acr('APT'),
      ...term('Bug bounty program', 'Responsible disclosure', 'Ransomware'), ...acr('DDoS')],
    focus: 10,
  },
  {
    slug: 'vulnerability-types', minutes: 11, icon: 'bug_report',
    objectives: ['2.3'],
    title: 'Vulnerability types: where weaknesses hide',
    summary: 'Application flaws (buffer overflow, memory injection, race conditions, malicious updates), SQL injection and XSS, firmware and end-of-life hardware, VM escape and resource reuse, cloud and supply chain weaknesses, misconfiguration, side loading, jailbreaking and zero-days.',
    related: [...term('Vulnerability', 'Buffer overflow', 'Memory injection', 'Race condition', 'Malicious update', 'VM escape', 'Resource reuse', 'Misconfiguration', 'Side loading', 'Jailbreaking', 'Zero-day', 'Supply chain attack'), ...acr('SQLi', 'XSS', 'EOL', 'UEFI'),
      ...term('Exploit', 'Responsibility matrix', 'Downgrade attack'), ...acr('MSP', 'TOC', 'TOU')],
    focus: 16,
  },
  {
    slug: 'protecting-data', minutes: 9, icon: 'shield_lock',
    objectives: ['3.3'],
    title: 'Protecting data: types, labels, states and methods',
    summary: 'Regulated data, trade secrets and intellectual property; the six classification labels; data at rest, in transit and in use; data sovereignty and geolocation; and when to encrypt, hash, mask, tokenize, segment or restrict.',
    related: [...term('Regulated data', 'Trade secret', 'Intellectual property', 'Data types', 'Data classification', 'Data at rest', 'Data in transit', 'Data in use', 'Data sovereignty', 'Geofencing', 'Data masking', 'Tokenization', 'Obfuscation'),
      ...term('Encryption', 'Hashing', 'Network segmentation', 'Least privilege', 'Legal hold'), ...acr('DLP', 'ACL', 'PCI DSS')],
    focus: 13,
  },
  {
    slug: 'resilience', minutes: 11, icon: 'restart_alt',
    objectives: ['3.4'],
    title: 'Resilience and recovery: sites, backups and power',
    summary: 'Load balancing and clustering, hot, warm and cold sites, geographic dispersion, platform diversity and multi-cloud, capacity planning, resilience tests, backup choices from snapshots to journaling, and UPSs and generators.',
    related: [...term('High availability', 'Load balancing', 'Hot site', 'Warm site', 'Cold site', 'Geographic dispersion', 'Platform diversity', 'Multi-cloud', 'Capacity planning', 'Tabletop exercise', 'Failover', 'Resilience testing', 'Snapshot', 'Replication', 'Journaling', 'Backup power'),
      ...acr('COOP', 'RPO', 'RTO', 'UPS'), ...term('Backup', 'Full backup', 'Incremental backup', 'Differential backup', 'Disaster recovery', 'Business continuity', 'Single point of failure')],
    focus: 20,
  },
  {
    slug: 'asset-management', minutes: 8, icon: 'inventory_2',
    objectives: ['4.2'],
    title: 'Asset management: from purchase to disposal',
    summary: 'Security in procurement, owners and classification for every asset, inventories versus enumeration, and retiring assets safely with sanitization, destruction, certification and data retention.',
    related: [...term('Asset management', 'Data sanitization', 'Data destruction', 'Data retention', 'Decommissioning'), ...acr('CMDB'), ...term('Legal hold', 'Data owner', 'Data classification', 'Vendor assessment', 'Due diligence')],
    focus: 6,
  },
  {
    slug: 'vulnerability-management', minutes: 10, icon: 'healing',
    objectives: ['4.3'],
    title: 'Vulnerability management: find, rank, fix, verify',
    summary: 'Scans, code analysis, package monitoring, threat feeds, penetration tests, bug bounties and audits; confirming findings; prioritizing with CVE, CVSS and your own environment; and patching, segmenting, insuring or granting exceptions, then validating and reporting.',
    related: [...term('Vulnerability scanning', 'Static code analysis', 'Dynamic code analysis', 'Package monitoring', 'Threat intelligence', 'Dark web', 'False positive', 'False negative', 'Risk tolerance', 'Patch management'), ...acr('CVE', 'CVSS', 'CWE', 'OSINT', 'STIX', 'AIS'),
      ...term('Penetration testing', 'Bug bounty program', 'Responsible disclosure', 'Internal audit', 'Risk transference', 'Risk acceptance', 'Compensating control', 'Network segmentation'), ...acr('TAXII')],
    focus: 16,
  },
  {
    slug: 'monitoring', minutes: 10, icon: 'monitor_heart',
    objectives: ['4.4'],
    title: 'Security monitoring: logs, alerts and tools',
    summary: 'What to monitor on systems, applications and infrastructure; aggregating logs, alerting, reporting, archiving, quarantine and alert tuning; and the tools: SIEM, antivirus, DLP, SNMP traps, NetFlow, scanners, SCAP and benchmarks.',
    related: [...term('Log aggregation', 'Alert tuning', 'Quarantine', 'Agent-based and agentless'), ...acr('SIEM', 'SCAP', 'DLP', 'SNMP', 'NetFlow', 'CIS', 'STIG'),
      ...term('Vulnerability scanning', 'False positive', 'Data retention'), ...acr('EDR', 'NTP')],
    focus: 11,
  },
  {
    slug: 'identity-access', minutes: 13, icon: 'badge',
    objectives: ['4.6'],
    title: 'Identity and access management',
    summary: 'The account life cycle, SSO and federation with LDAP, SAML and OAuth, the five access control models, MFA factors and tokens, password rules and passwordless sign-in, and privileged access tools.',
    related: [...term('Account provisioning and deprovisioning', 'Identity proofing', 'Attestation', 'Single sign-on', 'Federation', 'Mandatory access control', 'Discretionary access control', 'Role-based access control', 'Rule-based access control', 'Attribute-based access control', 'Time-of-day restrictions',
      'Multifactor authentication', 'Authentication token', 'Security key', 'Password manager', 'Passwordless authentication', 'Just-in-time access', 'Password vaulting', 'Ephemeral credentials'), ...acr('SSO', 'LDAP', 'SAML', 'OAUTH', 'TOTP', 'HOTP'),
      ...term('Least privilege', 'Biometrics', 'Password policy'), ...acr('MFA', 'IdP')],
    focus: 25,
  },
  {
    slug: 'security-automation', minutes: 7, icon: 'smart_toy',
    objectives: ['4.7'],
    title: 'Automation and orchestration',
    summary: 'What to automate, from provisioning and guard rails to tickets, escalation and CI/CD; the benefits for speed, baselines and scaling; and the costs: complexity, single points of failure, technical debt and ongoing support.',
    related: [...term('Automation and orchestration', 'Guard rail', 'Technical debt', 'Single point of failure'), ...acr('SOAR', 'IaC', 'API', 'CI/CD'),
      ...term('Account provisioning and deprovisioning', 'Secure baseline', 'Scalability and elasticity', 'Playbook')],
    focus: 8,
  },
  {
    slug: 'responding-to-incidents', minutes: 9, icon: 'emergency',
    objectives: ['4.8'],
    title: 'Incident response and digital forensics',
    summary: 'The seven phases from preparation to lessons learned, training with tabletop exercises and simulations, root cause analysis versus threat hunting, and handling evidence: legal hold, order of volatility, preservation, chain of custody, reporting and e-discovery.',
    related: [...term('Incident response', 'Containment', 'Eradication', 'Lessons learned', 'Tabletop exercise', 'Threat hunting', 'Digital forensics', 'Legal hold', 'Chain of custody', 'Order of volatility', 'e-Discovery'),
      ...term('Playbook', 'Runbook', 'Indicator of compromise'), ...acr('IRP')],
    focus: 11,
  },
  {
    slug: 'security-governance', minutes: 17, icon: 'account_balance',
    objectives: ['5.1'],
    title: 'Security governance: policies, standards and roles',
    summary: 'The layers of security documents and how to tell them apart, the policies and standards the exam names, the outside rules they must meet, who governs, and who owns, runs and processes data.',
    related: [...term('Governance', 'Security policy', 'Security standard', 'Security procedure', 'Security guideline', 'Playbook', 'Centralized and decentralized', 'Data owner', 'Data custodian', 'Data steward', 'Data controller', 'Data processor'),
      ...acr('AUP', 'SDLC'), ...term('Onboarding and offboarding', 'Change management', 'Password policy', 'Compliance', 'Data subject'), ...acr('BCP', 'DRP', 'PCI DSS', 'GDPR', 'HIPAA', 'SOAR')],
    focus: 14,
  },
];

/**
 * The lesson list, in teaching order. Kept apart from the lesson text so the glossary pages can ask
 * "is there a lesson for this card?" without loading all of the lessons.
 *
 * In `related`, list the lesson's core cards first and set `focus` to how many there are. A card that
 * several lessons mention links to the lesson it is mainly about first.
 */
export const LESSON_META: LessonMeta[] = [...inTrack('networking', [
  {
    slug: 'start', number: 1, minutes: 24, optionalMinutes: 1, icon: 'flag',
    objectives: ['3.2', '2.2'],
    title: 'Start here: what a network is',
    summary: 'For complete beginners: what a network is, what bits and packets are, what addresses, protocols, clients and servers are, and how your home network connects to the internet.',
    related: [...acr('LAN', 'MAN', 'ISP', 'NIC', 'IP'), ...term('MAC address'), ...acr('TCP', 'UDP', 'DNS')],
    focus: 3,
  },
  {
    slug: 'addresses', number: 2, minutes: 44, optionalMinutes: 15, icon: 'tag',
    objectives: ['3.2', '2.5'],
    title: 'Addresses: MAC, IP and subnets',
    summary: 'Why every device has two addresses, what a subnet mask does, how to read a /24 and split a network into subnets, which ranges are private, and what a default gateway is.',
    related: [...term('MAC address'), ...acr('IP', 'IPv4', 'IPv6', 'CIDR', 'VLSM'), ...term('IP address', 'Subnet', 'Subnet mask', 'Default gateway', 'Spoofing'), ...acr('NAT', 'DHCP', 'ARP'), ...term('Network segmentation')],
    focus: 11,
  },
  {
    slug: 'layers', number: 3, minutes: 33, icon: 'layers',
    objectives: ['3.2'],
    title: 'The layers: everything in one picture',
    summary: 'The seven-layer model in plain English: what each layer does, which devices and attacks live where, and how data gets wrapped on the way down.',
    related: [...term('Network port', 'Three-way handshake'), ...acr('OSI', 'TCP', 'UDP'), ...term('Defense in depth', 'Encapsulation'), ...acr('IP', 'ARP', 'WAF', 'NGFW'), ...term('Firewall', 'Packet filtering', 'Stateful inspection')],
    focus: 5,
  },
  {
    slug: 'ports-to-know', number: 4, minutes: 25, icon: 'format_list_numbered',
    objectives: ['4.5'],
    title: 'The ports and protocols to know',
    summary: 'Common ports grouped by job, the secure replacement for each insecure protocol, a few memory hooks, and where to practice.',
    related: [...acr('HTTP', 'HTTPS', 'SSH', 'FTP', 'SFTP', 'FTPS', 'SMTP', 'IMAP', 'POP', 'LDAPS', 'SNMP', 'NTP', 'RDP', 'TLS'), ...term('Hardening')],
    focus: 14,
  },
  {
    slug: 'devices', number: 5, minutes: 33, icon: 'router',
    objectives: ['3.2', '4.1'],
    title: 'Hubs, switches and routers',
    summary: 'What each device looks at to decide where traffic goes, how a switch learns, why MAC addresses change at every hop while IP addresses do not, and how to harden switches and routers.',
    related: [...term('Switch', 'Hub', 'Router', 'Layer 3 switch', 'Routing table', 'Collision domain', 'Broadcast domain', 'Port security', 'MAC flooding', 'Port mirroring', 'Network tap'), ...acr('BPDU', 'NIC', 'AP'), ...term('Default credentials'), ...acr('NAC', 'VLAN'), ...term('ARP poisoning', '802.1X', 'Network segmentation', 'Hardening')],
    focus: 15,
  },
  {
    slug: 'vlans', number: 6, minutes: 22, icon: 'device_hub',
    objectives: ['3.2', '2.4', '2.5', '4.1'],
    title: 'VLANs and segmentation',
    summary: 'How one switch becomes several separate networks, what trunks and 802.1Q tags are, and how VLAN hopping is stopped.',
    related: [...acr('VLAN'), ...term('Trunk port', 'VLAN hopping', 'Network segmentation', 'Microsegmentation', 'Air-gapped network', 'Security zone'), ...acr('NAC'), ...term('802.1X', 'Zero trust', 'Screened subnet', 'Broadcast domain')],
    focus: 9,
  },
  {
    slug: 'helpers', number: 7, minutes: 57, icon: 'dns',
    objectives: ['3.2', '2.4', '2.5'],
    title: 'The helpers: DHCP, DNS, ARP, ICMP and NAT',
    summary: 'The quiet protocols every connection depends on: how each works step by step, how each is attacked, and how each is defended.',
    related: [...acr('DHCP', 'DNS', 'DNSSEC', 'ARP', 'ICMP', 'NAT', 'PAT', 'DNAT', 'NTP'), ...term('DNS poisoning', 'Zone transfer', 'ARP poisoning', 'Pharming', 'Spoofing', 'Amplification attack', 'DNS filtering'), ...acr('TSIG')],
    focus: 17,
  },
  {
    slug: 'security-devices', number: 8, minutes: 72, icon: 'security',
    objectives: ['4.5', '3.2', '2.5', '4.1', '2.4'],
    title: 'Firewalls, zones, VPNs and Wi-Fi',
    summary: 'How firewall rules are read, where firewalls and the screened subnet sit, what proxies and load balancers do, and the basics of VPNs and Wi-Fi security, with hardening for each.',
    related: [...term('Firewall', 'Screened subnet', 'Proxy server', 'Load balancing', 'Implicit deny', 'Packet filtering', 'Stateful inspection'), ...acr('NGFW', 'WAF', 'UTM', 'SWG', 'DMZ', 'VPN', 'IPSec', 'WPA2', 'WPA3'), ...term('Evil twin', 'Rogue access point', 'Web filter', 'Jump server')],
    focus: 20,
  },
  {
    slug: 'web-request', number: 9, minutes: 20, icon: 'language',
    objectives: ['3.2', '2.4'],
    title: 'One web request, start to finish',
    summary: 'Follow a single page load from your laptop to a web server and back, with the address and port fields at every hop, then see where each attack and defense fits.',
    related: [...acr('DNS', 'ARP', 'NAT', 'TCP', 'TLS', 'HTTPS', 'DHCP'), ...term('Default gateway', 'Man-in-the-middle attack', 'Session hijacking', 'SSL stripping', 'DNS poisoning', 'ARP poisoning')],
    // A capstone that revisits earlier lessons, so it never outranks the lesson a card is really about.
    focus: 0,
  },
  {
    slug: 'hardening', number: 10, minutes: 37, optionalMinutes: 2, icon: 'shield',
    objectives: ['2.5', '4.1'],
    title: 'Hardening: how to secure network devices',
    summary: 'What hardening means, a checklist that works for any device, quick lists for each kind of device, and a hands-on exercise: spot the weaknesses in a router configuration.',
    related: [...term('Hardening', 'Attack surface', 'Secure baseline', 'Baseline configuration', 'Default credentials', 'Patch management', 'Least privilege', 'Misconfiguration', 'Change management', 'Port security', 'Application allow list'), ...acr('CIS', 'STIG', 'SNMP', 'SSH')],
    focus: 11,
  },
  {
    slug: 'build-network', number: 11, minutes: 35, icon: 'hub',
    objectives: ['3.2', '4.5', '3.1'],
    title: 'Lab: build a network',
    summary: 'Build six networks from their requirements (ports and protocols, a web shop, a clinic, card payments, phones and cameras, and a water plant): place firewalls, IPS and IDS, set VLANs, port security and addresses, write the rules by port number, then run traffic and attacks through it.',
    related: [...term('Security zone', 'Screened subnet', 'Implicit deny', 'Port security', 'Port mirroring', 'Jump server', 'Defense in depth', 'Least privilege'),
      ...acr('IDS', 'IPS', 'WAF', 'NGFW', 'VPN', 'DHCP', 'VLAN', 'SIEM', 'ICS', 'SCADA', 'OT')],
    // A capstone that revisits earlier lessons, so it never outranks the lesson a card is really about.
    focus: 0,
  },
  {
    slug: 'captures', number: 12, minutes: 38, icon: 'troubleshoot',
    objectives: ['4.9', '2.4'],
    title: 'Lab: read a packet capture',
    summary: 'Open five real-looking captures packet by packet: a laptop joining the network, cleartext logins, a port scan, ARP poisoning and a firewall drop. Filter them in both filter languages and explain every address, port and flag.',
    related: [...acr('PCAP', 'TCP', 'UDP', 'ARP', 'DHCP', 'DNS', 'TLS', 'ICMP'), ...term('MAC address'), ...acr('FTP', 'SSH'),
      ...term('Three-way handshake', 'Port mirroring', 'Network tap', 'ARP poisoning', 'Plaintext and ciphertext', 'Secure protocol selection')],
    // Another capstone: it revisits cards that belong to earlier lessons.
    focus: 0,
  },
]), ...inTrack('modules', numbered(MODULES)), ...inTrack('topics', [
  {
    slug: 'cia', number: 1, minutes: 28, icon: 'change_history',
    objectives: ['1.2'],
    cia: { goals: ['C', 'I', 'A'], how: 'This is the triad itself: every other topic protects one or more of these three goals.' },
    title: 'The CIA triad: what security protects',
    summary: 'Name what each attack breaks and each control protects across confidentiality, integrity and availability, balance them at a clinic, then see what non-repudiation and AAA add.',
    related: [...term('CIA triad', 'Confidentiality', 'Integrity', 'Availability', 'Non-repudiation', 'Authentication', 'Authorization', 'Gap analysis'), ...acr('CIA', 'AAA'),
      ...term('Hashing', 'Digital signature', 'Encryption', 'Data masking', 'High availability', 'Redundancy', 'Fault tolerance', 'Least privilege', 'Change management'),
      ...acr('HMAC', 'RADIUS', 'DDoS', 'TLS')],
    focus: 10,
  },
  {
    slug: 'controls', number: 2, minutes: 34, icon: 'category',
    objectives: ['1.1', '1.2'],
    cia: { goals: ['C', 'I', 'A'], how: 'Controls are how the goals get protected, and each category and type can serve any of them. Zero trust guards confidentiality and integrity by checking every request.' },
    title: 'Security control categories and types, and zero trust',
    summary: 'Sort controls by category and type, from firewall rules to fire extinguishers, then a harder round of look-alike pairs such as deterrent and preventive signs. Finally follow one request through a zero trust architecture: subject, policy engine, policy administrator and enforcement point.',
    related: [...term('Control categories', 'Control types', 'Technical control', 'Managerial control', 'Operational control', 'Physical control', 'Preventive control', 'Deterrent control', 'Detective control', 'Corrective control', 'Compensating control', 'Directive control'),
      ...term('Policy Engine', 'Policy Administrator', 'Policy Enforcement Point', 'Control plane', 'Data plane', 'Adaptive identity', 'Threat scope reduction', 'Implicit trust zone'), ...acr('ZTNA'),
      ...term('Zero trust', 'Microsegmentation', 'Least privilege'), ...acr('SASE')],
    focus: 21,
  },
  {
    slug: 'crypto', number: 3, minutes: 50, icon: 'key',
    objectives: ['1.4', '3.3'],
    cia: { goals: ['C', 'I'], how: 'Encryption keeps data confidential; hashes and signatures prove integrity, and signatures add non-repudiation.' },
    title: 'Encryption, hashing and signatures',
    summary: 'Hash some text and watch it change, salt a password, and pick which of Alice\'s and Bob\'s keys locks, unlocks, signs and verifies, and make a signature check fail by changing the contract or the key. Then see how TLS combines them all, and decide where each key should live, from a TPM to an HSM, a KMS, a secure enclave or escrow.',
    related: [...term('Symmetric encryption', 'Asymmetric encryption', 'Hashing', 'Salting', 'Key stretching', 'Digital signature', 'Non-repudiation', 'Hybrid encryption', 'Key exchange', 'Public key', 'Private key', 'Plaintext and ciphertext', 'Rainbow table', 'Perfect forward secrecy', 'Session key', 'Certificate'),
      ...acr('S/MIME', 'DKIM', 'AES', 'RSA', 'ECC', 'DH', 'SHA', 'MD5', 'HMAC', 'PBKDF2'),
      ...term('Encryption', 'Block cipher', 'Stream cipher', 'Key length', 'Cipher suite', 'Collision attack', 'Blockchain', 'Open public ledger', 'Encryption levels', 'Obfuscation', 'Tokenization', 'Data masking', 'Steganography'),
      ...acr('ECDHE', 'PFS', 'DES', 'RC4', 'ECDSA', 'GCM', 'FDE', 'TPM', 'HSM', 'KMS'), ...term('Secure enclave', 'Key escrow')],
    focus: 23,
  },
  {
    slug: 'pki', number: 4, minutes: 24, icon: 'verified',
    objectives: ['1.4'],
    cia: { goals: ['C', 'I'], how: 'Certificates let TLS encrypt traffic (confidentiality) and prove a site or file is genuine and unchanged (integrity and authenticity).' },
    title: 'Certificates and PKI: should the browser trust it?',
    summary: 'Request a certificate with a CSR, then judge six real-looking certificate chains the way a browser does.',
    related: [...term('Certificate', 'Certificate authority', 'Chain of trust', 'Root of trust', 'Self-signed certificate', 'Wildcard certificate', 'Certificate pinning', 'Key escrow', 'Code signing'),
      ...acr('PKI', 'CA', 'CRL', 'OCSP', 'CSR', 'RA', 'HSM', 'TPM', 'KMS'),
      ...acr('SAN', 'S/MIME', 'TLS'), ...term('Secure enclave', 'Digital signature', 'Man-in-the-middle attack')],
    focus: 18,
  },
  {
    slug: 'sign-in', number: 5, minutes: 30, icon: 'login',
    objectives: ['4.6'],
    cia: { goals: ['C', 'I'], how: 'Authentication and authorization, two of the three As in AAA, decide who can read data and who can change it.' },
    title: 'Sign-in protocols: Kerberos, SAML, OAuth and more',
    summary: 'Step through a Kerberos sign-in, a SAML login and an OAuth consent. Then identify each protocol from what it looks like on the wire.',
    related: [...acr('SSO', 'SAML', 'OAUTH', 'OIDC', 'IdP', 'KDC', 'TGT', 'LDAP', 'LDAPS', 'RADIUS', 'TACACS+', 'AAA'), ...term('Kerberos', 'Federation', 'Single sign-on'),
      ...term('Authentication', 'Authorization', 'Pass-the-hash', '802.1X'), ...acr('NTLM', 'MFA')],
    focus: 15,
  },
  {
    slug: 'incident-response', number: 6, minutes: 49, icon: 'emergency',
    objectives: ['4.8'],
    cia: { goals: ['A', 'I'], how: 'Containment and recovery bring systems back (availability), and hashes and chain of custody keep the evidence provably unchanged (integrity).' },
    title: 'Incident response and forensics, step by step',
    summary: 'A ransomware incident told one decision at a time, a threat hunt that starts from an intel report instead of an alert, a draft forensic report to check for opinions and custody gaps, then evidence handling and the response order at exam level.',
    related: [...term('Incident response', 'Containment', 'Eradication', 'Lessons learned', 'Isolation', 'Playbook', 'Runbook', 'Tabletop exercise', 'Threat hunting', 'Digital forensics', 'Order of volatility', 'Chain of custody', 'Legal hold', 'e-Discovery'), ...acr('IR', 'CSIRT', 'RCA'),
      ...term('Indicator of compromise', 'Quarantine'), ...acr('IoC', 'EDR', 'IRP', 'SIEM', 'TTP')],
    focus: 17,
  },
  {
    slug: 'risk', number: 7, minutes: 40, icon: 'calculate',
    objectives: ['5.2'],
    cia: { goals: ['C', 'I', 'A'], how: 'Risk puts a price on losing any of the three goals, and the availability calculator measures the A directly.' },
    title: 'Risk management: the register, SLE, ALE and availability',
    summary: 'Score six risks on a heat map and take the register to a cautious board, plan ad hoc, recurring, one-time and continuous assessments for a year, then price a risk with SLE, ARO and ALE and work out uptime from MTBF and MTTR, with live calculators.',
    related: [...acr('SLE', 'ALE', 'ARO', 'EF', 'BIA', 'RTO', 'RPO', 'MTBF', 'MTTR'),
      ...term('Risk acceptance', 'Risk avoidance', 'Risk mitigation', 'Risk transference', 'Quantitative risk analysis', 'Qualitative risk analysis', 'Risk register', 'Risk appetite', 'Risk tolerance', 'Inherent risk', 'Residual risk', 'Key risk indicator', 'Heat map'),
      ...term('Risk', 'Risk assessment', 'Risk management'), ...acr('SLA', 'MTTF')],
    focus: 22,
  },
  {
    slug: 'access-control', number: 8, minutes: 21, icon: 'admin_panel_settings',
    objectives: ['4.6'],
    cia: { goals: ['C', 'I'], how: 'Access models decide who may read (confidentiality) and who may change (integrity) each resource.' },
    title: 'Access control models and policies',
    summary: 'Build requests against a storage policy and watch explicit and implicit denies decide them, then name the access control model behind each scenario.',
    related: [...term('Discretionary access control', 'Mandatory access control', 'Role-based access control', 'Rule-based access control', 'Attribute-based access control', 'Separation of duties', 'Need to know', 'Time-of-day restrictions', 'Just-in-time access', 'Password vaulting', 'Ephemeral credentials'),
      ...acr('DAC', 'PAM', 'ACL'),
      ...term('Least privilege', 'Implicit deny', 'Data classification', 'Account provisioning and deprovisioning', 'Privilege escalation'), ...acr('MAC', 'RBAC', 'IAM')],
    focus: 14,
  },
  {
    slug: 'backups', number: 9, minutes: 26, icon: 'backup',
    objectives: ['3.4'],
    cia: { goals: ['A', 'I'], how: 'Backups, replication and recovery sites keep systems running (availability), and a known-good copy undoes tampering (integrity).' },
    title: 'Backups, recovery sites and high availability',
    summary: 'Run a week of full, incremental and differential backups and see what a restore needs, then plan power, a recovery site and tests and live through a power cut, a firewall flaw, a cloud outage and a flood.',
    related: [...term('Full backup', 'Incremental backup', 'Differential backup', 'Snapshot', 'Replication', 'Journaling', 'Hot site', 'Warm site', 'Cold site', 'Geographic dispersion', 'Failover', 'Backup power'),
      ...acr('UPS', 'DRP', 'COOP'),
      ...term('Backup', 'High availability', 'Load balancing', 'Platform diversity', 'Multi-cloud', 'Capacity planning', 'Disaster recovery', 'Business continuity', 'Resilience testing'), ...acr('HA', 'DR', 'BCP', 'PDU', 'RAID')],
    focus: 15,
  },
  {
    slug: 'logs', number: 10, minutes: 36, icon: 'manage_search',
    objectives: ['4.9', '4.4'],
    cia: { goals: ['C', 'I', 'A'], how: 'Logs and alerts detect attacks on all three goals and are the accounting in AAA, so the integrity of the logs themselves matters too.' },
    title: 'Logs, alerts and packet captures',
    summary: 'Hunt through a night of SIEM events from the first sprayed password to the cleared log, with staged files, generated domains and an anonymizer along the way, sort alerts into true and false positives, then tune a SIEM, SCAP scans included, so seven attacks stand out from the noise.',
    related: [...acr('SIEM', 'SOAR', 'NetFlow', 'IoC', 'SCAP'), ...term('Log aggregation', 'Alert tuning', 'False positive', 'False negative', 'Impossible travel', 'Out-of-cycle logging', 'Missing logs', 'Concurrent session usage', 'Syslog', 'Command and control', 'Exfiltration', 'Lateral movement', 'Persistence', 'ARP poisoning'),
      ...term('Indicator of compromise', 'Account lockout', 'Password spraying', 'Brute force attack', 'Privilege escalation', 'Man-in-the-middle attack', 'Vulnerability scanning'), ...acr('IDS', 'IPS', 'EDR', 'XDR', 'UEBA')],
    focus: 18,
  },
  {
    slug: 'accounts', number: 11, minutes: 38, icon: 'manage_accounts',
    objectives: ['4.6'],
    cia: { goals: ['C', 'I'], how: 'Password policy, MFA and file permissions stop the wrong people reading or changing data.' },
    title: 'Accounts, passwords, admin access and permissions',
    summary: 'Bring an old password policy up to date and watch which attacks it stops, sort authentication factors, lock down admin accounts with just-in-time rights and a vault, handle a dismissed employee\'s accounts, set Linux permissions with chmod, and work out effective NTFS and share permissions.',
    related: [...term('Password policy', 'Password spraying', 'Credential stuffing', 'Account lockout', 'Password manager', 'Passwordless authentication', 'Multifactor authentication', 'Security key', 'Biometrics'), ...acr('MFA', 'TOTP', 'HOTP', 'NTFS', 'GPO'),
      ...term('Account provisioning and deprovisioning', 'Authentication token', 'Brute force attack', 'Least privilege', 'Federation'), ...acr('AD', 'LDAP', 'SSO', 'PAM'),
      ...term('Just-in-time access', 'Password vaulting', 'Ephemeral credentials', 'Attestation', 'Identity proofing')],
    focus: 14,
  },
  {
    slug: 'endpoints', number: 12, minutes: 32, icon: 'devices',
    objectives: ['2.5', '4.1', '4.5'],
    cia: { goals: ['C', 'I', 'A'], how: 'Hardening closes ways in that threaten all three goals, and MDM can wipe a lost phone to keep its data confidential.' },
    title: 'Hardening endpoints, security tools and mobile devices',
    summary: 'Work through a hardening checklist, find what should not be listening on a web server, choose web filters, FIM, UBA, DLP, EDR or XDR and NAC for a week of trouble, then run an MDM console through lost phones and wandering tablets.',
    related: [...acr('MDM', 'BYOD', 'COPE', 'CYOD', 'UEM', 'MAM', 'HIPS', 'FDE'), ...term('Containerization', 'Geofencing', 'Jailbreaking', 'Side loading', 'Mobile connection methods', 'Application allow list'),
      ...term('Hardening', 'Attack surface', 'Patch management', 'Secure baseline', 'Decommissioning', 'Default credentials'), ...acr('EDR', 'HIDS', 'TPM', 'SED'),
      ...term('Web filter', 'DNS filtering', 'Data loss prevention'), ...acr('FIM', 'UEBA', 'DLP', 'NAC', 'GPO', 'XDR')],
    focus: 14,
  },
  {
    slug: 'phishing', number: 13, minutes: 30, icon: 'phishing',
    objectives: ['2.2', '4.5'],
    cia: { goals: ['C', 'I'], how: 'Phishing steals passwords and data (confidentiality); SPF, DKIM and DMARC prove a message is genuine and unaltered (integrity).' },
    title: 'Phishing and email security',
    summary: 'Inspect an inbox for warning signs, from lookalike domains to double extensions and hijacked supplier mailboxes, sort a week of chat, QR code, phone and fake-website reports, then read SPF, DKIM and DMARC records and work out which messages get delivered.',
    related: [...term('Phishing', 'Spear phishing', 'Whaling', 'Vishing', 'Smishing', 'Business email compromise', 'Pretexting', 'Impersonation', 'Typosquatting', 'Brand impersonation', 'Watering hole attack', 'Email gateway', 'Phishing simulation'), ...acr('SPF', 'DKIM', 'DMARC'),
      ...term('Social engineering', 'Security awareness training', 'Misinformation', 'Disinformation'), ...acr('S/MIME', 'SMTP', 'IM')],
    focus: 16,
  },
  {
    slug: 'malware', number: 14, minutes: 34, icon: 'pest_control',
    objectives: ['2.4'],
    cia: { goals: ['C', 'I', 'A'], how: 'Ransomware denies availability, spyware and keyloggers steal confidential data, and rootkits and logic bombs change or destroy systems (integrity).' },
    title: 'Malware: name it from the clues',
    summary: 'Investigate eleven infected machines with processes, connections, startup items, scans and a hardware check, flag the evidence and name the malware. Then release six samples into an office, pick the defences that stop each one, and contain a ransomware worm.',
    related: [...term('Malware', 'Virus', 'Worm', 'Trojan horse', 'Ransomware', 'Spyware', 'Keylogger', 'Rootkit', 'Logic bomb', 'Bloatware', 'Fileless malware', 'Backdoor'), ...acr('RAT'),
      ...term('Botnet', 'Cryptojacking', 'Adware', 'Command and control', 'Persistence'),
      ...acr('C2', 'EDR', 'PUP')],
    focus: 13,
  },
  {
    slug: 'attacks', number: 15, minutes: 32, icon: 'crisis_alert',
    objectives: ['2.4'],
    cia: { goals: ['C', 'I', 'A'], how: 'DDoS denies availability, DNS and on-path attacks read and change traffic (confidentiality and integrity), and replayed credentials let an attacker act as someone else.' },
    title: 'Network attacks: DDoS, DNS, on-path and replay',
    summary: 'Take a shop down with a botnet and keep it up with the right defence, trace bad DNS answers to a hosts file, resolver, registrar or typo, poison ARP to capture passwords past HTTPS, replay a stolen hash, cookie, request and cloned badge, then forge a contract with a birthday attack.',
    related: [...acr('DDoS', 'DoS'), ...term('Amplification attack', 'Botnet', 'DNS poisoning', 'Typosquatting', 'Man-in-the-middle attack', 'ARP poisoning', 'SSL stripping', 'Replay attack', 'Pass-the-hash', 'Session hijacking'),
      ...term('Spoofing', 'Kerberos', 'Nonce', 'RFID cloning', 'Smart card', 'Birthday attack', 'Collision attack'), ...acr('ARP', 'DNS', 'DNSSEC', 'NTLM', 'MFA', 'TLS', 'RFID')],
    focus: 12,
  },
  {
    slug: 'app-attacks', number: 16, minutes: 51, icon: 'code',
    objectives: ['2.4', '4.1'],
    cia: { goals: ['C', 'I', 'A'], how: 'Escalation and forged requests let an attacker read and change what they should not (confidentiality and integrity); the indicators also reveal attacks on availability.' },
    title: 'System and app attacks: escalation, forgery, traversal, overflow and indicators',
    summary: 'Become root three ways and read another customer\'s invoice, forge a bank transfer through a victim\'s browser and steal cloud credentials through a link preview, climb out of a download folder past weak filters, overfill a name box in memory past DEP and ASLR, harden an order form with server-side checks, parameterized queries, output encoding, security headers and cookie flags, then hunt a day of logs for every indicator.',
    related: [...term('Privilege escalation'), ...acr('CSRF'), ...term('Server-side request forgery', 'Directory traversal', 'Buffer overflow', 'Indicators of malicious activity', 'Account lockout', 'Concurrent session usage', 'Impossible travel', 'Out-of-cycle logging', 'Missing logs'),
      ...term('Least privilege', 'Input validation', 'Secure cookie', 'Sandboxing', 'Patch management', 'Indicator of compromise', 'Cryptojacking'), ...acr('IoC', 'SIEM', 'WAF', 'ASLR', 'DEP', 'SQLi', 'XSS')],
    focus: 10,
  },
  {
    slug: 'vulnerabilities', number: 17, minutes: 28, icon: 'bug_report',
    objectives: ['4.3'],
    cia: { goals: ['C', 'I', 'A'], how: 'CVSS scores a flaw by its impact on confidentiality, integrity and availability: the C, I and A metrics in the calculator.' },
    title: 'Vulnerability management and CVSS',
    summary: 'Score five real-world style vulnerabilities with a working CVSS 3.1 calculator, then prioritize a week of scan findings by exposure and exploitation, close a false positive and document an exception. Then choose how a shop finds its flaws, from code analysis and a supplier\'s SBOM to threat feeds and a bug bounty.',
    related: [...acr('CVE', 'CVSS', 'NVD', 'SCAP'), ...term('Vulnerability', 'Exploit', 'Bug bounty program', 'Responsible disclosure', 'Zero-day'),
      ...term('Vulnerability scanning', 'False positive', 'False negative', 'Patch management', 'Penetration testing', 'Static code analysis', 'Dynamic code analysis', 'Threat intelligence', 'Risk tolerance', 'Package monitoring', 'Dark web'), ...acr('OSINT', 'RCE')],
    focus: 9,
  },
  {
    slug: 'threats', number: 18, minutes: 44, icon: 'person_search',
    objectives: ['2.1', '2.2', '2.3'],
    cia: { goals: ['C', 'I', 'A'], how: 'Each actor goes after a different goal: spies and insiders after confidentiality, hacktivists and chaos after availability, and a race condition breaks integrity by letting the same money be spent twice.' },
    title: 'Threat actors, attack surfaces and vulnerability types',
    summary: 'Read seven cases and tell the actors apart, map a branch office\'s ways in, play the processor in a race condition lab that pays out twice, then name twelve kinds of vulnerability from their symptoms.',
    related: [...term('Threat actor', 'Nation-state actor', 'Organized crime', 'Hacktivist', 'Insider threat', 'Unskilled attacker', 'Shadow IT', 'Attack surface', 'Attack vector', 'Race condition', 'Memory injection', 'Malicious update', 'VM escape', 'Resource reuse', 'Side loading', 'Jailbreaking', 'Buffer overflow'),
      ...acr('TOC', 'TOU', 'APT', 'MSP', 'EOL', 'UEFI'), ...term('Advanced persistent threat', 'Default credentials', 'Supply chain attack', 'Bluejacking', 'Bluesnarfing', 'Misconfiguration', 'Exfiltration', 'Bug bounty program', 'Agent-based and agentless')],
    focus: 16,
  },
  {
    slug: 'assets', number: 19, minutes: 20, icon: 'inventory',
    objectives: ['4.2'],
    cia: { goals: ['C', 'A'], how: 'An unknown or unowned asset goes unpatched and unwatched, and data left on old media is a confidentiality breach waiting for the next owner.' },
    title: 'Asset management and secure disposal',
    summary: 'Reconcile a CMDB against a discovery scan to find unknown, missing, unowned, unsupported and gray-market assets, then run a disposal desk where the wrong method leaves data for the next owner.',
    related: [...term('Asset management', 'Data sanitization', 'Data destruction', 'Data retention', 'Legal hold', 'Data owner', 'Data classification'), ...acr('CMDB', 'EOL', 'SSD', 'FDE'),
      ...term('Shadow IT', 'Due diligence', 'Data custodian', 'Secure baseline')],
    focus: 8,
  },
  {
    slug: 'automation', number: 20, minutes: 24, icon: 'smart_toy',
    objectives: ['4.7'],
    cia: { goals: ['C', 'I', 'A'], how: 'Automation contains attacks in seconds and keeps every system on the same secure baseline, but a playbook with no guard rail can take down a service by itself.' },
    title: 'Automation and orchestration: SOAR playbooks',
    summary: 'Build a playbook for reported phishing emails and run it against a test day with a compromised internal account and a threat intel API that goes down, then choose what else to automate and weigh what it costs.',
    related: [...acr('SOAR', 'API', 'CI/CD', 'IaC'), ...term('Automation and orchestration', 'Guard rail', 'Playbook', 'Technical debt', 'Single point of failure', 'Account provisioning and deprovisioning', 'Onboarding and offboarding'),
      ...acr('SIEM'), ...term('Secure baseline', 'Scalability and elasticity', 'Threat intelligence')],
    focus: 11,
  },
  {
    slug: 'governance', number: 21, minutes: 38, icon: 'account_balance',
    objectives: ['5.1', '5.4'],
    cia: { goals: ['C', 'I'], how: 'Policies and standards say how data must be protected, privacy law gives people control over their own data, and compliance reporting proves the rules are really followed.' },
    title: 'Governance, privacy and compliance',
    summary: 'Sort a policy library, handle a right-to-be-forgotten request across seven systems, work out which privacy laws and card rules bind an online shop, name the data roles, then report a card data breach and face the consequences.',
    related: [...term('Governance', 'Security policy', 'Security standard', 'Security procedure', 'Security guideline', 'Data subject', 'Data controller', 'Data processor', 'Data owner', 'Data custodian', 'Data steward', 'Right to be forgotten', 'Attestation', 'Due diligence', 'Due care', 'Compliance'),
      ...acr('AUP', 'GDPR', 'CCPA', 'HIPAA', 'SOX', 'PCI DSS', 'SDLC', 'DPO'), ...term('Centralized and decentralized', 'Legal hold', 'Data retention', 'Privacy', 'Regulated data', 'Change management', 'Standard operating procedure')],
    focus: 16,
  },
  {
    slug: 'vendors', number: 22, minutes: 27, icon: 'handshake',
    objectives: ['5.3'],
    cia: { goals: ['C', 'A'], how: 'A vendor that holds your data can leak it or lose it, so you check it before signing and write a contract that lets you keep checking.' },
    title: 'Third-party risk: vendors and agreements',
    summary: 'Find the red flags in a payroll vendor\'s questionnaire and due diligence, including a gap a bridge letter fills, then choose its agreements and clauses and live through two years of outages, breaches and an exit.',
    related: [...term('Vendor assessment', 'Due diligence', 'Conflict of interest', 'Right-to-audit clause', 'Supply chain attack', 'Rules of engagement'), ...acr('NDA', 'MSA', 'SOW', 'SLA', 'MOU', 'MOA', 'BPA', 'WO'),
      ...term('External audit', 'Internal audit', 'Penetration testing', 'Data processor'), ...acr('MSP', 'MSSP')],
    focus: 14,
  },
  {
    slug: 'audits', number: 23, minutes: 15, icon: 'travel_explore',
    objectives: ['5.5'],
    cia: { goals: ['C', 'I', 'A'], how: 'Audits and penetration tests check that the controls protecting all three goals really work, before an attacker checks for you.' },
    title: 'Audits, assessments and penetration testing',
    summary: 'Sort a bank\'s year of audits and tests, then run the first night of a penetration test: passive research, then active scans that must stay inside the scope and the window.',
    related: [...term('Internal audit', 'External audit', 'Self-assessment', 'Attestation', 'Penetration testing', 'Known environment', 'Partially known environment', 'Unknown environment', 'Passive reconnaissance', 'Active reconnaissance', 'Rules of engagement'),
      ...term('Red team', 'Blue team', 'Purple team', 'Compliance'), ...acr('OSINT')],
    focus: 11,
  },
  {
    slug: 'awareness', number: 24, minutes: 20, icon: 'school',
    objectives: ['5.6'],
    cia: { goals: ['C', 'I', 'A'], how: 'Staff who spot and report attacks protect every goal: they stop the phish that steals data, the USB stick that plants malware and the stranger who walks out with a laptop.' },
    title: 'Security awareness: people as a control',
    summary: 'Sort a week of flagged activity into risky, unexpected and unintentional behaviour, then run a year of awareness training and see what punishing clicks does to reporting.',
    related: [...term('Security awareness training', 'Phishing simulation', 'Insider threat', 'Situational awareness', 'Operational security', 'Password manager', 'Tailgating'),
      ...term('Smishing', 'Vishing', 'Pretexting', 'Impersonation', 'Onboarding and offboarding'), ...acr('DLP')],
    focus: 7,
  },
  {
    slug: 'physical', number: 25, minutes: 10, icon: 'domain',
    objectives: ['1.2'],
    cia: { goals: ['C', 'I', 'A'], how: 'Physical controls keep people away from the hardware every goal depends on, and decoys catch intruders who are already inside before they reach real data.' },
    title: 'Physical security and deception',
    summary: 'Buy bollards, fences, lights, cameras, guards, badges, a vestibule, sensors and four kinds of decoy for a small office, then see which of nine attempts, one of them on the server room\'s cooling, each one stops or catches.',
    related: [...term('Access control vestibule', 'Bollard', 'Fencing', 'Lighting', 'Video surveillance', 'Security guard', 'Access badge', 'Physical security sensors', 'Honeypot', 'Honeynet', 'Honeyfile', 'Honeytoken'),
      ...term('Tailgating'), ...acr('CCTV')],
    focus: 12,
  },
  {
    slug: 'change-management', number: 26, minutes: 11, icon: 'change_circle',
    objectives: ['1.3'],
    cia: { goals: ['I', 'A'], how: 'Unplanned changes cause outages and open holes; a change that is reviewed, tested, reversible and recorded protects availability and keeps configurations trustworthy.' },
    title: 'Change management: the change board',
    summary: 'Chair a change advisory board for a week: read six change requests, approve, schedule, send back or reject each, then see the outages, broken dependencies and stale diagrams your decisions cause.',
    related: [...term('Change management', 'Backout plan', 'Maintenance window', 'Standard operating procedure', 'Version control'), ...acr('CAB'),
      ...term('Hardening')],
    focus: 6,
  },
  {
    slug: 'architecture', number: 27, minutes: 23, icon: 'cloud',
    objectives: ['3.1', '3.2'],
    cia: { goals: ['C', 'A'], how: 'Where a system runs decides who patches it, how it scales and how fast it can be rebuilt; misreading the split of responsibilities leaves data exposed.' },
    title: 'Architecture: cloud models and connecting sites',
    summary: 'Place six workloads on-premises, on IaaS, PaaS, serverless or SaaS, see the responsibility matrix for each, then run a year with a sale day, an internet outage and a cloud region outage. Make a dozen microservices check each other with mutual TLS. Finally connect 40 shops and 300 home workers with SD-WAN, SASE and UTM.',
    related: [...acr('IaaS', 'PaaS', 'SaaS', 'IaC', 'SDN', 'ICS', 'SCADA', 'RTOS'), ...term('Responsibility matrix', 'Microservices', 'Virtualization', 'Containerization', 'On-premises', 'Hybrid cloud', 'Embedded system'),
      ...term('Public cloud', 'Private cloud', 'Community cloud'), ...acr('CSP', 'VM', 'IoT', 'SD-WAN', 'SASE', 'UTM', 'NGFW', 'MPLS'), ...term('Fail open')],
    focus: 15,
  },
  {
    slug: 'data-protection', number: 28, minutes: 19, icon: 'enhanced_encryption',
    objectives: ['3.3'],
    cia: { goals: ['C', 'I'], how: 'Hashing, tokenization and masking leave stolen data useless, while location rules and permissions decide who can read it at all.' },
    title: 'Protecting data: types, methods and locations',
    summary: 'Label a file share by data type, then protect a customer table: choose hashing, tokenization, masking or encryption for each column, and decide its test copy, backups, nightly export and permissions.',
    related: [...term('Tokenization', 'Data masking', 'Data sovereignty', 'Regulated data', 'Trade secret', 'Intellectual property', 'Obfuscation', 'Data in use', 'Geofencing', 'Data types'),
      ...term('Data at rest', 'Data in transit', 'Data classification', 'Hashing', 'Steganography')],
    focus: 10,
  },
  {
    slug: 'wireless', number: 29, minutes: 17, icon: 'wifi',
    objectives: ['4.1'],
    cia: { goals: ['C', 'A'], how: 'A survey keeps Wi-Fi available where it is needed and unusable outside, and the ownership model decides what can be wiped when a phone is lost.' },
    title: 'Wireless and mobile: site surveys and phones',
    summary: 'Place access points on a floor plan and walk a site survey to see the heat map, then choose BYOD, COPE or CYOD for three groups of staff and get their phones safely through a trip.',
    related: [...term('Site survey', 'Heat map'), ...acr('BYOD', 'COPE', 'CYOD'), ...term('Mobile connection methods', 'Bluejacking', 'Bluesnarfing'),
      ...acr('WAP', 'SSID', 'WIPS', 'SIM', 'SMS'), ...term('Rogue access point', 'Evil twin', 'Containerization')],
    focus: 8,
  },
])];

export function trackLessons(track: TrackId): LessonMeta[] {
  return LESSON_META.filter(l => l.track === track);
}

/** "Lesson 3" or "Topic 2". */
export const lessonLabel = (l: LessonMeta) => `${TRACKS[l.track].unit} ${l.number}`;

/** The line a flashcard shows above the title of a lesson that explains it. */
export const lessonHint = (l: LessonMeta) =>
  l.track === 'networking' ? `New to this? Start with lesson ${l.number}`
    : l.track === 'modules' ? `New to this? Read module ${l.number}` : `Try it hands-on: topic ${l.number}`;

export function lessonBySlug(slug: string | null | undefined): LessonMeta | undefined {
  return LESSON_META.find(l => l.slug === slug);
}

/**
 * Lessons that cover a flashcard, so a card can say "New to this? Start with lesson N".
 * The lesson a card is mainly about comes first, then the others in list order (networking, then modules, then topics).
 */
export function lessonsForCard(kind: CardRef['kind'], name: string): LessonMeta[] {
  return LESSON_META
    .map(lesson => ({ lesson, index: lesson.related.findIndex(r => r.kind === kind && r.name === name) }))
    .filter(hit => hit.index >= 0)
    .sort((a, b) => Number(b.index < b.lesson.focus) - Number(a.index < a.lesson.focus) || LESSON_META.indexOf(a.lesson) - LESSON_META.indexOf(b.lesson))
    .map(hit => hit.lesson);
}
