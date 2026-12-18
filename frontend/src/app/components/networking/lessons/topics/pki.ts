import { CertInfo, LessonBody } from '../../networking.model';
import { certs, examPbqs, h, mcq, p, recap, table, words } from '../dsl';

// ── The certificate cases ───────────────────────────────────────────────

const TODAY = '2026-10-31';

const ROOT: CertInfo = {
  role: 'Root CA', subject: 'CN=Example Root CA R1', issuer: 'CN=Example Root CA R1',
  validFrom: '2016-05-01', validTo: '2036-05-01', trusted: true,
};

const ISSUING: CertInfo = {
  role: 'Intermediate (issuing) CA', subject: 'CN=Example Issuing CA 2', issuer: 'CN=Example Root CA R1',
  validFrom: '2021-03-01', validTo: '2031-03-01',
};

const SAN = 'Names (SAN)';
const STATUS = 'Revocation check (OCSP)';

/** A site certificate issued by the example CA, with the fields that vary from case to case. */
const site = (cn: string, names: string, from: string, to: string, status = 'Good'): CertInfo => ({
  role: 'Site certificate', subject: `CN=${cn}`, issuer: 'CN=Example Issuing CA 2', validFrom: from, validTo: to,
  fields: [{ name: SAN, value: names }, { name: 'Key usage', value: 'Digital signature, server authentication' }, { name: STATUS, value: status }],
});

const VERDICTS = [
  'Trust it: show the padlock',
  'Warn: the name does not match',
  'Warn: expired or not yet valid',
  'Warn: it does not lead to a trusted root',
  'Warn: it has been revoked',
];
const [TRUST, NAME, DATES, UNTRUSTED, REVOKED] = VERDICTS;

// ── The lesson ──────────────────────────────────────────────────────────

export const PKI: LessonBody = {
  goals: [
    'Read a certificate: subject and SAN names, issuer, validity dates, public key and signature',
    'Explain the chain of trust from a site certificate up to a root your device already trusts',
    'Describe how a certificate is requested with a CSR, and check whether it has been revoked',
    'Decide whether a browser should trust a certificate, and say exactly why not when it should not',
    'Choose the right certificate type, and the right place to keep a private key',
  ],
  blocks: [
    recap('From topic 3: a **public key** can be shared with anyone, a **private key** never leaves its owner, and a **digital signature** is made with a private key and checked with the matching public key. A **hash** is a fixed-length fingerprint of data.'),
    words(
      ['Certificate', 'A signed document that says "this public key belongs to this name", valid for a set time'],
      ['Certificate authority (CA)', 'An organization trusted to check identities and sign certificates'],
      ['Root CA', 'A CA at the top of a chain, and the root of trust: its certificate is signed by itself and comes preinstalled on your device'],
      ['Intermediate (issuing) CA', 'A CA whose certificate the root signed, and which signs the certificates of sites'],
      ['Chain of trust', 'The line of signatures from a site certificate up to a trusted root'],
      ['Trust store', 'The list of root CA certificates a device or browser trusts. Also called the root store'],
      ['Subject', 'Who the certificate is for'],
      ['SAN', 'Subject Alternative Name: the list of names (websites) a certificate is valid for'],
      ['CSR', 'Certificate signing request: what you send a CA to ask for a certificate. Holds your public key, not your private key'],
      ['RA', 'Registration authority: checks who you are on behalf of the CA'],
      ['Revocation', 'Cancelling a certificate before its expiry date'],
      ['CRL', 'Certificate revocation list: a signed list of cancelled certificates that clients download'],
      ['OCSP', 'Online Certificate Status Protocol: asking the CA about one certificate, "is it still good?"'],
      ['Self-signed', 'A certificate signed by its own key rather than by a CA'],
      ['HSM', 'Hardware security module: a tamper-resistant device that stores keys and does cryptography inside itself'],
    ),

    h('Getting a certificate: the CSR', { objective: '1.4', keep: 'Generate the key pair where it will be used. Send the CA only a CSR (public key plus names, signed with the private key). The CA validates you and signs. Install the certificate with its intermediate chain, and track the expiry.' }),
    p('Here is how a web server gets its certificate, with the private key never leaving it. Step through it:'),
    {
      type: 'sequence',
      title: 'Requesting a certificate',
      steps: [
        { from: 'Admin', to: 'Web server', label: 'Generate a key pair on the server', note: 'The administrator generates the key pair **on the server itself** (or in its HSM). The private key is never copied anywhere.' },
        { from: 'Web server', to: 'CA', label: 'CSR', note: 'A **certificate signing request** carries the public key and the names wanted (subject and SAN), and is signed with the private key to prove the requester holds it. It does **not** contain the private key.' },
        { from: 'CA', to: 'Web server', label: 'Prove you control the domain', note: 'The CA, or a **registration authority (RA)** working for it, checks the request. For a website that means proving control of the domain, for example by publishing a Domain Name System (DNS) record or a file the CA asks for.' },
        { from: 'CA', to: 'Web server', label: 'Signed certificate', note: 'The CA signs the certificate with its intermediate\'s private key and sends it back, along with the intermediate certificate.' },
        { from: 'Web server', to: 'Browser', label: 'Certificate + intermediate', note: 'The administrator installs both, tests the site from a browser, and sets up monitoring so the certificate is renewed **before** it expires. Public certificates now last months, not years, so renewal is usually automated.' },
      ],
    },
    p('CAs check different amounts before signing, and the certificate records which:'),
    table(
      ['Level', 'What the CA checked', 'Typical use'],
      [
        ['Domain validated (DV)', 'Only that you control the domain', 'Most websites. Fast and often free'],
        ['Organization validated (OV)', 'The domain, plus that the organization legally exists', 'Business sites'],
        ['Extended validation (EV)', 'A thorough check of the organization\'s identity', 'Banks and payment sites. Public names only, never internal ones'],
      ],
    ),

    h('Try it: check the certificates', { objective: '1.4', keep: 'Check four things: the address is in the SAN list, today is within the dates, the chain leads to a trusted root, and the certificate is not revoked. Any one failing means a warning. A wildcard covers exactly one level.' }),
    p('Time to be the browser. Each case shows the address being visited, today\'s date and the chain the server sent, root at the top. Work through the five checks from "The chain of trust" and pick a verdict.'),
    certs('Should the browser trust it?', VERDICTS, [
      {
        name: 'Case 1', site: 'https://shop.example.com', today: TODAY, answer: TRUST,
        chain: [site('shop.example.com', 'shop.example.com, www.shop.example.com', '2026-08-01', '2026-11-29'), ISSUING, ROOT],
        why: 'Every check passes. The address is in the SAN list, today falls between the dates, each certificate is signed by the one above, the root is in the trust store and OCSP says Good. The root being signed by itself is normal: every root is.',
      },
      {
        name: 'Case 2', site: 'https://shop.example.com', today: TODAY, answer: DATES,
        chain: [site('shop.example.com', 'shop.example.com, www.shop.example.com', '2026-07-16', '2026-10-14'), ISSUING, ROOT],
        clue: { cert: 0, field: 'Valid to' },
        why: 'The certificate expired on 14 October, and today is the 31st. Nothing else is wrong, which is typical: forgotten renewals are the most common certificate outage. The fix is to renew it and automate renewal.',
      },
      {
        name: 'Case 3', site: 'https://mail.example.com', today: TODAY, answer: TRUST,
        chain: [site('*.example.com', '*.example.com, example.com', '2026-09-01', '2027-03-01'), ISSUING, ROOT],
        why: 'A **wildcard** name `*.example.com` covers any single label in place of the star, so mail.example.com matches. The rest of the chain is fine, so the browser trusts it.',
      },
      {
        name: 'Case 4', site: 'https://api.dev.example.com', today: TODAY, answer: NAME,
        chain: [site('*.example.com', '*.example.com, example.com', '2026-09-01', '2027-03-01'), ISSUING, ROOT],
        clue: { cert: 0, field: SAN },
        why: 'The star replaces exactly **one** label. `*.example.com` covers dev.example.com but not api.dev.example.com, which has two labels in front. The fix is a certificate for `*.dev.example.com`, or a SAN certificate listing the exact names.',
      },
      {
        name: 'Case 5', site: 'https://nas.office.example', today: TODAY, answer: UNTRUSTED,
        chain: [{
          role: 'Site certificate (self-signed)', subject: 'CN=nas.office.example', issuer: 'CN=nas.office.example',
          validFrom: '2025-01-10', validTo: '2035-01-10', trusted: false,
          fields: [{ name: SAN, value: 'nas.office.example' }],
        }],
        clue: { cert: 0, field: 'Trust store' },
        why: 'The issuer is the same as the subject: the device signed its own certificate. Nothing vouches for it, so the chain stops at a certificate that is not in the trust store. An attacker could make an identical-looking one. The fix is a certificate from the company\'s **internal CA**, whose root is pushed to every company device.',
      },
      {
        name: 'Case 6', site: 'https://pay.example.com', today: TODAY, answer: REVOKED,
        chain: [site('pay.example.com', 'pay.example.com', '2026-09-15', '2026-12-14', 'Revoked on 2026-10-20, reason: keyCompromise'), ISSUING, ROOT],
        clue: { cert: 0, field: STATUS },
        why: 'Name, dates and chain are all fine, but the OCSP answer says the certificate was revoked because its private key leaked. Someone holding that key could pretend to be the site, so the browser must refuse it however valid it looks otherwise.',
      },
    ], 'Look at the chain, then pick one verdict per case. The outlined field after checking is the one that decides it.'),

    h('Exam-level performance-based questions (PBQs)', { objective: '1.4', keep: 'The certificate PBQs test three things: choosing the certificate type or feature for each need, the order of requesting a certificate, and the order of responding to a leaked key.' }),
    examPbqs('pki'),
  ],
  check: [
    mcq('A server reached as api.dev.example.com has a certificate for *.example.com. What happens when a browser connects?',
      'The browser warns of a name mismatch, because a wildcard covers only one level',
      ['It works, because a wildcard covers every subdomain at any depth', 'The browser warns that the certificate is self-signed', 'It works only if OCSP stapling is turned on'],
      'The star stands for exactly one label. api.dev.example.com has two labels in front of example.com, so it needs `*.dev.example.com` or a SAN entry for the exact name.'),
    mcq('Users find revocation checks slow, and the privacy team objects that the CA learns which sites users visit. What fixes both?',
      'OCSP stapling', ['Publishing the CRL every hour', 'Certificate pinning', 'Switching to a wildcard certificate'],
      'With stapling, the server fetches its own signed OCSP answer and hands it over in the handshake, so clients never contact the CA. A CRL still has to be fetched and can be large; pinning and wildcards do not deal with revocation.'),
    mcq('Why do certificate authorities sign site certificates with an intermediate CA instead of the root?',
      'So the root key can stay offline and a stolen intermediate can be revoked on its own',
      ['Because root certificates cannot contain a public key', 'Because intermediate certificates encrypt web traffic faster than a root certificate can', 'So that site certificates signed by an intermediate do not need an expiry date of their own'],
      'The root is the anchor installed everywhere. Keeping it offline and doing day-to-day signing with an intermediate limits the damage of any compromise to that one intermediate.'),
    mcq('What does a certificate signing request (CSR) contain?',
      'The public key and the names to be certified, signed with the matching private key',
      ['The private key and the names to be certified, so the CA can sign the certificate with it', 'The CA\'s signature and the full chain of certificates, from the site up to a trusted root', 'The list of certificates the CA has revoked'],
      'The private key never leaves the server. The CSR carries only the public key and the requested names, and signing it with the private key proves the requester holds that key.'),
  ],
};
