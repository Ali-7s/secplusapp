import { CliQuestion, InvestigateQuestion } from '../../../../models/exam.model';
import { Block, LessonBody } from '../../networking.model';
import { exam, h, mcq, p, recap, table, trap, words } from '../dsl';

const termlab = (title: string, question: CliQuestion | InvestigateQuestion): Block => ({ type: 'termlab', title, question });

const AUTH_LOG = `Nov 18 01:58:02 web01 CRON[5120]: pam_unix(cron:session): session opened for user root
Nov 18 02:11:40 web01 sshd[5203]: Failed password for root from 203.0.113.50 port 40112 ssh2
Nov 18 02:11:43 web01 sshd[5203]: Failed password for root from 203.0.113.50 port 40112 ssh2
Nov 18 02:11:47 web01 sshd[5207]: Failed password for invalid user admin from 203.0.113.50 port 40131 ssh2
Nov 18 02:11:50 web01 sshd[5207]: Failed password for invalid user admin from 203.0.113.50 port 40131 ssh2
Nov 18 02:11:54 web01 sshd[5211]: Failed password for root from 203.0.113.50 port 40150 ssh2
Nov 18 02:11:58 web01 sshd[5211]: Failed password for invalid user test from 203.0.113.50 port 40150 ssh2
Nov 18 02:12:01 web01 sshd[5215]: Failed password for root from 203.0.113.50 port 40177 ssh2
Nov 18 02:12:05 web01 sshd[5215]: Failed password for invalid user oracle from 203.0.113.50 port 40177 ssh2
Nov 18 03:40:12 web01 sshd[5388]: Failed password for mlee from 198.51.100.23 port 52210 ssh2
Nov 18 03:40:19 web01 sshd[5388]: Failed password for mlee from 198.51.100.23 port 52210 ssh2
Nov 18 03:40:25 web01 sshd[5388]: Accepted password for mlee from 198.51.100.23 port 52210 ssh2
Nov 18 03:41:02 web01 sudo:     mlee : TTY=pts/1 ; PWD=/home/mlee ; USER=root ; COMMAND=/usr/bin/cat /etc/shadow
Nov 18 07:55:31 web01 sshd[6120]: Accepted publickey for analyst from 10.0.8.15 port 50100 ssh2
Nov 18 08:00:01 web01 CRON[6201]: pam_unix(cron:session): session opened for user root
`;

const LOG_LAB: CliQuestion = {
  id: 'lab-linux-log', kind: 'cli', domain: 4, objective: '4.9',
  scenario: 'The SIEM flagged SSH on web01 overnight. Its sign-in log is /var/log/auth.log.',
  stem: 'Answer each task with a command.',
  world: { host: 'web01', ip: '10.0.2.10', files: { '/var/log/auth.log': { text: AUTH_LOG, mode: '640', owner: 'syslog', group: 'adm' } } },
  tasks: [
    { prompt: 'Count the failed password attempts in the log.', answer: 'grep -c "Failed password" /var/log/auth.log', compare: 'number', uses: ['grep', 'awk', 'wc'],
      why: 'grep -c counts the lines that match instead of printing them: 10, eight from one address and two for mlee. grep "Failed password" /var/log/auth.log | wc -l does the same in two steps.' },
    { prompt: 'Show only the successful sign-ins (the lines with Accepted).', answer: 'grep Accepted /var/log/auth.log', uses: ['grep', 'awk'],
      why: 'grep prints every line containing the word. The 03:40 line is the one that matters: mlee signed in from 198.51.100.23 right after two failures, then read /etc/shadow with sudo.' },
    { prompt: 'List each address with failed attempts, and how many, most first.', answer: "grep 'Failed password' /var/log/auth.log | awk '{print $(NF-3)}' | sort | uniq -c | sort -rn", uses: ['grep', 'awk'],
      why: 'awk prints the address (the fourth field from the end), sort puts the same addresses together, uniq -c counts each run, and sort -rn puts the biggest count first. 203.0.113.50 is a brute force across root and guessed names.' },
    { prompt: 'Show the last three lines of the log.', answer: 'tail -n 3 /var/log/auth.log', uses: ['tail'],
      why: 'tail shows the end of a file, which is where the newest lines are. tail -3 is the short form.' },
    { prompt: 'Which command keeps showing new lines as they are written to the log?', answer: 'tail -f /var/log/auth.log',
      options: ['tail -f /var/log/auth.log', 'head -f /var/log/auth.log', 'cat -n /var/log/auth.log', 'grep -v /var/log/auth.log'],
      why: 'tail -f follows the file. head has no -f, cat -n numbers the lines once, and grep -v needs a pattern and shows the lines that do not match it.' },
  ],
  takeaway: 'grep finds, wc and uniq -c count, sort ranks, tail -f follows.',
};

const PASSWD = `root:x:0:0:root:/root:/bin/bash
analyst:x:1000:1000:SOC analyst:/home/analyst:/bin/bash
mlee:x:1001:1001:M Lee:/home/mlee:/bin/bash
tkim:x:1002:1002:T Kim:/home/tkim:/bin/bash
appsvc:x:998:998:App service:/opt/app:/usr/sbin/nologin
`;
const SHADOW = `root:$6$Rr1x$Qe0lbG7:20400:0:99999:7:::
analyst:$6$Pq9a$k2LmH0s:20400:0:99999:7:::
mlee:$6$Tt5c$Zx81Lw3:20400:0:99999:7:::
tkim:$6$Uu2d$Hy52Nr8:20400:0:99999:7:::
appsvc:!:20400:0:99999:7:::
`;
const GROUP = `root:x:0:
adm:x:4:analyst
sudo:x:27:analyst,tkim
finance:x:1010:mlee
staff:x:1011:mlee,tkim
`;

const PERMS_LAB: CliQuestion = {
  id: 'lab-linux-perms', kind: 'cli', domain: 4, objective: '4.6',
  scenario: 'app01 holds the finance app. T Kim left the company yesterday, and an audit found loose permissions.',
  stem: 'Answer each task with a command. Changes to files you do not own need sudo.',
  world: {
    host: 'app01', ip: '10.0.3.21',
    files: {
      '/etc/passwd': PASSWD, '/etc/shadow': { text: SHADOW, mode: '640', group: 'shadow' }, '/etc/group': GROUP,
      '/etc/app/db.conf': { text: 'db_host=10.0.3.15\ndb_user=finance_app\ndb_password=Rk7!vQ2m9\n', mode: '644', owner: 'appsvc', group: 'appsvc' },
      '/srv/reports/q4-payroll.csv': { text: 'employee,salary\nE1001,61000\nE1002,58500\n', mode: '666', owner: 'tkim', group: 'staff' },
    },
  },
  tasks: [
    { prompt: 'Which command shows the owner, group and permissions of /etc/app/db.conf?', answer: 'ls -l /etc/app/db.conf',
      options: ['ls -l /etc/app/db.conf', 'cat /etc/app/db.conf', 'whoami /etc/app/db.conf', 'chmod -l /etc/app/db.conf'],
      why: 'ls -l lists the permissions, owner and group. cat prints the contents (the password, which is the problem), and whoami and chmod have no such option.' },
    { prompt: 'db.conf holds a password and everyone can read it. Make it readable and writable by its owner only.', answer: 'sudo chmod 600 /etc/app/db.conf', check: 'state',
      why: '600 is rw- for the owner and nothing for the group or others. chmod u=rw,go= /etc/app/db.conf is the same in letters. It needs sudo because appsvc owns the file, not you.' },
    { prompt: 'Payroll should belong to mlee and the finance group, not to tkim. Change the owner and group of /srv/reports/q4-payroll.csv.', answer: 'sudo chown mlee:finance /srv/reports/q4-payroll.csv', check: 'state', uses: ['chown'],
      why: 'chown OWNER:GROUP FILE sets both at once, and only root can give a file away. The mode is 666 too (everyone can change it), which chmod 640 would fix next.' },
    { prompt: 'Lock tkim\'s account so the password no longer works.', answer: 'sudo usermod -L tkim', check: 'state', uses: ['usermod', 'passwd'],
      why: 'usermod -L (or passwd -l) puts ! in front of the hash in /etc/shadow, so no password can match it. Locking keeps the files and the user ID for the investigation, where deleting would not.' },
    { prompt: 'tkim is still in the sudo group. Take tkim out of it.', answer: 'sudo gpasswd -d tkim sudo', check: 'state', uses: ['gpasswd', 'deluser'],
      why: 'gpasswd -d USER GROUP (or deluser USER GROUP) edits /etc/group. Membership of sudo is what gives root, so a locked password alone leaves SSH keys and running sessions with that power.' },
  ],
  takeaway: 'ls -l shows, chmod sets the mode, chown sets the owner, usermod -L locks, gpasswd -d removes a group.',
};

const CRONTAB = `# /etc/crontab: system-wide jobs
# m  h  dom mon dow user     command
17 *  *   *   *   root     cd / && run-parts --report /etc/cron.hourly
25 6  *   *   *   root     test -x /usr/sbin/anacron || run-parts --report /etc/cron.daily
*/10 * *  *   *   www-data /tmp/.cache/update.sh >/dev/null 2>&1
`;

const SERVICES_LAB: CliQuestion = {
  id: 'lab-linux-services', kind: 'cli', domain: 2, objective: '2.5',
  scenario: 'web02 is a web server. Its CPU has been at 100% since Sunday, and a scan says it answers on more ports than it should.',
  stem: 'Answer each task with a command.',
  world: {
    host: 'web02', ip: '10.0.2.20',
    files: { '/etc/crontab': CRONTAB, '/tmp/.cache/update.sh': { text: '#!/bin/sh\npgrep kworkerd || /tmp/.cache/kworkerd -o 192.0.2.66:3333 &\n', mode: '755', owner: 'www-data', group: 'www-data' } },
    procs: [
      { pid: 1, user: 'root', cmd: '/sbin/init' },
      { pid: 640, user: 'root', cmd: '/usr/sbin/cron -f' },
      { pid: 700, user: 'root', cmd: '/usr/sbin/inetd -i telnet' },
      { pid: 812, user: 'root', cmd: 'sshd: /usr/sbin/sshd -D' },
      { pid: 900, user: 'root', cmd: 'httpd: master process /usr/sbin/httpd', mem: 0.4 },
      { pid: 901, ppid: 900, user: 'www-data', cmd: 'httpd: worker process', mem: 0.6 },
      { pid: 2231, user: 'www-data', cmd: '/tmp/.cache/kworkerd -o 192.0.2.66:3333', cpu: 98.4, mem: 12.1, start: 'Sun', cwd: '/tmp/.cache' },
      { pid: 3010, ppid: 812, user: 'analyst', cmd: '-bash' },
    ],
    socks: [
      { proto: 'tcp', state: 'LISTEN', local: '0.0.0.0:22', peer: '0.0.0.0:*', proc: 'sshd', pid: 812 },
      { proto: 'tcp', state: 'LISTEN', local: '0.0.0.0:23', peer: '0.0.0.0:*', proc: 'inetd', pid: 700 },
      { proto: 'tcp', state: 'LISTEN', local: '0.0.0.0:80', peer: '0.0.0.0:*', proc: 'httpd', pid: 900 },
      { proto: 'tcp', state: 'LISTEN', local: '0.0.0.0:443', peer: '0.0.0.0:*', proc: 'httpd', pid: 900 },
      { proto: 'udp', state: 'UNCONN', local: '127.0.0.1:323', peer: '0.0.0.0:*', proc: 'chronyd', pid: 610 },
      { proto: 'tcp', state: 'ESTAB', local: '10.0.2.20:443', peer: '198.51.100.40:50912', proc: 'httpd', pid: 901 },
      { proto: 'tcp', state: 'ESTAB', local: '10.0.2.20:51544', peer: '192.0.2.66:3333', proc: 'kworkerd', pid: 2231 },
      { proto: 'tcp', state: 'ESTAB', local: '10.0.2.20:22', peer: '10.0.8.15:50100', proc: 'sshd', pid: 812 },
    ],
    services: [
      { name: 'ssh', desc: 'OpenBSD Secure Shell server', active: true, enabled: true, pid: 812 },
      { name: 'httpd', desc: 'Web server', active: true, enabled: true, pid: 900 },
      { name: 'telnet', desc: 'Telnet server (inetd)', active: true, enabled: true, pid: 700 },
      { name: 'cron', desc: 'Regular background program processing daemon', active: true, enabled: true, pid: 640 },
    ],
  },
  tasks: [
    { prompt: 'List the TCP and UDP ports this server listens on, as numbers.', answer: 'ss -tuln', alt: ['netstat -tuln'], uses: ['ss', 'netstat'],
      why: '-t TCP, -u UDP, -l listening, -n numbers. 23 (Telnet) has no business on a web server; 22, 80 and 443 do.' },
    { prompt: 'Show the established TCP connections and the program behind each.', answer: 'sudo ss -tnp', alt: ['sudo netstat -tnp'], uses: ['ss', 'netstat'],
      why: '-p names the program, but only for your own processes unless you use sudo. It shows kworkerd talking to 192.0.2.66 on 3333, a mining pool, from www-data: the web server account.' },
    { prompt: 'Telnet sends passwords in plain text. Stop it now and keep it from starting at boot.', answer: 'sudo systemctl disable --now telnet', check: 'state', uses: ['systemctl'],
      why: 'disable --now stops the service and removes it from boot in one step. stop alone comes back at the next reboot; disable alone leaves it running until then.' },
    { prompt: 'Show the files the miner, PID 2231, has open, including the program file it runs.', answer: 'sudo lsof -p 2231', uses: ['lsof'],
      why: 'txt is the program itself, /tmp/.cache/kworkerd, and cwd shows it runs from /tmp/.cache: a hidden folder in a temporary directory, which no installed program uses. Delete that folder once the process is gone.' },
    { prompt: 'End the mining process.', answer: 'sudo kill 2231', check: 'state', uses: ['kill', 'pkill', 'killall'],
      why: 'ps aux or ss -tnp gives its PID, 2231. It runs as www-data, so killing it needs sudo. pkill kworkerd does the same by name.' },
    { prompt: 'Something restarts the miner every ten minutes. Show the system-wide scheduled jobs.', answer: 'cat /etc/crontab', uses: ['cat', 'less', 'more'],
      why: 'The last line runs /tmp/.cache/update.sh as www-data every 10 minutes, and that script starts the miner again. A scheduled job is a common way for malware to survive a kill or a reboot (persistence), so remove the line and the script too.' },
  ],
  takeaway: 'ss -tuln for open ports, sudo ss -tnp for who is talking, systemctl disable --now to close a service, kill for a process, crontab for what brings it back.',
};

const AGENT = '!<arch>\ndebian-binary   2.0\ncontrol.tar.xz  fernco-agent 7.2.1 (build 5521)\ndata.tar.xz     /opt/fernco-agent/agentd\n';
const TOOLS = 'nettools-3.4.tar.gz: gzip compressed data, 41 files, includes ./install.sh\n';

const HASH_LAB: CliQuestion = {
  id: 'lab-linux-hashes', kind: 'cli', domain: 1, objective: '1.4',
  scenario: 'Two downloads for build01 sit in ~/downloads, with the SHA256SUMS file their publishers list on their sites.',
  stem: 'Answer each task with a command. You are in ~/downloads.',
  world: {
    host: 'build01', ip: '10.0.5.12', cwd: 'downloads',
    files: {
      '~/downloads/fernco-agent_7.2.1.deb': AGENT,
      '~/downloads/nettools-3.4.tar.gz': TOOLS,
      // The first hash is the agent's; the second is the publisher's hash of the real nettools archive, which this copy is not.
      '~/downloads/SHA256SUMS': '2af58c55717ea241f732db3b6ce2b2869607db029d84a045b1b5efc72f04e3d9  fernco-agent_7.2.1.deb\ne7aad4f8b7397801d895bde4a72f5a35b716707e61eecdcf7818e2960efcf714  nettools-3.4.tar.gz\n',
    },
  },
  tasks: [
    { prompt: 'Print the SHA-256 hash of fernco-agent_7.2.1.deb.', answer: 'sha256sum fernco-agent_7.2.1.deb', compare: 'first', uses: ['sha256sum'],
      why: 'sha256sum prints the hash and the file name. It matches the first line of SHA256SUMS, so this file is the one the publisher released.' },
    { prompt: 'Check both downloads against SHA256SUMS in one command.', answer: 'sha256sum -c SHA256SUMS', uses: ['sha256sum'],
      why: '-c reads the published list and says OK or FAILED for each file. nettools FAILED: the copy was changed after it was published (or the download broke), so do not run its install.sh.' },
    { prompt: 'The nettools page also lists an MD5 hash. Which command gives the stronger check?', answer: 'sha256sum nettools-3.4.tar.gz',
      options: ['sha256sum nettools-3.4.tar.gz', 'md5sum nettools-3.4.tar.gz', 'ls -l nettools-3.4.tar.gz', 'file nettools-3.4.tar.gz'],
      why: 'Attackers can make two different files with the same MD5 hash (a collision), but not with the same SHA-256 hash. ls -l and file show the size and type, which an altered file can keep.' },
    { prompt: 'Print the MD5 hash of nettools-3.4.tar.gz anyway, to give the publisher both.', answer: 'md5sum nettools-3.4.tar.gz', compare: 'first', uses: ['md5sum'],
      why: 'md5sum works like sha256sum. A hash only proves integrity when you compare it with one from a source the attacker cannot change, such as the publisher\'s site over HTTPS.' },
  ],
  takeaway: 'sha256sum FILE or sha256sum -c LIST; a mismatch means do not run it.',
};

const SCAN_LAB: CliQuestion = {
  id: 'lab-linux-scan', kind: 'cli', domain: 4, objective: '4.5',
  scenario: 'web03 (10.0.2.30) is yours to check, and change control CHG-511 lets you scan db01 (10.0.3.15) from it. 203.0.113.77 has been guessing Secure Shell (SSH) passwords on web03 all morning.',
  stem: 'Answer each task with a command.',
  world: {
    host: 'web03', ip: '10.0.2.30',
    files: {},
    rules: ['-A INPUT -p tcp --dport 443 -j ACCEPT', '-A INPUT -p tcp --dport 22 -j ACCEPT'],
    scan: {
      '10.0.3.15': [
        { port: 22, state: 'open', service: 'ssh', version: 'OpenSSH 9.6' },
        { port: 23, state: 'open', service: 'telnet', version: 'BusyBox telnetd' },
        { port: 3306, state: 'open', service: 'mysql', version: 'MySQL 5.5.62' },
        { port: 161, proto: 'udp', state: 'open', service: 'snmp', version: 'SNMPv1 server' },
      ],
      '10.0.3.16': [{ port: 22, state: 'open', service: 'ssh', version: 'OpenSSH 9.6' }],
    },
  },
  tasks: [
    { prompt: 'Find which TCP ports are open on db01.', answer: 'nmap 10.0.3.15', alt: ['nmap -sV 10.0.3.15'], uses: ['nmap'],
      why: 'nmap with no options checks the 1,000 most common TCP ports. 23 and 3306 are open: Telnet should be off, and the database should only answer the app servers.' },
    { prompt: 'Find the software and version behind each open TCP port on db01.', answer: 'nmap -sV 10.0.3.15', uses: ['nmap'],
      why: '-sV asks each port what it runs. MySQL 5.5 stopped getting fixes years ago, which a vulnerability scan would report as a finding.' },
    { prompt: 'Which command finds the hosts that are up on 10.0.3.0/24, without scanning their ports?', answer: 'nmap -sn 10.0.3.0/24',
      options: ['nmap -sn 10.0.3.0/24', 'nmap -sV 10.0.3.0/24', 'nmap -p- 10.0.3.0/24', 'nmap -sU 10.0.3.0/24'],
      why: '-sn is a host discovery (ping) scan. -sV and -p- scan ports, and -sU scans UDP ports.' },
    { prompt: 'Block every packet from 203.0.113.77 with web03\'s own firewall, so it takes effect before the rules already there.', answer: 'sudo iptables -I INPUT -s 203.0.113.77 -j DROP', check: 'state', uses: ['iptables'],
      why: 'Rules are read top to bottom and the first match wins. The rule allowing port 22 from anywhere is already there, so a DROP added at the end with -A would never be reached by SSH traffic; -I puts it first.' },
    { prompt: 'List the INPUT rules with their numbers.', answer: 'sudo iptables -L INPUT -n --line-numbers', uses: ['iptables'],
      alt: ['sudo iptables -L INPUT --line-numbers', 'sudo iptables -L -n --line-numbers', 'sudo iptables -L --line-numbers'],
      why: '-L lists, -n shows addresses and ports as numbers, and --line-numbers gives the number iptables -D INPUT N deletes.' },
  ],
  takeaway: 'nmap finds ports (-sV versions, -sn hosts only); iptables -I puts a block before the allows.',
};

const FW_LOG = `10:00:41 ALLOW TCP 10.0.4.40:53022 -> 198.51.100.80:443
10:01:09 ALLOW TCP 10.0.4.14:53110 -> 192.0.2.44:80
10:02:00 ALLOW TCP 10.0.4.14:53188 -> 203.0.113.9:443
10:02:44 ALLOW TCP 198.51.100.61:50433 -> 10.0.2.10:443
10:03:00 ALLOW TCP 10.0.4.14:53190 -> 203.0.113.9:443
10:04:10 ALLOW TCP 10.0.4.22:51022 -> 203.0.113.9:443
10:05:00 ALLOW TCP 10.0.4.40:53090 -> 198.51.100.80:443
`;

const EDR_LOG = `10:01:12 pc-14 process invoice_0412.pdf.exe started from C:\\Users\\rgarcia\\Downloads (parent: mail client)
10:01:15 pc-14 heuristic: new Run key HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run\\updater
10:02:00 pc-14 heuristic: connects to 203.0.113.9:443 every 60 seconds
10:03:40 pc-14 heuristic: connections to 10.0.4.0/24 on TCP 445
10:03:52 pc-22 file C:\\Windows\\Temp\\svchosts.exe written over SMB by 10.0.4.14
10:03:55 pc-31 blocked: inbound TCP 445 from 10.0.4.14 (host firewall)
10:04:10 pc-22 heuristic: connects to 203.0.113.9:443 every 60 seconds
`;

const INVESTIGATE_LAB: InvestigateQuestion = {
  id: 'lab-investigate-office', kind: 'investigate', domain: 4, objective: '4.9',
  scenario: 'Tuesday 10:06. Endpoint protection raised alerts on two office PCs. Every host\'s details are one click away, and siem01 has a terminal with the edge firewall and EDR logs.',
  stem: 'Classify each office PC, then select the firewall flows that belong to the attack.',
  zones: [{ name: 'Internet' }, { name: 'Edge' }, { name: 'Servers', subnet: '10.0.8.0/24' }, { name: 'Office', subnet: '10.0.4.0/24' }],
  classes: ['Clean', 'Infected', 'Source of infection'],
  hosts: [
    { id: 'c2', name: '203.0.113.9', ip: '203.0.113.9', zone: 'Internet', icon: 'cloud', role: 'Outside address',
      panels: [{ kind: 'table', title: 'Threat intelligence', rows: [['Listed as', 'Command and control server on 2 feeds'], ['First seen', '3 days ago']] }] },
    { id: 'drop', name: '192.0.2.44', ip: '192.0.2.44', zone: 'Internet', icon: 'cloud', role: 'Outside address',
      panels: [{ kind: 'table', title: 'Threat intelligence', rows: [['Domain', 'docs-invoice.example, registered 4 days ago'], ['Listed as', 'Not listed yet']] }] },
    { id: 'upd', name: '198.51.100.80', ip: '198.51.100.80', zone: 'Internet', icon: 'cloud', role: 'Outside address',
      panels: [{ kind: 'table', title: 'Threat intelligence', rows: [['Domain', 'updates.osvendor.example'], ['Listed as', 'The operating system vendor\'s update service']] }] },
    { id: 'fw', name: 'fw-edge', ip: '10.0.0.1', zone: 'Edge', icon: 'firewall', role: 'Edge firewall',
      panels: [{ kind: 'text', style: 'log', title: 'Edge firewall log', text: FW_LOG }] },
    { id: 'siem', name: 'siem01', ip: '10.0.8.20', zone: 'Servers', icon: 'server', role: 'Log server',
      panels: [], shell: { host: 'siem01', ip: '10.0.8.20', cwd: '/var/log', files: { '/var/log/firewall.log': FW_LOG, '/var/log/edr.log': EDR_LOG } } },
    { id: 'pc14', name: 'pc-14', ip: '10.0.4.14', zone: 'Office', icon: 'pc', role: 'R Garcia, accounts',
      answer: 'Source of infection', why: 'pc-14 ran invoice_0412.pdf.exe from an email (a double extension), added a Run key to start again at sign-in, beacons to 203.0.113.9 every minute and then reached for other PCs on 445. The others caught it from here.',
      panels: [
        { kind: 'table', title: 'Endpoint protection findings', columns: ['Time', 'Finding'], rows: [['10:01:12', 'invoice_0412.pdf.exe started from Downloads, opened from the mail client'], ['10:01:15', 'Heuristic: new Run key (starts at sign-in)'], ['10:02:00', 'Heuristic: calls 203.0.113.9:443 every 60 seconds'], ['10:03:40', 'Heuristic: connects to many office PCs on TCP 445']] },
        { kind: 'table', title: 'Software', columns: ['Name', 'Version'], rows: [['Operating system', 'Patched 2026-11-10'], ['Mail client', '6.2'], ['PDF reader', '11.0.4']] },
      ] },
    { id: 'pc22', name: 'pc-22', ip: '10.0.4.22', zone: 'Office', icon: 'pc', role: 'B Osei, accounts',
      answer: 'Infected', why: 'pc-22 received svchosts.exe over Server Message Block (SMB) from pc-14 and now beacons to the same address. Its patches are three months old, so the SMB flaw the worm used was still open.',
      panels: [
        { kind: 'table', title: 'Endpoint protection findings', columns: ['Time', 'Finding'], rows: [['10:03:52', 'svchosts.exe written to C:\\Windows\\Temp over SMB by 10.0.4.14'], ['10:04:10', 'Heuristic: calls 203.0.113.9:443 every 60 seconds']] },
        { kind: 'table', title: 'Software', columns: ['Name', 'Version'], rows: [['Operating system', 'Patched 2026-08-12, 3 updates missing'], ['File sharing', 'On']] },
      ] },
    { id: 'pc31', name: 'pc-31', ip: '10.0.4.31', zone: 'Office', icon: 'pc', role: 'J Novak, sales',
      answer: 'Clean', why: 'pc-14 tried it too, but its host firewall blocked SMB from other PCs and nothing new ran. An attempt that was stopped is not an infection.',
      panels: [
        { kind: 'table', title: 'Endpoint protection findings', columns: ['Time', 'Finding'], rows: [['10:03:55', 'Blocked: inbound TCP 445 from 10.0.4.14 (host firewall)']] },
        { kind: 'table', title: 'Software', columns: ['Name', 'Version'], rows: [['Operating system', 'Patched 2026-11-10'], ['File sharing', 'Off']] },
      ] },
    { id: 'pc40', name: 'pc-40', ip: '10.0.4.40', zone: 'Office', icon: 'pc', role: 'A Patel, sales',
      answer: 'Clean', why: 'pc-40 only reached the operating system\'s update service, and endpoint protection found nothing. Busy is not the same as infected.',
      panels: [
        { kind: 'table', title: 'Endpoint protection findings', columns: ['Time', 'Finding'], rows: [['Today', 'No findings']] },
        { kind: 'table', title: 'Software', columns: ['Name', 'Version'], rows: [['Operating system', 'Updating now (2026-11-17 patches)']] },
      ] },
  ],
  flows: {
    source: 'Edge firewall log',
    lines: [
      { text: '10:00:41 ALLOW TCP 10.0.4.40:53022 -> 198.51.100.80:443', why: 'pc-40 fetching patches from the vendor\'s update service.' },
      { text: '10:01:09 ALLOW TCP 10.0.4.14:53110 -> 192.0.2.44:80', malicious: true, why: 'pc-14 downloading the fake invoice from a four-day-old domain, three seconds before the EDR saw it run.' },
      { text: '10:02:00 ALLOW TCP 10.0.4.14:53188 -> 203.0.113.9:443', malicious: true, why: 'The first beacon to the command and control server.' },
      { text: '10:02:44 ALLOW TCP 198.51.100.61:50433 -> 10.0.2.10:443', why: 'A customer reaching the web shop, the traffic the edge exists to allow.' },
      { text: '10:03:00 ALLOW TCP 10.0.4.14:53190 -> 203.0.113.9:443', malicious: true, why: 'The next beacon, exactly 60 seconds later: regular timing is the sign of a machine, not a person.' },
      { text: '10:04:10 ALLOW TCP 10.0.4.22:51022 -> 203.0.113.9:443', malicious: true, why: 'pc-22 calling the same server once the worm reached it.' },
      { text: '10:05:00 ALLOW TCP 10.0.4.40:53090 -> 198.51.100.80:443', why: 'More of pc-40\'s updates.' },
    ],
  },
  takeaway: 'Follow the first malicious event back to the host it started on; the hosts that got it from there are infected, and one that blocked it is clean.',
};

export const LINUX: LessonBody = {
  goals: [
    'Search, count and follow a log with grep, sort, uniq -c and tail',
    'Find what a server runs and who it talks to, then close a service, end a process and find what brings it back',
    'Fix permissions and accounts, check downloads with hashes, scan with nmap and block with iptables',
    'Investigate a network by clicking through its hosts, then classify them and pick the attack\'s traffic',
  ],
  blocks: [
    recap('From topic 11: Linux permissions are **read 4, write 2, execute 1** for the owner, the group and others. From Networking lesson 7: `ss` and `netstat` list a machine\'s ports, and `nmap` scans another machine\'s. Here you type the commands, as the exam\'s terminal PBQs ask.'),
    words(
      ['`sudo`', 'Run one command as root, the account that may change anything'],
      ['`grep`', 'Print the lines that contain a pattern; `-c` counts them, `-v` prints the lines that do not match, `-i` ignores case'],
      ['`|` (pipe)', 'Send one command\'s output into the next command'],
      ['`sort | uniq -c`', 'Count how many times each line appears (`sort -rn` then puts the biggest first)'],
      ['`head` and `tail`', 'Show the first or last lines of a file; `tail -f` keeps showing new lines as they arrive'],
      ['`ls -l`', 'List files with their permissions, owner and group: `-rw-r-----` is read and write for the owner, read for the group'],
      ['`chmod` and `chown`', 'Change a file\'s permissions (`chmod 600 file`) or its owner and group (`chown user:group file`)'],
      ['`ps aux` and `kill`', 'List every running process with its user and process ID (PID); end one by its PID'],
      ['`ss -tuln`', 'The Transmission Control Protocol (TCP) and User Datagram Protocol (UDP) ports this machine listens on; `sudo ss -tnp` shows live connections and the program behind each'],
      ['`systemctl`', 'Start, stop, enable or disable a service; `disable --now` stops it and keeps it off after a reboot; `is-active` says whether it runs now, `is-enabled` whether it starts at boot'],
      ['`crontab -l` and `/etc/crontab`', 'Scheduled jobs. Malware adds one to start again after it is killed (persistence)'],
      ['`/etc/shadow`', 'The password hashes, readable only by root; `usermod -L` locks an account by marking its hash'],
      ['`sha256sum` and `md5sum`', 'Print a file\'s hash to compare with the one its publisher lists; `-c` checks a whole list'],
      ['`nmap`', 'Scan a machine for open ports; `-p 22,80` picks the ports (`-p-` all 65,535), `-sV` names the software and version, `-sn` only finds which hosts are up, `-sU` scans User Datagram Protocol (UDP, needs sudo)'],
      ['`iptables`', 'A Linux host\'s own firewall rules, read top to bottom; `-I` adds a rule at the top, `-A` at the end'],
      ['Heuristic detection', 'Flagging a program for what it does (adds itself to startup, calls out on a timer, encrypts many files) rather than for matching a known signature'],
      ['Beaconing', 'Malware calling its command and control server at regular intervals, such as every 60 seconds'],
      ['Source of infection', 'The first host compromised, from which the malware reached the others'],
    ),

    h('Read an attack in a log', { objective: '4.9', keep: 'grep "Failed password" finds the attempts, grep -c counts them, awk | sort | uniq -c | sort -rn ranks the sources, tail -f follows new lines.' }),
    recap('Module 1.4 (Check a download) introduced the terminal: type a command after the `$` prompt and press Enter; options start with `-`.'),
    p('Linux keeps its sign-in log in `/var/log/auth.log`, one event per line: the date and time, the host, the program, then the message. These commands find and count lines in a file like that:'),
    table(
      ['You type', 'What happens'],
      [
        ['grep Accepted /var/log/auth.log', 'Prints only the lines that contain Accepted. Put a pattern with a space in quotes: `grep "Failed password" FILE`'],
        ['grep -c Accepted /var/log/auth.log', 'Counts those lines instead of printing them'],
        ['tail -n 5 FILE', 'Shows the last five lines, where the newest events are; `tail -f FILE` keeps showing new lines as they are written'],
        ['A | B', 'The **pipe**: what A prints becomes what B reads, so small commands chain into one'],
        ['awk \'{print $1}\'', 'Prints one word (field) of each line: `$1` is the first, `$NF` the last and `$(NF-1)` the one before it. Counting from the end helps when lines have different numbers of words'],
        ['sort | uniq -c | sort -rn', 'Puts the same lines together, counts each one, then sorts by that count, biggest first'],
      ],
      { mono: [0] },
    ),
    p('For example, `grep Accepted /var/log/auth.log | awk \'{print $9}\' | sort | uniq -c` counts the successful sign-ins for each user name, because the user name is the ninth word on those lines.'),
    p('A sign-in log with a brute force and one password that worked. The terminal runs the **Bourne Again Shell (BASH)**, the usual Linux command line.'),
    termlab('web01: the overnight Secure Shell (SSH) alert', LOG_LAB),

    h('Lock down a file and an account', { objective: '4.6', keep: 'ls -l to read permissions; chmod 600 for owner only; chown user:group to give a file away; usermod -L to lock an account; gpasswd -d user sudo to take root away.' }),
    recap('Module 1.4 (Check a download) introduced the terminal, and module 2.5 (What is this server running?) introduced `sudo`.'),
    p('Accounts live in plain files: `/etc/passwd` lists them, `/etc/shadow` holds their password hashes, and `/etc/group` lists who is in each group. Being in the **sudo** group is what lets an account use `sudo`. Besides `ls -l` and `chmod` from File permissions on Linux, this lab needs:'),
    table(
      ['You type', 'What happens'],
      [
        ['sudo chown rpatel:sales plan.xlsx', 'Makes rpatel the owner and sales the group of plan.xlsx. Only root can give a file away, hence sudo'],
        ['sudo usermod -L jdoe', 'Locks jdoe\'s password: it puts `!` in front of the hash in /etc/shadow, so no password can match. `sudo passwd -l jdoe` does the same'],
        ['sudo gpasswd -d jdoe sudo', 'Takes jdoe out of the sudo group. `sudo deluser jdoe sudo` does the same'],
        ['grep jdoe /etc/group', 'Prints the lines of /etc/group that mention jdoe: every group jdoe is in'],
      ],
      { mono: [0] },
    ),
    p('A leaver\'s account and two files with loose permissions.'),
    termlab('app01: after a leaver', PERMS_LAB),
    trap('Locking the password is not the whole job: SSH keys still work, and membership of **sudo** still gives root. Remove the group and the keys too.'),

    h('What is this server running?', { objective: '2.5', keep: 'ss -tuln lists the open ports, sudo ss -tnp names the program behind each connection, lsof -p shows a process\'s folder and program file, systemctl disable --now closes a service, kill ends a process, and /etc/crontab shows what starts it again.' }),
    recap('Module 1.4 (Check a download) introduced the terminal: type a command after the `$` prompt and press Enter; options start with `-`.'),
    p('Looking at other users\' programs and changing the system are jobs for **root**, the account that may do anything. Put `sudo` in front of a command to run just that one command as root, if your account is allowed to.'),
    table(
      ['You type', 'What happens'],
      [
        ['ps aux', 'Lists every running program (a **process**) with its user, its process ID (PID) and how much of the processor it uses'],
        ['ss -tuln', 'Lists the ports this machine listens on: `-t` TCP, `-u` UDP, `-l` listening, `-n` numbers instead of names'],
        ['sudo ss -tnp', 'Lists live TCP connections; `-p` adds the program behind each, which needs sudo for programs that are not yours'],
        ['sudo systemctl disable --now bluetooth', 'Stops a service (here Bluetooth) and keeps it from starting at boot. `stop` alone lets it come back after a reboot'],
        ['ps -fp 4120', 'Shows one process in full: its user, its parent process ID (PPID), meaning the process that started it, and its whole command line'],
        ['sudo lsof -p 4120', 'Lists the files process 4120 has open (`lsof` means list open files): `cwd` is the folder it runs in, `txt` the program file itself, and then its network connections'],
        ['sudo lsof -i @203.0.113.9', 'Lists every open connection to or from that address, with the program, PID and user behind it. `-i :443` does the same for a port'],
        ['sudo kill 4120', 'Ends the process whose PID is 4120. A program can ignore that polite request; `kill -9 4120` forces it to stop'],
        ['cat /etc/crontab', 'Prints the scheduled jobs. Each line gives the minute, hour, day of month, month, day of week, user and command; `*` means every, so `*/5` in the minute column means every five minutes'],
      ],
      { mono: [0] },
    ),
    p('Two kinds of process to look for. A program that uses most of the processor from a hidden folder is often a cryptominer. A **reverse shell** is a program on the victim that connects out to the attacker and hands over a command prompt; firewalls usually let outgoing connections through, which is why attackers use it. A shell whose parent is the web server means the attacker came in through the website, often with a **web shell**.'),
    p('A web server at 100% central processing unit (CPU) with a port it should not have.'),
    termlab('web02: the busy web server', SERVICES_LAB),
    exam('Killing malware is not removing it. Look for what starts it again: a **cron** job, a service, or a startup entry. That is **persistence**.'),

    h('Check a download', { objective: '1.4', keep: 'sha256sum FILE prints the hash; sha256sum -c SHA256SUMS checks a list; a mismatch means the file changed; prefer SHA-256 to MD5, which can be forged.' }),
    p('Publishers post the hash of each download so you can check your copy before you install it. On a Linux server you do that in a **terminal**: a window where you type commands instead of clicking.'),
    p('Each line starts with a **prompt**, such as `analyst@build01:~/downloads$`. It says who you are (analyst), which computer you are on (build01) and which folder you are in (`~/downloads`, where `~` means your home folder). The `$` means it is waiting for you. Type a command and press Enter, and what it prints appears underneath.'),
    p('A command is a program\'s name, then any **options**, which start with `-`, then what to work on, all separated by spaces. Capitals count: `SHA256SUMS` and `sha256sums` are different names.'),
    table(
      ['You type', 'What happens'],
      [
        ['ls', 'Lists the files in the folder you are in'],
        ['cat notes.txt', 'Prints what is inside notes.txt'],
        ['sha256sum report.pdf', 'Prints the SHA-256 hash of report.pdf, then its name. Compare the hash with the one the publisher posted'],
        ['sha256sum -c SHA256SUMS', 'Reads SHA256SUMS, a list with one hash and file name per line, hashes each of those files, and prints `report.pdf: OK`, or `FAILED` if the file changed'],
        ['md5sum report.pdf', 'The same as sha256sum, with the older MD5 hash'],
        ['help, man sha256sum', 'In these labs, help lists the commands you can use, and man explains one of them'],
      ],
      { mono: [0] },
    ),
    p('Two downloads and the list of hashes their publishers posted.'),
    termlab('build01: before you install', HASH_LAB),

    h('Scan a server and block an address', { objective: '4.5', keep: 'nmap finds open ports, -sV the versions, -sn just the hosts; iptables -I INPUT -s ADDRESS -j DROP blocks before any allow rule, because the first match wins.' }),
    recap('Module 1.4 (Check a download) introduced the terminal, and module 2.5 (What is this server running?) introduced `sudo`.'),
    table(
      ['You type', 'What happens'],
      [
        ['nmap 10.0.9.5', 'Checks the 1,000 most common TCP ports on that host and lists the open ones'],
        ['nmap -sV 10.0.9.5', 'The same, and asks each open port which software and version answers'],
        ['nmap -sn 10.0.9.0/24', 'Only finds which hosts in the range are up, without scanning their ports'],
        ['nmap -sU 10.0.9.5', 'Scans User Datagram Protocol (UDP) ports. UDP has no handshake, so read the replies: data back means open, an Internet Control Message Protocol (ICMP) "port unreachable" means closed, and silence means open or filtered, because a firewall may be dropping the probe'],
        ['sudo iptables -L INPUT -n --line-numbers', 'Lists the firewall rules for traffic coming in (the INPUT chain), numbered, with addresses shown as numbers'],
        ['sudo iptables -A INPUT -s 198.51.100.7 -j DROP', 'Adds a rule: packets from the source (`-s`) 198.51.100.7 jump (`-j`) to DROP and are thrown away. `-A` adds the rule at the end; `-I` inserts it at the top'],
      ],
      { mono: [0] },
    ),
    p('The rules are read from the top, and the first rule that matches decides, so where a rule goes matters as much as what it says.'),
    p('An authorized scan of a database server, and a host firewall with allow rules already in it.'),
    termlab('web03: scan and block', SCAN_LAB),

    h('Investigate a network', { objective: '4.9', keep: 'Start from the alert, follow its address and time across the hosts, find the first host hit (the source of infection), and keep a host that blocked the attempt as clean.' }),
    p('Click each host for its details; siem01 opens a terminal with the logs.'),
    termlab('The Tuesday office alert', INVESTIGATE_LAB),
    exam('On the exam a host that **blocked** the attack is **clean**, a host with the same beacon is **infected**, and the host where it began, often the one that opened the email, is the **source of infection**.'),
  ],
  check: [
    mcq('An analyst must count how many lines of /var/log/auth.log contain "Failed password". Which command does it in one step?',
      'grep -c "Failed password" /var/log/auth.log', ['grep -v "Failed password" /var/log/auth.log', 'tail -n "Failed password" /var/log/auth.log', 'sort -c "Failed password" /var/log/auth.log'],
      'grep -c counts matching lines. -v prints the lines without the phrase, tail -n wants a number, and sort -c only checks whether a file is already sorted.'),
    mcq('A host firewall already allows TCP 22 from anywhere. Which command blocks 203.0.113.77 from SSH?',
      'iptables -I INPUT -s 203.0.113.77 -j DROP', ['iptables -A INPUT -s 203.0.113.77 -j DROP', 'iptables -D INPUT -s 203.0.113.77 -j DROP', 'iptables -L INPUT -s 203.0.113.77 -j DROP'],
      'The first rule that matches wins, so the block must come before the allow: -I inserts at the top. -A appends below the allow, -D deletes a rule and -L lists the rules.'),
    mcq('A miner keeps coming back ten minutes after its process is killed. Where should the analyst look FIRST?',
      'The scheduled jobs in /etc/crontab and crontab -l', ['The permissions shown by ls -l /tmp', 'The listening ports shown by ss -tuln', 'The password hashes in /etc/shadow'],
      'Something that returns on a timer is a scheduled job: cron is the usual persistence on Linux. Permissions, listening ports and hashes do not restart a process.'),
  ],
};
