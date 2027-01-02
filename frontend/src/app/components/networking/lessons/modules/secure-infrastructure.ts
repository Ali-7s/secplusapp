import { LessonBody } from '../../networking.model';
import { decide, exam, h, mcq, p, recap, table, trap, tryIt, words } from '../dsl';
import { handsOn, wordsFrom } from '../hands-on';

export const SECURE_INFRASTRUCTURE: LessonBody = {
  goals: [
    'Place devices in security zones, and weigh attack surface, connectivity and failure modes',
    'Tell active from passive and inline from tap or monitor devices',
    'Choose among network appliances and firewall types: web application firewall (WAF), unified threat management (UTM), next-generation firewall (NGFW), layer 4 and layer 7',
    'Secure ports with 802.1X and Extensible Authentication Protocol (EAP), and connections with virtual private networks (VPNs), Transport Layer Security (TLS), Internet Protocol Security (IPsec), software-defined wide area network (SD-WAN) and secure access service edge (SASE)',
    'Select effective controls for a scenario',
  ],
  blocks: [
    recap('Networking lesson 8 explained firewalls, intrusion detection system (IDS) and intrusion prevention system (IPS), zones, proxies, VPNs and Wi-Fi. This module walks the whole 3.2 outline in one place and adds what that lesson only touched: where each device goes, how devices fail, UTM, SD-WAN, SASE and choosing controls.'),
    words(
      ['Security zone', 'A part of the network whose devices share one level of trust, such as the screened subnet or the office network'],
      ['Inline', 'Placed so traffic flows through the device, which can then block it'],
      ['Tap or monitor', 'Placed beside the traffic, receiving a copy of it, so it can watch but not block'],
      ['Fail-open / fail-closed', 'Whether a failed device lets all traffic through or stops it all'],
      ['802.1X', 'A standard that makes a device sign in before a switch port or Wi-Fi network gives it access'],
      ['Tunneling', 'Wrapping one connection inside another, usually encrypted, to carry it safely across a network'],
      ...wordsFrom('architecture', 'SD-WAN', 'SASE', 'UTM'),
    ),

    h('Where devices go', { objective: '3.2', keep: 'Group devices into security zones by trust, put public servers in the screened subnet, and filter between zones. Every device and link adds attack surface; plan connectivity with redundant links where uptime matters.' }),
    table(
      ['Consideration', 'What it means'],
      [
        ['**Device placement**', 'Where each device sits decides what it can protect: a firewall between zones, an IPS on the internet link, a WAF in front of web servers'],
        ['**Security zones**', 'Groups of devices with the same trust, such as internet, screened subnet, office and server zones, with rules between them'],
        ['**Attack surface**', 'Every exposed device, port and service. Fewer and better-filtered exposures mean less to attack'],
        ['**Connectivity**', 'How sites, clouds and users connect, and what happens if a link fails. Redundant links keep business running'],
      ],
    ),
    p('Fernco\'s zones, and what may cross between them:'),
    table(
      ['From', 'To', 'Allowed', 'Through'],
      [
        ['Internet', 'Screened subnet (web shop)', 'Hypertext Transfer Protocol Secure (HTTPS) 443 only', 'Edge firewall, then the WAF'],
        ['Screened subnet', 'Server zone (orders database)', 'The database port, from the web servers only', 'Internal firewall'],
        ['Office', 'Server zone', 'HTTPS 443 to the intranet and file shares', 'Internal firewall'],
        ['Admin network', 'Server zone', 'Secure Shell (SSH) 22 and Remote Desktop Protocol (RDP) 3389', 'Only via the jump server'],
        ['Server zone', 'Internet', 'Updates from approved sites', 'Proxy server'],
      ],
    ),

    h('Placing each device', { objective: '3.2', keep: 'Firewalls at the edge and between zones; an IPS inline behind the firewall; an IDS on a mirror port; a WAF in front of the web app; a proxy between users and the internet; a VPN concentrator in the screened subnet.' }),
    p('The exam calls this **device placement and attributes**. Placing a security device is mostly about two questions: **does it need to block**, and **what traffic does it need to see**? Anything that blocks must be **inline**. Anything that only watches can sit on a **mirror port** or a **network tap**, where it slows nothing down and cannot break anything if it fails.'),
    { type: 'placement' },
    table(
      ['Device', 'Where it goes', 'Why there'],
      [
        ['Firewall or next-generation firewall (NGFW)', 'At the edge, and between zones', 'Every packet between zones passes it, so it can enforce the rules and deny the rest'],
        ['IPS', 'Inline, usually just behind the edge firewall', 'It must be in the path to drop attacks that use ports the firewall allows'],
        ['IDS', 'On a mirror port or tap', 'It sees a copy of everything, including traffic inside a virtual local area network (VLAN), without any risk to it'],
        ['WAF', 'Directly in front of the web application', 'Only it reads Hypertext Transfer Protocol (HTTP) requests closely enough to stop Structured Query Language (SQL) injection and cross-site scripting'],
        ['Forward proxy', 'Between users and the internet', 'It fetches sites for users, filtering by category and reputation'],
        ['VPN concentrator', 'In the screened subnet', 'Remote users arrive from the internet, then the firewall controls what they reach inside'],
        ['Jump server, also called a jump box', 'In a management zone, or in the demilitarized zone (DMZ) between an office and its operational technology (OT), such as a factory floor', 'Administrators reach servers only through it, so one hardened, logged system is the way in'],
      ],
      { caption: 'Security device placement' },
    ),
    p('The physical layout follows the same logic. Each desk is cabled with **unshielded twisted pair (UTP)** copper to a wiring closet on its floor, the **intermediate distribution frame (IDF)**, which holds that floor\'s access switches. Every IDF links to the building\'s **main distribution frame (MDF)**, where the core switches, the routers and the provider\'s line meet. Both closets stay locked, because a switch in reach is a switch an attacker can plug into.'),
    p('Build in this order: **place** the devices, **segment** with VLANs and port security, **address** everything, write the **rules**, tune **detection**, then **test** with normal traffic and attacks. The test proves the rest works.'),

    h('How devices behave', { objective: '3.2', keep: 'Fail-open keeps traffic flowing unprotected; fail-closed stops it, staying secure. Active devices act on traffic; passive ones only watch. Inline devices sit in the path; tap or monitor devices see a copy.' }),
    table(
      ['Attribute', 'Choice', 'Example'],
      [
        ['**Failure mode**', '**Fail-open**: traffic flows unprotected. **Fail-closed**, also called **fail secure**: traffic stops, nothing unsafe gets through', 'A firewall usually fails closed; a fire exit door lock fails open for safety'],
        ['**Active or passive**', 'Active devices change or block traffic; passive ones only watch and alert', 'IPS is active; IDS is passive'],
        ['**Inline or tap/monitor**', 'Inline sits in the traffic path; a tap or a switch\'s mirror port gives a monitor a copy. Moving a device inline makes every packet depend on it: a single point of failure that also adds delay, so plan its failure mode, a bypass or a second unit', 'An IPS must be inline; an IDS or a sensor can use a tap'],
      ],
    ),
    trap('An **inline** device that fails can cut the network off if it fails closed. A **tap** or monitor device cannot block anything, but its failure never stops traffic.'),

    h('Appliances and firewall types', { objective: '3.2', keep: 'Jump servers, proxies, IDS and IPS, load balancers and sensors each do one job. A layer 4 firewall filters on addresses and ports; layer 7 firewalls (NGFW, WAF) understand applications. UTM bundles many tools in one box.' }),
    table(
      ['Appliance', 'Job'],
      [
        ['**Jump server**', 'The single hardened machine admins connect to first, before reaching sensitive systems'],
        ['**Proxy server**', 'Makes web requests for users, so it can filter, log and hide them'],
        ['**IDS / IPS**', 'Detects attacks (IDS) or detects and blocks them (IPS)'],
        ['**Load balancer**', 'Spreads requests across servers; can also end TLS and hide the servers'],
        ['**Sensors**', 'Collect traffic or events for an IDS or monitoring system'],
      ],
    ),
    table(
      ['Firewall', 'What it understands'],
      [
        ['**Layer 4**', 'Addresses, ports and protocols (Transmission Control Protocol, TCP, or User Datagram Protocol, UDP), and with stateful inspection, whether a packet belongs to a known connection'],
        ['**Layer 7**', 'The application itself: which app, which website, what is inside the request'],
        ['**Next-generation firewall (NGFW)**', 'A layer 7 firewall that identifies applications and users and often includes an IPS'],
        ['**Web application firewall (WAF)**', 'Protects web applications by inspecting Hypertext Transfer Protocol (HTTP) requests for attacks such as Structured Query Language (SQL) injection and cross-site scripting (XSS)'],
        ['**Unified threat management (UTM)**', 'One appliance combining firewall, IPS, antivirus, web filter and VPN. Simple for small offices, but a single point of failure'],
      ],
    ),
    exam('"Block SQL injection against the web store" is a **WAF**. "A small office wants firewall, antivirus, web filtering and VPN in one box" is **UTM**. "Block a specific application, not just a port" is a **layer 7** firewall or **NGFW**.'),
    tryIt(['security-devices', 'Firewalls: the rule-based guard']),

    h('Port security: 802.1X and EAP', { objective: '3.2', keep: '802.1X makes a device sign in before a port or Wi-Fi network opens. The device is the supplicant, the switch or access point the authenticator, and a RADIUS server checks the credentials, carried by EAP.' }),
    table(
      ['Role', 'Who plays it'],
      [
        ['**Supplicant**', 'The device asking to join, such as a laptop'],
        ['**Authenticator**', 'The switch or wireless access point, which keeps the port closed until told otherwise'],
        ['**Authentication server**', 'Usually a Remote Authentication Dial-In User Service (RADIUS) server, which checks the credentials and says allow or deny'],
      ],
    ),
    p('**EAP (Extensible Authentication Protocol)** is the framework that carries the sign-in, whether a password, a certificate or a token. Different EAP types use different credentials; EAP-TLS, with a certificate on each device, is the strongest.'),
    {
      type: 'sequence', title: 'A laptop plugs into a meeting room socket',
      steps: [
        { from: 'Laptop', to: 'Switch', label: 'Link up',
          note: 'The port is **closed** to everything except 802.1X sign-in traffic. No Dynamic Host Configuration Protocol (DHCP), no network yet.' },
        { from: 'Switch', to: 'Laptop', label: 'EAP: who are you?',
          note: 'The **authenticator** asks the **supplicant** to identify itself.' },
        { from: 'Laptop', to: 'Switch', label: 'EAP-TLS: here is my certificate',
          note: 'The laptop answers with the device certificate issued by Fernco\'s certificate authority (CA).' },
        { from: 'Switch', to: 'RADIUS', label: 'Relays the sign-in',
          note: 'The switch does not judge the certificate itself; it passes the EAP messages to the **authentication server**.' },
        { from: 'RADIUS', to: 'Switch', label: 'Accept, put it in the office virtual local area network (VLAN)',
          note: 'The certificate is valid and not revoked. A visitor\'s laptop with no certificate would get a reject, or the guest virtual local area network (VLAN).' },
        { from: 'Switch', to: 'Laptop', label: 'Port opens',
          note: 'Now DHCP and normal traffic flow. Unplugging the laptop closes the port again.' },
      ],
    },
    tryIt(['devices', 'How to secure it: switches and routers']),

    h('Secure communication and access', { objective: '3.2', keep: 'VPNs tunnel traffic across untrusted networks: TLS VPNs for remote users through a browser or app, IPsec for whole sites. SD-WAN steers traffic between sites over several links. SASE delivers networking and security together from the cloud.' }),
    table(
      ['Technology', 'What it does'],
      [
        ['**VPN and remote access**', 'An encrypted tunnel lets remote staff or sites use the private network as if they were there'],
        ['**TLS tunnel**', 'Encrypts at the application level; used by many remote access VPNs and every HTTPS site'],
        ['**IPsec tunnel**', 'Encrypts at the network level, often between two sites\' firewalls; tunnel mode wraps the whole packet'],
        ['**SD-WAN**', 'Software-defined wide area network: connects sites over several internet and private links and picks the best one for each kind of traffic'],
        ['**SASE**', 'Secure access service edge: networking (SD-WAN) and security delivered as one cloud service close to the user. The security includes a **secure web gateway (SWG)** that filters web traffic, a cloud firewall and zero trust access'],
      ],
    ),
    p('Two of the services inside SASE have their own names. **Zero trust network access (ZTNA)** replaces the VPN: each user reaches only the one application they are allowed, after checking who they are and the state of their device, never the whole network. A **cloud access security broker (CASB)** sits between users and cloud apps, showing which apps are in use and enforcing rules such as "no customer data uploaded to personal storage".'),
    trap('**SD-WAN** is about connecting sites efficiently; it is not a security service on its own. **SASE** adds the security, delivered from the cloud, so remote users are protected wherever they are.'),
    tryIt(['security-devices', 'How to secure it: firewalls, Wi-Fi and VPNs']),
    ...handsOn('architecture', 'Connect the shops'),

    h('Selecting effective controls', { objective: '3.2', keep: 'Pick controls from the requirement: what must be protected, from what, and what the business can live with. Layer several controls so one failure is not a breach, and use compensating controls where the ideal one is impossible.' }),
    p('A 3.2 scenario usually ends with "which is the **best** control?". Work it out in order: what asset must be protected, from which threat, and what constraint applies (cost, uptime, a system that cannot be changed). Then prefer the control that stops the threat closest to the asset, add a second layer that detects what the first misses (defense in depth), and use a **compensating control** when the ideal one cannot be used.'),

    h('Placement calls', { objective: '3.2', keep: 'Block in the path: inline and active. Keep traffic flowing whatever happens: monitor from a tap. Web app attacks: WAF in front of the servers. Admin access: through a jump server. Must stay safe if it breaks: inline, failing closed.' }),
    decide('Fernco\'s network design review', [
      {
        situation: 'The team wants to watch traffic on the factory network for attacks, but the line must never stop because a security device failed.',
        question: 'How should the sensor be connected?',
        options: [
          { text: 'Inline, failing closed', feedback: 'If it fails closed inline, the factory network stops, which is exactly what must not happen.' },
          { text: 'Passive, on a tap or mirror port', best: true, feedback: 'Right. A passive sensor on a tap sees a copy of the traffic, and its failure cannot stop the line.' },
          { text: 'Inline, failing open', feedback: 'That avoids stopping traffic, but an inline device still adds a point of failure the line does not need.' },
        ],
      },
      {
        situation: 'Attackers keep sending SQL injection attempts to the web shop. The edge firewall allows 443, as it must.',
        question: 'What should be added, and where?',
        options: [
          { text: 'A WAF in front of the web servers', best: true, feedback: 'Right. A WAF inspects HTTP requests for attacks such as SQL injection; a port-based firewall cannot see inside them.' },
          { text: 'Another layer 4 firewall rule', feedback: 'Layer 4 sees only addresses and ports, and port 443 must stay open for customers.' },
          { text: 'A load balancer', feedback: 'A load balancer spreads requests; it does not inspect them for attacks.' },
        ],
      },
      {
        situation: 'Admins connect straight from their laptops to every server with RDP. An audit flags it.',
        question: 'What design fixes this?',
        options: [
          { text: 'A VPN for the admins', feedback: 'A VPN encrypts the connection but still lets every laptop reach every server directly.' },
          { text: 'An IDS on the server network', feedback: 'An IDS can watch the connections but changes nothing about how admins reach the servers.' },
          { text: 'A hardened jump server as the only allowed path', best: true, feedback: 'Right. One hardened, monitored entry point replaces dozens of direct paths into the servers.' },
        ],
      },
      {
        situation: 'An IPS guards the link to the payment network. If it breaks, the business would rather stop payments than let unchecked traffic through.',
        question: 'How should it be set up?',
        options: [
          { text: 'Inline, failing closed', best: true, feedback: 'Right. Inline lets it block, and failing closed means nothing unchecked passes while it is down.' },
          { text: 'Inline, failing open', feedback: 'Failing open lets traffic through unchecked during a fault, which the business said it will not accept.' },
          { text: 'Passive, on a tap', feedback: 'A passive device can only alert; it cannot block attacks on the payment link at all.' },
        ],
      },
    ], 'Review each design question.'),
  ],
  check: [
    mcq('A retailer must block SQL injection and cross-site scripting aimed at its web store. Which device fits best?',
      'A web application firewall', ['A layer 4 firewall', 'A jump server', 'An SD-WAN appliance'],
      'A WAF inspects HTTP requests for web attacks; a layer 4 firewall sees only addresses and ports.'),
    mcq('A security team wants to watch traffic for attacks without any risk of the device ever blocking or slowing the network. How should it be placed?',
      'Passive, on a tap or monitor port', ['Active and inline', 'Inline, failing closed', 'As the default gateway'],
      'A passive device on a tap sees a copy of the traffic, so it can never block or delay it.'),
    mcq('In 802.1X, which device decides whether the credentials are valid?',
      'The RADIUS authentication server', ['The supplicant', 'The switch acting as authenticator', 'The DHCP server'],
      'The authenticator relays the request; the authentication server, usually RADIUS, decides.'),
    mcq('A company with many remote staff wants networking and security, including web filtering and zero trust access, delivered as one cloud service. What is this?',
      'SASE', ['SD-WAN alone', 'A UTM in head office', 'An IPsec site-to-site tunnel'],
      'SASE combines networking and security services delivered from the cloud close to each user.'),
  ],
};
