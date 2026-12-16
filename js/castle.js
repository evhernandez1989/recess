// Unicorn Castle: the Read with Me lessons in a princess-and-unicorn story.
// Every level finished earns something new for the Dress-up room: gowns,
// crowns, a rainbow mane, wings, a wand and a sparkly castle.
import { sfx, say, unlockAudio } from './sound.js';
import { wiggle, ICON, shuffle } from './kit.js';
import * as store from './store.js';
import { PIC, rhyme, firstLetter, startsWith, readWord, family, missing, sight, sentence } from './read.js';

// ---------- reading levels (same steps as Read with Me, castle words) ----------
const RHYMES = [['king', 'ring'], ['bell', 'shell'], ['cat', 'hat'], ['star', 'car'], ['moon', 'spoon'], ['rose', 'nose'],
  ['cake', 'snake'], ['frog', 'dog'], ['bee', 'tree'], ['crown', 'clown'], ['heart', 'cart'], ['mouse', 'house']];
const FIRST_A = ['bell', 'butterfly', 'cake', 'castle', 'crown', 'dog', 'moon', 'mouse', 'sun', 'star', 'swan', 'pig', 'lollipop', 'lemon'];
const FIRST_B = ['dress', 'fairy', 'frog', 'gift', 'heart', 'horse', 'king', 'rabbit', 'ring', 'rose', 'rainbow', 'tree', 'turtle', 'nose', 'web'];
const SHORT = ['cat', 'hat', 'bed', 'hen', 'pig', 'dog', 'sun', 'cup', 'bug', 'fox', 'web', 'ten', 'bat', 'pen', 'map'];
const ROYAL = ['crown', 'castle', 'king', 'ring', 'bell', 'dress', 'rose', 'swan', 'star', 'cake', 'heart', 'horse',
  'unicorn', 'fairy', 'rainbow', 'butterfly', 'frog', 'gift', 'princess', 'cupcake'];
const MAGIC_E = ['cake', 'bike', 'rose', 'bone', 'nose', 'smile', 'home', 'cone', 'dice', 'plane', 'whale', 'globe', 'snake', 'grape'];
const NOUNS = ['princess', 'unicorn', 'king', 'fairy', 'frog', 'cat', 'cake', 'crown', 'rose', 'swan', 'star', 'butterfly', 'rabbit', 'dog'];
const DIGRAPHS = ['ship', 'shell', 'fish', 'sheep', 'chick', 'cheese', 'peach', 'thumb', 'watch'];
const LONG = ['rainbow', 'butterfly', 'cupcake', 'lollipop', 'unicorn', 'princess', 'rabbit', 'turtle', 'octopus', 'umbrella', 'zebra', 'castle', 'pizza', 'lemon'];

// Story time: read two sentences, then answer who or what.
const WHO = ['princess', 'unicorn', 'king', 'fairy', 'frog', 'cat', 'rabbit', 'dog'];
const WHAT = ['cone', 'crown', 'rose', 'star', 'ring', 'gift', 'bell', 'lollipop', 'cupcake'];
const pics = (w) => `<span class="pics">${PIC[w]}</span>`;
function story(i) {
  const [a, c, x] = shuffle([...WHO]).slice(0, 3);
  const [b, y, z] = shuffle([...WHAT]).slice(0, 3);
  const text = `The ${a} and the ${c} go to the castle. The ${a} has a ${b}.`;
  const show = `<b class="qsent qstory">${text}</b>`;
  if (i % 2 === 0) {
    return { say: 'Read the story. Then answer: who has it?', text: `Who has the ${b}?`, show,
      opts: shuffle([a, c, x]).map((w) => ({ v: w, html: pics(w), label: 'picture' })), answer: a,
      why: 'Read the story again. Look for the word "has".', win: `The ${a} has the ${b}!`, label: `who has the ${b}` };
  }
  return { say: 'Read the story. Then answer: what does it have?', text: `What does the ${a} have?`, show,
    opts: shuffle([b, y, z]).map((w) => ({ v: w, html: pics(w), label: 'picture' })), answer: b,
    why: 'Read the last sentence again.', win: `The ${a} has a ${b}!`, label: `what the ${a} has` };
}

// Silly or true: does the sentence make sense?
const SENSE = [
  ['A fish can swim.', true, 'Yes! Fish swim in the water.'], ['A bird can fly.', true, 'Yes! Birds fly in the sky.'],
  ['The sun is hot.', true, 'Yes! The sun is very hot.'], ['A unicorn has a horn.', true, 'Yes! One horn, right on top.'],
  ['A frog can jump.', true, 'Yes! Hop, hop, hop!'], ['A queen can wear a crown.', true, 'Yes! A crown fits a queen.'],
  ['A cat can run.', true, 'Yes! Cats are fast.'], ['A cake is good to eat.', true, 'Yes! Yum!'],
  ['A cake can sing.', false, 'Silly! Cakes can\'t sing.'], ['A fish can ride a bike.', false, 'Silly! Fish don\'t have legs.'],
  ['The moon is a cupcake.', false, 'Silly! The moon is not a cupcake.'], ['A frog can drive a car.', false, 'Silly! Frogs can\'t drive.'],
  ['A dog has a horn.', false, 'Silly! Unicorns have horns, not dogs.'], ['The sun is blue.', false, 'Silly! The sun is yellow.'],
  ['A crown can swim.', false, 'Silly! A crown would sink.'], ['A pig can fly to the moon.', false, 'Silly! Pigs stay on the ground.'],
];
let senseBag = [];
function sense() {
  if (!senseBag.length) senseBag = shuffle([...SENSE]);
  const [text, yes, win] = senseBag.pop();
  return { say: 'Read it. Is it true, or is it silly?', show: `<b class="qsent">${text}</b>`,
    opts: [{ v: 'true', html: '<span class="pics">👍</span><span>True</span>', label: 'true' }, { v: 'silly', html: '<span class="pics">🤪</span><span>Silly</span>', label: 'silly' }],
    answer: yes ? 'true' : 'silly', why: 'Read it again. Could that really happen?', win, label: text };
}
const FRAMES = ['I see a {}.', 'Look at the {}!', 'Here is my {}.', 'The {} is pink.', 'Can you see the {}?', 'I love the {}.', 'The {} is in the castle.'];

export const CASTLE_LEVELS = [
  { name: 'Rhyme time', art: '🦄', tip: 'The unicorn loves rhymes! Rhymes sound the same at the end, like king and ring.', make: () => rhyme(RHYMES) },
  { name: 'First sounds', art: '👑', tip: 'Say the picture\'s name slowly. Which letter does it start with?', make: () => firstLetter(FIRST_A) },
  { name: 'More first sounds', art: '🦋', tip: 'More letters for the princess. Listen for the very first sound!', make: () => firstLetter(FIRST_B) },
  { name: 'Letter hunt', art: '🔎', tip: 'Look at the letter. Which picture starts with its sound?', make: (i) => startsWith(i % 2 ? FIRST_B : FIRST_A) },
  { name: 'First words', art: '📖', tip: 'Now you read! Say each letter\'s sound, then blend them: c… a… t… cat!', make: () => readWord(SHORT) },
  { name: 'Middle sounds', art: '🌈', tip: 'Every little word has a vowel in the middle: a, e, i, o or u. Listen for it!', make: () => missing() },
  { name: 'Word families', art: '🏰', tip: 'Cat, hat and bat are a word family: same ending, different first letter.', make: () => family() },
  { name: 'Sight words', art: '👀', tip: 'Some words are everywhere. Learn them by sight to read like a queen!', make: () => sight() },
  { name: 'Royal words', art: '💍', tip: 'Read the castle words: crown, ring, unicorn and more!', make: () => readWord(ROYAL) },
  { name: 'Magic e', art: '✨', tip: 'A silent e at the end is magic: it makes the vowel say its own name, like the a in cake.', make: () => readWord(MAGIC_E) },
  { name: 'Fairy-tale sentences', art: '📚', tip: 'Read the whole sentence, then pick the picture that matches.', make: (i) => sentence(i, NOUNS, FRAMES) },
  { name: 'Sh, ch and th', art: '🐑', tip: 'Some letters team up to make one sound: sh in sheep, ch in chick, th in thumb.', make: () => readWord(DIGRAPHS) },
  { name: 'Long words', art: '🦋', tip: 'Big words are little parts put together: rain… bow, rainbow! Read one part at a time.', make: () => readWord(LONG) },
  { name: 'Story time', art: '📜', tip: 'Read the little story, then answer the question about it.', make: (i) => story(i) },
  { name: 'Silly or true?', art: '🤪', tip: 'Read each sentence. Could it really happen? Or is it silly?', make: () => sense() },
];
export const CASTLE_START = { '3-5': 1, '6-8': 5 };

// ---------- the Dress-up wardrobe ----------
const GOWN = { pink: ['#ff8cc0', '#e0457f'], purple: ['#b993ff', '#7c4dff'], rose: ['#ff6b7a', '#c9304a'], starry: ['#4a4fb8', '#2c2f80'], peach: ['#ffc09a', '#e5805a'], silver: ['#e8ebf4', '#9aa3bb'], blue: ['#7fd0ff', '#2f8fe0'], mint: ['#7fe8c4', '#1fa37a'], gold: ['#ffd85c', '#d99a00'] };
const HAIR = { brown: '#6b3f22', black: '#2a1d18', blond: '#f2c14e', red: '#d4572a' };
const SKIN = { s1: '#ffdfc0', s2: '#f0bb8e', s3: '#c68a5c', s4: '#8a5a3b' };
const MANE = { pink: ['#ff8cc0', '#ffb3d6'], lilac: ['#b993ff', '#d9c6ff'], sky: ['#7fd0ff', '#bfe8ff'],
  rainbow: ['#ff6b6b', '#ff9d42', '#ffd23f', '#4fd88a', '#5aa7ff', '#a07bff'] };

// Each part lists its choices; `lvl` is the level that unlocks a choice.
const PARTS = [
  { key: 'dress', label: 'Gown', icon: '👗', items: [
    { v: 'pink', name: 'pink gown' }, { v: 'purple', name: 'purple gown' }, { v: 'rose', name: 'rose red gown' },
    { v: 'blue', name: 'blue gown', lvl: 2 }, { v: 'gold', name: 'gold gown', lvl: 5 }, { v: 'mint', name: 'mint gown', lvl: 8 }, { v: 'starry', name: 'starry night gown', lvl: 15 },
    { v: 'peach', name: 'peach gown', lvl: 9, game: 'tea' }, { v: 'silver', name: 'silver ball gown', lvl: 6, game: 'ball' }] },
  { key: 'crown', label: 'Crown', icon: '👑', items: [
    { v: 'none', name: 'no crown' }, { v: 'tiara', name: 'sparkly tiara', lvl: 1 }, { v: 'flowers', name: 'flower crown', lvl: 6 }, { v: 'royal', name: 'golden crown', lvl: 9 }] },
  { key: 'hair', label: 'Hair', icon: '💇', items: [
    { v: 'brown', name: 'brown hair' }, { v: 'black', name: 'black hair' }, { v: 'blond', name: 'golden hair' }, { v: 'red', name: 'red hair', lvl: 3 }] },
  { key: 'style', label: 'Style', icon: '🎀', items: [
    { v: 'long', name: 'long hair' }, { v: 'bob', name: 'short bob' }, { v: 'pigtails', name: 'pigtails with bows', lvl: 14 }] },
  { key: 'skin', label: 'Skin', icon: '🎨', items: [
    { v: 's1', name: 'skin color' }, { v: 's2', name: 'skin color' }, { v: 's3', name: 'skin color' }, { v: 's4', name: 'skin color' }] },
  { key: 'mane', label: 'Unicorn', icon: '🦄', items: [
    { v: 'pink', name: 'pink mane' }, { v: 'lilac', name: 'lilac mane' }, { v: 'sky', name: 'sky blue mane' }, { v: 'rainbow', name: 'rainbow mane', lvl: 4 }] },
  { key: 'pet', label: 'Pet', icon: '🐰', items: [
    { v: 'none', name: 'no pet' }, { v: 'bunny', name: 'bunny' }, { v: 'puppy', name: 'puppy' }, { v: 'kitten', name: 'kitten', lvl: 12 }, { v: 'butterfly', name: 'butterfly friend', lvl: 13 }] },
  { key: 'bg', label: 'Place', icon: '🏞️', items: [
    { v: 'garden', name: 'sunny garden' }, { v: 'night', name: 'starry night' }, { v: 'castle', name: 'sparkly castle', lvl: 11 }, { v: 'rainbow', name: 'rainbow sky', lvl: 13 },
    { v: 'tea', name: 'tea party', lvl: 6, game: 'tea' }, { v: 'ballroom', name: 'ballroom', lvl: 2, game: 'ball' }] },
  { key: 'extra', label: 'Magic', icon: '✨', multi: true, items: [
    { v: 'wings', name: 'unicorn wings', lvl: 7 }, { v: 'wand', name: 'magic wand', lvl: 10 },
    { v: 'necklace', name: 'pearl necklace', lvl: 3, game: 'tea' }, { v: 'pwings', name: 'fairy wings', lvl: 4, game: 'ball' }] },
];
const START_LOOK = { dress: 'pink', crown: 'none', hair: 'brown', style: 'long', skin: 's1', mane: 'pink', pet: 'none', bg: 'garden', extra: [] };
const PET = { bunny: '🐰', puppy: '🐶', kitten: '🐱', butterfly: '🦋' };

// What finishing level `no` earns, if anything.
// Items can come from the other princess games too (`game`: 'tea' or 'ball').
export const GAME_BADGE = { castle: '', tea: '☕', ball: '💃' };
const GAME_NAME = { castle: 'Unicorn Castle', tea: 'Tea Party', ball: 'Royal Ball' };
export function castleReward(no, game = 'castle') {
  const got = [];
  for (const part of PARTS) for (const it of part.items) if (it.lvl === no && (it.game || 'castle') === game) got.push({ ...it, part: part.key });
  if (!got.length) return null;
  return { ...got[0], name: got.map((g) => g.name).join(' and a ') };
}
// A level's reward is yours once you've finished it (or your age starts past it).
export function ownsLevel(h, no) { return (h.stars[no] || 0) > 0 || no < h.unlocked; }

function lookOf(h) {
  const look = { ...START_LOOK, ...(h.look || {}) };
  look.extra = Array.isArray(look.extra) ? look.extra : [];
  // The castle used to be a Magic extra; now it's a place.
  if (look.extra.includes('castle')) { look.extra = look.extra.filter((x) => x !== 'castle'); if (!h.look?.bg) look.bg = 'castle'; }
  return look;
}

// The player's own princess, for the other princess games.
export function princessFor(player) {
  const look = lookOf(player.progress?.castle || {});
  return `<svg class="princess-svg" viewBox="20 8 170 300" aria-hidden="true">${princessSvg(look)}</svg>`;
}

// ---------- drawing ----------
function crownSvg(kind) {
  if (kind === 'tiara') return `<g><path d="M70 60 L77 40 L88 52 L100 30 L112 52 L123 40 L130 60 Q100 51 70 60 Z" fill="#eef2fb" stroke="#aab4cc" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="100" cy="45" r="5" fill="#ff6fa4"/><circle cx="80" cy="51" r="3" fill="#7fd0ff"/><circle cx="120" cy="51" r="3" fill="#7fd0ff"/></g>`;
  if (kind === 'royal') return `<g><path d="M68 62 L63 24 L83 42 L100 16 L117 42 L137 24 L132 62 Z" fill="#ffd23f" stroke="#c98f00" stroke-width="3" stroke-linejoin="round"/>
    <rect x="68" y="54" width="64" height="10" rx="4" fill="#f5b800"/><circle cx="100" cy="38" r="6" fill="#ff4f7b"/><circle cx="82" cy="59" r="3.5" fill="#3d7bff"/><circle cx="118" cy="59" r="3.5" fill="#3d7bff"/>
    <circle cx="63" cy="24" r="4" fill="#fff3b0"/><circle cx="100" cy="16" r="4" fill="#fff3b0"/><circle cx="137" cy="24" r="4" fill="#fff3b0"/></g>`;
  if (kind === 'flowers') {
    const spots = [[62, 76], [70, 60], [84, 50], [100, 47], [116, 50], [130, 60], [138, 76]];
    const cols = ['#ff8cc0', '#ffffff', '#b993ff', '#ffd85c', '#b993ff', '#ffffff', '#ff8cc0'];
    return `<g>${spots.map(([x, y], k) => `<g><circle cx="${x - 5}" cy="${y}" r="5" fill="${cols[k]}"/><circle cx="${x + 5}" cy="${y}" r="5" fill="${cols[k]}"/><circle cx="${x}" cy="${y - 5}" r="5" fill="${cols[k]}"/><circle cx="${x}" cy="${y + 5}" r="5" fill="${cols[k]}"/><circle cx="${x}" cy="${y}" r="3.2" fill="#f5a800"/></g>`).join('')}</g>`;
  }
  return '';
}

function princessSvg(look) {
  const [D, Dd] = GOWN[look.dress], H = HAIR[look.hair], S = SKIN[look.skin];
  const wand = look.extra.includes('wand');
  const back = {
    long: `<path d="M54 92 Q50 38 100 36 Q150 38 146 92 L156 178 Q128 188 100 182 Q72 188 44 178 Z" fill="${H}"/>`,
    bob: `<path d="M52 92 Q48 36 100 36 Q152 36 148 92 L150 124 Q126 132 100 126 Q74 132 50 124 Z" fill="${H}"/>`,
    pigtails: `<path d="M58 92 Q54 40 100 38 Q146 40 142 92 Z" fill="${H}"/>
      <path d="M56 78 Q30 96 36 150 Q42 162 52 150 Q50 112 66 92 Z" fill="${H}"/><path d="M144 78 Q170 96 164 150 Q158 162 148 150 Q150 112 134 92 Z" fill="${H}"/>
      <path d="M50 74 L36 64 L38 86 Z M50 74 L62 62 L64 84 Z" fill="#ff6fa4"/><circle cx="50" cy="75" r="5" fill="#e0457f"/>
      <path d="M150 74 L164 64 L162 86 Z M150 74 L138 62 L136 84 Z" fill="#ff6fa4"/><circle cx="150" cy="75" r="5" fill="#e0457f"/>`,
  }[look.style] || '';
  const stars = look.dress === 'starry' ? [[64, 250], [92, 224], [118, 258], [140, 236], [100, 268], [76, 206], [128, 200]]
    .map(([x, y]) => `<path d="M${x} ${y - 5} L${x + 1.5} ${y - 1.5} L${x + 5} ${y} L${x + 1.5} ${y + 1.5} L${x} ${y + 5} L${x - 1.5} ${y + 1.5} L${x - 5} ${y} L${x - 1.5} ${y - 1.5} Z" fill="#fff6b0"/>`).join('') : '';
  const wings = look.extra.includes('pwings') ? `<g class="pwings"><ellipse cx="58" cy="150" rx="34" ry="20" transform="rotate(-35 58 150)" fill="#cdefff" fill-opacity=".85" stroke="#9fd8f5" stroke-width="2"/>
      <ellipse cx="142" cy="150" rx="34" ry="20" transform="rotate(35 142 150)" fill="#cdefff" fill-opacity=".85" stroke="#9fd8f5" stroke-width="2"/>
      <ellipse cx="66" cy="182" rx="22" ry="13" transform="rotate(30 66 182)" fill="#f2d9ff" fill-opacity=".85"/><ellipse cx="134" cy="182" rx="22" ry="13" transform="rotate(-30 134 182)" fill="#f2d9ff" fill-opacity=".85"/></g>` : '';
  const pearls = look.extra.includes('necklace') ? [[84, 145], [90, 149], [96, 151], [102, 151], [108, 149], [114, 145]]
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.2" fill="#fffaf0" stroke="#d9cbb0" stroke-width="1"/>`).join('') : '';
  return `<g class="princess">
    ${wings}${back}
    <rect x="90" y="120" width="20" height="26" rx="8" fill="${S}"/>
    <path d="M74 152 Q54 182 60 214" stroke="${S}" stroke-width="13" stroke-linecap="round" fill="none"/>
    <path d="M126 152 Q146 182 140 ${wand ? 200 : 214}" stroke="${S}" stroke-width="13" stroke-linecap="round" fill="none"/>
    <path d="M80 170 Q60 232 32 282 Q100 300 168 282 Q140 232 120 170 Z" fill="${D}"/>
    <path d="M32 282 Q49 268 66 284 Q83 268 100 286 Q117 268 134 284 Q151 268 168 282" fill="none" stroke="${Dd}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="M72 232 Q100 240 128 232" stroke="#ffffff" stroke-opacity=".45" stroke-width="4" fill="none" stroke-linecap="round"/>
    ${stars}
    <path d="M76 142 Q100 134 124 142 L122 176 Q100 182 78 176 Z" fill="${D}"/>
    <path d="M78 171 Q100 179 122 171" stroke="${Dd}" stroke-width="6" fill="none" stroke-linecap="round"/>
    <circle cx="100" cy="176" r="5" fill="#ffffff" stroke="${Dd}" stroke-width="2"/>
    <circle cx="74" cy="150" r="12" fill="${D}"/><circle cx="126" cy="150" r="12" fill="${D}"/>
    ${pearls}
    <circle cx="60" cy="216" r="7" fill="${S}"/><circle cx="140" cy="${wand ? 202 : 216}" r="7" fill="${S}"/>
    ${wand ? `<path d="M140 202 L164 150" stroke="#c98f00" stroke-width="5" stroke-linecap="round"/>
      <path d="M166 128 L171 141 L185 141 L174 149 L178 163 L166 155 L154 163 L158 149 L147 141 L161 141 Z" fill="#ffd23f" stroke="#c98f00" stroke-width="2.5" stroke-linejoin="round" class="twinkle"/>` : ''}
    <circle cx="100" cy="88" r="40" fill="${S}"/>
    <path d="M58 90 Q58 46 100 46 Q142 46 142 90 Q128 64 104 62 Q86 74 58 90 Z" fill="${H}"/>
    <ellipse cx="85" cy="94" rx="5" ry="6.5" fill="#2b2140"/><ellipse cx="115" cy="94" rx="5" ry="6.5" fill="#2b2140"/>
    <circle cx="87" cy="91" r="1.8" fill="#fff"/><circle cx="117" cy="91" r="1.8" fill="#fff"/>
    <circle cx="75" cy="106" r="6" fill="#ff8fae" fill-opacity=".55"/><circle cx="125" cy="106" r="6" fill="#ff8fae" fill-opacity=".55"/>
    <path d="M90 109 Q100 118 110 109" stroke="#c2456b" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    ${crownSvg(look.crown)}
  </g>`;
}

function unicornSvg(look) {
  const m = MANE[look.mane];
  const c = (k) => m[k % m.length];
  const wings = look.extra.includes('wings');
  const maneDots = [[92, 46, 14], [102, 62, 14], [106, 80, 13], [108, 98, 12], [106, 115, 11]];
  const tailDots = [[186, 112, 12], [196, 126, 12], [200, 142, 11], [196, 158, 10], [188, 170, 9]];
  return `<g class="unicorn">
    ${wings ? `<g class="wing"><path d="M128 104 Q122 50 168 34 Q160 56 182 54 Q166 72 186 80 Q160 96 150 112 Z" fill="#ffe3f2" stroke="#e3d6f5" stroke-width="3" stroke-linejoin="round"/>
      <path d="M140 100 Q146 70 166 52 M146 106 Q160 84 178 78" stroke="#f0c6e0" stroke-width="3" fill="none" stroke-linecap="round"/></g>` : ''}
    ${tailDots.map(([x, y, r], k) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c(k + 2)}"/>`).join('')}
    <rect x="80" y="140" width="18" height="52" rx="8" fill="#ffffff" stroke="#e3d6f5" stroke-width="3"/>
    <rect x="104" y="142" width="18" height="50" rx="8" fill="#f6f1fd" stroke="#e3d6f5" stroke-width="3"/>
    <rect x="140" y="142" width="18" height="50" rx="8" fill="#f6f1fd" stroke="#e3d6f5" stroke-width="3"/>
    <rect x="164" y="140" width="18" height="52" rx="8" fill="#ffffff" stroke="#e3d6f5" stroke-width="3"/>
    <rect x="80" y="184" width="18" height="10" rx="4" fill="#b993ff"/><rect x="104" y="184" width="18" height="10" rx="4" fill="#b993ff"/>
    <rect x="140" y="184" width="18" height="10" rx="4" fill="#b993ff"/><rect x="164" y="184" width="18" height="10" rx="4" fill="#b993ff"/>
    <ellipse cx="132" cy="128" rx="60" ry="36" fill="#ffffff" stroke="#e3d6f5" stroke-width="3"/>
    <path d="M84 120 Q70 84 78 58 L110 66 Q106 96 112 118 Z" fill="#ffffff" stroke="#e3d6f5" stroke-width="3" stroke-linejoin="round"/>
    <ellipse cx="64" cy="64" rx="30" ry="23" fill="#ffffff" stroke="#e3d6f5" stroke-width="3" transform="rotate(-18 64 64)"/>
    <ellipse cx="42" cy="78" rx="18" ry="14" fill="#ffe6f1" stroke="#e3d6f5" stroke-width="3"/>
    <circle cx="36" cy="77" r="2.4" fill="#c58aa8"/>
    <path d="M82 44 L96 22 L96 50 Z" fill="#ffffff" stroke="#e3d6f5" stroke-width="3" stroke-linejoin="round"/>
    <path d="M62 42 L74 2 L80 46 Z" fill="#ffd23f" stroke="#c98f00" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M65 33 L77 30 M68 22 L76 20 M71 12 L75 11" stroke="#c98f00" stroke-width="2.2" stroke-linecap="round"/>
    ${maneDots.map(([x, y, r], k) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c(k)}"/>`).join('')}
    <circle cx="80" cy="44" r="11" fill="${c(5)}"/>
    <path d="M56 60 Q62 66 68 60" stroke="#2b2140" stroke-width="3.2" fill="none" stroke-linecap="round"/>
    <path d="M55 58 L51 55 M60 63 L59 68" stroke="#2b2140" stroke-width="2" stroke-linecap="round"/>
    <circle cx="58" cy="74" r="6" fill="#ff8fae" fill-opacity=".5"/>
  </g>`;
}

function sceneSvg(look) {
  const bg = look.bg, castle = bg === 'castle', night = bg === 'night';
  const SKY = { garden: '#d8f1ff', night: '#2b2d6e', castle: '#f4dcff', rainbow: '#e3f4ff', tea: '#fff1dc', ballroom: '#ffe9c7' };
  const GRASS = { garden: '#9fe3a6', night: '#3f8f77', castle: '#c7f0d8', rainbow: '#a8e9b0', tea: '#a9e6a0', ballroom: '#d9c2f0' };
  const sparkle = (x, y, s) => `<path class="twinkle" d="M${x} ${y - s} L${x + s * 0.3} ${y - s * 0.3} L${x + s} ${y} L${x + s * 0.3} ${y + s * 0.3} L${x} ${y + s} L${x - s * 0.3} ${y + s * 0.3} L${x - s} ${y} L${x - s * 0.3} ${y - s * 0.3} Z" fill="#fff6b0"/>`;
  return `<svg class="scene" viewBox="0 0 480 330" role="img" aria-label="Your princess and unicorn">
    <rect x="-600" y="-600" width="1680" height="1530" fill="${SKY[bg] || SKY.garden}"/>
    ${castle ? `<g class="bgcastle" fill="#ffffff" fill-opacity=".85">
      <rect x="150" y="90" width="180" height="170"/><rect x="128" y="50" width="44" height="210"/><rect x="308" y="50" width="44" height="210"/><rect x="215" y="30" width="50" height="230"/>
      <path d="M124 52 L150 10 L176 52 Z M304 52 L330 10 L356 52 Z M211 32 L240 -14 L269 32 Z" fill="#ffb3d6"/>
      <path d="M222 260 L222 214 Q240 196 258 214 L258 260 Z" fill="#e2c6ff"/></g>
      ${sparkle(60, 50, 12)}${sparkle(420, 70, 14)}${sparkle(380, 24, 8)}${sparkle(100, 120, 8)}${sparkle(450, 170, 9)}` : bg === 'tea' ?
      `<path d="M-100 30 Q240 80 580 30" stroke="#c98a3d" stroke-width="2" fill="none"/>
      ${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => `<path d="M${-20 + k * 62} ${36 + Math.sin(k / 8 * Math.PI) * 18} l18 0 l-9 22 Z" fill="${['#ff8cc0', '#ffd85c', '#7fd0ff', '#b993ff'][k % 4]}"/>`).join('')}
      <rect x="170" y="214" width="140" height="14" rx="6" fill="#ffffff"/><path d="M174 226 L306 226 L296 290 L184 290 Z" fill="#ffd1e6"/>
      <text x="200" y="212" font-size="26" text-anchor="middle">🍰</text><text x="240" y="212" font-size="26" text-anchor="middle">🧁</text><text x="278" y="212" font-size="26" text-anchor="middle">☕</text>` : bg === 'ballroom' ?
      `${[60, 180, 300, 420].map((x) => `<path d="M${x - 34} 230 L${x - 34} 110 Q${x} 60 ${x + 34} 110 L${x + 34} 230 Z" fill="#cfe9ff" stroke="#e8c98a" stroke-width="5"/>`).join('')}
      <line x1="240" y1="-10" x2="240" y2="40" stroke="#c98f00" stroke-width="3"/><path d="M196 44 Q240 76 284 44 Z" fill="#ffd23f"/>
      ${[204, 222, 240, 258, 276].map((x) => `<circle cx="${x}" cy="62" r="5" fill="#fff6b0"/>`).join('')}
      ${sparkle(120, 40, 8)}${sparkle(360, 44, 8)}` : night ?
      `<circle cx="410" cy="60" r="28" fill="#fff6c8"/><circle cx="398" cy="52" r="26" fill="#2b2d6e"/>
      ${[[40, 40, 7], [120, 90, 5], [200, 30, 8], [300, 70, 6], [460, 140, 7], [250, 140, 4], [-60, 120, 6], [540, 40, 7]].map(([x, y, r]) => sparkle(x, y, r)).join('')}` : bg === 'rainbow' ?
      `${['#ff6b6b', '#ff9d42', '#ffd23f', '#4fd88a', '#5aa7ff', '#a07bff'].map((c, k) => `<path d="M${10 + k * 14} 300 A ${230 - k * 14} ${230 - k * 14} 0 0 1 ${470 - k * 14} 300" stroke="${c}" stroke-width="14" fill="none"/>`).join('')}
      <ellipse cx="40" cy="290" rx="60" ry="24" fill="#ffffff"/><ellipse cx="450" cy="290" rx="60" ry="24" fill="#ffffff"/>` :
      `<circle cx="420" cy="54" r="30" fill="#ffe27a"/><ellipse cx="90" cy="60" rx="54" ry="18" fill="#ffffff"/><ellipse cx="300" cy="40" rx="40" ry="14" fill="#ffffff"/>`}
    <path d="M-600 300 Q-90 270 0 290 Q240 250 480 290 Q570 270 1080 300 L1080 930 L-600 930 Z" fill="${GRASS[bg] || GRASS.garden}"/>
    <g transform="translate(24 30)">${princessSvg(look)}</g>
    <g transform="translate(236 104) scale(1.04)">${unicornSvg(look)}</g>
    ${PET[look.pet] ? `<text x="218" y="${look.pet === 'butterfly' ? 120 : 312}" font-size="46" text-anchor="middle" class="pet">${PET[look.pet]}</text>` : ''}
  </svg>`;
}

// Small picture for a wardrobe button.
function swatch(part, v, look = START_LOOK) {
  if (part === 'dress') return `<i class="sw" data-c="${GOWN[v][0]}"></i>`;
  if (part === 'hair') return `<i class="sw" data-c="${HAIR[v]}"></i>`;
  if (part === 'skin') return `<i class="sw" data-c="${SKIN[v]}"></i>`;
  if (part === 'mane') return v === 'rainbow' ? '<i class="sw rainbow"></i>' : `<i class="sw" data-c="${MANE[v][0]}"></i>`;
  if (part === 'pet') return v === 'none' ? '<i class="sw none">✕</i>' : `<span class="swemo">${PET[v]}</span>`;
  if (part === 'style') return `<svg viewBox="26 30 148 148" class="swsvg face" aria-hidden="true">${princessSvg({ ...look, style: v, crown: 'none', extra: [] })}</svg>`;
  if (part === 'bg') return `<span class="swemo">${{ garden: '🌻', night: '🌙', castle: '🏰', rainbow: '🌈', tea: '☕', ballroom: '💃' }[v]}</span>`;
  if (part === 'crown') return v === 'none' ? '<i class="sw none">✕</i>' : `<svg viewBox="56 8 88 78" class="swsvg" aria-hidden="true">${crownSvg(v)}</svg>`;
  return `<span class="swemo">${{ wings: '🕊️', wand: '⭐', necklace: '💎', pwings: '🧚' }[v]}</span>`;
}

// ---------- the Dress-up room ----------
export function dressUp(root, { player, track, onExit }) {
  const h = store.prog(player, 'castle', CASTLE_START[player.age] || 1);
  const look = lookOf(h);
  let tab = 'dress';

  function owned(it) { const g = it.game ? player.progress?.[it.game] : h; return !it.lvl || (!!g && ownsLevel(g, it.lvl)); }
  const where = (it) => `${GAME_NAME[it.game || 'castle']} level ${it.lvl}`;
  function draw() {
    const part = PARTS.find((p) => p.key === tab);
    root.innerHTML = `
    <section class="dressup">
      <header class="hud">
        <button class="icon-btn" data-act="exit" aria-label="Back">${ICON.home}</button>
        <div class="hud-title"><b>👗</b><span>Dress-up</span></div>
      </header>
      <div class="stage">${sceneSvg(look)}</div>
      <div class="tabs" role="tablist">${PARTS.map((p) => `<button role="tab" class="dtab${p.key === tab ? ' on' : ''}" data-tab="${p.key}" aria-selected="${p.key === tab}" aria-label="${p.label}"><span>${p.icon}</span><b>${p.label}</b></button>`).join('')}</div>
      <div class="closet" role="group" aria-label="${part.label}">${part.items.map((it) => {
        const ok = owned(it);
        const on = part.multi ? look.extra.includes(it.v) : look[part.key] === it.v;
        return `<button class="ditem${on ? ' on' : ''}${ok ? '' : ' locked'}" data-v="${it.v}" aria-pressed="${on}" aria-label="${ok ? it.name : `Locked: finish ${where(it)}`}">
          ${swatch(part.key, it.v, look)}${ok ? '' : `<span class="lock">🔒<small>${GAME_BADGE[it.game || 'castle']}${it.lvl}</small></span>`}</button>`;
      }).join('')}</div>
      <p class="dhint">${part.items.some((it) => !owned(it)) ? 'Play Unicorn Castle, Tea Party (☕) and Royal Ball (💃) to unlock the 🔒 ones!' : 'Tap to try them on!'}</p>
    </section>`;
    root.querySelectorAll('.sw[data-c]').forEach((el) => el.style.setProperty('--c', el.dataset.c));
  }

  function onPointer(e) {
    const btn = e.target.closest('button');
    if (!btn) return;
    unlockAudio();
    e.preventDefault();
    if (btn.dataset.act === 'exit') { cleanup(); onExit(); return; }
    if (btn.dataset.tab) { sfx.tap(); tab = btn.dataset.tab; draw(); return; }
    if (btn.dataset.v == null) return;
    const part = PARTS.find((p) => p.key === tab);
    const it = part.items.find((x) => x.v === btn.dataset.v);
    if (!owned(it)) { sfx.oops(); wiggle(btn); say(`Finish ${where(it)} to unlock the ${it.name}!`, true); return; }
    if (part.multi) {
      look.extra = look.extra.includes(it.v) ? look.extra.filter((x) => x !== it.v) : [...look.extra, it.v];
    } else look[part.key] = it.v;
    h.look = look; store.save();
    sfx.swish();
    if (track === 'tap' && part.key !== 'skin') say(it.name, true);
    draw();
  }
  function cleanup() { root.removeEventListener('pointerdown', onPointer); if ('speechSynthesis' in window) speechSynthesis.cancel(); }

  root.addEventListener('pointerdown', onPointer);
  draw();
  return cleanup;
}

// The gift shown on the results screen.
export function giftHtml(it) {
  return `<span class="giftpic">${swatch(it.part, it.v)}</span>`;
}
