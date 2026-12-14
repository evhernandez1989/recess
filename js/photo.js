// Photo Class: short photography lessons using the tablet's own camera.
// Photos are kept only in this browser (IndexedDB) and never sent anywhere.
import { sfx, say, unlockAudio } from './sound.js';
import { hud, introCard, pick, toast, confetti, timers, ICON } from './kit.js';

// ---------- photo storage (on this tablet only) ----------
const DB = 'recess-photos', STORE = 'photos';
function db() {
  return new Promise((ok, fail) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'id' }).createIndex('player', 'player');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fail(r.error);
  });
}
async function tx(mode, fn) {
  const d = await db();
  return new Promise((ok, fail) => {
    const t = d.transaction(STORE, mode);
    const out = fn(t.objectStore(STORE));
    t.oncomplete = () => ok(out && 'result' in out ? out.result : undefined);
    t.onerror = () => fail(t.error);
  });
}
const savePhoto = (rec) => tx('readwrite', (s) => s.put(rec));
export const photosOf = (player) => tx('readonly', (s) => s.index('player').getAll(player)).then((a) => (a || []).sort((x, y) => y.ts - x.ts));
const deletePhoto = (id) => tx('readwrite', (s) => s.delete(id));
export async function deletePlayerPhotos(player) {
  try { const all = await photosOf(player); await tx('readwrite', (s) => all.forEach((p) => s.delete(p.id))); } catch { /* no photos */ }
}

// ---------- looking at a frame ----------
// Small grayscale/hue readings from a 160px copy of the frame.
const probe = document.createElement('canvas');
function readFrame(src, w, h) {
  const W = 160, H = Math.max(1, Math.round((160 * h) / w));
  probe.width = W; probe.height = H;
  const c = probe.getContext('2d', { willReadFrequently: true });
  c.drawImage(src, 0, 0, W, H);
  return { d: c.getImageData(0, 0, W, H).data, W, H };
}
function brightness({ d }) {
  let s = 0;
  for (let i = 0; i < d.length; i += 4) s += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
  return s / (d.length / 4);
}
// Sharpness: variance of the Laplacian. Blurry photos have soft edges, so it's low.
function sharpness({ d, W, H }) {
  const g = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) g[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
  let n = 0, sum = 0, sq = 0;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const k = y * W + x;
    const l = g[k - 1] + g[k + 1] + g[k - W] + g[k + W] - 4 * g[k];
    sum += l; sq += l * l; n++;
  }
  const m = sum / n;
  return sq / n - m * m;
}
const HUES = { red: [[0, 18], [340, 360]], orange: [[18, 40]], yellow: [[40, 70]], green: [[75, 165]], blue: [[190, 255]], purple: [[260, 320]] };
// Share of the middle of the frame that is clearly the given color.
function colorShare({ d, W, H }, color) {
  let hit = 0, n = 0;
  for (let y = Math.floor(H * 0.3); y < H * 0.7; y++) for (let x = Math.floor(W * 0.3); x < W * 0.7; x++) {
    const i = (y * W + x) * 4, r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), c = max - min;
    n++;
    if (max < 0.22 || c / (max || 1) < 0.38) continue;
    let h = max === r ? ((g - b) / c) % 6 : max === g ? (b - r) / c + 2 : (r - g) / c + 4;
    h = (h * 60 + 360) % 360;
    if (HUES[color].some(([a, z]) => h >= a && h < z)) hit++;
  }
  return hit / n;
}

// ---------- lessons ----------
const COLOR_WORD = { red: 'red', orange: 'orange', yellow: 'yellow', green: 'green', blue: 'blue', purple: 'purple' };
const COLOR_EMO = { red: '🍎', orange: '🍊', yellow: '🌼', green: '🍀', blue: '🔵', purple: '🍇' };
const lesson = (name, art, tip, missions, extra = {}) => ({ name, art, tip, missions, ...extra });

export const PHOTO_TAP = [
  lesson('Color hunt', '🎨', 'Find something red, then blue, then yellow. Point the camera at it so the color fills the middle!', ['red', 'blue', 'yellow'].map((c) => ({ ask: `Find something ${c}!`, color: c })), { kids: true }),
  lesson('Big and close', '🔍', 'Get close! Make your toy fill the whole picture.', [{ ask: 'Take a close picture of a toy.' }, { ask: 'Take a close picture of your hand.' }, { ask: 'Take a close picture of a flower or a leaf.' }], { kids: true, check: ['fill'] }),
  lesson('Shape hunt', '🔷', 'Shapes are everywhere! Find a circle, a square and a triangle.', [{ ask: 'Find a circle!', self: 'Is there a circle?' }, { ask: 'Find a square!', self: 'Is there a square?' }, { ask: 'Find a triangle!', self: 'Is there a triangle?' }], { kids: true }),
  lesson('More colors', '🌈', 'Find something green, orange and purple.', ['green', 'orange', 'purple'].map((c) => ({ ask: `Find something ${c}!`, color: c })), { kids: true }),
  lesson('Hold still', '🧘', 'Hold the tablet with two hands and stay very still, like a statue, when you take the picture.', [{ ask: 'Take a still picture of a toy.' }, { ask: 'Take a still picture of a book.' }, { ask: 'Take a still picture of a grown-up!' }], { kids: true, check: ['sharp'] }),
];

export const PHOTO_TYPE = [
  lesson('Fill the frame', '🖼️', 'The most common photo mistake is standing too far away. Walk closer until your subject fills the frame, and there is nothing in the picture you didn\'t mean to include.',
    [{ ask: 'Photograph a small object so it fills the whole frame.' }, { ask: 'Photograph a face (a person, pet or toy) up close.' }, { ask: 'Photograph a plant or a leaf so it fills the frame.' }], { self: 'Does your subject fill most of the frame?' }),
  lesson('Rule of thirds', '#️⃣', 'Imagine the picture cut into a 3 × 3 grid. Photos look more interesting when the subject sits on a line or where two lines cross, not dead center.',
    [{ ask: 'Put a toy or cup where two grid lines cross.' }, { ask: 'Put the horizon (or a tabletop edge) on a grid line, not the middle.' }, { ask: 'Photograph a person or pet on the left or right third.' }], { grid: 'thirds', self: 'Is your subject on a line or a crossing point?' }),
  lesson('Light it up', '💡', 'Cameras need light. Stand with the light behind you so it shines on your subject. Too dark looks muddy; too bright washes out the colors. Watch the light meter!',
    [{ ask: 'Take a photo with the light shining on your subject.' }, { ask: 'Photograph something next to a window.' }, { ask: 'Find an interesting shadow and photograph it.' }], { meter: true, check: ['light'] }),
  lesson('Hold it steady', '📐', 'Blur happens when the camera moves while the photo is taken. Use two hands, tuck your elbows in, breathe out and tap gently. Recess measures how sharp each photo is.',
    [{ ask: 'Take a sharp photo of some writing (a book or a box).' }, { ask: 'Take a sharp photo of something with lots of detail.' }, { ask: 'Take a sharp photo of something far away.' }], { check: ['sharp'] }),
  lesson('Color hunt', '🎨', 'Photographers notice color. A single bright color against a plain background really pops. Recess checks the middle of your photo for the color.',
    ['red', 'blue', 'green'].map((c) => ({ ask: `Find something ${c} and fill the middle of the frame.`, color: c }))),
  lesson('Angles', '🐜', 'Don\'t shoot everything at eye level. A bug\'s-eye view from down low makes things look big and powerful. A bird\'s-eye view from above shows patterns and shapes.',
    [{ ask: 'Bug\'s-eye view: get low and shoot upward at something.' }, { ask: 'Bird\'s-eye view: shoot straight down at a table or the floor.' }, { ask: 'Find your own unusual angle!' }], { self: 'Is it from an angle that isn\'t eye level?' }),
  lesson('Leading lines', '🛤️', 'Lines like paths, fences, hallways, stairs and table edges pull the viewer\'s eye into the photo. Find a line that leads toward your subject.',
    [{ ask: 'Find a hallway, path or row of something leading away.' }, { ask: 'Use a line (an edge or a stripe) that leads to an object.' }, { ask: 'Find curved lines, like a hose, a cable or a road.' }], { self: 'Do lines lead your eye into the picture?' }),
  lesson('Symmetry', '🦋', 'Symmetry means one side mirrors the other. Line up the middle of your subject with the center line for a calm, balanced photo.',
    [{ ask: 'Photograph a symmetrical object: a mug, a chair, a face.' }, { ask: 'Photograph a doorway or window straight on.' }, { ask: 'Find symmetry in nature: a leaf or a flower.' }], { grid: 'center', self: 'Do both sides mirror each other?' }),
  lesson('Frame in a frame', '🪟', 'Shoot through a doorway, window, branches or arms to put a frame around your subject. It adds depth and tells the viewer where to look.',
    [{ ask: 'Shoot something through a doorway.' }, { ask: 'Use a window or a gap as a frame.' }, { ask: 'Make a frame with your hand or an object.' }], { self: 'Is there a frame around your subject?' }),
  lesson('Black and white', '⚫', 'Without color, a photo is all about light, shadow, shapes and texture. The camera shows black and white so you can see like a classic photographer.',
    [{ ask: 'Find strong light and dark shadows.' }, { ask: 'Find an interesting texture: wood, fabric, bricks.' }, { ask: 'Make a moody black-and-white portrait.' }], { bw: true, check: ['light'] }),
  lesson('Close-ups', '🔬', 'Get as close as the camera can focus and show tiny details people usually miss. Tap the screen to focus if the camera lets you, and hold steady.',
    [{ ask: 'Shoot a tiny detail of something you use every day.' }, { ask: 'Shoot a texture up close.' }, { ask: 'Shoot something from nature, very close.' }], { check: ['sharp'] }),
  lesson('Photo story', '📚', 'Great photographers tell stories. Make three photos that show a beginning, a middle and an end: making a snack, building something, a pet waking up…',
    [{ ask: 'Story photo 1: the beginning.' }, { ask: 'Story photo 2: the middle.' }, { ask: 'Story photo 3: the end.' }], { self: 'Does it fit your story?' }),
];
export const PHOTO_START = { '3-5': 1, '6-8': 1, '9-11': 1, '12+': 1 };

// ---------- camera ----------
async function openCamera(facing) {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('nocam');
  return navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
}

export function playPhoto(root, { player, level, levelNo, track, onExit, onDone }) {
  const tap = track === 'tap';
  const missions = level.missions;
  root.innerHTML = `
  <section class="play photo${level.bw ? ' bw' : ''}">
    ${hud({ levelNo, levelName: level.name, dots: missions.length })}
    <div class="studio">
      <div class="viewer">
        <video class="cam" playsinline muted autoplay></video>
        <img class="shot" alt="Your photo" hidden>
        <div class="guide ${level.grid || ''}" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
        <div class="meter" hidden><span class="mfill"></span><b class="mtext"></b></div>
        <div class="seek" hidden></div>
        <div class="flash"></div>
      </div>
      <div class="side">
        <p class="mission" aria-live="polite"></p>
        <div class="controls"></div>
        <p class="note" aria-live="polite"></p>
      </div>
      <div class="toast" aria-live="assertive"></div>
    </div>
    <div class="overlay"></div>
  </section>`;

  const $ = (s) => root.querySelector(s);
  const video = $('.cam'), shotImg = $('.shot'), missionEl = $('.mission'), controls = $('.controls'), note = $('.note');
  const meter = $('.meter'), mfill = $('.mfill'), mtext = $('.mtext'), seek = $('.seek'), flash = $('.flash'), toastEl = $('.toast'), overlay = $('.overlay'), studio = $('.studio');
  const dots = [...root.querySelectorAll('.dots li')];
  const T = timers();
  let dead = false, stream = null, facing = 'environment', i = -1, cur = null, retakes = 0, perfect = 0, lastBlob = null, lastChecks = null, loopId = 0;

  overlay.innerHTML = introCard({ levelNo, name: level.name, tip: level.tip, art: `<span class="big-emoji">${level.art}</span>` });
  root.addEventListener('pointerdown', onPointer);

  function cleanup() {
    dead = true; T.stopAll(); cancelAnimationFrame(loopId); clearInterval(loopId);
    stream?.getTracks().forEach((t) => t.stop());
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  }

  async function start() {
    overlay.hidden = true;
    await camOn();
    next();
  }
  async function camOn() {
    stream?.getTracks().forEach((t) => t.stop());
    try {
      stream = await openCamera(facing);
      if (dead) { stream.getTracks().forEach((t) => t.stop()); return; }
      video.srcObject = stream;
      video.classList.toggle('mirror', facing === 'user');
      await video.play().catch(() => {});
      studio.classList.remove('nocam');
    } catch (e) {
      studio.classList.add('nocam');
      note.textContent = e?.name === 'NotAllowedError'
        ? 'The camera is blocked. A grown-up can allow the camera for this site in the browser\'s settings.'
        : 'No camera was found on this device.';
    }
  }

  function onPointer(e) {
    const btn = e.target.closest('button');
    if (!btn) return;
    unlockAudio();
    e.preventDefault();
    const act = btn.dataset.act;
    if (act === 'exit') { cleanup(); onExit(); return; }
    if (act === 'go') { sfx.tap(); start(); return; }
    if (act === 'snap') snap();
    else if (act === 'flip') { facing = facing === 'user' ? 'environment' : 'user'; camOn(); }
    else if (act === 'retake') { retakes += 1; live(); }
    else if (act === 'keep') keep(btn.dataset.ok === '1');
  }

  function next() {
    if (dead) return;
    i += 1;
    dots.forEach((d, n) => d.classList.toggle('now', n === i));
    if (i >= missions.length) { finish(); return; }
    cur = missions[i];
    missionEl.textContent = cur.ask;
    if (tap) say(cur.ask);
    live();
  }

  // Live view: shutter, flip, and helpers that read the frame a few times a second.
  function live() {
    shotImg.hidden = true; video.hidden = false;
    note.textContent = studio.classList.contains('nocam') ? note.textContent : '';
    controls.innerHTML = `<button class="shutter" data-act="snap" aria-label="Take photo"><span></span></button>
      <button class="icon-btn flipb" data-act="flip" aria-label="Switch camera">🔄</button>`;
    meter.hidden = !level.meter;
    seek.hidden = !cur.color;
    if (cur.color) seek.innerHTML = `${COLOR_EMO[cur.color]} Looking for <b>${COLOR_WORD[cur.color]}</b>…`;
    clearInterval(loopId);
    loopId = setInterval(watch, 350);
  }
  function watch() {
    if (dead || video.hidden || !video.videoWidth) return;
    const f = readFrame(video, video.videoWidth, video.videoHeight);
    if (level.meter) {
      const b = brightness(f);
      mfill.style.setProperty('--b', (b / 255).toFixed(3));
      mtext.textContent = b < 60 ? 'Too dark' : b > 205 ? 'Too bright' : 'Good light';
      meter.dataset.state = b < 60 ? 'dark' : b > 205 ? 'bright' : 'ok';
    }
    if (cur.color) {
      const found = colorShare(f, cur.color) > 0.22;
      seek.classList.toggle('found', found);
      seek.innerHTML = found ? `${COLOR_EMO[cur.color]} <b>${COLOR_WORD[cur.color]}</b> found! Take the photo!` : `${COLOR_EMO[cur.color]} Looking for <b>${COLOR_WORD[cur.color]}</b>…`;
    }
  }

  async function snap() {
    if (!video.videoWidth) return;
    clearInterval(loopId);
    sfx.shoot();
    flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go');
    const w = video.videoWidth, h = video.videoHeight, s = Math.min(1, 1280 / Math.max(w, h));
    const c = document.createElement('canvas');
    c.width = Math.round(w * s); c.height = Math.round(h * s);
    const ctx = c.getContext('2d');
    if (facing === 'user') { ctx.translate(c.width, 0); ctx.scale(-1, 1); }
    if (level.bw) ctx.filter = 'grayscale(1)';
    ctx.drawImage(video, 0, 0, c.width, c.height);
    const f = readFrame(c, c.width, c.height);
    lastChecks = judge(f);
    lastBlob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.82));
    shotImg.src = c.toDataURL('image/jpeg', 0.7);
    shotImg.hidden = false; video.hidden = true;
    review();
  }

  // Checks the camera can actually measure; the rest the photographer judges.
  function judge(f) {
    const out = [];
    const checks = [...(level.check || []), ...(cur.color ? ['color'] : [])];
    if (checks.includes('light')) { const b = brightness(f); out.push(b < 55 ? { ok: false, msg: 'Too dark. Find more light or face the light toward your subject.' } : b > 210 ? { ok: false, msg: 'Too bright: the colors are washed out. Move out of direct glare.' } : { ok: true, msg: 'Good light ✓' }); }
    if (checks.includes('sharp')) { const v = sharpness(f); out.push(v < 40 ? { ok: false, msg: 'A bit blurry. Hold the tablet with two hands and keep still.' } : { ok: true, msg: 'Nice and sharp ✓' }); }
    if (checks.includes('fill')) { const v = sharpness(f); out.push({ ok: true, msg: v < 40 ? 'Great! Try holding extra still too.' : 'Great close-up ✓' }); }
    if (checks.includes('color')) { const share = colorShare(f, cur.color); out.push(share > 0.18 ? { ok: true, msg: `Lots of ${cur.color} ✓` } : { ok: false, msg: `I don't see much ${cur.color} in the middle. Get closer to it!` }); }
    return out;
  }

  function review() {
    const bad = lastChecks.filter((c) => !c.ok);
    note.innerHTML = lastChecks.map((c) => `<span class="${c.ok ? 'ok' : 'bad'}">${c.msg}</span>`).join('');
    const selfQ = cur.self || level.self;
    if (bad.length) {
      controls.innerHTML = '<button class="btn btn-blue" data-act="retake">↺ Try again</button><button class="btn btn-ghost sm" data-act="keep" data-ok="0">Keep it anyway</button>';
      sfx.oops();
      if (tap) say('Almost! Try again!');
    } else if (selfQ && !tap) {
      missionEl.textContent = selfQ;
      controls.innerHTML = '<button class="btn btn-green" data-act="keep" data-ok="1">👍 Yes, keep it</button><button class="btn btn-blue" data-act="retake">↺ Retake</button>';
    } else {
      controls.innerHTML = '<button class="btn btn-green" data-act="keep" data-ok="1">👍 Keep it</button><button class="btn btn-blue" data-act="retake">↺ Retake</button>';
      if (tap) say(pick(['Great picture!', 'Wow, nice photo!', 'Beautiful!']));
    }
  }

  async function keep(ok) {
    if (ok && retakes === 0) perfect += 1;
    retakes = 0;
    try {
      await savePhoto({ id: `${player.id}-${Date.now()}`, player: player.id, lesson: level.name, mission: cur.ask, ts: Date.now(), blob: lastBlob });
    } catch { note.textContent = 'This photo could not be saved on the tablet (storage may be full).'; }
    dots[i].classList.add('made');
    sfx.swish();
    toast(toastEl, pick(['Click!', 'Great shot!', 'Saved!', 'Nice photo!']));
    const r = studio.getBoundingClientRect();
    confetti(studio, r.width / 2, r.height * 0.4, 14);
    note.textContent = 'Saved to your album 📷';
    controls.innerHTML = '';
    T.later(next, 1300);
  }

  function finish() {
    cleanup();
    // Creativity isn't graded: finishing a lesson earns at least 2 stars.
    const stars = perfect === missions.length ? 3 : 2;
    onDone({ stars, made: missions.length, total: missions.length, missed: [], extra: [{ v: perfect, label: perfect === 1 ? 'first-try shot' : 'first-try shots' }] });
  }

  return cleanup;
}

// ---------- album ----------
export function showAlbum(root, { player, onExit }) {
  const urls = [];
  root.innerHTML = `
  <section class="play album">
    <header class="hud"><button class="icon-btn" data-act="exit" aria-label="Back">${ICON.home}</button><div class="hud-title"><b>📷</b><span>${player.name}'s photos</span></div></header>
    <div class="agrid"><p class="muted">Loading…</p></div>
    <div class="bigview" hidden><img alt=""><p class="cap"></p><div class="row"><button class="btn btn-blue" data-act="close">Back</button><button class="btn btn-ghost sm" data-act="del">🗑 Delete</button></div></div>
  </section>`;
  const grid = root.querySelector('.agrid'), big = root.querySelector('.bigview');
  let photos = [], open = null;
  const done = () => onExit();
  async function load() {
    try { photos = await photosOf(player.id); } catch { photos = []; }
    urls.length = 0;
    // Data URLs rather than blob: URLs, so the album works under any cached page rules.
    const toUrl = (b) => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => ok(''); r.readAsDataURL(b); });
    for (const p of photos) urls.push(await toUrl(p.blob));
    grid.innerHTML = photos.length ? photos.map((p, k) => `<button class="thumb" data-k="${k}"><img src="${urls[k]}" alt="${p.mission}"></button>`).join('')
      : '<p class="empty">No photos yet. Take a lesson to start your album!</p>';
  }
  root.addEventListener('pointerdown', async (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    e.preventDefault();
    const act = btn.dataset.act;
    if (act === 'exit') { done(); return; }
    if (btn.dataset.k != null) {
      open = photos[Number(btn.dataset.k)];
      big.querySelector('img').src = urls[Number(btn.dataset.k)];
      big.querySelector('.cap').textContent = `${open.lesson}: ${open.mission}`;
      big.hidden = false;
      return;
    }
    if (act === 'close') { big.hidden = true; return; }
    if (act === 'del' && open && confirm('Delete this photo? It can\'t be undone.')) { await deletePhoto(open.id); big.hidden = true; load(); }
  });
  load();
}
