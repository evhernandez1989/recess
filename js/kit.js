// Shared bits for Spelling Bee and Math Dash.
export const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const rand = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));

// n items from pool, no immediate repeats, reshuffled as it runs out.
export function pickRound(pool, n) {
  const out = [];
  let bag = [];
  while (out.length < n) {
    if (!bag.length) bag = shuffle([...pool]);
    let t = bag.pop();
    if (pool.length > 1 && t === out[out.length - 1] && bag.length) { bag.unshift(t); t = bag.pop(); }
    out.push(t);
  }
  return out;
}

export const ICON = {
  home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11.5 12 4l9 7.5M6 10v9h4.5v-5h3v5H18v-9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  speak: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h4l5-4.5v14l-5-4.5H4z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  eye: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="12" cy="12" r="3.2" fill="currentColor"/></svg>',
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H8m5-6-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

export const PRAISE = ['Great job!', 'You got it!', 'Awesome!', 'Super!', 'Way to go!', 'Nice!'];

export function hud({ levelNo, levelName, dots = 10, extra = '' }) {
  return `
    <header class="hud">
      <button class="icon-btn" data-act="exit" aria-label="Back to levels">${ICON.home}</button>
      <div class="hud-title"><b>${levelNo}</b><span>${levelName}</span></div>
      <ol class="dots" aria-label="Progress">${'<li></li>'.repeat(dots)}</ol>
      ${extra}
    </header>`;
}

export function introCard({ levelNo, name, tip, art }) {
  return `
    <div class="card intro pop-in">
      <div class="intro-art">${art}</div>
      <p class="kicker">Level ${levelNo}</p>
      <h2>${name}</h2>
      <p class="tip">${tip}</p>
      <button class="btn btn-green btn-big" data-act="go">Let's play!</button>
    </div>`;
}

const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
export function keyboardHtml() {
  return `<div class="kbd plain" role="group" aria-label="Keyboard">${ROWS.map((r) => `<div class="krow">${[...r].map((k) => `<button class="key" data-k="${k}" aria-label="${k}">${k}</button>`).join('')}</div>`).join('')}</div>`;
}

export function wiggle(el) {
  el?.animate(
    [{ transform: 'translateX(0)' }, { transform: 'translateX(-9px) rotate(-3deg)' }, { transform: 'translateX(9px) rotate(3deg)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(0)' }],
    { duration: 380, easing: 'ease-out' },
  );
}

export function bump(el, s = 1.2) {
  el?.animate([{ transform: 'scale(1)' }, { transform: `scale(${s})` }, { transform: 'scale(1)' }], { duration: 320, easing: 'ease-out' });
}

export function toast(el, text) {
  el.textContent = text;
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
}

export function confetti(host, x, y, n = 16) {
  const colors = ['#ffd23f', '#ff6fa4', '#2bc46a', '#3d7bff', '#9b6bff', '#fff'];
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i');
    p.className = 'conf';
    p.style.left = `${x}px`;
    p.style.top = `${y}px`;
    p.style.background = colors[i % colors.length];
    host.appendChild(p);
    const ang = Math.random() * Math.PI * 2;
    const dist = 60 + Math.random() * 100;
    p.animate(
      [{ transform: 'translate(0,0) rotate(0)', opacity: 1 },
       { transform: `translate(${Math.cos(ang) * dist}px, ${Math.sin(ang) * dist + 60}px) rotate(${Math.random() * 540}deg)`, opacity: 0 }],
      { duration: 900 + Math.random() * 300, easing: 'cubic-bezier(.2,.7,.4,1)' },
    ).finished.then(() => p.remove()).catch(() => p.remove());
  }
}

// Timers that all stop when the game is left.
export function timers() {
  const set = new Set();
  return {
    later(fn, ms) { const id = setTimeout(() => { set.delete(id); fn(); }, ms); set.add(id); return id; },
    clear(id) { clearTimeout(id); set.delete(id); },
    stopAll() { set.forEach(clearTimeout); set.clear(); },
  };
}
