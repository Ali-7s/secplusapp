import { LessonBody } from '../../networking.model';
import { decide, exam, h, mcq, p, recap, table, trap, tryIt, words } from '../dsl';
import { handsOn, wordsFrom } from '../hands-on';

export const AWARENESS_PROGRAM: LessonBody = {
  goals: [
    'Run phishing campaigns, teach people to spot phishing, and handle reported messages',
    'Recognize risky, unexpected and unintentional behavior',
    'Cover the training topics the exam lists, from policies to remote work',
    'Develop, run, report on and monitor an awareness program',
  ],
  blocks: [
    recap('The 2.2 module covered **social engineering** and the 2.1 module the **insider threat**: attacks aimed at people rather than systems. A security awareness program is the defense: training staff to recognize those attacks, report them and work safely.'),
    words(
      ['Security awareness training', 'Regular teaching that helps staff recognize threats and follow security practices'],
      ['Phishing campaign', 'A planned set of fake phishing emails sent to staff to test and train them'],
      ['Anomalous behavior', 'Activity that differs from what is normal, which may signal an attack or a mistake'],
      ['Situational awareness', 'Paying attention to your surroundings and noticing what is out of place'],
      ['Operations security (OPSEC)', 'Protecting small pieces of information that attackers could combine, such as travel plans or project names'],
      ['Removable media', 'Storage that plugs in, such as Universal Serial Bus (USB) drives and memory cards'],
      ...wordsFrom('awareness', 'Phishing simulation', 'Tailgating', 'Password manager', 'Report rate'),
    ),

    h('Phishing', { objective: '5.6', keep: 'Run phishing campaigns to test and train staff. Teach the signs: urgency, mismatched senders and links, unexpected attachments, requests for credentials or payment. Make reporting easy and thank people who report.' }),
    table(
      ['Part', 'What it involves'],
      [
        ['**Campaigns**', 'Fake phishing emails sent to staff on a schedule. Those who click get short training on the spot, and results are tracked over time'],
        ['**Recognizing a phishing attempt**', 'Teaching the signs: urgency or threats, a sender or link that does not match the real company, unexpected attachments, requests for passwords, payments or gift cards'],
        ['**Responding to reported messages**', 'A one-click report button, a quick reply to the reporter, and the security team checking and removing the same message from every inbox'],
      ],
    ),
    p('This email reached 212 Fernco inboxes. Fernco\'s real domain is fernco.example.'),
    {
      type: 'spot',
      title: 'Spot the phishing signs',
      intro: 'Tap every line that is a **warning sign**, then check. Some lines are fine on purpose.',
      lines: [
        { text: 'From: "Fernco IT Service Desk" <helpdesk@fernco-it-support.example>', issue: { why: 'The display name says Fernco, but the address is a look-alike domain, not fernco.example.', fix: 'Check the real address, not the display name, and report it.' } },
        { text: 'Date: Tue 3 Mar, 09:12', fine: 'An ordinary send time during working hours. Nothing about it is suspicious.' },
        { text: 'Subject: URGENT: your mailbox will be deleted in 2 hours', issue: { why: 'A threat with a short deadline is designed to make you act before you think.', fix: 'Slow down. Real IT notices do not threaten deletion within hours.' } },
        { text: 'Your mailbox has reached its storage limit.', fine: 'IT really does send storage warnings. The topic alone is not the clue; how it asks you to act is.' },
        { text: 'Sign in to keep your messages: https://fernco.example.mail-check.example/login', issue: { why: 'Read the host name from the right, ending just before the first single slash: the real domain is mail-check.example. "fernco.example" is only a decoy at the front.', fix: 'Do not click. Go to the mail portal from your own bookmark.' } },
        { text: 'Attachment: Mailbox_Restore.html', issue: { why: 'A Hypertext Markup Language (HTML) attachment can open a fake sign-in page that sends your password to the attacker.', fix: 'Do not open it. Report the email with the report button.' } },
      ],
    },
    {
      type: 'sequence', title: 'From one report to 212 inboxes cleaned',
      steps: [
        { from: 'A Patel', to: 'SOC', label: '09:14 Report button',
          note: 'Two minutes after the email arrives, A Patel clicks Report. The security operations center (SOC) gets the message with its full headers.' },
        { from: 'SOC', to: 'Mail server', label: '09:20 Confirm and search',
          note: 'The look-alike domain was registered last week. A search finds the same email in 212 inboxes.' },
        { from: 'SOC', to: 'Mail server', label: '09:24 Remove every copy',
          note: 'All 212 copies are pulled from inboxes and the sender domain is blocked. Most people never see it.' },
        { from: 'SOC', to: 'Proxy logs', label: '09:30 Who clicked?',
          note: 'Three people visited the link; one typed a password. That account\'s password is reset and its sessions revoked.' },
        { from: 'SOC', to: 'A Patel', label: '09:40 Thank the reporter',
          note: 'A short reply: "It was phishing, you stopped it reaching 211 colleagues." Thanks make people report again.' },
      ],
    },
    trap('Shaming people who click makes them hide mistakes. The goal is fast **reporting**: a user who clicks and reports at once is far more useful than one who clicks and stays silent.'),
    tryIt(['threat-vectors', 'Try it: which emails are phishing?']),

    h('Recognizing anomalous behavior', { objective: '5.6', keep: 'Risky: knowingly breaking a rule for convenience. Unexpected: outside the person\'s normal pattern of time, place, data or role. Unintentional: an honest mistake. Report all three at once; coach risky and unintentional behavior and fix the defaults; never investigate on your own.' }),
    p('Training teaches staff to sort what they notice into three kinds, because each calls for a different response:'),
    table(
      ['Kind', 'How to tell', 'The right response'],
      [
        ['**Risky**', 'Someone knowingly breaks a rule for convenience, even meaning no harm: turning off antivirus or the virtual private network (VPN), sharing a password or writing it on a note, holding a door for a stranger, copying customer files to a personal cloud account', 'Report it. The fix is coaching plus a proper way to do the job, such as delegated approval instead of a shared password'],
        ['**Unexpected**', 'Activity that does not fit the person\'s normal pattern of time, place, data or role: a payroll clerk opening engineering files at 2 a.m., a facilities worker asking for supplier bank details, a visitor in a restricted area. On your own account: multifactor authentication (MFA) prompts or sent emails you did not start, which mean someone else has your password', 'Deny the prompt or decline the request, and report it to security at once. Do not confront the person or dig into it yourself'],
        ['**Unintentional**', 'An honest mistake: the wrong attachment, the wrong address from autocomplete, a link shared with "anyone with the link", deleting the team\'s shared folder instead of a copy, leaving a laptop unlocked', 'Report it right away, so the damage can be contained. Respond with coaching and safer defaults, such as a warning for outside recipients or links shared inside the company only, not punishment'],
      ],
    ),
    p('**Insider threat** training covers the same signs. A deliberate insider, such as a disgruntled employee, may probe systems unrelated to their job, ask colleagues for their passwords, or send company data to a personal email account. An **unwitting** insider means no harm but is manipulated into helping, such as the employee who plugs a friendly "consultant\'s" laptop into a meeting room network port. Either way, staff report what they saw through the proper channel.'),
    ...handsOn('awareness', 'Spot the anomalous behavior'),

    h('What to train people on', { objective: '5.6', keep: 'Cover policies and handbooks, situational awareness, insider threats, password management, removable media and cables, social engineering, operational security, and safe hybrid and remote work.' }),
    table(
      ['Topic', 'What staff should learn'],
      [
        ['**Policies and handbooks**', 'Where the rules are, such as the acceptable use policy, and that they must follow them'],
        ['**Situational awareness**', 'Noticing tailgaters, people reading screens over shoulders, and strangers asking questions'],
        ['**Insider threat**', 'Warning signs in colleagues, such as copying large amounts of data before leaving, and how to report them confidentially'],
        ['**Password management**', 'Long, unique passwords kept in a password manager, and never sharing them'],
        ['**Removable media and cables**', 'Never plugging in found USB drives or unknown charging cables, which can carry malware. At public charging points, use your own charger in a power outlet, or a **data blocker** that passes power but not data'],
        ['**Social engineering**', 'Pretexting, impersonation and pressure tactics, by email, phone, text or in person'],
        ['**Operational security**', 'Not posting badge photos, travel plans or project names that attackers can piece together'],
        ['**Hybrid and remote work**', 'Securing home Wi-Fi, using the virtual private network (VPN), locking screens and keeping work data off personal devices'],
      ],
    ),
    exam('"A user found a USB drive in the parking lot" points to **removable media** training. "Staff post photos of their badges online" points to **operational security**.'),

    h('Running the program', { objective: '5.6', keep: 'Develop the program from the organization\'s risks, execute it with short, regular and engaging training, take an initial baseline, then report and monitor results on a recurring basis to show improvement.' }),
    p('**Security awareness training** works as a program that never stops, not one slideshow a year:'),
    {
      type: 'flow', direction: 'down',
      caption: 'An awareness program is a cycle, not a one-off course.',
      nodes: [
        { label: 'Development', sub: 'Choose topics from the organization\'s real risks and roles', tone: 'neutral' },
        { label: 'Execution', sub: 'Short, regular sessions, campaigns and reminders, tailored to each role', tone: 'accent' },
        { label: 'Initial reporting', sub: 'A baseline: click rates and report rates before training starts', tone: 'warn' },
        { label: 'Recurring monitoring', sub: 'Track the same measures every month and adjust the program', tone: 'safe' },
      ],
    },
    p('Respond to mistakes with help, not punishment. A **no-blame** policy that thanks people for reporting fast, real mistakes included, gets a click reported in minutes instead of after the weekend.'),
    p('The numbers that matter are the **click rate** (how many fall for a **phishing simulation**, a harmless fake the company sends) going down and the **report rate** (how many report it) going up. Recurring reports show management whether the program is working.'),
    table(
      ['Measure', 'Baseline (January)', 'June', 'December'],
      [
        ['Click rate on simulated phishing', '18%', '9%', '4%'],
        ['Report rate', '7%', '31%', '58%'],
        ['Median time to first report', '47 minutes', '12 minutes', '3 minutes'],
      ],
    ),
    p('Read it this way: falling clicks show people **recognize** phishing; rising reports and faster first reports show they **act**, which is what lets the SOC pull a real phish before most people see it.'),
    ...handsOn('awareness', 'Run the program for a year'),

    h('Program calls', { objective: '5.6', keep: 'Thank people who click and report. Train each role on its own risks. Measure reports as well as clicks. Report anomalous behavior rather than confronting it.' }),
    decide('Fernco\'s awareness desk', [
      {
        situation: 'An employee clicked a real phishing link, then reported it within a minute and admitted the click.',
        question: 'How should security respond?',
        options: [
          { text: 'Report them to human resources (HR) for discipline', feedback: 'Punishing honest reporting teaches people to hide clicks, which is far more dangerous.' },
          { text: 'Thank them, reset their password and check their device', best: true, feedback: 'Right. Fast reporting is the goal; act on the click quickly and thank them so others report too.' },
          { text: 'Send them through the full course again before they can work', feedback: 'They did the most important thing right. Short training on the spot is enough.' },
        ],
      },
      {
        situation: 'Finance staff keep receiving emails that impersonate executives and ask for urgent payments.',
        question: 'What should the program add for them?',
        options: [
          { text: 'Role-based training on payment fraud and verifying requests by phone', best: true, feedback: 'Right. Development starts from each role\'s real risks; finance needs to recognize payment fraud and verify it out of band.' },
          { text: 'The same yearly video everyone watches', feedback: 'Generic content misses the specific attack finance faces. Tailor training to the role.' },
          { text: 'Removable media training', feedback: 'Useful in general, but it does not address payment requests sent by email.' },
        ],
      },
      {
        situation: 'Leadership asks whether the program is working. The click rate fell from 18% to 4%.',
        question: 'Which extra measure best shows people now act on phishing?',
        options: [
          { text: 'The number of training videos watched', feedback: 'Watching a video shows that people attended, not that their behavior changed.' },
          { text: 'The number of emails blocked by the gateway', feedback: 'That measures the filter, not the people the program trains.' },
          { text: 'The report rate and time to first report', best: true, feedback: 'Right. Reporting is the action that lets the SOC respond, so a rising rate shows the program working.' },
        ],
      },
      {
        situation: 'A coworker from marketing asks you to send them the full payroll export "for a project".',
        question: 'What kind of behavior is this, and what should you do?',
        options: [
          { text: 'Unintentional; send it but remind them it is confidential', feedback: 'Sending it would leak payroll data. The request itself is the warning sign.' },
          { text: 'Unexpected; decline and report it through the proper channel', best: true, feedback: 'Right. A request outside someone\'s job is unexpected behavior; decline and report it, without confronting them.' },
          { text: 'Risky; disable their account yourself', feedback: 'Staff should report, not act alone. Security decides what happens to the account.' },
        ],
      },
    ], 'Decide each case at the awareness desk.'),
  ],
  check: [
    mcq('An employee realizes they clicked a link in a suspicious email. What should training tell them to do first?',
      'Report it to the security team right away', ['Delete the email and say nothing', 'Forward it to colleagues as a warning', 'Wait to see if anything happens'],
      'Fast reporting lets the security team contain any damage and remove the email from other inboxes.'),
    mcq('Staff keep posting photos of their ID badges and desks on social media. Which training topic covers this?',
      'Operational security', ['Password management', 'Removable media', 'Phishing campaigns'],
      'Operational security is about not revealing small details, such as badge designs, that attackers can use.'),
    mcq('A security team sends fake phishing emails every month and tracks who clicks and who reports. What is this?',
      'A phishing campaign', ['A penetration test of the mail server', 'An insider threat program', 'A tabletop exercise'],
      'Phishing campaigns send simulated phishing to test and train staff, and track the results.'),
    mcq('Which result best shows an awareness program is working?',
      'Fewer clicks and more reports on simulated phishing', ['More staff complete the yearly course on time', 'The handbook has been updated this year', 'Fewer emails are sent across the company'],
      'Falling click rates and rising report rates show changed behavior, which is the goal.'),
  ],
};
