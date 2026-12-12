import { MatchQuestion } from '../../../../models/exam.model';
import { HuntRow, LessonBody } from '../../networking.model';
import { decide, exam, h, hunt, mcq, p, pbq, pick, recap, step, trap, words } from '../dsl';

const DOCUMENTS: MatchQuestion = {
  id: 'topic-governance-documents', domain: 5, objective: '5.1', kind: 'match',
  scenario: 'A new security manager sorts the company\'s security documents into its policy library.',
  stem: 'Choose the kind of document each excerpt comes from.',
  choices: ['Policy', 'Standard', 'Procedure', 'Guideline'],
  prompts: [
    { label: '"Company data must be protected according to its classification. The CISO owns this document and reviews it every year."', answer: 'Policy',
      why: 'A short, high-level, mandatory statement of intent with an owner: an information security policy. It says what must happen, not how.' },
    { label: '"Company devices may not be used for gambling, personal crypto mining or running a private business."', answer: 'Policy',
      why: 'Rules about what staff may and may not do with company systems form the acceptable use policy (AUP), which every user agrees to.' },
    { label: '"Passwords must be at least 14 characters. An account locks for 15 minutes after 10 failed attempts."', answer: 'Standard',
      why: 'Specific, measurable, mandatory values that carry out a policy are a standard, here a password standard.' },
    { label: '"All laptops must use AES-256 full-disk encryption, and keys must be escrowed in the central key store."', answer: 'Standard',
      why: 'A required technology and setting, the same for every laptop, is an encryption standard. Auditors can check it yes or no.' },
    { label: '"1. Raise a change request. 2. Get approval from the change board. 3. Apply it in the window. 4. Test, then close the request."', answer: 'Procedure',
      why: 'Numbered steps to follow every time are a procedure, here the change management procedure.' },
    { label: '"On a new hire\'s first day: create the account from the HR record, issue the laptop, enrol multifactor sign-in, assign training."', answer: 'Procedure',
      why: 'The step-by-step way to bring a person on board is the onboarding procedure. Offboarding is its mirror image.' },
    { label: '"Suspected ransomware: isolate the host with EDR, disable the account, call the incident lead, do not power it off."', answer: 'Procedure',
      why: 'Fixed steps for one kind of incident make a playbook, which is a kind of procedure.' },
    { label: '"When working in a café, consider a privacy screen, and avoid calls about customers where others can hear."', answer: 'Guideline',
      why: 'Advice with words like "consider" and "avoid" is a guideline: recommended good practice, not a mandatory rule.' },
  ],
  takeaway: 'Policies say what must happen and why; standards give the exact required values; procedures give the steps; guidelines give advice that is recommended but not required.',
};

const RECORDS: HuntRow[] = [
  { id: '1', cells: ['1', 'CRM', 'Her customer record: name, email, phone, address', 'Us', 'Last order in 2024'] },
  { id: '2', cells: ['2', 'Newsletter platform', 'Her email address on the mailing list', 'Mailer Co., a processor', 'Sends our newsletters on our instructions'] },
  { id: '3', cells: ['3', 'Accounting', 'Invoices for her orders in 2023 and 2024', 'Us', 'Tax law says invoices must be kept for seven years'] },
  { id: '4', cells: ['4', 'Support desk', 'A closed complaint about a late delivery', 'Us', 'Closed in 2024'] },
  { id: '5', cells: ['5', 'Legal drive', 'Emails about her refund dispute', 'Us', 'Under a legal hold: the court case is still open'] },
  { id: '6', cells: ['6', 'Web analytics', 'Daily visitor counts by country', 'Us', 'Totals only: no names, addresses or IDs'] },
  { id: '7', cells: ['7', 'Backups', 'Monthly backups that include the CRM', 'Us', 'Kept for 90 days, then overwritten'] },
];

const ROLES: MatchQuestion = {
  id: 'topic-governance-roles', domain: 5, objective: '5.1', kind: 'match',
  scenario: 'The erasure request touches several people and companies. The privacy team writes down who is responsible for what.',
  stem: 'Choose the role each one plays.',
  choices: ['Data subject', 'Data controller', 'Data processor', 'Data owner', 'Data custodian', 'Data steward'],
  prompts: [
    { label: 'Maya, the customer the personal data is about.', answer: 'Data subject',
      why: 'The person the data describes is the data subject. Privacy laws give them rights, such as the right to be forgotten.' },
    { label: 'The company, which decides why her data is collected and how it is used.', answer: 'Data controller',
      why: 'Whoever decides the purpose and means of processing is the controller, and the controller answers to the data subject and the regulator.' },
    { label: 'Mailer Co., which sends the newsletters only as the company instructs.', answer: 'Data processor',
      why: 'A processor handles personal data on the controller\'s behalf and instructions. The controller stays accountable for what it does.' },
    { label: 'The head of sales, a senior manager accountable for the customer data in the CRM.', answer: 'Data owner',
      why: 'The data owner is a senior person accountable for a data set: they approve access and decide its classification.' },
    { label: 'The IT team that runs the CRM database, its access controls and its backups.', answer: 'Data custodian',
      why: 'The custodian looks after the data day to day, carrying out the owner\'s decisions: storage, backups and access controls.' },
    { label: 'The analyst who keeps the CRM data accurate and makes sure it is labelled and used as the policy says.', answer: 'Data steward',
      why: 'A steward looks after the quality, labelling and proper use of the data, on the business side.' },
  ],
  takeaway: 'Subject: who the data is about. Controller: decides why. Processor: acts on the controller\'s instructions. Owner: accountable. Custodian: runs it. Steward: keeps it accurate and properly used.',
};

export const GOVERNANCE: LessonBody = {
  goals: [
    'Tell a policy from a standard, a procedure and a guideline by how it is written',
    'Handle a right-to-be-forgotten request: find the data, erase what can go, and keep what a law or a legal hold requires',
    'Work out which privacy laws and industry rules apply from whose data a company holds and what it does',
    'Name the data roles: subject, controller, processor, owner, custodian and steward',
    'Report a compliance failure, and know the consequences: fines, sanctions, contract penalties, a lost licence and reputational damage',
  ],
  blocks: [
    recap('From topic 2: a policy is a **directive** control. From topic 19: data is kept for its **retention period**, and nothing under a **legal hold** may be destroyed. This topic is about the documents and people that govern security, and what happens when the rules are broken.'),
    words(
      ['Governance', 'How an organization sets direction for security: its documents, committees and roles'],
      ['Policy', 'A high-level, mandatory statement of what must happen and why'],
      ['Standard', 'Specific, mandatory requirements that carry out a policy, such as a password length'],
      ['Procedure', 'Step-by-step instructions for a task'],
      ['Guideline', 'Recommended advice, not mandatory'],
      ['Data subject', 'The person the personal data is about'],
      ['Data controller', 'Decides why and how personal data is processed, and is accountable for it'],
      ['Data processor', 'Processes personal data on the controller\'s instructions'],
      ['Data custodian', 'Looks after data day to day: storage, backups, access controls'],
      ['Right to be forgotten', 'A data subject\'s right to have their personal data erased'],
      ['Attestation', 'A formal statement that something is true, such as staff confirming they read a policy'],
      ['Due care', 'Doing what a reasonable organization would do to protect, such as patching'],
    ),

    h('Policies, standards, procedures and guidelines', { objective: '5.1', keep: 'Policy: what and why, mandatory, high level. Standard: the exact required values. Procedure: the steps. Guideline: advice, not required. The exam names policies by type: AUP, information security, business continuity, disaster recovery, incident response, SDLC and change management.' }),
    pbq('Sort the policy library', DOCUMENTS),
    exam('Governance structures: a **board** sets direction, **committees** oversee areas such as risk, and **government entities** set the laws. **Centralized** governance sets one set of rules for everyone; **decentralized** lets each business unit set its own.'),

    h('A right-to-be-forgotten request', { objective: '5.4', keep: 'Find every copy, including at processors. Erase what has no reason to stay; keep what a law requires or a legal hold covers; tell processors to erase their copies; let backups expire on schedule; data with no personal information is out of scope.' }),
    p('A former customer, Maya, writes: "Please erase all the personal data you hold about me." The privacy team has searched every system.'),
    hunt('Where Maya\'s data lives', 'records', ['#', 'System', 'What it holds', 'Held by', 'Notes'], RECORDS, [
      { ask: 'Pin a record you can **erase now**.', answer: ['1', '4'],
        hint: 'Look for a record with no law, hold or contract keeping it.',
        why: 'Nothing requires the company to keep her customer record or a closed complaint, so the right to be forgotten applies and they are erased.' },
      { ask: 'Pin the record a **law** says you must keep.', answer: ['3'],
        hint: 'Look at the Notes column for a legal requirement.',
        why: 'The right to be forgotten does not override a legal obligation. The invoices stay until the tax retention period ends, then they are disposed of.' },
      { ask: 'Pin the record that must stay because of a **legal hold**.', answer: ['5'],
        hint: 'Look for a court case that is still open.',
        why: 'Evidence for an open court case is under a legal hold. Erasing it would be spoliation, even though she asked.' },
      { ask: 'Pin the copy you must ask **someone else** to erase.', answer: ['2'],
        hint: 'Look at the Held by column.',
        why: 'Mailer Co. is a processor acting for the company, so the company, as controller, must instruct it to erase her address and confirm it did.' },
      { ask: 'Pin the copy that will **disappear on its own** schedule.', answer: ['7'],
        hint: 'Look for something that is overwritten after a fixed time.',
        why: 'Restoring and editing every backup is impractical. They are kept out of use and overwritten after 90 days, and the erasure is reapplied if one is ever restored.' },
      { ask: 'Pin the system the request does **not** cover.', answer: ['6'],
        hint: 'Look for data that cannot identify anyone.',
        why: 'Visitor totals by country contain no personal data, so there is nothing about Maya to erase.' },
    ], 'Pin the record each task asks for.'),
    trap('The right to be forgotten is not absolute. A legal obligation (such as tax records) or a legal hold overrides it.'),

    h('Which rules apply?', { objective: '5.4', keep: 'Privacy law follows the people whose data you hold: GDPR for anyone in the EU, CCPA/CPRA for California residents. PCI DSS binds anyone taking cards, by contract. HIPAA covers health data at providers, insurers and partners; SOX covers financial reporting at listed companies.' }),
    pick('laws'),

    h('Who is who', { objective: '5.1', keep: 'Data subject: who it is about. Controller: decides why and how. Processor: acts for the controller. Owner: the accountable senior person. Custodian: runs storage, backups and access. Steward: keeps it accurate and properly used.' }),
    pbq('Roles in the request', ROLES),

    h('A compliance failure', { objective: '5.4', keep: 'Report breaches to regulators and customers within the legal deadline (external reporting); report compliance to the board (internal reporting); consequences include fines, sanctions, a lost licence, contract penalties and reputational damage; prove due diligence and due care with automated monitoring and yearly attestation.' }),
    decide('Card data stolen from an online shop', [
      step(
        { phase: 'External reporting', situation: 'Card data for 20,000 customers was copied out of the shop\'s database. The privacy law where the shop trades requires telling the regulator within 72 hours of finding a breach.', question: 'What should the shop do?' },
        { text: 'Notify the regulator within 72 hours with what is known, update it as the investigation goes on, and tell the affected customers', feedback: 'External compliance reporting has legal deadlines. An early report with what you know, updated later, meets the law and lets customers protect themselves.' },
        { text: 'Wait until the investigation is complete, so the report is accurate', feedback: 'Investigations take weeks, and the deadline is 72 hours. Missing it is a separate breach of the law, with its own fines.' },
        { text: 'Fix the flaw quietly and tell nobody, since the data may not be used', feedback: 'Hiding a reportable breach turns an incident into a cover-up: bigger fines, and far worse reputational damage when it comes out.' },
      ),
      step(
        { phase: 'Consequences', situation: 'The bank that processes the shop\'s card payments finds it was not PCI DSS compliant: the required quarterly scans had not run for a year.', question: 'What is the shop most likely to face from the bank and the card brands?' },
        { text: 'Contractual penalties: fines, higher fees, and possibly losing the right to take card payments', feedback: 'PCI DSS is a contract with the card brands, not a law. Breaking it brings contractual impacts, up to losing the ability to accept cards.' },
        { text: 'Prison sentences for the IT team', feedback: 'Prison is for crimes such as fraud. Failing an industry standard is a contract problem, handled with fines and lost privileges.' },
        { text: 'Nothing, because PCI DSS is not a law', feedback: 'It is not a law, but the shop agreed to it in its contract with the bank, so the bank and card brands can enforce it.' },
      ),
      step(
        { phase: 'Internal reporting', situation: 'The board asks how a required scan stopped without anyone noticing. The security standard required it, but nobody checked it ran.', question: 'What should change?' },
        { text: 'Report compliance to the board\'s risk committee every quarter, with automated evidence that each required control ran', feedback: 'Internal compliance reporting gives the board oversight, and automated monitoring proves each control works instead of assuming it. That is due diligence.' },
        { text: 'Make the standard stricter by requiring weekly scans', feedback: 'A stricter rule that nobody checks fails in the same way. The gap was monitoring, not the rule.' },
        { text: 'Leave compliance to the IT team, since it is a technical matter', feedback: 'Compliance is a governance responsibility. The board is accountable, so it needs regular reporting, not silence until something breaks.' },
      ),
      step(
        { phase: 'Attestation', situation: 'The investigation finds staff exported card data to spreadsheets, against the card handling policy. Several say they never read it.', question: 'What helps most next time?' },
        { text: 'Have every employee read and acknowledge the policy when they join and every year, and record each acknowledgement', feedback: 'Attestation and acknowledgement give a record that each person was told the rules, which supports both training and later accountability.' },
        { text: 'Email the policy to everyone once', feedback: 'Sending it proves nothing about whether anyone read it, and new staff never receive it.' },
        { text: 'Remove the policy, since staff do not read it', feedback: 'Without a policy the company cannot hold anyone to a rule, and it shows no due care to a regulator.' },
      ),
    ]),
  ],
  check: [
    mcq('"All servers must log to the SIEM and keep logs for 400 days." What kind of document is this?',
      'A standard', ['A policy', 'A procedure', 'A guideline'],
      'Specific, mandatory values that every server must meet form a standard. A policy would state the goal; a procedure would give the steps.'),
    mcq('A customer asks to be forgotten, but their invoices must be kept for seven years by tax law. What should the company do?',
      'Keep the invoices and erase the data nothing requires', ['Erase everything, including the invoices', 'Refuse the whole request', 'Move the invoices to a processor'],
      'The right to be forgotten does not override a legal obligation. Erase what has no reason to stay, keep what the law requires, and tell the customer.'),
    mcq('A cloud company stores customer data only on the instructions of the business that collected it. What is the cloud company?',
      'The data processor', ['The data controller', 'The data owner', 'The data subject'],
      'It processes personal data on another business\'s instructions, so it is the processor. The business that decides why the data is collected is the controller.'),
    mcq('Which consequence comes from breaking a contract, such as a card processing agreement, rather than a law?',
      'Contractual impacts, such as losing card payments', ['A criminal sanction for the company\'s directors', 'A government fine for a privacy breach', 'Loss of a professional licence'],
      'Industry standards such as PCI DSS are enforced through contracts, so breaking them brings contractual penalties. Sanctions and regulator fines come from laws.'),
  ],
};
