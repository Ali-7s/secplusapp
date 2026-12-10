import { expansionCheck, expansionWords, meaningsCheck, mentions, numbersIn } from './typed-answer';

describe('typed answers', () => {
  it('finds a name however it is written, but only as whole words', () => {
    expect(mentions('sha256 is fine', 'SHA-256')).toBeTrue();
    expect(mentions('use SHA 256', 'SHA-256')).toBeTrue();
    expect(mentions('POP3S', 'POP3')).toBeFalse();
    expect(mentions('tacacs+', 'TACACS+')).toBeTrue();
  });

  it('reads numbers as digits, and as words when asked', () => {
    expect(numbersIn('UDP 67/68')).toEqual([67, 68]);
    expect(numbersIn('POP3 is TCP 110')).toEqual([110]);
    expect(numbersIn('three disks, survives one', true)).toEqual([3, 1]);
  });

  it('reads a port glued to its protocol or to "port"', () => {
    expect(numbersIn('tcp443')).toEqual([443]);
    expect(numbersIn('port22, ports 80')).toEqual([22, 80]);
    expect(numbersIn('UDP161 and tcp/162', true)).toEqual([161, 162]);
    expect(numbersIn('POP3 or SNMPv3')).toEqual([]);
  });

  it('marks an expansion right in any order and case, forgiving small typos', () => {
    const check = expansionCheck('Recovery Time Objective');
    expect(check('recovery time objective').right).toBeTrue();
    expect(check('Objective for recovery time').right).toBeTrue();
    expect(check('Recovery Time Objectives').right).toBeTrue();
    const typo = check('Recovery Tme Objectvie');
    expect(typo.right).toBeFalse();
    const close = check('Recovery Time Objectvie');
    expect(close.right).toBeTrue();
    expect(close.note).toContain('objective');
  });

  it('takes a hyphenated word typed as one, and a number without "bit"', () => {
    expect(expansionCheck('Wi-Fi Protected Access')('WiFi protected access').right).toBeTrue();
    expect(expansionCheck('Multi-Factor Authentication')('multifactor authentication').right).toBeTrue();
    expect(expansionCheck('Pre-shared Key')('preshared key').right).toBeTrue();
    expect(expansionCheck('Non-Disclosure Agreement')('nondisclosure agreement').right).toBeTrue();
    expect(expansionCheck('Real-Time Operating System')('realtime operating system').right).toBeTrue();
    expect(expansionCheck('Single Sign-On')('single signon').right).toBeTrue();
    expect(expansionCheck('Man-in-the-Middle')('maninthemiddle').right).toBeTrue();
    expect(expansionCheck('Advanced Encryption Standards 256-bit')('advanced encryption standard 256').right).toBeTrue();
    expect(expansionCheck('Advanced Encryption Standards 256-bit')('advanced encryption standard 256bit').right).toBeTrue();
    expect(expansionCheck('Advanced Encryption Standards 256-bit')('advanced encryption standard').right).toBeFalse();
  });

  it('does not take a different real word for a typo', () => {
    const aes = expansionCheck('Advanced Encryption Standard');
    expect(aes('Advanced Decryption Standard').right).toBeFalse();
    expect(aes('Advanced Encrpytion Standard').right).toBeTrue();
    expect(expansionCheck('Network Address Translation')('Network Address Transaction').right).toBeFalse();
    expect(expansionCheck('Structured Exception Handling')('Structured Execution Handling').right).toBeFalse();
    expect(expansionCheck('Intrusion Detection System')('Intrusion Rejection System').right).toBeFalse();
    const known = expansionWords(['Data Projection Standard 2']);
    expect([...known]).toEqual(['data', 'projection', 'standard']);
    expect(expansionCheck('Data Protection Officer')('data projection officer').right).withContext('no word list: a typo').toBeTrue();
    expect(expansionCheck('Data Protection Officer', known)('data projection officer').right).toBeFalse();
    // Another form of the same word still passes as close.
    expect(expansionCheck('Self-Encrypting Drive', expansionWords(['Advanced Encryption Standard']))('self encryption drive').right).toBeTrue();
  });

  it('accepts any official meaning of an acronym, marking a miss against the closest', () => {
    const mac = meaningsCheck('Mandatory Access Control', ['Media Access Control', 'Message Authentication Code']);
    expect(mac('mandatory access control')).toEqual(jasmine.objectContaining({ right: true }));
    const other = mac('message authentication code');
    expect(other.right).toBeTrue();
    expect(other.note).toContain('Mandatory Access Control');
    expect(mac('message code').note).toBe('Missing: authentication.');
  });

  it('says which words are missing', () => {
    const v = expansionCheck('Authentication Header')('Authentication');
    expect(v.right).toBeFalse();
    expect(v.note).toBe('Missing: header.');
  });
});
