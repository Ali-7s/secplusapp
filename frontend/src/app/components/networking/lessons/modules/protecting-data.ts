import { LessonBody } from '../../networking.model';
import { exam, h, mcq, p, recap, table, trap, words } from '../dsl';

export const PROTECTING_DATA: LessonBody = {
  goals: [
    'Name the data types the exam lists, such as regulated data, trade secrets and intellectual property',
    'Put the six classification labels in order and say what each one needs',
    'Protect data in each of its three states: at rest, in transit and in use',
    'Explain data sovereignty and geolocation, and pick the right method to secure data',
  ],
  blocks: [
    recap('Module 4 explained encryption, hashing, tokenization and masking. This module is about choosing among them: what kind of data you have, how sensitive it is, where it is and what state it is in decide how it must be protected.'),
    words(
      ['Data type', 'What kind of information it is, such as financial records or a trade secret'],
      ['Classification', 'A label showing how sensitive data is, which sets the rules for handling it'],
      ['Regulated data', 'Data that a law or industry rule says how to protect, such as health or card data'],
      ['Trade secret', 'Business information that is valuable because competitors do not know it, such as a recipe or process'],
      ['Intellectual property', 'Creations a company owns, such as designs, code, patents and trademarks'],
      ['Data at rest / in transit / in use', 'Stored data, data moving across a network, and data being worked on in memory'],
      ['Data sovereignty', 'Data is subject to the laws of the country where it is stored'],
      ['Geofencing', 'Allowing or blocking access based on where a device is'],
    ),

    h('Data types', { objective: '3.3', keep: 'Regulated data is governed by law or industry rules. Trade secrets and intellectual property are the company\'s own valuable knowledge. Legal and financial information has its own retention rules. Data can be human-readable or only machine-readable.' }),
    table(
      ['Data type', 'What it is', 'Example'],
      [
        ['**Regulated**', 'Protected by law or by an industry rule that says how to handle it', 'Health records, payment card numbers, personal data of EU residents'],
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

    h('Data states, sovereignty and location', { objective: '3.3', keep: 'At rest: disk and database encryption. In transit: TLS and VPNs. In use: access control, and secure enclaves for the data in memory. Data sovereignty: the law of the country where data is stored applies, so where you store it matters.' }),
    table(
      ['State', 'Where the data is', 'How to protect it'],
      [
        ['**At rest**', 'Stored on a disk, in a database, in a backup', 'Full-disk, database or file encryption; permissions'],
        ['**In transit**', 'Moving across a network', 'TLS, IPsec VPNs, SSH'],
        ['**In use**', 'Being processed in memory by an application', 'Access control, least privilege, secure enclaves that keep it isolated while it is processed'],
      ],
    ),
    p('**Data sovereignty** means data is subject to the laws of the country where it is physically stored. A company that keeps EU customers\' data on servers in another country can break EU privacy law, and the other country\'s authorities may be able to demand it. That is why cloud services let customers choose the **region** where data is stored.'),
    p('**Geolocation** works out where a user or device is, from its IP address or GPS. It feeds **geographic restrictions**: blocking sign-ins from countries where the company has no staff, or allowing an app only inside the office (a geofence).'),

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
      ],
    ),
    exam('Pick by the requirement. "Support staff must confirm a card without seeing it" is **masking**. "The shop must never store card numbers" is **tokenization**. "Prove a file has not changed" is **hashing**. "Unreadable if the laptop is stolen" is **encryption** at rest.'),
    {
      type: 'cta', to: '/lessons/data-protection', icon: 'touch_app',
      label: 'Practice it hands-on: protecting data',
      note: 'Label a file share, then choose hashing, tokenization, masking or encryption for each column of a customer table.',
    },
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
