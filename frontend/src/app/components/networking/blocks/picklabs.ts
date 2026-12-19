import { PickKind } from '../networking.model';
import { PickLabDef, PickVerdict } from './picklab';

/** Every event in the run was stopped, caught or handled. */
const allOk = (def: { events: { id: string }[] }, v: (id: string) => PickVerdict) => def.events.every(e => v(e.id) !== 'missed');

/** 4.3: how flaws are found, from code analysis to threat feeds, people and a rescan. */
const FLAWS: PickLabDef = {
  title: 'Find the flaws first', icon: 'bug_report', aria: 'Vulnerability finding lab',
  intro: 'Choose how the shop finds flaws this year, then run it.',
  run: { label: 'Run the year', icon: 'calendar_month' },
  budget: 67,
  panels: [
    { name: 'Scanning and code', options: [
      { id: 'scan', name: 'Credentialed vulnerability scan', sub: 'signs in to every server each month and checks installed versions', cost: 10 },
      { id: 'sast', name: 'Static code analysis', sub: 'reads the shop\'s source code in every build', cost: 10 },
      { id: 'dast', name: 'Dynamic analysis', sub: 'probes the running staging site from outside, as an attacker would', cost: 10 },
      { id: 'sca', name: 'Package monitoring', sub: 'lists every open-source package in the build and watches for new flaws in them', cost: 5 },
      { id: 'sbom', name: 'Software bill of materials (SBOM) from suppliers', sub: 'every supplier lists the components and versions inside the software it delivers', cost: 2 },
    ] },
    { name: 'Threat feeds', options: [
      { id: 'osint', name: 'Open-source intelligence (OSINT)', sub: 'public advisories, vulnerability databases and researchers\' posts', cost: 0 },
      { id: 'isac', name: 'Information-sharing organization for retailers', sub: 'members report what is hitting them the same day', cost: 5 },
      { id: 'dark', name: 'Dark web monitoring', sub: 'watches criminal forums and markets for your company\'s data', cost: 10 },
    ] },
    { name: 'People', options: [
      { id: 'pentest', name: 'Penetration test in May', sub: 'a team attacks the shop for two weeks under rules of engagement', cost: 25 },
      { id: 'bounty', name: 'Bug bounty program', sub: 'outside researchers who report flaws responsibly are paid for each one', cost: 10 },
    ] },
    { name: 'After a fix', options: [
      { id: 'rescan', name: 'Rescan to validate every fix', sub: 'scan again to confirm the flaw is really gone', cost: 2 },
    ] },
  ],
  events: [
    {
      id: 'secret', when: 'February', what: 'A developer commits a cloud access key into a settings file in the shop\'s code.',
      rules: [{ needs: ['sast'], verdict: 'stopped', text: 'Static analysis found the key in the code and failed the build. It never shipped, and the key was replaced.' }],
      missed: 'The key shipped and sat in the code until a copy of it leaked in May. Dynamic analysis and scans test running systems; only reading the code finds a secret written in it.',
    },
    {
      id: 'library', when: 'March', what: 'A critical flaw is published in an open-source logging package built into the shop.',
      rules: [{ needs: ['sca'], verdict: 'caught', text: 'Package monitoring matched the new CVE to the version in your build that morning, and the package was updated the same day.' }],
      missed: 'Nobody knew the shop included that package. Static analysis checks your own code, and the server scan cannot see inside the packages bundled into the application.',
    },
    {
      id: 'admin', when: 'April', what: 'A new release leaves the admin page open without signing in, because of a server setting.',
      rules: [
        { needs: ['dast'], verdict: 'stopped', text: 'Dynamic analysis requested every staging page without signing in, and the admin page answered. The release was held until it was fixed.' },
        { needs: ['pentest'], verdict: 'caught', text: 'The penetration testers found the open admin page in May, a month after it went live.' },
      ],
      missed: 'The page went live open to anyone. The code itself was fine, so static analysis passed it: the mistake only shows when the site runs.',
    },
    {
      id: 'plugin', when: 'May', what: 'A researcher publicly posts details of a flaw in the booking plugin on the marketing site, which an agency hosts outside your scans.',
      rules: [{ needs: ['osint'], verdict: 'caught', text: 'The post reached your public feeds that week, and marketing updated the plugin before anyone used the flaw.' }],
      missed: 'Nobody was watching public advisories. Six weeks later the marketing site was defaced through the plugin.',
    },
    {
      id: 'vpn', when: 'June', what: 'Attackers start breaking into one brand of VPN appliance, the brand you use. The vendor\'s advisory comes out nine days later.',
      rules: [
        { needs: ['isac'], verdict: 'caught', text: 'Other retailers in your information-sharing group reported attacks on day one. You took the VPN\'s admin page off the internet that afternoon.' },
        { needs: ['osint'], verdict: 'missed', text: 'Your public feeds carried the vendor\'s advisory on day nine, but attackers had been in since day three. Public sources only know what has been published; peers share what is happening now.' },
      ],
      missed: 'With no threat feed at all, you only found out in August, when the VPN started behaving strangely.',
    },
    {
      id: 'creds', when: 'July', what: 'A criminal forum offers 40 of your staff\'s email addresses and passwords, taken from a breached supplier site where they reused them.',
      rules: [{ needs: ['dark'], verdict: 'caught', text: 'Dark web monitoring spotted the list the day it went on sale. All 40 passwords were reset before anyone used them.' }],
      missed: 'Nobody saw the sale. Two weeks later, one of the passwords opened a staff mailbox.',
    },
    {
      id: 'logic', when: 'August', what: 'Customers discover that the refund page, unchanged for years, refunds the same order twice if you click quickly.',
      rules: [
        { needs: ['bounty'], verdict: 'caught', text: 'A researcher had reported it through the bug bounty program in March and was paid $2,000. It was fixed the next day.' },
        { needs: ['pentest'], verdict: 'caught', text: 'The penetration testers had tried refunding twice in May, it worked, and it was fixed before customers noticed.' },
      ],
      missed: 'Scanners and code analysis look for known kinds of mistakes, and this one was in the business rules. Customers found it first, and it cost $30,000 in double refunds.',
    },
    {
      id: 'patch', when: 'September', what: 'Both file servers have been missing a critical patch since spring.',
      rules: [
        { needs: ['scan', 'rescan'], verdict: 'caught', text: 'The scan found the missing patch. After it was installed, the rescan showed one server still unpatched because the install had failed, so it was redone.' },
        { needs: ['scan'], verdict: 'missed', text: 'The scan found the missing patch, and the ticket was closed once it was installed. Nobody rescanned, so nobody saw that the install had failed on one server, which stayed open.' },
      ],
      missed: 'Nothing checked the servers\' installed versions, so the missing patch was never noticed.',
    },
    {
      id: 'tills', when: 'October', what: 'A critical flaw is published in a compression library. Is it inside the till software a supplier installed in every shop?',
      rules: [{ needs: ['sbom'], verdict: 'caught', text: 'The supplier\'s SBOM listed the library and its version. Within minutes you knew the tills were affected and asked the supplier for its fix.' }],
      missed: 'The tills are the supplier\'s product, not your build, so package monitoring could not see inside them. It took three weeks to get an answer out of the supplier.',
    },
  ],
  verdicts: { stopped: 'stopped before release', caught: 'found in time', missed: 'missed' },
  tally: 'found in time',
  missions: [
    { id: 'build', text: 'Stop the leaked key before it ships' },
    { id: 'feeds', text: 'Hear about the VPN attacks before the vendor\'s advisory' },
    { id: 'logic', text: 'Find the flaw no scanner can' },
    { id: 'verify', text: 'Prove the file server patch really worked' },
    { id: 'perfect', text: 'Find all nine in time for $67k or less' },
  ],
  check: (on, v, cost) => [
    ...(v('secret') === 'stopped' ? ['build'] : []),
    ...(v('vpn') === 'caught' ? ['feeds'] : []),
    ...(v('logic') === 'caught' ? ['logic'] : []),
    ...(v('patch') === 'caught' ? ['verify'] : []),
    ...(allOk(FLAWS, v) && cost <= 67 ? ['perfect'] : []),
  ],
  win: 'Each method looks in a different place: static analysis reads the code, dynamic analysis tests the running site, package monitoring watches other people\'s code in your build, a supplier\'s SBOM shows what is inside software you buy, scans check servers, threat feeds bring news from outside, people find flaws in the business logic, and a rescan proves the fix.',
};

/** 4.5: web filters, FIM, UBA, DLP, Group Policy, SELinux and NAC, each seeing a different place. */
const TOOLS: PickLabDef = {
  title: 'Switch on the security tools', icon: 'security', aria: 'Enterprise security tools lab',
  intro: 'Choose the tools for a 400-person company, then run the week.',
  run: { label: 'Run the week', icon: 'play_arrow' },
  budget: 110,
  panels: [
    { name: 'Web filtering', options: [
      { id: 'agent', name: 'Agent-based web filter', sub: 'runs on each laptop and filters wherever it is', cost: 15 },
      { id: 'proxy', name: 'Central proxy web filter', sub: 'filters all web traffic on the office network by category and reputation', cost: 10 },
      { id: 'dns', name: 'DNS filtering', sub: 'the office resolver refuses to look up known malicious domains', cost: 5 },
    ] },
    { name: 'Watching systems and data', options: [
      { id: 'fim', name: 'File integrity monitoring (FIM)', sub: 'alerts when protected files on servers change', cost: 10 },
      { id: 'uba', name: 'User behavior analytics (UBA)', sub: 'learns each account\'s normal activity and flags big changes', cost: 20 },
      { id: 'dlp', name: 'Data loss prevention (DLP)', sub: 'spots sensitive data in email and uploads and blocks it leaving', cost: 15 },
      { id: 'unread', name: 'DLP: hold files it cannot read', sub: 'outgoing encrypted ZIPs and other files DLP cannot inspect wait in quarantine until someone checks them', cost: 0 },
    ] },
    { name: 'Detection and response', one: true, options: [
      { id: 'av', name: 'Antivirus only', cost: 0 },
      { id: 'edr', name: 'EDR', sub: 'endpoint detection and response: records what happens on each laptop and server, and can isolate one', cost: 15 },
      { id: 'xdr', name: 'XDR', sub: 'extended detection and response: EDR plus email, network and cloud sign-ins, linked into one view', cost: 25 },
    ] },
    { name: 'Operating systems and network', options: [
      { id: 'gpo', name: 'Group Policy baseline', sub: 'pushes the same settings to every Windows PC from the directory', cost: 2 },
      { id: 'selinux', name: 'SELinux in enforcing mode', sub: 'confines each Linux service to the files and actions it needs', cost: 3 },
      { id: 'nac', name: 'Network access control (802.1X)', sub: 'checks each device before a network port lets it in', cost: 15 },
    ] },
  ],
  events: [
    {
      id: 'home', when: 'Monday', what: 'A home worker clicks a link in an email to a phishing site registered yesterday.',
      rules: [{ needs: ['agent'], verdict: 'stopped', text: 'The filter agent on the laptop blocked the site as newly registered, even on home Wi-Fi.' }],
      missed: 'At home the laptop used the home router, so the office proxy and resolver never saw the request. Only an agent on the device filters wherever it goes.',
    },
    {
      id: 'office', when: 'Monday', what: 'In the office, staff browse gambling sites, and one of them serves malware through its adverts.',
      rules: [
        { needs: ['proxy'], verdict: 'stopped', text: 'The proxy blocked the gambling category for everyone in the office.' },
        { needs: ['agent'], verdict: 'stopped', text: 'The agent on each laptop blocked the gambling category, in the office as anywhere else.' },
      ],
      missed: 'Nothing blocked sites by category. DNS filtering on its own refuses only known malicious domains, and these sites were not on its list.',
    },
    {
      id: 'guest', when: 'Tuesday', what: 'A visiting auditor\'s laptop on the office guest Wi-Fi browses to a site known for spreading malware.',
      rules: [
        { needs: ['dns'], verdict: 'stopped', text: 'The office resolver refused to look up the known malicious domain.' },
        { needs: ['proxy'], verdict: 'stopped', text: 'The proxy filters everything on the office network, agent or not, and blocked the site by its reputation.' },
      ],
      missed: 'The auditor\'s laptop runs no agent of yours, and nothing on the network filtered it.',
    },
    {
      id: 'c2', when: 'Tuesday', what: 'Malware on a Linux file server looks up its command server\'s domain and connects straight to it, not through any proxy.',
      rules: [{ needs: ['dns'], verdict: 'stopped', text: 'The office resolver refused to look up the known command domain, so the malware never reached its controller.' }],
      missed: 'Web filters only see browsing that passes through them, and the server has no agent. The lookup worked, and the malware got its orders.',
    },
    {
      id: 'page', when: 'Wednesday', what: 'An attacker changes the shop\'s checkout page on the web server so that it copies card numbers to their own site.',
      rules: [{ needs: ['fim'], verdict: 'caught', text: 'File integrity monitoring saw the checkout page change outside a release and alerted within minutes. The page was restored.' }],
      missed: 'The page is a file the web server is meant to serve, so even SELinux allows it, and nothing noticed. Cards were copied for three weeks.',
    },
    {
      id: 'resize', when: 'Wednesday', what: 'A flaw in the image-resizing service on a Linux server lets an attacker run commands as that service.',
      rules: [{ needs: ['selinux'], verdict: 'stopped', text: 'SELinux kept the service to its own folders. When the attacker tried to read other apps\' settings and start a shell, the system refused.' }],
      missed: 'The service could read anything its account could, including another app\'s settings file with a database password in it.',
    },
    {
      id: 'insider', when: 'Thursday', what: 'A sales manager who has resigned exports 30 times their usual number of customer records, using their own normal access.',
      rules: [{ needs: ['uba'], verdict: 'caught', text: 'User behavior analytics flagged the jump against the account\'s own normal. HR and IT stepped in before the last day.' }],
      missed: 'Every export was allowed, so no rule fired. Only a baseline of what this account normally does shows the change.',
    },
    {
      id: 'email', when: 'Thursday', what: 'An employee emails a spreadsheet of 2,000 card numbers to their personal address to finish work at home.',
      rules: [{ needs: ['dlp'], verdict: 'stopped', text: 'DLP recognized the card number patterns, blocked the email and told the employee why.' }],
      missed: 'The email left the company. Web filters and file monitoring do not look inside outgoing mail for sensitive data.',
    },
    {
      id: 'zip', when: 'Thursday', what: 'Another employee emails the full customer list to a personal address, inside a password-protected ZIP.',
      rules: [
        { needs: ['dlp', 'unread'], verdict: 'stopped', text: 'DLP could not read inside the encrypted ZIP, so it held the email. Security checked with the sender, who had no reason to send it, and it never left.' },
        { needs: ['dlp'], verdict: 'missed', text: 'DLP logged "attachment could not be inspected: encrypted" and let the email go. It can only match what it can read, so encryption walked straight past every rule.' },
      ],
      missed: 'Nothing looked inside outgoing mail, and the list left the company.',
    },
    {
      id: 'chain', when: 'Friday', what: 'A phishing email lands, a laptop runs an odd script an hour later, and that evening the same account signs in to the cloud from abroad. Each on its own looks minor.',
      rules: [
        { needs: ['xdr'], verdict: 'caught', text: 'XDR pulled the email, the laptop\'s activity and the cloud sign-in into one incident, isolated the laptop and locked the account before anything was taken.' },
        { needs: ['edr'], verdict: 'missed', text: 'EDR saw the script on the laptop and rated it low. It cannot see email or cloud sign-ins, so nobody linked the three, and the attacker downloaded the sales team\'s files.' },
      ],
      missed: 'Antivirus knew none of the files, and nothing linked the email, the laptop and the sign-in. The attacker downloaded the sales team\'s files.',
    },
    {
      id: 'usb', when: 'Friday', what: 'USB sticks left in the car park are plugged into three office PCs.',
      rules: [{ needs: ['gpo'], verdict: 'stopped', text: 'The Group Policy baseline blocks USB storage on every Windows PC, so the sticks never opened.' }],
      missed: 'The sticks opened and ran their script. One setting pushed to every PC from the directory would have blocked them.',
    },
    {
      id: 'port', when: 'Friday', what: 'A visitor plugs a laptop into a network port in a meeting room.',
      rules: [{ needs: ['nac'], verdict: 'stopped', text: 'The port asked the laptop for credentials it did not have, and kept it off the office network.' }],
      missed: 'The port gave the visitor\'s laptop a full office connection.',
    },
  ],
  verdicts: { stopped: 'blocked', caught: 'caught', missed: 'missed' },
  tally: 'blocked or caught',
  missions: [
    { id: 'home', text: 'Protect the laptop at home' },
    { id: 'web', text: 'Stop all four web and DNS threats' },
    { id: 'page', text: 'Catch the changed checkout page' },
    { id: 'insider', text: 'Spot the insider who never broke a rule' },
    { id: 'zip', text: 'Stop the customer list that DLP cannot read' },
    { id: 'chain', text: 'Link the email, the laptop and the cloud sign-in into one incident' },
    { id: 'perfect', text: 'Block or catch all twelve for $110k or less' },
  ],
  check: (on, v, cost) => [
    ...(v('home') === 'stopped' ? ['home'] : []),
    ...(['home', 'office', 'guest', 'c2'].every(id => v(id) === 'stopped') ? ['web'] : []),
    ...(v('page') === 'caught' ? ['page'] : []),
    ...(v('insider') === 'caught' ? ['insider'] : []),
    ...(v('zip') === 'stopped' ? ['zip'] : []),
    ...(v('chain') === 'caught' ? ['chain'] : []),
    ...(allOk(TOOLS, v) && cost <= 110 ? ['perfect'] : []),
  ],
  win: 'Each tool sees one place: an agent goes with the laptop, a proxy covers the office network, DNS filtering covers every lookup, FIM watches files, UBA learns normal behaviour, DLP watches data leaving but must decide what to do with files it cannot read, XDR links evidence from endpoints, email and the cloud into one incident, Group Policy and SELinux lock down the operating system, and NAC guards the ports.',
};

/** 4.6: privileged access management tools, plus the people processes around accounts. */
const PAM: PickLabDef = {
  title: 'Lock down the admin accounts', icon: 'admin_panel_settings', aria: 'Privileged access lab',
  intro: 'Set up how admin access works, then run the quarter.',
  run: { label: 'Run the quarter', icon: 'play_arrow' },
  panels: [
    { name: 'Admin rights', one: true, options: [
      { id: 'standing', name: 'Standing rights', sub: 'IT staff are domain admins all the time' },
      { id: 'jit', name: 'Just-in-time elevation', sub: 'admins request rights for a task, a second admin approves, and the rights go after four hours' },
    ] },
    { name: 'Shared admin passwords', one: true, options: [
      { id: 'sheet', name: 'In a shared spreadsheet' },
      { id: 'monthly', name: 'In a password vault, changed monthly', sub: 'every checkout is logged' },
      { id: 'vault', name: 'In a password vault, changed after every checkout', sub: 'every checkout is logged' },
    ] },
    { name: 'Scripts and emergencies', options: [
      { id: 'ephemeral', name: 'Ephemeral credentials for scripts', sub: 'jobs fetch a token that expires after 15 minutes' },
      { id: 'glass', name: 'Break-glass account', sub: 'an emergency admin account sealed in the safe; any use alerts security' },
    ] },
    { name: 'When someone leaves', one: true, options: [
      { id: 'delete', name: 'Delete their accounts', sub: 'mailbox and files go with them' },
      { id: 'disable', name: 'Disable their accounts and end their sessions', sub: 'signed-in apps and tokens stop working; nothing is deleted until legal agrees' },
    ] },
    { name: 'Joiners, movers and leavers', options: [
      { id: 'hr', name: 'Deprovisioning driven by HR', sub: 'leaving the HR system starts the leaver steps within the hour' },
      { id: 'review', name: 'Quarterly access reviews', sub: 'managers attest to each person\'s access, and anything not confirmed is removed' },
      { id: 'proof', name: 'Identity proofing at the help desk', sub: 'callers are verified by calling back the number in their HR record before any reset' },
    ] },
  ],
  events: [
    {
      id: 'phish', when: 'Week 1', what: 'A help-desk admin is phished, and the attacker signs in as them at 21:00.',
      rules: [{ needs: ['jit'], verdict: 'stopped', text: 'At 21:00 the account held no admin rights. Elevation needed a second admin\'s approval, which the attacker could not get.' }],
      missed: 'The account was a domain admin all the time, so the attacker had full control within minutes.',
    },
    {
      id: 'fired', when: 'Week 2', what: 'An employee is dismissed on Friday afternoon. On Saturday they open work email on their phone, which is still signed in.',
      rules: [
        { needs: ['hr', 'disable'], verdict: 'stopped', text: 'HR ended the employment on Friday. Within the hour the account was disabled and its sessions and tokens revoked, so the phone\'s mail app was signed out too.' },
        { needs: ['hr', 'delete'], verdict: 'stopped', text: 'HR ended the employment on Friday, and within the hour the account was deleted, sessions and all.' },
        { needs: ['review'], verdict: 'missed', text: 'The next access review is two months away. Reviews catch access that has drifted, not someone who left yesterday.' },
      ],
      missed: 'Nobody told IT, and the phone was still reading work email on Saturday.',
    },
    {
      id: 'leaver', when: 'Week 3', what: 'An admin who left last week still remembers the shared root password for the database servers.',
      rules: [
        { needs: ['vault'], verdict: 'stopped', text: 'The vault changed the root password after every checkout, so the one they remembered had stopped working days ago.' },
        { needs: ['monthly'], verdict: 'missed', text: 'The vault changes the password monthly, and the next change was two weeks away. It still worked.' },
        { needs: ['hr'], verdict: 'missed', text: 'Their own account was disabled when they left, but the shared root password belongs to no one, and it had not changed.' },
      ],
      missed: 'The password in the spreadsheet had not changed in two years, and it still worked.',
    },
    {
      id: 'lawsuit', when: 'Week 4', what: 'The dismissed employee sues, saying they were never warned. Legal asks for their mailbox.',
      rules: [
        { needs: ['hr', 'delete'], verdict: 'missed', text: 'The account was deleted on Friday, and the mailbox with it, including the three written warnings their manager had sent. Disable leavers\' accounts; delete only when legal agrees.' },
        { needs: ['hr', 'disable'], verdict: 'caught', text: 'The account was disabled, not deleted, so the mailbox and the three written warnings were all still there.' },
        { needs: [], verdict: 'caught', text: 'Nobody had removed the account, so the mailbox was still there. The same delay let them read email on Saturday.' },
      ],
      missed: 'The mailbox was gone.',
    },
    {
      id: 'audit', when: 'Week 5', what: 'An auditor asks who used the root account on 12 March, and why.',
      rules: [
        { needs: ['vault'], verdict: 'caught', text: 'The vault\'s checkout log named the admin, the time and the change ticket.' },
        { needs: ['monthly'], verdict: 'caught', text: 'The vault\'s checkout log named the admin, the time and the change ticket.' },
      ],
      missed: 'Everyone uses the same root password, so the logs only say "root". Nobody can tell who it was.',
    },
    {
      id: 'script', when: 'Week 6', what: 'A copy of a backup script, with the admin credential it uses, turns up on a public code-sharing site.',
      rules: [{ needs: ['ephemeral'], verdict: 'stopped', text: 'The script fetches a token that lasts 15 minutes. The copy held one that had expired weeks ago.' }],
      missed: 'The password in the script never expired, and it worked on every server.',
    },
    {
      id: 'contractor', when: 'Week 8', what: 'A contractor\'s project ended in January, but their account can still open the finance share.',
      rules: [
        { needs: ['review'], verdict: 'stopped', text: 'In the quarterly review, the manager did not confirm the contractor\'s access, so it was removed.' },
        { needs: ['hr'], verdict: 'missed', text: 'Contractors are not in the HR system, so deprovisioning driven by HR never saw them leave.' },
      ],
      missed: 'Nobody checks who still has access, so it stayed open.',
    },
    {
      id: 'cfo', when: 'Week 10', what: 'A caller who sounds like the CFO asks the help desk to reset their password at once, from an airport.',
      rules: [{ needs: ['proof'], verdict: 'stopped', text: 'The help desk called back on the number in the HR record. The real CFO was at their desk and had not called.' }],
      missed: 'The help desk reset it, and the caller took over the CFO\'s mailbox.',
    },
    {
      id: 'night', when: 'Week 12', what: 'At 03:00 the identity system is down and a database needs an emergency fix. The usual approver is asleep.',
      rules: [
        { needs: ['glass'], verdict: 'caught', text: 'The on-call admin opened the break-glass account from the safe. Its use alerted security, and its password was changed afterwards.' },
        { needs: ['jit'], verdict: 'missed', text: 'Just-in-time access needs a working approval system, and there was no emergency account. The fix waited until 08:00.' },
        { needs: [], verdict: 'caught', text: 'Standing admin rights meant the fix went in at once. That same convenience is what the phished admin handed to an attacker.' },
      ],
      missed: 'The fix waited until morning.',
    },
  ],
  verdicts: { stopped: 'stopped', caught: 'handled', missed: 'went wrong' },
  tally: 'stopped or handled',
  missions: [
    { id: 'standing', text: 'Keep the phished admin from getting admin rights' },
    { id: 'shared', text: 'Lock out the leaver who remembers the shared password' },
    { id: 'who', text: 'Tell the auditor who used root' },
    { id: 'night', text: 'Fix the 03:00 emergency with just-in-time access on' },
    { id: 'perfect', text: 'Get through all nine' },
  ],
  check: (on, v) => [
    ...(v('phish') === 'stopped' ? ['standing'] : []),
    ...(v('leaver') === 'stopped' ? ['shared'] : []),
    ...(v('audit') === 'caught' ? ['who'] : []),
    ...(on.includes('jit') && v('night') === 'caught' ? ['night'] : []),
    ...(allOk(PAM, v) ? ['perfect'] : []),
  ],
  win: 'Just-in-time rights leave nothing to steal between tasks, a vault that changes passwords after each use logs who used them, ephemeral credentials expire before they leak, a break-glass account covers the emergency, and HR events, access reviews and identity proofing keep only the right people in. Disable leavers\' accounts and revoke their sessions at once, rather than deleting them.',
};

/** 1.4: where keys live (TPM, HSM, KMS, secure enclave, escrow) and the level of encryption. */
const KEYHOME: PickLabDef = {
  title: 'Where do the keys live?', icon: 'vpn_key', aria: 'Key storage lab',
  intro: 'Choose how each asset is encrypted and where its key is kept, then run the year.',
  run: { label: 'Run the year', icon: 'calendar_month' },
  panels: [
    { name: 'Sales laptops', one: true, options: [
      { id: 'lapnone', name: 'No encryption' },
      { id: 'lapfile', name: 'File encryption', sub: 'the Documents folder only' },
      { id: 'lapfde', name: 'Full-disk encryption', sub: 'key sealed in the TPM and released with a PIN at start-up' },
    ] },
    { name: 'File server: a system disk, and a data volume spread across four disks', one: true, options: [
      { id: 'fsnone', name: 'No encryption' },
      { id: 'fspart', name: 'Partition encryption', sub: 'the data partition on the system disk' },
      { id: 'fsvol', name: 'Volume encryption', sub: 'the whole data volume, across all four disks' },
    ] },
    { name: 'HR database (salaries)', one: true, options: [
      { id: 'dbnone', name: 'No encryption' },
      { id: 'dbtde', name: 'Database encryption', sub: 'the database files are encrypted on disk' },
      { id: 'dbrecord', name: 'Record-level encryption', sub: 'the salary column is encrypted with keys from the key management system (KMS)' },
    ] },
    { name: 'Code-signing key, which signs the company\'s software so customers can check it', one: true, options: [
      { id: 'signfile', name: 'A password-protected file on the build server' },
      { id: 'signusb', name: 'A Universal Serial Bus (USB) stick in the IT manager\'s drawer' },
      { id: 'signhsm', name: 'A hardware security module (HSM)', sub: 'the key cannot be exported; the build server asks the HSM to sign' },
    ] },
    { name: 'Cloud storage in three regions', one: true, options: [
      { id: 'cloudcfg', name: 'Keys in the application\'s settings file' },
      { id: 'cloudhsm', name: 'Keys in an HSM in your own data centre' },
      { id: 'cloudkms', name: 'Keys in the cloud provider\'s KMS', sub: 'with rotation, access policies and a log of every use' },
    ] },
    { name: 'Banking app on staff phones', one: true, options: [
      { id: 'appstore', name: 'Keys in the app\'s own storage' },
      { id: 'appenclave', name: 'Keys in the phone\'s secure enclave', sub: 'a separate processor that never hands keys to the operating system' },
    ] },
    { name: 'Archive of signed contracts', one: true, options: [
      { id: 'archadmin', name: 'Key known only to the admin who set it up' },
      { id: 'archescrow', name: 'Key escrow', sub: 'a trusted third party holds a copy and releases it only when two directors ask' },
    ] },
  ],
  events: [
    {
      id: 'laptop', when: 'January', what: 'A sales laptop is stolen from a car while switched off.',
      rules: [
        { needs: ['lapfde'], verdict: 'stopped', text: 'The whole disk was encrypted, and the TPM releases the key only with the PIN. The thief got hardware and nothing else.' },
        { needs: ['lapfile'], verdict: 'missed', text: 'Documents was encrypted, but copies of customer files sat in the downloads folder, the temporary files and the email cache, all readable.' },
      ],
      missed: 'The thief took the disk out and read everything on it.',
    },
    {
      id: 'disk', when: 'February', what: 'A failed disk from the file server\'s data volume goes back to the supplier under warranty.',
      rules: [
        { needs: ['fsvol'], verdict: 'stopped', text: 'The volume was encrypted as one unit, so each of its four disks held only ciphertext, the returned one included.' },
        { needs: ['fspart'], verdict: 'missed', text: 'A partition is part of one disk. You encrypted one on the system disk, but the shared files live on the data volume, and the returned disk held a quarter of it in plain text.' },
      ],
      missed: 'The supplier\'s technician could read a quarter of the company\'s shared files from the returned disk.',
    },
    {
      id: 'dba', when: 'March', what: 'A database admin, who needs full rights to run the database, browses colleagues\' salaries.',
      rules: [
        { needs: ['dbrecord'], verdict: 'stopped', text: 'The salary column was encrypted with keys the database admin cannot use. Their queries showed ciphertext, while the payroll app, which may use the key, saw real values.' },
        { needs: ['dbtde'], verdict: 'missed', text: 'Database encryption protects the files on disk, but the database decrypts them for anyone allowed to query it. The database admin saw every salary.' },
      ],
      missed: 'Nothing was encrypted, so the database admin saw every salary.',
    },
    {
      id: 'tapes', when: 'April', what: 'A courier loses a box of backup disks holding copies of the HR database, salaries included.',
      rules: [
        { needs: ['dbtde'], verdict: 'stopped', text: 'The backups are copies of the encrypted database files, so the disks held only ciphertext.' },
        { needs: ['dbrecord'], verdict: 'stopped', text: 'The salary column is encrypted in every copy, backups included.' },
      ],
      missed: 'The backup disks held the HR database in plain text, salaries and all.',
    },
    {
      id: 'build', when: 'May', what: 'Attackers break into the build server and try to sign their malware as your company.',
      rules: [
        { needs: ['signhsm'], verdict: 'stopped', text: 'The key never leaves the HSM, so there was nothing to copy. The odd signing requests showed up in its log, and the build server was rebuilt.' },
        { needs: ['signusb'], verdict: 'missed', text: 'Every build waited for someone to fetch the stick, so in practice it stayed plugged into the build server, where the attackers copied the key.' },
      ],
      missed: 'The attackers copied the file and cracked its password in an afternoon. Their malware now carried your company\'s signature.',
    },
    {
      id: 'rotate', when: 'June', what: 'An audit asks for every storage key to be rotated and for a record of each key\'s use, in all three regions.',
      rules: [
        { needs: ['cloudkms'], verdict: 'stopped', text: 'The KMS rotated the keys on schedule in each region, and its log showed every use. The application never sees a key itself.' },
        { needs: ['cloudhsm'], verdict: 'missed', text: 'Rotation worked, but every read in three regions had to reach your data centre. When its link dropped for an hour, all three regions stopped.' },
      ],
      missed: 'The keys sat in a settings file copied to every server. Nobody could say who had used them, and changing them meant redeploying everything.',
    },
    {
      id: 'phone', when: 'August', what: 'Malware on a staff phone takes full control of the operating system and searches for the banking app\'s keys.',
      rules: [{ needs: ['appenclave'], verdict: 'stopped', text: 'The keys live in the secure enclave, which signs and decrypts on request but never hands a key to the operating system, even a compromised one.' }],
      missed: 'With full control of the operating system, the malware could read every app\'s storage, keys included.',
    },
    {
      id: 'archive', when: 'October', what: 'The admin who set up the contracts archive leaves suddenly, and a court asks for a 2019 contract.',
      rules: [{ needs: ['archescrow'], verdict: 'stopped', text: 'Two directors asked the escrow agent, who released the key. The contract was produced on time.' }],
      missed: 'Only the departed admin knew the key, and they did not reply. The archive could not be opened.',
    },
  ],
  verdicts: { stopped: 'protected', caught: 'protected', missed: 'exposed' },
  tally: 'protected',
  missions: [
    { id: 'stolen', text: 'Make the stolen laptop worthless' },
    { id: 'dba', text: 'Keep salaries from the database admin' },
    { id: 'sign', text: 'Keep the signing key when the build server falls' },
    { id: 'recover', text: 'Open the archive after its admin leaves' },
    { id: 'perfect', text: 'Get through all eight' },
  ],
  check: (on, v) => [
    ...(v('laptop') === 'stopped' ? ['stolen'] : []),
    ...(v('dba') === 'stopped' ? ['dba'] : []),
    ...(v('build') === 'stopped' ? ['sign'] : []),
    ...(v('archive') === 'stopped' ? ['recover'] : []),
    ...(allOk(KEYHOME, v) ? ['perfect'] : []),
  ],
  win: 'A TPM protects a device\'s own disk, an HSM guards keys that must never be copied, a KMS manages keys at cloud scale, a secure enclave keeps keys from even a compromised phone, escrow makes sure a key can be recovered, and the level of encryption, from a whole disk or a volume across several disks down to one record, decides who sees plain text.',
};

/** 3.2: SD-WAN, SASE, UTM and failure modes for a chain of shops. */
const BRANCH: PickLabDef = {
  title: 'Connect the shops', icon: 'hub', aria: 'Branch network lab',
  intro: 'Connect 40 shops and 300 home workers, then run the quarter. Email and video calls are cloud services.',
  run: { label: 'Run the quarter', icon: 'play_arrow' },
  panels: [
    { name: 'Shop links', one: true, options: [
      { id: 's2s', name: 'Site-to-site VPN over one broadband line', sub: 'all traffic goes back through head office' },
      { id: 'mpls', name: 'Leased MPLS line to head office', sub: 'private and steady; all traffic goes back through head office' },
      { id: 'sdwan', name: 'SD-WAN over broadband and 4G', sub: 'picks the best link for each app and sends cloud traffic straight out' },
    ] },
    { name: 'Home workers', one: true, options: [
      { id: 'direct', name: 'Straight to the internet', sub: 'no company security in the path' },
      { id: 'hvpn', name: 'Full-tunnel VPN to head office', sub: 'everything goes through head office\'s filters' },
      { id: 'sase', name: 'SASE', sub: 'a cloud service near each user checks who they are and filters their traffic' },
    ] },
    { name: 'Security inside each shop', one: true, options: [
      { id: 'nosec', name: 'Nothing; rely on head office' },
      { id: 'utm', name: 'A UTM appliance', sub: 'firewall, IPS, web filter and VPN in one box' },
      { id: 'separate', name: 'A separate firewall, IPS and web filter', sub: 'three appliances in every shop' },
    ] },
    { name: 'The IPS in front of the card vault, if it fails', one: true, options: [
      { id: 'failopen', name: 'Fail open', sub: 'traffic keeps flowing, uninspected' },
      { id: 'failclosed', name: 'Fail closed', sub: 'traffic stops until the IPS is back' },
    ] },
  ],
  events: [
    {
      id: 'cut', when: 'January', what: 'A digger cuts the broadband line to a shop on a busy Saturday.',
      rules: [
        { needs: ['sdwan'], verdict: 'stopped', text: 'SD-WAN moved the card terminals to 4G within seconds, and moved them back when the line was repaired.' },
        { needs: ['mpls'], verdict: 'missed', text: 'The digger cut the shop\'s only line, which carried the MPLS circuit. Cards could not be taken until Monday.' },
      ],
      missed: 'The VPN ran over the shop\'s only line. Cards could not be taken until Monday.',
    },
    {
      id: 'shopcalls', when: 'February', what: 'Monday morning: every shop opens cloud email and video calls at once.',
      rules: [{ needs: ['sdwan'], verdict: 'stopped', text: 'SD-WAN sent cloud traffic straight out of each shop\'s own internet line, and calls were clear.' }],
      missed: 'Every shop\'s cloud traffic went to head office first and then out again (backhauling). Head office\'s internet link filled up, and calls broke up.',
    },
    {
      id: 'homecalls', when: 'February', what: 'Home workers join the same video calls.',
      rules: [
        { needs: ['sase'], verdict: 'stopped', text: 'Each worker connected to the nearest SASE point, which checked them and passed the call on. Calls were clear.' },
        { needs: ['direct'], verdict: 'stopped', text: 'Calls went straight to the internet and were clear. Nothing inspected that traffic, though.' },
      ],
      missed: 'The full-tunnel VPN sent 300 video calls through head office\'s link as well. Calls broke up all morning.',
    },
    {
      id: 'homemal', when: 'March', what: 'A home worker opens a link to a site that downloads malware.',
      rules: [
        { needs: ['sase'], verdict: 'stopped', text: 'The SASE service filtered the web traffic in the cloud and blocked the download.' },
        { needs: ['hvpn'], verdict: 'stopped', text: 'The VPN sent the request through head office\'s web filter, which blocked it.' },
      ],
      missed: 'Straight to the internet means no company filter in the path. The laptop downloaded the malware.',
    },
    {
      id: 'scan', when: 'March', what: 'A shop PC opens a malicious attachment and starts scanning the shop\'s card terminals.',
      rules: [
        { needs: ['utm'], verdict: 'stopped', text: 'The UTM box\'s IPS saw the scan between the PC and the terminals, and blocked it.' },
        { needs: ['separate'], verdict: 'stopped', text: 'The shop\'s IPS saw the scan between the PC and the terminals, and blocked it.' },
      ],
      missed: 'The scan never left the shop, so head office\'s firewall never saw it.',
    },
    {
      id: 'manage', when: 'March', what: 'There are no IT staff in the shops, and every security appliance needs updates and rule changes.',
      rules: [
        { needs: ['utm'], verdict: 'stopped', text: 'One box per shop, managed from one console: 40 updates, done in an evening.' },
        { needs: ['separate'], verdict: 'missed', text: 'Three boxes per shop meant 120 appliances to update. The shops fell months behind on patches.' },
      ],
      missed: 'There is nothing to manage, but nothing protects the shops either.',
    },
    {
      id: 'vault', when: 'April', what: 'The IPS in front of the card vault crashes while an attacker is probing the vault.',
      rules: [{ needs: ['failclosed'], verdict: 'stopped', text: 'The vault was unreachable for two hours, so refunds waited. The attacker\'s exploit never got through.' }],
      missed: 'Traffic kept flowing uninspected for two hours, and the attacker\'s exploit went straight through to the vault. Fail open suits systems where staying up matters more than inspection.',
    },
  ],
  verdicts: { stopped: 'handled', caught: 'handled', missed: 'went wrong' },
  tally: 'handled',
  missions: [
    { id: 'cut', text: 'Keep the shop taking cards when its line is cut' },
    { id: 'backhaul', text: 'Keep video calls clear in the shops and at home' },
    { id: 'shop', text: 'Stop the scan inside a shop with no IT staff' },
    { id: 'vault', text: 'Block the attack on the card vault' },
    { id: 'perfect', text: 'Handle all seven' },
  ],
  check: (on, v) => [
    ...(v('cut') === 'stopped' ? ['cut'] : []),
    ...(v('shopcalls') === 'stopped' && v('homecalls') === 'stopped' ? ['backhaul'] : []),
    ...(v('scan') === 'stopped' && v('manage') === 'stopped' ? ['shop'] : []),
    ...(v('vault') === 'stopped' ? ['vault'] : []),
    ...(allOk(BRANCH, v) ? ['perfect'] : []),
  ],
  win: 'SD-WAN gives each site several links and sends cloud traffic straight out, SASE puts the security checks in the cloud near each user, a UTM box suits a small site with no IT staff, and failing closed protects what matters more than staying up.',
};

const model = (prefix: string) => [
  { id: `${prefix}byod`, name: 'BYOD', sub: 'their own phones, with a work profile' },
  { id: `${prefix}cope`, name: 'COPE', sub: 'the company buys and owns the phones; personal use allowed' },
  { id: `${prefix}cyod`, name: 'CYOD', sub: 'they choose from a list of approved models, which the company buys' },
];

/** 4.1: mobile deployment models and connection methods. */
const FLEET: PickLabDef = {
  title: 'Phones for the field', icon: 'smartphone', aria: 'Mobile deployment lab',
  intro: 'Choose a deployment model for each group and the travel rules, then run the quarter.',
  run: { label: 'Run the quarter', icon: 'play_arrow' },
  panels: [
    { name: 'Contractors', note: 'A three-month project. They all have their own phones.', one: true, options: model('con') },
    { name: 'Field engineers', note: 'One rugged model, bought in bulk. Site plans may end up anywhere on the phone, and they use it personally too.', one: true, options: model('eng') },
    { name: 'Executives', note: 'Each insists on choosing their own phone. The company must be able to wipe it completely.', one: true, options: model('exe') },
    { name: 'Travel rules for every phone', options: [
      { id: 'btoff', name: 'Bluetooth hidden', sub: 'not discoverable, and pairing only with approved devices' },
      { id: 'nojoin', name: 'No auto-joining open Wi-Fi', sub: 'outside Wi-Fi only through the VPN' },
      { id: 'nosms', name: 'App prompts instead of text codes', sub: 'sign-in codes come from an authenticator app, not by SMS' },
    ] },
  ],
  events: [
    {
      id: 'leave', when: 'Month 1', what: 'The contractors\' project ends.',
      rules: [
        { needs: ['conbyod'], verdict: 'stopped', text: 'IT removed the work profile from each phone. Company data went; the contractors\' photos and apps stayed.' },
        { needs: ['concope'], verdict: 'missed', text: 'The company had bought 30 phones for a three-month job, and half of them never came back.' },
        { needs: ['concyod'], verdict: 'missed', text: 'The company had bought 30 phones in six different models for a three-month job, and half of them never came back.' },
      ],
      missed: 'The contractors left with company data on their phones.',
    },
    {
      id: 'lost', when: 'Month 2', what: 'An engineer loses a phone holding customer site plans and personal photos.',
      rules: [
        { needs: ['engcope'], verdict: 'stopped', text: 'The company owns the phone, so IT wiped all of it. The site plans went, wherever on the phone they had been saved.' },
        { needs: ['engbyod'], verdict: 'missed', text: 'On a personal phone IT may only wipe the work profile. The site plans the engineer had saved to the photo gallery stayed on it.' },
        { needs: ['engcyod'], verdict: 'missed', text: 'IT wiped the phone completely. But every engineer had picked a different model, so rugged cases and spare batteries were bought in eight kinds at full price.' },
      ],
      missed: 'The phone could not be wiped.',
    },
    {
      id: 'exec', when: 'Month 2', what: 'A new executive starts and asks for a phone.',
      rules: [
        { needs: ['execyod'], verdict: 'stopped', text: 'They chose from three approved models. The company bought and manages the phone, so it can be wiped completely.' },
        { needs: ['execope'], verdict: 'missed', text: 'They refused the standard model and used their own phone for work instead, which the company cannot wipe completely.' },
        { needs: ['exebyod'], verdict: 'missed', text: 'IT may only wipe the work profile on their own phone, which was a four-year-old model that no longer gets updates.' },
      ],
      missed: 'The executive had no phone the company could control.',
    },
    {
      id: 'airport', when: 'Month 3', what: 'At an airport gate, a stranger\'s laptop sends pairing requests and files to every discoverable phone nearby.',
      rules: [{ needs: ['btoff'], verdict: 'stopped', text: 'The phones were not discoverable, so they never appeared in the stranger\'s list.' }],
      missed: 'Two phones accepted the pairing request, and the stranger copied the contacts from one of them.',
    },
    {
      id: 'cafe', when: 'Month 3', what: 'A café\'s "Free_WiFi" is really a laptop in the corner pretending to be the café\'s network.',
      rules: [{ needs: ['nojoin'], verdict: 'stopped', text: 'The phones did not join on their own, and the VPN kept work traffic encrypted all the way to head office.' }],
      missed: 'Phones joined the fake network on their own, and its owner watched their traffic and served a fake sign-in page.',
    },
    {
      id: 'simswap', when: 'Month 3', what: 'An attacker persuades a mobile network to move an engineer\'s number to a new SIM card.',
      rules: [{ needs: ['nosms'], verdict: 'stopped', text: 'The attacker received the engineer\'s calls and texts, but sign-in codes come from an app on the phone itself, so they got no further.' }],
      missed: 'Sign-in codes came by text, so the attacker received them and signed in to the engineer\'s email.',
    },
  ],
  verdicts: { stopped: 'handled', caught: 'handled', missed: 'went wrong' },
  tally: 'handled',
  missions: [
    { id: 'leave', text: 'Remove the contractors\' work data without touching their photos' },
    { id: 'lost', text: 'Wipe the lost engineer\'s phone completely' },
    { id: 'exec', text: 'Give executives a choice without losing control' },
    { id: 'travel', text: 'Get every phone safely through the trip' },
    { id: 'perfect', text: 'Handle all six' },
  ],
  check: (on, v) => [
    ...(v('leave') === 'stopped' ? ['leave'] : []),
    ...(v('lost') === 'stopped' ? ['lost'] : []),
    ...(v('exec') === 'stopped' ? ['exec'] : []),
    ...(['airport', 'cafe', 'simswap'].every(id => v(id) === 'stopped') ? ['travel'] : []),
    ...(allOk(FLEET, v) ? ['perfect'] : []),
  ],
  win: 'BYOD suits people who bring their own phones for a short time, since only the work profile is the company\'s. COPE suits staff who need one standard company phone they may use personally. CYOD gives a choice from an approved list while the company keeps control. Hidden Bluetooth, no auto-joining and app codes cover the connections.',
};

const assessTypes = (prefix: string) => [
  { id: `${prefix}adhoc`, name: 'Ad hoc', sub: 'when something prompts it' },
  { id: `${prefix}recur`, name: 'Recurring', sub: 'on a fixed schedule' },
  { id: `${prefix}once`, name: 'One-time', sub: 'once, for a single change or project' },
  { id: `${prefix}cont`, name: 'Continuous', sub: 'automated checks, all the time' },
];

/** 5.2: ad hoc, recurring, one-time and continuous risk assessments, each where it fits. */
const ASSESS: PickLabDef = {
  title: 'Plan the risk assessments', icon: 'date_range', aria: 'Risk assessment planning lab',
  intro: 'Choose how each area is assessed, then run the year.',
  run: { label: 'Run the year', icon: 'calendar_month' },
  panels: [
    { name: 'Card payment systems', note: 'The card schemes want a risk assessment as evidence every quarter.', one: true, options: assessTypes('pay') },
    { name: 'The new warehouse system', note: 'It goes live in June and will hardly change after that.', one: true, options: assessTypes('wh') },
    { name: 'Cloud storage settings', note: 'Developers change them dozens of times a day.', one: true, options: assessTypes('cloud') },
    { name: 'Suppliers', note: 'There are 200 of them. You usually hear about their problems from the news.', one: true, options: assessTypes('sup') },
  ],
  events: [
    {
      id: 'quarter', when: 'March', what: 'The card schemes\' auditor asks for this quarter\'s risk assessment of the payment systems.',
      rules: [
        { needs: ['payrecur'], verdict: 'stopped', text: 'The assessment is in the calendar every quarter, so this one was finished and signed the week before.' },
        { needs: ['paycont'], verdict: 'missed', text: 'Automated checks ran all quarter, but they are data, not an assessment. Nobody had weighed the threats, likelihood and impact, so there was no report to hand over.' },
        { needs: ['payonce'], verdict: 'missed', text: 'The only assessment was done two years ago, when the systems were bought. The auditor wanted this quarter\'s.' },
      ],
      missed: 'Nothing had prompted an assessment this quarter, so there was none. Rules that want regular evidence need a recurring assessment.',
    },
    {
      id: 'golive', when: 'June', what: 'The warehouse system goes live. Its design sends stock data to a partner over plain FTP.',
      rules: [
        { needs: ['whonce'], verdict: 'stopped', text: 'A one-time assessment before go-live identified the plain FTP link, and the design moved to SFTP before launch.' },
        { needs: ['whrecur'], verdict: 'missed', text: 'The first quarterly assessment fell in July, a month after the plain FTP link went live. After that, each one found nothing new in a system that hardly changes.' },
        { needs: ['whcont'], verdict: 'missed', text: 'Automated checks test settings against rules. Nobody assessed the design itself, so the plain FTP link went live.' },
      ],
      missed: 'Nothing prompted an assessment before launch, so the plain FTP link went live unexamined.',
    },
    {
      id: 'bucket', when: 'August', what: 'At 02:00 a developer makes a storage bucket of customer files public by mistake.',
      rules: [
        { needs: ['cloudcont'], verdict: 'stopped', text: 'Continuous checks flagged the public bucket four minutes later and closed it.' },
        { needs: ['cloudrecur'], verdict: 'missed', text: 'The next quarterly assessment was six weeks away. The bucket stayed public until a customer found it.' },
        { needs: ['cloudonce'], verdict: 'missed', text: 'The one-time assessment happened at launch. The settings have changed thousands of times since.' },
      ],
      missed: 'Nothing prompted anyone to look until a customer emailed about it three weeks later.',
    },
    {
      id: 'supplier', when: 'October', what: 'The news reports that the company\'s payroll supplier has been breached.',
      rules: [
        { needs: ['supadhoc'], verdict: 'stopped', text: 'An ad hoc assessment that week identified what the supplier held and which accounts it used. The shared keys were rotated by Friday, and two newly identified risks went into the register.' },
        { needs: ['suprecur'], verdict: 'missed', text: 'The yearly supplier review is in November, so the breach waited a month before anyone assessed it.' },
        { needs: ['supcont'], verdict: 'missed', text: 'Automated checks watch your own systems. They cannot see inside a supplier, and nobody was asked to assess the breach.' },
        { needs: ['suponce'], verdict: 'missed', text: 'The supplier was assessed once, when it was hired. Nothing made anyone look again.' },
      ],
      missed: 'Nobody assessed the breach.',
    },
  ],
  verdicts: { stopped: 'in time', caught: 'in time', missed: 'went wrong' },
  tally: 'in time',
  missions: [
    { id: 'auto', text: 'Rely on automated checks for the card systems, and see what the auditor says' },
    { id: 'golive', text: 'Catch the design flaw before the warehouse goes live' },
    { id: 'bucket', text: 'Close the public bucket within minutes' },
    { id: 'supplier', text: 'Assess the supplier breach the week it happens' },
    { id: 'perfect', text: 'Get all four in time' },
  ],
  check: (on, v) => [
    ...(on.includes('paycont') && v('quarter') === 'missed' ? ['auto'] : []),
    ...(v('golive') === 'stopped' ? ['golive'] : []),
    ...(v('bucket') === 'stopped' ? ['bucket'] : []),
    ...(v('supplier') === 'stopped' ? ['supplier'] : []),
    ...(allOk(ASSESS, v) ? ['perfect'] : []),
  ],
  win: 'Recurring assessments meet rules that want regular evidence, a one-time assessment fits a single change before it goes live, continuous checks catch settings that change all the time, and an ad hoc assessment answers a surprise and identifies new risks for the register.',
};

/** 4.1: validate input on the server against an allow list, protect the session cookie, sandbox risky files. */
const WEBAPP: PickLabDef = {
  title: 'Harden the order form', icon: 'shopping_cart', aria: 'Web application hardening lab',
  intro: 'Choose how the shop\'s order form handles input and protects its visitors, then run the month.',
  run: { label: 'Run the month', icon: 'play_arrow' },
  panels: [
    { name: 'Where input validation happens', one: true, options: [
      { id: 'browser', name: 'In the browser only', sub: 'the page checks each field before sending it' },
      { id: 'server', name: 'On the server only' },
      { id: 'both', name: 'In the browser, and again on the server' },
    ] },
    { name: 'How fields are checked', one: true, options: [
      { id: 'deny', name: 'A deny list', sub: 'reject input containing known bad characters and words' },
      { id: 'allow', name: 'An allow list', sub: 'accept only the expected format and length for each field' },
    ] },
    { name: 'Session cookie flags', options: [
      { id: 'secure', name: 'Secure', sub: 'sent over HTTPS only' },
      { id: 'httponly', name: 'HttpOnly', sub: 'scripts on the page cannot read it' },
      { id: 'samesite', name: 'SameSite=Strict', sub: 'left off requests that other sites start' },
    ] },
    { name: 'Uploaded invoices', one: true, options: [
      { id: 'direct', name: 'Converted on the web server itself' },
      { id: 'sandbox', name: 'Converted in a sandbox', sub: 'a throwaway, isolated environment with no access to anything else' },
    ] },
    { name: 'How the order search asks the database', one: true, options: [
      { id: 'joined', name: 'Joins the typed surname into the query text' },
      { id: 'param', name: 'Parameterized query', sub: 'the query is fixed in advance, and the surname is passed to it separately, as a value' },
    ] },
    { name: 'How customer reviews are shown', one: true, options: [
      { id: 'asis', name: 'Exactly as typed' },
      { id: 'encode', name: 'With output encoding', sub: 'characters such as < and > are shown as text, never run by the browser' },
    ] },
    { name: 'Security headers on every page', options: [
      { id: 'hsts', name: 'Strict-Transport-Security (HSTS)', sub: 'browsers use HTTPS for the shop, even from an old http:// link' },
      { id: 'csp', name: 'Content-Security-Policy', sub: 'the browser runs only scripts from the shop\'s own files' },
      { id: 'frames', name: 'X-Frame-Options: DENY', sub: 'no other site may show the shop inside a frame' },
    ] },
  ],
  events: [
    {
      id: 'negative', when: 'Week 1', what: 'Someone sends an order for -5 jackets straight to the server, without using the page, then asks for a refund.',
      rules: [
        { needs: ['server'], verdict: 'stopped', text: 'The server checked the quantity itself and refused the order.' },
        { needs: ['both'], verdict: 'stopped', text: 'The page\'s check never ran, but the server checked again and refused the order.' },
      ],
      missed: 'The page\'s check never ran: the request went straight to the server, which trusted it. A refund for five jackets went out.',
    },
    {
      id: 'surname', when: 'Week 1', what: 'The order search takes a surname, so it must accept apostrophes, as in O\'Brien. Someone types database commands into it instead.',
      rules: [{ needs: ['param'], verdict: 'stopped', text: 'The query was fixed in advance and the surname went in only as a value, so the database searched for a customer with a very odd surname and found none.' }],
      missed: 'The surname was joined into the query text, so the database ran the commands in it and listed every customer\'s orders: SQL injection. An allow list could not help, because a surname field has to accept apostrophes. Parameterized queries are the fix.',
    },
    {
      id: 'long', when: 'Week 2', what: 'A bot pastes a 40,000-character delivery note into the form, and the label printer crashes.',
      rules: [
        { needs: ['allow', 'server'], verdict: 'stopped', text: 'The allow list says a delivery note is at most 200 characters, and the server enforced it.' },
        { needs: ['allow', 'both'], verdict: 'stopped', text: 'The bot skipped the page, but the server applied the same allow list: at most 200 characters.' },
        { needs: ['allow'], verdict: 'missed', text: 'The allow list was right, but it ran only in the browser, and bots do not use one.' },
      ],
      missed: 'Nothing on the deny list was in it: it was simply very long. A deny list stops only what someone thought of; an allow list defines what is allowed.',
    },
    {
      id: 'wifi', when: 'Week 2', what: 'A customer opens an old http:// bookmark on café Wi-Fi while someone nearby captures the traffic.',
      rules: [
        { needs: ['secure'], verdict: 'stopped', text: 'The cookie is marked Secure, so the browser kept it off the plain HTTP request, and the site moved to HTTPS before sending it.' },
        { needs: ['hsts'], verdict: 'stopped', text: 'HSTS told the browser on an earlier visit to use only HTTPS for the shop, so it never sent the plain HTTP request at all.' },
      ],
      missed: 'The browser sent the session cookie over plain HTTP, and the watcher used it to order as the customer.',
    },
    {
      id: 'review', when: 'Week 2', what: 'A customer posts a product review with a script hidden in it.',
      rules: [
        { needs: ['encode'], verdict: 'stopped', text: 'Output encoding showed the review\'s angle brackets as text, so every visitor saw harmless characters and the script never ran.' },
        { needs: ['csp'], verdict: 'caught', text: 'The script reached the page, but the Content-Security-Policy allows only the shop\'s own script files, so the browser refused to run it. Output encoding would have kept it off the page altogether.' },
      ],
      missed: 'The review went into the page as code, so every visitor\'s browser ran it, and it changed the checkout button to send card details to another site: stored cross-site scripting (XSS).',
    },
    {
      id: 'script', when: 'Week 3', what: 'An advertising partner\'s script, taken over by attackers, runs on the order page and tries to read the session cookie.',
      rules: [{ needs: ['httponly'], verdict: 'stopped', text: 'HttpOnly hides the cookie from every script on the page, so there was nothing to read.' }],
      missed: 'The script read the cookie and sent it away, and the attacker was signed in as the customer.',
    },
    {
      id: 'forged', when: 'Week 3', what: 'A signed-in customer reads a forum post that quietly submits an order to the shop.',
      rules: [{ needs: ['samesite'], verdict: 'stopped', text: 'The request started on another site, so the browser left the cookie off. The shop saw an anonymous order and refused it.' }],
      missed: 'The browser attached the customer\'s cookie, and the shop shipped an order they never placed.',
    },
    {
      id: 'upload', when: 'Week 4', what: 'A customer uploads an "invoice" PDF crafted to take over the document converter.',
      rules: [{ needs: ['sandbox'], verdict: 'stopped', text: 'The converter ran in a sandbox. The exploit took over a throwaway environment with nothing in it, which was deleted after the job.' }],
      missed: 'The converter ran on the web server, so the exploit ran there too, next to the order database.',
    },
    {
      id: 'frame', when: 'Week 4', what: 'A prize site shows the shop\'s "Confirm order" page in an invisible frame, on top of its own "Claim your prize" button.',
      rules: [{ needs: ['frames'], verdict: 'stopped', text: 'X-Frame-Options: DENY told the browser not to show the shop inside another site, so there was no hidden button to click.' }],
      missed: 'Signed-in customers who clicked "Claim your prize" were really clicking "Confirm order" on the hidden shop page: clickjacking.',
    },
  ],
  verdicts: { stopped: 'stopped', caught: 'stopped', missed: 'got through' },
  tally: 'stopped',
  missions: [
    { id: 'skip', text: 'Refuse the order that skips the page' },
    { id: 'long', text: 'Refuse the 40,000-character delivery note' },
    { id: 'cookie', text: 'Keep the session cookie from the watcher, the script and the forum post' },
    { id: 'sandbox', text: 'Contain the booby-trapped invoice' },
    { id: 'inject', text: 'Keep the commands in the surname box and the script in the review from running' },
    { id: 'frame', text: 'Stop the invisible frame' },
    { id: 'perfect', text: 'Stop all nine' },
  ],
  check: (on, v) => [
    ...(v('negative') === 'stopped' ? ['skip'] : []),
    ...(v('long') === 'stopped' ? ['long'] : []),
    ...(v('wifi') === 'stopped' && v('script') === 'stopped' && v('forged') === 'stopped' ? ['cookie'] : []),
    ...(v('upload') === 'stopped' ? ['sandbox'] : []),
    ...(v('surname') === 'stopped' && v('review') === 'stopped' ? ['inject'] : []),
    ...(v('frame') === 'stopped' ? ['frame'] : []),
    ...(allOk(WEBAPP, v) ? ['perfect'] : []),
  ],
  win: 'Do input validation on the server, where it cannot be skipped, against an allow list of what is expected. Pass input to the database as parameters, and encode output so it is shown, not run. Mark session cookies Secure, HttpOnly and SameSite, send HSTS, CSP and X-Frame-Options, and open risky files in a sandbox.',
};

/** 5.4: which privacy laws and industry rules apply, decided by whose data you hold and what you do. */
const LAWS: PickLabDef = {
  title: 'Which rules apply?', icon: 'gavel', aria: 'Privacy law and compliance lab',
  intro: 'Choose what Fernco prepares for, and leave out what does not apply. Then run the year.',
  run: { label: 'Run the year', icon: 'calendar_month' },
  panels: [
    { name: 'Privacy laws', note: 'Fernco sells jackets online from Oregon, USA: $60M a year, with customers in California and Germany. It takes card payments, its shares are not on any stock exchange, and it holds no health data.', options: [
      { id: 'gdpr', name: 'GDPR', sub: 'the EU\'s General Data Protection Regulation' },
      { id: 'ccpa', name: 'CCPA, as amended by CPRA', sub: 'California\'s consumer privacy law' },
      { id: 'hipaa', name: 'HIPAA', sub: 'the US law for health information held by healthcare providers, insurers and their partners' },
    ] },
    { name: 'Other rules', options: [
      { id: 'pci', name: 'PCI DSS', sub: 'the card brands\' security standard' },
      { id: 'sox', name: 'SOX', sub: 'the US law on financial reporting controls at companies listed on a stock exchange' },
    ] },
  ],
  events: [
    {
      id: 'erase', when: 'February', what: 'A customer in Munich asks Fernco to delete everything it holds about her.',
      rules: [{ needs: ['gdpr'], verdict: 'stopped', text: 'GDPR protects people in the EU wherever the company is based. The deletion process was ready, and her data was gone within the month the law allows.' }],
      missed: 'Nobody planned for EU law because Fernco is American. GDPR follows the person, not the company: the German regulator fined Fernco, and the case made the news.',
    },
    {
      id: 'optout', when: 'May', what: 'A customer in Los Angeles asks what Fernco has collected about them, and tells it to stop sharing their data with advertisers.',
      rules: [{ needs: ['ccpa'], verdict: 'stopped', text: 'California\'s law covers businesses of Fernco\'s size that serve California residents. The request was answered within the 45 days it allows, and the sharing stopped.' }],
      missed: 'The request sat unanswered for three months. California\'s privacy agency opened an investigation, and its fines are counted per violation.',
    },
    {
      id: 'cards', when: 'August', what: 'The bank that processes Fernco\'s card payments asks for this year\'s evidence that card data is protected.',
      rules: [{ needs: ['pci'], verdict: 'stopped', text: 'The self-assessment (the company checking itself against the card rules) and quarterly scans were done, and the bank accepted them. PCI DSS is not a law: it is a contract with the card brands that binds anyone who takes cards.' }],
      missed: 'There was no evidence to send. The bank raised Fernco\'s card fees and gave it 90 days before it would stop processing cards: the contractual cost of non-compliance.',
    },
    {
      id: 'health', when: 'October', what: 'A customer emails a doctor\'s note to explain why a jacket came back late.',
      rules: [
        { needs: ['hipaa'], verdict: 'missed', text: 'The HIPAA work was wasted. HIPAA covers health information held by healthcare providers, health insurers and the partners working for them. A shop that is sent a note is none of these.' },
        { needs: [], verdict: 'stopped', text: 'Right not to plan for HIPAA: it covers healthcare providers, health insurers and the partners working for them, not a shop. Fernco deleted the note, since it had no need to keep it.' },
      ],
      missed: 'HIPAA does not apply to a shop.',
    },
    {
      id: 'shares', when: 'December', what: 'The finance director asks whether this year\'s audit must also test Fernco\'s SOX controls.',
      rules: [
        { needs: ['sox'], verdict: 'missed', text: 'The SOX work was wasted. SOX covers financial reporting at companies whose shares trade on a US stock exchange, and nobody can buy Fernco\'s shares on one.' },
        { needs: [], verdict: 'stopped', text: 'Right not to plan for SOX: it covers companies whose shares trade on a US stock exchange. It would apply if Fernco ever listed its shares.' },
      ],
      missed: 'SOX does not apply to a company whose shares are not listed.',
    },
  ],
  verdicts: { stopped: 'right call', caught: 'right call', missed: 'wrong call' },
  tally: 'right calls',
  missions: [
    { id: 'erase', text: 'Delete the Munich customer\'s data in time' },
    { id: 'optout', text: 'Answer the Los Angeles customer' },
    { id: 'cards', text: 'Give the bank its card evidence' },
    { id: 'skip', text: 'Leave out the rules that do not apply to Fernco' },
    { id: 'perfect', text: 'Make all five calls right' },
  ],
  check: (on, v) => [
    ...(v('erase') === 'stopped' ? ['erase'] : []),
    ...(v('optout') === 'stopped' ? ['optout'] : []),
    ...(v('cards') === 'stopped' ? ['cards'] : []),
    ...(v('health') === 'stopped' && v('shares') === 'stopped' ? ['skip'] : []),
    ...(allOk(LAWS, v) ? ['perfect'] : []),
  ],
  win: 'Privacy law follows the people whose data you hold: GDPR for anyone in the EU and CCPA/CPRA for California residents, wherever the company is based. PCI DSS binds anyone who takes cards, by contract. HIPAA covers health data held by healthcare providers, insurers and their partners, and SOX covers financial reporting at listed companies, so neither applies to Fernco.',
};

/** 3.1: microservices that prove who they are to each other (mutual TLS) and accept only the callers they expect. */
const MESH: PickLabDef = {
  title: 'Services that check each other', icon: 'lan', aria: 'Microservices trust lab',
  intro: 'The shop runs as a dozen small services that call each other. Choose how they trust each other, then run the month.',
  run: { label: 'Run the month', icon: 'play_arrow' },
  panels: [
    { name: 'How a service knows who is calling', one: true, options: [
      { id: 'network', name: 'By network', sub: 'anything inside the cluster is trusted' },
      { id: 'apikey', name: 'One shared API key', sub: 'every service sends the same key with each call' },
      { id: 'mtls', name: 'Mutual TLS', sub: 'each service has its own certificate, and both ends of every call prove who they are' },
    ] },
    { name: 'Which callers each service accepts', one: true, options: [
      { id: 'anyone', name: 'Any caller that passes the check above' },
      { id: 'listed', name: 'Only the callers it lists', sub: 'the payment service accepts calls from checkout, and nothing else' },
    ] },
  ],
  events: [
    {
      id: 'sniff', when: 'Week 1', what: 'An attacker on a compromised build server captures the traffic between services inside the cluster.',
      rules: [
        { needs: ['mtls'], verdict: 'stopped', text: 'Mutual TLS encrypts every call between services, so the capture held nothing readable.' },
        { needs: ['apikey'], verdict: 'missed', text: 'Calls inside the cluster were plain HTTP, and every one carried the shared API key. The attacker now had the key every service accepts.' },
      ],
      missed: 'Calls inside the cluster were plain HTTP, so the attacker read customer details as they passed between services.',
    },
    {
      id: 'rogue', when: 'Week 2', what: 'With a stolen deployment token, the attacker starts their own container in the cluster and calls the customer service.',
      rules: [
        { needs: ['mtls'], verdict: 'stopped', text: 'The container had no certificate from the cluster\'s certificate authority, so the customer service refused the connection.' },
        { needs: ['apikey'], verdict: 'missed', text: 'The shared API key sits in every service\'s settings, so the attacker\'s container read it and sent it. The customer service answered.' },
      ],
      missed: 'The container was inside the cluster, so it was trusted, and the customer service answered.',
    },
    {
      id: 'resizer', when: 'Week 3', what: 'A flaw in the image-resizing service lets an attacker run code in it. They make it call the payment service to issue refunds.',
      rules: [
        { needs: ['mtls', 'listed'], verdict: 'stopped', text: 'The resizer\'s certificate proved it was the resizer, and the payment service accepts only checkout. The refund call was refused.' },
        { needs: ['mtls'], verdict: 'missed', text: 'Mutual TLS proved the caller really was the resizer, and that is all it checked. Proving who is calling is authentication; deciding what they may do is authorization.' },
        { needs: ['listed'], verdict: 'missed', text: 'The payment service lists only checkout, but with no identity of its own, any caller can claim to be checkout. A list of allowed callers needs a way to prove who is calling.' },
      ],
      missed: 'The call came from inside, so the payment service trusted it and refunded $40,000.',
    },
  ],
  verdicts: { stopped: 'stopped', caught: 'stopped', missed: 'got through' },
  tally: 'stopped',
  missions: [
    { id: 'sniff', text: 'Keep captured traffic between services unreadable' },
    { id: 'rogue', text: 'Refuse the attacker\'s own container' },
    { id: 'resizer', text: 'Stop the hijacked resizer from issuing refunds' },
    { id: 'perfect', text: 'Stop all three' },
  ],
  check: (on, v) => [
    ...(v('sniff') === 'stopped' ? ['sniff'] : []),
    ...(v('rogue') === 'stopped' ? ['rogue'] : []),
    ...(v('resizer') === 'stopped' ? ['resizer'] : []),
    ...(allOk(MESH, v) ? ['perfect'] : []),
  ],
  win: 'Microservices widen the attack surface: many services calling each other over the network. Mutual TLS gives each one its own identity and encrypts every call, and each service then accepts only the callers it expects. Trusting the network or one shared key lets one foothold reach everything; checking every call is zero trust between services.',
};

export const PICKLABS: Record<PickKind, PickLabDef> = {
  flaws: FLAWS, tools: TOOLS, pam: PAM, keyhome: KEYHOME, branch: BRANCH, fleet: FLEET, assess: ASSESS, webapp: WEBAPP,
  laws: LAWS, mesh: MESH,
};
