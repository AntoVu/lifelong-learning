// Themes. Runs in <head>, before the page is drawn, so there's no flash of the default look.
// Colors and shapes are in assets/themes.css; this file has the names, fonts, picker, and small touches of character.
// To add a theme: a line in LIST here and a block in themes.css. tests/themes.test.js checks its contrast.
(function (root) {
  // scheme: 'auto' follows the device. fonts: Google Fonts families. ranks: level names. wave: the shape of the sounds.
  const LIST = [
    { id: 'notebook', group: 'Classic', name: 'Notebook', about: 'Graph paper, light or dark with your device', scheme: 'auto' },
    { id: 'day', group: 'Classic', name: 'Day notebook', about: 'Graph paper, always light', scheme: 'light' },
    { id: 'night', group: 'Classic', name: 'Night notebook', about: 'Graph paper, always dark', scheme: 'dark' },

    { id: '8bit', group: 'Video games', name: '8-bit', about: 'Blocky clouds and chunky buttons', scheme: 'light', fonts: ['Press Start 2P', 'Pixelify Sans:wght@400..700'], wave: 'square',
      confetti: ['■', '▪', '◆', '✚'], ranks: ['Player 1', 'Coin Finder', 'Block Breaker', 'Key Holder', 'Mini-Boss Beater', 'Warp Runner', 'Castle Clearer', 'Speedrunner', 'Secret Finder', 'High Score'] },
    { id: 'handheld', group: 'Video games', name: 'Handheld', about: 'Four shades of pocket-console green', scheme: 'light', fonts: ['Press Start 2P', 'Pixelify Sans:wght@400..700'], wave: 'square',
      confetti: ['■', '▪', '□'], ranks: ['New Game', 'Tall Grass', 'First Badge', 'Link Cable', 'Second Save', 'Tower Climber', 'Route Mapper', 'Elite', 'Champion', 'Cartridge Legend'] },
    { id: 'arcade', group: 'Video games', name: 'Arcade', about: 'Glowing cabinet in a dark room', scheme: 'dark', fonts: ['Press Start 2P', 'Pixelify Sans:wght@400..700'], wave: 'sawtooth',
      confetti: ['●', '▲', '★', '■'], ranks: ['Insert Coin', 'Stage 1', 'Combo Starter', 'Bonus Round', 'Extra Life', 'Boss Fight', 'Perfect Clear', 'Top Ten', 'Initials Up', 'Grand Champion'] },
    { id: 'rpg', group: 'Video games', name: 'Fantasy quest', about: 'Parchment, gold, and a long road', scheme: 'light', fonts: ['Cinzel:wght@500..900'],
      confetti: ['✦', '◆', '❖'], ranks: ['Villager', 'Squire', 'Scout', 'Ranger', 'Alchemist', 'Rune Reader', 'Knight', 'Spellwright', 'Archmage', 'Keeper of the Realm'] },

    { id: 'blossom', group: 'Anime', name: 'Cherry blossom', about: 'Soft pinks and drifting petals', scheme: 'light', fonts: ['Mochiy Pop One', 'Fredoka:wght@400..700'],
      confetti: ['✿', '❀', '♡'], ranks: ['Transfer Student', 'Club Member', 'Bookworm', 'Festival Planner', 'Class Rep', 'Club President', 'Honor Roll', 'Student Council', 'Senpai', 'Legend of the School'] },
    { id: 'shonen', group: 'Anime', name: 'Training arc', about: 'Speed lines and loud colors', scheme: 'light', fonts: ['Bangers'], wave: 'sawtooth',
      confetti: ['★', '⚡', '✸'], ranks: ['Rookie', 'Trainee', 'Rival', 'Tournament Entrant', 'Second Form', 'Team Captain', 'Hidden Power', 'Final Form', 'Mentor', 'Strongest'] },
    { id: 'manga', group: 'Anime', name: 'Manga page', about: 'Ink, screentone, and thick frames', scheme: 'light', fonts: ['Dela Gothic One'],
      confetti: ['★', '!', '●'], ranks: ['Chapter 1', 'Side Character', 'Rising Star', 'Plot Twist', 'Cover Page', 'Color Spread', 'Fan Favorite', 'Main Character', 'Final Volume', 'Masterwork'] },
    { id: 'starlight', group: 'Anime', name: 'Starlight', about: 'Ribbons, sparkles, and a violet night', scheme: 'dark', fonts: ['Mochiy Pop One', 'Fredoka:wght@400..700'], wave: 'sine',
      confetti: ['✦', '✧', '♡', '☾'], ranks: ['Dreamer', 'Wish Maker', 'Spark', 'Charm Bearer', 'Moon Guard', 'Star Singer', 'Comet', 'Constellation', 'Guardian', 'Eternal Light'] },

    { id: 'neon', group: 'Sci-fi and tech', name: 'Neon city', about: 'Cyberpunk signs after the rain', scheme: 'dark', fonts: ['Rajdhani:wght@500;700'], wave: 'sawtooth',
      confetti: ['▰', '◢', '▪'], ranks: ['Tourist', 'Street Kid', 'Courier', 'Fixer', 'Netrunner', 'Ice Breaker', 'Ghost', 'Operator', 'Rogue', 'City Legend'] },
    { id: 'synthwave', group: 'Sci-fi and tech', name: 'Synthwave', about: 'A sunset drive in 1985', scheme: 'dark', fonts: ['Audiowide'], wave: 'sawtooth',
      confetti: ['▲', '●', '▬'], ranks: ['Demo Tape', 'Side A', 'Night Driver', 'Synth Player', 'Laser Grid', 'Headliner', 'Gold Record', 'Turbo', 'Icon', 'Horizon Chaser'] },
    { id: 'terminal', group: 'Sci-fi and tech', name: 'Terminal', about: 'Green phosphor and nothing else', scheme: 'dark', fonts: ['VT323'], wave: 'square',
      confetti: ['0', '1', '#', '$'], ranks: ['guest', 'user', 'power user', 'scripter', 'maintainer', 'daemon', 'sysadmin', 'kernel hacker', 'root', 'greybeard'] },
    { id: 'space', group: 'Sci-fi and tech', name: 'Deep space', about: 'A quiet window on the stars', scheme: 'dark', fonts: ['Space Grotesk:wght@400..700'], wave: 'sine',
      confetti: ['✦', '·', '●', '✧'], ranks: ['Stargazer', 'Cadet', 'Pilot', 'Orbit Reached', 'Moonwalker', 'Navigator', 'Flight Director', 'Deep Field', 'Pathfinder', 'Interstellar'] },
    { id: 'blueprint', group: 'Sci-fi and tech', name: 'Blueprint', about: 'White lines on drafting blue', scheme: 'dark', fonts: ['Chakra Petch:wght@500;700'],
      confetti: ['+', '×', '○', '△'], ranks: ['Sketch', 'Draft', 'Surveyor', 'Drafter', 'Framer', 'Site Lead', 'Engineer', 'Architect', 'Master Builder', 'Landmark'] },

    { id: 'cozy', group: 'Cozy and calm', name: 'Cozy café', about: 'Warm paper and a slow afternoon', scheme: 'light', fonts: ['Fraunces:wght@400..800'], wave: 'sine',
      confetti: ['●', '♡', '☕'], ranks: ['First Sip', 'Window Seat', 'Regular', 'Page Turner', 'Rainy Day', 'Barista', 'Slow Reader', 'Corner Table', 'House Blend', 'Resident Author'] },
    { id: 'forest', group: 'Cozy and calm', name: 'Forest', about: 'Moss, bark, and late sun', scheme: 'dark', fonts: ['Fraunces:wght@400..800'], wave: 'sine',
      confetti: ['❧', '●', '✿'], ranks: ['Seed', 'Sprout', 'Sapling', 'Trail Finder', 'Fern Reader', 'Woodwright', 'Oak', 'Canopy', 'Old Growth', 'Keeper of the Grove'] },
    { id: 'academia', group: 'Cozy and calm', name: 'Old library', about: 'Lamplight on leather and brass', scheme: 'dark', fonts: ['Playfair Display:wght@500..900'],
      confetti: ['❦', '✦', '§'], ranks: ['Visitor', 'Reader', 'Note Taker', 'Archivist', 'Scholar', 'Fellow', 'Lecturer', 'Professor', 'Dean', 'Name on the Building'] },

    { id: 'stadium', group: 'Sports and focus', name: 'Match day', about: 'Mown grass and a scoreboard', scheme: 'light', fonts: ['Oswald:wght@400..700'],
      confetti: ['●', '★', '▮'], ranks: ['Tryouts', 'Bench', 'Substitute', 'Starter', 'Playmaker', 'Team Captain', 'All-Star', 'MVP', 'Champion', 'Hall of Fame'] },
    { id: 'contrast', group: 'Sports and focus', name: 'High contrast', about: 'Black on white, easiest to read', scheme: 'light', fonts: ['Atkinson Hyperlegible:wght@400;700'] },
    { id: 'contrast-dark', group: 'Sports and focus', name: 'High contrast, dark', about: 'White on black, easiest to read', scheme: 'dark', fonts: ['Atkinson Hyperlegible:wght@400;700'] },
  ];
  if (typeof module !== 'undefined') { module.exports = LIST; return; }

  const KEY = 'lifelong.theme', el = document.documentElement, dark = matchMedia('(prefers-color-scheme: dark)');
  const read = () => { try { return localStorage.getItem(KEY) || 'notebook'; } catch { return 'notebook'; } };
  // "A different one every day" walks through everything except the plain and high-contrast looks.
  const daily = () => {
    const pool = LIST.filter(t => t.ranks), now = new Date();
    return pool[Math.floor((now - now.getTimezoneOffset() * 6e4) / 864e5) * 7 % pool.length].id;
  };
  let choice = read();
  const current = () => LIST.find(t => t.id === (choice === 'daily' ? daily() : choice)) || LIST[0];

  function apply() {
    const t = current();
    el.dataset.theme = t.id;
    el.dataset.scheme = t.scheme === 'auto' ? (dark.matches ? 'dark' : 'light') : t.scheme;
    if (t.fonts && !document.querySelector(`link[data-font="${t.id}"]`)) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.dataset.font = t.id;
      link.href = `https://fonts.googleapis.com/css2?${t.fonts.map(f => 'family=' + f.replace(/ /g, '+')).join('&')}&display=swap`;
      document.head.append(link);
    }
  }
  function set(id) {
    choice = id;
    try { localStorage.setItem(KEY, id); } catch { /* private mode: the theme lasts until the page closes */ }
    apply();
    root.UI?.refresh();
  }
  apply();
  dark.addEventListener('change', apply);
  addEventListener('storage', e => { if (e.key === KEY) { choice = read(); apply(); } });

  function openPicker() {
    const dlg = document.createElement('dialog'), groups = [...new Set(LIST.map(t => t.group))];
    dlg.className = 'sheet picker';
    dlg.innerHTML = `<form method="dialog"><button class="linkish close">Done</button></form><h2>Themes</h2>
      <label class="check"><input type="checkbox" id="theme-daily" ${choice === 'daily' ? 'checked' : ''}> A different one every day</label>
      ${groups.map(g => `<h3>${g}</h3><div class="swatches">${LIST.filter(t => t.group === g).map(t => `
        <button type="button" class="swatch" data-theme="${t.id}" data-pick="${t.id}"><b>${t.name}</b><span>${t.about}</span><i aria-hidden="true"><u></u><u></u><u></u></i></button>`).join('')}</div>`).join('')}`;
    const mark = () => dlg.querySelectorAll('[data-pick]').forEach(b => b.setAttribute('aria-pressed', b.dataset.pick === current().id));
    dlg.querySelectorAll('[data-pick]').forEach(b => { b.onclick = () => { dlg.querySelector('#theme-daily').checked = false; set(b.dataset.pick); mark(); }; });
    dlg.querySelector('#theme-daily').onchange = e => { set(e.target.checked ? 'daily' : current().id); mark(); };
    dlg.onclick = e => { if (e.target === dlg) dlg.close(); };
    dlg.onclose = () => dlg.remove();
    mark();
    document.body.append(dlg);
    dlg.showModal();
    dlg.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'center' });
  }

  function addButton() {
    const bar = document.querySelector('.topbar .wide');
    if (!bar || bar.querySelector('.theme-btn')) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'icon-btn theme-btn';
    b.title = 'Themes';
    b.setAttribute('aria-label', 'Themes');
    b.innerHTML = '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M9 1.8a7.2 7.2 0 1 0 0 14.4c1.3 0 1.7-.9 1.3-1.8-.5-1.1.1-2.1 1.4-2.1h1.9a2.6 2.6 0 0 0 2.6-2.7C16 5.2 12.9 1.8 9 1.8z"/><g fill="currentColor" stroke="none"><circle cx="5.3" cy="9" r="1.2"/><circle cx="7.2" cy="5.6" r="1.2"/><circle cx="11" cy="5.6" r="1.2"/></g></svg>';
    b.onclick = openPicker;
    bar.append(b);
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', addButton); else addButton();

  root.Theme = { LIST, current, set };
})(this);
