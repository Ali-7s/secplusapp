/**
 * The data protection lab's engine: protect three columns of a customer table and decide how its test copy,
 * backups, nightly export and permissions work, then run a month with logins, billing, support calls, a server breach, a stolen
 * laptop, a regulator's audit and an insider. Pure, for the spec.
 */

export interface DataChoice {
  id: string;
  name: string;
  icon: string;
  detail: string;
  /** How the stored value looks with each option, for the column choices. */
  sample?: Record<string, string>;
  options: { id: string; name: string }[];
  results: Record<string, { ok: boolean; text: string }>;
}

const COLUMN_OPTIONS = [
  { id: 'none', name: 'Store as it is' },
  { id: 'encrypt', name: 'Encrypt' },
  { id: 'hash', name: 'Hash (salted)' },
  { id: 'token', name: 'Tokenize' },
  { id: 'mask', name: 'Mask' },
];

const KEY_ON_SERVER = 'The encryption key lives on the same server, so the attacker who copied the database decrypted it.';

export const DATA_CHOICES: DataChoice[] = [
  {
    id: 'password', name: 'Passwords', icon: 'password',
    detail: 'Checked each time a customer signs in. Nothing ever needs to read one back.',
    sample: { none: 'Sunset#2026', encrypt: 'kX9vQ2+Lr8a0Zt1w==', hash: '$2b$12$Qe8Lr…k7Wm (salt + hash)', token: 'tok_P7Q2LM9X', mask: '•••••••••••' },
    options: COLUMN_OPTIONS,
    results: {
      none: { ok: false, text: 'Sign-in worked, but the breach handed the attacker every password in plain text, ready to try on other sites.' },
      encrypt: { ok: false, text: `Sign-in worked, but encryption can be reversed. ${KEY_ON_SERVER}` },
      hash: { ok: true, text: 'Sign-in hashes the typed password with the same salt and compares. The breach got salted hashes that have to be cracked one at a time, and strong passwords held.' },
      token: { ok: false, text: 'Tokens stand in for data you need back. A password never needs to come back, and the token vault became one place holding every real password.' },
      mask: { ok: false, text: 'Masking replaces the value for display. Sign-in had nothing real to compare against, so nobody could sign in.' },
    },
  },
  {
    id: 'card', name: 'Card numbers', icon: 'credit_card',
    detail: 'Charged every month for subscriptions. Only the payment processor needs the real number.',
    sample: { none: '4111 1111 1111 1234', encrypt: 'Zm9vYmFyMjAyNi1j==', hash: '9c1e4f…a07d', token: 'tok_8F3A2C1D', mask: '•••• •••• •••• 1234' },
    options: COLUMN_OPTIONS,
    results: {
      none: { ok: false, text: 'Billing worked, but the breach took every card number, and the fines followed.' },
      encrypt: { ok: false, text: `Billing worked, but ${KEY_ON_SERVER.charAt(0).toLowerCase() + KEY_ON_SERVER.slice(1)}` },
      hash: { ok: false, text: 'A hash cannot be turned back into a card number, so the monthly billing run failed for every customer.' },
      token: { ok: true, text: 'Billing sent the token to the payment processor, whose vault swapped it for the real number. The breach got tokens that are useless anywhere else.' },
      mask: { ok: false, text: 'Only the last four digits were left, so the monthly billing run failed for every customer.' },
    },
  },
  {
    id: 'natid', name: 'National ID numbers', icon: 'badge',
    detail: 'Support staff confirm a caller by the last four digits. Nothing needs the full number.',
    sample: { none: '9204 7713 5581', encrypt: 'Q2lwaGVyVGV4dA0K==', hash: '5e8848…2c1f', token: 'tok_K2M7W9Q4', mask: '•••• •••• 5581' },
    options: COLUMN_OPTIONS,
    results: {
      none: { ok: false, text: 'Agents saw every caller\'s full ID number, and the breach took them all.' },
      encrypt: { ok: false, text: `Agents saw full ID numbers they did not need. ${KEY_ON_SERVER}` },
      hash: { ok: false, text: 'A hash shows no digits at all, so agents could not confirm callers.' },
      token: { ok: false, text: 'A token shows none of the real digits, so agents could not confirm callers.' },
      mask: { ok: true, text: 'Agents saw only the last four digits, which is all they need. The breach got nothing more.' },
    },
  },
  {
    id: 'test', name: 'Copy for the developers\' test system', icon: 'science',
    detail: 'Developers need realistic data to test with on their laptops.',
    options: [{ id: 'full', name: 'Full copy of the live table' }, { id: 'masked', name: 'Masked copy' }, { id: 'none', name: 'No copy: three hand-made rows' }],
    results: {
      full: { ok: false, text: 'A developer\'s laptop was stolen from a car, with 80,000 real customers on it.' },
      masked: { ok: true, text: 'The stolen laptop held realistic but fake names and numbers. Tests still found real bugs.' },
      none: { ok: false, text: 'Three rows tested almost nothing, and a bug with long names reached the live shop.' },
    },
  },
  {
    id: 'backups', name: 'Where the backups are kept', icon: 'public',
    detail: 'The law says this customer data must stay in the country. A region abroad is 30% cheaper.',
    options: [{ id: 'here', name: 'A region in the country' }, { id: 'abroad', name: 'The cheaper region abroad' }],
    results: {
      here: { ok: true, text: 'The regulator\'s audit found every copy inside the country. Data sovereignty means the law where the data sits applies.' },
      abroad: { ok: false, text: 'The regulator\'s audit found the backups abroad. Saving 30% cost a fine and an order to move them.' },
    },
  },
  {
    id: 'exports', name: 'The nightly export for analytics', icon: 'cloud_upload',
    detail: 'Each night the table is exported to a cloud storage bucket, which is encrypted at rest. The analytics team reads it.',
    options: [{ id: 'anyone', name: 'Bucket policy: any principal may read' }, { id: 'role', name: 'Bucket policy: only the analytics role may read, with public access blocked' }],
    results: {
      anyone: { ok: false, text: 'A researcher scanning for open buckets downloaded every export. Encryption at rest did not help: the storage service decrypts for anyone the policy allows, and it allowed everyone. This is a misconfiguration, not a broken cipher.' },
      role: { ok: true, text: 'Only the analytics role could read the exports. Blocking public access means nobody can open the bucket to everyone by mistake later.' },
    },
  },
  {
    id: 'access', name: 'Who can query the table', icon: 'admin_panel_settings',
    detail: 'IT staff, the billing app and the support team all use the database server.',
    options: [{ id: 'all', name: 'Everyone in IT' }, { id: 'roles', name: 'Only the billing app and the support role' }],
    results: {
      all: { ok: false, text: 'A departing IT contractor exported the whole table on his last day. Nothing stopped him.' },
      roles: { ok: true, text: 'The departing contractor\'s query was refused: his role had no permission on the table.' },
    },
  },
];

export type DataPicks = Record<string, string | null>;
export type DataMission = 'encrypt' | 'breach' | 'business' | 'copies' | 'perfect';

export const DATA_MISSIONS: { id: DataMission; text: string }[] = [
  { id: 'encrypt', text: 'Encrypt the passwords, and see what a server breach does' },
  { id: 'business', text: 'Keep sign-in, billing and support calls working' },
  { id: 'breach', text: 'Leave the attacker nothing usable from the server breach' },
  { id: 'copies', text: 'Protect the test copy, the backups, the nightly export and the table\'s permissions' },
  { id: 'perfect', text: 'Get all seven right in one run' },
];

export const dataResult = (id: string, opt: string) => DATA_CHOICES.find(c => c.id === id)!.results[opt];

/** Whether the business still works with this choice: sign-in, billing or support, whatever the breach found. */
export function works(id: string, opt: string): boolean {
  if (id === 'password') return opt === 'none' || opt === 'encrypt' || opt === 'hash';
  if (id === 'card') return opt === 'none' || opt === 'encrypt' || opt === 'token';
  if (id === 'natid') return opt === 'none' || opt === 'encrypt' || opt === 'mask';
  return true;
}

/** Whether a server breach leaves the attacker nothing usable in this column. */
export function safeInBreach(opt: string): boolean {
  return opt === 'hash' || opt === 'token' || opt === 'mask';
}

export function dataMissions(picks: DataPicks): DataMission[] {
  if (DATA_CHOICES.some(c => !picks[c.id])) return [];
  const cols = ['password', 'card', 'natid'];
  const out: DataMission[] = [];
  if (picks['password'] === 'encrypt') out.push('encrypt');
  if (cols.every(c => works(c, picks[c]!))) out.push('business');
  if (cols.every(c => safeInBreach(picks[c]!))) out.push('breach');
  if (['test', 'backups', 'exports', 'access'].every(c => dataResult(c, picks[c]!).ok)) out.push('copies');
  if (DATA_CHOICES.every(c => dataResult(c.id, picks[c.id]!).ok)) out.push('perfect');
  return out;
}
