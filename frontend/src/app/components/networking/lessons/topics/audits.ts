import { MatchQuestion } from '../../../../models/exam.model';
import { LessonBody } from '../../networking.model';
import { exam, h, lab, mcq, p, pbq, recap, trap, words } from '../dsl';

const KINDS: MatchQuestion = {
  id: 'topic-audits-kinds', domain: 5, objective: '5.5', kind: 'match',
  scenario: 'A bank plans next year\'s audits, assessments and penetration tests.',
  stem: 'Choose what each planned activity is.',
  choices: ['Known environment', 'Partially known environment', 'Unknown environment', 'Physical penetration test', 'Offensive (red team)', 'Defensive (blue team)', 'Integrated (purple team)', 'Self-assessment', 'Internal audit', 'Regulatory examination', 'Independent third-party audit', 'Attestation'],
  prompts: [
    { label: 'Testers get network diagrams, source code and an admin account before they start.', answer: 'Known environment',
      why: 'Full knowledge up front is a known environment (white box) test: thorough and fast, but not how a real outsider starts.' },
    { label: 'Testers get only the bank\'s name, as a real outside attacker would.', answer: 'Unknown environment',
      why: 'No inside knowledge at all is an unknown environment (black box) test. It shows what an outsider can find, but takes longer.' },
    { label: 'Testers get the domain and the address range, but no accounts or diagrams.', answer: 'Partially known environment',
      why: 'Some information but not all is a partially known environment (gray box) test, the most common kind.' },
    { label: 'A tester tries to reach the server room by following staff through a badge door.', answer: 'Physical penetration test',
      why: 'Testing doors, badges, guards and tailgating is a physical penetration test. It needs its own written permission.' },
    { label: 'The security operations team detects and responds to the testers\' attacks without being told when they will come.', answer: 'Defensive (blue team)',
      why: 'The defenders are the blue team. The exercise tests their monitoring and response, not just the systems.' },
    { label: 'Attackers and defenders work side by side, sharing each attack so that detections can be tuned on the spot.', answer: 'Integrated (purple team)',
      why: 'Red and blue working together is an integrated, purple team exercise. Every attack becomes a lesson for the defenders straight away.' },
    { label: 'The bank\'s own audit staff, who report to the board\'s audit committee, check that branches follow the security policy.', answer: 'Internal audit',
      why: 'An internal audit is done by the organization\'s own auditors, independent of the teams they check and reporting to the audit committee.' },
    { label: 'Each department fills in a checklist rating its own controls against the security standard.', answer: 'Self-assessment',
      why: 'Teams grading themselves is a self-assessment: cheap and quick, but the least independent kind.' },
    { label: 'The national banking regulator sends examiners to check the bank\'s controls under banking law.', answer: 'Regulatory examination',
      why: 'A government regulator checking compliance with the law is a regulatory examination. The regulator sets its scope and timing, the bank cannot decline it, and findings can lead to fines or enforcement orders. An audit the bank pays for is scoped by the bank.' },
    { label: 'An outside audit firm with no ties to the bank tests its controls and issues a report customers can rely on.', answer: 'Independent third-party audit',
      why: 'An external auditor with no stake in the result gives an independent third-party audit, the most trusted kind of evidence.' },
    { label: 'The chief executive signs a formal statement that the controls in the report are in place and working.', answer: 'Attestation',
      why: 'A signed statement that something is true is an attestation. Whoever signs it is accountable if it is false.' },
  ],
  takeaway: 'Audits differ by who does them: the team itself (self-assessment), the organization\'s own auditors (internal), a regulator (examination) or an outside firm (independent). Penetration tests differ by what the testers are told: everything, some or nothing.',
};

export const AUDITS: LessonBody = {
  goals: [
    'Tell internal audits, self-assessments, regulatory examinations, independent audits and attestation apart',
    'Choose known, partially known or unknown environment testing, and red, blue or purple teams',
    'Run passive reconnaissance before active, and stay inside the scope and window in the rules of engagement',
  ],
  blocks: [
    recap('From topic 17: a vulnerability scan lists known weaknesses. From topic 22: **rules of engagement** set what a tester may and may not do. This topic is about who checks the controls, and how a penetration test starts.'),
    words(
      ['Internal audit', 'An audit by the organization\'s own auditors, who report to the audit committee'],
      ['External audit', 'An audit by an outside, independent firm'],
      ['Regulatory examination', 'A regulator checking compliance with a law'],
      ['Self-assessment', 'A team checking its own controls'],
      ['Attestation', 'A formal, signed statement that something is true'],
      ['Penetration test', 'An authorized, simulated attack to find and exploit weaknesses'],
      ['Known environment', 'The testers are given full information: diagrams, code, accounts'],
      ['Partially known environment', 'The testers are given some information, such as the address range'],
      ['Unknown environment', 'The testers are given nothing beyond the target\'s name'],
      ['Passive reconnaissance', 'Gathering information without contacting the target: Domain Name System (DNS), WHOIS, job posts'],
      ['Active reconnaissance', 'Gathering information by contacting the target: ping sweeps, port scans'],
      ['Rules of engagement', 'The signed limits of a test: scope, times, and what is not allowed'],
    ),

    h('Plan the year\'s checks', { objective: '5.5', keep: 'Self-assessment: the team checks itself. Internal audit: the organization\'s own auditors, reporting to the audit committee. Regulatory examination: required by law. Independent third-party audit: the most trusted. Pen tests: known, partially known or unknown environment; red attacks, blue defends, purple does both together.' }),
    pbq('A bank\'s assurance plan', KINDS),
    exam('Penetration tests can be **offensive** (red team attacks), **defensive** (blue team detects and responds), **integrated** (purple team) or **physical** (doors, badges and guards).'),

    h('Reconnaissance on the first night', { objective: '5.5', keep: 'Passive reconnaissance (DNS, certificate transparency, WHOIS, job posts, social media) never touches the target, so do it first. Active reconnaissance (zone transfers, ping sweeps, port scans, banner grabs) contacts the target, so it must stay inside the scope and window the rules of engagement set.' }),
    p('You start at 14:00 and see the hosts, the log and every rule you break.'),
    lab('recon'),
    trap('A subdomain of the client is not automatically in scope. If the server belongs to a hosting company, testing it needs that company\'s permission too.'),
  ],
  check: [
    mcq('Testers are given the company\'s IP range and domain name, but no accounts or network diagrams. What kind of test is this?',
      'A partially known environment test', ['A known environment test', 'An unknown environment test run from outside', 'A self-assessment by the company'],
      'Some information but not all is a partially known environment. Known would include diagrams and accounts; unknown would give nothing beyond the name.'),
    mcq('Which of these is passive reconnaissance?',
      'Searching certificate transparency logs for the company\'s subdomains', ['Running a ping sweep of the company\'s address range', 'Grabbing the banner of the company\'s mail server', 'Requesting a zone transfer from the company\'s name server'],
      'Certificate transparency logs are public, so searching them sends nothing to the target. The other three all contact the company\'s own systems.'),
    mcq('A penetration tester scans a server outside the address range in the rules of engagement. What has happened?',
      'The tester went out of scope, which may be illegal', ['Nothing, since any server with the client\'s domain name is fair game', 'The test became an unknown environment test', 'The tester carried out passive reconnaissance'],
      'The rules of engagement set the scope. Testing anything outside it is unauthorized, and if someone else owns the server, it may be a crime.'),
  ],
};
