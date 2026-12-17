import { LessonBody } from '../../networking.model';
import { exam, h, mcq, p, recap, table, trap, words } from '../dsl';

export const AWARENESS_PROGRAM: LessonBody = {
  goals: [
    'Run phishing campaigns, teach people to spot phishing, and handle reported messages',
    'Recognize risky, unexpected and unintentional behavior',
    'Cover the training topics the exam lists, from policies to remote work',
    'Develop, run, report on and monitor an awareness program',
  ],
  blocks: [
    recap('Module 6 covered **social engineering** and module 5 the **insider threat**: attacks aimed at people rather than systems. A security awareness program is the defense: training staff to recognize those attacks, report them and work safely.'),
    words(
      ['Security awareness training', 'Regular teaching that helps staff recognize threats and follow security practices'],
      ['Phishing campaign', 'A planned set of fake phishing emails sent to staff to test and train them'],
      ['Anomalous behavior', 'Activity that differs from what is normal, which may signal an attack or a mistake'],
      ['Situational awareness', 'Paying attention to your surroundings and noticing what is out of place'],
      ['Operational security (OPSEC)', 'Protecting small pieces of information that attackers could combine, such as travel plans or project names'],
      ['Removable media', 'Storage that plugs in, such as USB drives and memory cards'],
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
    trap('Shaming people who click makes them hide mistakes. The goal is fast **reporting**: a user who clicks and reports at once is far more useful than one who clicks and stays silent.'),

    h('Recognizing anomalous behavior', { objective: '5.6', keep: 'Train staff to notice risky behavior (deliberately unsafe), unexpected behavior (out of the ordinary) and unintentional behavior (honest mistakes), and to report it.' }),
    table(
      ['Kind', 'Example'],
      [
        ['**Risky**', 'A colleague disabling antivirus to install unapproved software, or sharing their password'],
        ['**Unexpected**', 'A sign-in prompt nobody asked for, a coworker asking for files outside their job, a visitor in a restricted area'],
        ['**Unintentional**', 'Sending a spreadsheet of customer data to the wrong person, or leaving a laptop unlocked'],
      ],
    ),

    h('What to train people on', { objective: '5.6', keep: 'Cover policies and handbooks, situational awareness, insider threats, password management, removable media and cables, social engineering, operational security, and safe hybrid and remote work.' }),
    table(
      ['Topic', 'What staff should learn'],
      [
        ['**Policies and handbooks**', 'Where the rules are, such as the acceptable use policy, and that they must follow them'],
        ['**Situational awareness**', 'Noticing tailgaters, people reading screens over shoulders, and strangers asking questions'],
        ['**Insider threat**', 'Warning signs in colleagues, such as copying large amounts of data before leaving, and how to report them confidentially'],
        ['**Password management**', 'Long, unique passwords kept in a password manager, and never sharing them'],
        ['**Removable media and cables**', 'Never plugging in found USB drives or unknown charging cables, which can carry malware'],
        ['**Social engineering**', 'Pretexting, impersonation and pressure tactics, by email, phone, text or in person'],
        ['**Operational security**', 'Not posting badge photos, travel plans or project names that attackers can piece together'],
        ['**Hybrid and remote work**', 'Securing home Wi-Fi, using the VPN, locking screens and keeping work data off personal devices'],
      ],
    ),
    exam('"A user found a USB drive in the parking lot" points to **removable media** training. "Staff post photos of their badges online" points to **operational security**.'),

    h('Running the program', { objective: '5.6', keep: 'Develop the program from the organization\'s risks, execute it with short, regular and engaging training, take an initial baseline, then report and monitor results on a recurring basis to show improvement.' }),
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
    p('The numbers that matter are the **click rate** (how many fall for a simulated phish) going down and the **report rate** (how many report it) going up. Recurring reports show management whether the program is working.'),
    {
      type: 'cta', to: '/lessons/awareness', icon: 'touch_app',
      label: 'Practice it hands-on: security awareness',
      note: 'Spot the phish, judge suspicious behavior and plan a training campaign.',
    },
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
