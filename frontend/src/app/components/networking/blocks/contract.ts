/**
 * The contract lab's engine: choose which agreements to sign with a cloud payroll vendor and which clauses go in the
 * master agreement, then live through two years of events. Each event needs a particular document or clause. Pure,
 * for the spec.
 */

export type Doc = 'nda' | 'msa' | 'sow' | 'sla' | 'mou' | 'moa' | 'bpa';
export type Clause = 'audit' | 'evidence' | 'sub' | 'notice' | 'exit';

export const DOCS: { id: Doc; name: string; sub: string; fits: boolean }[] = [
  { id: 'nda', name: 'NDA', sub: 'Non-disclosure agreement', fits: true },
  { id: 'msa', name: 'MSA', sub: 'Master service agreement', fits: true },
  { id: 'sow', name: 'SOW', sub: 'Statement of work', fits: true },
  { id: 'sla', name: 'SLA', sub: 'Service-level agreement', fits: true },
  { id: 'mou', name: 'MOU', sub: 'Memorandum of understanding', fits: false },
  { id: 'moa', name: 'MOA', sub: 'Memorandum of agreement', fits: false },
  { id: 'bpa', name: 'BPA', sub: 'Business partners agreement', fits: false },
];

export const CLAUSES: { id: Clause; name: string }[] = [
  { id: 'audit', name: 'Right to audit' },
  { id: 'evidence', name: 'A new independent assessment every year' },
  { id: 'sub', name: 'Our approval before any sub-processor gets our data' },
  { id: 'notice', name: 'Breach notice within 72 hours' },
  { id: 'exit', name: 'Return and delete our data at exit, with a certificate' },
];

export interface Deal { docs: Doc[]; clauses: Clause[] }

export interface ContractEvent {
  id: string; when: string; what: string;
  /** What has to be in place, and what happens either way. */
  needs: (d: Deal) => boolean;
  good: string; bad: string;
}

const has = (d: Deal, x: Doc) => d.docs.includes(x);
/** Clauses only bind when they sit in a signed master service agreement. */
const clause = (d: Deal, c: Clause) => has(d, 'msa') && d.clauses.includes(c);

export const EVENTS: ContractEvent[] = [
  { id: 'scoping', when: 'Month 0', what: 'Before it quotes, the vendor wants a sample of employee records, and you want to read its SOC 2 report.',
    needs: d => has(d, 'nda'),
    good: 'The NDA binds both sides to keep what they share confidential, before any data changes hands.',
    bad: 'Employee bank details went to a vendor with no confidentiality agreement, and it would not share its SOC 2 report without one.' },
  { id: 'scope', when: 'Month 2', what: 'The vendor bills extra for migrating five years of payroll history, which you thought was included.',
    needs: d => has(d, 'sow'),
    good: 'The SOW lists the migration as a deliverable with a fixed price, so the bill is withdrawn.',
    bad: 'Nothing defines what the project includes, so you pay for the migration or argue about it for months.' },
  { id: 'outage', when: 'Month 5', what: 'Payroll is down for nine hours on payday.',
    needs: d => has(d, 'sla'),
    good: 'The SLA promised 99.9% uptime with service credits, so the vendor owes you a month\'s fee back and a root cause report.',
    bad: 'With no SLA, there is no uptime promise to break. You get an apology.' },
  { id: 'rumour', when: 'Month 9', what: 'A forum post claims the vendor was breached. You want to inspect its systems yourself.',
    needs: d => clause(d, 'audit'),
    good: 'The right-to-audit clause lets your team, or an auditor you choose, inspect the vendor\'s controls within 30 days.',
    bad: 'The vendor refuses access. You have no contractual right to audit it.' },
  { id: 'review', when: 'Month 12', what: 'Yearly vendor review: are its controls still working?',
    needs: d => clause(d, 'evidence'),
    good: 'The vendor sends this year\'s independent assessment and penetration test summary, so vendor monitoring has real evidence.',
    bad: 'The vendor sends a two-year-old report and says nothing has changed. You cannot check.' },
  { id: 'sub', when: 'Month 15', what: 'The vendor plans to move your data to a subcontractor in another country to save money.',
    needs: d => clause(d, 'sub'),
    good: 'It must ask first. You check the subcontractor, the country\'s privacy law and the data transfer, then decide.',
    bad: 'Your data moves to a company you never vetted, in a country with weaker privacy law, and you find out later.' },
  { id: 'breach', when: 'Month 19', what: 'The vendor finds attackers in its network on a Monday.',
    needs: d => clause(d, 'notice'),
    good: 'You hear by Wednesday, in time to warn employees and meet your own regulator\'s deadline.',
    bad: 'You hear five weeks later, from the news. Your own deadline to tell the regulator has long passed.' },
  { id: 'exit', when: 'Month 24', what: 'You move to a new payroll provider.',
    needs: d => clause(d, 'exit'),
    good: 'The vendor returns your data in a usable format, deletes its copies and sends a certificate of destruction.',
    bad: 'The vendor keeps copies of every employee\'s bank details, and nothing obliges it to delete them.' },
];

export interface ContractRun { results: { event: ContractEvent; ok: boolean }[]; wrong: Doc[]; looseClauses: boolean; mouOnly: boolean }

export function runContract(d: Deal): ContractRun {
  const wrong = d.docs.filter(x => !DOCS.find(y => y.id === x)!.fits);
  return {
    results: EVENTS.map(event => ({ event, ok: event.needs(d) })),
    wrong,
    /** Clauses ticked with no master agreement to hold them. */
    looseClauses: d.clauses.length > 0 && !has(d, 'msa'),
    mouOnly: d.clauses.length > 0 && !has(d, 'msa') && (has(d, 'mou') || has(d, 'moa')),
  };
}

/** Why a document that does not fit was the wrong choice. */
export const WRONG_DOC: Record<'mou' | 'moa' | 'bpa', string> = {
  mou: 'An MOU states an intention to work together. It is not legally binding, so nothing in it can be enforced.',
  moa: 'An MOA records how two organizations, often public bodies, will cooperate on something they already agreed. It is not a contract for buying a service.',
  bpa: 'A BPA sets up a partnership: shared investment, profits and decisions. A payroll vendor is a supplier, not a partner.',
};

export type ContractMission = 'mou' | 'audit' | 'breach' | 'exit' | 'all' | 'fit' | 'perfect';
export const CONTRACT_MISSIONS: { id: ContractMission; text: string }[] = [
  { id: 'mou', text: 'Put the clauses in an MOU, with no MSA, and see whether the vendor follows them' },
  { id: 'audit', text: 'Get into the vendor\'s systems after the breach rumour in month 9' },
  { id: 'breach', text: 'Hear about the vendor\'s breach in time to meet your own deadline' },
  { id: 'exit', text: 'Leave in month 24 with your data returned and deleted' },
  { id: 'all', text: 'Come through all eight events' },
  { id: 'fit', text: 'Sign only documents that fit buying a service' },
  { id: 'perfect', text: 'Both at once: all eight events, and only documents that fit' },
];

export function contractMissions(d: Deal): ContractMission[] {
  const run = runContract(d);
  const ok = (id: string) => run.results.find(r => r.event.id === id)!.ok;
  const all = run.results.every(r => r.ok);
  const fit = d.docs.length > 0 && run.wrong.length === 0;
  const out: ContractMission[] = [];
  if (run.mouOnly) out.push('mou');
  if (ok('rumour')) out.push('audit');
  if (ok('breach')) out.push('breach');
  if (ok('exit')) out.push('exit');
  if (all) out.push('all');
  if (fit) out.push('fit');
  if (all && fit) out.push('perfect');
  return out;
}
