import { LessonBody } from '../../networking.model';
import { exam, h, mcq, p, recap, table, trap, words } from '../dsl';

export const THIRD_PARTY_RISK: LessonBody = {
  goals: [
    'Assess a vendor: penetration tests, right-to-audit clauses, audit evidence, independent assessments and supply chain analysis',
    'Select vendors with due diligence and watch for conflicts of interest',
    'Tell the agreement types apart: SLA, MOA, MOU, MSA, SOW, NDA and BPA',
    'Keep watching vendors with monitoring and questionnaires, and set rules of engagement',
  ],
  blocks: [
    recap('Module 18 covered **risk** and **transferring** it. Every vendor, cloud provider and partner with access to your data or systems brings its own risk: attackers often break into the weakest supplier to reach the real target (a supply chain attack). This module is how organizations check and control that.'),
    words(
      ['Third party', 'An outside organization the company works with: a vendor, supplier, service provider or partner'],
      ['Vendor assessment', 'Checking a vendor\'s security before and during the relationship'],
      ['Due diligence', 'Researching a vendor carefully before signing, so the risks are known'],
      ['Right-to-audit clause', 'A contract term letting you audit the vendor\'s security yourself'],
      ['Supply chain', 'Everyone involved in making and delivering a product, from parts makers to shippers'],
      ['Conflict of interest', 'When someone choosing a vendor gains personally from the choice'],
      ['Rules of engagement', 'The agreed limits of a test: what may be tested, when, how, and who to call'],
    ),

    h('Assessing vendors', { objective: '5.3', keep: 'Check vendors with penetration tests, a right-to-audit clause, evidence of their internal audits, independent assessments and supply chain analysis. Trust evidence, not promises.' }),
    table(
      ['Method', 'What it gives you'],
      [
        ['**Penetration testing**', 'Proof of how the vendor\'s systems stand up to a real attack, run by them or, with permission, by you'],
        ['**Right-to-audit clause**', 'The contractual right to inspect the vendor\'s security yourself, during the contract'],
        ['**Evidence of internal audits**', 'The vendor\'s own audit reports and the fixes they made'],
        ['**Independent assessments**', 'Reports by an outside auditor, such as a certification against a security standard'],
        ['**Supply chain analysis**', 'Checking the vendor\'s own suppliers and where its hardware and software come from, looking for weak or untrusted links'],
      ],
    ),
    exam('If the question asks how to make sure the company **can inspect** a vendor\'s controls later, the answer is a **right-to-audit clause** in the contract. It must be agreed before signing.'),

    h('Selecting vendors', { objective: '5.3', keep: 'Due diligence researches a vendor before signing: finances, security record, breaches, certifications and references. Anyone choosing a vendor must declare any conflict of interest.' }),
    p('**Due diligence** is the research done before choosing a vendor: is it financially stable, what is its security record, has it been breached, what certifications does it hold, and what do other customers say? Skipping it means the risks are only discovered after the contract is signed.'),
    p('A **conflict of interest** arises when the person choosing a vendor benefits personally, such as a manager whose relative owns the vendor. Selection processes require people to declare conflicts and step back from the decision.'),

    h('Agreement types', { objective: '5.3', keep: 'SLA: measurable service levels. MSA: the general terms for all future work. SOW or work order: one specific job. MOU: an informal intent. MOA: a more formal agreement of duties. NDA: keep information secret. BPA: how partners share a business.' }),
    table(
      ['Agreement', 'What it does'],
      [
        ['**SLA (service-level agreement)**', 'Sets measurable service levels, such as 99.9% uptime or a four-hour response time, and penalties if they are missed'],
        ['**MSA (master service agreement)**', 'The general terms for an ongoing relationship, so each new job does not need a whole new contract'],
        ['**SOW (statement of work) or WO (work order)**', 'Describes one specific job under the MSA: tasks, deliverables, timeline and price'],
        ['**MOU (memorandum of understanding)**', 'A statement of shared intent between parties, usually not legally binding'],
        ['**MOA (memorandum of agreement)**', 'More formal than an MOU: it sets out each party\'s duties, and may be binding'],
        ['**NDA (non-disclosure agreement)**', 'Requires the parties to keep shared information confidential'],
        ['**BPA (business partners agreement)**', 'Sets how partners share a business: who owns what, how profits and losses are split, who makes decisions'],
      ],
    ),
    trap('**MSA** is the umbrella; each **SOW** is one job under it. And an **MOU** is the weakest of the agreements: it shows intent, but usually cannot be enforced in court.'),

    h('Monitoring and testing vendors', { objective: '5.3', keep: 'Keep monitoring vendors after signing: security questionnaires, reviews of their reports, and news of breaches. Any test of a vendor\'s systems needs written rules of engagement first.' }),
    p('A vendor that was secure when the contract was signed may not be a year later. **Vendor monitoring** continues through the relationship: reviewing their audit reports each year, tracking their SLA performance, and watching for news of breaches. **Questionnaires** ask vendors standard questions about their controls, such as how they encrypt data and how fast they patch, and are often sent before signing and repeated every year.'),
    p('**Rules of engagement** set the limits before anyone tests a vendor\'s or partner\'s systems: what is in scope, the dates and times allowed, which techniques are permitted, how sensitive data is handled, and whom to call if something breaks. Testing without them can break the law and the contract.'),
    {
      type: 'cta', to: '/lessons/vendors', icon: 'touch_app',
      label: 'Practice it hands-on: vendor risk',
      note: 'Review a vendor\'s answers and contract, and decide what to demand before signing.',
    },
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
