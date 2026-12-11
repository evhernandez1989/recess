// Typing Hoops: make each basket by tapping (ages 3-5) or typing (6+).
import { sfx, say, unlockAudio, canSpeak } from './sound.js';

const ROUND = 10;
const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
// Which finger owns each key: p=pinky r=ring m=middle i=pointer
const FINGER = {
  q: 'p', a: 'p', z: 'p', p: 'p',
  w: 'r', s: 'r', x: 'r', o: 'r', l: 'r',
  e: 'm', d: 'm', c: 'm', i: 'm', k: 'm',
  r: 'i', f: 'i', v: 'i', t: 'i', g: 'i', b: 'i', y: 'i', h: 'i', n: 'i', u: 'i', j: 'i', m: 'i',
};
const PRAISE = ['Swish!', 'Nice shot!', 'Nothing but net!', 'Score!', 'Great shot!', 'Yes!'];
const SAY_PRAISE = ['Great job!', 'You got it!', 'Swish!', 'Nice shot!', 'Awesome!'];

const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a) => a[Math.floor(Math.random() * a.length)];

function pickTargets(pool, n) {
  const out = [];
  let bag = [];
  while (out.length < n) {
    if (!bag.length) bag = shuffle([...pool]);
    let t = bag.pop();
    if (pool.length > 1 && t === out[out.length - 1] && bag.length) { bag.unshift(t); t = bag.pop(); }
    out.push(t);
  }
  return out;
}

const spoken = (ch) => (ch === ch.toLowerCase() ? `little ${ch}` : `the letter ${ch}`);

const HOOP_BACK = `
<svg viewBox="0 0 200 150" aria-hidden="true">
  <rect x="12" y="4" width="176" height="104" rx="12" fill="#fff" stroke="#cfd6ee" stroke-width="4"/>
  <rect x="70" y="48" width="60" height="44" rx="4" fill="none" stroke="#ff7a1a" stroke-width="5"/>
  <rect x="94" y="104" width="12" height="10" fill="#9aa3c7"/>
  <path d="M60 114 A40 8 0 0 1 140 114" fill="none" stroke="#c94f00" stroke-width="6" stroke-linecap="round"/>
</svg>`;
const HOOP_FRONT = `
<svg viewBox="0 0 200 150" aria-hidden="true">
  <g class="net" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".92">
    <path d="M62 116 L74 148 M78 120 L84 148 M92 122 L95 148 M108 122 L105 148 M122 120 L116 148 M138 116 L126 148"/>
    <path d="M64 126 Q100 136 136 126 M68 137 Q100 145 132 137 M74 147 Q100 152 126 147"/>
  </g>
  <path d="M60 114 A40 8 0 0 0 140 114" fill="none" stroke="#ff7a1a" stroke-width="7" stroke-linecap="round"/>
</svg>`;

const ICON_HOME = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11.5 12 4l9 7.5M6 10v9h4.5v-5h3v5H18v-9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ICON_SPEAK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h4l5-4.5v14l-5-4.5H4z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';

export function playHoops(root, { player, level, levelNo, track, onExit, onDone }) {
  const tap = track === 'tap';
  const isWords = !tap && level.items.some((x) => x.length > 1);
  const targets = tap ? pickTargets([...level.letters], ROUND) : pickTargets(level.items, ROUND);

  root.innerHTML = `
  <section class="play ${tap ? 'is-tap' : 'is-type'}${isWords ? ' is-words' : ''}">
    <header class="hud">
      <button class="icon-btn" data-act="exit" aria-label="Back to levels">${ICON_HOME}</button>
      <div class="hud-title"><b>${levelNo}</b><span>${level.name}</span></div>
      <ol class="dots" aria-label="Shots">${'<li></li>'.repeat(ROUND)}</ol>
      <div class="score" aria-label="Points"><img src="img/ball.svg" alt=""><span>0</span></div>
      ${tap && canSpeak() ? `<button class="icon-btn" data-act="speak" aria-label="Say it again">${ICON_SPEAK}</button>` : ''}
    </header>
    <div class="court">
      <div class="hoop hoop-back">${HOOP_BACK}</div>
      <div class="hoop hoop-front">${HOOP_FRONT}</div>
      <div class="prompt" hidden></div>
      <div class="clock" hidden><i></i></div>
      <div class="balls"></div>
      <div class="toast" aria-live="assertive"></div>
    </div>
    ${tap ? '' : `<div class="kbd" role="group" aria-label="Keyboard">${ROWS.map((r) => `<div class="krow">${[...r].map((k) => `<button class="key f-${FINGER[k]}${k === 'f' || k === 'j' ? ' bump' : ''}" data-k="${k}" aria-label="${k}">${k}</button>`).join('')}</div>`).join('')}</div>`}
    <div class="overlay" hidden></div>
  </section>`;

  const $ = (s) => root.querySelector(s);
  const court = $('.court');
  const front = $('.hoop-front');
  const balls = $('.balls');
  const promptEl = $('.prompt');
  const clockEl = $('.clock');
  const toastEl = $('.toast');
  const dots = [...root.querySelectorAll('.dots li')];
  const scoreEl = $('.score span');
  const overlay = $('.overlay');
  const keyEls = {};
  root.querySelectorAll('.key').forEach((k) => { keyEls[k.dataset.k] = k; });

  if (!tap && level.keys) {
    for (const [k, el] of Object.entries(keyEls)) if (!level.keys.includes(k)) el.classList.add('dim');
  }

  // round state
  let i = -1;
  let busy = true;
  let made = 0, score = 0, streak = 0;
  let keystrokes = 0, correct = 0, tapMisses = 0, tapMissTotal = 0;
  let activeMs = 0, charsDone = 0;
  const keyStats = {};
  let target = '', pos = 0, wrongHere = 0, t0 = 0, clockMs = 0, clockTimer = 0, clockAnim = null;
  const timers = new Set();
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); return id; };
  let dead = false;

  function cleanup() {
    dead = true;
    timers.forEach(clearTimeout);
    clearTimeout(clockTimer);
    window.removeEventListener('keydown', onPhysicalKey);
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  }

  // ---------- intro ----------
  const tip = tap
    ? (canSpeak() ? 'Listen for the letter, then tap that ball to shoot!' : 'Find the letter, then tap that ball to shoot!')
    : level.tip;
  overlay.innerHTML = `
    <div class="card intro pop-in">
      <div class="intro-ball"><img src="img/ball.svg" alt=""></div>
      <p class="kicker">Level ${levelNo}</p>
      <h2>${level.name}</h2>
      <p class="tip">${tip}</p>
      ${!tap && level.clock ? '<p class="tip small">Finish a word in the first half of the clock for 3 points.</p>' : ''}
      <button class="btn btn-green btn-big" data-act="go">Let's play!</button>
    </div>`;
  overlay.hidden = false;

  root.addEventListener('pointerdown', onPointer);
  window.addEventListener('keydown', onPhysicalKey);

  function onPointer(e) {
    const btn = e.target.closest('button');
    if (!btn) return;
    unlockAudio();
    const act = btn.dataset.act;
    if (act === 'exit') { e.preventDefault(); cleanup(); onExit(); return; }
    if (act === 'go') { e.preventDefault(); sfx.tap(); overlay.hidden = true; later(next, 250); return; }
    if (act === 'speak') { e.preventDefault(); if (target) say(`Find ${spoken(target)}`); return; }
    if (btn.classList.contains('key')) { e.preventDefault(); typeChar(btn.dataset.k); return; }
    if (btn.classList.contains('ball') && tap) { e.preventDefault(); tapBall(btn); }
  }

  function onPhysicalKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!overlay.hidden && (e.key === 'Enter' || e.key === ' ')) {
      const go = overlay.querySelector('[data-act="go"]');
      if (go) { e.preventDefault(); unlockAudio(); overlay.hidden = true; later(next, 250); }
      return;
    }
    if (tap || e.key.length !== 1) return;
    const k = e.key.toLowerCase();
    if (k >= 'a' && k <= 'z') { e.preventDefault(); unlockAudio(); typeChar(k); }
  }

  // ---------- flow ----------
  function next() {
    if (dead) return;
    i += 1;
    dots.forEach((d, n) => d.classList.toggle('now', n === i));
    if (i >= ROUND) { finish(); return; }
    target = targets[i];
    pos = 0; wrongHere = 0; tapMisses = 0;
    if (tap) showTap(); else showType();
    busy = false;
  }

  // ---------- tap mode ----------
  function showTap() {
    const lower = target === target.toLowerCase();
    let pool = [...level.letters].filter((c) => c !== target);
    if (pool.length < level.choices - 1) pool = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((c) => (lower ? c.toLowerCase() : c)).filter((c) => c !== target);
    const choices = shuffle([target, ...shuffle(pool).slice(0, level.choices - 1)]);
    balls.innerHTML = choices.map((c, n) => `<button class="ball bob in" data-n="${n}" data-l="${c}" aria-label="${c}"><span>${c}</span></button>`).join('');
    balls.querySelectorAll('.ball').forEach((b) => b.style.setProperty('--d', `${b.dataset.n * 0.07}s`));
    promptEl.innerHTML = `<span class="find">Find</span> <b>${target}</b>`;
    promptEl.hidden = false;
    say(`Find ${spoken(target)}`);
  }

  function tapBall(ball) {
    if (busy || ball.classList.contains('gone')) return;
    const l = ball.dataset.l;
    if (l === target) {
      busy = true;
      balls.querySelectorAll('.ball').forEach((b) => { if (b !== ball) b.classList.add('gone'); });
      shoot(ball, true, 2);
    } else {
      tapMisses += 1;
      sfx.oops();
      wiggle(ball);
      say(`That's ${l}. Find ${target}!`);
      if (tapMisses >= 2) balls.querySelector(`[data-l="${target}"]`)?.classList.add('glow');
      tapMissTotal += 1;
    }
  }

  // ---------- type mode ----------
  function showType() {
    balls.innerHTML = `<div class="ball bob in" role="img" aria-label="Next letter ${target[0]}"><span>${target[0]}</span></div>`;
    if (target.length > 1) {
      promptEl.innerHTML = `<span class="word">${[...target].map((c) => `<i>${c}</i>`).join('')}</span>`;
      promptEl.hidden = false;
    } else {
      promptEl.hidden = true;
    }
    paintWord();
    showHint();
    t0 = performance.now();
    if (level.clock) startClock();
  }

  function paintWord() {
    const letters = promptEl.querySelectorAll('.word i');
    letters.forEach((el, n) => { el.className = n < pos ? 'done' : n === pos ? 'next' : ''; });
    const ballSpan = balls.querySelector('.ball span');
    if (ballSpan && pos < target.length) ballSpan.textContent = target[pos];
  }

  function showHint() {
    Object.values(keyEls).forEach((k) => k.classList.remove('target'));
    if (pos >= target.length) return;
    if (level.hint === 'always' || wrongHere > 0) keyEls[target[pos]]?.classList.add('target');
  }

  function typeChar(k) {
    if (busy || tap || !target) return;
    const want = target[pos];
    keystrokes += 1;
    const st = keyStats[want] || (keyStats[want] = { hit: 0, miss: 0 });
    const el = keyEls[k];
    if (k === want) {
      st.hit += 1; correct += 1; pos += 1;
      sfx.key();
      flash(el, 'ok');
      paintWord();
      if (pos === target.length) {
        busy = true;
        const took = performance.now() - t0;
        activeMs += took; charsDone += target.length;
        stopClock();
        const three = level.clock && took < clockMs / 2;
        Object.values(keyEls).forEach((x) => x.classList.remove('target'));
        shoot(balls.querySelector('.ball'), true, three ? 3 : 2);
      } else {
        showHint();
      }
    } else {
      st.miss += 1; wrongHere += 1;
      sfx.oops();
      flash(el, 'bad');
      wiggle(balls.querySelector('.ball'));
      showHint();
    }
  }

  function startClock() {
    clockMs = (level.clock.base + level.clock.perChar * target.length) * 1000;
    clockEl.hidden = false;
    const bar = clockEl.querySelector('i');
    clockAnim = bar.animate(
      [{ transform: 'scaleX(1)', background: '#2bc46a' }, { transform: 'scaleX(.5)', background: '#ffd23f', offset: 0.5 }, { transform: 'scaleX(0)', background: '#ff6b6b' }],
      { duration: clockMs, fill: 'forwards' },
    );
    clockTimer = setTimeout(() => {
      if (dead || busy) return;
      busy = true;
      activeMs += clockMs;
      charsDone += pos;
      Object.values(keyEls).forEach((x) => x.classList.remove('target'));
      shoot(balls.querySelector('.ball'), false, 0);
    }, clockMs);
  }
  function stopClock() { clearTimeout(clockTimer); clockAnim?.pause(); }

  // ---------- the shot ----------
  function shoot(ball, make, points) {
    ball.classList.remove('bob', 'in', 'glow');
    const c = court.getBoundingClientRect();
    const b = ball.getBoundingClientRect();
    const f = front.getBoundingClientRect();
    const rimX = f.left + f.width / 2;
    const rimY = f.top + f.height * (114 / 150);
    const scale = Math.min(1, (f.width * 0.34) / b.width);
    const bx = b.left + b.width / 2;
    const by = b.top + b.height / 2;
    const tx = (make ? rimX : rimX + f.width * 0.2) - bx;
    const ty = rimY - (b.height * scale) / 2 - by;
    const H = Math.max(50, c.height * 0.16);
    const frames = [];
    const N = 18;
    for (let k = 0; k <= N; k++) {
      const t = k / N;
      const x = tx * t;
      const y = ty * t - H * 4 * t * (1 - t);
      const s = 1 + (scale - 1) * t;
      frames.push({ transform: `translate(${x}px, ${y}px) scale(${s}) rotate(${-420 * t}deg)`, offset: t * 0.7 });
    }
    if (make) {
      frames.push({ transform: `translate(${tx}px, ${ty + f.height * 0.22}px) scale(${scale * 0.94}) rotate(-450deg)`, offset: 0.85, opacity: 1 });
      frames.push({ transform: `translate(${tx}px, ${ty + f.height * 0.42}px) scale(${scale * 0.9}) rotate(-470deg)`, offset: 1, opacity: 0 });
    } else {
      frames.push({ transform: `translate(${tx + f.width * 0.32}px, ${ty - 46}px) scale(${scale}) rotate(-500deg)`, offset: 0.84, opacity: 1 });
      frames.push({ transform: `translate(${tx + f.width * 0.85}px, ${ty + c.height * 0.3}px) scale(${scale}) rotate(-560deg)`, offset: 1, opacity: 0 });
    }
    const dur = 1050;
    sfx.shoot();
    const anim = ball.animate(frames, { duration: dur, easing: 'linear', fill: 'forwards' });
    later(() => ball.classList.add('behind'), dur * 0.66);
    later(() => {
      if (make) {
        sfx.swish();
        front.classList.remove('swish'); void front.offsetWidth; front.classList.add('swish');
        confetti(rimX - c.left, rimY - c.top);
      } else {
        sfx.clang();
      }
    }, dur * 0.72);
    anim.finished.then(() => afterShot(make, points)).catch(() => {});
  }

  function afterShot(make, points) {
    if (dead) return;
    const dot = dots[i];
    if (make) {
      made += 1; streak += 1; score += points;
      dot.classList.add('made');
      scoreEl.textContent = score;
      bump(scoreEl.parentElement);
      let msg = points === 3 ? 'Three pointer!' : pick(PRAISE);
      if (streak === 3) msg = 'On fire! 🔥';
      else if (streak === 6) msg = 'Unstoppable!';
      toast(msg);
      if (tap) say(streak === 3 ? 'You are on fire!' : pick(SAY_PRAISE));
    } else {
      streak = 0;
      dot.classList.add('miss');
      toast('Off the rim! Next one!');
    }
    clockEl.hidden = true;
    later(next, tap ? 900 : 450);
  }

  // ---------- end of round ----------
  function finish() {
    busy = true;
    cleanup();
    let stars;
    let accuracy = null;
    if (tap) {
      stars = tapMissTotal <= 2 ? 3 : tapMissTotal <= 5 ? 2 : 1;
    } else {
      accuracy = keystrokes ? correct / keystrokes : 1;
      const accStars = accuracy >= 0.95 ? 3 : accuracy >= 0.85 ? 2 : 1;
      const madeStars = !level.clock ? 3 : made >= 9 ? 3 : made >= 7 ? 2 : 1;
      stars = Math.min(accStars, madeStars);
    }
    const wpm = isWords && activeMs > 0 ? Math.round((charsDone / 5) / (activeMs / 60000)) : 0;
    onDone({ stars, made, total: ROUND, score, accuracy, wpm, keys: keyStats, misses: tapMissTotal });
  }

  // ---------- little effects ----------
  function wiggle(el) {
    el?.animate(
      [{ transform: 'translateX(0) rotate(0)' }, { transform: 'translateX(-10px) rotate(-8deg)' }, { transform: 'translateX(10px) rotate(8deg)' }, { transform: 'translateX(-6px) rotate(-4deg)' }, { transform: 'translateX(0) rotate(0)' }],
      { duration: 380, easing: 'ease-out' },
    );
  }
  function flash(el, cls) {
    if (!el) return;
    el.classList.remove('ok', 'bad'); void el.offsetWidth; el.classList.add(cls);
    later(() => el.classList.remove(cls), 260);
  }
  function bump(el) {
    el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 300 });
  }
  function toast(text) {
    toastEl.textContent = text;
    toastEl.classList.remove('show'); void toastEl.offsetWidth; toastEl.classList.add('show');
  }
  function confetti(x, y) {
    const colors = ['#ffd23f', '#ff6fa4', '#2bc46a', '#3d7bff', '#9b6bff', '#fff'];
    for (let n = 0; n < 16; n++) {
      const p = document.createElement('i');
      p.className = 'conf';
      p.style.left = `${x}px`;
      p.style.top = `${y}px`;
      p.style.background = colors[n % colors.length];
      court.appendChild(p);
      const ang = Math.random() * Math.PI - Math.PI;
      const dist = 60 + Math.random() * 90;
      p.animate(
        [{ transform: 'translate(0,0) rotate(0)', opacity: 1 },
         { transform: `translate(${Math.cos(ang) * dist}px, ${Math.sin(ang) * dist + 70}px) rotate(${Math.random() * 540}deg)`, opacity: 0 }],
        { duration: 900 + Math.random() * 300, easing: 'cubic-bezier(.2,.7,.4,1)' },
      ).finished.then(() => p.remove()).catch(() => p.remove());
    }
  }

  return cleanup;
}
