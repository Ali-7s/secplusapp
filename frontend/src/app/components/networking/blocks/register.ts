/**
 * The risk register lab's engine: place six risks on a 5 x 5 heat map from their descriptions, choose a response
 * for each, and submit the register to a board with a conservative risk appetite. Pure, for the spec.
 */

export type Response = 'accept' | 'exception' | 'exemption' | 'mitigate' | 'transfer' | 'avoid';

export const LIKELIHOOD = ['Rare: less than once in 10 years', 'Unlikely: once in 3 to 10 years', 'Possible: once in 1 to 3 years', 'Likely: several times a year', 'Almost certain: monthly or more'];
export const IMPACT = ['Minimal: under $10k', 'Minor: $10k to $100k', 'Moderate: $100k to $500k', 'Major: $500k to $1M', 'Severe: over $1M'];
/** The board accepts a risk only if likelihood x impact is this or less. */
export const APPETITE = 6;

export const RESPONSES: { id: Response; name: string }[] = [
  { id: 'accept', name: 'Accept' },
  { id: 'exception', name: 'Accept with an exception' },
  { id: 'exemption', name: 'Accept with an exemption' },
  { id: 'mitigate', name: 'Mitigate' },
  { id: 'transfer', name: 'Transfer' },
  { id: 'avoid', name: 'Avoid' },
];

export interface Risk {
  id: string;
  name: string;
  icon: string;
  lines: string[];
  likelihood: number;
  impact: number;
  best: Response;
  results: Record<Response, string>;
}

const OVER = (score: number) => `It scores ${score}, above the board's appetite of ${APPETITE}, so the board will not accept it as it is.`;

export const RISKS: Risk[] = [
  {
    id: 'ransom', name: 'Ransomware on the file servers', icon: 'lock',
    lines: ['Firms like yours are hit about once every two years.', 'Two weeks without files would cost about $1.5M.'],
    likelihood: 3, impact: 5, best: 'mitigate',
    results: {
      mitigate: 'Immutable backups and EDR cut both the chance and the damage. The residual risk scores 4, inside the appetite.',
      transfer: 'Insurance paid part of the cost, but the business still lost two weeks of files and customers. Insurance moves money, not downtime: this risk needs controls.',
      accept: OVER(15),
      avoid: 'Avoiding it means not using file servers at all. The business cannot work without them.',
      exception: 'An exception covers a short, signed gap in policy. It is not a way to leave the biggest risk on the register without controls.',
      exemption: 'An exemption excuses a system from a rule for good. Nothing here needs excusing; the risk needs controls.',
    },
  },
  {
    id: 'laptop', name: 'Lost or stolen laptops', icon: 'laptop',
    lines: ['Staff lose about four laptops a year.', 'Each costs $1,500 to replace, and every disk is encrypted.'],
    likelihood: 4, impact: 1, best: 'accept',
    results: {
      accept: 'Four encrypted laptops a year cost $6,000 and expose no data. It is inside the appetite, so accepting it is right, with a yearly review.',
      mitigate: 'Tracking tags and lockers would cost $20,000 a year to save $6,000 of laptops. A control should not cost more than the loss.',
      transfer: 'The insurance premium is more than the $6,000 a year the laptops cost.',
      avoid: 'No laptops means no remote work. Stopping the activity costs far more than this small risk.',
      exception: 'No policy is broken and the score is inside the appetite, so there is nothing to make an exception for.',
      exemption: 'No policy is broken and the score is inside the appetite, so there is nothing to exempt.',
    },
  },
  {
    id: 'ftp', name: 'The old FTP server for one partner', icon: 'dns',
    lines: ['It is attacked daily; servers like it are broken into several times a year.', 'The contracts on it are worth about $300k to a competitor.', 'The partner could use the secure portal you already run.'],
    likelihood: 4, impact: 3, best: 'avoid',
    results: {
      avoid: 'The partner moved to the secure portal, and the FTP server was switched off. The risk is gone.',
      mitigate: 'Hardening it cost $30,000, and it still sends files in clear text. With a safer way already in place, stopping the activity was better.',
      transfer: 'Insurance pays after the break-in. It does not stop the contracts leaking, and the server is not even needed.',
      accept: OVER(12),
      exception: 'An exception bridges a gap until a fix arrives. Here the fix, the portal, is ready today.',
      exemption: 'An exemption would keep an unneeded clear-text service running for good.',
    },
  },
  {
    id: 'fines', name: 'Regulator fines after a customer data breach', icon: 'gavel',
    lines: ['With today\'s controls, a breach is expected about once in five years.', 'Fines and legal costs could reach $2M.', 'Every reasonable control is already in place.'],
    likelihood: 2, impact: 5, best: 'transfer',
    results: {
      transfer: 'Cyber insurance now covers fines and legal costs up to $2M. The controls stay; the bill, if it comes, is the insurer\'s.',
      mitigate: 'The controls already cover what can be done. Another layer would cost $300,000 a year and barely change the odds. The cost that remains is what insurance is for.',
      accept: OVER(10),
      avoid: 'Avoiding it means holding no customer data, which means no business.',
      exception: 'No policy is being broken. The question is who pays if it happens, and that is answered by transferring the cost.',
      exemption: 'No policy is being broken. The question is who pays if it happens, and that is answered by transferring the cost.',
    },
  },
  {
    id: 'hr', name: 'The unsupported HR system', icon: 'badge',
    lines: ['Its vendor stopped patches in March; with exploits published, an attack is expected about once in two years.', 'Staff records and payroll: about $400k.', 'Its replacement goes live in six months.'],
    likelihood: 3, impact: 3, best: 'exception',
    results: {
      exception: 'A signed exception lets it run until the replacement goes live, with compensating controls: an isolated segment, MFA and extra monitoring. It expires on the go-live date.',
      exemption: 'An exemption is open-ended. This system goes away in six months, so it needs a time-limited exception with an end date.',
      accept: `It breaks the patch policy and scores 9, above the appetite of ${APPETITE}. Running it needs a signed exception, not a quiet acceptance.`,
      mitigate: 'There are no patches to apply. The compensating controls go in, but unsupported software still breaks the patch policy until the replacement arrives.',
      transfer: 'No insurer will cover a system known to be unpatched.',
      avoid: 'Switching it off before the replacement is ready stops payroll.',
    },
  },
  {
    id: 'microscope', name: 'The lab microscope\'s control PC', icon: 'biotech',
    lines: ['It is air-gapped; nothing has reached it in ten years.', 'If it failed, a $40k experiment would be redone.', 'Its maker will only ever support it on an old operating system.'],
    likelihood: 1, impact: 2, best: 'exemption',
    results: {
      exemption: 'A signed exemption excuses this one air-gapped PC from the patch policy for as long as the microscope is used, reviewed every year. The air gap is the compensating control.',
      exception: 'An exception has an end date, but the maker will never support anything newer. This needs a lasting exemption.',
      accept: 'It scores 2, inside the appetite, but it still breaks the patch policy. Without an exemption, the next audit flags it as non-compliant.',
      mitigate: 'It is already air-gapped. More controls would cost more than the experiment they protect.',
      transfer: 'Insuring a $40k experiment costs more than the risk is worth.',
      avoid: 'Getting rid of the PC means getting rid of the microscope.',
    },
  },
];

export interface Entry { l: number | null; i: number | null; r: Response | null }
export type Register = Record<string, Entry>;

export const score = (r: Risk) => r.likelihood * r.impact;
export const placedRight = (risk: Risk, e: Entry) => e.l === risk.likelihood && e.i === risk.impact;

export interface Review { risk: Risk; placed: boolean; placedText: string; ok: boolean; text: string }

export function reviewRegister(reg: Register): Review[] | null {
  if (RISKS.some(r => !reg[r.id]?.l || !reg[r.id]?.i || !reg[r.id]?.r)) return null;
  return RISKS.map(risk => {
    const e = reg[risk.id];
    const placed = placedRight(risk, e);
    const placedText = placed
      ? `Placed right: likelihood ${risk.likelihood} x impact ${risk.impact} = ${score(risk)}.`
      : `Misplaced at ${e.l} x ${e.i}. The scales give likelihood ${risk.likelihood} x impact ${risk.impact} = ${score(risk)}.`;
    return { risk, placed, placedText, ok: e.r === risk.best, text: risk.results[e.r!] };
  });
}

export type RegisterMission = 'insure' | 'map' | 'avoid' | 'pairs' | 'perfect';
export const REGISTER_MISSIONS: { id: RegisterMission; text: string }[] = [
  { id: 'insure', text: 'Insure the ransomware risk instead of reducing it, and see what insurance does not cover' },
  { id: 'map', text: 'Place all six risks in the right cells of the heat map' },
  { id: 'avoid', text: 'Make one risk disappear entirely' },
  { id: 'pairs', text: 'Tell an exception from an exemption' },
  { id: 'perfect', text: 'Get the whole register signed by the board first time' },
];

export function registerMissions(reg: Register): RegisterMission[] {
  const rv = reviewRegister(reg);
  if (!rv) return [];
  const out: RegisterMission[] = [];
  if (reg['ransom'].r === 'transfer') out.push('insure');
  if (rv.every(x => x.placed)) out.push('map');
  if (reg['ftp'].r === 'avoid') out.push('avoid');
  if (reg['hr'].r === 'exception' && reg['microscope'].r === 'exemption') out.push('pairs');
  if (rv.every(x => x.placed && x.ok)) out.push('perfect');
  return out;
}
