// Tests for the habit layer: rest days, comebacks, spaced review, quests, levels, fact cards, and the daily trace.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { spawnSync } = require('node:child_process');
const P = require('../assets/progress.js');
const E = require('../assets/engage.js');
const TRACES = require('../assets/traces.js');
const CARDS = require('../assets/cards.js');
const QUESTIONS = require('../assets/questions.js');

const lesson = f => path.join(__dirname, '..', E.pageOf(f));
const learnOn = (s, days) => days.forEach(d => { P.solve(s, 'x' + d, 'first', d); E.activity(s, d); });
const run = (from, n) => Array.from({ length: n }, (_, i) => P.shift(from, i));

test('a rest day covers one missed day, keeps the streak, and is not counted as a learning day', () => {
  const s = P.fresh();
  learnOn(s, run('2027-01-01', 3));
  assert.equal(P.streak(s, '2027-01-05'), 0);
  assert.deepEqual(E.settle(s, '2027-01-05'), { rested: 1 });
  assert.equal(P.streak(s, '2027-01-05'), 3);
  assert.equal(s.engage.rest, 0);
  assert.equal(E.settle(s, '2027-01-05'), null);
  learnOn(s, ['2027-01-05']);
  assert.equal(P.streak(s, '2027-01-05'), 4);
});

test('five learning days earn a rest day, up to two', () => {
  const s = P.fresh();
  learnOn(s, run('2027-01-01', 4));
  assert.equal(s.engage.rest, 1);
  learnOn(s, run('2027-01-05', 1));
  assert.equal(s.engage.rest, 2);
  learnOn(s, run('2027-01-06', 20));
  assert.equal(s.engage.rest, 2);
});

test('a longer gap loses the streak, says so once, and offers a comeback', () => {
  const s = P.fresh();
  learnOn(s, run('2027-01-01', 4));
  assert.deepEqual(E.settle(s, '2027-01-08'), { lost: 4 });
  assert.equal(E.settle(s, '2027-01-08'), null);
  assert.equal(P.streak(s, '2027-01-08'), 0);
  P.solve(s, 'new', 'first', '2027-01-08');
  let news = [];
  for (let i = 0; i < E.COMEBACK_ANSWERS; i++) news = E.activity(s, '2027-01-08');
  assert.deepEqual(news, [{ type: 'comeback', streak: 5 }]);
  assert.equal(P.streak(s, '2027-01-08'), 5);
});

test('a comeback offer ends with the day, and a two-week break starts fresh', () => {
  const s = P.fresh();
  learnOn(s, run('2027-01-01', 4));
  E.settle(s, '2027-01-08');
  learnOn(s, ['2027-01-08', '2027-01-09']);
  assert.equal(s.engage.comeback, null);
  assert.equal(P.streak(s, '2027-01-09'), 2);
  const t = P.fresh();
  learnOn(t, run('2027-01-01', 4));
  E.settle(t, '2027-02-08');
  assert.equal(t.engage.comeback, null);
});

test('questions come back after growing gaps, and a miss starts over', () => {
  const s = P.fresh();
  E.schedule(s, 'q', 'a.html', 'first', '2027-01-01');
  assert.equal(E.due(s, '2027-01-03').length, 0);
  let day = '2027-01-04';
  const gaps = [];
  for (let i = 0; i < 5; i++) {
    assert.equal(E.grade(s, 'q', 'first', day), E.REVIEW_XP.first);
    gaps.push(E.daysBetween(day, s.engage.review.q.due));
    day = s.engage.review.q.due;
  }
  assert.deepEqual(gaps, [7, 16, 35, 90, 90]);
  assert.equal(E.grade(s, 'q', 'retry', day), E.REVIEW_XP.retry);
  assert.equal(E.daysBetween(day, s.engage.review.q.due), 1);
});

test('a question can only be reviewed for XP when it is due, and a shown answer earns nothing', () => {
  const s = P.fresh();
  E.schedule(s, 'q', 'a.html', 'reveal', '2027-01-01');
  assert.equal(E.grade(s, 'q', 'first', '2027-01-01'), 0);
  assert.equal(E.grade(s, 'q', 'reveal', '2027-01-02'), 0);
  assert.equal(s.xp, 0);
  assert.equal(E.grade(s, 'q', 'first', '2027-01-02'), 0);
});

test('a review session is short, starts from the weakest questions, and stays the same on reload', () => {
  const s = P.fresh();
  for (let i = 0; i < 40; i++) E.schedule(s, 'q' + i, 'a.html', i < 4 ? 'reveal' : 'first', '2027-01-01');
  const a = E.session(s, '2027-01-10').map(q => q.id);
  assert.equal(a.length, E.SESSION);
  for (const id of ['q0', 'q1', 'q2', 'q3']) assert.ok(a.includes(id));
  assert.deepEqual(E.session(s, '2027-01-10').map(q => q.id), a);
});

test('progress from before reviews existed is spread over a month', () => {
  const s = P.fresh();
  Object.values(QUESTIONS).join(' ').split(' ').forEach(id => { s.solved[id.replace(/^-/, '')] = 'first'; });
  E.seed(s, QUESTIONS, '2027-01-01');
  const n = Object.keys(s.engage.review).length;
  assert.ok(n > 600);
  assert.ok(E.due(s, '2027-01-01').length < n / 15);
  assert.equal(E.due(s, '2027-01-30').length, n);
});

test('quests: three a day, the same on reload, each paid once', () => {
  const s = P.fresh(), day = '2027-01-01';
  const q = E.quests(s, day);
  assert.equal(q.length, 3);
  assert.deepEqual(E.quests(s, day), q);
  const all = ['answer', 'first', 'review', 'trace', 'lesson', 'challenge'];
  let done = 0;
  for (let i = 0; i < 20; i++) done += E.progress(s, all, day).length;
  assert.equal(done, 3);
  assert.equal(s.xp, 15);
  assert.ok(!run(day, 60).some(d => E.quests(P.fresh(), d).some(x => x.id === 'review5')), 'no review quest with nothing to review');
});

test('levels start quickly and never go backward', () => {
  assert.equal(E.level(0).n, 1);
  assert.equal(E.level(50).n, 2);
  let last = 0;
  for (let xp = 0; xp < 20000; xp += 7) { const l = E.level(xp); assert.ok(l.n >= last && l.pct >= 0 && l.pct <= 100); last = l.n; }
});

test('one fact card a day, never a repeat', () => {
  const s = P.fresh(), got = new Set();
  run('2027-01-01', CARDS.length).forEach(d => { got.add(E.drawCard(s, CARDS, d).id); assert.equal(E.drawCard(s, CARDS, d), null); });
  assert.equal(got.size, CARDS.length);
  assert.equal(E.drawCard(s, CARDS, '2030-01-01'), null);
});

test('daily trace: three tries, spacing ignored, less XP for later tries', () => {
  const s = P.fresh(), day = '2027-01-01', puzzle = { answer: "('c', 2)" };
  assert.deepEqual(E.tryTrace(s, puzzle, '3', day), { ok: false, left: 2, xp: 0 });
  assert.equal(P.streak(s, day), 0);
  assert.deepEqual(E.tryTrace(s, puzzle, '("C",2)', day), { ok: true, left: 0, xp: 7 });
  assert.equal(E.tryTrace(s, puzzle, '3', day).xp, 0);
  assert.equal(E.shareText(s, day), `Lifelong Learning trace #${E.traceNumber(day)}: 🟥🟩`);
  const t = P.fresh();
  for (let i = 0; i < 3; i++) E.tryTrace(t, puzzle, 'no', day);
  assert.equal(P.streak(t, day), 1, 'an honest attempt still counts as a learning day');
});

test('every trace prints what it says', t => {
  const py = ['python3', 'python'].find(p => /^Python 3/.test(spawnSync(p, ['--version'], { encoding: 'utf8' }).stdout || ''));
  if (!py) return t.skip('Python 3 is not installed');
  for (const x of TRACES) {
    const r = spawnSync(py, ['-c', x.code], { encoding: 'utf8', env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
    assert.equal(r.stdout.trim(), x.answer, x.code);
  }
});

test('traces and cards link to lessons that exist', () => {
  TRACES.forEach(t => assert.ok(fs.existsSync(lesson(t.see[0])), t.see[0]));
  CARDS.forEach(c => assert.ok(fs.existsSync(lesson(c.page)), c.page));
  assert.equal(new Set(CARDS.map(c => c.id)).size, CARDS.length);
  assert.equal(new Set(TRACES.map(t => t.code)).size, TRACES.length);
});

test('the question index matches the lessons it lists', () => {
  for (const [file, ids] of Object.entries(QUESTIONS)) {
    const html = fs.readFileSync(lesson(file), 'utf8');
    for (const id of ids.split(' ')) assert.ok(html.includes(`data-id="${id.replace(/^-/, '')}"`), `${file}: ${id} (run node tools/index-questions.js)`);
  }
});

test('weeks run Monday to Sunday', () => {
  const s = P.fresh();
  P.award(s, 10, '2027-01-03');  // a Sunday
  P.award(s, 20, '2027-01-04');
  P.award(s, 5, '2027-01-10');
  assert.equal(E.weekXp(s, '2027-01-06'), 25);
  assert.equal(E.bestWeek(s, '2027-01-06'), 10);
});

test('the reminder is a daily calendar event at local time', () => {
  const ics = E.reminder('07:30', '2027-01-01', 'After coffee, before work');
  assert.match(ics, /DTSTART:20270101T073000\r\n/);
  assert.match(ics, /RRULE:FREQ=DAILY/);
  assert.match(ics, /SUMMARY:After coffee\\, before work: one question/);
});

test('a stage check takes a question from every lesson before a second one from any', () => {
  const index = { 'a.html': 'a1 -a2 a3 a4 a5', 'b.html': 'b1 b2 b3', 'c.html': '-c1 c2' };
  for (let k = 0; k < 50; k++) {
    const set = E.checkSet(['a.html', 'b.html', 'c.html', 'none.html'], index);
    assert.equal(set.length, E.CHECK);
    assert.equal(new Set(set.map(q => q.id)).size, E.CHECK);
    assert.ok(set.some(q => q.id === 'c2'));
    assert.ok(!set.some(q => q.id[0] === '-'));
  }
  assert.deepEqual(E.checkSet([], index), []);
});

test('a check brings back what was missed, and pays once a day for each stage', () => {
  const s = P.fresh();
  E.checkMiss(s, 'a1', 'a.html', '2027-01-01');
  assert.deepEqual(s.engage.review.a1, { box: 0, due: '2027-01-02', file: 'a.html' });
  assert.ok(E.checkDone(s, 'business-3', '2027-01-01') > 0);
  assert.equal(E.checkDone(s, 'business-3', '2027-01-01'), 0);
  assert.ok(E.checkDone(s, 'business-4', '2027-01-01') > 0);
  assert.ok(E.checkDone(s, 'business-3', '2027-01-02') > 0);
});
