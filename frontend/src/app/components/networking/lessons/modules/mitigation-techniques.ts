import { LessonBody } from '../../networking.model';
import { exam, h, mcq, p, recap, table, trap, tryIt, words } from '../dsl';

export const MITIGATION_TECHNIQUES: LessonBody = {
  goals: [
    'Explain segmentation, isolation, access control lists, permissions and application allow lists',
    'Say what patching, encryption, monitoring, least privilege, configuration enforcement and decommissioning each prevent',
    'Name the hardening techniques the exam lists, from endpoint protection to removing unneeded software',
  ],
  blocks: [
    recap('Networking lesson 6 covered **segmentation**, lesson 8 **host-based firewalls**, and lesson 10 **hardening**. The 2.4 module showed the attacks. This module lines up every mitigation technique the exam names, with the attack each one stops.'),
    words(
      ['Mitigation', 'Anything that reduces the chance or the damage of an attack'],
      ['Access control list (ACL)', 'An ordered list of allow and deny rules, on a firewall, router or file'],
      ['Application allow list', 'A list of the only programs allowed to run; everything else is blocked'],
      ['Isolation', 'Cutting a system off from others completely, or nearly, so nothing can spread to or from it'],
      ['Configuration enforcement', 'Tools that check settings against the secure baseline and put back anything that drifts'],
      ['HIPS', 'Host-based intrusion prevention system: software on one machine that spots and blocks attacks on it'],
    ),

    h('Segmentation, isolation and access control', { objective: '2.5', keep: 'Segmentation splits the network so a breach stays small; isolation cuts a system off entirely. ACLs and permissions decide who may reach what. An application allow list runs only approved programs.' }),
    table(
      ['Technique', 'What it does, and what it stops'],
      [
        ['**Segmentation**', 'Splits the network into zones with VLANs, subnets and firewall rules; microsegmentation separates single workloads. **Stops:** an attacker moving from one compromised machine to the rest'],
        ['**Isolation**', 'Separates a system completely: an infected laptop moved to a quarantine network, a risky file opened in a sandbox, an air-gapped control network. **Stops:** spread to or from that one system'],
        ['**Access control list (ACL)**', 'Ordered allow and deny rules, read top down, with an implicit deny at the end. **Stops:** traffic or access nobody approved'],
        ['**Permissions**', 'Read, write and execute rights on files and folders for each user or group. **Stops:** users reading or changing data their job does not need'],
        ['**Application allow list**', 'Only listed programs may run. **Stops:** malware and unapproved software, even brand-new malware no scanner knows'],
      ],
    ),
    trap('An **allow list** blocks everything not on it, so it even stops unknown malware. A **deny list** blocks only what is listed, so anything new gets through.'),
    tryIt(['vlans', 'Segmentation: the whole family'], ['accounts', 'File permissions on Linux']),

    h('Everyday mitigations', { objective: '2.5', keep: 'Patch known flaws, encrypt so stolen data is unreadable, monitor to catch what gets through, grant least privilege, enforce the secure configuration, and decommission old systems before they become forgotten weak spots.' }),
    table(
      ['Technique', 'What it prevents'],
      [
        ['**Patching**', 'Attacks on known, already fixed flaws, the most common way in'],
        ['**Encryption**', 'Stolen disks, backups or traffic being readable'],
        ['**Monitoring**', 'Attacks going unnoticed: logs, alerts and a SIEM catch what other controls miss'],
        ['**Least privilege**', 'One stolen account reaching everything: each account has only what its job needs'],
        ['**Configuration enforcement**', 'Drift: settings changed by hand, by mistake or by an attacker are spotted and put back'],
        ['**Decommissioning**', 'Forgotten, unpatched systems still on the network; retired systems are removed and their data wiped'],
      ],
    ),

    h('Hardening techniques', { objective: '2.5', keep: 'Harden each device: encrypt its disk, install endpoint protection, turn on the host-based firewall and HIPS, disable unused ports and protocols, change default passwords, and remove software it does not need.' }),
    table(
      ['Technique', 'Why'],
      [
        ['**Encryption**', 'Full-disk encryption keeps data safe if the device is lost or stolen'],
        ['**Installation of endpoint protection**', 'Antivirus or endpoint detection and response (EDR) finds and stops malware on the device'],
        ['**Host-based firewall**', 'Controls what the device itself accepts and sends, even on an untrusted network'],
        ['**Host-based intrusion prevention system (HIPS)**', 'Watches the device\'s own activity, such as changes to system files, and blocks attacks on it'],
        ['**Disabling ports and protocols**', 'Every open port is a way in; close those not needed, and turn off old protocols such as Telnet'],
        ['**Default password changes**', 'Factory passwords are published online, so change them before the device goes live'],
        ['**Removal of unnecessary software**', 'Unused programs, including bloatware, are extra code to attack and to patch'],
      ],
    ),
    exam('"Reduce the attack surface" points to **disabling ports and protocols** and **removing unnecessary software**. "Only approved programs may run" is an **application allow list**.'),
    tryIt(['hardening', 'A checklist that works for any device'], ['endpoints', 'Hardening servers and workstations'], ['hardening', 'Exercise: spot the weaknesses']),
  ],
  check: [
    mcq('A company wants to stop any program not approved by IT from running on its kiosks, including malware nobody has seen before. What should it use?',
      'An application allow list', ['A deny list of known malware', 'A host-based firewall', 'Full-disk encryption'],
      'An allow list blocks everything not on it, so even unknown malware cannot run.'),
    mcq('An infected laptop must be kept off the corporate network while it is investigated. Which technique is this?',
      'Isolation', ['Configuration enforcement', 'Decommissioning', 'Patching'],
      'Isolation cuts one system off so nothing can spread to or from it.'),
    mcq('Admins keep changing a server\'s settings by hand, and it slowly drifts from the secure baseline. What fixes this?',
      'Configuration enforcement', ['An application allow list', 'Removing unnecessary software', 'Full-disk encryption'],
      'Configuration enforcement checks settings against the baseline and puts back anything that drifts.'),
    mcq('Which mitigation protects data on a laptop left in a taxi?',
      'Full-disk encryption', ['A host-based firewall', 'Disabling unused ports', 'A HIPS'],
      'Encryption keeps the stored data unreadable without the key; the other controls protect a running, connected device.'),
  ],
};
