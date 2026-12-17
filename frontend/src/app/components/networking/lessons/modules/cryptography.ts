import { LessonBody } from '../../networking.model';
import { analogy, decide, exam, h, mcq, p, recap, table, trap, tryIt, words } from '../dsl';

export const CRYPTOGRAPHY: LessonBody = {
  goals: [
    'Tell symmetric and asymmetric encryption apart, and explain how key exchange joins them',
    'Choose the right level of encryption, from a whole disk down to one database field',
    'Name where keys are kept: TPM, HSM, key management system and secure enclave, plus key escrow',
    'Explain hashing, salting, key stretching and digital signatures, and what each one proves',
    'Explain tokenization, masking, steganography and blockchain',
    'Follow a certificate from CSR to CA signature to revocation by CRL or OCSP',
  ],
  blocks: [
    recap('The 1.2 module named the goals: **confidentiality** (only allowed people can read it), **integrity** (it has not been changed) and **non-repudiation** (the sender cannot deny sending it). Cryptography is the toolbox for all three. Networking lesson 9 showed TLS protecting a web request; this module explains the pieces underneath.'),
    words(
      ['Encryption', 'Scrambling data with a key so only someone with the right key can read it'],
      ['Plaintext and ciphertext', 'The readable data before encryption, and the scrambled data after it'],
      ['Key', 'The secret value an algorithm uses to encrypt and decrypt'],
      ['Algorithm (cipher)', 'The math that does the encrypting, such as AES or RSA'],
      ['Symmetric encryption', 'One shared key both encrypts and decrypts'],
      ['Asymmetric encryption', 'A pair of keys: a public key anyone may have, and a private key only the owner holds'],
      ['Hash', 'A fixed-length fingerprint of data. It cannot be turned back into the data'],
      ['Certificate', 'A file that ties a public key to a name, such as a website, signed by a certificate authority'],
      ['Certificate authority (CA)', 'A trusted organization that checks identities and signs certificates'],
    ),

    h('Symmetric and asymmetric encryption', { objective: '1.4', keep: 'Symmetric: one shared key, fast, for bulk data (AES). Asymmetric: a public and private key pair, slow, for key exchange and signatures (RSA, ECC). Real systems use both: asymmetric to agree a key, symmetric for the data.' }),
    table(
      ['', 'Symmetric', 'Asymmetric'],
      [
        ['**Keys**', 'One shared secret key', 'A key pair: what one key locks, only the other unlocks'],
        ['**Speed**', 'Fast, so it encrypts large amounts of data', 'Slow, so it is used for small things: keys and signatures'],
        ['**The problem it has**', 'Getting the shared key to the other side safely', 'Too slow for bulk data'],
        ['**Algorithms**', '**AES** (128, 192 or 256-bit keys) is the standard. DES and 3DES are old and weak', '**RSA** (2048 bits or more) and **ECC** (elliptic curve: much shorter keys for the same strength)'],
      ],
    ),
    p('**Key exchange** solves the symmetric problem. With **Diffie-Hellman** (DH, or the elliptic curve version ECDHE), two sides each mix a secret of their own with public values and end up with the same shared key, without that key ever crossing the network. TLS does exactly this: asymmetric cryptography agrees a fresh symmetric **session key**, then fast symmetric AES protects the actual data.'),
    analogy('A padlock you hand out open. Anyone can snap it shut on a box (encrypt with your public key), but only you have the key to open it (your private key). That is asymmetric. Symmetric is a door where everyone who needs in has a copy of the same key.'),
    p('**Key length** is the number of bits in the key. Each extra bit doubles the number of possible keys, so longer keys resist brute force for longer. Compare lengths only within one kind of algorithm: a 256-bit ECC key is far stronger than a 256-bit RSA key would be, which is why RSA needs 2048 bits or more.'),
    tryIt(['crypto', 'Asymmetric encryption: a key pair']),

    h('Where to encrypt: levels and transport', { objective: '1.4', keep: 'Full-disk protects a lost device. Partition and volume protect part of a disk. File protects single files. Database and record protect stored data down to one field. Transport encryption (TLS, IPsec) protects data moving across a network.' }),
    table(
      ['Level', 'What it encrypts', 'Use it when'],
      [
        ['**Full-disk (FDE)**', 'The whole drive, including the operating system', 'A laptop could be lost or stolen. Once it is unlocked and running, the files are readable'],
        ['**Partition**', 'One partition (a section of a drive)', 'Only part of a drive holds sensitive data'],
        ['**Volume**', 'One volume, which can be part of a drive or span several, or an encrypted container file', 'A data volume on a server needs protecting separately from the system'],
        ['**File**', 'Individual files or folders, such as with the Encrypting File System (EFS)', 'Particular files must stay protected even from other users of the same computer'],
        ['**Database**', 'A whole database, usually without the application noticing', 'Stolen database files or backups must be useless'],
        ['**Record**', 'Single rows or fields, such as only the card number column', 'Most of the data is fine to read, but a few fields are sensitive'],
      ],
    ),
    p('**Transport** (or communication) encryption protects data while it moves: **TLS** for web traffic and many other protocols, **IPsec** for VPN tunnels between networks, and **SSH** for remote administration. Stored data and moving data need separate protection: an encrypted disk does nothing for a file sent in plaintext over the network.'),
    tryIt(['crypto', 'Putting it together: hybrid encryption in TLS']),

    h('Keeping keys safe', { objective: '1.4', keep: 'TPM: a key chip in one device. HSM: a tamper-resistant device that keeps and uses keys for many systems. Key management system: runs each key\'s life. Secure enclave: an isolated part of a processor. Key escrow: a held copy for recovery.' }),
    p('In **public key infrastructure** (PKI), each owner keeps a **private key** secret and shares the matching **public key** freely, usually inside a certificate. Whoever holds a private key can read what was encrypted to it and sign in its owner\'s name, so private keys need strong protection:'),
    table(
      ['Tool', 'What it is'],
      [
        ['**Trusted Platform Module (TPM)**', 'A chip on a computer\'s motherboard that stores that computer\'s keys, such as the full-disk encryption key, and checks the boot process has not been tampered with'],
        ['**Hardware security module (HSM)**', 'A dedicated, tamper-resistant device or cloud service that creates, stores and uses keys for many systems, such as a CA\'s signing key. Keys never leave it'],
        ['**Key management system**', 'Software or a cloud service that runs the life of every key: creating, storing, rotating, revoking and destroying it, often backed by an HSM'],
        ['**Secure enclave**', 'An isolated area inside a processor that keeps keys and runs sensitive code, such as fingerprint matching on a phone, apart from the main operating system'],
      ],
    ),
    p('**Key escrow** means a copy of a key is held by a trusted party, inside the company or outside it, so encrypted data can be recovered if the key is lost or an employee leaves.'),
    trap('A **TPM** belongs to one device. An **HSM** serves many systems and is built for high volume and tamper resistance. A question about protecting a CA\'s private key or thousands of signing operations points to an HSM.'),
    tryIt(['crypto', 'Where do the keys live?']),

    h('Hashing, salting and digital signatures', { objective: '1.4', keep: 'A hash is a one-way fingerprint that proves integrity. Salting adds a random value to each password before hashing; key stretching hashes many times to slow guessing. A signature is a hash encrypted with the sender\'s private key: integrity, authentication and non-repudiation.' }),
    p('A **hash** turns any data into a short, fixed-length fingerprint. The same data always gives the same hash, the smallest change gives a completely different one, and the hash cannot be turned back into the data. Hashes prove **integrity**: if the hash of a download matches the published one, the file was not changed. Use **SHA-256** or stronger. MD5 and SHA-1 are broken, because attackers can make two different files with the same hash (a collision).'),
    p('Passwords are stored as hashes, never as plaintext. Two extra steps make stolen hashes hard to crack:'),
    table(
      ['Step', 'What it does', 'What it stops'],
      [
        ['**Salting**', 'Adds a random value (the salt) to each password before hashing, stored next to the hash', 'Precomputed rainbow tables, and spotting users who share a password'],
        ['**Key stretching**', 'Runs the hash thousands of times (PBKDF2, bcrypt), so each guess takes much longer', 'Fast brute force and dictionary guessing'],
      ],
    ),
    p('A **digital signature** combines hashing and asymmetric keys. The sender hashes the message and encrypts the hash with their **private key**. The receiver decrypts it with the sender\'s **public key** and compares it with their own hash of the message. A match proves the message was not changed (**integrity**), who sent it (**authentication**) and that the sender cannot deny it (**non-repudiation**). A signature does not hide the message: that needs encryption too.'),
    p('Which key does each person use? Pat and Lee each have a key pair:'),
    table(
      ['Goal', 'Pat uses', 'Lee uses', 'Gives'],
      [
        ['Pat sends Lee a secret file', 'Lee\'s **public** key to encrypt', 'Lee\'s **private** key to decrypt', 'Confidentiality'],
        ['Pat signs a contract for Lee', 'Pat\'s **private** key to sign', 'Pat\'s **public** key to verify', 'Integrity, authentication, non-repudiation'],
        ['Both at once', 'Signs with Pat\'s private, then encrypts with Lee\'s public', 'Decrypts with Lee\'s private, then verifies with Pat\'s public', 'All of the above'],
      ],
    ),
    exam('Which key? **Encrypt to someone** with **their public** key; they decrypt with their private key. **Sign** with **your private** key; anyone verifies with your public key.'),
    tryIt(['crypto', 'Hashing: a fingerprint of data'], ['crypto', 'Storing passwords: salting and key stretching'], ['crypto', 'Digital signatures: proving who sent it']),

    h('Obfuscation and blockchain', { objective: '1.4', keep: 'Tokenization swaps a value for a random token kept in a vault. Masking hides part of a value. Steganography hides data inside another file. Blockchain chains records by hash on an open public ledger, so tampering shows.' }),
    table(
      ['Technique', 'What it does', 'Example'],
      [
        ['**Tokenization**', 'Replaces a sensitive value with a random token that has no mathematical link to it. The real value is kept in a secure vault', 'A shop stores a token instead of the card number, so a breach of the shop leaks nothing usable'],
        ['**Data masking**', 'Hides part or all of a value when it is shown or copied', 'A support agent sees `****-****-****-4821`; a test database gets fake names'],
        ['**Steganography**', 'Hides data inside another file so nobody knows it is there', 'A message hidden in the pixels of a photo'],
      ],
    ),
    p('A **blockchain** is a chain of records (blocks), each holding the hash of the block before it, so changing an old record breaks every link after it. Copies are kept by many participants, and in an **open public ledger** anyone can read and verify every record. Nobody can quietly rewrite history.'),
    tryIt(['crypto', 'Practice: which tool for the job?']),

    h('Certificates and how they are trusted', { objective: '1.4', keep: 'A CA signs certificates after checking identity; trust runs up the chain to a root CA. A CSR carries the public key; the private key stays put. Wildcards cover one level. A CRL lists revoked certificates; OCSP checks one in real time.' }),
    p('A **certificate** ties a public key to a name, such as `www.example.com`. A **certificate authority** checks that the requester really controls that name, then signs the certificate with its own private key. Browsers and operating systems ship with a store of trusted **root CA** certificates, the **root of trust**. A website\'s certificate is usually signed by an **intermediate CA**, which is signed by the root, and the browser follows that chain up to a root it trusts.'),
    {
      type: 'flow', direction: 'down',
      caption: 'Getting a certificate for a web server.',
      nodes: [
        { label: 'Generate a key pair on the server', sub: 'The private key never leaves it', tone: 'neutral' },
        { label: 'Create a certificate signing request (CSR)', sub: 'The public key and the name, signed with the private key', tone: 'neutral' },
        { label: 'The CA checks and signs', sub: 'It confirms you control the name, then signs with its own key', tone: 'accent' },
        { label: 'Install the certificate', sub: 'Browsers trust it because they trust the CA that signed it', tone: 'safe' },
      ],
    },
    table(
      ['Kind of certificate', 'What it means'],
      [
        ['**Third-party (public CA)**', 'Signed by a CA that every browser already trusts. Needed for public websites'],
        ['**Self-signed**', 'Signed by its own key, with no CA vouching for it. Browsers warn about it. Fine only for testing or closed internal systems'],
        ['**Wildcard**', 'Covers every name at one level, such as `*.example.com` for `www` and `mail`, but not `a.b.example.com`. If its key leaks, every one of those sites is exposed'],
      ],
    ),
    p('A certificate whose private key is stolen must be **revoked** before it expires. A **certificate revocation list (CRL)** is a list of revoked certificates that the CA publishes and clients download now and then, so it can be out of date and grow large. The **Online Certificate Status Protocol (OCSP)** asks the CA about one certificate in real time. With **OCSP stapling**, the web server attaches a recent, signed OCSP answer itself, which saves every visitor a lookup.'),
    p('What a browser reads in the web shop\'s certificate:'),
    table(
      ['Field', 'Value', 'What it is for'],
      [
        ['Subject', 'CN=shop.fernco.example', 'The name the certificate was issued to'],
        ['Subject alternative names (SAN)', 'shop.fernco.example, fernco.example', 'Every name it is valid for; browsers check this list'],
        ['Issuer', 'CN=Example Issuing CA 2', 'The CA that signed it, the next link in the chain'],
        ['Valid from / to', '2026-09-01 to 2026-11-30', 'Outside these dates the browser refuses it'],
        ['Public key', 'ECDSA P-256', 'The key that matches the server\'s private key'],
        ['Signature algorithm', 'SHA-256 with ECDSA', 'How the CA signed it'],
      ],
      { mono: [1] },
    ),
    {
      type: 'sequence', title: 'A browser decides whether to trust shop.fernco.example',
      steps: [
        { from: 'Browser', to: 'Web shop', label: 'Hello, show me your certificate',
          note: 'The server sends its certificate and the issuing CA\'s certificate (the chain).' },
        { from: 'Browser', to: 'Certificate', label: 'Name and dates',
          note: 'Is shop.fernco.example in the SAN list? Is today between the valid-from and valid-to dates? Either failing means a warning.' },
        { from: 'Browser', to: 'Trust store', label: 'Follow the chain',
          note: 'The issuing CA\'s signature checks out, and its certificate was signed by a **root CA** in the browser\'s trust store.' },
        { from: 'Browser', to: 'OCSP responder', label: 'Still valid?',
          note: 'An **OCSP** check, or a stapled answer from the server, confirms the certificate has not been revoked.' },
        { from: 'Browser', to: 'Web shop', label: 'Prove you hold the private key',
          note: 'The server signs part of the handshake with its private key. Only now does the padlock appear.' },
      ],
    },
    tryIt(['pki', 'Getting a certificate: the CSR'], ['pki', 'Try it: check the certificates'], ['pki', 'Exam-level PBQs']),

    h('Crypto calls', { objective: '1.4', keep: 'Encrypt to someone with their public key. One file to protect on a shared server: file-level encryption. A leaked private key: revoke the certificate now. A name missing from the SAN list: a warning.' }),
    decide('Fernco\'s crypto questions', [
      {
        situation: 'Pat must email Lee a confidential spreadsheet so that only Lee can open it.',
        question: 'Which key should Pat encrypt it with?',
        options: [
          { text: 'Pat\'s private key', feedback: 'Anything encrypted with Pat\'s private key opens with Pat\'s public key, which everyone has. That is signing, not secrecy.' },
          { text: 'Lee\'s public key', best: true, feedback: 'Right. Only Lee\'s private key can decrypt it, and only Lee holds that key.' },
          { text: 'Lee\'s private key', feedback: 'Pat never has Lee\'s private key; it never leaves Lee.' },
        ],
      },
      {
        situation: 'One folder of HR investigation notes on a shared file server must stay unreadable even to the server\'s admins.',
        question: 'Which level of encryption fits?',
        options: [
          { text: 'File-level encryption with keys only HR holds', best: true, feedback: 'Right. File encryption protects those files individually, and admins without the key see only ciphertext.' },
          { text: 'Full-disk encryption on the server', feedback: 'Full-disk encryption protects a stolen disk, but a running server shows files to anyone with access, admins included.' },
          { text: 'TLS for the file share', feedback: 'TLS protects the files while they travel, not while they sit on the server.' },
        ],
      },
      {
        situation: 'The web shop\'s private key was found in a public code repository. The certificate is valid for two more months.',
        question: 'What must happen?',
        options: [
          { text: 'Wait for it to expire, then replace it', feedback: 'For two months anyone with the key could impersonate the shop. A leaked key cannot wait for expiry.' },
          { text: 'Change the server\'s password', feedback: 'The password is not the problem; the private key itself is out, and it still matches the certificate.' },
          { text: 'Revoke the certificate and issue a new one with a new key pair', best: true, feedback: 'Right. Revocation tells clients through the CRL and OCSP to stop trusting it, and a new key pair replaces the leaked one.' },
        ],
      },
      {
        situation: 'Users get a browser warning on mail.fernco.example. The certificate is from a public CA, in date, with SAN entries shop.fernco.example and fernco.example.',
        question: 'Why the warning?',
        options: [
          { text: 'The certificate is self-signed', feedback: 'It came from a public CA, so the chain is trusted. The problem is the names it covers.' },
          { text: 'mail.fernco.example is not in the SAN list', best: true, feedback: 'Right. Browsers check the requested name against the SAN list, and mail is not on it.' },
          { text: 'The certificate has expired', feedback: 'The question says it is in date, so the dates are not the problem.' },
        ],
      },
    ], 'Answer each question.'),
  ],
  check: [
    mcq('Two servers must agree on a shared encryption key over the internet without ever sending the key. What do they use?',
      'Diffie-Hellman key exchange', ['AES with a 256-bit key', 'SHA-256 hashing', 'A certificate revocation list'],
      'Diffie-Hellman lets both sides arrive at the same secret without sending it. AES then uses that key for the data.'),
    mcq('A company must protect its certificate authority\'s private signing key and perform thousands of signatures a day. What should store the key?',
      'A hardware security module', ['The server\'s TPM chip', 'A key escrow agent', 'A secure enclave on a phone'],
      'An HSM is a tamper-resistant device built to keep and use keys for many systems at high volume. A TPM serves one device.'),
    mcq('Two employees chose the same password, yet their stored password hashes are different. Why?',
      'Each password had a different random salt added', ['The passwords were encrypted with different keys', 'Key stretching ran a different number of times for each', 'Each hash was signed with the user\'s private key'],
      'A unique salt per password makes identical passwords hash differently, which defeats rainbow tables.'),
    mcq('Which of these does a digital signature NOT provide?',
      'Confidentiality', ['Integrity', 'Non-repudiation', 'Authentication'],
      'A signature proves the message is unchanged and who sent it, but anyone can still read it. Hiding it needs encryption.'),
    mcq('A browser needs to know right now whether one website\'s certificate has been revoked. Which method gives the most current answer?',
      'OCSP', ['A CRL', 'A wildcard certificate', 'A CSR'],
      'OCSP asks the CA about that one certificate in real time. A CRL is a list downloaded now and then, so it can be out of date.'),
  ],
};
