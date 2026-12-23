import { CliQuestion, HostWorld } from '../../../models/exam.model';
import { LESSON_BODIES } from '../../networking/lessons/lessons';
import { checkCommand, diagnoseCommand, runOnHost } from './host-world';

/** The Linux machines behind the terminal PBQs and labs: what needs sudo, what changes the machine, how answers are judged. */
describe('host world', () => {
  const world: HostWorld = {
    host: 'web01', ip: '10.0.2.10',
    rules: ['-A INPUT -p tcp --dport 22 -j ACCEPT'],
    files: {
      '/etc/shadow': { text: 'root:$6$a:20400:0:99999:7:::\ntkim:$6$b:20400:0:99999:7:::\n', mode: '640', group: 'shadow' },
      '/etc/passwd': 'root:x:0:0:root:/root:/bin/bash\ntkim:x:1002:1002::/home/tkim:/bin/bash\n',
      '/etc/group': 'sudo:x:27:analyst,tkim\n',
      '/srv/db.conf': { text: 'password=x\n', owner: 'appsvc', group: 'appsvc' },
      '~/notes.txt': 'one\ntwo\n',
    },
    procs: [{ pid: 2231, user: 'www-data', cmd: '/tmp/miner -o 192.0.2.66:3333' }],
    socks: [{ proto: 'tcp', state: 'ESTAB', local: '10.0.2.10:51544', peer: '192.0.2.66:3333', proc: 'miner', pid: 2231 }],
    services: [{ name: 'telnet', desc: 'Telnet server', active: true, enabled: true }],
  };

  it('needs sudo to read protected files and to change what is not yours', () => {
    expect(runOnHost(world, 'cat /etc/shadow').err).toContain('Permission denied');
    expect(runOnHost(world, 'sudo cat /etc/shadow').out).toContain('tkim');
    expect(runOnHost(world, 'chmod 600 /srv/db.conf').err).toBeTruthy();
    expect(runOnHost(world, 'kill 2231').err).toBeTruthy();
    expect(runOnHost(world, 'iptables -L').err).toContain('Permission denied');
    expect(runOnHost(world, 'chmod 600 ~/notes.txt').err).toBe('');
  });

  it('ends a process with its connections, and keeps a service off after disable --now', () => {
    expect(runOnHost(world, 'sudo kill 2231; sudo ss -tnp').out).not.toContain('3333');
    const out = runOnHost(world, 'sudo systemctl disable --now telnet; systemctl is-active telnet; systemctl is-enabled telnet').out;
    expect(out.trimEnd().split('\n').slice(-2)).toEqual(['inactive', 'disabled']);
  });

  it('loads the firewall rules a world starts with and inserts or appends around them', () => {
    expect(runOnHost(world, 'sudo iptables -I INPUT -s 203.0.113.77 -j DROP; sudo iptables -L INPUT -n').out.split('\n')[2]).toMatch(/^DROP .*203\.0\.113\.77/);
    expect(runOnHost(world, 'sudo iptables -A INPUT -s 203.0.113.77 -j DROP; sudo iptables -L INPUT -n').out.split('\n')[2]).toMatch(/^ACCEPT .*dpt:22/);
  });

  it('locks an account and takes it out of a group', () => {
    expect(runOnHost(world, 'sudo usermod -L tkim; sudo passwd -S tkim').out).toMatch(/^tkim L/);
    expect(runOnHost(world, 'sudo gpasswd -d tkim sudo; cat /etc/group').out).toMatch(/\nsudo:x:27:analyst\n$/);
  });

  it('marks a command right when it does the same job, and never when it only prints the answer', () => {
    const count = { prompt: '', answer: 'grep -c Failed /var/log/auth.log', compare: 'number' as const, uses: ['grep', 'wc'], why: '' };
    const logs: HostWorld = { host: 'h', files: { '/var/log/auth.log': 'Failed a\nok\nFailed b\n' } };
    expect(checkCommand(logs, count, 'grep Failed /var/log/auth.log | wc -l')).toBeTrue();
    expect(checkCommand(logs, count, 'echo 2')).toBeFalse();
    expect(checkCommand(logs, count, 'grep -c ok /var/log/auth.log')).toBeFalse();

    const lock = { prompt: '', answer: 'sudo chmod 600 /srv/db.conf', check: 'state' as const, why: '' };
    expect(checkCommand(world, lock, 'sudo chmod u=rw,go= /srv/db.conf')).toBeTrue();
    expect(checkCommand(world, lock, 'chmod 600 /srv/db.conf')).toBeFalse();
    expect(checkCommand(world, lock, 'sudo chmod 640 /srv/db.conf')).toBeFalse();
  });

  it('lists open files with lsof: a process\'s folder, program and connections, and who holds an address', () => {
    const miner: HostWorld = { ...world, procs: [{ ...world.procs![0], cwd: '/tmp' }] };
    const byPid = runOnHost(miner, 'sudo lsof -p 2231').out;
    expect(byPid).toMatch(/cwd +DIR .*\/tmp\n/);
    expect(byPid).toMatch(/txt +REG .*\/tmp\/miner\n/);
    expect(byPid).toContain('10.0.2.10:51544->192.0.2.66:3333 (ESTABLISHED)');
    expect(runOnHost(miner, 'sudo lsof -i @192.0.2.66').out.split('\n')[1]).toMatch(/^miner +2231 +www-data/);
    expect(runOnHost(miner, 'sudo lsof -i @192.0.2.99').out).toBe('');
    // Without sudo another account's process shows nothing, or "Permission denied" when asked for by PID.
    expect(runOnHost(miner, 'lsof -i @192.0.2.66').out).toBe('');
    expect(runOnHost(miner, 'lsof -p 2231').out).toContain('Permission denied');
    // -t gives PIDs that kill can take.
    expect(runOnHost(miner, 'sudo kill $(sudo lsof -t -i :3333); sudo ss -tnp').out).not.toContain('192.0.2.66');
  });

  it('shows chosen processes in full with ps -fp', () => {
    expect(runOnHost(world, 'ps -fp 2231').out).toMatch(/^UID +PID +PPID .*\nwww-data +2231 +1 .*\/tmp\/miner -o 192\.0\.2\.66:3333\n$/);
  });

  it('marks a task on the host its earlier commands left behind', () => {
    const task = { prompt: '', answer: 'sudo ss -tnp', uses: ['ss'], before: ['sudo kill 2231'], why: '' };
    expect(checkCommand(world, task, 'sudo ss -tnp')).toBeTrue();
    expect(runOnHost(world, 'sudo ss -tnp', task.before).out).not.toContain('miner');
  });

  it('checks downloads against a list of published hashes', () => {
    const files: HostWorld = { host: 'h', files: { '~/a.txt': 'hello\n' } };
    const hash = runOnHost(files, 'sha256sum a.txt').out.split(' ')[0];
    expect(hash).toBe('5891b5b522d5df086d0ff0b110fbd9d21bb4fc7163af34d08286a2e846f6be03');
    const sums: HostWorld = { host: 'h', files: { '~/a.txt': 'hello\n', '~/b.txt': 'changed\n', '~/SUMS': `${hash}  a.txt\n${hash}  b.txt\n` } };
    const r = runOnHost(sums, 'sha256sum -c SUMS');
    expect(r.out).toBe('a.txt: OK\nb.txt: FAILED\n');
    expect(r.err).toContain('did NOT match');
  });

  it('refuses a lowercase iptables target, as a real server does', () => {
    expect(runOnHost(world, 'sudo iptables -I INPUT -s 203.0.113.77 -j drop').err).toContain("Couldn't load target `drop'");
    expect(runOnHost(world, 'sudo iptables -I INPUT -s 203.0.113.77 -j DROP').err).toBe('');
  });

  it('says what was wrong with a typed command, not only why the answer is right', () => {
    const task = { prompt: 'Block 203.0.113.77 first', answer: 'sudo iptables -I INPUT -s 203.0.113.77 -j DROP', check: 'state' as const, why: 'First match wins.' };
    const miss = (typed: string) => diagnoseCommand(world, task, typed);
    expect(miss('sudo iptables -I INPUT -s 203.0.113.77 -j drop')).toContain('Linux is case-sensitive: you typed "drop" where the answer has "DROP".');
    expect(miss('sudo iptables -I INPUT -s 203.0.113.77 -j drop')).toContain("Couldn't load target");
    expect(miss('iptables -I INPUT -s 203.0.113.77 -j DROP')).toContain('It needs sudo');
    expect(miss('sudo iptables -I INPUT -s 203.0.113.7 -j DROP')).toContain('You typed "203.0.113.7" where the answer has "203.0.113.77".');
    expect(miss('sudo iptables -A INPUT -s 203.0.113.77 -j DROP')).toContain('You typed "-A" where the answer has "-I".');
    expect(miss('sudo iptables -I INPUT -j DROP')).toContain('Missing: "-s" "203.0.113.77".');
    expect(miss('sudo ufw deny from 203.0.113.77')).toContain('This task needs "iptables"');
    expect(miss(task.answer.replace('-j DROP', '-j DROP -p tcp --dport 22'))).toContain('Not in the answer');
  });

  it('gives every Linux lab a model answer that passes its own check', () => {
    const labs = Object.values(LESSON_BODIES).flatMap(b => b.blocks).flatMap(b => (b.type === 'termlab' && b.question.kind === 'cli' ? [b.question as CliQuestion] : []));
    expect(labs.length).toBeGreaterThanOrEqual(5);
    for (const q of labs) {
      q.tasks.forEach((t, i) => {
        if (t.options) expect(t.options).withContext(`${q.id} ${i}`).toContain(t.answer);
        else expect(checkCommand(q.world, t, t.answer)).withContext(`${q.id} ${i}`).toBeTrue();
      });
    }
  });
});
