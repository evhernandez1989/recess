// Spelling Bee: hear (and see) a word, spell it with honeycomb tiles or the keyboard.
import { sfx, say, unlockAudio, canSpeak } from './sound.js';
import { shuffle, pick, pickRound, ICON, PRAISE, hud, introCard, keyboardHtml, wiggle, bump, toast, confetti, timers } from './kit.js';

const ROUND = 10;
const AZ = 'abcdefghijklmnopqrstuvwxyz';

const TIPS = {
  first: 'Look at the picture and listen. Tap the letter it starts with!',
  copy: 'Tap the letters in order to spell the word.',
  tiles: 'Listen to the word, then tap the letters to spell it. Stuck? Tap the eye to peek.',
  keys: 'Listen, then type the word. Tap the speaker to hear it again, or the eye to peek.',
};

export function playSpell(root, { level, levelNo, track, onExit, onDone }) {
  const tap = track === 'tap';
  const mode = level.mode;
  const items = pickRound(level.items, ROUND);
  const peekable = mode === 'tiles' || mode === 'keys';

  root.innerHTML = `
  <section class="play spell mode-${mode}">
    ${hud({ levelNo, levelName: level.name, extra: `
      ${peekable ? `<button class="icon-btn" data-act="peek" aria-label="Peek at the word">${ICON.eye}</button>` : ''}
      ${canSpeak() ? `<button class="icon-btn" data-act="speak" aria-label="Hear it again">${ICON.speak}</button>` : ''}` })}
    <div class="meadow">
      <div class="cue">
        <div class="pic" aria-live="polite"></div>
        <p class="sentence" hidden></p>
      </div>
      <div class="slots" aria-label="Your spelling"></div>
      <div class="hexes" role="group" aria-label="Letters"></div>
      <div class="bee" aria-hidden="true">🐝</div>
      <div class="toast" aria-live="assertive"></div>
    </div>
    ${mode === 'keys' ? keyboardHtml() : ''}
    <div class="overlay"></div>
  </section>`;

  const $ = (s) => root.querySelector(s);
  const meadow = $('.meadow');
  const pic = $('.pic');
  const sentenceEl = $('.sentence');
  const slotsEl = $('.slots');
  const hexes = $('.hexes');
  const bee = $('.bee');
  const toastEl = $('.toast');
  const overlay = $('.overlay');
  const dots = [...root.querySelectorAll('.dots li')];
  const keyEls = {};
  root.querySelectorAll('.key').forEach((k) => { keyEls[k.dataset.k] = k; });

  const T = timers();
  let dead = false;
  let i = -1, busy = true;
  let word = '', cue = '', pos = 0, missHere = 0, slipped = false;
  let mistakes = 0, peeks = 0, firstTry = 0;
  const missed = [];

  overlay.innerHTML = introCard({ levelNo, name: level.name, tip: TIPS[mode], art: '<span class="big-emoji">🐝</span>' });

  root.addEventListener('pointerdown', onPointer);
  window.addEventListener('keydown', onKey);

  function cleanup() {
    dead = true;
    T.stopAll();
    window.removeEventListener('keydown', onKey);
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  }

  function start() { overlay.hidden = true; T.later(next, 250); }

  function onPointer(e) {
    const btn = e.target.closest('button');
    if (!btn) return;
    unlockAudio();
    e.preventDefault();
    const act = btn.dataset.act;
    if (act === 'exit') { cleanup(); onExit(); return; }
    if (act === 'go') { sfx.tap(); start(); return; }
    if (act === 'speak') { prompt(); return; }
    if (act === 'peek') { peek(); return; }
    if (btn.classList.contains('hex')) { enter(btn.dataset.l, btn); return; }
    if (btn.classList.contains('key')) enter(btn.dataset.k, null);
  }

  function onKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!overlay.hidden) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); unlockAudio(); start(); } return; }
    if (e.key.length !== 1) return;
    const k = e.key.toLowerCase();
    if (k < 'a' || k > 'z') return;
    e.preventDefault();
    unlockAudio();
    if (mode === 'keys') { enter(k, null); return; }
    const tile = [...hexes.querySelectorAll('.hex:not(.used)')].find((h) => h.dataset.l === k);
    if (tile) enter(k, tile);
    else if (!busy) enter(k, null);
  }

  // ---------- each word ----------
  function next() {
    if (dead) return;
    i += 1;
    dots.forEach((d, n) => d.classList.toggle('now', n === i));
    if (i >= ROUND) { finish(); return; }
    [word, cue] = items[i];
    pos = 0; missHere = 0; slipped = false;
    const isEmoji = !/[a-z]/i.test(cue);

    pic.innerHTML = isEmoji ? `<span class="emoji">${cue}</span>` : `<span class="ear">${ICON.speak}</span>`;
    pic.classList.remove('in'); void pic.offsetWidth; pic.classList.add('in');
    if (!isEmoji) {
      const blank = cue.replace(new RegExp(`\\b${word}\\b`, 'i'), '<b>____</b>');
      sentenceEl.innerHTML = blank;
      sentenceEl.hidden = false;
    } else {
      sentenceEl.hidden = true;
    }

    const len = word.length;
    slotsEl.className = `slots${len > 9 ? ' long' : ''}`;
    slotsEl.innerHTML = [...word].map((c, n) => {
      if (mode === 'first' && n > 0) return `<span class="slot given">${c}</span>`;
      if (mode === 'copy') return `<span class="slot ghost" data-g="${c}"></span>`;
      return '<span class="slot"></span>';
    }).join('');
    markNext();

    if (mode !== 'keys') {
      let letters;
      if (mode === 'first') {
        letters = [word[0], ...shuffle([...AZ].filter((c) => c !== word[0])).slice(0, 2)];
      } else {
        const extra = shuffle([...AZ].filter((c) => !word.includes(c))).slice(0, level.extra || 0);
        letters = [...word, ...extra];
      }
      hexes.innerHTML = shuffle(letters).map((c, n) => `<button class="hex in" data-l="${c}" data-n="${n}" aria-label="${c}"><span>${c}</span></button>`).join('');
      hexes.querySelectorAll('.hex').forEach((h) => h.style.setProperty('--d', `${h.dataset.n * 0.04}s`));
    }
    hint(false);
    prompt();
    if (!isEmoji && !canSpeak()) peek(2500, false); // no voice: look, cover, spell
    busy = false;
  }

  function prompt() {
    if (!word) return;
    const isEmoji = !/[a-z]/i.test(cue);
    if (mode === 'first') say(`${word}. What letter does ${word} start with?`);
    else if (mode === 'copy') say(`${word}. Let's spell ${word}!`);
    else if (isEmoji) say(`${word}. Spell ${word}.`);
    else say(`${word}. ${cue} Spell ${word}.`);
  }

  function markNext() {
    slotsEl.querySelectorAll('.slot').forEach((s, n) => s.classList.toggle('next', n === pos));
  }

  function hint(on) {
    hexes.querySelectorAll('.hex').forEach((h) => h.classList.remove('glow'));
    Object.values(keyEls).forEach((k) => k.classList.remove('target'));
    if (!on || pos >= word.length) return;
    const want = word[pos];
    if (mode === 'keys') {
      keyEls[want]?.classList.add('target');
      const s = slotsEl.children[pos];
      s.classList.add('ghost'); s.dataset.g = want;
    } else {
      [...hexes.querySelectorAll('.hex:not(.used)')].find((h) => h.dataset.l === want)?.classList.add('glow');
    }
  }

  function peek(ms = 1500, counts = true) {
    if (busy || !word || !peekable) return;
    if (counts) { peeks += 1; slipped = true; }
    const slots = [...slotsEl.children];
    slots.forEach((s, n) => { if (n >= pos) { s.classList.add('peek'); s.dataset.g = word[n]; } });
    T.later(() => slots.forEach((s) => s.classList.remove('peek')), ms);
  }

  function enter(ch, tile) {
    if (busy || !word) return;
    const want = word[pos];
    if (ch === want) {
      const s = slotsEl.children[pos];
      s.textContent = ch;
      s.classList.remove('ghost', 'peek');
      s.classList.add('filled');
      bump(s, 1.15);
      if (tile) tile.classList.add('used');
      else if (mode !== 'keys') [...hexes.querySelectorAll('.hex:not(.used)')].find((h) => h.dataset.l === ch)?.classList.add('used');
      flashKey(ch, 'ok');
      sfx.key();
      pos += 1;
      if (mode === 'first') pos = word.length;
      missHere = 0;
      hint(false);
      markNext();
      if (pos >= word.length) complete();
    } else {
      mistakes += 1; missHere += 1; slipped = true;
      sfx.oops();
      flashKey(ch, 'bad');
      wiggle(tile || slotsEl.children[pos]);
      if (tap) say(mode === 'first' ? `That's ${ch}. ${word} starts with a different letter.` : 'Try again!');
      if (missHere >= 2) hint(true);
    }
  }

  function flashKey(k, cls) {
    const el = keyEls[k];
    if (!el) return;
    el.classList.remove('ok', 'bad'); void el.offsetWidth; el.classList.add(cls);
    T.later(() => el.classList.remove(cls), 260);
  }

  function complete() {
    busy = true;
    if (!slipped) firstTry += 1; else missed.push(word);
    slotsEl.querySelectorAll('.slot').forEach((s) => { s.classList.add('win'); s.textContent = s.textContent || s.dataset.g || ''; });
    slotsEl.querySelectorAll('.slot.given').forEach((s) => s.classList.add('win'));
    sfx.swish();
    toast(toastEl, slipped ? pick(['Got it!', 'You did it!', 'Nice!']) : pick(['Perfect!', 'Buzz-tastic!', 'Sweet as honey!', 'Bee-autiful!']));
    say(`${pick(PRAISE)} ${word}!`);
    const m = meadow.getBoundingClientRect();
    const sr = slotsEl.getBoundingClientRect();
    confetti(meadow, sr.left - m.left + sr.width / 2, sr.top - m.top + sr.height / 2, 12);
    flyBee();
  }

  function flyBee() {
    const dot = dots[i];
    const b = bee.getBoundingClientRect();
    const d = dot.getBoundingClientRect();
    const dx = d.left + d.width / 2 - (b.left + b.width / 2);
    const dy = d.top + d.height / 2 - (b.top + b.height / 2);
    const anim = bee.animate([
      { transform: 'translate(0,0) scale(1)' },
      { transform: `translate(${dx * 0.4}px, ${dy * 0.4 - 50}px) scale(1.2) rotate(-12deg)`, offset: 0.4 },
      { transform: `translate(${dx}px, ${dy}px) scale(.5)`, opacity: 0.2 },
    ], { duration: 900, easing: 'ease-in-out' });
    anim.finished.then(() => {
      if (dead) return;
      dot.classList.add('made');
      bump(dot, 1.6);
      sfx.pop();
      T.later(next, 450);
    }).catch(() => {});
  }

  function finish() {
    busy = true;
    cleanup();
    const slips = mistakes + peeks;
    const stars = tap ? (slips <= 2 ? 3 : slips <= 5 ? 2 : 1) : (slips <= 1 ? 3 : slips <= 4 ? 2 : 1);
    onDone({
      stars, made: firstTry, total: ROUND, missed,
      extra: [{ v: mistakes, label: mistakes === 1 ? 'oops' : 'oopses' }, ...(peekable ? [{ v: peeks, label: peeks === 1 ? 'peek' : 'peeks' }] : [])],
    });
  }

  return cleanup;
}
