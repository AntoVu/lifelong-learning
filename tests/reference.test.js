// Checks the glossary and the formula page of the business course against its lessons.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const GLOSSARY = require('../assets/glossary.js');
const FORMULAS = require('../assets/formulas.js');

const dir = path.join(__dirname, '..', 'business');
const pages = Object.fromEntries(fs.readdirSync(dir).filter(f => f.endsWith('.html')).map(f => [f, fs.readFileSync(path.join(dir, f), 'utf8')]));
const plain = s => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().replace(/[.,]$/, '').toLowerCase();
const reaches = (link, from) => {
  const [file, hash] = link.split('#');
  assert.ok(pages[file], `${from}: ${link}`);
  if (hash) assert.ok(pages[file].includes(`id="${hash}"`), `${from}: ${link}`);
};

test('every highlighted term in the business lessons is in the glossary', () => {
  const known = new Set(GLOSSARY.flatMap(([term, , , as]) => as || [term.toLowerCase()]));
  for (const [f, html] of Object.entries(pages)) for (const [, term] of html.matchAll(/<span class="hl">([\s\S]*?)<\/span>/g)) assert.ok(known.has(plain(term)), `${f}: ${plain(term)}`);
});

test('glossary terms are unique, explained, and linked', () => {
  assert.equal(new Set(GLOSSARY.map(g => g[0].toLowerCase())).size, GLOSSARY.length);
  for (const [term, meaning, link] of GLOSSARY) { assert.match(meaning, /[.?]$/, term); reaches(link, term); }
});

test('every example on the formula page is worked out right', () => {
  for (const [, items] of FORMULAS) for (const [name, , example, value, link] of items) {
    const shown = +example.match(/[\d,]+(?:\.\d+)?(?=\D*$)/)[0].replace(/,/g, '');
    const digits = (String(shown).split('.')[1] || '').length, got = value();
    assert.ok(Math.abs(got - shown) <= .5 / 10 ** digits + 1e-9, `${name}: ${got} is shown as ${shown}`);
    if (!example.includes('about')) assert.ok(Math.abs(got - shown) < 1e-6, `${name}: ${got} isn't exactly ${shown}, so say "about"`);
    reaches(link, name);
  }
});
