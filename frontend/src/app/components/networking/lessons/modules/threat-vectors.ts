import { LessonBody } from '../../networking.model';
import { exam, h, mcq, p, recap, table, trap, words } from '../dsl';

export const THREAT_VECTORS: LessonBody = {
  goals: [
    'Name the message, image, file, voice and removable device vectors',
    'Explain why vulnerable, unsupported and agentless software widens the attack surface',
    'Recognize unsecure wireless, wired and Bluetooth networks, open ports, default credentials and supply chain vectors',
    'Tell the human vectors apart, from phishing and pretexting to watering holes and typosquatting',
  ],
  blocks: [
    recap('Module 5 covered **who** attacks and why. This module covers **how they get in**. Each route in is a **threat vector**, and all the routes into one organization together make up its **attack surface**: the more there are, the more there is to defend.'),
    words(
      ['Threat vector', 'A route an attacker uses to reach a target, such as email or an open port'],
      ['Attack surface', 'All the points where an attacker could try to get in'],
      ['Social engineering', 'Tricking people into giving access or information, instead of breaking technology'],
      ['Phishing', 'Fake messages that trick people into clicking, opening or revealing something'],
      ['Pretexting', 'Inventing a believable story to make a request seem legitimate'],
      ['Steganography', 'Hiding data or code inside an ordinary-looking file, such as an image'],
      ['Default credentials', 'The username and password a device ships with, often public'],
    ),

    h('Messages, files and devices', { objective: '2.2', keep: 'Email, SMS and instant messages deliver lures and links. Images can hide code (steganography); files carry malware; voice calls trick people; removable devices carry malware in by hand.' }),
    table(
      ['Vector', 'How it is used'],
      [
        ['**Email**', 'Phishing links, malicious attachments and fake invoices, including business email compromise'],
        ['**SMS**', 'Text messages with links to fake sites, such as a "missed delivery" message (smishing)'],
        ['**Instant messaging**', 'Links and files sent through chat apps, often from a hijacked account the victim trusts'],
        ['**Image-based**', 'Code or data hidden inside a picture with steganography, or a QR code that leads to a fake site'],
        ['**File-based**', 'Documents, archives and installers that carry malware, such as an "invoice.pdf.exe"'],
        ['**Voice call**', 'A caller posing as IT support or the bank asks for passwords or codes (vishing)'],
        ['**Removable device**', 'USB drives left where staff will find and plug them in, which run malware'],
      ],
    ),

    h('Weak software and networks', { objective: '2.2', keep: 'Unpatched and unsupported software has known holes; agentless and client-based tools differ in what they expose. Unsecure Wi-Fi, wired ports and Bluetooth, open service ports and default credentials all widen the attack surface.' }),
    table(
      ['Vector', 'Why it is a way in'],
      [
        ['**Vulnerable software**', 'Unpatched flaws let attackers run code or bypass controls. **Client-based** software installed on each device adds code to attack on every machine; **agentless** tools run on a server, leaving less on the devices but more depending on that server'],
        ['**Unsupported systems and applications**', 'Past their end of life, they get no more patches, so every new flaw stays open forever'],
        ['**Wireless**', 'Open or weakly protected Wi-Fi, a **rogue access point** plugged in without approval, or an **evil twin** copying a real network\'s name to capture users'],
        ['**Wired**', 'An open network socket in a meeting room lets anyone plug in, unless ports require authentication (802.1X)'],
        ['**Bluetooth**', 'Sending unwanted messages to nearby phones (bluejacking) or stealing data from them (bluesnarfing)'],
        ['**Open service ports**', 'Every listening port is a service an attacker can probe. Close what is not needed'],
        ['**Default credentials**', 'Devices left with their factory password, which is often published online'],
      ],
    ),

    h('Supply chain', { objective: '2.2', keep: 'Managed service providers, vendors and suppliers all have access or deliver code and hardware. Attackers breach the weakest one to reach many customers at once.' }),
    table(
      ['Vector', 'Example'],
      [
        ['**Managed service providers (MSPs)**', 'An attacker breaks into an IT provider and uses its remote access tools to reach all its clients'],
        ['**Vendors**', 'A software update from a trusted vendor is tampered with, so every customer installs the malware'],
        ['**Suppliers**', 'Hardware arrives with altered firmware or a hidden component added before delivery'],
      ],
    ),

    h('Human vectors and social engineering', { objective: '2.2', keep: 'Phishing (email), vishing (voice), smishing (SMS). Impersonation and pretexting invent a believable identity and story. BEC uses a real or spoofed business mailbox to redirect payments. Watering holes infect sites victims visit; typosquatting and brand impersonation copy real names.' }),
    table(
      ['Attack', 'What it is'],
      [
        ['**Phishing**', 'Fake messages that lure people to click, open an attachment or enter a password'],
        ['**Vishing**', 'Phishing by voice call'],
        ['**Smishing**', 'Phishing by SMS text message'],
        ['**Impersonation**', 'Pretending to be someone trusted: a manager, IT support, a delivery driver'],
        ['**Pretexting**', 'The invented story behind a request, such as "I\'m from the auditors and need the payroll file today"'],
        ['**Business email compromise (BEC)**', 'Using a hijacked or spoofed business mailbox, often a supplier or executive, to redirect payments or request data'],
        ['**Watering hole**', 'Infecting a website the target group often visits, such as an industry forum, and waiting for them to come'],
        ['**Brand impersonation**', 'Copying a well-known company\'s logos and style in fake emails or sites'],
        ['**Typosquatting**', 'Registering a domain one typo away from the real one, such as fernco-payroll.example instead of fernco.example'],
        ['**Misinformation and disinformation**', 'False information spread by mistake (misinformation) or on purpose to deceive (disinformation)'],
      ],
    ),
    trap('**Impersonation** is pretending to be someone; **pretexting** is the story that makes the request believable. Most attacks use both: "Hi, this is Sam from IT (impersonation), we are moving your mailbox tonight and need your code (pretext)".'),
    exam('A message from a supplier\'s **real** mailbox asking to change bank details is **business email compromise**. An attacker who infects a site the victims already visit is a **watering hole**.'),
    {
      type: 'cta', to: '/lessons/phishing', icon: 'touch_app',
      label: 'Practice it hands-on: phishing and email security',
      note: 'Inspect an inbox for warning signs and sort a week of suspicious reports.',
    },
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
