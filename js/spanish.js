// ¡Hola!: first Spanish. Hear or read a word, match it to a picture; later
// greetings, el/la, numbers to 100 and short sentences. Spanish is spoken
// only with a Spanish voice; without one the word is shown instead.
import { sfx, say, sayIn, hasLang, unlockAudio } from './sound.js';
import { hud, introCard, pick, shuffle, pickRound, bump, wiggle, toast, confetti, timers, ICON } from './kit.js';

const ROUND = 8;

// [spanish (with article where it helps), english, picture]
const COLORS = [['rojo', 'red', 'c-rojo'], ['azul', 'blue', 'c-azul'], ['verde', 'green', 'c-verde'], ['amarillo', 'yellow', 'c-amarillo'],
  ['naranja', 'orange', 'c-naranja'], ['morado', 'purple', 'c-morado'], ['rosa', 'pink', 'c-rosa'], ['negro', 'black', 'c-negro'], ['blanco', 'white', 'c-blanco'], ['café', 'brown', 'c-cafe']];
const NUMS = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'];
const ANIMALS = [['el perro', 'dog', '🐶'], ['el gato', 'cat', '🐱'], ['el pájaro', 'bird', '🐦'], ['el pez', 'fish', '🐟'], ['el caballo', 'horse', '🐴'],
  ['la vaca', 'cow', '🐮'], ['el cerdo', 'pig', '🐷'], ['el oso', 'bear', '🐻'], ['el ratón', 'mouse', '🐭'], ['el conejo', 'rabbit', '🐰'],
  ['el mono', 'monkey', '🐵'], ['el pato', 'duck', '🦆'], ['el león', 'lion', '🦁'], ['la rana', 'frog', '🐸'], ['la tortuga', 'turtle', '🐢']];
const FOOD = [['la manzana', 'apple', '🍎'], ['el plátano', 'banana', '🍌'], ['el pan', 'bread', '🍞'], ['la leche', 'milk', '🥛'], ['el queso', 'cheese', '🧀'],
  ['el agua', 'water', '💧'], ['el huevo', 'egg', '🥚'], ['la naranja', 'orange', '🍊'], ['las uvas', 'grapes', '🍇'], ['la fresa', 'strawberry', '🍓'],
  ['la pizza', 'pizza', '🍕'], ['la galleta', 'cookie', '🍪'], ['el helado', 'ice cream', '🍦'], ['la zanahoria', 'carrot', '🥕']];
const FAMILY = [['la mamá', 'mom', '👩'], ['el papá', 'dad', '👨'], ['el bebé', 'baby', '👶'], ['el niño', 'boy', '👦'], ['la niña', 'girl', '👧'],
  ['la abuela', 'grandma', '👵'], ['el abuelo', 'grandpa', '👴'], ['la familia', 'family', '👪']];
const BODY = [['la mano', 'hand', '✋'], ['el pie', 'foot', '🦶'], ['el ojo', 'eye', '👁️'], ['la nariz', 'nose', '👃'], ['la boca', 'mouth', '👄'],
  ['la oreja', 'ear', '👂'], ['el diente', 'tooth', '🦷'], ['el brazo', 'arm', '💪']];
const THINGS = [['la casa', 'house', '🏠'], ['el libro', 'book', '📖'], ['la pelota', 'ball', '⚽'], ['el coche', 'car', '🚗'], ['el sol', 'sun', '☀️'],
  ['la luna', 'moon', '🌙'], ['la estrella', 'star', '⭐'], ['el árbol', 'tree', '🌳'], ['la flor', 'flower', '🌸'], ['la escuela', 'school', '🏫'], ['la puerta', 'door', '🚪'], ['el reloj', 'clock', '⏰']];
const PHRASES = [['Hola', 'Hello'], ['Adiós', 'Goodbye'], ['Por favor', 'Please'], ['Gracias', 'Thank you'], ['De nada', "You're welcome"],
  ['Buenos días', 'Good morning'], ['Buenas noches', 'Good night'], ['¿Cómo estás?', 'How are you?'], ['Estoy bien', "I'm fine"],
  ['Me llamo…', 'My name is…'], ['Lo siento', "I'm sorry"], ['¿Cómo te llamas?', "What's your name?"], ['Hasta luego', 'See you later'], ['Sí', 'Yes']];
const SENTENCES = [['Tengo un perro.', 'I have a dog.'], ['Me gusta la pizza.', 'I like pizza.'], ['El gato es negro.', 'The cat is black.'],
  ['Quiero agua, por favor.', 'I want water, please.'], ['Tengo diez años.', 'I am ten years old.'], ['La casa es grande.', 'The house is big.'],
  ['Mi mamá lee un libro.', 'My mom reads a book.'], ['Vamos a la escuela.', "We're going to school."], ['Hace sol.', "It's sunny."],
  ['¿Dónde está el baño?', 'Where is the bathroom?'], ['Me gustan las fresas.', 'I like strawberries.'], ['El pájaro canta.', 'The bird sings.']];
const TENS = { 20: 'veinte', 30: 'treinta', 40: 'cuarenta', 50: 'cincuenta', 60: 'sesenta', 70: 'setenta', 80: 'ochenta', 90: 'noventa', 100: 'cien' };
const TEENS = { 11: 'once', 12: 'doce', 13: 'trece', 14: 'catorce', 15: 'quince', 16: 'dieciséis', 17: 'diecisiete', 18: 'dieciocho', 19: 'diecinueve' };
const UNITS_21 = { 1: 'veintiuno', 2: 'veintidós', 3: 'veintitrés', 4: 'veinticuatro', 5: 'veinticinco', 6: 'veintiséis', 7: 'veintisiete', 8: 'veintiocho', 9: 'veintinueve' };
function numEs(n) {
  if (n <= 10) return NUMS[n];
  if (n < 20) return TEENS[n];
  if (n > 20 && n < 30) return UNITS_21[n - 20];
  if (TENS[n]) return TENS[n];
  return `${TENS[n - (n % 10)]} y ${NUMS[n % 10]}`;
}

const bare = (es) => es.replace(/^(el|la|los|las) /, '');
const pic = (p) => (p.startsWith('c-') ? `<span class="swatch ${p}"></span>` : p.length <= 3 && /^\d+$/.test(p) ? `<span class="digit">${p}</span>` : `<span class="emo">${p}</span>`);

// Hear (or read) the Spanish, tap the picture.
function hearPick(pool, k = 3) {
  return (word) => ({ mode: 'pick', es: word[0], en: word[1], answer: word[2], opts: shuffle([word, ...shuffle(pool.filter((w) => w !== word)).slice(0, k - 1)]).map((w) => w[2]), label: word[0] });
}
// See the picture, tap the Spanish word.
function seeWord(pool, k = 3) {
  return (word) => ({ mode: 'word', es: word[0], en: word[1], pic: word[2], answer: word[0], opts: shuffle([word, ...shuffle(pool.filter((w) => w !== word)).slice(0, k - 1)]).map((w) => w[0]), label: word[0] });
}
function phrase(pool, fromEs) {
  return (p) => ({ mode: 'phrase', q: fromEs ? p[0] : p[1], es: p[0], en: p[1], answer: fromEs ? p[1] : p[0], opts: shuffle([p, ...shuffle(pool.filter((x) => x !== p)).slice(0, 2)]).map((x) => (fromEs ? x[1] : x[0])), speakQ: fromEs, label: p[0] });
}
const nums = (lo, hi) => [...Array(hi - lo + 1).keys()].map((k) => { const n = k + lo; return [numEs(n), String(n), String(n)]; });
const gendered = [...ANIMALS, ...FOOD, ...FAMILY, ...BODY, ...THINGS].filter((w) => /^(el|la) /.test(w[0]) && w[0] !== 'el agua');

function level(name, tip, art, pool, maker, n = ROUND) {
  return { name, tip, art, items: () => pickRound(pool, n).map((w, i) => maker(w, i)) };
}

export const SPANISH_TAP = [
  level('Animales', 'Listen to the Spanish word, then tap the animal. Perro means dog!', '🐶', ANIMALS, hearPick(ANIMALS)),
  level('Colores', 'Listen to the color in Spanish, then tap it. Rojo means red!', '🎨', COLORS, hearPick(COLORS)),
  level('Números', 'Count in Spanish: uno, dos, tres, cuatro, cinco. Listen, then tap the number.', '🔢', nums(1, 5), hearPick(nums(1, 5))),
  level('Comida', 'Food words! Listen, then tap the food. Manzana means apple.', '🍎', FOOD, hearPick(FOOD)),
  level('Mi familia', 'Family words: mamá, papá, bebé. Listen, then tap.', '👪', FAMILY, hearPick(FAMILY)),
];
export const SPANISH_TYPE = [
  level('Colores', 'Hear or read a color in Spanish and tap it. Spanish colors usually come after the thing: un coche rojo, a red car.', '🎨', COLORS, hearPick(COLORS, 4)),
  level('Números 1–10', 'Uno, dos, tres, cuatro, cinco, seis, siete, ocho, nueve, diez. Tap the number you hear or read.', '🔢', nums(1, 10), hearPick(nums(1, 10), 4)),
  level('Animales', 'Look at the animal, then pick its Spanish name. El and la both mean "the".', '🐶', ANIMALS, seeWord(ANIMALS)),
  level('Comida', 'Look at the food, then pick its Spanish name.', '🍎', FOOD, seeWord(FOOD)),
  level('La familia y el cuerpo', 'Family and body words. Look, then pick the Spanish.', '👪', [...FAMILY, ...BODY], (w, i) => (i % 2 ? seeWord(FAMILY.includes(w) ? FAMILY : BODY)(w) : hearPick(FAMILY.includes(w) ? FAMILY : BODY)(w))),
  level('Saludos', 'Greetings! Hola is hello, gracias is thank you. Pick the meaning. In Spanish, questions start with an upside-down ¿ mark.', '👋', PHRASES, (p, i) => phrase(PHRASES, i % 2 === 0)(p)),
  level('¿El o la?', 'Every Spanish noun is masculine or feminine. Most words ending in -o use el, most ending in -a use la. Watch for surprises like la mano!', '🤔', gendered,
    (w) => ({ mode: 'gender', es: w[0], en: w[1], pic: w[2], word: bare(w[0]), answer: w[0].split(' ')[0], opts: ['el', 'la'], label: w[0] })),
  level('Cosas', 'Things around you: casa, libro, sol, luna. Look and pick, or listen and tap.', '🏠', THINGS, (w, i) => (i % 2 ? seeWord(THINGS, 4)(w) : hearPick(THINGS, 4)(w))),
  level('Números hasta 100', 'Tens: veinte (20), treinta (30), cuarenta (40)… Then add y: cuarenta y dos is 42. 21–29 are one word: veintiuno, veintidós…', '💯',
    nums(11, 99).filter((_, k) => k % 3 === 0), (w) => { const n = Number(w[1]); const near = shuffle([n + 10, n - 10, n + 1, n - 1, n + 2].filter((x) => x > 10 && x < 100)).slice(0, 3); return { mode: 'pick', es: w[0], en: w[1], answer: w[2], opts: shuffle([n, ...near]).map(String), label: w[0], read: true }; }),
  level('Frases', 'Short sentences. Read the Spanish, then pick what it means. Me gusta means I like.', '💬', SENTENCES, (p, i) => phrase(SENTENCES, i % 3 !== 2)(p)),
];
export const SPANISH_START = { '3-5': 1, '6-8': 1, '9-11': 3, '12+': 3 };

// ---------- the game ----------
export function playSpanish(root, { level, levelNo, track, onExit, onDone }) {
  const tap = track === 'tap';
  const items = level.items();
  const voice = hasLang('es');

  root.innerHTML = `
  <section class="play hola${tap ? ' tapper' : ''}">
    ${hud({ levelNo, levelName: level.name, dots: items.length, extra: voice ? `<button class="icon-btn" data-act="speak" aria-label="Hear it again">${ICON.speak}</button>` : '' })}
    <div class="plaza">
      <div class="hq"></div>
      <div class="hopts" role="group"></div>
      <p class="why" aria-live="polite"></p>
      <div class="toast" aria-live="assertive"></div>
    </div>
    <div class="overlay"></div>
  </section>`;

  const $ = (s) => root.querySelector(s);
  const q = $('.hq'), optsEl = $('.hopts'), why = $('.why'), toastEl = $('.toast'), overlay = $('.overlay'), plaza = $('.plaza');
  const dots = [...root.querySelectorAll('.dots li')];
  const T = timers();
  let dead = false, busy = true, i = -1, cur = null, missHere = 0, firstTry = 0, mistakes = 0;
  const missed = [];

  const noVoice = voice ? '' : '<br><br><b>This tablet has no Spanish voice, so the words are shown instead.</b> A grown-up can add one in the tablet\'s text-to-speech settings.';
  overlay.innerHTML = introCard({ levelNo, name: level.name, tip: level.tip + noVoice, art: `<span class="big-emoji">${level.art}</span>` });
  root.addEventListener('pointerdown', onPointer);
  window.addEventListener('keydown', onKey);
  function cleanup() { dead = true; T.stopAll(); window.removeEventListener('keydown', onKey); if ('speechSynthesis' in window) speechSynthesis.cancel(); }
  function start() { overlay.hidden = true; T.later(next, 200); }
  function onKey(e) { if (!overlay.hidden && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); unlockAudio(); start(); } }

  function onPointer(e) {
    const btn = e.target.closest('button');
    if (!btn) return;
    unlockAudio();
    e.preventDefault();
    const act = btn.dataset.act;
    if (act === 'exit') { cleanup(); onExit(); return; }
    if (act === 'go') { sfx.tap(); start(); return; }
    if (act === 'speak') { speakCur(); return; }
    if (busy || btn.disabled) return;
    if (btn.dataset.opt != null) choose(btn.dataset.opt, btn);
  }

  function speakCur() {
    if (!cur) return;
    if (cur.mode === 'phrase' && !cur.speakQ) { say(cur.q); return; }
    sayIn(cur.mode === 'gender' ? cur.word : cur.es, 'es');
  }

  function next() {
    if (dead) return;
    i += 1;
    dots.forEach((d, n) => d.classList.toggle('now', n === i));
    if (i >= items.length) { finish(); return; }
    cur = items[i];
    missHere = 0; why.textContent = '';
    plaza.dataset.mode = cur.mode;
    const showWord = !voice || !tap || cur.read;
    if (cur.mode === 'pick') {
      q.innerHTML = `<div class="hcard">${voice ? `<button class="ear" data-act="speak" aria-label="Hear it">${ICON.speak}</button>` : ''}${showWord ? `<span class="es">${cur.es}</span>` : ''}</div>`;
      optsEl.innerHTML = cur.opts.map((o) => `<button class="hopt pic" data-opt="${o}">${pic(o)}</button>`).join('');
    } else if (cur.mode === 'word') {
      q.innerHTML = `<div class="hcard big">${pic(cur.pic)}</div>`;
      optsEl.innerHTML = cur.opts.map((o) => `<button class="hopt txt" data-opt="${o}">${o}</button>`).join('');
    } else if (cur.mode === 'phrase') {
      q.innerHTML = `<div class="hcard">${voice && cur.speakQ ? `<button class="ear" data-act="speak" aria-label="Hear it">${ICON.speak}</button>` : ''}<span class="es${cur.speakQ ? '' : ' en'}">${cur.q}</span></div>`;
      optsEl.innerHTML = cur.opts.map((o) => `<button class="hopt txt" data-opt="${o}">${o}</button>`).join('');
    } else if (cur.mode === 'gender') {
      q.innerHTML = `<div class="hcard">${pic(cur.pic)}<span class="es"><span class="blank">___</span> ${cur.word}</span></div>`;
      optsEl.innerHTML = cur.opts.map((o) => `<button class="hopt txt art" data-opt="${o}">${o}</button>`).join('');
    }
    q.classList.remove('in'); void q.offsetWidth; q.classList.add('in');
    if (cur.mode === 'pick' || (cur.mode === 'phrase' && cur.speakQ)) T.later(speakCur, 250);
    busy = false;
  }

  function choose(opt, btn) {
    if (opt === cur.answer) {
      busy = true;
      btn.classList.add('right');
      if (missHere === 0) firstTry += 1; else missed.push(cur.label);
      dots[i].classList.add('made');
      sfx.swish();
      toast(toastEl, pick(['¡Muy bien!', '¡Excelente!', '¡Sí!', '¡Perfecto!', '¡Bravo!']));
      if (cur.mode === 'gender') q.querySelector('.blank').textContent = cur.answer;
      why.textContent = `${cur.es} = ${cur.en}`;
      sayIn(cur.es, 'es');
      const r = plaza.getBoundingClientRect(), b = btn.getBoundingClientRect();
      confetti(plaza, b.left - r.left + b.width / 2, b.top - r.top + b.height / 2, 12);
      T.later(next, 1700);
      return;
    }
    mistakes += 1; missHere += 1;
    sfx.oops(); wiggle(btn); btn.disabled = true; btn.classList.add('nope');
    if (cur.mode === 'gender') why.textContent = `${cur.answer} ${cur.word} (${cur.en}). ${/a$/.test(cur.word) && cur.answer === 'el' || /o$/.test(cur.word) && cur.answer === 'la' ? 'This one breaks the rule!' : ''}`;
    else if (missHere >= 2) optsEl.querySelector(`[data-opt="${CSS.escape(cur.answer)}"]`)?.classList.add('glow');
    if (tap) say('Try again!');
  }

  function finish() {
    busy = true;
    cleanup();
    const stars = tap ? (mistakes <= 2 ? 3 : mistakes <= 4 ? 2 : 1) : (mistakes <= 1 ? 3 : mistakes <= 3 ? 2 : 1);
    onDone({ stars, made: firstTry, total: items.length, missed, extra: [{ v: mistakes, label: mistakes === 1 ? 'slip' : 'slips' }] });
  }
  return cleanup;
}
