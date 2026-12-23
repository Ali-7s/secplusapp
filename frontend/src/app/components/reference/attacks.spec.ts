import { ATTACK_CATEGORIES, ATTACKS, PORTS } from './reference-data';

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

  describe('Port or protocol column', () => {
    const via = (name: string) => ATTACKS.find(a => a.name === name)?.via?.map(v => v.on) ?? [];
    /** The numbers a reference port row covers: "67/68" gives 67 and 68, "137-139" gives 137 to 139. */
    const numbers = (port: string) => port.split('/').flatMap(p => {
      const [lo, hi] = p.split('-').map(Number);
      return hi ? Array.from({ length: hi - lo + 1 }, (_, i) => lo + i) : [lo];
    });

    it('names only ports the reference lists, with their own protocol names and transport', () => {
      for (const a of ATTACKS) for (const v of a.via ?? []) {
        const m = v.on.match(/^(TCP|UDP|TCP\/UDP) ([\d/, ]+) \(([^)]+)\)$/);
        if (!m) { expect(v.on).withContext(a.name).toMatch(/^(TCP|UDP|Many TCP and UDP ports|.+ \(no port\))$/); continue; }
        const ports = m[2].split(', ').map(p => p.split('/').map(Number));
        const names = m[3].split(', ');
        expect(names.length).withContext(a.name + ': ' + v.on).toBe(ports.length);
        ports.forEach((nums, i) => {
          const row = PORTS.find(p => nums.every(n => numbers(p.port).includes(n)));
          expect(row).withContext(a.name + ': ' + v.on).toBeDefined();
          if (!row) return;
          expect(row.protocol).withContext(a.name + ': ' + v.on).toContain(names[i]);
          expect(row.transport.split('/')).withContext(a.name + ': ' + v.on).toContain(m[1] === 'TCP/UDP' ? 'TCP' : m[1]);
        });
      }
    });

    it('says how each port is used, in sentences with no dashes', () => {
      for (const a of ATTACKS) {
        if (a.via) expect(a.via.length).withContext(a.name).toBeGreaterThan(0);
        for (const v of a.via ?? []) {
          expect(v.how.length).withContext(a.name).toBeGreaterThan(20);
          expect(v.how.length).withContext(a.name).toBeLessThan(170);
          expect(v.how).withContext(a.name).toMatch(/\.$/);
          expect(v.on + v.how).withContext(a.name).not.toMatch(/[–—]| - /);
        }
      }
    });

    it('keeps the links the exam leans on', () => {
      expect(via('Worm')).toContain('TCP 445 (SMB)');
      expect(via('Pass-the-hash')).toContain('TCP 445 (SMB)');
      expect(via('Amplified attack (amplification)')).toContain('UDP 53 (DNS)');
      expect(via('DNS tunneling')).toContain('UDP 53 (DNS)');
      expect(via('Zone transfer abuse')).toContain('TCP 53 (DNS)');
      expect(via('Rogue DHCP server')).toContain('UDP 67/68 (DHCP)');
      expect(via('ARP poisoning')).toContain('ARP (no port)');
      expect(via('SSL stripping')).toContain('TCP 80 (HTTP)');
      expect(via('Brute force attack')).toContain('TCP 3389 (RDP)');
    });
  });
});
