// Royal Tea Party: early math at a princess tea party. Counting, more and
// fewer, patterns, one-to-one matching, adding, taking away, fair sharing,
// doubles and shapes. Finishing levels earns Dress-up treasures.
import { pick, rand, shuffle } from './kit.js';

const items = (emo, n, cls = '') => `<span class="tset ${cls}">${Array.from({ length: n }, () => `<i>${emo}</i>`).join('')}</span>`;
const nums = (right, lo, hi, n = 3) => {
  const pool = [...Array(hi - lo + 1).keys()].map((k) => k + lo).filter((x) => x !== right);
  return shuffle([right, ...shuffle(pool).slice(0, n - 1)]).map((x) => ({ v: x, html: `<b class="qnum">${x}</b>`, label: String(x) }));
};
const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const FRIENDS = ['👸', '🦄', '🐰', '🐶', '🐱', '🐸'];

function count(emo, word, lo, hi) {
  const n = rand(lo, hi);
  return { say: `How many ${word} are on the table?`, show: items(emo, n),
    opts: nums(n, Math.max(1, n - 3), Math.min(hi + 2, n + 3)), answer: n,
    why: 'Touch each one as you count. Count each one just once.', win: `${NUMBER_WORDS[n]} ${word}!`, label: `count ${n}` };
}
function moreFewer(i) {
  const fewer = i % 2 === 1;
  const a = rand(1, 6);
  let b = rand(1, 7);
  while (b === a) b = rand(1, 7);
  const ans = fewer ? Math.min(a, b) : Math.max(a, b);
  return { say: `Which plate has ${fewer ? 'fewer' : 'more'} strawberries?`,
    opts: shuffle([a, b]).map((x) => ({ v: x, html: items('🍓', x, 'plate'), label: `${x} strawberries` })), answer: ans,
    why: fewer ? 'Fewer means not as many. Count each plate.' : 'More means a bigger number. Count each plate.',
    win: `${NUMBER_WORDS[ans]} is ${fewer ? 'fewer' : 'more'}!`, label: fewer ? 'fewer' : 'more' };
}
const GEMS = ['💎', '🌸', '⭐', '💜', '🍓'];
function necklace(i) {
  const [a, b, c] = shuffle([...GEMS]);
  const unit = [[a, b], [a, a, b], [a, b, c], [a, b, b]][i % 4];
  const seq = Array.from({ length: unit.length * 2 + 2 }, (_, k) => unit[k % unit.length]);
  const ans = seq.pop();
  const opts = shuffle([...new Set([ans, a, b, c])]).slice(0, 3);
  if (!opts.includes(ans)) opts[0] = ans;
  return { say: 'The princess is making a necklace. Which bead comes next?',
    show: `<span class="tset beads">${seq.map((x) => `<i>${x}</i>`).join('')}<i class="q">?</i></span>`,
    opts: shuffle(opts).map((x) => ({ v: x, html: `<span class="pics">${x}</span>`, label: 'bead' })), answer: ans,
    why: 'Say the pattern out loud. What repeats?', win: 'A perfect pattern!', label: 'necklace pattern' };
}
function cups() {
  const n = rand(2, 5);
  const k = rand(Math.max(0, n - 3), n);
  const guests = shuffle([...FRIENDS]).slice(0, n);
  return { say: 'Every friend needs a teacup. How many more cups do we need?',
    show: `<span class="tset guests">${guests.map((g) => `<i>${g}</i>`).join('')}</span>${items('☕', k)}`,
    opts: nums(n - k, 0, 4), answer: n - k,
    why: 'Give each friend one cup. How many friends are left without a cup?', win: n === k ? 'Everyone has a cup already!' : `${NUMBER_WORDS[n - k]} more ${n - k === 1 ? 'cup' : 'cups'}!`, label: `${n} friends, ${k} cups` };
}
function add() {
  const a = rand(1, 5), b = rand(1, 5);
  return { say: `${a} cupcakes and ${b} more. How many cupcakes in all?`, text: 'How many cupcakes in all?',
    show: `${items('🧁', a)}<b class="plus">+</b>${items('🧁', b)}`, opts: nums(a + b, Math.max(2, a + b - 3), a + b + 3), answer: a + b,
    why: `Start at ${a}, then count on ${b} more.`, win: `${a} plus ${b} is ${a + b}!`, label: `${a} + ${b}` };
}
function takeAway() {
  const n = rand(3, 8), k = rand(1, Math.min(4, n - 1));
  const who = pick([['the puppy', '🐶'], ['the bunny', '🐰'], ['the dragon', '🐉']]);
  return { say: `There are ${n} cookies. ${who[0][0].toUpperCase() + who[0].slice(1)} eats ${k}. How many are left?`, text: 'How many cookies are left?',
    show: `<span class="tset">${Array.from({ length: n }, (_, j) => `<i${j >= n - k ? ' class="gone"' : ''}>🍪</i>`).join('')}</span><span class="pics sm">${who[1]}</span>`,
    opts: nums(n - k, Math.max(0, n - k - 2), n), answer: n - k,
    why: 'Count only the cookies that are still on the plate.', win: `${n} take away ${k} is ${n - k}.`, label: `${n} - ${k}` };
}
function share() {
  const f = rand(2, 3), each = rand(1, 3);
  const friends = shuffle([...FRIENDS]).slice(0, f);
  return { say: `Share ${f * each} cookies fairly with ${f} friends. How many cookies does each friend get?`, text: 'How many does each friend get?',
    show: `${items('🍪', f * each)}<span class="tset guests">${friends.map((g) => `<i>${g}</i>`).join('')}</span>`,
    opts: nums(each, 1, 5), answer: each,
    why: 'Give one cookie to each friend, then another, until they\'re all gone.', win: `${each} each. That's fair!`, label: `${f * each} shared by ${f}` };
}
function doubles() {
  const n = rand(1, 5);
  return { say: `Two tables. Each table has ${n} teacups. How many teacups altogether?`, text: 'How many teacups altogether?',
    show: `${items('☕', n, 'table')}${items('☕', n, 'table')}`, opts: nums(n * 2, Math.max(2, n * 2 - 3), n * 2 + 3), answer: n * 2,
    why: `Double ${n} means ${n} and ${n} more.`, win: `Double ${n} is ${n * 2}!`, label: `double ${n}` };
}
const SHAPES = {
  circle: '<circle cx="40" cy="40" r="30"/>',
  square: '<rect x="12" y="12" width="56" height="56" rx="6"/>',
  triangle: '<path d="M40 8 L74 70 L6 70 Z" stroke-linejoin="round"/>',
  star: '<path d="M40 6 L49 30 L75 30 L54 46 L62 72 L40 56 L18 72 L26 46 L5 30 L31 30 Z" stroke-linejoin="round"/>',
  heart: '<path d="M40 70 Q8 48 10 26 Q14 8 32 12 Q38 14 40 22 Q42 14 48 12 Q66 8 70 26 Q72 48 40 70 Z"/>',
  rectangle: '<rect x="4" y="22" width="72" height="38" rx="6"/>',
};
const cookie = (s) => `<svg class="cookie" viewBox="0 0 80 80" aria-hidden="true"><g fill="#f2c27b" stroke="#c98a3d" stroke-width="4">${SHAPES[s]}</g><circle cx="32" cy="38" r="3.5" fill="#6b3f22"/><circle cx="48" cy="44" r="3.5" fill="#6b3f22"/><circle cx="40" cy="30" r="3" fill="#ff8cc0"/></svg>`;
function shapes() {
  const s = pick(Object.keys(SHAPES));
  const others = shuffle(Object.keys(SHAPES).filter((x) => x !== s && !(s === 'square' && x === 'rectangle') && !(s === 'rectangle' && x === 'square'))).slice(0, 2);
  return { say: `Find the ${s} cookie!`, opts: shuffle([s, ...others]).map((x) => ({ v: x, html: cookie(x), label: 'cookie' })), answer: s,
    why: { circle: 'A circle is round all the way around.', square: 'A square has 4 sides, all the same.', triangle: 'A triangle has 3 sides and 3 corners.', star: 'A star has 5 points.', heart: 'A heart, like a valentine!', rectangle: 'A rectangle has 4 sides: 2 long and 2 short.' }[s],
    win: `That's the ${s}!`, label: s };
}

export const TEA_LEVELS = [
  { name: 'Count the cupcakes', art: '🧁', tip: 'Welcome to the tea party! Count the treats. Touch each one as you count.', make: () => count('🧁', 'cupcakes', 1, 5) },
  { name: 'Cookie count', art: '🍪', tip: 'More cookies! Count all the way to ten.', make: () => count('🍪', 'cookies', 4, 10) },
  { name: 'More or fewer', art: '🍓', tip: 'Which plate has more strawberries? Which has fewer?', make: (i) => moreFewer(i) },
  { name: 'Bead necklaces', art: '💎', tip: 'Beads in a pattern repeat. Find the bead that comes next!', make: (i) => necklace(i) },
  { name: 'A cup for everyone', art: '☕', tip: 'Every friend gets one teacup. How many more cups do we need?', make: () => cups() },
  { name: 'Adding treats', art: '➕', tip: 'Put two groups together and count them all.', make: () => add() },
  { name: 'Take away', art: '🐶', tip: 'Uh oh, someone is snacking! How many treats are left?', make: () => takeAway() },
  { name: 'Fair sharing', art: '🤝', tip: 'Sharing fairly means everyone gets the same number.', make: () => share() },
  { name: 'Double tables', art: '👯', tip: 'Doubles are the same number twice: 3 and 3 make 6.', make: () => doubles() },
  { name: 'Cookie shapes', art: '⭐', tip: 'The baker made cookies in every shape. Find the right one!', make: () => shapes() },
];
export const TEA_START = { '3-5': 1, '6-8': 5 };
