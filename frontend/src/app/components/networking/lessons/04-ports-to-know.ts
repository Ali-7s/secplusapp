import { LessonBody } from '../networking.model';
import { exam, h, hSecure, list, mcq, p, pbq, recap, table, words } from './dsl';
import { PORT_NUMBERS, PORT_PAIRS } from './practice';

export const PORTS_TO_KNOW: LessonBody = {
  goals: [
    'Say in plain words what each common protocol does',
    'Group the common ports by job instead of memorizing a flat list',
    'Pair each insecure protocol with its secure replacement',
    'Use a few memory hooks for the numbers that always show up',
  ],
  blocks: [
    recap('A **port number**, or **network port**, tells a device which program the data is for, and each service **listens** on an agreed port. A **protocol** is an agreed set of rules (lesson 1). **Plaintext** means anyone watching can read it; **encryption** scrambles it so only the receiver can.'),
    words(
      ['Transport Layer Security (TLS)', 'The standard encryption used to secure other protocols. The S in Hypertext Transfer Protocol Secure (HTTPS) comes from it'],
      ['Secure version', 'The same protocol wrapped in encryption, usually on a different port'],
      ['Remote access', 'Controlling a computer or network device from somewhere else, over the network'],
      ['Directory', 'A central database of users, computers and groups that other systems check logins against'],
      ['STARTTLS', 'A way to start a conversation in plaintext and then switch on encryption before anything sensitive is sent'],
      ['Implicit TLS', 'Encryption from the very first byte, usually on its own dedicated port'],
      ['Virtual private network (VPN)', 'An encrypted tunnel across the internet into a private network (lesson 8)'],
    ),

    p('There is no way to work out a port number by reasoning. They are conventions everyone agreed on years ago, and you simply have to learn them. Two tricks make it far easier: learn them **by job** (about ten families instead of forty loose numbers), and always learn the **secure version next to the insecure one**.'),

    h('The ports, by job', { objective: '4.5', keep: 'Learn each port together with its job. The ones you will see constantly: 22 SSH, 25 SMTP, 53 DNS, 80 HTTP, 443 HTTPS, 3389 RDP.' }),
    p('Read the "What it does" column first: a port number is much easier to remember once you know what the protocol is for. The last column says whether it runs over **Transmission Control Protocol (TCP)**, **User Datagram Protocol (UDP)** or both, and why.'),
    p('**TCP or UDP?** TCP sets up a connection and resends anything lost, so it is the choice whenever everything must arrive complete and in order: logins, files, web pages, mail, database queries. That is most protocols, but not all, so do not answer TCP out of habit. UDP just sends, and a protocol picks it for one of four reasons:'),
    list(
      '**Its messages are tiny and simply sent again if lost:** name lookups, device monitoring, Wi-Fi logins, time checks',
      '**Late data is useless anyway:** the sound of a phone call',
      '**The device has no address yet** to open a connection from',
      '**It carries other connections** that already handle their own reliability: VPN tunnels',
    ),
    p('A protocol uses **both** when it has small messages and the occasional big one.'),
    table(
      ['Protocol', 'What it does', 'TCP or UDP'],
      [
        ['**Secure Shell (SSH)** `22`', 'Log in to another computer or device and type commands, encrypted. Also carries file transfers (SSH File Transfer Protocol, SFTP)', '**TCP**: every keystroke and every byte of a file must arrive, in order'],
        ['**Telnet** `23`', 'The old, plaintext way to do the same. Replace it with SSH', '**TCP**: keystrokes must arrive, in order, over one lasting connection'],
        ['**Remote Desktop Protocol (RDP)** `3389`', 'Windows Remote Desktop: see and control another Windows screen. A favorite target, so never expose it to the internet', '**TCP**: keystrokes, clicks and the session need reliable delivery'],
        ['**Virtual Network Computing (VNC)** `5900`', 'Virtual Network Computing: screen sharing that works on any operating system. Often weakly protected, so run it through SSH or a VPN', '**TCP**: screen updates and clicks must arrive in order'],
      ],
      { caption: 'Remote access' },
    ),
    table(
      ['Protocol', 'What it does', 'TCP or UDP'],
      [
        ['**Hypertext Transfer Protocol (HTTP)** `80`', 'Fetching web pages, in plaintext', '**TCP**: a page must arrive complete and in order'],
        ['**HTTPS** `443`', 'Fetching web pages, encrypted with TLS', '**TCP**: TLS breaks if a piece is lost or out of order'],
        ['**HTTP alternate** `8080`, **HTTPS alternate** `8443`', 'The same web protocols on a second number, often for admin pages, proxies and test sites', '**TCP**: the same protocols, so the same transport'],
      ],
      { caption: 'Web' },
    ),
    table(
      ['Protocol', 'What it does', 'TCP or UDP'],
      [
        ['**Simple Mail Transfer Protocol (SMTP)** `25`', 'Mail servers passing email to each other', '**TCP**: a back-and-forth dialogue, and the mail must arrive complete'],
        ['**SMTP submission** `587`, or `465`', 'Your mail app sending a new email to your mail server. 587 uses STARTTLS; 465 is encrypted from the start', '**TCP**: the whole message is handed over in a dialogue, and TLS needs TCP'],
        ['**Post Office Protocol 3 (POP3)** `110`, secure **Post Office Protocol 3 Secure (POP3S)** `995`', 'Downloading email from the server to one device', '**TCP**: every message must arrive whole'],
        ['**Internet Message Access Protocol (IMAP)** `143`, secure **Internet Message Access Protocol Secure (IMAPS)** `993`', 'Reading email that stays on the server, so every device sees the same inbox', '**TCP**: you stay connected while you work through your mail'],
      ],
      { caption: 'Email' },
    ),
    table(
      ['Protocol', 'What it does', 'TCP or UDP'],
      [
        ['**File Transfer Protocol (FTP)** `21` (and `20`)', 'The old way to transfer files. Logins and files travel in plaintext', '**TCP**: commands and files must arrive whole and in order'],
        ['**SFTP** `22`', 'File transfer inside SSH. Not the same as File Transfer Protocol Secure (FTPS)', '**TCP**: it runs inside SSH'],
        ['**FTPS** `989` and `990` (or `21`)', 'The old FTP wrapped in TLS encryption', '**TCP**: files must arrive whole, and TLS needs TCP'],
        ['**Trivial File Transfer Protocol (TFTP)** `69`', 'A tiny file transfer with no login and no encryption, used to load settings onto network gear', '**UDP**: kept tiny for booting devices, so it skips TCP and checks each block itself'],
        ['**Server Message Block (SMB)** `445`', 'Windows file and printer sharing. The old version, SMBv1, is dangerous', '**TCP**: reading and writing files needs every byte, in order'],
        ['**Remote procedure call (RPC)** `135`, **Network Basic Input/Output System (NetBIOS)** `137` to `139`', 'Older Windows services: Microsoft remote procedure call, and NetBIOS names and file sharing from before SMB ran alone on 445. Never let them reach the internet', 'RPC is **TCP**. NetBIOS uses **both**: name lookups (137) and short messages (138) are small UDP broadcasts, file sessions (139) are TCP'],
      ],
      { caption: 'File transfer' },
    ),
    table(
      ['Protocol', 'What it does', 'TCP or UDP'],
      [
        ['**Domain Name System (DNS)** `53`', 'Looking up the Internet Protocol (IP) address for a name like `www.example.com` (lesson 7)', '**Both**: UDP for one quick question and answer (just ask again if it is lost); TCP for big answers and for copying whole zones between servers'],
        ['**DNS over TLS (DoT)** `853`', 'DNS lookups inside TLS encryption, so nobody along the way can read or change them (lesson 7)', '**TCP**: TLS needs TCP'],
        ['**Dynamic Host Configuration Protocol (DHCP)** `67` and `68`', 'Handing out IP addresses automatically. The server uses 67, devices use 68 (lesson 7)', '**UDP**: a device with no address yet cannot open a connection, so it broadcasts'],
      ],
      { caption: 'Names and addresses' },
    ),
    table(
      ['Protocol', 'What it does', 'TCP or UDP'],
      [
        ['**Lightweight Directory Access Protocol (LDAP)** `389`, secure **Lightweight Directory Access Protocol Secure (LDAPS)** `636`', 'Looking things up in a **directory** (the central list of users and groups), and checking logins against it', '**TCP**: search results must arrive complete (and LDAPS adds TLS)'],
        ['**Kerberos** `88`', 'How Windows networks sign you in once and give you "tickets" to use other services', '**Both**: a ticket usually fits in one UDP packet; a big one switches to TCP'],
        ['**Remote Authentication Dial-In User Service (RADIUS)** `1812` and `1813`', 'A central login server that Wi-Fi, VPNs and switches ask "is this user allowed in?"', '**UDP**: one small request and one reply; the switch or access point just retries'],
        ['**Terminal Access Controller Access-Control System Plus (TACACS+)** `49`', 'A central login server for administrators of network devices. Encrypts the whole conversation', '**TCP**: every login and command check goes over a reliable connection'],
      ],
      { caption: 'Directory and sign-in' },
    ),
    table(
      ['Protocol', 'What it does', 'TCP or UDP'],
      [
        ['**Simple Network Management Protocol (SNMP)** `161` and `162`', 'Monitoring network devices (traffic, errors, temperature). Only version 3 is secure', '**UDP**: tiny polls that are repeated anyway, and alerts sent once and forgotten'],
        ['**Syslog** `514`', 'Sending log messages to a central log server. The encrypted version uses `6514`', '**UDP**: fire off a line and move on (a lost line is gone). 6514 is TCP, because TLS needs it'],
        ['**Network Time Protocol (NTP)** `123`', 'Keeping every device\'s clock in sync, which logs and logins depend on', '**UDP**: one small packet each way; TCP\'s resends would spoil the timing'],
      ],
      { caption: 'Management' },
    ),
    table(
      ['Protocol', 'What it does', 'TCP or UDP'],
      [
        ['**Border Gateway Protocol (BGP)** `179`', 'Border Gateway Protocol: the routers of internet providers telling each other which networks they can reach', '**TCP**: a route update must never be lost or reordered'],
      ],
      { caption: 'Routing' },
    ),
    table(
      ['Protocol', 'What it does', 'TCP or UDP'],
      [
        ['**Internet Key Exchange (IKE)** `500` and **NAT-T** `4500`', 'Setting up Internet Protocol Security (IPsec) VPN tunnels; 4500 lets them work through home routers (lesson 8)', '**UDP**: a few small setup messages it resends itself, and 4500 gives the tunnel ports a home router can rewrite'],
        ['**Layer 2 Tunneling Protocol (L2TP)** `1701` and **Point-to-Point Tunneling Protocol (PPTP)** `1723`', 'Older VPN types. L2TP needs IPsec added for encryption. PPTP is broken: do not use it', 'L2TP is **UDP**: the connections inside the tunnel handle their own reliability. PPTP\'s 1723 is **TCP**: it is the control connection'],
        ['**OpenVPN** `1194` and **WireGuard** `51820`', 'Modern VPN software (these are their default ports)', '**UDP**, for the same tunnel reason. OpenVPN can fall back to TCP where UDP is blocked; WireGuard cannot'],
      ],
      { caption: 'VPN and tunnels' },
    ),
    table(
      ['Protocol', 'What it does', 'TCP or UDP'],
      [
        ['**Structured Query Language (SQL) servers**: Microsoft `1433`, **Oracle** `1521`, **MySQL** `3306`, **PostgreSQL** `5432`', 'Programs talking to databases. Only the servers that need them should reach these ports', '**TCP**: a query and every row of its answer must arrive, over a session that stays signed in'],
      ],
      { caption: 'Databases' },
    ),
    table(
      ['Protocol', 'What it does', 'TCP or UDP'],
      [
        ['**Session Initiation Protocol (SIP)** `5060` (and `5061` with TLS)', 'Setting up internet phone calls (voice over IP, VoIP)', '**Both**: small setup messages over UDP; TCP for big ones, and for 5061, because TLS needs it'],
        ['**Secure Real-time Transport Protocol (SRTP)** `5004`', 'The sound of the call itself, encrypted. SIP only sets the call up', '**UDP**: sound that arrives late is useless, so it is never resent'],
      ],
      { caption: 'Voice' },
    ),
    table(
      ['Protocol', 'What it does', 'TCP or UDP'],
      [
        ['**Modbus** `502`', 'Reading and setting values on factory controllers (programmable logic controllers, PLCs). No login and no encryption', '**TCP**: a command to a running machine must arrive complete'],
        ['**Real Time Streaming Protocol (RTSP)** `554`', 'A video recorder pulling the live stream from an IP camera', '**TCP**: play and pause commands over a session that stays open'],
        ['**Message Queuing Telemetry Transport (MQTT)** `1883`, secure `8883`', 'Small sensors and smart devices reporting to a central hub. 8883 adds TLS', '**TCP**: one lasting connection that delivers readings in order'],
        ['**Network News Transfer Protocol (NNTP)** `119`', 'Network News Transfer Protocol: old Usenet discussion groups', '**TCP**: whole articles must arrive complete'],
      ],
      { caption: 'Extras (rarely on the exam)' },
    ),

    h('Insecure to secure: learn them in pairs', { objective: '4.5', keep: 'Learn the ports in pairs: Telnet 23 to SSH 22, HTTP 80 to HTTPS 443, FTP 21 to SFTP 22, LDAP 389 to LDAPS 636.' }),
    p('Many old protocols send everything, passwords included, in plaintext. Each has a secure replacement, and the exam loves asking "which protocol should replace this one?"'),
    table(
      ['Plaintext (avoid)', 'Secure replacement', 'How it is secured'],
      [
        ['Telnet `23`', 'SSH `22`', 'An encrypted session, and logins with keys instead of only passwords'],
        ['HTTP `80`', 'HTTPS `443`', 'The same web traffic wrapped in TLS'],
        ['FTP `21`', 'SFTP `22` or FTPS `990`', 'SFTP runs inside SSH. FTPS wraps FTP in TLS'],
        ['POP3 `110`', 'POP3S `995`', 'TLS from the start'],
        ['IMAP `143`', 'IMAPS `993`', 'TLS from the start'],
        ['SMTP `25`', 'SMTP Secure (SMTPS) `465`, or STARTTLS on `587`', 'Encrypted from the start, or switched to encryption with STARTTLS'],
        ['LDAP `389`', 'LDAPS `636`', 'Directory lookups wrapped in TLS'],
        ['SNMPv1 and SNMPv2c `161`', 'SNMPv3 `161`', 'Adds real logins and encryption. The old versions use a shared password called a "community string", sent in plaintext'],
        ['Syslog `514`', 'Syslog over TLS `6514`', 'Encrypted, reliable log delivery'],
        ['Real-time Transport Protocol (RTP) `5004` (call audio)', 'SRTP `5004`', 'The same stream of sound, encrypted and checked for tampering'],
        ['TFTP `69`', 'SFTP or Secure Copy Protocol (SCP)', 'TFTP has no login and no encryption at all'],
        ['VNC `5900`', 'VNC inside SSH `22` or a VPN', 'The screen-sharing session travels inside an encrypted tunnel'],
      ],
    ),

    h('Memory hooks', { objective: '4.5', keep: 'Use any hook that makes a number stick; you do not need all of them.' }),
    list(
      '**The rising run.** 22 SSH, 23 Telnet, 25 SMTP, 53 DNS, 80 HTTP, 110 POP3, 123 NTP, 143 IMAP, 161 SNMP, 389 LDAP, 443 HTTPS, 445 SMB, 3389 RDP. Say it out loud a few times: the numbers go up in order.',
      '**22 and 23 are neighbors.** SSH (22) is the secure replacement for Telnet (23).',
      '**Mail goes out on 25 and comes in on 110 or 143.** The secure versions of the incoming ones both live in the 990s: POP3S is 995 and IMAPS is 993.',
      '**80 is the open web, 443 is the locked web** (the S in HTTPS).',
      '**DHCP: server 67, client 68.** The server gets the lower number.',
      '**SNMP: 161 asks, 162 tells.** A monitoring server asks devices questions on 161, and devices send unprompted alerts (called **traps**) on 162.',
      '**LDAPS is 636,** a number that reads the same backwards. **RADIUS is 1812 and 1813.** **TACACS+ is a lone 49.**',
      '**DNS 53 uses both UDP and TCP.** UDP for everyday lookups, TCP for big answers and for copying whole sets of records between DNS servers.',
    ),
    exam('Expect two kinds of question: a port given and the protocol asked for (or the other way round), and a firewall scenario such as "allow secure web and block plaintext email retrieval" where you choose the ports. Also expect "which protocol should replace Telnet or FTP?"'),

    pbq('Try it: name the port', PORT_NUMBERS, { intro: 'Answer without scrolling up.' }),
    pbq('Try it: replace the plaintext protocol', PORT_PAIRS),

    h('Practice it', { objective: '4.5', keep: 'Ports stick through short, repeated practice on several days, not through rereading.' }),
    p('Memorizing needs repetition, not reading. Short rounds on several days in a row work far better than one long session.'),
    {
      type: 'cta',
      to: '/ports',
      icon: 'fitness_center',
      label: 'Open the Ports trainer and drill one small set at a time',
      note: 'It splits these ports into sets by job (remote access, web, email and so on), with a memory hook for each port. Each round asks five ways: port to name, name to port, TCP or UDP, the secure replacement, and which port a situation needs. It tracks how well you know each port and asks about the weak ones most.',
    },
    {
      type: 'cta',
      to: '/lessons/build-network',
      query: { part: '3', lab: 'ports' },
      icon: 'settings_ethernet',
      label: 'Then use them: write a company\'s firewall rules by port number',
      note: 'The Ports and protocols scenario in the network lab (lesson 11) names only the program or protocol, such as "SSH" or "the email app reads new mail". You pick the protocol and port from a bare list of numbers, then run the traffic to see what you got right.',
    },

    hSecure('How to secure it: protocols and ports', { objective: '4.5', keep: 'Use the encrypted protocol and switch the plaintext one off, and keep management ports (SSH, RDP, SNMP) off the internet.' }),
    list(
      '**Use the encrypted version and switch off the plaintext one.** On every device, turn off Telnet, FTP, plain HTTP admin pages and old SNMP, and use SSH, SFTP, HTTPS and SNMPv3 instead.',
      '**Keep management ports off the internet.** SSH, RDP, SNMP and database ports should only be reachable from administrators\' networks, through a VPN, or through a **jump server** (one locked-down computer that administrators must go through, lesson 8).',
      '**Block what you do not use at the firewall, in both directions.** Blocking unexpected outgoing traffic (called **egress filtering**) also catches malware trying to contact its owner on odd ports.',
      '**Hunt for old leftovers.** Common ones: SMBv1, SNMP still using the default community string "public", FTP that allows anonymous logins, and TFTP.',
      '**Watch for surprises.** Alert on connections from the internet to risky ports such as 23, 445 or 3389.',
    ),
  ],
  check: [
    mcq(
      'An administrator must replace Telnet for managing routers. Which protocol and port should they use?',
      'SSH on TCP 22',
      ['SFTP on TCP 21', 'HTTP on TCP 80', 'SNMP on UDP 161'],
      'SSH is the encrypted replacement for Telnet and uses TCP 22. SFTP is for file transfer, HTTP is plaintext web traffic and SNMP is for monitoring.',
    ),
    mcq(
      'Which pair shows a plaintext email-reading protocol and its encrypted replacement?',
      'IMAP on 143 and IMAPS on 993',
      ['SMTP on 25 and POP3 on 110', 'HTTP on 80 and IMAPS on 993', 'POP3 on 110 and IMAP on 143'],
      'IMAP (143) is plaintext and IMAPS (993) is the same protocol inside TLS. The other pairs mix unrelated protocols or pair two plaintext ones.',
    ),
    mcq(
      'Which ports does DHCP use?',
      'UDP 67 for the server and UDP 68 for the client',
      ['TCP 67 for the server and TCP 68 for the client', 'UDP 53 for the server and UDP 123 for the client', 'UDP 161 for the server and UDP 162 for the client'],
      'DHCP runs over UDP. The server listens on 67 and devices use 68. Port 53 is DNS, 123 is NTP, and 161 and 162 are SNMP.',
    ),
    mcq(
      'Which protocol sends encrypted directory lookups over port 636?',
      'LDAPS',
      ['LDAP', 'Kerberos', 'RADIUS'],
      'LDAP uses 389 in plaintext. LDAPS wraps the same directory protocol in TLS on 636. Kerberos is 88 and RADIUS is 1812 and 1813.',
    ),
  ],
};
