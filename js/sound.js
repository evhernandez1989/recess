// Little synthesized sounds (no audio files) and read-aloud prompts.
let ctx = null;
let soundOn = true;
let voiceOn = true;

export const setSound = (on) => { soundOn = on; };
export const setVoice = (on) => { voiceOn = on; if (!on && 'speechSynthesis' in window) speechSynthesis.cancel(); };

// Browsers only allow audio after a tap; call this from any tap handler.
export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

// Phones only count a finished tap (finger lifted), not a touch starting, as
// permission to make sound, so the games' pointerdown taps aren't enough there.
// On the first real tap: wake the audio, play a silent blip (older iPhones need
// it), speak a silent word so later speech is allowed, and ask iPhones to play
// through the silent switch.
let primed = false;
function onGesture() {
  unlockAudio();
  try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch { /* not supported */ }
  if (primed) return;
  primed = true;
  if (ctx) {
    const b = ctx.createBuffer(1, 1, 22050);
    const src = ctx.createBufferSource();
    src.buffer = b;
    src.connect(ctx.destination);
    src.start(0);
  }
  if ('speechSynthesis' in window && !speechSynthesis.speaking) {
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    speechSynthesis.speak(u);
  }
}
if (typeof window !== 'undefined') {
  for (const ev of ['touchend', 'pointerup', 'click', 'keydown']) window.addEventListener(ev, onGesture, { capture: true, passive: true });
  // A phone that locks or switches apps suspends audio; wake it on the next tap.
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && ctx && ctx.state !== 'running') primed = false; });
}

function tone(freq, dur, { type = 'sine', vol = 0.15, when = 0, slide = 0 } = {}) {
  if (!soundOn || !ctx) return;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + dur + 0.03);
}

function swoosh(dur, vol = 0.22) {
  if (!soundOn || !ctx) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = 1.2;
  const t = ctx.currentTime;
  f.frequency.setValueAtTime(4500, t);
  f.frequency.exponentialRampToValueAtTime(1200, t + dur);
  const g = ctx.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(ctx.destination);
  src.start();
}

export const sfx = {
  tap:   () => tone(700, 0.07, { type: 'triangle', vol: 0.1 }),
  key:   () => tone(540, 0.05, { type: 'triangle', vol: 0.09 }),
  oops:  () => tone(260, 0.2, { vol: 0.12, slide: 200 }),
  shoot: () => tone(280, 0.3, { vol: 0.06, slide: 640 }),
  swish: () => swoosh(0.35),
  clang: () => { tone(500, 0.35, { type: 'square', vol: 0.04 }); tone(760, 0.25, { type: 'square', vol: 0.03 }); },
  pop:   () => tone(880, 0.08, { type: 'sine', vol: 0.08, slide: 1200 }),
  star:  (i) => tone(660 + i * 200, 0.22, { type: 'triangle', vol: 0.13 }),
  cheer: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, { type: 'triangle', vol: 0.12, when: i * 0.09 })),
};

// ---------- read-aloud ----------
export const canSpeak = () => 'speechSynthesis' in window;

// Every tablet ships different voices. Rank them so each device uses its most
// natural English voice, skip the novelty ones, and let grown-ups pick.
let voiceName = '';        // '' = automatic
let rate = 0.9;
let chosen = null;

const NOVELTY = /albert|bad news|bahh|bells|boing|bubbles|cellos|wobble|fred|good news|jester|junior|organ|superstar|ralph|trinoids|whisper|zarvox|deranged|hysterical|pipe organ|eddy|flo|reed|rocko|sandy|shelley|grandma|grandpa/i;
const NATURAL = /natural|neural|premium|enhanced|wavenet|journey|studio/i;
// Known warm, clear voices across Android/Fire, Chrome, iOS/macOS and Windows.
const GOOD = /google us english|samantha|ava|allison|susan|zoe|nicky|joanna|salli|kendra|ivy|kimberly|aria|jenny|ana\b|emma|michelle|serena|karen|moira|tessa/i;

function score(v) {
  if (!/^en/i.test(v.lang) || NOVELTY.test(v.name)) return -1;
  let s = 0;
  if (/en[-_]US/i.test(v.lang)) s += 40; else if (/en[-_](GB|AU|CA|IE|NZ)/i.test(v.lang)) s += 15;
  if (NATURAL.test(v.name)) s += 50;
  if (GOOD.test(v.name)) s += 25;
  if (/compact|eloquence|espeak|pico/i.test(v.name)) s -= 30;
  if (v.localService) s += 5;           // works offline
  if (v.default) s += 3;
  return s;
}

export function voices() {
  if (!canSpeak()) return [];
  return speechSynthesis.getVoices().filter((v) => score(v) >= 0)
    .sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name));
}

// Voices that failed to speak on this device are skipped until the next visit.
const broken = new Set();

function pickVoice() {
  const list = voices().filter((v) => !broken.has(v.name));
  const picked = voiceName && list.find((v) => v.name === voiceName);
  // After any failure, trust the tablet's default voice rather than trying more.
  chosen = picked || (broken.size ? null : list[0]) || null;
}

export function setVoiceChoice(name, slow) {
  voiceName = name || '';
  rate = slow ? 0.75 : 0.9;
  pickVoice();
}
export const currentVoice = () => chosen && chosen.name;

if (typeof speechSynthesis !== 'undefined') {
  // Voices arrive late on Chrome/Android; re-pick when they do.
  speechSynthesis.addEventListener?.('voiceschanged', pickVoice);
  pickVoice();
}

let live = null;      // keep a reference: Chrome drops utterances that get garbage-collected
let watchdog = 0;

function utter(text, voice) {
  const u = new SpeechSynthesisUtterance(text);
  u.lang = voice ? voice.lang.replace('_', '-') : 'en-US';
  if (voice) u.voice = voice;
  u.rate = rate;
  // Natural voices sound odd when pitched up; give only the plain ones a lift.
  u.pitch = voice && (NATURAL.test(voice.name) || GOOD.test(voice.name)) ? 1.0 : 1.1;
  return u;
}

// If a chosen voice never starts (online-only, not installed, engine hiccup),
// forget it for this visit and say it again in the tablet's default voice.
function fallback(text, u) {
  if (!u.voice || live !== u) return;
  broken.add(u.voice.name);
  pickVoice();
  speechSynthesis.cancel();
  live = utter(text, null);
  speechSynthesis.speak(live);
}

export function say(text, force = false) {
  if ((!voiceOn && !force) || !canSpeak()) return;
  if (!chosen) pickVoice();
  clearTimeout(watchdog);
  const busy = speechSynthesis.speaking || speechSynthesis.pending;
  if (busy) speechSynthesis.cancel();
  const u = utter(text, chosen);
  live = u;
  let started = false;
  u.onstart = () => { started = true; };
  u.onerror = (e) => { if (!started && e.error !== 'interrupted' && e.error !== 'canceled') fallback(text, u); };
  const go = () => {
    if (live !== u) return;
    speechSynthesis.resume();   // Chrome can get stuck paused
    speechSynthesis.speak(u);
    watchdog = setTimeout(() => { if (!started && live === u && !speechSynthesis.speaking) fallback(text, u); }, 1800);
  };
  // Chrome sometimes swallows a speak() that comes right after cancel().
  if (busy) setTimeout(go, 80); else go();
}

// ---------- other languages ----------
// Speak in a given language with the device's own voice for it. Returns false
// when the device has none, so the game can show the word instead: an English
// voice reading Spanish would teach the wrong sounds.
const langVoice = {};
export function hasLang(lang) {
  if (!canSpeak()) return false;
  const all = speechSynthesis.getVoices().filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith(lang));
  const vs = all.filter((v) => !NOVELTY.test(v.name)).length ? all.filter((v) => !NOVELTY.test(v.name)) : all;
  if (!vs.length) return false;
  const pref = (v) => (NATURAL.test(v.name) ? 4 : 0) + (/paulina|m[oó]nica|jorge|juan|diego|google|helena|laura|sabina|dalia|elvira|marisol|angelica/i.test(v.name) ? 3 : 0)
    + (/compact|eloquence|espeak/i.test(v.name) ? -3 : 0) + (v.localService ? 1 : 0) + (/-(US|MX)$/i.test(v.lang.replace('_', '-')) ? 1 : 0);
  langVoice[lang] = vs.sort((a, b) => pref(b) - pref(a))[0];
  return true;
}
export function sayIn(text, lang) {
  if (!voiceOn || !hasLang(lang)) return false;
  clearTimeout(watchdog);
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const v = langVoice[lang];
  u.voice = v; u.lang = v.lang.replace('_', '-');
  u.rate = rate * 0.92;
  live = u;
  setTimeout(() => { if (live === u) { speechSynthesis.resume(); speechSynthesis.speak(u); } }, 60);
  return true;
}

// ---------- music ----------
// A soft piano-like voice built from three sine/triangle partials, plus a clap.
// Everything scheduled here can be stopped at once with hush().
const playing = new Set();
const track = (node, end) => { playing.add(node); node.onended = () => playing.delete(node); node.stop(end); };
export const midiHz = (m) => 440 * 2 ** ((m - 69) / 12);
export const audioNow = () => (ctx ? ctx.currentTime : 0);
export const audioLatency = () => (ctx ? (ctx.outputLatency || ctx.baseLatency || 0) : 0);
export const musicReady = () => !!ctx && soundOn;

export function note(freq, { when = 0, dur = 0.6, vol = 0.22 } = {}) {
  if (!soundOn || !ctx) return;
  const t = ctx.currentTime + when;
  const end = t + Math.max(0.15, dur) + 0.35;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(vol * 0.45, t + 0.18);
  g.gain.setValueAtTime(vol * 0.45, t + Math.max(0.18, dur));
  g.gain.exponentialRampToValueAtTime(0.0001, end);
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = Math.min(9000, freq * 7);
  g.connect(f).connect(ctx.destination);
  for (const [type, mult, part] of [['triangle', 1, 1], ['sine', 2, 0.28], ['sine', 3, 0.1]]) {
    const o = ctx.createOscillator();
    const og = ctx.createGain();
    o.type = type;
    o.frequency.value = freq * mult;
    og.gain.value = part;
    o.connect(og).connect(g);
    o.start(t);
    track(o, end);
  }
}

export function clap({ when = 0, vol = 0.35 } = {}) {
  if (!soundOn || !ctx) return;
  const t = ctx.currentTime + when;
  const len = Math.floor(ctx.sampleRate * 0.12);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 0.9;
  const g = ctx.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(ctx.destination);
  src.start(t);
  track(src, t + 0.15);
  const o = ctx.createOscillator();
  const og = ctx.createGain();
  o.frequency.setValueAtTime(180, t);
  o.frequency.exponentialRampToValueAtTime(60, t + 0.1);
  og.gain.setValueAtTime(vol * 0.6, t);
  og.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
  o.connect(og).connect(ctx.destination);
  o.start(t);
  track(o, t + 0.14);
}

export function hush() {
  playing.forEach((n) => { try { n.stop(); } catch { /* already stopped */ } });
  playing.clear();
}
export const speaking = () => canSpeak() && (speechSynthesis.speaking || speechSynthesis.pending);
export const audioRunning = () => !!ctx && ctx.state === 'running';

// ---------- Sound check (Grown-ups page) ----------
// Plain facts about this device's sound and voices, for troubleshooting.
export function soundInfo() {
  const ua = navigator.userAgent;
  const device = /iPhone|iPad|iPod/.test(ua) ? 'iPhone/iPad' : /Silk|KF[A-Z]{2,4}/.test(ua) ? 'Fire tablet' : /Android/.test(ua) ? 'Android' : 'computer';
  const inApp = /FBAN|FBAV|Instagram|Line\/|GSA\/|; wv\)/.test(ua) ? ' (inside another app\'s browser)' : '';
  const all = canSpeak() ? speechSynthesis.getVoices() : [];
  return [
    `Device: ${device}${inApp}`,
    `Read-aloud setting: ${voiceOn ? 'on' : 'OFF'} · Sound setting: ${soundOn ? 'on' : 'OFF'}`,
    `Speech built in: ${canSpeak() ? 'yes' : 'NO'}`,
    `Voices on this device: ${all.length} (${all.filter((v) => /^en/i.test(v.lang)).length} English)`,
    `Recess voice: ${chosen ? `${chosen.name} (${chosen.lang})` : 'device default'}${broken.size ? ` · skipped: ${[...broken].join(', ')}` : ''}`,
    `Audio: ${ctx ? ctx.state : 'not started yet'}${navigator.audioSession ? ` · session: ${navigator.audioSession.type}` : ''}`,
  ];
}

// Speak a test line right inside the tap (phones need that), reporting what happens.
export function speechTest(useRecessVoice, log) {
  if (!canSpeak()) { log('This browser has no speech. Try opening the site in Safari or Chrome itself.'); return; }
  if (!chosen) pickVoice();
  clearTimeout(watchdog);
  // Cancelling right before speaking makes some browsers drop the new line.
  if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel();
  speechSynthesis.resume();
  const v = useRecessVoice ? chosen : null;
  const u = utter(useRecessVoice ? 'Hello! This is the Recess voice.' : 'Hello! This is the phone\'s own voice.', v);
  live = u;
  let started = false;
  u.onstart = () => { started = true; log(`▶ Speaking with ${v ? v.name : 'the default voice'}…`); };
  u.onend = () => log(started ? '✓ Finished speaking. If you heard nothing, check the volume and silent switch.' : '✗ Ended without speaking.');
  u.onerror = (e) => log(`✗ Speech error: ${e.error}`);
  speechSynthesis.speak(u);
  setTimeout(() => { if (!started) log('✗ No speech started after 3 seconds.'); }, 3000);
}
