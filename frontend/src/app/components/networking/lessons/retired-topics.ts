/**
 * The hands-on topics were once lessons of their own. Their parts now sit in the modules for their objectives, so an
 * old link, a saved exercise or an exam question tagged with a topic is sent to these modules, the main one first.
 * A spec keeps this in step with where the parts really are.
 */
export const RETIRED_TOPICS: Record<string, readonly string[]> = {
  cia: ['security-concepts'], controls: ['security-concepts', 'control-types'], crypto: ['cryptography', 'protecting-data'],
  pki: ['cryptography'], 'sign-in': ['identity-access'], 'incident-response': ['responding-to-incidents'], risk: ['risk-management'],
  'access-control': ['identity-access'], backups: ['resilience'], logs: ['investigation-data', 'monitoring'], accounts: ['identity-access'],
  endpoints: ['computing-resources', 'mitigation-techniques', 'enterprise-capabilities'], phishing: ['threat-vectors', 'enterprise-capabilities'],
  malware: ['malicious-activity'], attacks: ['malicious-activity'], 'app-attacks': ['malicious-activity', 'computing-resources'],
  vulnerabilities: ['vulnerability-management'], threats: ['vulnerability-types', 'threat-actors', 'threat-vectors'], assets: ['asset-management'],
  automation: ['security-automation'], governance: ['compliance', 'security-governance'], vendors: ['third-party-risk'], audits: ['audits-assessments'],
  awareness: ['awareness-program'], physical: ['security-concepts'], 'change-management': ['managing-change'],
  architecture: ['architecture-models', 'secure-infrastructure'], 'data-protection': ['protecting-data'], wireless: ['computing-resources'],
  linux: ['investigation-data', 'identity-access', 'mitigation-techniques', 'cryptography', 'enterprise-capabilities'],
};

/** Lessons that were taken out, and the module that now holds most of what each one taught, for old links. */
export const RETIRED_LESSONS: Record<string, string> = { 'build-network': 'secure-infrastructure', captures: 'investigation-data' };
