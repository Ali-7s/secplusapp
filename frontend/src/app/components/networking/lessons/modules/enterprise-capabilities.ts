import { LessonBody } from '../../networking.model';
import { analogy, decide, exam, h, list, mcq, p, recap, steps, table, trap, tryIt, words } from '../dsl';
import { handsOn, wordsFrom } from '../hands-on';

export const ENTERPRISE_CAPABILITIES: LessonBody = {
  goals: [
    'Change firewall rules, access lists, ports and screened subnets to meet a requirement',
    'Tell signature from trend-based detection, and configure web and Domain Name System (DNS) filtering',
    'Explain Group Policy, Security-Enhanced Linux (SELinux) and choosing secure protocols, ports and transport',
    'Read Sender Policy Framework (SPF), DomainKeys Identified Mail (DKIM) and Domain-based Message Authentication, Reporting and Conformance (DMARC) records, explain alignment, and say what an email gateway adds',
    'Say what file integrity monitoring (FIM), data loss prevention (DLP), network access control (NAC), endpoint detection and response (EDR), extended detection and response (XDR) and user behavior analytics each add',
  ],
  blocks: [
    recap('Networking lesson 4 paired each insecure protocol with its secure version, and lesson 8 covered firewalls, rule lists, intrusion detection system (IDS) and intrusion prevention system (IPS), and screened subnets. The 2.5 module named the mitigations. This module covers the tools a 4.5 scenario asks you to change or add.'),
    words(
      ['Signature', 'A known pattern of an attack, such as a byte sequence or a request, that detection tools match against'],
      ['Web filter', 'A tool that allows or blocks websites by address, category or reputation'],
      ['Group Policy', 'The Windows domain feature that pushes settings to every computer and user centrally'],
      ['SELinux', 'Security-Enhanced Linux: mandatory access control on Linux that confines what each program may do'],
      ['FIM', 'File integrity monitoring: alerts when important files change'],
      ['NAC', 'Network access control: checks a device\'s identity and health before letting it join the network'],
      ...wordsFrom('endpoints', 'EDR', 'Host-based firewall', 'DNS filtering', 'UBA', 'DLP'),
      ...wordsFrom('linux', '`sudo`', '`nmap`', '`iptables`'),
    ),

    h('Firewalls and IDS/IPS', { objective: '4.5', keep: 'Firewall rules and access lists are read top down, first match wins, implicit deny last. Open only the ports and protocols needed, and keep public servers in the screened subnet. Signatures catch known attacks; trend or anomaly detection catches the unusual.' }),
    table(
      ['Capability', 'What to change'],
      [
        ['**Rules and access lists**', 'Add, remove or reorder allow and deny rules. Specific rules go above general ones; anything not allowed falls to the implicit deny'],
        ['**Ports and protocols**', 'Allow only the ports a service needs, such as Transmission Control Protocol (TCP) 443, and only from the sources that need them'],
        ['**Screened subnets**', 'Put internet-facing servers in their own zone, so a breached web server cannot reach the internal network'],
        ['**IDS/IPS signatures**', 'Match known attack patterns. Accurate, but blind to new attacks, so keep signatures updated'],
        ['**IDS/IPS trends**', 'Learn what is normal and flag changes, such as traffic spikes. Catches new attacks, with more false positives'],
        ['**Network or host**', 'A **network intrusion detection system (NIDS)** or **network-based intrusion prevention system (NIPS)** watches traffic on the wire. A **host-based intrusion detection system (HIDS)** runs on one server and sees what the network cannot, such as encrypted traffic after it is decrypted and changes to local files'],
      ],
    ),
    tryIt(['security-devices', 'Firewalls: the rule-based guard']),

    h('Rules and detection that hold up', { objective: '4.5', keep: 'Allow only the services needed, from the smallest source to the smallest destination, specific rules first. Signatures catch known attacks, anomaly detection catches new ones, and alerts must reach the people watching.' }),
    list(
      '**First match wins**: a broad rule above a specific one makes the specific one dead. Put narrow rules first.',
      '**Least privilege**: name the device, not the zone, when only one device needs access; name one service, never "any".',
      '**Stateful**: allow the connection in the direction it starts; the firewall lets replies back automatically.',
      '**Traffic inside a virtual local area network (VLAN) never reaches the firewall**, so only something watching the switch, such as an IDS on a mirror port, sees an attack between two PCs in the same zone.',
      '**Signatures** match known attacks precisely; **anomaly** detection catches the new and strange, with more false positives. Use both.',
      '**Detect mode** finds false positives safely before switching an IPS to **prevent** mode.',
      '**Alerts** go to the security information and event management (SIEM) system, where analysts look. Left on the sensor, they help nobody.',
    ),
    trap('Allowing a port is not the same as allowing an attack, but it does let one through. The firewall must allow Hypertext Transfer Protocol Secure (HTTPS) to the web shop, so an exploit sent over HTTPS passes it. That is exactly why an IPS and a web application firewall (WAF) sit behind the firewall.'),
    ...handsOn('linux', 'Scan a server and block an address'),

    h('Web and DNS filtering', { objective: '4.5', keep: 'Agent-based filters travel with each laptop; a centralized proxy filters a site\'s traffic. Filters scan URLs, block by category, apply block rules and check reputation. DNS filtering refuses to look up bad domains for every device.' }),
    table(
      ['Feature', 'What it does'],
      [
        ['**Agent-based**', 'Software on each device filters wherever it is, at home or on hotel Wi-Fi. The choice between **agent-based and agentless** tools comes up across security: agents see more, agentless tools need nothing installed'],
        ['**Centralized proxy**', 'All web traffic from a site goes through one proxy that filters it; devices off site are not covered. Browsers find the proxy through a **proxy auto-configuration (PAC)** file'],
        ['**Uniform resource locator (URL) scanning**', 'Checks each requested address and the page behind it for malicious content'],
        ['**Content categorization**', 'Sorts sites into categories, such as gambling or malware, so whole categories can be blocked'],
        ['**Block rules**', 'Specific sites or patterns an administrator always blocks or allows'],
        ['**Reputation**', 'Scores sites and domains by past behavior, blocking new or known-bad ones'],
        ['**DNS filtering**', 'The DNS resolver refuses to answer for bad domains, protecting every device that uses it, whatever the app. A **DNS sinkhole** answers for known-bad domains with an address the company controls, so malware whose servers keep moving to new addresses is still cut off, and every lookup that lands there names an infected machine'],
      ],
    ),
    exam('Laptops that leave the office need an **agent-based** filter. Phones, printers and Internet of Things (IoT) devices that cannot run an agent are covered by **DNS filtering**.'),

    h('Operating system security and secure protocols', { objective: '4.5', keep: 'Group Policy pushes settings to every Windows machine; SELinux confines Linux programs with mandatory rules. Choose the secure protocol, its port and an encrypted transport such as TLS or IPsec.' }),
    table(
      ['Item', 'What it means'],
      [
        ['**Group Policy**', 'Central Windows settings, kept in a **Group Policy object (GPO)**: password rules, disabling Universal Serial Bus (USB) storage, locking screens, applied to every computer in the domain'],
        ['**SELinux**', 'Labels every file and process and allows only what the policy permits, so a hacked web server cannot read files outside its role. In **permissive** mode it only logs what it would block (`avc: denied`) and enforces nothing, so production runs in **enforcing** mode. A denial when the file permissions look right usually means a wrong label (security context), such as on files moved with `mv` from a home folder: relabel them with `restorecon` instead of turning SELinux off'],
        ['**Secure protocol selection**', 'Pick the secure protocol: SSH not Telnet, SSH File Transfer Protocol (SFTP) not File Transfer Protocol (FTP), Hypertext Transfer Protocol Secure (HTTPS) not Hypertext Transfer Protocol (HTTP), Lightweight Directory Access Protocol Secure (LDAPS) not Lightweight Directory Access Protocol (LDAP)'],
        ['**Port selection**', 'Use and allow the secure protocol\'s port, such as TCP 22 or 443, and close the insecure one'],
        ['**Transport method**', 'Encrypt the connection itself, with Transport Layer Security (TLS) for applications or Internet Protocol Security (IPsec) for whole networks'],
      ],
    ),
    tryIt(['ports-to-know', 'Memory hooks']),

    h('How email proves where it came from', { objective: '4.5', keep: 'Anyone can type any From address, so receivers check three DNS records. SPF: may this server send for the domain? DKIM: does the message signature verify? DMARC: did one of them pass for the From domain, and what to do if not.' }),
    p('Mail servers hand messages to each other with **Simple Mail Transfer Protocol (SMTP)** on port 25 (networking lesson 4). SMTP never checks who the sender is. The **From** line a reader sees is just text the sending server writes, so an attacker can put `ceo@fernco.example` there from any server in the world. That is **email spoofing**.'),
    p('A message really carries **two** sender addresses. The **envelope sender** (also called the return path) is handed to the receiving server before the message itself and is where bounced mail goes; readers never see it. The **header From** is the address the mail app shows. They can be different, and that gap matters below.'),
    p('To stop spoofing, a domain\'s owner publishes three settings as **TXT records** in its DNS (networking lesson 7), and every receiving server looks them up.'),
    analogy('**SPF** is a guest list: which mail servers may send for the domain. **DKIM** is a wax seal on each letter: it shows which domain sealed it and that nobody opened and changed it. **DMARC** is the owner\'s note to the doorman: the seal or the guest list must match the name on the letter, and here is what to do with letters that fail.'),
    {
      type: 'sequence',
      title: 'A partner\'s mail server checks a message from Fernco',
      steps: [
        {
          from: 'Fernco mail server', to: 'Partner mail server', label: 'Delivers a message (SMTP)',
          note: 'Before deciding anything, the partner\'s server notes the **Internet Protocol (IP) address** that connected, the **envelope sender** and the **header From**. Fernco\'s server also added a **DKIM-Signature** header to the message.',
          snapshots: [{ label: 'What the receiver knows', fields: [
            { name: 'Connecting IP', value: '198.51.100.10' },
            { name: 'Envelope sender', value: 'bounces@fernco.example' },
            { name: 'Header From', value: 'billing@fernco.example' },
            { name: 'DKIM-Signature', value: 'd=fernco.example; s=s1' },
          ] }],
        },
        {
          from: 'Partner mail server', to: 'DNS', label: 'SPF record for fernco.example',
          note: 'It takes the **envelope sender\'s** domain and looks up its SPF record: `v=spf1 ip4:198.51.100.10 include:_spf.mailer.example -all`. The connecting IP is on the list, so **SPF passes** for fernco.example.',
          snapshots: [{ label: 'Results so far', fields: [
            { name: 'SPF', value: 'pass, for fernco.example', changed: true },
            { name: 'DKIM', value: 'not checked yet' },
            { name: 'DMARC', value: 'not checked yet' },
          ] }],
        },
        {
          from: 'Partner mail server', to: 'DNS', label: 'DKIM key at s1._domainkey.fernco.example',
          note: 'The signature names the **signing domain** (`d=fernco.example`) and a **selector** (`s=s1`), the label of the key that signed it. Together they give the DNS name where Fernco publishes its **public key**. The server hashes the message and checks the signature with that key. It matches, so the signed parts were not changed on the way: **DKIM passes** for fernco.example.',
          snapshots: [{ label: 'Results so far', fields: [
            { name: 'SPF', value: 'pass, for fernco.example' },
            { name: 'DKIM', value: 'pass, for fernco.example', changed: true },
            { name: 'DMARC', value: 'not checked yet' },
          ] }],
        },
        {
          from: 'Partner mail server', to: 'DNS', label: 'DMARC record at _dmarc.fernco.example',
          note: 'The record is `v=DMARC1; p=reject; rua=mailto:dmarc@fernco.example`. DMARC passes only if SPF or DKIM passed **for the same domain as the header From**. That match is called **alignment**. Both passes are for fernco.example, the From domain, so **DMARC passes**.',
          snapshots: [{ label: 'Results so far', fields: [
            { name: 'SPF', value: 'pass, for fernco.example' },
            { name: 'DKIM', value: 'pass, for fernco.example' },
            { name: 'DMARC', value: 'pass: aligned with the From domain', changed: true },
          ] }],
        },
        {
          from: 'Partner mail server', to: 'Recipient\'s inbox', label: 'Delivers',
          note: 'The message is delivered. Once a day the partner also sends Fernco a **report** at the `rua` address, counting the messages that claimed to be from fernco.example and which of them passed. Had DMARC failed, `p=reject` would have told the partner to refuse the message.',
        },
      ],
    },
    exam('**SPF** checks the **sending server**. **DKIM** checks the **message**: who signed it, and that it was not changed. **DMARC** checks that one of them passed for the **From** domain, and sets the **policy**: none, quarantine or reject.'),

    h('Reading SPF, DKIM and DMARC records', { objective: '4.5', keep: 'SPF: ip4 and include list who may send; -all fails everyone else, ~all soft fails, +all lets anyone send. DKIM: d= is the signing domain, s= the selector that finds the public key. DMARC: p=none, quarantine or reject; rua= gets reports.' }),
    p('Fernco\'s **SPF** record: `v=spf1 ip4:198.51.100.10 include:_spf.mailer.example -all`'),
    table(
      ['Part', 'What it means'],
      [
        ['`v=spf1`', 'This TXT record is an SPF record'],
        ['`ip4:` and `ip6:`', 'These addresses may send for the domain, such as the company\'s own mail gateway'],
        ['`a` and `mx`', 'The servers in the domain\'s own A or mail exchanger (MX) records may send'],
        ['`include:`', 'Also allow every server in another domain\'s SPF record, such as a newsletter or customer relationship management (CRM) service that sends for you'],
        ['`-all`', 'Every other server **fails** (a hard fail). The strict ending'],
        ['`~all`', 'Every other server **soft fails**: usually accepted but marked suspicious. Used while testing'],
        ['`+all`', 'Any server may send. Never use it: it makes SPF pointless'],
      ],
    ),
    trap('SPF checks only the **envelope sender**, which readers never see. An attacker can pass SPF for their own domain while showing yours in the From line. Only **DMARC** ties the result to the From address.'),
    p('**DKIM** has two halves. The sending server adds a signature header to every message, and the domain publishes the matching public key in DNS:'),
    p('`DKIM-Signature: v=1; a=rsa-sha256; d=fernco.example; s=s1; h=from:to:subject:date; bh=...; b=...`'),
    p('`s1._domainkey.fernco.example TXT "v=DKIM1; k=rsa; p=MIIBIjANBg..."`'),
    table(
      ['Part', 'What it means'],
      [
        ['`d=`', 'The **signing domain**: the domain vouching for this message'],
        ['`s=`', 'The **selector**: which of the domain\'s keys signed it. Each sending service can have its own key, and keys can be replaced'],
        ['`h=`', 'The headers the signature covers. The body is always covered, through its hash'],
        ['`bh=` and `b=`', 'The hash of the body, and the signature itself, made with the private key'],
        ['`_domainkey`', 'Where the public key is found in DNS: the selector, then `_domainkey`, then the domain'],
        ['`p=` (key record)', 'The **public key**. The private key never leaves the sending server'],
      ],
    ),
    p('This is the digital signature from the 1.4 module: made with the private key, checked with the public key. If anyone changes the body or a signed header on the way, the hash no longer matches and DKIM fails. DKIM does not encrypt anything; the message is still readable.'),
    p('**DMARC**: `_dmarc.fernco.example TXT "v=DMARC1; p=reject; rua=mailto:dmarc@fernco.example"`'),
    table(
      ['Part', 'What it means'],
      [
        ['`p=none`', 'Monitor only: deliver failing mail as normal, but send reports'],
        ['`p=quarantine`', 'Put failing mail in the spam or junk folder'],
        ['`p=reject`', 'Refuse failing mail, so it is never delivered'],
        ['`rua=`', 'Where receivers send daily **aggregate reports**: which servers sent mail as your domain, and whether it passed'],
      ],
    ),

    h('DMARC alignment and rollout', { objective: '4.5', keep: 'DMARC needs SPF or DKIM to pass for the From domain; one aligned pass is enough. Forwarding breaks SPF but not DKIM. Roll out p=none and read the reports, then quarantine, then reject. Never fix a failing sender by weakening the records.' }),
    {
      type: 'flow', direction: 'down', caption: 'How a receiver decides DMARC',
      nodes: [
        { label: 'SPF', sub: 'Is the connecting server in the envelope sender domain\'s record?', tone: 'neutral' },
        { label: 'DKIM', sub: 'Does a signature verify, and for which d= domain?', tone: 'neutral' },
        { label: 'Alignment', sub: 'Did at least one of them pass for the header From domain?', tone: 'accent' },
        { label: 'Policy', sub: 'Aligned: deliver. Not aligned: p=none delivers, p=quarantine sends to spam, p=reject refuses', tone: 'warn' },
      ],
    },
    list(
      '**One aligned pass is enough.** DMARC needs SPF **or** DKIM to pass for the From domain, not both.',
      '**Forwarding breaks SPF, not DKIM.** When a mailing list or another company\'s server forwards a message, the connecting IP is the forwarder\'s, which is not in your SPF record. An unchanged message keeps its valid DKIM signature, so DMARC still passes. That is why you sign everything with DKIM.',
      '**A pass for another domain does not count.** An attacker can set up SPF and DKIM for `attacker.example` and pass both. If the From line says `fernco.example`, neither pass is aligned, so DMARC fails.',
    ),
    p('**Rolling out DMARC** goes in stages, because a strict policy on day one blocks your own mail from any service you forgot about:'),
    steps(
      'Publish SPF and sign with DKIM for **every** service that sends as your domain: the mail servers, plus the newsletter, CRM, payroll and help desk services.',
      'Publish DMARC with `p=none` and read the `rua` reports for a few weeks. They show every server sending as you, including ones you missed and any spoofers.',
      'Add the missing senders, then move to `p=quarantine`.',
      'Move to `p=reject` once the reports show only legitimate mail.',
    ),
    trap('When a legitimate service fails, do not weaken the records with `+all` or a return to `p=none`. Add the service to SPF with `include:`, or have it sign with DKIM for your domain.'),

    h('What the checks miss, and the email gateway', { objective: '4.5', keep: 'Lookalike domains, hacked real mailboxes, display name tricks and malicious attachments still pass SPF, DKIM and DMARC. STARTTLS and S/MIME add encryption. An email gateway filters spam, phishing, attachments and links, tags external mail and stops data leaving.' }),
    table(
      ['Still gets through', 'Why the checks pass'],
      [
        ['**Lookalike domains**', 'Mail from `fernco-billing.example` passes all three checks for its own domain. Only people and filters notice the name is wrong'],
        ['**A hacked real mailbox**', 'The message really comes from Fernco\'s servers and is properly signed'],
        ['**Display name tricks**', '"Fernco Payroll" at `payroll@freemail.example` passes for freemail.example. DMARC checks the domain, not the name shown'],
        ['**Malicious content**', 'The checks prove who sent a message, not whether its link or attachment is safe'],
      ],
    ),
    p('The checks do not hide what a message says, either. Servers encrypt the hop between them with **STARTTLS** (networking lesson 4), and **Secure/Multipurpose Internet Mail Extensions (S/MIME)** signs and encrypts a message from sender to recipient with their certificates.'),
    p('An **email gateway** sits in front of the mail servers and handles the rest:'),
    table(
      ['Gateway feature', 'What it does'],
      [
        ['**Authentication checks**', 'Runs SPF, DKIM and DMARC on incoming mail, and signs outgoing mail with DKIM'],
        ['**Spam and phishing filters**', 'Scores messages by sender reputation, content and lookalike domains'],
        ['**Attachment sandboxing**', 'Opens attachments in an isolated system and blocks the ones that act maliciously'],
        ['**Link checks**', 'Rewrites links so each one is checked again when it is clicked, not only when it arrived'],
        ['**External sender tags**', 'Adds a banner such as "External sender", so a fake internal message stands out'],
        ['**Outbound DLP**', 'Stops sensitive data, such as card numbers, leaving by email'],
      ],
    ),
    exam('An exact **spoof of your own domain** is stopped by **DMARC with p=reject**. A **lookalike domain** or a **display name trick** passes DMARC: the answer is the **email gateway** or **user training**.'),
    tryIt(['threat-vectors', 'Try it: which emails are phishing?']),
    ...handsOn('phishing', 'Try it: deliver, quarantine or reject'),
    ...handsOn('phishing', 'Practice: email records at exam level'),

    h('Monitoring and response tools', { objective: '4.5', keep: 'FIM spots changed files. DLP stops sensitive data leaving. NAC checks devices before they join. EDR watches and responds on endpoints; XDR links endpoint, network, email and cloud. User behavior analytics flags accounts acting unusually.' }),
    table(
      ['Tool', 'What it adds'],
      [
        ['**File integrity monitoring (FIM)**', 'Alerts when system or important files change, such as a modified web page or system binary. It compares each file\'s hash with a **baseline** taken when the system was known to be good: on Linux, `sha256sum -c` against a baseline list prints FAILED for every changed file. Keep the baseline where an attacker cannot rewrite it'],
        ['**DLP**', 'Spots sensitive data leaving by email, upload or USB, and blocks or reports it. It can only match content it can read, so decide what happens to encrypted archives and other files it cannot inspect, such as holding them for review'],
        ['**NAC**', 'Checks each device\'s identity and health, such as patches and antivirus, before giving it access; unhealthy devices go to a quarantine network. The check runs through a **persistent** agent installed on company devices, a **dissolvable** agent that runs once and removes itself (for visitors), or **agentless** checks from the network'],
        ['**EDR**', 'Endpoint detection and response: records activity on each device, detects attacks and can isolate the device'],
        ['**XDR**', 'Extended detection and response: links EDR with network, email and cloud data to see a whole attack'],
        ['**User behavior analytics**', 'Learns each user\'s normal behavior and flags changes, such as a clerk downloading the whole customer database. **User and entity behavior analytics (UEBA)** does the same for devices and service accounts too'],
        ['**Network detection and response (NDR) and managed detection and response (MDR)**', '**Network detection and response (NDR)** is EDR\'s idea applied to network traffic. **Managed detection and response (MDR)** is a provider that runs the detection tools and answers the alerts for you, around the clock'],
      ],
    ),
    ...handsOn('endpoints', 'Switch on the security tools'),

    h('Capability calls', { objective: '4.5', keep: 'Laptops off site: agent-based filtering. Devices that cannot run an agent: DNS filtering. A changed system file: FIM. An unpatched laptop joining: NAC. One user acting unlike themselves: user behavior analytics.' }),
    decide('Fernco\'s tooling requests', [
      {
        situation: 'Sales laptops spend most of the week on hotel and customer Wi-Fi, outside the office proxy.',
        question: 'How should their web traffic be filtered?',
        options: [
          { text: 'An agent-based filter on each laptop', best: true, feedback: 'Right. Software on the device filters wherever it is, which a centralized office proxy cannot do.' },
          { text: 'A stricter rule set on the office proxy', feedback: 'The laptops are not behind the office proxy most of the week, so its rules never apply to them.' },
          { text: 'Group Policy disabling USB storage', feedback: 'That controls USB devices, not which websites the laptops can reach.' },
        ],
      },
      {
        situation: 'An attacker replaced the web shop\'s payment page with a copy that also sends card numbers to them. Nobody noticed for a week.',
        question: 'Which tool would have raised the alarm the same day?',
        options: [
          { text: 'NAC', feedback: 'NAC checks devices as they join the network; it does not watch files on the web server.' },
          { text: 'DNS filtering', feedback: 'DNS filtering stops users reaching bad domains; the change happened on Fernco\'s own server.' },
          { text: 'File integrity monitoring on the web server', best: true, feedback: 'Right. FIM alerts when an important file such as a payment page changes unexpectedly.' },
        ],
      },
      {
        situation: 'A visitor plugs an unpatched laptop with no antivirus into a meeting room socket.',
        question: 'What should keep it off the office network?',
        options: [
          { text: 'DLP', feedback: 'DLP watches for sensitive data leaving; it does not decide which devices may join.' },
          { text: 'NAC, sending it to a quarantine network', best: true, feedback: 'Right. NAC checks identity and health before granting access, and puts failing devices in quarantine.' },
          { text: 'SELinux', feedback: 'SELinux confines programs on a Linux system; it does not control who joins the network.' },
        ],
      },
      {
        situation: 'A payroll clerk who normally opens 20 records a day exported all 4,000 employee records at 23:00.',
        question: 'Which capability is built to flag this?',
        options: [
          { text: 'User behavior analytics', best: true, feedback: 'Right. It learns each person\'s normal activity and flags a sharp change like this one.' },
          { text: 'A layer 4 firewall rule', feedback: 'The clerk used an allowed connection; addresses and ports look perfectly normal.' },
          { text: 'Protocol selection', feedback: 'Choosing secure protocols protects data in transit, not against a user misusing their own access.' },
        ],
      },
    ], 'Pick the tool for each request.'),
  ],
  check: [
    mcq('Spoofed emails claim to come from the company\'s domain. Which record tells receiving servers to reject messages that fail authentication?',
      'DMARC', ['SPF', 'DKIM', 'An MX record'],
      'SPF and DKIM let receivers check a message; DMARC is the policy saying what to do when the checks fail.'),
    mcq('Fernco publishes `p=reject`. A message with From: billing@fernco.example passed SPF and DKIM, both for attacker.example. What does the receiver do?',
      'Rejects it, because neither pass matches the From domain', ['Delivers it, because both SPF and DKIM passed', 'Quarantines it, because DKIM signs only the body', 'Delivers it, because DMARC reads only the display name'],
      'DMARC needs a pass that aligns with the From domain. Passes for attacker.example do not count, so the reject policy applies.'),
    mcq('Sales laptops are often used at home and in hotels. Which web filter keeps protecting them there?',
      'An agent-based web filter', ['A centralized proxy at head office', 'A screened subnet', 'A layer 4 firewall rule'],
      'An agent on the laptop filters wherever it goes; a centralized proxy only covers traffic passing through it.'),
    mcq('An administrator must disable USB storage on all 2,000 Windows computers in the domain. What is the most efficient way?',
      'Group Policy', ['SELinux', 'File integrity monitoring', 'DNS filtering'],
      'Group Policy pushes one setting to every computer in a Windows domain.'),
    mcq('A new attack has no signature yet. Which detection method is most likely to notice it?',
      'Trend or anomaly-based detection', ['Signature-based detection', 'A block list of known sites', 'An SPF record'],
      'Trend-based detection flags changes from normal behavior, so it can catch attacks nobody has a signature for.'),
  ],
};
