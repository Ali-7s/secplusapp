import { ATTACK_CATEGORIES, ATTACKS } from './reference-data';

describe('Reference attacks table', () => {
  /** Every attack the SY0-701 outline names (2.2, 2.3, 2.4), as it appears in the table's names. */
  const OUTLINE = [
    // 2.4 malware, physical, network, application, cryptographic and password attacks
    'Ransomware', 'Trojan', 'Worm', 'Spyware', 'Bloatware', 'Virus', 'Keylogger', 'Logic bomb', 'Rootkit',
    'Physical brute force', 'RFID cloning', 'Environmental',
    'DDoS', 'Amplified', 'Reflected', 'DNS poisoning', 'Evil twin', 'Deauthentication', 'Rogue access point',
    'Wireless jamming', 'On-path', 'Credential replay', 'Fileless malware',
    'Command injection', 'SQL injection', 'Memory injection', 'Buffer overflow', 'Replay attack', 'Privilege escalation',
    'request forgery (CSRF)', 'request forgery (SSRF)', 'Directory traversal',
    'Downgrade', 'Collision', 'Birthday', 'Password spraying', 'Brute force attack', 'Dictionary attack',
    // 2.2 threat vectors and social engineering
    'Phishing', 'Business email compromise', 'Steganography', 'Vishing', 'Smishing', 'USB', 'Bluejacking', 'Bluesnarfing',
    'Open service ports', 'Default credentials', 'Supply chain', 'Misinformation', 'Disinformation', 'Impersonation',
    'Pretexting', 'Watering hole', 'Brand impersonation', 'Typosquatting', 'Unpatched', 'End-of-life',
    // 2.3 vulnerabilities
    'Race condition', 'Malicious update', 'Cross-site scripting', 'Firmware', 'VM escape', 'Resource reuse',
    'Misconfiguration', 'Side loading', 'Jailbreaking', 'Zero-day',
  ];

  it('covers every attack the outline names', () => {
    const names = ATTACKS.map(a => a.name.toLowerCase());
    for (const want of OUTLINE) expect(names.some(n => n.includes(want.toLowerCase()))).withContext(want).toBeTrue();
  });

  it('has one row per attack, each in a listed group with a filled group', () => {
    const names = ATTACKS.map(a => a.name);
    expect(new Set(names).size).toBe(names.length);
    for (const a of ATTACKS) expect(ATTACK_CATEGORIES).withContext(a.name).toContain(a.category);
    for (const c of ATTACK_CATEGORIES) expect(ATTACKS.some(a => a.category === c)).withContext(c).toBeTrue();
  });

  it('says what each attack does and how to harden against it, in sentences with no dashes', () => {
    for (const a of ATTACKS) {
      for (const text of [a.does, a.harden]) {
        expect(text.length).withContext(a.name).toBeGreaterThan(20);
        expect(text.length).withContext(a.name).toBeLessThan(240);
        expect(text).withContext(a.name).toMatch(/\.$/);
        expect(text).withContext(a.name).not.toMatch(/[–—]| - /);
      }
    }
  });
});
