import { LessonBody } from '../../networking.model';
import { exam, h, mcq, p, recap, table, trap, words } from '../dsl';

export const THREAT_ACTORS: LessonBody = {
  goals: [
    'Name the six threat actors the exam lists and what drives each one',
    'Compare actors by where they are (internal or external), their resources and their skill',
    'Match a motivation, such as espionage or revenge, to the actor most likely to have it',
    'Explain why shadow IT counts as a threat even though nobody means harm',
  ],
  blocks: [
    recap('Module 2 covered what security protects: confidentiality, integrity and availability. This module is about **who** attacks them and **why**, because the attacker\'s goal and resources decide which controls matter most.'),
    words(
      ['Threat actor', 'A person or group that poses a threat to an organization, on purpose or by accident'],
      ['Internal / external', 'Whether the actor is inside the organization (staff, contractors) or outside it'],
      ['Sophistication', 'How skilled an actor is, from running tools others wrote to writing new attacks'],
      ['Advanced persistent threat (APT)', 'A skilled, well-funded group that gets in quietly and stays for months or years, usually a nation-state'],
      ['Exfiltration', 'Copying data out of an organization without permission'],
      ['Espionage', 'Spying: stealing secrets for a government or a competitor'],
      ['Hacktivist', 'An attacker driven by political or social beliefs'],
      ['Shadow IT', 'Systems and services staff use without the IT department knowing or approving'],
    ),

    h('The six threat actors', { objective: '2.1', keep: 'Nation-state: espionage and war, the most resources (APTs). Organized crime: money. Hacktivist: beliefs. Insider: access already, often revenge or money. Unskilled attacker: borrowed tools, thrills. Shadow IT: unapproved systems, no intent to harm.' }),
    table(
      ['Actor', 'Goals', 'Resources and skill'],
      [
        ['**Nation-state**: government agencies and the groups they sponsor', 'Espionage, stealing secrets, disrupting another country, war', 'The most: large budgets, custom tools, zero-day exploits, patience (APTs)'],
        ['**Organized crime**: criminal groups run like businesses', 'Money: ransomware, fraud, selling stolen data', 'High: well funded, often buy and sell tools and access'],
        ['**Hacktivist**: people attacking for a cause', 'Publicity for their beliefs: defacing sites, leaking data, DDoS', 'Low to medium, sometimes many volunteers'],
        ['**Insider threat**: staff, contractors or partners with legitimate access', 'Revenge, money, or simple mistakes', 'Varies, but they start inside with access and knowledge'],
        ['**Unskilled attacker**: someone running tools others wrote', 'Thrills, bragging rights, chaos', 'Low: cannot write their own attacks'],
        ['**Shadow IT**: staff using unapproved apps, cloud services or devices', 'Getting work done faster, with no harm intended', 'Not an attacker, but creates systems nobody secures or watches'],
      ],
    ),
    trap('An **insider threat** does not have to be malicious. An employee who emails customer data to a personal account by mistake is an unintentional insider threat. Insiders are the hardest to stop with perimeter controls, because they are already inside.'),

    h('Comparing actors: attributes', { objective: '2.1', keep: 'Three attributes compare actors: internal or external, resources and funding, and sophistication. More resources and skill mean more patient, targeted and hard-to-detect attacks.' }),
    table(
      ['Attribute', 'Low end', 'High end'],
      [
        ['**Internal or external**: are they inside?', 'External: must break in first', 'Internal: already has access and knows the systems'],
        ['**Resources and funding**: money, time, staff', 'One person, free tools', 'A government budget, teams, years of patience'],
        ['**Sophistication**: how skilled are they?', 'Runs downloaded scripts', 'Finds new flaws and writes custom malware'],
      ],
    ),
    exam('Clues in a question: "well funded, stayed undetected for months, stole designs" points to a **nation-state** or **APT**. "Encrypted files and demanded payment" points to **organized crime**. "Defaced the website with a political message" points to a **hacktivist**. "Used a publicly available tool, caused little damage" points to an **unskilled attacker**.'),

    h('Motivations', { objective: '2.1', keep: 'Money: organized crime. Espionage and war: nation-states. Beliefs: hacktivists. Revenge: insiders. Chaos: unskilled attackers. Ethical hackers report flaws through bug bounties and responsible disclosure.' }),
    table(
      ['Motivation', 'Looks like', 'Likely actor'],
      [
        ['**Data exfiltration**', 'Copying data out to sell, leak or use', 'Organized crime, nation-states, insiders'],
        ['**Espionage**', 'Stealing government or business secrets', 'Nation-states, sometimes competitors'],
        ['**Service disruption**', 'Taking systems offline, often with DDoS', 'Hacktivists, nation-states'],
        ['**Blackmail**', 'Threatening to leak or destroy data unless paid', 'Organized crime (ransomware)'],
        ['**Financial gain**', 'Ransom, fraud, selling stolen data or access', 'Organized crime, some insiders'],
        ['**Philosophical or political beliefs**', 'Making a statement or punishing an organization for its actions', 'Hacktivists'],
        ['**Ethical**', 'Finding flaws in order to report them so they get fixed', 'Security researchers, through bug bounty programs and responsible disclosure'],
        ['**Revenge**', 'Getting back at an employer, often after being fired or passed over', 'Insiders'],
        ['**Disruption or chaos**', 'Causing damage for its own sake', 'Unskilled attackers, hacktivists'],
        ['**War**', 'Attacking another country\'s infrastructure as part of a conflict', 'Nation-states'],
      ],
    ),
    p('**Shadow IT** has none of these motives, which is why it is easy to miss. A team that signs up for a free file sharing service to swap files with a client has created a store of company data that IT does not know exists, cannot protect and will not include in backups or audits.'),
    {
      type: 'cta', to: '/lessons/threats', icon: 'touch_app',
      label: 'Practice it hands-on: threat actors, attack surfaces and vulnerability types',
      note: 'Work out who is behind real incidents from the clues they leave.',
    },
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
