import { LessonBody } from '../../networking.model';
import { exam, h, mcq, p, recap, table, trap, tryIt, words } from '../dsl';

export const SECURE_INFRASTRUCTURE: LessonBody = {
  goals: [
    'Place devices in security zones, and weigh attack surface, connectivity and failure modes',
    'Tell active from passive and inline from tap or monitor devices',
    'Choose among network appliances and firewall types: WAF, UTM, NGFW, layer 4 and layer 7',
    'Secure ports with 802.1X and EAP, and connections with VPNs, TLS, IPsec, SD-WAN and SASE',
    'Select effective controls for a scenario',
  ],
  blocks: [
    recap('Networking lesson 8 explained firewalls, IDS and IPS, zones, proxies, VPNs and Wi-Fi, and lesson 11 had you build a network and choose how devices fail. This module walks the whole 3.2 outline in one place and fills in the pieces those lessons only touched: UTM, SD-WAN, SASE and choosing controls.'),
    words(
      ['Security zone', 'A part of the network whose devices share one level of trust, such as the screened subnet or the office network'],
      ['Inline', 'Placed so traffic flows through the device, which can then block it'],
      ['Tap or monitor', 'Placed beside the traffic, receiving a copy of it, so it can watch but not block'],
      ['Fail-open / fail-closed', 'Whether a failed device lets all traffic through or stops it all'],
      ['802.1X', 'A standard that makes a device sign in before a switch port or Wi-Fi network gives it access'],
      ['Tunneling', 'Wrapping one connection inside another, usually encrypted, to carry it safely across a network'],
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
    tryIt(['build-network', 'Try it: build the network']),

    h('How devices behave', { objective: '3.2', keep: 'Fail-open keeps traffic flowing unprotected; fail-closed stops it, staying secure. Active devices act on traffic; passive ones only watch. Inline devices sit in the path; tap or monitor devices see a copy.' }),
    table(
      ['Attribute', 'Choice', 'Example'],
      [
        ['**Failure mode**', '**Fail-open**: traffic flows unprotected. **Fail-closed**: traffic stops, nothing unsafe gets through', 'A firewall usually fails closed; a fire exit door lock fails open for safety'],
        ['**Active or passive**', 'Active devices change or block traffic; passive ones only watch and alert', 'IPS is active; IDS is passive'],
        ['**Inline or tap/monitor**', 'Inline sits in the traffic path; a tap or a switch\'s mirror port gives a monitor a copy', 'An IPS must be inline; an IDS or a sensor can use a tap'],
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
        ['**Layer 4**', 'Addresses, ports and protocols (TCP or UDP), and with stateful inspection, whether a packet belongs to a known connection'],
        ['**Layer 7**', 'The application itself: which app, which website, what is inside the request'],
        ['**Next-generation firewall (NGFW)**', 'A layer 7 firewall that identifies applications and users and often includes an IPS'],
        ['**Web application firewall (WAF)**', 'Protects web applications by inspecting HTTP requests for attacks such as SQL injection and XSS'],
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
        ['**Authentication server**', 'Usually a RADIUS server, which checks the credentials and says allow or deny'],
      ],
    ),
    p('**EAP (Extensible Authentication Protocol)** is the framework that carries the sign-in, whether a password, a certificate or a token. Different EAP types use different credentials; EAP-TLS, with a certificate on each device, is the strongest.'),
    tryIt(['devices', 'How to secure it: switches and routers']),

    h('Secure communication and access', { objective: '3.2', keep: 'VPNs tunnel traffic across untrusted networks: TLS VPNs for remote users through a browser or app, IPsec for whole sites. SD-WAN steers traffic between sites over several links. SASE delivers networking and security together from the cloud.' }),
    table(
      ['Technology', 'What it does'],
      [
        ['**VPN and remote access**', 'An encrypted tunnel lets remote staff or sites use the private network as if they were there'],
        ['**TLS tunnel**', 'Encrypts at the application level; used by many remote access VPNs and every HTTPS site'],
        ['**IPsec tunnel**', 'Encrypts at the network level, often between two sites\' firewalls; tunnel mode wraps the whole packet'],
        ['**SD-WAN**', 'Software-defined wide area network: connects sites over several internet and private links and picks the best one for each kind of traffic'],
        ['**SASE**', 'Secure access service edge: networking (SD-WAN) and security (secure web gateway, firewall, zero trust access) delivered as one cloud service close to the user'],
      ],
    ),
    trap('**SD-WAN** is about connecting sites efficiently; it is not a security service on its own. **SASE** adds the security, delivered from the cloud, so remote users are protected wherever they are.'),
    tryIt(['architecture', 'Connect the shops'], ['security-devices', 'How to secure it: firewalls, Wi-Fi and VPNs']),

    h('Selecting effective controls', { objective: '3.2', keep: 'Pick controls from the requirement: what must be protected, from what, and what the business can live with. Layer several controls so one failure is not a breach, and use compensating controls where the ideal one is impossible.' }),
    p('A 3.2 scenario usually ends with "which is the **best** control?". Work it out in order: what asset must be protected, from which threat, and what constraint applies (cost, uptime, a system that cannot be changed). Then prefer the control that stops the threat closest to the asset, add a second layer that detects what the first misses (defense in depth), and use a **compensating control** when the ideal one cannot be used.'),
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
