/**
 * The Reference page's tables. The page shows them, and the Reference deck in Review mode is built from them
 * (see reference-cards.ts), so a fix here reaches both.
 */

/** How safe a row is. Every table rates its rows the same way. */
export type Status = 'secure' | 'insecure' | 'deprecated' | 'neutral';

/** What each rating is called wherever it is shown: the Reference tables, the Ports trainer and the Review cards. */
export const STATUS_LABEL: Record<Status, string> = {
  secure: 'Secure', neutral: 'Depends on setup', deprecated: 'Deprecated', insecure: 'Weak or insecure',
};

export interface PortEntry {
  port: string;
  protocol: string;
  service: string;
  transport: string;
  status: Status;
  notes: string;
  /** The job it does, in a few words: "Server-to-server mail delivery". */
  role: string;
  /** Who uses it and when, and how it differs from the ports beside it. */
  use: string;
  /**
   * One of the ports the exam leans on most. CompTIA publishes no list, so this is a judgment: the ports nearly every
   * Security+ course drills. The Ports trainer teaches these first; the rest still get taught, later.
   */
  core?: boolean;
}

export interface CipherEntry {
  name: string;
  type: string;
  keySize: string;
  status: Status;
  use: string;
  notes: string;
}

export interface HashEntry {
  name: string;
  outputBits: string;
  status: Status;
  use: string;
  notes: string;
}

export interface AuthEntry {
  name: string;
  port: string;
  type: string;
  status: Status;
  notes: string;
}

export interface RefEntry {
  name: string;
  category?: string;
  summary: string;
  detail: string;
  status: Status;
}

export interface FormulaEntry {
  name: string;
  formula: string;
  variables: string;
  example: string;
}

export interface MetricEntry {
  abbr: string;
  name: string;
  definition: string;
  example: string;
}

export interface RaidEntry {
  level: string;
  minDisks: string;
  faultTolerance: string;
  performance: string;
  notes: string;
}

export interface ProcessStepEntry {
  order: number;
  phase: string;
  description: string;
  keyActivities: string;
}

export interface SiteEntry {
  type: string;
  recoveryTime: string;
  cost: string;
  description: string;
}

export interface ThreatActorEntry {
  name: string;
  sophistication: string;
  resources: string;
  motivation: string;
  notes: string;
}

/** The groups the Attacks table is split into, in the order they are shown. */
export const ATTACK_CATEGORIES = [
  'Malware', 'Social engineering', 'Network', 'Wireless and Bluetooth', 'Application and web',
  'Passwords and credentials', 'Cryptographic', 'Physical', 'Systems, cloud and supply chain',
] as const;
export type AttackCategory = typeof ATTACK_CATEGORIES[number];

export interface AttackEntry {
  name: string;
  category: AttackCategory;
  /** What the attacker does and what it gets them. */
  does: string;
  /** The controls that stop it or blunt it, strongest first. */
  harden: string;
  /** The ports or protocols it uses, where it uses specific ones, each with how. Left out when no one port is involved. */
  via?: AttackVia[];
}

/** One port or protocol an attack uses: "TCP 445 (SMB)", or a protocol with no port such as "ARP (no port)". */
export interface AttackVia {
  on: string;
  how: string;
}

export const PORTS: PortEntry[] = [
  { port: '20', core: true, protocol: 'FTP-DATA', service: 'FTP Data Transfer', transport: 'TCP', status: 'insecure', notes: 'Transmits file data in cleartext',
    role: 'Carrying the file itself (FTP)',
    use: 'FTP splits its work over two connections. After you log in and ask for a file on the command connection, the file\'s contents travel over this second connection, which in active mode comes from the server\'s port 20. Nothing is encrypted.' },
  { port: '21', core: true, protocol: 'FTP', service: 'File Transfer Protocol', transport: 'TCP', status: 'insecure', notes: 'Control channel, cleartext credentials',
    role: 'Logging in and giving FTP commands',
    use: 'The control channel of FTP: the username, the password and commands such as "list this folder" or "send me this file" go here in cleartext. The files themselves travel over a separate data connection.' },
  { port: '22', core: true, protocol: 'SSH / SFTP / SCP', service: 'Secure Shell + secure file transfer', transport: 'TCP', status: 'secure', notes: 'Encrypted — replace Telnet/FTP with this',
    role: 'Encrypted command line and file copy',
    use: 'An administrator types commands on a remote Linux server or switch as if sitting in front of it, with everything encrypted. SFTP and SCP copy files through the same connection, which is why secure file transfer is also port 22.' },
  { port: '23', core: true, protocol: 'Telnet', service: 'Remote Terminal', transport: 'TCP', status: 'insecure', notes: 'Cleartext — replaced by SSH',
    role: 'Unencrypted command line',
    use: 'The same job as SSH, typing commands on a remote device, but every keystroke including the password crosses the network readable. It survives on old switches and embedded devices. The fix is to turn it off and use SSH.' },
  { port: '25', core: true, protocol: 'SMTP', service: 'Mail Transfer Agent → MTA', transport: 'TCP', status: 'neutral', notes: 'Use with STARTTLS for encryption',
    role: 'Server-to-server mail delivery',
    use: 'One mail server hands a message to another mail server, such as your company\'s server passing your email on to the recipient\'s provider. Mail apps should not send on 25: they hand mail to their own provider with SMTP Submission (or SMTPS).' },
  { port: '49', core: true, protocol: 'TACACS+', service: 'Terminal Access Controller Auth', transport: 'TCP', status: 'secure', notes: 'Encrypts entire packet; used for network device auth',
    role: 'Administrator logins on network devices',
    use: 'When an administrator logs in to a router or switch, the device asks a central TACACS+ server whether the login is good and which commands that person may run, and the server records each one. It encrypts the whole packet. RADIUS does the similar job for users joining the network.' },
  { port: '53', core: true, protocol: 'DNS', service: 'Domain Name System', transport: 'TCP/UDP', status: 'neutral', notes: 'UDP for queries; TCP for zone transfers. Use DNSSEC',
    role: 'Turning names into IP addresses',
    use: 'Before a browser can open shop.example it asks a DNS server for the address. DNS servers also copy whole zones from one another, in zone transfers.' },
  { port: '67/68', core: true, protocol: 'DHCP', service: 'Dynamic Host Configuration', transport: 'UDP', status: 'neutral', notes: 'Server:67, Client:68. DHCP snooping prevents rogue servers',
    role: 'Handing out IP addresses automatically',
    use: 'A laptop that joins the network has no address yet, so it asks for one, and the DHCP server leases it an IP address, subnet mask, default gateway and DNS server. The server listens on 67 and the client on 68.' },
  { port: '69', core: true, protocol: 'TFTP', service: 'Trivial File Transfer', transport: 'UDP', status: 'insecure', notes: 'No auth, no encryption — only for internal booting',
    role: 'Bare-bones file fetch with no login',
    use: 'A device that is still starting up pulls the one file it needs: an IP phone fetching its configuration, a PC booting from the network, a switch loading firmware. There is no username, password or encryption, so it belongs only on a trusted internal network.' },
  { port: '80', core: true, protocol: 'HTTP', service: 'HyperText Transfer Protocol', transport: 'TCP', status: 'insecure', notes: 'Cleartext web traffic — use HTTPS instead',
    role: 'Unencrypted web pages',
    use: 'A browser asks a web server for a page, and both the request and the page travel readable by anyone on the path. Today it is mostly kept open only to redirect visitors to HTTPS.' },
  { port: '88', core: true, protocol: 'Kerberos', service: 'Authentication (ticket-based)', transport: 'TCP/UDP', status: 'secure', notes: 'Default AD/Windows auth; uses tickets & KDC',
    role: 'Domain sign-in with tickets',
    use: 'When you sign in to a domain PC, it proves who you are to the domain controller once and gets a ticket. It then shows tickets to file servers and apps instead of sending your password again, which is how single sign-on works inside Active Directory.' },
  { port: '110', core: true, protocol: 'POP3', service: 'Post Office Protocol v3', transport: 'TCP', status: 'insecure', notes: 'Downloads & deletes mail; cleartext. Use POP3S',
    role: 'Download mail to one device, then delete it from the server',
    use: 'The mail app connects, pulls new messages down onto that device and by default removes them from the server. Read your mail this way on a phone and your laptop never sees those messages. Unencrypted: POP3S is the same job inside TLS.' },
  { port: '119', protocol: 'NNTP', service: 'Network News Transfer', transport: 'TCP', status: 'neutral', notes: 'Usenet newsgroups',
    role: 'Reading and posting newsgroup articles',
    use: 'A newsreader app connects to a Usenet server to fetch and post articles in discussion groups. Rare today, and on the exam mostly a port to recognize.' },
  { port: '123', core: true, protocol: 'NTP', service: 'Network Time Protocol', transport: 'UDP', status: 'neutral', notes: 'Critical — Kerberos fails if clocks drift >5 min',
    role: 'Keeping clocks in sync',
    use: 'Every server and PC regularly asks a time server for the time. Security depends on it: Kerberos rejects tickets when clocks differ by more than five minutes, certificates have validity dates, and logs from different machines only line up if their clocks agree.' },
  { port: '135', protocol: 'RPC/MSRPC', service: 'Windows Remote Procedure Call', transport: 'TCP', status: 'neutral', notes: 'Used by many Windows services; frequent attack surface',
    role: 'Finding Windows services on another machine',
    use: 'A Windows program that wants to call a service on another computer first asks the endpoint mapper on 135 which port that service is listening on, then connects there. Remote management, WMI and DCOM rely on it, so it must never face the internet.' },
  { port: '137-139', protocol: 'NetBIOS', service: 'Name/Session/Datagram', transport: 'TCP/UDP', status: 'deprecated', notes: 'Legacy Windows networking; disable if not needed',
    role: 'Old Windows naming and file sharing',
    use: 'Before DNS and modern SMB took over, Windows PCs found each other by NetBIOS name (137), sent broadcast messages (138) and opened file-sharing sessions (139). Only very old systems still need it, and attackers use it to list shares and spoof names.' },
  { port: '143', core: true, protocol: 'IMAP', service: 'Internet Message Access Protocol', transport: 'TCP', status: 'insecure', notes: 'Reads mail on server; cleartext. Use IMAPS',
    role: 'Mail that stays on the server and syncs everywhere',
    use: 'The server keeps the master copy of the mailbox. Read, delete or file a message on your phone and your laptop shows the same change, because every device is looking at the same mailbox on the server. Unencrypted: IMAPS is the same job inside TLS.' },
  { port: '161/162', core: true, protocol: 'SNMP', service: 'Simple Network Management', transport: 'UDP', status: 'neutral', notes: 'v1/v2c use community strings (weak); use SNMPv3',
    role: 'Monitoring network devices',
    use: 'A monitoring server polls switches, routers and printers on 161 ("how much traffic on this port?"), and the devices send alerts of their own, called traps, to the monitor on 162 ("my fan failed"). Versions 1 and 2c send a community string in cleartext; version 3 adds authentication and encryption.' },
  { port: '179', protocol: 'BGP', service: 'Border Gateway Protocol', transport: 'TCP', status: 'neutral', notes: 'Inter-AS routing; route hijacking is a major risk',
    role: 'Exchanging routes between networks on the internet',
    use: 'The routers of two different organizations, such as a company and its internet provider, tell each other which networks they can reach. It is how the internet\'s routing table is built, and a false announcement can pull traffic the wrong way (route hijacking).' },
  { port: '389', core: true, protocol: 'LDAP', service: 'Lightweight Directory Access', transport: 'TCP', status: 'insecure', notes: 'Cleartext directory queries. Use LDAPS',
    role: 'Looking things up in the directory',
    use: 'An application asks the company directory, such as Active Directory, questions like "does this user exist, which groups are they in, is this password right?" A VPN gateway or web app that checks logins against the directory uses it. Unencrypted: LDAPS is the same job inside TLS.' },
  { port: '443', core: true, protocol: 'HTTPS', service: 'HTTP over TLS', transport: 'TCP', status: 'secure', notes: 'TLS 1.2+ required; TLS 1.3 preferred',
    role: 'Encrypted web pages',
    use: 'The same web traffic as plain HTTP but inside TLS: the browser checks the site\'s certificate, then everything is encrypted. Every site with a login uses it, and so do most APIs and cloud services.' },
  { port: '445', core: true, protocol: 'SMB', service: 'Server Message Block', transport: 'TCP', status: 'neutral', notes: 'Windows file sharing; SMBv1 is critical vuln (EternalBlue)',
    role: 'Windows shared folders and printers',
    use: 'Opening a shared folder, a mapped network drive or a shared printer on a Windows network. It is also the port worms and ransomware spread through (EternalBlue attacked SMBv1), so it must never be reachable from the internet.' },
  { port: '465', protocol: 'SMTPS', service: 'SMTP over TLS (implicit)', transport: 'TCP', status: 'secure', notes: 'TLS from the start; legacy but still used',
    role: 'Mail app sending, encrypted from the first byte',
    use: 'The same job as SMTP Submission: a mail app handing an outgoing message to its own provider\'s server. The difference is how encryption starts. 465 opens with TLS immediately (implicit TLS), while Submission connects in cleartext and then upgrades with STARTTLS.' },
  { port: '500', core: true, protocol: 'IKE', service: 'Internet Key Exchange (IPsec)', transport: 'UDP', status: 'secure', notes: 'Phase 1 & 2 of IPsec tunnel setup',
    role: 'Negotiating an IPsec VPN',
    use: 'Before two VPN gateways can encrypt anything they must prove who they are and agree on keys. That negotiation is IKE on port 500. The protected data then travels as ESP (IP protocol 50), or wrapped by NAT traversal when there is NAT in the way.' },
  { port: '514', core: true, protocol: 'Syslog', service: 'System Logging', transport: 'UDP', status: 'insecure', notes: 'No auth, cleartext. Use syslog over TLS',
    role: 'Sending logs to a central collector',
    use: 'Firewalls, switches and Linux servers forward their log messages to a log server or SIEM, so they can be searched and kept in one place. The traditional form on 514 is unencrypted and unauthenticated.' },
  { port: '587', core: true, protocol: 'SMTP Submission', service: 'Mail Client → Server', transport: 'TCP', status: 'secure', notes: 'STARTTLS required; replaces server-to-server SMTP for submission',
    role: 'Mail app sending to its own provider',
    use: 'You press Send in a mail app. The app logs in to your provider\'s mail server and hands the message over on 587, upgrading to encryption with STARTTLS. That server then delivers it to the recipient\'s server over SMTP.' },
  { port: '636', core: true, protocol: 'LDAPS', service: 'LDAP over TLS', transport: 'TCP', status: 'secure', notes: 'Encrypted directory queries',
    role: 'Directory lookups, encrypted',
    use: 'The same directory questions as plain LDAP (users, groups, password checks) but inside TLS, so credentials and directory data cannot be read off the network. An app that authenticates users against the directory should use this one.' },
  { port: '853', protocol: 'DoT', service: 'DNS over TLS', transport: 'TCP', status: 'secure', notes: 'Encrypts DNS lookups so they cannot be read or changed in transit',
    role: 'Private DNS lookups',
    use: 'The same name lookups as plain DNS but inside TLS, so nobody on the network (a hotel Wi-Fi, an internet provider) can see which sites you look up or forge the answers. Because it has its own port, a firewall can spot and block it, unlike DNS over HTTPS, which blends into ordinary HTTPS traffic.' },
  { port: '989/990', protocol: 'FTPS', service: 'FTP over TLS', transport: 'TCP', status: 'secure', notes: 'Implicit TLS: control 990, data 989. Explicit FTPS starts on FTP\'s usual command port and upgrades with AUTH TLS. Not SFTP',
    role: 'FTP wrapped in TLS',
    use: 'Classic FTP with both of its connections encrypted: commands on 990 and file data on 989. It is used when a partner\'s system only speaks FTP but the transfer must be encrypted. It is not SFTP, a different protocol that runs inside SSH.' },
  { port: '993', core: true, protocol: 'IMAPS', service: 'IMAP over TLS', transport: 'TCP', status: 'secure', notes: 'Encrypted mail reading; replaces IMAP',
    role: 'Synced server-side mail, encrypted',
    use: 'What a phone or laptop mail app normally uses to read mail today. The mailbox stays on the server and every device sees the same folders and read marks (IMAP), with the whole session inside TLS.' },
  { port: '995', core: true, protocol: 'POP3S', service: 'POP3 over TLS', transport: 'TCP', status: 'secure', notes: 'Encrypted mail download; replaces POP3',
    role: 'Download-and-delete mail, encrypted',
    use: 'The POP3 job (pull the mail down onto one device and remove it from the server) with the session inside TLS, so the password and the messages cannot be read off the network.' },
  { port: '1194', protocol: 'OpenVPN', service: 'OpenVPN', transport: 'UDP/TCP', status: 'secure', notes: 'TLS-based VPN; UDP preferred for performance',
    role: 'Remote-access VPN built on TLS',
    use: 'A remote worker\'s laptop runs the client and builds an encrypted tunnel to the company\'s VPN server, so it can reach internal systems as if it were in the office.' },
  { port: '1433', protocol: 'MSSQL', service: 'Microsoft SQL Server', transport: 'TCP', status: 'neutral', notes: 'Restrict access; default target in DB attacks',
    role: 'Queries to a Microsoft SQL Server database',
    use: 'A web or application server sends its SQL queries to the database server on this port. Only the servers that need the database should be able to reach it: a database port open to the internet is a classic audit finding.' },
  { port: '1521', protocol: 'Oracle DB', service: 'Oracle Database', transport: 'TCP', status: 'neutral', notes: 'Restrict network access',
    role: 'Queries to an Oracle database',
    use: 'Applications connect to the Oracle listener on this port to run their queries. The rule is the same as for every database port: reachable only from the application servers that need it.' },
  { port: '1701', protocol: 'L2TP', service: 'Layer 2 Tunneling Protocol', transport: 'UDP', status: 'neutral', notes: 'No encryption alone; pair with IPsec',
    role: 'A tunnel with no encryption of its own',
    use: 'L2TP builds the tunnel that carries a remote user\'s traffic to the VPN server, but it does not encrypt anything. That is why it is always paired with IPsec: L2TP makes the tunnel and IPsec protects it.' },
  { port: '1723', protocol: 'PPTP', service: 'Point-to-Point Tunneling', transport: 'TCP', status: 'deprecated', notes: 'Broken MS-CHAPv2; do not use',
    role: 'An obsolete VPN',
    use: 'An early remote-access VPN built into old versions of Windows. Its MS-CHAPv2 sign-in can be cracked, so the answer is always to replace it with IPsec, OpenVPN or WireGuard. Finding 1723 open is an audit finding.' },
  { port: '1812/1813', core: true, protocol: 'RADIUS', service: 'Remote Auth Dial-In User Service', transport: 'UDP', status: 'secure', notes: '1812=auth, 1813=accounting; used for 802.1X / Wi-Fi',
    role: 'Checking network logins centrally',
    use: 'When someone joins the corporate Wi-Fi with 802.1X or connects to the VPN, the access point or gateway passes the login to a RADIUS server, which answers yes or no on 1812 and records the session on 1813 (accounting). It encrypts only the password, where TACACS+ encrypts the whole packet.' },
  { port: '1883/8883', protocol: 'MQTT', service: 'IoT Messaging (plain/TLS)', transport: 'TCP', status: 'neutral', notes: '8883 is TLS; common in IoT environments',
    role: 'IoT devices publishing their readings',
    use: 'Small sensors publish messages such as a temperature reading to a central broker, and applications subscribe to the topics they care about. It is light enough for tiny devices. 1883 is unencrypted and 8883 is the same thing inside TLS.' },
  { port: '3306', protocol: 'MySQL / MariaDB', service: 'MySQL Database', transport: 'TCP', status: 'neutral', notes: 'Restrict access; common in web-app attacks',
    role: 'Queries to a MySQL or MariaDB database',
    use: 'A website\'s code connects to its database on this port, the usual database behind open-source web applications. It should accept connections only from the web server, never from the internet.' },
  { port: '3389', core: true, protocol: 'RDP', service: 'Remote Desktop Protocol', transport: 'TCP', status: 'neutral', notes: 'High-value attack target; enable NLA, limit exposure',
    role: 'A full Windows desktop, remotely',
    use: 'An administrator or remote worker sees and controls a Windows machine\'s whole graphical desktop: screen, keyboard and mouse. Exposed to the internet it is a favorite way in for password guessing and ransomware, so it belongs behind a VPN with Network Level Authentication on.' },
  { port: '4500', protocol: 'NAT-T', service: 'IPsec NAT Traversal', transport: 'UDP', status: 'secure', notes: 'Used when IPsec passes through NAT',
    role: 'Getting IPsec through a NAT router',
    use: 'ESP packets have no port numbers, so a home or hotel router doing NAT cannot keep track of them. NAT traversal wraps them in an extra header on port 4500 so they get through. A remote worker\'s IPsec VPN usually starts with IKE and moves to 4500.' },
  { port: '5004', protocol: 'SRTP', service: 'Secure Real-time Transport Protocol (VoIP audio and video)', transport: 'UDP', status: 'secure', notes: 'Encrypted call media; plain RTP can be recorded',
    role: 'The encrypted audio and video of calls',
    use: 'Once SIP has set up a call, the phones send the sound (and video) itself as a stream of RTP packets. SRTP is RTP with encryption and tamper checks added, so nobody on the path can listen in or replay the call. 5004 is the default; phone systems often use a whole range of ports instead, such as 16384 to 32767, set in their configuration.' },
  { port: '5060/5061', protocol: 'SIP', service: 'Session Initiation Protocol (VoIP)', transport: 'UDP/TCP', status: 'neutral', notes: '5061 is TLS; VoIP signaling',
    role: 'Setting up voice calls',
    use: 'A desk phone or softphone registers with the phone system, then sets up, rings and ends calls. SIP is only the signaling: the audio itself travels separately as RTP, or SRTP when it is encrypted. 5060 is unencrypted and 5061 is SIP inside TLS.' },
  { port: '5432', protocol: 'PostgreSQL', service: 'PostgreSQL Database', transport: 'TCP', status: 'neutral', notes: 'Restrict access; never expose to the internet',
    role: 'Queries to a PostgreSQL database',
    use: 'An application sends its queries to a PostgreSQL server, the open-source database often just called Postgres, on this port. It is also the database cloud providers most often offer ready-made. Like every database port, only the app servers that need it should reach it.' },
  { port: '5900', protocol: 'VNC', service: 'Virtual Network Computing', transport: 'TCP', status: 'insecure', notes: 'Often cleartext; use only over VPN or SSH tunnel',
    role: 'Screen sharing on any operating system',
    use: 'Seeing and controlling another computer\'s screen, whatever system it runs. Help desks and lab machines use it. Many versions have weak encryption or none, so it should only run through a VPN or an SSH tunnel.' },
  { port: '6514', protocol: 'Syslog-TLS', service: 'Encrypted Syslog', transport: 'TCP', status: 'secure', notes: 'RFC 5425; secure log forwarding',
    role: 'Sending logs, encrypted',
    use: 'The same log forwarding as plain syslog but inside TLS: the logs cannot be read or changed on the way, and the collector proves its identity. It is the choice whenever logs cross a network you do not trust.' },
  { port: '8080', protocol: 'HTTP-Alt', service: 'Alternate HTTP / Proxy', transport: 'TCP', status: 'insecure', notes: 'Common for web proxies; still cleartext',
    role: 'Web proxies and test web servers',
    use: 'An alternative to plain HTTP\'s usual port. It is where a web proxy usually listens for browsers\' requests, and where application servers and developers\' test sites often run. It is still plain HTTP: nothing is encrypted.' },
  { port: '8443', protocol: 'HTTPS-Alt', service: 'Alternate HTTPS', transport: 'TCP', status: 'secure', notes: 'TLS on non-standard port; used by management interfaces',
    role: 'Admin web consoles over HTTPS',
    use: 'An alternative to HTTPS\'s usual port, common for the management pages of appliances and application servers. It gives the same TLS protection through a different door.' },
  { port: '51820', protocol: 'WireGuard', service: 'WireGuard VPN', transport: 'UDP', status: 'secure', notes: 'Modern VPN; minimal attack surface, fast',
    role: 'A modern, lightweight VPN',
    use: 'A newer VPN with a very small codebase and a fixed set of modern ciphers, which makes it fast, simple to configure and easy to audit. It is used for both remote access and site-to-site tunnels.' },
  // Extras: not on most Security+ port lists, but the factory and camera scenarios need them. Last, so they are met last.
  { port: '502', protocol: 'Modbus', service: 'Modbus (industrial controllers)', transport: 'TCP', status: 'insecure', notes: 'No login and no encryption; only named hosts in the OT network may reach it',
    role: 'Reading and setting values on industrial controllers',
    use: 'SCADA servers, operator panels (HMIs) and engineering workstations use Modbus to read a PLC\'s measurements, such as a pump\'s pressure, and to change its setpoints. It has no logins and no encryption, so any device that can reach the port can send commands. That is why industrial networks are isolated and only named hosts may reach it.' },
  { port: '554', protocol: 'RTSP', service: 'Real Time Streaming Protocol (camera video)', transport: 'TCP', status: 'insecure', notes: 'Unencrypted, and cameras often keep default passwords; isolate them',
    role: 'Pulling live video from IP cameras',
    use: 'A video recorder (NVR) or viewing app connects to each IP camera and asks for its live stream, then plays, pauses or stops it, like a remote control. Plain RTSP is unencrypted and many cameras ship with default passwords, so cameras belong on their own network that only the recorder can reach.' },
];

export const CIPHERS: CipherEntry[] = [
  // Symmetric
  { name: 'AES-128', type: 'Symmetric block', keySize: '128-bit', status: 'secure', use: 'Encryption at rest/transit', notes: 'NIST standard; used in WPA2, TLS, disk encryption' },
  { name: 'AES-256', type: 'Symmetric block', keySize: '256-bit', status: 'secure', use: 'High-assurance encryption', notes: 'Government/classified standard; Suite B approved' },
  { name: '3DES (TDEA)', type: 'Symmetric block', keySize: '112-bit effective', status: 'deprecated', use: 'Legacy systems', notes: 'Officially deprecated 2023; Sweet32 attack' },
  { name: 'DES', type: 'Symmetric block', keySize: '56-bit', status: 'insecure', use: 'None — historical', notes: 'Broken by brute force; never use' },
  { name: 'Blowfish', type: 'Symmetric block', keySize: '32–448-bit', status: 'neutral', use: 'bcrypt-based password hashing', notes: 'Secure but limited block size (64-bit); no new uses' },
  { name: 'RC4', type: 'Symmetric stream', keySize: '40–2048-bit', status: 'insecure', use: 'None — removed from TLS', notes: 'Statistical biases; prohibited in TLS by RFC 7465' },
  { name: 'ChaCha20', type: 'Symmetric stream', keySize: '256-bit', status: 'secure', use: 'TLS 1.3, mobile/embedded', notes: 'Fast in software; used with Poly1305 MAC (AEAD)' },
  // Asymmetric
  { name: 'RSA-2048', type: 'Asymmetric', keySize: '2048-bit min', status: 'secure', use: 'Key exchange, signatures, TLS', notes: 'Minimum 2048-bit; 3072+ for >2030 security' },
  { name: 'RSA-1024', type: 'Asymmetric', keySize: '1024-bit', status: 'insecure', use: 'None — broken', notes: 'Factorable with modern hardware' },
  { name: 'ECC / ECDSA', type: 'Asymmetric', keySize: '256–521-bit', status: 'secure', use: 'TLS certs, code signing, IoT', notes: '256-bit ECC ≈ 3072-bit RSA security; faster' },
  { name: 'ECDH / ECDHE', type: 'Asymmetric (KE)', keySize: '256–521-bit', status: 'secure', use: 'TLS key exchange', notes: 'ECDHE provides Perfect Forward Secrecy (PFS)' },
  { name: 'DH / DHE', type: 'Asymmetric (KE)', keySize: '2048-bit min', status: 'neutral', use: 'Key exchange without PFS (DH) or with (DHE)', notes: 'Static DH has no PFS; prefer ECDHE' },
  { name: 'DSA', type: 'Asymmetric (sig)', keySize: '1024–3072-bit', status: 'deprecated', use: 'Digital signatures', notes: 'NIST deprecated 2023; use ECDSA or RSA-PSS' },
  { name: 'ElGamal', type: 'Asymmetric', keySize: '2048-bit+', status: 'neutral', use: 'PGP/GPG encryption', notes: 'Rare outside PGP; IND-CPA secure' },
];

export const HASHES: HashEntry[] = [
  { name: 'MD5', outputBits: '128-bit', status: 'insecure', use: 'File checksums (non-security)', notes: 'Collision attacks trivially possible; never for auth or signatures' },
  { name: 'SHA-1', outputBits: '160-bit', status: 'deprecated', use: 'Legacy — avoid', notes: 'Shattered attack (2017); deprecated in certs since 2017' },
  { name: 'SHA-256', outputBits: '256-bit', status: 'secure', use: 'Code signing, TLS certs, HMAC', notes: 'NIST standard; most common in practice' },
  { name: 'SHA-384', outputBits: '384-bit', status: 'secure', use: 'Higher-assurance signing', notes: 'Suite B approved for Top Secret; SHA-2 family' },
  { name: 'SHA-512', outputBits: '512-bit', status: 'secure', use: 'Password hashing helper, HMAC', notes: 'SHA-2 family; faster than SHA-256 on 64-bit CPUs' },
  { name: 'SHA-3 / Keccak', outputBits: '224/256/384/512-bit', status: 'secure', use: 'Alternative to SHA-2', notes: 'Different algorithm family; not SHA-2 dependent' },
  { name: 'HMAC', outputBits: 'Same as underlying hash', status: 'secure', use: 'Message authentication (API keys, TLS MACs)', notes: 'Keyed hash; proves integrity + authenticity' },
  { name: 'PBKDF2', outputBits: 'Variable', status: 'secure', use: 'Password hashing', notes: 'NIST recommended; use high iteration count (600k+ for SHA-256)' },
  { name: 'bcrypt', outputBits: '192-bit', status: 'secure', use: 'Password storage', notes: 'Adaptive work factor; resists GPU cracking' },
  { name: 'Argon2', outputBits: 'Variable', status: 'secure', use: 'Password hashing (modern best)', notes: 'PHC winner; memory-hard; prefer Argon2id' },
  { name: 'RIPEMD-160', outputBits: '160-bit', status: 'neutral', use: 'Bitcoin addresses', notes: 'European alternative to SHA; rarely tested' },
];

export const AUTH_PROTOCOLS: AuthEntry[] = [
  { name: 'RADIUS', port: '1812/1813 UDP', type: 'AAA', status: 'secure', notes: 'Encrypts only password field; used for 802.1X Wi-Fi & VPN' },
  { name: 'TACACS+', port: '49 TCP', type: 'AAA', status: 'secure', notes: 'Encrypts entire body; separates Auth/Authz/Acct; Cisco standard' },
  { name: 'Kerberos', port: '88 TCP/UDP', type: 'Authentication', status: 'secure', notes: 'Ticket-based SSO; KDC issues TGT; used in Active Directory' },
  { name: 'LDAP', port: '389 TCP', type: 'Directory', status: 'insecure', notes: 'Cleartext queries; use LDAPS (636) or STARTTLS' },
  { name: 'LDAPS', port: '636 TCP', type: 'Directory', status: 'secure', notes: 'LDAP over TLS; preferred for AD authentication' },
  { name: 'SAML 2.0', port: 'HTTP/HTTPS', type: 'Federation (SSO)', status: 'secure', notes: 'XML-based; used for enterprise SSO between IdP and SP' },
  { name: 'OAuth 2.0', port: 'HTTPS', type: 'Authorization', status: 'secure', notes: 'Delegates authorization; not authentication by itself' },
  { name: 'OpenID Connect', port: 'HTTPS', type: 'Auth + Authorization', status: 'secure', notes: 'Identity layer on OAuth 2.0; issues ID tokens (JWT)' },
  { name: 'PAP', port: 'PPP', type: 'Authentication', status: 'insecure', notes: 'Passwords sent in cleartext; obsolete' },
  { name: 'CHAP', port: 'PPP', type: 'Authentication', status: 'neutral', notes: 'Challenge-response; never sends password; MS-CHAPv2 is weak' },
  { name: 'EAP-TLS', port: '802.1X', type: 'Authentication', status: 'secure', notes: 'Mutual certificate auth; strongest EAP method' },
  { name: 'EAP-TTLS', port: '802.1X', type: 'Authentication', status: 'secure', notes: 'TLS tunnel, inner auth can be password-based' },
  { name: 'PEAP', port: '802.1X', type: 'Authentication', status: 'secure', notes: 'MS-developed; TLS tunnel for inner EAP (usually EAP-MSCHAPv2)' },
  { name: 'EAP-FAST', port: '802.1X', type: 'Authentication', status: 'secure', notes: 'Cisco; uses PAC instead of certs; faster than EAP-TLS' },
  { name: 'NTLM', port: 'Windows', type: 'Authentication', status: 'deprecated', notes: 'Legacy Windows auth; vulnerable to pass-the-hash; use Kerberos' },
];

export const VPN_PROTOCOLS: AuthEntry[] = [
  { name: 'IPsec (IKEv2)', port: '500/4500 UDP', type: 'VPN/Tunneling', status: 'secure', notes: 'IKEv2 + IPsec; mobile-friendly (MOBIKE); Suite B compliant' },
  { name: 'IPsec AH', port: 'IP protocol 51 (no port)', type: 'VPN', status: 'neutral', notes: 'Integrity + auth only; no encryption. Often replaced by ESP' },
  { name: 'IPsec ESP', port: 'IP protocol 50 (no port)', type: 'VPN', status: 'secure', notes: 'Encryption + integrity; AES-GCM preferred mode' },
  { name: 'SSL/TLS VPN', port: '443 TCP', type: 'VPN', status: 'secure', notes: 'Works through firewalls; clientless via browser portal' },
  { name: 'OpenVPN', port: '1194 UDP/TCP', type: 'VPN', status: 'secure', notes: 'Open-source TLS-based; very flexible; widely trusted' },
  { name: 'WireGuard', port: '51820 UDP', type: 'VPN', status: 'secure', notes: 'Modern, minimal codebase; ChaCha20-Poly1305 + Curve25519' },
  { name: 'L2TP/IPsec', port: '1701/500/4500 UDP', type: 'VPN', status: 'neutral', notes: 'L2TP tunneling + IPsec encryption; double-encapsulation overhead' },
  { name: 'PPTP', port: '1723 TCP', type: 'VPN', status: 'deprecated', notes: 'MS-CHAPv2 broken; do not use' },
  { name: 'GRE', port: 'Protocol 47', type: 'Tunneling', status: 'neutral', notes: 'No encryption; used to carry other protocols; pair with IPsec' },
];

export const WIRELESS: AuthEntry[] = [
  { name: 'WEP', port: 'N/A', type: 'Wireless Security', status: 'insecure', notes: 'RC4 + weak IVs; crackable in minutes; never use' },
  { name: 'WPA (TKIP)', port: 'N/A', type: 'Wireless Security', status: 'deprecated', notes: 'Improved IVs over WEP; TKIP deprecated; vulnerable' },
  { name: 'WPA2-Personal', port: 'N/A', type: 'Wireless Security', status: 'secure', notes: 'PSK with AES-CCMP; secure if passphrase is strong' },
  { name: 'WPA2-Enterprise', port: '802.1X', type: 'Wireless Security', status: 'secure', notes: 'RADIUS + EAP; per-user credentials; enterprise standard' },
  { name: 'WPA3-Personal', port: 'N/A', type: 'Wireless Security', status: 'secure', notes: 'SAE (Dragonfly) replaces PSK; protects against offline dict attacks' },
  { name: 'WPA3-Enterprise', port: '802.1X', type: 'Wireless Security', status: 'secure', notes: '192-bit mode for high security; GCMP-256 + SHA-384' },
  { name: 'WPS', port: 'N/A', type: 'Wireless Setup', status: 'insecure', notes: 'PIN brute-force attack (Reaver); disable on all access points' },
  { name: '802.1X / NAC', port: 'RADIUS', type: 'Network Access Control', status: 'secure', notes: 'Port-based auth; blocks unauthorized devices at switch level' },
];

export const RISK_FORMULAS: FormulaEntry[] = [
  { name: 'SLE (Single Loss Expectancy)', formula: 'SLE = AV × EF', variables: 'AV = Asset Value · EF = Exposure Factor (% of asset lost in one incident)', example: 'A $50,000 server with a 40% EF → SLE = $20,000' },
  { name: 'ALE (Annualized Loss Expectancy)', formula: 'ALE = SLE × ARO', variables: 'SLE = Single Loss Expectancy · ARO = Annualized Rate of Occurrence', example: 'SLE of $20,000 with ARO 0.5 (once every 2 years) → ALE = $10,000' },
  { name: 'ARO (Annualized Rate of Occurrence)', formula: 'Expected number of occurrences per year', variables: 'Often a decimal for rare events (0.2 = once every 5 years)', example: 'A flood expected once every 10 years → ARO = 0.1' },
  { name: 'EF (Exposure Factor)', formula: 'EF = asset value lost ÷ total asset value', variables: 'Expressed as a percentage, 0–100%', example: 'A fire destroys 60% of a warehouse\'s value → EF = 0.6' },
  { name: 'Qualitative vs Quantitative Assessment', formula: 'Ranking method, not a formula', variables: 'Qualitative: High/Medium/Low judgment ratings · Quantitative: dollar figures via SLE/ALE/ARO', example: 'Qualitative: "this vendor risk is High." Quantitative: "this risk costs $10,000/year (ALE)."' },
];

export const BCDR_METRICS: MetricEntry[] = [
  { abbr: 'RTO', name: 'Recovery Time Objective', definition: 'The maximum acceptable TIME to restore a system or process after a disruption', example: 'RTO = 4 hours → the system must be back online within 4 hours of an outage' },
  { abbr: 'RPO', name: 'Recovery Point Objective', definition: 'The maximum acceptable DATA LOSS, measured as time since the last good backup', example: 'RPO = 1 hour → backups must run at least hourly so no more than 1 hour of data is ever lost' },
  { abbr: 'MTBF', name: 'Mean Time Between Failures', definition: 'Average operating time between one failure and the next, for a repairable system — a reliability measure', example: 'A server with MTBF 20,000 hours is expected to fail roughly once every 20,000 operating hours' },
  { abbr: 'MTTR', name: 'Mean Time To Repair', definition: 'The average time needed to repair a failed system and return it to service', example: 'MTTR of 2 hours means technicians typically restore service within 2 hours of a failure' },
  { abbr: 'MTTF', name: 'Mean Time To Failure', definition: 'Like MTBF but for NON-repairable components — average lifespan before a one-time failure', example: 'A drive rated for 1,000,000-hour MTTF is replaced, not repaired, when it fails' },
];

export const BACKUP_TYPES: RefEntry[] = [
  { name: 'Full Backup', summary: 'Copies ALL selected data every time', detail: 'Fastest restore (single backup set) but slowest and most storage-heavy to create; typically the weekly/baseline backup', status: 'neutral' },
  { name: 'Incremental Backup', summary: 'Copies only data changed since the LAST backup (full or incremental)', detail: 'Fastest and smallest backup to create, but restore needs the last full backup PLUS every incremental since — slowest restore chain', status: 'neutral' },
  { name: 'Differential Backup', summary: 'Copies all data changed since the LAST FULL backup', detail: 'Grows larger each day until the next full; restore only needs the last full + latest differential — a middle ground on speed and storage', status: 'neutral' },
  { name: 'Snapshot', summary: 'A point-in-time image of an entire system or virtual disk', detail: 'Near-instant to create (copy-on-write on VMs/storage arrays) but typically not a substitute for true off-site backups', status: 'neutral' },
  { name: '3-2-1 Backup Rule', summary: '3 copies of data, on 2 different media types, with 1 copy off-site', detail: 'The standard industry guideline for backup resilience — protects against media failure, site disaster, and ransomware that targets connected backups', status: 'secure' },
];

export const RAID_LEVELS: RaidEntry[] = [
  { level: 'RAID 0', minDisks: '2', faultTolerance: 'None — any disk failure loses all data', performance: 'Best (striping, no redundancy overhead)', notes: 'Speed only (e.g. scratch/cache volumes); never for data you can\'t lose' },
  { level: 'RAID 1', minDisks: '2', faultTolerance: 'Survives 1 disk failure (mirroring)', performance: 'Good read, write = single-disk speed', notes: 'Simple mirror — 50% storage efficiency' },
  { level: 'RAID 5', minDisks: '3', faultTolerance: 'Survives 1 disk failure (distributed parity)', performance: 'Good read, write penalty from parity calc', notes: 'Most common balance of cost/redundancy; rebuild-time risk on large drives' },
  { level: 'RAID 6', minDisks: '4', faultTolerance: 'Survives 2 disk failures (double distributed parity)', performance: 'Similar to RAID 5, slightly more write overhead', notes: 'Preferred over RAID 5 for large drives where rebuild time is longer' },
  { level: 'RAID 10 (1+0)', minDisks: '4', faultTolerance: 'Survives multiple failures as long as not both disks in the same mirrored pair', performance: 'Best redundancy + performance combination', notes: 'Mirroring + striping; 50% efficiency but fast and resilient — common for databases' },
];

export const ACCESS_MODELS: RefEntry[] = [
  { name: 'DAC (Discretionary Access Control)', summary: 'The data OWNER decides who gets access', detail: 'Flexible but weak central control — common in Windows NTFS permissions; vulnerable to owners granting excessive access', status: 'neutral' },
  { name: 'MAC (Mandatory Access Control)', summary: 'A central authority assigns access based on classification LABELS (e.g. Confidential, Secret)', detail: 'Users and data both get labels/clearances; the system enforces access, not the owner — used in military/government systems (e.g. SELinux)', status: 'secure' },
  { name: 'RBAC (Role-Based Access Control)', summary: 'Access is granted based on a user\'s ROLE/job function', detail: 'Most common enterprise model — simplifies onboarding/offboarding since permissions attach to a role, not an individual', status: 'secure' },
  { name: 'ABAC (Attribute-Based Access Control)', summary: 'Access decisions use multiple ATTRIBUTES (user, resource, environment, time)', detail: 'Most granular/flexible model — e.g. allow if department=Finance AND time=business-hours AND device=managed; basis of Zero Trust policy engines', status: 'secure' },
  { name: 'Rule-Based Access Control', summary: 'Access follows explicit IF-THEN rules configured by an administrator', detail: 'Often layered on another model — e.g. firewall ACLs are rule-based; not tied to identity at all', status: 'neutral' },
];

export const IR_PHASES: ProcessStepEntry[] = [
  { order: 1, phase: 'Preparation', description: 'Build the capability to respond BEFORE an incident happens', keyActivities: 'IR policy & plan, playbooks/runbooks, training, tooling, contact lists, tabletop exercises' },
  { order: 2, phase: 'Detection', description: 'Identify that a security incident may be occurring', keyActivities: 'SIEM alerts, IDS/IPS, user reports, anomaly detection, log review' },
  { order: 3, phase: 'Analysis', description: 'Confirm and scope the incident — what happened, what\'s affected', keyActivities: 'Triage, correlate indicators of compromise (IOCs), determine severity, find root cause' },
  { order: 4, phase: 'Containment', description: 'Stop the incident from spreading further', keyActivities: 'Short-term: isolate affected hosts/segments. Long-term: patch, rebuild, rotate credentials' },
  { order: 5, phase: 'Eradication', description: 'Remove the threat completely from the environment', keyActivities: 'Remove malware, disable breached accounts, close the exploited vulnerability' },
  { order: 6, phase: 'Recovery', description: 'Restore affected systems to normal operation', keyActivities: 'Restore from clean backups, monitor closely for reinfection, phased return to production' },
  { order: 7, phase: 'Post-Incident Activity (Lessons Learned)', description: 'Review the response and improve for next time', keyActivities: 'Root cause analysis, lessons-learned report, update playbooks, evidence retention' },
];

export const CLOUD_MODELS: RefEntry[] = [
  { name: 'IaaS', category: 'Service Model', summary: 'Infrastructure as a Service — rent raw compute, storage, networking', detail: 'You manage OS, runtime, and apps; provider manages hardware/virtualization. e.g. AWS EC2, Azure VMs', status: 'neutral' },
  { name: 'PaaS', category: 'Service Model', summary: 'Platform as a Service — rent a platform to deploy your own code', detail: 'Provider manages OS/runtime; you manage your application and data. e.g. Heroku, Azure App Service', status: 'neutral' },
  { name: 'SaaS', category: 'Service Model', summary: 'Software as a Service — rent a complete, ready-to-use application', detail: 'Provider manages everything except your data and user access config. e.g. Gmail, Salesforce, Office 365', status: 'neutral' },
  { name: 'Public Cloud', category: 'Deployment Model', summary: 'Shared infrastructure, owned/operated by a third party, open to any customer', detail: 'Lowest cost, fastest to scale; least control over underlying infrastructure', status: 'neutral' },
  { name: 'Private Cloud', category: 'Deployment Model', summary: 'Dedicated infrastructure used by a single organization', detail: 'Highest control and customization; higher cost — can be on-prem or hosted exclusively for one tenant', status: 'secure' },
  { name: 'Hybrid Cloud', category: 'Deployment Model', summary: 'A mix of private and public cloud, with data/apps able to move between them', detail: 'Common pattern: sensitive workloads stay private, burst capacity uses public cloud', status: 'neutral' },
  { name: 'Community Cloud', category: 'Deployment Model', summary: 'Shared infrastructure for a specific group of organizations with common concerns', detail: 'e.g. several government agencies sharing a cloud built to a common compliance standard', status: 'neutral' },
];

export const COMPLIANCE_FRAMEWORKS: RefEntry[] = [
  { name: 'GDPR', summary: 'General Data Protection Regulation — EU personal data privacy law', detail: 'Applies to any org handling EU residents\' data regardless of where the org is based; includes the "right to be forgotten"', status: 'neutral' },
  { name: 'HIPAA', summary: 'Health Insurance Portability and Accountability Act (US)', detail: 'Protects patient health information (PHI); applies to healthcare providers, insurers, and their business associates', status: 'neutral' },
  { name: 'PCI DSS', summary: 'Payment Card Industry Data Security Standard', detail: 'Required for any organization that stores, processes, or transmits credit card data — a contractual/industry requirement, not a law', status: 'neutral' },
  { name: 'SOX', summary: 'Sarbanes-Oxley Act (US)', detail: 'Financial reporting integrity for public companies, passed after accounting scandals; includes IT controls over financial systems', status: 'neutral' },
  { name: 'ISO 27001', summary: 'International standard for an Information Security Management System (ISMS)', detail: 'Certifiable standard — an organization can be formally audited and certified as ISO 27001 compliant', status: 'neutral' },
  { name: 'NIST CSF', summary: 'NIST Cybersecurity Framework — Identify, Protect, Detect, Respond, Recover', detail: 'Voluntary US framework; widely used as a common language for describing an organization\'s security maturity', status: 'neutral' },
];

export const ATTACK_FRAMEWORKS: RefEntry[] = [
  { name: 'MITRE ATT&CK', summary: 'A knowledge base of real-world adversary Tactics, Techniques, and Procedures (TTPs)', detail: 'Organized as a matrix (tactics = columns, techniques = cells); used for threat hunting, red/blue team exercises, and detection engineering', status: 'neutral' },
  { name: 'Cyber Kill Chain', summary: 'Lockheed Martin\'s 7-stage attack model: Recon, Weaponization, Delivery, Exploitation, Installation, C2, Actions on Objectives', detail: 'Defenders aim to break the chain at the EARLIEST possible stage — the further right an attack gets, the more damage is done', status: 'neutral' },
  { name: 'Diamond Model', summary: 'Models an intrusion as 4 connected points: Adversary, Infrastructure, Capability, Victim', detail: 'Used to pivot between known facts about an attack to uncover related infrastructure/campaigns — complements the Kill Chain and ATT&CK', status: 'neutral' },
];

export const PKI_REFERENCE: RefEntry[] = [
  { name: 'CA (Certificate Authority)', summary: 'The trusted entity that issues and signs digital certificates', detail: 'Root CAs sign intermediate CAs, which sign end-entity certificates — forming the chain of trust', status: 'secure' },
  { name: 'CSR (Certificate Signing Request)', summary: 'A request sent TO a CA containing a public key and identity info, asking for a signed certificate', detail: 'Generated by the applicant using their private key; the CA verifies identity before issuing the certificate', status: 'neutral' },
  { name: 'CRL (Certificate Revocation List)', summary: 'A published list of certificates the CA has revoked before their expiration date', detail: 'Clients must download/check the whole list — slower than OCSP; certificates are revoked for reasons like key compromise', status: 'neutral' },
  { name: 'OCSP (Online Certificate Status Protocol)', summary: 'A real-time protocol to check if a SINGLE certificate has been revoked', detail: 'Faster than CRL since it checks one certificate instead of a whole list; OCSP stapling lets the server provide this proof itself', status: 'secure' },
  { name: 'Chain of Trust', summary: 'The linked path from a root CA down to an end-entity certificate', detail: 'A certificate is only trusted if every link up to a trusted root is valid and unexpired', status: 'secure' },
];

export const MFA_FACTORS: RefEntry[] = [
  { name: 'Something You Know', summary: 'A memorized secret — password, PIN, or security question answer', detail: 'The weakest factor alone since it can be guessed, phished, or shared; always pair with another factor for true MFA', status: 'neutral' },
  { name: 'Something You Have', summary: "A physical item in the user's possession — hardware token, smart card, or authenticator app", detail: 'Can be lost or stolen, but defeats remote-only attacks since the attacker needs physical access to the item', status: 'secure' },
  { name: 'Something You Are', summary: 'A biometric trait — fingerprint, face, iris, or voice', detail: 'Cannot be changed if compromised (unlike a password); false acceptance/rejection rates (FRR) matter for accuracy', status: 'secure' },
  { name: 'Somewhere You Are', summary: 'Location-based verification — GPS coordinates, IP geolocation, or a specific network', detail: 'Often used as a risk signal (e.g. impossible travel detection) rather than a primary standalone factor', status: 'neutral' },
];

export const SITE_TYPES: SiteEntry[] = [
  { type: 'Hot Site', recoveryTime: 'Minutes to hours', cost: 'Highest', description: 'A fully equipped, continuously running duplicate of the production environment, kept in sync in near real-time' },
  { type: 'Warm Site', recoveryTime: 'Hours to a day', cost: 'Moderate', description: 'Has hardware and connectivity ready, but data/systems need to be restored or synced before go-live' },
  { type: 'Cold Site', recoveryTime: 'Days to weeks', cost: 'Lowest', description: 'Just a physical space with power and connectivity — all equipment and data must be brought in and configured from scratch' },
];

export const THREAT_ACTORS: ThreatActorEntry[] = [
  { name: 'Nation-state', sophistication: 'Very High', resources: 'Extensive — government funding, dedicated teams', motivation: 'Espionage, geopolitical advantage, warfare', notes: 'Associated with APTs; patient, well-funded, and the hardest to detect and attribute' },
  { name: 'Organized crime', sophistication: 'High', resources: 'Well-funded, often run like a business', motivation: 'Financial gain', notes: 'Runs ransomware-as-a-service, sells stolen data — highly profit-driven' },
  { name: 'Hacktivist', sophistication: 'Varies (typically Low–Medium)', resources: 'Limited, volunteer-based', motivation: 'Philosophical or political beliefs', notes: 'Favors defacement, DDoS, and leaks to make a public statement rather than steal money' },
  { name: 'Insider threat', sophistication: 'Varies', resources: 'Already has legitimate access', motivation: 'Revenge, financial gain, ideology, or unintentional negligence', notes: 'Hardest to catch with perimeter defenses since they start with authorized access; can be malicious or accidental' },
  { name: 'Unskilled attacker', sophistication: 'Low', resources: 'Minimal — uses pre-built tools/scripts', motivation: 'Thrill, reputation, curiosity', notes: "Also called a 'script kiddie'; relies entirely on tools written by others" },
  { name: 'Shadow IT', sophistication: 'N/A — not malicious', resources: "Whatever a department can access on its own", motivation: 'Convenience — bypassing slow official IT processes', notes: 'Not an attacker, but a risk source: unauthorized apps/hardware deployed outside IT\'s visibility and control' },
];

export const DATA_CLASSIFICATIONS: RefEntry[] = [
  { name: 'Public', summary: 'Information approved for public release with no restrictions', detail: 'e.g. marketing materials, press releases — the lowest classification level', status: 'neutral' },
  { name: 'Private', summary: 'Internal information not meant for public release but with limited sensitivity', detail: 'e.g. internal org charts, routine internal memos', status: 'neutral' },
  { name: 'Sensitive', summary: 'Information that could cause some harm to the organization if disclosed', detail: 'A broad middle tier — often used as a catch-all above Private and below Confidential', status: 'neutral' },
  { name: 'Confidential', summary: 'Information that would cause significant damage if disclosed — requires access controls', detail: 'e.g. financial records, trade secrets, PII; needs explicit authorization to access', status: 'neutral' },
  { name: 'Restricted', summary: 'Highly sensitive information limited to a specific, named group of people', detail: 'e.g. M&A plans, executive compensation; access is tightly audited and logged', status: 'neutral' },
  { name: 'Critical', summary: 'Information whose loss or disclosure would cause severe or existential harm to the organization', detail: 'e.g. encryption keys, core intellectual property — the highest classification tier', status: 'neutral' },
];

export const REPLACEMENTS: Array<{
  category: string;
  from: { name: string; port: string; why: string };
  to: { name: string; port: string; why: string };
  reason: string;
}> = [
  // ── Ports / Services ───────────────────────────────────────
  {
    category: 'Remote Access',
    from: { name: 'Telnet', port: 'TCP 23', why: 'Cleartext — credentials and data fully visible on wire' },
    to:   { name: 'SSH', port: 'TCP 22', why: 'Encrypted channel; supports key-based auth' },
    reason: 'Telnet sends everything in plaintext. An attacker with a packet sniffer captures your password immediately.'
  },
  {
    category: 'File Transfer',
    from: { name: 'FTP', port: 'TCP 20/21', why: 'Cleartext credentials + data; no integrity check' },
    to:   { name: 'SFTP / SCP', port: 'TCP 22 (SSH)', why: 'Full encryption over SSH; same port, no extra config' },
    reason: 'FTP was designed in 1971. Use SFTP (SSH file transfer) or SCP for encrypted transfers, or FTPS (989/990) for TLS-wrapped FTP.'
  },
  {
    category: 'Web Traffic',
    from: { name: 'HTTP', port: 'TCP 80', why: 'Cleartext — passwords, cookies, content all exposed' },
    to:   { name: 'HTTPS', port: 'TCP 443', why: 'TLS 1.2/1.3 encrypts everything; certificate authenticates server' },
    reason: 'HTTP carries no encryption. HTTPS with TLS 1.3 + HSTS is the only acceptable standard for any site handling users.'
  },
  {
    category: 'Email — Retrieval',
    from: { name: 'POP3', port: 'TCP 110', why: 'Cleartext; downloads mail then deletes from server' },
    to:   { name: 'POP3S', port: 'TCP 995', why: 'POP3 over TLS — same behaviour, encrypted' },
    reason: 'POP3 on port 110 sends your username/password in plain text. Port 995 wraps the same protocol in TLS.'
  },
  {
    category: 'Email — Retrieval',
    from: { name: 'IMAP', port: 'TCP 143', why: 'Cleartext; mail left on server but credentials exposed' },
    to:   { name: 'IMAPS', port: 'TCP 993', why: 'IMAP over TLS — server-side mail access, encrypted' },
    reason: 'IMAP is superior to POP3 for multi-device use but shares the same plaintext problem on port 143.'
  },
  {
    category: 'Email — Sending',
    from: { name: 'SMTP (relay)', port: 'TCP 25', why: 'Unencrypted relay; used for server-to-server; open relays allow spam' },
    to:   { name: 'SMTP Submission + STARTTLS', port: 'TCP 587', why: 'Client mail submission; STARTTLS upgrades to TLS; requires auth' },
    reason: 'Port 25 is for MTA-to-MTA relay and is commonly blocked by ISPs. Client-to-server submission uses 587 with mandatory STARTTLS.'
  },
  {
    category: 'Directory Services',
    from: { name: 'LDAP', port: 'TCP 389', why: 'Cleartext directory queries and bind credentials' },
    to:   { name: 'LDAPS', port: 'TCP 636', why: 'LDAP wrapped in TLS from connection start' },
    reason: 'LDAP credentials (including AD service accounts) are exposed on port 389. Use LDAPS or LDAP+STARTTLS for all directory queries.'
  },
  {
    category: 'Logging',
    from: { name: 'Syslog (UDP)', port: 'UDP 514', why: 'No auth, no encryption, no delivery guarantee; logs can be forged' },
    to:   { name: 'Syslog over TLS', port: 'TCP 6514', why: 'RFC 5425 — mutual TLS auth, encrypted, TCP delivery' },
    reason: 'Plain Syslog lets attackers read your logs or inject fake entries. TLS syslog prevents both and adds delivery guarantees.'
  },
  {
    category: 'Network Management',
    from: { name: 'SNMPv1 / SNMPv2c', port: 'UDP 161/162', why: 'Community strings sent in cleartext; "public" is default' },
    to:   { name: 'SNMPv3', port: 'UDP 161/162', why: 'Adds authentication (SHA) + encryption (AES); per-user security' },
    reason: 'SNMP community strings are essentially cleartext passwords. SNMPv3 is the only version that provides real authentication and encryption.'
  },
  {
    category: 'Voice',
    from: { name: 'RTP', port: 'UDP 5004', why: 'Call audio and video in cleartext; anyone on the path can record calls' },
    to:   { name: 'SRTP', port: 'UDP 5004', why: 'Encrypts the media and adds tamper and replay protection' },
    reason: 'SIP only sets up the call; the sound travels as RTP. SRTP protects the sound itself, so pair it with SIP over TLS (5061) to protect the call setup too.'
  },
  {
    category: 'Remote Desktop',
    from: { name: 'VNC (unauthenticated/cleartext)', port: 'TCP 5900', why: 'Often no auth or weak password; screen data unencrypted' },
    to:   { name: 'VNC over SSH tunnel', port: 'TCP 22', why: 'Bind VNC to localhost, forward through encrypted SSH' },
    reason: 'VNC has no built-in encryption. Always tunnel it through SSH (ssh -L 5901:localhost:5900 ...) or use RDP with NLA instead.'
  },
  // ── VPN / Tunneling ────────────────────────────────────────
  {
    category: 'VPN',
    from: { name: 'PPTP', port: 'TCP 1723', why: 'MS-CHAPv2 is trivially crackable; data encryption is weak' },
    to:   { name: 'IKEv2/IPsec or WireGuard', port: 'UDP 500+4500 / UDP 51820', why: 'Strong encryption, forward secrecy, modern cipher suites' },
    reason: 'PPTP was cracked by cloudcracker / asleap attacks. Its MS-CHAPv2 handshake can be captured and cracked offline in hours.'
  },
  // ── Wireless ───────────────────────────────────────────────
  {
    category: 'Wireless Security',
    from: { name: 'WEP', port: 'N/A', why: 'RC4 with static IV reuse; crack in minutes with aircrack-ng' },
    to:   { name: 'WPA3', port: 'N/A', why: 'SAE handshake; brute-force protection; forward secrecy' },
    reason: 'WEP reuses 24-bit IVs — collect ~50k packets and the key falls out. WPA2 is the minimum acceptable; WPA3 is the target.'
  },
  {
    category: 'Wireless Security',
    from: { name: 'WPA / TKIP', port: 'N/A', why: 'TKIP is a patch for WEP hardware; known attacks (TKIP MIC)' },
    to:   { name: 'WPA2-Enterprise (AES-CCMP)', port: '802.1X', why: 'Per-user creds via RADIUS + EAP; no shared passphrase' },
    reason: 'WPA-TKIP was a stop-gap. WPA2 with AES-CCMP is the current minimum; WPA3-Enterprise with 192-bit mode is preferred for corporate.'
  },
  {
    category: 'Wireless Setup',
    from: { name: 'WPS (PIN method)', port: 'N/A', why: '8-digit PIN splits into two 4-digit halves = 11,000 guesses max' },
    to:   { name: 'Disable WPS entirely', port: 'N/A', why: 'No substitute needed — use WPA3 passphrase setup' },
    reason: 'Reaver exploits the WPS PIN split to brute-force the passphrase in under 8 hours. Disable WPS on every access point.'
  },
  // ── Authentication ─────────────────────────────────────────
  {
    category: 'Authentication',
    from: { name: 'PAP', port: 'PPP', why: 'Password sent in cleartext; zero protection' },
    to:   { name: 'EAP-TLS', port: '802.1X', why: 'Mutual certificate-based auth; nothing sensitive on the wire' },
    reason: 'PAP is the original PPP auth method and transmits passwords as plaintext. EAP-TLS uses certificates and a TLS tunnel instead.'
  },
  {
    category: 'Authentication',
    from: { name: 'NTLM', port: 'Windows SMB/HTTP', why: 'Pass-the-hash, relay attacks; no mutual auth' },
    to:   { name: 'Kerberos', port: 'TCP/UDP 88', why: 'Ticket-based; mutual auth; no password on wire; PKI option' },
    reason: 'NTLM hashes can be captured and replayed directly without cracking (pass-the-hash). Kerberos is the Active Directory default since Windows 2000.'
  },
  // ── Ciphers ────────────────────────────────────────────────
  {
    category: 'Symmetric Encryption',
    from: { name: 'DES', port: '56-bit key', why: 'Brute-forced in 22 hours in 1999; trivial today' },
    to:   { name: 'AES-256', port: '256-bit key', why: 'No practical attack; NIST standard; hardware accelerated' },
    reason: 'DES has only 56 effective key bits. Modern CPUs can exhaust the keyspace in seconds. AES-256 with a random key is computationally secure.'
  },
  {
    category: 'Symmetric Encryption',
    from: { name: '3DES / TDEA', port: '112-bit effective', why: 'Sweet32 birthday attack at 64-bit block size; slow' },
    to:   { name: 'AES-128 / AES-256', port: '128 or 256-bit key', why: '128-bit block size eliminates Sweet32; 10× faster in hardware' },
    reason: '3DES was a bridge while AES was standardized. Its 64-bit block size allows Sweet32 attacks after ~32 GB of data on the same key.'
  },
  {
    category: 'Stream Cipher',
    from: { name: 'RC4', port: 'Variable key', why: 'Biased keystream bytes; RC4 NOMORE and Bar Mitzvah attacks; banned in TLS by RFC 7465' },
    to:   { name: 'ChaCha20-Poly1305', port: '256-bit key', why: 'AEAD stream cipher; no IV reuse issues; fast in software' },
    reason: 'RC4 was banned from TLS by RFC 7465 after researchers demonstrated practical attacks. ChaCha20 is used in TLS 1.3 on mobile/embedded devices.'
  },
  // ── Hashing ────────────────────────────────────────────────
  {
    category: 'Hashing',
    from: { name: 'MD5', port: '128-bit output', why: 'Collision found in seconds; Flame malware forged MD5 certificate' },
    to:   { name: 'SHA-256', port: '256-bit output', why: 'No known collision; NIST standard; ubiquitous in TLS/code signing' },
    reason: 'MD5 collisions are trivially producible — two different files with identical MD5 hashes. Never use for certificate fingerprints, signatures, or passwords.'
  },
  {
    category: 'Hashing',
    from: { name: 'SHA-1', port: '160-bit output', why: 'SHAttered attack (2017) produced first collision for $110k in cloud compute' },
    to:   { name: 'SHA-256 / SHA-3', port: '256-bit output', why: 'SHA-2 family still secure; SHA-3 uses different algorithm (Keccak)' },
    reason: 'The Shattered attack proved SHA-1 collisions are practical. Major CAs stopped issuing SHA-1 certs in 2016; browsers reject them.'
  },
];

/**
 * Every attack the SY0-701 outline names (objectives 2.2, 2.3 and 2.4) plus the ones the lessons teach, with what it
 * does and how to harden against it. The spec checks the outline's names are all here.
 */
export const ATTACKS: AttackEntry[] = [
  // ── Malware ──
  { category: 'Malware', name: 'Ransomware', does: 'Encrypts files and demands payment for the key. Many groups copy the data out first and threaten to leak it as well (double extortion).', harden: 'Offline or immutable backups, tested by restoring them; prompt patching; EDR; least privilege; email filtering; segmentation so it cannot reach every server.',
    via: [{ on: 'TCP 3389 (RDP)', how: 'Remote desktop left open to the internet is a favorite way in: guess or buy a password, then log in.' }, { on: 'TCP 445 (SMB)', how: 'Encrypts shared folders over SMB and can spread through it to other Windows hosts, as WannaCry did.' }] },
  { category: 'Malware', name: 'Virus', does: 'Attaches itself to a file or program and spreads when someone runs it. It needs a user action to spread.', harden: 'Antivirus or EDR; an application allow list; least privilege so it cannot change system files; training not to open unexpected attachments.' },
  { category: 'Malware', name: 'Worm', does: 'Copies itself from host to host through a network flaw with no user action, so it spreads very fast.', harden: 'Patch quickly; close ports you do not need; segmentation to contain it; IPS signatures for the flaw it uses.',
    via: [{ on: 'TCP 445 (SMB)', how: 'WannaCry (2017) spread from host to host through EternalBlue, a flaw in SMB version 1.' }] },
  { category: 'Malware', name: 'Trojan (and RAT)', does: 'Looks like useful software but carries a hidden payload. A remote access Trojan (RAT) gives the attacker remote control of the computer.', harden: 'Install only approved software from trusted sources; an application allow list; check code signatures; EDR; block outbound command and control traffic.',
    via: [{ on: 'TCP 443 (HTTPS)', how: 'The RAT calls its command and control server over HTTPS, so it looks like normal web traffic.' }] },
  { category: 'Malware', name: 'Spyware', does: 'Secretly records what the user does, such as sites visited, messages and files, and sends it to the attacker.', harden: 'Anti-malware or EDR; least privilege so users cannot install software; an application allow list.' },
  { category: 'Malware', name: 'Keylogger', does: 'Records every keystroke to capture passwords and messages. It can be software, or a small device between the keyboard and the computer.', harden: 'MFA, so a captured password alone is not enough; EDR; check keyboard cables for unknown devices; password managers that fill passwords in without typing.' },
  { category: 'Malware', name: 'Logic bomb', does: 'Code planted in a system, often by an insider, that does damage when a condition is met, such as a date or the author\'s account being deleted.', harden: 'Code review; change management; separation of duties; file integrity monitoring.' },
  { category: 'Malware', name: 'Rootkit', does: 'Gets admin or kernel level control and hides itself and other malware from the operating system\'s own tools.', harden: 'Secure Boot and measured boot with a TPM; patching; EDR. If one is found, wipe and reimage rather than trying to clean it.' },
  { category: 'Malware', name: 'Backdoor', does: 'A hidden way into a system that skips the normal login. Malware often installs one so the attacker can come back.', harden: 'Remove unused accounts and services; scan for unexpected listening ports; file integrity monitoring; code review.' },
  { category: 'Malware', name: 'Fileless malware', does: 'Runs in memory using tools already built into the system, such as scripting shells, so little or nothing is written to disk for antivirus to find.', harden: 'EDR that watches behavior; limit and log scripting tools; an application allow list; least privilege; patching.' },
  { category: 'Malware', name: 'Bloatware', does: 'Unwanted software the maker preinstalls. It wastes resources and adds code that can have flaws.', harden: 'Remove it, or set devices up from a clean standard image; fewer programs means a smaller attack surface.' },
  { category: 'Malware', name: 'Botnet', does: 'Many infected devices (bots) controlled together through a command and control server, used for DDoS, spam and credential stuffing.', harden: 'Patch and change default passwords, above all on IoT devices; DNS filtering to block known command and control domains; egress filtering.',
    via: [{ on: 'TCP 23 (Telnet)', how: 'Mirai (2016) took over cameras and routers by trying factory passwords over Telnet.' }, { on: 'TCP 443 (HTTPS)', how: 'Bots take their orders from a command and control server, often over HTTPS to blend in.' }] },
  { category: 'Malware', name: 'Cryptojacking', does: 'Uses the victim\'s processors or cloud account to mine cryptocurrency. The sign is high resource use with no business reason.', harden: 'EDR; watch CPU use and cloud spending for spikes; patching; MFA on cloud accounts.' },
  { category: 'Malware', name: 'Steganography (image-based)', does: 'Hides data or code inside an ordinary looking image, audio or other file, to slip a payload past filters or carry stolen data out.', harden: 'Email and web content filtering; DLP; rebuild or strip attachments at the email gateway.' },

  // ── Social engineering ──
  { category: 'Social engineering', name: 'Phishing', does: 'A fake email that gets the user to click a link, open an attachment or type their password into a fake site.', harden: 'Security awareness training and phishing simulations; email filtering; SPF, DKIM and DMARC; phishing-resistant MFA such as FIDO2 security keys; an easy way to report suspicious mail.',
    via: [{ on: 'TCP 25 (SMTP)', how: 'The email arrives over SMTP, so the mail gateway is where filtering and SPF, DKIM and DMARC checks happen.' }, { on: 'TCP 443 (HTTPS)', how: 'The fake sign-in page usually has a valid certificate and a padlock, so HTTPS alone proves nothing.' }] },
  { category: 'Social engineering', name: 'Spear phishing', does: 'Phishing aimed at one person or a small group, using details about them so it looks genuine.', harden: 'Training with realistic examples; limit what staff and the company publish about roles and processes; the same email controls as phishing.',
    via: [{ on: 'TCP 25 (SMTP)', how: 'Arrives by email, often from a look-alike domain the attacker owns, which passes its own SPF checks.' }] },
  { category: 'Social engineering', name: 'Whaling', does: 'Spear phishing aimed at executives, often about payments, legal matters or tax forms.', harden: 'Training for executives; a rule that every payment is confirmed by a second person through a known channel.',
    via: [{ on: 'TCP 25 (SMTP)', how: 'Arrives by email; a forged sender on a real domain fails that domain\'s SPF, DKIM and DMARC checks.' }] },
  { category: 'Social engineering', name: 'Vishing', does: 'Phishing by phone call. The caller poses as IT, a bank or a manager to get passwords, MFA codes or payments.', harden: 'Never give passwords or MFA codes over the phone; hang up and call back on a number you already know; training.',
    via: [{ on: 'UDP 5060 (SIP)', how: 'Internet phone calls make the caller ID easy to fake, so the call can seem to come from your bank.' }] },
  { category: 'Social engineering', name: 'Smishing', does: 'Phishing by text message, usually a link about a delivery, a bank alert or an account problem.', harden: 'Training; go to the real site yourself instead of tapping the link; mobile threat protection through MDM.' },
  { category: 'Social engineering', name: 'Business email compromise (BEC)', does: 'Takes over or imitates a real executive\'s or supplier\'s mailbox and asks for a wire transfer or a change of bank details.', harden: 'Confirm payment and bank detail changes by calling a known number; two-person approval for payments; MFA on email; DMARC.',
    via: [{ on: 'TCP 25 (SMTP)', how: 'Sent from a real, taken-over mailbox, so SPF, DKIM and DMARC all pass; a Reply-To on another domain is the clue.' }] },
  { category: 'Social engineering', name: 'Pretexting', does: 'Invents a believable story (the pretext), such as a new auditor or a locked-out manager, to get information or access.', harden: 'An identity check for every request, whatever the story; training; a culture where checking is expected, not rude.' },
  { category: 'Social engineering', name: 'Impersonation', does: 'Pretends to be a trusted person, such as a help desk technician, a vendor or a delivery driver.', harden: 'Verify identity through a channel you already know; visible ID badges; escort visitors.' },
  { category: 'Social engineering', name: 'Brand impersonation', does: 'Copies a well-known company\'s logo, style and wording in emails or sites so they look genuine.', harden: 'Training to check the sender and the address bar; DMARC on your own domains; find and take down fake sites.' },
  { category: 'Social engineering', name: 'Typosquatting', does: 'Registers a misspelled version of a real domain (examp1e.com) to catch people who mistype it, then phishes them or serves malware.', harden: 'Register common misspellings of your own domain; DNS and web filtering; use bookmarks for important sites.' },
  { category: 'Social engineering', name: 'Watering hole attack', does: 'Infects a website the target group visits often, so their normal browsing infects them.', harden: 'Patch browsers and plugins; web filtering; EDR; browser isolation for risky sites.',
    via: [{ on: 'TCP 443 (HTTPS)', how: 'Comes in through ordinary HTTPS browsing to a trusted site, so nothing about the port or address looks wrong.' }] },
  { category: 'Social engineering', name: 'Misinformation and disinformation', does: 'Spreads false information to mislead people. Misinformation is wrong by mistake; disinformation is spread on purpose to cause harm.', harden: 'Check claims against official sources; publish through verified official channels; watch for false stories and answer them quickly.' },

  // ── Network ──
  { category: 'Network', name: 'Port scan (active reconnaissance)', does: 'Probes a host\'s ports to find which services are listening and might be attacked.', harden: 'Default-deny firewall rules; close ports you do not need; an IDS or IPS that flags and blocks scans.',
    via: [{ on: 'Many TCP and UDP ports', how: 'The usual first targets are 22 (SSH), 23 (Telnet), 445 (SMB) and 3389 (RDP), the services most worth breaking into.' }] },
  { category: 'Network', name: 'DDoS', does: 'Floods a service with traffic from many devices, often a botnet, so real users cannot reach it.', harden: 'A DDoS protection (scrubbing) service; rate limiting; load balancing and spare capacity; filtering by the upstream provider.' },
  { category: 'Network', name: 'SYN flood', does: 'Sends many TCP connection requests (SYN) and never finishes the handshake, filling the server\'s table of half-open connections.', harden: 'SYN cookies; SYN flood protection on the firewall or IPS; rate limits per source.',
    via: [{ on: 'TCP', how: 'Hits the TCP handshake itself, so any open TCP port, such as 443 on a web server, can be flooded.' }] },
  { category: 'Network', name: 'Reflected attack', does: 'Sends requests with the victim\'s address forged as the source, so the servers\' replies all go to the victim and hide where the attack came from.', harden: 'Filter forged source addresses at the edge, so no packet leaves with an address you do not own; a DDoS protection service.',
    via: [{ on: 'UDP', how: 'Uses UDP services, because UDP has no handshake to prove where a request really came from.' }] },
  { category: 'Network', name: 'Amplified attack (amplification)', does: 'A reflected attack that uses services whose replies are far bigger than the request, such as open DNS resolvers or NTP, so each byte sent becomes many at the victim.', harden: 'Do not run open DNS resolvers; turn off features that send large replies to anyone; rate limit replies; filter forged source addresses; a DDoS protection service.',
    via: [{ on: 'UDP 53 (DNS)', how: 'A small lookup sent to an open resolver gets a much larger answer sent to the victim.' }, { on: 'UDP 123 (NTP)', how: 'Old time servers answer one small request with a list many times larger.' }, { on: 'UDP 161 (SNMP)', how: 'A bulk request to a device still on the "public" community string returns a large reply.' }] },
  { category: 'Network', name: 'DNS poisoning', does: 'Puts false records into a DNS server\'s cache, so users asking for a real name are given the attacker\'s address.', harden: 'DNSSEC; patched DNS servers; allow recursive lookups only for your own users.',
    via: [{ on: 'UDP 53 (DNS)', how: 'Lookups go over UDP with no proof of who answered, so a forged reply that arrives first can be accepted.' }] },
  { category: 'Network', name: 'Pharming', does: 'Sends users to a fake site even when they type the correct address, by poisoning DNS or editing the computer\'s hosts file.', harden: 'DNSSEC; EDR or file integrity monitoring on the hosts file; HTTPS, so the fake site fails the certificate check.',
    via: [{ on: 'UDP 53 (DNS)', how: 'The poisoned answer comes back on port 53, or the hosts file is changed so DNS is never asked at all.' }] },
  { category: 'Network', name: 'Domain hijacking', does: 'Takes over a domain\'s registration, usually by breaking into the registrar account, and points the domain wherever the attacker wants.', harden: 'A registrar lock on the domain; MFA on the registrar account; alerts on any change to its records.' },
  { category: 'Network', name: 'DNS tunneling', does: 'Hides stolen data or command and control traffic inside DNS queries and replies, because DNS is almost always allowed out.', harden: 'Make every host use your internal DNS servers and block outbound DNS from anything else; DNS filtering; alert on long random names and floods of TXT queries.',
    via: [{ on: 'UDP 53 (DNS)', how: 'Shows up as many long, random-looking names looked up under one domain, often asking for TXT records.' }] },
  { category: 'Network', name: 'Zone transfer abuse', does: 'Asks a DNS server for a full copy of its zone, getting every host name and address to target.', harden: 'Allow zone transfers (TCP 53) only from your own secondary servers; sign them with TSIG; split DNS so internal names are never public.',
    via: [{ on: 'TCP 53 (DNS)', how: 'A zone transfer copies every record in the zone. Transfers use TCP 53, while normal lookups mostly use UDP.' }] },
  { category: 'Network', name: 'On-path attack (man-in-the-middle)', does: 'Sits between two parties so it can read or change their traffic, often set up by ARP poisoning, an evil twin or a rogue DHCP server.', harden: 'Encrypt traffic end to end (TLS, SSH, VPN) and check certificates; HSTS; mutual authentication; switch protections such as dynamic ARP inspection.',
    via: [{ on: 'ARP (no port)', how: 'ARP poisoning is the usual way onto the path inside a local network.' }, { on: 'TCP 21, 23, 80 (FTP, Telnet, HTTP)', how: 'Plaintext protocols like these can be read and changed in transit. TLS, SSH and SFTP stop that.' }] },
  { category: 'Network', name: 'ARP poisoning', does: 'Sends fake ARP replies on a local network, so other devices send the gateway\'s traffic to the attacker\'s MAC address.', harden: 'Dynamic ARP inspection (built on DHCP snooping); static ARP entries for key devices; encrypted protocols so captured traffic is useless.',
    via: [{ on: 'ARP (no port)', how: 'ARP works at layer 2 and has no port, so a firewall never sees it; the defense lives on the switch.' }] },
  { category: 'Network', name: 'Rogue DHCP server', does: 'Hands out addresses that name the attacker\'s machine as the gateway or DNS server, putting it in the path of the victims\' traffic.', harden: 'DHCP snooping, so only trusted switch ports may answer DHCP requests.',
    via: [{ on: 'UDP 67/68 (DHCP)', how: 'Clients broadcast their DHCP request to everyone on the network, so the first server to answer wins, real or not.' }] },
  { category: 'Network', name: 'MAC flooding', does: 'Fills a switch\'s MAC address table with fake addresses until it sends frames out of every port like a hub, so the attacker can capture them.', harden: 'Port security, which limits how many MAC addresses each port may learn; 802.1X.',
    via: [{ on: 'Ethernet (no port)', how: 'Pure layer 2: frames with made-up source MAC addresses, so there is no IP address or port to filter.' }] },
  { category: 'Network', name: 'MAC and IP spoofing', does: 'Fakes a source MAC or IP address to get past filters, pose as another device or hide who is attacking.', harden: 'Filtering at the edge that drops packets with impossible or internal source addresses; 802.1X; port security; dynamic ARP inspection.' },
  { category: 'Network', name: 'VLAN hopping', does: 'Reaches a VLAN it should not, by pretending to be a switch to form a trunk (switch spoofing) or by putting two VLAN tags on a frame (double tagging).', harden: 'Turn off automatic trunk negotiation; set user ports to access mode; move the native VLAN to an unused VLAN with no users on it.',
    via: [{ on: '802.1Q tags (no port)', how: 'Abuses 802.1Q, the tag that marks each frame\'s VLAN on a trunk link between switches.' }] },
  { category: 'Network', name: 'Lateral movement', does: 'After the first break-in, moves from host to host with stolen credentials and remote admin tools to reach valuable systems.', harden: 'Segmentation and microsegmentation; least privilege; separate admin accounts with MFA; jump servers; alerts on unusual internal logins.',
    via: [{ on: 'TCP 445 (SMB)', how: 'Copies tools to other Windows hosts and runs them remotely, often with stolen hashes (pass-the-hash).' }, { on: 'TCP 3389 (RDP)', how: 'Logs in to other Windows hosts with stolen accounts.' }, { on: 'TCP 22 (SSH)', how: 'Logs in to Linux servers with stolen keys or passwords.' }] },
  { category: 'Network', name: 'Data exfiltration', does: 'Copies stolen data out of the network, often in bulk at night or hidden inside allowed traffic.', harden: 'DLP; default-deny outbound (egress) rules; encrypt sensitive data at rest; alerts on unusual outbound volume.',
    via: [{ on: 'TCP 443 (HTTPS)', how: 'Encrypted uploads to cloud storage look like normal browsing unless DLP or TLS inspection sees inside.' }, { on: 'UDP 53 (DNS)', how: 'DNS tunneling slips data out a little at a time inside lookups.' }] },

  // ── Wireless and Bluetooth ──
  { category: 'Wireless and Bluetooth', name: 'Evil twin', does: 'Sets up a fake access point with the same name (SSID) as a real one, so devices connect to it and their traffic and logins pass through the attacker.', harden: 'WPA3-Enterprise with 802.1X, set to check the server\'s certificate; wireless intrusion prevention (WIPS); a VPN on untrusted Wi-Fi; training.' },
  { category: 'Wireless and Bluetooth', name: 'Rogue access point', does: 'An access point plugged into the company network without permission, by an employee or an attacker, opening a wireless way in around the firewall.', harden: '802.1X or port security on wired ports; disable unused ports; regular wireless surveys and WIPS.' },
  { category: 'Wireless and Bluetooth', name: 'Deauthentication attack', does: 'Sends forged deauthentication frames that knock devices off the Wi-Fi, to deny service or push them onto an evil twin.', harden: 'WPA3 or Protected Management Frames (802.11w), which reject forged deauthentication frames; WIPS.',
    via: [{ on: '802.11 frames (no port)', how: 'Deauthentication frames are not protected unless Protected Management Frames (802.11w) are on, so anyone can forge them.' }] },
  { category: 'Wireless and Bluetooth', name: 'Wireless jamming', does: 'Floods the radio channel with noise so no device can use the Wi-Fi, a denial of service.', harden: 'Find the source with a spectrum analyzer and remove it; wired links for critical systems; WIPS alerts.' },
  { category: 'Wireless and Bluetooth', name: 'Wi-Fi key cracking', does: 'Captures the Wi-Fi handshake and guesses the shared passphrase offline, or breaks old WEP or the WPS PIN.', harden: 'WPA3-Personal (SAE), which stops offline guessing; long passphrases; turn off WPS; WPA3-Enterprise for staff.',
    via: [{ on: 'WPA2-Personal (no port)', how: 'Only the four-way handshake of one device joining is needed. WPA3 replaces it with SAE, which resists offline guessing.' }] },
  { category: 'Wireless and Bluetooth', name: 'War driving', does: 'Drives or walks around with a wireless scanner to map networks, their names and their security, to pick targets.', harden: 'Strong Wi-Fi security (WPA3); keep the signal inside the building with power and antenna placement, checked by a site survey.' },
  { category: 'Wireless and Bluetooth', name: 'Bluejacking', does: 'Sends unwanted messages to nearby Bluetooth devices. Mostly a nuisance, but the message can carry a phishing link.', harden: 'Set Bluetooth to non-discoverable; turn it off when not needed.' },
  { category: 'Wireless and Bluetooth', name: 'Bluesnarfing', does: 'Takes data such as contacts, messages and files from a Bluetooth device without permission.', harden: 'Non-discoverable mode; refuse unknown pairing requests; patch devices; turn Bluetooth off when not needed.' },

  // ── Application and web ──
  { category: 'Application and web', name: 'SQL injection (SQLi)', does: 'Types SQL code into an input so the database runs it, letting the attacker read, change or delete data.', harden: 'Parameterized queries (prepared statements); input validation; a least-privilege database account; a WAF.',
    via: [{ on: 'TCP 443 (HTTPS)', how: 'Arrives in normal web requests and the app passes it on to its database, so closing the database port does not stop it.' }] },
  { category: 'Application and web', name: 'Cross-site scripting (XSS)', does: 'Plants a script in a website so it runs in other visitors\' browsers, where it can steal session cookies or change the page. Stored XSS is saved on the site; reflected XSS comes back from a crafted link.', harden: 'Encode output; validate input; a Content Security Policy; HttpOnly cookies so scripts cannot read them.',
    via: [{ on: 'TCP 443 (HTTPS)', how: 'The script rides in normal web pages and links, so a network firewall sees nothing wrong.' }] },
  { category: 'Application and web', name: 'Cross-site request forgery (CSRF)', does: 'Tricks a logged-in user\'s browser into sending a request they did not mean to, such as a transfer or password change, using the session cookie it already holds.', harden: 'Anti-CSRF tokens on forms; SameSite cookies; ask for the password again before sensitive actions.',
    via: [{ on: 'TCP 443 (HTTPS)', how: 'The forged request comes from the victim\'s own browser, cookies and all, so it looks like them.' }] },
  { category: 'Application and web', name: 'Server-side request forgery (SSRF)', does: 'Tricks a server into sending requests for the attacker, often to internal systems or to the cloud metadata service that holds credentials.', harden: 'Allow only listed destinations; validate URLs; block requests to internal and metadata addresses; segmentation.',
    via: [{ on: 'TCP 80 (HTTP)', how: 'Makes the server fetch internal addresses, such as the cloud metadata service at 169.254.169.254, which can hand out access keys.' }] },
  { category: 'Application and web', name: 'Command injection', does: 'Puts operating system commands into an input that the application passes to a shell, so the server runs them.', harden: 'Avoid calling a shell at all; validate input against an allow list; run the application with a least-privilege account.',
    via: [{ on: 'TCP 443 (HTTPS)', how: 'Arrives in a web form or API request, and the server then runs the attacker\'s command.' }] },
  { category: 'Application and web', name: 'Directory traversal', does: 'Uses ../ in a file path to climb out of the web folder and read files such as password or configuration files.', harden: 'Validate input and resolve the full path before using it; keep the web server locked to its own folder; least privilege for its account.',
    via: [{ on: 'TCP 443 (HTTPS)', how: 'Asks for paths such as ../../etc/passwd in an ordinary web request.' }] },
  { category: 'Application and web', name: 'Buffer overflow', does: 'Writes more data into a memory buffer than it can hold, overwriting the memory next to it to crash the program or run the attacker\'s code.', harden: 'Bounds checking and memory-safe languages; ASLR and DEP (no-execute memory); patching; input validation.' },
  { category: 'Application and web', name: 'Memory injection', does: 'Writes malicious code into another running program\'s memory (DLL injection is one kind), so it runs with that program\'s rights and blends in.', harden: 'EDR; patching; least privilege; an application allow list.' },
  { category: 'Application and web', name: 'Race condition (TOC/TOU)', does: 'Changes something in the gap between when a program checks it (time of check) and when it uses it (time of use), such as swapping a file after its permissions were checked.', harden: 'Secure coding: make the check and the use one locked (atomic) step, or check again at the moment of use.' },
  { category: 'Application and web', name: 'Privilege escalation', does: 'Gains more rights than were given. Vertical goes up (user to admin); horizontal reaches another user\'s data at the same level.', harden: 'Patching; least privilege; no standing admin rights; privileged access management (PAM); alerts on new admin accounts.' },
  { category: 'Application and web', name: 'Session hijacking', does: 'Steals or predicts a session token, usually the session cookie, and uses it to take over a logged-in session without the password.', harden: 'TLS everywhere; Secure and HttpOnly cookies; short session timeouts; a new session ID at every login.',
    via: [{ on: 'TCP 80 (HTTP)', how: 'A session cookie sent without TLS can be copied off the network and reused.' }] },

  // ── Passwords and credentials ──
  { category: 'Passwords and credentials', name: 'Brute force attack', does: 'Tries every possible password. Online against a login page, or offline against stolen password hashes, where nothing locks it out.', harden: 'Account lockout or throttling; long passwords; MFA; store passwords salted and with slow hashing (key stretching) so offline guessing takes too long.',
    via: [{ on: 'TCP 22 (SSH)', how: 'Bots try passwords on every SSH server they find on the internet, all day long.' }, { on: 'TCP 3389 (RDP)', how: 'Remote desktop open to the internet gets the same guessing, and is a common way in for ransomware.' }] },
  { category: 'Passwords and credentials', name: 'Dictionary attack', does: 'Tries words and passwords from a list of common and leaked passwords, much faster than trying every combination.', harden: 'Block common and breached passwords; account lockout; MFA.' },
  { category: 'Passwords and credentials', name: 'Password spraying', does: 'Tries one or two common passwords against many accounts, staying under each account\'s lockout limit.', harden: 'Block common passwords; MFA; alert when one source fails on many accounts; lockout by source as well as by account.',
    via: [{ on: 'TCP 443 (HTTPS)', how: 'A few common passwords are tried against many accounts on webmail, VPN and cloud sign-in pages.' }] },
  { category: 'Passwords and credentials', name: 'Credential stuffing', does: 'Tries username and password pairs leaked from other sites, betting that people reuse passwords.', harden: 'MFA; check new passwords against breached lists; password managers so every password is unique; rate limits and bot detection such as a CAPTCHA.',
    via: [{ on: 'TCP 443 (HTTPS)', how: 'Bots try leaked username and password pairs on website login pages.' }] },
  { category: 'Passwords and credentials', name: 'Rainbow table', does: 'Looks up stolen unsalted hashes in a huge precomputed table of hashes and passwords to reverse them almost instantly.', harden: 'Salt every password hash, which makes precomputed tables useless; key stretching.' },
  { category: 'Passwords and credentials', name: 'Pass-the-hash', does: 'Uses a stolen password hash directly to log in to other systems over NTLM, without ever cracking it.', harden: 'Turn off NTLM and use Kerberos; a unique local admin password on every machine; never sign in to ordinary PCs with admin accounts; EDR.',
    via: [{ on: 'TCP 445 (SMB)', how: 'The stolen NTLM hash is sent in place of the password to sign in to other Windows hosts over SMB.' }] },
  { category: 'Passwords and credentials', name: 'Replay attack (credential replay)', does: 'Captures valid login data or a token and sends it again later to be let in as that user.', harden: 'Timestamps and one-time values (nonces) so old messages are rejected; short-lived tokens; encryption such as TLS.' },
  { category: 'Passwords and credentials', name: 'Default credentials', does: 'Logs in with the factory username and password that was never changed, common on routers, cameras and IoT devices.', harden: 'Change every default password during setup; disable default accounts; scan your own devices for default logins.',
    via: [{ on: 'TCP 23 (Telnet)', how: 'Mirai logged in to cameras and routers with their factory passwords over Telnet.' }, { on: 'TCP 80, 443 (HTTP, HTTPS)', how: 'Router, camera and printer admin pages often still accept the factory login.' }, { on: 'UDP 161 (SNMP)', how: 'The default community string "public" lets anyone read the device\'s settings.' }] },

  // ── Cryptographic ──
  { category: 'Cryptographic', name: 'Downgrade attack', does: 'Forces a connection to use an older protocol version or a weaker cipher that the attacker can break.', harden: 'Turn off old protocol versions and weak cipher suites on servers and clients (TLS 1.2 and newer only); HSTS for websites.',
    via: [{ on: 'TCP 443 (HTTPS)', how: 'An on-path attacker tampers with the TLS handshake to force an old version or weak cipher the server still allows.' }] },
  { category: 'Cryptographic', name: 'SSL stripping', does: 'An on-path attacker turns the user\'s HTTPS connection into plain HTTP and reads everything, while still using HTTPS to the real site.', harden: 'HSTS (with preload), so browsers refuse plain HTTP for the site; send every request to HTTPS.',
    via: [{ on: 'TCP 80 (HTTP)', how: 'Works when the first visit starts on port 80 and is redirected; HSTS makes the browser go straight to 443.' }] },
  { category: 'Cryptographic', name: 'Collision attack', does: 'Finds two different inputs with the same hash, so a forged file or certificate passes a hash or signature check.', harden: 'Retire MD5 and SHA-1; use SHA-256 or stronger.' },
  { category: 'Cryptographic', name: 'Birthday attack', does: 'Uses the birthday paradox: finding any two inputs with matching hashes takes about the square root of the tries a brute force would need.', harden: 'Longer hash outputs (SHA-256 or stronger), so even the square root is far too many tries.' },

  // ── Physical ──
  { category: 'Physical', name: 'Physical brute force', does: 'Forces a way in by breaking doors, locks or windows, or by smashing hardware.', harden: 'Bollards, reinforced doors and strong locks; cameras and alarms; guards; locked racks and cable locks.' },
  { category: 'Physical', name: 'RFID cloning', does: 'Reads a badge\'s radio signal from close by and copies it to a new card that opens the same doors.', harden: 'Smart cards that use encryption (challenge and response) instead of plain proximity cards; badge plus PIN; RFID-blocking sleeves.' },
  { category: 'Physical', name: 'Environmental attack', does: 'Attacks power, cooling (HVAC) or fire suppression to damage equipment or force a shutdown.', harden: 'UPS and generators; redundant HVAC; environmental monitoring; restricted access to facility equipment; building control systems on their own network segment.' },
  { category: 'Physical', name: 'Tailgating (piggybacking)', does: 'Follows an authorized person through a secured door without badging in. Piggybacking is the same with the insider\'s consent.', harden: 'An access control vestibule (mantrap); turnstiles; guards; training to stop and challenge.' },
  { category: 'Physical', name: 'Shoulder surfing', does: 'Watches someone type a password or PIN, or reads their screen.', harden: 'Privacy screens; screens turned away from walkways and windows; cover keypads.' },
  { category: 'Physical', name: 'Dumpster diving', does: 'Searches the trash for documents, notes and old devices with useful information.', harden: 'Shred paper; locked disposal bins; sanitize or destroy drives before disposal.' },
  { category: 'Physical', name: 'Card skimming', does: 'A hidden reader on a card terminal or ATM copies card details.', harden: 'Tamper-evident seals; inspect terminals; chip and contactless payment instead of the magnetic stripe.' },
  { category: 'Physical', name: 'Infected USB drive (removable device)', does: 'Leaves malware-loaded USB drives where staff will find and plug them in, or uses a device that acts as a keyboard and types commands.', harden: 'Block USB storage by policy; turn off autorun; training never to plug in a found drive.' },

  // ── Systems, cloud and supply chain ──
  { category: 'Systems, cloud and supply chain', name: 'Zero-day', does: 'Exploits a flaw the vendor does not know about or has not fixed yet, so no patch or signature exists.', harden: 'Defense in depth; EDR that spots unusual behavior; segmentation; least privilege; WAF or IPS rules as a stopgap; patch as soon as a fix is out.' },
  { category: 'Systems, cloud and supply chain', name: 'Unpatched operating systems and apps', does: 'Uses a known, published flaw in an operating system or application that was never patched.', harden: 'Patch management backed by regular vulnerability scans; remove software you do not need.' },
  { category: 'Systems, cloud and supply chain', name: 'End-of-life and legacy systems', does: 'Attacks systems that no longer get security patches, so every new flaw stays open for good.', harden: 'Replace or upgrade them. If one must stay, isolate it on its own segment with compensating controls.',
    via: [{ on: 'TCP 445 (SMB)', how: 'Old Windows systems that still need SMB version 1 stay open to EternalBlue, the flaw WannaCry used.' }] },
  { category: 'Systems, cloud and supply chain', name: 'Firmware attack', does: 'Plants or exploits code in firmware such as UEFI, below the operating system, so it survives a reinstall.', harden: 'Secure Boot; signed firmware updates only; measured boot with a TPM; keep firmware patched.' },
  { category: 'Systems, cloud and supply chain', name: 'VM escape', does: 'Code inside a virtual machine breaks out to the hypervisor, reaching the host and every other VM on it.', harden: 'Patch the hypervisor; turn off VM to host features you do not need, such as shared folders and clipboard; keep sensitive workloads on separate hosts.' },
  { category: 'Systems, cloud and supply chain', name: 'Resource reuse', does: 'Memory or storage used by one VM or cloud customer is handed to another without being wiped, leaking the first one\'s data.', harden: 'Wipe resources before they are reused (the provider\'s job in the cloud); encrypt data at rest.' },
  { category: 'Systems, cloud and supply chain', name: 'Misconfiguration (including cloud)', does: 'Uses a setting left wrong, such as a storage bucket open to the internet, an exposed admin page or permissions that are too wide.', harden: 'Secure baselines and configuration management; automated checks such as a CASB; least privilege; know your side of the shared responsibility matrix.',
    via: [{ on: 'TCP 3306, 1433 (MySQL, MSSQL)', how: 'Databases left reachable from the internet with weak passwords are found by scanners within hours.' }, { on: 'TCP 443 (HTTPS)', how: 'Cloud storage left public can be read with plain web requests.' }] },
  { category: 'Systems, cloud and supply chain', name: 'Open service ports', does: 'Attacks services left listening that nobody needs, each one another way in.', harden: 'Disable services you do not need; a host firewall with default deny; scan your own network for open ports.',
    via: [{ on: 'TCP 23, 445, 3389 (Telnet, SMB, RDP)', how: 'The ports most often found open to the internet and attacked, along with database ports.' }] },
  { category: 'Systems, cloud and supply chain', name: 'Side loading', does: 'Installs mobile apps from outside the official app store, skipping its security checks.', harden: 'An MDM policy that blocks unknown sources; an allow list of approved apps.' },
  { category: 'Systems, cloud and supply chain', name: 'Jailbreaking and rooting', does: 'Removes the phone maker\'s restrictions, turning off built-in protections so any app can run with full rights.', harden: 'MDM that detects jailbroken or rooted phones and blocks them from company data.' },
  { category: 'Systems, cloud and supply chain', name: 'Supply chain attack', does: 'Breaks into a supplier, such as an MSP, a hardware maker or a software library, to reach all of its customers at once.', harden: 'Vendor assessments and a right to audit; an SBOM and package monitoring; hardware from trusted sources; least privilege, MFA and monitoring for MSP access.' },
  { category: 'Systems, cloud and supply chain', name: 'Malicious update', does: 'Compromises a vendor\'s update process so a trusted update installs malware.', harden: 'Verify code signatures; test updates before a wide rollout and roll out in stages; vendor assessments.' },
];
