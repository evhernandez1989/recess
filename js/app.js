import * as store from './store.js';
import { AGES, ageInfo, levelsFor } from './levels.js';
import { sfx, say, setSound, setVoice, setVoiceChoice, voices, currentVoice, unlockAudio, canSpeak, soundInfo, speechTest } from './sound.js';
import { playHoops } from './hoops.js';
import { playSpell } from './spell.js';
import { SPELL_TAP, SPELL_TYPE, SPELL_START } from './spelling-data.js';
import { playMath, MATH_TAP, MATH_TYPE, MATH_START } from './math.js';
import { playCircuit, CIRCUIT_TAP, CIRCUIT_LEVELS } from './circuit.js';
import { playNumber, NUMBER_LEVELS, NUMBER_START, NUMBER_TAP } from './number.js';
import { playGears, GEAR_TAP, GEAR_LEVELS, GEAR_START } from './gears.js';
import { playSpanish, SPANISH_TAP, SPANISH_TYPE, SPANISH_START } from './spanish.js';
import { playQuiz } from './quiz.js';
import { READ_LEVELS, READ_START } from './read.js';
import { CASTLE_LEVELS, CASTLE_START, castleReward, ownsLevel, dressUp, giftHtml } from './castle.js';
import { TEA_LEVELS, TEA_START } from './tea.js';
import { BALL_LEVELS, BALL_START, playBall } from './ball.js';
import { MUSIC_TAP, MUSIC_TYPE, MUSIC_START } from './music.js';
import { playSong, freePiano } from './piano.js';
import { playPhoto, showAlbum, deletePlayerPhotos, PHOTO_TAP, PHOTO_TYPE, PHOTO_START } from './photo.js';

const GAMES = {
  hoops: {
    title: (t) => (t === 'tap' ? 'Letter Hoops' : 'Typing Hoops'),
    sub: (t) => (t === 'tap' ? 'Find the letter, make the shot' : 'Type to shoot'),
    levels: (t) => levelsFor(t), start: (age) => ageInfo(age).start, play: playHoops,
    noun: 'baskets', good: 'Great shooting!', bestLabel: 'words/min', practice: 'Keys to practice',
  },
  spell: {
    title: () => 'Spelling Bee',
    sub: (t) => (t === 'tap' ? 'Letters and first words' : 'Hear it, spell it'),
    levels: (t) => (t === 'tap' ? SPELL_TAP : SPELL_TYPE), start: (age) => SPELL_START[age] || 1, play: playSpell,
    noun: 'right first try', good: 'Great spelling!', practice: 'Words to practice',
  },
  math: {
    title: () => 'Math Dash',
    sub: (t) => (t === 'tap' ? 'Count and add' : 'Race to the finish'),
    levels: (t) => (t === 'tap' ? MATH_TAP : MATH_TYPE), start: (age) => MATH_START[age] || 1, play: playMath,
    noun: 'right first try', good: 'Speedy math!', bestLabel: 'points', practice: 'Facts to practice',
  },
  circuit: {
    title: () => 'Circuit Lab', sub: () => 'Wire it up, light it up',
    levels: (t) => (t === 'tap' ? CIRCUIT_TAP : CIRCUIT_LEVELS), start: () => 1, play: playCircuit,
    noun: 'right first try', good: 'Nice wiring!', practice: 'Circuits to practice',
  },
  number: {
    title: () => 'Number Lab', sub: (t) => (t === 'tap' ? 'Partners, sharing, patterns' : 'Primes, factors and codes'),
    levels: (t) => (t === 'tap' ? NUMBER_TAP : NUMBER_LEVELS), start: (age) => NUMBER_START[age] || 1,
    play: (root, o) => (o.level.quiz ? playQuiz(root, o, { cls: 'numquiz' }) : playNumber(root, o)),
    noun: 'right first try', good: 'Math whiz!', practice: 'Ideas to practice',
  },
  gears: {
    title: () => 'Gear Works', sub: (t) => (t === 'tap' ? 'Which way? Fast or slow?' : 'Speed, strength and spin'),
    levels: (t) => (t === 'tap' ? GEAR_TAP : GEAR_LEVELS), start: (age) => GEAR_START[age] || 1, play: playGears,
    noun: 'right first try', good: 'Smooth engineering!', practice: 'Gear setups to practice',
  },
  spanish: {
    title: () => '¡Hola! Spanish', sub: () => 'Palabras y frases',
    levels: (t) => (t === 'tap' ? SPANISH_TAP : SPANISH_TYPE), start: (age) => SPANISH_START[age] || 1, play: playSpanish,
    noun: 'right first try', good: '¡Muy bien!', practice: 'Words to practice',
  },
  read: {
    title: () => 'Read with Me', sub: () => 'Sounds, words, sentences', ages: ['3-5', '6-8'],
    levels: () => READ_LEVELS, start: (age) => READ_START[age] || 1,
    play: (root, o) => playQuiz(root, o, { cls: 'readquiz', praise: ['Yes!', 'Great reading!', 'You got it!', 'Super!'] }),
    noun: 'right first try', good: 'Great reading!', practice: 'Words to practice',
  },
  castle: {
    title: () => 'Unicorn Castle', sub: () => 'Read to dress up the princess', ages: ['3-5', '6-8'],
    levels: () => CASTLE_LEVELS, start: (age) => CASTLE_START[age] || 1,
    play: (root, o) => playQuiz(root, o, { cls: 'castlequiz', praise: ['Sparkly!', 'Magical!', 'You got it!', 'Royal reading!'] }),
    reward: (no) => castleReward(no), room: dressUp, roomLabel: '👗 Dress-up',
    noun: 'right first try', good: 'Magical reading!', practice: 'Words to practice',
  },
  tea: {
    title: () => 'Royal Tea Party', sub: () => 'Count, share and add treats', ages: ['3-5', '6-8'],
    levels: () => TEA_LEVELS, start: (age) => TEA_START[age] || 1,
    play: (root, o) => playQuiz(root, o, { cls: 'teaquiz', praise: ['Delightful!', 'Yes!', 'Splendid!', 'You got it!'] }),
    reward: (no) => castleReward(no, 'tea'), room: dressUp, roomLabel: '👗 Dress-up',
    noun: 'right first try', good: 'A perfect party!', practice: 'Problems to practice',
  },
  ball: {
    title: () => 'Royal Ball', sub: () => 'Dance to the beat', ages: ['3-5', '6-8'],
    levels: () => BALL_LEVELS, start: (age) => BALL_START[age] || 1,
    play: (root, o) => (o.level.song ? playSong(root, o, { cls: 'ballsong' }) : playBall(root, o)),
    reward: (no) => castleReward(no, 'ball'), room: dressUp, roomLabel: '👗 Dress-up',
    noun: 'right', good: 'What a dancer!', practice: 'Songs to practice',
  },
  music: {
    title: () => 'Music Room', sub: (t) => (t === 'tap' ? 'High, low, loud, soft' : 'Notes, rhythm and chords'),
    levels: (t) => (t === 'tap' ? MUSIC_TAP : MUSIC_TYPE), start: (age) => MUSIC_START[age] || 1,
    play: (root, o) => (o.level.song ? playSong(root, o) : playQuiz(root, o, { cls: 'musicquiz', praise: ['Yes!', 'Great ears!', 'You got it!', 'Bravo!'] })),
    room: freePiano, roomLabel: '🎹 Free play',
    noun: 'right first try', good: 'Bravo!', practice: 'Things to practice',
  },
  photo: {
    title: () => 'Photo Class', sub: () => 'Learn to shoot like a pro',
    levels: (t) => (t === 'tap' ? PHOTO_TAP : PHOTO_TYPE), start: (age) => PHOTO_START[age] || 1, play: playPhoto, album: showAlbum,
    noun: 'photos taken', good: 'Great shooting!', practice: 'Lessons',
  },
};
// A game can be limited to some age bands (Read with Me is for 3–8).
const shows = (G, p) => !G.ages || G.ages.includes(p.age);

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
          <span class="av" data-bg="${avBg(p.avatar)}">${p.avatar}</span>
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

// CSP-friendly: colors ride in data-bg and are applied as CSS variables from JS.
function fixAvatarBgs() {
  app.querySelectorAll('[data-bg]').forEach((el) => el.style.setProperty('--bg', el.dataset.bg));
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
        ${AVATARS.map(([a, bg]) => `<button class="avpick${a === st.avatar ? ' sel' : ''}" data-av="${a}" data-bg="${bg}" aria-label="${a}">${a}</button>`).join('')}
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
  const track = store.trackOf(p);
  render(`
    <div class="topbar">
      <button class="back" data-act="back" aria-label="Switch player">${BACK}</button>
      <div class="me"><span class="av sm" data-bg="${avBg(p.avatar)}">${p.avatar}</span><h1 class="title sm">Hi, ${esc(p.name)}!</h1></div>
      <span class="pmeta big">${STAR}<b>${store.totalStars(p)}</b></span>
    </div>
    <div class="games">
      ${shows(GAMES.read, p) ? `<button class="gcard read" data-game="read">
        <span class="art"><span class="gbook">📖</span><span class="gabc">abc</span></span>
        <span class="gname">Read with Me</span>
        <span class="gsub">${GAMES.read.sub()}</span>
      </button>` : ''}
      ${shows(GAMES.castle, p) ? `<button class="gcard castle" data-game="castle">
        <span class="art"><span class="guni">🦄</span><span class="gcrown">👑</span></span>
        <span class="gname">Unicorn Castle</span>
        <span class="gsub">${GAMES.castle.sub()}</span>
      </button>` : ''}
      ${shows(GAMES.tea, p) ? `<button class="gcard tea" data-game="tea">
        <span class="art"><span class="gcup">☕</span><span class="gcake">🧁</span></span>
        <span class="gname">Royal Tea Party</span>
        <span class="gsub">${GAMES.tea.sub()}</span>
      </button>` : ''}
      ${shows(GAMES.ball, p) ? `<button class="gcard royal" data-game="ball">
        <span class="art"><span class="gdance">👸</span><span class="gnotes">🎶</span></span>
        <span class="gname">Royal Ball</span>
        <span class="gsub">${GAMES.ball.sub()}</span>
      </button>` : ''}
      <button class="gcard hoops" data-game="hoops">
        <span class="art"><span class="mini-hoop"></span><img src="img/ball.svg" alt=""></span>
        <span class="gname">${GAMES.hoops.title(track)}</span>
        <span class="gsub">${GAMES.hoops.sub(track)}</span>
      </button>
      <button class="gcard spell" data-game="spell">
        <span class="art"><span class="comb"></span><span class="gbee">🐝</span></span>
        <span class="gname">Spelling Bee</span>
        <span class="gsub">${GAMES.spell.sub(track)}</span>
      </button>
      <button class="gcard math" data-game="math">
        <span class="art"><span class="gcar">🏎️</span><span class="gflag">🏁</span></span>
        <span class="gname">Math Dash</span>
        <span class="gsub">${GAMES.math.sub(track)}</span>
      </button>
      ${shows(GAMES.circuit, p) ? `<button class="gcard circuit" data-game="circuit">
        <span class="art"><span class="gbulb">💡</span><span class="gbolt">⚡</span></span>
        <span class="gname">Circuit Lab</span>
        <span class="gsub">${GAMES.circuit.sub()}</span>
      </button>` : ''}
      ${shows(GAMES.number, p) ? `<button class="gcard number" data-game="number">
        <span class="art"><span class="gnum">7</span><span class="gnum2">13</span><span class="gnum3">2</span></span>
        <span class="gname">Number Lab</span>
        <span class="gsub">${GAMES.number.sub(track)}</span>
      </button>` : ''}
      ${shows(GAMES.gears, p) ? `<button class="gcard gears" data-game="gears">
        <span class="art"><span class="ggear">⚙️</span><span class="ggear2">⚙️</span></span>
        <span class="gname">Gear Works</span>
        <span class="gsub">${GAMES.gears.sub(track)}</span>
      </button>` : ''}
      <button class="gcard music" data-game="music">
        <span class="art"><span class="gpiano">🎹</span><span class="gnote">🎵</span></span>
        <span class="gname">Music Room</span>
        <span class="gsub">${GAMES.music.sub(track)}</span>
      </button>
      <button class="gcard photo" data-game="photo">
        <span class="art"><span class="gcam">📷</span><span class="gspark">✨</span></span>
        <span class="gname">Photo Class</span>
        <span class="gsub">${GAMES.photo.sub()}</span>
      </button>
      <button class="gcard spanish" data-game="spanish">
        <span class="art"><span class="gtalk">💬</span><span class="ghola">¡Hola!</span></span>
        <span class="gname">¡Hola! Spanish</span>
        <span class="gsub">${GAMES.spanish.sub()}</span>
      </button>
    </div>
  `, 'gamesv');
  fixAvatarBgs();
  on('[data-act="back"]', who);
  on('.gcard[data-game]', (el) => levels(id, el.dataset.game));
}

// ---------- Level map ----------
function levels(id, game) {
  const p = store.getPlayer(id);
  const track = store.trackOf(p);
  const G = GAMES[game];
  const list = G.levels(track);
  const h = store.prog(p, game, G.start(p.age));
  render(`
    <div class="topbar">
      <button class="back" data-act="back" aria-label="Back to games">${BACK}</button>
      <h1 class="title sm">${G.title(track)}</h1>
      <span class="me"><span class="av sm" data-bg="${avBg(p.avatar)}">${p.avatar}</span></span>
    </div>
    <div class="lvls g-${game}">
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
    ${G.album ? '<div class="albumrow"><button class="btn btn-blue" data-act="album">📷 My photos</button></div>' : ''}
    ${G.room ? `<div class="albumrow"><button class="btn btn-pink" data-act="room">${G.roomLabel}</button></div>` : ''}
  `, 'levelsv');
  fixAvatarBgs();
  on('[data-act="back"]', () => games(id));
  on('[data-act="room"]', () => room(id, game));
  on('[data-act="album"]', () => { render('', 'playv'); G.album(app.querySelector('.screen'), { player: p, onExit: () => levels(id, game) }); });
  on('.lvl', (el) => {
    const no = Number(el.dataset.no);
    if (no > h.unlocked) {
      el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(0)' }], { duration: 300 });
      if (track === 'tap') say('Get two stars on the level before to unlock this one!');
      return;
    }
    play(id, game, no);
  });
  app.querySelector('.lvl.current')?.scrollIntoView({ block: 'center' });
}

// ---------- Play ----------
function play(id, game, no) {
  const p = store.getPlayer(id);
  const track = store.trackOf(p);
  const G = GAMES[game];
  const level = G.levels(track)[no - 1];
  render('', 'playv');
  const host = app.querySelector('.screen');
  stopGame = G.play(host, {
    player: p, level, levelNo: no, track,
    onExit: () => { stopGame = null; levels(id, game); },
    onDone: (r) => {
      stopGame = null;
      if (game === 'hoops') {
        r.best = r.wpm;
        r.extra = [{ v: r.score, label: 'points' }];
        if (r.accuracy != null) r.extra.push({ v: `${Math.round(r.accuracy * 100)}%`, label: 'right keys' });
        if (r.wpm) r.extra.push({ v: r.wpm, label: 'words/min' });
      }
      results(id, game, no, r);
    },
  });
}

// ---------- Dress-up (Unicorn Castle) ----------
function room(id, game) {
  const p = store.getPlayer(id);
  render('', 'playv');
  stopGame = GAMES[game].room(app.querySelector('.screen'), {
    player: p, track: store.trackOf(p),
    onExit: () => { stopGame = null; levels(id, game); },
  });
}

// ---------- Results ----------
function results(id, game, no, r) {
  const p = store.getPlayer(id);
  const track = store.trackOf(p);
  const G = GAMES[game];
  const list = G.levels(track);
  const had = G.reward && ownsLevel(store.prog(p, game), no);
  const res = store.recordRound(p, game, no, list.length, r);
  const gift = G.reward && !had && ownsLevel(store.prog(p, game), no) ? G.reward(no) : null;
  const canNext = no < list.length && no < store.prog(p, game).unlocked;
  const head = r.stars === 3 ? 'Perfect game!' : r.stars === 2 ? G.good : 'Nice work!';
  const sub = r.stars === 3 ? `You're a superstar, ${esc(p.name)}!` : r.stars === 2 ? `Way to go, ${esc(p.name)}!` : `Practice makes you better, ${esc(p.name)}. Try again for more stars!`;
  const stats = [
    `<div class="stat"><b>${r.made}/${r.total}</b><span>${G.noun}</span></div>`,
    ...(r.extra || []).map((x) => `<div class="stat"><b>${x.v}</b><span>${x.label}${res.best && x.label === G.bestLabel ? ' · best!' : ''}</span></div>`),
  ].join('');
  render(`
    <div class="card results pop-in">
      ${stars(r.stars, 3, 'big')}
      <h1>${head}</h1>
      <p class="sub">${sub}</p>
      <div class="stats">${stats}</div>
      ${gift ? `<div class="gift pop-in">${giftHtml(gift)}<p>New for Dress-up: <b>${gift.name}</b>!</p><button class="btn btn-pink" data-act="room">Try it on</button></div>` : ''}
      ${res.unlocked ? `<p class="unlock">🔓 Level ${no + 1} unlocked: <b>${list[no].name}</b></p>` : ''}
      <div class="row">
        <button class="btn btn-blue" data-act="again">Play again</button>
        ${canNext ? '<button class="btn btn-green" data-act="next">Next level</button>' : ''}
      </div>
      <button class="link" data-act="levels">All levels</button>
    </div>
  `, 'resultsv');
  app.querySelectorAll('.sw[data-c]').forEach((el) => el.style.setProperty('--c', el.dataset.c));
  const starEls = app.querySelectorAll('.stars.big i');
  starEls.forEach((el, n) => {
    el.style.setProperty('--d', `${0.25 + n * 0.28}s`);
    if (n < r.stars) setTimeout(() => sfx.star(n), 250 + n * 280);
  });
  setTimeout(() => sfx.cheer(), 250 + r.stars * 280);
  if (track === 'tap' || gift) say(`${head} ${r.stars} stars!${gift ? ` You won a ${gift.name}!` : ''}`);
  on('[data-act="room"]', () => room(id, game));
  on('[data-act="again"]', () => play(id, game, no));
  on('[data-act="next"]', () => play(id, game, no + 1));
  on('[data-act="levels"]', () => levels(id, game));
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
        const rows = Object.entries(GAMES).map(([g, G]) => {
          const pr = p.progress?.[g];
          if (!pr || !pr.rounds) return '';
          const n = G.levels(track).length;
          const st = store.totalStars(p, g);
          const tricky = g === 'hoops' ? (track === 'type' ? store.trickyKeys(p).map((k) => `<kbd>${k}</kbd>`) : []) : store.trickyItems(p, g).map((k) => `<kbd>${esc(k)}</kbd>`);
          return `<div class="grow"><b class="gtitle">${G.title(track)}</b>
            <span>Level <b>${Math.min(pr.unlocked, n)}</b> of ${n}</span>
            <span><b>${st}</b> star${st === 1 ? '' : 's'}</span>
            <span><b>${pr.rounds}</b> game${pr.rounds === 1 ? '' : 's'}</span>
            ${pr.best && G.bestLabel ? `<span>Best <b>${pr.best}</b> ${G.bestLabel}</span>` : ''}
            ${tricky.length ? `<div class="tricky">${G.practice}: ${tricky.join(' ')}</div>` : ''}</div>`;
        }).join('');
        return `<div class="prow">
          <span class="av sm" data-bg="${avBg(p.avatar)}">${p.avatar}</span>
          <div class="pinfo">
            <b>${esc(p.name)}</b> <span class="muted">age ${ageInfo(p.age).label} · last played ${when(store.lastPlayed(p))}</span>
            ${rows || '<div class="facts"><span>No games yet</span></div>'}
          </div>
          <button class="btn btn-ghost sm" data-del="${p.id}">Remove</button>
        </div>`;
      }).join('')}</div>` : '<p class="muted">No players yet.</p>'}

      <h2>Settings</h2>
      <label class="switch"><input type="checkbox" data-set="sound" ${s.sound ? 'checked' : ''}><span></span>Sound effects</label>
      ${canSpeak() ? `<label class="switch"><input type="checkbox" data-set="voice" ${s.voice ? 'checked' : ''}><span></span>Read-aloud voice (for little ones)</label>
      <div class="voicebox">
        <label class="vlabel" for="vpick">Voice</label>
        <div class="vrow">
          <select id="vpick" class="vpick"></select>
          <button class="btn btn-ghost sm" data-act="tryvoice">▶ Try it</button>
        </div>
        <label class="switch"><input type="checkbox" data-set="slow" ${s.slow ? 'checked' : ''}><span></span>Speak slower</label>
        <p class="muted vnote">Voices come from the tablet itself, so the list differs on each device. Recess picks the most natural one; choose another here if you like it better.</p>
      </div>` : ''}

      <h2>Sound check</h2>
      <p class="muted">Quiet voice on a phone or tablet? Tap these and read what it says below.</p>
      <div class="chkrow">
        <button class="btn btn-ghost sm" data-act="chk-beep">🔔 Beep</button>
        <button class="btn btn-ghost sm" data-act="chk-own">🗣️ Device's own voice</button>
        <button class="btn btn-ghost sm" data-act="chk-recess">🗣️ Recess voice</button>
      </div>
      <pre class="chklog" aria-live="polite"></pre>

      <h2>Privacy</h2>
      <p class="muted">Recess has no accounts, ads or tracking. Names, progress and Photo Class pictures are saved only in this browser on this tablet and never sent anywhere. Clearing the browser's data, or removing a player here, erases them.</p>
      <p class="muted">Tip: a Bluetooth keyboard makes Typing Hoops and the harder Spelling Bee levels feel like the real thing. Add Recess to the home screen from the browser menu.</p>
    </div>
  `, 'parentsv');
  fixAvatarBgs();
  const chk = app.querySelector('.chklog');
  const log = (t) => { chk.textContent += `${t}\n`; };
  const info = () => { chk.textContent = `${soundInfo().join('\n')}\n\n`; };
  info();
  on('[data-act="chk-beep"]', () => { unlockAudio(); info(); sfx.cheer(); log('🔔 Played a beep. Heard it? Then sound works.'); });
  on('[data-act="chk-own"]', () => { unlockAudio(); info(); speechTest(false, log); });
  on('[data-act="chk-recess"]', () => { unlockAudio(); info(); speechTest(true, log); });
  on('[data-act="back"]', who);
  on('[data-set]', (el) => {
    store.setSetting(el.dataset.set, el.checked);
    applySettings();
    if (el.dataset.set === 'slow') say(TRY_LINE, true);
  });
  const vp = document.getElementById('vpick');
  if (vp) {
    const fill = () => {
      const list = voices();
      const cur = store.settings().voiceName;
      vp.innerHTML = `<option value="">Automatic${list[0] ? ` (${esc(voiceLabel(list[0]))})` : ''}</option>` +
        list.map((v) => `<option value="${esc(v.name)}"${v.name === cur ? ' selected' : ''}>${esc(voiceLabel(v))}</option>`).join('');
      vp.disabled = !list.length;
    };
    fill();
    speechSynthesis.addEventListener?.('voiceschanged', fill);
    vp.addEventListener('change', () => { store.setSetting('voiceName', vp.value); applySettings(); say(TRY_LINE, true); });
    on('[data-act="tryvoice"]', () => say(TRY_LINE, true));
  }
  on('[data-del]', (el) => {
    const p = store.getPlayer(el.dataset.del);
    if (p && confirm(`Remove ${p.name} and all their stars? This can't be undone.`)) {
      store.removePlayer(p.id);
      deletePlayerPhotos(p.id);
      parents();
    }
  });
}

function applySettings() {
  const st = store.settings();
  setSound(st.sound);
  setVoice(st.voice);
  setVoiceChoice(st.voiceName, st.slow);
}

const TRY_LINE = 'Hi! Let\'s spell rainbow. R, A, I, N, B, O, W. Great job!';

// "Microsoft Aria Online (Natural) - English (United States)" → "Aria · US"
function voiceLabel(v) {
  const name = v.name.replace(/^(Microsoft|Google|Apple|Amazon)\s+/i, '').replace(/\s*-\s*English.*$/i, '')
    .replace(/\s*\((Natural|Enhanced|Premium)\)/i, '').replace(/\s+Online/i, '').replace(/\s*\(English.*\)$/i, '').trim();
  const region = (v.lang.split(/[-_]/)[1] || '').toUpperCase();
  return `${name}${region ? ` · ${region}` : ''}${/natural|neural|premium|enhanced/i.test(v.name) ? ' ★' : ''}`;
}

// ---------- start ----------
store.load();
applySettings();
who();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
