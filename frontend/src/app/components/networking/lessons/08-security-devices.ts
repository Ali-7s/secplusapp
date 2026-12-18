import { LessonBody } from '../networking.model';
import { analogy, exam, examPbqs, h, hSecure, list, mcq, p, pbq, recap, table, trap, tryIt, words } from './dsl';
import { FIREWALL_GUIDED, FIREWALL_PLACEMENT, FIREWALL_TRACE, WIFI_SETUP } from './practice';

export const SECURITY_DEVICES: LessonBody = {
  goals: [
    'Read a firewall rule list from the top and predict what happens to a packet',
    'Tell packet-filter, stateful and next-generation firewalls and a web application firewall (WAF) apart',
    'Explain where a screened subnet sits and why public servers go there',
    'Describe what proxies, load balancers and jump servers do',
    'Explain remote-access and site-to-site virtual private networks (VPNs), read an Internet Protocol Security (IPsec) configuration, and rank the Wi-Fi security standards',
    'Read host firewall rules and security logs, and recognize common attack patterns in them',
  ],
  blocks: [
    recap('Packets carry source and destination **Internet Protocol (IP) addresses** (lesson 2) and **port numbers** (lesson 4). Transmission Control Protocol (TCP) sets up a **connection** with a handshake before data flows (lesson 3). **Encryption** scrambles data so only the receiver can read it (lesson 1).'),
    words(
      ['Firewall', 'A device or program that checks traffic against a list of rules and allows or blocks it'],
      ['Rule', 'One line in a firewall\'s list: which source, which destination, which port, and allow or block'],
      ['Implicit deny', 'The hidden last rule: anything not allowed by an earlier rule is blocked'],
      ['Stateful', 'Remembering conversations, so replies to a conversation you started are let back in automatically'],
      ['Intrusion detection system (IDS) / intrusion prevention system (IPS)', 'Intrusion detection / prevention system: watches traffic for signs of attack. An IDS alerts, an IPS also blocks'],
      ['Zone', 'A part of the network with one level of trust, such as "internet", "public servers" or "internal"'],
      ['Screened subnet (demilitarized zone, DMZ)', 'A buffer zone between the internet and the inside network, for servers the public must reach'],
      ['Edge (internet edge)', 'Where the company network meets the internet. The edge router and the edge firewall sit there'],
      ['Proxy', 'A go-between that makes requests on someone else\'s behalf'],
      ['VPN', 'Virtual private network: an encrypted tunnel across an untrusted network such as the internet'],
      ['Tunnel', 'Traffic wrapped inside other traffic, so it can cross a network as if it were a private link'],
      ['Service set identifier (SSID)', 'The name a Wi-Fi network broadcasts, the one you pick from the list'],
      ['Multifactor authentication (MFA)', 'Multifactor authentication: proving who you are with two different things, such as a password plus a phone code'],
      ['Inline / passive', 'Inline means traffic flows through a device, so it can block. Passive means it only receives a copy'],
      ['Shadowed rule', 'A rule that can never take effect, because a broader rule above it catches the same traffic first'],
      ['Beaconing', 'Malware contacting its owner\'s server at regular intervals for instructions'],
      ['Exfiltration', 'Stolen data being sent out of the network'],
    ),

    h('Firewalls: the rule-based guard', { objective: '4.5', keep: 'A firewall checks its rules from the top and the first match wins. Anything not allowed is blocked (implicit deny), so specific rules go first.' }),
    p('A **firewall** sits where traffic passes and checks each packet against a list of **rules**. Each rule names a **source** (where the traffic comes from), a **destination** (where it is going), a **port and protocol** (which service), and an **action**: allow or deny (block).'),
    p('Three facts decide what happens to any packet:'),
    list(
      'The firewall reads the rules **from the top down**.',
      'The **first rule that matches wins**, and the rest are ignored for that packet.',
      'If nothing matches, the packet is **blocked**. This hidden final rule is called **implicit deny**.',
    ),
    table(
      ['#', 'Source', 'Destination', 'Port', 'Action'],
      [
        ['1', 'Any', 'Web server `10.0.1.10`', 'TCP 443', 'Allow'],
        ['2', 'Admin PC `10.0.5.20`', 'Any', 'TCP 22', 'Allow'],
        ['3', 'Any', 'Any', 'Any', 'Deny (implicit)'],
      ],
      { caption: 'A tiny rule list. Anyone may reach the web server over Hypertext Transfer Protocol Secure (HTTPS, 443), the admin PC may use Secure Shell (SSH, 22) to anything, and everything else is blocked.', mono: [0] },
    ),
    analogy('A bouncer with a list, reading from the top. "Rule 1: anyone with a ticket for the concert hall, let in. Rule 2: the manager, let in anywhere." The bouncer stops at the first line that fits the person in front of them. If no line fits, they do not get in.'),
    trap('**Order matters.** If an "allow everything" rule sits above a more specific "block Telnet" rule, the block never happens, because the first match wins. Specific rules go **first** and broad rules go **last**.'),

    pbq('Try it: write your first firewall rules', FIREWALL_GUIDED, {
      given: 1,
      intro: 'Rule 1 is done for you. Fill in rules 2 to 4 the same way: source, destination, protocol and port, allow or block.',
    }),
    pbq('Try it: trace the packets', FIREWALL_TRACE, {
      intro: 'For each connection, stop at the first rule where everything matches.',
    }),

    h('Reading rule lists the way exams write them', { objective: '4.5', keep: 'Every rule says where from (source), where to (destination), which port and protocol, and whether to allow or deny. Read a list from the top down.' }),
    p('Real firewalls, routers and exam questions all write rules a little differently. Once you know these few words, every rule list reads the same way:'),
    table(
      ['You see', 'It means'],
      [
        ['**permit** or **allow**, **deny** or **drop**', 'Let the traffic through, or block it'],
        ['**any**, or `0.0.0.0/0`', 'Any address at all'],
        ['A protocol of **ip** or **all**', 'Every protocol, not just TCP or User Datagram Protocol (UDP). It also matches ping and everything else'],
        ['**TCP and UDP**, or two rules for one service', 'Some services use both, such as Domain Name System (DNS, 53) and Kerberos (88)'],
        ['One address, or an address with `/32`', 'Exactly one device'],
        ['A block such as `/23` or `/30`', 'A range of addresses (lesson 2). Exam answers often use the smallest block that covers exactly the devices named'],
        ['**implicit deny**, or **deny ip any any**', 'The hidden last rule that blocks everything not allowed above it'],
        ['Applied **inbound** on an interface', 'The list checks traffic arriving through that connection of the router or firewall'],
        ['Applied **outbound** on an interface', 'The list checks traffic leaving through that connection, for example toward a server network'],
      ],
    ),
    p('Two more ideas come up in almost every rule question:'),
    list(
      '**Shadowed rules.** If a broad rule sits above a narrower one, the narrower rule can never be reached, because every packet it would match was already caught above. A "deny the lobby kiosks" rule placed under an "allow the whole building" rule is shadowed: it does nothing.',
      '**Logging the final deny.** Some firewalls do not log what their built-in implicit deny blocks. When every blocked attempt must appear in the log, you add your own "deny any to any" rule at the very bottom with logging switched on. Other firewalls log the built-in deny, and then no extra rule is needed. Exam questions tell you which.',
    ),

    h('Kinds of firewall', { objective: '3.2', keep: 'Stateless filters judge each packet alone; stateful firewalls track connections so replies get in automatically; next-generation and web application firewalls understand the application itself.' }),
    p('Firewalls differ in how much they understand about the traffic:'),
    list(
      'A **packet filter** (also called **stateless**) judges each packet on its own, by addresses, ports and protocol, with no memory. It is fast and simple, but it does not know whether a packet is a reply to something you asked for, so you have to write extra rules for replies.',
      'A **stateful** firewall also keeps a **state table**: a list of the conversations currently open. When your laptop starts a connection to a website, the firewall notes it, and the website\'s replies are recognized as part of that conversation and let back in automatically. Traffic from the internet that nobody asked for has no entry, so it is blocked.',
      'A **next-generation firewall (NGFW)** is stateful and also understands **which application** the traffic belongs to (not just which port), **which user** sent it, and what the content is. It usually includes an **IPS** (below) and can decrypt and inspect encrypted traffic (**Transport Layer Security (TLS) inspection**).',
      'A **web application firewall (WAF)** sits in front of a website and reads the actual web requests, blocking attacks aimed at the website itself, such as **Structured Query Language (SQL) injection** (sneaking database commands into a form) and **cross-site scripting** (sneaking malicious script into a page).',
      'A **host-based firewall** runs on one device and protects just that device, even when it is on an untrusted network like hotel Wi-Fi.',
    ),
    table(
      ['Firewall type', 'Looks at', 'Remembers conversations?'],
      [
        ['Packet filter (stateless **packet filtering**)', 'Addresses, ports, protocol', 'No'],
        ['Stateful', 'The same, plus the state table', 'Yes'],
        ['Next-generation (NGFW)', 'Also applications, users and content', 'Yes'],
        ['Web application firewall (WAF)', 'The contents of web requests', 'Yes, for web traffic'],
        ['Host-based', 'Traffic to and from one device', 'Usually yes'],
      ],
    ),
    p('Why does a stateless filter need extra rules for replies? When a server downloads an update, it uses a random high (ephemeral) port for its side, say 51514, and the reply comes back **to** that port. A stateless list has no memory of the request, so to let replies in it must allow incoming traffic to the whole range 1024 to 65535. But that rule also lets in **new** connections to any high port, such as Remote Desktop on 3389. A stateful firewall avoids this, because it only lets in replies to conversations it saw start. In cloud networks, the subnet-level **network access control lists (ACLs)** are usually stateless, while **security groups** on each server are stateful.'),

    h('Host-based firewalls: inbound and outbound', { objective: '2.5', keep: 'A firewall on the device itself has inbound and outbound rules. Tight outbound rules stop a hacked server from calling out.' }),
    p('A firewall running on the device itself has one extra column in its rules: **direction**. **Inbound** rules control connections other devices open **to** this device. **Outbound** rules control connections this device starts **itself**. The address in each rule is the device at the other end, often called the **remote address**.'),
    p('Outbound rules matter more than people expect. A web server only needs to answer visitors, so it should allow inbound HTTPS and almost nothing outbound (perhaps only its time server). Then, if an attacker breaks in and plants a **web shell** (a small malicious script on a hacked web server that lets them run commands through a web page), it cannot download more tools or contact the attacker\'s computer.'),
    p('On Linux the host firewall is often written as **iptables** rules, which look cryptic but follow the same ideas:'),
    table(
      ['Part of the rule', 'What it means'],
      [
        ['`-P INPUT DROP`', 'The default policy: drop any incoming packet that no rule accepts (the implicit deny)'],
        ['`-A INPUT ...`', 'Add a rule to the list for incoming traffic. `OUTPUT` is the list for outgoing traffic'],
        ['`-m conntrack --ctstate ESTABLISHED,RELATED -j ACCEPT`', 'Accept replies to conversations already open. This one rule makes the firewall stateful'],
        ['`-i lo`', 'Traffic on the loopback interface: the device talking to itself (127.0.0.1)'],
        ['`-s 203.0.113.0/24`', 'Only packets from this source'],
        ['`-p tcp --dport 22`', 'Only TCP packets to destination port 22'],
        ['`-j ACCEPT`, `-j DROP`, `-j REJECT`', 'Let it in; throw it away silently; or throw it away and send an error back'],
      ],
      { mono: [0] },
    ),
    p('Windows Defender Firewall uses exactly the same ideas through a settings screen, with separate inbound and outbound rule lists.'),

    h('IDS and IPS, and where devices go', { objective: '3.2', keep: 'An IDS watches and alerts; an IPS sits in the traffic path and blocks. Signatures catch known attacks, anomaly detection catches unusual behavior.' }),
    p('Related to firewalls are **IDS** and **IPS** (intrusion detection and intrusion prevention systems). They watch traffic for signs of attack, using known attack patterns (**signatures**) or unusual behavior. An IDS only **alerts** someone; an IPS can **block** too. Where you put them depends on that difference:'),
    list(
      'An IPS must be **inline**: the traffic flows **through** it, so it can stop a bad packet. The risk is that if it fails or misjudges, real traffic stops too.',
      'An IDS can be **passive**: it gets a **copy** of the traffic and can never disrupt it. The copy comes from a **network test access point** (TAP, a small device on a cable that copies everything passing through) or a **mirror port** (also called a **Switched Port Analyzer (SPAN)** port: a switch setting that copies another port\'s traffic to it).',
    ),
    p('A few more devices often appear in "where does it go?" questions:'),
    table(
      ['Device', 'What it is', 'Usual place'],
      [
        ['VPN concentrator', 'A device that ends many remote-access VPN connections at once, a kind of **remote access server (RAS)**', 'At the edge, often in the screened subnet, since the internet must reach it'],
        ['Honeypot', 'A decoy system that looks valuable, to attract and study attackers', 'Wherever you expect attackers to probe, such as the screened subnet for public-facing attacks'],
        ['Security information and event management (SIEM)', 'A system that collects logs from everything and raises alerts (lesson 10)', 'With the internal servers, where every segment can send it logs'],
        ['WAF', 'A firewall for web requests', 'Inline, directly in front of the web servers'],
        ['Jump server', 'The one locked-down door for administrators', 'In the management network, next to what it manages'],
      ],
    ),

    h('Where firewalls sit: zones and the screened subnet', { objective: '3.2', keep: 'Public servers go in a screened subnet (DMZ) between the internet and the internal network, so a hacked web server cannot reach staff PCs directly.' }),
    p('Networks are divided into **zones** by how much they are trusted: the internet (not trusted at all), servers the public must reach (somewhat trusted), and the internal network (trusted). Firewalls enforce the rules where zones meet.'),
    p('The place where the company network meets the internet is called the **edge** (or **internet edge**). The **edge router** connects the company to its internet provider, and the **edge firewall** is the first firewall that traffic from the internet meets: the external firewall in the picture below.'),
    p('Public-facing servers, such as a website, mail server or public DNS, must be reachable from the internet. But you do not want them sitting next to your staff PCs and databases, because a public server is the most likely thing to be hacked. So they go in a **screened subnet**: a buffer zone with a firewall on each side. Its older name, still widely used, is **DMZ** (demilitarized zone).'),
    {
      type: 'flow',
      caption: 'If the public web server is broken into, the attacker is still outside the internal firewall.',
      nodes: [
        { label: 'Internet', sub: 'Not trusted', tone: 'danger' },
        { label: 'External (edge) firewall', sub: 'Lets only web, mail and DNS traffic in', tone: 'accent' },
        { label: 'Screened subnet (DMZ)', sub: 'Public web server, mail server, public DNS', tone: 'warn' },
        { label: 'Internal firewall', sub: 'Allows only specific traffic from the screened subnet inward', tone: 'accent' },
        { label: 'Internal network', sub: 'Staff, databases and file servers: trusted', tone: 'safe' },
      ],
    },
    p('A cheaper version uses **one firewall with three connections** (internet, inside and screened subnet), sometimes called a three-legged firewall.'),
    p('Applications are often split into **tiers** too. A classic **three-tier** web application has a web or load balancer tier facing the internet, an application tier behind it, and a database tier behind that. Each tier may only talk to the one next to it, so a hacked web server cannot reach the database directly. In the cloud, the same idea is built with one subnet per tier and the provider\'s firewall rules between them.'),
    p('Firewall performance-based questions (PBQs) love special-purpose networks. The exhibit always gives you their ports, but you need to know what the pieces are:'),
    table(
      ['Network', 'What the pieces are, and the usual rule'],
      [
        ['**Industrial: operational technology (OT), industrial control systems (ICS) and supervisory control and data acquisition (SCADA)**', 'A **programmable logic controller (PLC)** is a small rugged computer that controls a machine; a **human-machine interface (HMI)** is the operator\'s screen; a **historian** stores process data. Protocols such as Modbus (port 502) have no security of their own. **Usual rule:** Isolate completely. Allow programming only from one engineering workstation, and only the data flows that are needed.'],
        ['**Card payments (cardholder data environment, CDE)**', 'The **cardholder data environment**: every system that stores or handles card numbers. The **Payment Card Industry Data Security Standard (PCI DSS)** standard requires it to be isolated. **Usual rule:** Only the payment application reaches the card database, and it talks only to the payment processor.'],
        ['**Medical devices**', 'Patient monitors, pumps and scanners, often running old systems that cannot be patched. **Usual rule:** Isolate, allow only their specific data flows, block internet access, and log everything.'],
        ['**Voice (voice over IP, VoIP)**', '**Session Initiation Protocol (SIP)** sets up calls (signaling, 5060, or 5061 with TLS) for desk phones, the office phone system (a **private branch exchange (PBX)**) and **video teleconferencing (VTC)**. **Real-time Transport Protocol (RTP)** carries the actual audio (media), on UDP 5004 by default; **Secure Real-time Transport Protocol (SRTP)** is encrypted RTP. **Usual rule:** Phones reach only the call manager, provisioning and time servers.'],
        ['**Cameras (Internet of Things, IoT)**', 'A **network video recorder (NVR)** pulls each IP camera\'s live stream (Real Time Streaming Protocol, RTSP, port 554) and stores it. **Usual rule:** Only the recorder reaches the cameras, and the cameras reach nothing.'],
      ],
    ),

    h('Proxies, load balancers and jump servers', { objective: '3.2', keep: 'A proxy makes requests on behalf of clients, a load balancer spreads traffic across servers, and a jump server is the single hardened way in for administrators.' }),
    table(
      ['Device', 'Sits in front of', 'What it does'],
      [
        ['Forward proxy', 'Your users', 'Your users reach the internet through it. It can block bad sites, keep copies of popular pages, and log activity'],
        ['Reverse proxy', 'Your servers', 'Visitors from the internet reach the proxy, which passes requests to the real servers behind it. It hides them, can handle their encryption, and can include a WAF'],
        ['Load balancer', 'A group of identical servers', 'Spreads visitors across the servers and skips any that are unhealthy, so the site stays up even if one server fails'],
        ['Jump server (bastion host)', 'Sensitive systems', 'One locked-down computer that administrators must log in to first, before reaching important servers. One door to guard instead of many'],
      ],
    ),
    analogy('A forward proxy is like a personal assistant who makes calls for you: the other side only sees the assistant. A reverse proxy is like a company\'s receptionist: callers only ever talk to the receptionist, who passes messages to the right person inside.'),

    h('VPNs: a private tunnel over a public network', { objective: '3.2', keep: 'A VPN wraps traffic in an encrypted tunnel across an untrusted network: site-to-site joins offices, remote access connects one user.' }),
    p('A **VPN** (virtual private network) wraps traffic in an encrypted **tunnel**, so it can cross an untrusted network such as the internet or café Wi-Fi as safely as if it were a private cable. Anyone watching sees only scrambled data going to the VPN server. There are two main shapes:'),
    table(
      ['Type', 'Connects', 'Typical use'],
      [
        ['Remote-access VPN', 'One person\'s device to the company network', 'Working from home or a hotel'],
        ['Site-to-site VPN', 'Two whole networks, through a VPN box at each end', 'Linking a branch office to headquarters'],
      ],
    ),
    list(
      '**IPsec** is a common VPN technology that encrypts whole packets. It uses a setup protocol called **Internet Key Exchange** (IKE, UDP 500) to agree on encryption keys, and a protocol called **Encapsulating Security Payload (ESP)** to carry the encrypted data. **TLS VPNs** use the same encryption as HTTPS on port 443, so they get through almost any firewall. **Layer 2 Tunneling Protocol (L2TP)** needs IPsec added for encryption, and **Point-to-Point Tunneling Protocol (PPTP)** is old and broken.',
      'A **full tunnel** sends **all** of the user\'s traffic through the VPN, so the company\'s security checks still apply to everything. A **split tunnel** sends only company traffic through the VPN and everything else straight to the internet. That saves bandwidth, but that other traffic skips the company\'s protections.',
    ),
    p('Four practical details for firewall rules around VPNs:'),
    list(
      '**ESP has no port.** ESP is its own protocol (IP protocol number 50), not TCP or UDP, so a firewall rule allows "ESP" or "protocol 50" rather than a port number.',
      '**Network address translation (NAT) changes that.** When a home router or other NAT device sits between the two ends, ESP is wrapped inside **UDP 4500** so it survives the address swapping. This is **NAT traversal (NAT-T)**. So remote users need UDP 500 (IKE) and UDP 4500; two gateways with public addresses and no NAT between them need UDP 500 and ESP.',
      '**Some tunnels do not encrypt.** **Generic Routing Encapsulation (GRE)** wraps one packet inside another so it can cross a network, such as to carry routing traffic between sites, but it adds no encryption. Run it inside IPsec when the link crosses the internet.',
      '**VPN users get an inside address.** Once connected, each remote user is given an address from a **VPN client address pool** (for example 10.99.0.0/24). Firewall rules for what VPN users may reach use that pool as the source.',
    ),
    p('VPN PBQs often show a gateway\'s settings and ask you to fix the weak ones. Here is what each setting means and what to pick:'),
    table(
      ['Setting', 'What to choose, and why'],
      [
        ['**IKE version**', '**Pick:** IKEv2. **Avoid:** IKEv1, especially aggressive mode. IKEv2 is newer and sturdier. IKEv1 aggressive mode exposes information an attacker can use to guess the shared key.'],
        ['**Authentication**', '**Pick:** Certificates. **Avoid:** Pre-shared keys. A pre-shared key is one password both ends share; certificates are unique to each gateway and can be revoked.'],
        ['**Encryption**', '**Pick:** AES-256-GCM (or AES-128-GCM). **Avoid:** Data Encryption Standard (DES), 3DES. Galois/Counter Mode (GCM) encrypts and also checks the data was not altered. DES and 3DES are outdated.'],
        ['**Integrity (hash)**', '**Pick:** Secure Hash Algorithm 256 (SHA-256) or SHA-384. **Avoid:** Message Digest 5 (MD5), SHA-1. MD5 and SHA-1 are broken.'],
        ['**Diffie-Hellman (DH) group**', '**Pick:** 14 or higher, or elliptic curve groups 19 and 20. **Avoid:** Groups 1, 2 and 5. DH is how the two ends agree on a secret key over an open network. Low groups use numbers small enough to break.'],
        ['**IPsec protocol**', '**Pick:** ESP. **Avoid:** Authentication Header (AH) on its own. AH proves the packet was not changed but does **not** encrypt it. ESP encrypts.'],
        ['**Mode**', '**Pick:** Tunnel. **Avoid:** Transport, when original addresses must be hidden. Tunnel mode wraps the whole original packet, addresses included, inside a new one. Transport mode keeps the original IP header. Site-to-site VPNs use tunnel mode.'],
        ['**Perfect forward secrecy (PFS)**', '**Pick:** On, with a strong DH group. **Avoid:** Off. PFS makes fresh keys for each session, so one stolen key cannot decrypt other sessions.'],
      ],
    ),

    h('Wi-Fi basics', { objective: '4.1', keep: 'Use WPA3 (or WPA2 with AES); Enterprise mode gives each user their own login through 802.1X. Watch for evil twins and rogue access points.' }),
    p('A wireless **access point** broadcasts a network name, called the **SSID**, and connects Wi-Fi devices to the wired network (lesson 5). Wi-Fi travels through the air, so **anyone nearby can capture it**. That is why encryption is essential. The security standards, from worst to best:'),
    table(
      ['Standard', 'Verdict', 'Why'],
      [
        ['Open (no password)', 'Unsafe', 'Nothing is encrypted'],
        ['Wired Equivalent Privacy (WEP)', 'Broken', 'Can be cracked in minutes'],
        ['Wi-Fi Protected Access (WPA) with Temporal Key Integrity Protocol (TKIP)', 'Outdated', 'A stopgap fix for WEP, now also weak'],
        ['Wi-Fi Protected Access 2 (WPA2) with Advanced Encryption Standard (AES)', 'Good', 'Strong encryption (AES). Its weakness: an attacker can record the moment a device joins (the **handshake**) and then guess the password offline, trying millions of words without being noticed'],
        ['Wi-Fi Protected Access 3 (WPA3) with Simultaneous Authentication of Equals (SAE)', 'Best', 'A new joining method (**SAE**) that stops offline guessing, keeps old traffic safe even if the password leaks later, and protects the control messages Wi-Fi devices send each other'],
      ],
    ),
    p('Each standard comes in two modes:'),
    list(
      '**Personal** mode: everyone uses one shared password, a **pre-shared key (PSK)**. Simple, but one leaked password exposes everyone, and removing one person means changing it for all.',
      '**Enterprise** mode: each person logs in with their own username and password or certificate, checked by a central login server (**Remote Authentication Dial-In User Service (RADIUS)**, lesson 4) using **802.1X**. One person\'s access can be removed without affecting anyone else.',
    ),
    p('A few more Wi-Fi settings appear in configuration PBQs:'),
    list(
      '**Extensible Authentication Protocol (EAP) methods.** Enterprise mode logs people in with **EAP**, a family of login methods. **EAP-TLS** uses a certificate on both the device and the server, with no passwords at all, and is the strongest. **Protected Extensible Authentication Protocol (PEAP)** and **EAP-TTLS** protect a username and password inside an encrypted tunnel, and only the server needs a certificate.',
      '**Protected Management Frames (PMF, 802.11w).** Signs the control messages Wi-Fi devices send each other, so fake "disconnect" messages (deauthentication attacks) are ignored. WPA3 requires it.',
      '**Enhanced Open, or Opportunistic Wireless Encryption (OWE).** Encrypts traffic on an open network that has no password, such as guest Wi-Fi, so people nearby cannot read each other\'s traffic.',
      '**Captive portal.** The web page a guest network shows before it lets you online ("accept the terms").',
    ),
    p('The Wi-Fi attacks to know:'),
    list(
      '**Evil twin**: an attacker\'s access point copying the name of a real network, so devices join it instead.',
      '**Rogue access point**: any access point plugged into the network without permission, often by an employee wanting better signal.',
      '**Deauthentication attack**: sending fake "disconnect" messages to knock devices off the network, often to capture the handshake when they rejoin.',
      '**Jamming**: drowning out the radio signal so nobody can connect.',
      '**Wi-Fi Protected Setup (WPS) attack**: guessing the short PIN of the "push button" setup feature (WPS) found on many routers.',
    ),
    exam('"Which control stops an attacker setting up an access point with your company\'s network name?" A **wireless intrusion prevention system (WIPS)**, plus 802.1X with certificate checking. "Which Wi-Fi mode gives each user their own login?" Enterprise mode (802.1X with RADIUS).'),
    pbq('Try it: set up three wireless networks', WIFI_SETUP),

    pbq('Try it: place the servers, pick the firewall', FIREWALL_PLACEMENT),
    tryIt(['computing-resources', 'Survey the office']),

    h('Reading security logs: what attacks look like', { objective: '2.4', keep: 'Read logs for a pattern: many ports from one source is a scan, many failed logins on one account is brute force, one password tried on many accounts is spraying.' }),
    p('Firewalls, IDS sensors, proxies and login servers all write logs, and a common PBQ hands you log excerpts and asks what each one shows. You are reading for a **pattern**. These are the ones to recognize, each with a short example of how it looks:'),
    {
      type: 'logs',
      items: [
        {
          pattern: 'One source, **one target**, hundreds of different ports in seconds', is: '**Port scan**: mapping what is open on one machine',
          source: 'Firewall log',
          log: [
            '10:02:01 DENY  TCP 198.51.100.23 -> 203.0.113.10:21',
            '10:02:01 ALLOW TCP 198.51.100.23 -> 203.0.113.10:22',
            '10:02:01 DENY  TCP 198.51.100.23 -> 203.0.113.10:23',
            '10:02:01 DENY  TCP 198.51.100.23 -> 203.0.113.10:25',
            '10:02:02 DENY  TCP 198.51.100.23 -> 203.0.113.10:80',
            '... 995 more ports on 203.0.113.10 in 5 seconds',
          ],
        },
        {
          pattern: 'One source, **one port**, hundreds of different targets', is: '**Sweep**: hunting for every machine running one service (for example Server Message Block (SMB) on 445)',
          source: 'Firewall log',
          log: [
            '10:14:07 DENY TCP 198.51.100.23 -> 203.0.113.1:445',
            '10:14:07 DENY TCP 198.51.100.23 -> 203.0.113.2:445',
            '10:14:07 DENY TCP 198.51.100.23 -> 203.0.113.3:445',
            '10:14:08 DENY TCP 198.51.100.23 -> 203.0.113.4:445',
            '... 250 more, one per address, every one on port 445',
          ],
        },
        {
          pattern: 'Huge numbers of synchronize (SYN) messages from many sources, almost no completed handshakes', is: '**SYN flood**: a denial of service attack',
          source: 'Firewall session log',
          log: [
            '10:30:00 SYN 192.0.2.14 -> 203.0.113.80:443 half-open',
            '10:30:00 SYN 198.51.100.201 -> 203.0.113.80:443 half-open',
            '10:30:00 SYN 192.0.2.97 -> 203.0.113.80:443 half-open',
            '10:30:00 SYN 198.51.100.8 -> 203.0.113.80:443 half-open',
            '... 48,000 a second, from thousands of addresses',
            '10:30:05 ALERT half-open=52114 on 203.0.113.80 (normal: 40)',
          ],
        },
        {
          pattern: 'Small connections to the same internet address at regular intervals (every 60 seconds, say), day and night', is: '**Beaconing**: malware checking in with the attacker\'s server, called **command and control (C2)**',
          source: 'Firewall log',
          log: [
            '01:00:00 ALLOW TCP 10.0.2.44 -> 192.0.2.66:443 bytes=312',
            '01:01:00 ALLOW TCP 10.0.2.44 -> 192.0.2.66:443 bytes=309',
            '01:02:00 ALLOW TCP 10.0.2.44 -> 192.0.2.66:443 bytes=312',
            '01:03:00 ALLOW TCP 10.0.2.44 -> 192.0.2.66:443 bytes=311',
            '... every 60 seconds, all night and all weekend',
          ],
        },
        {
          pattern: 'A huge outbound transfer at an odd hour from a server that normally sends little', is: '**Data exfiltration**: stolen data being sent out',
          source: 'Firewall log',
          log: [
            '(10.0.5.20 is the HR database server)',
            'Mon 11:20 ALLOW TCP 10.0.5.20 -> 192.0.2.30:443 sent=2 MB',
            'Tue 10:47 ALLOW TCP 10.0.5.20 -> 192.0.2.30:443 sent=3 MB',
            'Wed 03:12 ALLOW TCP 10.0.5.20 -> 198.51.100.9:443 sent=18.4 GB',
          ],
        },
        {
          pattern: 'A workstation trying to send email (port 25) to hundreds of internet servers, blocked', is: '**Spam-sending malware**, caught by egress filtering',
          source: 'Firewall log',
          log: [
            '(10.0.3.51 is a staff PC, not the mail server)',
            '09:15:02 DENY TCP 10.0.3.51 -> 192.0.2.25:25',
            '09:15:02 DENY TCP 10.0.3.51 -> 198.51.100.40:25',
            '09:15:03 DENY TCP 10.0.3.51 -> 192.0.2.188:25',
            '09:15:03 DENY TCP 10.0.3.51 -> 198.51.100.77:25',
            '... 640 mail servers in 10 minutes',
          ],
        },
        {
          pattern: 'Many passwords tried against **one** account', is: '**Brute force**. If it ends with a success, the account is compromised',
          source: 'Login server log',
          log: [
            '22:01:04 FAIL    login user=jsmith src=198.51.100.77',
            '22:01:05 FAIL    login user=jsmith src=198.51.100.77',
            '22:01:05 FAIL    login user=jsmith src=198.51.100.77',
            '... 2,400 failures for jsmith in 20 minutes',
            '22:21:38 SUCCESS login user=jsmith src=198.51.100.77',
          ],
        },
        {
          pattern: '**One** common password tried once against **many** accounts', is: '**Password spraying**: slow and spread out, to avoid account lockouts',
          source: 'Login server log',
          log: [
            '06:00:01 FAIL login user=aadams src=192.0.2.140',
            '06:00:02 FAIL login user=bbrown src=192.0.2.140',
            '06:00:03 FAIL login user=ccheng src=192.0.2.140',
            '06:00:04 FAIL login user=dpatel src=192.0.2.140',
            '... 400 accounts, one try each; the next round starts an hour later',
          ],
        },
        {
          pattern: 'The same user logging in from two places too far apart for the time between them', is: '**Impossible travel**: someone else is using the account',
          source: 'Sign-in log',
          log: [
            '08:02 SUCCESS login user=mgarcia src=203.0.113.45 location=Chicago, US',
            '08:41 SUCCESS login user=mgarcia src=198.51.100.62 location=Singapore',
            '(39 minutes apart, about 15,000 km)',
          ],
        },
        {
          pattern: 'Thousands of DNS lookups for long, random-looking subdomains', is: '**DNS tunneling**: data hidden inside DNS queries (lesson 7)',
          source: 'DNS server log',
          log: [
            '14:20:01 query TXT ujzdegxdncf32epf3dhodzdocis2jh.sync-cdn.example src=10.0.2.44',
            '14:20:01 query TXT tlgmxgedn73u55xtplpft7v4seh2kv.sync-cdn.example src=10.0.2.44',
            '14:20:02 query TXT j72ceuvw75efr6edt4sywb5wkh7qxm.sync-cdn.example src=10.0.2.44',
            '14:20:02 query TXT ipzz7fk4zri3r2wyojfljooa7lqsaj.sync-cdn.example src=10.0.2.44',
            '... 4,000 an hour, every name new, all under sync-cdn.example',
          ],
        },
        {
          pattern: 'Big DNS replies flooding in that the victim never asked for', is: '**DNS amplification**: a reflected denial of service (lesson 7)',
          source: 'Firewall log',
          log: [
            '11:05:00 UDP 192.0.2.53:53 -> 203.0.113.80:61001 DNS reply bytes=3412',
            '11:05:00 UDP 198.51.100.53:53 -> 203.0.113.80:52210 DNS reply bytes=3398',
            '11:05:00 UDP 192.0.2.211:53 -> 203.0.113.80:40177 DNS reply bytes=3420',
            '... 90,000 a second, from thousands of DNS servers',
            '(203.0.113.80 sent no DNS queries at all)',
          ],
        },
      ],
    },
    tryIt(['malicious-activity', 'Indicators of malicious activity: a day of logs'], ['investigation-data', 'Hunt through a night of events']),

    hSecure('How to secure it: firewalls, Wi-Fi and VPNs', { objective: '4.1', keep: 'Block by default in both directions, keep rules tidy with specific ones first, use WPA3 with WPS turned off, and protect every admin login.' }),
    {
      type: 'harden',
      title: 'Harden a firewall',
      items: [
        { action: 'Block by default, in both directions', why: 'Block everything and allow only what is needed. Rules on outgoing traffic (**egress** rules) stop malware contacting its owner and stop data leaving.' },
        { action: 'Keep the rule list clean', why: 'Remove "allow anything to anything" rules, old and duplicate rules, and rules nobody can explain. Every rule should have a reason and an owner, and the list should be reviewed regularly.' },
        { action: 'Put specific rules before general ones, and log what gets blocked', why: 'Rule order decides the outcome. Logs of blocked traffic reveal scans and attacks.' },
        { action: 'Protect the firewall\'s own admin login', why: 'Change the default admin account, require MFA, allow admin logins only from an admin network, and turn off plaintext admin pages.' },
        { action: 'Update the firewall\'s software promptly', why: 'Firewalls and VPN boxes face the internet, so attackers target their flaws as soon as they are announced.' },
        { action: 'Use stateful inspection, an IPS, and anti-spoofing', why: 'Block packets claiming impossible source addresses (lesson 2) and traffic matching known attacks.' },
        { action: 'Send logs to a central system, keep the clock in sync, and control changes', why: 'So alerts and investigations work. Back up the settings, and make rule changes through an approval process (**change management**) so nobody weakens a rule by accident.' },
      ],
    },
    {
      type: 'harden',
      title: 'Harden Wi-Fi',
      items: [
        { action: 'Use WPA3 (or at least WPA2 with AES), and Enterprise mode where you can', why: 'Personal logins through 802.1X can be removed one at a time, and there is no shared password to leak.' },
        { action: 'Use a long, unique passphrase in Personal mode', why: 'It is exactly what an offline guessing attack has to find.' },
        { action: 'Turn off WPS, WEP and TKIP', why: 'WPS PINs can be guessed, and the others are broken or outdated.' },
        { action: 'Put guests on their own network name and virtual local area network (VLAN), with client isolation', why: 'Guests get the internet only, and **client isolation** stops guest devices from reaching each other.' },
        { action: 'Change default admin passwords and turn off admin access from the internet', why: 'Default logins on routers and access points are scanned for constantly.' },
        { action: 'Use a wireless intrusion detection system (WIDS) or wireless intrusion prevention system (WIPS), and do a site survey', why: 'To spot rogue access points and evil twins. A **site survey** (measuring the signal around the building) helps set the power so the signal does not spill far outside.' },
        { action: 'Do not rely on hiding the network name', why: 'A "hidden" SSID still appears in the radio traffic, and free tools reveal it instantly. It is not security.' },
      ],
    },
    {
      type: 'harden',
      title: 'Harden VPNs',
      items: [
        { action: 'Require MFA and use strong encryption', why: 'Use modern setups (IKEv2 or TLS). Retire PPTP and weak setups such as one shared password for every user.' },
        { action: 'Update VPN boxes quickly', why: 'They face the internet and are heavily targeted.' },
        { action: 'Limit what VPN users can reach', why: 'After login, give people access only to what they need, not the whole network, and choose between full and split tunnel on purpose.' },
        { action: 'Log connections and alert on odd behavior', why: 'Logins from unexpected countries or at strange hours are a sign of a stolen password.' },
      ],
    },
    examPbqs('security-devices'),
  ],
  check: [
    mcq(
      'A firewall has these rules in order: 1) Allow any to any, 2) Deny TCP 23 to any. A user tries Telnet. What happens?',
      'It is allowed, because the first matching rule wins',
      ['It is denied, because specific rules always override general ones', 'It is denied, because Telnet is blocked by default', 'The firewall asks the administrator'],
      'Firewalls read rules from the top and stop at the first match. Rule 1 matches everything, so rule 2 is never reached. Specific rules must come first.',
    ),
    mcq(
      'Where should a public web server be placed to limit the damage if it is broken into?',
      'In a screened subnet (DMZ) between two firewalls',
      ['On the internal network next to the database', 'Outside any firewall, directly on the internet', 'On the same VLAN as the staff PCs'],
      'A screened subnet keeps public servers away from the internal network, so a compromise does not give direct access inside.',
    ),
    mcq(
      'Which Wi-Fi security standard uses SAE to stop offline password guessing and also protects Wi-Fi control messages?',
      'WPA3',
      ['WEP', 'WPA with TKIP', 'WPA2 Personal'],
      'WPA3 replaces the old joining handshake with SAE. WEP and TKIP are broken or outdated, and a captured WPA2 Personal handshake can be guessed offline.',
    ),
    mcq(
      'Which VPN setting sends only company traffic through the tunnel and everything else directly to the internet?',
      'Split tunnel',
      ['Full tunnel', 'Site-to-site tunnel', 'Port mirroring'],
      'A split tunnel saves bandwidth but lets that other traffic skip the company\'s security controls, which is why many organizations prefer a full tunnel.',
    ),
  ],
};
