// Number Lab: number theory. Primes, factors, divisibility, GCF/LCM,
// clock (modular) math, squares and number bases. Every miss explains why.
import { sfx, unlockAudio } from './sound.js';
import { hud, introCard, pick, rand, shuffle, bump, wiggle, toast, confetti, timers, ICON } from './kit.js';

// ---------- number helpers ----------
const isPrime = (n) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; };
const factorsOf = (n) => [...Array(n).keys()].map((k) => k + 1).filter((d) => n % d === 0);
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const lcm = (a, b) => (a / gcd(a, b)) * b;
const smallestFactor = (n) => { for (let d = 2; d * d <= n; d++) if (n % d === 0) return d; return n; };
const pairOf = (n) => { const d = smallestFactor(n); return `${n} = ${d} × ${n / d}`; };
const digitSum = (n) => String(n).split('').reduce((a, c) => a + Number(c), 0);

// Half the yes/no questions should be "yes": pick from whichever pool is due.
const coin = () => Math.random() < 0.5;
function wanting(want, make, test) { for (let t = 0; t < 200; t++) { const x = make(); if (test(x) === want) return x; } return make(); }

// ---------- question makers ----------
// Each returns { mode, ...data, why, label }.
const two = (q, a, b, right, why, label) => ({ mode: 'two', q, opts: [a, b], answer: right, why, label });
const padQ = (q, answer, why, label, opts = {}) => ({ mode: 'pad', q, answer: String(answer), why, label, ...opts });

export const NUMBER_LEVELS = [
  { name: 'Even or odd', art: '2️⃣', count: 8,
    tip: 'Even numbers split into two equal groups. Just look at the last digit: 0, 2, 4, 6 or 8 means even.',
    make: () => { const n = rand(10, 999); const even = n % 2 === 0; return two(`${n}`, 'Even', 'Odd', even ? 'Even' : 'Odd', `${n} ends in ${n % 10}, so it's ${even ? 'even' : 'odd'}.`, `even/odd ${n}`); } },
  { name: 'Multiples', art: '✖️', count: 3,
    tip: 'Multiples of 3 are what you land on counting by 3s: 3, 6, 9, 12… Tap every multiple on the board.',
    make: () => { const k = pick([2, 3, 4, 5, 6]); return { mode: 'grid', q: `Tap every multiple of ${k}`, from: 1, to: 30, hit: (x) => x % k === 0, whyFor: (x) => `${x} ÷ ${k} leaves ${x % k} left over.`, label: `multiples of ${k}` }; } },
  { name: 'Factors', art: '🧩', count: 3,
    tip: 'Factors are numbers that divide in evenly. The factors of 12 are 1, 2, 3, 4, 6 and 12, because 12 = 1 × 12 = 2 × 6 = 3 × 4.',
    make: () => { const n = pick([12, 18, 20, 24, 28, 30, 36]); return { mode: 'grid', q: `Tap every factor of ${n}`, from: 1, to: n, hit: (x) => n % x === 0, whyFor: (x) => `${n} ÷ ${x} leaves ${n % x} left over.`, label: `factors of ${n}` }; } },
  { name: 'Prime or not?', art: '💎', count: 8,
    tip: 'A prime number has exactly two factors: 1 and itself. 7 is prime. 9 is not, because 9 = 3 × 3. And 1 is not prime: it has only one factor.',
    make: () => { const n = wanting(coin(), () => rand(2, 99), isPrime); const p = isPrime(n); return two(`${n}`, 'Prime', 'Not prime', p ? 'Prime' : 'Not prime', p ? `${n} has only two factors: 1 and ${n}.` : `${pairOf(n)}, so it isn't prime.`, `prime? ${n}`); } },
  { name: 'Prime sieve', art: '🕸️', count: 2,
    tip: 'Over 2,000 years ago, Eratosthenes found primes with a sieve: cross out multiples of 2, then 3, then 5, then 7. What\'s left is prime. Tap every prime.',
    make: (i) => ({ mode: 'grid', q: 'Tap every prime number', from: i ? 51 : 1, to: i ? 100 : 50, hit: isPrime, whyFor: (x) => (x === 1 ? '1 is not prime: it has only one factor.' : `${pairOf(x)}, so it isn't prime.`), label: i ? 'primes 51–100' : 'primes to 50' }) },
  { name: 'Divisibility tricks', art: '🔍', count: 8,
    tip: 'Shortcuts: by 2 if it ends in an even digit. By 3 if its digits add up to a multiple of 3. By 4 if its last two digits are. By 5 if it ends in 0 or 5. By 9 if its digits add up to a multiple of 9.',
    make: () => {
      const d = pick([2, 3, 4, 5, 9, 3, 9]);
      const n = wanting(coin(), () => rand(100, 9999), (x) => x % d === 0);
      const yes = n % d === 0;
      const s = digitSum(n);
      const why = {
        2: `${n} ends in ${n % 10}, which is ${n % 2 ? 'odd' : 'even'}.`,
        3: `The digits add to ${s}, and ${s} is ${s % 3 ? 'not ' : ''}a multiple of 3.`,
        4: `The last two digits, ${String(n % 100).padStart(2, '0')}, are ${(n % 100) % 4 ? 'not ' : ''}a multiple of 4.`,
        5: `${n} ends in ${n % 10}.`,
        9: `The digits add to ${s}, and ${s} is ${s % 9 ? 'not ' : ''}a multiple of 9.`,
      }[d];
      return two(`Is ${n} divisible by ${d}?`, 'Yes', 'No', yes ? 'Yes' : 'No', why, `${n} ÷ ${d}`);
    } },
  { name: 'Factor trees', art: '🌳', count: 4,
    tip: 'Every whole number above 1 is built from primes in exactly one way. Split the number into two factors, then keep splitting until every branch ends in a prime.',
    make: () => { const n = pick([12, 18, 20, 24, 28, 30, 36, 40, 42, 45, 48, 54, 56, 60, 63, 72, 84, 90, 96, 100]); return { mode: 'tree', n, label: `factor tree ${n}` }; } },
  { name: 'Greatest common factor', art: '🤝', count: 6,
    tip: 'The greatest common factor (GCF) is the biggest number that divides both. For 12 and 18: factors of 12 are 1, 2, 3, 4, 6, 12, factors of 18 are 1, 2, 3, 6, 9, 18. The biggest shared one is 6.',
    make: () => {
      let a, b;
      do { const g = rand(2, 12); a = g * rand(1, 6); b = g * rand(2, 7); } while (a === b || a > 72 || b > 84 || a < 4);
      const g = gcd(a, b);
      const shared = factorsOf(a).filter((x) => b % x === 0);
      return padQ(`GCF of ${a} and ${b}`, g, `Factors that divide both ${a} and ${b}: ${shared.join(', ')}. The biggest is ${g}.`, `GCF ${a}, ${b}`);
    } },
  { name: 'Least common multiple', art: '🔁', count: 6,
    tip: 'The least common multiple (LCM) is the smallest number both divide into. Count by each: 4, 8, 12… and 6, 12… They first meet at 12.',
    make: () => {
      let a, b;
      do { a = rand(2, 12); b = rand(2, 12); } while (a === b || lcm(a, b) > 90);
      const l = lcm(a, b);
      const ms = (k) => { const m = []; for (let x = k; x <= l; x += k) m.push(x); return m.length > 6 ? `${m.slice(0, 3).join(', ')}, … ${l}` : m.join(', '); };
      return padQ(`LCM of ${a} and ${b}`, l, `Multiples of ${a}: ${ms(a)}. Multiples of ${b}: ${ms(b)}. First shared: ${l}.`, `LCM ${a}, ${b}`);
    } },
  { name: 'Clock math', art: '🕒', count: 8,
    tip: 'A clock wraps around after 12, so 10 o\'clock plus 5 hours is 3 o\'clock. Mathematicians call this modular arithmetic: "17 mod 5" means the remainder when 17 is divided by 5, which is 2.',
    make: (i) => {
      if (i % 2 === 0) {
        const h = rand(1, 12), k = rand(3, 11), t = ((h + k - 1) % 12) + 1;
        return padQ(`It's ${h} o'clock. What time will it be in ${k} hours?`, t, h + k > 12 ? `${h} + ${k} = ${h + k}. Past 12, start again: ${h + k} − 12 = ${t}.` : `${h} + ${k} = ${t}. No need to wrap past 12.`, `${h} o'clock + ${k}`, { small: true });
      }
      const m = rand(3, 12), a = rand(m + 1, 60);
      return padQ(`${a} mod ${m} = ?`, a % m, `${a} = ${Math.floor(a / m)} × ${m} + ${a % m}. The remainder is ${a % m}.`, `${a} mod ${m}`);
    } },
  { name: 'Squares and roots', art: '⬛', count: 8,
    tip: 'A square number is a number times itself: 5 × 5 = 25, written 5². The square root goes backward: √25 = 5, because 5 × 5 = 25.',
    make: (i) => { const n = rand(2, 15); return i % 2 ? padQ(`√${n * n} = ?`, n, `${n} × ${n} = ${n * n}, so √${n * n} = ${n}.`, `√${n * n}`) : padQ(`${n}² = ?`, n * n, `${n}² means ${n} × ${n} = ${n * n}.`, `${n}²`); } },
  { name: 'Number bases', art: '💻', count: 8,
    tip: 'We count in tens. Computers count in twos (binary): places are worth 16, 8, 4, 2, 1. 1101 is 8 + 4 + 1 = 13. Hexadecimal counts in sixteens, using A to F for 10 to 15: 1A = 16 + 10 = 26.',
    make: (i) => {
      const kind = i % 3;
      if (kind === 0) { const n = rand(2, 31); return padQ(`Write ${n} in binary`, n.toString(2), `${n} = ${n.toString(2).split('').map((b, k, arr) => (b === '1' ? 2 ** (arr.length - 1 - k) : 0)).filter(Boolean).join(' + ')}, so it's ${n.toString(2)}.`, `${n} → binary`, { binary: true }); }
      if (kind === 1) { const n = rand(5, 31); const b = n.toString(2); return padQ(`Binary ${b} = ?`, n, `${b.split('').map((d, k) => (d === '1' ? 2 ** (b.length - 1 - k) : 0)).filter(Boolean).join(' + ')} = ${n}.`, `binary ${b}`); }
      const n = rand(17, 255); const h = n.toString(16).toUpperCase();
      return padQ(`Hex ${h} = ?`, n, `${[...h].map((c) => (/[A-F]/.test(c) ? `${c} (${parseInt(c, 16)})` : c)).join(' × 16 + ')} = ${parseInt(h[0], 16) * 16} + ${parseInt(h[1], 16)} = ${n}.`, `hex ${h}`);
    } },
];
export const NUMBER_START = { '6-8': 1, '9-11': 3, '12+': 4 };

// ---------- the game ----------
export function playNumber(root, { level, levelNo, onExit, onDone }) {
  const N = level.count;
  const items = [...Array(N).keys()].map((i) => level.make(i));

  root.innerHTML = `
  <section class="play numlab">
    ${hud({ levelNo, levelName: level.name, dots: N })}
    <div class="nboard">
      <div class="nstage"></div>
      <p class="why" aria-live="polite"></p>
      <div class="toast" aria-live="assertive"></div>
    </div>
    <div class="pad" role="group" aria-label="Number pad" hidden>
      <div class="padrow">${[1, 2, 3, 4, 5].map((d) => `<button class="pk" data-d="${d}">${d}</button>`).join('')}<button class="pk fn" data-act="del" aria-label="Delete">${ICON.back}</button></div>
      <div class="padrow">${[6, 7, 8, 9, 0].map((d) => `<button class="pk" data-d="${d}">${d}</button>`).join('')}<button class="pk go" data-act="enter" aria-label="Check">✓</button></div>
    </div>
    <div class="overlay"></div>
  </section>`;

  const $ = (s) => root.querySelector(s);
  const stage = $('.nstage'), why = $('.why'), toastEl = $('.toast'), overlay = $('.overlay'), padEl = $('.pad'), boardEl = $('.nboard');
  const dots = [...root.querySelectorAll('.dots li')];
  const T = timers();
  let dead = false, busy = true, i = -1, cur = null, typed = '', missHere = 0, firstTry = 0, mistakes = 0;
  let found = 0, need = 0, tree = null;
  const missed = [];

  overlay.innerHTML = introCard({ levelNo, name: level.name, tip: level.tip, art: `<span class="big-emoji">${level.art}</span>` });
  root.addEventListener('pointerdown', onPointer);
  window.addEventListener('keydown', onKey);

  function cleanup() { dead = true; T.stopAll(); window.removeEventListener('keydown', onKey); }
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
    if (btn.dataset.opt != null) { pickTwo(btn); return; }
    if (btn.dataset.cell != null) { tapCell(btn); return; }
    if (btn.dataset.split != null) { split(btn); }
  }

  function next() {
    if (dead) return;
    i += 1;
    dots.forEach((d, n) => d.classList.toggle('now', n === i));
    if (i >= N) { finish(); return; }
    cur = items[i];
    missHere = 0; typed = ''; why.textContent = '';
    padEl.hidden = cur.mode !== 'pad';
    boardEl.dataset.mode = cur.mode;
    if (cur.mode === 'two') {
      stage.innerHTML = `<div class="qcard nq in"><div class="nqt">${cur.q}</div></div>
        <div class="twobtns">${cur.opts.map((o, k) => `<button class="btn ${k ? 'btn-blue' : 'btn-green'} twob" data-opt="${o}">${o}</button>`).join('')}</div>`;
    } else if (cur.mode === 'pad') {
      stage.innerHTML = `<div class="qcard nq in${cur.small ? ' small' : ''}"><div class="nqt">${cur.q}</div><div class="ans" aria-live="polite"><span class="typed"></span><span class="hintn"></span></div></div>`;
    } else if (cur.mode === 'grid') {
      need = 0; found = 0;
      const cells = [];
      for (let x = cur.from; x <= cur.to; x++) { cells.push(x); if (cur.hit(x)) need += 1; }
      const cols = cells.length > 30 ? 10 : cells.length > 20 ? 6 : Math.min(6, cells.length);
      stage.innerHTML = `<p class="nask">${cur.q} <span class="left">${need} to find</span></p>
        <div class="ngrid c${cols}">${cells.map((x) => `<button class="cell" data-cell="${x}">${x}</button>`).join('')}</div>`;
    } else if (cur.mode === 'tree') {
      tree = { parts: [cur.n], rows: [] };
      drawTree();
    }
    stage.classList.remove('in'); void stage.offsetWidth; stage.classList.add('in');
    busy = false;
  }

  // ----- yes/no and two-choice -----
  function pickTwo(btn) {
    if (btn.dataset.opt === cur.answer) { btn.classList.add('right'); why.textContent = cur.why; win(1700); }
    else { wiggle(btn); miss(cur.why); btn.disabled = true; btn.classList.add('nope'); stage.querySelector(`[data-opt="${cur.answer}"]`)?.classList.add('glow'); }
  }

  // ----- number pad -----
  function typeKey(k) {
    if (busy || cur.mode !== 'pad') return;
    const typedEl = stage.querySelector('.typed');
    if (k === 'del') typed = typed.slice(0, -1);
    else if (k === 'enter') { if (typed) check(); return; }
    else if (cur.binary && !/[01]/.test(k)) { wiggle(padEl.querySelector(`[data-d="${k}"]`)); return; }
    else if (typed.length < 6) typed += k;
    typedEl.textContent = typed;
    typedEl.parentElement.classList.remove('bad');
    sfx.key();
  }
  function check() {
    const typedEl = stage.querySelector('.typed');
    const got = cur.binary ? typed.replace(/^0+(?=.)/, '') : String(Number(typed));
    if (got === cur.answer) { typedEl.textContent = cur.answer; stage.querySelector('.qcard').classList.add('right'); why.textContent = cur.why; win(1700); return; }
    miss(cur.why);
    typedEl.parentElement.classList.add('bad');
    wiggle(stage.querySelector('.qcard'));
    typed = '';
    T.later(() => { if (!busy) { typedEl.textContent = ''; typedEl.parentElement.classList.remove('bad'); } }, 600);
    if (missHere >= 2) stage.querySelector('.hintn').textContent = `Answer: ${cur.answer}`;
  }

  // ----- tap-all grid -----
  function tapCell(btn) {
    const x = Number(btn.dataset.cell);
    if (btn.classList.contains('found')) return;
    if (cur.hit(x)) {
      btn.classList.add('found'); btn.disabled = true; found += 1;
      sfx.pop(); bump(btn, 1.15);
      stage.querySelector('.left').textContent = need - found ? `${need - found} to find` : 'All found!';
      if (found === need) { why.textContent = ''; win(1300); }
    } else {
      btn.classList.add('wrong'); wiggle(btn);
      T.later(() => btn.classList.remove('wrong'), 700);
      miss(cur.whyFor(x));
    }
  }

  // ----- factor tree -----
  function drawTree() {
    const comp = tree.parts.findIndex((x) => !isPrime(x));
    const done = comp < 0;
    const sorted = [...tree.parts].sort((a, b) => a - b);
    let opts = [];
    if (!done) {
      const c = tree.parts[comp];
      const good = factorsOf(c).filter((d) => d > 1 && d < c && d * d <= c);
      const bad = shuffle([2, 3, 4, 5, 6, 7, 8, 9].filter((d) => c % d !== 0 && d < c)).slice(0, Math.max(1, 4 - Math.min(3, good.length)));
      opts = shuffle([...shuffle(good).slice(0, 3), ...bad]).sort((a, b) => a - b);
    }
    stage.innerHTML = `
      <p class="nask">${done ? `${cur.n} = ${sorted.join(' × ')}` : `Split <b>${tree.parts[comp]}</b>: which number divides it?`}</p>
      <div class="tree">
        ${tree.rows.map((r) => `<div class="trow"><span class="tn">${r.n}</span><span class="tarrow">→</span><span class="tn p${isPrime(r.a) ? ' prime' : ''}">${r.a}</span><span class="tx">×</span><span class="tn p${isPrime(r.b) ? ' prime' : ''}">${r.b}</span></div>`).join('')}
        <div class="tparts">${tree.parts.map((x, k) => `<span class="chip${isPrime(x) ? ' prime' : ''}${k === comp ? ' now' : ''}">${x}</span>`).join('<span class="tx">×</span>')}</div>
      </div>
      ${done ? '' : `<div class="twobtns">${opts.map((d) => `<button class="btn btn-ghost splitb" data-split="${d}">${d}</button>`).join('')}</div>`}`;
    return done;
  }
  function split(btn) {
    const d = Number(btn.dataset.split);
    const k = tree.parts.findIndex((x) => !isPrime(x));
    const c = tree.parts[k];
    if (c % d) { wiggle(btn); btn.disabled = true; btn.classList.add('nope'); miss(`${c} ÷ ${d} leaves ${c % d} left over.`); return; }
    sfx.pop();
    why.textContent = '';
    tree.rows.push({ n: c, a: d, b: c / d });
    tree.parts.splice(k, 1, d, c / d);
    if (drawTree()) { why.textContent = 'Every branch ends in a prime!'; win(1900); }
  }

  // ----- scoring -----
  function win(wait) {
    busy = true;
    if (missHere === 0) firstTry += 1; else missed.push(cur.label);
    dots[i].classList.add('made');
    sfx.swish();
    toast(toastEl, pick(['Correct!', 'Brilliant!', 'Math whiz!', 'Exactly!', 'Nailed it!']));
    const r = boardEl.getBoundingClientRect();
    confetti(boardEl, r.width / 2, r.height * 0.35, 12);
    T.later(next, wait);
  }
  function miss(text) {
    mistakes += 1; missHere += 1;
    sfx.oops();
    why.textContent = text;
  }

  function finish() {
    busy = true;
    cleanup();
    const stars = mistakes <= 1 ? 3 : mistakes <= 3 ? 2 : 1;
    onDone({ stars, made: firstTry, total: N, missed, extra: [{ v: mistakes, label: mistakes === 1 ? 'slip' : 'slips' }] });
  }

  return cleanup;
}

// ---------- ages 3–5: the same big ideas, with pictures ----------
// Even/odd as "everyone has a partner", division as fair sharing, patterns,
// skip counting and equal groups (the start of multiplication).
const CRITTERS = ['🐧', '🐞', '🐥', '🦆', '🐸', '🐢'];
const row = (e, n) => `<span class="pics">${e.repeat(n)}</span>`;
const numOpts = (ans, lo, hi, n = 3) => {
  const set = new Set([ans]);
  while (set.size < n) { const x = rand(lo, hi); if (x !== ans) set.add(x); }
  return [...set].sort((a, b) => a - b).map((x) => ({ v: x, html: `<b class="qnum">${x}</b>` }));
};
const COUNT_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

function partners() {
  const n = rand(2, 10), e = pick(CRITTERS);
  const pairs = Array.from({ length: Math.ceil(n / 2) }, (_, k) => `<span class="pair">${e.repeat(Math.min(2, n - k * 2))}</span>`).join('');
  const even = n % 2 === 0;
  return { say: 'Can everyone hold hands with a partner?', show: `<div class="pairs">${pairs}</div>`,
    opts: [{ v: 'yes', html: '👫<span>Yes</span>', label: 'Yes' }, { v: 'no', html: '🙋<span>No</span>', label: 'No, one is left over' }], answer: even ? 'yes' : 'no',
    why: 'Look for one all by itself.', win: even ? `Yes! ${n} is even. Everyone has a partner.` : `Right! ${n} is odd. One is left over.`, label: `${n} even or odd` };
}
function share() {
  const kids = rand(2, 3), each = rand(1, kids === 2 ? 5 : 3), total = kids * each, t = pick(['🍪', '🍓', '🧁', '🍎']);
  return { say: `Share the treats fairly with ${COUNT_WORDS[kids]} friends. How many does each friend get?`,
    show: `<div class="share">${row(t, total)}<span class="pics kids">${'🧒'.repeat(kids)}</span></div>`,
    opts: numOpts(each, 1, 6), answer: each,
    why: 'Give one to each friend, then again, until the treats are gone.', win: `${total} shared by ${kids} is ${each} each!`, label: `${total} ÷ ${kids}` };
}
const PATTERNS = [['🔴', '🔵'], ['⭐', '🌙'], ['🍎', '🍌'], ['🐶', '🐱'], ['❤️', '💛'], ['🔺', '🔷']];
function pattern(i) {
  const [a, b] = pick(PATTERNS), c = pick(['⚪', '🌸', '🍇', '🐟'].filter((x) => x !== a && x !== b));
  const unit = i < 2 ? [a, b] : i < 4 ? [a, a, b] : [a, b, c];
  const len = unit.length * 2 + rand(0, unit.length - 1);
  const seq = Array.from({ length: len }, (_, k) => unit[k % unit.length]);
  const ans = unit[len % unit.length];
  const choices = shuffle([...new Set([a, b, c])]);
  return { say: 'What comes next?', show: `<div class="pics seq">${seq.join('')}<span class="qmark">?</span></div>`,
    opts: choices.map((x) => ({ v: x, html: `<span class="pics">${x}</span>` })), answer: ans,
    why: 'Point and say the pattern out loud.', label: `pattern ${unit.join('')}` };
}
function byTwos() {
  const n = rand(2, 5), e = pick(['👟', '🧦', '🧤', '👀']);
  return { say: 'Count by twos! How many in all?', show: `<div class="pairs">${Array.from({ length: n }, () => `<span class="pair">${e}${e}</span>`).join('')}</div>`,
    opts: numOpts(n * 2, 2, 12), answer: n * 2,
    why: `Count each pair: ${Array.from({ length: n }, (_, k) => (k + 1) * 2).join(', ')}.`, win: `${Array.from({ length: n }, (_, k) => (k + 1) * 2).join(', ')}!`, label: `${n} pairs` };
}
function groups() {
  const g = rand(2, 3), s = rand(2, 4), e = pick(['⭐', '🌸', '🐞', '🍓']);
  return { say: `${COUNT_WORDS[g][0].toUpperCase() + COUNT_WORDS[g].slice(1)} groups of ${COUNT_WORDS[s]}. How many in all?`,
    show: `<div class="pairs">${Array.from({ length: g }, () => `<span class="pair grp">${e.repeat(s)}</span>`).join('')}</div>`,
    opts: numOpts(g * s, 3, 12), answer: g * s,
    why: `Count every one. Or count by ${COUNT_WORDS[s]}s!`, win: `${g} groups of ${s} make ${g * s}!`, label: `${g} × ${s}` };
}

export const NUMBER_TAP = [
  { name: 'Partners', art: '👫', tip: 'Can everyone find a partner? If yes, the number is even. If one is left over, it is odd.', quiz: true, make: () => partners() },
  { name: 'Fair share', art: '🍪', tip: 'Share the treats so every friend gets the same number.', quiz: true, make: () => share() },
  { name: 'Patterns', art: '🔴🔵', tip: 'Patterns repeat. Say them out loud to find what comes next!', quiz: true, make: (i) => pattern(i) },
  { name: 'Count by twos', art: '🧦', tip: 'Things that come in pairs, like socks, are quick to count by twos: 2, 4, 6!', quiz: true, make: () => byTwos() },
  { name: 'Equal groups', art: '⭐', tip: 'When every group has the same number, you can count by groups.', quiz: true, make: () => groups() },
];
