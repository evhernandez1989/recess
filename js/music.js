// Music Room: hearing music (high/low, loud/soft, fast/slow, happy/sad) for
// the little ones, then reading it (piano keys, the staff, note values,
// measures, chords, intervals, key signatures) for older kids. Song levels
// teach real tunes on a color piano (see piano.js).
import { note, clap, midiHz } from './sound.js';
import { pick, rand, shuffle } from './kit.js';

const coin = () => Math.random() < 0.5;
const play = (midis, { gap = 0.5, dur = 0.5, vol = 0.24, start = 0 } = {}) => midis.forEach((m, k) => note(midiHz(m), { when: start + k * gap, dur, vol }));
const big = (emo, word) => `<span class="pics">${emo}</span><span>${word}</span>`;
const two = (a, b) => [{ v: a[0], html: big(a[1], a[2]), label: a[2] }, { v: b[0], html: big(b[1], b[2]), label: b[2] }];

// Note names. MIDI 60 is middle C.
const LETTERS = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const FLATS = { 'C♯': 'D♭', 'D♯': 'E♭', 'F♯': 'G♭', 'G♯': 'A♭', 'A♯': 'B♭' };
const WHITE = [0, 2, 4, 5, 7, 9, 11];
const SCALE = [60, 62, 64, 65, 67, 69, 71, 72];

// ---------- drawings ----------
// One octave and a C, with an optional marked key (MIDI 60–72).
export function keyboardSvg(mark) {
  const whites = SCALE.map((m, i) => `<rect x="${4 + i * 34}" y="4" width="32" height="110" rx="5" fill="${m === mark ? '#ffe0ef' : '#ffffff'}" stroke="#8a8fb0" stroke-width="2"/>`).join('');
  const blackAt = { 61: 0, 63: 1, 66: 3, 68: 4, 70: 5 };
  const blacks = Object.entries(blackAt).map(([m, i]) => `<rect x="${4 + (i + 1) * 34 - 11}" y="4" width="22" height="68" rx="4" fill="${Number(m) === mark ? '#e0457f' : '#2a2d45'}"/>`).join('');
  let dot = '';
  if (mark != null) {
    const wi = SCALE.indexOf(mark);
    dot = wi >= 0 ? `<circle cx="${4 + wi * 34 + 16}" cy="94" r="10" fill="#ff6fa4"/><text x="${4 + wi * 34 + 16}" y="99" font-size="14" text-anchor="middle" fill="#fff" font-weight="900">★</text>`
      : `<circle cx="${4 + (blackAt[mark] + 1) * 34}" cy="56" r="8" fill="#ffd23f"/>`;
  }
  return `<svg class="kbd-svg" viewBox="0 0 284 120" role="img" aria-label="Piano keys">${whites}${blacks}${dot}</svg>`;
}

// Treble staff. Steps count up from the bottom line, E (0).
const STEP_NAMES = 'CDEFGABCDEFG';
const CLEF = '<path d="M47 108 Q38 112 40 103 Q42 97 48 99 L46 30 Q47 12 56 18 Q63 28 44 50 Q26 68 36 84 Q47 97 60 87 Q66 76 54 70 Q43 68 41 78" fill="none" stroke="#1f2544" stroke-width="3.2" stroke-linecap="round"/>';
function staffSvg(step) {
  const y = 88 - 6 * step;
  const lines = [0, 1, 2, 3, 4].map((k) => `<line x1="20" x2="200" y1="${40 + k * 12}" y2="${40 + k * 12}" stroke="#1f2544" stroke-width="2"/>`).join('');
  const ledger = step <= -2 ? `<line x1="116" x2="146" y1="100" y2="100" stroke="#1f2544" stroke-width="2"/>` : '';
  const up = step < 4;
  const stem = up ? `<line x1="138" x2="138" y1="${y - 2}" y2="${y - 36}" stroke="#1f2544" stroke-width="2.6"/>` : `<line x1="124" x2="124" y1="${y + 2}" y2="${y + 36}" stroke="#1f2544" stroke-width="2.6"/>`;
  return `<svg class="staff" viewBox="0 0 220 140" role="img" aria-label="A note on the staff">${lines}${CLEF}${ledger}${stem}
    <ellipse cx="131" cy="${y}" rx="8" ry="6" transform="rotate(-20 131 ${y})" fill="#e0457f"/></svg>`;
}

// Note values: 4 = whole, 2 = half, 1 = quarter, 0.5 = eighth.
const VALUE_NAME = { 4: 'whole note', 2: 'half note', 1: 'quarter note', 0.5: 'eighth note' };
function noteGlyph(v, x = 0) {
  const open = v >= 2;
  const head = v === 4
    ? `<ellipse cx="${x + 26}" cy="68" rx="12" ry="8" fill="none" stroke="#1f2544" stroke-width="4"/>`
    : `<ellipse cx="${x + 26}" cy="68" rx="10" ry="7.5" transform="rotate(-20 ${x + 26} 68)" fill="${open ? '#ffffff' : '#1f2544'}" stroke="#1f2544" stroke-width="3"/>`;
  const stem = v < 4 ? `<line x1="${x + 35}" x2="${x + 35}" y1="66" y2="16" stroke="#1f2544" stroke-width="3"/>` : '';
  const flag = v === 0.5 ? `<path d="M${x + 35} 16 Q${x + 52} 30 ${x + 47} 48" fill="none" stroke="#1f2544" stroke-width="3.4" stroke-linecap="round"/>` : '';
  return head + stem + flag;
}
const glyphSvg = (v, cls = 'notev') => `<svg class="${cls}" viewBox="0 0 60 90" aria-hidden="true">${noteGlyph(v)}</svg>`;
function measureSvg(values) {
  const w = 60 + values.length * 52 + 70;
  const notes = values.map((v, k) => noteGlyph(v, 52 + k * 52)).join('');
  const qx = 52 + values.length * 52 + 6;
  return `<svg class="measure" viewBox="0 0 ${w} 96" role="img" aria-label="A measure with a missing note">
    <line x1="8" x2="${w - 8}" y1="68" y2="68" stroke="#8a8fb0" stroke-width="2"/>
    <text x="24" y="48" font-size="24" font-weight="900" text-anchor="middle" fill="#1f2544">4</text><text x="24" y="76" font-size="24" font-weight="900" text-anchor="middle" fill="#1f2544">4</text>
    ${notes}<rect x="${qx}" y="14" width="46" height="70" rx="10" fill="#fff0f8" stroke="#ff6fa4" stroke-width="3" stroke-dasharray="6 5"/>
    <text x="${qx + 23}" y="60" font-size="34" font-weight="900" text-anchor="middle" fill="#e0457f">?</text>
    <line x1="${w - 8}" x2="${w - 8}" y1="20" y2="84" stroke="#1f2544" stroke-width="3"/></svg>`;
}

// ---------- ages 3–5: listening ----------
function highLow() {
  const high = coin();
  const m = high ? rand(83, 88) : rand(43, 48);
  return { say: 'Listen! Is it high like a bird, or low like a bear?', play: () => play([m, m], { gap: 0.7, dur: 0.6 }),
    opts: two(['high', '🐦', 'High'], ['low', '🐻', 'Low']), answer: high ? 'high' : 'low',
    why: 'Listen again. Birds tweet up high. Bears growl down low.', win: high ? 'High, like a little bird!' : 'Low, like a big bear!', label: high ? 'high' : 'low' };
}
function loudSoft() {
  const loud = coin();
  return { say: 'Listen! Is the music loud like a lion, or soft like a mouse?', play: () => play([60, 64, 67, 72], { gap: 0.35, vol: loud ? 0.5 : 0.035 }),
    opts: two(['loud', '🦁', 'Loud'], ['soft', '🐭', 'Soft']), answer: loud ? 'loud' : 'soft',
    why: 'Listen again. Was it big and strong, or quiet and gentle?', win: loud ? 'Loud! ROAR!' : 'Soft and quiet, like a mouse.', label: loud ? 'loud' : 'soft' };
}
function fastSlow() {
  const fast = coin();
  const tune = [60, 62, 64, 65, 67, 65, 64, 62, 60];
  return { say: 'Listen! Is the music fast like a bunny, or slow like a turtle?', play: () => play(tune, { gap: fast ? 0.15 : 0.62, dur: fast ? 0.2 : 0.6 }),
    opts: two(['fast', '🐇', 'Fast'], ['slow', '🐢', 'Slow']), answer: fast ? 'fast' : 'slow',
    why: 'Listen again. Do the notes hurry, or take their time?', win: fast ? 'Fast! Hop, hop, hop!' : 'Slow, like a turtle.', label: fast ? 'fast' : 'slow' };
}
function upDown() {
  const up = coin();
  const s = [60, 62, 64, 65, 67, 69, 71, 72];
  return { say: 'Listen! Do the notes climb up, or slide down?', play: () => play(up ? s : [...s].reverse(), { gap: 0.32 }),
    opts: two(['up', '⬆️', 'Up'], ['down', '⬇️', 'Down']), answer: up ? 'up' : 'down',
    why: 'Listen again. Do the notes get higher, or lower?', win: up ? 'Up, up, up the stairs!' : 'Down, down, down!', label: up ? 'up' : 'down' };
}
function longShort() {
  const long = coin();
  const m = pick([60, 64, 67]);
  return { say: 'Listen! Is the sound long like a snake, or short like a bug?', play: () => note(midiHz(m), { dur: long ? 2.2 : 0.08, vol: 0.28 }),
    opts: two(['long', '🐍', 'Long'], ['short', '🐞', 'Short']), answer: long ? 'long' : 'short',
    why: 'Listen again. Does it keep going, or stop right away?', win: long ? 'Looooong, like a snake!' : 'Short! Just a tiny bit.', label: long ? 'long' : 'short' };
}
function howMany() {
  const n = rand(1, 4);
  return { say: 'Listen and count the claps!', play: () => { for (let k = 0; k < n; k++) clap({ when: k * 0.6 }); },
    opts: [1, 2, 3, 4].map((x) => ({ v: x, html: `<b class="qnum">${x}</b>`, label: String(x) })), answer: n,
    why: 'Listen again, and count each clap on your fingers.', win: `${n} ${n === 1 ? 'clap' : 'claps'}!`, label: `${n} claps` };
}
function sameDiff() {
  const a = [pick(SCALE), pick(SCALE), pick(SCALE)];
  const same = coin();
  const b = [...a];
  if (!same) { const k = rand(0, 2); b[k] = pick(SCALE.filter((m) => Math.abs(m - a[k]) >= 3)); }
  return { say: 'Listen to two little tunes. Are they the same, or different?',
    play: () => { play(a, { gap: 0.4 }); play(b, { gap: 0.4, start: 2 }); },
    opts: two(['same', '👯', 'Same'], ['different', '🔀', 'Different']), answer: same ? 'same' : 'different',
    why: 'Listen again. Does the second tune match the first one?', win: same ? 'The same tune, twice!' : 'Different! One note changed.', label: same ? 'same tunes' : 'different tunes' };
}
function chordPlay(root, minor) {
  const ch = [root, root + (minor ? 3 : 4), root + 7];
  return () => { play([...ch, root + 12], { gap: 0.3 }); ch.forEach((m) => note(midiHz(m), { when: 1.5, dur: 1.4, vol: 0.18 })); };
}
function happySad(names = false) {
  const sad = coin();
  const root = pick([57, 60, 62, 65]);
  return { say: names ? 'Listen! Is it major, which sounds happy, or minor, which sounds sad?' : 'Listen! Does the music sound happy, or sad?',
    play: chordPlay(root, sad),
    opts: two(['happy', '😀', names ? 'Major' : 'Happy'], ['sad', '😢', names ? 'Minor' : 'Sad']), answer: sad ? 'sad' : 'happy',
    why: 'Listen again. Does it feel sunny, or gloomy?', win: sad ? (names ? 'Minor! It sounds sad.' : 'Sad, like a rainy day.') : (names ? 'Major! It sounds happy.' : 'Happy, like a sunny day!'), label: sad ? 'minor' : 'major' };
}

// ---------- ages 6+: reading music ----------
function higher() {
  const a = rand(55, 76);
  let b = a + (coin() ? 1 : -1) * rand(2, 9);
  const second = b > a;
  return { say: 'Listen to two notes. Which one is higher?', play: () => { note(midiHz(a), { dur: 0.7 }); note(midiHz(b), { when: 1, dur: 0.7 }); },
    opts: two(['1', '1️⃣', 'First'], ['2', '2️⃣', 'Second']), answer: second ? '2' : '1',
    why: 'Listen again. Higher notes sound thinner, like a bird. Lower ones are deeper.', win: `The ${second ? 'second' : 'first'} note was higher.`, label: 'higher note' };
}
function letterOpts(right, pool) {
  return shuffle([right, ...shuffle(pool.filter((x) => x !== right)).slice(0, 2)]).map((x) => ({ v: x, html: `<b class="qletter">${x}</b>`, label: x }));
}
function pianoKey() {
  const m = pick(SCALE.slice(0, 7));
  const L = LETTERS[m % 12];
  return { say: 'Which piano key has the star?', show: keyboardSvg(m), play: () => note(midiHz(m), { dur: 0.8 }),
    opts: letterOpts(L, 'CDEFGAB'.split('')), answer: L,
    why: 'Find the two black keys together. C is the white key just to their left. Then count up: C, D, E, F, G, A, B.', win: `That's ${L}!`, label: `key ${L}` };
}
function staffNote(steps) {
  const s = pick(steps);
  const L = STEP_NAMES[s + 2];
  const m = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79][s + 2];
  const onLine = s % 2 === 0;
  return { say: 'What is the name of this note?', show: staffSvg(s), opts: letterOpts(L, 'CDEFGAB'.split('')), answer: L,
    why: onLine ? 'Lines from the bottom: E, G, B, D, F. Every Good Bird Does Fly.' : 'Spaces from the bottom spell FACE.',
    win: `It's ${L}!`, label: `staff ${L}${s > 4 ? ' high' : ''}`, done: () => note(midiHz(m), { dur: 0.8 }) };
}
function noteValue() {
  const v = pick([4, 2, 1, 0.5]);
  const shown = { 4: '4', 2: '2', 1: '1', 0.5: '½' };
  return { say: 'How many beats does this note get?', show: glyphSvg(v, 'notev big'),
    opts: [4, 2, 1, 0.5].map((x) => ({ v: x, html: `<b class="qnum">${shown[x]}</b>`, label: `${shown[x]} beats` })), answer: v,
    why: 'Whole note: 4 beats. Half note: 2. Quarter note: 1. Eighth note: half a beat.', win: `A ${VALUE_NAME[v]} gets ${shown[v]} ${v === 1 ? 'beat' : 'beats'}.`, label: VALUE_NAME[v] };
}
function measure() {
  const missing = pick([1, 2, 1, 0.5, 2]);
  let left = 4 - missing;
  const vals = [];
  while (left > 0) { const v = pick([2, 1, 1, 0.5].filter((x) => x <= left)); vals.push(v); left -= v; }
  if (vals.length > 4) return measure();
  return { say: 'A measure in four four time holds 4 beats. Which note fills it up?', text: 'Which note fills the measure?', show: measureSvg(vals),
    opts: shuffle([4, 2, 1, 0.5].filter((x) => x !== missing)).slice(0, 2).concat(missing).sort(() => Math.random() - 0.5)
      .map((x) => ({ v: x, html: glyphSvg(x), label: VALUE_NAME[x] })), answer: missing,
    why: 'Add up the beats you see: half note 2, quarter 1, eighth ½. How many are left to make 4?', win: `A ${VALUE_NAME[missing]}! That makes 4 beats.`, label: `measure needs ${missing}` };
}
function stepSkip() {
  const i = rand(0, 7);
  const kind = pick(['same', 'step', 'skip']);
  let j = i;
  if (kind === 'step') j = i + (i === 7 || (i > 0 && coin()) ? -1 : 1);
  if (kind === 'skip') j = i + (i >= 4 ? -1 : 1) * rand(2, 3);
  const a = SCALE[i], b = SCALE[j];
  return { say: 'Listen to two notes. Same note, a step, or a skip?', play: () => { note(midiHz(a), { dur: 0.6 }); note(midiHz(b), { when: 0.8, dur: 0.6 }); },
    opts: [{ v: 'same', html: big('🔁', 'Same'), label: 'same' }, { v: 'step', html: big('👣', 'Step'), label: 'step' }, { v: 'skip', html: big('🦘', 'Skip'), label: 'skip' }],
    answer: kind, why: 'A step goes to the very next note, like C to D. A skip jumps over notes, like C to E.',
    win: `${kind === 'same' ? 'The same note twice' : kind === 'step' ? 'A step' : 'A skip'}: ${LETTERS[a % 12]} to ${LETTERS[b % 12]}.`, label: kind };
}
function sharpFlat() {
  const m = pick([61, 63, 66, 68, 70]);
  const sh = LETTERS[m % 12];
  const name = (x) => `${x}/${FLATS[x]}`;
  const pool = ['C♯', 'D♯', 'F♯', 'G♯', 'A♯'];
  return { say: 'Black keys have two names: a sharp and a flat. Which black key has the dot?', text: 'Which black key has the dot?', show: keyboardSvg(m), play: () => note(midiHz(m), { dur: 0.8 }),
    opts: shuffle([sh, ...shuffle(pool.filter((x) => x !== sh)).slice(0, 2)]).map((x) => ({ v: x, html: `<b class="qwordbtn sm">${name(x)}</b>`, label: name(x) })), answer: sh,
    why: 'Sharp means one key higher. Flat means one key lower. The black key right after C is C sharp, which is also D flat.', win: `${sh}, also called ${FLATS[sh]}!`, label: name(sh) };
}
const CHORDS = [['C', 'E', 'G', 'major'], ['F', 'A', 'C', 'major'], ['G', 'B', 'D', 'major'], ['D', 'F', 'A', 'minor'], ['E', 'G', 'B', 'minor'], ['A', 'C', 'E', 'minor']];
function chordBuild() {
  const [a, b, c, q] = pick(CHORDS);
  const hide = pick([1, 2]);
  const notes = [a, b, c];
  const ans = notes[hide];
  const shown = notes.map((x, k) => (k === hide ? '<i class="gap">?</i>' : x)).join(', ');
  const mid = (x) => 60 + WHITE['CDEFGAB'.indexOf(x)];
  const ms = [mid(a), mid(b) < mid(a) ? mid(b) + 12 : mid(b), mid(c) < mid(a) ? mid(c) + 12 : mid(c)];
  return { say: `Chords stack every other note. Which note finishes the ${a} ${q} chord?`, text: `Finish the ${a} ${q} chord`, show: `<b class="qword">${shown}</b>`,
    opts: letterOpts(ans, 'CDEFGAB'.split('').filter((x) => !notes.includes(x) || x === ans)), answer: ans,
    why: `Start on ${a} and skip every other letter: ${a}, skip one, ${b}, skip one, ${c}.`, win: `${a}, ${b}, ${c}: the ${a} ${q} chord!`, label: `${a} ${q}`,
    done: () => { ms.forEach((m) => note(midiHz(m), { dur: 1.2, vol: 0.16 })); } };
}
const INTERVALS = [[2, '2nd', 'a step, like do to re'], [4, '3rd', 'a skip, like do to mi'], [7, '5th', 'the jump in Twinkle Twinkle'], [12, 'Octave', 'the same letter, higher']];
function intervalEar() {
  const [st, name, hint] = pick(INTERVALS);
  const root = pick([60, 62, 65, 67]);
  return { say: 'Listen to two notes. How far apart are they?', play: () => { note(midiHz(root), { dur: 0.7 }); note(midiHz(root + st), { when: 0.9, dur: 0.9 }); },
    opts: INTERVALS.map(([, n]) => ({ v: n, html: `<b class="qwordbtn sm">${n}</b>`, label: n })), answer: name,
    why: 'A 2nd is a step. A 3rd skips one note. A 5th is the big jump at the start of Twinkle Twinkle. An octave lands on the same letter, higher.', win: `A ${name}: ${hint}.`, label: `interval ${name}` };
}
const KEYS = [['C major', '0', 'none'], ['G major', '1♯', 'F♯'], ['D major', '2♯', 'F♯ C♯'], ['A major', '3♯', 'F♯ C♯ G♯'], ['F major', '1♭', 'B♭'], ['B♭ major', '2♭', 'B♭ E♭'], ['E♭ major', '3♭', 'B♭ E♭ A♭']];
function keySig() {
  const [k, n, list] = pick(KEYS);
  const opts = shuffle([n, ...shuffle(KEYS.map((x) => x[1]).filter((x) => x !== n)).slice(0, 3)]);
  return { say: `How many sharps or flats are in ${k.replace('♭', ' flat')}?`, text: `Key signature of ${k}?`, show: `<b class="qword">${k}</b>`,
    opts: opts.map((x) => ({ v: x, html: `<b class="qwordbtn sm">${x === '0' ? 'None' : x}</b>`, label: x })), answer: n,
    why: 'Sharp keys go up by 5ths: C, G, D, A, each adding one sharp. F has one flat, B♭. Flat keys add flats in the order B, E, A.',
    win: `${k}: ${list === 'none' ? 'no sharps or flats' : list}.`, label: k };
}

// ---------- levels ----------
const quiz = (name, art, tip, make, round) => ({ name, art, tip, make, round });
const song = (name, id, tip) => ({ name, art: '🎹', song: id, tip });

export const MUSIC_TAP = [
  quiz('High or low?', '🐦', 'Some sounds are high, like a bird. Some are low, like a bear. Listen!', highLow),
  quiz('Loud or soft?', '🦁', 'Music can be loud like a lion, or soft like a mouse.', loudSoft),
  song('Song: Hot Cross Buns', 'buns', 'Tap the glowing key, and match the colors!'),
  quiz('Fast or slow?', '🐢', 'Music can hurry like a bunny, or go slow like a turtle.', fastSlow),
  quiz('Up or down?', '⬆️', 'Notes can climb up, like stairs, or slide back down.', upDown),
  song('Song: Mary Had a Little Lamb', 'mary', 'Follow the colors. Tap the key that glows!'),
  quiz('Count the claps', '👏', 'Music has a beat. Listen and count the claps!', howMany),
  quiz('Long or short?', '🐍', 'Some notes are long. Some are short. Listen closely!', longShort),
  quiz('Same or different?', '👯', 'Listen to two little tunes. Are they the same?', sameDiff),
  quiz('Happy or sad?', '😀', 'Music can sound happy, or sad. How does it make you feel?', () => happySad(false)),
  song('Song: Twinkle Twinkle', 'twinkle', 'A star song! Tap the glowing keys.'),
];
export const MUSIC_TYPE = [
  quiz('Higher or lower', '🎵', 'Pitch is how high or low a note is. Listen to both notes, then pick the higher one.', higher),
  quiz('Piano keys', '🎹', 'Piano white keys are named A to G, then start again. C sits just left of the two black keys.', pianoKey),
  song('Song: Mary Had a Little Lamb', 'mary', 'Play it with note names. Tap the glowing key!'),
  quiz('Note values', '⏱️', 'Notes tell you how long to play. Whole note: 4 beats. Half: 2. Quarter: 1. Eighth: half a beat.', noteValue),
  quiz('Lines: E G B D F', '🎼', 'The five lines of the treble staff, bottom to top: E, G, B, D, F. Every Good Bird Does Fly!', () => staffNote([0, 2, 4, 6, 8])),
  quiz('Spaces: F A C E', '😊', 'The spaces between the lines spell FACE, from the bottom up.', () => staffNote([1, 3, 5, 7])),
  song('Song: Twinkle Twinkle', 'twinkle', 'The big jump from C to G is called a fifth.'),
  quiz('All the notes', '🎶', 'Lines and spaces together, plus middle C on its own little line below the staff.', () => staffNote([-2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9])),
  quiz('Fill the measure', '📏', 'In 4/4 time every measure holds exactly 4 beats. Count the beats, then fill the gap.', measure),
  quiz('Steps and skips', '👣', 'Melodies move by steps (next note) or skips (jumping over notes). Listen!', stepSkip),
  quiz('Major or minor', '😢', 'Major chords sound happy. Minor chords sound sad. The middle note decides!', () => happySad(true)),
  song('Song: Ode to Joy', 'ode', 'Beethoven wrote this in 1824. Almost all steps!'),
  quiz('Sharps and flats', '♯', 'Black keys are sharps (one key up) or flats (one key down). Each has two names.', sharpFlat),
  quiz('Build a chord', '🧱', 'A chord is notes played together. Stack every other letter: C, E, G.', chordBuild),
  quiz('Intervals by ear', '👂', 'An interval is the distance between two notes. Learn to hear 2nds, 3rds, 5ths and octaves.', intervalEar),
  quiz('Key signatures', '🔑', 'A key signature tells you which notes are always sharp or flat in a song.', keySig),
  song('Song: Jingle Bells', 'jingle', 'A holiday classic. Watch for the long notes!'),
];
export const MUSIC_START = { '6-8': 1, '9-11': 4, '12+': 8 };
