/**
 * The change board lab's engine: six change requests reach the change advisory board, each with a flaw or none.
 * Every decision has a result once the week has run. Pure, for the spec.
 */

export type Decision = 'asis' | 'window' | 'back' | 'reject';
export type ChangeStatus = 'good' | 'down' | 'broke' | 'deps' | 'breach' | 'stale' | 'slow' | 'blocked';

export interface ChangeRequest {
  id: string;
  title: string;
  icon: string;
  /** The fields of the request form, in order. "Not provided" marks a gap. */
  fields: [label: string, value: string][];
  best: Decision;
  /** What happens for each decision. */
  results: Record<Decision, { status: ChangeStatus; text: string }>;
}

export const DECISIONS: { id: Decision; name: string }[] = [
  { id: 'asis', name: 'Approve as requested' },
  { id: 'window', name: 'Approve for Saturday 02:00' },
  { id: 'back', name: 'Send back' },
  { id: 'reject', name: 'Reject' },
];

const SLOW_BACK = 'Nothing was missing, so the team sent the same form again and lost a week.';

export const CHANGES: ChangeRequest[] = [
  {
    id: 'web', title: 'Install this month\'s OS patches on both web servers', icon: 'system_update',
    fields: [
      ['Owner', 'Web team lead'],
      ['Requested for', 'Tuesday 11:00'],
      ['Impact', 'Both servers restart together; the online shop is down for about 15 minutes'],
      ['Tested', 'Passed on the staging servers'],
      ['Backout plan', 'Restore Monday night\'s snapshots (20 minutes)'],
      ['Dependencies', 'Online shop only'],
      ['Documents to update', 'Patch record'],
    ],
    best: 'window',
    results: {
      asis: { status: 'down', text: 'The restart took the shop down at 11:00 on a weekday, at peak ordering time. A service restart that causes downtime belongs in the maintenance window.' },
      window: { status: 'good', text: 'Patched at 02:00 on Saturday, when hardly anyone shops. The restart went unnoticed.' },
      back: { status: 'slow', text: SLOW_BACK + ' The only problem was the time, and approving it for the window fixes that.' },
      reject: { status: 'blocked', text: 'The patches fix flaws attackers already use. Rejecting a needed change leaves the servers exposed for another month.' },
    },
  },
  {
    id: 'fw', title: 'Allow the new payroll partner through the firewall', icon: 'security',
    fields: [
      ['Owner', 'Network engineer'],
      ['Requested for', 'Saturday 02:00'],
      ['Impact', 'Adds one allow rule'],
      ['Tested', 'Not provided'],
      ['Backout plan', 'Not provided'],
      ['Dependencies', 'Payroll partner\'s file transfer'],
      ['Documents to update', 'Firewall rule base in version control'],
    ],
    best: 'back',
    results: {
      asis: { status: 'broke', text: 'The rule went in above the payment rule with the wrong range and blocked card payments. With no backout plan, it took four hours to find what had changed and undo it.' },
      window: { status: 'broke', text: 'It was already booked for the window. The untested rule blocked card payments, and with no backout plan it took four hours to undo.' },
      back: { status: 'good', text: 'It came back tested, with a backout plan: restore the previous rule base from version control. It went in cleanly the next Saturday.' },
      reject: { status: 'blocked', text: 'The partner needs the connection to run payroll. A needed change with gaps in the form goes back for the missing parts; it is not rejected.' },
    },
  },
  {
    id: 'db', title: 'Upgrade the database server\'s driver library to version 3', icon: 'storage',
    fields: [
      ['Owner', 'Database administrator'],
      ['Requested for', 'Saturday 02:00'],
      ['Impact', 'Database service restarts (5 minutes)'],
      ['Tested', 'Passed on the database test server'],
      ['Backout plan', 'Reinstall version 2 (30 minutes)'],
      ['Dependencies', 'Not checked'],
      ['Documents to update', 'Server build sheet'],
    ],
    best: 'back',
    results: {
      asis: { status: 'deps', text: 'On Monday the payroll application, a legacy program from 2009, would not start: it only works with version 2. Nobody had checked what depends on the database.' },
      window: { status: 'deps', text: 'It was already booked for the window. On Monday the legacy payroll application failed: it only works with version 2, and nobody had checked dependencies.' },
      back: { status: 'good', text: 'The dependency check found the legacy payroll application. The upgrade now waits for its replacement, and nothing broke.' },
      reject: { status: 'blocked', text: 'The upgrade is needed eventually. Send it back for the missing dependency check rather than rejecting it.' },
    },
  },
  {
    id: 'vpn', title: 'Emergency: patch the VPN gateway', icon: 'warning',
    fields: [
      ['Owner', 'Security manager'],
      ['Requested for', 'Now (Wednesday 10:00)'],
      ['Reason', 'The flaw is being exploited in the wild, and our gateway is exposed to the internet'],
      ['Impact', 'Remote staff disconnected for about 5 minutes'],
      ['Tested', 'Vendor-tested; no time to test here'],
      ['Backout plan', 'Roll back to the previous firmware (10 minutes)'],
      ['Documents to update', 'Firmware record; write-up for the next board meeting'],
    ],
    best: 'asis',
    results: {
      asis: { status: 'good', text: 'Approved as an emergency change and patched within the hour. The paperwork was finished afterwards and reviewed at the next board meeting.' },
      window: { status: 'breach', text: 'Attackers used the flaw on Thursday night, two days before the window. An emergency change exists for exactly this.' },
      back: { status: 'breach', text: 'While the form went back and forth, attackers got in through the flaw on Thursday night.' },
      reject: { status: 'breach', text: 'Attackers got in through the unpatched flaw on Thursday night.' },
    },
  },
  {
    id: 'allow', title: 'Add the new design tool to the application allow list', icon: 'playlist_add_check',
    fields: [
      ['Owner', 'Desktop support lead'],
      ['Requested for', 'Tuesday 14:00'],
      ['Impact', 'None: one entry added, no restart'],
      ['Tested', 'Installed on a test PC; its hash matches the vendor\'s'],
      ['Backout plan', 'Remove the entry'],
      ['Dependencies', 'None'],
      ['Documents to update', 'Allow list in version control'],
    ],
    best: 'asis',
    results: {
      asis: { status: 'good', text: 'Added on Tuesday afternoon. Low risk, no downtime and a complete form: there was nothing to wait for.' },
      window: { status: 'slow', text: 'Safe, but the design team waited four days for a change with no downtime. Maintenance windows are for changes that interrupt service.' },
      back: { status: 'slow', text: SLOW_BACK },
      reject: { status: 'blocked', text: 'With the tool off the allow list, the design team installed a free web version instead: shadow IT, software used without IT\'s approval, that nobody controls.' },
    },
  },
  {
    id: 'move', title: 'Move the file server to the new server subnet', icon: 'drive_file_move',
    fields: [
      ['Owner', 'Infrastructure lead'],
      ['Requested for', 'Saturday 02:00'],
      ['Impact', 'File shares down for 30 minutes; the server\'s IP address changes'],
      ['Tested', 'Rehearsed on a copy of the server'],
      ['Backout plan', 'Switch back to the old address (10 minutes)'],
      ['Dependencies', 'Mapped drives and the backup job, both updated by script'],
      ['Documents to update', 'Not provided'],
    ],
    best: 'back',
    results: {
      asis: { status: 'stale', text: 'The move went fine, but the network diagram still showed the old address. During an incident a month later, a responder followed it to the wrong host and lost an hour.' },
      window: { status: 'stale', text: 'It was already booked for the window. The move went fine, but the network diagram kept the old address, and a responder followed it to the wrong host during an incident.' },
      back: { status: 'good', text: 'It came back with the network diagram, the firewall rules and the recovery procedure on the list to update. It went in cleanly a week later.' },
      reject: { status: 'blocked', text: 'The move is needed and well planned. Only the documentation was missing, which is a reason to send it back, not to reject it.' },
    },
  },
];

export type ChangePicks = Record<string, Decision | null>;
export type ChangeMission = 'backout' | 'hours' | 'emergency' | 'nothing' | 'perfect';

export const CHANGE_MISSIONS: { id: ChangeMission; text: string }[] = [
  { id: 'backout', text: 'Approve the firewall change as it is, and see what a missing backout plan costs' },
  { id: 'hours', text: 'Keep restarts out of business hours' },
  { id: 'emergency', text: 'Patch the VPN before attackers use the flaw' },
  { id: 'nothing', text: 'Break nothing: no dependencies, no stale diagrams, nothing you cannot undo' },
  { id: 'perfect', text: 'Get all six right in one week' },
];

export function changeResult(id: string, d: Decision) {
  return CHANGES.find(c => c.id === id)!.results[d];
}

export function changeMissions(picks: ChangePicks): ChangeMission[] {
  if (CHANGES.some(c => !picks[c.id])) return [];
  const status = (id: string) => changeResult(id, picks[id]!).status;
  const out: ChangeMission[] = [];
  if (picks['fw'] === 'asis' || picks['fw'] === 'window') out.push('backout');
  if (CHANGES.every(c => status(c.id) !== 'down')) out.push('hours');
  if (status('vpn') === 'good') out.push('emergency');
  if (CHANGES.every(c => !['broke', 'deps', 'stale'].includes(status(c.id)))) out.push('nothing');
  if (CHANGES.every(c => status(c.id) === 'good')) out.push('perfect');
  return out;
}
