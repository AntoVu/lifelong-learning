// Shared page behavior: stats bar, practice problems, multiple-choice checks, toasts, lesson finish.
// Markup contracts are documented in CLAUDE.md.
(function () {
  const P = window.Progress;
  const state = P.load();
  const today = () => P.dayKey();
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
  const here = document.currentScript.src.replace(/ui\.js.*$/, '');
  // review.html shows one question at a time by opening its lesson in a frame with ?review=<id>.
  // The frame shows only that question and reports back; the page around it does the saving.
  const reviewing = window.parent !== window && new URLSearchParams(location.search).get('review');
  const announce = (what, detail) => document.dispatchEvent(new CustomEvent(what, { detail }));

  const FLAME = '<svg width="16" height="18" viewBox="0 0 16 18" aria-hidden="true"><path d="M8 1c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 1.5.8 2.5 1.8 2.8C6 6 7 3.5 8 1z" fill="#e8743b" stroke="currentColor" stroke-width="1.2"/></svg>';
  const STAR = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1l2.1 4.6 5 .5-3.8 3.4 1.1 4.9L8 11.9 3.6 14.4l1.1-4.9L.9 6.1l5-.5z" fill="var(--hl)" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/></svg>';

  function renderStats() {
    const el = document.getElementById('stats');
    if (!el) return;
    const d = today(), xpToday = P.dayXp(state, d), goal = P.goal(state), pct = Math.min(100, Math.round(xpToday / goal * 100));
    const s = P.streak(state, d);
    el.innerHTML = `
      <span class="stat" title="Days in a row with at least one answer">${FLAME}<b>${s}</b><span class="label">day streak</span></span>
      <span class="stat" title="Today's goal: ${goal} XP"><span class="ring" style="--p:${pct}"></span><b>${xpToday}/${goal}</b><span class="label">today</span></span>
      <span class="stat" title="Total experience">${STAR}<b>${state.xp}</b><span class="label">XP</span></span>`;
    announce('progress', state);
  }

  function toast(html, cls = '') {
    let box = document.querySelector('.toasts');
    if (!box) { box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('aria-live', 'polite'); document.body.append(box); }
    const t = document.createElement('div');
    t.className = 'toast ' + cls;
    t.innerHTML = html;
    box.append(t);
    while (box.children.length > 4) box.firstChild.remove();
    setTimeout(() => t.remove(), 4000);
  }

  // Save, announce XP and any newly unlocked achievements, refresh the bar.
  function commit(gained) {
    if (reviewing) return;
    const unlocked = P.checkAchievements(state, today());
    P.save(state);
    const quiet = state.engage?.quiet;
    if (gained && !quiet) toast(`+${gained} XP`);
    if (!quiet) unlocked.forEach(id => {
      const a = P.ACHIEVEMENTS.find(x => x.id === id);
      toast(`Achievement: ${a.name}<small>${a.desc}</small>`, 'badge');
    });
    renderStats();
    updateFinish();
  }

  const norm = s => s.toLowerCase().replace(/[\s_,]/g, '');

  function markSolved(box, mode) {
    box.classList.add('solved');
    $$('input, .answer-row button, .choices button', box).forEach(b => { b.disabled = true; });
    box.querySelector('.reveal')?.remove();
    const sol = box.querySelector('.solution');
    if (sol) sol.hidden = false;
    const fb = box.querySelector('.feedback');
    fb.className = 'feedback good';
    fb.textContent = mode === 'reveal' ? 'Answer shown. Read the working below, then try the next one.' : 'Correct.';
  }

  // A question is settled: right on the first try, right on a retry, or shown.
  function settle(box, mode) {
    const id = box.dataset.id;
    if (reviewing) {
      markSolved(box, mode);
      parent.postMessage({ type: 'review-answer', id, mode }, '*');
      return;
    }
    const xp = P.solve(state, id, mode, today());
    markSolved(box, mode);
    announce('answered', { id, mode, box });
    commit(xp);
  }

  // "Show answer" asks first and nudges the learner to keep trying: working it out is what makes it stick.
  function addReveal(box) {
    if (box.querySelector('.reveal')) return;
    const wrap = document.createElement('div');
    wrap.className = 'reveal';
    const closed = () => {
      wrap.innerHTML = '<button type="button" class="linkish">Show answer</button>';
      wrap.querySelector('button').onclick = ask;
    };
    const ask = () => {
      const challenge = box.classList.contains('challenge');
      wrap.innerHTML = `<p>Sure? The struggle is the part that makes this stick, and you may be closer than it feels.
        ${box.querySelector('.hint') ? 'Have another look at the hint, or reread' : 'Try rereading'} the section above.
        A shown answer earns no XP${challenge ? " and doesn't count toward the challenge achievements" : ''}.</p>
        <button type="button" class="btn keep">Keep trying</button> <button type="button" class="linkish show">Show the answer</button>`;
      wrap.querySelector('.keep').onclick = () => { closed(); box.querySelector('input, .choices button:not(:disabled)')?.focus(); };
      wrap.querySelector('.show').onclick = () => settle(box, 'reveal');
      wrap.querySelector('.keep').focus();
    };
    closed();
    box.querySelector('.feedback').after(wrap);
  }

  // Free-response: <div class="problem" data-id data-answer="a|b"> with a form, .feedback, .solution
  $$('.problem').forEach(box => {
    let attempts = 0;
    const answers = box.dataset.answer.split('|').map(norm);
    const fb = box.querySelector('.feedback');
    if (!reviewing && state.solved[box.dataset.id]) return markSolved(box, state.solved[box.dataset.id]);
    box.querySelector('form').addEventListener('submit', e => {
      e.preventDefault();
      const input = box.querySelector('input');
      if (!input.value.trim()) return;
      if (answers.includes(norm(input.value))) {
        settle(box, attempts ? 'retry' : 'first');
      } else {
        attempts++;
        fb.className = 'feedback bad';
        fb.textContent = `Not quite. ${attempts === 1 ? 'Try again, or open the hint.' : 'Check your working, or show the answer.'}`;
        if (attempts >= 2) addReveal(box);
        input.select();
      }
    });
  });

  // Multiple choice: <div class="mcq" data-id data-correct="index"> with .choices buttons
  $$('.mcq').forEach(box => {
    let attempts = 0;
    const buttons = $$('.choices button', box);
    const correct = +box.dataset.correct;
    const fb = box.querySelector('.feedback');
    if (!reviewing && state.solved[box.dataset.id]) { buttons[correct].classList.add('right'); return markSolved(box, state.solved[box.dataset.id]); }
    buttons.forEach((b, i) => b.addEventListener('click', () => {
      if (i === correct) {
        b.classList.add('right');
        settle(box, attempts ? 'retry' : 'first');
      } else {
        attempts++;
        b.classList.add('wrong'); b.disabled = true;
        fb.className = 'feedback bad';
        fb.textContent = b.dataset.why || 'Not that one. Try another.';
        if (attempts >= 2) addReveal(box);
      }
    }));
  });

  // Lesson finish button: enabled once every check on the page is solved. Challenges are optional.
  const required = () => $$('.problem, .mcq').filter(b => !b.classList.contains('challenge')).map(b => b.dataset.id);
  function updateFinish() {
    const btn = document.querySelector('[data-finish]');
    if (!btn) return;
    const ids = required();
    const left = ids.filter(id => !state.solved[id]).length;
    const done = state.lessons[btn.dataset.finish];
    const note = document.querySelector('.finish-note');
    btn.disabled = !!done || left > 0;
    btn.textContent = done ? 'Lesson finished' : 'Finish lesson';
    note.textContent = done ? 'Nice work.'
      : left ? `${left} practice ${left === 1 ? 'check' : 'checks'} left on this page.` : `All checks done. Finish for +${P.LESSON_XP} XP.`;
  }
  document.querySelector('[data-finish]')?.addEventListener('click', e => {
    const ids = required();
    const perfect = ids.every(id => state.solved[id] === 'first');
    const xp = P.completeLesson(state, e.target.dataset.finish, perfect, today());
    announce('finished', { id: e.target.dataset.finish });
    commit(xp);
  });

  // Reference links count toward the "went to the source" achievement.
  $$('.refs a').forEach(a => a.addEventListener('click', () => { state.flags.openedReference = true; announce('source-opened'); commit(0); }));

  // Reading progress line under the top bar.
  const bar = document.querySelector('.readbar');
  if (bar) addEventListener('scroll', () => {
    const h = document.documentElement;
    bar.style.width = (h.scrollTop / (h.scrollHeight - h.clientHeight) * 100) + '%';
  }, { passive: true });

  if (reviewing) showOnly($$('.problem, .mcq').find(b => b.dataset.id === reviewing));
  function showOnly(box) {
    if (!box) return parent.postMessage({ type: 'review-missing', id: reviewing }, '*');
    document.documentElement.classList.add('reviewing');
    // The section heading helps place the question, and lets review.html link back to it.
    const heading = $$('main h2[id]').filter(h => h.compareDocumentPosition(box) & Node.DOCUMENT_POSITION_FOLLOWING).pop();
    for (let el = box; el !== document.body; el = el.parentElement) [...el.parentElement.children].forEach(x => { if (x !== el) x.hidden = true; });
    // Remembering where the right choice sat isn't remembering why it's right.
    const choices = box.querySelector('.choices');
    if (choices) [...choices.children].sort(() => Math.random() - .5).forEach(b => choices.append(b));
    $$('a', box).forEach(a => { a.target = '_blank'; });
    const report = () => parent.postMessage({ type: 'review-size', id: reviewing, height: Math.ceil(document.body.getBoundingClientRect().height) }, '*');
    new ResizeObserver(report).observe(document.body);
    parent.postMessage({ type: 'review-ready', id: reviewing, section: heading?.id !== 'challenge' && heading ? heading.id : '' }, '*');
  }

  // Another tab saved progress: take it over, so neither tab overwrites the other's.
  addEventListener('storage', e => {
    if (e.key !== P.KEY || reviewing) return;
    Object.keys(state).forEach(k => delete state[k]);
    Object.assign(state, P.load());
    renderStats();
    updateFinish();
  });

  renderStats();
  updateFinish();
  // Lessons don't list these scripts themselves, so a new lesson gets them without any extra markup.
  const extras = window.Theme ? [] : ['theme.js'];
  if (!reviewing && !window.Engage) extras.push('engage.js', 'curriculum.js', 'courses.js', 'questions.js', 'cards.js', 'today.js');
  extras.forEach(f => {
    const s = document.createElement('script');
    s.src = here + f;
    s.async = false;
    document.body.append(s);
  });
  window.UI = { state, commit, toast, refresh: renderStats, flag: name => { if (!state.flags[name]) { state.flags[name] = true; commit(0); } } };
})();
