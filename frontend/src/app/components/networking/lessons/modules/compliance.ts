import { LessonBody } from '../../networking.model';
import { exam, h, mcq, p, recap, table, trap, words } from '../dsl';

export const COMPLIANCE: LessonBody = {
  goals: [
    'Tell internal from external compliance reporting',
    'Name the consequences of non-compliance, from fines to loss of license',
    'Explain how compliance is monitored: due diligence and due care, attestation, audits and automation',
    'Explain privacy law at each level, data subjects, controllers and processors, and the right to be forgotten',
  ],
  blocks: [
    recap('Module 17 covered the **regulations** and the **data roles** (owner, controller, processor, custodian) that governance must follow. Compliance is proving that the organization really does follow them, and facing the consequences when it does not.'),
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

    h('Monitoring compliance', { objective: '5.4', keep: 'Due diligence is knowing what is required; due care is doing it. Attestation and acknowledgement record that people and managers confirm the rules. Audits check internally and externally, and automation checks settings continuously.' }),
    table(
      ['Method', 'What it involves'],
      [
        ['**Due diligence and due care**', 'Due diligence is finding out what is required and what the risks are; due care is doing what a reasonable organization would to meet it'],
        ['**Attestation and acknowledgement**', 'Managers attest that controls are in place; staff acknowledge, often by signing, that they have read and will follow a policy'],
        ['**Internal and external**', 'Internal teams check compliance continuously; outside auditors confirm it independently'],
        ['**Automation**', 'Tools check settings against the rules all the time, such as scans with SCAP content, and flag drift'],
      ],
    ),
    exam('"Research the requirements" is **due diligence**. "Put the controls in place and keep them working" is **due care**. Diligence is knowing; care is doing.'),

    h('Privacy', { objective: '5.4', keep: 'Privacy laws apply locally, nationally and globally. The data subject is the person; the controller decides how data is used and stays accountable; the processor works for it. Inventory personal data, keep it only as needed, and honor erasure requests.' }),
    table(
      ['Level', 'Example'],
      [
        ['**Local or regional**', 'A state or province privacy law, such as one giving its residents the right to know what data is collected'],
        ['**National**', 'A country\'s health privacy law, or its breach notification rules'],
        ['**Global**', 'The EU\'s GDPR, which applies to any organization anywhere that handles EU residents\' personal data'],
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
      type: 'cta', to: '/lessons/governance', icon: 'touch_app',
      label: 'Practice it hands-on: governance and compliance',
      note: 'Match requirements to the right regulation, role and policy.',
    },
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
