import { Block, LessonBody } from '../networking.model';
import { ACCESS_CONTROL } from './topics/access-control';
import { ACCOUNTS } from './topics/accounts';
import { APP_ATTACKS } from './topics/app-attacks';
import { ARCHITECTURE } from './topics/architecture';
import { ASSETS } from './topics/assets';
import { ATTACKS } from './topics/attacks';
import { AUDITS } from './topics/audits';
import { AUTOMATION } from './topics/automation';
import { AWARENESS } from './topics/awareness';
import { BACKUPS } from './topics/backups';
import { CHANGE_MANAGEMENT } from './topics/change-management';
import { CIA } from './topics/cia';
import { CONTROLS } from './topics/controls';
import { CRYPTO } from './topics/crypto';
import { DATA_PROTECTION } from './topics/data-protection';
import { ENDPOINTS } from './topics/endpoints';
import { GOVERNANCE } from './topics/governance';
import { INCIDENT_RESPONSE } from './topics/incident-response';
import { LINUX } from './topics/linux';
import { LOGS } from './topics/logs';
import { MALWARE } from './topics/malware';
import { PHISHING } from './topics/phishing';
import { PHYSICAL } from './topics/physical';
import { PKI } from './topics/pki';
import { RISK } from './topics/risk';
import { SIGN_IN } from './topics/sign-in';
import { THREATS } from './topics/threats';
import { VENDORS } from './topics/vendors';
import { VULNERABILITIES } from './topics/vulnerabilities';
import { WIRELESS } from './topics/wireless';

/**
 * The hands-on labs, by the slug of the topic they were first written for. They are no longer lessons of their own:
 * each part sits in the module for its objective, right after the section that teaches it (a spec checks that every
 * part is used exactly once). Their new words go into that module's word list.
 */
export const LAB_SOURCES: Record<string, LessonBody> = {
  cia: CIA, controls: CONTROLS, crypto: CRYPTO, pki: PKI, 'sign-in': SIGN_IN, 'incident-response': INCIDENT_RESPONSE,
  risk: RISK, 'access-control': ACCESS_CONTROL, backups: BACKUPS, logs: LOGS, accounts: ACCOUNTS, endpoints: ENDPOINTS,
  phishing: PHISHING, malware: MALWARE, attacks: ATTACKS, 'app-attacks': APP_ATTACKS, vulnerabilities: VULNERABILITIES,
  threats: THREATS, assets: ASSETS, automation: AUTOMATION, governance: GOVERNANCE, vendors: VENDORS, audits: AUDITS,
  awareness: AWARENESS, physical: PHYSICAL, 'change-management': CHANGE_MANAGEMENT, architecture: ARCHITECTURE,
  'data-protection': DATA_PROTECTION, wireless: WIRELESS, linux: LINUX,
};

/** One hands-on part of a lab source, its heading first, to place in a module. */
export function handsOn(source: string, title: string): Block[] {
  const blocks = LAB_SOURCES[source]?.blocks ?? [];
  const start = blocks.findIndex(b => b.type === 'h' && b.text === title);
  if (start < 0) throw new Error(`No hands-on part "${title}" in ${source}`);
  const end = blocks.findIndex((b, i) => i > start && b.type === 'h');
  return blocks.slice(start, end < 0 ? undefined : end);
}

/** Rows of a lab source's new-words table, for the module whose labs use those words. */
export function wordsFrom(source: string, ...names: string[]): [string, string][] {
  const table = LAB_SOURCES[source]?.blocks.find(b => b.type === 'table' && b.words);
  const rows = table?.type === 'table' ? table.rows : [];
  return names.map(name => {
    // a row may have been renamed to 'Full name (ACR)'; asking for the bare acronym still finds it
    const row = rows.find(r => r[0] === name) ?? rows.find(r => r[0].replace(/^[^(]*\(([^()]+)\)/, '$1') === name);
    if (!row) throw new Error(`No word "${name}" in ${source}`);
    return [row[0], row[1]];
  });
}
