import { LessonBody } from '../../networking.model';
import { decide, exam, h, mcq, p, recap, table, trap, words } from '../dsl';
import { handsOn, wordsFrom } from '../hands-on';

export const THIRD_PARTY_RISK: LessonBody = {
  goals: [
    'Assess a vendor: penetration tests, right-to-audit clauses, audit evidence, independent assessments and supply chain analysis',
    'Select vendors with due diligence and watch for conflicts of interest',
    'Tell the agreement types apart: service-level agreement (SLA), memorandum of agreement (MOA), memorandum of understanding (MOU), master service agreement (MSA), statement of work (SOW), non-disclosure agreement (NDA) and business partners agreement (BPA)',
    'Keep watching vendors with monitoring and questionnaires, and set rules of engagement',
  ],
  blocks: [
    recap('The 5.2 module covered **risk** and **transferring** it. Every vendor, cloud provider and partner with access to your data or systems brings its own risk: attackers often break into the weakest supplier to reach the real target (a supply chain attack). This module is how organizations check and control that.'),
    words(
      ['Third party', 'An outside organization the company works with: a vendor, supplier, service provider or partner'],
      ['Vendor assessment', 'Checking a vendor\'s security before and during the relationship'],
      ['Due diligence', 'Researching a vendor carefully before signing, so the risks are known'],
      ['Right-to-audit clause', 'A contract term letting you audit the vendor\'s security yourself'],
      ['Supply chain', 'Everyone involved in making and delivering a product, from parts makers to shippers'],
      ['Conflict of interest', 'When someone choosing a vendor gains personally from the choice'],
      ['Rules of engagement', 'The agreed limits of a test: what may be tested, when, how, and who to call'],
      ...wordsFrom('vendors', 'SOC 2', 'Sub-processor', 'NDA', 'MSA', 'SOW', 'SLA', 'MOU', 'BPA'),
    ),

    h('A vendor from first call to last day', { objective: '5.3', keep: 'Research and questionnaire before choosing, evidence and supply chain checks before signing, the right contracts (MSA, SOW, SLA, NDA, right to audit) at signing, monitoring during, and data returned or destroyed at the end.' }),
    p('Fernco is moving payroll to an outside provider, Ledgerline. Every step below happens before Ledgerline sees a single salary.'),
    {
      type: 'sequence', title: 'Fernco takes on a payroll provider',
      steps: [
        { from: 'Fernco', to: 'Ledgerline', label: 'Due diligence and a questionnaire',
          note: '**Due diligence**: finances, past breaches, references from other customers. The **questionnaire** asks how they encrypt data, how fast they patch and who can see salaries. Answers are claims, not proof.' },
        { from: 'Ledgerline', to: 'Fernco', label: 'Evidence: audit reports and a pen test',
          note: '**Independent assessment** (an outside auditor\'s report against a security standard), **evidence of internal audits** with the fixes made, and a summary of last year\'s **penetration test**.' },
        { from: 'Fernco', to: 'Ledgerline\'s suppliers', label: 'Supply chain analysis',
          note: 'Ledgerline hosts on a cloud provider and sends printing to a subcontractor. **Supply chain analysis** checks those links too, because an attacker can come in through the weakest one.' },
        { from: 'Fernco', to: 'Ledgerline', label: 'Sign MSA, SOW, SLA and NDA',
          note: 'The **MSA** sets the general terms, the **SOW** the migration project, the **SLA** 99.9% uptime and a 4-hour response, the **NDA** confidentiality, and the MSA includes a **right-to-audit clause**.' },
        { from: 'Fernco', to: 'Ledgerline', label: 'Monitor every year',
          note: '**Vendor monitoring**: a fresh questionnaire and audit report each year, SLA performance each month, and news of breaches. A change of ownership or a breach starts a new assessment.' },
        { from: 'Ledgerline', to: 'Fernco', label: 'At the end: return and destroy data',
          note: 'When the contract ends, accounts are removed and Ledgerline returns the data and proves it destroyed its copies, as the contract requires.' },
      ],
    },
    exam('A vendor\'s **questionnaire** answers are its own claims. When a question asks for the **most reliable** evidence, pick the **independent** assessment by an outside auditor.'),

    h('Assessing vendors', { objective: '5.3', keep: 'Check vendors with penetration tests, a right-to-audit clause, evidence of their internal audits, independent assessments and supply chain analysis. Trust evidence, not promises.' }),
    p('A **vendor assessment** checks a supplier\'s security before you sign, and again while you use them:'),
    table(
      ['Method', 'What it gives you'],
      [
        ['**Penetration testing**', 'Proof of how the vendor\'s systems stand up to a real attack, run by them or, with permission, by you'],
        ['**Right-to-audit clause**', 'The contractual right to inspect the vendor\'s security yourself, during the contract'],
        ['**Evidence of internal audits**', 'The vendor\'s own audit reports and the fixes they made'],
        ['**Independent assessments**', 'Reports by an outside auditor, such as a certification against a security standard. The usual ones are **System and Organization Controls (SOC) reports**: SOC 1 covers financial reporting controls, SOC 2 security controls (Type I: designed right on one day; Type II: tested and working over months), and SOC 3 is a short public summary of a SOC 2'],
        ['**Supply chain analysis**', 'Checking the vendor\'s own suppliers and where its hardware and software come from, looking for weak or untrusted links. The contract should make the vendor get approval before handing work to a **subcontractor**, and **flow down** the same security and audit terms to it'],
      ],
    ),
    table(
      ['Evidence', 'Who produced it', 'How much to trust it'],
      [
        ['Questionnaire answers', 'The vendor', 'Least: claims with nothing behind them'],
        ['Internal audit report', 'The vendor\'s own auditors', 'Some: real findings, but not independent'],
        ['Penetration test summary', 'Testers the vendor hired', 'Good, if recent and the scope covers what you will use'],
        ['Independent assessment or certification', 'An outside auditor', 'Most: someone with nothing to gain checked the controls'],
        ['Your own audit (right to audit)', 'You', 'Most, but costly, so kept for critical vendors'],
      ],
    ),
    exam('If the question asks how to make sure the company **can inspect** a vendor\'s controls later, the answer is a **right-to-audit clause** in the contract. It must be agreed before signing.'),
    ...handsOn('vendors', 'Read the bid'),

    h('Selecting vendors', { objective: '5.3', keep: 'Due diligence researches a vendor before signing: finances, security record, breaches, certifications and references. Anyone choosing a vendor must declare any conflict of interest.' }),
    p('**Due diligence** is the research done before choosing a vendor: is it financially stable, what is its security record, has it been breached, what certifications does it hold, and what do other customers say? Skipping it means the risks are only discovered after the contract is signed.'),
    p('A **conflict of interest** arises when the person choosing a vendor benefits personally. It takes two common forms: **personal relationships**, such as a manager whose relative or close friend runs the vendor, and **financial interests**, such as shares in a bidder or gifts from it. Selection processes require people to declare conflicts and step back from the decision.'),

    h('Agreement types', { objective: '5.3', keep: 'SLA: measurable service levels. MSA: the general terms for all future work. SOW or work order: one specific job. MOU: an informal intent. MOA: a more formal agreement of duties. NDA: keep information secret. BPA: how partners share a business.' }),
    table(
      ['Agreement', 'What it does'],
      [
        ['**SLA (service-level agreement)**', 'Sets what a provider must deliver to a customer: measurable service levels, such as 99.9% uptime or a four-hour response time, often the security and confidentiality it must keep, and penalties if they are missed'],
        ['**MSA (master service agreement)**', 'The general terms for an ongoing relationship, so each new job does not need a whole new contract'],
        ['**SOW (statement of work) or work order (WO)**', 'Describes one specific job under the MSA: tasks, deliverables, timeline and price'],
        ['**MOU (memorandum of understanding)**', 'A statement of shared intent between parties, usually not legally binding'],
        ['**MOA (memorandum of agreement)**', 'More formal than an MOU: it sets out each party\'s duties, and may be binding'],
        ['**NDA (non-disclosure agreement)**', 'Requires the parties to keep shared information confidential'],
        ['**BPA (business partners agreement)**', 'Sets how partners share a business: who owns what, how profits and losses are split, who makes decisions. A vendor selling a service to you is not a partner, so its terms go in an SLA'],
      ],
    ),
    p('An SLA is only useful if its numbers are measurable. **99.9% uptime** allows about 43 minutes of downtime in a 30-day month; **99.99%** allows about 4. Missing the target usually earns **service credits** (money off the bill), which is why an SLA transfers some, but never all, of the cost of an outage.'),
    trap('**MSA** is the umbrella; each **SOW** is one job under it. And an **MOU** is the weakest of the agreements: it shows intent, but usually cannot be enforced in court.'),
    ...handsOn('vendors', 'Write the contract'),

    h('Monitoring and testing vendors', { objective: '5.3', keep: 'Keep monitoring vendors after signing: security questionnaires, reviews of their reports, and news of breaches. Any test of a vendor\'s systems needs written rules of engagement first.' }),
    p('A vendor that was secure when the contract was signed may not be a year later. **Vendor monitoring** continues through the relationship: reviewing their audit reports each year, tracking their SLA performance, and watching for news of breaches. **Questionnaires** ask vendors standard questions about their controls, such as how they encrypt data and how fast they patch, and are often sent before signing and repeated every year.'),
    p('**Rules of engagement** set the limits before anyone tests a vendor\'s or partner\'s systems: what is in scope, the dates and times allowed, which techniques are permitted, how sensitive data is handled, and whom to call if something breaks. Testing without them can break the law and the contract.'),

    h('Which agreement, which step?', { objective: '5.3', keep: 'Uptime and response times: SLA. General terms: MSA. One job: SOW. Secrets: NDA. Intent only: MOU. Duties: MOA. Sharing a business: BPA. Testing a vendor: written rules of engagement first.' }),
    decide('Fernco\'s vendor desk', [
      {
        situation: 'Ledgerline answered "yes" to every question on the security questionnaire but has sent no reports.',
        question: 'What should Fernco ask for before signing?',
        options: [
          { text: 'An independent assessment by an outside auditor', best: true, feedback: 'Right. Questionnaire answers are claims; an outside auditor\'s report is evidence from someone with nothing to gain.' },
          { text: 'A second questionnaire with more questions', feedback: 'More claims from the same source add little. The gap is evidence, not more questions.' },
          { text: 'A memorandum of understanding', feedback: 'An MOU states shared intent and is usually not binding. It checks nothing about security.' },
        ],
      },
      {
        situation: 'Before the migration starts, Ledgerline staff need Fernco\'s full employee list with bank details.',
        question: 'Which agreement must be signed first?',
        options: [
          { text: 'A business partners agreement', feedback: 'A BPA sets how partners share a business, not how one keeps the other\'s data secret.' },
          { text: 'A non-disclosure agreement', best: true, feedback: 'Right. An NDA binds Ledgerline to keep the shared information confidential, before anything is handed over.' },
          { text: 'A service-level agreement', feedback: 'An SLA sets uptime and response times; it says nothing about keeping data confidential.' },
        ],
      },
      {
        situation: 'Fernco\'s security team wants to run its own penetration test against Ledgerline\'s payroll portal.',
        question: 'What must be in place before the first scan?',
        options: [
          { text: 'Nothing: Fernco is a paying customer', feedback: 'Testing systems you do not own without permission can break the law and the contract.' },
          { text: 'An updated statement of work', feedback: 'A SOW describes a job the vendor does for you. The test needs agreed limits and permission.' },
          { text: 'Written rules of engagement agreed with Ledgerline', best: true, feedback: 'Right. They set scope, dates, allowed techniques and whom to call, and record the vendor\'s permission to test.' },
        ],
      },
      {
        situation: 'Fernco and a logistics firm plan to launch a joint delivery service, splitting costs and profits.',
        question: 'Which agreement fits?',
        options: [
          { text: 'A business partners agreement', best: true, feedback: 'Right. A BPA sets ownership, the split of profits and losses, and who decides what in a shared business.' },
          { text: 'A master service agreement', feedback: 'An MSA sets terms for a customer buying services, not partners running a business together.' },
          { text: 'A non-disclosure agreement', feedback: 'They may sign an NDA too, but it only covers secrecy, not how the business is shared.' },
        ],
      },
    ], 'Pick the best move at each desk visit.'),
  ],
  check: [
    mcq('A company wants the contractual right to inspect a cloud provider\'s security controls during the contract. What should it include?',
      'A right-to-audit clause', ['A non-disclosure agreement', 'A memorandum of understanding', 'A business partners agreement'],
      'A right-to-audit clause grants the right to audit the vendor. It must be in the contract before signing.'),
    mcq('Which agreement sets a 99.9% uptime target with penalties if the provider misses it?',
      'A service-level agreement', ['A master service agreement', 'A memorandum of understanding', 'A statement of work'],
      'An SLA sets measurable service levels and what happens when they are missed.'),
    mcq('A company has an ongoing contract with a consultancy and now needs a specific two-month project described. Which document fits?',
      'A statement of work under the existing MSA', ['A new master service agreement', 'A business partners agreement', 'A memorandum of understanding'],
      'The MSA already sets the general terms; a statement of work describes one specific job under it.'),
    mcq('The manager choosing a new supplier owns shares in one of the bidders. What is the issue?',
      'A conflict of interest', ['A supply chain attack', 'A missing SLA', 'A breach of rules of engagement'],
      'The manager could gain personally from the choice, so they should declare it and step back.'),
  ],
};
