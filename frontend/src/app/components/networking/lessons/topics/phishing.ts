import { MatchQuestion } from '../../../../models/exam.model';
import { HuntRow, LessonBody } from '../../networking.model';
import { emailInspector, exam, examPbqs, h, hunt, mcq, p, pbq, recap, words } from '../dsl';

const MAIL_AUTH: MatchQuestion = {
  id: 'topic-phishing-mail-auth', domain: 4, objective: '4.5', kind: 'match',
  scenario: 'Fernleaf (fernleaf.com) sends mail from its gateway at 198.51.100.10 and through a newsletter platform listed at _spf.newsletter.example. Its own mail is DKIM signed with d=fernleaf.com. Five messages arrive at a partner\'s mail server, all with From: someone@fernleaf.com.',
  blocks: [
    { kind: 'table', title: 'Fernleaf\'s DNS records', columns: ['Name', 'Type', 'Value'], mono: [0, 2], rows: [
      ['fernleaf.com.', 'TXT', '"v=spf1 ip4:198.51.100.10 include:_spf.newsletter.example -all"'],
      ['s1._domainkey.fernleaf.com.', 'TXT', '"v=DKIM1; k=rsa; p=MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8A..."'],
      ['_dmarc.fernleaf.com.', 'TXT', '"v=DMARC1; p=reject; rua=mailto:dmarc-reports@fernleaf.com"'],
    ] },
  ],
  stem: 'Choose what the receiving server does with each message, then the right change for a new requirement.',
  choices: ['Delivered', 'Quarantined (spam folder)', 'Rejected'],
  prompts: [
    { label: 'Sent from 198.51.100.10 and signed with d=fernleaf.com', answer: 'Delivered',
      why: 'The gateway is in the SPF record and the DKIM signature is valid for fernleaf.com, so both pass and align with the From domain.' },
    { label: 'Sent from 203.0.113.99, a server in a botnet, with no DKIM signature', answer: 'Rejected',
      why: 'The address is not in the SPF record and -all makes that a fail. There is no signature, so DMARC fails, and p=reject tells the receiver to refuse it.' },
    { label: 'A newsletter sent by the platform in the include:, signed with d=fernleaf.com', answer: 'Delivered',
      why: 'include: brings in the platform\'s own list of servers, so SPF passes, and the signature passes too.' },
    { label: 'A real Fernleaf message forwarded by a university\'s mail server; the signature is untouched', answer: 'Delivered',
      why: 'SPF fails because the forwarder is not in Fernleaf\'s record, but DMARC needs only one aligned pass, and the DKIM signature survived forwarding.' },
    { label: 'Sent from the attacker\'s own server, which passes SPF and DKIM for attacker.example', answer: 'Rejected',
      why: 'Both checks pass, but for attacker.example, not for the fernleaf.com in the From line. DMARC requires alignment with the From domain, so it fails.' },
    { label: 'Marketing will also send through a new CRM platform that cannot sign with DKIM. What should change?',
      choices: ['Add the platform\'s servers to the SPF record with another include:', 'Change the DMARC policy to p=none', 'Replace -all with +all in the SPF record', 'Publish a second DKIM record with no key'],
      answer: 'Add the platform\'s servers to the SPF record with another include:',
      why: 'With the platform listed in SPF, its mail passes an aligned SPF check, which is enough for DMARC. Weakening DMARC or SPF would let spoofers through too.' },
  ],
  takeaway: 'SPF lists the servers allowed to send, DKIM signs each message, and DMARC passes when either one passes for the domain in the From line, then says what to do with failures: none, quarantine or reject.',
};

/** A week of reports to the security desk, from channels other than email. */
const REPORTS: HuntRow[] = [
  { id: '1', cells: ['1', 'Staff chat', 'A message from "IT Helpdesk (external)" asks Jo to approve a sign-in request on her phone "to finish the upgrade".'] },
  { id: '2', cells: ['2', 'Staff chat', 'Jo\'s team lead shares the agenda for Friday\'s planning meeting.'] },
  { id: '3', cells: ['3', 'Email', 'A "parking permit renewal" whose only content is a picture of a QR code. The gateway found no links in it to check.'] },
  { id: '4', cells: ['4', 'Email', 'The monthly payslip notice from the HR system, linking to the intranet as always.'] },
  { id: '5', cells: ['5', 'Phone', 'A caller says he is the new finance director and needs the supplier list sent to his personal address before a board meeting.'] },
  { id: '6', cells: ['6', 'Phone', 'The help desk rings back on the number in the ticket Sam opened this morning, as agreed.'] },
  { id: '7', cells: ['7', 'Web', 'Search ads lead to fernco-outlet.example, which copies Fernco\'s logo, colours and product photos and takes card payments.'] },
  { id: '8', cells: ['8', 'Web', 'The careers pages moved to careers.fernco.example, as announced on the intranet last week.'] },
  { id: '9', cells: ['9', 'Staff forum', 'An employee warns colleagues that the new badge readers record conversations. She believes it; the readers have no microphone.'] },
  { id: '10', cells: ['10', 'Social media', 'An account created last week posts a forged memo claiming Fernco hid a data breach, timed for the day of the share sale.'] },
];

export const PHISHING: LessonBody = {
  goals: [
    'Inspect a message for warning signs: sender, reply address, links, attachments, urgency and authentication results',
    'Spot lures that skip email: chat messages, QR codes, impersonation, look-alike brands and false stories',
    'Explain what SPF, DKIM and DMARC each check, and work out whether a message passes',
    'Decide whether an email gateway should deliver, quarantine or reject a message',
  ],
  blocks: [
    recap('From Networking lesson 7: DNS turns names into addresses and can hold text (TXT) records. From topic 3: a **digital signature** proves who signed and that nothing changed. Email authentication puts both together: rules and public keys in DNS, signatures on each message. The 4.5 module, *Given a scenario, modify enterprise capabilities to enhance security*, walks through reading each record.'),
    words(
      ['Social engineering', 'Tricking people, rather than computers, into giving access or information'],
      ['Phishing', 'A fake message, usually email, that gets you to click, sign in, pay or open something'],
      ['Spear phishing', 'Phishing aimed at one person or team, using details about them'],
      ['Whaling', 'Spear phishing aimed at senior executives'],
      ['Vishing / smishing', 'Phishing by voice call / by text message'],
      ['Business email compromise (BEC)', 'Fraud using a real or lookalike business mailbox, often to redirect payments'],
      ['Pretexting', 'A made-up story that makes a request seem reasonable'],
      ['Typosquatting', 'Registering a domain that looks like a real one, such as c0ntoso.com'],
      ['SPF', 'A DNS record listing the servers allowed to send mail for a domain'],
      ['DKIM', 'A signature on each message, checked with a public key published in DNS'],
      ['DMARC', 'A DNS policy saying what to do when SPF and DKIM do not match the From domain, and where to send reports'],
    ),

    h('Try it: which emails are phishing?', { objective: '2.2', keep: 'Check the sender\'s real address and the reply address, where links really go, the attachment\'s real type, the authentication results, and whether the message rushes you to sign in, pay or open something.' }),
    p('Every mail server adds a **Received** line at the top of the header, so the oldest hop is at the bottom. Read them from the bottom up and trust only the lines your own servers wrote.'),
    emailInspector(),

    h('Beyond email: a week of reports', { objective: '2.2', keep: 'Lures come by chat, QR code images, phone and fake websites too. Impersonation pretends to be a person; brand impersonation copies a company. Misinformation is false but believed; disinformation is false on purpose.' }),
    hunt('Reports to the security desk', 'records', ['#', 'Channel', 'Report'], REPORTS, [
      { ask: 'Pin the **instant messaging** lure.', answer: ['1'],
        hint: 'Look for a chat message from someone outside the company.',
        why: 'Chat apps that accept outside contacts carry phishing past the email filter. Here it is multifactor authentication (MFA) fatigue: approving the prompt hands over the account. Label or block external chat.' },
      { ask: 'Pin the **image-based** lure.', answer: ['3'],
        hint: 'Look for a message whose link the gateway could not see.',
        why: 'A QR code is a link drawn as a picture, so link scanners pass it, and it is opened on a phone outside the company\'s protection. Treat QR codes in messages like links.' },
      { ask: 'Pin the **impersonation**.', answer: ['5'],
        hint: 'Look for someone claiming to be a particular person in authority.',
        why: 'The caller borrows a real role, with urgency and an unusual request: data to a personal address. Verify by calling back on a number from the directory, never the caller\'s.' },
      { ask: 'Pin the **brand impersonation**.', answer: ['7'],
        hint: 'Look for a copy of the company itself, aimed at customers.',
        why: 'A look-alike shop copies the brand to take customers\' card details. Watch for new domains using your name, and have them taken down.' },
      { ask: 'Pin the **misinformation**: false, but shared in good faith.', answer: ['9'],
        hint: 'Look for a false claim from someone who believes it.',
        why: 'Misinformation is wrong but not meant to deceive. Answer it with the facts, here the reader\'s specification, rather than treating the employee as an attacker.' },
      { ask: 'Pin the **disinformation**: false on purpose.', answer: ['10'],
        hint: 'Look for a fake made and timed to cause harm.',
        why: 'A forged memo from a brand-new account, timed for the share sale, is deliberate. Disinformation needs a response plan: report the account, publish the facts and brief staff.' },
    ], 'Pin the report each task asks for. Some reports are fine.'),
    exam('**Misinformation** and **disinformation** are both false. The difference is intent: disinformation is spread on purpose to deceive.'),

    h('Try it: deliver, quarantine or reject', { objective: '4.5', keep: 'For each message, ask: is the server in SPF, is there a valid DKIM signature, and does either pass for the From domain? One aligned pass is enough; otherwise the DMARC policy decides.' }),
    pbq('Try it: will this message be delivered?', MAIL_AUTH),

    h('Practice: email records at exam level', { objective: '4.5', keep: '-all is a hard fail, include: adds another sender\'s servers, adkim and aspf set strict or relaxed alignment, rua is where reports go, and p= is the policy for failures.' }),
    examPbqs('phishing'),
  ],
  check: [
    mcq('The finance team receives an email from a real supplier\'s address asking them to pay the next invoice into a new bank account. What should they do first?',
      'Call the supplier on a phone number they already have to confirm the change', ['Reply to the email asking the supplier to confirm', 'Check that the message passed SPF, DKIM and DMARC before changing the bank details', 'Pay a small test amount to the new account'],
      'This is the pattern of business email compromise. A reply may go to the attacker, and a hijacked real mailbox passes every authentication check, so confirm through a separate channel.'),
    mcq('Which record tells receiving servers to refuse mail that fails authentication for a domain?',
      'DMARC with p=reject', ['SPF with ~all', 'DKIM with a new selector', 'An MX record'],
      'DMARC holds the policy for failures. SPF ~all is only a soft fail, DKIM publishes a key, and MX says where to deliver mail for the domain.'),
    mcq('An attacker sends mail from their own server, which passes SPF for attacker.example, while the From line shows your domain. Why does DMARC fail it?',
      'The SPF pass is for a different domain than the one in From, so it does not align', ['SPF never applies to forged messages, so DMARC treats every forged From line as a fail', 'The message has too many recipients', 'DMARC checks only the IP reputation'],
      'DMARC counts a pass only when it is for the same domain the reader sees in the From line. That alignment is what defeats this kind of spoofing.'),
    mcq('A caller claiming to be from the help desk asks a user to read out the code that has just arrived on their phone. What is this?',
      'Vishing', ['Smishing', 'Whaling', 'Typosquatting'],
      'Phishing by voice call is vishing. The attacker is trying to get past MFA by getting the user to hand over the one-time code.'),
  ],
};
