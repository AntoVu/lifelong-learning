// Small drawing helpers for the widgets in the business lessons, so that each lesson only holds its own numbers.
//   Charts.ui('ab', { r: v => v + '%' }, v => {...})  reads the sliders ab-r, ab-…, writes each value next to its slider, and calls back
//   Charts.line(el, { label, x: [0, 30], series: [{ f, name, color, dash }], ... })   Charts.bars(el, { label, items: [[name, value, color]] })
(function (root) {
  const $ = id => document.getElementById(id);
  const num = (n, d = 0) => Number(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }).replace('-', '−').replace(/^−0(\.0+)?$/, '0$1');
  const usd = (n, d = 0) => (n < 0 && Math.abs(n) >= 0.5 / 10 ** d ? '−$' : '$') + num(Math.abs(n), d);
  const short = n => { const a = Math.abs(n), s = n < 0 ? '−$' : '$'; return a >= 1e9 ? s + num(a / 1e9, a < 1e10 && a % 1e9 ? 1 : 0) + 'b' : a >= 1e6 ? s + num(a / 1e6, a < 1e7 && a % 1e6 ? 1 : 0) + 'm' : a >= 1e4 ? s + num(a / 1e3) + 'k' : s + num(a); };
  const BLUE = '#2f6fd6', ORANGE = '#d9480f', PALE = '#b9d0f5', PEACH = '#ea9a6b';
  const wide = () => (root.innerWidth < 600 ? 340 : 600);

  // A round number just above n, for the top of an axis.
  function nice(n) { if (!(n > 0)) return 1; const p = 10 ** Math.floor(Math.log10(n)); return [1, 1.5, 2, 3, 4, 5, 6, 8, 10].map(k => k * p).find(k => k >= n * 0.999); }

  function ui(prefix, formats, render) {
    const keys = Object.keys(formats), state = {};
    const draw = () => {
      for (const k of keys) { state[k] = +$(`${prefix}-${k}`).value; $(`${prefix}-${k}-v`).textContent = formats[k](state[k]); }
      const said = render(state, $(`${prefix}-chart`));
      if (typeof said === 'string') $(`${prefix}-out`).innerHTML = said;
    };
    for (const k of keys) $(`${prefix}-${k}`).oninput = draw;
    document.querySelectorAll(`.seg[id^="${prefix}-"]`).forEach(seg => {
      const k = seg.id.slice(prefix.length + 1);
      state[k] = seg.querySelector('button').dataset.k;
      seg.querySelectorAll('button').forEach(b => { b.onclick = () => { seg.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); state[k] = b.dataset.k; draw(); }; });
    });
    draw();
    return { state, draw, set(values) { for (const k in values) $(`${prefix}-${k}`).value = values[k]; draw(); } };
  }

  // The names of the lines, on as many rows as they need.
  function legend(items, W, y) {
    let x = 58, row = 0;
    const html = items.map(([name, color, dash]) => {
      const need = 30 + name.length * 6.6;
      if (x > 58 && x + need > W) { x = 58; row++; }
      const at = x, h = y + row * 18; x += need;
      return `<line x1="${at}" x2="${at + 18}" y1="${h - 4}" y2="${h - 4}" stroke="${color}" stroke-width="3.5"${dash ? ' stroke-dasharray="5 4"' : ''}/><text class="gsmall" x="${at + 23}" y="${h}">${name}</text>`;
    }).join('');
    return { html, height: items.length ? 22 + row * 18 : 0 };
  }

  function line(el, o) {
    const W = wide(), [x0, x1] = o.x, n = o.steps || 80, yf = o.yf || short;
    const pts = o.series.map(s => s.pts || Array.from({ length: n + 1 }, (_, i) => { const x = x0 + (x1 - x0) * i / n; return [x, s.f(x)]; }));
    const all = pts.flat().map(p => p[1]).concat((o.dots || []).map(d => d[1]));
    const hi = o.hi ?? nice(Math.max(...all, 0)), low = Math.min(...all, 0), lo = o.lo ?? (low < 0 ? -nice(-low) : 0);
    const X = x => 58 + (x - x0) / (x1 - x0) * (W - 78), Y = y => 14 + (hi - y) / (hi - lo) * 170;
    const ticks = o.yt || (lo < 0 ? [lo, 0, hi] : [lo, (lo + hi) / 2, hi]);
    const xt = o.xt || [0, 0.25, 0.5, 0.75, 1].map(f => { const v = x0 + (x1 - x0) * f; return [v, String(Math.round(v * 100) / 100)]; });
    const clip = v => Math.max(lo, Math.min(hi, v)), colors = [BLUE, ORANGE, 'var(--pencil)'], names = legend(o.series.map((s, i) => [s.name, s.color || colors[i], s.dash]).filter(s => s[0]), W, 245);
    el.innerHTML = `<svg viewBox="0 0 ${W} ${230 + names.height}" role="img" aria-label="${o.label}" style="width:100%;max-width:640px">
      ${ticks.map(t => `<line x1="58" x2="${W - 20}" y1="${Y(t)}" y2="${Y(t)}" stroke="var(${t === 0 ? '--pencil' : '--grid'})"/><text class="gsmall" x="52" y="${Y(t) + 4}" text-anchor="end">${yf(t)}</text>`).join('')}
      ${o.vline === undefined ? '' : `<line x1="${X(o.vline)}" x2="${X(o.vline)}" y1="14" y2="184" stroke="var(--pencil)" stroke-dasharray="4 4"/>`}
      ${o.series.map((s, i) => `<path d="${pts[i].map((p, k) => `${k ? 'L' : 'M'}${X(p[0]).toFixed(1)},${Y(clip(p[1])).toFixed(1)}`).join('')}" fill="none" stroke="${s.color || colors[i]}" stroke-width="${s.w || 3}"${s.dash ? ' stroke-dasharray="6 5"' : ''}/>`).join('')}
      ${(o.dots || []).map(d => `<circle cx="${X(d[0])}" cy="${Y(clip(d[1]))}" r="7" fill="var(--hl)" stroke="var(--ink)" stroke-width="2"/>`).join('')}
      ${xt.map(([v, t]) => `<text class="gsmall" x="${X(v)}" y="202" text-anchor="${X(v) > W - 40 ? 'end' : 'middle'}">${t}</text>`).join('')}
      <text class="gsmall" x="${W / 2 + 18}" y="221" text-anchor="middle">${o.xl || ''}</text>${names.html}</svg>`;
  }

  // Horizontal bars. An item is [name, value, color, text]; negative values grow to the left of zero.
  function bars(el, o) {
    const W = wide(), gap = o.gap || 32, f = o.f || short, left = o.left || 112, items = o.items;
    const hi = Math.max(o.max || 0, ...items.map(i => i[1]), 0), lo = Math.min(0, ...items.map(i => i[1])), k = (W - left - 64) / (hi - lo || 1), Z = left + (lo < 0 ? 46 : 0) - lo * (lo < 0 ? (W - left - 110) / (hi - lo) : k), s = lo < 0 ? (W - left - 110) / (hi - lo) : k;
    el.innerHTML = `<svg viewBox="0 0 ${W} ${items.length * gap + 8}" role="img" aria-label="${o.label}" style="width:100%;max-width:640px">${items.map(([name, v, color, text], i) => {
      const w = Math.abs(v) * s, x = v < 0 ? Z - w : Z, y = 4 + i * gap;
      return `<text class="gsmall" x="${left - 8}" y="${y + gap / 2}" text-anchor="end">${name}</text><rect x="${x}" y="${y}" width="${Math.max(w, .8)}" height="${gap - 10}" fill="${color || BLUE}" stroke="var(--ink)"/><text class="gsmall" x="${v < 0 ? x - 6 : x + w + 6}" y="${y + gap / 2}"${v < 0 ? ' text-anchor="end"' : ''}>${text ?? f(v)}</text>`;
    }).join('')}<line x1="${Z}" x2="${Z}" y1="0" y2="${items.length * gap}" stroke="var(--pencil)"/></svg>`;
  }

  // Upright bars, one per item: [name, value, color].
  function columns(el, o) {
    const W = wide(), n = o.items.length, step = (W - 72) / n, f = o.f || short, hi = o.hi || nice(Math.max(...o.items.map(i => i[1]), 0)), low = Math.min(0, ...o.items.map(i => i[1])), lo = low < 0 ? -nice(-low) : 0, Y = v => 14 + (hi - v) / (hi - lo) * 160;
    el.innerHTML = `<svg viewBox="0 0 ${W} 215" role="img" aria-label="${o.label}" style="width:100%;max-width:640px">${[...new Set([lo, 0, hi / 2, hi])].map(t => `<line x1="58" x2="${W - 14}" y1="${Y(t)}" y2="${Y(t)}" stroke="var(${t ? '--grid' : '--pencil'})"/><text class="gsmall" x="52" y="${Y(t) + 4}" text-anchor="end">${f(t)}</text>`).join('')}
      ${o.items.map(([name, v, color], i) => `<rect x="${58 + i * step + step * .12}" y="${Math.min(Y(v), Y(0))}" width="${step * .76}" height="${Math.max(.8, Math.abs(Y(v) - Y(0)))}" fill="${color || BLUE}" stroke="var(--ink)"/><text class="gsmall" x="${58 + (i + .5) * step}" y="190" text-anchor="middle">${name}</text>`).join('')}<text class="gsmall" x="${W / 2 + 18}" y="209" text-anchor="middle">${o.xl || ''}</text></svg>`;
  }

  root.Charts = { ui, line, bars, columns, nice, num, usd, short, wide, BLUE, ORANGE, PALE, PEACH };
})(this);
