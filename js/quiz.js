// A picture quiz for little ones: every question is spoken, every answer is a
// big picture button, and a speaker button says it again. Used by Read with Me
// and the ages 3–5 Number Lab.
import { sfx, say, unlockAudio, speaking, hush } from './sound.js';
import { hud, introCard, pick, wiggle, toast, confetti, timers, ICON } from './kit.js';

// A level gives make(i) → { say, text?, show?, play?, opts: [{ v, html, label? }], answer, why?, win?, label }
// play() makes a sound for music questions; it waits until the voice is done.
export function playQuiz(root, { level, levelNo, track, onExit, onDone }, { cls = '', praise = ['Yes!', 'You got it!', 'Great job!', 'Super!'] } = {}) {
  const ROUND = level.round || 6;
  const items = [...Array(ROUND).keys()].map((i) => level.make(i));

  root.innerHTML = `
  <section class="play quiz ${cls}">
    ${hud({ levelNo, levelName: level.name, dots: ROUND })}
    <div class="qboard">
      <div class="qask"><button class="icon-btn sayit" data-act="say" aria-label="Say it again">${ICON.speak}</button><p class="ask" aria-live="polite"></p></div>
      <div class="qshow"></div>
      <div class="qopts" role="group"></div>
      <p class="why" aria-live="polite"></p>
      <div class="toast" aria-live="assertive"></div>
    </div>
    <div class="overlay"></div>
  </section>`;

  const $ = (s) => root.querySelector(s);
  const ask = $('.ask'), showEl = $('.qshow'), opts = $('.qopts'), why = $('.why'), toastEl = $('.toast'), overlay = $('.overlay'), board = $('.qboard');
  const dots = [...root.querySelectorAll('.dots li')];
  const T = timers();
  let dead = false, busy = true, i = -1, cur = null, missHere = 0, firstTry = 0, mistakes = 0;
  const missed = [];

  const art = /^</.test(level.art) ? level.art : `<span class="big-emoji">${level.art}</span>`;
  overlay.innerHTML = introCard({ levelNo, name: level.name, tip: level.tip, art });
  if (track === 'tap') T.later(() => say(level.tip), 300);
  root.addEventListener('pointerdown', onPointer);

  function cleanup() { dead = true; T.stopAll(); hush(); if ('speechSynthesis' in window) speechSynthesis.cancel(); }
  // Let the voice finish before a music clip, so they don't talk over each other.
  function afterSpeech(fn) {
    let waited = 0;
    const check = () => { if (dead) return; if (speaking() && waited < 9000) { waited += 120; T.later(check, 120); } else fn(); };
    T.later(check, 350);
  }
  function listen() { if (cur?.play) { hush(); cur.play(); } }
  function start() { overlay.hidden = true; T.later(next, 200); }

  function onPointer(e) {
    const btn = e.target.closest('button');
    if (!btn) return;
    unlockAudio();
    e.preventDefault();
    const act = btn.dataset.act;
    if (act === 'exit') { cleanup(); onExit(); return; }
    if (act === 'go') { sfx.tap(); start(); return; }
    if (act === 'say') { if (cur) { hush(); say(cur.say, true); if (cur.play) afterSpeech(listen); } return; }
    if (act === 'listen') { listen(); return; }
    if (busy || btn.disabled) return;
    if (btn.dataset.v != null) choose(btn.dataset.v, btn);
  }

  function next() {
    if (dead) return;
    i += 1;
    dots.forEach((d, n) => d.classList.toggle('now', n === i));
    if (i >= ROUND) { finish(); return; }
    cur = items[i];
    missHere = 0; why.textContent = '';
    ask.textContent = cur.text ?? cur.say;
    showEl.innerHTML = (cur.play ? `<button class="listen" data-act="listen" aria-label="Listen again"><span class="ear">🎵</span>Listen</button>` : '') + (cur.show || '');
    showEl.hidden = !cur.show && !cur.play;
    opts.className = `qopts n${cur.opts.length}`;
    opts.innerHTML = cur.opts.map((o, k) => `<button class="qopt in" data-v="${o.v}" aria-label="${o.label || o.v}">${o.html}</button>`).join('');
    opts.querySelectorAll('.qopt').forEach((b, k) => b.style.setProperty('--d', `${k * 0.07}s`));
    showEl.classList.remove('in'); void showEl.offsetWidth; showEl.classList.add('in');
    hush();
    say(cur.say);
    if (cur.play) afterSpeech(listen);
    busy = false;
  }

  function choose(v, btn) {
    if (v === String(cur.answer)) {
      busy = true;
      btn.classList.add('right');
      if (missHere === 0) firstTry += 1; else missed.push(cur.label);
      dots[i].classList.add('made');
      sfx.swish();
      if (cur.done) { hush(); cur.done(); }
      const line = cur.win || pick(praise);
      toast(toastEl, pick(praise));
      why.textContent = cur.win || '';
      say(line);
      const r = board.getBoundingClientRect(), q = btn.getBoundingClientRect();
      confetti(board, q.left - r.left + q.width / 2, q.top - r.top + q.height / 2, 14);
      T.later(next, cur.win ? 2400 : 1500);
      return;
    }
    mistakes += 1; missHere += 1;
    sfx.oops();
    wiggle(btn); btn.disabled = true; btn.classList.add('nope');
    const w = cur.why || 'Try another one!';
    why.textContent = w;
    say(w);
    if (missHere >= 2) opts.querySelector(`[data-v="${cur.answer}"]`)?.classList.add('glow');
  }

  function finish() {
    busy = true;
    cleanup();
    const stars = mistakes <= 1 ? 3 : mistakes <= 3 ? 2 : 1;
    onDone({ stars, made: firstTry, total: ROUND, missed, extra: [{ v: firstTry, label: 'right first try' }] });
  }
  return cleanup;
}
