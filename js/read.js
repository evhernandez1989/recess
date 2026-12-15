// Read with Me: learning to read, step by step. Hearing rhymes and first
// sounds comes before reading (ages 3–5); then simple words, word families,
// sight words, blends, silent e and short sentences (ages 6–8).
// The game never says a word the child is meant to read until they answer.
import { pick, shuffle } from './kit.js';

// ---------- word bank (Emoji 11 or older, so Fire tablets show them) ----------
export const PIC = {
  apple: '🍎', bear: '🐻', bus: '🚌', cat: '🐱', car: '🚗', dog: '🐶', duck: '🦆', egg: '🥚', fish: '🐟', fox: '🦊',
  goat: '🐐', grapes: '🍇', hat: '🎩', house: '🏠', jeans: '👖', key: '🔑', lion: '🦁', lemon: '🍋', moon: '🌙', mouse: '🐭',
  nose: '👃', octopus: '🐙', pig: '🐷', pizza: '🍕', queen: '👸', rabbit: '🐰', ring: '💍', sun: '☀️', snake: '🐍', tree: '🌳',
  turtle: '🐢', umbrella: '☂️', van: '🚐', watch: '⌚', whale: '🐳', zebra: '🦓',
  bat: '🦇', rat: '🐀', man: '👨', pan: '🍳', hen: '🐔', pen: '🖊️', ten: '🔟', bed: '🛏️', box: '📦', bug: '🐛',
  ant: '🐜', cup: '🥤', map: '🗺️', web: '🕸️', nut: '🥜',
  bee: '🐝', boat: '⛵', star: '⭐', spoon: '🥄', pear: '🍐', king: '🤴', sock: '🧦', clock: '🕐', frog: '🐸',
  ship: '🚢', crab: '🦀', drum: '🥁', sled: '🛷', snail: '🐌', chick: '🐤', shell: '🐚', flag: '🚩', truck: '🚚', swan: '🦢',
  cake: '🎂', bike: '🚲', rose: '🌹', bone: '🦴', game: '🎮', plane: '✈️', home: '🏡', smile: '😀', globe: '🌍', grape: '🍇',
  dice: '🎲', cone: '🍦',
  // Unicorn Castle
  bell: '🔔', butterfly: '🦋', castle: '🏰', crown: '👑', dress: '👗', fairy: '🧚', gift: '🎁', heart: '❤️', horse: '🐴',
  rainbow: '🌈', unicorn: '🦄', princess: '👸', clown: '🤡', cart: '🛒', lollipop: '🍭', cupcake: '🧁',
  cheese: '🧀', thumb: '👍', sheep: '🐑', peach: '🍑', bird: '🐦',
};
const pic = (w) => `<span class="pics">${PIC[w]}</span>`;
const others = (pool, not, n) => shuffle(pool.filter((w) => !not.includes(w))).slice(0, n);

// First letters (the sound a word starts with). Words picked so the first
// letter makes its usual sound.
const FIRST_A = ['sun', 'snake', 'apple', 'tree', 'turtle', 'pig', 'pizza', 'nose', 'moon', 'mouse', 'dog', 'duck', 'cat', 'car'];
const FIRST_B = ['bear', 'bus', 'egg', 'fish', 'fox', 'goat', 'hat', 'house', 'jeans', 'key', 'lion', 'lemon', 'octopus', 'queen', 'rabbit', 'ring', 'umbrella', 'van', 'watch', 'whale', 'zebra'];
const SOUNDALIKE = { c: 'k', k: 'c' };
export function firstLetter(pool) {
  const w = pick(pool), L = w[0];
  const letters = shuffle([...new Set(pool.map((x) => x[0]))].filter((x) => x !== L && x !== SOUNDALIKE[L])).slice(0, 2);
  return { say: `${w}. What letter does ${w} start with?`, show: pic(w),
    opts: shuffle([L, ...letters]).map((x) => ({ v: x, html: `<b class="qletter">${x}</b>`, label: `letter ${x}` })), answer: L,
    why: `Say it slowly: ${w}. Listen to the very first sound.`, win: `${w} starts with ${L}!`, label: w };
}
export function startsWith(pool) {
  // 👸 reads as "princess" to a child, so it can't stand for q here.
  const w = pick(pool.filter((x) => x !== 'queen')), L = w[0];
  const wrong = others(pool, [w, 'queen'], 20).filter((x) => x[0] !== L && x[0] !== SOUNDALIKE[L]).slice(0, 2);
  return { say: `Which picture starts with the letter ${L}?`, show: `<b class="qletter big">${L}</b>`,
    opts: shuffle([w, ...wrong]).map((x) => ({ v: x, html: pic(x), label: x })), answer: w,
    why: 'Say each picture\'s name. Which one starts with that sound?', win: `${w} starts with ${L}!`, label: `${L}: ${w}` };
}

// Rhymes: same ending sound.
const RHYMES = [['cat', 'hat'], ['bee', 'tree'], ['cake', 'snake'], ['goat', 'boat'], ['star', 'car'], ['mouse', 'house'],
  ['moon', 'spoon'], ['bear', 'pear'], ['king', 'ring'], ['sock', 'clock'], ['dog', 'frog'], ['fox', 'box'], ['hen', 'ten'], ['bug', 'cup']];
export function rhyme(all = RHYMES) {
  const pairs = all.filter((p) => p[0] !== 'bug');
  const [a, b] = shuffle([...pick(pairs)]);
  const wrong = shuffle(pairs.flat().filter((w) => w !== a && w !== b && !pairs.some((p) => p.includes(w) && p.includes(a)))).slice(0, 2);
  return { say: `Which one rhymes with ${a}?`, show: pic(a),
    opts: shuffle([b, ...wrong]).map((x) => ({ v: x, html: pic(x), label: x })), answer: b,
    why: `Rhymes sound the same at the end. ${a}… listen for the ending.`, win: `${a}, ${b}. They rhyme!`, label: `${a} / ${b}` };
}

// Reading a word and finding its picture.
const CVC = ['cat', 'dog', 'pig', 'hat', 'sun', 'bus', 'bed', 'box', 'fox', 'bat', 'hen', 'map', 'van', 'bug', 'cup', 'man', 'web', 'pen', 'rat', 'nut', 'ten'];
export function readWord(pool, distractPool = pool) {
  const w = pick(pool);
  const wrong = others(distractPool, [w], 2);
  return { say: 'Read the word. Which picture is it?', show: `<b class="qword">${w}</b>`,
    opts: shuffle([w, ...wrong]).map((x) => ({ v: x, html: pic(x), label: 'picture' })), answer: w,
    why: `Sound it out, one letter at a time: ${w.split('').join(' … ')}.`, win: `${w}!`, label: w };
}
// Word families: same ending, so the first letter decides.
const FAMILIES = [['cat', 'hat', 'bat', 'rat'], ['van', 'man', 'pan'], ['hen', 'pen', 'ten']];
export function family() {
  const fam = pick(FAMILIES);
  const w = pick(fam);
  return { say: 'These words all end the same. Read the first letter carefully!', text: 'Read the word. Which picture is it?', show: `<b class="qword">${w}</b>`,
    opts: shuffle([...fam].filter((x) => x !== w).slice(0, 2).concat(w)).map((x) => ({ v: x, html: pic(x), label: 'picture' })), answer: w,
    why: `Look at the first letter: ${w[0]}.`, win: `${w}!`, label: w };
}
// Missing vowel.
export function missing() {
  const w = pick(CVC.filter((x) => x.length === 3));
  const v = w[1];
  const wrong = shuffle('aeiou'.split('').filter((x) => x !== v)).slice(0, 2);
  return { say: `${w}. Which letter is missing?`, show: `${pic(w)}<b class="qword">${w[0]}<i class="gap">_</i>${w[2]}</b>`,
    opts: shuffle([v, ...wrong]).map((x) => ({ v: x, html: `<b class="qletter">${x}</b>`, label: `letter ${x}` })), answer: v,
    why: `Say it slowly and listen to the middle: ${w}.`, win: `${w} is spelled ${w.split('').join(', ')}.`, label: w };
}
// Sight words: common words to know by heart.
const SIGHT = ['the', 'and', 'a', 'I', 'is', 'you', 'it', 'in', 'to', 'we', 'see', 'can', 'my', 'go', 'me', 'up', 'look', 'said', 'play', 'here', 'big', 'little', 'come', 'for', 'not', 'yes', 'no', 'she', 'he', 'was'];
export function sight() {
  const w = pick(SIGHT);
  const near = SIGHT.filter((x) => x !== w && (x[0] === w[0] || x.length === w.length));
  const wrong = shuffle(near.length >= 3 ? near : SIGHT.filter((x) => x !== w)).slice(0, 3);
  return { say: `Find the word: ${w}.`, text: 'Find the word you hear.',
    opts: shuffle([w, ...wrong]).map((x) => ({ v: x, html: `<b class="qwordbtn">${x}</b>` })), answer: w,
    why: `Listen again: ${w}.`, win: `${w}!`, label: w };
}
const BLENDS = ['ship', 'fish', 'frog', 'crab', 'drum', 'sled', 'star', 'snail', 'chick', 'shell', 'flag', 'tree', 'truck', 'clock', 'swan', 'snake'];
const SILENT_E = ['cake', 'bike', 'rose', 'bone', 'nose', 'game', 'plane', 'home', 'smile', 'whale', 'globe', 'snake', 'grape', 'dice', 'cone'];
// Short sentences.
const BASE_NOUNS = ['cat', 'dog', 'pig', 'fish', 'bus', 'sun', 'hat', 'cake', 'frog', 'bike', 'duck', 'boat', 'star'];
const BASE_FRAMES = ['I see a {}.', 'Look at the {}!', 'Here is my {}.', 'Can you see the {}?', 'The {} is big.', 'I like the {}.'];
export function sentence(i, NOUNS = BASE_NOUNS, FRAMES = BASE_FRAMES) {
  if (i % 2) {
    const [a, b] = shuffle([...NOUNS]).slice(0, 2);
    const c = others(NOUNS, [a, b], 1)[0];
    const right = `${a}+${b}`;
    const opts = shuffle([[a, b], [a, c], [c, b]]).map(([x, y]) => ({ v: `${x}+${y}`, html: `<span class="pics">${PIC[x]}${PIC[y]}</span>`, label: 'pictures' }));
    return { say: 'Read the sentence. Which pictures match?', show: `<b class="qsent">The ${a} and the ${b}.</b>`, opts, answer: right,
      why: 'Find both naming words in the sentence.', win: `The ${a} and the ${b}!`, label: `${a} and ${b}` };
  }
  const w = pick(NOUNS), s = pick(FRAMES).replace('{}', w);
  return { say: 'Read the sentence. Which picture matches?', show: `<b class="qsent">${s}</b>`,
    opts: shuffle([w, ...others(NOUNS, [w], 2)]).map((x) => ({ v: x, html: pic(x), label: 'picture' })), answer: w,
    why: 'Find the naming word in the sentence.', win: s, label: s };
}

export const READ_LEVELS = [
  { name: 'Rhyme time', art: '🎵', tip: 'Words that rhyme sound the same at the end, like cat and hat. Listen and find the rhyme!', make: () => rhyme() },
  { name: 'First sounds', art: '👂', tip: 'Every word starts with a sound. Say the picture\'s name slowly and find its first letter.', make: () => firstLetter(FIRST_A) },
  { name: 'More first sounds', art: '🔤', tip: 'More letters and more pictures. Listen for the very first sound!', make: () => firstLetter(FIRST_B) },
  { name: 'Letter hunt', art: '🔎', tip: 'Look at the letter. Which picture starts with its sound?', make: (i) => startsWith(i % 2 ? FIRST_B : FIRST_A) },
  { name: 'First words', art: '📖', tip: 'Now you read! Say each letter\'s sound, then blend them: c… a… t… cat!', make: () => readWord(CVC) },
  { name: 'Middle sounds', art: '🅰️', tip: 'Every word has a vowel in the middle: a, e, i, o or u. Listen for it!', make: () => missing() },
  { name: 'Word families', art: '🏠', tip: 'Cat, hat and bat are a word family: same ending, different first letter. Look closely!', make: () => family() },
  { name: 'Sight words', art: '👀', tip: 'Some words show up everywhere. Learn them by sight so reading gets fast!', make: () => sight() },
  { name: 'Blends', art: '🐸', tip: 'Some words start with two letters together, like fr in frog or sh in ship. Blend them!', make: () => readWord(BLENDS) },
  { name: 'Magic e', art: '✨', tip: 'A silent e at the end is magic: it makes the vowel say its own name, like the a in cake.', make: () => readWord(SILENT_E) },
  { name: 'Sentences', art: '📚', tip: 'Read the whole sentence, then pick the picture that matches.', make: (i) => sentence(i) },
];
export const READ_START = { '3-5': 1, '6-8': 5 };
