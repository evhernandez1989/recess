import * as store from './store.js';
import { AGES, ageInfo, levelsFor } from './levels.js';
import { sfx, say, setSound, setVoice, unlockAudio, canSpeak } from './sound.js';
import { playHoops } from './hoops.js';

const app = document.getElementById('app');
const AVATARS = [
  ['🦊', '#ffe0c7'], ['🐼', '#e6ecf5'], ['🐯', '#ffe7b8'], ['🐸', '#d6f5d0'],
  ['🐙', '#ffd9e6'], ['🦄', '#efe0ff'], ['🐶', '#f1e4d4'], ['🐱', '#fff0c2'],
  ['🐵', '#efdcc9'], ['🐨', '#e3e8ee'], ['🦁', '#ffe9b0'], ['🐰', '#fde4f0'],
];
const avBg = (a) => (AVATARS.find((x) => x[0] === a) || AVATARS[0])[1];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6 6.5.8-4.8 4.5 1.2 6.5L12 17.3l-5.8 3.1 1.2-6.5L2.6 9.4l6.5-.8z"/></svg>';
const BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const stars = (n, max = 3, cls = '') => `<span class="stars ${cls}" aria-label="${n} of ${max} stars">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'on' : ''}">${STAR}</i>`).join('')}</span>`;

let stopGame = null;

function render(html, cls = '') {
  if (stopGame) { stopGame(); stopGame = null; }
  app.innerHTML = `<section class="screen ${cls}">${html}</section>`;
  app.scrollTop = 0;
}

// Every tap: wake audio, click sound for real buttons.
app.addEventListener('pointerdown', (e) => {
  unlockAudio();
  if (e.target.closest('.btn, .pcard, .gcard:not(.soon), .lvl:not(.locked), .tile, .avpick')) sfx.tap();
});

function on(sel, fn) {
  app.querySelectorAll(sel).forEach((el) => el.addEventListener('click', (e) => fn(el, e)));
}

// ---------- Who's playing ----------
function who() {
  const ps = store.players();
  render(`
    <h1 class="title">${ps.length ? "Who's playing?" : 'Welcome to Recess!'}</h1>
    ${ps.length ? '' : '<p class="welcome">Games that teach. Make a player to start.</p>'}
    <div class="grid players">
      ${ps.map((p) => `
        <button class="pcard" data-id="${p.id}">
          <span class="av" style="--bg:${avBg(p.avatar)}">${p.avatar}</span>
          <span class="pname">${esc(p.name)}</span>
          <span class="pmeta">${STAR}<b>${store.totalStars(p)}</b></span>
        </button>`).join('')}
      <button class="pcard add${ps.length ? '' : ' first'}" data-act="add">
        <span class="av plus">+</span>
        <span class="pname">${ps.length ? 'Add a player' : 'Add your first player'}</span>
      </button>
    </div>
    <button class="grownups" data-act="hold" aria-label="Grown-ups: press and hold">
      <span class="fill"></span><span class="lbl">Grown-ups · hold</span>
    </button>
  `, 'who');
  fixAvatarBgs();
  on('.pcard[data-id]', (el) => games(el.dataset.id));
  on('[data-act="add"]', () => newPlayer());
  holdToOpen(app.querySelector('[data-act="hold"]'), parents);
}

// CSP-friendly: inline style="" attributes are swapped for CSS variables set from JS.
function fixAvatarBgs() {
  app.querySelectorAll('[style]').forEach((el) => {
    const m = /--bg:([^;]+)/.exec(el.getAttribute('style'));
    el.removeAttribute('style');
    if (m) el.style.setProperty('--bg', m[1]);
  });
}

function holdToOpen(btn, fn) {
  let timer = 0;
  const start = (e) => { e.preventDefault(); btn.classList.add('holding'); timer = setTimeout(() => { btn.classList.remove('holding'); fn(); }, 1500); };
  const stop = () => { clearTimeout(timer); btn.classList.remove('holding'); };
  btn.addEventListener('pointerdown', start);
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((t) => btn.addEventListener(t, stop));
  btn.addEventListener('contextmenu', (e) => e.preventDefault());
}

// ---------- New player ----------
function newPlayer() {
  const used = new Set(store.players().map((p) => p.avatar));
  const firstFree = (AVATARS.find((a) => !used.has(a[0])) || AVATARS[0])[0];
  const st = { name: '', age: null, avatar: firstFree };
  render(`
    <div class="topbar"><button class="back" data-act="back" aria-label="Back">${BACK}</button><h1 class="title sm">New player</h1><span></span></div>
    <div class="card form">
      <label class="q" for="pname">What's your name?</label>
      <input id="pname" class="name-in" maxlength="12" autocomplete="off" autocapitalize="words" spellcheck="false" placeholder="Name">
      <p class="q">How old are you?</p>
      <div class="tiles">
        ${AGES.map((a) => `<button class="tile" data-age="${a.id}"><b>${a.label}</b><span>${a.blurb}</span></button>`).join('')}
      </div>
      <p class="q">Pick your buddy</p>
      <div class="avgrid">
        ${AVATARS.map(([a, bg]) => `<button class="avpick${a === st.avatar ? ' sel' : ''}" data-av="${a}" style="--bg:${bg}" aria-label="${a}">${a}</button>`).join('')}
      </div>
      <button class="btn btn-green btn-big" data-act="save" disabled>Let's play!</button>
    </div>
  `, 'newp');
  fixAvatarBgs();
  const input = app.querySelector('#pname');
  const saveBtn = app.querySelector('[data-act="save"]');
  const check = () => { saveBtn.disabled = !(st.name.trim() && st.age); };
  input.addEventListener('input', () => { st.name = input.value; check(); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); });
  on('.tile', (el) => {
    st.age = el.dataset.age;
    app.querySelectorAll('.tile').forEach((t) => t.classList.toggle('sel', t === el));
    input.blur();
    check();
  });
  on('.avpick', (el) => {
    st.avatar = el.dataset.av;
    app.querySelectorAll('.avpick').forEach((t) => t.classList.toggle('sel', t === el));
  });
  on('[data-act="back"]', who);
  on('[data-act="save"]', () => {
    if (saveBtn.disabled) return;
    const p = store.addPlayer({ name: st.name.trim(), age: st.age, avatar: st.avatar });
    games(p.id);
  });
}

// ---------- Pick a game ----------
function games(id) {
  const p = store.getPlayer(id);
  if (!p) return who();
  const tapper = store.trackOf(p) === 'tap';
  render(`
    <div class="topbar">
      <button class="back" data-act="back" aria-label="Switch player">${BACK}</button>
      <div class="me"><span class="av sm" style="--bg:${avBg(p.avatar)}">${p.avatar}</span><h1 class="title sm">Hi, ${esc(p.name)}!</h1></div>
      <span class="pmeta big">${STAR}<b>${store.totalStars(p)}</b></span>
    </div>
    <div class="games">
      <button class="gcard hoops" data-act="hoops">
        <span class="art"><span class="mini-hoop"></span><img src="img/ball.svg" alt=""></span>
        <span class="gname">${tapper ? 'Letter Hoops' : 'Typing Hoops'}</span>
        <span class="gsub">${tapper ? 'Find the letter, make the shot' : 'Type to shoot'}</span>
      </button>
      <div class="gcard soon spell" aria-disabled="true">
        <span class="art">🐝</span><span class="gname">Spelling Bee</span><span class="badge">Coming soon</span>
      </div>
      <div class="gcard soon math" aria-disabled="true">
        <span class="art">🧮</span><span class="gname">Math Dash</span><span class="badge">Coming soon</span>
      </div>
    </div>
  `, 'gamesv');
  fixAvatarBgs();
  on('[data-act="back"]', who);
  on('[data-act="hoops"]', () => levels(id));
}

// ---------- Level map ----------
function levels(id) {
  const p = store.getPlayer(id);
  const track = store.trackOf(p);
  const list = levelsFor(track);
  const h = p.hoops;
  render(`
    <div class="topbar">
      <button class="back" data-act="back" aria-label="Back to games">${BACK}</button>
      <h1 class="title sm">${track === 'tap' ? 'Letter Hoops' : 'Typing Hoops'}</h1>
      <span class="me"><span class="av sm" style="--bg:${avBg(p.avatar)}">${p.avatar}</span></span>
    </div>
    <div class="lvls">
      ${list.map((l, n) => {
        const no = n + 1;
        const locked = no > h.unlocked;
        const cur = no === h.unlocked && !h.stars[no];
        return `<button class="lvl${locked ? ' locked' : ''}${cur ? ' current' : ''}" data-no="${no}" ${locked ? 'aria-disabled="true"' : ''}>
          <span class="num">${locked ? '🔒' : no}</span>
          <span class="lname">${l.name}</span>
          ${locked ? '<span class="stars-sp"></span>' : stars(h.stars[no] || 0)}
        </button>`;
      }).join('')}
    </div>
  `, 'levelsv');
  fixAvatarBgs();
  on('[data-act="back"]', () => games(id));
  on('.lvl', (el) => {
    const no = Number(el.dataset.no);
    if (no > h.unlocked) {
      el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(0)' }], { duration: 300 });
      if (track === 'tap') say('Get two stars on the level before to unlock this one!');
      return;
    }
    play(id, no);
  });
  app.querySelector('.lvl.current')?.scrollIntoView({ block: 'center' });
}

// ---------- Play ----------
function play(id, no) {
  const p = store.getPlayer(id);
  const track = store.trackOf(p);
  const level = levelsFor(track)[no - 1];
  render('', 'playv');
  const host = app.querySelector('.screen');
  stopGame = playHoops(host, {
    player: p, level, levelNo: no, track,
    onExit: () => { stopGame = null; levels(id); },
    onDone: (r) => { stopGame = null; results(id, no, r); },
  });
}

// ---------- Results ----------
function results(id, no, r) {
  const p = store.getPlayer(id);
  const track = store.trackOf(p);
  const list = levelsFor(track);
  const res = store.recordRound(p, no, r);
  const canNext = no < list.length && no < p.hoops.unlocked;
  const head = r.stars === 3 ? 'Perfect game!' : r.stars === 2 ? 'Great shooting!' : 'Nice work!';
  const sub = r.stars === 3 ? `You're a superstar, ${esc(p.name)}!` : r.stars === 2 ? `Way to go, ${esc(p.name)}!` : `Every shot makes you better, ${esc(p.name)}. Try again for more stars!`;
  const stats = [
    `<div class="stat"><b>${r.made}/${r.total}</b><span>baskets</span></div>`,
    `<div class="stat"><b>${r.score}</b><span>points</span></div>`,
    r.accuracy != null ? `<div class="stat"><b>${Math.round(r.accuracy * 100)}%</b><span>right keys</span></div>` : '',
    r.wpm ? `<div class="stat"><b>${r.wpm}</b><span>words/min${res.bestWpm ? ' · best!' : ''}</span></div>` : '',
  ].join('');
  render(`
    <div class="card results pop-in">
      ${stars(r.stars, 3, 'big')}
      <h1>${head}</h1>
      <p class="sub">${sub}</p>
      <div class="stats">${stats}</div>
      ${res.unlocked ? `<p class="unlock">🔓 Level ${no + 1} unlocked: <b>${list[no].name}</b></p>` : ''}
      <div class="row">
        <button class="btn btn-blue" data-act="again">Play again</button>
        ${canNext ? '<button class="btn btn-green" data-act="next">Next level</button>' : ''}
      </div>
      <button class="link" data-act="levels">All levels</button>
    </div>
  `, 'resultsv');
  const starEls = app.querySelectorAll('.stars.big i');
  starEls.forEach((el, n) => {
    el.style.setProperty('--d', `${0.25 + n * 0.28}s`);
    if (n < r.stars) setTimeout(() => sfx.star(n), 250 + n * 280);
  });
  setTimeout(() => sfx.cheer(), 250 + r.stars * 280);
  if (track === 'tap') say(`${head} ${r.stars} stars!`);
  on('[data-act="again"]', () => play(id, no));
  on('[data-act="next"]', () => play(id, no + 1));
  on('[data-act="levels"]', () => levels(id));
}

// ---------- Grown-ups ----------
function parents() {
  const ps = store.players();
  const s = store.settings();
  const when = (t) => (t ? new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : 'Not yet');
  render(`
    <div class="topbar"><button class="back" data-act="back" aria-label="Back">${BACK}</button><h1 class="title sm">Grown-ups</h1><span></span></div>
    <div class="card parents">
      <h2>Players</h2>
      ${ps.length ? `<div class="ptable">${ps.map((p) => {
        const track = store.trackOf(p);
        const n = levelsFor(track).length;
        const tricky = track === 'type' ? store.trickyKeys(p) : [];
        return `<div class="prow">
          <span class="av sm" style="--bg:${avBg(p.avatar)}">${p.avatar}</span>
          <div class="pinfo">
            <b>${esc(p.name)}</b> <span class="muted">age ${ageInfo(p.age).label} · ${track === 'tap' ? 'Letter Hoops' : 'Typing Hoops'}</span>
            <div class="facts">
              <span>Level <b>${Math.min(p.hoops.unlocked, n)}</b> of ${n}</span>
              <span><b>${store.totalStars(p)}</b> star${store.totalStars(p) === 1 ? '' : 's'}</span>
              <span><b>${p.hoops.rounds}</b> game${p.hoops.rounds === 1 ? '' : 's'}</span>
              ${p.hoops.bestWpm ? `<span>Best <b>${p.hoops.bestWpm}</b> wpm</span>` : ''}
              <span>Last played <b>${when(p.hoops.last)}</b></span>
            </div>
            ${tricky.length ? `<div class="tricky">Keys to practice: ${tricky.map((k) => `<kbd>${k}</kbd>`).join(' ')}</div>` : ''}
          </div>
          <button class="btn btn-ghost sm" data-del="${p.id}">Remove</button>
        </div>`;
      }).join('')}</div>` : '<p class="muted">No players yet.</p>'}

      <h2>Settings</h2>
      <label class="switch"><input type="checkbox" data-set="sound" ${s.sound ? 'checked' : ''}><span></span>Sound effects</label>
      ${canSpeak() ? `<label class="switch"><input type="checkbox" data-set="voice" ${s.voice ? 'checked' : ''}><span></span>Read-aloud voice (for little ones)</label>` : ''}

      <h2>Privacy</h2>
      <p class="muted">Recess has no accounts, ads or tracking. Names and progress are saved only on this tablet and never sent anywhere. Clearing the browser's data, or removing a player here, erases them.</p>
      <p class="muted">Tip: a Bluetooth keyboard makes Typing Hoops feel like the real thing. Add Recess to the home screen from the browser menu.</p>
    </div>
  `, 'parentsv');
  fixAvatarBgs();
  on('[data-act="back"]', who);
  on('[data-set]', (el) => {
    store.setSetting(el.dataset.set, el.checked);
    setSound(store.settings().sound);
    setVoice(store.settings().voice);
  });
  on('[data-del]', (el) => {
    const p = store.getPlayer(el.dataset.del);
    if (p && confirm(`Remove ${p.name} and all their stars? This can't be undone.`)) {
      store.removePlayer(p.id);
      parents();
    }
  });
}

// ---------- start ----------
store.load();
setSound(store.settings().sound);
setVoice(store.settings().voice);
who();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
