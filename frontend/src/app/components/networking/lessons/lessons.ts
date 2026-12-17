import { Lesson, LessonBody } from '../networking.model';
import { LESSON_META, TRACKS, lessonBySlug, lessonLabel } from './lesson-index';
import { isHandsOn, lessonParts } from './parts';
import { START } from './01-start';
import { LAYERS } from './03-layers';
import { ADDRESSES } from './02-addresses';
import { PORTS_TO_KNOW } from './04-ports-to-know';
import { DEVICES } from './05-devices';
import { VLANS } from './06-vlans';
import { HELPERS } from './07-helpers';
import { SECURITY_DEVICES } from './08-security-devices';
import { WEB_REQUEST } from './09-web-request';
import { HARDENING } from './10-hardening';
import { BUILD_NETWORK } from './11-build-network';
import { CAPTURES_LESSON } from './12-captures';
import { CONTROL_TYPES } from './modules/control-types';
import { SECURITY_CONCEPTS } from './modules/security-concepts';
import { MANAGING_CHANGE } from './modules/managing-change';
import { CRYPTOGRAPHY } from './modules/cryptography';
import { THREAT_ACTORS } from './modules/threat-actors';
import { VULNERABILITY_TYPES } from './modules/vulnerability-types';
import { PROTECTING_DATA } from './modules/protecting-data';
import { RESILIENCE } from './modules/resilience';
import { ASSET_MANAGEMENT } from './modules/asset-management';
import { VULNERABILITY_MANAGEMENT } from './modules/vulnerability-management';
import { MONITORING } from './modules/monitoring';
import { IDENTITY_ACCESS } from './modules/identity-access';
import { SECURITY_AUTOMATION } from './modules/security-automation';
import { RESPONDING_TO_INCIDENTS } from './modules/responding-to-incidents';
import { SECURITY_GOVERNANCE } from './modules/security-governance';
import { THREAT_VECTORS } from './modules/threat-vectors';
import { ARCHITECTURE_MODELS } from './modules/architecture-models';
import { RISK_MANAGEMENT } from './modules/risk-management';
import { THIRD_PARTY_RISK } from './modules/third-party-risk';
import { COMPLIANCE } from './modules/compliance';
import { AUDITS_ASSESSMENTS } from './modules/audits-assessments';
import { AWARENESS_PROGRAM } from './modules/awareness-program';
import { MALICIOUS_ACTIVITY } from './modules/malicious-activity';
import { MITIGATION_TECHNIQUES } from './modules/mitigation-techniques';
import { SECURE_INFRASTRUCTURE } from './modules/secure-infrastructure';
import { COMPUTING_RESOURCES } from './modules/computing-resources';
import { ENTERPRISE_CAPABILITIES } from './modules/enterprise-capabilities';
import { INVESTIGATION_DATA } from './modules/investigation-data';
import { CIA } from './topics/cia';
import { ATTACKS } from './topics/attacks';
import { MALWARE } from './topics/malware';
import { APP_ATTACKS } from './topics/app-attacks';
import { CRYPTO } from './topics/crypto';
import { PKI } from './topics/pki';
import { SIGN_IN } from './topics/sign-in';
import { INCIDENT_RESPONSE } from './topics/incident-response';
import { RISK } from './topics/risk';
import { ACCESS_CONTROL } from './topics/access-control';
import { BACKUPS } from './topics/backups';
import { LOGS } from './topics/logs';
import { ACCOUNTS } from './topics/accounts';
import { ENDPOINTS } from './topics/endpoints';
import { CONTROLS } from './topics/controls';
import { PHISHING } from './topics/phishing';
import { VULNERABILITIES } from './topics/vulnerabilities';
import { THREATS } from './topics/threats';
import { ASSETS } from './topics/assets';
import { AUTOMATION } from './topics/automation';
import { GOVERNANCE } from './topics/governance';
import { VENDORS } from './topics/vendors';
import { AUDITS } from './topics/audits';
import { AWARENESS } from './topics/awareness';
import { PHYSICAL } from './topics/physical';
import { CHANGE_MANAGEMENT } from './topics/change-management';
import { ARCHITECTURE } from './topics/architecture';
import { DATA_PROTECTION } from './topics/data-protection';
import { WIRELESS } from './topics/wireless';
import { LINUX } from './topics/linux';

/** Lesson text, keyed by slug. The list, titles and related cards live in lesson-index.ts. */
export const LESSON_BODIES: Record<string, LessonBody> = {
  start: START,
  addresses: ADDRESSES,
  layers: LAYERS,
  'ports-to-know': PORTS_TO_KNOW,
  devices: DEVICES,
  vlans: VLANS,
  helpers: HELPERS,
  'security-devices': SECURITY_DEVICES,
  'web-request': WEB_REQUEST,
  hardening: HARDENING,
  'build-network': BUILD_NETWORK,
  captures: CAPTURES_LESSON,
  'control-types': CONTROL_TYPES,
  'security-concepts': SECURITY_CONCEPTS,
  'managing-change': MANAGING_CHANGE,
  cryptography: CRYPTOGRAPHY,
  'threat-actors': THREAT_ACTORS,
  'vulnerability-types': VULNERABILITY_TYPES,
  'protecting-data': PROTECTING_DATA,
  resilience: RESILIENCE,
  'asset-management': ASSET_MANAGEMENT,
  'vulnerability-management': VULNERABILITY_MANAGEMENT,
  monitoring: MONITORING,
  'identity-access': IDENTITY_ACCESS,
  'security-automation': SECURITY_AUTOMATION,
  'responding-to-incidents': RESPONDING_TO_INCIDENTS,
  'security-governance': SECURITY_GOVERNANCE,
  'threat-vectors': THREAT_VECTORS,
  'architecture-models': ARCHITECTURE_MODELS,
  'risk-management': RISK_MANAGEMENT,
  'third-party-risk': THIRD_PARTY_RISK,
  compliance: COMPLIANCE,
  'audits-assessments': AUDITS_ASSESSMENTS,
  'awareness-program': AWARENESS_PROGRAM,
  'malicious-activity': MALICIOUS_ACTIVITY,
  'mitigation-techniques': MITIGATION_TECHNIQUES,
  'secure-infrastructure': SECURE_INFRASTRUCTURE,
  'computing-resources': COMPUTING_RESOURCES,
  'enterprise-capabilities': ENTERPRISE_CAPABILITIES,
  'investigation-data': INVESTIGATION_DATA,
  cia: CIA,
  malware: MALWARE,
  attacks: ATTACKS,
  'app-attacks': APP_ATTACKS,
  crypto: CRYPTO,
  pki: PKI,
  'sign-in': SIGN_IN,
  'incident-response': INCIDENT_RESPONSE,
  risk: RISK,
  'access-control': ACCESS_CONTROL,
  backups: BACKUPS,
  logs: LOGS,
  accounts: ACCOUNTS,
  endpoints: ENDPOINTS,
  controls: CONTROLS,
  phishing: PHISHING,
  vulnerabilities: VULNERABILITIES,
  threats: THREATS,
  assets: ASSETS,
  automation: AUTOMATION,
  governance: GOVERNANCE,
  vendors: VENDORS,
  audits: AUDITS,
  awareness: AWARENESS,
  physical: PHYSICAL,
  'change-management': CHANGE_MANAGEMENT,
  architecture: ARCHITECTURE,
  'data-protection': DATA_PROTECTION,
  wireless: WIRELESS,
  linux: LINUX,
};

/** A "Try it now" link resolved to the part it opens. `part` is the index for `?part=`. */
export interface TryLink {
  slug: string;
  part: number;
  title: string;
  /** "Topic 19" or "Lesson 8". */
  label: string;
  minutes: number;
}

/** Resolves try-it links by part title, so they survive parts being added or reordered. Unknown ones are dropped (the spec catches them). */
export function tryLinks(items: { slug: string; part: string }[]): TryLink[] {
  return items.flatMap(({ slug, part }) => {
    const meta = lessonBySlug(slug);
    const body = meta ? LESSON_BODIES[meta.slug] : undefined;
    if (!meta || !body) return [];
    const parts = lessonParts(body);
    const index = parts.findIndex(p => !p.intro && p.title === part);
    return index < 0 ? [] : [{ slug: meta.slug, part: index, title: part, label: lessonLabel(meta), minutes: parts[index].minutes }];
  });
}

export function getLesson(slug: string | null | undefined): Lesson | undefined {
  const meta = lessonBySlug(slug);
  const body = meta ? LESSON_BODIES[meta.slug] : undefined;
  return meta && body ? { ...meta, ...body } : undefined;
}

/** A lesson that teaches an objective, with the parts that do. `index` is the part's number for `?part=`. */
export interface ObjectiveLesson {
  slug: string;
  label: string;
  title: string;
  parts: { index: number; title: string; handsOn: boolean }[];
}

/** For each SY0-701 objective, the lessons and parts tagged with it, in teaching order. */
export function lessonsByObjective(): Record<string, ObjectiveLesson[]> {
  const out: Record<string, ObjectiveLesson[]> = {};
  for (const meta of LESSON_META) {
    const body = LESSON_BODIES[meta.slug];
    if (!body) continue;
    const parts = lessonParts(body).map((part, index) => ({ part, index }));
    for (const id of meta.objectives) {
      (out[id] ??= []).push({
        slug: meta.slug,
        label: `${TRACKS[meta.track].unit} ${meta.number}`,
        title: meta.title,
        parts: parts.filter(p => p.part.objective === id).map(p => ({ index: p.index, title: p.part.title, handsOn: isHandsOn(p.part) })),
      });
    }
  }
  return out;
}
