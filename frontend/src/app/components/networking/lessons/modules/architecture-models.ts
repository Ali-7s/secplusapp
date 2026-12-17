import { LessonBody } from '../../networking.model';
import { exam, h, mcq, p, recap, table, trap, words } from '../dsl';

export const ARCHITECTURE_MODELS: LessonBody = {
  goals: [
    'Read a cloud responsibility matrix, and explain hybrid cloud and third-party risks',
    'Compare on-premises, virtual machines, containers, serverless and microservices',
    'Explain air gaps, logical segmentation, SDN, and centralized versus decentralized designs',
    'Explain the security limits of IoT, ICS and SCADA, RTOS and embedded systems',
    'Weigh the considerations the exam lists, from cost and scalability to the inability to patch',
  ],
  blocks: [
    recap('Networking lesson 11 gave industrial and other special networks their own segments. This module steps back to the architecture itself: where systems run, how they are built and connected, and what each choice means for security.'),
    words(
      ['Architecture', 'The overall design of systems: where they run, how they are built and how they connect'],
      ['On-premises', 'Systems the organization owns and runs in its own buildings'],
      ['IaaS / PaaS / SaaS', 'Cloud service models: rented servers (infrastructure), a ready platform to run your code, or a finished application'],
      ['Responsibility matrix', 'A chart of which security tasks the cloud provider handles and which the customer handles'],
      ['Virtual machine (VM)', 'A complete computer, with its own operating system, simulated in software on a host'],
      ['Container', 'A packaged application that shares the host\'s operating system, so it is lighter than a VM'],
      ['Embedded system', 'A computer built into a device to do one job, such as in a printer or a car'],
    ),

    h('Cloud and the responsibility matrix', { objective: '3.1', keep: 'The provider always secures the physical data center; the customer always owns its data, accounts and access. In between, the split moves toward the provider from IaaS to PaaS to SaaS. Hybrid cloud adds the link between both sides to secure.' }),
    table(
      ['Model', 'Provider secures', 'Customer secures'],
      [
        ['**IaaS**', 'Buildings, hardware, network, virtualization', 'Operating system and patches, applications, data, accounts'],
        ['**PaaS**', 'All of that plus the operating system and platform', 'Its own code, data and accounts'],
        ['**SaaS**', 'Everything up to and including the application', 'Its data, user accounts, access settings'],
      ],
    ),
    trap('Whatever the model, the **customer** is responsible for its own data and who can access it. A storage bucket left public is the customer\'s mistake, not the provider\'s.'),
    p('**Hybrid cloud** mixes on-premises and cloud systems, so the connection between them, consistent policies on both sides, and identities that work across both must all be secured. **Third-party vendors** in the cloud, such as a provider\'s own suppliers or add-on services, extend the trust chain and need assessing like any vendor.'),

    h('How systems are built and run', { objective: '3.1', keep: 'On-premises gives full control and full responsibility. VMs isolate whole systems; containers are lighter but share one kernel. Serverless leaves only code to secure; microservices split apps into small services. IaC builds it all consistently from code.' }),
    table(
      ['Approach', 'Security implications'],
      [
        ['**On-premises**', 'Full control of every layer, and full responsibility for it, including the building and the power'],
        ['**Virtualization**', 'Many VMs share one host. A flaw that lets one VM break out and reach the host or others (VM escape) is the big risk, and forgotten VMs pile up unpatched (VM sprawl)'],
        ['**Containerization**', 'Containers share the host\'s operating system kernel, so isolation is weaker than between VMs. Images must come from trusted sources and be scanned'],
        ['**Serverless**', 'The provider runs everything except your functions. Less to patch, but you still secure the code, permissions and inputs'],
        ['**Microservices**', 'An application split into many small services that talk over the network. Each connection must be authenticated, which widens the attack surface'],
        ['**Infrastructure as code (IaC)**', 'Systems are built from files, so they are consistent and reviewable, but a mistake or a leaked secret in the code is copied everywhere'],
      ],
    ),

    h('Network infrastructure', { objective: '3.1', keep: 'An air gap physically separates a network from all others. Logical segmentation, such as VLANs, separates traffic on shared hardware. SDN controls the network from software, which is flexible but makes the controller a prime target.' }),
    table(
      ['Design', 'What it means'],
      [
        ['**Physical isolation (air gap)**', 'The network has no physical connection to any other. The strongest separation, but data must be moved by hand, and removable media can still carry malware in'],
        ['**Logical segmentation**', 'Separating traffic on shared hardware with VLANs, subnets and firewall rules'],
        ['**Software-defined networking (SDN)**', 'A central controller programs the network\'s switches and routers. Fast to change, but whoever controls the controller controls the network'],
        ['**Centralized**', 'One place to manage and secure, but a single point of failure and a high-value target'],
        ['**Decentralized**', 'No single point of failure, but harder to keep every part consistent and monitored'],
      ],
    ),

    h('Special-purpose systems', { objective: '3.1', keep: 'IoT devices are cheap and rarely patched. ICS and SCADA run physical processes where availability comes first. RTOS must respond instantly. Embedded systems often cannot be patched. Segment them all and add compensating controls.' }),
    table(
      ['System', 'What it is', 'Security challenge'],
      [
        ['**IoT**', 'Internet-connected devices such as cameras, sensors and smart TVs', 'Weak defaults, rare updates, often on the same network as everything else'],
        ['**ICS and SCADA**', 'Industrial control systems run machines; SCADA monitors and controls them across a wide area, such as a power grid', 'Availability and safety come first, systems run for decades, and patching means stopping production'],
        ['**RTOS**', 'A real-time operating system that must respond within strict time limits, such as in a car\'s brakes', 'Little room for security software that adds delay'],
        ['**Embedded systems**', 'Computers built into devices to do one job', 'Often impossible to patch or update at all'],
      ],
    ),
    exam('If a system **cannot be patched**, the answer is to **segment** it and add **compensating controls**, such as strict firewall rules and monitoring, not to leave it on the main network.'),

    h('Architecture considerations', { objective: '3.1', keep: 'Every design trades availability, resilience, cost, responsiveness, scalability, ease of deployment and recovery, risk transference, patch availability, power and compute. Pick the model whose trade-offs fit the need.' }),
    table(
      ['Consideration', 'The question it asks'],
      [
        ['**Availability and resilience**', 'Will it stay up, and survive a failure? (high availability removes single points of failure)'],
        ['**Cost**', 'What does it cost to build and to run every year?'],
        ['**Responsiveness**', 'How quickly does it answer users?'],
        ['**Scalability**', 'Can it grow or shrink with demand?'],
        ['**Ease of deployment and of recovery**', 'How fast can it be built, and rebuilt after a disaster?'],
        ['**Risk transference**', 'Does moving it to a provider shift some risk to them by contract?'],
        ['**Patch availability and inability to patch**', 'Will the vendor supply fixes, and can we apply them?'],
        ['**Power and compute**', 'Does it have the electricity and processing it needs, especially at the edge or in small devices?'],
      ],
    ),
    {
      type: 'cta', to: '/lessons/architecture', icon: 'touch_app',
      label: 'Practice it hands-on: architecture models',
      note: 'Place six workloads on-premises or in the cloud and run a year of incidents.',
    },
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
