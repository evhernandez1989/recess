// Royal Ball: rhythm games with your own princess from Dress-up.
// Keep the beat, echo the princess's claps, and freeze when the music stops.
import { sfx, say, unlockAudio, note, clap, midiHz, hush, audioNow, audioLatency, audioRunning } from './sound.js';
import { hud, introCard, pick, rand, toast, confetti, timers } from './kit.js';
import { princessFor } from './castle.js';
import { parseSong } from './piano.js';

export const BALL_LEVELS = [
  { name: 'Keep the beat', art: '👑', mode: 'beat', bpm: 72, tip: 'Music has a steady beat, like a heartbeat. Tap the crown on every beat!' },
  { name: 'Echo claps', art: '👏', mode: 'echo', pats: [[0, 1], [0, 1, 2], [0, 1, 2, 3]], tip: 'The princess claps. Then you clap the same, right after her!' },
  { name: 'Freeze dance', art: '🧊', mode: 'freeze', win: 1800, tip: 'Dance while the music plays. When it stops, tap FREEZE!' },
  { name: 'Faster beat', art: '💃', mode: 'beat', bpm: 100, tip: 'The band plays faster now. Keep tapping on the beat!' },
  { name: 'Echo rhythms', art: '🥁', mode: 'echo', pats: [[0, 1, 1.5, 2], [0, 0.5, 1, 2], [0, 1, 2, 2.5, 3], [0, 0.5, 1, 1.5, 2]], tip: 'Some claps are quick, some wait longer. Copy the rhythm exactly!' },
  { name: 'Quick freeze', art: '⚡', mode: 'freeze', win: 1100, tip: 'Freeze dance, but faster. Be ready!' },
  { name: 'Royal song', art: '🎹', song: 'london', tip: 'Play London Bridge for the ball. Tap the glowing keys!' },
  { name: 'Beat with the band', art: '🎻', mode: 'beat', bpm: 90, tune: 'london', tip: 'Now the band plays a song. Find the beat and tap along!' },
];
export const BALL_START = { '3-5': 1, '6-8': 1 };

export function playBall(root, { player, level, levelNo, track, onExit, onDone }) {
  const ROUNDS = level.mode === 'beat' ? 2 : 5;
  const big = level.mode === 'freeze' ? '✋ Freeze!' : '👑 Tap!';
  root.innerHTML = `
  <section class="play royalball">
    ${hud({ levelNo, levelName: level.name, dots: ROUNDS })}
    <div class="ballroom">
      <div class="dancer">${princessFor(player)}</div>
      <p class="ask" aria-live="polite"></p>
      <div class="hearts" aria-hidden="true"></div>
      <div class="toast" aria-live="assertive"></div>
    </div>
    <button class="tapbtn" data-act="tap" aria-label="${big}">${big}</button>
    <div class="overlay"></div>
  </section>`;
  const $ = (s) => root.querySelector(s);
  const ask = $('.ask'), hearts = $('.hearts'), dancer = $('.dancer'), toastEl = $('.toast'), overlay = $('.overlay'), room = $('.ballroom');
  const dots = [...root.querySelectorAll('.dots li')];
  const T = timers();
  let dead = false, round = 0, mistakes = 0, good = 0, firstTry = 0;
  let onTap = null;

  overlay.innerHTML = introCard({ levelNo, name: level.name, tip: level.tip, art: `<span class="big-emoji">${level.art}</span>` });
  if (track === 'tap') T.later(() => say(level.tip), 300);
  root.addEventListener('pointerdown', onPointer);

  function cleanup() { dead = true; T.stopAll(); hush(); if ('speechSynthesis' in window) speechSynthesis.cancel(); }
  function onPointer(e) {
    const btn = e.target.closest('button');
    if (!btn) return;
    unlockAudio();
    e.preventDefault();
    const act = btn.dataset.act;
    if (act === 'exit') { cleanup(); onExit(); return; }
    if (act === 'go') { sfx.tap(); overlay.hidden = true; T.later(nextRound, 300); return; }
    if (act === 'tap') { btn.classList.remove('hit'); void btn.offsetWidth; btn.classList.add('hit'); onTap?.(performance.now()); }
  }
  const pose = (c) => { dancer.className = `dancer ${c}`; };
  const speak = (t) => { ask.textContent = t; say(t); };
  // Beats run on the audio clock, so taps are judged against what you hear.
  // If audio is blocked or missing, fall back to the page clock (silent beats).
  let clock = () => audioNow();
  const perfAt = (t) => performance.now() + (t - clock() + (audioRunning() ? audioLatency() : 0)) * 1000;

  function nextRound() {
    if (dead) return;
    if (round >= ROUNDS) { finish(); return; }
    dots.forEach((d, n) => d.classList.toggle('now', n === round));
    ({ beat: beatRound, echo: echoRound, freeze: freezeRound })[level.mode]();
  }
  function endRound(ok, retry = false) {
    if (ok) { dots[round]?.classList.add('made'); }
    if (!retry) round += 1;
    T.later(nextRound, 1600);
  }

  // ----- keep the beat: 4 count-in claps, then 8 beats to tap -----
  function beatRound() {
    clock = audioRunning() ? () => audioNow() : () => performance.now() / 1000;
    const spb = 60 / level.bpm;
    const N = 8;
    hearts.innerHTML = Array.from({ length: N }, () => '<i>♥</i>').join('');
    const hs = [...hearts.children];
    speak(round === 0 ? 'Listen to the count. Then tap on every beat!' : 'Again! Tap on every beat.');
    T.later(() => {
      const a0 = clock() + 0.3;
      const tune = level.tune ? parseSong(level.tune) : null;
      for (let k = 0; k < 4; k++) clap({ when: a0 - clock() + k * spb, vol: 0.3 });
      ['1', '2', '3', '4'].forEach((c, k) => T.later(() => { ask.textContent = `${c}…`; }, (a0 - clock() + k * spb) * 1000));
      const start = a0 + 4 * spb;
      const times = [];
      for (let k = 0; k < N; k++) {
        const at = start + k * spb - clock();
        note(midiHz(k % 4 === 0 ? 48 : 55), { when: at, dur: spb * 0.8, vol: 0.2 });
        times.push(perfAt(start + k * spb));
        T.later(() => { hs[k]?.classList.add('pulse'); pose(k % 2 ? 'sway-l' : 'sway-r'); }, at * 1000);
      }
      if (tune) {
        let t = 0;
        for (const x of tune) { if (t >= N) break; note(midiHz(x.m), { when: start - clock() + t * spb, dur: x.beats * spb * 0.9, vol: 0.16 }); t += x.beats; }
      }
      T.later(() => { ask.textContent = 'Tap!'; }, (start - clock()) * 1000 - 100);
      const hit = new Array(N).fill(false);
      onTap = (t) => {
        let best = -1, bd = 1e9;
        times.forEach((bt, k) => { const d = Math.abs(t - bt); if (!hit[k] && d < bd) { bd = d; best = k; } });
        if (best >= 0 && bd < 240) { hit[best] = true; hs[best].classList.add('got'); }
      };
      T.later(() => {
        onTap = null;
        const n = hit.filter(Boolean).length;
        good += n; firstTry += n;
        mistakes += N - n;
        pose(n >= 6 ? 'twirl' : '');
        const msg = n >= 7 ? 'Perfect rhythm!' : n >= 5 ? 'Great dancing!' : 'Good try! Listen for the beat.';
        toast(toastEl, `${n}/8`);
        speak(msg);
        if (n >= 6) confetti(room, room.clientWidth / 2, room.clientHeight / 3, 20);
        endRound(n >= 5);
      }, (start - clock() + N * spb) * 1000 + 500);
    }, 1600);
  }

  // ----- echo: the princess claps a pattern, you clap it back -----
  let tries = 0, curPat = null;
  function echoRound() {
    const spb = 0.5;
    const pat = tries && curPat ? curPat : round < level.pats.length ? level.pats[round] : pick(level.pats);
    curPat = pat;
    hearts.innerHTML = pat.map(() => '<i>♥</i>').join('');
    const hs = [...hearts.children];
    speak(tries ? 'Listen again…' : 'Listen to the princess…');
    T.later(() => {
      pat.forEach((b, k) => {
        clap({ when: b * spb, vol: 0.32 });
        T.later(() => { hs[k].classList.add('pulse'); pose('clap'); T.later(() => pose(''), 150); }, b * spb * 1000);
      });
      T.later(() => {
        hs.forEach((h) => h.classList.remove('pulse'));
        speak('Your turn!');
        const taps = [];
        let quiet = 0;
        const judge = () => {
          onTap = null;
          const ok = taps.length === pat.length && taps.slice(1).every((t, k) => {
            const want = (pat[k + 1] - pat[k]) * spb * 1000, got = t - taps[k];
            return Math.abs(got - want) < Math.max(170, want * 0.38);
          });
          if (ok) {
            if (tries === 0) firstTry += 1;
            good += 1; tries = 0;
            hs.forEach((h) => h.classList.add('got'));
            pose('twirl'); toast(toastEl, 'Yes!'); speak(pick(['You got it!', 'Just like the princess!', 'Perfect echo!']));
            endRound(true);
          } else {
            mistakes += 1; tries += 1;
            speak(taps.length !== pat.length ? `Count the claps: ${pat.length}.` : 'Close! Listen to the rhythm again.');
            if (tries >= 2) { tries = 0; endRound(false); } else endRound(false, true);
          }
        };
        onTap = (t) => {
          clap({ vol: 0.25 });
          taps.push(t);
          hs[taps.length - 1]?.classList.add('got');
          T.clear(quiet);
          if (taps.length >= pat.length) quiet = T.later(judge, 500);
          else quiet = T.later(judge, 2200);
        };
        quiet = T.later(judge, 4000);
      }, pat[pat.length - 1] * spb * 1000 + 600);
    }, 1400);
  }

  // ----- freeze dance -----
  function freezeRound() {
    hearts.innerHTML = '';
    const tune = parseSong(pick(['twinkle', 'london', 'jingle', 'mary']));
    const beat = level.win < 1500 ? 0.3 : 0.38;
    const len = level.win < 1500 ? rand(20, 50) / 10 : rand(30, 70) / 10;
    speak('Dance!');
    pose('dance');
    T.later(() => {
      let t = 0;
      for (const x of tune) { if (t >= len) break; note(midiHz(x.m), { when: t, dur: x.beats * beat * 0.9, vol: 0.2 }); if (x.beats >= 1) note(midiHz(48), { when: t, dur: beat, vol: 0.1 }); t += x.beats * beat; }
      const stopAt = performance.now() + t * 1000;
      let stopped = false;
      onTap = (now) => {
        if (!stopped) { mistakes += 1; toast(toastEl, '🎶'); say('Keep dancing! Wait for the music to stop.'); return; }
        onTap = null;
        const ok = now - stopAt < level.win;
        if (ok) { good += 1; firstTry += 1; pose('frozen'); toast(toastEl, '🧊'); say(pick(['Frozen! Great listening!', 'Freeze! You were so quick!'])); }
        else { mistakes += 1; say('A little faster next time!'); }
        endRound(ok);
      };
      T.later(() => {
        stopped = true; pose('frozen'); ask.textContent = 'FREEZE!';
        T.later(() => { if (onTap) { onTap = null; mistakes += 1; say('The music stopped! Tap freeze next time.'); endRound(false); } }, level.win + 300);
      }, t * 1000);
    }, 900);
  }

  function finish() {
    cleanup();
    const total = level.mode === 'beat' ? 16 : ROUNDS;
    const ratio = good / total;
    const stars = ratio >= 0.8 ? 3 : ratio >= 0.55 ? 2 : 1;
    onDone({ stars, made: level.mode === 'beat' ? good : firstTry, total, missed: [], extra: [{ v: good, label: level.mode === 'beat' ? 'beats on time' : 'right' }] });
  }
  return cleanup;
}
