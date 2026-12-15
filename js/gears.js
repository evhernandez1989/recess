// Gear Works: how gears trade speed for strength. Gears are drawn to scale
// (radius follows tooth count) and really mesh while they turn.
import { sfx, say, unlockAudio } from './sound.js';
import { hud, introCard, pick, rand, shuffle, bump, wiggle, toast, confetti, timers, ICON } from './kit.js';

const ROUND = 6;
const MOD = 2.6;               // pitch radius per tooth, in SVG units
const BASE = 4;                // seconds per turn of the motor gear

// ---------- drawing ----------
function gearPath(n) {
  const r = n * MOD, ro = r + 7, ri = r - 7, p = (Math.PI * 2) / n;
  let d = '';
  for (let k = 0; k < n; k++) {
    const a = k * p;
    const pts = [[ri, a - p * 0.5], [ri, a - p * 0.28], [ro, a - p * 0.16], [ro, a + p * 0.16], [ri, a + p * 0.28]];
    pts.forEach(([rr, aa], j) => { d += `${k === 0 && j === 0 ? 'M' : 'L'}${(rr * Math.cos(aa)).toFixed(1)} ${(rr * Math.sin(aa)).toFixed(1)}`; });
  }
  return `${d}Z`;
}

// A train: gears left to right, each meshing with the one before, or sharing
// its axle (compound). Returns positions, phases, speeds and directions.
function layout(train) {
  const out = [];
  let x = 0, prev = null;
  train.forEach((t, k) => {
    const g = { ...t, r: t.n * MOD };
    if (!prev) { g.x = g.r + 12; g.y = 0; g.phase = 0; g.speed = 1; g.dir = 1; }
    else if (t.axle) { g.x = prev.x; g.y = prev.y; g.phase = 0; g.speed = prev.speed; g.dir = prev.dir; }
    else if (t.chain) { g.x = prev.x + prev.r + g.r + 70; g.y = prev.y; g.phase = 0; g.speed = (prev.speed * prev.n) / g.n; g.dir = prev.dir; }
    else {
      g.x = prev.x + prev.r + g.r; g.y = prev.y;
      // Line the teeth up: where the previous gear has a tooth, this one has a gap.
      const pp = 360 / prev.n, pg = 360 / g.n;
      const frac = ((((0 - prev.phase) % pp) + pp) % pp) / pp;
      g.phase = 180 - (((frac + 0.5) % 1) * pg);
      g.speed = (prev.speed * prev.n) / g.n;
      g.dir = -prev.dir;
    }
    x = Math.max(x, g.x + g.r + 12);
    out.push(g);
    prev = g;
  });
  return { gears: out, w: x };
}

const COLORS = ['motor', 'g1', 'g2', 'g3', 'g4', 'g5'];
function drawTrain(train, { spinAll = false, mark = -1 } = {}) {
  const { gears, w } = layout(train);
  const h = Math.max(...gears.map((g) => g.r)) * 2 + 40;
  // A gear sharing an axle sits on a deeper layer: draw it first, behind.
  const order = gears.map((g, k) => k).sort((p, q) => (gears[q].axle ? 1 : 0) - (gears[p].axle ? 1 : 0));
  // A chain loops around two sprockets, so both turn the same way.
  const chain = gears.map((g, k) => (g.chain ? (() => {
    const p = gears[k - 1], cy = h / 2, R1 = p.r + 9, R2 = g.r + 9;
    return `<path class="chainp" d="M${p.x} ${cy - R1}L${g.x} ${cy - R2}A${R2} ${R2} 0 0 1 ${g.x} ${cy + R2}L${p.x} ${cy + R1}A${R1} ${R1} 0 0 1 ${p.x} ${cy - R1}Z"/>`;
  })() : '')).join('');
  const svg = order.map((k) => { const g = gears[k];
    const spin = spinAll || k === 0;
    return `<g transform="translate(${g.x.toFixed(1)} ${(h / 2).toFixed(1)})">
      <g transform="rotate(${g.phase.toFixed(2)})">
        <g class="gear ${COLORS[k] || 'g1'}${g.axle ? ' front' : ''}${spin ? ` spin ${g.dir > 0 ? 'cw' : 'ccw'}` : ''}${k === mark ? ' mark' : ''}" data-k="${k}">
          <path class="teeth" d="${gearPath(g.n)}"/>
          <circle class="hub" r="${Math.max(7, g.r * 0.28).toFixed(1)}"/>
          <rect class="spoke" x="${(-g.r * 0.7).toFixed(1)}" y="-3" width="${(g.r * 0.7).toFixed(1)}" height="6" rx="3"/>
          <circle class="dotm" cx="${(g.r * 0.62).toFixed(1)}" cy="0" r="${Math.max(4, g.r * 0.1).toFixed(1)}"/>
          ${k === 0 ? '<text class="mlabel" y="6">⚡</text>' : ''}
        </g>
      </g>
      <text class="gn" y="${(g.axle ? -(h / 2 - 16) : h / 2 - 6).toFixed(1)}">${g.n} teeth${g.axle ? ' (same axle)' : ''}</text>
    </g>`;
  }).join('');
  return { html: `<svg class="gears" viewBox="0 -14 ${w.toFixed(0)} ${(h + 30).toFixed(0)}" role="img" aria-label="Gear train">${chain}${svg}</svg>`, gears };
}
// Spin durations can't go in markup (CSP), so set them once the SVG is in.
function setSpeeds(host, gears) {
  host.querySelectorAll('.gear').forEach((el) => {
    const g = gears[Number(el.dataset.k)];
    el.style.setProperty('--dur', `${(BASE / g.speed).toFixed(3)}s`);
  });
}

// ---------- questions ----------
const DIR = { cw: '↻ Clockwise', ccw: '↺ Counterclockwise' };
const turnsWord = (t) => `${t} turn${t === 1 ? '' : 's'}`;
const SIZES = [8, 10, 12, 16, 20, 24, 30, 36, 40, 48];

function whichWay() {
  const len = rand(2, 5);
  const train = [...Array(len).keys()].map(() => ({ n: pick([10, 12, 16, 20, 24]) }));
  const { gears } = layout(train);
  const last = gears[len - 1];
  return { train, mark: len - 1, q: 'The motor gear turns clockwise. Which way does the blue-marked gear turn?', opts: [DIR.cw, DIR.ccw], answer: last.dir > 0 ? DIR.cw : DIR.ccw,
    why: `Touching gears turn opposite ways. Count: ${gears.map((g) => (g.dir > 0 ? '↻' : '↺')).join(' ')}.`, label: `${len} gears: direction` };
}
function fasterSlower() {
  const a = pick([12, 16, 20, 24, 30]); let b;
  do { b = pick([8, 12, 16, 20, 24, 30, 36, 40]); } while (Math.random() < 0.6 && b === a);
  const ans = b < a ? 'Faster' : b > a ? 'Slower' : 'Same speed';
  return { train: [{ n: a }, { n: b }], mark: 1, q: 'Will the blue gear turn faster or slower than the motor gear?', opts: ['Faster', 'Slower', 'Same speed'], answer: ans,
    why: b === a ? 'Same number of teeth, same speed.' : `${b < a ? 'Fewer' : 'More'} teeth (${b} vs ${a}) means it turns ${b < a ? 'faster' : 'slower'}.`, label: `${a} → ${b} speed` };
}
function countTurns(idler = false) {
  let a, b, k;
  do { a = pick(SIZES); b = pick(SIZES); k = rand(1, 4); } while (b === a || (a * k) % b || (a * k) / b > 12);
  const t = (a * k) / b;
  const train = idler ? [{ n: a }, { n: pick([10, 12, 16, 20]) }, { n: b }] : [{ n: a }, { n: b }];
  const opts = shuffle([...new Set([t, t * 2, Math.max(1, t / 2) | 0 || t + 1, t + 1, (b * k) / a].filter((x) => Number.isInteger(x) && x > 0))]).slice(0, 4);
  if (!opts.includes(t)) opts[0] = t;
  return { train, mark: train.length - 1, q: `The motor gear makes ${turnsWord(k)}. How many turns does the blue gear make?`, opts: opts.sort((x, y) => x - y).map(String), answer: String(t),
    why: `${k} × ${a} teeth = ${a * k} teeth pass by. ${a * k} ÷ ${b} = ${t}.${idler ? ' The middle gear only changes direction, not speed.' : ''}`, label: `${a}→${b} ×${k}` };
}
function pickGear() {
  const want = pick([2, 3, 4, '½', '⅓']);
  const ratio = { 2: 2, 3: 3, 4: 4, '½': 0.5, '⅓': 1 / 3 }[want];
  let a, b;
  do { a = pick(SIZES); b = a / ratio; } while (!SIZES.includes(b));
  const opts = shuffle([b, ...shuffle(SIZES.filter((s) => s !== b && s !== a)).slice(0, 3)]).sort((x, y) => x - y);
  return { train: [{ n: a }], q: `Pick the gear that makes the output turn ${typeof want === 'number' ? `${want} times as fast` : `${want} as fast`} as the motor.`, gearOpts: opts, answer: String(b), mode: 'gear',
    why: `Speed = motor teeth ÷ output teeth. ${a} ÷ ${b} = ${typeof want === 'number' ? want : want}.`, label: `pick gear ×${want}`, a };
}
function speedStrength() {
  const small = pick([8, 10, 12]), big = pick([30, 36, 40, 48]);
  const strong = Math.random() < 0.5;
  return { train: strong ? [{ n: small }, { n: big }] : [{ n: big }, { n: small }], mark: 1,
    q: 'Is this gear setup built for speed or for strength?', opts: ['⚡ Speed', '💪 Strength'], answer: strong ? '💪 Strength' : '⚡ Speed',
    why: strong ? 'Small gear driving a big one: slower, but stronger (more torque). Good for lifting.' : 'Big gear driving a small one: faster, but weaker. Good for spinning fast.',
    label: strong ? 'strength setup' : 'speed setup' };
}
function compound() {
  for (;;) {
    const a = pick([24, 30, 36, 40]), b = pick([8, 10, 12]), c = pick([24, 30, 36, 40]), d = pick([8, 10, 12]);
    const sp = (a / b) * (c / d);
    if (a % b || c % d || sp > 30) continue;
    const opts = shuffle([...new Set([sp, a / b + c / d, sp * 2, Math.round(sp / 2)].filter((x) => Number.isInteger(x) && x > 0))]).slice(0, 4);
    if (!opts.includes(sp)) opts[0] = sp;
    return { train: [{ n: a }, { n: b }, { n: c, axle: true }, { n: d }], mark: 3, q: 'Two gears share the middle axle. When the motor turns once, how many turns does the blue gear make?',
      opts: opts.sort((x, y) => x - y).map(String), answer: String(sp), why: `Multiply the steps: ${a}÷${b} = ${a / b}, then ${c}÷${d} = ${c / d}. ${a / b} × ${c / d} = ${sp}.`, label: `compound ${a}/${b}·${c}/${d}` };
  }
}
function rpm() {
  for (;;) {
    const m = pick([60, 120, 300, 600, 900, 1200]), a = pick(SIZES), b = pick(SIZES);
    const out = (m * a) / b;
    if (a === b || !Number.isInteger(out) || out > 5000) continue;
    return { train: [{ n: a }, { n: b }], mark: 1, q: `The motor spins at ${m} RPM (turns per minute). How fast does the blue gear spin?`, mode: 'pad', answer: String(out), unit: 'RPM',
      why: `${m} × ${a} ÷ ${b} = ${out} RPM.`, label: `${m} RPM ${a}→${b}` };
  }
}
function bike() {
  const front = pick([32, 36, 40, 44, 48]), rear = pick([8, 11, 12, 16, 18, 22, 24]);
  const t = front / rear;
  if (!Number.isInteger(t)) return bike();
  return { train: [{ n: front }, { n: rear, chain: true }], mark: 1, q: `A bike's pedal gear has ${front} teeth and the wheel gear has ${rear}. One turn of the pedals turns the wheel how many times?`,
    mode: 'pad', answer: String(t), why: `The chain moves ${front} teeth past the wheel gear each pedal turn: ${front} ÷ ${rear} = ${t}. A chain keeps both turning the same way. For hills, riders pick a bigger wheel gear so pedaling is easier.`, label: `bike ${front}/${rear}` };
}

export const GEAR_LEVELS = [
  { name: 'Which way?', art: '🔄', tip: 'When two gears touch, they turn in opposite directions. Follow the chain one gear at a time: clockwise, counterclockwise, clockwise…', make: whichWay },
  { name: 'Faster or slower?', art: '⚙️', tip: 'Every tooth that passes pushes one tooth on the other gear. So a gear with fewer teeth has to spin faster to keep up.', make: fasterSlower },
  { name: 'Count the turns', art: '🔢', tip: 'Count teeth! If a 24-tooth gear turns once, 24 teeth pass by. A 12-tooth gear needs 24 ÷ 12 = 2 turns to match.', make: () => countTurns(false) },
  { name: 'Idler gears', art: '➰', tip: 'A gear in the middle is called an idler. It flips the direction, but it doesn\'t change the speed of the last gear. Only the first and last gear sizes matter.', make: (i) => (i % 2 ? countTurns(true) : whichWay()) },
  { name: 'Pick the gear', art: '🧰', tip: 'Gear ratio = motor teeth ÷ output teeth. A 36-tooth motor gear driving a 12-tooth gear makes it 3 times as fast.', make: pickGear },
  { name: 'Speed or strength', art: '🏋️', tip: 'Gears trade speed for strength (torque). Small driving big: slow but strong, like a crane. Big driving small: fast but weak, like a fan.', make: (i) => (i % 2 ? speedStrength() : fasterSlower()) },
  { name: 'Bike gears', art: '🚲', tip: 'A bike chain links two gears. The pedal gear turns the wheel gear: 48 teeth up front and 12 at the back means 4 wheel turns per pedal turn.', make: bike },
  { name: 'Compound gears', art: '🏗️', tip: 'Put two gears on one axle and they turn together. Each step multiplies: 3 times as fast, then 3 times again, makes 9 times as fast. Clocks and cars use this.', make: compound },
  { name: 'Motor speed', art: '🏎️', tip: 'Engineers measure spin in RPM: turns per minute. Output RPM = motor RPM × motor teeth ÷ output teeth.', make: rpm },
  { name: 'Gear engineer', art: '👷', tip: 'Mix of everything: direction, speed, strength, compound gears and RPM. Think like an engineer!', make: () => pick([whichWay, countTurns, pickGear, speedStrength, compound, rpm])() },
];
export const GEAR_START = { '6-8': 1, '9-11': 1, '12+': 2 };

// ---------- the game ----------
// Ages 3–5: which way, and fast or slow, with spoken prompts and picture answers.
function tapWay(len) {
  const train = [...Array(len).keys()].map(() => ({ n: pick([12, 16, 20]) }));
  const { gears } = layout(train);
  return { train, mark: len - 1, q: 'The motor gear turns this way ↻. Which way will the blue gear turn?', say: 'Which way will the blue gear turn?', opts: ['↻', '↺'], labels: ['clockwise', 'counterclockwise'],
    answer: gears[len - 1].dir > 0 ? '↻' : '↺', why: 'Gears that touch turn opposite ways.', label: `${len} gears: direction` };
}
function tapSpeed() {
  const big = pick([30, 36, 40]), small = pick([10, 12]);
  const fast = Math.random() < 0.5;
  return { train: fast ? [{ n: big }, { n: small }] : [{ n: small }, { n: big }], mark: 1, q: 'Will the blue gear spin fast or slow?', opts: ['🐇', '🐢'], labels: ['fast', 'slow'],
    answer: fast ? '🐇' : '🐢', why: 'Little gears spin fast. Big gears spin slow.', label: fast ? 'small = fast' : 'big = slow' };
}
export const GEAR_TAP = [
  { name: 'Which way?', art: '↻', tip: 'When two gears touch, they turn opposite ways. Watch them spin!', make: (i) => tapWay(i % 3 === 2 ? 3 : 2) },
  { name: 'Gear train', art: '⚙️', tip: 'Each gear turns the next one the other way. Follow them one by one!', make: () => tapWay(rand(3, 5)) },
  { name: 'Fast or slow', art: '🐇', tip: 'A little gear spins fast. A big gear spins slow.', make: () => tapSpeed() },
  { name: 'Gear helper', art: '🔧', tip: 'Which way, fast or slow? Use everything you know!', make: (i) => (i % 2 ? tapSpeed() : tapWay(rand(2, 4))) },
];

export function playGears(root, { level, levelNo, track, onExit, onDone }) {
  const tap = track === 'tap';
  const items = [...Array(ROUND).keys()].map((i) => level.make(i));

  root.innerHTML = `
  <section class="play gearlab">
    ${hud({ levelNo, levelName: level.name, dots: ROUND })}
    <div class="gboard">
      <p class="ask" aria-live="polite"></p>
      <div class="gstage"></div>
      <p class="why" aria-live="polite"></p>
      <div class="cbar" role="group"></div>
      <div class="toast" aria-live="assertive"></div>
    </div>
    <div class="pad" role="group" aria-label="Number pad" hidden>
      <div class="padrow">${[1, 2, 3, 4, 5].map((d) => `<button class="pk" data-d="${d}">${d}</button>`).join('')}<button class="pk fn" data-act="del" aria-label="Delete">${ICON.back}</button></div>
      <div class="padrow">${[6, 7, 8, 9, 0].map((d) => `<button class="pk" data-d="${d}">${d}</button>`).join('')}<button class="pk go" data-act="enter" aria-label="Check">✓</button></div>
    </div>
    <div class="overlay"></div>
  </section>`;

  const $ = (s) => root.querySelector(s);
  const ask = $('.ask'), stage = $('.gstage'), why = $('.why'), bar = $('.cbar'), toastEl = $('.toast'), overlay = $('.overlay'), padEl = $('.pad'), board = $('.gboard');
  const dots = [...root.querySelectorAll('.dots li')];
  const T = timers();
  let dead = false, busy = true, i = -1, cur = null, typed = '', missHere = 0, firstTry = 0, mistakes = 0;
  const missed = [];

  overlay.innerHTML = introCard({ levelNo, name: level.name, tip: level.tip, art: `<span class="big-emoji">${level.art}</span>` });
  if (tap) { root.querySelector('.play').classList.add('tap'); T.later(() => say(level.tip), 300); }
  root.addEventListener('pointerdown', onPointer);
  window.addEventListener('keydown', onKey);
  function cleanup() { dead = true; T.stopAll(); window.removeEventListener('keydown', onKey); if ('speechSynthesis' in window) speechSynthesis.cancel(); }
  function start() { overlay.hidden = true; T.later(next, 200); }

  function onKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!overlay.hidden) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); unlockAudio(); start(); } return; }
    if (cur?.mode !== 'pad') return;
    if (/^[0-9]$/.test(e.key)) { e.preventDefault(); typeKey(e.key); }
    else if (e.key === 'Backspace') { e.preventDefault(); typeKey('del'); }
    else if (e.key === 'Enter') { e.preventDefault(); typeKey('enter'); }
  }
  function onPointer(e) {
    const btn = e.target.closest('button');
    if (!btn) return;
    unlockAudio();
    e.preventDefault();
    const act = btn.dataset.act;
    if (act === 'exit') { cleanup(); onExit(); return; }
    if (act === 'go') { sfx.tap(); start(); return; }
    if (busy || btn.disabled) return;
    if (act === 'del' || act === 'enter') { typeKey(act); return; }
    if (btn.dataset.d != null) { typeKey(btn.dataset.d); return; }
    if (btn.dataset.opt != null) choose(btn.dataset.opt, btn);
  }

  function show(spinAll, train = cur.train) {
    const d = drawTrain(train, { spinAll, mark: cur.mark ?? -1 });
    stage.innerHTML = d.html;
    stage.classList.toggle('chain', !!cur.chain);
    setSpeeds(stage, d.gears);
  }

  function next() {
    if (dead) return;
    i += 1;
    dots.forEach((d, n) => d.classList.toggle('now', n === i));
    if (i >= ROUND) { finish(); return; }
    cur = items[i];
    missHere = 0; typed = ''; why.textContent = '';
    ask.textContent = cur.q;
    padEl.hidden = cur.mode !== 'pad';
    if (cur.mode === 'gear') {
      show(true);
      bar.innerHTML = cur.gearOpts.map((n) => `<button class="gearopt" data-opt="${n}"><svg viewBox="${-(n * MOD + 9)} ${-(n * MOD + 9)} ${2 * (n * MOD + 9)} ${2 * (n * MOD + 9)}"><path class="teeth" d="${gearPath(n)}"/></svg><span>${n} teeth</span></button>`).join('');
    } else if (cur.mode === 'pad') {
      show(false);
      bar.innerHTML = `<div class="qcard gans"><div class="ans" aria-live="polite"><span class="typed"></span><span class="hintn"></span></div><span class="unit">${cur.unit || 'turns'}</span></div>`;
    } else {
      show(false);
      bar.innerHTML = cur.opts.map((o, k) => `<button class="btn btn-ghost gopt" data-opt="${o}"${cur.labels ? ` aria-label="${cur.labels[k]}"` : ''}>${o}</button>`).join('');
    }
    stage.classList.remove('in'); void stage.offsetWidth; stage.classList.add('in');
    if (tap) say(cur.say || cur.q);
    busy = false;
  }

  function typeKey(k) {
    if (busy || cur.mode !== 'pad') return;
    const typedEl = bar.querySelector('.typed');
    if (k === 'del') typed = typed.slice(0, -1);
    else if (k === 'enter') { if (typed) choose(String(Number(typed)), null); return; }
    else if (typed.length < 5) typed += k;
    typedEl.textContent = typed;
    typedEl.parentElement.classList.remove('bad');
    sfx.key();
  }

  function choose(opt, btn) {
    if (opt === cur.answer) {
      busy = true;
      if (btn) btn.classList.add('right');
      if (cur.mode === 'gear') show(true, [...cur.train, { n: Number(cur.answer) }]);
      else show(true);
      if (cur.mode === 'pad') bar.querySelector('.typed').textContent = cur.answer;
      why.textContent = cur.why;
      if (missHere === 0) firstTry += 1; else missed.push(cur.label);
      dots[i].classList.add('made');
      sfx.swish();
      toast(toastEl, pick(['Smooth!', 'Engineered!', 'Correct!', 'In gear!', 'Nice!']));
      if (tap) say(cur.why);
      const r = board.getBoundingClientRect();
      confetti(board, r.width / 2, r.height * 0.4, 12);
      T.later(next, 2600);
      return;
    }
    mistakes += 1; missHere += 1;
    sfx.oops();
    why.textContent = cur.why;
    if (tap) say(cur.why);
    if (btn) { wiggle(btn); btn.disabled = true; btn.classList.add('nope'); }
    else {
      const typedEl = bar.querySelector('.typed');
      typedEl.parentElement.classList.add('bad'); wiggle(bar.querySelector('.qcard')); typed = '';
      T.later(() => { if (!busy) { typedEl.textContent = ''; typedEl.parentElement.classList.remove('bad'); } }, 600);
      if (missHere >= 2) bar.querySelector('.hintn').textContent = `Answer: ${cur.answer}`;
    }
    if (btn && missHere >= 2) bar.querySelector(`[data-opt="${cur.answer}"]`)?.classList.add('glow');
  }

  function finish() {
    busy = true;
    cleanup();
    const stars = mistakes <= 1 ? 3 : mistakes <= 3 ? 2 : 1;
    onDone({ stars, made: firstTry, total: ROUND, missed, extra: [{ v: mistakes, label: mistakes === 1 ? 'slip' : 'slips' }] });
  }
  return cleanup;
}
