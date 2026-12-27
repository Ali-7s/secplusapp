import { LessonBody } from '../../networking.model';
import { analogy, decide, exam, h, mcq, p, recap, table, trap, words } from '../dsl';
import { handsOn, wordsFrom } from '../hands-on';

export const RESILIENCE: LessonBody = {
  goals: [
    'Tell load balancing from clustering, and hot, warm and cold sites apart',
    'Explain geographic dispersion, platform diversity, multi-cloud, continuity of operations and capacity planning',
    'Choose a resilience test: tabletop, failover, simulation or parallel processing',
    'Plan backups: where, how often, encrypted, and with snapshots, replication or journaling',
    'Explain what a uninterruptible power supply (UPS) and a generator each do',
  ],
  blocks: [
    recap('**Availability** (the 1.2 module) means systems are there when needed. The **disaster recovery** and **business continuity** plans say what must happen when they are not. This module covers the designs and habits that keep systems running and bring them back.'),
    words(
      ['Resilience', 'The ability to keep working through a failure, and to recover quickly from one'],
      ['High availability', 'A design that keeps a service running even when parts of it fail'],
      ['Single point of failure', 'One part whose failure stops the whole system'],
      ['Failover', 'Switching automatically or by hand from a failed system to a standby one'],
      ['Recovery point objective (RPO)', 'The most data, measured in time, that can be lost: an RPO of 4 hours means backups at least every 4 hours'],
      ['Recovery time objective (RTO)', 'How quickly a system must be working again after a failure'],
      ['Snapshot', 'A point-in-time copy of a virtual machine or storage volume'],
      ['UPS (uninterruptible power supply)', 'A battery unit that keeps equipment running through a power cut for minutes'],
      ['Active-active / active-passive', 'A cluster where every node works at once, or one where a standby waits to take over'],
      ['Redundant array of independent disks (RAID)', 'Spreading data across several disks so one disk can fail without losing data'],
      ['Synchronous / asynchronous replication', 'Copying each change before confirming it (no loss, needs a fast nearby link), or just after (any distance, a little loss possible)'],
      ['3-2-1 rule', 'Three copies of the data, on two kinds of storage, one of them offsite'],
      ['Power distribution unit (PDU)', 'A managed power strip that feeds the servers in a rack'],
      ...wordsFrom('backups', 'Full backup', 'Incremental backup', 'Differential backup', 'Archive bit', 'Replication', 'Journaling', 'Offsite', 'Immutable backup', 'Hot, warm, cold site', 'Failback', 'Generator', 'Geographic dispersion', 'Platform diversity', 'Capacity planning', 'Tabletop exercise', 'Failover test', 'Parallel processing'),
    ),

    h('High availability', { objective: '3.4', keep: 'Load balancing spreads requests across several active servers. Clustering joins servers into one system: active-active shares the work, active-passive keeps a standby that takes over. Both remove single points of failure.' }),
    p('A **single point of failure** is any one part whose failure stops the whole service: one server, one disk, one network link, one power feed. **High availability (HA)** removes them by having more than one of everything that matters, so the service keeps running through a failure without anyone having to restore anything. Two designs do most of the work:'),
    p('Availability is quoted in **nines** over a year of 525,600 minutes: 99.9% allows about 8.8 hours of downtime, 99.99% about 53 minutes and 99.999% about 5 minutes. Each extra nine cuts the allowance by ten, and every outage in the period counts toward it.'),
    p('Redundancy multiplies the chances of failure. Two independent links that are each up 99% of the time are both down only 1% × 1% = 0.01% of the time, so access is up 99.99%. Parts in **series**, where both must work, multiply their availabilities instead: 99% × 99% = 98.01%, lower than either one.'),
    table(
      ['', 'Load balancing', 'Clustering'],
      [
        ['**How it works**', 'A load balancer spreads requests across several servers that are all active', 'Several servers act as one system, often sharing storage'],
        ['**When one fails**', 'The balancer\'s health checks notice, and it stops sending that server requests; the others carry the load', 'Another node takes over the work (failover), usually within seconds'],
        ['**Also gives**', 'More capacity: add servers to handle more users', 'Continuity for one application or database'],
      ],
    ),
    p('Clusters come in two shapes. In **active-active**, every node does real work all the time, so a failure just means fewer nodes sharing the load; each node must have spare room to absorb the others\' share. In **active-passive**, one node works and a standby waits, kept up to date, and takes over when the active one fails. Active-passive is simpler and wastes the standby\'s capacity; active-active uses everything but needs careful sizing.'),
    p('High availability also applies below the servers: two network links from different providers, two power supplies in each server fed from different circuits, and disks in **redundant array of independent disks (RAID)**. Being able to lose a part and keep running like this is called **fault tolerance**. The RAID levels to know:'),
    table(
      ['Level', 'How it works', 'Survives'],
      [
        ['**RAID 0**', 'Striping: data split across disks for speed, with no copy', 'Nothing: one failed disk loses everything'],
        ['**RAID 1**', 'Mirroring: two disks hold identical copies', 'One disk failing'],
        ['**RAID 5**', 'Striping with parity spread across three or more disks, so a lost disk can be rebuilt', 'One disk failing'],
        ['**RAID 6**', 'Like RAID 5 with two sets of parity, on four or more disks', 'Two disks failing'],
        ['**RAID 10**', 'Mirrored pairs, striped together (1+0), on four or more disks', 'One disk in each mirrored pair'],
      ],
    ),
    p('Large sites keep their disks on a **storage area network (SAN)**: a separate network of shared storage that many servers use as if it were local. It carries **Small Computer System Interface (SCSI)** disk commands, over fiber or over ordinary networking as iSCSI, and is built with redundant paths so one failed switch does not take the storage away.'),
    trap('High availability is not a backup. A cluster or a mirror copies a deleted table or an encrypted file to every node in moments. HA keeps the service up through a **hardware** failure; only a backup brings back data that was **destroyed or changed**.'),

    h('Sites and diversity', { objective: '3.4', keep: 'Hot site: ready in minutes, most expensive. Warm: equipment ready, data must be restored, hours to days. Cold: space and power only, days to weeks, cheapest. Spread sites apart, mix platforms and clouds, and plan capacity for people, technology and infrastructure.' }),
    p('High availability survives a failed server. It does not survive losing the building. For that, the business needs a **recovery site**: somewhere else to run while the main site is rebuilt. The more ready the site is, the faster it takes over and the more it costs every month, whether a disaster happens or not.'),
    table(
      ['Site', 'What is there', 'Recovery and cost'],
      [
        ['**Hot**', 'Everything, running, with data kept current, often by replication', 'Minutes to hours; costs the most'],
        ['**Warm**', 'Hardware and connections, but data must be restored and systems started', 'Hours to days; medium cost'],
        ['**Cold**', 'Space, power and network only. Equipment must be brought in', 'Days to weeks; costs the least'],
      ],
    ),
    p('Choose by the **RTO** from the business impact analysis: if the business can be down for two weeks, a cold site is enough; if it can be down for an hour, only a hot site will do. A cloud provider can act as a recovery site too, with systems built ahead of time but paid for only when they run.'),
    p('Moving to a recovery site follows a set order, and so does coming back:'),
    {
      type: 'flow', direction: 'down', caption: 'Failing over to a recovery site and back',
      nodes: [
        { label: 'Declare', sub: 'The person the plan names declares a disaster', tone: 'warn' },
        { label: 'Data first', sub: 'Bring the databases up at the recovery site', tone: 'accent' },
        { label: 'Then applications', sub: 'Start the servers and point them at the data', tone: 'accent' },
        { label: 'Test, then switch', sub: 'Check it works, then move users and Domain Name System (DNS) over', tone: 'safe' },
        { label: 'Fail back', sub: 'Copy new data back to the repaired main site, then switch back in a planned window', tone: 'neutral' },
      ],
    },
    p('**Failback** is easy to forget: while the recovery site ran, it took new orders and changes. Those must be copied back before switching, or they are lost.'),
    p('**Geographic dispersion** keeps sites far enough apart that one flood, storm or regional power cut cannot hit both. A recovery site across the street protects against a fire, not an earthquake.'),
    table(
      ['Idea', 'What it means'],
      [
        ['**Platform diversity**', 'Using different operating systems or vendors, so one flaw or bad update cannot take everything down at once'],
        ['**Multi-cloud**', 'Using more than one cloud provider, so one provider\'s outage does not stop the business'],
        ['**Contingency planning (CP)**', 'Writing down in advance what to do when things fail: the **business continuity plan (BCP)** keeps the business working, and the **disaster recovery plan (DRP)** brings IT back. **Disaster recovery (DR)** is the IT half of continuity'],
        ['**Continuity of operations (COOP)**', 'Planning how essential functions keep running during a disruption, even in a reduced form, such as taking orders by phone'],
        ['**Capacity planning**', 'Making sure there is enough of three things for normal peaks and a disaster: **people** (trained staff and cover for key roles), **technology** (computing, storage, licenses) and **infrastructure** (power, cooling, network, buildings)'],
      ],
    ),

    h('Testing the plans', { objective: '3.4', keep: 'Tabletop: talk through a scenario. Simulation: act it out realistically. Failover: really switch to the backup. Parallel processing: run the backup system alongside the live one and compare, without disruption.' }),
    table(
      ['Test', 'What happens', 'Disruption'],
      [
        ['**Tabletop exercise**', 'The team talks through a scenario around a table, step by step', 'None'],
        ['**Simulation**', 'A realistic practice of the scenario, with people acting their roles', 'Little'],
        ['**Parallel processing**', 'The backup system processes real work alongside the live one, and the results are compared', 'None to users'],
        ['**Failover**', 'Production is switched to the backup system or site for real', 'Some, but it proves it works'],
      ],
    ),
    p('These forms of **resilience testing** each prove more and risk more than the last. A tabletop finds gaps in the plan itself, such as nobody knowing who may declare a disaster. A simulation tests people under pressure. Parallel processing proves the recovery systems give the right answers. Only a failover proves the whole switch works, which is why it is done in a planned window with a way back.'),
    p('A real failover follows a fixed order: declare the disaster, bring up the data tier first (promote the replica database), then the application servers, test them, then redirect users and announce it. Failing back reverses it: resynchronize the primary site from the recovery site first, then switch back in a planned window.'),
    exam('"Cheapest test", "discussion-based" or "walk through the plan" is a **tabletop**. "Prove the recovery site can actually take over" is a **failover** test. "Check the backup system\'s results without affecting users" is **parallel processing**.'),

    h('Backups', { objective: '3.4', keep: 'Keep copies on site for speed and off site for disasters. Back up as often as the RPO demands, encrypt backups, and test restores against the RTO. Snapshots copy a system at a moment; replication copies continuously; journaling logs every change.' }),
    table(
      ['Consideration', 'What to decide'],
      [
        ['**On site and off site**', 'On-site copies restore fast; off-site copies survive a fire or flood. Keep both, and at least one copy offline so ransomware cannot reach it'],
        ['**Frequency**', 'Set by the RPO: if losing more than an hour of data is unacceptable, back up at least every hour'],
        ['**Encryption**', 'Backups hold everything, so encrypt them and protect the keys'],
        ['**Recovery**', 'A backup is only proven by restoring it. Test restores, and time them against the RTO'],
      ],
    ),
    p('The rule to remember is **3-2-1**: keep at least **3** copies of the data, on **2** different kinds of storage, with **1** of them offsite. Ransomware adds a fourth need. Attackers with admin rights look for backups first and delete or encrypt them, so at least one copy must be **immutable** (it cannot be changed or deleted until its retention period ends, even by an administrator) or **offline** (disconnected from the network, sometimes called air-gapped).'),
    analogy('A spare house key is only useful if it is somewhere else (offsite), the burglar cannot reach it (offline), and you have checked it actually opens the door (tested).'),
    table(
      ['Technique', 'What it does'],
      [
        ['**Snapshot**', 'Captures a virtual machine or volume exactly as it was at one moment, so it can be rolled back quickly'],
        ['**Replication**', 'Copies data to another system or site as it changes. It also copies mistakes and ransomware damage, so it does not replace backups'],
        ['**Journaling**', 'Records every change in a log, so data can be rebuilt to any point in time'],
      ],
    ),
    p('Replication comes in two speeds. **Synchronous** replication confirms each write only after **both** copies have it, so a committed change is never lost (an RPO of zero), but every write waits for the far site, so the sites must be close and the link fast. **Asynchronous** replication confirms the write at once and sends it a moment later: no slowdown and any distance, but the last few seconds or minutes can be lost if the main site is destroyed.'),
    p('Backups come in three kinds. A **full** backup copies everything. An **incremental** copies what changed since the last backup of any kind: fastest to make, slowest to restore (the full plus every incremental). A **differential** copies what changed since the last full: bigger each day, but a restore needs only the full plus the latest differential. Many systems track what changed with the **archive bit**, a flag on each file set whenever it changes: a full or incremental backup clears it, a differential leaves it set, which is why each differential keeps growing until the next full.'),
    p('One week, side by side. The full backup runs on Sunday; the server fails on Friday afternoon:'),
    table(
      ['Night', 'Incremental copies', 'Differential copies'],
      [
        ['Sunday', 'Everything (full)', 'Everything (full)'],
        ['Monday', 'Monday\'s changes', 'Monday\'s changes'],
        ['Tuesday', 'Tuesday\'s changes only', 'Monday and Tuesday'],
        ['Wednesday', 'Wednesday\'s changes only', 'Monday to Wednesday'],
        ['Thursday', 'Thursday\'s changes only', 'Monday to Thursday'],
        ['**Friday restore needs**', '**Sunday full + Mon + Tue + Wed + Thu** (5 sets, in order)', '**Sunday full + Thursday** (2 sets)'],
      ],
    ),
    p('RPO and RTO on a real failure. The order database has an RPO of 4 hours and an RTO of 4 hours, with backups every 2 hours:'),
    {
      type: 'sequence', title: 'The order database fails',
      steps: [
        { from: 'Backup job', to: 'Backup store', label: '12:00 Last good backup',
          note: 'The 2-hour schedule is what makes the 4-hour RPO achievable: at worst, 2 hours of orders are lost.' },
        { from: 'Database', to: 'SOC', label: '14:00 The disk array fails',
          note: 'Orders taken between 12:00 and 14:00 are lost: 2 hours of data, inside the RPO.' },
        { from: 'IT', to: 'Standby server', label: '14:20 Restore starts',
          note: 'The restore is the step that was practiced: the runbook and the backup key are where the test left them.' },
        { from: 'Standby server', to: 'Web shop', label: '17:30 Orders open again',
          note: 'Down for 3.5 hours, inside the 4-hour RTO. The 2 lost hours of orders are rebuilt from payment provider records.' },
      ],
    },
    ...handsOn('backups', 'Try it: a week of backups'),
    ...handsOn('backups', 'Practice: pick the protection'),

    h('Power', { objective: '3.4', keep: 'A UPS bridges a power cut for minutes and smooths the supply. A generator runs for hours or days on fuel. Together: the UPS holds the load until the generator starts. PDUs share power out to the racks.' }),
    p('Every other plan assumes the electricity stays on. Three pieces of **backup power** keep it on:'),
    table(
      ['Device', 'What it does', 'How long'],
      [
        ['**UPS** (uninterruptible power supply)', 'Batteries that take over the instant the power fails, and smooth out spikes and dips while it is on', 'Minutes: long enough for a clean shutdown or for a generator to start'],
        ['**Generator**', 'An engine that makes electricity from fuel', 'Hours or days, as long as there is fuel'],
        ['**PDU** (power distribution unit)', 'A managed power strip that shares power out to the servers in a rack, and can report and switch each outlet', 'While power is supplied'],
      ],
    ),
    p('Together: the power fails, the UPS carries the load at once, the generator starts within a minute or so and takes over, and the UPS recharges. The generator needs testing under load and a fuel contract, because a generator that will not start or runs dry is no better than none.'),
    trap('A UPS alone does not keep a site running through a long outage. If the question says the power will be out for hours, the answer needs a **generator**.'),
    ...handsOn('backups', 'A year of disasters'),

    h('Resilience calls', { objective: '3.4', keep: 'Back within an hour: hot site. Ransomware: an offline copy, because replication copies the damage. Out for hours: generator behind the UPS. Real work without disruption: parallel processing.' }),
    decide('Fernco\'s resilience review', [
      {
        situation: 'The order system must be running again within one hour of losing the main data center.',
        question: 'Which recovery site fits?',
        options: [
          { text: 'A cold site', feedback: 'A cold site has only space and power; setting it up takes days to weeks.' },
          { text: 'A warm site', feedback: 'Data must still be restored at a warm site, which takes hours to days, not under one hour.' },
          { text: 'A hot site', best: true, feedback: 'Right. A hot site has live or near-live data and equipment, so it can take over within minutes.' },
        ],
      },
      {
        situation: 'All servers replicate every five minutes to a second site. The board asks if that protects against ransomware.',
        question: 'What is the honest answer?',
        options: [
          { text: 'No: replication copies the encrypted files too; keep offline backups', best: true, feedback: 'Right. Replication faithfully copies damage within minutes. An offline backup is out of ransomware\'s reach.' },
          { text: 'Yes: the second site is far away', feedback: 'Distance protects against floods and fires, not against damage that is copied across the link.' },
          { text: 'Yes, if the replication link is encrypted', feedback: 'Encrypting the link protects data in transit, not from being overwritten with encrypted files.' },
        ],
      },
      {
        situation: 'The electricity company warns of an 8-hour planned outage. The server room has a UPS rated for 20 minutes.',
        question: 'What keeps the servers running?',
        options: [
          { text: 'A second UPS of the same size', feedback: 'Two UPS units still last well under an hour; an 8-hour outage needs fuel.' },
          { text: 'A generator, with the UPS holding the load until it starts', best: true, feedback: 'Right. The UPS bridges the first seconds or minutes, and the generator runs for as long as it has fuel.' },
          { text: 'Shutting down at the start of the outage', feedback: 'That keeps the hardware safe but the servers are not running, which is what was asked.' },
        ],
      },
      {
        situation: 'The new payroll system must be proven with real data before go-live, without any risk to this month\'s pay run.',
        question: 'Which test fits?',
        options: [
          { text: 'A failover test', feedback: 'Failover switches production to the new system, which is exactly the risk payroll must avoid.' },
          { text: 'A tabletop exercise', feedback: 'Talking it through uses no real data, so it cannot prove the system gets the numbers right.' },
          { text: 'Parallel processing', best: true, feedback: 'Right. The new system processes the same real work alongside the old one, and results are compared with no disruption.' },
        ],
      },
    ], 'Answer the resilience review.'),
  ],
  check: [
    mcq('A company wants a recovery site it can switch to within an hour, and cost is not a concern. Which should it choose?',
      'A hot site', ['A warm site', 'A cold site', 'A second on-site server room'],
      'Only a hot site has everything running with current data, ready in minutes to hours.'),
    mcq('Which test proves the recovery site can really take over, at the cost of some disruption?',
      'A failover test', ['A tabletop exercise', 'A simulation', 'A parallel processing test'],
      'A failover test switches production for real. The others discuss, act out or compare without moving production.'),
    mcq('Losing more than 15 minutes of orders would be unacceptable. Which value does this set?',
      'The recovery point objective', ['The recovery time objective', 'The mean time to repair', 'The mean time between failures'],
      'The RPO is how much data, measured in time, can be lost, so backups or replication must run at least every 15 minutes.'),
    mcq('Ransomware encrypted a file server, and the replicated copy at the second site is encrypted too. What would have prevented the data loss?',
      'An offline backup the ransomware could not reach', ['A faster replication link between the sites', 'A larger UPS at the main data center', 'A load balancer in front of the file servers'],
      'Replication copies damage as faithfully as data. An offline backup is out of the attacker\'s reach.'),
  ],
};
