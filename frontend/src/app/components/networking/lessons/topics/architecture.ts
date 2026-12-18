import { LessonBody } from '../../networking.model';
import { exam, h, lab, mcq, p, pick, recap, trap, words } from '../dsl';

export const ARCHITECTURE: LessonBody = {
  goals: [
    'Say what you and the provider each look after in on-premises, IaaS, PaaS, serverless and SaaS',
    'Place a workload by what it needs: scaling, fast responses, a full operating system, or nothing special',
    'Explain what infrastructure as code, microservices and software-defined networking change for security and recovery',
    'Make microservices prove who is calling with mutual TLS, and accept only the callers each one expects',
    'Connect branch sites and home workers with SD-WAN, SASE and UTM, and choose whether a device fails open or closed',
  ],
  blocks: [
    recap('From topic 19: every asset needs an owner and a support end date. From Networking lesson 11: systems that cannot be patched go on their own **segment**. From topic 9: recovery is measured against an **RTO**. This topic is where those systems run.'),
    words(
      ['On-premises', 'In your own building, on hardware you buy, power and look after'],
      ['IaaS', 'Infrastructure as a service: you rent virtual machines and look after everything from the operating system up'],
      ['PaaS', 'Platform as a service: the provider runs the operating system and runtime; you bring the application'],
      ['SaaS', 'Software as a service: a finished application; you look after your data, users and settings'],
      ['Serverless', 'Your code runs as functions only when triggered; the provider runs and scales everything else'],
      ['Responsibility matrix', 'The table of which security jobs the provider does and which the customer does, for each model'],
      ['Virtualization', 'Running several virtual machines, each with its own operating system, on one physical host'],
      ['Containerization', 'Packaging an application with what it needs to run, sharing the host\'s operating system kernel'],
      ['Microservices', 'An application split into small services that are deployed and scaled separately'],
      ['Mutual Transport Layer Security (mTLS)', 'Transport Layer Security (TLS) in which both ends show a certificate, so each proves who it is to the other'],
      ['Infrastructure as code (IaC)', 'Networks, servers and settings defined in files, so they can be rebuilt identically'],
      ['SDN', 'Software-defined networking: the network is controlled centrally by software, separate from the devices that forward traffic'],
      ['ICS and SCADA', 'Systems that control physical processes such as factory lines and power plants'],
      ['Embedded system and RTOS', 'A computer built into a device, often running a real-time operating system that must answer within a fixed time'],
      ['Hybrid cloud', 'Some systems on-premises or in a private cloud, others in a public cloud, working together'],
      ['SD-WAN', 'Software-defined wide area network (WAN): links sites over several internet connections and picks the best path for each app'],
      ['SASE', 'Secure access service edge: network security delivered from the cloud, close to each user'],
      ['UTM', 'Unified threat management: firewall, IPS, web filter and VPN in one appliance'],
      ['Fail-open and fail-closed', 'Whether a failed security device lets traffic through uninspected or stops it all'],
    ),

    h('Where should it run?', { objective: '3.1', keep: 'On-premises for instant answers or surviving an internet outage; VMs (IaaS) for what cannot be rebuilt; PaaS or serverless for your own code that must scale; SaaS for what is not special. You always keep data and access. Define cloud setups as code.' }),
    p('Six workloads, five ways to run each. Below each choice is the responsibility matrix for it.'),
    lab('cloud'),
    exam('Questions about the **considerations** usually turn on one word: **responsiveness** and running without the internet point on-premises; **scalability** points to serverless or PaaS; **ease of deployment** and **risk transference** point to SaaS; **inability to patch** points to isolating the system.'),
    trap('No cloud model moves responsibility for your **data** and **who can access it** to the provider. Even with SaaS, a breach through a weak password or an open sharing setting is the customer\'s.'),

    h('Services that check each other', { objective: '3.1', keep: 'Microservices widen the attack surface: many services calling each other. Mutual TLS gives each its own certificate and encrypts every call; each service then accepts only the callers it expects. Trusting the network or one shared key lets one foothold reach everything.' }),
    pick('mesh'),

    h('Connect the shops', { objective: '3.2', keep: 'SD-WAN gives each site several links and sends cloud traffic straight out instead of backhauling it; SASE puts security checks in the cloud near each user; a UTM box suits a small site with no IT staff; fail closed where inspection matters more than uptime.' }),
    pick('branch'),
    exam('**Fail-open** keeps traffic flowing when a device fails (availability first); **fail-closed** stops it (security first). An inline IPS in front of sensitive data usually fails closed; a device whose outage would stop the business may fail open.'),
  ],
  check: [
    mcq('A company runs its web servers on IaaS virtual machines. Who must patch the servers\' operating system?',
      'The company', ['The cloud provider', 'The hypervisor vendor', 'The operating system vendor'],
      'In IaaS the provider looks after the hardware and the virtualization; the customer looks after the operating system and everything above it.'),
    mcq('A company wants to rebuild its whole cloud environment in another region, exactly as before, within an hour. What makes this possible?',
      'Infrastructure as code', ['Software-defined networking', 'Containerization of every application', 'A responsibility matrix'],
      'Infrastructure as code defines networks, servers and settings in files that can be run again anywhere, so the rebuild is quick and identical.'),
    mcq('Which architecture separates the decisions about where traffic goes from the devices that forward it, and manages them centrally in software?',
      'Software-defined networking', ['Microservices', 'Infrastructure as code', 'A hybrid cloud'],
      'SDN splits the control plane (decisions) from the data plane (forwarding) and runs the control plane centrally in software.'),
    mcq('A factory controller runs a real-time operating system, and its maker no longer releases updates. Which consideration does this raise MOST?',
      'Inability to patch', ['Scalability', 'Ease of deployment', 'Risk transference'],
      'An embedded system with no updates cannot be patched, so it must be protected another way, such as by isolating it on its own segment.'),
  ],
};
