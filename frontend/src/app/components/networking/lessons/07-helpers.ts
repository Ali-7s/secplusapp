import { LessonBody } from '../networking.model';
import { analogy, exam, examPbqs, h, hSecure, list, mcq, p, pbq, recap, secure, table, trap, tryIt, words } from './dsl';
import { DNS_ORDER, HELPERS_SYMPTOMS } from './practice';

export const HELPERS: LessonBody = {
  goals: [
    'Say what Dynamic Host Configuration Protocol (DHCP), Domain Name System (DNS), Address Resolution Protocol (ARP), Internet Control Message Protocol (ICMP) and network address translation (NAT) each do, in one sentence each',
    'Walk through getting an address (DHCP) and looking up a name (DNS) step by step',
    'Explain how ARP works and why ARP poisoning is possible',
    'Explain NAT and port address translation (PAT), and why NAT is not a firewall',
    'Name the attack that targets each helper and the defense that stops it',
  ],
  blocks: [
    recap('A device needs an **Internet Protocol (IP) address**, a **subnet mask** and a **default gateway** (lesson 2). Data on the local network is delivered by **media access control (MAC) address**, and a **broadcast** reaches every device on the local network (lessons 2 and 5). **Private addresses** are never sent across the internet (lesson 2).'),
    words(
      ['DHCP', 'The service that hands out IP addresses and settings to devices automatically'],
      ['Lease', 'How long a device may keep the address DHCP gave it before renewing'],
      ['DNS', 'The internet\'s phone book: turns names like www.example.com into IP addresses'],
      ['Domain name', 'A human-friendly name for something on the internet, such as example.com'],
      ['Resolver', 'The DNS server your device asks. It finds the answer for you and remembers it'],
      ['Cache', 'A short-term memory of recent answers, so the same question is not asked twice'],
      ['ARP', 'The protocol that finds the MAC address belonging to an IP address on the local network'],
      ['ICMP', 'The network\'s messenger: error reports and the "are you there?" test used by ping'],
      ['NAT', 'A router swapping private addresses for its public address on the way out, and back again'],
      ['PAT', 'The kind of NAT that lets many devices share one public address, by also swapping port numbers'],
      ['Rogue', 'Unauthorized: a device or server set up by an attacker or without permission'],
      ['Unicast', 'A message sent to one specific address, as opposed to a broadcast to everyone'],
      ['DHCP relay', 'A router feature that forwards DHCP requests to a server on another network (also called IP helper)'],
      ['On-path attack', 'An attacker secretly sitting between two devices so their traffic flows through the attacker'],
      ['Zone', 'All the DNS records one organization is in charge of, such as every name under example.com'],
      ['Zone transfer', 'A secondary DNS server copying every record of a zone from the primary, over Transmission Control Protocol (TCP) 53'],
    ),

    p('Before your computer can load a single web page, a handful of quiet **helper protocols** have to do their jobs. You never see them, but almost every local network attack on the exam is an abuse of one of them. Here is the cast:'),
    table(
      ['Helper', 'The question it answers', 'Port', 'Typically attacked by'],
      [
        ['DHCP', '"What IP address, mask, gateway and DNS server should I use?"', 'User Datagram Protocol (UDP) 67 and 68', 'Fake DHCP servers, and draining all the addresses'],
        ['DNS', '"What IP address belongs to this name?"', 'UDP and TCP 53', 'Fake answers, hijacked records, hiding data in lookups'],
        ['ARP', '"Which MAC address owns this IP address on my network?"', 'None (works directly on the local network)', 'ARP poisoning'],
        ['ICMP', '"Can you reach this device? What went wrong?"', 'None (rides directly on IP)', 'Floods, and mapping a network'],
        ['NAT', '"Can many private devices share one public address?"', 'None (a router feature)', 'Not attacked as such, but often mistaken for a firewall'],
      ],
    ),

    h('DHCP: getting an address', { objective: '3.2', keep: 'DHCP hands a device its IP address, mask, gateway and DNS server in four steps: Discover, Offer, Request, Acknowledge (DORA). DHCP snooping stops rogue DHCP servers.' }),
    p('A device that has just joined a network has no IP address yet, and it cannot talk properly without one. **DHCP** (Dynamic Host Configuration Protocol) solves this. A DHCP server on the network (often built into the router) hands out an address, the subnet mask, the default gateway and the DNS server to use, all at once. The address is a **lease**: the device may keep it for a set time (say 8 hours) and must renew it to keep using it.'),
    p('The exchange has four steps, remembered as **Discover, Offer, Request, Acknowledge (DORA)**.'),
    {
      type: 'sequence',
      title: 'DHCP: Discover, Offer, Request, Acknowledge',
      steps: [
        {
          from: 'New device', to: 'Everyone (broadcast)', label: 'Discover',
          note: 'The device has no address and does not know where the DHCP server is, so it **broadcasts** to the whole local network: "Is there a DHCP server out there?" It uses the special source address `0.0.0.0` ("I have no address yet") and the destination `255.255.255.255` ("everyone").',
        },
        {
          from: 'DHCP server', to: 'Device', label: 'Offer',
          note: 'A server replies with an offer: "How about `192.168.1.50`, mask `255.255.255.0`, gateway `192.168.1.1` and DNS server `192.168.1.1`, for 8 hours?"',
        },
        {
          from: 'Device', to: 'Everyone (broadcast)', label: 'Request',
          note: 'The device accepts: "I will take that one." It broadcasts this too, so any other server that made an offer knows it was not chosen.',
        },
        {
          from: 'DHCP server', to: 'Device', label: 'Acknowledge',
          note: 'The server confirms, and the lease begins. The device will try to renew it halfway through the lease.',
        },
      ],
    },
    p('Two details complete the picture:'),
    list(
      '**After the acknowledge**, a careful device checks that no other machine is already using the address (it sends an ARP question for it, explained below) before it starts using it. If someone answers, it declines the address and asks again.',
      '**Renewing** works differently from joining. Halfway through the lease the device sends its renewal request straight to the server it already knows, as a **unicast**: a message to one specific address, instead of a broadcast to everyone.',
    ),
    p('**What if the DHCP server is on another network?** Broadcasts never cross a router (lesson 5), so a Discover sent on a user virtual local area network (VLAN) cannot reach a server on the server network. The fix is a **DHCP relay agent** (on Cisco routers, the "IP helper" setting): the router interface on the user VLAN hears the broadcast and forwards it as a unicast to the DHCP server, adding its own address so the server knows which network the device is on and which pool of addresses (the **scope**) to hand out from. The server\'s replies come back the same way. One DHCP server can then serve every VLAN.'),
    p('Notice the weakness: the device takes the **first** offer it gets, from anyone. That leads to two attacks:'),
    list(
      '**Rogue DHCP server.** An attacker runs their own DHCP server and answers first. They hand out a gateway or DNS server that points to the attacker\'s own machine, so victims send their traffic through the attacker. That is an **on-path attack** (an attacker secretly sitting in the middle of a conversation).',
      '**DHCP starvation.** The attacker pretends to be thousands of new devices (using fake MAC addresses) and requests every address the server has, so real devices cannot get one. Often this is followed by a rogue server to "help" them.',
    ),
    secure('Turn on **DHCP snooping** on the switches. You tell the switch which ports lead to the real DHCP server; DHCP offers arriving on any other port are dropped, and the number of requests from one port is limited. Also use **port security** and **802.1X** (lesson 5) so unknown devices never get on the network, and watch for DHCP servers that should not exist.', 'Stopping rogue DHCP'),

    h('DNS: turning names into addresses', { objective: '2.4', keep: 'DNS turns names into IP addresses (A record for IPv4, AAAA for IPv6, mail exchanger (MX) for mail). DNS poisoning sends users to fake sites; DNSSEC lets answers be checked.' }),
    p('People remember names; computers need numbers. A **domain name** like `www.example.com` is easy to type, but to connect, your device needs the IP address behind it. **DNS** (Domain Name System) is the internet\'s phone book: you give it a name, and it gives you the address.'),
    p('Your device does not search the whole internet itself. It asks one DNS server, called a **resolver** (usually provided by your router or your internet service provider, ISP), and the resolver does the legwork. The resolver keeps recent answers in a **cache** (a short-term memory) so it can answer the same question instantly next time. Each answer comes with a **time to live (TTL)**: how many seconds it may be remembered before it must be looked up again.'),
    p('Before it asks the resolver at all, a computer checks its own **hosts file**: a short local list of names and addresses (`C:\\Windows\\System32\\drivers\\etc\\hosts` on Windows, `/etc/hosts` on Linux). An entry there wins over DNS, so malware sometimes edits it to send a name to the wrong address.'),
    p('Names are read from right to left, like an address from country down to house: `.com` is the top level, `example.com` is a domain inside it, and `www.example.com` is one name inside that domain. A full lookup walks down that tree:'),
    {
      type: 'sequence',
      title: 'A DNS lookup, step by step',
      steps: [
        {
          from: 'Laptop', to: 'Resolver', label: 'www.example.com?',
          note: 'The laptop asks its resolver for the address. If the resolver already has the answer in its cache, it replies immediately and the rest of these steps are skipped.',
        },
        {
          from: 'Resolver', to: 'Root server', label: 'Where is .com?',
          note: 'The resolver starts at the top of the tree. A **root server** does not know the answer, but it knows which servers are in charge of **.com**.',
        },
        {
          from: 'Resolver', to: '.com server', label: 'Where is example.com?',
          note: 'The server for `.com` (called a top-level domain or **TLD** server) replies with the servers in charge of `example.com`.',
        },
        {
          from: 'Resolver', to: 'example.com server', label: 'Address of www?',
          note: 'The server in charge of example.com is called its **authoritative** server, because it holds the real records. It answers `www.example.com = 203.0.113.80` (an address reserved for examples like this lesson).',
        },
        {
          from: 'Resolver', to: 'Laptop', label: 'Answer, with a TTL',
          note: 'The resolver hands the address back to the laptop and caches it until the TTL runs out. The laptop can now connect to that IP address.',
        },
      ],
    },
    pbq('Try it: put the lookup in order', DNS_ORDER),
    p('DNS holds several kinds of **record** (entry), each mapping a name to a different kind of information:'),
    table(
      ['Record', 'What it maps'],
      [
        ['`A` and `AAAA`', 'A name to an Internet Protocol version 4 (IPv4) address (A) or an Internet Protocol version 6 (IPv6) address (AAAA)'],
        ['`CNAME`', 'A name to another name (a nickname, or alias)'],
        ['`MX`', 'A domain to the mail servers that receive its email'],
        ['`NS`', 'A domain to the name servers that are in charge of it'],
        ['`PTR`', 'An IP address back to a name (a "reverse" lookup)'],
        ['`TXT`', 'Free text. Used to publish email security settings, such as the Sender Policy Framework (SPF), DomainKeys Identified Mail (DKIM) and Domain-based Message Authentication, Reporting and Conformance (DMARC), and to prove you own a domain'],
      ],
    ),
    p('DNS was designed when the internet was a friendly place, so it trusts answers easily. The main attacks:'),
    list(
      '**Cache poisoning.** The attacker gets a fake answer stored in a resolver\'s cache, so everyone using that resolver is sent to the attacker\'s site when they type the real name.',
      '**DNS hijacking.** Changing which DNS server a device or router uses, or changing the domain\'s records at the **registrar** (the company where the domain name was bought).',
      '**DNS tunneling.** Hiding stolen data or secret commands inside DNS lookups, because firewalls almost always let DNS through.',
      '**Amplification attacks.** The attacker sends small lookups with the victim\'s address faked as the sender. The servers send much larger answers to the victim, flooding them.',
      '**Zone transfer leaks.** A DNS server that hands its whole zone to anyone gives an attacker a list of your systems in one request (next part).',
      '**Subdomain takeover.** A **dangling** CNAME still points to a cloud service name the company has stopped using. Whoever registers that name next controls what the company\'s subdomain shows.',
      '**Lookalike domains.** **Typosquatting** registers misspellings of real names (`exmaple.com`) to catch typing mistakes, and **pharming** redirects users from the real site to a fake one.',
    ),
    secure('**Domain Name System Security Extensions (DNSSEC)** adds digital signatures to DNS records, so a resolver can tell a forged answer from a real one. **DNS over HTTPS (DoH)**, on port 443, and **DNS over TLS (DoT)**, on port 853, encrypt lookups so others cannot see or change them. Also: allow zone transfers only to your own named servers, do not answer lookups for strangers on the internet (no "open recursion"), patch DNS servers, limit how many answers one source can get, block known malicious domains (**DNS filtering**, or a **sinkhole** that sends them nowhere), and log lookups to spot tunneling.', 'Securing DNS'),
    tryIt(['malicious-activity', 'DNS attacks: find where the lie comes from']),

    h('Zone transfers: when DNS switches to TCP', { objective: '2.4', keep: 'A zone transfer copies every record from the primary DNS server to a secondary, over TCP 53; ordinary lookups use UDP 53. Allow transfers only to your own secondaries, because an open one hands an attacker a map of your network.' }),
    p('A **zone** is all the DNS records one organization is in charge of, such as every name under `example.com`. No company trusts one server with it, because if that server fails, every name in the zone stops working. So it runs a **primary** DNS server, which holds the master copy and is where changes are made, and one or more **secondary** servers that keep copies and answer lookups too. A **zone transfer** is how a secondary gets its copy: it asks the primary for the whole zone.'),
    {
      type: 'sequence',
      title: 'A zone transfer, step by step',
      steps: [
        {
          from: 'Secondary DNS', to: 'Primary DNS', label: 'Has the zone changed?',
          note: 'Every zone has a **serial number** that goes up each time a record changes. Every so often the secondary asks for it with a small lookup and compares it with the serial of its own copy.',
        },
        {
          from: 'Primary DNS', to: 'Secondary DNS', label: 'Serial 2026121502',
          note: 'That is higher than the serial of the secondary\'s copy, so its copy is out of date.',
        },
        {
          from: 'Secondary DNS', to: 'Primary DNS', label: 'Send the whole zone (TCP 53)',
          note: 'The secondary opens a **TCP** connection to port 53 and asks for a **full zone transfer (AXFR)**; an **incremental zone transfer (IXFR)** asks only for the changes. A zone can hold thousands of records, far too many for one UDP packet, and a copy with a piece missing is worse than none. TCP delivers every record, in order, and resends anything lost.',
        },
        {
          from: 'Primary DNS', to: 'Secondary DNS', label: 'Every record',
          note: 'The secondary replaces its copy and now gives the same answers as the primary.',
        },
      ],
    },
    p('**Same port, different transport.** That gives DNS three firewall rules to tell apart:'),
    table(
      ['DNS traffic', 'Firewall rule'],
      [
        ['Devices looking up names (ordinary lookups)', 'UDP 53'],
        ['Lookups that must also get large answers through (DNSSEC makes them common)', 'UDP 53 and TCP 53'],
        ['A secondary DNS server copying the zone from the primary (zone transfer)', 'TCP 53, from the secondary\'s address only'],
      ],
    ),
    trap('A rule that allows only **UDP 53** between two DNS servers lets their lookups through but **breaks the zone transfer**. When a performance-based question (PBQ) says the secondary must copy the zone, or stay in sync with the primary, the answer is **TCP 53**.'),
    p('**Why attackers want one.** The zone lists every name the company has: `vpn`, `mail`, `hr-db`, `dc01`, `backup01`. A DNS server that hands its zone to anyone gives an attacker a map of the network in one request, without scanning anything. Asking for one is a classic step of **active reconnaissance** (it touches the target\'s own server). The test is one command, `dig axfr example.com @ns1.example.com`, and a server that answers anyone returns something like this:'),
    table(
      ['Name', 'Address'],
      [
        ['vpn.example.com', '203.0.113.10'],
        ['mail.example.com', '203.0.113.25'],
        ['dc01.example.com', '10.0.1.5'],
        ['hr-db.example.com', '10.0.5.20'],
        ['backup01.example.com', '10.0.9.4'],
      ],
      { caption: 'An open zone transfer: internal servers, what they do and where they are, without a single scan.', mono: [0, 1] },
    ),
    secure('In the DNS server\'s settings, allow zone transfers **only to your own secondary servers**, by address, and sign them with **Transaction Signature** (TSIG, a shared secret key, so another server cannot pretend to be your secondary). The firewall rule for the transfer names the secondary as its source, never "any". And keep internal names out of the zone the internet can query (**split DNS**: one zone for the outside, another for inside).', 'Stopping zone transfer leaks'),

    h('ARP: finding the MAC address', { objective: '2.4', keep: 'ARP finds the MAC address that goes with an IP address on the local network. ARP poisoning puts the attacker in the middle; Dynamic ARP Inspection stops it.' }),
    p('Here is a gap from lesson 5: to deliver a frame on the local network, a device needs the destination\'s **MAC address**, but usually it only knows the **IP address**. Even to reach the internet, it needs the MAC address of its default gateway. **ARP** (Address Resolution Protocol) fills the gap by shouting a question to everyone, and the owner answers.'),
    {
      type: 'sequence',
      title: 'ARP: who has this address?',
      steps: [
        {
          from: 'PC-A', to: 'Everyone (broadcast)', label: 'Who has 192.168.1.1?',
          note: 'PC-A wants to reach its gateway, `192.168.1.1`, but does not know its MAC address. It broadcasts: "Who has `192.168.1.1`? Tell `192.168.1.10`."',
        },
        {
          from: 'Router', to: 'PC-A', label: '192.168.1.1 is at cc:cc',
          note: 'The router replies directly to PC-A with its MAC address. PC-A stores the pair in its **ARP cache** (its memory of IP to MAC pairs) and can now send frames to the gateway.',
        },
        {
          from: 'Attacker', to: 'PC-A', label: 'Fake reply',
          note: 'Here is the weakness: ARP has **no way to check** who is answering. An attacker can announce "`192.168.1.1` is at **my** MAC address", and PC-A will believe it and send all its internet traffic to the attacker. That is **ARP poisoning**, and it gives the attacker an on-path position.',
        },
      ],
    },
    secure('**Dynamic ARP Inspection (DAI)** makes the switch check every ARP reply against the list of genuine address assignments that DHCP snooping recorded, and drop fakes. Also: fixed (static) ARP entries for critical devices such as the gateway, port security and 802.1X, segmentation (lesson 6), and encryption (Hypertext Transfer Protocol Secure, HTTPS, and virtual private networks, VPNs) so that even intercepted traffic is unreadable. IPv6 uses a different protocol, **Neighbor Discovery Protocol (NDP)**, for the same job and has similar attacks; a switch feature called **router advertisement (RA) Guard** helps block them.', 'Stopping ARP poisoning'),
    tryIt(['malicious-activity', 'On-path: ARP poisoning on the office LAN']),

    h('ICMP: the network\'s messenger', { objective: '2.4', keep: 'ICMP carries the network\'s status messages, and ping and traceroute use it. Attackers abuse it for floods and for sneaking data out.' }),
    p('**ICMP** (Internet Control Message Protocol) carries the network\'s status messages: "that address cannot be reached", "this packet expired on the way", "are you there?" "yes I am". It has no ports. Instead each message has a **type** that says what it is.'),
    p('Two everyday tools use it:'),
    list(
      '**ping** sends an ICMP "echo request" ("are you there?") and waits for an "echo reply". It tells you whether a device is reachable and how long the round trip takes.',
      '**traceroute** (`tracert` on Windows) shows every router on the path to a destination. Every IP packet carries a counter called its **TTL** (time to live, different from the DNS TTL above), and each router lowers it by one; when it hits zero, the router drops the packet and sends back an ICMP message saying so. Traceroute sends packets with a TTL of 1, then 2, then 3, so each router along the way reveals itself in turn.',
    ),
    p('The attacks on ICMP:'),
    list(
      '**Ping floods and Smurf attacks.** Overwhelm a target with echo requests, or send one fake ping (with the victim\'s address as the sender) to a whole network\'s broadcast address, so every device there replies to the victim at once.',
      '**ICMP tunneling.** Hiding data inside ICMP messages to sneak it past firewalls.',
      '**Mapping the network.** A **ping sweep** pings every address in a range to see which devices are alive, a first step before an attack.',
      '**Fake redirects.** An ICMP redirect tells a device "use a different router". A forged one can send traffic through the attacker.',
    ),
    secure('Limit how much ICMP any one source can send, block redirects and broadcasts aimed at whole networks, and allow only the message types you need. But **do not block all ICMP**. Every link has a **maximum packet size** (its maximum transmission unit, MTU), and devices discover the right size through ICMP "packet too big" messages. Block those, and some connections mysteriously stall.', 'Handling ICMP safely'),
    p('Security+ expects you to match a command line tool to its job. These are the ones to know:'),
    table(
      ['Tool', 'What it shows'],
      [
        ['`ping`', 'Whether a device is reachable, and how long a round trip takes'],
        ['`traceroute` / `tracert`', 'Each router on the path to a destination'],
        ['`nslookup` / `dig`', 'DNS answers for a name, and which server gave them'],
        ['`ipconfig` / `ifconfig` / `ip addr`', 'Your own IP address, mask and gateway. On Windows, `ipconfig /all` adds the DNS servers and the DHCP server that gave them out'],
        ['`arp -a`', 'Your ARP cache: the IP to MAC pairs your device remembers'],
        ['`netstat` / `ss`', 'Your device\'s current connections and **listening ports**: how you check what is open on a machine. On Windows, `netstat -ano` adds the process ID (PID), the number of the program behind each connection'],
        ['`nmap`', 'A port scan of another device: which ports are open, closed or filtered'],
        ['Wireshark / `tcpdump`', 'Captures packets so you can read their headers and contents'],
      ],
      { caption: 'Windows names come first where the tools differ (ipconfig, tracert), Linux and Mac names second.' },
    ),

    h('NAT and PAT: sharing one public address', { objective: '3.2', keep: 'NAT swaps private addresses for a public one; PAT also swaps port numbers so a whole network can share one address. NAT is not a firewall.' }),
    p('Lesson 2 said **private addresses** (such as `192.168.x.x`) are never sent across the internet. So how does your laptop, with a private address, load a website? Your router uses **NAT** (Network Address Translation). On the way out, it replaces the private source address in each packet with its own **public** address, and writes down the swap in a **translation table**. When the reply comes back, it looks up the table and swaps the address back, so the reply reaches the right device.'),
    p('A home has many devices but only one public address. To tell their conversations apart, the router also swaps the **source port number**, giving each conversation its own port. This version is called **PAT** (port address translation, also known as NAT overload), and it is what nearly every home and small office router does:'),
    table(
      ['Inside address and port', 'Becomes (public address and port)', 'Talking to'],
      [
        ['`192.168.1.10:50123`', '`198.51.100.5:61001`', '`203.0.113.80:443`'],
        ['`192.168.1.11:50124`', '`198.51.100.5:61002`', '`203.0.113.80:443`'],
        ['`192.168.1.12:40022`', '`198.51.100.5:61003`', '`192.0.2.7:443`'],
      ],
      { caption: 'A PAT translation table. Three private devices share one public address and are told apart by the port the router gave each conversation.', mono: [0, 1, 2] },
    ),
    analogy('A company switchboard. Everyone in the office calls out through one main phone number. The switchboard notes which desk made each call, so when someone calls back, it can put them through to the right desk.'),
    table(
      ['Type', 'What it does', 'Typical use'],
      [
        ['Static NAT', 'One private address always maps to the same public address', 'Making one internal server reachable from the internet'],
        ['Dynamic NAT', 'Private addresses share a pool of public addresses', 'Larger organizations with several public addresses'],
        ['PAT (NAT overload)', 'Many private addresses share one public address, told apart by port', 'Home and small business routers'],
        ['Port forwarding (destination network address translation, DNAT)', 'Incoming traffic to one public port is sent on to one internal device', 'Letting the internet reach a game server or a camera at home'],
      ],
    ),
    trap('**NAT is not a firewall.** NAT hides internal addresses, and as a side effect it drops incoming traffic nobody asked for, because there is no matching entry in the table. But it makes no decisions about what is safe. Always pair it with real firewall rules.'),
    secure('Keep real **firewall rules** alongside NAT. **Turn off Universal Plug and Play (UPnP)** on routers: it is a feature that lets programs on your network open ports to the internet by themselves, and malware uses it. Forward only the ports you truly need, to hardened devices, and avoid the home router "demilitarized zone (DMZ) host" setting, which exposes one device completely to the internet.', 'Using NAT safely'),
    exam('Match the symptom to the helper: "devices got a strange gateway" is a rogue DHCP server, "users reach a fake site even though they typed the right name" is DNS poisoning, "traffic on the local network flows through the attacker" is ARP poisoning, and "one public IP address shared by many devices" is PAT.'),

    pbq('Try it: diagnose the symptom', HELPERS_SYMPTOMS),

    hSecure('The defenses at a glance', { objective: '2.5', keep: 'Match the symptom to the helper: a strange gateway means rogue DHCP, a fake site means DNS poisoning, traffic through the attacker means ARP poisoning.' }),
    table(
      ['Attack', 'Best defense'],
      [
        ['Rogue DHCP server, DHCP starvation', 'DHCP snooping, port security, 802.1X'],
        ['DNS cache poisoning and hijacking', 'DNSSEC, patched DNS servers, DNS filtering, trusted resolvers, registrar account protection'],
        ['DNS tunneling', 'Logging and watching DNS lookups, and only allowing outgoing DNS to your own resolvers'],
        ['ARP poisoning', 'Dynamic ARP Inspection, 802.1X, segmentation, encryption'],
        ['ICMP floods and Smurf attacks', 'Limiting ICMP, blocking broadcasts to whole networks, filtering fake source addresses'],
        ['Exposed devices behind NAT', 'A stateful firewall (lesson 8), UPnP turned off, as little port forwarding as possible'],
      ],
    ),
    examPbqs('helpers'),
  ],
  check: [
    mcq(
      'A guest connects to Wi-Fi and receives a gateway address that belongs to an attacker\'s laptop. Which attack is this, and which switch feature helps stop it?',
      'A rogue DHCP server, stopped by DHCP snooping',
      ['ARP poisoning, stopped by a longer Wi-Fi password', 'DNS tunneling, stopped by DNSSEC', 'A Smurf attack, stopped by port forwarding'],
      'A rogue DHCP server hands out malicious settings. DHCP snooping only trusts DHCP offers that arrive on approved ports.',
    ),
    mcq(
      'Which protocol finds the MAC address that goes with an IP address on the local network?',
      'ARP',
      ['DNS', 'DHCP', 'ICMP'],
      'ARP broadcasts "who has this IP address?" and the owner replies with its MAC address. DNS turns names into addresses, DHCP hands out addresses and ICMP carries status and error messages.',
    ),
    mcq(
      'A home router lets twenty devices share one public IP address by giving each conversation a different port. What is this called?',
      'Port address translation (PAT)',
      ['Static NAT with a one-to-one mapping', 'DHCP snooping', 'VLAN tagging'],
      'PAT, also called NAT overload, maps many private address and port pairs onto one public address.',
    ),
    mcq(
      'After a firewall change, the secondary DNS server stops picking up new records from the primary, yet lookups on both servers still work. The new rule between the two servers allows UDP 53. What is the BEST fix?',
      'Also allow TCP 53 from the secondary to the primary',
      ['Allow TCP 853 between the two servers for DNS over Transport Layer Security (TLS)', 'Allow TCP 53 from any address to the primary', 'Turn on DNSSEC so the secondary trusts the primary\'s records'],
      'Zone transfers run over TCP 53, so a rule that allows only UDP 53 lets lookups through but blocks the transfer. Allowing TCP 53 from any address would let anyone pull the zone, DNS over TLS is for lookups, and DNSSEC signs records without copying them.',
    ),
    mcq(
      'Which technology lets a resolver prove that a DNS answer is genuine and has not been forged?',
      'DNSSEC',
      ['DHCP snooping', 'Port security', 'NAT'],
      'DNSSEC signs DNS records so forged answers (cache poisoning) can be detected. It does not encrypt lookups; DoH and DoT do that.',
    ),
  ],
};
