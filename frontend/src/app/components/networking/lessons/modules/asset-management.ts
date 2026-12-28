import { LessonBody } from '../../networking.model';
import { decide, exam, h, mcq, p, recap, table, trap, words } from '../dsl';
import { handsOn, wordsFrom } from '../hands-on';

export const ASSET_MANAGEMENT: LessonBody = {
  goals: [
    'Explain why security starts at procurement, and what to check before buying',
    'Give every asset an owner and a classification, and keep an accurate inventory',
    'Tell an inventory from enumeration',
    'Choose between sanitization and destruction, and know what certification and data retention add',
  ],
  blocks: [
    recap('The 3.3 module covered **classification** labels, which the **data owner** sets. Asset management follows every device, program and data set from the day it is bought to the day it is destroyed, because you cannot protect what you do not know you have.'),
    words(
      ['Asset', 'Anything of value to the organization: hardware, software, data, even a cloud account'],
      ['Procurement', 'The process of choosing and buying something'],
      ['Inventory', 'The list of every asset, with its owner, location and details'],
      ['Configuration management database (CMDB)', 'A database of assets and how they connect, used by IT to manage them'],
      ['Enumeration', 'Actively discovering what is out there, such as scanning a network for devices'],
      ['Sanitization', 'Removing data from storage so it cannot be recovered, leaving the device usable'],
      ['Destruction', 'Physically destroying storage so nothing can ever be read from it'],
      ['Data retention', 'How long data must be kept, by law or policy, before it may be destroyed'],
      ...wordsFrom('assets', 'Asset owner', 'Degaussing', 'Cryptographic erase', 'Certificate of destruction'),
    ),

    h('One laptop\'s life', { objective: '4.2', keep: 'Approved purchase from a legitimate source, then a tag, an inventory entry, an owner and a classification; tracked while in use; at the end, removed from every system, sanitized or destroyed, and certified.' }),
    p('Follow laptop **FC-1187** through Fernco, from the order to the shredder. Each step closes a gap an attacker could use.'),
    {
      type: 'sequence', title: 'FC-1187 from purchase to disposal',
      steps: [
        { from: 'IT', to: 'Reseller', label: 'Buy an approved model',
          note: '**Procurement**: a model on the approved list, still supported by its maker, bought from an authorized reseller. A cheap gray-market unit may arrive tampered or out of warranty.' },
        { from: 'IT', to: 'CMDB', label: 'Tag and record it',
          note: 'Asset tag FC-1187, serial number, model and purchase date go into the **inventory** (the CMDB), before it ever joins the network.' },
        { from: 'IT', to: 'A Patel', label: 'Assign an owner',
          note: '**Ownership**: A Patel uses it; the sales manager owns it. It will hold customer pricing, so it is **classified** Confidential: encrypted disk, no personal cloud sync.' },
        { from: 'FC-1187', to: 'CMDB', label: 'Checks in every day',
          note: '**Monitoring and asset tracking**: the management agent reports patch level and location. Weekly **enumeration** scans confirm it is still on the network.' },
        { from: 'IT', to: 'FC-1187', label: 'Decommission',
          note: 'After four years: removed from the directory, the device manager and monitoring; its certificate revoked; the disk **sanitized** by erasing the encryption key; the CMDB entry closed.' },
        { from: 'Recycler', to: 'IT', label: 'Certificate of destruction',
          note: 'The recycler shreds the old drive pulled during a repair and sends a **certificate** listing its serial number. Auditors will ask for it.' },
      ],
    },

    h('Buying, owning and classifying', { objective: '4.2', keep: 'Security starts at procurement: check vendors and buy only approved products. Then give every asset an owner who is accountable for it, and a classification that sets how it is handled.' }),
    p('Security starts before anything arrives. The **acquisition** or **procurement** process makes sure new hardware, software and services are approved and checked: is the vendor trustworthy and still supported, does the product meet the security standards, and does it come from a legitimate source rather than a gray-market seller of possibly tampered goods?'),
    p('Once it arrives, every asset is **assigned** and **accounted for**:'),
    table(
      ['Step', 'Why it matters'],
      [
        ['**Ownership**', 'A named owner is accountable for the asset: approving access, keeping it patched, and retiring it. Assets with no owner get forgotten'],
        ['**Classification**', 'Its label (public, confidential, restricted and so on) decides how it is protected, where it may go and how it is destroyed'],
      ],
    ),

    h('Tracking assets', { objective: '4.2', keep: 'An inventory lists what you think you have; enumeration discovers what is really there. Compare the two to find unknown devices and missing ones.' }),
    table(
      ['', 'Inventory', 'Enumeration'],
      [
        ['**What it is**', 'The record of every asset: what it is, who owns it, where it is. Running it is **IT asset management (ITAM)**, which also tracks software licenses and **end of service (EOS)** dates, after which the maker stops support', 'Actively finding what is connected or installed, with scans and discovery tools'],
        ['**Answers**', 'What do we believe we have?', 'What is really out there?'],
        ['**Example**', 'A CMDB entry for each laptop with its serial number and user', 'A network scan that finds 212 devices when the inventory lists 200'],
      ],
    ),
    p('**Monitoring** and **asset tracking** keep the two in step. The differences are what matter: an unknown device on the network may be a rogue access point or shadow IT, and a listed laptop that never appears may be lost or stolen. Asset tags, barcodes and tracking software help keep the inventory accurate.'),
    table(
      ['Inventory says', 'Scan finds', 'What it may mean', 'Action'],
      [
        ['FC-1187, A Patel', 'FC-1187 online', 'All as expected', 'Nothing'],
        ['FC-0932, J Novak', 'Not seen for 60 days', 'Lost, stolen, or in a drawer', 'Find it; if lost, report it and revoke its access'],
        ['Nothing', 'An unknown access point', 'A rogue device or shadow IT', 'Locate it, remove it or bring it under management'],
        ['FC-0544, owner left in March', 'FC-0544 online', 'Nobody is accountable for it', 'Assign a new owner or decommission it'],
      ],
    ),
    exam('"The organization does not know what devices are on its network" points to **inventory** and **enumeration**. Most other controls, such as patching and monitoring, depend on having an accurate inventory first.'),
    ...handsOn('assets', 'Reconcile the inventory'),

    h('Disposal and decommissioning', { objective: '4.2', keep: 'Sanitize storage that will be reused; destroy storage that holds sensitive data or cannot be wiped. Get a certificate as proof. Data retention decides when data may go; a legal hold stops it going.' }),
    p('**Decommissioning** retires an asset safely: remove it from the network, the inventory and monitoring, revoke its certificates and accounts, then deal with its storage.'),
    table(
      ['Method', 'What it does', 'Use when'],
      [
        ['**Sanitization** (data sanitization)', 'Wipes the data so it cannot be recovered: overwriting, the drive\'s built-in secure erase, or erasing the encryption key of an encrypted drive', 'The device will be reused, sold or returned at the end of a lease'],
        ['**Destruction** (data destruction)', 'Physically ruins the storage: shredding, drilling, pulverizing, burning, or degaussing (a strong magnet) for a spinning **hard disk drive (HDD)**', 'The data is highly sensitive, or the storage cannot be wiped reliably'],
        ['**Certification**', 'A written record that each item was sanitized or destroyed, often from a disposal company', 'You need proof for auditors, regulators or a client'],
      ],
    ),
    table(
      ['Media', 'To reuse it', 'To destroy it'],
      [
        ['Hard disk (magnetic)', 'Overwrite it', 'Degauss, then shred or drill'],
        ['Solid state drive (SSD) or Universal Serial Bus (USB) flash drive', 'Secure erase, or erase the encryption key', 'Shred or pulverize (degaussing does nothing)'],
        ['Phone or tablet', 'Factory reset of an encrypted device', 'Shred'],
        ['Backup tape', 'Overwrite it', 'Degauss, then shred or burn'],
        ['Paper', 'Not reused', 'Cross-cut shred, pulp or burn'],
      ],
    ),
    trap('**Degaussing** works only on magnetic media such as hard disks and tapes. It does nothing to SSDs and flash drives, which must be securely erased or physically destroyed. So when a question asks for the method that leaves data **completely unrecoverable**, pick thorough physical destruction such as pulverizing or fine shredding: a hammer or coarse shredding leaves readable pieces. And deleting files or quick formatting a drive removes only the index: the data is still there.'),
    p('**Data retention** decides when data may be destroyed. Laws and policies set how long records must be kept (such as financial records for several years), and keeping data longer than needed only adds risk. A **legal hold** overrides the schedule: data relevant to a lawsuit or investigation must not be destroyed until the hold is lifted.'),
    ...handsOn('assets', 'Dispose of it safely'),

    h('Asset decisions', { objective: '4.2', keep: 'Buy from approved sources, record before connecting, give every asset an owner, reconcile inventory with scans, sanitize what is reused, destroy what is sensitive, and keep anything under legal hold.' }),
    decide('Fernco\'s asset desk', [
      {
        situation: 'A manager found the same laptop model 30% cheaper on an online marketplace from an unknown seller.',
        question: 'What should procurement do?',
        options: [
          { text: 'Buy it, then wipe and reinstall it on arrival', feedback: 'Tampering can sit in firmware that a reinstall never touches, and warranty and support may be missing.' },
          { text: 'Buy from an authorized reseller on the approved list', best: true, feedback: 'Right. A legitimate source lowers the chance of tampered or counterfeit hardware and keeps vendor support.' },
          { text: 'Buy it but keep it off the inventory until tested', feedback: 'An unrecorded device is exactly what asset management exists to prevent.' },
        ],
      },
      {
        situation: 'The weekly scan shows a server that nobody can name, running an old web server.',
        question: 'What comes first?',
        options: [
          { text: 'Find its owner and add it to the inventory, or remove it', best: true, feedback: 'Right. Until someone owns it, nobody patches it. Identify it, then manage it or take it off the network.' },
          { text: 'Patch it straight away', feedback: 'Patching an unknown system can break something important, and it stays unowned afterward.' },
          { text: 'Ignore it, since it was not on the inventory', feedback: 'Unknown systems are the ones attackers find first. The scan is telling you the inventory is wrong.' },
        ],
      },
      {
        situation: 'Twenty old hard disks held payroll records. The disks will never be used again.',
        question: 'Which disposal fits?',
        options: [
          { text: 'Quick format and recycle them', feedback: 'A quick format removes only the index; the payroll records stay readable.' },
          { text: 'Overwrite them and sell them', feedback: 'Overwriting suits reuse, but these hold sensitive data and will not be reused, so destroy them.' },
          { text: 'Shred them and keep the certificate of destruction', best: true, feedback: 'Right. Sensitive data on storage that will not be reused is destroyed, with a certificate as proof.' },
        ],
      },
      {
        situation: 'The retention schedule says to delete 2019 contracts this month, but legal says a customer is suing over one of them.',
        question: 'What happens to the 2019 contracts?',
        options: [
          { text: 'Keep them under a legal hold until legal lifts it', best: true, feedback: 'Right. A legal hold overrides the retention schedule for anything relevant to the case.' },
          { text: 'Delete them on schedule, as policy says', feedback: 'Destroying evidence under a legal hold can bring court penalties, whatever the schedule says.' },
          { text: 'Keep only the one contract in dispute', feedback: 'The hold covers everything relevant, which legal decides, not just the one document.' },
        ],
      },
    ], 'Decide each case at the asset desk.'),
  ],
  check: [
    mcq('A network scan finds 40 devices that are not in the asset inventory. Which activity found the gap?',
      'Enumeration', ['Classification', 'Sanitization', 'Procurement'],
      'Enumeration actively discovers what is really connected; comparing it with the inventory shows what nobody recorded.'),
    mcq('Leased laptops with encrypted SSDs are going back to the leasing company. What is the best way to protect the data?',
      'Sanitize the drives, such as by erasing their encryption keys', ['Degauss each drive with a strong magnet', 'Delete the user files and empty the trash', 'Quick format each drive before returning it'],
      'The laptops must stay usable, so sanitize. Degaussing does nothing to SSDs, and deleting or formatting leaves the data recoverable.'),
    mcq('Auditors ask for proof that last year\'s retired hard drives were destroyed. What should the company provide?',
      'Certificates of destruction', ['The asset inventory', 'The data retention policy', 'A vulnerability scan report'],
      'Certification is the written proof that each item was sanitized or destroyed.'),
    mcq('The retention schedule says to delete emails after three years, but some are needed for an ongoing lawsuit. What applies?',
      'A legal hold keeps them until it is lifted', ['The retention schedule deletes them as planned', 'They are sanitized but the device is kept', 'They are reclassified as public data'],
      'A legal hold overrides the normal retention schedule for anything relevant to the case.'),
  ],
};
