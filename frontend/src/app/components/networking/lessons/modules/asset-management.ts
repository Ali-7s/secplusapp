import { LessonBody } from '../../networking.model';
import { exam, h, mcq, p, recap, table, trap, words } from '../dsl';

export const ASSET_MANAGEMENT: LessonBody = {
  goals: [
    'Explain why security starts at procurement, and what to check before buying',
    'Give every asset an owner and a classification, and keep an accurate inventory',
    'Tell an inventory from enumeration',
    'Choose between sanitization and destruction, and know what certification and data retention add',
  ],
  blocks: [
    recap('Module 9 covered **classification** labels, which the **data owner** sets. Asset management follows every device, program and data set from the day it is bought to the day it is destroyed, because you cannot protect what you do not know you have.'),
    words(
      ['Asset', 'Anything of value to the organization: hardware, software, data, even a cloud account'],
      ['Procurement', 'The process of choosing and buying something'],
      ['Inventory', 'The list of every asset, with its owner, location and details'],
      ['CMDB (configuration management database)', 'A database of assets and how they connect, used by IT to manage them'],
      ['Enumeration', 'Actively discovering what is out there, such as scanning a network for devices'],
      ['Sanitization', 'Removing data from storage so it cannot be recovered, leaving the device usable'],
      ['Destruction', 'Physically destroying storage so nothing can ever be read from it'],
      ['Data retention', 'How long data must be kept, by law or policy, before it may be destroyed'],
    ),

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
        ['**What it is**', 'The record of every asset: what it is, who owns it, where it is', 'Actively finding what is connected or installed, with scans and discovery tools'],
        ['**Answers**', 'What do we believe we have?', 'What is really out there?'],
        ['**Example**', 'A CMDB entry for each laptop with its serial number and user', 'A network scan that finds 212 devices when the inventory lists 200'],
      ],
    ),
    p('**Monitoring** and **asset tracking** keep the two in step. The differences are what matter: an unknown device on the network may be a rogue access point or shadow IT, and a listed laptop that never appears may be lost or stolen. Asset tags, barcodes and tracking software help keep the inventory accurate.'),
    exam('"The organization does not know what devices are on its network" points to **inventory** and **enumeration**. Most other controls, such as patching and monitoring, depend on having an accurate inventory first.'),

    h('Disposal and decommissioning', { objective: '4.2', keep: 'Sanitize storage that will be reused; destroy storage that holds sensitive data or cannot be wiped. Get a certificate as proof. Data retention decides when data may go; a legal hold stops it going.' }),
    p('**Decommissioning** retires an asset safely: remove it from the network, the inventory and monitoring, revoke its certificates and accounts, then deal with its storage.'),
    table(
      ['Method', 'What it does', 'Use when'],
      [
        ['**Sanitization**', 'Wipes the data so it cannot be recovered: overwriting, the drive\'s built-in secure erase, or erasing the encryption key of an encrypted drive', 'The device will be reused, sold or returned at the end of a lease'],
        ['**Destruction**', 'Physically ruins the storage: shredding, drilling, pulverizing, burning, or degaussing (a strong magnet) for magnetic disks', 'The data is highly sensitive, or the storage cannot be wiped reliably'],
        ['**Certification**', 'A written record that each item was sanitized or destroyed, often from a disposal company', 'You need proof for auditors, regulators or a client'],
      ],
    ),
    trap('**Degaussing** works only on magnetic media such as hard disks and tapes. It does nothing to SSDs and flash drives, which must be securely erased or physically destroyed. And deleting files or quick formatting a drive removes only the index: the data is still there.'),
    p('**Data retention** decides when data may be destroyed. Laws and policies set how long records must be kept (such as financial records for several years), and keeping data longer than needed only adds risk. A **legal hold** overrides the schedule: data relevant to a lawsuit or investigation must not be destroyed until the hold is lifted.'),
    {
      type: 'cta', to: '/lessons/assets', icon: 'touch_app',
      label: 'Practice it hands-on: asset management and secure disposal',
      note: 'Decide how each retired device and drive must be wiped or destroyed, and what proof to keep.',
    },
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
