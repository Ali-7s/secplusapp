import { LessonBody } from '../../networking.model';
import { decide, exam, h, mcq, p, recap, table, trap, words } from '../dsl';
import { handsOn } from '../hands-on';

export const COMPLIANCE: LessonBody = {
  goals: [
    'Tell internal from external compliance reporting',
    'Name the consequences of non-compliance, from fines to loss of license',
    'Explain how compliance is monitored: due diligence and due care, attestation, audits and automation',
    'Explain privacy law at each level, data subjects, controllers and processors, and the right to be forgotten',
  ],
  blocks: [
    recap('The 5.1 module covered the **regulations** and the **data roles** (owner, controller, processor, custodian) that governance must follow. Compliance is proving that the organization really does follow them, and facing the consequences when it does not.'),
    words(
      ['Compliance', 'Meeting the requirements of laws, regulations, standards and contracts'],
      ['Due diligence', 'Investigating and understanding the risks and requirements before acting'],
      ['Due care', 'Acting on that knowledge: putting reasonable protections in place and keeping them working'],
      ['Attestation', 'A formal statement, often signed, that something is true, such as "these controls are in place"'],
      ['Data subject', 'The person a piece of personal data is about'],
      ['Data controller', 'The organization that decides why and how personal data is processed'],
      ['Data processor', 'An organization that processes personal data on the controller\'s behalf'],
      ['Right to be forgotten', 'A data subject\'s right to have their personal data erased'],
    ),

    h('Reporting and consequences', { objective: '5.4', keep: 'Internal reporting tells management and the board; external reporting goes to regulators, auditors and customers. Failing brings fines, sanctions, reputational damage, loss of license and contract penalties.' }),
    table(
      ['Reporting', 'Who receives it'],
      [
        ['**Internal**', 'Management, the board and the compliance team, to track status and fix gaps'],
        ['**External**', 'Regulators, outside auditors, customers or card brands, often required by law or contract'],
      ],
    ),
    table(
      ['Consequence', 'Example'],
      [
        ['**Fines**', 'A regulator fines a company a share of its yearly revenue for a privacy breach'],
        ['**Sanctions**', 'Penalties beyond money, such as being barred from processing card payments or from government contracts'],
        ['**Reputational damage**', 'Customers leave after a breach makes the news'],
        ['**Loss of license**', 'A bank or hospital loses its license to operate'],
        ['**Contractual impacts**', 'A customer ends the contract or claims damages because security terms were broken'],
      ],
    ),
    ...handsOn('governance', 'A compliance failure'),

    h('Monitoring compliance', { objective: '5.4', keep: 'Due diligence is knowing what is required; due care is doing it. Attestation and acknowledgement record that people and managers confirm the rules. Audits check internally and externally, and automation checks settings continuously.' }),
    table(
      ['Method', 'What it involves'],
      [
        ['**Due diligence and due care**', 'Due diligence is finding out what is required and what the risks are; due care is doing what a reasonable organization would to meet it'],
        ['**Attestation and acknowledgement**', 'Managers attest that controls are in place; staff acknowledge, often by signing, that they have read and will follow a policy'],
        ['**Internal and external**', 'Internal teams check compliance continuously; outside auditors confirm it independently'],
        ['**Automation**', 'Tools check settings against the rules all the time, such as scans with Security Content Automation Protocol (SCAP) content, and flag drift'],
      ],
    ),
    p('Paired examples make the difference stick:'),
    table(
      ['Due diligence (knowing)', 'Due care (doing)'],
      [
        ['Reading the card industry standard to learn what it requires', 'Configuring the payment servers to meet it, and checking each quarter'],
        ['Assessing a cloud provider before signing', 'Reviewing its reports every year and acting on problems'],
        ['A risk assessment finds unencrypted laptops', 'Encrypting them and confirming it in monitoring'],
      ],
    ),
    {
      type: 'sequence', title: 'From drift to report',
      steps: [
        { from: 'Scanner', to: 'Servers', label: 'Nightly automated check',
          note: '**Automation**: a scan with SCAP content compares 120 servers against the secure baseline. 14 still allow Transport Layer Security (TLS) 1.0, which the baseline forbids.' },
        { from: 'Scanner', to: 'Compliance team', label: 'Drift flagged',
          note: 'A ticket opens for each server, with the owner and a deadline from policy: 30 days for this severity.' },
        { from: 'Server owners', to: 'Compliance team', label: 'Fixed and rescanned',
          note: '12 are fixed. 2 run an old app that needs TLS 1.0, so they get a documented **exception** with a compensating control and an end date.' },
        { from: 'Compliance team', to: 'Board', label: 'Internal report',
          note: '**Internal reporting**: the quarter\'s drift, fixes and open exceptions, so leaders see risk before an auditor does.' },
        { from: 'CISO', to: 'Auditor', label: 'Attestation and external report',
          note: 'The chief information security officer (CISO) **attests** that the controls are in place, and the external auditor tests a sample to confirm it.' },
      ],
    },
    exam('"Research the requirements" is **due diligence**. "Put the controls in place and keep them working" is **due care**. Diligence is knowing; care is doing.'),

    h('Privacy', { objective: '5.4', keep: 'Privacy laws apply locally, nationally and globally. The data subject is the person; the controller decides how data is used and stays accountable; the processor works for it. Inventory personal data, keep it only as needed, and honor erasure requests.' }),
    table(
      ['Level', 'Example'],
      [
        ['**Local or regional**', 'A state or province privacy law, such as one giving its residents the right to know what data is collected'],
        ['**National**', 'A country\'s health privacy law, or its breach notification rules'],
        ['**Global**', 'The EU\'s General Data Protection Regulation (GDPR), which applies to any organization anywhere that handles EU residents\' personal data'],
      ],
    ),
    table(
      ['Role', 'Example'],
      [
        ['**Data subject**', 'A customer whose name and address are stored'],
        ['**Controller**', 'The shop that decides to collect customer data and what to use it for. It is accountable under privacy law'],
        ['**Processor**', 'The email service the shop uses to send newsletters to those customers'],
      ],
    ),
    trap('The **controller** stays accountable even when a processor does the work. If the email service leaks the shop\'s customer list, the shop must still answer to the regulator.'),
    p('Two more ideas complete the picture. **Ownership** means each data set has a named data owner who decides its classification and access. A **data inventory** lists what personal data is held, where and why, and **retention** rules make sure it is deleted when no longer needed. The **right to be forgotten**, part of GDPR, lets a data subject ask for their data to be erased, which is only possible if the organization knows where all of it is.'),
    {
      type: 'sequence', title: 'A customer asks Fernco to erase their data',
      steps: [
        { from: 'Data subject', to: 'Fernco', label: 'Erase everything about me',
          note: 'A customer invokes the **right to be forgotten**. Fernco is the **controller**, so the request is Fernco\'s to answer, within one month under GDPR.' },
        { from: 'Fernco', to: 'Data subject', label: 'Verify identity',
          note: 'Erasing the wrong person\'s data, or erasing on an attacker\'s request, would be a breach of its own. Fernco confirms it is really them.' },
        { from: 'Fernco', to: 'Data inventory', label: 'Where is their data?',
          note: 'The **data inventory** shows the customer relationship management (CRM), the newsletter list at an email **processor**, support tickets, invoices and backups.' },
        { from: 'Fernco', to: 'Email processor', label: 'Delete from the newsletter list',
          note: 'The processor acts on the controller\'s instruction and confirms in writing. Fernco stays accountable if it does not.' },
        { from: 'Fernco', to: 'Data subject', label: 'Done, with one exception',
          note: 'CRM, tickets and the newsletter entry are erased. Invoices stay, because tax law requires keeping them for years: **retention** law outranks the request. Backups that cannot be edited keep the data **beyond use**: never restored for normal work, deleted when they expire on schedule, and if one is ever restored, the erasure is run again.' },
      ],
    },
    ...handsOn('governance', 'A right-to-be-forgotten request'),
    ...handsOn('governance', 'Which rules apply?'),

    h('Compliance calls', { objective: '5.4', keep: 'The controller answers for its processors. Staff acknowledge policies; managers attest to controls. Retention laws can override an erasure request. Knowing is due diligence; doing is due care.' }),
    decide('Fernco\'s compliance inbox', [
      {
        situation: 'The email service Fernco uses for newsletters leaked 40,000 Fernco customer addresses.',
        question: 'Who must answer to the privacy regulator?',
        options: [
          { text: 'Only the email service, since it leaked the data', feedback: 'The processor has duties too, but the controller stays accountable for the data it chose to share.' },
          { text: 'Fernco, as the controller, working with the processor', best: true, feedback: 'Right. The controller decided to collect the data and use that processor, so it notifies and answers to the regulator.' },
          { text: 'Nobody, because email addresses are not personal data', feedback: 'An email address identifies a person, so it is personal data under privacy law.' },
        ],
      },
      {
        situation: 'A new acceptable use policy goes live. Human resources (HR) needs a record that every employee has read it.',
        question: 'What should each employee do?',
        options: [
          { text: 'Sign an acknowledgement of the policy', best: true, feedback: 'Right. An acknowledgement records that each person read the policy and agrees to follow it.' },
          { text: 'Sign an attestation that controls work', feedback: 'Attestation is a manager or auditor confirming controls are in place, not staff confirming they read a policy.' },
          { text: 'Pass an external audit', feedback: 'Auditors check controls; they do not record that each person read a policy.' },
        ],
      },
      {
        situation: 'Before entering a new country, Fernco researches its privacy and breach notification laws.',
        question: 'What is this research called?',
        options: [
          { text: 'Due care', feedback: 'Due care is acting on what you learned. Researching the requirements comes first.' },
          { text: 'Attestation', feedback: 'Attestation confirms controls already exist; nothing has been built yet.' },
          { text: 'Due diligence', best: true, feedback: 'Right. Due diligence is investigating the requirements and risks before acting on them.' },
        ],
      },
      {
        situation: 'A customer asks to be forgotten. Their invoices from last year are in the finance system.',
        question: 'What happens to the invoices?',
        options: [
          { text: 'Erase them with everything else', feedback: 'Tax and accounting laws require keeping invoices; erasing them would break those laws.' },
          { text: 'Keep them as the retention law requires, and erase what no law requires', best: true, feedback: 'Right. The right to erasure gives way to legal retention duties, so only data with no such duty goes.' },
          { text: 'Refuse the whole request', feedback: 'One legal exception does not cancel the request; everything else must still be erased.' },
        ],
      },
    ], 'Answer each message in the compliance inbox.'),
  ],
  check: [
    mcq('A shop uses an outside email service to send its newsletter. The email service leaks the customer list. Who is accountable to the regulator?',
      'The shop, as the data controller', ['The email service alone, as the processor', 'The customers, as the data subjects', 'Nobody, as the shop did not leak it'],
      'The controller decides how data is used and stays accountable, even when a processor does the work.'),
    mcq('A company researches which laws apply to its new health app before launch. Which concept is this?',
      'Due diligence', ['Due care', 'Attestation', 'The right to be forgotten'],
      'Due diligence is finding out what is required. Due care is putting the protections in place.'),
    mcq('A customer asks a company to erase all the personal data it holds about them. Which right are they using?',
      'The right to be forgotten', ['The right to audit', 'Data sovereignty', 'Non-repudiation'],
      'The right to be forgotten lets a data subject ask for their personal data to be erased.'),
    mcq('Staff must sign each year that they have read the acceptable use policy. What is this an example of?',
      'Acknowledgement for compliance monitoring', ['An external audit', 'A data processor agreement', 'A sanction for non-compliance'],
      'Acknowledgement records that people have read and agreed to follow a policy.'),
  ],
};
