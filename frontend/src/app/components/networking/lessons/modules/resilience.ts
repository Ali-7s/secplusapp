import { LessonBody } from '../../networking.model';
import { exam, h, mcq, p, recap, table, trap, words } from '../dsl';

export const RESILIENCE: LessonBody = {
  goals: [
    'Tell load balancing from clustering, and hot, warm and cold sites apart',
    'Explain geographic dispersion, platform diversity, multi-cloud, continuity of operations and capacity planning',
    'Choose a resilience test: tabletop, failover, simulation or parallel processing',
    'Plan backups: where, how often, encrypted, and with snapshots, replication or journaling',
    'Explain what a UPS and a generator each do',
  ],
  blocks: [
    recap('**Availability** (module 2) means systems are there when needed. The **disaster recovery** and **business continuity** plans say what must happen when they are not. This module covers the designs and habits that keep systems running and bring them back.'),
    words(
      ['Resilience', 'The ability to keep working through a failure, and to recover quickly from one'],
      ['High availability', 'A design that keeps a service running even when parts of it fail'],
      ['Single point of failure', 'One part whose failure stops the whole system'],
      ['Failover', 'Switching automatically or by hand from a failed system to a standby one'],
      ['RPO (recovery point objective)', 'The most data, measured in time, that can be lost: an RPO of 4 hours means backups at least every 4 hours'],
      ['RTO (recovery time objective)', 'How quickly a system must be working again after a failure'],
      ['Snapshot', 'A point-in-time copy of a virtual machine or storage volume'],
      ['UPS (uninterruptible power supply)', 'A battery unit that keeps equipment running through a power cut for minutes'],
    ),

    h('High availability', { objective: '3.4', keep: 'Load balancing spreads requests across several active servers. Clustering joins servers into one system, often one active and one standby that takes over. Both remove single points of failure.' }),
    p('High availability removes **single points of failure** by having more than one of everything that matters. Two common designs:'),
    table(
      ['', 'Load balancing', 'Clustering'],
      [
        ['**How it works**', 'A load balancer spreads requests across several servers that are all active', 'Several servers act as one system, often sharing storage; if the active one fails, another takes over'],
        ['**When one fails**', 'The balancer stops sending it requests; the others carry the load', 'A standby node takes over the work (failover)'],
        ['**Also gives**', 'More capacity: add servers to handle more users', 'Continuity for one application or database'],
      ],
    ),

    h('Sites and diversity', { objective: '3.4', keep: 'Hot site: ready in minutes, most expensive. Warm: equipment ready, data must be restored, hours to days. Cold: space and power only, days to weeks, cheapest. Spread sites apart, mix platforms and clouds, and plan capacity for people, technology and infrastructure.' }),
    table(
      ['Site', 'What is there', 'Recovery and cost'],
      [
        ['**Hot**', 'Everything, with live or near-live copies of the data', 'Minutes to hours; costs the most'],
        ['**Warm**', 'Hardware and connections, but data must be restored', 'Hours to days; medium cost'],
        ['**Cold**', 'Space, power and network only', 'Days to weeks; costs the least'],
      ],
    ),
    p('**Geographic dispersion** keeps sites far enough apart that one flood, storm or regional power cut cannot hit both. A recovery site across the street protects against a fire, not an earthquake.'),
    table(
      ['Idea', 'What it means'],
      [
        ['**Platform diversity**', 'Using different operating systems or vendors, so one flaw or bad update cannot take everything down at once'],
        ['**Multi-cloud**', 'Using more than one cloud provider, so one provider\'s outage does not stop the business'],
        ['**Continuity of operations (COOP)**', 'Planning how essential functions keep running during a disruption, even in a reduced form'],
        ['**Capacity planning**', 'Making sure there is enough of three things to handle normal peaks and a disaster: **people** (trained staff and backups for key roles), **technology** (computing, storage, licenses) and **infrastructure** (power, cooling, network, buildings)'],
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
    exam('"Cheapest test", "discussion-based" or "walk through the plan" is a **tabletop**. "Prove the recovery site can actually take over" is a **failover** test.'),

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
    table(
      ['Technique', 'What it does'],
      [
        ['**Snapshot**', 'Captures a virtual machine or volume exactly as it was at one moment, so it can be rolled back quickly'],
        ['**Replication**', 'Copies data to another system or site continuously or every few minutes. It also copies mistakes and ransomware damage, so it does not replace backups'],
        ['**Journaling**', 'Records every change in a log, so data can be rebuilt to any point in time'],
      ],
    ),
    p('Backups come in three kinds. A **full** backup copies everything. An **incremental** copies what changed since the last backup of any kind: fastest to make, slowest to restore (the full plus every incremental). A **differential** copies what changed since the last full: bigger each day, but a restore needs only the full plus the latest differential.'),

    h('Power', { objective: '3.4', keep: 'A UPS bridges a power cut for minutes and smooths the supply. A generator runs for hours or days on fuel. Together: the UPS holds the load until the generator starts.' }),
    p('A **UPS** is a battery unit that keeps equipment running the moment the power fails, and smooths out spikes and dips. It lasts minutes: long enough to shut down cleanly or for a generator to start. A **generator** runs on fuel and can power a site for hours or days. Data centers use both together.'),
    trap('A UPS alone does not keep a site running through a long outage. If the question says the power will be out for hours, the answer needs a **generator**.'),
    {
      type: 'cta', to: '/lessons/backups', icon: 'touch_app',
      label: 'Practice it hands-on: backups, recovery sites and high availability',
      note: 'Run a week of backup schedules, then plan a recovery on a budget and test it.',
    },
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
