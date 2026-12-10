import { MatchQuestion } from '../../../../models/exam.model';
import { LessonBody } from '../../networking.model';
import { backupWeek, exam, examPbqs, h, mcq, p, pbq, recap, words } from '../dsl';

const PICK_THE_PROTECTION: MatchQuestion = {
  id: 'topic-backups-pick', domain: 3, objective: '3.4', kind: 'match',
  scenario: 'A retailer is reviewing how it protects its systems against loss and outages.',
  stem: 'Choose the option that best meets each requirement.',
  choices: ['Hot site', 'Warm site', 'Cold site', 'Synchronous replication', 'Snapshot', 'Immutable backup', 'Uninterruptible power supply'],
  prompts: [
    { label: 'The payment system must be running again at another location within minutes of losing the main data center', answer: 'Hot site',
      why: 'A hot site is fully equipped and kept up to date, so it can take over within minutes. It is also the most expensive option.' },
    { label: 'The reporting system may be down for a day or two. Hardware is installed at the second site, but data must be restored first', answer: 'Warm site',
      why: 'A warm site has equipment ready but not current data, so it comes up in hours to days at a middle cost.' },
    { label: 'For the archive system, a building with power and network connections but no equipment is enough', answer: 'Cold site',
      why: 'A cold site is just space, power and connectivity. Equipment must be delivered and set up, which takes days or weeks, but it is cheapest.' },
    { label: 'The order database must not lose a single committed order if the main site is destroyed', answer: 'Synchronous replication',
      why: 'Synchronous replication confirms each write only after both copies have it, so no committed data is lost: an RPO of zero.' },
    { label: 'Before patching a virtual server, the team wants to be able to roll it back to this exact moment in seconds', answer: 'Snapshot',
      why: 'A snapshot captures a system\'s state at one moment and can be reverted to quickly, ideal before a risky change.' },
    { label: 'Ransomware with admin rights must not be able to delete or encrypt the backups', answer: 'Immutable backup',
      why: 'An immutable backup cannot be changed or deleted until its retention period ends, even by an administrator account.' },
    { label: 'The servers must keep running for the few seconds until the generator starts', answer: 'Uninterruptible power supply',
      why: 'A UPS runs on batteries the moment mains power fails, bridging the gap until the generator takes over.' },
  ],
  takeaway: 'Hot, warm and cold sites trade cost against recovery time, synchronous replication gives a zero RPO, snapshots give quick rollback, immutable backups resist ransomware, and a UPS bridges the gap to the generator.',
};

export const BACKUPS: LessonBody = {
  goals: [
    'Say which backup sets a restore needs for full, incremental and differential schedules, and how long it takes',
    'Match a requirement to the right protection: a snapshot, synchronous replication, immutable or offline backups, or a hot, warm or cold site',
    'Keep systems running through a power cut with a UPS, then a generator',
  ],
  blocks: [
    recap('From topic 7: the **RTO** is how long a system may be down, and the **RPO** is how much recent data may be lost. From topic 6: the **recovery** phase restores from a backup you know is clean, and ransomware tries to encrypt the backups too. This topic is how you make sure those backups exist and work.'),
    words(
      ['Full backup', 'A copy of everything selected'],
      ['Incremental backup', 'A copy of what changed since the last backup of any kind'],
      ['Differential backup', 'A copy of everything that changed since the last full backup'],
      ['Archive bit', 'A flag on each file that says "changed since the last backup"'],
      ['Snapshot', 'A record of a system\'s state at one moment, which it can be rolled back to'],
      ['Replication', 'Copying data to a second system continuously, as it changes'],
      ['Journaling', 'Writing each change to a log first, so the changes can be replayed'],
      ['Offsite', 'Stored at a different location from the original'],
      ['Immutable backup', 'A backup that cannot be changed or deleted until its retention period ends'],
      ['Hot, warm, cold site', 'Recovery sites that are ready in minutes, hours to days, or days to weeks'],
      ['Failover', 'Switching work to a standby system or site when the main one fails'],
      ['Failback', 'Moving work back to the main site once it is repaired'],
      ['High availability', 'Designing so that a single failure does not stop the service'],
      ['UPS', 'Uninterruptible power supply: batteries that take over the moment power fails'],
    ),

    h('Try it: a week of backups', { objective: '3.4', keep: 'The restore point is the last good backup, so nightly backups can lose up to a day of data whatever the type. Backup type changes restore time and storage, not data loss. Back up more often to meet a tighter RPO.' }),
    p('A file server fails in the middle of the afternoon. Try each strategy and each day, and compare how many sets the restore needs, how long it takes, and what each strategy stores.'),
    backupWeek(),
    exam('Notice what never changes: **data lost**. With one backup a night, a failure at 15:00 loses everything since 23:00 whatever the backup type. Backup type affects the **RTO** (restore time); only backing up more often, or replicating, improves the **RPO**.'),

    h('Practice: pick the protection', { objective: '3.4', keep: 'Match the requirement to the tool: recovery time picks the site type, zero data loss needs synchronous replication, quick rollback is a snapshot, ransomware calls for immutable or offline backups, and power cuts need a UPS then a generator.' }),
    pbq('Pick the protection', PICK_THE_PROTECTION, { intro: 'Each option is used once.' }),
    examPbqs('backups'),
  ],
  check: [
    mcq('Backups are a full on Sunday and incrementals Monday to Saturday. The server fails on Thursday afternoon. Which sets does the restore need?',
      'Sunday\'s full, then the Monday, Tuesday and Wednesday incrementals, in order', ['Sunday\'s full and Wednesday\'s incremental, which holds every change since Sunday', 'Wednesday\'s incremental only', 'Sunday\'s full only'],
      'Each incremental holds only the changes since the previous backup, so the restore needs the full and every incremental since, applied in order.'),
    mcq('A company replicates its database to another site, so it decides it no longer needs backups. What is the main flaw?',
      'Replication copies deletions, corruption and ransomware encryption to the second copy too',
      ['Replication is slower than backup, so the second site is always hours behind the first one', 'Replication cannot cross long distances, so the second site is too close to survive a disaster', 'Replicated data cannot be encrypted'],
      'Replication protects against losing a site, but it faithfully copies mistakes and attacks within seconds. Backups let you go back to a point before the damage.'),
    mcq('Which recovery site has equipment installed but needs data restored before it can take over, usually within hours to days?',
      'Warm site', ['Hot site', 'Cold site', 'Mobile site'],
      'A warm site sits between hot (current data, minutes) and cold (empty space, days to weeks).'),
    mcq('Which backup approach best protects against ransomware that has stolen an administrator account?',
      'An immutable or offline copy that cannot be changed or reached from the network',
      ['More frequent incremental backups to the same backup server, so less data is ever lost', 'Synchronous replication to a second site, so every change is copied the moment it is made', 'Snapshots stored on the same storage array'],
      'With admin rights, ransomware can reach and encrypt online backups, replicas and snapshots. An immutable or offline copy is out of its reach.'),
  ],
};
