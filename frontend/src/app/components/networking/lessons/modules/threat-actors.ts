import { LessonBody } from '../../networking.model';
import { decide, exam, h, mcq, p, recap, table, trap, words } from '../dsl';
import { handsOn, wordsFrom } from '../hands-on';

export const THREAT_ACTORS: LessonBody = {
  goals: [
    'Name the six threat actors the exam lists and what drives each one',
    'Compare actors by where they are (internal or external), their resources and their skill',
    'Match a motivation, such as espionage or revenge, to the actor most likely to have it',
    'Explain why shadow IT counts as a threat even though nobody means harm',
  ],
  blocks: [
    recap('The 1.2 module covered what security protects: confidentiality, integrity and availability. This module is about **who** attacks them and **why**, because the attacker\'s goal and resources decide which controls matter most.'),
    words(
      ['Threat actor', 'A person or group that poses a threat to an organization, on purpose or by accident'],
      ['Internal / external', 'Whether the actor is inside the organization (staff, contractors) or outside it'],
      ['Sophistication', 'How skilled an actor is, from running tools others wrote to writing new attacks'],
      ['Advanced persistent threat (APT)', 'A skilled, well-funded group that gets in quietly and stays for months or years, usually a nation-state'],
      ['Exfiltration', 'Copying data out of an organization without permission'],
      ['Espionage', 'Spying: stealing secrets for a government or a competitor'],
      ['Hacktivist', 'An attacker driven by political or social beliefs'],
      ['Shadow IT', 'Systems and services staff use without the IT department knowing or approving'],
      ...wordsFrom('threats', 'Insider threat', 'Nation-state actor', 'Organized crime', 'Unskilled attacker'),
    ),

    h('The six threat actors', { objective: '2.1', keep: 'Nation-state: espionage and war, the most resources (APTs). Organized crime: money. Hacktivist: beliefs. Insider: access already, often revenge or money. Unskilled attacker: borrowed tools, thrills. Shadow IT: unapproved systems, no intent to harm.' }),
    table(
      ['Actor', 'Goals', 'Resources and skill'],
      [
        ['**Nation-state**: government agencies and the groups they sponsor', 'Espionage, stealing secrets, disrupting another country, war', 'The most: large budgets, custom tools, zero-day exploits, patience (APTs)'],
        ['**Organized crime**: criminal groups run like businesses', 'Money: ransomware, fraud, card skimming on shop checkout pages, selling stolen data', 'High: well funded, often buy and sell tools and access'],
        ['**Hacktivist**: people attacking for a cause', 'Publicity for their beliefs: defacing sites, leaking data, distributed denial of service (DDoS)', 'Low to medium, sometimes many volunteers'],
        ['**Insider threat**: staff, contractors or partners with legitimate access', 'Revenge, money, or simple mistakes', 'Varies, but they start inside with access and knowledge'],
        ['**Unskilled attacker**: someone running tools others wrote', 'Thrills, bragging rights, chaos', 'Low: cannot write their own attacks'],
        ['**Shadow IT**: staff using unapproved apps, cloud services, devices or code they wrote themselves', 'Getting work done faster, with no harm intended', 'Not an attacker, but creates systems nobody secures or watches'],
      ],
    ),
    p('A skilled, well-funded group that gets in quietly and keeps hidden access for months or years is called an **advanced persistent threat (APT)**. Most APTs are nation-states or groups they sponsor.'),
    p('Organized crime splits an attack into specialist jobs, like a business. **Initial access brokers** break into networks and sell the way in. Ransomware developers rent their malware to affiliates who run the attacks and share the ransom, which is called **ransomware as a service (RaaS)**.'),
    trap('An **insider threat** does not have to be malicious. An employee who emails customer data to a personal account by mistake is an unintentional insider threat. Insiders are the hardest to stop with perimeter controls, because they are already inside. But when the clue is technology IT never approved, such as a personal cloud account or a script an engineer wrote and ran against production, the answer is **shadow IT**, even if it causes an outage.'),

    h('Comparing actors: attributes', { objective: '2.1', keep: 'Three attributes compare actors: internal or external, resources and funding, and sophistication. More resources and skill mean more patient, targeted and hard-to-detect attacks.' }),
    table(
      ['Attribute', 'Low end', 'High end'],
      [
        ['**Internal or external**: are they inside?', 'External: must break in first', 'Internal: already has access and knows the systems'],
        ['**Resources and funding**: money, time, staff', 'One person, free tools', 'A government budget, teams, years of patience'],
        ['**Sophistication**: how skilled are they?', 'Runs downloaded scripts', 'Finds new flaws and writes custom malware'],
      ],
    ),
    table(
      ['Clue in the evidence', 'Points to', 'Why'],
      [
        ['Malware no one has seen before, built for this target', 'High sophistication: nation-state or top crime group', 'Writing new tools costs skill and money'],
        ['A public exploit pasted from a forum, run against everything', 'Unskilled attacker', 'No targeting, no new tools'],
        ['A ransom note or extortion threat', 'Organized crime', 'The goal is payment'],
        ['A defaced home page with a political message', 'Hacktivist', 'The goal is publicity for a cause'],
        ['Data taken slowly for months, no demand', 'Nation-state (espionage)', 'Secrets are worth most when the victim never knows'],
        ['A sysadmin on notice downloading the customer list at 2 a.m.', 'Malicious insider (revenge or money)', 'Legitimate access, used at an odd time'],
        ['Company files on a personal cloud drive, shared with a client', 'Shadow IT', 'No harm meant, but nobody secures it'],
        ['A site flooded by a $10 rented "stress test" service (a **booter**, DDoS for hire)', 'Unskilled attacker', 'Renting a ready-made attack needs no skill or funding'],
        ['Comments in one language, timestamps in one country\'s working hours', 'Nobody yet: clues like these can be planted', 'Skilled actors leave **false flags** to blame someone else, so attribution is hard, though not impossible'],
      ],
    ),
    p('Resources change over time. A crime group that reinvests its profits in bought exploits and full-time developers grows more capable every year.'),
    exam('Clues in a question: "well funded, stayed undetected for months, stole designs" points to a **nation-state** or **APT**. "Encrypted files and demanded payment" points to **organized crime**. "Defaced the website with a political message" points to a **hacktivist**. "Used a publicly available tool, caused little damage" points to an **unskilled attacker**.'),

    h('Motivations', { objective: '2.1', keep: 'Money: organized crime. Espionage and war: nation-states. Beliefs: hacktivists. Revenge: insiders. Chaos: unskilled attackers. Ethical: researchers reporting flaws through bug bounties, and whistleblowers reporting wrongdoing to a regulator.' }),
    table(
      ['Motivation', 'Looks like', 'Likely actor'],
      [
        ['**Data exfiltration**', 'Copying data out to sell, leak or use', 'Organized crime, nation-states, insiders'],
        ['**Espionage**', 'Stealing government or business secrets', 'Nation-states, sometimes competitors'],
        ['**Service disruption**', 'Taking systems offline, often with DDoS', 'Hacktivists, nation-states'],
        ['**Blackmail**', 'Threatening to leak or destroy data unless paid. **Double extortion** ransomware encrypts the files and threatens to publish stolen copies: financial gain plus blackmail', 'Organized crime (ransomware)'],
        ['**Financial gain**', 'Ransom, fraud, selling stolen data or access, or **cryptomining** on someone else\'s servers', 'Organized crime, some insiders'],
        ['**Philosophical or political beliefs**', 'Pushing a cause in public: defacing sites, leaking to the press, stirring unrest before an election', 'Hacktivists; nation-states when the target is an election'],
        ['**Ethical**', 'Doing what they believe is right: reporting a flaw so it gets fixed, or reporting wrongdoing to the authority that can act on it', 'Security researchers, through bug bounty programs and responsible disclosure; a **whistleblower** inside the company'],
        ['**Revenge**', 'Getting back at an employer, often after being fired or passed over', 'Insiders'],
        ['**Disruption or chaos**', 'Causing damage for its own sake', 'Unskilled attackers, hacktivists'],
        ['**War**', 'Attacking another country\'s infrastructure as part of a conflict, often with a **wiper** (malware that destroys data), sometimes dressed up as ransomware that cannot be decrypted', 'Nation-states'],
      ],
    ),
    trap('**Ethical** or **political**? An employee who hands proof of the company\'s misconduct to a regulator is a whistleblower: an insider threat with an ethical motive. An activist group leaking the same emails to the public to shame the company is a hacktivist with a political motive.'),
    p('War spills over. A wiper aimed at one country can spread through a shared software supplier and destroy data at companies that have nothing to do with the conflict (collateral damage).'),
    p('**Shadow IT** has none of these motives, which is why it is easy to miss. A team that signs up for a free file sharing service to swap files with a client has created a store of company data that IT does not know exists, cannot protect and will not include in backups or audits.'),
    ...handsOn('threats', 'Who is behind it? Read the evidence'),

    h('Two attacks, two kinds of actor', { objective: '2.1', keep: 'A nation-state stays quiet for months and takes secrets a little at a time. Organized crime moves in days and wants to be noticed, because the ransom note is how it gets paid. Tempo and noise are clues.' }),
    p('Watch how differently two actors go after the same company. First, a nation-state group interested in Fernco\'s new product designs:'),
    {
      type: 'sequence', title: 'An APT inside Fernco for seven months',
      steps: [
        { from: 'APT group', to: 'Engineer', label: 'Spear phish in March',
          note: 'A tailored email about a trade show the engineer really attends, from a look-alike domain registered months earlier. **Resources and patience**: they researched one person.' },
        { from: 'APT group', to: 'Laptop', label: 'Custom malware, never seen before',
          note: 'No antivirus signature matches, because the tool was written for this campaign. **Sophistication**: high.' },
        { from: 'Laptop', to: 'Design server', label: 'Quiet lateral movement',
          note: 'Using the engineer\'s own account during working hours, so the sign-ins look normal. No alarms for months.' },
        { from: 'Design server', to: 'APT group', label: 'Small transfers, every week',
          note: '**Exfiltration** a few megabytes at a time over Hypertext Transfer Protocol Secure (HTTPS), blending in with normal traffic. **Motivation**: espionage.' },
        { from: 'Threat intel', to: 'Fernco', label: 'Discovered in October',
          note: 'A government advisory lists the look-alike domain. The hunt finds seven months of access. The attackers never asked for anything.' },
      ],
    },
    p('Now organized crime, the same year:'),
    table(
      ['Hour', 'What the ransomware crew does'],
      [
        ['0', 'Buys access to a Fernco virtual private network (VPN) account from an initial access broker (stolen password, no multifactor authentication (MFA))'],
        ['2 to 20', 'Runs well-known tools to find the domain admins and the backup server'],
        ['30', 'Deletes the backups it can reach and copies 200 GB of files out'],
        ['40', 'Encrypts 300 servers at 2 a.m. on a Saturday'],
        ['41', 'Leaves a note: pay, or the copied files are published (**blackmail** for **financial gain**)'],
      ],
    ),

    h('Defend against the actor you face', { objective: '2.1', keep: 'Insiders: least privilege, monitoring and prompt offboarding. Organized crime: MFA, patching and offline backups. Nation-states: threat intelligence, EDR, segmentation and hunting. Hacktivists: DDoS protection and web hardening. Unskilled attackers: patch known flaws. Shadow IT: discover it and offer approved tools.' }),
    table(
      ['Actor', 'Controls that matter most'],
      [
        ['**Insider**', 'Least privilege, separation of duties, logging what admins do, and removing access the day someone leaves'],
        ['**Organized crime**', 'MFA on remote access, fast patching, offline or immutable backups, and an incident response plan'],
        ['**Nation-state**', 'Threat intelligence, endpoint detection and response (EDR), network segmentation and threat hunting, because some attacks will get past prevention'],
        ['**Hacktivist**', 'DDoS protection, hardened public websites and monitoring for leaked data'],
        ['**Unskilled attacker**', 'Patching known flaws and basic hardening stop the public tools they rely on'],
        ['**Shadow IT**', 'Discovering unapproved services, offering approved ones that are just as easy, and a clear policy'],
      ],
    ),
    decide('Who did this?', [
      {
        situation: 'Fernco\'s site shows a banner protesting its new factory. Customer emails appear on a public paste site the same day. No payment is demanded.',
        question: 'Which actor is most likely?',
        options: [
          { text: 'Organized crime', feedback: 'Criminal groups want payment. Nobody asked for money here, and the leak was free to anyone.' },
          { text: 'A hacktivist', best: true, feedback: 'Right. A cause-driven message and a public leak for publicity are the hacktivist pattern.' },
          { text: 'A nation-state', feedback: 'Nation-states usually stay hidden; a public banner announcing the attack is the opposite.' },
        ],
      },
      {
        situation: 'A database administrator who was told on Monday that their job is being cut copies the payroll table to a Universal Serial Bus (USB) drive on Wednesday night.',
        question: 'Which actor and motivation fit?',
        options: [
          { text: 'An insider, driven by revenge or money', best: true, feedback: 'Right. Legitimate access, used at an odd hour right after bad news, is the classic malicious insider.' },
          { text: 'An unskilled attacker seeking chaos', feedback: 'They already had access and took something specific; there is no sign of borrowed tools or chaos.' },
          { text: 'Shadow IT', feedback: 'Shadow IT means unapproved tools used to get work done, not deliberately taking data.' },
        ],
      },
      {
        situation: 'Hundreds of servers across many companies were hit in one night by the same old, public exploit. Most attacks failed on patched systems.',
        question: 'What does this suggest about the attacker?',
        options: [
          { text: 'High sophistication, because so many were hit', feedback: 'Scale is easy with automated tools. Using an old public exploit shows little skill.' },
          { text: 'A targeted nation-state campaign', feedback: 'Nation-states pick their targets carefully. This attack hit everything that answered.' },
          { text: 'Low sophistication: an unskilled attacker using public tools', best: true, feedback: 'Right. Untargeted use of a known exploit is what unskilled attackers do, and patching stops it.' },
        ],
      },
      {
        situation: 'Marketing shares campaign files with an agency through a free file sharing account a manager opened with a personal email.',
        question: 'What is this, and what is the fix?',
        options: [
          { text: 'An insider threat; fire the manager', feedback: 'There is no intent to harm. Punishing people for getting work done drives shadow IT deeper.' },
          { text: 'Shadow IT; move the work to an approved, managed service', best: true, feedback: 'Right. Give the team an approved tool that is just as easy, then close the personal account.' },
          { text: 'Hacktivism; report it to the police', feedback: 'Nobody is attacking anyone. The risk is unmanaged data, not a cause-driven attack.' },
        ],
      },
    ], 'Read the evidence and name the actor.'),
  ],
  check: [
    mcq('Attackers stayed hidden in an aerospace company\'s network for 14 months and copied engine designs, using malware no tool had seen before. Who is the most likely actor?',
      'A nation-state actor', ['An unskilled attacker', 'A hacktivist group', 'An organized crime group'],
      'Long, quiet, well-resourced theft of secrets with custom malware is the mark of a nation-state or APT, driven by espionage.'),
    mcq('A recently fired administrator uses an account that was never disabled to delete the company\'s backups. What is the most likely motivation?',
      'Revenge', ['Espionage', 'Financial gain', 'Philosophical beliefs'],
      'An insider striking back at an employer after being fired is the classic revenge case.'),
    mcq('The marketing team stores customer lists in a free online spreadsheet service that IT never approved. What is this?',
      'Shadow IT', ['An insider attack', 'A hacktivist campaign', 'Data exfiltration by organized crime'],
      'Unapproved services used to get work done are shadow IT. Nobody means harm, but the data is now outside IT\'s protection.'),
    mcq('Which attribute best explains why insider threats are hard to stop with a firewall?',
      'They are internal and already have legitimate access', ['They have more funding than other actors', 'They are always highly sophisticated', 'They only attack for political reasons'],
      'A firewall guards the boundary. Insiders are already inside it, with access they were given on purpose.'),
  ],
};
