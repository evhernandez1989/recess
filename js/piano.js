// The color piano: learn real songs one glowing key at a time, or play freely.
// Every song here is public domain.
import { sfx, say, unlockAudio, note, midiHz, hush } from './sound.js';
import { hud, introCard, wiggle, toast, confetti, timers, ICON } from './kit.js';

// "E D C:2" → E, D, then C held for 2 beats. C' is the high C.
export const SONGS = {
  buns: { name: 'Hot Cross Buns', notes: 'E D C:2 E D C:2 C:.5 C:.5 C:.5 C:.5 D:.5 D:.5 D:.5 D:.5 E D C:2' },
  mary: { name: 'Mary Had a Little Lamb', notes: 'E D C D E E E:2 D D D:2 E G G:2 E D C D E E E E D D E D C:4' },
  twinkle: { name: 'Twinkle Twinkle Little Star', notes: 'C C G G A A G:2 F F E E D D C:2 G G F F E E D:2 G G F F E E D:2 C C G G A A G:2 F F E E D D C:2' },
  ode: { name: 'Ode to Joy', notes: 'E E F G G F E D C C D E E:1.5 D:.5 D:2 E E F G G F E D C C D E D:1.5 C:.5 C:2' },
  jingle: { name: 'Jingle Bells', notes: 'E E E:2 E E E:2 E G C:1.5 D:.5 E:4 F F F:1.5 F:.5 F E E E:.5 E:.5 E D D E D:2 G:2' },
  row: { name: 'Row, Row, Row Your Boat', notes: 'C:1.5 C:1.5 C D:.5 E:1.5 E D:.5 E F:.5 G:3 C\':.5 C\':.5 C\':.5 G:.5 G:.5 G:.5 E:.5 E:.5 E:.5 C:.5 C:.5 C:.5 G F:.5 E D:.5 C:3' },
  london: { name: 'London Bridge', notes: 'G:1.5 A:.5 G F E F G:2 D E F:2 E F G:2 G:1.5 A:.5 G F E F G:2 D:2 G:2 E C:2' },
};
const KEYS = [
  { m: 60, n: 'C' }, { m: 62, n: 'D' }, { m: 64, n: 'E' }, { m: 65, n: 'F' }, { m: 67, n: 'G' }, { m: 69, n: 'A' }, { m: 71, n: 'B' }, { m: 72, n: "C'" },
];
const BLACK = [{ m: 61, at: 1 }, { m: 63, at: 2 }, { m: 66, at: 4 }, { m: 68, at: 5 }, { m: 70, at: 6 }];
const MIDI = Object.fromEntries(KEYS.map((k) => [k.n, k.m]));
const label = (n) => n.replace("'", '');
export function parseSong(id) {
  return SONGS[id].notes.split(/\s+/).filter(Boolean).map((t) => { const [n, b] = t.split(':'); return { n, m: MIDI[n], beats: Number(b || 1) }; });
}

function pianoHtml(letters) {
  return `<div class="piano" role="group" aria-label="Piano">
    ${KEYS.map((k) => `<button class="pkey w k-${label(k.n)}${k.n === "C'" ? ' hi' : ''}" data-m="${k.m}" aria-label="${label(k.n)}"><span>${letters ? label(k.n) : ''}</span></button>`).join('')}
    ${BLACK.map((b) => `<button class="pkey b at${b.at}" data-m="${b.m}" aria-label="black key"></button>`).join('')}
  </div>`;
}
const keyEl = (root, m) => root.querySelector(`.pkey[data-m="${m}"]`);
function flash(el) { if (!el) return; el.classList.remove('down'); void el.offsetWidth; el.classList.add('down'); }

// Play a song (or part of it) with the keys lighting up. Returns its length in seconds.
function perform(root, notes, T, beat = 0.42) {
  let t = 0;
  notes.forEach((x) => {
    note(midiHz(x.m), { when: t, dur: x.beats * beat * 0.95 });
    const at = t;
    T.later(() => flash(keyEl(root, x.m)), at * 1000);
    t += x.beats * beat;
  });
  return t;
}

export function playSong(root, { level, levelNo, track, onExit, onDone }, { cls = '' } = {}) {
  const notes = parseSong(level.song);
  const letters = track !== 'tap';
  const firstPhrase = notes.slice(0, Math.max(3, notes.findIndex((x, k) => k > 1 && x.beats >= 2) + 1));
  root.innerHTML = `
  <section class="play songplay ${cls}">
    ${hud({ levelNo, levelName: level.name, dots: 0 })}
    <div class="songboard">
      <p class="ask" aria-live="polite"></p>
      <div class="noteroad" aria-hidden="true"></div>
      <div class="toast" aria-live="assertive"></div>
      <div class="songbtns"><button class="btn btn-blue" data-act="demo">🎧 Listen</button></div>
    </div>
    ${pianoHtml(letters)}
    <div class="overlay"></div>
  </section>`;
  const $ = (s) => root.querySelector(s);
  const ask = $('.ask'), road = $(".noteroad"), toastEl = $('.toast'), overlay = $('.overlay'), board = $('.songboard');
  const T = timers();
  let dead = false, busy = true, i = 0, mistakes = 0, firstTry = 0, missHere = 0;

  overlay.innerHTML = introCard({ levelNo, name: SONGS[level.song].name, tip: level.tip, art: '<span class="big-emoji">🎹</span>' });
  if (track === 'tap') T.later(() => say(level.tip), 300);
  root.addEventListener('pointerdown', onPointer);

  function cleanup() { dead = true; T.stopAll(); hush(); if ('speechSynthesis' in window) speechSynthesis.cancel(); }
  function drawRoad() {
    road.innerHTML = notes.slice(i, i + 9).map((x, k) => `<span class="bub k-${label(x.n)}${k === 0 ? ' now' : ''}${x.beats >= 2 ? ' long' : ''}">${letters ? label(x.n) : ''}</span>`).join('');
    root.querySelectorAll('.pkey.glow').forEach((el) => el.classList.remove('glow'));
    if (i < notes.length) keyEl(root, notes[i].m)?.classList.add('glow');
  }
  function demo(part, then) {
    busy = true;
    root.querySelectorAll('.pkey.glow').forEach((el) => el.classList.remove('glow'));
    hush();
    const len = perform(root, part, T);
    T.later(() => { if (dead) return; busy = false; drawRoad(); then?.(); }, len * 1000 + 300);
  }
  function start() {
    overlay.hidden = true;
    ask.textContent = 'Listen first…';
    say('Listen first!');
    T.later(() => demo(firstPhrase, () => { ask.textContent = 'Your turn! Tap the glowing key.'; if (track === 'tap') say('Your turn! Tap the glowing key.'); }), 900);
  }

  function onPointer(e) {
    const btn = e.target.closest('button');
    if (!btn) return;
    unlockAudio();
    e.preventDefault();
    const act = btn.dataset.act;
    if (act === 'exit') { cleanup(); onExit(); return; }
    if (act === 'go') { sfx.tap(); start(); return; }
    if (act === 'demo') { if (!busy) demo(notes.slice(i, i + 8)); return; }
    if (act === 'skip') { finish(); return; }
    if (btn.dataset.m == null) return;
    const m = Number(btn.dataset.m);
    flash(btn);
    if (busy || i >= notes.length) { note(midiHz(m), { dur: 0.5 }); return; }
    const want = notes[i];
    note(midiHz(m), { dur: Math.max(0.35, want.beats * 0.4) });
    if (m === want.m) {
      if (missHere === 0) firstTry += 1;
      missHere = 0;
      i += 1;
      if (i >= notes.length) { done(); return; }
      drawRoad();
      return;
    }
    mistakes += 1; missHere += 1;
    wiggle(keyEl(root, want.m));
  }

  function done() {
    busy = true;
    drawRoad();
    ask.textContent = 'You played the whole song! Listen to it…';
    say('You did it! Listen to your song!');
    const r = board.getBoundingClientRect();
    confetti(board, r.width / 2, r.height / 2, 30);
    toast(toastEl, '🎉');
    $('.songbtns').innerHTML = '<button class="btn btn-green" data-act="skip">Done ▶</button>';
    T.later(() => { const len = perform(root, notes, T); T.later(finish, len * 1000 + 800); }, 1800);
  }
  function finish() {
    if (dead) return;
    cleanup();
    const stars = mistakes <= 2 ? 3 : mistakes <= 6 ? 2 : 1;
    onDone({ stars, made: firstTry, total: notes.length, missed: mistakes > 2 ? [SONGS[level.song].name] : [], extra: [{ v: mistakes, label: 'wrong keys' }] });
  }
  return cleanup;
}

// Free play: just a piano, with the note name popping up.
export function freePiano(root, { track, onExit }) {
  root.innerHTML = `
  <section class="play songplay free">
    <header class="hud"><button class="icon-btn" data-act="exit" aria-label="Back">${ICON.home}</button><div class="hud-title"><b>🎹</b><span>Free play</span></div></header>
    <div class="songboard"><p class="bignote" aria-live="polite">Play anything!</p>
      <div class="songbtns">${Object.entries(SONGS).map(([id, s]) => `<button class="btn btn-blue sm" data-song="${id}">${s.name}</button>`).join('')}</div></div>
    ${pianoHtml(track !== 'tap')}
  </section>`;
  const big = root.querySelector('.bignote');
  const T = timers();
  function onPointer(e) {
    const btn = e.target.closest('button');
    if (!btn) return;
    unlockAudio();
    e.preventDefault();
    if (btn.dataset.act === 'exit') { cleanup(); onExit(); return; }
    if (btn.dataset.song) { T.stopAll(); hush(); big.textContent = `🎧 ${SONGS[btn.dataset.song].name}`; perform(root, parseSong(btn.dataset.song), T); return; }
    if (btn.dataset.m == null) return;
    const m = Number(btn.dataset.m);
    flash(btn);
    note(midiHz(m), { dur: 0.7 });
    const k = KEYS.find((x) => x.m === m);
    big.textContent = k ? label(k.n) : '♯ ♭';
    big.className = `bignote k-${k ? label(k.n) : 'b'}`;
  }
  function cleanup() { T.stopAll(); hush(); root.removeEventListener('pointerdown', onPointer); }
  root.addEventListener('pointerdown', onPointer);
  return cleanup;
}
