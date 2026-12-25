// Progress state: XP, daily activity, streaks, achievements. Saved in localStorage.
// Pure functions take the state object so they can be tested in Node.
(function (root) {
  const KEY = 'lifelong.v1';
  const XP = { first: 10, retry: 5, reveal: 0 };
  const LESSON_XP = 50;
  const DAILY_GOAL = 30;

  const STAGE_0 = ['shell', 'pipes', 'environment', 'first-git'];
  const STAGE_1 = ['bits', 'gates', 'fetch', 'first-programs', 'functions'];
  const STAGE_2 = ['hof', 'recursion', 'data-abstraction', 'objects', 'interpreters'];
  const STAGE_3 = ['big-o', 'linear', 'hashing', 'sorting', 'trees', 'graphs', 'shortest-paths', 'dp'];
  const STAGE_4 = ['c-pointers', 'memory', 'caches', 'assembly', 'linking', 'performance'];
  const STAGE_5 = ['processes', 'scheduling', 'virtual-memory', 'threads', 'sync', 'filesystems'];
  const STAGE_6 = ['layers', 'ip-routing', 'tcp', 'dns', 'http', 'url-to-page'];
  const STAGE_7 = ['relational', 'schema-design', 'storage', 'indexes', 'query-execution', 'transactions'];
  const STAGE_8 = ['scripting', 'branching', 'collaboration', 'packages', 'testing', 'debugging', 'shipping', 'ai-tools'];
  const STAGE_9 = ['complexity', 'specifications', 'dependencies', 'patterns', 'refactoring', 'architecture'];
  const STAGE_10 = ['partial-failure', 'clocks', 'replication', 'consistency', 'consensus', 'scaling'];
  const STAGE_11 = ['threat-models', 'memory-safety', 'web-attacks', 'crypto', 'authentication', 'secure-ops'];
  const STAGE_12 = ['vectors', 'matrices', 'least-squares', 'eigen', 'gradients', 'probability'];
  const STAGE_13 = ['learning', 'regression', 'overfitting', 'evaluation', 'trees-neighbors', 'clustering'];
  const STAGE_14 = ['neural-nets', 'backprop', 'training-nets', 'cnns', 'transfer', 'debugging-nets'];
  const STAGE_15 = ['tokens', 'embeddings', 'language-models', 'attention', 'transformers', 'pretraining', 'post-training'];
  const STAGE_16 = ['prompting', 'rag', 'tool-use', 'agents', 'ai-evals', 'shipping-ai'];
  const STAGE_17 = ['coding-agents', 'agent-setup', 'parallel-agents', 'ai-review', 'staying-sharp'];
  // Lesson IDs by stage number; stage 18 is not planned in detail yet.
  const STAGES = [STAGE_0, STAGE_1, STAGE_2, STAGE_3, STAGE_4, STAGE_5, STAGE_6, STAGE_7, STAGE_8, STAGE_9, STAGE_10, STAGE_11, STAGE_12, STAGE_13, STAGE_14, STAGE_15, STAGE_16, STAGE_17, []];

  // Challenge question IDs by lesson ID. Add a lesson's list when it gets challenges (a test checks these match the lessons).
  const CHALLENGES = {
    shell: ['sh-c1', 'sh-c2'], pipes: ['pipe-c1', 'pipe-c2'], environment: ['env-c1', 'env-c2'], 'first-git': ['git0-c1', 'git0-c2'],
    complexity: ['cx-c1', 'cx-c2'], specifications: ['sp-c1', 'sp-c2'], dependencies: ['dep-c1', 'dep-c2'],
    patterns: ['pat-c1', 'pat-c2'], refactoring: ['ref-c1', 'ref-c2'],
    architecture: ['arc-c1', 'arc-c2'],
    'partial-failure': ['pf-c1', 'pf-c2'], clocks: ['clk-c1', 'clk-c2'],
    replication: ['repl-c1', 'repl-c2'], consistency: ['cons-c1', 'cons-c2'],
    consensus: ['raft-c1', 'raft-c2'], scaling: ['scl-c1', 'scl-c2'],
    'threat-models': ['tm-c1', 'tm-c2'], 'memory-safety': ['ms-c1', 'ms-c2'],
    'web-attacks': ['web-c1', 'web-c2'], crypto: ['cry-c1', 'cry-c2'],
    authentication: ['auth-c1', 'auth-c2'], 'secure-ops': ['ops-c1', 'ops-c2'],
    vectors: ['vec-c1', 'vec-c2'], matrices: ['mat-c1', 'mat-c2'],
    'least-squares': ['lsq-c1', 'lsq-c2'], eigen: ['eig-c1', 'eig-c2'],
    gradients: ['grad-c1', 'grad-c2'], probability: ['prob-c1', 'prob-c2'],
    learning: ['ml-c1', 'ml-c2'],
    regression: ['reg-c1', 'reg-c2'],
    overfitting: ['ovf-c1', 'ovf-c2'],
    evaluation: ['ev-c1', 'ev-c2'],
    'trees-neighbors': ['tn-c1', 'tn-c2'],
    clustering: ['cl-c1', 'cl-c2'],
    'neural-nets': ['nn-c1', 'nn-c2'],
    backprop: ['bp-c1', 'bp-c2'],
    'training-nets': ['tr-c1', 'tr-c2'],
    cnns: ['cn-c1', 'cn-c2'],
    transfer: ['tf-c1', 'tf-c2'],
    'debugging-nets': ['db-c1', 'db-c2'],
    tokens: ['tk-c1', 'tk-c2'],
    embeddings: ['em-c1', 'em-c2'],
    'language-models': ['lm-c1', 'lm-c2'],
    attention: ['at-c1', 'at-c2'],
    transformers: ['xf-c1', 'xf-c2'],
    pretraining: ['pt-c1', 'pt-c2'],
    'post-training': ['po-c1', 'po-c2'],
    prompting: ['pm-c1', 'pm-c2'],
    rag: ['rag-c1', 'rag-c2'],
    'tool-use': ['tl-c1', 'tl-c2'],
    agents: ['ag-c1', 'ag-c2'],
    'ai-evals': ['evl-c1', 'evl-c2'],
    'shipping-ai': ['sa-c1', 'sa-c2'],
    'coding-agents': ['ca-c1', 'ca-c2'],
    'agent-setup': ['as-c1', 'as-c2'],
    'parallel-agents': ['pa-c1', 'pa-c2'],
    'ai-review': ['rv-c1', 'rv-c2'],
    'staying-sharp': ['ss-c1', 'ss-c2'],
  };
  // Solved by the learner, not by showing the answer.
  const earned = (s, id) => s.solved[id] === 'first' || s.solved[id] === 'retry';
  const lessonChallengesDone = (s, l) => !!CHALLENGES[l] && CHALLENGES[l].every(id => earned(s, id));
  const stageReady = st => st.length > 0 && st.every(l => CHALLENGES[l]);
  // Course-map border: 'todo', 'finished', or 'mastered' (finished with every challenge earned).
  const lessonTier = (s, l) => !s.lessons[l] ? 'todo' : lessonChallengesDone(s, l) ? 'mastered' : 'finished';
  // A stage gets its challenge achievement once every lesson in it has challenges.
  const challengeAwards = STAGES.map((st, n) => stageReady(st) && {
    id: `challenges-${n}`, name: `Stage ${n} challenger`,
    desc: `Solve every challenge in stage ${n} without showing the answer.`,
    test: s => st.every(l => lessonChallengesDone(s, l)),
  }).filter(Boolean);

  const ACHIEVEMENTS = [
    { id: 'first-flip', name: 'Flipped a bit', desc: 'Toggle your first switch.', test: s => s.flags.flipped },
    { id: 'first-solve', name: 'First answer', desc: 'Solve a practice problem.', test: s => Object.keys(s.solved).length > 0 },
    { id: 'goal', name: 'Daily goal', desc: `Earn ${DAILY_GOAL} XP in one day.`, test: (s, d) => dayXp(s, d) >= DAILY_GOAL },
    { id: 'lesson-1', name: 'First lesson done', desc: 'Finish a lesson.', test: s => Object.keys(s.lessons).length > 0 },
    { id: 'perfect', name: 'Clean sheet', desc: 'Finish a lesson with every problem right on the first try.', test: s => Object.values(s.lessons).some(l => l.perfect) },
    { id: 'curious', name: 'Went to the source', desc: 'Open a reference link.', test: s => s.flags.openedReference },
    { id: 'stage-0', name: 'Getting set up', desc: 'Finish every lesson in stage 0.', test: s => STAGE_0.every(id => s.lessons[id]) },
    { id: 'stage-1', name: 'How computers work', desc: 'Finish every lesson in stage 1.', test: s => STAGE_1.every(id => s.lessons[id]) },
    { id: 'stage-2', name: 'Programming with abstraction', desc: 'Finish every lesson in stage 2.', test: s => STAGE_2.every(id => s.lessons[id]) },
    { id: 'stage-3', name: 'Data structures and algorithms', desc: 'Finish every lesson in stage 3.', test: s => STAGE_3.every(id => s.lessons[id]) },
    { id: 'stage-4', name: 'Computer systems', desc: 'Finish every lesson in stage 4.', test: s => STAGE_4.every(id => s.lessons[id]) },
    { id: 'stage-5', name: 'Operating systems and concurrency', desc: 'Finish every lesson in stage 5.', test: s => STAGE_5.every(id => s.lessons[id]) },
    { id: 'stage-6', name: 'Networks and the web', desc: 'Finish every lesson in stage 6.', test: s => STAGE_6.every(id => s.lessons[id]) },
    { id: 'stage-7', name: 'Databases', desc: 'Finish every lesson in stage 7.', test: s => STAGE_7.every(id => s.lessons[id]) },
    { id: 'stage-8', name: "The engineer's toolkit", desc: 'Finish every lesson in stage 8.', test: s => STAGE_8.every(id => s.lessons[id]) },
    { id: 'stage-9', name: 'Software design and architecture', desc: 'Finish every lesson in stage 9.', test: s => STAGE_9.every(id => s.lessons[id]) },
    { id: 'stage-10', name: 'Distributed systems and the cloud', desc: 'Finish every lesson in stage 10.', test: s => STAGE_10.every(id => s.lessons[id]) },
    { id: 'stage-11', name: 'Security', desc: 'Finish every lesson in stage 11.', test: s => STAGE_11.every(id => s.lessons[id]) },
    { id: 'stage-12', name: 'Math for machine learning', desc: 'Finish every lesson in stage 12.', test: s => STAGE_12.every(id => s.lessons[id]) },
    { id: 'stage-13', name: 'Machine learning', desc: 'Finish every lesson in stage 13.', test: s => STAGE_13.every(id => s.lessons[id]) },
    { id: 'stage-14', name: 'Deep learning', desc: 'Finish every lesson in stage 14.', test: s => STAGE_14.every(id => s.lessons[id]) },
    { id: 'stage-15', name: 'Language models', desc: 'Finish every lesson in stage 15.', test: s => STAGE_15.every(id => s.lessons[id]) },
    { id: 'stage-16', name: 'Building with AI', desc: 'Finish every lesson in stage 16.', test: s => STAGE_16.every(id => s.lessons[id]) },
    { id: 'stage-17', name: 'Working with AI', desc: 'Finish every lesson in stage 17.', test: s => STAGE_17.every(id => s.lessons[id]) },
    ...challengeAwards,
    { id: 'challenges-all', name: 'Up for any challenge', desc: 'Solve every challenge in every stage without showing the answer.',
      test: s => STAGES.every(st => stageReady(st) && st.every(l => lessonChallengesDone(s, l))) },
    { id: 'streak-3', name: 'Three in a row', desc: 'Keep a 3-day streak.', test: (s, d) => streak(s, d) >= 3 },
    { id: 'streak-7', name: 'A full week', desc: 'Keep a 7-day streak.', test: (s, d) => streak(s, d) >= 7 },
    { id: 'xp-500', name: 'Five hundred', desc: 'Earn 500 XP in total.', test: s => s.xp >= 500 },
  ];

  const fresh = () => ({ xp: 0, days: {}, solved: {}, lessons: {}, achievements: {}, flags: {} });

  const pad = n => String(n).padStart(2, '0');
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

  // Shift a YYYY-MM-DD key by whole days (UTC math, so DST never skips a day).
  function shift(key, delta) {
    const d = new Date(key + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + delta);
    return d.toISOString().slice(0, 10);
  }

  function award(s, xp, day) {
    s.xp += xp;
    s.days[day] = (s.days[day] || 0) + xp;
  }

  const dayXp = (s, day) => s.days[day] || 0;

  // Returns XP gained; 0 if already solved. Revealing still marks it solved (and counts as activity).
  function solve(s, id, mode, day) {
    if (s.solved[id]) return 0;
    s.solved[id] = mode;
    award(s, XP[mode], day);
    return XP[mode];
  }

  function completeLesson(s, id, perfect, day) {
    if (s.lessons[id]) return 0;
    s.lessons[id] = { done: day, perfect };
    award(s, LESSON_XP, day);
    return LESSON_XP;
  }

  // Consecutive active days ending today, or yesterday if today has no activity yet.
  // Rest days (assets/engage.js) keep the chain going but don't add to the count.
  function streak(s, today) {
    const rested = s.engage?.rested || {};
    let d = today in s.days ? today : shift(today, -1);
    let n = 0;
    while (d in s.days || d in rested) { if (d in s.days) n++; d = shift(d, -1); }
    return n;
  }

  // The XP goal the learner picked, or the default.
  const goal = s => s.engage?.goal || DAILY_GOAL;

  function checkAchievements(s, today) {
    const fresh = ACHIEVEMENTS.filter(a => !s.achievements[a.id] && a.test(s, today));
    fresh.forEach(a => { s.achievements[a.id] = today; });
    return fresh.map(a => a.id);
  }

  function load() {
    try { return Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY))); }
    catch { return fresh(); }
  }
  const save = s => localStorage.setItem(KEY, JSON.stringify(s));

  const api = { KEY, XP, STAGES, CHALLENGES, lessonTier, stageReady, LESSON_XP, DAILY_GOAL, ACHIEVEMENTS, fresh, dayKey, shift, award, goal, dayXp, solve, completeLesson, streak, checkAchievements, load, save };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Progress = api;
})(this);
