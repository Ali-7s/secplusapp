/**
 * Questions missed in practice exams taken outside this site. Each is the lesson parts that teach it, with the idea
 * it tested in our own words (never the question itself). The Exam Review module always includes these parts, next to
 * the ones from an exam here (teach.ts). Add to the list when more misses are shared; teach.spec.ts checks every part
 * still exists and explains in writing.
 */
export type OutsideMiss = [ref: string, idea: string][];

export const OUTSIDE_MISSES: OutsideMiss[] = [
  // Third-party practice exam, 2026-12-27.
  [['security-concepts#Authentication, authorization and accounting (AAA)', 'Proving who sent a message is non-repudiation, not accounting']],
  [['cryptography#Symmetric and asymmetric encryption', 'A stream cipher encrypts as data flows, so it needs no padding']],
  [['threat-actors#The six threat actors', 'Your own unapproved code on company systems is shadow IT'],
    ['threat-actors#Motivations', 'A whistleblower acts on ethics, not money or revenge']],
  [['malicious-activity#Application attacks', 'Unwanted changes with a valid cookie, right after other sites: CSRF, not session hijacking']],
  [['malicious-activity#Cryptographic and password attacks', 'Two different inputs with the same hash or signature: a birthday attack']],
  [['malicious-activity#Indicators of malicious activity', 'A page the filter refused is the indicator "blocked content", not the filter itself']],
  [['cryptography#Symmetric and asymmetric encryption', 'One secret key shared by both sides is symmetric: AES, not RSA']],
  [['architecture-models#Special-purpose systems', 'The big limit of industrial control systems is the inability to patch']],
  [['security-concepts#Physical security', 'Cable run between buildings: in conduit buried underground']],
  [['computing-resources#Application security, sandboxing and monitoring', 'Stopping unauthorized firmware from running is secure boot with signature checks']],
  [['resilience#Sites and diversity', 'Using more than one cloud provider is platform diversity, for resilience']],
  [['asset-management#Disposal and decommissioning', 'Data that must be completely unrecoverable, on any media: pulverize']],
  [['security-governance#Rules from outside the company', 'A privacy law covering every sector, like GDPR, is horizontal: CCPA']],
  [['third-party-risk#Agreement types', 'Uptime and response-time promises are an SLA, not a BPA']],
  [['third-party-risk#Selecting vendors', 'A friendship with the decision-maker is a personal conflict of interest']],
  [['audits-assessments#Internal and external audits', 'A signed statement that a compliance report is accurate is an attestation']],
];
