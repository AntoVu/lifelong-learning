// Run with: node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../assets/progress.js');

test('solve awards XP once per problem, by attempt type', () => {
  const s = P.fresh();
  assert.equal(P.solve(s, 'a', 'first', '2026-09-21'), 10);
  assert.equal(P.solve(s, 'a', 'first', '2026-09-21'), 0); // already solved
  assert.equal(P.solve(s, 'b', 'retry', '2026-09-21'), 5);
  assert.equal(P.solve(s, 'c', 'reveal', '2026-09-21'), 0);
  assert.equal(s.xp, 15);
  assert.equal(P.dayXp(s, '2026-09-21'), 15);
});

test('completeLesson awards bonus once', () => {
  const s = P.fresh();
  assert.equal(P.completeLesson(s, 'l1', true, '2026-09-21'), P.LESSON_XP);
  assert.equal(P.completeLesson(s, 'l1', true, '2026-09-21'), 0);
  assert.equal(s.lessons.l1.perfect, true);
});

test('streak counts consecutive active days', () => {
  const s = P.fresh();
  assert.equal(P.streak(s, '2026-09-21'), 0);
  ['2026-02-27', '2026-02-28', '2026-03-01'].forEach((d, i) => P.solve(s, 'p' + i, 'first', d));
  assert.equal(P.streak(s, '2026-03-01'), 3); // crosses a month boundary
  assert.equal(P.streak(s, '2026-03-02'), 3); // today not started yet: streak still alive
  assert.equal(P.streak(s, '2026-03-03'), 0); // missed a full day
});

test('streak survives a DST change', () => {
  const s = P.fresh();
  ['2026-11-01', '2026-11-02'].forEach((d, i) => P.solve(s, 'p' + i, 'first', d));
  assert.equal(P.streak(s, '2026-11-02'), 2);
});

test('achievements unlock once and report only new ones', () => {
  const s = P.fresh();
  assert.deepEqual(P.checkAchievements(s, '2026-09-21'), []);
  s.flags.flipped = true;
  P.solve(s, 'a', 'first', '2026-09-21');
  const got = P.checkAchievements(s, '2026-09-21');
  assert.ok(got.includes('first-flip') && got.includes('first-solve'));
  assert.deepEqual(P.checkAchievements(s, '2026-09-21'), []);
});

test('dayKey uses local calendar date', () => {
  assert.equal(P.dayKey(new Date(2026, 8, 21, 23, 59)), '2026-09-21');
});

test('stage-1 achievement needs every stage 1 lesson finished', () => {
  const s = P.fresh();
  ['bits', 'gates', 'fetch', 'first-programs'].forEach(id => P.completeLesson(s, id, false, '2026-09-23'));
  assert.ok(!P.checkAchievements(s, '2026-09-23').includes('stage-1'));
  P.completeLesson(s, 'functions', false, '2026-09-23');
  assert.deepEqual(P.checkAchievements(s, '2026-09-23'), ['stage-1']);
});

test('stage-2 achievement needs every stage 2 lesson finished', () => {
  const s = P.fresh();
  ['hof', 'recursion', 'data-abstraction', 'objects'].forEach(id => P.completeLesson(s, id, false, '2026-09-26'));
  assert.ok(!P.checkAchievements(s, '2026-09-26').includes('stage-2'));
  P.completeLesson(s, 'interpreters', false, '2026-09-26');
  assert.ok(P.checkAchievements(s, '2026-09-26').includes('stage-2'));
});

test('stage-3 achievement needs every stage 3 lesson finished', () => {
  const s = P.fresh();
  ['big-o', 'linear', 'hashing', 'sorting', 'trees', 'graphs', 'shortest-paths'].forEach(id => P.completeLesson(s, id, false, '2026-10-29'));
  assert.ok(!P.checkAchievements(s, '2026-10-29').includes('stage-3'));
  P.completeLesson(s, 'dp', false, '2026-10-29');
  assert.ok(P.checkAchievements(s, '2026-10-29').includes('stage-3'));
});

test('stage-4 achievement needs every stage 4 lesson finished', () => {
  const s = P.fresh();
  ['c-pointers', 'memory', 'caches', 'assembly', 'linking'].forEach(id => P.completeLesson(s, id, false, '2026-11-14'));
  assert.ok(!P.checkAchievements(s, '2026-11-14').includes('stage-4'));
  P.completeLesson(s, 'performance', false, '2026-11-14');
  assert.ok(P.checkAchievements(s, '2026-11-14').includes('stage-4'));
});

test('stage-5 achievement needs every stage 5 lesson finished', () => {
  const s = P.fresh();
  ['processes', 'scheduling', 'virtual-memory', 'threads', 'sync'].forEach(id => P.completeLesson(s, id, false, '2026-11-24'));
  assert.ok(!P.checkAchievements(s, '2026-11-24').includes('stage-5'));
  P.completeLesson(s, 'filesystems', false, '2026-11-24');
  assert.ok(P.checkAchievements(s, '2026-11-24').includes('stage-5'));
});

test('stage-6 achievement needs every stage 6 lesson finished', () => {
  const s = P.fresh();
  ['layers', 'ip-routing', 'tcp', 'dns', 'http'].forEach(id => P.completeLesson(s, id, false, '2026-11-28'));
  assert.ok(!P.checkAchievements(s, '2026-11-28').includes('stage-6'));
  P.completeLesson(s, 'url-to-page', false, '2026-11-28');
  assert.ok(P.checkAchievements(s, '2026-11-28').includes('stage-6'));
});

test('stage-7 achievement needs every stage 7 lesson finished', () => {
  const s = P.fresh();
  ['relational', 'schema-design', 'storage', 'indexes', 'query-execution'].forEach(id => P.completeLesson(s, id, false, '2026-11-30'));
  assert.ok(!P.checkAchievements(s, '2026-11-30').includes('stage-7'));
  P.completeLesson(s, 'transactions', false, '2026-11-30');
  assert.ok(P.checkAchievements(s, '2026-11-30').includes('stage-7'));
});

test('stage-0 achievement needs every stage 0 lesson finished', () => {
  const s = P.fresh();
  ['shell', 'pipes', 'environment'].forEach(id => P.completeLesson(s, id, false, '2026-11-30'));
  assert.ok(!P.checkAchievements(s, '2026-11-30').includes('stage-0'));
  P.completeLesson(s, 'first-git', false, '2026-11-30');
  assert.ok(P.checkAchievements(s, '2026-11-30').includes('stage-0'));
});

test('stage-8 achievement needs every stage 8 lesson finished', () => {
  const s = P.fresh();
  ['scripting', 'branching', 'collaboration', 'packages', 'testing', 'debugging', 'shipping'].forEach(id => P.completeLesson(s, id, false, '2026-11-30'));
  assert.ok(!P.checkAchievements(s, '2026-11-30').includes('stage-8'));
  P.completeLesson(s, 'ai-tools', false, '2026-11-30');
  assert.ok(P.checkAchievements(s, '2026-11-30').includes('stage-8'));
});

test('stage-9 achievement needs every stage 9 lesson finished', () => {
  const s = P.fresh();
  ['complexity', 'specifications', 'dependencies', 'patterns', 'refactoring'].forEach(id => P.completeLesson(s, id, false, '2026-12-05'));
  assert.ok(!P.checkAchievements(s, '2026-12-05').includes('stage-9'));
  P.completeLesson(s, 'architecture', false, '2026-12-05');
  assert.ok(P.checkAchievements(s, '2026-12-05').includes('stage-9'));
});

test('stage-10 achievement needs every stage 10 lesson finished', () => {
  const s = P.fresh();
  ['partial-failure', 'clocks', 'replication', 'consistency', 'consensus'].forEach(id => P.completeLesson(s, id, false, '2026-12-07'));
  assert.ok(!P.checkAchievements(s, '2026-12-07').includes('stage-10'));
  P.completeLesson(s, 'scaling', false, '2026-12-07');
  assert.ok(P.checkAchievements(s, '2026-12-07').includes('stage-10'));
});

test('stage-11 achievement needs every stage 11 lesson finished', () => {
  const s = P.fresh();
  ['threat-models', 'memory-safety', 'web-attacks', 'crypto', 'authentication'].forEach(id => P.completeLesson(s, id, false, '2026-12-07'));
  assert.ok(!P.checkAchievements(s, '2026-12-07').includes('stage-11'));
  P.completeLesson(s, 'secure-ops', false, '2026-12-07');
  assert.ok(P.checkAchievements(s, '2026-12-07').includes('stage-11'));
});

test('stage-12 achievement needs every stage 12 lesson finished', () => {
  const s = P.fresh();
  ['vectors', 'matrices', 'least-squares', 'eigen', 'gradients'].forEach(id => P.completeLesson(s, id, false, '2026-12-07'));
  assert.ok(!P.checkAchievements(s, '2026-12-07').includes('stage-12'));
  P.completeLesson(s, 'probability', false, '2026-12-07');
  assert.ok(P.checkAchievements(s, '2026-12-07').includes('stage-12'));
});

test('stage-13 achievement needs every stage 13 lesson finished', () => {
  const s = P.fresh();
  ['learning', 'regression', 'overfitting', 'evaluation', 'trees-neighbors'].forEach(id => P.completeLesson(s, id, false, '2026-12-13'));
  assert.ok(!P.checkAchievements(s, '2026-12-13').includes('stage-13'));
  P.completeLesson(s, 'clustering', false, '2026-12-13');
  assert.ok(P.checkAchievements(s, '2026-12-13').includes('stage-13'));
});

test('stage-14 achievement needs every stage 14 lesson finished', () => {
  const s = P.fresh();
  ['neural-nets', 'backprop', 'training-nets', 'cnns', 'transfer'].forEach(id => P.completeLesson(s, id, false, '2026-12-14'));
  assert.ok(!P.checkAchievements(s, '2026-12-14').includes('stage-14'));
  P.completeLesson(s, 'debugging-nets', false, '2026-12-14');
  assert.ok(P.checkAchievements(s, '2026-12-14').includes('stage-14'));
});

test('stage-15 achievement needs every stage 15 lesson finished', () => {
  const s = P.fresh();
  ['tokens', 'embeddings', 'language-models', 'attention', 'transformers', 'pretraining'].forEach(id => P.completeLesson(s, id, false, '2026-12-20'));
  assert.ok(!P.checkAchievements(s, '2026-12-20').includes('stage-15'));
  P.completeLesson(s, 'post-training', false, '2026-12-20');
  assert.ok(P.checkAchievements(s, '2026-12-20').includes('stage-15'));
});

test('stage-16 achievement needs every stage 16 lesson finished', () => {
  const s = P.fresh();
  ['prompting', 'rag', 'tool-use', 'agents', 'ai-evals'].forEach(id => P.completeLesson(s, id, false, '2026-12-22'));
  assert.ok(!P.checkAchievements(s, '2026-12-22').includes('stage-16'));
  P.completeLesson(s, 'shipping-ai', false, '2026-12-22');
  assert.ok(P.checkAchievements(s, '2026-12-22').includes('stage-16'));
});

test('stage-17 achievement needs every stage 17 lesson finished', () => {
  const s = P.fresh();
  ['coding-agents', 'agent-setup', 'parallel-agents', 'ai-review'].forEach(id => P.completeLesson(s, id, false, '2026-12-24'));
  assert.ok(!P.checkAchievements(s, '2026-12-24').includes('stage-17'));
  P.completeLesson(s, 'staying-sharp', false, '2026-12-24');
  assert.ok(P.checkAchievements(s, '2026-12-24').includes('stage-17'));
});

test('the course map and the progress stages line up, stage by stage', () => {
  const fs = require('node:fs'), path = require('node:path');
  const src = fs.readFileSync(path.join(__dirname, '..', 'assets', 'curriculum.js'), 'utf8');
  const map = new Function('window', src + '; return window.CURRICULUM;')({});
  assert.deepEqual(map.map(st => (st.lessons || []).map(l => l.id)), P.STAGES);
});

const stageChallenges = n => P.STAGES[n].flatMap(l => P.CHALLENGES[l] || []);

test('stage challenge achievement needs every challenge in the stage solved without revealing', () => {
  const s = P.fresh();
  const ids = stageChallenges(0);
  assert.ok(ids.length > 0);
  ids.slice(1).forEach(id => P.solve(s, id, 'first', '2026-11-30'));
  P.solve(s, ids[0], 'reveal', '2026-11-30');
  assert.ok(!P.checkAchievements(s, '2026-11-30').includes('challenges-0'));
  s.solved[ids[0]] = 'retry';
  assert.ok(P.checkAchievements(s, '2026-11-30').includes('challenges-0'));
});

test('the all-challenges achievement needs challenges in every lesson of every stage', () => {
  const s = P.fresh();
  Object.values(P.CHALLENGES).flat().forEach(id => P.solve(s, id, 'first', '2026-11-30'));
  const complete = P.STAGES.every(st => st.length && st.every(l => P.CHALLENGES[l]));
  assert.equal(P.checkAchievements(s, '2026-11-30').includes('challenges-all'), complete);
});

test('lesson tier: not finished, finished, or mastered (finished with every challenge earned)', () => {
  const s = P.fresh();
  assert.equal(P.lessonTier(s, 'shell'), 'todo');
  P.completeLesson(s, 'shell', false, '2026-11-30');
  assert.equal(P.lessonTier(s, 'shell'), 'finished');
  const [a, b] = P.CHALLENGES.shell;
  P.solve(s, a, 'first', '2026-11-30');
  P.solve(s, b, 'reveal', '2026-11-30');
  assert.equal(P.lessonTier(s, 'shell'), 'finished');
  s.solved[b] = 'retry';
  assert.equal(P.lessonTier(s, 'shell'), 'mastered');
  P.completeLesson(s, 'bits', false, '2026-11-30'); // a lesson with no challenges yet tops out at finished
  assert.equal(P.lessonTier(s, 'bits'), 'finished');
});

test('challenge IDs in the lessons match the registry, lesson by lesson', () => {
  const fs = require('node:fs'), path = require('node:path');
  const dir = path.join(__dirname, '..', 'lessons');
  const found = {};
  for (const f of fs.readdirSync(dir)) {
    const html = fs.readFileSync(path.join(dir, f), 'utf8');
    const lesson = (html.match(/data-finish="([^"]+)"/) || [])[1];
    for (const m of html.matchAll(/class="(?:problem|mcq) challenge"[^>]*data-id="([^"]+)"/g)) (found[lesson] = found[lesson] || []).push(m[1]);
  }
  const sorted = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, [...v].sort()]).sort());
  assert.deepEqual(sorted(found), sorted(P.CHALLENGES));
});
