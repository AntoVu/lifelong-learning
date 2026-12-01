// A small Unix shell simulator with a pretend file system and a subset of Git, for practicing in the browser.
// Shell.create(opts) returns an engine (works in Node for tests); Shell.mount(el, opts) draws a terminal on a page.
// It imitates bash and GNU tools closely for the commands it knows, but it is a teaching model, not a real shell.
(function (root) {
  const HOME = '/home/you';
  const BIN = ['cat', 'cd', 'chmod', 'clear', 'cp', 'cut', 'echo', 'env', 'exit', 'export', 'find', 'git', 'grep', 'head', 'help',
    'history', 'ls', 'man', 'mkdir', 'mv', 'printf', 'pwd', 'rm', 'set', 'sort', 'tail', 'test', 'touch', 'tr', 'uniq', 'wc', 'which', 'bash', 'sh', '['];
  const BUILTINS = new Set(['cd', 'echo', 'exit', 'export', 'help', 'history', 'printf', 'pwd', 'set', 'test', '[']);
  const MAN = {
    ls: 'ls [-a] [-l] [path...]\n  List a directory. -a also shows hidden names (starting with .); -l shows type, size, and name.',
    cd: 'cd [dir]\n  Change the working directory. No argument or ~ goes home; .. goes up one level; - goes back to the previous one.',
    pwd: 'pwd\n  Print the working directory: the full path of where you are.',
    mkdir: 'mkdir [-p] dir...\n  Make directories. -p also makes missing parents and does not complain if it exists.',
    touch: 'touch file...\n  Create empty files (or update the time of existing ones).',
    cat: 'cat [file...]\n  Print files one after another (concatenate). With no file, copy standard input to output.',
    echo: 'echo [text...]\n  Print its arguments separated by single spaces.',
    printf: 'printf format [args...]\n  Print with escapes like \\n and placeholders like %s.',
    cp: 'cp [-r] source... dest\n  Copy files. -r copies directories and everything in them.',
    mv: 'mv source... dest\n  Move or rename files and directories.',
    rm: 'rm [-r] [-f] path...\n  Remove files. -r removes directories and their contents. There is no undo and no trash.',
    head: 'head [-n N] [file]\n  Print the first N lines (default 10).',
    tail: 'tail [-n N] [file]\n  Print the last N lines (default 10).',
    wc: 'wc [-l] [-w] [-c] [file...]\n  Count lines, words, and bytes.',
    grep: 'grep [-i] [-n] [-c] [-v] pattern [file...]\n  Print lines containing pattern. -i ignore case, -n line numbers, -c count, -v lines that do NOT match.',
    sort: 'sort [-r] [-n] [file]\n  Sort lines. -r reverse, -n compare as numbers.',
    uniq: 'uniq [-c] [file]\n  Collapse adjacent identical lines into one. -c prefixes each with its count. Usually used after sort.',
    cut: 'cut -d delim -f list [file]\n  Print selected fields of each line, split on delim. -f 1,3 picks fields 1 and 3; -f 2- means 2 to the end.',
    tr: 'tr [-c] [-d] [-s] set1 [set2]\n  Translate characters from set1 into set2 (a-z style ranges work). -d deletes set1, -s squeezes repeats, -c uses everything NOT in set1.',
    find: 'find [dir] -name pattern\n  Search a directory tree for names matching a pattern such as "*.py".',
    chmod: 'chmod +x file\n  Change permissions. +x makes a file executable, so it can be run as ./file.',
    env: 'env\n  Print all environment variables.',
    export: 'export NAME=value\n  Set an environment variable, which programs started from this shell inherit.',
    which: 'which command\n  Show the file a command runs from, searching the directories in PATH.',
    history: 'history\n  List the commands you have run. Press the up arrow to bring back earlier ones.',
    git: 'git command\n  Version control. Supported here: init, status, add, commit [-a] [-m msg], log [--oneline], diff [--staged],\n  restore [--staged], branch, switch [-c], checkout [-b], merge [--abort].',
    bash: 'bash script [args...]\nbash -c \'commands\' [name args...]\n  Run the commands in a script file, or in a string, in a child shell. Inside it, $1, $2... are the arguments.',
    test: 'test expr  or  [ expr ]\n  Check a condition: -f file, -d dir, -e path, -z str, -n str, a = b, a != b, n -eq m, -ne, -lt, -gt, -le, -ge.',
    clear: 'clear\n  Clear the screen.',
  };

  function create(opts = {}) {
    const fs = { type: 'dir', children: {} };
    const env = { HOME, USER: 'you', PATH: '/usr/local/bin:/usr/bin:/bin', SHELL: '/bin/bash', ...(opts.env || {}) };
    const local = new Set(); // set without export: child shells and `env` don't see them
    const hist = [];
    let cwd = HOME, oldpwd = HOME, status = 0, gitClock = 0;
    const gitConfig = { 'user.name': 'You', 'user.email': 'you@example.com' };
    const shopt = { e: false, u: false };   // set -e and set -u

    // ---------- paths and the file system ----------
    function norm(p, base = cwd) {
      if (p === '~' || p.startsWith('~/')) p = HOME + p.slice(1);
      const parts = (p.startsWith('/') ? p : base + '/' + p).split('/');
      const out = [];
      for (const s of parts) { if (!s || s === '.') continue; if (s === '..') out.pop(); else out.push(s); }
      return '/' + out.join('/');
    }
    function node(abs) {
      let n = fs;
      for (const s of abs.split('/').filter(Boolean)) { if (n.type !== 'dir' || !n.children[s]) return null; n = n.children[s]; }
      return n;
    }
    const parentOf = abs => abs.slice(0, abs.lastIndexOf('/')) || '/';
    const baseName = abs => abs.slice(abs.lastIndexOf('/') + 1);
    function mkdirp(abs) {
      let n = fs;
      for (const s of abs.split('/').filter(Boolean)) {
        if (!n.children[s]) n.children[s] = { type: 'dir', children: {} };
        n = n.children[s];
        if (n.type !== 'dir') return null;
      }
      return n;
    }
    function writeFile(abs, content, append) {
      const dir = node(parentOf(abs));
      if (!dir || dir.type !== 'dir') return `${abs}: No such file or directory`;
      const f = dir.children[baseName(abs)];
      if (f && f.type === 'dir') return `${baseName(abs)}: Is a directory`;
      if (f) f.content = append ? f.content + content : content;
      else dir.children[baseName(abs)] = { type: 'file', content };
      return null;
    }
    const clone = n => n.type === 'file' ? { type: 'file', content: n.content, exec: n.exec } : { type: 'dir', children: Object.fromEntries(Object.entries(n.children).filter(([k]) => k !== '.git').map(([k, v]) => [k, clone(v)])) };
    for (const [p, c] of Object.entries(opts.files || {})) { mkdirp(parentOf(p)); writeFile(p, c); }
    mkdirp(HOME);
    if (opts.cwd) cwd = norm(opts.cwd, '/');
    const show = abs => abs === HOME ? '~' : abs.startsWith(HOME + '/') ? '~' + abs.slice(HOME.length) : abs;

    // Glob: * and ? within the last path segment(s), matched against existing names; hidden names need an explicit dot.
    function glob(pattern) {
      const abs = pattern.startsWith('/');
      const segs = pattern.split('/');
      let bases = [abs ? '/' : cwd], rels = [''];
      segs.forEach((seg, i) => {
        if (seg === '' && i === 0) return;
        const nb = [], nr = [];
        bases.forEach((b, k) => {
          const n = node(b);
          if (!n || n.type !== 'dir') return;
          const join = (x, y) => x ? (x.endsWith('/') ? x + y : x + '/' + y) : y;
          if (/[*?]/.test(seg)) {
            const re = new RegExp('^' + seg.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$');
            Object.keys(n.children).filter(c => re.test(c) && (seg.startsWith('.') || !c.startsWith('.'))).sort().forEach(c => { nb.push(norm(c, b)); nr.push(join(rels[k] || (abs ? '/' : ''), c)); });
          } else if (seg === '..' || seg === '.' || n.children[seg]) { nb.push(norm(seg, b)); nr.push(join(rels[k] || (abs ? '/' : ''), seg)); }
        });
        bases = nb; rels = nr;
      });
      return rels.length ? rels : null;
    }

    // ---------- parsing ----------
    // Split a line into words and operators. Each word keeps its quoting so expansion can respect it.
    function tokenize(line) {
      const toks = []; let i = 0, word = null;
      const push = () => { if (word) toks.push({ w: word }); word = null; };
      while (i < line.length) {
        const ch = line[i];
        if (/\s/.test(ch)) { push(); i++; continue; }
        if (ch === '#' && !word) break;
        const op = ['&&', '||', '2>&1', '>>', '2>', '|', '>', '<', ';'].find(o => line.startsWith(o, i) && (!o.startsWith('2') || !word));
        if (op) { push(); toks.push({ op }); i += op.length; continue; }
        word = word || [];
        if (ch === "'") { const j = line.indexOf("'", i + 1); if (j < 0) return { error: 'unexpected EOF while looking for matching `\'\'' }; word.push({ t: line.slice(i + 1, j), q: 's' }); i = j + 1; continue; }
        if (ch === '"') {
          let j = i + 1, s = '';
          while (j < line.length && line[j] !== '"') { if (line[j] === '\\' && /["\\$`]/.test(line[j + 1] || '')) { s += line[j + 1]; j += 2; } else s += line[j++]; }
          if (j >= line.length) return { error: 'unexpected EOF while looking for matching `"\'' };
          word.push({ t: s, q: 'd' }); i = j + 1; continue;
        }
        if (ch === '\\' && i + 1 < line.length) { word.push({ t: line[i + 1], q: 's' }); i += 2; continue; }
        if (ch === '$' && line[i + 1] === '(') {   // $(...) or $((...)): keep the whole thing as one piece
          let d = 0, j = i + 1;
          for (; j < line.length; j++) { if (line[j] === '(') d++; else if (line[j] === ')' && --d === 0) break; }
          if (j >= line.length) return { error: "unexpected EOF while looking for matching `)'" };
          word.push({ t: line.slice(i, j + 1), q: 'n' }); i = j + 1; continue;
        }
        let j = i; while (j < line.length && !/[\s'"\\|;&>]/.test(line[j]) && !(line[j] === '$' && line[j + 1] === '(' && j > i) && !(line[j] === '2' && line[j + 1] === '>' && j === i && !word.length)) j++;
        if (j === i) j++;
        word.push({ t: line.slice(i, j), q: 'n' }); i = j;
      }
      push();
      return { toks };
    }
    // Expand $VAR, ${VAR}, $?, $#, $@, $1, command substitution $(...), and arithmetic $((...)).
    function expandVars(s, args) {
      let out = '', i = 0;
      const close = (from) => { let d = 0, j = from; for (; j < s.length; j++) { if (s[j] === '(') d++; else if (s[j] === ')' && --d === 0) return j; } return -1; };
      while (i < s.length) {
        if (s[i] !== '$') { out += s[i++]; continue; }
        if (s.startsWith('$((', i)) {
          const j = close(i + 1);
          if (j > 0 && s[j - 1] === ')') { out += String(arith(s.slice(i + 3, j - 1), args)); i = j + 1; continue; }
        }
        if (s[i + 1] === '(') {
          const j = close(i + 1);
          if (j > 0) { out += runLine(s.slice(i + 2, j), args, 1).out.replace(/\n+$/, ''); i = j + 1; continue; }
        }
        const m = s.slice(i).match(/^\$(\{(\w+)\}|\?|#|@|\d|[A-Za-z_]\w*)/);
        if (!m) { out += s[i++]; continue; }
        const k = m[2] || m[1];
        if (k === '?') out += String(status);
        else if (k === '#') out += String(Math.max(0, args.length - 1));
        else if (k === '@') out += args.slice(1).join(' ');
        else if (/^\d$/.test(k)) { if (shopt.u && args[+k] === undefined) throw new Unbound(k); out += args[+k] || ''; }
        else { if (env[k] === undefined && shopt.u) throw new Unbound(k); out += env[k] !== undefined ? env[k] : ''; }
        i += m[0].length;
      }
      return out;
    }
    function Unbound(name) { this.message = `bash: ${name}: unbound variable`; }
    // Integer arithmetic for $((...)): + - * / % and parentheses; bare names are variables. Division truncates, as in bash.
    function arith(expr, args) {
      const toks = expandVars(expr, args).match(/\d+|[A-Za-z_]\w*|[-+*/%()]/g) || [];
      let p = 0;
      const val = t => /^\d+$/.test(t) ? +t : +(env[t] || 0) || 0;
      const atom = () => { const t = toks[p++]; if (t === '(') { const v = sum(); p++; return v; } if (t === '-') return -atom(); if (t === '+') return atom(); return t === undefined ? 0 : val(t); };
      const prod = () => { let v = atom(); while (['*', '/', '%'].includes(toks[p])) { const op = toks[p++], r = atom(); v = op === '*' ? v * r : op === '/' ? Math.trunc(v / r) : v % r; } return v; };
      const sum = () => { let v = prod(); while (toks[p] === '+' || toks[p] === '-') { const op = toks[p++], r = prod(); v = op === '+' ? v + r : v - r; } return v; };
      return sum();
    }
    // Expand one word: variables (not in single quotes), then globs (only if unquoted * or ?).
    function expandWord(parts, args) {
      const text = parts.map(p => p.q === 's' ? p.t : expandVars(p.t, args)).join('');
      if (parts.some(p => p.q === 'n' && /[*?]/.test(p.t))) { const g = glob(text); if (g) return g; }
      if (parts.length === 1 && parts[0].q === 'n' && /^\$\w+$/.test(parts[0].t) && text === '') return [];
      return [text];
    }

    // ---------- running ----------
    // Run one line: statements separated by ; then chains of && and ||, each a pipeline of commands.
    function runLine(line, args = ['bash'], depth = 0) {
      try { return runLine1(line, args, depth); }
      catch (e) { if (!(e instanceof Unbound)) throw e; status = 1; return { out: e.message + '\n', code: 1, exit: depth > 0 }; }
    }
    function runLine1(line, args, depth) {
      const m = line.match(/^\s*for\s+(\w+)\s+in\s+(.*?)\s*;\s*do\s+(.*?)\s*;?\s*done\s*$/);
      if (m) {
        const t = tokenize(m[2]); if (t.error) return fail('bash: ' + t.error, 2);
        const items = t.toks.flatMap(x => x.w ? expandWord(x.w, args) : []);
        let out = '';
        for (const it of items) { env[m[1]] = it; const r = runLine(m[3], args, depth); out += r.out; if (r.exit) return { out, code: r.code, exit: true }; }
        return { out, code: status };
      }
      const f = line.match(/^\s*if\s+(.*?)\s*;\s*then\s+(.*?)\s*(?:;\s*else\s+(.*?))?\s*;\s*fi\s*$/);
      if (f) {
        const c = runLine(f[1], args, depth);
        const r = status === 0 ? runLine(f[2], args, depth) : f[3] ? runLine(f[3], args, depth) : { out: '', code: 0 };
        return { out: c.out + r.out, code: r.code, exit: r.exit };
      }
      const t = tokenize(line);
      if (t.error) { status = 2; return { out: 'bash: ' + t.error + '\n', code: 2 }; }
      let out = '', i = 0;
      const toks = t.toks;
      while (i < toks.length) {
        let j = i; while (j < toks.length && toks[j].op !== ';') j++;
        const r = runChain(toks.slice(i, j), args, depth);
        out += r.out;
        if (r.exit || r.clear) return { out, code: r.code, exit: r.exit, clear: r.clear };
        i = j + 1;
      }
      return { out, code: status };
    }
    function runChain(toks, args, depth) {
      let out = '', i = 0, skip = false, last = null;
      while (i < toks.length) {
        let j = i; while (j < toks.length && toks[j].op !== '&&' && toks[j].op !== '||') j++;
        if (!skip) { const r = runPipeline(toks.slice(i, j), args, depth); out += r.out; status = r.code; last = r; if (r.exit || r.clear) return { out, code: r.code, exit: r.exit, clear: r.clear }; }
        const op = toks[j] && toks[j].op;
        if (op === '&&') skip = status !== 0; else if (op === '||') skip = status === 0;
        i = j + 1;
      }
      return { out, code: status, clear: last && last.clear };
    }
    function runPipeline(toks, args, depth) {
      const stages = [[]];
      toks.forEach(t => t.op === '|' ? stages.push([]) : stages[stages.length - 1].push(t));
      if (stages.some(s => !s.length)) return { out: "bash: syntax error near unexpected token `|'\n", code: 2 };
      let input = '', shown = '', code = 0;
      for (let k = 0; k < stages.length; k++) {
        const words = [], redir = [];
        const st = stages[k];
        let merge = false, stdin = input;
        for (let q = 0; q < st.length; q++) {
          if (st[q].op === '2>&1') { merge = true; continue; }
          if (st[q].op) {
            const target = st[q + 1] && st[q + 1].w ? expandWord(st[q + 1].w, args)[0] : null;
            if (!target) return { out: 'bash: syntax error near unexpected token `newline\'\n', code: 2 };
            if (st[q].op === '<') {
              const n = node(norm(target));
              if (!n || n.type !== 'file') return { out: shown + `bash: ${target}: ${n ? 'Is a directory' : 'No such file or directory'}\n`, code: 1 };
              stdin = n.content;
            } else redir.push([st[q].op, target]);
            q++;
          } else words.push(...expandWord(st[q].w, args));
        }
        const piped = k < stages.length - 1 || redir.some(r => r[0] !== '2>');
        const r = words.length ? exec(words, stdin, { piped, depth, args }) : { out: '', err: '', code: 0 };
        if (r.clear) return { out: '', code: 0, clear: true };
        let o = r.out || '', e = r.err || '';
        if (merge) { o = e + o; e = ''; }   // simplified: 2>&1 sends errors wherever output goes
        for (const [op, target] of redir) {
          if (target === '/dev/null') { if (op === '2>') e = ''; else o = ''; continue; }
          const msg = writeFile(norm(target), op === '2>' ? e : o, op === '>>');
          if (msg) { e += `bash: ${msg}\n`; code = 1; }
          if (op === '2>') e = ''; else o = '';
        }
        shown += e;
        input = o; code = r.code;
        if (r.exit) return { out: shown + o, code, exit: true };
      }
      return { out: shown + input, code };
    }
    const fail = (msg, code = 1) => ({ out: '', err: msg + '\n', code });

    function exec(words, input, ctx) {
      const [cmd, ...a] = words;
      if (/^[A-Za-z_]\w*=/.test(cmd) && !a.length) { const i = cmd.indexOf('='), k = cmd.slice(0, i); if (!(k in env)) local.add(k); env[k] = cmd.slice(i + 1); return { code: 0 }; }
      if (cmd.includes('/')) return runScript(norm(cmd), [cmd, ...a], ctx, true);
      const hit = BUILTINS.has(cmd) ? { builtin: true } : lookPath(cmd);
      if (hit.file) return runScript(hit.file, [cmd, ...a], ctx, true);
      if (hit.denied) return fail(`bash: ${hit.denied}: Permission denied`, 126);
      if (!hit.builtin) return fail(`${cmd}: command not found`, 127);
      try { return CMDS[cmd](a, input, ctx) || { code: 0 }; } catch (e) { return fail(`${cmd}: ${e.message}`); }
    }
    // Search PATH in order, like bash. /usr/bin and /bin hold the simulator's built-in programs.
    function lookPath(cmd) {
      let denied = null;
      for (const dir of (env.PATH || '').split(':')) {
        const d = dir || '.';
        if ((d === '/usr/bin' || d === '/bin') && CMDS[cmd]) return { builtin: true, path: d + '/' + cmd };
        const n = node(norm(cmd, norm(d)));
        if (n && n.type === 'file') { if (n.exec) return { file: norm(cmd, norm(d)) }; denied = denied || norm(cmd, norm(d)); }
      }
      return denied ? { denied } : {};
    }
    function runScript(abs, args, ctx, direct) {
      const n = node(abs);
      if (!n) return fail(`bash: ${args[0]}: No such file or directory`, 127);
      if (n.type === 'dir') return fail(`bash: ${args[0]}: Is a directory`, 126);
      if (direct && !n.exec) return fail(`bash: ${args[0]}: Permission denied`, 126);
      return runChild(n.content, args, ctx);
    }
    // Run script text in a child shell; args[0] is $0.
    function runChild(content, args, ctx) {
      if (ctx.depth > 5) return fail('bash: scripts nested too deeply');
      const saved = status; let out = '', code = 0;
      // Join multi-line for/if blocks into one line so runLine can handle them.
      const lines = []; let buf = null, open = 0;
      for (const raw of content.split('\n')) {
        const l = raw.trim();
        if (!l || l.startsWith('#')) continue;
        const opens = /^(for|if)\b/.test(l) ? 1 : 0, closes = /(^|;\s*)(done|fi)$/.test(l) ? 1 : 0;
        if (buf !== null) { buf += (/(^|\s)(do|then|else)$/.test(buf) ? ' ' : '; ') + l; open += opens - closes; if (open <= 0) { lines.push(buf); buf = null; } continue; }
        if (opens && !closes) { buf = l; open = 1; continue; }
        lines.push(l);
      }
      // The script runs in a child shell: its variables, options, and directory changes don't leak back.
      const keep = { env: { ...env }, cwd, oldpwd, opts: { ...shopt }, local: [...local] };
      shopt.e = shopt.u = false;
      local.forEach(k => delete env[k]); local.clear();
      for (const l of lines) {
        const r = runLine(l, args, ctx.depth + 1);
        out += r.out; code = r.code;
        if (r.exit || (shopt.e && code !== 0)) break;
      }
      for (const k of Object.keys(env)) delete env[k];
      Object.assign(env, keep.env); local.clear(); keep.local.forEach(k => local.add(k)); cwd = keep.cwd; oldpwd = keep.oldpwd; Object.assign(shopt, keep.opts);
      status = saved;
      return { out, code };
    }

    // ---------- commands ----------
    const flags = (a, known) => { const f = new Set(), rest = []; for (const x of a) { if (/^-[a-zA-Z]+$/.test(x) && [...x.slice(1)].every(c => known.includes(c))) [...x.slice(1)].forEach(c => f.add(c)); else rest.push(x); } return [f, rest]; };
    const linesOf = s => s === '' ? [] : s.replace(/\n$/, '').split('\n');
    const joinLines = ls => ls.length ? ls.join('\n') + '\n' : '';
    function readInputs(files, input, cmd) {
      if (!files.length) return { text: input, err: '' };
      let text = '', err = '';
      for (const f of files) {
        const n = node(norm(f));
        if (!n) err += `${cmd}: ${f}: No such file or directory\n`;
        else if (n.type === 'dir') err += `${cmd}: ${f}: Is a directory\n`;
        else text += n.content;
      }
      return { text, err };
    }
    function nOpt(a) { const i = a.indexOf('-n'); if (i >= 0) { const n = +a[i + 1]; a.splice(i, 2); return n; } const m = a.findIndex(x => /^-\d+$/.test(x)); if (m >= 0) { const n = -a[m]; a.splice(m, 1); return n; } return 10; }

    const CMDS = {
      pwd: () => ({ out: cwd + '\n', code: 0 }),
      cd: a => {
        let t = a[0] === undefined || a[0] === '~' ? HOME : a[0] === '-' ? oldpwd : a[0];
        const abs = norm(t), n = node(abs);
        if (!n) return fail(`bash: cd: ${a[0]}: No such file or directory`);
        if (n.type !== 'dir') return fail(`bash: cd: ${a[0]}: Not a directory`);
        oldpwd = cwd; cwd = abs;
        return { out: a[0] === '-' ? cwd + '\n' : '', code: 0 };
      },
      ls: (a, _, ctx) => {
        const [f, paths] = flags(a, 'alF1');
        const targets = paths.length ? paths : ['.'];
        let out = '', err = '', code = 0;
        const fmt = (names, dir) => {
          if (f.has('l')) return names.map(nm => {
            const n = nm === '.' ? dir : nm === '..' ? node(parentOf(norm('.', dir === fs ? '/' : undefined))) || dir : dir.children ? dir.children[nm] : null;
            const isDir = n && n.type === 'dir';
            const size = isDir ? 4096 : n ? new TextEncoder().encode(n.content).length : 0;
            return `${isDir ? 'd' : '-'}${isDir || (n && n.exec) ? 'rwxr-xr-x' : 'rw-r--r--'} 1 you you ${String(size).padStart(5)} Nov 30 12:00 ${nm}`;
          }).join('\n') + (names.length ? '\n' : '');
          return names.length ? (ctx.piped || f.has('1') ? names.join('\n') : names.join('  ')) + '\n' : '';
        };
        const files = [], dirs = [];
        for (const p of targets) { const n = node(norm(p)); if (!n) { err += `ls: cannot access '${p}': No such file or directory\n`; code = 2; } else (n.type === 'dir' ? dirs : files).push([p, n]); }
        if (files.length) out += f.has('l') ? files.map(([p, n]) => fmt([p], { children: { [p]: n } })).join('') : fmt(files.map(x => x[0]), {});
        dirs.forEach(([p, n], k) => {
          let names = Object.keys(n.children).filter(c => f.has('a') || !c.startsWith('.'));
          if (f.has('a')) names = ['.', '..', ...names];
          names.sort((x, y) => x === '.' ? -1 : y === '.' ? 1 : x === '..' ? -1 : y === '..' ? 1 : x.replace(/^\./, '').localeCompare(y.replace(/^\./, '')));
          if (dirs.length + files.length > 1) out += (k || files.length ? '\n' : '') + p + ':\n';
          out += fmt(names, n);
        });
        return { out, err, code };
      },
      mkdir: a => {
        const [f, paths] = flags(a, 'p'); let err = '';
        if (!paths.length) return fail('mkdir: missing operand');
        for (const p of paths) {
          const abs = norm(p);
          if (node(abs)) { if (!f.has('p')) err += `mkdir: cannot create directory '${p}': File exists\n`; continue; }
          if (!f.has('p') && !node(parentOf(abs))) { err += `mkdir: cannot create directory '${p}': No such file or directory\n`; continue; }
          mkdirp(abs);
        }
        return { err, code: err ? 1 : 0 };
      },
      touch: a => { let err = ''; for (const p of a) { const abs = norm(p); if (!node(abs)) { const m = writeFile(abs, ''); if (m) err += `touch: cannot touch '${p}': No such file or directory\n`; } } return { err, code: err ? 1 : 0 }; },
      cat: (a, input) => { const r = readInputs(a, input, 'cat'); return { out: r.text, err: r.err, code: r.err ? 1 : 0 }; },
      echo: a => { const nl = a[0] !== '-n'; return { out: (nl ? a : a.slice(1)).join(' ') + (nl ? '\n' : ''), code: 0 }; },
      printf: a => {
        if (!a.length) return fail('printf: usage: printf format [arguments]', 2);
        let k = 1;
        const out = a[0].replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/\\\\/g, '\\').replace(/%([sd%])/g, (m, c) => c === '%' ? '%' : c === 'd' ? String(parseInt(a[k++] || '0', 10) || 0) : (a[k++] || ''));
        return { out, code: 0 };
      },
      rm: a => {
        const [f, paths] = flags(a, 'rfR'); let err = '';
        for (const p of paths) {
          const abs = norm(p), n = node(abs);
          if (!n) { if (!f.has('f')) err += `rm: cannot remove '${p}': No such file or directory\n`; continue; }
          if (n.type === 'dir' && !f.has('r') && !f.has('R')) { err += `rm: cannot remove '${p}': Is a directory\n`; continue; }
          if (abs === '/' || abs === HOME) { err += `rm: refusing to remove '${p}' in this simulator\n`; continue; }
          delete node(parentOf(abs)).children[baseName(abs)];
        }
        return { err, code: err ? 1 : 0 };
      },
      cp: a => copyMove(a, false), mv: a => copyMove(a, true),
      head: (a, input) => { a = a.slice(); const n = nOpt(a); const r = readInputs(a, input, 'head'); return { out: joinLines(linesOf(r.text).slice(0, n)), err: r.err, code: r.err ? 1 : 0 }; },
      tail: (a, input) => { a = a.slice(); const n = nOpt(a); const r = readInputs(a, input, 'tail'); const ls = linesOf(r.text); return { out: joinLines(n ? ls.slice(-n) : []), err: r.err, code: r.err ? 1 : 0 }; },
      wc: (a, input) => {
        let [f, files] = flags(a, 'lwc'); if (!f.size) f = new Set(['l', 'w', 'c']);
        const count = t => [f.has('l') && (t.match(/\n/g) || []).length, f.has('w') && (t.match(/\S+/g) || []).length, f.has('c') && new TextEncoder().encode(t).length].filter(x => x !== false);
        if (!files.length) { const c = count(input); return { out: (c.length > 1 ? c.map(x => String(x).padStart(7)).join(' ') : c[0]) + '\n', code: 0 }; }
        let out = '', err = '';
        for (const p of files) { const n = node(norm(p)); if (!n || n.type === 'dir') { err += `wc: ${p}: ${n ? 'Is a directory' : 'No such file or directory'}\n`; continue; } out += count(n.content).join(' ') + ' ' + p + '\n'; }
        return { out, err, code: err ? 1 : 0 };
      },
      grep: (a, input) => {
        const [f, rest] = flags(a, 'invcrE');
        if (!rest.length) return fail('Usage: grep [OPTION]... PATTERNS [FILE]...', 2);
        const [pat, ...files] = rest;
        let re; try { re = new RegExp(pat, f.has('i') ? 'i' : ''); } catch { re = new RegExp(pat.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), f.has('i') ? 'i' : ''); }
        let out = '', err = '', hits = 0;
        const sources = files.length ? files : [null];
        for (const p of sources) {
          let text = input;
          if (p !== null) { const n = node(norm(p)); if (!n) { err += `grep: ${p}: No such file or directory\n`; continue; } if (n.type === 'dir') { err += `grep: ${p}: Is a directory\n`; continue; } text = n.content; }
          let c = 0;
          linesOf(text).forEach((l, i) => { if (re.test(l) !== f.has('v')) { c++; if (!f.has('c')) out += (files.length > 1 ? p + ':' : '') + (f.has('n') ? `${i + 1}:` : '') + l + '\n'; } });
          if (f.has('c')) out += (files.length > 1 ? p + ':' : '') + c + '\n';
          hits += c;
        }
        return { out, err, code: err ? 2 : hits ? 0 : 1 };
      },
      sort: (a, input) => {
        const [f, files] = flags(a, 'rnu'); const r = readInputs(files, input, 'sort');
        let ls = linesOf(r.text);
        const num = s => parseFloat(s) || 0;
        ls.sort(f.has('n') ? (x, y) => num(x) - num(y) || (x < y ? -1 : x > y ? 1 : 0) : (x, y) => x < y ? -1 : x > y ? 1 : 0);
        if (f.has('r')) ls.reverse();
        if (f.has('u')) ls = ls.filter((l, i) => i === 0 || l !== ls[i - 1]);
        return { out: joinLines(ls), err: r.err, code: r.err ? 2 : 0 };
      },
      uniq: (a, input) => {
        const [f, files] = flags(a, 'c'); const r = readInputs(files, input, 'uniq');
        const groups = [];
        linesOf(r.text).forEach(l => { const g = groups[groups.length - 1]; g && g[0] === l ? g[1]++ : groups.push([l, 1]); });
        return { out: joinLines(groups.map(([l, n]) => f.has('c') ? `${String(n).padStart(7)} ${l}` : l)), err: r.err, code: 0 };
      },
      cut: (a, input) => {
        let delim = '\t', fields = null; const files = [];
        for (let i = 0; i < a.length; i++) {
          if (a[i] === '-d') delim = a[++i]; else if (a[i].startsWith('-d')) delim = a[i].slice(2);
          else if (a[i] === '-f') fields = a[++i]; else if (a[i].startsWith('-f')) fields = a[i].slice(2);
          else files.push(a[i]);
        }
        if (!fields) return fail('cut: you must specify a list of bytes, characters, or fields', 1);
        const want = new Set();
        fields.split(',').forEach(p => { const [x, y] = p.split('-'); const lo = +x || 1, hi = p.includes('-') ? (+y || 999) : lo; for (let k = lo; k <= hi; k++) want.add(k); });
        const r = readInputs(files, input, 'cut');
        const out = linesOf(r.text).map(l => l.includes(delim) ? l.split(delim).filter((_, i) => want.has(i + 1)).join(delim) : l);
        return { out: joinLines(out), err: r.err, code: r.err ? 1 : 0 };
      },
      tr: (a, input) => {
        const [f, sets] = flags(a, 'cds');
        if (!sets.length) return fail('tr: missing operand');
        // Expand escapes and ranges like a-z into a list of characters.
        const expand = s => { const t = s.replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/\\\\/g, '\\'); const out = []; for (let i = 0; i < t.length; i++) { if (t[i + 1] === '-' && i + 2 < t.length) { for (let c = t.charCodeAt(i); c <= t.charCodeAt(i + 2); c++) out.push(String.fromCharCode(c)); i += 2; } else out.push(t[i]); } return out; };
        const s1 = new Set(expand(sets[0])), s2 = sets[1] !== undefined ? expand(sets[1]) : [];
        const inS1 = ch => f.has('c') ? !s1.has(ch) : s1.has(ch);
        const list1 = expand(sets[0]);
        let out = '';
        for (const ch of input) {
          if (!inS1(ch)) { out += ch; continue; }
          if (f.has('d')) continue;
          if (!s2.length) { out += ch; continue; }
          out += f.has('c') ? s2[s2.length - 1] : s2[Math.min(list1.indexOf(ch), s2.length - 1)];
        }
        if (f.has('s')) { const sq = new Set(s2.length && !f.has('d') ? s2 : [...input].filter(inS1)); out = out.replace(/(.)\1+/gs, (m, c) => sq.has(c) ? c : m); }
        return { out, code: 0 };
      },
      find: a => {
        let start = '.', i = 0; if (a[0] && !a[0].startsWith('-')) { start = a[0]; i = 1; }
        const ni = a.indexOf('-name'), ti = a.indexOf('-type');
        const pat = ni >= 0 ? a[ni + 1] : null, type = ti >= 0 ? a[ti + 1] : null;
        const re = pat ? new RegExp('^' + pat.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$') : null;
        const root = node(norm(start)); if (!root) return fail(`find: '${start}': No such file or directory`);
        const out = [];
        (function walk(n, p, name) {
          if ((!re || re.test(name)) && (!type || (type === 'd') === (n.type === 'dir'))) out.push(p);
          if (n.type === 'dir') Object.keys(n.children).sort().forEach(c => walk(n.children[c], p.replace(/\/$/, '') + '/' + c, c));
        })(root, start, baseName(norm(start)));
        return { out: joinLines(out), code: 0 };
      },
      chmod: a => { const [mode, ...ps] = a; let err = ''; for (const p of ps) { const n = node(norm(p)); if (!n) { err += `chmod: cannot access '${p}': No such file or directory\n`; continue; } if (/\+x/.test(mode) || /^7/.test(mode)) n.exec = true; if (/-x/.test(mode) || /^6/.test(mode)) n.exec = false; } return { err, code: err ? 1 : 0 }; },
      env: () => ({ out: Object.entries(env).filter(([k]) => !local.has(k)).map(([k, v]) => `${k}=${v}`).join('\n') + '\n', code: 0 }),
      export: a => { for (const x of a) { const i = x.indexOf('='); if (i > 0) env[x.slice(0, i)] = x.slice(i + 1); local.delete(i > 0 ? x.slice(0, i) : x); } return { code: 0 }; },
      which: a => { let out = '', code = 0; for (const c of a) { const h = BUILTINS.has(c) ? {} : lookPath(c); if (h.file || h.path) out += (h.file || h.path) + '\n'; else code = 1; } return { out, code }; },
      history: () => ({ out: hist.map((h, i) => `${String(i + 1).padStart(5)}  ${h}`).join('\n') + '\n', code: 0 }),
      help: () => ({ out: 'Commands in this simulator:\n  ' + BIN.filter(c => c !== '[' && c !== 'sh').sort().join('  ') + '\nType man <command> for a short manual page, or <command> --help.\n', code: 0 }),
      man: a => a[0] && MAN[a[0]] ? { out: `${a[0].toUpperCase()}(1)\n${MAN[a[0]]}\n`, code: 0 } : fail(a[0] ? `No manual entry for ${a[0]}` : 'What manual page do you want?'),
      clear: () => ({ clear: true, code: 0 }),
      exit: a => ({ exit: true, code: a[0] !== undefined ? (+a[0] || 0) : status }),
      bash: (a, input, ctx) => a[0] === '-c' ? (a.length < 2 ? fail('bash: -c: option requires an argument', 2) : runChild(a[1], [a[2] || 'bash', ...a.slice(3)], ctx)) : a.length ? runScript(norm(a[0]), a, ctx, false) : fail('bash: an interactive nested shell is not supported here; run a script: bash file.sh'),
      test: a => ({ code: testExpr(a) ? 0 : 1 }),
      set: a => { for (let i = 0; i < a.length; i++) { const x = a[i]; if (/^[-+][a-z]+$/.test(x)) for (const c of x.slice(1)) { if (c === 'e' || c === 'u') shopt[c] = x[0] === '-'; else if (c === 'o') i++; } } return { code: 0 }; },
      '[': a => a[a.length - 1] !== ']' ? fail("bash: [: missing `]'", 2) : { code: testExpr(a.slice(0, -1)) ? 0 : 1 },
      git: (a, input, ctx) => git(a, ctx),
    };
    CMDS.sh = CMDS.bash;
    function testExpr(a) {
      if (a[0] === '!') return !testExpr(a.slice(1));
      if (a.length === 2) { const n = node(norm(a[1])); return { '-f': n && n.type === 'file', '-d': n && n.type === 'dir', '-e': !!n, '-z': a[1] === '', '-n': a[1] !== '' }[a[0]] || false; }
      if (a.length === 3) { const [x, op, y] = a; return { '=': x === y, '==': x === y, '!=': x !== y, '-eq': +x === +y, '-ne': +x !== +y, '-lt': +x < +y, '-gt': +x > +y, '-le': +x <= +y, '-ge': +x >= +y }[op] || false; }
      return a.length === 1 && a[0] !== '';
    }
    function copyMove(a, move) {
      const name = move ? 'mv' : 'cp';
      const [f, paths] = flags(a, 'rR');
      if (paths.length < 2) return fail(`${name}: missing file operand`);
      const dest = paths.pop(), dabs = norm(dest), dn = node(dabs);
      if (paths.length > 1 && (!dn || dn.type !== 'dir')) return fail(`${name}: target '${dest}' is not a directory`);
      let err = '';
      for (const p of paths) {
        const abs = norm(p), n = node(abs);
        if (!n) { err += `${name}: cannot stat '${p}': No such file or directory\n`; continue; }
        if (n.type === 'dir' && !move && !f.has('r') && !f.has('R')) { err += `cp: -r not specified; omitting directory '${p}'\n`; continue; }
        const target = dn && dn.type === 'dir' ? dabs + '/' + baseName(abs) : dabs;
        if (n.type === 'dir' && (target + '/').startsWith(abs + '/')) { err += `${name}: cannot ${move ? 'move' : 'copy'} a directory into itself\n`; continue; }
        const parent = node(parentOf(target));
        if (!parent || parent.type !== 'dir') { err += `${name}: cannot create '${dest}': No such file or directory\n`; continue; }
        parent.children[baseName(target)] = move ? n : clone(n);
        if (move) delete node(parentOf(abs)).children[baseName(abs)];
      }
      return { err, code: err ? 1 : 0 };
    }

    // ---------- Git ----------
    function findRepo() { let p = cwd; for (;;) { const n = node(p); if (n && n.children['.git'] && n.children['.git'].git) return { root: p, g: n.children['.git'].git }; if (p === '/') return null; p = parentOf(p); } }
    function hash(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0').slice(0, 7); }
    // .gitignore at the repository root: name patterns match any path segment, "dir/" matches directories,
    // and patterns containing a slash are anchored at the root. Simplified: no negation (!) or nested files.
    function ignoredBy(rootAbs, p) {
      const n = node(rootAbs + '/.gitignore');
      if (!n || n.type !== 'file') return false;
      const re = s => new RegExp('^' + s.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]') + '$');
      const segs = p.split('/');
      return n.content.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#') && !l.startsWith('!')).some(pat => {
        const dirOnly = pat.endsWith('/'); let q = pat.replace(/\/$/, '');
        if (q.includes('/')) { q = q.replace(/^\//, ''); const r = re(q); return segs.some((_, i) => r.test(segs.slice(0, i + 1).join('/')) && (!dirOnly || i < segs.length - 1)); }
        const r = re(q);
        return segs.some((s, i) => r.test(s) && (!dirOnly || i < segs.length - 1));
      });
    }
    function workTree(rootAbs) {
      const out = {};
      (function walk(n, rel) { for (const [k, v] of Object.entries(n.children)) { if (k === '.git') continue; const r = rel ? rel + '/' + k : k; if (v.type === 'dir') walk(v, r); else out[r] = v.content; } })(node(rootAbs), '');
      return out;
    }
    function setWork(rootAbs, tree, paths) {
      for (const p of paths) {
        const abs = rootAbs + '/' + p;
        if (tree[p] === undefined) { const n = node(abs); if (n && n.type === 'file') delete node(parentOf(abs)).children[baseName(abs)]; }
        else { mkdirp(parentOf(abs)); writeFile(abs, tree[p]); }
      }
      // Remove directories left empty by deletions, as Git does.
      (function prune(n) { for (const [k, v] of Object.entries(n.children)) if (v.type === 'dir' && k !== '.git') { prune(v); if (!Object.keys(v.children).length && paths.some(p => (rootAbs + '/' + p).startsWith(rootAbs + '/'))) delete n.children[k]; } })(node(rootAbs));
    }
    const headTree = g => { const id = g.branches[g.head]; return id ? g.commits[id].tree : {}; };
    const same = (a, b) => { const ks = new Set([...Object.keys(a), ...Object.keys(b)]); for (const k of ks) if (a[k] !== b[k]) return false; return true; };
    function ancestors(g, id) { const seen = new Set(), st = [id]; while (st.length) { const c = st.pop(); if (!c || seen.has(c)) continue; seen.add(c); st.push(...g.commits[c].parents); } return seen; }
    function lineDiff(a, b) {
      const A = linesOf(a), B = linesOf(b), n = A.length, m = B.length;
      const L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
      for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
      const out = []; let i = 0, j = 0;
      while (i < n || j < m) {
        if (i < n && j < m && A[i] === B[j]) { out.push(' ' + A[i]); i++; j++; }
        else if (j < m && (i >= n || L[i][j + 1] >= L[i + 1][j])) out.push('+' + B[j++]);
        else out.push('-' + A[i++]);
      }
      const range = (s, c) => c === 1 ? `${s}` : `${c ? s : s - 1},${c}`;
      return `@@ -${range(1, n)} +${range(1, m)} @@\n` + out.join('\n') + '\n';
    }
    function fileDiff(p, a, b) {
      if (a === b) return '';
      const head = `diff --git a/${p} b/${p}\n` + (a === undefined ? 'new file mode 100644\n' : b === undefined ? 'deleted file mode 100644\n' : '');
      return head + `--- ${a === undefined ? '/dev/null' : 'a/' + p}\n+++ ${b === undefined ? '/dev/null' : 'b/' + p}\n` + lineDiff(a || '', b || '');
    }
    // Merge one file's three versions line by line; returns { text, conflict }.
    function merge3(base, ours, theirs, label) {
      if (ours === theirs) return { text: ours };
      if (ours === base) return { text: theirs };
      if (theirs === base) return { text: ours };
      const B = linesOf(base || ''), O = linesOf(ours || ''), T = linesOf(theirs || '');
      const whole = () => ({ text: `<<<<<<< HEAD\n${joinLines(O)}=======\n${joinLines(T)}>>>>>>> ${label}\n`, conflict: true });
      if (ours === undefined || theirs === undefined || B.length !== O.length || B.length !== T.length) return whole();
      const out = []; let conflict = false, k = 0;
      while (k < B.length) {
        if (O[k] === B[k] && T[k] === B[k]) { out.push(B[k++]); continue; }
        let e = k; while (e < B.length && !(O[e] === B[e] && T[e] === B[e])) e++;
        const o = O.slice(k, e), t = T.slice(k, e), b = B.slice(k, e);
        const oc = o.join('\n') !== b.join('\n'), tc = t.join('\n') !== b.join('\n');
        if (oc && tc && o.join('\n') !== t.join('\n')) { conflict = true; out.push('<<<<<<< HEAD', ...o, '=======', ...t, '>>>>>>> ' + label); }
        else out.push(...(oc ? o : t));
        k = e;
      }
      return { text: joinLines(out), conflict };
    }

    function git(a, ctx) {
      const sub = a[0];
      if (!sub || sub === '--help' || sub === 'help') return { out: MAN.git + '\n', code: 0 };
      if (sub === 'config') {
        const rest = a.slice(1).filter(x => x !== '--global' && x !== '--local');
        if (rest[0] === '--list' || rest[0] === '-l') return { out: Object.entries(gitConfig).map(([k, v]) => `${k}=${v}`).join('\n') + '\n', code: 0 };
        if (rest.length === 1) return gitConfig[rest[0]] !== undefined ? { out: gitConfig[rest[0]] + '\n', code: 0 } : { code: 1 };
        if (rest.length >= 2) { gitConfig[rest[0]] = rest.slice(1).join(' '); return { code: 0 }; }
        return fail('usage: git config [--global] name [value]', 129);
      }
      if (sub === 'init') {
        const here = node(cwd);
        if (here.children['.git']) return { out: `Reinitialized existing Git repository in ${cwd}/.git/\n`, code: 0 };
        here.children['.git'] = { type: 'dir', children: {}, git: { commits: {}, branches: { main: null }, head: 'main', index: {}, merging: null } };
        return { out: `Initialized empty Git repository in ${cwd}/.git/\n`, code: 0 };
      }
      const repo = findRepo();
      if (!repo) return fail('fatal: not a git repository (or any of the parent directories): .git', 128);
      const { root: R, g } = repo;
      const rel = p => { const abs = norm(p); return abs === R ? '' : abs.startsWith(R + '/') ? abs.slice(R.length + 1) : null; };
      const work = () => workTree(R);
      const isIgnored = p => ignoredBy(R, p);
      const under = (path, prefix) => prefix === '' || path === prefix || path.startsWith(prefix + '/');
      const cur = () => g.branches[g.head];
      const oneline = id => g.commits[id].msg.split('\n')[0];

      if (sub === 'status') {
        const H = headTree(g), I = g.index, W = work();
        let out = `On branch ${g.head}\n`;
        if (!cur()) out += '\nNo commits yet\n';
        const conflicts = g.merging ? [...g.merging.conflicts] : [];
        if (g.merging) out += conflicts.length ? 'You have unmerged paths.\n  (fix conflicts and run "git commit")\n  (use "git merge --abort" to abort the merge)\n' : 'All conflicts fixed but you are still merging.\n  (use "git commit" to conclude merge)\n';
        const staged = [...new Set([...Object.keys(H), ...Object.keys(I)])].filter(p => H[p] !== I[p] && !conflicts.includes(p)).sort()
          .map(p => `\t${H[p] === undefined ? 'new file' : I[p] === undefined ? 'deleted' : 'modified'}:   ${p}`);
        const unstaged = Object.keys(I).filter(p => I[p] !== W[p] && !conflicts.includes(p)).sort().map(p => `\t${W[p] === undefined ? 'deleted' : 'modified'}:   ${p}`);
        const untrackedFiles = Object.keys(W).filter(p => I[p] === undefined && !conflicts.includes(p) && !isIgnored(p)).sort();
        const shown = new Set();
        untrackedFiles.forEach(p => { const parts = p.split('/'); let pick = p; for (let d = 1; d < parts.length; d++) { const pre = parts.slice(0, d).join('/'); if (!Object.keys(I).some(q => under(q, pre))) { pick = pre + '/'; break; } } shown.add(pick); });
        if (staged.length) out += '\nChanges to be committed:\n' + staged.join('\n') + '\n';
        if (conflicts.length) out += '\nUnmerged paths:\n  (use "git add <file>..." to mark resolution)\n' + conflicts.map(p => `\tboth modified:   ${p}`).join('\n') + '\n';
        if (unstaged.length) out += '\nChanges not staged for commit:\n  (use "git add <file>..." to update what will be committed)\n  (use "git restore <file>..." to discard changes in working directory)\n' + unstaged.join('\n') + '\n';
        if (shown.size) out += '\nUntracked files:\n  (use "git add <file>..." to include in what will be committed)\n' + [...shown].sort().map(p => '\t' + p).join('\n') + '\n';
        if (!staged.length && !unstaged.length && !shown.size && !conflicts.length) out += g.merging ? '' : cur() ? 'nothing to commit, working tree clean\n' : '\nnothing to commit (create/copy files and use "git add" to track)\n';
        else if (!staged.length && !conflicts.length && !g.merging) out += `\nno changes added to commit${unstaged.length ? ' (use "git add" and/or "git commit -a")' : ' but untracked files present (use "git add" to track)'}\n`;
        return { out, code: 0 };
      }
      if (sub === 'add') {
        const force = a.includes('-f');
        const ps = a.slice(1).filter(x => x !== '-f'); if (!ps.length) return { out: 'Nothing specified, nothing added.\nhint: Maybe you wanted to say \'git add .\'?\n', code: 0 };
        const W = work(); let err = '';
        for (const p of ps) {
          const r = rel(p);
          if (r === null) { err += `fatal: '${p}' is outside repository at '${R}'\n`; continue; }
          let hits = [...new Set([...Object.keys(W), ...Object.keys(g.index)])].filter(q => under(q, r));
          // Ignored, untracked files are skipped, and naming one explicitly is refused unless -f.
          const ign = hits.filter(q => g.index[q] === undefined && isIgnored(q));
          if (!force && ign.length && hits.length === ign.length && r !== '') { err += `The following paths are ignored by one of your .gitignore files:\n${r}\nhint: Use -f if you really want to add them.\n`; continue; }
          if (!force) hits = hits.filter(q => !ign.includes(q));
          if (!hits.length) { err += `fatal: pathspec '${p}' did not match any files\n`; continue; }
          hits.forEach(q => { if (W[q] === undefined) delete g.index[q]; else g.index[q] = W[q]; if (g.merging) g.merging.conflicts.delete(q); });
        }
        return { err, code: err ? 128 : 0 };
      }
      if (sub === 'commit') {
        let msg = null; const rest = a.slice(1);
        for (let i = 0; i < rest.length; i++) {
          if (rest[i] === '-m' || rest[i] === '-am') { msg = rest[++i]; if (rest[i - 1] === '-am') rest.push('-a'); }
          else if (rest[i].startsWith('-m') && rest[i].length > 2) msg = rest[i].slice(2);
        }
        if (rest.includes('-a') || rest.includes('-am')) { const W = work(); Object.keys(g.index).forEach(p => { if (W[p] === undefined) delete g.index[p]; else g.index[p] = W[p]; }); }
        if (g.merging && g.merging.conflicts.size) return fail('error: Committing is not possible because you have unmerged files.\nhint: Fix them up in the work tree, and then use \'git add <file>\'\nhint: as appropriate to mark resolution and make a commit.\nfatal: Exiting because of an unresolved conflict.', 128);
        if (!g.merging && same(headTree(g), g.index)) { const r = CMDS.git(['status'], '', ctx); return { out: r.out.replace(/nothing to commit, working tree clean\n$/, 'nothing to commit, working tree clean\n'), code: 1 }; }
        if (msg === null) { if (g.merging) msg = `Merge branch '${g.merging.name}'`; else return fail('Aborting commit due to empty commit message.'); }
        const parents = cur() ? [cur()] : [];
        if (g.merging) parents.push(g.merging.theirs);
        const id = hash(JSON.stringify([msg, parents, g.index, ++gitClock]));
        const changed = [...new Set([...Object.keys(headTree(g)), ...Object.keys(g.index)])].filter(p => headTree(g)[p] !== g.index[p]).length;
        g.commits[id] = { id, parents, msg, tree: { ...g.index }, n: gitClock, author: `${gitConfig['user.name']} <${gitConfig['user.email']}>` };
        const root = !cur();
        g.branches[g.head] = id; g.merging = null;
        return { out: `[${g.head} ${root ? '(root-commit) ' : ''}${id}] ${msg}\n ${changed} file${changed === 1 ? '' : 's'} changed\n`, code: 0 };
      }
      if (sub === 'log') {
        if (!cur()) return fail(`fatal: your current branch '${g.head}' does not have any commits yet`, 128);
        const ids = [...ancestors(g, cur())].sort((x, y) => g.commits[y].n - g.commits[x].n);
        const deco = id => { const bs = Object.entries(g.branches).filter(([, v]) => v === id).map(([k]) => k); if (!bs.length) return ''; const h = bs.includes(g.head) ? [`HEAD -> ${g.head}`, ...bs.filter(b => b !== g.head)] : bs; return ` (${h.join(', ')})`; };
        if (a.includes('--oneline')) return { out: ids.map(id => `${id}${deco(id)} ${oneline(id)}`).join('\n') + '\n', code: 0 };
        return { out: ids.map(id => `commit ${id}${deco(id)}\n${g.commits[id].parents.length > 1 ? `Merge: ${g.commits[id].parents.join(' ')}\n` : ''}Author: ${g.commits[id].author}\n\n    ${g.commits[id].msg}\n`).join('\n'), code: 0 };
      }
      if (sub === 'diff') {
        const staged = a.includes('--staged') || a.includes('--cached');
        const A = staged ? headTree(g) : g.index, B = staged ? g.index : work();
        const keys = [...new Set([...Object.keys(A), ...(staged ? Object.keys(B) : Object.keys(B).filter(p => A[p] !== undefined))])].sort();
        return { out: keys.map(p => fileDiff(p, A[p], B[p])).join(''), code: 0 };
      }
      if (sub === 'restore') {
        const staged = a.includes('--staged'); const ps = a.slice(1).filter(x => x !== '--staged');
        if (!ps.length) return fail('fatal: you must specify path(s) to restore', 128);
        const H = headTree(g), W = work();
        for (const p of ps) {
          const r = rel(p); const hits = [...new Set([...Object.keys(g.index), ...Object.keys(H), ...Object.keys(W)])].filter(q => under(q, r));
          if (!hits.length) return fail(`error: pathspec '${p}' did not match any file(s) known to git`);
          hits.forEach(q => {
            if (staged) { if (H[q] === undefined) delete g.index[q]; else g.index[q] = H[q]; }
            else if (g.index[q] !== undefined) setWork(R, { [q]: g.index[q] }, [q]);
          });
        }
        return { code: 0 };
      }
      if (sub === 'branch') {
        const args = a.slice(1);
        if (!args.length) return { out: Object.keys(g.branches).filter(b => g.branches[b] || b === g.head).sort().map(b => (b === g.head ? '* ' : '  ') + b).join('\n') + '\n', code: 0 };
        if (args[0] === '-d' || args[0] === '-D') {
          const b = args[1];
          if (!(b in g.branches)) return fail(`error: branch '${b}' not found`);
          if (b === g.head) return fail(`error: cannot delete branch '${b}' used by worktree at '${R}'`);
          if (args[0] === '-d' && !ancestors(g, cur()).has(g.branches[b])) return fail(`error: the branch '${b}' is not fully merged.\nhint: If you are sure you want to delete it, run 'git branch -D ${b}'`);
          const id = g.branches[b]; delete g.branches[b];
          return { out: `Deleted branch ${b} (was ${id}).\n`, code: 0 };
        }
        if (!cur()) return fail(`fatal: not a valid object name: '${g.head}'`, 128);
        if (args[0] in g.branches) return fail(`fatal: a branch named '${args[0]}' already exists`, 128);
        g.branches[args[0]] = cur();
        return { code: 0 };
      }
      if (sub === 'switch' || sub === 'checkout') {
        let create = false, name = a[1];
        if (a[1] === '-c' || a[1] === '-b') { create = true; name = a[2]; }
        if (!name) return fail(`fatal: missing branch name`, 128);
        if (create) {
          if (name in g.branches && g.branches[name]) return fail(`fatal: a branch named '${name}' already exists`, 128);
          g.branches[name] = cur(); if (!cur()) delete g.branches[g.head];
          g.head = name;
          return { out: '', err: `Switched to a new branch '${name}'\n`, code: 0 };
        }
        if (!(name in g.branches)) return fail(`${sub === 'switch' ? 'fatal: invalid reference' : `error: pathspec '${name}' did not match any file(s) known to git`}${sub === 'switch' ? ': ' + name : ''}`, 128);
        if (name === g.head) return { out: '', err: `Already on '${name}'\n`, code: 0 };
        if (g.merging) return fail('error: you need to resolve your current index first', 128);
        const H = headTree(g), T = g.commits[g.branches[name]].tree, W = work();
        const dirty = [...new Set([...Object.keys(H), ...Object.keys(g.index), ...Object.keys(W)])].filter(p => (g.index[p] !== H[p] || (g.index[p] !== undefined && W[p] !== g.index[p])));
        const blocked = dirty.filter(p => T[p] !== H[p]);
        const untrackedHit = Object.keys(W).filter(p => g.index[p] === undefined && H[p] === undefined && T[p] !== undefined && T[p] !== W[p]);
        if (blocked.length) return fail(`error: Your local changes to the following files would be overwritten by checkout:\n${blocked.map(p => '\t' + p).join('\n')}\nPlease commit your changes or stash them before you switch branches.\nAborting`);
        if (untrackedHit.length) return fail(`error: The following untracked working tree files would be overwritten by checkout:\n${untrackedHit.map(p => '\t' + p).join('\n')}\nPlease move or remove them before you switch branches.\nAborting`);
        const newIndex = { ...T }, carry = new Set(dirty);
        dirty.forEach(p => { if (g.index[p] === undefined) delete newIndex[p]; else newIndex[p] = g.index[p]; });
        const paths = [...new Set([...Object.keys(H), ...Object.keys(T)])].filter(p => !carry.has(p));
        setWork(R, T, paths);
        g.index = newIndex; g.head = name;
        return { out: '', err: `Switched to branch '${name}'\n`, code: 0 };
      }
      if (sub === 'merge') {
        if (a[1] === '--abort') {
          if (!g.merging) return fail('fatal: There is no merge to abort (MERGE_HEAD missing).', 128);
          const H = headTree(g); const W = work();
          setWork(R, H, [...new Set([...Object.keys(W).filter(p => g.index[p] !== undefined || H[p] !== undefined || g.merging.touched.has(p)), ...Object.keys(H)])]);
          g.index = { ...H }; g.merging = null;
          return { code: 0 };
        }
        const name = a[1];
        if (!name) return fail('fatal: No remote for the current branch.', 128);
        if (!(name in g.branches) || !g.branches[name]) return fail(`merge: ${name} - not something we can merge`);
        if (g.merging) return fail('error: Merging is not possible because you have unmerged files.', 128);
        if (!same(headTree(g), g.index) || !same(g.index, Object.fromEntries(Object.entries(work()).filter(([p]) => g.index[p] !== undefined)))) return fail('error: Your local changes would be overwritten by merge.\nPlease commit your changes or stash them before you merge.\nAborting');
        const ours = cur(), theirs = g.branches[name];
        const ancO = ancestors(g, ours);
        if (ancO.has(theirs)) return { out: 'Already up to date.\n', code: 0 };
        const H = headTree(g), T = g.commits[theirs].tree;
        if (ancestors(g, theirs).has(ours)) {
          setWork(R, T, [...new Set([...Object.keys(H), ...Object.keys(T)])]);
          g.index = { ...T }; g.branches[g.head] = theirs;
          return { out: `Updating ${ours}..${theirs}\nFast-forward\n`, code: 0 };
        }
        const common = [...ancestors(g, theirs)].filter(id => ancO.has(id)).sort((x, y) => g.commits[y].n - g.commits[x].n)[0];
        const Bt = common ? g.commits[common].tree : {};
        const result = {}, conflicts = new Set();
        for (const p of new Set([...Object.keys(Bt), ...Object.keys(H), ...Object.keys(T)])) {
          const m = merge3(Bt[p], H[p], T[p], name);
          if (m.conflict) conflicts.add(p);
          if (m.text !== undefined) result[p] = m.text;
        }
        const touched = new Set(Object.keys(result).filter(p => result[p] !== H[p]).concat(Object.keys(H).filter(p => result[p] === undefined)));
        setWork(R, result, [...touched]);
        if (conflicts.size) {
          g.index = { ...result }; [...conflicts].forEach(p => { g.index[p] = H[p]; });
          g.merging = { theirs, name, conflicts, touched };
          return { out: [...conflicts].sort().map(p => `Auto-merging ${p}\nCONFLICT (content): Merge conflict in ${p}\n`).join('') + 'Automatic merge failed; fix conflicts and then commit the result.\n', code: 1 };
        }
        g.index = { ...result }; g.merging = { theirs, name, conflicts, touched };
        const r = git(['commit', '-m', `Merge branch '${name}'`], ctx);
        return { out: "Merge made by the 'ort' strategy.\n" + r.out.replace(/^\[.*\n/, ''), code: 0 };
      }
      return fail(`git: '${sub}' is not a git command in this simulator. See 'git --help'.`);
    }

    for (const l of opts.setup || []) runLine(l);   // prepare a scenario without filling history

    // ---------- public API ----------
    return {
      get cwd() { return cwd; },
      get env() { return env; },
      get history() { return hist; },
      run(line) {
        if (line.trim()) hist.push(line.trim());
        const r = runLine(line);
        status = r.code;
        return { out: r.out, code: r.code, clear: !!r.clear };
      },
      write: (p, content) => { const abs = norm(p); mkdirp(parentOf(abs)); return writeFile(abs, content); },
      exists: p => !!node(norm(p)),
      read: p => { const n = node(norm(p)); return n && n.type === 'file' ? n.content : null; },
      isDir: p => { const n = node(norm(p)); return !!n && n.type === 'dir'; },
      list: p => { const n = node(norm(p)); return n && n.type === 'dir' ? Object.keys(n.children).sort() : null; },
      prompt() { const r = findRepo(); return `you@laptop:${show(cwd)}${r ? ` (${r.g.head})` : ''}$`; },
      complete(word) {
        const slash = word.lastIndexOf('/'), dir = slash >= 0 ? word.slice(0, slash + 1) : '', stem = word.slice(slash + 1);
        const n = node(norm(dir || '.'));
        if (!n || n.type !== 'dir') return [];
        return Object.keys(n.children).filter(c => c.startsWith(stem) && (stem.startsWith('.') || !c.startsWith('.'))).sort().map(c => dir + c + (n.children[c].type === 'dir' ? '/' : ''));
      },
      commands: () => BIN.slice(),
      repo() { const r = findRepo(); return r ? r.g : null; },
      // The three areas, for drawing: working tree, staging area (index), and the last commit's snapshot.
      gitTrees() {
        const r = findRepo(); if (!r) return null;
        const work = workTree(r.root), index = { ...r.g.index }, head = { ...headTree(r.g) };
        const ignored = Object.keys(work).filter(p => index[p] === undefined && ignoredBy(r.root, p));
        return { work, index, head, ignored, root: r.root };
      },
      graph() {
        const r = findRepo(); if (!r) return null;
        const g = r.g;
        return { head: g.head, branches: Object.fromEntries(Object.entries(g.branches).filter(([, v]) => v)), merging: !!g.merging,
          commits: Object.values(g.commits).sort((x, y) => x.n - y.n).map(c => ({ id: c.id, parents: c.parents.slice(), msg: c.msg, n: c.n })) };
      },
    };
  }

  // ---------- browser terminal ----------
  // Shell.mount(el, { files, cwd, tasks: [{ text, check: sh => bool, learn: '#section-id' }], intro, onRun(sh) }).
  // `learn` adds a "Learn how" link to the section that teaches the task, shown until it's done.
  function mount(el, opts = {}) {
    let sh = create(opts);
    const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    el.classList.add('term-wrap');
    el.innerHTML = `<div class="term" role="group" aria-label="Practice terminal"><div class="term-out" aria-live="polite"></div>
      <form class="term-line"><label class="term-prompt"></label><input class="term-in" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Type a command and press Enter"></form></div>
      <div class="term-bar"><span class="term-hint">Enter runs a command. Up and down bring back earlier ones; Tab completes names.</span><button type="button" class="linkish term-reset">Reset terminal</button></div>
      ${opts.tasks ? '<ol class="term-tasks"></ol>' : ''}`;
    const out = el.querySelector('.term-out'), input = el.querySelector('.term-in'), prompt = el.querySelector('.term-prompt');
    const tasksEl = el.querySelector('.term-tasks');
    let hi = 0;
    const done = new Set();
    const box = el.querySelector('.term');
    function print(html) { out.insertAdjacentHTML('beforeend', html); box.scrollTop = box.scrollHeight; }
    function setPrompt() { prompt.textContent = sh.prompt() + ' '; }
    function renderTasks() {
      if (!tasksEl) return;
      (opts.tasks || []).forEach((t, i) => { if (!done.has(i)) { try { if (t.check(sh)) done.add(i); } catch (e) { /* not yet */ } } });
      tasksEl.innerHTML = opts.tasks.map((t, i) => `<li class="${done.has(i) ? 'ok' : ''}">${t.text}${t.learn && !done.has(i) ? ` <a class="term-learn" href="${t.learn}">Learn how</a>` : ''}</li>`).join('');
    }
    function start() {
      out.innerHTML = '';
      if (opts.intro) print(`<div class="term-note">${esc(opts.intro)}</div>`);
      setPrompt(); hi = sh.history.length; done.clear(); renderTasks();
    }
    el.querySelector('.term-line').onsubmit = e => {
      e.preventDefault();
      const line = input.value; input.value = '';
      const p = sh.prompt();
      const r = sh.run(line);
      if (r.clear) out.innerHTML = '';
      else print(`<div><span class="term-p">${esc(p)}</span> ${esc(line)}</div>` + (r.out ? `<pre class="${r.code ? 'term-err' : ''}">${esc(r.out.replace(/\n$/, ''))}</pre>` : ''));
      hi = sh.history.length; setPrompt(); renderTasks();
      if (opts.onRun) opts.onRun(sh, line, r);
    };
    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowUp' && hi > 0) { e.preventDefault(); input.value = sh.history[--hi]; }
      else if (e.key === 'ArrowDown') { e.preventDefault(); hi = Math.min(sh.history.length, hi + 1); input.value = sh.history[hi] || ''; }
      else if (e.key === 'Tab') {
        e.preventDefault();
        const m = input.value.match(/(\S*)$/), word = m[1], first = !input.value.trim().includes(' ');
        const opts2 = first && !word.includes('/') ? sh.commands().filter(c => c.startsWith(word)) : sh.complete(word);
        if (opts2.length === 1) input.value = input.value.slice(0, input.value.length - word.length) + opts2[0] + (opts2[0].endsWith('/') ? '' : ' ');
        else if (opts2.length > 1) {
          let pre = opts2[0]; opts2.forEach(o => { while (!o.startsWith(pre)) pre = pre.slice(0, -1); });
          if (pre.length > word.length) input.value = input.value.slice(0, input.value.length - word.length) + pre;
          else print(`<pre>${esc(opts2.map(o => o.split('/').filter(Boolean).pop() + (o.endsWith('/') ? '/' : '')).join('  '))}</pre>`);
        }
      } else if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); out.innerHTML = ''; }
    });
    el.querySelector('.term').addEventListener('click', () => { if (!window.getSelection().toString()) input.focus(); });
    el.querySelector('.term-reset').onclick = () => { sh = create(opts); start(); if (opts.onRun) opts.onRun(sh, '', { out: '', code: 0 }); };
    start();
    return { get sh() { return sh; }, run(line) { input.value = line; el.querySelector('.term-line').requestSubmit(); } };
  }

  const api = { create, mount, HOME };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Shell = api;
})(this);
