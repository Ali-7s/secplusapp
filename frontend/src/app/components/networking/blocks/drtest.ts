/**
 * The resilience lab's engine: choose power, a recovery site and where it is, firewall diversity, a second cloud
 * provider, a second trained admin and three kinds of test, then run a year with a power cut, a firewall software
 * flaw, a cloud provider's outage and a flood that shuts head office for two weeks. Pure, for the spec.
 */

export type Power = 'none' | 'ups' | 'both';
export type Site = 'none' | 'cold' | 'warm' | 'hot';
export type Where = 'city' | 'region';
export type TestId = 'tabletop' | 'failover' | 'parallel';

export interface DrPlan { power: Power; site: Site; where: Where; diverse: boolean; multi: boolean; second: boolean; tests: TestId[] }

export const DR_START: DrPlan = { power: 'none', site: 'none', where: 'city', diverse: false, multi: false, second: false, tests: [] };
export const RTO_HOURS = 24;
export const DR_BUDGET = 160;

export const POWER: { id: Power; name: string; cost: number }[] = [
  { id: 'none', name: 'Mains only', cost: 0 },
  { id: 'ups', name: 'UPS', cost: 10 },
  { id: 'both', name: 'UPS and generator', cost: 40 },
];
export const SITES: { id: Site; name: string; cost: number }[] = [
  { id: 'none', name: 'No second site', cost: 0 },
  { id: 'cold', name: 'Cold site', cost: 20 },
  { id: 'warm', name: 'Warm site', cost: 60 },
  { id: 'hot', name: 'Hot site', cost: 150 },
];
export const WHERE: { id: Where; name: string }[] = [
  { id: 'city', name: 'Across town' },
  { id: 'region', name: '300 km away' },
];
export const TESTS: { id: TestId; name: string; cost: number }[] = [
  { id: 'tabletop', name: 'Tabletop exercise: talk the plan through around a table', cost: 1 },
  { id: 'failover', name: 'Failover test: switch the shop to the second site one Sunday', cost: 5 },
  { id: 'parallel', name: 'Parallel processing: run both sites side by side for a week and compare', cost: 10 },
];
export const DIVERSE_COST = 15;
export const SECOND_COST = 5;
export const MULTI_COST = 20;

export function drCost(p: DrPlan): number {
  return POWER.find(x => x.id === p.power)!.cost + SITES.find(x => x.id === p.site)!.cost
    + (p.diverse ? DIVERSE_COST : 0) + (p.multi ? MULTI_COST : 0) + (p.second ? SECOND_COST : 0)
    + TESTS.filter(t => p.tests.includes(t.id)).reduce((n, t) => n + t.cost, 0);
}

export interface Line { ok: boolean; text: string; hours?: number }
export interface DrEvent { id: 'power' | 'firewall' | 'cloud' | 'flood'; when: string; what: string; ok: boolean; lines: Line[]; hours?: number }

export function runDr(p: DrPlan): DrEvent[] {
  const power: Line = p.power === 'both'
    ? { ok: true, text: 'The UPS carried the servers for the ten seconds the generator took to start, and the generator ran them for the whole 40 minutes.' }
    : p.power === 'ups'
      ? { ok: false, text: 'The UPS carried the servers for 15 minutes, then its batteries ran out and everything shut down. A UPS bridges short gaps; long cuts need a generator.' }
      : { ok: false, text: 'The servers lost power mid-write. The database was corrupted and took six hours to repair.' };

  const firewall: Line = p.diverse
    ? { ok: true, text: 'Only one firewall runs the flawed software. The other vendor\'s firewall kept traffic flowing while the first was patched.' }
    : { ok: false, text: 'Both firewalls run the same software, so both had to go offline until the patch came out. The site was cut off for two days.' };

  const cloud: Line = p.multi
    ? { ok: true, text: 'Multi-cloud: checkout also runs on a second provider, so traffic moved there in minutes. Customers noticed nothing.' }
    : { ok: false, text: 'Checkout ran in two regions, but both depend on the same provider\'s sign-in service. No one could pay for 20 hours. Only a multi-cloud setup, with a second provider, avoids a fault across one provider.' };

  const flood: Line[] = [];
  let hours = 0;
  if (p.site === 'none') {
    flood.push({ ok: false, text: 'With no second site, the shop was down for the two weeks head office was flooded.' });
    hours = 14 * 24;
  } else if (p.where === 'city') {
    flood.push({ ok: false, text: 'The second site is in the same city, and the same flood closed it. Recovery sites need geographic dispersion.' });
    hours = 14 * 24;
  } else if (p.site === 'cold') {
    flood.push({ ok: false, text: 'A cold site has space and power but no equipment. Buying, installing and restoring took three weeks.', hours: 21 * 24 });
    hours = 21 * 24;
  } else {
    const base = p.site === 'hot' ? 0.25 : 14;
    hours = base;
    flood.push(p.site === 'hot'
      ? { ok: true, text: 'The hot site has live copies of everything and took over in 15 minutes. It also costs far more than a 24-hour RTO needs.', hours: base }
      : { ok: true, text: 'The warm site had equipment ready. Restoring the latest backups onto it took 14 hours.', hours: base });
    const add = (ok: boolean, good: string, bad: string, delay: number) => {
      flood.push(ok ? { ok, text: good } : { ok, text: bad, hours: delay });
      if (!ok) hours += delay;
    };
    add(p.tests.includes('tabletop'), 'The tabletop exercise had already found that the call list was out of date, so the right people were reached at once.',
      'The call list still had the old IT manager\'s number. Reaching the right people took two hours.', 2);
    add(p.tests.includes('failover'), 'The Sunday failover test had already found the DNS records that still pointed at head office, and they were fixed.',
      'The first real failover found DNS records still pointing at head office. Fixing them took six more hours.', 6);
    add(p.second, 'The second trained admin ran the recovery from the written runbook.',
      'The only admin who knew the recovery steps was on a long-haul flight. Recovery waited nine hours.', 9);
    flood.push(p.tests.includes('parallel')
      ? { ok: true, text: 'Running both sites side by side had already shown the second site on last year\'s version of the order app, and it was updated.' }
      : { ok: false, text: 'The second site ran last year\'s version of the order app, so prices were wrong for a day until someone noticed.' });
  }
  const floodOk = flood.every(l => l.ok) && hours <= RTO_HOURS;

  return [
    { id: 'power', when: 'March', what: 'A 40-minute power cut in the middle of the working day.', ok: power.ok, lines: [power] },
    { id: 'firewall', when: 'June', what: 'A critical flaw in one vendor\'s firewall software. Its firewalls must go offline until a patch is out.', ok: firewall.ok, lines: [firewall] },
    { id: 'cloud', when: 'August', what: 'A faulty update breaks the cloud provider\'s sign-in service in every region for 20 hours. The shop\'s checkout runs there.', ok: cloud.ok, lines: [cloud] },
    { id: 'flood', when: 'October', what: `A flood closes head office for two weeks. The shop may be down for at most ${RTO_HOURS} hours (its RTO).`, ok: floodOk, lines: flood, hours },
  ];
}

export type DrMission = 'ups' | 'power' | 'diverse' | 'rto' | 'perfect';
export const DR_MISSIONS: { id: DrMission; text: string }[] = [
  { id: 'ups', text: 'Run on a UPS alone, and see how long it lasts' },
  { id: 'power', text: 'Ride out the power cut' },
  { id: 'diverse', text: 'Keep traffic flowing through the firewall flaw and the cloud outage' },
  { id: 'rto', text: `Bring the shop back within its ${RTO_HOURS}-hour RTO after the flood` },
  { id: 'perfect', text: `Get through the year with nothing going wrong, for $${DR_BUDGET}k or less` },
];

export function drMissions(p: DrPlan): DrMission[] {
  const ev = runDr(p);
  const e = (id: DrEvent['id']) => ev.find(x => x.id === id)!;
  const out: DrMission[] = [];
  if (p.power === 'ups') out.push('ups');
  if (e('power').ok) out.push('power');
  if (e('firewall').ok && e('cloud').ok) out.push('diverse');
  if ((e('flood').hours ?? Infinity) <= RTO_HOURS) out.push('rto');
  if (ev.every(x => x.ok) && drCost(p) <= DR_BUDGET) out.push('perfect');
  return out;
}
