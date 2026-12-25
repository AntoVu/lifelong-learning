// Checks every theme: all variables set, readable contrast (WCAG 2), and the fixed colors that lesson diagrams use.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const LIST = require('../assets/theme.js');

const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'themes.css'), 'utf8');
const VARS = ['paper', 'grid', 'ink', 'ink-2', 'pencil', 'rule', 'hl', 'hl-ink', 'good', 'good-bg', 'bad', 'bad-bg', 'panel', 'code-bg'];

function varsOf(id) {
  const out = {};
  for (const [, selectors, body] of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!selectors.split(',').some(s => s.trim() === `html[data-theme="${id}"]`)) continue;
    for (const [, k, v] of body.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})\b/gi)) out[k] = v;
    if (/color-scheme:\s*(\w+)/.test(body)) out.scheme = RegExp.$1;
  }
  return out;
}
const lum = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)
  .reduce((sum, c, i) => sum + c * [.2126, .7152, .0722][i], 0);
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };

for (const t of LIST.filter(t => t.scheme !== 'auto')) test(`theme: ${t.name}`, () => {
  const v = varsOf(t.id);
  VARS.forEach(k => assert.ok(v[k], `--${k} is missing`));
  assert.equal(v.scheme, t.scheme);
  const need = (fg, bg, min) => { const c = contrast(v[fg] || fg, v[bg] || bg); assert.ok(c >= min, `${fg} on ${bg}: ${c.toFixed(2)}, needs ${min}`); };
  for (const bg of ['paper', 'panel', 'code-bg']) { need('ink', bg, 7); need('ink-2', bg, 4.5); }
  for (const bg of ['paper', 'panel']) { need('good', bg, 4.5); need('bad', bg, 4.5); need('pencil', bg, 3); }
  need('hl-ink', 'hl', 4.5);
  need('ink', 'good-bg', 4.5);
  need('ink', 'bad-bg', 4.5);
  // Fixed colors in lesson diagrams.
  need('#1b2a41', 'hl', 4.5);
  need('#2f6fd6', 'panel', 3);
  need('#d9480f', 'panel', 3);
});

test('theme ids are unique, and each has a look and ten ranks or none', () => {
  assert.equal(new Set(LIST.map(t => t.id)).size, LIST.length);
  for (const t of LIST) {
    assert.ok(css.includes(`html[data-theme="${t.id}"]`), t.id);
    assert.ok(css.includes(`.swatch[data-theme="${t.id}"]`), t.id);
    assert.ok(!t.ranks || t.ranks.length === 10, t.id);
  }
});

test('pages follow the theme, not only the device', () => {
  for (const folder of ['lessons', 'business']) for (const f of fs.readdirSync(path.join(__dirname, '..', folder))) {
    const dir = path.join(__dirname, '..', folder);
    assert.ok(!fs.readFileSync(path.join(dir, f), 'utf8').includes('prefers-color-scheme'), `${f}: use :root[data-scheme="dark"] instead`);
  }
});
