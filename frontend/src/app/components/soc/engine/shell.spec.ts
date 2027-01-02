import { HostWorld } from '../../../models/exam.model';
import { historyLine } from '../terminal.component';
import { awk } from './awk';
import { Host, buildHost } from './host-world';

/** The shell behind the typed-command questions and labs, on a small host of its own. */
const WORLD: HostWorld = {
  host: 'web01',
  files: { '/var/log/auth.log': 'Nov  5 09:00:01 web01 sshd[2201]: Failed password for root from 203.0.113.50 port 40122 ssh2\n' },
};
const newHost = () => buildHost(WORLD);
const sh = (h: Host, src: string) => h.shell.run(src);
const out = (h: Host, src: string) => sh(h, src).out;

describe('host shell', () => {
  const w = newHost();

  it('runs pipes, variables, loops, arithmetic and functions', () => {
    expect(out(w, 'echo a b c | tr " " "\\n" | sort -r | head -2')).toBe('c\nb\n');
    expect(out(w, 'x=5; echo $((x * 2 + 1))')).toBe('11\n');
    expect(out(w, 'for i in 1 2 3; do echo "n$i"; done')).toBe('n1\nn2\nn3\n');
    expect(out(w, 'for ((i=0; i<3; i++)); do printf "%d," $i; done; echo')).toBe('0,1,2,\n');
    expect(out(w, 'f() { echo "hi $1"; }; f there')).toBe('hi there\n');
    expect(out(w, 'if [ 3 -gt 2 ]; then echo yes; else echo no; fi')).toBe('yes\n');
    expect(out(w, 'case web01 in web*) echo web;; *) echo other;; esac')).toBe('web\n');
    expect(out(w, 'n=0; while true; do n=$((n+1)); [ $n -ge 3 ] && break; done; echo $n')).toBe('3\n');
  });

  it('keeps output printed before break, return and exit', () => {
    expect(out(w, 'for i in 1 2 3; do echo $i; [ $i = 2 ] && break; done')).toBe('1\n2\n');
    expect(out(w, 'f() { echo one; return 0; echo two; }; f')).toBe('one\n');
    expect(out(w, 'echo before; exit 3; echo after')).toBe('before\n');
  });

  it('expands parameters', () => {
    expect(out(w, 'p=/var/log/auth.log; echo ${p##*/} ${p%.*} ${#p} ${q:-none} ${p/log/LOG}')).toBe('auth.log /var/log/auth 17 none /var/LOG/auth.log\n');
    expect(out(w, 'echo $(echo inner) "$(( 7 % 4 ))"')).toBe('inner 3\n');
  });

  it('reports errors for unknown commands and missing files', () => {
    const r = sh(w, 'nosuchcmd');
    expect(r.code).not.toBe(0);
    expect(r.err).toContain('command not found');
    expect(sh(w, 'cat /nope').err).toContain('No such file');
  });

  it('only lets the analyst write in their home and /tmp', () => {
    expect(sh(w, 'echo x > /var/log/auth.log').err).toBeTruthy();
    const w2 = newHost();
    expect(out(w2, 'echo hello > ~/note.txt; cat ~/note.txt')).toBe('hello\n');
  });
});

describe('host awk', () => {
  const run = (prog: string, text: string, fs?: string) => awk(prog, [{ name: '-', text }], { fs });

  it('splits fields, counts from the end and sums', () => {
    expect(run('{print $2, $(NF-1)}', 'a b c d\ne f g h\n')).toBe('b c\nf g\n');
    expect(run('{s += $1} END {print s}', '1\n2\n3.5\n')).toBe('6.5\n');
    expect(run('{print $2}', 'a,b\nc,d\n', ',')).toBe('b\nd\n');
  });

  it('supports arrays, printf, patterns and string functions', () => {
    expect(run('{c[$1]++} END {for (k in c) n++; print n}', 'x\ny\nx\n')).toBe('2\n');
    expect(run('/err/ {printf "%-4s|%3d\\n", $1, $2}', 'err 5\nok 6\n')).toBe('err |  5\n');
    expect(run('{gsub(/o/, "0"); print toupper($0), length($0)}', 'foo\n')).toBe('F00 3\n');
    expect(run('$2 > 10', 'a 5\nb 20\nc 100\n')).toBe('b 20\nc 100\n');
    // A field against a number compares numerically; against a string constant, as text.
    expect(run('$1 == 10', '10\n10.0\n')).toBe('10\n10.0\n');
    expect(run('$1 == "10"', '10\n10.0\n')).toBe('10\n');
  });
});

describe('host shell edge input', () => {
  const w = newHost();

  it('refuses xargs -n 0 instead of looping forever', () => {
    const r = sh(w, 'echo a | xargs -n 0 echo');
    expect(r.code).not.toBe(0);
    expect(r.display).toContain('should be >= 1');
  });

  it('treats a reversed glob range as plain text instead of crashing', () => {
    expect(() => sh(w, 'echo [z-a]*')).not.toThrow();
    expect(out(w, 'echo [z-a]*')).toBe('[z-a]*\n');
  });

  it('prints nothing for tail -c 0', () => {
    expect(out(w, 'tail -c 0 /var/log/auth.log')).toBe('');
  });

  it('shows multi-line commands in history without changing words like sudo', () => {
    expect(historyLine('grep -c sudo; echo done')).toBe('grep -c sudo; echo done');
    expect(historyLine('for i in 1 2\ndo\necho $i\ndone')).toBe('for i in 1 2; do echo $i; done');
    expect(historyLine('if true\nthen\necho y\nfi')).toBe('if true; then echo y; fi');
  });
});
