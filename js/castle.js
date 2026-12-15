// Unicorn Castle: the Read with Me lessons in a princess-and-unicorn story.
// Every level finished earns something new for the Dress-up room: gowns,
// crowns, a rainbow mane, wings, a wand and a sparkly castle.
import { sfx, say, unlockAudio } from './sound.js';
import { wiggle, ICON } from './kit.js';
import * as store from './store.js';
import { rhyme, firstLetter, startsWith, readWord, family, missing, sight, sentence } from './read.js';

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
];
export const CASTLE_START = { '3-5': 1, '6-8': 5 };

// ---------- the Dress-up wardrobe ----------
const GOWN = { pink: ['#ff8cc0', '#e0457f'], purple: ['#b993ff', '#7c4dff'], blue: ['#7fd0ff', '#2f8fe0'], mint: ['#7fe8c4', '#1fa37a'], gold: ['#ffd85c', '#d99a00'] };
const HAIR = { brown: '#6b3f22', black: '#2a1d18', blond: '#f2c14e', red: '#d4572a' };
const SKIN = { s1: '#ffdfc0', s2: '#f0bb8e', s3: '#c68a5c', s4: '#8a5a3b' };
const MANE = { pink: ['#ff8cc0', '#ffb3d6'], lilac: ['#b993ff', '#d9c6ff'], sky: ['#7fd0ff', '#bfe8ff'],
  rainbow: ['#ff6b6b', '#ff9d42', '#ffd23f', '#4fd88a', '#5aa7ff', '#a07bff'] };

// Each part lists its choices; `lvl` is the level that unlocks a choice.
const PARTS = [
  { key: 'dress', label: 'Gown', icon: '👗', items: [
    { v: 'pink', name: 'pink gown' }, { v: 'purple', name: 'purple gown' },
    { v: 'blue', name: 'blue gown', lvl: 2 }, { v: 'gold', name: 'gold gown', lvl: 5 }, { v: 'mint', name: 'mint gown', lvl: 8 }] },
  { key: 'crown', label: 'Crown', icon: '👑', items: [
    { v: 'none', name: 'no crown' }, { v: 'tiara', name: 'sparkly tiara', lvl: 1 }, { v: 'flowers', name: 'flower crown', lvl: 6 }, { v: 'royal', name: 'golden crown', lvl: 9 }] },
  { key: 'hair', label: 'Hair', icon: '💇', items: [
    { v: 'brown', name: 'brown hair' }, { v: 'black', name: 'black hair' }, { v: 'blond', name: 'golden hair' }, { v: 'red', name: 'red hair', lvl: 3 }] },
  { key: 'skin', label: 'Skin', icon: '🎨', items: [
    { v: 's1', name: 'skin color' }, { v: 's2', name: 'skin color' }, { v: 's3', name: 'skin color' }, { v: 's4', name: 'skin color' }] },
  { key: 'mane', label: 'Unicorn', icon: '🦄', items: [
    { v: 'pink', name: 'pink mane' }, { v: 'lilac', name: 'lilac mane' }, { v: 'sky', name: 'sky blue mane' }, { v: 'rainbow', name: 'rainbow mane', lvl: 4 }] },
  { key: 'extra', label: 'Magic', icon: '✨', multi: true, items: [
    { v: 'wings', name: 'unicorn wings', lvl: 7 }, { v: 'wand', name: 'magic wand', lvl: 10 }, { v: 'castle', name: 'sparkly castle', lvl: 11 }] },
];
const START_LOOK = { dress: 'pink', crown: 'none', hair: 'brown', skin: 's1', mane: 'pink', extra: [] };

// What finishing level `no` earns, if anything.
export function castleReward(no) {
  for (const part of PARTS) for (const it of part.items) if (it.lvl === no) return { ...it, part: part.key };
  return null;
}
// A level's reward is yours once you've finished it (or your age starts past it).
export function ownsLevel(h, no) { return (h.stars[no] || 0) > 0 || no < h.unlocked; }

function lookOf(h) {
  const look = { ...START_LOOK, ...(h.look || {}) };
  look.extra = Array.isArray(look.extra) ? look.extra : [];
  return look;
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
  return `<g class="princess">
    <path d="M54 92 Q50 38 100 36 Q150 38 146 92 L156 178 Q128 188 100 182 Q72 188 44 178 Z" fill="${H}"/>
    <rect x="90" y="120" width="20" height="26" rx="8" fill="${S}"/>
    <path d="M74 152 Q54 182 60 214" stroke="${S}" stroke-width="13" stroke-linecap="round" fill="none"/>
    <path d="M126 152 Q146 182 140 ${wand ? 200 : 214}" stroke="${S}" stroke-width="13" stroke-linecap="round" fill="none"/>
    <path d="M80 170 Q60 232 32 282 Q100 300 168 282 Q140 232 120 170 Z" fill="${D}"/>
    <path d="M32 282 Q49 268 66 284 Q83 268 100 286 Q117 268 134 284 Q151 268 168 282" fill="none" stroke="${Dd}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="M72 232 Q100 240 128 232" stroke="#ffffff" stroke-opacity=".45" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M76 142 Q100 134 124 142 L122 176 Q100 182 78 176 Z" fill="${D}"/>
    <path d="M78 171 Q100 179 122 171" stroke="${Dd}" stroke-width="6" fill="none" stroke-linecap="round"/>
    <circle cx="100" cy="176" r="5" fill="#ffffff" stroke="${Dd}" stroke-width="2"/>
    <circle cx="74" cy="150" r="12" fill="${D}"/><circle cx="126" cy="150" r="12" fill="${D}"/>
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
  const castle = look.extra.includes('castle');
  const sparkle = (x, y, s) => `<path class="twinkle" d="M${x} ${y - s} L${x + s * 0.3} ${y - s * 0.3} L${x + s} ${y} L${x + s * 0.3} ${y + s * 0.3} L${x} ${y + s} L${x - s * 0.3} ${y + s * 0.3} L${x - s} ${y} L${x - s * 0.3} ${y - s * 0.3} Z" fill="#fff6b0"/>`;
  return `<svg class="scene" viewBox="0 0 480 330" role="img" aria-label="Your princess and unicorn">
    <rect x="-600" y="-600" width="1680" height="1530" fill="${castle ? '#f4dcff' : '#d8f1ff'}"/>
    ${castle ? `<g class="bgcastle" fill="#ffffff" fill-opacity=".85">
      <rect x="150" y="90" width="180" height="170"/><rect x="128" y="50" width="44" height="210"/><rect x="308" y="50" width="44" height="210"/><rect x="215" y="30" width="50" height="230"/>
      <path d="M124 52 L150 10 L176 52 Z M304 52 L330 10 L356 52 Z M211 32 L240 -14 L269 32 Z" fill="#ffb3d6"/>
      <path d="M222 260 L222 214 Q240 196 258 214 L258 260 Z" fill="#e2c6ff"/></g>
      ${sparkle(60, 50, 12)}${sparkle(420, 70, 14)}${sparkle(380, 24, 8)}${sparkle(100, 120, 8)}${sparkle(450, 170, 9)}` :
      `<circle cx="420" cy="54" r="30" fill="#ffe27a"/><ellipse cx="90" cy="60" rx="54" ry="18" fill="#ffffff"/><ellipse cx="300" cy="40" rx="40" ry="14" fill="#ffffff"/>`}
    <path d="M-600 300 Q-90 270 0 290 Q240 250 480 290 Q570 270 1080 300 L1080 930 L-600 930 Z" fill="${castle ? '#c7f0d8' : '#9fe3a6'}"/>
    <g transform="translate(24 30)">${princessSvg(look)}</g>
    <g transform="translate(236 104) scale(1.04)">${unicornSvg(look)}</g>
  </svg>`;
}

// Small picture for a wardrobe button.
function swatch(part, v) {
  if (part === 'dress') return `<i class="sw" data-c="${GOWN[v][0]}"></i>`;
  if (part === 'hair') return `<i class="sw" data-c="${HAIR[v]}"></i>`;
  if (part === 'skin') return `<i class="sw" data-c="${SKIN[v]}"></i>`;
  if (part === 'mane') return v === 'rainbow' ? '<i class="sw rainbow"></i>' : `<i class="sw" data-c="${MANE[v][0]}"></i>`;
  if (part === 'crown') return v === 'none' ? '<i class="sw none">✕</i>' : `<svg viewBox="56 8 88 78" class="swsvg" aria-hidden="true">${crownSvg(v)}</svg>`;
  return `<span class="swemo">${{ wings: '🕊️', wand: '⭐', castle: '🏰' }[v]}</span>`;
}

// ---------- the Dress-up room ----------
export function dressUp(root, { player, track, onExit }) {
  const h = store.prog(player, 'castle', CASTLE_START[player.age] || 1);
  const look = lookOf(h);
  let tab = 'dress';

  function owned(it) { return !it.lvl || ownsLevel(h, it.lvl); }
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
        return `<button class="ditem${on ? ' on' : ''}${ok ? '' : ' locked'}" data-v="${it.v}" aria-pressed="${on}" aria-label="${ok ? it.name : `Locked: finish level ${it.lvl}`}">
          ${swatch(part.key, it.v)}${ok ? '' : `<span class="lock">🔒<small>${it.lvl}</small></span>`}</button>`;
      }).join('')}</div>
      <p class="dhint">${part.items.some((it) => !owned(it)) ? 'Finish Unicorn Castle levels to unlock the 🔒 ones!' : 'Tap to try them on!'}</p>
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
    if (!owned(it)) { sfx.oops(); wiggle(btn); say(`Finish level ${it.lvl} to unlock the ${it.name}!`, true); return; }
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
