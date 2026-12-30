// Checks the lesson pages themselves: ids, answers, wrong-answer notes, links, and script syntax.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');

const root = path.join(__dirname, '..'), folders = ['lessons', 'business'];
const pages = folders.flatMap(d => fs.readdirSync(path.join(root, d)).filter(f => f.endsWith('.html')).map(f => ({ f: `${d}/${f}`, html: fs.readFileSync(path.join(root, d, f), 'utf8') })));
const tagsOf = html => html.replace(/<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, '')
  .match(/<[a-z][^\s>]*(?:\s+[^\s=>"']+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>"']+))?|[^>])*>/gi) || [];

test('every question id belongs to one lesson only', () => {
  const seen = {};
  for (const { f, html } of pages) for (const m of html.matchAll(/class="(?:problem|mcq)[^"]*"[^>]*data-id="([^"]+)"/g)) {
    assert.ok(!seen[m[1]], `${m[1]} is in both ${seen[m[1]]} and ${f}`);
    seen[m[1]] = f;
  }
});

test('no attribute is cut short by a quote inside it', () => {
  // `data-why="say "hi" now"` parses as data-why="say " followed by junk attribute names with quotes in them.
  for (const { f, html } of pages) for (const tag of tagsOf(html)) {
    const rest = tag.replace(/=\s*(?:"[^"]*"|'[^']*')(?=[\s>\/])/g, '');
    assert.ok(!/["']/.test(rest), `${f}: ${tag.slice(0, 160)}`);
  }
});

test('every multiple-choice question has a right answer, and every wrong choice says why', () => {
  for (const { f, html } of pages) for (const m of html.matchAll(/<div class="mcq[^"]*" data-id="([^"]+)" data-correct="(\d+)">[\s\S]*?<div class="choices">([\s\S]*?)<\/div>/g)) {
    const buttons = m[3].match(/<button\b(?:"[^"]*"|[^">])*>/g);
    assert.ok(+m[2] < buttons.length, `${f} ${m[1]}: correct choice is missing`);
    buttons.forEach((b, i) => assert.equal(/data-why="[^"]+"/.test(b), i !== +m[2], `${f} ${m[1]}, choice ${i + 1}`));
  }
});

test('every typed question has an answer and a solution', () => {
  for (const { f, html } of pages) for (const m of html.matchAll(/<div class="problem[^"]*" data-id="([^"]+)"([^>]*)>([\s\S]*?)(?=<div class="(?:problem|mcq)|<h2|<section|$)/g)) {
    assert.match(m[2], /data-answer="[^"]+"/, `${f} ${m[1]}`);
    assert.match(m[3], /class="solution"/, `${f} ${m[1]}`);
  }
});

test('links between pages, and to sections, point at something that exists', () => {
  const ids = {};
  const idsIn = file => ids[file] = ids[file] || new Set([...fs.readFileSync(file, 'utf8').matchAll(/\bid="([^"]+)"/g)].map(m => m[1]));
  for (const { f, html } of pages) for (const m of html.matchAll(/<a\b[^>]*href="([^"]+)"/g)) {
    if (/^(https?:|mailto:)|\$\{/.test(m[1])) continue;   // ${...}: a widget fills it in
    const [file, hash] = m[1].split('#'), target = file ? path.resolve(root, path.dirname(f), file) : path.join(root, f);
    assert.ok(fs.existsSync(target), `${f}: ${m[1]}`);
    if (hash && !target.endsWith('index.html')) assert.ok(idsIn(target).has(hash), `${f}: ${m[1]}`);
  }
});

test('inline scripts parse', () => {
  for (const { f, html } of pages) for (const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
    assert.doesNotThrow(() => new vm.Script(m[1]), f);
  }
});
