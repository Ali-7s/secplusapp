import { LessonBody } from '../../networking.model';
import { exam, h, lab, mcq, p, recap, trap, words } from '../dsl';

export const CHANGE_MANAGEMENT: LessonBody = {
  goals: [
    'Read a change request for what is missing: tests, a backout plan, a dependency check or documentation',
    'Decide when a change waits for the maintenance window and when it goes in as an emergency',
    'Keep diagrams, procedures and configuration under version control up to date after every change',
  ],
  blocks: [
    recap('From topic 21: a **procedure** is the numbered steps you follow every time, and a **policy** says what must happen. From Networking lesson 10: hardening changes are **requested, approved, tested and recorded** before they happen. This topic is that process, run by a board.'),
    words(
      ['Change management', 'The process that makes every change to systems requested, assessed, approved, tested and recorded'],
      ['CAB', 'Change advisory board: the group that reviews and approves change requests'],
      ['Owner', 'The person accountable for a change and for undoing it if it goes wrong'],
      ['Stakeholders', 'Everyone the change affects, who must be told or asked first'],
      ['Impact analysis', 'Working out what a change could break or interrupt before approving it'],
      ['Dependencies', 'Other systems that rely on the thing being changed'],
      ['Legacy application', 'An old program, often unsupported, that may only work with old versions of what it depends on'],
      ['Backout plan', 'The tested steps to undo a change and get back to how things were'],
      ['Maintenance window', 'An agreed quiet time, often at night or the weekend, when changes that cause downtime are made'],
      ['Emergency change', 'An urgent change approved quickly, with the paperwork finished afterwards'],
      ['SOP', 'Standard operating procedure: the written steps for a routine task'],
      ['Version control', 'Keeping every version of configs, scripts and documents, so you can see what changed and roll back'],
    ),

    h('Chair the change board', { objective: '1.3', keep: 'Approve complete, low-risk changes. Book restarts into the maintenance window. Send back anything missing tests, a backout plan, a dependency check or documentation, rather than rejecting a needed change. A real emergency goes in now, with the paperwork after.' }),
    p('Six requests reach the board this week. Each form tells you everything you need, if you read every line.'),
    lab('changes'),
    exam('Know why each field is on the form: the **impact analysis** and **dependencies** say what could break, **test results** show it works, the **backout plan** says how to undo it, the **maintenance window** limits who notices, and **documentation** and **version control** keep the next person right.'),
    trap('Service and application **restarts** cause **downtime** even when the change itself is small. That is the usual reason a change belongs in the maintenance window, not how risky it sounds.'),
  ],
  check: [
    mcq('A change to the firewall rules goes wrong and blocks payments. Which part of the change request should have said how to get back quickly?',
      'The backout plan', ['The impact analysis', 'The maintenance window', 'The list of stakeholders'],
      'The backout plan is the tested way to undo a change. The impact analysis predicts what could break, but does not undo anything.'),
    mcq('A tested patch needs the payroll service to restart, which takes it offline for ten minutes. When should it be applied?',
      'In the agreed maintenance window', ['Straight away, since it has been tested', 'Only after the CAB rejects it once', 'At the start of the next working day'],
      'A restart causes downtime, so it goes in the maintenance window, when the fewest people are affected. Testing does not remove the downtime.'),
    mcq('An upgrade to a shared library passed its tests, but a twenty-year-old program stopped working afterwards. What was missed?',
      'Checking the change\'s dependencies', ['A wider maintenance window', 'Version control for the library', 'Approval from the stakeholders'],
      'The old program depended on the old library version. Impact analysis must list what depends on the system being changed, legacy applications above all.'),
    mcq('Why do teams keep firewall and switch configurations in version control?',
      'To see exactly what changed and roll back to a known-good version', ['To stop anyone except the CAB from making changes', 'So that changes no longer need approval', 'To encrypt the configuration files at rest'],
      'Version control keeps every past version with who changed what and when, which makes changes easy to review and to undo.'),
  ],
};
