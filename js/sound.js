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

export function say(text) {
  if (!voiceOn || !('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US';
  u.rate = 0.9;
  u.pitch = 1.15;
  speechSynthesis.speak(u);
}

export const canSpeak = () => 'speechSynthesis' in window;
