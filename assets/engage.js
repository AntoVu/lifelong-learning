// The habit layer: rest days, comebacks, daily review, quests, levels, fact cards, and the daily trace.
// Pure functions on the progress state, so they can be tested in Node. The screens are in assets/today.js.
// Everything it saves lives in `state.engage`; TEACHING.md ("Coming back tomorrow") explains each choice.
(function (root) {
  const P = typeof module !== 'undefined' ? require('./progress.js') : root.Progress;

  const GOALS = [
    { xp: 10, name: 'Light', about: 'a question or two' },
    { xp: 30, name: 'Steady', about: 'a few questions' },
    { xp: 60, name: 'Serious', about: 'about half a lesson' },
    { xp: 120, name: 'Intense', about: 'about a lesson' },
  ];
  const REST_MAX = 2;          // rest days you can hold
  const REST_EVERY = 5;        // active days it takes to earn one
  const COMEBACK_GAP = 14;     // a longer break than this starts a new streak
  const COMEBACK_ANSWERS = 8;  // answers in one day that bring a lost streak back
  const GAPS = [1, 3, 7, 16, 35, 90];   // days until a question comes back, by box
  const SESSION = 10;          // most questions in one review
  const REVIEW_XP = { first: 5, retry: 2, reveal: 0 };
  const CHECK = 7;             // questions in a stage check
  const CHECK_XP = 15;
  const QUEST_XP = 5;
  const TRACE_XP = [10, 7, 4]; // by number of tries
  const TRACE_START = '2026-12-28';

  const blank = () => ({
    goal: 0, rest: 1, restCount: 0, lastActive: '', rested: {}, best: 0, comeback: null,
    review: {}, seeded: false, reviewed: {}, quests: null, trace: {}, cards: {}, lost: '',
    goalDay: '', level: 0, quiet: false, sound: false, checks: {},
  });
  // Fills in anything missing, in place, so every caller holds the same object.
  const data = s => {
    const e = s.engage = s.engage || {}, b = blank();
    for (const k in b) if (!(k in e)) e[k] = b[k];
    return e;
  };

  const daysBetween = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);

  // Small seeded generator, so a day's picks stay the same however often the page is loaded.
  function seeded(text) {
    let h = 2166136261;
    for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return () => {
      h = h + 0x6D2B79F5 | 0;
      let t = Math.imul(h ^ h >>> 15, 1 | h);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function shuffled(list, rnd) {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  // Reviews remember where a question lives: 'x.html' for the software course, 'business/x.html' for the business course.
  const fileOf = pathname => {
    const [folder, file] = decodeURIComponent(pathname).split('/').slice(-2);
    return folder === 'lessons' ? file : `${folder}/${file}`;
  };
  const pageOf = file => !/^([a-z]+\/)?[\w.-]+\.html$/.test(file) ? 'index.html' : file.includes('/') ? file : `lessons/${file}`;

  // ---- Streaks, rest days, and comebacks ----

  // Call when a page opens. Covers missed days with rest days if there are enough of them, or offers a comeback.
  // Returns what happened, once: { rested: n }, { lost: n }, or null.
  function settle(s, today) {
    const e = data(s);
    const active = Object.keys(s.days).filter(d => d < today).sort();
    if (!active.length) return null;
    const last = active[active.length - 1];
    const missed = [];
    for (let d = P.shift(last, 1); d < today; d = P.shift(d, 1)) if (!(d in e.rested)) missed.push(d);
    if (!missed.length) return null;
    const had = P.streak(s, last);
    if (had >= 2 && missed.length <= e.rest) {
      e.rest -= missed.length;
      missed.forEach(d => { e.rested[d] = 1; });
      return { rested: missed.length };
    }
    if (e.lost === last) return null;       // this break was already reported
    e.lost = last;
    e.comeback = had >= 3 && missed.length <= COMEBACK_GAP ? { day: today, streak: had, missed, left: COMEBACK_ANSWERS } : null;
    return { lost: had };
  }

  // Call after anything that counts as learning today. Returns a list of { type, ... } worth telling the learner.
  function activity(s, today) {
    const e = data(s), news = [];
    if (e.lastActive !== today) {
      e.lastActive = today;
      if (e.rest >= REST_MAX) e.restCount = 0;
      else if (++e.restCount >= REST_EVERY) { e.restCount = 0; e.rest++; news.push({ type: 'rest' }); }
    }
    if (e.comeback && e.comeback.day !== today) e.comeback = null;
    if (e.comeback && --e.comeback.left <= 0) {
      e.comeback.missed.forEach(d => { e.rested[d] = 1; });
      e.comeback = null;
      news.push({ type: 'comeback', streak: P.streak(s, today) });
    }
    e.best = Math.max(e.best, P.streak(s, today));
    return news;
  }

  // ---- Spaced review ----
  // Each question sits in a box. A right answer moves it up a box (a longer gap), a miss sends it back to the first.

  const isReviewable = text => !/\b(widget|panel|terminal|tracer|diagram|above|below|practice \d|story|worked example|example graph|the table|section \d|last lesson)\b/i.test(text);

  function schedule(s, id, file, mode, today) {
    const e = data(s);
    if (e.review[id]) return;
    const box = mode === 'first' ? 1 : 0;
    e.review[id] = { box, due: P.shift(today, GAPS[box]), file };
  }

  // Questions solved before reviews existed: spread them over a month instead of making them all due at once.
  // `index` maps lesson file -> "id id -id" (see assets/questions.js; a leading "-" means it needs its lesson page).
  function seed(s, index, today) {
    const e = data(s);
    if (e.seeded) return;
    e.seeded = true;
    const rnd = seeded('seed' + today);
    for (const [file, ids] of Object.entries(index)) for (const id of ids.split(' ')) {
      if (id[0] === '-' || !s.solved[id] || e.review[id]) continue;
      const box = { first: 2, retry: 1, reveal: 0 }[s.solved[id]];
      e.review[id] = { box, due: P.shift(today, Math.floor(rnd() * 30)), file };
    }
  }

  const due = (s, day) => Object.entries(data(s).review).filter(([, r]) => r.due <= day).map(([id, r]) => ({ id, ...r }));

  // Today's session: weakest and most overdue first, then mixed so that topics alternate.
  function session(s, today) {
    const late = r => daysBetween(r.due, today) / GAPS[r.box];
    const pick = due(s, today).sort((a, b) => a.box - b.box || late(b) - late(a)).slice(0, SESSION);
    return shuffled(pick, seeded(today + pick.length));
  }

  // Record a reviewed question. Returns the XP earned.
  function grade(s, id, mode, today) {
    const e = data(s), r = e.review[id];
    if (!r || r.due > today) return 0;
    r.box = mode === 'first' ? Math.min(r.box + 1, GAPS.length - 1) : 0;
    r.due = P.shift(today, GAPS[r.box]);
    e.reviewed[today] = (e.reviewed[today] || 0) + 1;
    P.award(s, REVIEW_XP[mode], today);
    return REVIEW_XP[mode];
  }

  // ---- Stage checks: questions from a whole stage, mixed, so that choosing the method is part of the work ----

  // Picks up to CHECK questions from the lessons of a stage: one from each lesson first, then more at random.
  function checkSet(files, index, rnd = Math.random) {
    const pools = files.map(file => shuffled((index[file] || '').split(' ').filter(id => id && id[0] !== '-').map(id => ({ id, file })), rnd));
    const picked = [];
    for (let round = 0; picked.length < CHECK && pools.some(p => p.length); round++)
      for (const pool of shuffled(pools, rnd)) if (pool.length && picked.length < CHECK) picked.push(pool.pop());
    return shuffled(picked, rnd);
  }

  // A missed question joins the reviews and is due tomorrow. A right answer changes nothing, so a check can't be used to skip reviews.
  function checkMiss(s, id, file, today) {
    data(s).review[id] = { box: 0, due: P.shift(today, GAPS[0]), file };
  }

  // A finished check earns XP once a day for each stage. Returns the XP earned.
  function checkDone(s, key, today) {
    const e = data(s);
    if (e.checks[key] === today) return 0;
    e.checks[key] = today;
    P.award(s, CHECK_XP, today);
    return CHECK_XP;
  }

  // ---- Quests: three small aims a day, one easy, one medium, one that stretches ----

  const QUESTS = {
    answer3: { text: 'Answer 3 questions', on: ['answer', 'review'], n: 3 },
    first2: { text: 'Get 2 right on the first try', on: ['first'], n: 2 },
    trace: { text: "Try today's trace", on: ['trace'], n: 1 },
    review5: { text: 'Review 5 earlier questions', on: ['review'], n: 5 },
    first5: { text: 'Get 5 right on the first try', on: ['first'], n: 5 },
    answer8: { text: 'Answer 8 questions', on: ['answer', 'review'], n: 8 },
    lesson: { text: 'Finish a lesson', on: ['lesson'], n: 1 },
    challenge: { text: 'Solve a challenge question', on: ['challenge'], n: 1 },
    first8: { text: 'Get 8 right on the first try', on: ['first'], n: 8 },
  };
  const TIERS = [['answer3', 'first2', 'trace'], ['review5', 'first5', 'answer8'], ['lesson', 'challenge', 'first8']];

  function quests(s, today) {
    const e = data(s);
    if (!e.quests || e.quests.day !== today) {
      const rnd = seeded('quests' + today), enough = due(s, today).length >= 5;
      const ids = TIERS.map(tier => {
        const open = tier.filter(id => id !== 'review5' || enough);
        return open[Math.floor(rnd() * open.length)];
      });
      e.quests = { day: today, ids, n: {} };
    }
    return e.quests.ids.map(id => ({ id, ...QUESTS[id], done: Math.min(e.quests.n[id] || 0, QUESTS[id].n) }));
  }

  // Count something that happened ('answer', 'first', 'review', 'lesson', ...). Returns the quests it completed.
  function progress(s, events, today) {
    const list = quests(s, today), n = s.engage.quests.n, finished = [];
    for (const q of list) {
      if (q.done >= q.n) continue;
      n[q.id] = (n[q.id] || 0) + events.filter(ev => q.on.includes(ev)).length;
      if (n[q.id] >= q.n) { P.award(s, QUEST_XP, today); finished.push(q); }
    }
    return finished;
  }

  // ---- Levels ----
  // Level n starts at 25·n·(n−1) XP: 0, 50, 150, 300, 500, ... The first ones come quickly.
  const levelStart = n => 25 * n * (n - 1);
  function level(xp) {
    let n = 1;
    while (levelStart(n + 1) <= xp) n++;
    const from = levelStart(n), to = levelStart(n + 1);
    return { n, from, to, pct: Math.round((xp - from) / (to - from) * 100) };
  }

  // ---- Fact cards: reaching the daily goal turns over one card the learner doesn't have yet ----
  function drawCard(s, cards, today, rnd = Math.random) {
    const e = data(s);
    if (Object.values(e.cards).includes(today)) return null;
    const left = cards.filter(c => !e.cards[c.id]);
    if (!left.length) return null;
    const card = left[Math.floor(rnd() * left.length)];
    e.cards[card.id] = today;
    return card;
  }

  // ---- The daily trace: one short program a day, the same one for everybody ----
  const traceNumber = today => Math.max(1, daysBetween(TRACE_START, today) + 1);
  const traceOf = (list, today) => list[(traceNumber(today) - 1) % list.length];
  const norm = t => t.toLowerCase().replace(/["'\s,]/g, '');

  // Record a try. Returns { ok, left, xp }.
  function tryTrace(s, puzzle, guess, today) {
    const e = data(s), t = e.trace[today] = e.trace[today] || { tries: 0, ok: false };
    if (t.ok || t.tries >= 3) return { ok: t.ok, left: 0, xp: 0 };
    t.tries++;
    t.ok = norm(guess) === norm(puzzle.answer);
    const xp = t.ok ? TRACE_XP[t.tries - 1] : 0;
    if (t.ok || t.tries === 3) P.award(s, xp, today);
    return { ok: t.ok, left: t.ok ? 0 : 3 - t.tries, xp };
  }
  function shareText(s, today) {
    const t = data(s).trace[today], n = P.streak(s, today);
    return `Lifelong Learning trace #${traceNumber(today)}: ${'🟥'.repeat(t.tries - (t.ok ? 1 : 0))}${t.ok ? '🟩' : ''}${n > 1 ? ` 🔥${n}` : ''}`;
  }

  // ---- Looking back ----

  // XP in the week (Monday to Sunday) that contains `day`.
  function weekXp(s, day) {
    const back = (new Date(day + 'T00:00:00Z').getUTCDay() + 6) % 7;
    let sum = 0;
    for (let i = 0, d = P.shift(day, -back); i < 7; i++, d = P.shift(d, 1)) sum += P.dayXp(s, d);
    return sum;
  }
  function bestWeek(s, today) {
    const first = Object.keys(s.days).sort()[0];
    let best = 0;
    if (first) for (let d = P.shift(today, -7); d >= P.shift(first, -6); d = P.shift(d, -7)) best = Math.max(best, weekXp(s, d));
    return best;
  }

  // A daily calendar reminder, at local time, as an .ics file.
  function reminder(time, today, cue) {
    const [h, m] = time.split(':'), at = `${today.replace(/-/g, '')}T${h}${m}00`;
    const text = t => t.replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, ' ');
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Lifelong Learning//EN', 'BEGIN:VEVENT', 'UID:daily@lifelong-learning.local',
      `DTSTAMP:${at}Z`, `DTSTART:${at}`, 'DURATION:PT10M', 'RRULE:FREQ=DAILY', `SUMMARY:${text(cue ? `${cue}: one question` : 'Lifelong Learning: one question')}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:One question keeps your streak', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
  }

  // Milestones join the achievement shelf.
  const milestone = (n, name) => ({ id: `streak-${n}`, name, desc: `Keep a ${n}-day streak.`, test: (s, d) => P.streak(s, d) >= n });
  const extra = [
    milestone(14, 'Two weeks'), milestone(30, 'A month of days'), milestone(100, 'One hundred days'), milestone(365, 'A year of learning'),
    { id: 'comeback', name: 'Comeback', desc: 'Win back a lost streak.', test: s => s.flags.comeback },
    { id: 'review-1', name: 'Remembered', desc: 'Review 10 earlier questions.', test: s => Object.values(s.engage?.reviewed || {}).reduce((a, b) => a + b, 0) >= 10 },
    { id: 'review-long', name: 'In for good', desc: `Get a question right after a gap of ${GAPS[4]} days.`, test: s => Object.values(s.engage?.review || {}).some(r => r.box === GAPS.length - 1) },
    { id: 'trace-first', name: 'Traced it', desc: 'Solve a daily trace on the first try.', test: s => Object.values(s.engage?.trace || {}).some(t => t.ok && t.tries === 1) },
    { id: 'cards-10', name: 'Collector', desc: 'Collect 10 fact cards.', test: s => Object.keys(s.engage?.cards || {}).length >= 10 },
  ];
  extra.forEach(a => { if (!P.ACHIEVEMENTS.some(x => x.id === a.id)) P.ACHIEVEMENTS.push(a); });

  const api = { GOALS, REST_MAX, REST_EVERY, COMEBACK_ANSWERS, GAPS, SESSION, REVIEW_XP, QUESTS, TIERS, data, fileOf, pageOf, daysBetween, settle, activity, isReviewable,
    schedule, seed, due, session, grade, checkSet, checkMiss, checkDone, CHECK, quests, progress, level, levelStart, drawCard, traceNumber, traceOf, tryTrace, shareText, weekXp, bestWeek, reminder };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Engage = api;
})(this);
