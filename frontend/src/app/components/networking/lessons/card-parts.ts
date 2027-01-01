/**
 * Finds the lesson parts that explain a glossary card, so a card can link straight to them.
 *
 * Every card is taught somewhere (lesson-cards.spec.ts). A part counts most when it is named after the card, then when
 * it sets the card apart in a table, a list or bold type, then by how often it says it. Written teaching beats an
 * exercise. Where the lesson words an idea differently ("Cold" for Cold site), the part is picked by hand in PICKED.
 * card-parts.spec.ts checks that every card lands on a part that says it, never on a lesson's introduction.
 */
import { collectText } from '../../../utils/coverage';
import { PICKLABS } from '../blocks/picklabs';
import { Block, CardRef } from '../networking.model';
import { ACRONYM_NAMES } from './acronym-names';
import { LESSON_META, lessonsForCard } from './lesson-index';
import { LESSON_BODIES } from './lessons';
import { isHandsOn, lessonParts } from './parts';

/** Cards whose best part was chosen by hand, as "slug#Part title". */
export const PICKED: Record<string, string> = {
  'acr:AES-256': 'cryptography#Symmetric and asymmetric encryption',
  'acr:AP': 'security-devices#Wi-Fi basics',
  'acr:API': 'security-automation#What to automate',
  'acr:BGP': 'devices#What a router does',
  'acr:CBC': 'cryptography#Symmetric and asymmetric encryption',
  'acr:CMDB': 'asset-management#Tracking assets',
  'acr:DSS': 'security-governance#Rules from outside the company',
  'acr:PCI': 'security-governance#Rules from outside the company',
  'acr:PCI DSS': 'security-governance#Rules from outside the company',
  'acr:GPO': 'enterprise-capabilities#Operating system security and secure protocols',
  'acr:IaC': 'architecture-models#How systems are built and run',
  'acr:IP': 'addresses#Two addresses, two jobs',
  'acr:MAC': 'addresses#Two addresses, two jobs',
  'acr:MITM': 'malicious-activity#Network attacks',
  'acr:NTLM': 'identity-access#Kerberos: tickets inside the company network',
  'acr:OS': 'enterprise-capabilities#Operating system security and secure protocols',
  'acr:RA': 'cryptography#Public key infrastructure: why certificates exist',
  'acr:TLS': 'cryptography#Putting it together: hybrid encryption in TLS',
  'acr:USB': 'threat-vectors#Messages, files and devices',
  'acr:VM': 'architecture-models#How systems are built and run',
  'acr:WAP': 'security-devices#Wi-Fi basics',
  'acr:WPA': 'security-devices#Wi-Fi basics',
  'term:802.1X': 'secure-infrastructure#Port security: 802.1X and EAP',
  'term:Account provisioning and deprovisioning': 'identity-access#The account life cycle',
  'term:Active reconnaissance': 'audits-assessments#How much the testers know',
  'term:Air-gapped network': 'architecture-models#Network infrastructure',
  'term:Attack surface': 'threat-vectors#Weak software and networks',
  'term:Attribute-based access control': 'identity-access#Access control models',
  'term:Backup': 'resilience#Backups',
  'term:Brute force attack': 'malicious-activity#Cryptographic and password attacks',
  'term:Buffer overflow': 'vulnerability-types#Application vulnerabilities',
  'term:Business continuity': 'resilience#Sites and diversity',
  'term:Change management': 'managing-change#The change process',
  'term:Cold site': 'resilience#Sites and diversity',
  'term:Command and control': 'security-devices#Reading security logs: what attacks look like',
  'term:Control plane': 'security-concepts#Zero trust: check every request',
  'term:Control types': 'control-types#Six types: what the control does',
  'term:Corrective control': 'control-types#Six types: what the control does',
  'term:Data at rest': 'protecting-data#Data states, sovereignty and location',
  'term:Data classification': 'protecting-data#Classification labels',
  'term:Data controller': 'security-governance#Roles for systems and data',
  'term:Data custodian': 'security-governance#Roles for systems and data',
  'term:Data in transit': 'protecting-data#Data states, sovereignty and location',
  'term:Data in use': 'protecting-data#Data states, sovereignty and location',
  'term:Data loss prevention': 'monitoring#The tools',
  'term:Data owner': 'security-governance#Roles for systems and data',
  'term:Data plane': 'security-concepts#Zero trust: check every request',
  'term:Data processor': 'security-governance#Roles for systems and data',
  'term:Deterrent control': 'control-types#Six types: what the control does',
  'term:Device placement and attributes': 'secure-infrastructure#Where devices go',
  'term:Dictionary attack': 'malicious-activity#Cryptographic and password attacks',
  'term:Differential backup': 'resilience#Backups',
  'term:Directive control': 'control-types#Six types: what the control does',
  'term:Disaster recovery': 'resilience#Sites and diversity',
  'term:Discretionary access control': 'identity-access#Access control models',
  'term:Disinformation': 'threat-vectors#Human vectors and social engineering',
  'term:DNS poisoning': 'helpers#DNS: turning names into addresses',
  'term:Downgrade attack': 'malicious-activity#Cryptographic and password attacks',
  'term:Exfiltration': 'threat-actors#Motivations',
  'term:Fail secure': 'secure-infrastructure#How devices behave',
  'term:Full backup': 'resilience#Backups',
  'term:Hot site': 'resilience#Sites and diversity',
  'term:Implicit deny': 'security-devices#Firewalls: the rule-based guard',
  'term:Incremental backup': 'resilience#Backups',
  'term:Managerial control': 'control-types#Four categories: who or what puts it in place',
  'term:Misinformation': 'threat-vectors#Human vectors and social engineering',
  'term:Nation-state actor': 'threat-actors#The six threat actors',
  'term:Network segmentation': 'vlans#Segmentation: the whole family',
  'term:Operational control': 'control-types#Four categories: who or what puts it in place',
  'term:Password policy': 'identity-access#Passwords and privileged access',
  'term:Persistence': 'malicious-activity#Malware',
  'term:Physical control': 'control-types#Four categories: who or what puts it in place',
  'term:Pivoting': 'investigation-data#Tracing an attack from host to host',
  'term:Plaintext and ciphertext': 'cryptography#Symmetric and asymmetric encryption',
  'term:Policy Enforcement Point': 'security-concepts#Zero trust: check every request',
  'term:Risk': 'risk-management#Identifying and assessing risk',
  'term:Risk avoidance': 'risk-management#Risk strategies',
  'term:Risk tolerance': 'risk-management#The risk register and appetite',
  'term:Risk transference': 'risk-management#Risk strategies',
  'term:Secure baseline': 'computing-resources#Secure baselines and hardening targets',
  'term:Security standard': 'security-governance#Standards: the exact required values',
  'term:Session key': 'cryptography#Putting it together: hybrid encryption in TLS',
  'term:Single point of failure': 'resilience#High availability',
  'term:Social engineering': 'threat-vectors#Human vectors and social engineering',
  'term:Stateful inspection': 'security-devices#Kinds of firewall',
  'term:Supply chain attack': 'threat-vectors#Supply chain',
  'term:Switch': 'devices#How a switch learns',
  'term:Tailgating': 'security-concepts#Physical security',
  'term:Technical control': 'control-types#Four categories: who or what puts it in place',
  'term:Threat': 'risk-management#Identifying and assessing risk',
  'term:Tokenization': 'protecting-data#Methods to secure data',
  'term:Unskilled attacker': 'threat-actors#The six threat actors',
  'term:Vulnerability scanning': 'vulnerability-management#Finding vulnerabilities',
  'term:Warm site': 'resilience#Sites and diversity',
  'term:Watering hole attack': 'threat-vectors#Human vectors and social engineering',
  'term:Web filter': 'enterprise-capabilities#Web and DNS filtering',
  'term:Wildcard certificate': 'cryptography#Kinds of certificates',
};

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The deck spells a few acronyms differently from the lessons. */
export const SPELLED: Record<string, string> = { 'IPSec': 'IPsec', 'OAUTH': 'OAuth', 'SE Linux': 'SELinux' };

/** An acronym as a word: plural (VLANs), version (SNMPv3, SHA-256) allowed; part of a hyphenated word (EAP-TLS) is not. */
export function acronymRe(acr: string): RegExp {
  if (acr === 'SOC') return /(?<![A-Za-z0-9-])SOC(s)?(?![A-Za-z0-9]|-[A-Za-z0-9]| [12]\b)/g;
  return new RegExp(`(?<![A-Za-z0-9-])${esc(acr)}(s|v?\\d+[a-z]?|-\\d+)?(?![A-Za-z0-9]|-[A-Za-z0-9])`, 'g');
}

/** Lowercase words with a plural s dropped, so "access points" matches "access point". */
export function plainWords(s: string): string {
  return s.toLowerCase().replace(/\*\*/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').map(w => w.replace(/s$/, '')).join(' ');
}

/** A part is an exercise, not teaching, with fewer written words than this (see MIN_TEACHING_WORDS in teach.ts). */
const MIN_WRITTEN = 80;
const TEACHING = new Set<Block['type']>(['p', 'table', 'list', 'logs', 'callout', 'flow', 'sequence', 'nested', 'harden']);

interface Section {
  slug: string;
  part: number;
  title: string;
  intro: boolean;
  /** Short of written explanation: something to do. */
  exercise: boolean;
  handsOn: boolean;
  /** About defending something taught elsewhere, so its title names things it does not explain. */
  securing: boolean;
  written: string;
  doing: string;
  /** What it sets apart: the first cell of table rows, bold type, and the names of boxes and steps. */
  named: string[];
  /** The same as plain words, padded with spaces so whole words can be looked up. */
  titleWords: string;
  writtenWords: string;
  doingWords: string;
  namedWords: string[];
}

/** Below any score a part that mentions the card can have. */
const NONE = -99;

export interface CardPart { slug: string; part: number; score: number }

const pad = (s: string) => ` ${plainWords(s)} `;

/** The names a block sets apart. */
function namesIn(b: Block): string[] {
  const out: string[] = [];
  if (b.type === 'more') return b.blocks.flatMap(namesIn);
  if (b.type === 'table') out.push(...b.rows.map(r => r[0] ?? ''));
  if (b.type === 'callout' && b.title) out.push(b.title);
  for (const m of collectText(b).matchAll(/\*\*([^*]+)\*\*/g)) out.push(m[1]);
  if (b.type === 'logs' || b.type === 'flow' || b.type === 'nested' || b.type === 'harden') {
    const list = (b.type === 'flow' ? b.nodes : b.type === 'nested' ? b.layers : b.items) as unknown as Record<string, unknown>[];
    for (const x of list) for (const k of ['name', 'title', 'label']) if (typeof x[k] === 'string') out.push(x[k] as string);
  }
  return out;
}

let cache: Section[] | null = null;
function sections(): Section[] {
  if (cache) return cache;
  cache = LESSON_META.flatMap(meta => {
    const body = LESSON_BODIES[meta.slug];
    return !body ? [] : lessonParts(body).map((p, part): Section => {
      const teaching = (b: Block) => TEACHING.has(b.type) || b.type === 'more';
      const written = [p.keep ?? '', collectText(p.blocks.filter(teaching))].join(' ');
      const doing = collectText(p.blocks.filter(b => !teaching(b)).map(b => (b.type === 'picklab' ? PICKLABS[b.lab] : b)));
      const named = p.blocks.flatMap(namesIn);
      return {
        slug: meta.slug, part, title: p.title, intro: p.intro, exercise: written.split(/\s+/).filter(Boolean).length < MIN_WRITTEN, handsOn: isHandsOn(p), securing: p.tone === 'secure',
        written, doing, named, titleWords: pad(p.title), writtenWords: pad(written), doingWords: pad(doing), namedWords: named.map(pad),
      };
    });
  });
  return cache;
}

/** The parts that explain a card, the best first. */
export function cardParts(card: CardRef): CardPart[] {
  const acr = card.kind === 'acr' ? SPELLED[card.name] ?? card.name : null;
  const re = acr ? acronymRe(acr) : null;
  const names = (acr ? ACRONYM_NAMES[card.name] ?? [] : [card.name.replace(/\s*\([^)]*\)/g, '')]).map(pad).filter(n => n.trim());
  const countRe = (text: string) => (re ? [...text.matchAll(re)].length : 0);
  const countNames = (words: string) => names.reduce((n, name) => n + words.split(name).length - 1, 0);
  const listed = lessonsForCard(card.kind, card.name).map(l => l.slug);

  return sections().map(s => {
    const said = Math.max(countRe(s.written), countNames(s.writtenWords));
    const done = Math.max(countRe(s.doing), countNames(s.doingWords));
    const inTitle = countRe(s.title) + countNames(s.titleWords) > 0;
    if (!said && !done && !inTitle) return { slug: s.slug, part: s.part, score: NONE };
    let named = 0;
    s.named.forEach((n, i) => {
      if (!countRe(n) && !countNames(s.namedWords[i])) return;
      // The name on its own ("PKI", "Public key infrastructure (PKI)") defines it; inside a longer phrase it is only part of one.
      const left = names.reduce((t, x) => t.replace(x, ' '), s.namedWords[i]).trim();
      const alone = !left || (acr !== null && plainWords(acr) === left);
      named = Math.max(named, alone ? 5 : 2);
    });
    const score = (inTitle ? (s.securing ? 1 : 6) : 0) + named + Math.min(said, 6) * 0.7 + Math.min(done, 3) * 0.3
      + (listed.includes(s.slug) ? 1.5 : 0) + (listed[0] === s.slug ? 1.5 : 0) - (s.intro ? 5 : 0) - (s.exercise ? 3 : s.handsOn ? 2 : 0);
    return { slug: s.slug, part: s.part, score };
  }).filter(h => h.score > NONE).sort((a, b) => b.score - a.score);
}

/** The one part a card links to: the hand-picked one, or the best match. Null for a card no lesson mentions. */
export function cardPart(card: CardRef): { slug: string; part: number } | null {
  const ref = PICKED[`${card.kind}:${card.name}`];
  const picked = ref && sections().find(s => `${s.slug}#${s.title}` === ref);
  return picked || cardParts(card)[0] || null;
}
