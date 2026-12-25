// The screens for the habit layer (assets/engage.js): the Today panel on the course map, the menu, what happens after
// an answer, and what comes after a finished lesson. Loaded on every page by assets/ui.js.
(function () {
  const P = window.Progress, E = window.Engage, { state, toast } = UI;
  const today = () => P.dayKey();
  const save = () => P.save(state);
  const e = () => E.data(state);
  const base = document.currentScript.src.replace(/assets\/today\.js.*$/, '');
  const inCourse = c => c.stages.flatMap(st => st.lessons || []);
  const courses = window.COURSES || [], lessons = courses.flatMap(inCourse);
  // The course the learner is looking at: the open lesson's, or the tab chosen on the map.
  const courseOf = id => courses.find(c => inCourse(c).some(l => l.id === id)) || courses[0];
  const titleOf = file => lessons.find(l => l.href === E.pageOf(file))?.title;
  const make = (tag, cls, html = '') => { const el = document.createElement(tag); if (cls) el.className = cls; el.innerHTML = html; return el; };
  const s = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  const quiet = () => e().quiet;

  // ---- Ranks and celebrations ----
  const RANKS = ['Newcomer', 'Apprentice', 'Tinkerer', 'Builder', 'Debugger', 'Toolsmith', 'Engineer', 'Architect', 'Wizard', 'Legend'];
  const rank = n => { const r = window.Theme?.current().ranks || RANKS; return r[Math.min(r.length - 1, Math.floor((n - 1) / 2))]; };

  // Two or three soft notes, only if the learner turned sounds on.
  let audio;
  function chime(notes) {
    if (!e().sound || quiet()) return;
    audio = audio || new AudioContext();
    notes.forEach((hz, i) => {
      const osc = audio.createOscillator(), gain = audio.createGain(), at = audio.currentTime + i * .09;
      osc.type = window.Theme?.current().wave || 'triangle';
      osc.frequency.value = hz;
      gain.gain.setValueAtTime(.08, at);
      gain.gain.exponentialRampToValueAtTime(.001, at + .16);
      osc.connect(gain).connect(audio.destination);
      osc.start(at); osc.stop(at + .17);
    });
  }

  // A short burst when the day's goal is reached. Never during a question, and never with reduced motion.
  function burst() {
    if (quiet() || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const marks = window.Theme?.current().confetti || ['■', '●', '▲', '+'];
    const box = make('div', 'burst');
    box.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 28; i++) {
      const bit = make('span', '', marks[i % marks.length]);
      bit.style.cssText = `left:${Math.random() * 100}%;--x:${Math.random() * 120 - 60}px;--r:${Math.random() * 540 - 270}deg;animation-delay:${Math.random() * .35}s`;
      box.append(bit);
    }
    document.body.append(box);
    setTimeout(() => box.remove(), 2400);
  }

  // A note in the corner that stays until it's closed. In a review or a trace it goes below the question instead,
  // so it can't cover the button for the next one.
  function note(html) {
    document.querySelector('.day-note')?.remove();
    const n = make('aside', 'day-note', `${html}<button type="button" class="linkish close">Close</button>`);
    n.setAttribute('role', 'status');
    n.querySelector('.close').onclick = () => n.remove();
    const session = document.querySelector('.session');
    if (session) { n.classList.add('below'); session.after(n); } else document.body.append(n);
  }

  const cardHtml = c => `<div class="fact"><b>${c.name}</b><p>${c.fact}</p><a href="${base}${E.pageOf(c.page)}">${titleOf(c.page) || 'The lesson'}</a></div>`;

  function goalReached() {
    const card = quiet() ? null : E.drawCard(state, window.CARDS || [], today());
    const tomorrow = E.due(state, P.shift(today(), 1)).length;
    save();
    chime([523, 659, 784, 1047]);
    burst();
    note(`<h3>That's your goal for today</h3>
      <p>Stopping here is a good choice. A night's sleep and a short return tomorrow do more for memory than one long evening${tomorrow ? `, and ${s(Math.min(tomorrow, E.SESSION), 'question')} will be ready to review` : ''}.</p>
      ${card ? `<p class="label">New fact card</p>${cardHtml(card)}` : ''}`);
  }

  // ---- After anything that counts as learning ----
  function learned(events) {
    const day = today();
    for (const news of E.activity(state, day)) {
      if (news.type === 'comeback') { state.flags.comeback = true; chime([392, 523, 659]); if (!quiet()) toast(`Your streak is back: ${s(news.streak, 'day')}`, 'badge'); }
      if (news.type === 'rest' && !quiet()) toast(`Rest day earned<small>If you miss a day, it keeps your streak alive.</small>`);
    }
    for (const q of E.progress(state, events, day)) if (!quiet()) toast(`Quest done: ${q.text}<small>+5 XP</small>`);
  }

  document.addEventListener('answered', ({ detail: { id, mode, box } }) => {
    const file = E.fileOf(location.pathname);
    const listed = ` ${window.QUESTIONS?.[file] || ''} `;
    const usable = listed.includes(` ${id} `) || !listed.includes(` -${id} `) && E.isReviewable(box.querySelector('.q').textContent);
    if (usable) E.schedule(state, id, file, mode, today());
    const right = mode !== 'reveal';
    if (right) chime([659, 880]);
    learned([right && 'answer', mode === 'first' && 'first', right && box.classList.contains('challenge') && 'challenge'].filter(Boolean));
  });
  document.addEventListener('finished', () => { chime([523, 659, 784]); learned(['lesson']); });

  function onProgress() {
    const day = today(), d = e(), lv = E.level(state.xp).n;
    if (d.level && lv > d.level && !quiet()) toast(`Level ${lv}<small>${rank(lv)}</small>`, 'badge');
    if (d.level !== lv) { d.level = lv; save(); }
    if (P.dayXp(state, day) >= P.goal(state) && d.goalDay !== day) { d.goalDay = day; goalReached(); }
    drawToday();
    drawFinish();
  }

  // ---- The Today panel on the course map ----
  const squares = t => '🟥'.repeat(t.tries - (t.ok ? 1 : 0)) + (t.ok ? '🟩' : '');

  function calendar(weeks = 18) {
    const day = today(), goal = P.goal(state), rested = e().rested;
    const back = (new Date(day + 'T00:00:00Z').getUTCDay() + 6) % 7;
    let cells = '', active = 0;
    for (let d = P.shift(day, -back - (weeks - 1) * 7); d <= day; d = P.shift(d, 1)) {
      const on = d in state.days, xp = P.dayXp(state, d);
      if (on) active++;
      const depth = !on ? 0 : xp >= goal * 2 ? 4 : xp >= goal ? 3 : xp >= goal / 2 ? 2 : 1;
      cells += `<i class="${on ? `d${depth}` : d in rested ? 'rest' : ''}${d === day ? ' now' : ''}" title="${d}: ${on ? `${xp} XP` : d in rested ? 'rest day' : 'nothing yet'}"></i>`;
    }
    return `<div class="cal" role="img" aria-label="Learning days in the last ${weeks} weeks: ${active}">${cells}</div>`;
  }

  function drawToday() {
    const box = document.getElementById('today');
    if (!box) return;
    if (!Object.keys(state.solved).length && !Object.keys(state.days).length) { box.innerHTML = ''; return; }
    const day = today(), d = e(), goal = P.goal(state), xp = P.dayXp(state, day), streak = P.streak(state, day);
    const lv = E.level(state.xp), ready = E.due(state, day).length, soon = E.due(state, P.shift(day, 1)).length - ready;
    const trace = d.trace[day], traceDone = trace && (trace.ok || trace.tries >= 3);
    const week = E.weekXp(state, day), best = E.bestWeek(state, day);
    const pct = Math.min(100, Math.round(xp / goal * 100));

    const banner = d.comeback && !quiet() ? `<div class="banner"><b>Pick up your ${d.comeback.streak}-day streak where you left it</b>
        <p>Life happens. ${s(d.comeback.left, 'more answer')} today, new or in review, and it carries on.</p></div>`
      : !d.goal && !quiet() ? `<div class="banner"><b>How much do you want to do each day?</b>
        <p>Pick something you could keep up on a busy day. Any answer at all keeps your streak; this is the goal on top.</p>
        <div class="seg">${E.GOALS.map(g => `<button type="button" data-goal="${g.xp}">${g.name}: ${g.xp} XP<small>${g.about}</small></button>`).join('')}</div></div>` : '';

    box.innerHTML = `<h2>Today</h2>${banner}
      <div class="today-grid">
        <div class="tile game"><h3>${xp >= goal ? 'Goal reached' : 'Daily goal'}</h3>
          <div class="goal-row"><span class="ring big" style="--p:${pct}"></span><span><b>${xp}</b> of ${goal} XP</span></div>
          <ul class="quests">${E.quests(state, day).map(q => `<li class="${q.done >= q.n ? 'ok' : ''}"><span>${q.text}</span><span class="n">${q.done >= q.n ? 'Done' : `${q.done}/${q.n}`}</span></li>`).join('')}</ul></div>
        <div class="tile"><h3>Review</h3>
          <p>${ready ? `<b>${s(Math.min(ready, E.SESSION), 'question')}</b> from earlier lessons, right when you'd start to forget them.`
            : soon ? `All caught up. <b>${s(Math.min(soon, E.SESSION), 'question')}</b> will be ready tomorrow.`
            : Object.keys(d.review).length ? 'All caught up. Your questions come back over the next days and weeks.' : 'Questions you answer in lessons come back here, just before you\'d forget them.'}</p>
          ${ready ? `<a class="btn" href="review.html">Start review</a>` : ''}</div>
        <div class="tile"><h3>Daily trace <span class="n">#${E.traceNumber(day)}</span></h3>
          <p>${traceDone ? `${squares(trace)} ${trace.ok ? 'Solved.' : 'A tricky one.'} A new program arrives tomorrow.` : 'One short program. What does it print? You get three tries.'}</p>
          <a class="btn${traceDone ? ' quiet' : ''}" href="trace.html">${traceDone ? 'See it again' : trace ? 'Keep going' : "Try today's trace"}</a></div>
      </div>
      <div class="tile record game">
        <div><h3>${streak ? `${s(streak, 'day')} in a row` : 'Your next streak starts today'}</h3>
          <p>${d.best > streak ? `Your best is ${d.best}. ` : streak > 2 ? 'Your best so far. ' : ''}${d.rest ? `${s(d.rest, 'rest day')} in reserve: miss a day, and your streak survives.` : `Learn on ${s(E.REST_EVERY - d.restCount, 'more day')} to earn a rest day.`}</p>
          <h3>Level ${lv.n}: ${rank(lv.n)}</h3>
          <div class="meter" role="img" aria-label="${lv.to - state.xp} XP to level ${lv.n + 1}"><i style="width:${lv.pct}%"></i></div>
          <p>${state.xp} XP in total, ${lv.to - state.xp} to level ${lv.n + 1}</p>
          <p>This week: <b>${week} XP</b>${best ? week > best ? ', your best week yet.' : `. Your best week is ${best}.` : '.'}</p></div>
        <div>${calendar()}<p class="cal-key">Last 18 weeks, one square a day</p></div>
      </div>`;
    box.querySelectorAll('[data-goal]').forEach(b => { b.onclick = () => setGoal(+b.dataset.goal); });

    const shelf = document.getElementById('cards'), cards = window.CARDS || [], own = cards.filter(c => d.cards[c.id]);
    if (shelf) shelf.innerHTML = `<h2>Fact cards</h2><p>${own.length ? `${own.length} of ${cards.length} collected.` : `${cards.length} to collect.`} Reaching your daily goal turns one over.</p>
      ${own.length ? `<div class="facts">${own.sort((a, b) => d.cards[b.id].localeCompare(d.cards[a.id])).map(cardHtml).join('')}</div>` : ''}`;

    // How far into the next lesson the learner already is: a started lesson pulls harder than a new one.
    const link = document.querySelector('#next a'), next = lessons.find(l => l.href === link?.getAttribute('href'));
    if (link && next && !document.querySelector('#next .meter')) {
      const challenges = P.CHALLENGES[next.id] || [];
      const ids = (window.QUESTIONS?.[next.href.replace(/^lessons\//, '')] || '').split(' ').map(id => id.replace(/^-/, '')).filter(id => id && !challenges.includes(id));
      const done = ids.filter(id => state.solved[id]).length;
      if (done) link.previousElementSibling.append(make('div', 'meter', `<i style="width:${done / ids.length * 100}%"></i>`), make('small', '', `${done} of ${ids.length} checks done`));
    }
  }

  function setGoal(xp) {
    e().goal = xp;
    // Lowering the goal below today's total shouldn't set off the celebration by itself.
    if (P.dayXp(state, today()) >= xp) e().goalDay = today();
    save();
    if (!quiet()) toast(`Goal set: ${xp} XP a day`);
    UI.refresh();
  }

  // ---- The end of a lesson: always show the next step ----
  function drawFinish() {
    const btn = document.querySelector('[data-finish]');
    if (!btn || !state.lessons[btn.dataset.finish] || document.querySelector('.after')) return;
    const own = inCourse(courseOf(btn.dataset.finish)), i = own.findIndex(l => l.id === btn.dataset.finish), next = own.slice(i + 1).find(l => l.href && !state.lessons[l.id]);
    const file = E.fileOf(location.pathname);
    const back = Object.values(e().review).filter(r => r.file === file);
    // Some lessons already end with their own "Next:" line.
    const finish = btn.parentElement, teaser = [...finish.querySelectorAll('p')].some(p => /^\s*Next:/.test(p.textContent));
    const box = make('div', 'after', `${i >= 0 && next ? `${teaser ? '' : `<p>Next: <b>${next.title}</b>, about ${next.minutes} minutes</p>`}<a class="btn" href="${base}${next.href}">Start the next lesson</a>`
      : `<p>The next lesson is on the <a href="${base}index.html">course map</a>.</p>`}
      ${back.length ? `<p class="later">${s(back.length, 'question')} from this lesson will come back in your daily review, so you keep what you learned.</p>` : ''}`);
    finish.append(box);
  }

  // ---- Menu: goal, sounds, reminder, backup ----
  function openMenu() {
    const d = e(), dlg = make('dialog', 'sheet', `<form method="dialog"><button class="linkish close" aria-label="Close">Close</button></form>
      <h2>Settings</h2>
      <h3>Daily goal</h3><div class="seg">${E.GOALS.map(g => `<button type="button" data-goal="${g.xp}" aria-pressed="${g.xp === P.goal(state)}">${g.name}: ${g.xp} XP</button>`).join('')}</div>
      <h3>Reminder</h3>
      <p>A habit sticks best when it's tied to something you already do. This makes a daily event for your calendar app.</p>
      <div class="row"><label>After <input type="text" id="cue" maxlength="40" placeholder="my morning coffee"></label><label>at <input type="time" id="at" value="19:00"></label>
        <button type="button" class="btn quiet" id="ics">Add to calendar</button></div>
      <h3>Extras</h3>
      <label class="check"><input type="checkbox" id="sound" ${d.sound ? 'checked' : ''}> Play a short sound for right answers</label>
      <label class="check"><input type="checkbox" id="quiet" ${d.quiet ? 'checked' : ''}> Quiet mode: hide XP, streaks, quests, and achievements</label>
      <h3>Backup</h3>
      <p>Your progress lives only in this browser. Save a copy now and then, or use one to move to another device.</p>
      <div class="row"><button type="button" class="btn quiet" id="export">Save a backup</button>
        <label class="btn quiet">Restore a backup<input type="file" id="import" accept=".json,application/json" class="sr"></label></div>
      <p class="feedback bad" id="menu-msg" aria-live="polite"></p>`);
    const $ = id => dlg.querySelector('#' + id);
    dlg.querySelectorAll('[data-goal]').forEach(b => { b.onclick = () => {
      dlg.querySelectorAll('[data-goal]').forEach(x => x.setAttribute('aria-pressed', x === b));
      setGoal(+b.dataset.goal);
    }; });
    $('sound').onchange = ev => { e().sound = ev.target.checked; save(); chime([659, 880]); };
    $('quiet').onchange = ev => { e().quiet = ev.target.checked; save(); applyQuiet(); };
    $('ics').onclick = () => {
      const cue = $('cue').value.trim();
      download('learning-reminder.ics', 'text/calendar', E.reminder($('at').value || '19:00', today(), cue && `After ${cue}`));
    };
    $('export').onclick = () => download(`lifelong-backup-${today()}.json`, 'application/json', JSON.stringify(state));
    $('import').onchange = async ev => {
      const text = await ev.target.files[0].text();
      let got;
      try { got = JSON.parse(text); } catch { /* handled below */ }
      if (!got || typeof got.xp !== 'number' || typeof got.solved !== 'object' || text.includes('<')) { $('menu-msg').textContent = "That file isn't a backup from this course."; return; }
      if (!confirm(`Replace the progress in this browser (${state.xp} XP) with the backup (${got.xp} XP)?`)) return;
      P.save(got);
      location.reload();
    };
    dlg.onclick = ev => { if (ev.target === dlg) dlg.close(); };
    dlg.onclose = () => dlg.remove();
    document.body.append(dlg);
    dlg.showModal();
  }
  function download(name, type, text) {
    const a = make('a');
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  function applyQuiet() { document.documentElement.classList.toggle('quiet', quiet()); drawToday(); }

  // ---- Start ----
  const gear = make('button', 'icon-btn', '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M2 5h7M14 5h2M2 13h2M9 13h7"/><circle cx="11.5" cy="5" r="2.2"/><circle cx="6.5" cy="13" r="2.2"/></svg>');
  gear.type = 'button';
  gear.title = 'Settings';
  gear.setAttribute('aria-label', 'Settings');
  gear.onclick = openMenu;
  document.querySelector('.topbar .wide')?.append(gear);

  E.seed(state, window.QUESTIONS || {}, today());
  e().best = Math.max(e().best, P.streak(state, today()));
  const news = E.settle(state, today());
  save();
  applyQuiet();
  if (news?.rested && !quiet()) toast(`Welcome back<small>${news.rested === 1 ? 'A rest day covered the day' : `${news.rested} rest days covered the days`} you missed. Your streak is still ${P.streak(state, today())}.</small>`);
  document.addEventListener('progress', onProgress);
  UI.refresh();

  window.Today = { learned, chime, note, titleOf };
})();
