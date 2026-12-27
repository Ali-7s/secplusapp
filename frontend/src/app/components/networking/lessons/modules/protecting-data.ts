import { LessonBody } from '../../networking.model';
import { decide, exam, h, mcq, p, recap, table, trap, words } from '../dsl';
import { handsOn, wordsFrom } from '../hands-on';

export const PROTECTING_DATA: LessonBody = {
  goals: [
    'Name the data types the exam lists, such as regulated data, trade secrets and intellectual property',
    'Put the six classification labels in order and say what each one needs',
    'Protect data in each of its three states: at rest, in transit and in use',
    'Explain data sovereignty and geolocation, and pick the right method to secure data',
  ],
  blocks: [
    recap('The 1.4 module explained encryption, hashing, tokenization and masking. This module is about choosing among them: what kind of data you have, how sensitive it is, where it is and what state it is in decide how it must be protected.'),
    words(
      ['Data type', 'What kind of information it is, such as financial records or a trade secret'],
      ['Classification', 'A label showing how sensitive data is, which sets the rules for handling it'],
      ['Regulated data', 'Data that a law or industry rule says how to protect, such as health or card data'],
      ['Trade secret', 'Business information that is valuable because competitors do not know it, such as a recipe or process'],
      ['Intellectual property', 'Creations a company owns, such as designs, code, patents and trademarks'],
      ['Data at rest / in transit / in use', 'Stored data, data moving across a network, and data being worked on in memory'],
      ['Data sovereignty', 'Data is subject to the laws of the country where it is stored'],
      ['Geofencing', 'Allowing or blocking access based on where a device is'],
      ...wordsFrom('data-protection', 'Non-human-readable', 'Geographic restrictions', 'Hashing', 'Tokenization', 'Data masking', 'Obfuscation', 'Permission restrictions'),
    ),

    h('Data types', { objective: '3.3', keep: 'Regulated data is governed by law or industry rules. Trade secrets and intellectual property are the company\'s own valuable knowledge. Legal and financial information has its own retention rules. Data can be human-readable or only machine-readable.' }),
    table(
      ['Data type', 'What it is', 'Example'],
      [
        ['**Regulated**', 'Protected by law or by an industry rule that says how to handle it', 'Health records, payment card numbers, personal data of EU residents'],
        ['**Personally identifiable information (PII)**', 'Anything that identifies a person, alone or combined', 'Name with date of birth, a passport number, a home address'],
        ['**Protected health information (PHI)**', 'Health records tied to a person, protected by health privacy laws', 'A diagnosis, test results, an insurance number'],
        ['**Trade secret**', 'Valuable because it is kept secret, with no patent protecting it', 'A secret formula, a pricing method, a customer list'],
        ['**Intellectual property**', 'Creations the company owns and can protect by law', 'Product designs, source code, patents, trademarks'],
        ['**Legal information**', 'Contracts, case files and anything under a legal hold', 'A lawsuit\'s emails, which must not be deleted'],
        ['**Financial information**', 'Accounts, transactions and payment data', 'Bank details, invoices, card numbers'],
      ],
    ),
    p('Data is also **human-readable** (a document or spreadsheet a person can read) or **non-human-readable** (a database file, a barcode or binary data that needs software to read). Security tools that scan for sensitive data, such as data loss prevention (DLP), must handle both.'),

    h('Classification labels', { objective: '3.3', keep: 'From least to most sensitive: public, private, sensitive, confidential, restricted, critical. The data owner sets the label, and the label sets the handling: who may see it, whether it is encrypted, how it is destroyed.' }),
    p('A **classification** label tells everyone how carefully to handle the data. The **data owner** chooses it. The labels the exam uses, from least to most sensitive:'),
    table(
      ['Label', 'What it means'],
      [
        ['**Public**', 'Approved for anyone to see, such as a press release'],
        ['**Private**', 'For internal use, with little harm if it leaked, such as an office phone list'],
        ['**Sensitive**', 'Could cause some harm if disclosed'],
        ['**Confidential**', 'Would cause serious harm if disclosed, such as financial records or personal data. Access must be approved'],
        ['**Restricted**', 'Only a named group may see it, such as merger plans. Access is tightly logged'],
        ['**Critical**', 'Loss or disclosure would cause severe harm to the organization, such as master encryption keys'],
      ],
    ),
    trap('Organizations choose their own label names, and governments use others (such as secret and top secret). On the exam, judge by the harm a leak would cause, not by memorizing one fixed ladder.'),
    ...handsOn('data-protection', 'Label the file share'),

    h('Data states, sovereignty and location', { objective: '3.3', keep: 'At rest: disk and database encryption. In transit: TLS and VPNs. In use: access control, and secure enclaves for the data in memory. Data sovereignty: the law of the country where data is stored applies, so where you store it matters.' }),
    table(
      ['State', 'Where the data is', 'How to protect it'],
      [
        ['**At rest**', 'Stored on a disk, in a database, in a backup', 'Full-disk, database or file encryption; permissions'],
        ['**In transit**', 'Moving across a network', 'Transport Layer Security (TLS), Internet Protocol Security (IPsec) virtual private networks (VPNs), Secure Shell (SSH)'],
        ['**In use**', 'Being processed in memory by an application', 'Access control, least privilege, and **confidential computing**: hardware secure enclaves that keep it encrypted and isolated in memory, even from the host\'s administrators'],
      ],
    ),
    p('Data in use sits decrypted in memory, where memory-scraping malware reads it. That is how card numbers are stolen from shop registers even when the database and the network link are encrypted. **Point-to-point encryption (P2PE)** fixes it: the card is encrypted inside the card reader, so the register only ever handles ciphertext.'),
    p('**Data sovereignty** means data is subject to the laws of the country where it is physically stored. A company that keeps EU customers\' data on servers in another country can break EU privacy law, and the other country\'s authorities may be able to demand it. That is why cloud services let customers choose the **region** where data is stored.'),
    p('**Geolocation** works out where a user or device is, from its Internet Protocol (IP) address or global positioning system (GPS). It feeds **geographic restrictions**: blocking sign-ins from countries where the company has no staff, or allowing an app only inside the office (a geofence).'),
    p('Cloud storage has its own switches for these jobs. A **block public access** setting overrides any policy that would make files public. **Replication** keeps a copy in a second region of your choice, so the data survives a region failing without leaving the country. **Object lock** makes files impossible to delete or change for a set time: in **compliance mode** nobody can shorten the lock, not even the account\'s all-powerful **root** user, while **governance mode** lets specially permitted admins override it.'),
    ...handsOn('crypto', 'Practice: protect data in each state'),

    h('Methods to secure data', { objective: '3.3', keep: 'Encryption hides data from those without the key; hashing proves it is unchanged; masking and tokenization hide real values; segmentation keeps it on separate networks; permissions and geographic restrictions limit who and where.' }),
    table(
      ['Method', 'What it does', 'Best for'],
      [
        ['**Encryption**', 'Makes data unreadable without the key', 'Data at rest and in transit that must stay readable to the right people'],
        ['**Hashing**', 'Makes a one-way fingerprint', 'Proving integrity, and storing passwords'],
        ['**Masking**', 'Hides part of a value when it is shown', 'Screens and test copies that do not need the real value'],
        ['**Tokenization**', 'Replaces the value with a meaningless token; the real one sits in a vault', 'Card numbers and other values a system must refer to but not hold'],
        ['**Obfuscation**', 'Makes data or code hard to understand without changing what it does', 'Slowing down someone studying code or data'],
        ['**Segmentation**', 'Keeps sensitive systems on their own network', 'Limiting who can even reach the data'],
        ['**Permission restrictions**', 'Least privilege through access control lists and roles', 'Every data set: only those who need it get access'],
        ['**Geographic restrictions**', 'Allows or blocks by location', 'Keeping access and storage inside allowed countries'],
        ['**Rights management**', '**Digital rights management (DRM)** and **information rights management (IRM)** travel with the file itself, so it stays unreadable, uncopyable or unprintable wherever it goes', 'Board papers and designs that leave the company network'],
      ],
    ),
    exam('Pick by the requirement. "Support staff must confirm a card without seeing it" is **masking**. "The shop must never store card numbers" is **tokenization**. "Prove a file has not changed" is **hashing**. "Unreadable if the laptop is stolen" is **encryption** at rest.'),
    ...handsOn('data-protection', 'Protect the customer table'),

    h('One card number through Fernco', { objective: '3.3', keep: 'The same data needs different protection in each state and place: TLS in transit, tokenization so the shop never stores it, encryption at rest, masking on screens, and storage in the right region.' }),
    {
      type: 'sequence', title: 'A customer pays at Fernco\'s web shop',
      steps: [
        { from: 'Customer', to: 'Browser', label: 'Types the card number',
          note: '**In use**: the number sits in the browser\'s memory while the payment form is filled in.' },
        { from: 'Browser', to: 'Payment provider', label: 'Sent over TLS',
          note: '**In transit**: TLS encrypts it on the way. The payment form belongs to the provider, so the number never passes through Fernco\'s servers.' },
        { from: 'Payment provider', to: 'Fernco shop', label: 'Returns a token',
          note: '**Tokenization**: Fernco receives tok_8f2c91a7, which means nothing outside the provider\'s vault. A stolen database of tokens is useless.' },
        { from: 'Fernco shop', to: 'Database', label: 'Stores the order',
          note: '**At rest**: the order table, with the token and the customer\'s address, is on an encrypted database in the EU region, because the customer lives in the EU (**data sovereignty**).' },
        { from: 'Database', to: 'Support screen', label: 'A customer calls about the order',
          note: '**Masking**: the agent sees XXXX XXXX XXXX 1111, enough to confirm the card with the customer, never the full number.' },
      ],
    },
    p('The same value, under each method:'),
    table(
      ['Method', 'What is stored or shown', 'Can the real value come back?'],
      [
        ['Original', '4111 1111 1111 1111', '(it is the real value)'],
        ['Masking', 'XXXX XXXX XXXX 1111', 'Not from what is shown; the full value is kept elsewhere'],
        ['Tokenization', 'tok_8f2c91a7', 'Only by asking the vault that issued it'],
        ['Encryption', 'U2FsdGVkX1+9kq0wPq3e...', 'Yes, with the key'],
        ['Hashing', 'e3b98a4da31a127d4bde6e43033f66ba...', 'No: one way only'],
      ],
      { mono: [1] },
    ),

    h('Data protection calls', { objective: '3.3', keep: 'Label by the harm a leak would cause. Store data where its law requires. Mask what people see, tokenize what systems must not keep, encrypt what is stored or sent, and hash what must only be checked.' }),
    decide('Fernco\'s data desk', [
      {
        situation: 'A planned merger is known only to the board and four lawyers. A leak would move the share price.',
        question: 'Which label fits best?',
        options: [
          { text: 'Confidential', feedback: 'Confidential suits data whose access is approved more widely; this is limited to a named handful.' },
          { text: 'Restricted', best: true, feedback: 'Right. Only a named group may see it and access is tightly logged, which is what restricted means.' },
          { text: 'Private', feedback: 'Private is internal data with little harm if leaked; this would cause serious harm.' },
        ],
      },
      {
        situation: 'Developers need a copy of the customer database to test a new feature, with realistic but not real names and emails.',
        question: 'Which method fits?',
        options: [
          { text: 'Masking the personal fields in the test copy', best: true, feedback: 'Right. Masking replaces or hides real values so test data looks realistic but exposes no real customer.' },
          { text: 'Hashing the whole database', feedback: 'Hashed values are unusable for testing; names and emails turn into strings no feature could display.' },
          { text: 'Encrypting the test copy', feedback: 'Developers would need the key to use it, and then they would see the real data.' },
        ],
      },
      {
        situation: 'Fernco is opening an office in a country whose law says its citizens\' data must stay inside the country.',
        question: 'What must the cloud setup include?',
        options: [
          { text: 'Encryption with keys held at headquarters', feedback: 'Encryption protects the data, but the law is about where it is stored, not whether it is readable.' },
          { text: 'A VPN from the new office', feedback: 'A VPN protects data in transit; it does not decide where the data is stored.' },
          { text: 'Storage in a cloud region inside that country', best: true, feedback: 'Right. Data sovereignty is about the physical location, so the data must be stored in a region within the country.' },
        ],
      },
      {
        situation: 'Sales laptops hold customer price lists. One was stolen from a car last month.',
        question: 'Which protection keeps the data safe in that case?',
        options: [
          { text: 'TLS on every connection', feedback: 'TLS protects data moving across a network, not files stored on a stolen laptop.' },
          { text: 'Full-disk encryption', best: true, feedback: 'Right. Data at rest on a stolen device stays unreadable without the key.' },
          { text: 'A geofence around the office', feedback: 'A geofence limits where access works, but a thief can read an unencrypted disk directly.' },
        ],
      },
    ], 'Decide how to protect each data set.'),
  ],
  check: [
    mcq('A call center agent must confirm a customer\'s card by its last four digits but should never see the full number. Which method fits best?',
      'Data masking', ['Tokenization', 'Hashing', 'Full-disk encryption'],
      'Masking shows only part of the value on screen. Tokenization is about not storing the number at all.'),
    mcq('A company\'s EU customer records are stored in a data center in another country, and a regulator objects. Which concept is at issue?',
      'Data sovereignty', ['Data in use', 'Data classification', 'Geofencing'],
      'Data is subject to the laws of the country where it is stored, so where it lives matters legally.'),
    mcq('Which protection is aimed at data in use?',
      'A secure enclave that isolates the data while it is processed', ['TLS between the app and the database server', 'Full-disk encryption on the database server', 'Hashing each record before it is stored'],
      'Data in use is in memory being processed. TLS protects it in transit, and disk encryption and hashing deal with stored data.'),
    mcq('A recipe that gives a food company its edge is protected only by keeping it secret. What data type is it?',
      'A trade secret', ['Regulated data', 'Public data', 'Legal information'],
      'Valuable business knowledge protected by secrecy, rather than by patent, is a trade secret.'),
  ],
};
