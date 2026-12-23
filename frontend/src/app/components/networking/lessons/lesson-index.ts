import { CardRef, LessonMeta, TrackId } from '../networking.model';
import { RETIRED_TOPICS } from './retired-topics';

export { RETIRED_TOPICS };

const acr = (...names: string[]): CardRef[] => names.map(name => ({ kind: 'acr', name }));
const term = (...names: string[]): CardRef[] => names.map(name => ({ kind: 'term', name }));

/** The two sets of lessons. Each is numbered from 1 and read in its own order. */
export const TRACKS: Record<TrackId, { title: string; unit: string; icon: string }> = {
  networking: { title: 'Networking Basics', unit: 'Lesson', icon: 'lan' },
  modules: { title: 'Security+ Modules', unit: 'Module', icon: 'auto_stories' },
};

/** The tracks in the order the Lessons page shows them. */
export const TRACK_ORDER: readonly TrackId[] = ['networking', 'modules'];

const inTrack = (track: TrackId, lessons: Omit<LessonMeta, 'track'>[]): LessonMeta[] => lessons.map(l => ({ ...l, track }));

/** Numbers a track's lessons 1..n in list order, so a module can be added anywhere without renumbering by hand. */
const numbered = (lessons: Omit<LessonMeta, 'track' | 'number'>[]): Omit<LessonMeta, 'track'>[] => lessons.map((l, i) => ({ ...l, number: i + 1 }));

/**
 * Security+ Modules: one reading lesson for each objective that Networking Basics does not teach, in objective order.
 * Each one teaches, with the hands-on labs for its objective placed in the part that teaches them.
 */
const MODULES: Omit<LessonMeta, 'track' | 'number'>[] = [
  {
    slug: 'control-types', minutes: 29, icon: 'tune',
    objectives: ['1.1'],
    cia: { goals: ['C', 'I', 'A'], how: 'Controls are how the goals get protected, and each category and type can serve any of them.' },
    title: 'Compare and contrast various types of security controls',
    summary: 'The four categories of control (technical, managerial, operational, physical), the six types (preventive, deterrent, detective, corrective, compensating, directive), and how one control can be several types.',
    related: [...term('Technical control', 'Managerial control', 'Operational control', 'Physical control', 'Preventive control', 'Deterrent control', 'Detective control', 'Corrective control', 'Compensating control', 'Directive control'),
      ...term('Security guard', 'Video surveillance'), ...acr('AUP', 'IPS'),
      ...term('Control categories', 'Control types')],
    focus: 10,
  },
  {
    slug: 'security-concepts', minutes: 71, icon: 'lightbulb',
    objectives: ['1.2'],
    cia: { goals: ['C', 'I', 'A'], how: 'This is the triad itself: every other module protects one or more of these three goals. Zero trust guards confidentiality and integrity by checking every request.' },
    title: 'Summarize fundamental security concepts',
    summary: 'Confidentiality, integrity, availability and non-repudiation; authentication, authorization and accounting; gap analysis; the planes and parts of zero trust; physical controls and sensors; and decoys from honeypots to honeytokens.',
    related: [...term('CIA triad', 'Non-repudiation', 'Authentication', 'Authorization', 'Gap analysis', 'Zero trust', 'Control plane', 'Data plane', 'Policy Engine', 'Policy Administrator', 'Policy Enforcement Point', 'Adaptive identity', 'Threat scope reduction', 'Implicit trust zone',
      'Bollard', 'Access control vestibule', 'Fencing', 'Video surveillance', 'Security guard', 'Access badge', 'Lighting', 'Physical security sensors', 'Honeypot', 'Honeynet', 'Honeyfile', 'Honeytoken'), ...acr('AAA'),
      ...term('Confidentiality', 'Integrity', 'Availability', 'Multifactor authentication', 'Biometrics', 'Role-based access control', 'Attribute-based access control', '802.1X'),
      ...acr('CIA', 'ZTNA', 'CCTV')],
    focus: 27,
  },
  {
    slug: 'managing-change', minutes: 29, icon: 'published_with_changes',
    objectives: ['1.3'],
    cia: { goals: ['I', 'A'], how: 'Unplanned changes cause outages and open holes; a change that is reviewed, tested, reversible and recorded protects availability and keeps configurations trustworthy.' },
    title: 'Explain the importance of change management processes and the impact to security',
    summary: 'How a change goes from request to close: owners, stakeholders, impact analysis, testing, approval, backout plans and maintenance windows; what a change can break; and keeping documents current.',
    related: [...term('Change management', 'Backout plan', 'Maintenance window', 'Standard operating procedure', 'Version control', 'Allow list and deny list'), ...acr('CAB')],
    focus: 7,
  },
  {
    slug: 'cryptography', minutes: 130, icon: 'key',
    objectives: ['1.4'],
    cia: { goals: ['C', 'I'], how: 'Encryption keeps data confidential; hashes, signatures and certificates prove data and sites are genuine and unchanged, and signatures add non-repudiation.' },
    title: 'Explain the importance of using appropriate cryptographic solutions',
    summary: 'Symmetric and asymmetric encryption, encryption levels from disk to field, where keys live, hashing, salting and signatures, tokenization and masking, blockchain, and how certificates are issued, trusted and revoked.',
    related: [...term('Symmetric encryption', 'Asymmetric encryption', 'Key exchange', 'Key length', 'Encryption levels', 'Key escrow', 'Secure enclave', 'Hashing', 'Salting', 'Key stretching', 'Digital signature', 'Obfuscation', 'Tokenization', 'Data masking', 'Steganography', 'Blockchain', 'Open public ledger',
      'Certificate authority', 'Root of trust', 'Self-signed certificate', 'Wildcard certificate'), ...acr('PKI', 'TPM', 'HSM', 'CSR', 'CRL', 'OCSP', 'FDE', 'EFS'),
      ...acr('AES', 'RSA', 'ECC', 'DH', 'TLS', 'IPSec'), ...term('Public key', 'Private key', 'Certificate', 'Encryption', 'Collision attack'),
      ...term('Hybrid encryption', 'Session key', 'Perfect forward secrecy', 'Rainbow table', 'Block cipher', 'Stream cipher', 'Cipher suite', 'Chain of trust', 'Certificate pinning'), ...acr('CA', 'RA', 'SAN', 'S/MIME', 'KMS', 'SHA', 'MD5', 'HMAC', 'PBKDF2', 'ECDHE', 'PFS', 'DES', 'RC4', 'ECDSA', 'GCM')],
    focus: 29,
  },
  {
    slug: 'threat-actors', minutes: 40, icon: 'groups',
    objectives: ['2.1'],
    cia: { goals: ['C', 'I', 'A'], how: 'Each actor goes after a different goal: spies and insiders after confidentiality, hacktivists and chaos seekers after availability, and fraudsters after integrity.' },
    title: 'Compare and contrast common threat actors and motivations',
    summary: 'Nation-states, organized crime, hacktivists, insiders, unskilled attackers and shadow IT; how they differ in access, resources and skill; and the motivations that point to each.',
    related: [...term('Threat actor', 'Nation-state actor', 'Organized crime', 'Hacktivist', 'Insider threat', 'Unskilled attacker', 'Shadow IT', 'Advanced persistent threat', 'Exfiltration'), ...acr('APT'),
      ...term('Bug bounty program', 'Responsible disclosure', 'Ransomware'), ...acr('DDoS')],
    focus: 10,
  },
  {
    slug: 'threat-vectors', minutes: 48, icon: 'call_split',
    objectives: ['2.2'],
    cia: { goals: ['C', 'I'], how: 'Phishing and the other vectors steal passwords and data (confidentiality) and plant malware that changes systems (integrity).' },
    title: 'Explain common threat vectors and attack surfaces',
    summary: 'How attackers get in: messages, files, calls and removable devices; vulnerable and unsupported software; unsecure networks, open ports and default passwords; the supply chain; and social engineering from phishing to typosquatting.',
    related: [...term('Attack surface', 'Social engineering', 'Phishing', 'Vishing', 'Smishing', 'Impersonation', 'Pretexting', 'Business email compromise', 'Watering hole attack', 'Brand impersonation', 'Typosquatting', 'Misinformation', 'Disinformation', 'Steganography', 'Default credentials', 'Supply chain attack'),
      ...term('Rogue access point', 'Evil twin', 'Bluejacking', 'Bluesnarfing', 'Port security', 'Agent-based and agentless', 'Malware', 'Network port'), ...acr('MSP', 'EOL', 'SMS', 'IM', 'USB'),
      ...term('Spear phishing', 'Whaling', 'Attack vector', 'Tailgating')],
    focus: 16,
  },
  {
    slug: 'vulnerability-types', minutes: 33, icon: 'bug_report',
    objectives: ['2.3'],
    cia: { goals: ['C', 'I', 'A'], how: 'Each weakness is a way to read, change or stop a system: a race condition lets the same money be spent twice (integrity), and an unpatched flaw can take a service down (availability).' },
    title: 'Explain various types of vulnerabilities',
    summary: 'Application flaws from buffer overflows to malicious updates, SQL injection and XSS, firmware and end-of-life hardware, VM escape, cloud, supply chain and cryptographic weaknesses, misconfiguration, jailbreaking and zero-days.',
    related: [...term('Vulnerability', 'Buffer overflow', 'Memory injection', 'Race condition', 'Malicious update', 'VM escape', 'Resource reuse', 'Misconfiguration', 'Side loading', 'Jailbreaking', 'Zero-day', 'Supply chain attack'), ...acr('SQLi', 'XSS', 'EOL', 'UEFI'),
      ...term('Exploit', 'Responsibility matrix', 'Downgrade attack'), ...acr('MSP', 'TOC', 'TOU')],
    focus: 16,
  },
  {
    slug: 'malicious-activity', minutes: 134, icon: 'coronavirus',
    objectives: ['2.4'],
    cia: { goals: ['C', 'I', 'A'], how: 'Ransomware and DDoS deny availability, spyware and on-path attacks steal confidential data, and rootkits and forged requests change what they should not (integrity).' },
    title: 'Given a scenario, analyze indicators of malicious activity',
    summary: 'The nine kinds of malware and their clues; physical, network, application, cryptographic and password attacks; and the indicators that something is wrong, from impossible travel to missing logs.',
    related: [...term('Ransomware', 'Trojan horse', 'Worm', 'Spyware', 'Bloatware', 'Virus', 'Keylogger', 'Logic bomb', 'Rootkit', 'RFID cloning', 'Amplification attack', 'Replay attack', 'Privilege escalation', 'Directory traversal', 'Downgrade attack', 'Collision attack', 'Birthday attack', 'Password spraying', 'Brute force attack', 'Impossible travel', 'Indicators of malicious activity'),
      ...acr('RAT', 'DDoS', 'CSRF'), ...term('Evil twin', 'Deauthentication attack', 'Wireless jamming', 'Man-in-the-middle attack', 'Pass-the-hash', 'Fileless malware', 'Command injection', 'Memory injection', 'Buffer overflow', 'Server-side request forgery', 'Dictionary attack', 'Account lockout', 'Concurrent session usage', 'Out-of-cycle logging', 'Missing logs'), ...acr('HVAC', 'SQLi'),
      ...term('Backdoor', 'Botnet', 'Cryptojacking', 'Adware', 'Nonce'), ...acr('PUP', 'DoS', 'RFID', 'ASLR', 'DEP', 'CAPTCHA')],
    focus: 24,
  },
  {
    slug: 'mitigation-techniques', minutes: 35, icon: 'healing',
    objectives: ['2.5'],
    cia: { goals: ['C', 'I', 'A'], how: 'Segmentation, least privilege and hardening close the ways in that threaten all three goals.' },
    title: 'Explain the purpose of mitigation techniques used to secure the enterprise',
    summary: 'Segmentation, isolation, access control lists, permissions and application allow lists; patching, encryption, monitoring, least privilege, configuration enforcement and decommissioning; and the hardening techniques from endpoint protection to removing unneeded software.',
    related: [...term('Network segmentation', 'Isolation', 'Application allow list', 'Hardening'), ...acr('ACL', 'HIPS'),
      ...term('Microsegmentation', 'Patch management', 'Least privilege', 'Secure baseline', 'Decommissioning', 'Default credentials', 'Attack surface'), ...acr('EDR')],
    focus: 6,
  },
  {
    slug: 'architecture-models', minutes: 39, icon: 'cloud',
    objectives: ['3.1'],
    cia: { goals: ['C', 'A'], how: 'Where a system runs decides who patches it, how it scales and how fast it can be rebuilt; misreading the split of responsibilities leaves data exposed.' },
    title: 'Compare and contrast security implications of different architecture models',
    summary: 'The cloud responsibility matrix; on-premises, VMs, containers, serverless, microservices and IaC; air gaps, segmentation and SDN; IoT, ICS, RTOS and embedded systems; and the trade-offs every design makes.',
    related: [...term('Responsibility matrix', 'Hybrid cloud', 'Serverless computing', 'Microservices', 'Air-gapped network', 'On-premises', 'Centralized and decentralized', 'Containerization', 'Virtualization', 'Embedded system', 'Architecture considerations'),
      ...acr('IaC', 'SDN', 'IoT', 'ICS', 'SCADA', 'RTOS', 'IaaS', 'PaaS', 'SaaS'), ...term('Network segmentation', 'High availability', 'Scalability and elasticity', 'Public cloud', 'Private cloud', 'VM escape'), ...acr('VM', 'CSP'),
      ...term('Community cloud')],
    focus: 20,
  },
  {
    slug: 'secure-infrastructure', minutes: 29, icon: 'lan',
    objectives: ['3.2'],
    cia: { goals: ['C', 'I', 'A'], how: 'Where devices sit and how traffic is filtered and encrypted keeps data private and unchanged in transit, and keeps the network up.' },
    title: 'Given a scenario, apply security principles to secure enterprise infrastructure',
    summary: 'Placing devices in security zones, failure modes, inline versus tap, network appliances, WAF, UTM and NGFW, 802.1X and EAP, VPNs, IPsec, SD-WAN and SASE, and choosing the right controls.',
    related: [...term('Device placement and attributes', 'Security zone', 'Fail open', 'Fail secure', 'Network tap', 'Jump server', 'Proxy server'), ...acr('WAF', 'UTM', 'NGFW', 'EAP', 'SD-WAN', 'SASE'),
      ...term('Screened subnet', 'Attack surface', 'Port mirroring', 'Load balancing', 'Stateful inspection', 'Packet filtering'), ...acr('IDS', 'IPS', 'RADIUS', 'VPN', 'TLS', 'IPSec'),
      ...acr('MPLS')],
    focus: 13,
  },
  {
    slug: 'protecting-data', minutes: 43, icon: 'shield_lock',
    objectives: ['3.3'],
    cia: { goals: ['C', 'I'], how: 'Hashing, tokenization and masking leave stolen data useless, while classification and location rules decide who can read it at all.' },
    title: 'Compare and contrast concepts and strategies to protect data',
    summary: 'Regulated data, trade secrets and intellectual property; the six classification labels; data at rest, in transit and in use; data sovereignty; and when to encrypt, hash, mask or tokenize.',
    related: [...term('Regulated data', 'Trade secret', 'Intellectual property', 'Data types', 'Data classification', 'Data at rest', 'Data in transit', 'Data in use', 'Data sovereignty', 'Geofencing', 'Data masking', 'Tokenization', 'Obfuscation'),
      ...term('Encryption', 'Hashing', 'Network segmentation', 'Least privilege', 'Legal hold'), ...acr('DLP', 'ACL', 'PCI DSS')],
    focus: 13,
  },
  {
    slug: 'resilience', minutes: 53, icon: 'restart_alt',
    objectives: ['3.4'],
    cia: { goals: ['A', 'I'], how: 'Backups, replication and recovery sites keep systems running (availability), and a known-good copy undoes tampering (integrity).' },
    title: 'Explain the importance of resilience and recovery in security architecture',
    summary: 'Load balancing and clustering, hot, warm and cold sites, geographic dispersion, platform diversity and multi-cloud, capacity planning, resilience tests, backup choices from snapshots to journaling, and UPSs and generators.',
    related: [...term('High availability', 'Load balancing', 'Hot site', 'Warm site', 'Cold site', 'Geographic dispersion', 'Platform diversity', 'Multi-cloud', 'Capacity planning', 'Tabletop exercise', 'Failover', 'Resilience testing', 'Snapshot', 'Replication', 'Journaling', 'Backup power'),
      ...acr('COOP', 'RPO', 'RTO', 'UPS'), ...term('Backup', 'Full backup', 'Incremental backup', 'Differential backup', 'Disaster recovery', 'Business continuity', 'Single point of failure'),
      ...term('Redundancy', 'Fault tolerance'), ...acr('HA', 'DR', 'PDU', 'RAID')],
    focus: 20,
  },
  {
    slug: 'computing-resources', minutes: 62, icon: 'devices',
    objectives: ['4.1'],
    cia: { goals: ['C', 'I', 'A'], how: 'Baselines and hardening close ways in that threaten all three goals, a site survey keeps Wi-Fi usable only where it is needed, and MDM can wipe a lost phone.' },
    title: 'Given a scenario, apply common security techniques to computing resources',
    summary: 'Secure baselines and hardening each target; site surveys, heat maps, WPA3 and RADIUS; BYOD, COPE, CYOD and MDM; and input validation, secure cookies, code signing and sandboxing.',
    related: [...term('Secure baseline', 'Site survey', 'Heat map', 'Mobile connection methods', 'Input validation', 'Secure cookie', 'Static code analysis', 'Code signing', 'Sandboxing'), ...acr('MDM', 'BYOD', 'COPE', 'CYOD', 'WPA3', 'RADIUS', 'SAE'),
      ...term('Hardening', 'Baseline configuration'), ...acr('PEAP', 'CCMP', 'EAP', 'CIS'),
      ...acr('UEM', 'MAM', 'SED', 'WAP', 'SSID', 'WIPS', 'SIM')],
    focus: 16,
  },
  {
    slug: 'asset-management', minutes: 37, icon: 'inventory_2',
    objectives: ['4.2'],
    cia: { goals: ['C', 'A'], how: 'An unknown or unowned asset goes unpatched and unwatched, and data left on old media is a confidentiality breach waiting for the next owner.' },
    title: 'Explain the security implications of proper hardware, software, and data asset management',
    summary: 'Security in procurement, owners and classification for every asset, inventories versus enumeration, and retiring assets safely with sanitization, destruction, certification and data retention.',
    related: [...term('Asset management', 'Data sanitization', 'Data destruction', 'Data retention', 'Decommissioning'), ...acr('CMDB'), ...term('Legal hold', 'Data owner', 'Data classification', 'Vendor assessment', 'Due diligence')],
    focus: 6,
  },
  {
    slug: 'vulnerability-management', minutes: 47, icon: 'healing',
    objectives: ['4.3'],
    cia: { goals: ['C', 'I', 'A'], how: 'CVSS scores a flaw by its impact on confidentiality, integrity and availability: the C, I and A metrics in the calculator.' },
    title: 'Explain various activities associated with vulnerability management',
    summary: 'Finding flaws with scans, code analysis, threat feeds, penetration tests and bug bounties; confirming and prioritizing them with CVE and CVSS; then patching, segmenting, insuring or granting exceptions, and checking the fix.',
    related: [...term('Vulnerability scanning', 'Static code analysis', 'Dynamic code analysis', 'Package monitoring', 'Threat intelligence', 'Dark web', 'False positive', 'False negative', 'Risk tolerance', 'Patch management'), ...acr('CVE', 'CVSS', 'CWE', 'OSINT', 'STIX', 'AIS'),
      ...term('Penetration testing', 'Bug bounty program', 'Responsible disclosure', 'Internal audit', 'Risk transference', 'Risk acceptance', 'Compensating control', 'Network segmentation'), ...acr('TAXII'),
      ...acr('NVD', 'RCE')],
    focus: 16,
  },
  {
    slug: 'monitoring', minutes: 36, icon: 'monitor_heart',
    objectives: ['4.4'],
    cia: { goals: ['C', 'I', 'A'], how: 'Monitoring and alerts catch attacks on all three goals while they happen, so they can be stopped before the damage spreads.' },
    title: 'Explain security alerting and monitoring concepts and tools',
    summary: 'What to monitor on systems, applications and infrastructure; aggregating logs, alerting, reporting, archiving, quarantine and alert tuning; and the tools: SIEM, antivirus, DLP, SNMP traps, NetFlow, scanners, SCAP and benchmarks.',
    related: [...term('Log aggregation', 'Alert tuning', 'Quarantine', 'Agent-based and agentless'), ...acr('SIEM', 'SCAP', 'DLP', 'SNMP', 'NetFlow', 'CIS', 'STIG'),
      ...term('Vulnerability scanning', 'False positive', 'Data retention'), ...acr('EDR', 'NTP')],
    focus: 11,
  },
  {
    slug: 'enterprise-capabilities', minutes: 61, icon: 'tune',
    objectives: ['4.5'],
    cia: { goals: ['C', 'I', 'A'], how: 'Firewalls, filters and endpoint tools stop attacks on all three goals, and SPF, DKIM and DMARC prove an email is genuine and unaltered (integrity).' },
    title: 'Given a scenario, modify enterprise capabilities to enhance security',
    summary: 'Firewall rules and screened subnets, IDS signatures, web and DNS filtering, Group Policy and SELinux, secure protocols, SPF, DKIM and DMARC, and FIM, DLP, NAC, EDR, XDR and behavior analytics.',
    related: [...term('Web filter', 'DNS filtering', 'Email gateway', 'Implicit deny', 'Secure protocol selection'), ...acr('GPO', 'SE Linux', 'DMARC', 'DKIM', 'SPF', 'FIM', 'DLP', 'NAC', 'EDR', 'XDR', 'UEBA'),
      ...term('Screened subnet', 'Proxy server', 'Agent-based and agentless'), ...acr('ACL', 'IDS', 'IPS'),
      ...term('Data loss prevention'), ...acr('HIDS')],
    focus: 16,
  },
  {
    slug: 'identity-access', minutes: 122, icon: 'badge',
    objectives: ['4.6'],
    cia: { goals: ['C', 'I'], how: 'Authentication, authorization and permissions decide who can read data (confidentiality) and who can change it (integrity).' },
    title: 'Given a scenario, implement and maintain identity and access management',
    summary: 'The account life cycle, SSO and federation with LDAP, SAML and OAuth, the five access control models, MFA factors and tokens, password rules and passwordless sign-in, and privileged access tools.',
    related: [...term('Account provisioning and deprovisioning', 'Identity proofing', 'Attestation', 'Single sign-on', 'Federation', 'Mandatory access control', 'Discretionary access control', 'Role-based access control', 'Rule-based access control', 'Attribute-based access control', 'Time-of-day restrictions',
      'Multifactor authentication', 'Authentication token', 'Security key', 'Password manager', 'Passwordless authentication', 'Just-in-time access', 'Password vaulting', 'Ephemeral credentials'), ...acr('SSO', 'LDAP', 'SAML', 'OAUTH', 'TOTP', 'HOTP'),
      ...term('Least privilege', 'Biometrics', 'Password policy'), ...acr('MFA', 'IdP'),
      ...term('Kerberos', 'Separation of duties', 'Need to know', 'Credential stuffing', 'Smart card'), ...acr('OIDC', 'KDC', 'TGT', 'TACACS+', 'NTLM', 'DAC', 'MAC', 'RBAC', 'PAM', 'IAM', 'NTFS', 'AD')],
    focus: 25,
  },
  {
    slug: 'security-automation', minutes: 42, icon: 'smart_toy',
    objectives: ['4.7'],
    cia: { goals: ['C', 'I', 'A'], how: 'Automation contains attacks in seconds and keeps every system on the same secure baseline, but a playbook with no guard rail can take down a service by itself.' },
    title: 'Explain the importance of automation and orchestration related to secure operations',
    summary: 'What to automate, from provisioning and guard rails to tickets, escalation and CI/CD; the benefits for speed, baselines and scaling; and the costs, from complexity to technical debt.',
    related: [...term('Automation and orchestration', 'Guard rail', 'Technical debt', 'Single point of failure'), ...acr('SOAR', 'IaC', 'API', 'CI/CD'),
      ...term('Account provisioning and deprovisioning', 'Secure baseline', 'Scalability and elasticity', 'Playbook')],
    focus: 8,
  },
  {
    slug: 'responding-to-incidents', minutes: 70, icon: 'emergency',
    objectives: ['4.8'],
    cia: { goals: ['A', 'I'], how: 'Containment and recovery bring systems back (availability), and hashes and chain of custody keep the evidence provably unchanged (integrity).' },
    title: 'Explain appropriate incident response activities',
    summary: 'The seven phases from preparation to lessons learned, tabletop exercises and simulations, root cause analysis versus threat hunting, and handling evidence: legal hold, order of volatility and chain of custody.',
    related: [...term('Incident response', 'Containment', 'Eradication', 'Lessons learned', 'Tabletop exercise', 'Threat hunting', 'Digital forensics', 'Legal hold', 'Chain of custody', 'Order of volatility', 'e-Discovery'),
      ...term('Playbook', 'Runbook', 'Indicator of compromise'), ...acr('IRP'),
      ...acr('IR', 'CSIRT', 'RCA', 'TTP')],
    focus: 11,
  },
  {
    slug: 'investigation-data', minutes: 64, icon: 'manage_search',
    objectives: ['4.9'],
    cia: { goals: ['C', 'I', 'A'], how: 'Logs show attacks on all three goals and are the accounting in AAA, so the integrity of the logs themselves matters too.' },
    title: 'Given a scenario, use data sources to support an investigation',
    summary: 'What firewall, application, endpoint, OS security, IDS/IPS and network logs each record, what metadata reveals, and when to reach for vulnerability scans, automated reports, dashboards or packet captures.',
    related: [...term('Metadata'), ...term('Log aggregation', 'Vulnerability scanning'), ...acr('SIEM', 'NetFlow', 'EDR'),
      ...term('Syslog', 'Command and control', 'Lateral movement', 'Persistence'), ...acr('C2', 'IoC')],
    focus: 1,
  },
  {
    slug: 'security-governance', minutes: 42, icon: 'account_balance',
    objectives: ['5.1'],
    cia: { goals: ['C', 'I'], how: 'Policies and standards say how data must be protected and who is responsible for it, so every team protects it the same way.' },
    title: 'Summarize elements of effective security governance',
    summary: 'The layers of security documents and how to tell them apart, the policies and standards the exam names, the outside rules they must meet, who governs, and the data roles.',
    related: [...term('Governance', 'Security policy', 'Security standard', 'Security procedure', 'Security guideline', 'Playbook', 'Centralized and decentralized', 'Data owner', 'Data custodian', 'Data steward', 'Data controller', 'Data processor'),
      ...acr('AUP', 'SDLC'), ...term('Onboarding and offboarding', 'Change management', 'Password policy', 'Compliance', 'Data subject'), ...acr('BCP', 'DRP', 'PCI DSS', 'GDPR', 'HIPAA', 'SOAR')],
    focus: 14,
  },
  {
    slug: 'risk-management', minutes: 63, icon: 'calculate',
    objectives: ['5.2'],
    cia: { goals: ['C', 'I', 'A'], how: 'Risk puts a price on losing any of the three goals, and the availability calculator measures the A directly.' },
    title: 'Explain elements of the risk management process',
    summary: 'Identifying and assessing risk, qualitative and quantitative analysis with SLE, ARO and ALE, the risk register, appetite and tolerance, the four strategies, and business impact analysis with RTO and RPO.',
    related: [...term('Risk assessment', 'Qualitative risk analysis', 'Quantitative risk analysis', 'Risk register', 'Key risk indicator', 'Risk tolerance', 'Risk appetite', 'Risk transference', 'Risk acceptance', 'Risk avoidance', 'Risk mitigation'),
      ...acr('SLE', 'ALE', 'ARO', 'BIA', 'RTO', 'RPO', 'MTTR', 'MTBF'), ...term('Risk management', 'Residual risk', 'Inherent risk'),
      ...term('Risk'), ...acr('EF', 'MTTF')],
    focus: 19,
  },
  {
    slug: 'third-party-risk', minutes: 44, icon: 'handshake',
    objectives: ['5.3'],
    cia: { goals: ['C', 'A'], how: 'A vendor that holds your data can leak it or lose it, so you check it before signing and write a contract that lets you keep checking.' },
    title: 'Explain the processes associated with third-party risk assessment and management',
    summary: 'Assessing vendors with penetration tests, right-to-audit clauses and supply chain analysis, choosing them with due diligence, the agreements from SLA to BPA, and monitoring vendors with questionnaires.',
    related: [...term('Vendor assessment', 'Right-to-audit clause', 'Due diligence', 'Conflict of interest', 'Rules of engagement'), ...acr('SLA', 'MOA', 'MOU', 'MSA', 'SOW', 'WO', 'NDA', 'BPA'),
      ...term('Supply chain attack', 'Internal audit', 'External audit', 'Penetration testing'),
      ...acr('MSSP')],
    focus: 13,
  },
  {
    slug: 'compliance', minutes: 46, icon: 'gavel',
    objectives: ['5.4'],
    cia: { goals: ['C', 'I'], how: 'Privacy law gives people control over their own data (confidentiality), and compliance reporting proves the rules are really followed.' },
    title: 'Summarize elements of effective security compliance',
    summary: 'Compliance reporting and the consequences of failing, monitoring with due diligence, due care and attestation, and privacy: laws at each level, data subjects, controllers and processors, and the right to be forgotten.',
    related: [...term('Compliance', 'Due diligence', 'Due care', 'Attestation', 'Privacy', 'Data subject', 'Data controller', 'Data processor', 'Right to be forgotten'), ...acr('GDPR'),
      ...term('Data owner', 'Data retention', 'Internal audit', 'External audit'), ...acr('SCAP'),
      ...acr('CCPA', 'SOX', 'DPO')],
    focus: 10,
  },
  {
    slug: 'audits-assessments', minutes: 34, icon: 'fact_check',
    objectives: ['5.5'],
    cia: { goals: ['C', 'I', 'A'], how: 'Audits and penetration tests check that the controls protecting all three goals really work, before an attacker checks for you.' },
    title: 'Explain types and purposes of audits and assessments',
    summary: 'Attestation, internal audits and self-assessments, external regulatory audits, examinations and independent third-party audits, red, blue and purple teams, known, partially known and unknown environment tests, and passive and active reconnaissance.',
    related: [...term('Attestation', 'Internal audit', 'External audit', 'Self-assessment', 'Penetration testing', 'Red team', 'Blue team', 'Purple team', 'Known environment', 'Partially known environment', 'Unknown environment', 'Passive reconnaissance', 'Active reconnaissance'),
      ...term('Rules of engagement', 'Compliance')],
    focus: 13,
  },
  {
    slug: 'awareness-program', minutes: 40, icon: 'school',
    objectives: ['5.6'],
    cia: { goals: ['C', 'I', 'A'], how: 'Staff who spot and report attacks protect every goal: they stop the phish that steals data, the USB stick that plants malware and the stranger who walks out with a laptop.' },
    title: 'Given a scenario, implement security awareness practices',
    summary: 'Phishing campaigns and handling reported messages, recognizing risky, unexpected and unintentional behavior, the training topics from policies to remote work, and developing, running and measuring the program.',
    related: [...term('Security awareness training', 'Phishing simulation', 'Insider threat', 'Situational awareness', 'Operational security'), ...acr('AUP'),
      ...term('Phishing', 'Social engineering', 'Password manager', 'Password policy', 'Security policy', 'Pretexting')],
    focus: 6,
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
    slug: 'start', number: 1, minutes: 24, optionalMinutes: 2, icon: 'flag',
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
    slug: 'layers', number: 3, minutes: 34, icon: 'layers',
    objectives: ['3.2'],
    title: 'The layers: everything in one picture',
    summary: 'The seven-layer model in plain English: what each layer does, which devices and attacks live where, and how data gets wrapped on the way down.',
    related: [...term('Network port', 'Three-way handshake'), ...acr('OSI', 'TCP', 'UDP'), ...term('Defense in depth', 'Encapsulation'), ...acr('IP', 'ARP', 'WAF', 'NGFW'), ...term('Firewall', 'Packet filtering', 'Stateful inspection')],
    focus: 5,
  },
  {
    slug: 'ports-to-know', number: 4, minutes: 28, icon: 'format_list_numbered',
    objectives: ['4.5'],
    title: 'The ports and protocols to know',
    summary: 'Common ports grouped by job, the secure replacement for each insecure protocol, a few memory hooks, and where to practice.',
    related: [...acr('HTTP', 'HTTPS', 'SSH', 'FTP', 'SFTP', 'FTPS', 'SMTP', 'IMAP', 'POP', 'LDAPS', 'SNMP', 'NTP', 'RDP', 'TLS'), ...term('Hardening')],
    focus: 14,
  },
  {
    slug: 'devices', number: 5, minutes: 35, icon: 'router',
    objectives: ['3.2', '4.1'],
    title: 'Hubs, switches and routers',
    summary: 'What each device looks at to forward traffic, how a switch learns, why MAC addresses change at every hop but IP addresses do not, and how to harden switches and routers.',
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
    slug: 'helpers', number: 7, minutes: 60, icon: 'dns',
    objectives: ['3.2', '2.4', '2.5'],
    title: 'The helpers: DHCP, DNS, ARP, ICMP and NAT',
    summary: 'The quiet protocols every connection depends on: how each works step by step, how each is attacked, and how each is defended.',
    related: [...acr('DHCP', 'DNS', 'DNSSEC', 'ARP', 'ICMP', 'NAT', 'PAT', 'DNAT', 'NTP'), ...term('DNS poisoning', 'Zone transfer', 'ARP poisoning', 'Pharming', 'Spoofing', 'Amplification attack', 'DNS filtering'), ...acr('TSIG')],
    focus: 17,
  },
  {
    slug: 'security-devices', number: 8, minutes: 76, icon: 'security',
    objectives: ['4.5', '3.2', '2.5', '4.1', '2.4'],
    title: 'Firewalls, zones, VPNs and Wi-Fi',
    summary: 'How firewall rules are read, where firewalls and the screened subnet sit, what proxies and load balancers do, and the basics of VPNs and Wi-Fi security, with hardening for each.',
    related: [...term('Firewall', 'Screened subnet', 'Proxy server', 'Load balancing', 'Implicit deny', 'Packet filtering', 'Stateful inspection'), ...acr('NGFW', 'WAF', 'UTM', 'SWG', 'DMZ', 'VPN', 'IPSec', 'WPA2', 'WPA3'), ...term('Evil twin', 'Rogue access point', 'Web filter', 'Jump server')],
    focus: 20,
  },
  {
    slug: 'web-request', number: 9, minutes: 21, icon: 'language',
    objectives: ['3.2', '2.4'],
    title: 'One web request, start to finish',
    summary: 'Follow a single page load from your laptop to a web server and back, with the address and port fields at every hop, then see where each attack and defense fits.',
    related: [...acr('DNS', 'ARP', 'NAT', 'TCP', 'TLS', 'HTTPS', 'DHCP'), ...term('Default gateway', 'Man-in-the-middle attack', 'Session hijacking', 'SSL stripping', 'DNS poisoning', 'ARP poisoning')],
    // A capstone that revisits earlier lessons, so it never outranks the lesson a card is really about.
    focus: 0,
  },
  {
    slug: 'hardening', number: 10, minutes: 38, optionalMinutes: 3, icon: 'shield',
    objectives: ['2.5', '4.1'],
    title: 'Hardening: how to secure network devices',
    summary: 'What hardening means, a checklist that works for any device, quick lists for each kind of device, and a hands-on exercise: spot the weaknesses in a router configuration.',
    related: [...term('Hardening', 'Attack surface', 'Secure baseline', 'Baseline configuration', 'Default credentials', 'Patch management', 'Least privilege', 'Misconfiguration', 'Change management', 'Port security', 'Application allow list'), ...acr('CIS', 'STIG', 'SNMP', 'SSH')],
    focus: 11,
  },
  {
    slug: 'build-network', number: 11, minutes: 36, icon: 'hub',
    objectives: ['3.2', '4.5', '3.1'],
    title: 'Lab: build a network',
    summary: 'Build six networks from their requirements, from a web shop to a water plant: place firewalls, IPS and IDS, set VLANs and port security, write the rules, then run attacks through them.',
    related: [...term('Security zone', 'Screened subnet', 'Implicit deny', 'Port security', 'Port mirroring', 'Jump server', 'Defense in depth', 'Least privilege'),
      ...acr('IDS', 'IPS', 'WAF', 'NGFW', 'VPN', 'DHCP', 'VLAN', 'SIEM', 'ICS', 'SCADA', 'OT')],
    // A capstone that revisits earlier lessons, so it never outranks the lesson a card is really about.
    focus: 0,
  },
  {
    slug: 'captures', number: 12, minutes: 38, icon: 'troubleshoot',
    objectives: ['4.9', '2.4'],
    title: 'Lab: read a packet capture',
    summary: 'Open five captures packet by packet: a laptop joining, cleartext logins, a port scan, ARP poisoning and a firewall drop. Filter them in both filter languages and explain every field.',
    related: [...acr('PCAP', 'TCP', 'UDP', 'ARP', 'DHCP', 'DNS', 'TLS', 'ICMP'), ...term('MAC address'), ...acr('FTP', 'SSH'),
      ...term('Three-way handshake', 'Port mirroring', 'Network tap', 'ARP poisoning', 'Plaintext and ciphertext', 'Secure protocol selection')],
    // Another capstone: it revisits cards that belong to earlier lessons.
    focus: 0,
  },
]), ...inTrack('modules', numbered(MODULES))];

export function trackLessons(track: TrackId): LessonMeta[] {
  return LESSON_META.filter(l => l.track === track);
}

/** "Lesson 3" or "Module 2". */
export const lessonLabel = (l: LessonMeta) => `${TRACKS[l.track].unit} ${l.number}`;

/** The line a flashcard shows above the title of a lesson that explains it. */
export const lessonHint = (l: LessonMeta) =>
  l.track === 'networking' ? `New to this? Start with lesson ${l.number}` : `New to this? Read module ${l.number}`;

export function lessonBySlug(slug: string | null | undefined): LessonMeta | undefined {
  return LESSON_META.find(l => l.slug === slug);
}


/**
 * Lessons that cover a flashcard, so a card can say "New to this? Start with lesson N".
 * The lesson a card is mainly about comes first, then the others in list order (networking, then modules).
 */
export function lessonsForCard(kind: CardRef['kind'], name: string): LessonMeta[] {
  return LESSON_META
    .map(lesson => ({ lesson, index: lesson.related.findIndex(r => r.kind === kind && r.name === name) }))
    .filter(hit => hit.index >= 0)
    .sort((a, b) => Number(b.index < b.lesson.focus) - Number(a.index < a.lesson.focus) || LESSON_META.indexOf(a.lesson) - LESSON_META.indexOf(b.lesson))
    .map(hit => hit.lesson);
}
