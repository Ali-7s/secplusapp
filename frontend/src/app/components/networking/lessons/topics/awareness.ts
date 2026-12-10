import { HuntRow, LessonBody } from '../../networking.model';
import { exam, h, hunt, lab, mcq, p, recap, trap, words } from '../dsl';

const WEEK: HuntRow[] = [
  { id: '1', cells: ['1', 'a.khan', 'Signed in from the office at 08:55, as on every weekday'] },
  { id: '2', cells: ['2', 'b.osei', 'Turned off the antivirus because "it slowed down a game installer"'] },
  { id: '3', cells: ['3', 'c.mills', 'Signed in at 03:12 from a country they have never worked from'] },
  { id: '4', cells: ['4', 'd.lund', 'Emailed the payroll spreadsheet to an outside address that autocomplete offered'] },
  { id: '5', cells: ['5', 'e.ross', 'Downloaded 12,000 customer records two days after handing in their notice'] },
  { id: '6', cells: ['6', 'f.ng', 'Keeps their password on a note stuck to the monitor'] },
  { id: '7', cells: ['7', 'g.patel', 'An accountant opened the source code repository for the first time ever'] },
  { id: '8', cells: ['8', 'h.diaz', 'Shared a folder with "anyone with the link" when they meant to share it with one colleague'] },
  { id: '9', cells: ['9', 'i.chen', 'Reported a suspicious email with the report button'] },
  { id: '10', cells: ['10', 'j.berg', 'Printed 20 pages of the public price list'] },
];

export const AWARENESS: LessonBody = {
  goals: [
    'Recognise anomalous behaviour: risky, unexpected and unintentional, and the warning signs of an insider threat',
    'Design an awareness program that lowers clicks and raises reports: onboarding, regular training, simulations and a report button',
    'Choose the training topics that stop real incidents: social engineering, removable media, tailgating, passwords, OPSEC and remote work',
    'See why punishing people who click makes reporting worse',
  ],
  blocks: [
    recap('From topic 13: how to spot a phishing email. From topic 18: an **insider threat** misuses access they were given. This topic is about the people side: teaching staff to spot attacks, and to report them fast.'),
    words(
      ['Security awareness training', 'Teaching staff to recognise and report threats'],
      ['Phishing simulation', 'A harmless fake phishing email sent to staff to practise spotting and reporting'],
      ['Phishing campaign', 'A planned series of simulations, with results tracked over time'],
      ['Anomalous behaviour', 'Activity that differs from a person\'s normal pattern or from policy'],
      ['Situational awareness', 'Noticing what is happening around you, such as someone following you through a door'],
      ['OPSEC', 'Operational security: not giving away useful information, such as in photos and posts'],
      ['Removable media', 'USB sticks, external drives and memory cards'],
      ['Tailgating', 'Following someone through a secure door without using your own badge'],
      ['Password manager', 'An app that creates and stores a different strong password for every site'],
      ['Report rate', 'The share of staff who report a phishing email, real or simulated'],
    ),

    h('Spot the anomalous behaviour', { objective: '5.6', keep: 'Risky behaviour: knowingly weakening security (disabling antivirus, writing passwords down). Unexpected: out of the person\'s normal pattern (03:00 sign-ins, new systems). Unintentional: honest mistakes (wrong recipient, over-sharing). A leaver taking data in bulk is an insider threat warning sign.' }),
    p('The security team reviews a week of flagged activity.'),
    hunt('Flagged activity this week', 'records', ['#', 'User', 'Activity'], WEEK, [
      { ask: 'Pin **risky** behaviour: someone knowingly weakening security.', answer: ['2', '6'],
        hint: 'Look for someone choosing convenience over a security control.',
        why: 'Turning off antivirus or writing a password on a note are deliberate choices that weaken security. Training explains why the control is there.' },
      { ask: 'Pin **unexpected** behaviour: out of the person\'s normal pattern.', answer: ['3', '7'],
        hint: 'Look for a time, place or system that does not fit the person.',
        why: 'A sign-in at 03:12 from a new country, or an accountant in the source code, does not match the person\'s normal pattern. It may be a stolen account, so it needs checking.' },
      { ask: 'Pin **unintentional** behaviour: an honest mistake.', answer: ['4', '8'],
        hint: 'Look for someone who meant to do one thing and did another.',
        why: 'Picking the wrong autocomplete address or the wrong sharing option are mistakes, not malice, but the data is exposed all the same. Training and safer defaults help.' },
      { ask: 'Pin the warning sign of an **insider threat**.', answer: ['5'],
        hint: 'Look for someone who is leaving and taking data with them.',
        why: 'Bulk downloads just after resigning are a classic insider warning sign. Staff should know to report it, and data loss prevention can block it.' },
      { ask: 'Pin the behaviour the program wants **more** of.', answer: ['9'],
        hint: 'Look for someone helping the security team.',
        why: 'Every report gives the security team an early warning. A program succeeds when reporting is easy, quick and thanked.' },
    ], 'Pin the activity each task asks for. Some of it is normal.'),

    h('Run the program for a year', { objective: '5.6', keep: 'Train new hires at once; keep training short and regular, because people forget; practise with phishing simulations; respond to clicks with a quick lesson, not blame; make reporting one click and thank every report; measure click and report rates over time.' }),
    lab('awareness'),
    trap('A low click rate is not the only goal. If staff are afraid to admit a click, they stop reporting, and the security team hears about a real phish hours late.'),
    exam('Awareness programs are developed (written for the organization\'s real risks) and executed (delivered, measured and improved). Reporting is **initial** (at onboarding) and **recurring** (throughout the year).'),
  ],
  check: [
    mcq('After a phishing simulation, which response to the people who clicked BEST improves future reporting?',
      'A short lesson on the spot, with no blame', ['Publishing the names of everyone who clicked', 'A formal HR warning for every click', 'Removing their email access for a week'],
      'Teaching at the moment of the mistake works, and no blame keeps people willing to report. Shaming and punishment teach staff to hide clicks instead.'),
    mcq('Which of these is unintentional anomalous behaviour?',
      'Emailing a file to the wrong person picked by autocomplete', ['Turning off antivirus to install a game', 'Signing in at 03:00 from a new country', 'Copying customer data to a personal drive just before resigning'],
      'An honest mistake is unintentional. Turning off antivirus is risky, an odd sign-in is unexpected, and bulk copying before leaving is an insider warning sign.'),
    mcq('Why should security awareness training be repeated through the year instead of given only at onboarding?',
      'People forget, and attackers change their methods', ['The law requires monthly training everywhere', 'It replaces technical controls such as email filtering', 'Repeating it means phishing simulations are not needed'],
      'Knowledge fades within months, and attacks change. Short, regular training keeps it fresh; it supports technical controls rather than replacing them.'),
    mcq('Which measure BEST shows that a security awareness program is working?',
      'More staff reporting suspicious emails, and sooner', ['More staff passing the yearly training quiz', 'Fewer phishing simulations sent each quarter', 'Fewer emails reaching staff mailboxes'],
      'A rising report rate means people spot phishing and act on it, which gives the security team an early warning. A quiz measures memory, not behaviour.'),
  ],
};
