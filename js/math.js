// Math Dash: answer to race your car to the finish flag.
import { sfx, say, unlockAudio, canSpeak } from './sound.js';
import { shuffle, pick, rand, ICON, PRAISE, hud, introCard, wiggle, bump, toast, confetti, timers } from './kit.js';

const ROUND = 10;
const THINGS = [['🍎', 'apples'], ['🐞', 'ladybugs'], ['⭐', 'stars'], ['🍓', 'strawberries'], ['🐟', 'fish'], ['🎈', 'balloons'], ['🍪', 'cookies'], ['🦆', 'ducks']];
const WORD = { '+': 'plus', '−': 'minus', '×': 'times', '÷': 'divided by' };

const objs = (emoji, n, goneFrom = n) =>
  `<span class="objs">${Array.from({ length: n }, (_, k) => `<i class="${k >= goneFrom ? 'gone' : ''}">${emoji}</i>`).join('')}</span>`;
const fact = (a, op, b) => ({ text: `${a} ${op} ${b}`, speak: `${a} ${WORD[op]} ${b}` });
const neg = (n) => (n < 0 ? `−${-n}` : `${n}`);

// ---------- levels ----------
export const MATH_TAP = [
  { name: 'Count to 5', input: 'choices', max: 5, choices: 3, tip: 'Count the pictures, then tap the number!',
    make() { const [e, w] = pick(THINGS); const n = rand(1, 5); return { html: objs(e, n), a: n, speak: `How many ${w}?`, label: `count ${n}` }; } },
  { name: 'Count to 10', input: 'choices', max: 10, choices: 3, tip: 'Count carefully. Touch each one as you count!',
    make() { const [e, w] = pick(THINGS); const n = rand(1, 10); return { html: objs(e, n), a: n, speak: `How many ${w}?`, label: `count ${n}` }; } },
  { name: 'Find the number', input: 'choices', max: 10, choices: 4, tip: 'Listen for the number, then tap it!',
    make() { const n = rand(0, 10); return { html: `<span class="find">Find</span> <b class="num">${n}</b>`, a: n, speak: `Find ${n}`, label: `find ${n}` }; } },
  { name: 'Adding to 5', input: 'choices', max: 5, choices: 3, tip: 'Put the groups together. How many altogether?',
    make() { const [e] = pick(THINGS); const a = rand(1, 4); const b = rand(1, 5 - a); return { html: `${objs(e, a)}<b class="op">+</b>${objs(e, b)}`, a: a + b, speak: `${a} plus ${b}`, label: `${a} + ${b}` }; } },
  { name: 'Take away', input: 'choices', max: 5, choices: 3, tip: 'Some fly away! How many are left?',
    make() { const [e] = pick(THINGS); const a = rand(2, 5); const b = rand(1, a - 1); return { html: objs(e, a, a - b), a: a - b, speak: `${a} take away ${b}`, label: `${a} − ${b}` }; } },
];

function q(a, op, b, ans) { const f = fact(a, op, b); return { html: `<span class="expr">${f.text} =</span>`, a: ans, speak: f.speak, label: f.text }; }

export const MATH_TYPE = [
  { name: 'Add to 10', input: 'choices', max: 10, choices: 4, tip: 'Add the numbers and tap the answer.',
    make() { const a = rand(0, 9); const b = rand(1, 10 - a); return q(a, '+', b, a + b); } },
  { name: 'Take away to 10', input: 'choices', max: 10, choices: 4, tip: 'Subtract and tap the answer.',
    make() { const a = rand(2, 10); const b = rand(1, a); return q(a, '−', b, a - b); } },
  { name: 'Add to 20', input: 'choices', max: 20, choices: 4, tip: 'Bigger numbers! Count on from the bigger one.',
    make() { const a = rand(4, 15); const b = rand(2, 20 - a); return q(a, '+', b, a + b); } },
  { name: 'Take away to 20', input: 'choices', max: 20, choices: 4, tip: 'Subtract within 20.',
    make() { const a = rand(10, 20); const b = rand(2, a - 1); return q(a, '−', b, a - b); } },
  { name: 'Tens and ones', input: 'pad', tip: 'Type your answer, then tap the check. Fast answers get a boost!',
    make() { if (Math.random() < 0.5) { const a = rand(1, 8) * 10; const b = rand(1, 9 - a / 10) * 10; return q(a, '+', b, a + b); } const a = rand(11, 89); const b = rand(1, 9); return Math.random() < 0.5 ? q(a, '+', b, a + b) : q(a + 10, '−', 10, a); } },
  { name: 'Times 2, 5 and 10', input: 'pad', tip: 'Skip count to multiply.',
    make() { const a = pick([2, 5, 10]); const b = rand(1, 10); return Math.random() < 0.5 ? q(a, '×', b, a * b) : q(b, '×', a, a * b); } },
  { name: 'Times tables', input: 'pad', tip: 'All the times tables up to 10 × 10.',
    make() { const a = rand(2, 10); const b = rand(2, 10); return q(a, '×', b, a * b); } },
  { name: 'Division', input: 'pad', tip: 'Division is times tables backwards.',
    make() { const b = rand(2, 10); const n = rand(1, 10); return q(b * n, '÷', b, n); } },
  { name: 'Big adding', input: 'pad', tip: 'Two-digit numbers. Watch for carrying and borrowing!',
    make() { if (Math.random() < 0.5) { const a = rand(15, 89); const b = rand(11, 99 - a < 11 ? 11 : 99 - a); return q(a, '+', b, a + b); } const a = rand(30, 99); const b = rand(11, a - 5); return q(a, '−', b, a - b); } },
  { name: 'Order of operations', input: 'pad', tip: 'Brackets first, then × and ÷, then + and −.',
    make() {
      const a = rand(2, 9), b = rand(2, 9), c = rand(2, 6);
      const form = rand(0, 2);
      if (form === 0) return { html: `<span class="expr">${a} + ${b} × ${c} =</span>`, a: a + b * c, speak: `${a} plus ${b} times ${c}`, label: `${a} + ${b} × ${c}` };
      if (form === 1) return { html: `<span class="expr">(${a} + ${b}) × ${c} =</span>`, a: (a + b) * c, speak: `open bracket ${a} plus ${b} close bracket times ${c}`, label: `(${a} + ${b}) × ${c}` };
      const big = a * b + rand(1, 9);
      return { html: `<span class="expr">${big} − ${a} × ${b} =</span>`, a: big - a * b, speak: `${big} minus ${a} times ${b}`, label: `${big} − ${a} × ${b}` };
    } },
  { name: 'Negative numbers', input: 'pad', minus: true, tip: 'Answers can go below zero. Use the − key for negatives.',
    make() {
      const a = rand(1, 12), b = rand(1, 12);
      const form = rand(0, 2);
      if (form === 0) { const x = Math.min(a, b), y = Math.max(a, b) + rand(1, 5); return { html: `<span class="expr">${x} − ${y} =</span>`, a: x - y, speak: `${x} minus ${y}`, label: `${x} − ${y}` }; }
      if (form === 1) return { html: `<span class="expr">${neg(-a)} + ${b} =</span>`, a: -a + b, speak: `negative ${a} plus ${b}`, label: `−${a} + ${b}` };
      return { html: `<span class="expr">${neg(-a)} − ${b} =</span>`, a: -a - b, speak: `negative ${a} minus ${b}`, label: `−${a} − ${b}` };
    } },
  { name: 'Lightning round', input: 'pad', clock: 7, tip: 'Times and divide against the clock. 7 seconds each!',
    make() { const b = rand(3, 12); const n = rand(3, 12); return Math.random() < 0.6 ? q(b, '×', n, b * n) : q(b * n, '÷', b, n); } },
];

export const MATH_START = { '3-5': 1, '6-8': 1, '9-11': 5, '12+': 7 };

// Wrong answers stay near the right one and inside the level's range,
// so "Count to 5" never offers 13.
function choicesFor(ans, n, max) {
  const ok = (v) => v >= 0 && v <= max && v !== ans;
  const set = new Set([ans]);
  for (const d of shuffle(max > 20 ? [1, -1, 2, -2, 10, -10] : [1, -1, 2, -2])) { if (set.size >= n) break; if (ok(ans + d)) set.add(ans + d); }
  for (let d = 3; set.size < n && d <= max + 1; d++) { if (ok(ans + d)) set.add(ans + d); if (set.size < n && ok(ans - d)) set.add(ans - d); }
  return shuffle([...set]);
}

// ---------- game ----------
export function playMath(root, { level, levelNo, track, onExit, onDone }) {
  const tap = track === 'tap';
  const pad = level.input === 'pad';
  const qs = [];
  while (qs.length < ROUND) {
    const x = level.make();
    if (qs.length && x.label === qs[qs.length - 1].label) continue;
    qs.push(x);
  }

  const padHtml = pad ? `
    <div class="pad" role="group" aria-label="Number pad">
      <div class="padrow">${[1, 2, 3, 4, 5].map((d) => `<button class="pk" data-d="${d}">${d}</button>`).join('')}${level.minus ? '<button class="pk fn" data-d="-" aria-label="minus">−</button>' : ''}<button class="pk fn" data-act="del" aria-label="Delete">${ICON.back}</button></div>
      <div class="padrow">${[6, 7, 8, 9, 0].map((d) => `<button class="pk" data-d="${d}">${d}</button>`).join('')}<button class="pk go" data-act="enter" aria-label="Check">✓</button></div>
    </div>` : '';

  root.innerHTML = `
  <section class="play math ${pad ? 'is-pad' : 'is-choices'}${tap ? ' tapper' : ''}">
    ${hud({ levelNo, levelName: level.name, extra: `
      <div class="score" aria-label="Points"><span class="sc-ico">⚡</span><span class="pts">0</span></div>
      ${tap && canSpeak() ? `<button class="icon-btn" data-act="speak" aria-label="Hear it again">${ICON.speak}</button>` : ''}` })}
    <div class="road">
      <div class="track" aria-hidden="true"><span class="lane"></span><span class="flag">🏁</span><span class="car"><span>🏎️</span></span></div>
      <div class="qcard"><div class="mq"></div>${pad ? '<div class="ans" aria-live="polite"><span class="typed"></span><span class="hintn"></span></div>' : ''}</div>
      <div class="clock" hidden><i></i></div>
      <div class="choices" role="group" aria-label="Answers"></div>
      <div class="toast" aria-live="assertive"></div>
    </div>
    ${padHtml}
    <div class="overlay"></div>
  </section>`;

  const $ = (s) => root.querySelector(s);
  const road = $('.road');
  const car = $('.car');
  const qEl = $('.mq');
  const qcard = $('.qcard');
  const typedEl = $('.typed');
  const hintEl = $('.hintn');
  const choicesEl = $('.choices');
  const clockEl = $('.clock');
  const toastEl = $('.toast');
  const overlay = $('.overlay');
  const ptsEl = $('.pts');
  const dots = [...root.querySelectorAll('.dots li')];

  const T = timers();
  let dead = false, busy = true;
  let i = -1, cur = null, typed = '', missHere = 0, t0 = 0, clockId = 0, clockAnim = null;
  let firstTry = 0, mistakes = 0, points = 0, boosts = 0, done = 0;
  const missed = [];

  overlay.innerHTML = introCard({ levelNo, name: level.name, tip: level.tip, art: '<span class="big-emoji flip">🏎️</span>' });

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
    if (act === 'speak') { if (cur) say(cur.speak); return; }
    if (act === 'del') { typeKey('del'); return; }
    if (act === 'enter') { typeKey('enter'); return; }
    if (btn.dataset.d != null) { typeKey(btn.dataset.d); return; }
    if (btn.classList.contains('choice') && !btn.disabled) answer(Number(btn.dataset.v), btn);
  }

  function onKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!overlay.hidden) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); unlockAudio(); start(); } return; }
    unlockAudio();
    if (pad) {
      if (/^[0-9]$/.test(e.key)) { e.preventDefault(); typeKey(e.key); }
      else if (e.key === '-' && level.minus) { e.preventDefault(); typeKey('-'); }
      else if (e.key === 'Backspace') { e.preventDefault(); typeKey('del'); }
      else if (e.key === 'Enter') { e.preventDefault(); typeKey('enter'); }
      return;
    }
    if (/^[0-9]$/.test(e.key)) {
      const btn = [...choicesEl.querySelectorAll('.choice')].find((b) => b.dataset.v === e.key);
      if (btn) answer(Number(e.key), btn);
    }
  }

  function next() {
    if (dead) return;
    i += 1;
    dots.forEach((d, n) => d.classList.toggle('now', n === i));
    if (i >= ROUND) { finish(); return; }
    cur = qs[i];
    missHere = 0; typed = '';
    qEl.innerHTML = cur.html;
    qcard.classList.remove('right', 'in'); void qcard.offsetWidth; qcard.classList.add('in');
    if (pad) { typedEl.textContent = ''; hintEl.textContent = ''; typedEl.parentElement.classList.remove('bad'); }
    else {
      choicesEl.innerHTML = choicesFor(cur.a, level.choices, level.max || 20).map((v, n) => `<button class="choice in" data-v="${v}" data-n="${n}">${v}</button>`).join('');
      choicesEl.querySelectorAll('.choice').forEach((b) => b.style.setProperty('--d', `${b.dataset.n * 0.05}s`));
    }
    if (tap) say(cur.speak);
    t0 = performance.now();
    if (level.clock) startClock();
    busy = false;
  }

  function typeKey(k) {
    if (busy || !pad) return;
    if (k === 'del') typed = typed.slice(0, -1);
    else if (k === 'enter') { if (typed && typed !== '-') answer(Number(typed), null); return; }
    else if (k === '-') typed = typed.startsWith('-') ? typed.slice(1) : `-${typed}`;
    else if (typed.replace('-', '').length < 4) typed += k;
    typedEl.textContent = typed.replace('-', '−');
    typedEl.parentElement.classList.remove('bad');
    sfx.key();
  }

  function answer(v, btn) {
    if (busy) return;
    if (v === cur.a) {
      busy = true;
      stopClock();
      const secs = (performance.now() - t0) / 1000;
      const clean = missHere === 0;
      if (clean) firstTry += 1; else missed.push(cur.label);
      let gain = clean ? 10 : 5;
      const boost = clean && pad && secs < (level.clock ? 3 : 4);
      if (boost) { gain += 5; boosts += 1; }
      points += gain;
      done += 1;
      ptsEl.textContent = points;
      bump(ptsEl.parentElement);
      if (btn) btn.classList.add('right');
      qcard.classList.add('right');
      if (pad) typedEl.textContent = neg(cur.a);
      sfx.swish();
      toast(toastEl, boost ? 'Boost! 🔥' : pick(['Vroom!', 'Zoom!', 'Correct!', 'Speedy!', 'Yes!']));
      if (tap) say(pick(PRAISE));
      moveCar(boost);
      const dot = dots[i];
      dot.classList.add('made');
      T.later(next, 1000);
    } else {
      mistakes += 1; missHere += 1;
      sfx.oops();
      if (btn) { wiggle(btn); btn.classList.add('nope'); btn.disabled = true; }
      else { wiggle(qcard); typedEl.parentElement.classList.add('bad'); typed = ''; T.later(() => { if (!busy) { typedEl.textContent = ''; typedEl.parentElement.classList.remove('bad'); } }, 500); }
      if (tap) say('Try again!');
      if (missHere >= 2) {
        if (pad) hintEl.textContent = `Hint: ${neg(cur.a)}`;
        else choicesEl.querySelector(`[data-v="${cur.a}"]`)?.classList.add('glow');
      }
    }
  }

  function moveCar(boost) {
    car.style.setProperty('--p', done / ROUND);
    car.classList.remove('zoom', 'boost'); void car.offsetWidth;
    car.classList.add('zoom');
    if (boost) car.classList.add('boost');
    if (done === ROUND) {
      const r = road.getBoundingClientRect();
      const f = root.querySelector('.flag').getBoundingClientRect();
      T.later(() => confetti(road, f.left - r.left + f.width / 2, f.top - r.top + f.height / 2, 20), 500);
    }
  }

  function startClock() {
    const ms = level.clock * 1000;
    clockEl.hidden = false;
    clockAnim = clockEl.querySelector('i').animate(
      [{ transform: 'scaleX(1)', background: '#2bc46a' }, { transform: 'scaleX(.5)', background: '#ffd23f', offset: 0.5 }, { transform: 'scaleX(0)', background: '#ff6b6b' }],
      { duration: ms, fill: 'forwards' },
    );
    clockId = T.later(() => {
      if (dead || busy) return;
      busy = true;
      mistakes += 1;
      missed.push(cur.label);
      dots[i].classList.add('miss');
      sfx.clang();
      if (pad) { typedEl.textContent = neg(cur.a); typedEl.parentElement.classList.add('bad'); }
      toast(toastEl, `Time! It was ${neg(cur.a)}`);
      T.later(next, 1500);
    }, ms);
  }
  function stopClock() { if (clockId) T.clear(clockId); clockAnim?.pause(); }

  function finish() {
    busy = true;
    cleanup();
    const stars = tap ? (mistakes <= 2 ? 3 : mistakes <= 5 ? 2 : 1) : (mistakes <= 1 ? 3 : mistakes <= 3 ? 2 : 1);
    onDone({
      stars, made: firstTry, total: ROUND, missed, best: pad ? points : 0,
      extra: [{ v: points, label: 'points' }, ...(pad ? [{ v: boosts, label: boosts === 1 ? 'boost' : 'boosts' }] : [])],
    });
  }

  return cleanup;
}
