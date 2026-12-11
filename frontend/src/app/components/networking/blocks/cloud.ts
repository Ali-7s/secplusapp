/**
 * The architecture lab's engine: place six workloads on-premises, on IaaS, PaaS, serverless or SaaS, choose
 * whether the cloud setup is defined as code, then run a year with a sale day, an internet outage and a cloud
 * region outage. Pure, for the spec.
 */

export type Model = 'onprem' | 'iaas' | 'paas' | 'serverless' | 'saas';
export type Fit = 'good' | 'meh' | 'fail';

export const MODELS: { id: Model; name: string; you: string; provider: string }[] = [
  { id: 'onprem', name: 'On-premises', you: 'building, power, hardware, virtualization, operating system, runtime, application, data, access', provider: 'nothing' },
  { id: 'iaas', name: 'IaaS (cloud VMs)', you: 'operating system, runtime, application, data, access', provider: 'building, power, hardware, virtualization' },
  { id: 'paas', name: 'PaaS (managed platform)', you: 'application code, data, access', provider: 'everything below: hardware to operating system and runtime' },
  { id: 'serverless', name: 'Serverless functions', you: 'function code, data, access', provider: 'everything else, including scaling' },
  { id: 'saas', name: 'SaaS', you: 'data, user access, settings', provider: 'the whole application and everything under it' },
];

export interface Workload {
  id: string;
  name: string;
  icon: string;
  detail: string;
  fits: Record<Model, { fit: Fit; text: string }>;
}

const NO_SAAS_CODE = 'SaaS is someone else\'s finished application. There is nowhere to run your own code.';

export const WORKLOADS: Workload[] = [
  {
    id: 'shop', name: 'Online shop front end', icon: 'storefront',
    detail: 'Your own code. Traffic jumps twenty times on sale days, then drops back.',
    fits: {
      onprem: { fit: 'fail', text: 'On sale day the fixed servers were overwhelmed and the shop went down for three hours. You cannot add hardware in an afternoon.' },
      iaas: { fit: 'meh', text: 'It coped once you wrote scaling rules, but new VMs took minutes to start in the first rush, and you still patch every VM\'s operating system.' },
      paas: { fit: 'good', text: 'The platform added capacity as traffic rose and removed it after. You looked after the code, not the servers.' },
      serverless: { fit: 'good', text: 'The functions scaled with every request on sale day, and you paid only for what ran.' },
      saas: { fit: 'fail', text: NO_SAAS_CODE },
    },
  },
  {
    id: 'resize', name: 'Photo resizing job', icon: 'photo_size_select_large',
    detail: 'Runs for two seconds each time a customer uploads a photo. Idle most of the day.',
    fits: {
      onprem: { fit: 'meh', text: 'It works, but you bought, power and patch a server that is idle 23 hours a day.' },
      iaas: { fit: 'meh', text: 'It works, but you pay for a VM all day and patch it, for a job that runs a few minutes in total.' },
      paas: { fit: 'meh', text: 'It works, but you pay for an always-on app that sits idle most of the day.' },
      serverless: { fit: 'good', text: 'Each upload triggered the function, and you paid for seconds of compute. No servers to patch, nothing idle.' },
      saas: { fit: 'fail', text: NO_SAAS_CODE },
    },
  },
  {
    id: 'plc', name: 'Factory line control (SCADA)', icon: 'precision_manufacturing',
    detail: 'Must answer the machines within 10 ms, and keep running if the internet link drops.',
    fits: {
      onprem: { fit: 'good', text: 'On the factory network it answered in under 1 ms, and kept running through the internet outage. Isolate it, since its controllers cannot be patched often.' },
      iaas: { fit: 'fail', text: 'Each round trip to the cloud took 30 ms, too slow for the machines, and the internet outage stopped the line for three hours.' },
      paas: { fit: 'fail', text: 'Each round trip to the cloud took 30 ms, too slow for the machines, and the internet outage stopped the line for three hours.' },
      serverless: { fit: 'fail', text: 'Functions start on demand and answer in tens of milliseconds at best, and the internet outage stopped the line for three hours.' },
      saas: { fit: 'fail', text: 'No service runs your factory\'s machines, and the internet outage would stop the line anyway.' },
    },
  },
  {
    id: 'legacy', name: 'Old accounting application', icon: 'history',
    detail: 'Needs a full Windows Server 2012 install. The vendor has gone, so it cannot be rebuilt.',
    fits: {
      onprem: { fit: 'good', text: 'It runs as a VM on your own virtualization hosts. Windows Server 2012 gets no more patches, so keep it on an isolated segment.' },
      iaas: { fit: 'good', text: 'Moved as it is onto a cloud VM. Windows Server 2012 gets no more patches, so keep it off the internet behind tight rules.' },
      paas: { fit: 'fail', text: 'It needs a whole Windows Server 2012 install, which a platform service does not give you, and it cannot be repackaged without the vendor\'s source code.' },
      serverless: { fit: 'fail', text: 'It is a whole program on a whole operating system, not small functions. It cannot run serverless without being rewritten.' },
      saas: { fit: 'fail', text: 'The vendor has gone, so nobody offers it as a service.' },
    },
  },
  {
    id: 'mail', name: 'Email and calendars', icon: 'mail',
    detail: 'For 200 staff. Nothing about it is special to your company.',
    fits: {
      onprem: { fit: 'meh', text: 'It works, but your team now patches, backs up and protects a mail server that a provider would run for you.' },
      iaas: { fit: 'meh', text: 'It works, but you still patch and secure the mail server yourselves, just on rented hardware.' },
      paas: { fit: 'meh', text: 'It works, but you build and run a mail system yourselves for no gain.' },
      serverless: { fit: 'fail', text: 'A mail server runs all the time and holds connections open. Functions run for seconds.' },
      saas: { fit: 'good', text: 'Running in days, patched by the provider. You still own the accounts, MFA and sharing settings.' },
    },
  },
  {
    id: 'api', name: 'Mobile app back end', icon: 'hub',
    detail: 'Split into small services (sign-in, basket, payments) that three teams each update several times a day.',
    fits: {
      onprem: { fit: 'meh', text: 'It works, but every team waits for the server team before each release, and you run all the hardware.' },
      iaas: { fit: 'meh', text: 'It works, but each service needs its own VMs to patch and deploy, which slows every release.' },
      paas: { fit: 'good', text: 'Each microservice runs on its own in containers on the platform, so each team deploys its own part without touching the others.' },
      serverless: { fit: 'good', text: 'Each service is a set of functions that its team deploys on its own, and scales by itself.' },
      saas: { fit: 'fail', text: NO_SAAS_CODE },
    },
  },
];

export interface CloudPlan { place: Record<string, Model | null>; iac: boolean }

export interface CloudYear {
  rows: { workload: Workload; model: Model; fit: Fit; text: string }[];
  /** Workloads you run in the cloud yourself, which the region outage takes down. */
  inCloud: Workload[];
  outage: string;
}

const own = (m: Model) => m === 'iaas' || m === 'paas' || m === 'serverless';

export function runCloud(plan: CloudPlan): CloudYear | null {
  if (WORKLOADS.some(w => !plan.place[w.id])) return null;
  const rows = WORKLOADS.map(w => ({ workload: w, model: plan.place[w.id]!, ...w.fits[plan.place[w.id]!] }));
  const inCloud = WORKLOADS.filter(w => own(plan.place[w.id]!));
  const outage = !inCloud.length
    ? 'A cloud region went down for a day. You run nothing in it yourself; SaaS providers handle their own outages.'
    : plan.iac
      ? `A cloud region went down for a day. Your setup is defined as code, so the same templates rebuilt ${inCloud.length} workload(s) in another region in 30 minutes, identical to before.`
      : `A cloud region went down for a day. With the setup built by hand, rebuilding ${inCloud.length} workload(s) in another region took two days of clicking through settings from memory, with mistakes.`;
  return { rows, inCloud, outage };
}

export type CloudMission = 'peak' | 'line' | 'legacy' | 'iac' | 'perfect';
export const CLOUD_MISSIONS: { id: CloudMission; text: string }[] = [
  { id: 'peak', text: 'Keep the shop up on sale day' },
  { id: 'line', text: 'Keep the factory line running when the internet link drops' },
  { id: 'legacy', text: 'Find a working home for the old accounting application' },
  { id: 'iac', text: 'Rebuild after the cloud region outage within an hour' },
  { id: 'perfect', text: 'Put every workload where it fits best, with the cloud setup defined as code' },
];

export function cloudMissions(plan: CloudPlan): CloudMission[] {
  const y = runCloud(plan);
  if (!y) return [];
  const fit = (id: string) => y.rows.find(r => r.workload.id === id)!.fit;
  const out: CloudMission[] = [];
  if (fit('shop') !== 'fail') out.push('peak');
  if (fit('plc') === 'good') out.push('line');
  if (fit('legacy') === 'good') out.push('legacy');
  if (plan.iac && y.inCloud.length) out.push('iac');
  if (y.rows.every(r => r.fit === 'good') && plan.iac) out.push('perfect');
  return out;
}
