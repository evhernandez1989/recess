// Everything lives in this tablet's localStorage. Nothing is sent anywhere.
import { ageInfo } from './levels.js';

const KEY = 'recess.v1';
const blank = () => ({ players: [], settings: { sound: true, voice: true, voiceName: '', slow: false } });
let data = blank();

// Before Spelling Bee and Math Dash, progress lived in p.hoops.
function migrate(p) {
  p.progress = p.progress || {};
  if (p.hoops) {
    const h = p.hoops;
    p.progress.hoops = { unlocked: h.unlocked, stars: h.stars || {}, best: h.bestWpm || 0, keys: h.keys || {}, missed: {}, rounds: h.rounds || 0, last: h.last || null };
    delete p.hoops;
  }
}

export function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (raw && Array.isArray(raw.players)) data = raw;
  } catch { /* first run or storage blocked */ }
  data.settings = { sound: true, voice: true, voiceName: '', slow: false, ...(data.settings || {}) };
  data.players.forEach(migrate);
  save();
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
  const p = { id: newId(), name, avatar, age, created: Date.now(), progress: {} };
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

// One game's progress, created on first look at that game's start level.
export function prog(p, game, start = 1) {
  migrate(p);
  if (!p.progress[game]) {
    p.progress[game] = { unlocked: start, stars: {}, best: 0, keys: {}, missed: {}, rounds: 0, last: null };
    save();
  }
  return p.progress[game];
}

export function totalStars(p, game) {
  migrate(p);
  const games = game ? [game] : Object.keys(p.progress);
  return games.reduce((sum, g) => sum + Object.values(p.progress[g]?.stars || {}).reduce((a, b) => a + b, 0), 0);
}

export function lastPlayed(p) {
  migrate(p);
  return Math.max(0, ...Object.values(p.progress).map((g) => g.last || 0)) || null;
}

// Returns { unlocked, best, firstStars }
export function recordRound(p, game, levelNo, maxLevels, r) {
  const g = prog(p, game);
  g.rounds += 1;
  g.last = Date.now();
  const prev = g.stars[levelNo] || 0;
  if (r.stars > prev) g.stars[levelNo] = r.stars;
  let best = false;
  if (r.best && r.best > (g.best || 0)) { g.best = r.best; best = true; }
  for (const [k, s] of Object.entries(r.keys || {})) {
    const t = g.keys[k] || (g.keys[k] = { hit: 0, miss: 0 });
    t.hit += s.hit; t.miss += s.miss;
  }
  g.missed = g.missed || {};
  for (const m of r.missed || []) g.missed[m] = (g.missed[m] || 0) + 1;
  let unlocked = false;
  if (r.stars >= 2 && levelNo === g.unlocked && levelNo < maxLevels) { g.unlocked += 1; unlocked = true; }
  save();
  return { unlocked, best, firstStars: r.stars > prev };
}

// Keys this player misses most (needs a few tries before it counts).
export function trickyKeys(p, n = 3) {
  const g = p.progress?.hoops;
  if (!g) return [];
  return Object.entries(g.keys)
    .filter(([, s]) => s.hit + s.miss >= 5 && s.miss > 0)
    .map(([k, s]) => [k, s.miss / (s.hit + s.miss)])
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([k]) => k);
}

// Words or facts this player has stumbled on most.
export function trickyItems(p, game, n = 4) {
  const g = p.progress?.[game];
  if (!g?.missed) return [];
  return Object.entries(g.missed).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k]) => k);
}
