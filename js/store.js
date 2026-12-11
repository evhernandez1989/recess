// Everything lives in this tablet's localStorage. Nothing is sent anywhere.
import { ageInfo, levelsFor } from './levels.js';

const KEY = 'recess.v1';
const blank = () => ({ players: [], settings: { sound: true, voice: true } });
let data = blank();

export function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (raw && Array.isArray(raw.players)) data = raw;
  } catch { /* first run or storage blocked */ }
  data.settings = { sound: true, voice: true, ...(data.settings || {}) };
  return data;
}

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* storage full or blocked */ }
}

export const players = () => data.players;
export const settings = () => data.settings;
export const getPlayer = (id) => data.players.find((p) => p.id === id);

const newId = () =>
  (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

export function addPlayer({ name, avatar, age }) {
  const p = {
    id: newId(), name, avatar, age, created: Date.now(),
    hoops: { unlocked: ageInfo(age).start, stars: {}, bestWpm: 0, keys: {}, rounds: 0, last: null },
  };
  data.players.push(p);
  save();
  return p;
}

export function removePlayer(id) {
  data.players = data.players.filter((p) => p.id !== id);
  save();
}

export function setSetting(k, v) { data.settings[k] = v; save(); }

export const trackOf = (p) => ageInfo(p.age).track;

export function totalStars(p) {
  return Object.values(p.hoops.stars).reduce((a, b) => a + b, 0);
}

// Returns { unlocked: bool, best: bool }
export function recordRound(p, levelNo, r) {
  const h = p.hoops;
  h.rounds += 1;
  h.last = Date.now();
  const prev = h.stars[levelNo] || 0;
  if (r.stars > prev) h.stars[levelNo] = r.stars;
  let bestWpm = false;
  if (r.wpm && r.wpm > h.bestWpm) { h.bestWpm = r.wpm; bestWpm = true; }
  for (const [k, s] of Object.entries(r.keys || {})) {
    const t = h.keys[k] || (h.keys[k] = { hit: 0, miss: 0 });
    t.hit += s.hit; t.miss += s.miss;
  }
  let unlocked = false;
  const max = levelsFor(trackOf(p)).length;
  if (r.stars >= 2 && levelNo === h.unlocked && levelNo < max) { h.unlocked += 1; unlocked = true; }
  save();
  return { unlocked, bestWpm, firstStars: r.stars > prev };
}

// Keys this player misses most (needs a few tries before it counts).
export function trickyKeys(p, n = 3) {
  return Object.entries(p.hoops.keys)
    .filter(([, s]) => s.hit + s.miss >= 5 && s.miss > 0)
    .map(([k, s]) => [k, s.miss / (s.hit + s.miss)])
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([k]) => k);
}
