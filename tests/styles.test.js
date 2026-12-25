// Shared stylesheets load on every page, so a bare class name in them must not hit a lesson's own widget.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');

const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');

const lessonClasses = () => ['lessons', 'business'].flatMap(d => fs.readdirSync(path.join(root, d)).map(f => `${d}/${f}`)).map(f => [f, new Set([...read(f).matchAll(/<style>([\s\S]*?)<\/style>/g)]
  .flatMap(m => [...m[1].matchAll(/\.([a-z][\w-]*)/g)]).map(m => m[1]))]);

test('engage.css styles no class that a lesson defines for itself', () => {
  const css = read('assets/engage.css').replace(/\/\*[\s\S]*?\*\//g, '');
  // Only the first class in each selector matters: ".sheet .row" can't reach a lesson, ".row" can.
  const mine = new Set([...css.matchAll(/([^{}]+)\{/g)].flatMap(m => m[1].split(',')).map(s => (s.trim().match(/^\.([\w-]+)/) || [])[1]).filter(Boolean));
  for (const [f, classes] of lessonClasses()) for (const c of classes) assert.ok(!mine.has(c), `${f} has its own .${c}`);
});

test('themes.css restyles only the shared pieces, not a lesson widget with the same name', () => {
  const css = read('assets/themes.css').replace(/\/\*[\s\S]*?\*\/|url\([^)]*\)/g, '').replace(/\{[^{}]*\}/g, '{}');
  const shared = new Set([...read('assets/style.css').matchAll(/\.([a-z][\w-]*)/g)].map(m => m[1]));
  const used = new Set([...css.replace(/\.hero \.next/g, '.hero').matchAll(/\.([a-z][\w-]*)/g)].map(m => m[1]).filter(c => !shared.has(c)));
  for (const [f, classes] of lessonClasses()) for (const c of classes) assert.ok(!used.has(c), `${f} has its own .${c}`);
});
