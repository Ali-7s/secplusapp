/**
 * The disposal lab's engine: seven items leaving service, each with a way to get rid of its data and the choice of
 * a certificate. Running it shows what a forensic recovery, an auditor and a court would find. Pure, for the spec.
 */

export type Method = 'delete' | 'overwrite' | 'crypto' | 'degauss' | 'shred' | 'keep';
type Media = 'hdd' | 'ssd' | 'tape' | 'phone';

export interface DisposalItem {
  id: string;
  name: string;
  detail: string;
  icon: string;
  media: Media;
  /** Full-disk encryption was on, so destroying the key leaves only unreadable data. */
  encrypted?: boolean;
  /** The drive no longer works, so nothing can be written to it. */
  broken?: boolean;
  /** It goes outside the company: to a recycler, a school or a leasing company. */
  leaves?: boolean;
  /** It has to stay usable: reused, donated or returned at the end of a lease. */
  reuse?: string;
  /** Under a legal hold: it must be kept until legal lifts the hold. */
  hold?: boolean;
  /** Past its retention period, with no hold: it should not be kept. */
  expired?: boolean;
}

export const ITEMS: DisposalItem[] = [
  { id: 'pc', name: 'Office PC hard drive', detail: 'Going to a new hire\'s desk. It held a manager\'s files.', icon: 'computer', media: 'hdd', reuse: 'the new hire needs it' },
  { id: 'laptop', name: 'Laptop SSD', detail: 'Donated to a school. Full-disk encryption was on.', icon: 'laptop', media: 'ssd', encrypted: true, leaves: true, reuse: 'the school needs a working laptop' },
  { id: 'db', name: 'Failed database drive', detail: 'It will not spin up. It held customer records. The recycler collects it.', icon: 'storage', media: 'hdd', broken: true, leaves: true },
  { id: 'hold', name: 'Backup tapes from 2019', detail: 'Legal has placed them under a legal hold for a lawsuit.', icon: 'gavel', media: 'tape', hold: true },
  { id: 'old', name: 'Backup tapes from 2017', detail: 'Their seven-year retention period is over, and there is no hold.', icon: 'inventory_2', media: 'tape', expired: true, leaves: true },
  { id: 'phone', name: 'Leased company phone', detail: 'Going back to the leasing company. Encrypted, like every modern phone.', icon: 'smartphone', media: 'phone', encrypted: true, leaves: true, reuse: 'the lease says it must come back working' },
  { id: 'copier', name: 'Leased copier', detail: 'Going back to the leasing company. Its internal hard drive keeps a copy of every scan.', icon: 'print', media: 'hdd', leaves: true, reuse: 'the lease says it must come back working' },
];

export const METHODS: { id: Method; name: string; sub: string }[] = [
  { id: 'delete', name: 'Delete and format', sub: 'Removes the file list, not the data' },
  { id: 'overwrite', name: 'Overwrite (wipe)', sub: 'Writes over every block; the device stays usable' },
  { id: 'crypto', name: 'Cryptographic erase', sub: 'Destroys the encryption key' },
  { id: 'degauss', name: 'Degauss', sub: 'A strong magnet scrambles magnetic media' },
  { id: 'shred', name: 'Shred', sub: 'Physical destruction' },
  { id: 'keep', name: 'Keep in storage', sub: 'Nothing is destroyed' },
];

export type Status = 'good' | 'leak' | 'waste' | 'spoliation' | 'overkept' | 'stuck' | 'nocert';
export interface Judgement { status: Status; text: string; dataGone: boolean; usable: boolean }

const magnetic = (m: Media) => m === 'hdd' || m === 'tape';

/** What one choice does to one item. */
export function judge(item: DisposalItem, method: Method, cert: boolean): Judgement {
  if (item.hold) {
    if (method === 'keep') return { status: 'good', text: 'Kept untouched until legal lifts the hold. That is what a legal hold requires.', dataGone: false, usable: true };
    return { status: 'spoliation', text: 'Data under a legal hold was destroyed. That is spoliation of evidence: the court can fine the company or assume the tapes held the worst.', dataGone: true, usable: false };
  }
  if (method === 'keep') {
    if (item.expired) return { status: 'overkept', text: 'Kept past its retention period. Old data is more to lose in a breach and more to hand over in a lawsuit, with no business reason to hold it.', dataGone: false, usable: true };
    return { status: 'stuck', text: `It never left the store room, but ${item.reuse ?? 'it had to go'}.`, dataGone: false, usable: true };
  }

  let dataGone: boolean; let usable: boolean; let why: string;
  switch (method) {
    case 'delete':
      dataGone = false; usable = true;
      why = 'Deleting and formatting only removes the list of files. A free recovery tool brought the files back in minutes.';
      break;
    case 'overwrite':
      if (item.broken) { dataGone = false; usable = false; why = 'The drive would not spin up, so nothing was written to it. The data is still on the platters.'; }
      else if (item.media === 'ssd') { dataGone = false; usable = true; why = 'An SSD spreads writes across spare blocks (wear levelling), so overwriting never touched some old copies. A lab read them off the chips.'; }
      else if (item.media === 'phone') { dataGone = false; usable = true; why = 'A phone\'s storage cannot be overwritten block by block from outside. Its data stayed. A factory reset on an encrypted phone (a cryptographic erase) is the way.'; }
      else { dataGone = true; usable = true; why = 'Every block was overwritten, and the device still works.'; }
      break;
    case 'crypto':
      if (item.encrypted) { dataGone = true; usable = true; why = 'With the key destroyed, what is left on the storage is unreadable ciphertext, and the device still works.'; }
      else { dataGone = false; usable = true; why = 'It was never encrypted, so there was no key to destroy. The data is still there in the clear.'; }
      break;
    case 'degauss':
      if (magnetic(item.media)) { dataGone = true; usable = false; why = 'The magnet scrambled the magnetic media. The data is gone, and so is the device: it will never work again.'; }
      else { dataGone = false; usable = true; why = 'Flash memory is not magnetic, so degaussing did nothing. Every file is still there.'; }
      break;
    default:
      dataGone = true; usable = false; why = 'Shredded into small pieces. The data is gone, and so is the device.';
  }

  if (!dataGone && (item.leaves || item.reuse)) return { status: 'leak', text: why, dataGone, usable };
  if (!usable && item.reuse) return { status: 'waste', text: `${why} But ${item.reuse}.`, dataGone, usable };
  if (item.leaves && !cert) return { status: 'nocert', text: `${why} But there is no certificate, so at the next audit nothing proves the data was destroyed.`, dataGone, usable };
  return { status: 'good', text: why + (item.leaves ? ' The certificate goes on file as proof.' : ''), dataGone, usable };
}

export type DisposalMission = 'quick' | 'noleak' | 'hold' | 'cert' | 'reuse' | 'perfect';
export const DISPOSAL_MISSIONS: { id: DisposalMission; text: string }[] = [
  { id: 'quick', text: 'Delete and format the donated laptop, and see what the school finds' },
  { id: 'noleak', text: 'Send everything out with no data left to recover' },
  { id: 'hold', text: 'Destroy nothing that is under a legal hold' },
  { id: 'cert', text: 'Get a certificate for everything that leaves the company' },
  { id: 'reuse', text: 'Keep every device that has to stay usable working' },
  { id: 'perfect', text: 'Get all seven right in one run' },
];

export type Picks = Record<string, { method: Method | null; cert: boolean }>;

export function disposalMissions(picks: Picks): DisposalMission[] {
  if (ITEMS.some(i => !picks[i.id]?.method)) return [];
  const results = ITEMS.map(i => ({ item: i, j: judge(i, picks[i.id].method!, picks[i.id].cert) }));
  const out: DisposalMission[] = [];
  if (picks['laptop'].method === 'delete') out.push('quick');
  if (results.every(r => r.j.status !== 'leak')) out.push('noleak');
  if (results.every(r => r.j.status !== 'spoliation')) out.push('hold');
  if (results.filter(r => r.item.leaves && picks[r.item.id].method !== 'keep').every(r => picks[r.item.id].cert) && results.some(r => r.item.leaves)) out.push('cert');
  if (results.filter(r => r.item.reuse).every(r => r.j.usable && r.j.status !== 'stuck')) out.push('reuse');
  if (results.every(r => r.j.status === 'good')) out.push('perfect');
  return out;
}
