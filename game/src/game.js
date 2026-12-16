// Twin Isles engine: state, input, HUD, effects. The two pictures are painted
// once per level into offscreen canvases; each frame only blits them and draws
// markers/particles on top, so a click never re-renders the scene.
import { PW, PH } from './paint.js';
import { LEVELS } from './levels.js';
import { sfx } from './audio.js';

const W = 1280, H = 720;
const PANEL_Y = 86, LEFT_X = 42, RIGHT_X = W - 42 - PW;
const $ = id => document.getElementById(id);
const cv = $('cv'), g = cv.getContext('2d');

const params = new URLSearchParams(location.search);
const shotMode = params.has('shot') ? Math.min(4, Math.max(1, +params.get('shot') || 1)) : 0;

const S = {
  screen: 'title', level: 0, found: new Set(), score: 0, combo: 0, bestCombo: 0,
  timeLeft: 0, hints: 3, wrong: 0, aim: { x: PW / 2, y: PH / 2 }, aimOn: false,
  particles: [], marks: [], banner: '', bannerT: 0, hintPulse: null,
  shake: 0, loupe: null, startedAt: 0, frozen: false,
};
let panelL = null, panelR = null;
let progress = loadProgress();

function loadProgress() {
  try { return JSON.parse(localStorage.getItem('twin-isles') || '{}'); }
  catch { return {}; }
}
function saveProgress() {
  try { localStorage.setItem('twin-isles', JSON.stringify(progress)); } catch { /* private mode */ }
}

/* ---------- level setup ---------- */
function paintPanel(level, on) {
  const c = document.createElement('canvas');
  c.width = PW * 2; c.height = PH * 2;
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);
  level.paint(ctx, on);
  return c;
}

function startLevel(idx, opts = {}) {
  S.level = idx;
  const lv = LEVELS[idx];
  S.found = new Set(opts.prefound || []);
  S.score = opts.score || 0;
  S.combo = opts.combo || 0;
  S.bestCombo = S.combo;
  S.wrong = 0;
  S.hints = opts.hints ?? 3;
  S.timeLeft = opts.timeLeft ?? lv.time;
  S.particles = []; S.marks = []; S.hintPulse = null; S.shake = 0;
  S.aim = { x: PW / 2, y: PH / 2 };
  S.frozen = !!opts.frozen;
  panelL = paintPanel(lv, new Set());
  panelR = paintPanel(lv, new Set(lv.diffs.map((_, i) => i)));
  $('hud-title').textContent = `${idx + 1}. ${lv.name}`;
  show('play');
  banner(opts.banner || `Find ${lv.diffs.length} differences!`);
  syncHud();
}

function show(screen) {
  S.screen = screen;
  $('hud').classList.toggle('hidden', screen !== 'play' && screen !== 'pause');
  for (const name of ['title', 'map', 'win', 'lose', 'pause'])
    $(`screen-${name}`).classList.toggle('hidden', screen !== name);
  if (screen === 'map') buildMap();
  const focus = { title: 'btn-play', map: 'btn-map-back', win: 'btn-next',
    lose: 'btn-retry', pause: 'btn-resume' }[screen];
  if (focus) setTimeout(() => $(focus).focus(), 30);
}

function banner(text) { S.banner = text; S.bannerT = 2.6; }

function syncHud() {
  const t = Math.max(0, Math.ceil(S.timeLeft));
  $('hud-timer').textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
  $('hud-timer').classList.toggle('low', t <= 30);
  $('hud-score').textContent = S.score;
  $('hint-n').textContent = S.hints;
  $('btn-hint').disabled = S.hints <= 0;
  const combo = $('hud-combo');
  combo.classList.toggle('hidden', S.combo < 2);
  combo.textContent = `COMBO x${Math.min(S.combo, 5)}`;
}

/* ---------- gameplay ---------- */
function markAt(x, y) {
  if (S.screen !== 'play' || S.frozen) return 'ignored';
  const lv = LEVELS[S.level];
  let best = -1, bestD = 1e9;
  lv.diffs.forEach((d, i) => {
    if (S.found.has(i)) return;
    const dist = Math.hypot(x - d.x, y - d.y);
    if (dist < d.r + 14 && dist < bestD) { best = i; bestD = dist; }
  });
  if (best >= 0) {
    S.found.add(best);
    S.combo += 1;
    S.bestCombo = Math.max(S.bestCombo, S.combo);
    const pts = 100 * Math.min(S.combo, 5);
    S.score += pts;
    const d = lv.diffs[best];
    burst(d.x, d.y);
    S.marks.push({ x: d.x, y: d.y, r: d.r, t: 0 });
    banner(`Found: ${d.label}!  +${pts}`);
    sfx.found(S.combo);
    syncHud();
    if (S.found.size === lv.diffs.length) winLevel();
    return 'found';
  }
  S.combo = 0;
  S.wrong += 1;
  S.timeLeft = Math.max(0, S.timeLeft - 5);
  S.shake = Math.min(1, S.shake + 0.45);
  S.marks.push({ x, y, r: 20, t: 0, wrong: true });
  banner('Not a difference — minus 5 seconds');
  sfx.wrong();
  syncHud();
  if (S.timeLeft <= 0) loseLevel();
  return 'wrong';
}

function burst(x, y) {
  const cols = ['#ffd75e', '#2ec4b6', '#f28cc8', '#ffffff'];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + Math.random() * 0.3;
    const sp = 60 + Math.random() * 150;
    S.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
      t: 0, life: 0.7 + Math.random() * 0.4, col: cols[i % 4], r: 2.5 + Math.random() * 3 });
  }
}

function useHint() {
  if (S.screen !== 'play' || S.hints <= 0 || S.frozen) return;
  const lv = LEVELS[S.level];
  const left = lv.diffs.map((d, i) => i).filter(i => !S.found.has(i));
  if (!left.length) return;
  const d = lv.diffs[left[Math.floor(Math.random() * left.length)]];
  S.hints -= 1;
  S.score = Math.max(0, S.score - 50);
  S.hintPulse = { x: d.x, y: d.y, t: 0 };
  banner('Hint: look inside the pulsing ring…');
  sfx.hint();
  syncHud();
}

function starsFor() {
  const lv = LEVELS[S.level];
  const frac = S.timeLeft / lv.time;
  if (frac > 0.45 && S.wrong <= 2) return 3;
  if (frac > 0.2) return 2;
  return 1;
}

function winLevel() {
  const lv = LEVELS[S.level];
  const bonus = Math.ceil(S.timeLeft) * 5;
  S.score += bonus;
  const stars = starsFor();
  const prev = progress[S.level] || { stars: 0, score: 0 };
  progress[S.level] = { stars: Math.max(prev.stars, stars),
    score: Math.max(prev.score, S.score) };
  saveProgress();
  $('win-title').textContent = `${lv.name} Complete!`;
  $('win-stars').innerHTML = [1, 2, 3]
    .map(i => `<span class="${i <= stars ? '' : 'off'}">&#9733;</span>`).join('');
  $('win-stats').textContent =
    `All ${lv.diffs.length} differences found · time bonus +${bonus} · ` +
    `score ${S.score} · best combo x${Math.min(S.bestCombo, 5)} · wrong clicks ${S.wrong}`;
  $('btn-next').textContent = S.level < LEVELS.length - 1 ? 'Next Isle' : 'Level Map';
  sfx.win();
  show('win');
}

function loseLevel() {
  const lv = LEVELS[S.level];
  $('lose-stats').textContent =
    `You found ${S.found.size} of ${lv.diffs.length} differences on ${lv.name}. ` +
    `Score ${S.score}. The remaining ones are still hiding…`;
  sfx.lose();
  show('lose');
}

function buildMap() {
  const grid = $('map-grid');
  grid.innerHTML = '';
  let totalStars = 0, totalScore = 0;
  LEVELS.forEach((lv, i) => {
    const p = progress[i] || { stars: 0, score: 0 };
    totalStars += p.stars; totalScore += p.score;
    const b = document.createElement('button');
    b.className = 'map-cell';
    b.style.background = lv.card;
    b.innerHTML = `<div class="n">ISLE ${i + 1}</div><div class="t">${lv.name}</div>` +
      `<div class="d">${lv.sub}<br>${lv.diffs.length} differences · ${Math.floor(lv.time / 60)}:${String(lv.time % 60).padStart(2, '0')}</div>` +
      `<div class="s">${[1, 2, 3].map(k => `<span class="${k <= p.stars ? '' : 'off'}">&#9733;</span>`).join('')}</div>`;
    b.onclick = () => { sfx.click(); startLevel(i); };
    grid.appendChild(b);
  });
  $('map-total').textContent = `Total: ${totalStars} / ${LEVELS.length * 3} stars · best score ${totalScore}`;
}

/* ---------- rendering ---------- */
const THEMES = [
  ['#2b5a7d', '#173a56'], ['#2c5a3a', '#173a26'],
  ['#3a2a5e', '#211741'], ['#2a3f66', '#16233f'],
];

function drawPanel(img, x, label) {
  g.save();
  g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 18; g.shadowOffsetY = 6;
  g.fillStyle = '#fff7e6';
  g.beginPath(); g.roundRect(x - 7, PANEL_Y - 7, PW + 14, PH + 14, 16); g.fill();
  g.restore();
  g.save();
  g.beginPath(); g.roundRect(x, PANEL_Y, PW, PH, 10); g.clip();
  g.drawImage(img, x, PANEL_Y, PW, PH);
  g.restore();
  g.font = '800 17px "Trebuchet MS", sans-serif';
  g.textAlign = 'center';
  g.fillStyle = 'rgba(255,247,230,.92)';
  g.fillText(label, x + PW / 2, PANEL_Y + PH + 34);
}

function drawMarker(x, y, r, t, wrong) {
  const pop = wrong ? 1 : 1 + 0.35 * Math.exp(-t * 6) * Math.cos(t * 14);
  const alpha = wrong ? Math.max(0, 1 - t / 0.9) : 1;
  g.save();
  g.globalAlpha = alpha;
  g.lineWidth = 5;
  g.strokeStyle = wrong ? '#ff5a4e' : '#ffd75e';
  g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 6;
  if (wrong) {
    const s = 13;
    g.beginPath();
    g.moveTo(x - s, y - s); g.lineTo(x + s, y + s);
    g.moveTo(x + s, y - s); g.lineTo(x - s, y + s);
    g.stroke();
  } else {
    g.beginPath(); g.arc(x, y, r * pop, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 2.4;
    g.strokeStyle = 'rgba(255,255,255,.9)';
    g.beginPath(); g.arc(x, y, r * pop + 5, 0, Math.PI * 2); g.stroke();
  }
  g.restore();
}

function render(t) {
  const [top, bot] = THEMES[S.level];
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, top); bg.addColorStop(1, bot);
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  // faint backdrop dots
  g.fillStyle = 'rgba(255,255,255,.05)';
  for (let x = 30; x < W; x += 64) for (let y = 24; y < H; y += 64) {
    g.beginPath(); g.arc(x + ((y / 64) % 2) * 32, y, 3, 0, Math.PI * 2); g.fill();
  }
  if (!panelL) { // title backdrop: paint the market isle behind the card
    panelL = paintPanel(LEVELS[2], new Set());
    panelR = paintPanel(LEVELS[2], new Set(LEVELS[2].diffs.map((_, i) => i)));
  }
  const shX = S.shake > 0 ? Math.sin(t * 70) * 7 * S.shake * S.shake : 0;
  g.save();
  g.translate(shX, 0);
  drawPanel(panelL, LEFT_X, 'ORIGINAL');
  drawPanel(panelR, RIGHT_X, 'TWIN');
  // ambient life, identical phase in both panels so it never reads as a difference
  for (const px of [LEFT_X, RIGHT_X]) {
    g.save();
    g.beginPath(); g.roundRect(px, PANEL_Y, PW, PH, 10); g.clip();
    g.translate(px, PANEL_Y);
    LEVELS[S.level].ambient(g, t);
    g.restore();
  }
  // centre medallion
  g.save();
  g.fillStyle = '#ffd75e';
  g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 10;
  g.beginPath(); g.arc(W / 2, PANEL_Y + PH / 2, 30, 0, Math.PI * 2); g.fill();
  g.restore();
  g.fillStyle = '#5a3a08';
  g.font = '900 24px "Trebuchet MS", sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('VS', W / 2, PANEL_Y + PH / 2 + 1);
  g.textBaseline = 'alphabetic';

  // found markers on both panels
  const lv = LEVELS[S.level];
  for (const i of S.found) {
    const d = lv.diffs[i];
    const m = S.marks.find(mk => !mk.wrong && mk.x === d.x && mk.y === d.y);
    drawMarker(LEFT_X + d.x, PANEL_Y + d.y, Math.max(24, d.r * 0.82), m ? m.t : 9, false);
    drawMarker(RIGHT_X + d.x, PANEL_Y + d.y, Math.max(24, d.r * 0.82), m ? m.t : 9, false);
  }
  for (const m of S.marks.filter(mk => mk.wrong)) {
    drawMarker(LEFT_X + m.x, PANEL_Y + m.y, m.r, m.t, true);
    drawMarker(RIGHT_X + m.x, PANEL_Y + m.y, m.r, m.t, true);
  }
  // hint pulse: a wide ring around the neighbourhood, never the exact spot
  if (S.hintPulse) {
    const hp = S.hintPulse;
    const rr = 74 + Math.sin(hp.t * 6) * 10;
    for (const px of [LEFT_X, RIGHT_X]) {
      g.save();
      g.globalAlpha = Math.max(0, 1 - hp.t / 2.4);
      g.lineWidth = 5; g.strokeStyle = '#7ee8fa';
      g.setLineDash([12, 9]);
      g.beginPath(); g.arc(px + hp.x, PANEL_Y + hp.y, rr, 0, Math.PI * 2); g.stroke();
      g.restore();
    }
  }
  // particles (mirrored)
  for (const p of S.particles) {
    g.globalAlpha = Math.max(0, 1 - p.t / p.life);
    g.fillStyle = p.col;
    for (const px of [LEFT_X, RIGHT_X]) {
      g.beginPath(); g.arc(px + p.x, PANEL_Y + p.y, p.r, 0, Math.PI * 2); g.fill();
    }
  }
  g.globalAlpha = 1;
  // keyboard aim crosshair, mirrored
  if (S.aimOn && S.screen === 'play') {
    for (const px of [LEFT_X, RIGHT_X]) {
      const x = px + S.aim.x, y = PANEL_Y + S.aim.y;
      g.strokeStyle = '#ffffff'; g.lineWidth = 2.6;
      g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 4;
      g.beginPath(); g.arc(x, y, 17, 0, Math.PI * 2); g.stroke();
      g.beginPath();
      g.moveTo(x - 26, y); g.lineTo(x - 8, y);
      g.moveTo(x + 8, y); g.lineTo(x + 26, y);
      g.moveTo(x, y - 26); g.lineTo(x, y - 8);
      g.moveTo(x, y + 8); g.lineTo(x, y + 26);
      g.stroke();
      g.shadowBlur = 0;
    }
  }
  // magnifier loupe
  if (S.loupe && S.screen === 'play') drawLoupe();
  g.restore();

  drawBottomBar(lv);
  if (S.bannerT > 0 && (S.screen === 'play' || shotMode)) drawBanner();
}

function drawLoupe() {
  const { x, y, side } = S.loupe;
  const img = side === 0 ? panelL : panelR;
  const px = side === 0 ? LEFT_X : RIGHT_X;
  const R = 96, zoom = 2.1;
  g.save();
  g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 16;
  g.fillStyle = '#fff7e6';
  g.beginPath(); g.arc(px + x, PANEL_Y + y, R + 6, 0, Math.PI * 2); g.fill();
  g.shadowBlur = 0;
  g.beginPath(); g.arc(px + x, PANEL_Y + y, R, 0, Math.PI * 2); g.clip();
  const srcR = (R / zoom) * 2; // offscreen panels are 2x
  g.drawImage(img, x * 2 - srcR, y * 2 - srcR, srcR * 2, srcR * 2,
    px + x - R, PANEL_Y + y - R, R * 2, R * 2);
  g.restore();
}

function drawBottomBar(lv) {
  const remaining = lv.diffs.length - S.found.size;
  const y = PANEL_Y + PH + 52;
  g.textAlign = 'center';
  g.font = '900 54px "Trebuchet MS", sans-serif';
  g.fillStyle = '#ffd75e';
  g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 6; g.shadowOffsetY = 3;
  g.fillText(remaining === 0 ? 'All found!' :
    `${remaining} difference${remaining === 1 ? '' : 's'} left`, W / 2, y + 44);
  g.shadowBlur = 0; g.shadowOffsetY = 0;
  // pips: one per difference
  const n = lv.diffs.length, gap = 34, x0 = W / 2 - ((n - 1) * gap) / 2;
  for (let i = 0; i < n; i++) {
    const x = x0 + i * gap;
    g.beginPath(); g.arc(x, y + 78, 11, 0, Math.PI * 2);
    if (i < S.found.size) { g.fillStyle = '#2ec4b6'; g.fill(); }
    else { g.strokeStyle = 'rgba(255,247,230,.65)'; g.lineWidth = 2.6; g.stroke(); }
    if (i < S.found.size) {
      g.strokeStyle = '#0c3a36'; g.lineWidth = 3; g.lineCap = 'round';
      g.beginPath();
      g.moveTo(x - 5, y + 78); g.lineTo(x - 1.5, y + 82); g.lineTo(x + 6, y + 73);
      g.stroke();
    }
  }
  g.font = '700 19px "Trebuchet MS", sans-serif';
  g.fillStyle = 'rgba(255,247,230,.85)';
  g.fillText('Click a difference in either picture · Arrows + Enter · H hint · hold Z magnify · P pause',
    W / 2, y + 106);
}

function drawBanner() {
  g.font = '800 27px "Trebuchet MS", sans-serif';
  const w = g.measureText(S.banner).width + 52;
  const x = (W - w) / 2, y = 60;
  g.save();
  g.globalAlpha = Math.min(1, S.bannerT / 0.4);
  g.fillStyle = 'rgba(12,20,40,.82)';
  g.beginPath(); g.roundRect(x, y, w, 46, 23); g.fill();
  g.strokeStyle = 'rgba(255,215,94,.8)'; g.lineWidth = 2.4; g.stroke();
  g.fillStyle = '#fff7e6';
  g.textAlign = 'center';
  g.fillText(S.banner, W / 2, y + 32);
  g.restore();
}

/* ---------- main loop ---------- */
let lastTs = 0, clock = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
  lastTs = ts;
  step(dt);
  render(shotMode ? 2.4 : clock);
}

function step(dt) {
  clock += dt;
  if (S.screen === 'play' && !S.frozen) {
    S.timeLeft -= dt;
    if (S.timeLeft <= 0) { S.timeLeft = 0; syncHud(); loseLevel(); }
    else if (Math.ceil(S.timeLeft) !== Math.ceil(S.timeLeft + dt)) syncHud();
  }
  if (S.bannerT > 0 && !shotMode) S.bannerT -= dt;
  S.shake = Math.max(0, S.shake - dt * 2.6);
  for (const m of S.marks) m.t += dt;
  S.marks = S.marks.filter(m => !m.wrong || m.t < 0.95);
  for (const p of S.particles) {
    p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 320 * dt;
  }
  S.particles = S.particles.filter(p => p.t < p.life);
  if (S.hintPulse) {
    S.hintPulse.t += dt;
    if (S.hintPulse.t > 2.4) S.hintPulse = null;
  }
}

/* ---------- input ---------- */
function toStage(ev) {
  const r = cv.getBoundingClientRect();
  return {
    x: (ev.clientX - r.left) * (W / r.width),
    y: (ev.clientY - r.top) * (H / r.height),
  };
}
function panelHit(p) {
  if (p.y < PANEL_Y || p.y > PANEL_Y + PH) return null;
  if (p.x >= LEFT_X && p.x <= LEFT_X + PW) return { x: p.x - LEFT_X, y: p.y - PANEL_Y, side: 0 };
  if (p.x >= RIGHT_X && p.x <= RIGHT_X + PW) return { x: p.x - RIGHT_X, y: p.y - PANEL_Y, side: 1 };
  return null;
}

cv.addEventListener('pointerdown', ev => {
  const hit = panelHit(toStage(ev));
  if (!hit || S.screen !== 'play') return;
  S.aim = { x: hit.x, y: hit.y };
  markAt(hit.x, hit.y);
});
cv.addEventListener('pointermove', ev => {
  const hit = panelHit(toStage(ev));
  if (hit) {
    S.aim = { x: hit.x, y: hit.y };
    if (S.loupe) S.loupe = hit;
  }
});
cv.addEventListener('wheel', ev => {
  ev.preventDefault();
  const hit = panelHit(toStage(ev));
  S.loupe = S.loupe ? null : hit;
}, { passive: false });

const zoomBtn = $('btn-zoom');
zoomBtn.addEventListener('pointerdown', () => {
  S.loupe = { x: S.aim.x, y: S.aim.y, side: 1 };
});
for (const ev of ['pointerup', 'pointerleave'])
  zoomBtn.addEventListener(ev, () => { S.loupe = null; });

document.addEventListener('keydown', ev => {
  const k = ev.key.toLowerCase();
  if (S.screen === 'play') {
    const stepPx = ev.shiftKey ? 26 : 11;
    if (k.startsWith('arrow')) {
      ev.preventDefault();
      S.aimOn = true;
      if (k === 'arrowleft') S.aim.x -= stepPx;
      if (k === 'arrowright') S.aim.x += stepPx;
      if (k === 'arrowup') S.aim.y -= stepPx;
      if (k === 'arrowdown') S.aim.y += stepPx;
      S.aim.x = Math.max(0, Math.min(PW, S.aim.x));
      S.aim.y = Math.max(0, Math.min(PH, S.aim.y));
      if (S.loupe) S.loupe = { x: S.aim.x, y: S.aim.y, side: 1 };
    } else if (k === 'enter' || k === ' ') {
      ev.preventDefault();
      S.aimOn = true;
      markAt(S.aim.x, S.aim.y);
    } else if (k === 'h') useHint();
    else if (k === 'p') show('pause');
    else if (k === 'z') S.loupe = { x: S.aim.x, y: S.aim.y, side: 1 };
    else if (k === 'escape') show('map');
    else if (k === 'f') toggleFullscreen();
  } else if (S.screen === 'pause' && (k === 'p' || k === 'escape')) show('play');
  else if (k === 'escape' && S.screen !== 'title') show('title');
});
document.addEventListener('keyup', ev => {
  if (ev.key.toLowerCase() === 'z') S.loupe = null;
});

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.();
}

/* ---------- buttons ---------- */
$('btn-play').onclick = () => { sfx.click(); startLevel(firstUnfinished()); };
$('btn-map').onclick = () => { sfx.click(); show('map'); };
$('btn-map-back').onclick = () => { sfx.click(); show('title'); };
$('btn-menu').onclick = () => show('map');
$('btn-hint').onclick = useHint;
$('btn-pause').onclick = () => show('pause');
$('btn-resume').onclick = () => show('play');
$('btn-restart').onclick = () => startLevel(S.level);
$('btn-quit').onclick = () => show('map');
$('btn-retry').onclick = () => startLevel(S.level);
$('btn-lose-map').onclick = () => show('map');
$('btn-replay').onclick = () => startLevel(S.level);
$('btn-win-map').onclick = () => show('map');
$('btn-next').onclick = () => {
  if (S.level < LEVELS.length - 1) startLevel(S.level + 1);
  else show('map');
};
function firstUnfinished() {
  const i = LEVELS.findIndex((_, k) => !(progress[k] && progress[k].stars > 0));
  return i === -1 ? 0 : i;
}

/* ---------- responsive stage + portrait nudge ---------- */
let rotateDismissed = false;
$('btn-anyway').onclick = () => {
  rotateDismissed = true;
  $('rotate').classList.add('hidden');
};
function fit() {
  const vw = innerWidth, vh = innerHeight;
  const scale = Math.min(vw / W, vh / H);
  const stage = $('stage');
  stage.style.width = `${W}px`;
  stage.style.height = `${H}px`;
  stage.style.transform = `scale(${scale})`;
  const portrait = vh > vw * 1.08;
  $('rotate').classList.toggle('hidden', !(portrait && !rotateDismissed && !shotMode));
}
new ResizeObserver(fit).observe(document.body);
addEventListener('resize', fit);
fit();

/* ---------- test hooks (develop-web-game) ---------- */
window.render_game_to_text = () => JSON.stringify({
  screen: S.screen, level: S.level + 1, levelName: LEVELS[S.level].name,
  found: S.found.size, total: LEVELS[S.level].diffs.length,
  remaining: LEVELS[S.level].diffs.length - S.found.size,
  score: S.score, combo: S.combo, hints: S.hints, wrong: S.wrong,
  timeLeft: Math.round(S.timeLeft), aim: S.aim,
  note: 'panel coords: origin top-left of either picture, x right, y down, 560x470',
});
window.advanceTime = ms => {
  const steps = Math.max(1, Math.round(ms / (1000 / 60)));
  for (let i = 0; i < steps; i++) step(1 / 60);
  render(clock);
};
window.__twin = { S, LEVELS, startLevel, markAt, useHint, show };

/* ---------- boot ---------- */
if (shotMode) {
  const idx = shotMode - 1;
  const lv = LEVELS[idx];
  startLevel(idx, {
    prefound: [0, 1, 2], score: 650, combo: 3, hints: 2,
    timeLeft: Math.round(lv.time * 0.68), frozen: true,
    banner: `Found: ${lv.diffs[2].label}!  +300`,
  });
  S.marks = [0, 1, 2].map(i => ({ x: lv.diffs[i].x, y: lv.diffs[i].y, r: lv.diffs[i].r, t: 9 }));
  S.bannerT = 99;
} else {
  S.level = 2;
  show('title');
}
requestAnimationFrame(frame);
