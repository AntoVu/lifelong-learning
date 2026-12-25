// Checks the courses beyond the software one: lessons exist, ids don't clash, and challenges are registered.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const P = require('../assets/progress.js');
const E = require('../assets/engage.js');
const { COURSES, CHALLENGES } = require('../assets/courses.js');

const root = path.join(__dirname, '..');
const extra = COURSES.filter(c => c.id !== 'software');
const lessons = extra.flatMap(c => c.stages.flatMap(st => st.lessons || []));

test('every written lesson exists, finishes under its own id, and links back to its tab', () => {
  for (const c of extra) for (const l of c.stages.flatMap(st => st.lessons || []).filter(l => l.href)) {
    const html = fs.readFileSync(path.join(root, l.href), 'utf8');
    assert.ok(html.includes(`data-finish="${l.id}"`), l.href);
    assert.ok(html.includes(`href="../index.html#${c.id}"`), l.href);
    assert.ok(l.minutes > 0, l.href);
  }
});

test('lesson ids are unique across courses', () => {
  const ids = [...P.STAGES.flat(), ...lessons.map(l => l.id)];
  assert.equal(new Set(ids).size, ids.length);
});

test('challenge questions in the lessons match the registry', () => {
  const found = {};
  for (const l of lessons.filter(l => l.href)) {
    const ids = [...fs.readFileSync(path.join(root, l.href), 'utf8').matchAll(/class="(?:problem|mcq) challenge"[^>]*data-id="([^"]+)"/g)].map(m => m[1]);
    if (ids.length) found[l.id] = ids;
  }
  assert.deepEqual(found, CHALLENGES);
});

test('finishing a business stage unlocks its achievement', () => {
  const s = P.fresh(), ids = extra[0].stages[0].lessons.map(l => l.id);
  ids.slice(1).forEach(id => P.completeLesson(s, id, false, '2027-01-01'));
  assert.ok(!P.checkAchievements(s, '2027-01-01').includes('business-1'));
  P.completeLesson(s, ids[0], false, '2027-01-01');
  assert.ok(P.checkAchievements(s, '2027-01-01').includes('business-1'));
});

test('a question remembers which course its page is in', () => {
  assert.equal(E.fileOf('/home/me/course/lessons/11-big-o.html'), '11-big-o.html');
  assert.equal(E.fileOf('/course/business/03-pricing.html'), 'business/03-pricing.html');
  assert.equal(E.pageOf('11-big-o.html'), 'lessons/11-big-o.html');
  assert.equal(E.pageOf('business/03-pricing.html'), 'business/03-pricing.html');
  assert.equal(E.pageOf('https://example.com/x.html'), 'index.html');
});
