import { LessonBody } from '../../networking.model';
import { decide, exam, h, mcq, p, recap, table, trap, tryIt, words } from '../dsl';

export const IDENTITY_ACCESS: LessonBody = {
  goals: [
    'Run an account\'s life: identity proofing, provisioning, permissions, attestation and deprovisioning',
    'Explain SSO and federation, and what LDAP, SAML and OAuth each do',
    'Tell the access control models apart: mandatory, discretionary, role-based, rule-based and attribute-based',
    'Choose MFA factors and implementations, and set sound password rules',
    'Explain privileged access tools: just-in-time permissions, password vaulting and ephemeral credentials',
  ],
  blocks: [
    recap('The 1.2 module split access into **authentication** (who are you?), **authorization** (what may you do?) and **accounting** (what did you do?). This module is how organizations run that every day for thousands of people and systems: identity and access management (IAM).'),
    words(
      ['Identity', 'The digital record of a person or system, such as a user account'],
      ['Provisioning / deprovisioning', 'Creating an account with the right access when someone joins, and removing it when they leave'],
      ['Least privilege', 'Giving each identity only the access it needs, and no more'],
      ['Single sign-on (SSO)', 'Signing in once to reach many applications'],
      ['Federation', 'Trust between organizations, so a user from one can sign in to another with their home account'],
      ['Identity provider (IdP)', 'The system that checks who a user is and vouches for them to applications'],
      ['Privileged account', 'An account with admin rights, such as a domain administrator'],
      ['Token', 'A device or app that produces one-time codes, or a digital pass an app receives after sign-in'],
    ),

    h('The account life cycle', { objective: '4.6', keep: 'Prove the identity before creating the account. Provision only the access the role needs. Review access regularly (attestation) to catch privilege creep. Deprovision on the day someone leaves.' }),
    table(
      ['Step', 'What happens'],
      [
        ['**Identity proofing**', 'Confirming someone is who they claim before giving them an account, such as checking ID documents or an HR record'],
        ['**Provisioning**', 'Creating the account and giving it the access the role needs, ideally automatically from the HR system'],
        ['**Permission assignments**', 'Following least privilege. People who change jobs often keep their old access as well as the new, which builds up as **privilege creep**'],
        ['**Attestation**', 'Regular access reviews where managers confirm each person still needs every permission they have'],
        ['**Deprovisioning**', 'Disabling the account and removing access when someone leaves, on their last day'],
      ],
    ),
    {
      type: 'sequence', title: 'One employee\'s accounts, joiner to leaver',
      steps: [
        { from: 'HR', to: 'Identity system', label: 'Joiner: R Diaz is hired',
          note: '**Identity proofing**: HR checks ID documents before anything is created. The HR record then triggers **provisioning** of the Sales role: email, CRM, the sales share.' },
        { from: 'Manager', to: 'Identity system', label: 'Mover: transfers to Finance',
          note: 'Finance access is added. The Sales access must be **removed** in the same change, or R Diaz slowly collects both: **privilege creep**.' },
        { from: 'Identity system', to: 'Manager', label: 'Quarterly access review',
          note: '**Attestation**: the Finance manager confirms each person\'s access is still needed. The review finds the old CRM access the mover step missed, and removes it.' },
        { from: 'HR', to: 'Identity system', label: 'Leaver: last day 17:00',
          note: '**Deprovisioning**: at 17:00 the account is disabled, sessions are revoked and MFA devices removed. Mail is kept for the retention period, then deleted.' },
      ],
    },
    trap('An account left enabled after its owner leaves is one of the most common ways in for a disgruntled ex-employee or an attacker. Deprovisioning must be immediate, not "when IT gets around to it".'),

    h('Single sign-on and federation', { objective: '4.6', keep: 'SSO: sign in once, reach many apps. LDAP: the directory of users and groups. SAML: an identity provider sends a signed XML assertion to a web app. OAuth: lets an app act on your behalf with a token, without your password. Federation: trust across organizations.' }),
    p('**Single sign-on** means one sign-in reaches many applications. Fewer passwords means fewer weak or reused ones, and one place to apply MFA and to switch off access. The pieces the exam names:'),
    table(
      ['Technology', 'What it does'],
      [
        ['**LDAP**', 'Lightweight Directory Access Protocol: the way applications look up users, groups and their details in a directory'],
        ['**SAML**', 'Security Assertion Markup Language: after you sign in at the identity provider, it sends the web application a signed XML **assertion** saying who you are. Common for workplace web apps'],
        ['**OAuth**', 'Lets you allow one app to use your data in another without giving it your password, by issuing it a limited **access token**. It is about authorization; OpenID Connect adds sign-in on top of it'],
      ],
    ),
    p('**Federation** extends that trust between organizations. A consultant signs in to a client\'s portal with their own company\'s account, because the client trusts the consultant\'s identity provider. Shared standards such as SAML give the **interoperability** that makes this work across different vendors\' systems.'),
    exam('"Let a printing app read my photos without giving it my password" is **OAuth**. "Staff sign in once to reach the company\'s web apps" is **SSO**, usually with **SAML**. "Partner company users sign in with their own accounts" is **federation**.'),
    tryIt(['sign-in', 'SAML: sign in once, reach web apps'], ['sign-in', 'OAuth 2.0: letting an app act for you'], ['sign-in', 'Practice: which protocol is it?']),

    h('Access control models', { objective: '4.6', keep: 'Mandatory: labels and clearances set by the system. Discretionary: the owner decides. Role-based: access by job role. Rule-based: rules that apply to everyone, such as time of day. Attribute-based: decisions from many attributes. All should follow least privilege.' }),
    table(
      ['Model', 'Who or what decides', 'Example'],
      [
        ['**Mandatory (MAC)**', 'The system, comparing a data label with the user\'s clearance. Users cannot change it', 'A "secret" file only users cleared for secret can open'],
        ['**Discretionary (DAC)**', 'The owner of each file or resource', 'You share a document and choose who can edit it'],
        ['**Role-based**', 'The user\'s job role, which carries a set of permissions', 'Everyone in the "Nurse" role can read patient charts'],
        ['**Rule-based**', 'Rules set by an administrator that apply to everyone', 'A firewall rule list; no sign-ins on weekends'],
        ['**Attribute-based (ABAC)**', 'Many attributes together: user, resource, action and context', 'Managers in sales may edit deals in their own region, from company devices, during work hours'],
      ],
    ),
    p('**Time-of-day restrictions** allow access only at certain times, such as during a shift. **Least privilege** applies to every model: start with no access and add only what is needed.'),
    p('The same file, under each model:'),
    table(
      ['Model', 'Who may open payroll-q3.xlsx'],
      [
        ['**Mandatory**', 'The system labels it Confidential; only users with Confidential clearance or higher, and nobody can change that'],
        ['**Discretionary**', 'The file\'s owner, the payroll manager, shared it with three named people'],
        ['**Role-based**', 'Anyone in the Payroll Clerk role'],
        ['**Rule-based**', 'Anyone allowed, but only between 08:00 and 18:00 on weekdays, a rule that applies to everyone'],
        ['**Attribute-based**', 'Department = Finance AND device = managed AND location = office network'],
      ],
    ),
    trap('Role-based and rule-based share the same initials in some books. **Role**-based is about the job; **rule**-based is about rules that apply to everyone, whatever their job.'),
    tryIt(['access-control', 'Try it: a cloud storage policy'], ['access-control', 'Practice: name the model'], ['accounts', 'File permissions on Linux']),

    h('Multifactor authentication', { objective: '4.6', keep: 'Factors: something you know, have or are, and somewhere you are. MFA needs two different kinds; two passwords is still one factor. Security keys resist phishing best; one-time codes from tokens or apps beat SMS.' }),
    table(
      ['Factor', 'Examples'],
      [
        ['**Something you know**', 'Password, PIN, answer to a security question'],
        ['**Something you have**', 'Phone with an authenticator app, hardware token, security key, smart card'],
        ['**Something you are**', 'Fingerprint, face, iris, voice (biometrics)'],
        ['**Somewhere you are**', 'Location from GPS or IP address, used to allow or challenge a sign-in'],
      ],
    ),
    table(
      ['Implementation', 'How it works'],
      [
        ['**Biometrics**', 'Matches a body feature. Tuned between wrongly accepting strangers and wrongly rejecting the right person'],
        ['**Hard and soft tokens**', 'A device (hard) or an app (soft) that shows a one-time code: a new code every 30 seconds (TOTP, time-based) or a new code each time a button is pressed (HOTP, counter-based)'],
        ['**Security keys**', 'A small device you plug in or tap, which proves itself with public key cryptography. It only answers the real website, so it resists phishing'],
      ],
    ),
    exam('Two things from the **same** factor are not MFA: a password plus a security question is still only "something you know".'),
    tryIt(['accounts', 'Multifactor authentication']),

    h('Passwords and privileged access', { objective: '4.6', keep: 'Long passwords beat complex ones; block reuse and breached passwords. Maximum age forces changes; minimum age stops instant cycling back. Password managers and passwordless sign-in help. For admins: just-in-time access, password vaulting and ephemeral credentials.' }),
    table(
      ['Setting', 'What it controls'],
      [
        ['**Length**', 'The most important rule. Each extra character multiplies the guesses needed'],
        ['**Complexity**', 'Requiring mixed character types. Helps less than length, and pushes people to predictable patterns'],
        ['**Reuse**', 'Blocking recent passwords (password history), so people cannot go back to an old one'],
        ['**Expiration (maximum age)**', 'Forcing a change after a set time. Current guidance changes passwords only when there is a sign of compromise'],
        ['**Age (minimum age)**', 'How long before a password may be changed again, so people cannot cycle through the history straight back to their favorite'],
      ],
    ),
    p('**Password managers** create and store a long, unique password for every site, so people only remember one. **Passwordless** sign-in removes the password altogether, for example with a security key or a passkey unlocked by a fingerprint.'),
    p('Admin accounts get extra protection from **privileged access management** tools:'),
    table(
      ['Tool', 'What it does'],
      [
        ['**Just-in-time permissions**', 'Admin rights are granted only when needed, for a short time, then removed automatically. No standing admin access'],
        ['**Password vaulting**', 'Admin passwords are kept in a secure vault, checked out when needed, logged, and often changed after each use'],
        ['**Ephemeral credentials**', 'Temporary credentials created for one task or session that expire on their own'],
      ],
    ),
    tryIt(['accounts', 'Passwords that hold up'], ['accounts', 'Lock down the admin accounts']),

    h('Identity calls', { objective: '4.6', keep: 'A move removes old access as well as adding new. Two of the same factor is not MFA. Partner staff with their own accounts: federation. Stop people cycling back to an old password: minimum age plus history.' }),
    decide('Fernco\'s identity desk', [
      {
        situation: 'An access review shows a Finance analyst can still open the Sales CRM, from a job they left eight months ago.',
        question: 'What went wrong, and what is the fix?',
        options: [
          { text: 'Privilege creep: remove the old access and fix the mover process', best: true, feedback: 'Right. The move added Finance access without removing Sales access. Remove it, and make moves do both.' },
          { text: 'Nothing: more access helps them work', feedback: 'Access the job does not need breaks least privilege and makes a stolen account more dangerous.' },
          { text: 'Disable the whole account', feedback: 'They still work here and need their Finance access; only the leftover access must go.' },
        ],
      },
      {
        situation: 'A vendor proposes "two-factor" sign-in: a password followed by the answer to a security question.',
        question: 'Is this multifactor authentication?',
        options: [
          { text: 'Yes, because there are two steps', feedback: 'MFA needs two different kinds of factor, not two steps of the same kind.' },
          { text: 'No: both are something you know, so add something you have', best: true, feedback: 'Right. A password and a security answer are both knowledge; add a security key or an authenticator app.' },
          { text: 'Yes, if the security answer is long', feedback: 'Length does not change the kind of factor; it is still something you know.' },
        ],
      },
      {
        situation: 'Staff at a partner company must use Fernco\'s ordering portal, signing in with their own company accounts.',
        question: 'What makes this possible?',
        options: [
          { text: 'Creating Fernco accounts for every partner employee', feedback: 'That works, but Fernco must then manage their joiners and leavers, which is what federation avoids.' },
          { text: 'Sharing one partner login', feedback: 'A shared login gives no accountability and is never removed when someone leaves.' },
          { text: 'Federation between the two organizations', best: true, feedback: 'Right. Fernco trusts the partner\'s identity provider, so partner staff sign in with their own accounts.' },
        ],
      },
      {
        situation: 'Users forced to change passwords every 90 days change it five times in a row, then back to the old one.',
        question: 'Which setting stops this?',
        options: [
          { text: 'A minimum password age, with password history', best: true, feedback: 'Right. History blocks recent passwords, and a minimum age stops people cycling through history in minutes.' },
          { text: 'A shorter maximum age', feedback: 'Forcing changes more often makes people cycle faster, not stop.' },
          { text: 'Longer minimum length', feedback: 'Length makes passwords stronger but does nothing to stop someone going back to an old one.' },
        ],
      },
    ], 'Handle each request at the identity desk.'),
  ],
  check: [
    mcq('A photo printing website wants to read a customer\'s photos from their cloud storage without ever learning the customer\'s password. What should it use?',
      'OAuth', ['LDAP', 'SAML assertions for the printer', 'A shared admin account'],
      'OAuth gives the printing site a limited access token to the photos, without the password.'),
    mcq('Users sign in with a password and then answer a security question. Why is this not multifactor authentication?',
      'Both are something you know', ['Security questions are biometrics', 'There is no time limit on either', 'It needs a security key to count'],
      'MFA needs two different kinds of factor. A password and a security question are both knowledge.'),
    mcq('An employee who moved from finance to sales two years ago can still approve payments. What should have caught this?',
      'Regular access reviews (attestation)', ['Identity proofing at hiring', 'A longer minimum password age', 'Federation with the bank'],
      'Attestation has managers confirm each permission is still needed, which catches privilege creep after a job change.'),
    mcq('Administrators should hold domain admin rights only for the hour they need them, with the rights removed automatically. What is this?',
      'Just-in-time permissions', ['Password vaulting', 'Discretionary access control', 'Time-of-day restrictions'],
      'Just-in-time access grants rights only when needed and removes them afterward, leaving no standing admin access.'),
    mcq('Which access control model lets the owner of a file decide who else can open it?',
      'Discretionary access control', ['Mandatory access control', 'Rule-based access control', 'Role-based access control'],
      'In discretionary access control the owner decides. In mandatory access control the system enforces labels nobody can override.'),
  ],
};
