import { LessonBody } from '../../networking.model';
import { decide, exam, h, mcq, p, recap, table, trap, tryIt, words } from '../dsl';
import { handsOn, wordsFrom } from '../hands-on';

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
      ['Host-based intrusion prevention system (HIPS)', 'Software on one machine that spots and blocks attacks on it'],
      ...wordsFrom('endpoints', 'Endpoint', 'Patch', 'EDR', 'Host-based firewall', 'FDE', 'Secure boot'),
      ...wordsFrom('linux', '`sudo`', '`|` (pipe)', '`grep`', '`ps aux` and `kill`', '`ss -tuln`', '`systemctl`', '`crontab -l` and `/etc/crontab`'),
    ),

    h('Segmentation, isolation and access control', { objective: '2.5', keep: 'Segmentation splits the network so a breach stays small; isolation cuts a system off entirely. ACLs and permissions decide who may reach what. An application allow list runs only approved programs.' }),
    table(
      ['Technique', 'What it does, and what it stops'],
      [
        ['**Segmentation**', 'Splits the network into zones with virtual local area networks (VLANs), subnets and firewall rules; microsegmentation separates single workloads. **Stops:** an attacker moving from one compromised machine to the rest'],
        ['**Isolation**', 'Separates a system completely: an infected laptop moved to a quarantine network, a risky file opened in a sandbox, an air-gapped control network. **Stops:** spread to or from that one system'],
        ['**Access control list (ACL)**', 'Ordered allow and deny rules, read top down, with an implicit deny at the end. **Stops:** traffic or access nobody approved'],
        ['**Permissions**', 'Read, write and execute rights on files and folders for each user or group. **Stops:** users reading or changing data their job does not need'],
        ['**Application allow list**', 'Only listed programs may run. **Stops:** malware and unapproved software, even brand-new malware no scanner knows'],
      ],
    ),
    table(
      ['', 'Segmentation', 'Isolation'],
      [
        ['How much', 'Zones that may talk only in approved ways', 'Cut off entirely, or almost'],
        ['Lasts', 'Permanent design', 'Often temporary, such as quarantining an infected laptop'],
        ['Example', 'Payment servers in their own VLAN behind firewall rules', 'An air-gapped control network, a sandbox, a quarantine network'],
      ],
    ),
    p('An ACL is read from the top, and the first rule that matches wins. This is the server VLAN\'s ACL at Fernco, with one mistake:'),
    table(
      ['#', 'Action', 'Source', 'Destination', 'Port', 'Effect'],
      [
        ['1', 'Allow', '10.0.8.0/24 (admins)', '10.0.3.0/24 (servers)', '22', 'Admins can Secure Shell (SSH) to the servers'],
        ['2', 'Allow', 'Any', '10.0.3.0/24', 'Any', '**The mistake**: everything is allowed from here on'],
        ['3', 'Deny', '10.0.4.0/24 (office)', '10.0.3.0/24', '22', 'Never reached: rule 2 already matched'],
        ['4', 'Allow', '10.0.4.0/24', '10.0.3.10', '443', 'Never reached either'],
      ],
      { mono: [2, 3, 4] },
    ),
    p('Removing rule 2 fixes it: office PCs reach the web app on 443, SSH from the office is denied, and anything else falls to the **implicit deny** at the end.'),
    trap('An **allow list** blocks everything not on it, so it even stops unknown malware. A **deny list** blocks only what is listed, so anything new gets through.'),
    tryIt(['vlans', 'Segmentation: the whole family'], ['identity-access', 'File permissions on Linux']),

    h('Everyday mitigations', { objective: '2.5', keep: 'Patch known flaws, encrypt so stolen data is unreadable, monitor to catch what gets through, grant least privilege, enforce the secure configuration, and decommission old systems before they become forgotten weak spots.' }),
    table(
      ['Technique', 'What it prevents'],
      [
        ['**Patching**', 'Attacks on known, already fixed flaws, the most common way in'],
        ['**Encryption**', 'Stolen disks, backups or traffic being readable'],
        ['**Monitoring**', 'Attacks going unnoticed: logs, alerts and a security information and event management (SIEM) catch what other controls miss'],
        ['**Least privilege**', 'One stolen account reaching everything: each account has only what its job needs'],
        ['**Configuration enforcement**', 'Drift: settings changed by hand, by mistake or by an attacker are spotted and put back'],
        ['**Decommissioning**', 'Forgotten, unpatched systems still on the network; retired systems are removed and their data wiped. Every reference goes too: Domain Name System (DNS) records, firewall rules, accounts and certificates. A DNS name left pointing at a deleted cloud resource lets anyone who claims that resource\'s name take over the subdomain'],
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
    p('Protect admin credentials as well as devices. In pass-the-hash, an attacker dumps password hashes from a workstation\'s memory and reuses them without cracking them, so password length and rotation do not help. Admins sign in only from **privileged access workstations**: dedicated, locked-down computers used for nothing else. Windows **Credential Guard** walls off the memory that holds the hashes, and restricting **New Technology LAN Manager (NTLM)** removes the protocol that accepts a hash as proof.'),
    exam('"Reduce the attack surface" points to **disabling ports and protocols** and **removing unnecessary software**. "Only approved programs may run" is an **application allow list**.'),
    tryIt(['hardening', 'A checklist that works for any device'], ['hardening', 'Exercise: spot the weaknesses']),
    ...handsOn('endpoints', 'Hardening servers and workstations'),
    ...handsOn('linux', 'What is this server running?'),

    h('Layers against one attack', { objective: '2.5', keep: 'No single mitigation stops everything. Each step of an attack meets a different control, so the attacker has to beat all of them and the defenders only need one to hold.' }),
    p('A ransomware crew tries the same plan against Fernco. Each step meets a different mitigation:'),
    {
      type: 'sequence', title: 'Where each mitigation bites',
      steps: [
        { from: 'Attacker', to: 'Laptop', label: 'Emailed invoice.exe',
          note: '**Application allow list**: invoice.exe is not an approved program, so it never runs, even though no scanner has seen it before.' },
        { from: 'Attacker', to: 'Laptop', label: 'Macro tries a script instead',
          note: '**Endpoint protection** (EDR) blocks a document spawning a script. **Patching** closed the flaw the script would have used to gain admin rights.' },
        { from: 'Laptop', to: 'Other PCs', label: 'Spread over Server Message Block (SMB)',
          note: '**Host-based firewalls** refuse Server Message Block (SMB) between workstations, and **segmentation** keeps office PCs away from the server VLAN except on approved ports.' },
        { from: 'Laptop', to: 'File server', label: 'Use the stolen account',
          note: '**Least privilege**: the user can write only to their team\'s share, not the whole server, and is not an admin anywhere.' },
        { from: 'SOC', to: 'Laptop', label: 'Alert, then quarantine',
          note: '**Monitoring** raises the alert; the laptop is **isolated** on the quarantine network. The attacker had to beat every layer; one held.' },
      ],
    },
    p('Most crews now copy the data out before they encrypt it (**double extortion**), so paying is not the only pressure. Offline backups answer the encryption; only egress monitoring and **data loss prevention (DLP)** that catch the bulk upload answer the theft.'),

    h('Pick the mitigation', { objective: '2.5', keep: 'Run only one app: allow list. Infected machine: isolate. New device with factory password: change it and segment it. Server replaced: decommission it. Settings drifting: configuration enforcement.' }),
    decide('Fernco\'s mitigation requests', [
      {
        situation: 'The lobby kiosks should only ever run the visitor sign-in app.',
        question: 'Which mitigation fits best?',
        options: [
          { text: 'An application allow list with only the sign-in app', best: true, feedback: 'Right. When a device has one job, allowing only that program blocks everything else, known or not.' },
          { text: 'A deny list of known malware', feedback: 'A deny list only blocks what it names; any new program would still run on the kiosks.' },
          { text: 'Full-disk encryption', feedback: 'Encryption protects data if a kiosk is stolen; it does not stop programs from running.' },
        ],
      },
      {
        situation: 'EDR reports ransomware behavior on a laptop in accounts. It is still on the office network.',
        question: 'What comes first?',
        options: [
          { text: 'Patch the laptop', feedback: 'Patching takes time and does not stop malware already running from spreading.' },
          { text: 'Remove unnecessary software', feedback: 'Useful hardening later, but the urgent need is to stop the spread now.' },
          { text: 'Isolate it on the quarantine network', best: true, feedback: 'Right. Isolation cuts it off so the malware cannot reach other systems while it is investigated.' },
        ],
      },
      {
        situation: 'Facilities installed twelve new door cameras. They still use the maker\'s admin password and sit on the office network.',
        question: 'Which pair of mitigations fits?',
        options: [
          { text: 'Encryption and monitoring', feedback: 'Neither fixes a published password or keeps the cameras away from office PCs.' },
          { text: 'Change the default passwords and move them to their own segment', best: true, feedback: 'Right. A published password is the easiest way in, and a separate segment limits what a hacked camera can reach.' },
          { text: 'Decommission them and install endpoint protection', feedback: 'They are needed, and cameras usually cannot run endpoint protection software.' },
        ],
      },
      {
        situation: 'The old intranet server was replaced in June. In November it is still powered on and unpatched.',
        question: 'Which mitigation was skipped?',
        options: [
          { text: 'Decommissioning', best: true, feedback: 'Right. A replaced system should be removed from the network, its data wiped and its records closed.' },
          { text: 'Configuration enforcement', feedback: 'Enforcement keeps live systems on baseline; the real problem is that this one should not be live.' },
          { text: 'Isolation', feedback: 'Isolating it would reduce the risk, but the step that was missed was retiring it.' },
        ],
      },
    ], 'Choose the mitigation for each request.'),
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
