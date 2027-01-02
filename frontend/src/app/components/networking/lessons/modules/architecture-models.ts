import { LessonBody } from '../../networking.model';
import { decide, exam, h, list, mcq, p, recap, table, trap, tryIt, words } from '../dsl';
import { handsOn, wordsFrom } from '../hands-on';

export const ARCHITECTURE_MODELS: LessonBody = {
  goals: [
    'Read a cloud responsibility matrix, and explain hybrid cloud and third-party risks',
    'Compare on-premises, virtual machines, containers, serverless and microservices',
    'Explain air gaps, logical segmentation, software-defined networking (SDN), and centralized versus decentralized designs',
    'Explain the security limits of Internet of Things (IoT), industrial control system (ICS) and supervisory control and data acquisition (SCADA), real-time operating system (RTOS) and embedded systems',
    'Weigh the considerations the exam lists, from cost and scalability to the inability to patch',
  ],
  blocks: [
    recap('Networking lesson 6 split one network into segments, and lesson 8 put a firewall between zones. This module steps back to the architecture itself: where systems run, how they are built and connected, and what each choice means for security.'),
    words(
      ['Architecture', 'The overall design of systems: where they run, how they are built and how they connect'],
      ['On-premises', 'Systems the organization owns and runs in its own buildings'],
      ['Infrastructure as a service (IaaS) / platform as a service (PaaS) / software as a service (SaaS)', 'Cloud service models: rented servers (infrastructure), a ready platform to run your code, or a finished application'],
      ['Responsibility matrix', 'A chart of which security tasks the cloud provider handles and which the customer handles'],
      ['Virtual machine (VM)', 'A complete computer, with its own operating system, simulated in software on a host'],
      ['Container', 'A packaged application that shares the host\'s operating system, so it is lighter than a VM'],
      ['Embedded system', 'A computer built into a device to do one job, such as in a printer or a car'],
      ...wordsFrom('architecture', 'Serverless', 'IaC', 'ICS and SCADA', 'Microservices', 'mTLS'),
    ),

    h('Cloud and the responsibility matrix', { objective: '3.1', keep: 'The provider always secures the physical data center; the customer always owns its data, accounts and access. In between, the split moves toward the provider from IaaS to PaaS to SaaS. Hybrid cloud adds the link between both sides to secure.' }),
    p('Every cloud deal splits security between the **cloud service provider (CSP)** and the customer. Where the line falls depends on the service model:'),
    table(
      ['Model', 'Provider secures', 'Customer secures'],
      [
        ['**IaaS**', 'Buildings, hardware, network, virtualization', 'Operating system and patches, applications, data, accounts'],
        ['**PaaS**', 'All of that plus the operating system and platform', 'Its own code, data and accounts'],
        ['**SaaS**', 'Everything up to and including the application', 'Its data, user accounts, access settings'],
      ],
    ),
    p('Providers sell more than these three. Anything delivered this way is **anything as a service (XaaS)**, such as **monitoring as a service (MaaS)**, where the provider watches your systems for you. Inside IaaS, each customer\'s servers sit in their own **virtual private cloud (VPC)**: a private network section with its own addresses and firewall rules. Staff desktops can run in the cloud or the data center too, as **virtual desktop infrastructure (VDI)**: each user reaches a **virtual desktop environment (VDE)** from any device, and the data never leaves the servers.'),
    p('Who shares the cloud is the other choice:'),
    table(
      ['Deployment', 'Who uses it'],
      [
        ['**Public cloud**', 'Anyone who pays. The provider owns and runs it and many customers share the hardware'],
        ['**Private cloud**', 'One organization only, in its own data center or hosted for it alone'],
        ['**Community cloud**', 'Several organizations with the same needs, such as hospitals sharing one built for health rules'],
        ['**Hybrid cloud**', 'A mix of on-premises or private cloud with public cloud, joined together'],
      ],
    ),
    p('Test the split on real problems. Whose job was it?'),
    table(
      ['What went wrong', 'Model', 'Whose job'],
      [
        ['A flood damages the data center\'s servers', 'Any', 'Provider: the physical site is always theirs'],
        ['A VM runs an operating system missing a year of patches', 'IaaS', 'Customer: the operating system (OS) is theirs in IaaS'],
        ['A bug in the hosted email app leaks messages', 'SaaS', 'Provider: the application is theirs in SaaS'],
        ['An admin account on the platform uses a weak password and no multifactor authentication (MFA)', 'PaaS', 'Customer: accounts and access are always theirs'],
        ['Files in the hosted file share are shared with "anyone with the link"', 'SaaS', 'Customer: data and its access settings are always theirs'],
      ],
    ),
    trap('Whatever the model, the **customer** is responsible for its own data and who can access it. A storage bucket left public is the customer\'s mistake, not the provider\'s.'),
    p('**Hybrid cloud** mixes on-premises and cloud systems, so the connection between them, consistent policies on both sides, and identities that work across both must all be secured. **Third-party vendors** in the cloud, such as a provider\'s own suppliers or add-on services, extend the trust chain and need assessing like any vendor.'),
    ...handsOn('architecture', 'Where should it run?'),

    h('How systems are built and run', { objective: '3.1', keep: 'On-premises gives full control and full responsibility. VMs isolate whole systems; containers are lighter but share one kernel. Serverless leaves only code to secure; microservices split apps into small services. IaC builds it all consistently from code.' }),
    table(
      ['Approach', 'Security implications'],
      [
        ['**On-premises**', 'Full control of every layer, and full responsibility for it, including the building and the power'],
        ['**Virtualization**', 'Many VMs share one host. A flaw that lets one VM break out and reach the host or others (VM escape) is the big risk, and forgotten VMs pile up unpatched (VM sprawl)'],
        ['**Containerization**', 'Containers share the host\'s operating system kernel, so isolation is weaker than between VMs. Images must come from trusted sources and be scanned. Running containers are treated as **immutable**: to patch one, rebuild the image from a patched base and redeploy, because changes made inside a running container vanish when it is recreated'],
        ['**Serverless computing**', 'The provider runs everything except your functions. Less to patch, but you still secure the code, permissions and inputs. The hosts are recycled minutes after each run and are never yours to examine, so investigations depend on central logs and traces set up in advance'],
        ['**Microservices**', 'An application split into many small services that talk over the network, which widens the attack surface. Trusting a call because it comes from inside the network lets one compromised service reach all the others, so every call is authenticated, usually with **mutual TLS (mTLS)**, where both services present certificates, and then authorized: may this service make this call?'],
        ['**Infrastructure as code (IaC)**', 'Systems are built from files, so they are consistent and reviewable, but a mistake or a leaked secret in the code is copied everywhere'],
      ],
    ),
    table(
      ['', 'Virtual machine', 'Container'],
      [
        ['Includes', 'A whole operating system', 'Only the app and its libraries'],
        ['Shares with neighbors', 'The hypervisor only', 'The host\'s operating system kernel'],
        ['Isolation', 'Stronger', 'Weaker: a kernel flaw can reach every container'],
        ['Size and start time', 'Gigabytes, a minute or more', 'Megabytes, seconds'],
        ['Main risk', 'VM escape, VM sprawl', 'Untrusted images, container escape through the shared kernel'],
      ],
    ),
    p('Infrastructure as code turns settings into a file that can be reviewed before anything is built. That is also where mistakes can be caught:'),
    {
      type: 'spot',
      title: 'Review this infrastructure file',
      intro: 'Tap every line that is a **security problem**, then check. Some lines are fine on purpose.',
      lines: [
        { text: 'server "web" { image = "approved-web-2026-11", size = "medium" }', fine: 'Built from an approved, recent image, so every web server starts hardened and identical.' },
        { text: 'allow inbound 443 from 0.0.0.0/0 to "web"', fine: 'A public website must accept Hypertext Transfer Protocol Secure (HTTPS) from anywhere. This is exactly what it is for.' },
        { text: 'allow inbound 22 from 0.0.0.0/0 to "web"', issue: { why: 'Secure Shell (SSH) open to the whole internet invites password guessing and exploits against every server built from this file.', fix: 'Allow 22 only from the admin network or a jump server.' } },
        { text: 'database "orders" { admin_password = "Fernco2026!" }', issue: { why: 'A password written in the code is copied to every repository, backup and laptop that holds the file.', fix: 'Pull the secret from a secrets manager at build time.' } },
        { text: 'storage "exports" { public_read = true }', issue: { why: 'Anyone on the internet could list and download the exported files. In the cloud this is the customer\'s mistake.', fix: 'Set public_read = false and grant access only to the accounts that need it.' } },
        { text: 'storage "exports" { encryption = "aes-256", logging = true }', fine: 'Encryption at rest and access logging are both right for stored exports.' },
      ],
    },
    ...handsOn('architecture', 'Services that check each other'),

    h('Network infrastructure', { objective: '3.1', keep: 'An air gap physically separates a network from all others. Logical segmentation, such as VLANs, separates traffic on shared hardware. SDN controls the network from software, which is flexible but makes the controller a prime target.' }),
    table(
      ['Design', 'What it means'],
      [
        ['**Physical isolation (air gap)**', 'The network has no physical connection to any other. The strongest separation, but data must be moved by hand, and removable media can still carry malware in'],
        ['**Logical segmentation**', 'Separating traffic on shared hardware with virtual local area networks (VLANs), subnets and firewall rules'],
        ['**Software-defined networking (SDN)**', 'A central controller programs the network\'s switches and routers. Fast to change, but whoever controls the controller controls the network'],
        ['**Centralized** (the first of **centralized and decentralized** designs)', 'One place to manage and secure, but a single point of failure and a high-value target'],
        ['**Decentralized**', 'No single point of failure, but harder to keep every part consistent and monitored'],
      ],
    ),

    h('Special-purpose systems', { objective: '3.1', keep: 'IoT devices are cheap and rarely patched. ICS and SCADA run physical processes where availability comes first. RTOS must respond instantly. Embedded systems often cannot be patched. Segment them all and add compensating controls.' }),
    table(
      ['System', 'What it is', 'Security challenge'],
      [
        ['**IoT**', 'Internet-connected devices such as cameras, sensors and smart TVs', 'Weak defaults, rare updates, often on the same network as everything else'],
        ['**ICS and SCADA**', 'Industrial control systems run machines; SCADA monitors and controls them across a wide area, such as a power grid', 'Availability and safety come first, systems run for decades, and patching means stopping production. Vendor remote access goes through a jump host in an industrial demilitarized zone (DMZ), switched on per session with multifactor authentication (MFA), never straight onto the control network'],
        ['**RTOS**', 'A real-time operating system that must respond within strict time limits, such as in a car\'s brakes', 'Little room for security software that adds delay'],
        ['**Embedded systems**', 'Computers built into devices to do one job, often a **system on chip (SoC)** with the whole computer on one chip, or a **field programmable gate array (FPGA)**: a chip whose circuits are set after manufacture', 'Often impossible to patch or update at all'],
      ],
    ),
    exam('If a system **cannot be patched**, the answer is to **segment** it and add **compensating controls**, such as strict firewall rules and monitoring, not to leave it on the main network.'),

    h('Networks that need their own rules', { objective: '3.1', keep: 'Industrial, card payment, medical, voice and camera networks each get their own segment. Allow only the few flows each one needs, block the internet where it has no business, and log everything.' }),
    p('Some systems are too fragile, too valuable or too regulated to share a network with ordinary PCs. Each gets its own segment and a short list of allowed flows:'),
    table(
      ['Network', 'What is in it', 'The usual rule'],
      [
        ['Industrial: operational technology (OT), such as ICS and SCADA', 'Programmable logic controllers (PLCs), small computers that drive machinery; the human-machine interface (HMI) screens operators use; and a **historian**, a server that records readings from the plant. Protocols such as Modbus have no security of their own.', 'Isolate it completely. Only one engineering workstation may program the controllers, and only the data flows needed cross into an OT DMZ.'],
        ['Card payments (cardholder data environment, CDE)', 'The cardholder data environment: every system that stores or handles card numbers. Payment Card Industry Data Security Standard (PCI DSS) requires it to be isolated.', 'Only the payment application reaches the card store, and it talks only to the payment processor.'],
        ['Medical devices', 'Monitors, pumps and scanners, often on old systems that cannot be patched.', 'Isolate them, allow only their specific data flows, block the internet, and log everything.'],
        ['Voice: voice over Internet Protocol (VoIP)', 'Phones. Session Initiation Protocol (SIP) sets up calls on Transmission Control Protocol (TCP) port 5060, or 5061 with Transport Layer Security (TLS). Real-time Transport Protocol (RTP) carries the audio on User Datagram Protocol (UDP) port 5004 by default, and Secure Real-time Transport Protocol (SRTP) is RTP encrypted.', 'Phones reach only the call manager, the provisioning server and the time server; the audio flows between phones.'],
        ['Cameras (Internet of Things, IoT)', 'Network cameras, whose live video a network video recorder (NVR) pulls and stores.', 'Only the recorder reaches the cameras; the cameras reach nothing, never the internet.'],
      ],
      { caption: 'Special networks and their usual rule' },
    ),
    p('**Industrial systems** deserve a closer look. They run pumps, valves and power, so **availability and safety come first**: a controller that stops can flood a street. That changes how they are protected:'),
    list(
      'Office (IT) and control (OT) networks never talk directly. They meet only in an **OT DMZ**, which holds the **historian** and a **jump box**.',
      'Controllers sit in the deepest zone, reachable only from the control zone, and never reach the internet.',
      'Monitoring is **passive**: an intrusion detection system (IDS) on a mirror port sees every control message, with no chance of delaying or dropping one.',
      'The most sensitive systems may be **air-gapped**: no network connection to anything else at all.',
    ),
    exam('Questions about ICS, SCADA, medical devices or IoT usually point to **segmentation**, isolation or an air gap as the answer, because patching such systems is often impossible or too risky. For card data, the answer is a segmented **CDE**: it shrinks what PCI DSS applies to.'),

    h('Architecture considerations', { objective: '3.1', keep: 'Every design trades availability, resilience, cost, responsiveness, scalability, ease of deployment and recovery, risk transference, patch availability, power and compute. Pick the model whose trade-offs fit the need.' }),
    table(
      ['Consideration', 'The question it asks'],
      [
        ['**Availability and resilience**', 'Will it stay up, and survive a failure? (high availability removes single points of failure)'],
        ['**Cost**', 'What does it cost to build and to run every year?'],
        ['**Responsiveness**', 'How quickly does it answer users?'],
        ['**Scalability and elasticity**', 'Can it grow with demand (scalability), and grow and shrink automatically as demand rises and falls (elasticity)?'],
        ['**Ease of deployment and of recovery**', 'How fast can it be built, and rebuilt after a disaster?'],
        ['**Risk transference**', 'Does moving it to a provider shift some risk to them by contract?'],
        ['**Patch availability and inability to patch**', 'Will the vendor supply fixes, and can we apply them?'],
        ['**Power and compute**', 'Does it have the electricity and processing it needs, especially at the edge or in small devices? A battery sensor uses **lightweight cryptography**: small symmetric authenticated ciphers and elliptic curve cryptography (ECC) keys instead of large Rivest-Shamir-Adleman (RSA) keys'],
      ],
    ),

    h('Choose the architecture', { objective: '3.1', keep: 'Cannot patch: segment it. Want no servers to run: SaaS. Need full control of the operating system in the cloud: IaaS. Untrusted code beside sensitive code: separate VMs, not just containers.' }),
    decide('Fernco\'s architecture board', [
      {
        situation: 'A small office wants email and calendars but has no one to patch or back up mail servers.',
        question: 'Which model fits best?',
        options: [
          { text: 'SaaS email', best: true, feedback: 'Right. The provider runs the application and everything under it; Fernco keeps only accounts, data and settings.' },
          { text: 'IaaS virtual machines running a mail server', feedback: 'Fernco would still patch the operating system and the mail software, which is the work they cannot do.' },
          { text: 'An on-premises mail server', feedback: 'That puts every layer, including power and hardware, on a team that has no time for it.' },
        ],
      },
      {
        situation: 'An old reporting app needs a specific operating system version and custom drivers, and must move to the cloud.',
        question: 'Which model fits?',
        options: [
          { text: 'SaaS', feedback: 'SaaS is a finished application; you cannot install your own app or drivers on it.' },
          { text: 'IaaS', best: true, feedback: 'Right. IaaS gives full control of the operating system, so the custom version and drivers can be installed. Fernco patches it.' },
          { text: 'Serverless functions', feedback: 'Serverless runs small pieces of code on the provider\'s platform; you cannot choose the OS or drivers.' },
        ],
      },
      {
        situation: 'A customer-facing service will run untrusted code uploaded by users, on the same hardware as the payroll service.',
        question: 'What isolation is most appropriate?',
        options: [
          { text: 'Separate containers on one host', feedback: 'Containers share the host kernel, so one kernel flaw could let untrusted code reach payroll.' },
          { text: 'Separate folders on one server', feedback: 'Folders give almost no isolation between programs running on the same operating system.' },
          { text: 'Separate virtual machines, or separate hosts', best: true, feedback: 'Right. VMs share only the hypervisor, giving stronger isolation than containers for untrusted code.' },
        ],
      },
      {
        situation: 'A packaging line controller runs an embedded OS that the maker stopped updating. It must keep running for five years.',
        question: 'What is the best design?',
        options: [
          { text: 'Leave it on the office network with antivirus', feedback: 'Embedded controllers usually cannot run antivirus, and the office network exposes it to everything.' },
          { text: 'Its own segment, allowing only the traffic it needs, and monitoring', best: true, feedback: 'Right. When a system cannot be patched, segmentation and compensating controls limit who can reach it.' },
          { text: 'Replace its OS with a newer one yourself', feedback: 'Changing an embedded system\'s software can void support and break the line it controls.' },
        ],
      },
    ], 'Pick the design for each request.'),
  ],
  check: [
    mcq('A company uses a SaaS email service, and a user\'s mailbox is read after their weak password is guessed. Whose responsibility was the account security?',
      'The customer\'s', ['The provider\'s', 'Neither, as SaaS has no accounts', 'The internet service provider\'s'],
      'Under every cloud model the customer is responsible for its own user accounts and access.'),
    mcq('Which approach gives the weakest isolation between workloads on the same host?',
      'Containers sharing one kernel', ['Separate virtual machines', 'Separate physical servers', 'An air-gapped network'],
      'Containers share the host\'s operating system kernel, so a kernel flaw can affect them all.'),
    mcq('A factory\'s controllers run software that can never be updated. What is the best way to protect them?',
      'Segment them and add compensating controls', ['Move them onto the main office network', 'Replace the firewall with a load balancer', 'Install antivirus on each controller'],
      'If a system cannot be patched, isolate it and protect it with other controls.'),
    mcq('Which design keeps a network safe from remote attack by having no connection to any other network?',
      'An air gap', ['A VLAN', 'Software-defined networking', 'A hybrid cloud'],
      'An air gap is physical isolation, which is stronger than logical separation such as VLANs.'),
  ],
};
