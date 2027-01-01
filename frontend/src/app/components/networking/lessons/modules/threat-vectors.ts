import { LessonBody } from '../../networking.model';
import { decide, exam, h, mcq, p, recap, table, trap, words } from '../dsl';
import { handsOn, wordsFrom } from '../hands-on';

export const THREAT_VECTORS: LessonBody = {
  goals: [
    'Name the message, image, file, voice and removable device vectors',
    'Explain why vulnerable, unsupported and agentless software widens the attack surface',
    'Recognize unsecure wireless, wired and Bluetooth networks, open ports, default credentials and supply chain vectors',
    'Tell the human vectors apart, from phishing and pretexting to watering holes and typosquatting',
  ],
  blocks: [
    recap('The 2.1 module covered **who** attacks and why. This module covers **how they get in**. Each route in is a **threat vector**, and all the routes into one organization together make up its **attack surface**: the more there are, the more there is to defend.'),
    words(
      ['Threat vector', 'A route an attacker uses to reach a target, such as email or an open port'],
      ['Attack surface', 'All the points where an attacker could try to get in'],
      ['Social engineering', 'Tricking people into giving access or information, instead of breaking technology'],
      ['Phishing', 'Fake messages that trick people into clicking, opening or revealing something'],
      ['Pretexting', 'Inventing a believable story to make a request seem legitimate'],
      ['Steganography', 'Hiding data or code inside an ordinary-looking file, such as an image'],
      ['Default credentials', 'The username and password a device ships with, often public'],
      ...wordsFrom('phishing', 'Spear phishing', 'Whaling', 'Vishing / smishing', 'BEC', 'Typosquatting'),
    ),

    h('Messages, files and devices', { objective: '2.2', keep: 'Email, SMS and instant messages deliver lures and links. Images can hide code (steganography); files carry malware; voice calls trick people; removable devices carry malware in by hand.' }),
    p('A **threat vector**, or **attack vector**, is the path an attacker takes to get in. The most common ones arrive as something a person opens, answers or plugs in:'),
    table(
      ['Vector', 'How it is used'],
      [
        ['**Email**', 'Phishing links, malicious attachments and fake invoices, including business email compromise'],
        ['**Short Message Service (SMS)**', 'Text messages with links to fake sites, such as a "missed delivery" message (smishing). Picture messages, the **Multimedia Message Service (MMS)**, can carry files too'],
        ['**Instant messaging (IM)**', 'Links and files sent through chat apps, often from a hijacked account the victim trusts. Junk sent this way is **spam over instant messaging (SPIM)**'],
        ['**Image-based**', 'Code or data hidden inside a picture with steganography, or a quick response (QR) code that leads to a fake site'],
        ['**File-based**', 'Documents, archives and installers that carry malware, such as an "invoice.pdf.exe". Disk images (.iso, .img) and archives act as containers that hide the payload from attachment filters, so block file types the business never needs'],
        ['**Voice call**', 'A caller posing as IT support or the bank asks for passwords or codes (vishing)'],
        ['**Removable device**', 'Universal Serial Bus (USB) drives left where staff will find and plug them in, which run malware'],
      ],
    ),

    h('Weak software and networks', { objective: '2.2', keep: 'Unpatched and unsupported software has known holes; agentless and client-based tools differ in what they expose. Unsecure Wi-Fi, wired ports and Bluetooth, open service ports and default credentials all widen the attack surface.' }),
    p('The **attack surface** is every point where an attacker could try to get in: each program, open port, wireless network and account. Removing or switching off what you do not need makes it smaller.'),
    table(
      ['Vector', 'Why it is a way in'],
      [
        ['**Vulnerable software**', 'Unpatched flaws let attackers run code or bypass controls, such as an old plugin in a website\'s **content management system (CMS)**. **Client-based** software installed on each device adds code to attack on every machine; **agentless** tools run on a server, leaving less on the devices but more depending on that server'],
        ['**Unsupported systems and applications**', 'Past their end of life, they get no more patches, so every new flaw stays open forever'],
        ['**Wireless**', 'Open or weakly protected Wi-Fi, a **rogue access point** plugged in without approval, or an **evil twin** copying a real network\'s name to capture users'],
        ['**Wired**', 'An open network socket in a meeting room lets anyone plug in, unless ports require authentication (802.1X)'],
        ['**Bluetooth**', 'Sending unwanted messages to nearby phones (bluejacking) or stealing data from them (bluesnarfing)'],
        ['**Open service ports**', 'Every listening port is a service an attacker can probe. Close what is not needed'],
        ['**Default credentials**', 'Devices left with their factory password, which is often published online'],
      ],
    ),
    ...handsOn('threats', 'Map the attack surface'),

    h('Supply chain', { objective: '2.2', keep: 'Managed service providers, vendors and suppliers all have access or deliver code and hardware. Attackers breach the weakest one to reach many customers at once.' }),
    table(
      ['Vector', 'Example', 'What limits the risk'],
      [
        ['**Managed service providers (MSPs)**', 'An attacker breaks into an IT provider and uses its remote access tools to reach all its clients. A **managed security service provider (MSSP)**, which runs a customer\'s security monitoring, is an even richer target', 'Give each provider only the access its job needs: its own account with multifactor authentication (MFA), reaching only the systems it looks after (a cooling vendor reaches the cooling network, nothing else), with every session logged'],
        ['**Vendors**', 'A software update from a trusted vendor is tampered with, so every customer installs the malware', 'Check the update\'s signature, roll it out to a few systems first, and watch what new versions do'],
        ['**Suppliers**', 'Hardware arrives with altered firmware or a hidden component added before delivery', 'Buy through authorized channels from vetted suppliers, verify firmware signatures, and inspect what arrives. Testing that the device works proves nothing about what else it does'],
      ],
    ),

    h('Human vectors and social engineering', { objective: '2.2', keep: 'Phishing (email), vishing (voice), smishing (SMS). Impersonation and pretexting invent a believable identity and story. BEC uses a real or spoofed business mailbox to redirect payments. Watering holes infect sites victims visit; typosquatting and brand impersonation copy real names.' }),
    p('**Social engineering** is tricking a person instead of breaking into a system. It comes in many forms:'),
    table(
      ['Attack', 'What it is'],
      [
        ['**Phishing**', 'Fake messages that lure people to click, open an attachment or enter a password'],
        ['**Vishing**', 'Phishing by voice call'],
        ['**Smishing**', 'Phishing by SMS text message'],
        ['**Impersonation**', 'Pretending to be someone trusted: a manager, IT support, a delivery driver'],
        ['**Pretexting**', 'The invented story behind a request, such as "I\'m from the auditors and need the payroll file today"'],
        ['**Business email compromise (BEC)**', 'Using a hijacked or spoofed business mailbox, often a supplier or executive, to redirect payments or request data. When it is a supplier\'s own real mailbox (**vendor email compromise**), every email authentication check passes'],
        ['**Spear phishing** and **whaling**', 'Phishing aimed at one person or team, using details about them. Whaling is spear phishing aimed at a senior executive'],
        ['**Watering hole**', 'Infecting a website the target group often visits, such as an industry forum, and waiting for them to come'],
        ['**Brand impersonation**', 'Copying a well-known company\'s logos and style in fake emails or sites'],
        ['**Typosquatting**', 'Registering a domain one typo away from the real one, such as fernco-payroll.example instead of fernco.example'],
        ['**Dumpster diving**', 'Searching an organization\'s rubbish for printouts, notes and old drives that help an attack. Shred paper and destroy drives'],
        ['**Shoulder surfing**', 'Watching someone type a password or PIN, over their shoulder or through a camera. A privacy screen and a covered keypad stop it'],
        ['**Misinformation and disinformation**', 'False information spread by mistake (misinformation) or on purpose to deceive (disinformation)'],
      ],
    ),
    p('Read domains from the right. Only one of these is Fernco\'s:'),
    table(
      ['Domain', 'Real?', 'Trick'],
      [
        ['fernco.example', 'Yes', 'The real domain'],
        ['fernc0.example', 'No', '**Typosquatting**: a zero for the letter o'],
        ['ferncoo.example', 'No', '**Typosquatting**: one extra letter, caught when people mistype'],
        ['fernco-payroll.example', 'No', 'A look-alike name with an added word; fernco.example never registered it'],
        ['fernco.example.pay-portal.example', 'No', 'The real domain is pay-portal.example; "fernco.example" is just a label at the front'],
      ],
      { mono: [0] },
    ),
    {
      type: 'sequence', title: 'A business email compromise against Fernco',
      steps: [
        { from: 'Attacker', to: 'Supplier', label: 'Phish the supplier\'s accounts clerk',
          note: 'A fake sign-in page captures the password of a clerk at Fernco\'s packaging supplier. The supplier has no multifactor authentication (MFA).' },
        { from: 'Attacker', to: 'Supplier mailbox', label: 'Read quietly for three weeks',
          note: 'The attacker learns who at Fernco pays invoices, how they write, and that a large invoice is due on the 28th.' },
        { from: 'Supplier mailbox', to: 'Fernco accounts', label: '"Our bank has changed"',
          note: 'From the supplier\'s **real** mailbox, in a real thread: "Please use our new account for this and future invoices." The **pretext** fits perfectly.' },
        { from: 'Attacker', to: 'Fernco accounts', label: 'A confirming phone call',
          note: '**Vishing**: a caller "from the supplier" confirms the change. The number came from the email signature, which the attacker edited.' },
        { from: 'Fernco accounts', to: 'Attacker', label: 'Payment of 84,000 sent',
          note: 'What stops it: a rule to confirm bank changes by calling a number already on file, never one given in the message.' },
      ],
    },
    trap('**Impersonation** is pretending to be someone; **pretexting** is the story that makes the request believable. Most attacks use both: "Hi, this is Sam from IT (impersonation), we are moving your mailbox tonight and need your code (pretext)".'),
    exam('A message from a supplier\'s **real** mailbox asking to change bank details is **business email compromise**. An attacker who infects a site the victims already visit is a **watering hole**.'),
    ...handsOn('phishing', 'Beyond email: a week of reports'),
    ...handsOn('phishing', 'Try it: which emails are phishing?'),

    h('Name the vector', { objective: '2.2', keep: 'Supplier\'s real mailbox: BEC. Site the victims already visit: watering hole. A trusted provider\'s tools turned on its clients: supply chain through an MSP. Code in a picture: image-based. Found USB: removable device.' }),
    decide('Fernco\'s threat reports', [
      {
        situation: 'Engineers at several firms in the same industry were infected after visiting a trade association\'s website, which had been altered.',
        question: 'Which vector is this?',
        options: [
          { text: 'Typosquatting', feedback: 'Victims went to the real site, not a misspelled copy. The real site itself was infected.' },
          { text: 'A watering hole', best: true, feedback: 'Right. The attacker infected a site the target group already visits and waited for them to come.' },
          { text: 'Brand impersonation', feedback: 'Nothing was copied; the genuine site was altered to infect its visitors.' },
        ],
      },
      {
        situation: 'Fernco\'s IT provider was breached, and its remote management tool was used to install ransomware at forty of its clients.',
        question: 'Which vector fits best?',
        options: [
          { text: 'Supply chain, through a managed service provider', best: true, feedback: 'Right. Breaching one MSP gave the attacker the trusted access it already had into all its clients.' },
          { text: 'Vulnerable software on Fernco\'s servers', feedback: 'No flaw at Fernco was used; the access came through the provider\'s legitimate tool.' },
          { text: 'Default credentials', feedback: 'The attacker used the MSP\'s real access, not a factory password.' },
        ],
      },
      {
        situation: 'Stickers with a QR code appear on the office car park\'s pay machines, leading to a fake payment page.',
        question: 'Which vector is this?',
        options: [
          { text: 'Smishing', feedback: 'Nothing was sent by text message; the lure is a printed code on the machine.' },
          { text: 'A removable device', feedback: 'Nothing is plugged in. The phone camera reads a printed image.' },
          { text: 'Image-based: a QR code leading to a fake site', best: true, feedback: 'Right. The QR code is an image that hides a link, sending victims to the attacker\'s page.' },
        ],
      },
      {
        situation: 'A caller claiming to be from the bank\'s fraud team asks an accounts clerk to read out the code just sent to their phone.',
        question: 'Which two techniques are combined here?',
        options: [
          { text: 'Phishing and typosquatting', feedback: 'No email or look-alike domain is involved; this is a phone call.' },
          { text: 'Vishing with impersonation and a pretext', best: true, feedback: 'Right. A voice call (vishing) from a fake bank officer (impersonation) with a fraud story (pretext).' },
          { text: 'Business email compromise', feedback: 'BEC uses a business mailbox. This attack happens entirely by voice.' },
        ],
      },
    ], 'Name the vector in each report.'),
  ],
  check: [
    mcq('Attackers compromise an industry association\'s website, knowing engineers from the target company visit it daily. What is this?',
      'A watering hole attack', ['Typosquatting', 'Business email compromise', 'Bluesnarfing'],
      'A watering hole infects a site the victims already visit, then waits for them.'),
    mcq('A caller claims to be from the help desk and says a password reset is urgent. Which vector is used?',
      'A voice call (vishing)', ['Smishing', 'A removable device', 'Steganography'],
      'Phishing by phone call is vishing.'),
    mcq('A finance clerk receives an email from a long-standing supplier\'s real mailbox asking to send future payments to a new bank account. What is the most likely attack?',
      'Business email compromise', ['A watering hole attack', 'Typosquatting', 'Brand impersonation'],
      'The supplier\'s real mailbox has been hijacked to redirect payments, which is business email compromise.'),
    mcq('Why do systems past their end of life widen the attack surface?',
      'They receive no more security patches', ['They always use default credentials', 'They cannot be connected to a network', 'They run only from removable devices'],
      'Without patches, every new flaw found in them stays open for good.'),
  ],
};
