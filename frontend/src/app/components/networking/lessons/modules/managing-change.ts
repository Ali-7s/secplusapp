import { LessonBody } from '../../networking.model';
import { exam, h, mcq, p, recap, table, trap, words } from '../dsl';

export const MANAGING_CHANGE: LessonBody = {
  goals: [
    'Walk a change from request to close, naming who approves it and what each step checks',
    'Explain impact analysis, test results, a backout plan and a maintenance window',
    'Predict the technical side effects of a change: allow lists, downtime, restarts, legacy apps and dependencies',
    'Keep diagrams, policies and procedures up to date, and use version control',
  ],
  blocks: [
    recap('Module 1 called a written rule a **directive** control. **Availability** (module 2) is the goal most changes put at risk, because many outages are caused by a change nobody checked. **Change management** is the process that makes every change safe, approved and recorded.'),
    words(
      ['Change management', 'The process that every change to systems goes through: request, review, approval, testing, scheduling and recording'],
      ['Change advisory board (CAB)', 'The group that reviews and approves change requests'],
      ['Stakeholder', 'Anyone affected by a change, such as the users of a system or the team that supports it'],
      ['Impact analysis', 'Working out what a change could affect and what could go wrong, before approving it'],
      ['Backout plan', 'The tested steps to undo a change if it fails'],
      ['Maintenance window', 'An agreed time, usually quiet hours, when changes may be made'],
      ['Standard operating procedure (SOP)', 'Written steps for a routine task, done the same way every time'],
      ['Dependency', 'Something a system needs in order to work, such as a database or another service'],
      ['Version control', 'A system that records every version of a file, who changed it and why, so any version can be restored'],
    ),

    h('The change process', { objective: '1.3', keep: 'Every change has an owner, a request with an impact analysis and test results, CAB approval, a backout plan and a maintenance window. Stakeholders are told before it happens.' }),
    p('A change, such as patching a server, adding a firewall rule or upgrading an app, goes through the same steps every time:'),
    {
      type: 'flow', direction: 'down',
      caption: 'One change, from request to close.',
      nodes: [
        { label: 'Request', sub: 'The owner describes the change, why it is needed and its risk', tone: 'neutral' },
        { label: 'Impact analysis', sub: 'What could it affect? What breaks if it fails? Who are the stakeholders?', tone: 'neutral' },
        { label: 'Test', sub: 'Try it outside production first and attach the test results', tone: 'neutral' },
        { label: 'Approve', sub: 'The CAB approves, rejects or sends it back for more work', tone: 'accent' },
        { label: 'Implement', sub: 'In the maintenance window, with the backout plan ready', tone: 'warn' },
        { label: 'Verify and document', sub: 'Check it worked, update diagrams and records, close the request', tone: 'safe' },
      ],
    },
    table(
      ['Part of the process', 'Why it matters for security'],
      [
        ['**Approval process**', 'Nobody changes production alone. The CAB reviews risk, timing and conflicts with other changes'],
        ['**Ownership**', 'One named person is responsible for the change and answers for it if something goes wrong'],
        ['**Stakeholders**', 'The people affected are consulted and told, so an outage is never a surprise'],
        ['**Impact analysis**', 'Finds what the change could break, including security controls it might weaken'],
        ['**Test results**', 'Evidence the change works, from a test environment, before it touches production'],
        ['**Backout plan**', 'A tested way back if the change fails, so a failure becomes a short outage, not a long one'],
        ['**Maintenance window**', 'Changes happen when the fewest people are affected, with the right staff on hand'],
        ['**Standard operating procedure**', 'Routine, low-risk changes follow a fixed, pre-approved procedure instead of going to the board each time'],
      ],
    ),
    exam('An **emergency change**, such as patching a flaw that is being attacked right now, can be approved quickly by a smaller group and reviewed by the full board afterward. It still gets recorded.'),

    h('Technical implications', { objective: '1.3', keep: 'Check what a change touches: allow and deny lists, activities restricted to the window, downtime, service and application restarts, legacy applications and dependencies.' }),
    p('Before approving a change, the team works out what it will do to the systems around it:'),
    table(
      ['Implication', 'What to check'],
      [
        ['**Allow lists and deny lists**', 'A new app or server may need adding to an allow list (only listed items are permitted) or may be blocked by a deny list. Missing this breaks the change, or opens a hole if someone widens the list carelessly'],
        ['**Restricted activities**', 'The change must do only what was approved. Extra "while I am in there" work is not allowed'],
        ['**Downtime**', 'How long the system will be unavailable, and whether that fits the maintenance window'],
        ['**Service and application restarts**', 'Many changes only take effect after a restart, which drops users and can fail to come back up'],
        ['**Legacy applications**', 'Old software may not work with a new version, protocol or setting, and nobody may remember how it works'],
        ['**Dependencies**', 'Restarting a database takes down every app that uses it. Map what depends on what before scheduling'],
      ],
    ),
    trap('A change that "only" restarts a shared service is still a change with downtime. The dependencies decide how big the impact really is.'),

    h('Documentation and version control', { objective: '1.3', keep: 'After every change, update the network diagrams and any policies and procedures it affects. Version control keeps every version of configs and documents, with who changed what, so you can compare and roll back.' }),
    p('A change is not finished until the records match reality. **Network diagrams** must show the new server or rule, or the next person troubleshoots from a wrong picture. **Policies and procedures** must change when the way work is done changes. Out-of-date documents are a security problem: responders trust them during an incident.'),
    p('**Version control** keeps every version of a file, such as a firewall configuration, a script or a procedure, with who changed it, when and why. It lets the team compare versions to see exactly what changed, and roll back to the last good one, which makes it a natural part of a backout plan.'),
    {
      type: 'cta', to: '/lessons/change-management', icon: 'touch_app',
      label: 'Practice it hands-on: chair the change board',
      note: 'Approve, schedule, send back or reject a week of change requests and see what your decisions cause.',
    },
  ],
  check: [
    mcq('A firewall upgrade fails during the maintenance window. What lets the team return to the working setup quickly?',
      'The backout plan', ['The impact analysis', 'The stakeholder list', 'The approval record'],
      'The backout plan is the tested way to undo the change. The impact analysis predicted the risk, but it does not undo anything.'),
    mcq('Before approving a database upgrade, the board asks which applications will stop working while it restarts. What are they checking?',
      'Dependencies', ['Restricted activities', 'Version control', 'Legacy applications'],
      'Applications that need the database to work depend on it, so its restart takes them down too.'),
    mcq('Resetting a user\'s password follows the same fixed steps every time and does not go to the change board. What makes this acceptable?',
      'It is a routine change covered by a standard operating procedure', ['It is an emergency change approved afterward', 'It has no stakeholders who need to be told', 'It is too small to need any record at all'],
      'Routine, low-risk work follows a pre-approved standard operating procedure, so it does not need the board each time. It is still recorded.'),
    mcq('After a change, a technician compares this week\'s router configuration with last week\'s to see exactly what changed. What makes this possible?',
      'Version control', ['A maintenance window', 'An impact analysis', 'A deny list'],
      'Version control keeps each version of the file, so any two can be compared and the old one restored.'),
  ],
};
