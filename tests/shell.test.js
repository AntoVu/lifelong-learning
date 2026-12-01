// Tests for the in-browser shell simulator (assets/shell.js): file system, commands, pipes, and Git.
const test = require('node:test');
const assert = require('node:assert');
const Shell = require('../assets/shell.js');

const make = () => Shell.create({
  cwd: '/home/you',
  files: {
    '/home/you/notes.txt': 'buy milk\ncall mom\nbuy bread\n',
    '/home/you/project/readme.md': '# Project\n',
    '/home/you/project/src/app.py': 'print("hi")\n',
    '/home/you/.secret': 'shh\n',
  },
});

test('pwd, cd, and relative paths', () => {
  const sh = make();
  assert.strictEqual(sh.run('pwd').out, '/home/you\n');
  sh.run('cd project/src');
  assert.strictEqual(sh.run('pwd').out, '/home/you/project/src\n');
  sh.run('cd ../..');
  assert.strictEqual(sh.cwd, '/home/you');
  sh.run('cd /');
  sh.run('cd ~');
  assert.strictEqual(sh.cwd, '/home/you');
  sh.run('cd project'); sh.run('cd -');
  assert.strictEqual(sh.cwd, '/home/you');
  const r = sh.run('cd nowhere');
  assert.strictEqual(r.code, 1);
  assert.match(r.out, /No such file or directory/);
});

test('ls hides dotfiles unless -a, sorts names, and shows types and sizes with -l', () => {
  const sh = make();
  assert.strictEqual(sh.run('ls').out, 'notes.txt  project\n');
  // Like GNU ls in an en_US.UTF-8 locale, leading dots are ignored when sorting.
  assert.strictEqual(sh.run('ls -a').out, '.  ..  notes.txt  project  .secret\n');
  assert.match(sh.run('ls -l').out, /^d.* project$/m);
  assert.match(sh.run('ls -l').out, /^-.* 28 .*notes\.txt$/m);
  assert.strictEqual(sh.run('ls project/src').out, 'app.py\n');
});

test('mkdir, touch, cp, mv, rm', () => {
  const sh = make();
  assert.strictEqual(sh.run('mkdir a/b').code, 1);
  sh.run('mkdir -p a/b');
  sh.run('touch a/b/x.txt');
  assert.ok(sh.exists('/home/you/a/b/x.txt'));
  sh.run('cp notes.txt a/copy.txt');
  assert.strictEqual(sh.read('/home/you/a/copy.txt'), 'buy milk\ncall mom\nbuy bread\n');
  sh.run('mv a/copy.txt a/b');
  assert.ok(sh.exists('/home/you/a/b/copy.txt'));
  assert.ok(!sh.exists('/home/you/a/copy.txt'));
  sh.run('mv a/b/copy.txt a/renamed.txt');
  assert.ok(sh.exists('/home/you/a/renamed.txt'));
  assert.match(sh.run('rm a').out, /Is a directory/);
  sh.run('rm -r a');
  assert.ok(!sh.exists('/home/you/a'));
  assert.strictEqual(sh.run('cp project x').code, 1);
  sh.run('cp -r project p2');
  assert.ok(sh.exists('/home/you/p2/src/app.py'));
});

test('cat, echo, redirection, and quoting', () => {
  const sh = make();
  assert.strictEqual(sh.run('echo hello   world').out, 'hello world\n');
  assert.strictEqual(sh.run('echo "hello   world"').out, 'hello   world\n');
  sh.run("echo 'first line' > out.txt");
  sh.run('echo second >> out.txt');
  assert.strictEqual(sh.read('/home/you/out.txt'), 'first line\nsecond\n');
  sh.run('echo replaced > out.txt');
  assert.strictEqual(sh.run('cat out.txt').out, 'replaced\n');
  assert.match(sh.run('cat missing.txt').out, /No such file/);
});

test('pipes and text tools', () => {
  const sh = make();
  assert.strictEqual(sh.run('grep buy notes.txt').out, 'buy milk\nbuy bread\n');
  assert.strictEqual(sh.run('grep -c buy notes.txt').out, '2\n');
  assert.strictEqual(sh.run('grep -v buy notes.txt').out, 'call mom\n');
  assert.strictEqual(sh.run('grep -n mom notes.txt').out, '2:call mom\n');
  assert.strictEqual(sh.run('grep -i BUY notes.txt | wc -l').out, '2\n');
  assert.strictEqual(sh.run('cat notes.txt | sort').out, 'buy bread\nbuy milk\ncall mom\n');
  assert.strictEqual(sh.run('cat notes.txt | sort -r | head -n 1').out, 'call mom\n');
  assert.strictEqual(sh.run('tail -n 1 notes.txt').out, 'buy bread\n');
  assert.strictEqual(sh.run('wc -l notes.txt').out, '3 notes.txt\n');
  sh.run('printf "b\\na\\nb\\nb\\n" > dup.txt');
  assert.strictEqual(sh.run('sort dup.txt | uniq -c').out, '      1 a\n      3 b\n');
  assert.strictEqual(sh.run('sort dup.txt | uniq -c | sort -rn | head -n 1').out, '      3 b\n');
  assert.strictEqual(sh.run('grep nothing notes.txt').code, 1);
});

test('tr translates, squeezes, deletes, and complements character sets', () => {
  const sh = make();
  assert.strictEqual(sh.run('echo Hello World | tr a-z A-Z').out, 'HELLO WORLD\n');
  assert.strictEqual(sh.run('echo "a  b   c" | tr -s " "').out, 'a b c\n');
  assert.strictEqual(sh.run('echo hello | tr -d l').out, 'heo\n');
  // McIlroy's first step: every run of non-letters becomes one newline.
  assert.strictEqual(sh.run("echo 'The cat, the hat.' | tr -cs A-Za-z '\\n'").out, 'The\ncat\nthe\nhat\n');
  assert.strictEqual(sh.run("echo 'The cat, the hat.' | tr -cs A-Za-z '\\n' | tr A-Z a-z | sort | uniq -c | sort -rn | head -n 1").out, '      2 the\n');
});

test('cut picks fields; < reads a file as input; 2>&1 merges errors into output', () => {
  const sh = make();
  sh.run('printf "a b c\\nd e f\\n" > t.txt');
  assert.strictEqual(sh.run('cut -d " " -f 2 t.txt').out, 'b\ne\n');
  assert.strictEqual(sh.run('cut -d " " -f 1,3 t.txt').out, 'a c\nd f\n');
  assert.strictEqual(sh.run('wc -l < t.txt').out, '2\n');
  assert.strictEqual(sh.run('ls nope > out.txt').out, "ls: cannot access 'nope': No such file or directory\n");
  sh.run('ls nope > out.txt 2>&1');
  assert.strictEqual(sh.read('/home/you/out.txt'), "ls: cannot access 'nope': No such file or directory\n");
  assert.strictEqual(sh.run('ls nope 2>&1 | wc -l').out, '1\n');
  assert.strictEqual(sh.run('ls nope 2> /dev/null').out, '');
});

test('globs, find, and wildcards with no match', () => {
  const sh = make();
  sh.run('touch a.txt b.txt c.md');
  assert.strictEqual(sh.run('ls *.txt').out, 'a.txt  b.txt  notes.txt\n');
  assert.strictEqual(sh.run('echo *.md').out, 'c.md\n');
  assert.strictEqual(sh.run('echo *.zip').out, '*.zip\n');
  assert.strictEqual(sh.run('find project -name "*.py"').out, 'project/src/app.py\n');
});

test('variables, exit codes, && || and ;', () => {
  const sh = make();
  sh.run('export NAME=Ada');
  assert.strictEqual(sh.run('echo "hi $NAME"').out, 'hi Ada\n');
  assert.strictEqual(sh.run("echo 'hi $NAME'").out, 'hi $NAME\n');
  assert.strictEqual(sh.run('echo $HOME').out, '/home/you\n');
  sh.run('cat nope');
  assert.strictEqual(sh.run('echo $?').out, '1\n');
  assert.strictEqual(sh.run('cat nope && echo yes').out.includes('yes'), false);
  assert.ok(sh.run('cat nope || echo fallback').out.endsWith('fallback\n'));
  assert.strictEqual(sh.run('echo a; echo b').out, 'a\nb\n');
  assert.strictEqual(sh.run('mkdir -p t && cd t && pwd').out, '/home/you/t\n');
  assert.match(sh.run('frobnicate').out, /command not found/);
  assert.strictEqual(sh.run('frobnicate').code, 127);
  assert.match(sh.run('env').out, /^PATH=/m);
  assert.strictEqual(sh.run('which ls').out, '/usr/bin/ls\n');
});

test('scripts: bash file runs lines with $1 arguments, for loops, and exit codes', () => {
  const sh = make();
  sh.run(`printf '#!/bin/bash\\necho "hello $1"\\nexit 3\\n' > greet.sh`);
  const r = sh.run('bash greet.sh Grace');
  assert.strictEqual(r.out, 'hello Grace\n');
  assert.strictEqual(r.code, 3);
  assert.match(sh.run('./greet.sh').out, /Permission denied/);
  sh.run('chmod +x greet.sh');
  assert.strictEqual(sh.run('./greet.sh Alan').out, 'hello Alan\n');
  assert.strictEqual(sh.run('for f in a b c; do echo "item $f"; done').out, 'item a\nitem b\nitem c\n');
  sh.run('touch x.log y.log');
  assert.strictEqual(sh.run('for f in *.log; do echo $f; done').out, 'x.log\ny.log\n');
});

test('commands are found by searching PATH in order', () => {
  const sh = make();
  sh.run('mkdir -p bin');
  sh.run(`printf '#!/bin/bash\\necho "hello from my script"\\n' > bin/hello.sh`);
  assert.match(sh.run('hello.sh').out, /command not found/);
  sh.run('export PATH="$HOME/bin:$PATH"');
  assert.match(sh.run('hello.sh').out, /Permission denied/);
  sh.run('chmod +x bin/hello.sh');
  assert.strictEqual(sh.run('hello.sh').out, 'hello from my script\n');
  assert.strictEqual(sh.run('which hello.sh').out, '/home/you/bin/hello.sh\n');
  // A script earlier in PATH shadows the real command.
  sh.run(`printf '#!/bin/bash\\necho "not the real ls"\\n' > bin/ls`); sh.run('chmod +x bin/ls');
  assert.strictEqual(sh.run('ls').out, 'not the real ls\n');
  assert.strictEqual(sh.run('which ls').out, '/home/you/bin/ls\n');
  // Without /usr/bin on PATH, ordinary programs disappear, but shell builtins still work.
  sh.run('export PATH=/nowhere');
  assert.match(sh.run('grep x notes.txt').out, /grep: command not found/);
  assert.strictEqual(sh.run('echo still here').out, 'still here\n');
});

test('command substitution and arithmetic', () => {
  const sh = make();
  assert.strictEqual(sh.run('echo "There are $(wc -l < notes.txt) notes"').out, 'There are 3 notes\n');
  sh.run('n=$(grep -c buy notes.txt)');
  assert.strictEqual(sh.run('echo $((n * 10 + 1))').out, '21\n');
  assert.strictEqual(sh.run('echo $(( (2 + 3) * 4 ))').out, '20\n');
  sh.run('i=0; i=$((i + 1)); i=$((i + 1))');
  assert.strictEqual(sh.run('echo $i').out, '2\n');
});

test('scripts run in a child shell: their cd and variables do not leak out', () => {
  const sh = make();
  sh.run(`printf 'cd project\\nexport LEAK=yes\\npwd\\n' > s.sh`);
  assert.strictEqual(sh.run('bash s.sh').out, '/home/you/project\n');
  assert.strictEqual(sh.cwd, '/home/you');
  assert.strictEqual(sh.run('echo "[$LEAK]"').out, '[]\n');
});

test('set -e stops a script at the first failure; set -u rejects unset variables', () => {
  const sh = make();
  sh.run(`printf 'cat missing.txt\\necho after\\n' > loose.sh`);
  assert.match(sh.run('bash loose.sh').out, /after/);
  sh.run(`printf 'set -e\\ncat missing.txt\\necho after\\n' > strict.sh`);
  const r = sh.run('bash strict.sh');
  assert.doesNotMatch(r.out, /after/);
  assert.strictEqual(r.code, 1);
  sh.run(`printf 'set -u\\necho "removing $DIRR/files"\\necho after\\n' > typo.sh`);
  const u = sh.run('bash typo.sh');
  assert.match(u.out, /DIRR: unbound variable/);
  assert.doesNotMatch(u.out, /removing|after/);
  sh.run(`printf 'set -euo pipefail\\necho ok\\n' > all.sh`);
  assert.strictEqual(sh.run('bash all.sh').out, 'ok\n');
});

test('history and help', () => {
  const sh = make();
  sh.run('pwd'); sh.run('ls');
  assert.match(sh.run('history').out, /1 {2}pwd\n\s+2 {2}ls\n/);
  assert.match(sh.run('help').out, /ls/);
  assert.match(sh.run('man grep').out, /grep/);
});

// ---------- Git ----------
const repo = () => {
  const sh = make();
  sh.run('cd project');
  sh.run('git init');
  return sh;
};

test('git init, status, add, commit, log', () => {
  const sh = repo();
  assert.match(sh.run('git status').out, /No commits yet/);
  assert.match(sh.run('git status').out, /Untracked files:[\s\S]*readme\.md[\s\S]*src\//);
  sh.run('git add readme.md');
  const st = sh.run('git status').out;
  assert.match(st, /Changes to be committed:[\s\S]*new file: +readme\.md/);
  const c = sh.run('git commit -m "Add readme"');
  assert.match(c.out, /^\[main \(root-commit\) [0-9a-f]{7}\] Add readme/);
  sh.run('git add .');
  sh.run('git commit -m "Add app"');
  assert.match(sh.run('git status').out, /nothing to commit, working tree clean/);
  const log = sh.run('git log --oneline').out.trim().split('\n');
  assert.strictEqual(log.length, 2);
  assert.match(log[0], /^[0-9a-f]{7} \(HEAD -> main\) Add app$/);
  assert.match(sh.run('git commit -m again').out, /nothing to commit/);
  assert.match(sh.run('ls -a').out, /\.git/);
});

test('git config stores your name and email, used as the commit author', () => {
  const sh = repo();
  sh.run('git config --global user.name "Ada Lovelace"');
  sh.run('git config --global user.email ada@example.com');
  assert.strictEqual(sh.run('git config user.name').out, 'Ada Lovelace\n');
  sh.run('git add .'); sh.run('git commit -m init');
  assert.match(sh.run('git log').out, /Author: Ada Lovelace <ada@example\.com>/);
});

test('git outside a repo fails', () => {
  const sh = make();
  assert.match(sh.run('git status').out, /not a git repository/);
});

test('.gitignore hides untracked files from status and git add .', () => {
  const sh = repo();
  sh.run('echo "API_KEY=secret" > .env');
  sh.run('mkdir -p build && echo bin > build/out.o');
  sh.run('echo x > debug.log');
  assert.match(sh.run('git status').out, /\.env/);
  sh.run('printf ".env\\nbuild/\\n*.log\\n" > .gitignore');
  const st = sh.run('git status').out;
  assert.doesNotMatch(st, /\.env\b(?!\S)/);
  assert.doesNotMatch(st, /build\//);
  assert.doesNotMatch(st, /debug\.log/);
  assert.match(st, /\.gitignore/);
  sh.run('git add .');
  sh.run('git commit -m "First commit"');
  assert.match(sh.run('git status').out, /working tree clean/);
  assert.match(sh.run('git add .env').out, /ignored by one of your \.gitignore files/);
  const trees = sh.gitTrees();
  assert.ok(!('.env' in trees.index));
  assert.ok('.env' in trees.work);
  assert.deepStrictEqual(trees.ignored.sort(), ['.env', 'build/out.o', 'debug.log']);
});

test('git diff shows unstaged and staged changes', () => {
  const sh = repo();
  sh.run('git add .'); sh.run('git commit -m init');
  sh.run('echo "More text" >> readme.md');
  const d = sh.run('git diff').out;
  assert.match(d, /--- a\/readme\.md/);
  assert.match(d, /^\+More text$/m);
  assert.match(d, /^ # Project$/m);
  assert.strictEqual(sh.run('git diff --staged').out, '');
  sh.run('git add readme.md');
  assert.strictEqual(sh.run('git diff').out, '');
  assert.match(sh.run('git diff --staged').out, /^\+More text$/m);
  assert.match(sh.run('git status').out, /modified: +readme\.md/);
});

test('git restore discards changes; restore --staged unstages', () => {
  const sh = repo();
  sh.run('git add .'); sh.run('git commit -m init');
  sh.run('echo oops > readme.md');
  sh.run('git restore readme.md');
  assert.strictEqual(sh.read('/home/you/project/readme.md'), '# Project\n');
  sh.run('echo change > readme.md'); sh.run('git add readme.md');
  sh.run('git restore --staged readme.md');
  assert.match(sh.run('git status').out, /Changes not staged for commit:[\s\S]*modified: +readme\.md/);
  assert.strictEqual(sh.read('/home/you/project/readme.md'), 'change\n');
});

test('git add stages deletions', () => {
  const sh = repo();
  sh.run('git add .'); sh.run('git commit -m init');
  sh.run('rm readme.md');
  assert.match(sh.run('git status').out, /deleted: +readme\.md/);
  sh.run('git add .');
  assert.match(sh.run('git status').out, /Changes to be committed:[\s\S]*deleted: +readme\.md/);
});

test('branches, switch, fast-forward merge', () => {
  const sh = repo();
  sh.run('git add .'); sh.run('git commit -m init');
  sh.run('git switch -c feature');
  assert.match(sh.run('git branch').out, /^\* feature$/m);
  sh.run('echo "feature work" > feature.txt');
  sh.run('git add feature.txt'); sh.run('git commit -m "Add feature"');
  sh.run('git switch main');
  assert.ok(!sh.exists('/home/you/project/feature.txt'));
  const m = sh.run('git merge feature');
  assert.match(m.out, /Fast-forward/);
  assert.ok(sh.exists('/home/you/project/feature.txt'));
  assert.match(sh.run('git merge feature').out, /Already up to date/);
  assert.match(sh.run('git checkout -b other').out, /Switched to a new branch 'other'/);
});

test('three-way merge combines changes to different lines and files', () => {
  const sh = repo();
  sh.run('printf "one\\ntwo\\nthree\\n" > list.txt');
  sh.run('git add .'); sh.run('git commit -m init');
  sh.run('git switch -c feature');
  sh.run('printf "one\\ntwo\\nTHREE\\n" > list.txt');
  sh.run('git commit -am "Shout three"');
  sh.run('git switch main');
  sh.run('printf "ONE\\ntwo\\nthree\\n" > list.txt');
  sh.run('echo x > other.txt');
  sh.run('git add .'); sh.run('git commit -m "Shout one"');
  const m = sh.run('git merge feature');
  assert.match(m.out, /Merge made by the 'ort' strategy/);
  assert.strictEqual(sh.read('/home/you/project/list.txt'), 'ONE\ntwo\nTHREE\n');
  const g = sh.graph();
  const head = g.commits.find(c => c.id === g.branches.main);
  assert.strictEqual(head.parents.length, 2);
});

test('merge conflict: markers, status, resolve, commit', () => {
  const sh = repo();
  sh.run('printf "color = red\\n" > config.txt');
  sh.run('git add .'); sh.run('git commit -m init');
  sh.run('git switch -c feature');
  sh.run('printf "color = blue\\n" > config.txt'); sh.run('git commit -am blue');
  sh.run('git switch main');
  sh.run('printf "color = green\\n" > config.txt'); sh.run('git commit -am green');
  const m = sh.run('git merge feature');
  assert.match(m.out, /CONFLICT \(content\): Merge conflict in config\.txt/);
  assert.strictEqual(m.code, 1);
  assert.strictEqual(sh.read('/home/you/project/config.txt'), '<<<<<<< HEAD\ncolor = green\n=======\ncolor = blue\n>>>>>>> feature\n');
  assert.match(sh.run('git status').out, /both modified: +config\.txt/);
  assert.match(sh.run('git commit -m x').out, /unmerged/i);
  sh.run('echo "color = teal" > config.txt');
  sh.run('git add config.txt');
  assert.match(sh.run('git commit').out, /Merge branch 'feature'/);
  assert.match(sh.run('git status').out, /working tree clean/);
});

test('merge --abort restores the pre-merge state', () => {
  const sh = repo();
  sh.run('echo a > f.txt'); sh.run('git add .'); sh.run('git commit -m init');
  sh.run('git switch -c x'); sh.run('echo b > f.txt'); sh.run('git commit -am b');
  sh.run('git switch main'); sh.run('echo c > f.txt'); sh.run('git commit -am c');
  sh.run('git merge x');
  sh.run('git merge --abort');
  assert.strictEqual(sh.read('/home/you/project/f.txt'), 'c\n');
  assert.match(sh.run('git status').out, /working tree clean/);
});

test('switch refuses to overwrite uncommitted changes, carries harmless ones', () => {
  const sh = repo();
  sh.run('echo a > f.txt'); sh.run('echo n > notes.md'); sh.run('git add .'); sh.run('git commit -m init');
  sh.run('git switch -c x'); sh.run('echo b > f.txt'); sh.run('git commit -am b');
  sh.run('git switch main');
  sh.run('echo dirty > f.txt');
  const r = sh.run('git switch x');
  assert.match(r.out, /would be overwritten/);
  assert.strictEqual(r.code, 1);
  sh.run('git restore f.txt');
  sh.run('echo edited > notes.md');
  assert.strictEqual(sh.run('git switch x').code, 0);
  assert.strictEqual(sh.read('/home/you/project/notes.md'), 'edited\n');
});

test('if statements and test brackets', () => {
  const sh = make();
  assert.strictEqual(sh.run('if [ -f notes.txt ]; then echo yes; else echo no; fi').out, 'yes\n');
  assert.strictEqual(sh.run('if [ -d notes.txt ]; then echo yes; else echo no; fi').out, 'no\n');
  assert.strictEqual(sh.run('[ 3 -gt 2 ] && echo bigger').out, 'bigger\n');
  assert.strictEqual(sh.run('test -z "" && echo empty').out, 'empty\n');
});

test('multi-line scripts with loops and conditions', () => {
  const sh = make();
  sh.run(`printf 'for f in *.txt\\ndo\\n  echo "found $f"\\ndone\\nif [ -d project ]\\nthen\\n  echo "has project"\\nfi\\n' > s.sh`);
  assert.strictEqual(sh.run('bash s.sh').out, 'found notes.txt\nhas project\n');
});

test('ls into a pipe prints one name per line', () => {
  const sh = make();
  assert.strictEqual(sh.run('ls | wc -l').out, '2\n');
});

test('git branch -d refuses unmerged branches', () => {
  const sh = repo();
  sh.run('git add .'); sh.run('git commit -m init');
  sh.run('git switch -c x'); sh.run('echo y > y.txt'); sh.run('git add .'); sh.run('git commit -m y');
  sh.run('git switch main');
  assert.match(sh.run('git branch -d x').out, /not fully merged/);
  sh.run('git merge x');
  assert.match(sh.run('git branch -d x').out, /Deleted branch x/);
});

test('graph() exposes commits, branches, and HEAD for drawing', () => {
  const sh = repo();
  sh.run('git add .'); sh.run('git commit -m first');
  const g = sh.graph();
  assert.strictEqual(g.head, 'main');
  assert.strictEqual(g.commits.length, 1);
  assert.strictEqual(g.commits[0].msg, 'first');
  assert.deepStrictEqual(g.commits[0].parents, []);
});

test('write() saves a file from outside the shell, as an editor would', () => {
  const sh = make();
  sh.write('/home/you/scripts/hi.sh', 'echo hi\n');
  assert.strictEqual(sh.run('bash scripts/hi.sh').out, 'hi\n');
});

test('setup commands run at creation without appearing in history', () => {
  const sh = Shell.create({ files: { '/home/you/p/a.txt': 'a\n' }, setup: ['cd p', 'git init', 'git add .', 'git commit -m start'] });
  assert.strictEqual(sh.cwd, '/home/you/p');
  assert.strictEqual(sh.history.length, 0);
  assert.strictEqual(sh.graph().commits.length, 1);
});

test('unexported variables stay in the shell; children and env only see exported ones', () => {
  const sh = make();
  sh.run('GREETING=hi');
  assert.strictEqual(sh.run('echo $GREETING').out, 'hi\n');
  assert.strictEqual(sh.run(`bash -c 'echo "[$GREETING]"'`).out, '[]\n');
  assert.ok(!/GREETING/.test(sh.run('env').out));
  sh.run('export GREETING');
  assert.strictEqual(sh.run(`bash -c 'echo "[$GREETING]"'`).out, '[hi]\n');
  assert.ok(/GREETING=hi/.test(sh.run('env').out));
});

test('bash -c runs a command string in a child shell', () => {
  const sh = make();
  sh.run('export A=1');
  assert.strictEqual(sh.run(`bash -c 'export A=2; echo $A'`).out, '2\n');
  assert.strictEqual(sh.run('echo $A').out, '1\n');
  assert.strictEqual(sh.run(`bash -c 'echo $1' name first`).out, 'first\n');
  const r = sh.run('bash -c');
  assert.strictEqual(r.out, 'bash: -c: option requires an argument\n');
  assert.strictEqual(r.code, 2);
});
