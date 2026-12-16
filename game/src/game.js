// Twin Isles engine: state, input, HUD, effects. The two pictures are painted
// once per level into offscreen canvases; each frame only blits them and draws
// markers/particles on top, so a click never re-renders the scene.
import { PW, PH } from './paint.js?v=3';
import { LEVELS } from './levels.js?v=3';
import { sfx } from './audio.js?v=3';

const $ = id => document.getElementById(id);
const cv = $('cv'), g = cv.getContext('2d');

/* v2 layout: the logical stage itself reflows. Landscape keeps the v1
   side-by-side frame; a portrait phone gets a tall frame with the two
   pictures stacked, so each picture stays big enough to actually search
   instead of shrinking into a letterboxed strip behind a rotate overlay.
   Panel coordinates (where diffs live) never change — only placement. */
const LAND = { W: 1280, H: 720, portrait: false,
  panels: [{ x: 42, y: 86 }, { x: 1280 - 42 - PW, y: 86 }] };
/* v3 portrait frame is slimmer and shorter than v2 (616x1188, was
   680x1220): on a tall phone the width now sets the scale, so the
   pictures grow and the side margin shrinks toward ~12-18 CSS px; on a
   short phone (390x664, 360x640) the height sets it and the whole
   frame still fits the visible viewport with no scroll. The taller
   HUD strip (real 40px+ touch targets, see style.css) is paid for by
   the tighter seam and bottom bar. */
const PORT = { W: 616, H: 1188, portrait: true,
  panels: [{ x: 28, y: 96 }, { x: 28, y: 96 + PH + 14 }] };
let LAY = LAND;
const coarsePointer = matchMedia('(pointer: coarse)').matches ||
  'ontouchstart' in window;

const params = new URLSearchParams(location.search);
const shotMode = params.has('shot') ? Math.min(4, Math.max(1, +params.get('shot') || 1)) : 0;

const S = {
  screen: 'title', level: 0, found: new Set(), score: 0, combo: 0, bestCombo: 0,
  timeLeft: 0, hints: 3, wrong: 0, aim: { x: PW / 2, y: PH / 2 }, aimOn: false,
  particles: [], marks: [], banner: '', bannerT: 0, hintPulse: null,
  shake: 0, loupe: null, loupeOn: false, startedAt: 0, frozen: false,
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
  panelR = paintPanel(lv, new Set(lv.diffs.map(d => d.k)));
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

function drawPanel(img, pos, label) {
  const { x, y } = pos;
  g.save();
  g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 18; g.shadowOffsetY = 6;
  g.fillStyle = '#fff7e6';
  g.beginPath(); g.roundRect(x - 7, y - 7, PW + 14, PH + 14, 16); g.fill();
  g.restore();
  g.save();
  g.beginPath(); g.roundRect(x, y, PW, PH, 10); g.clip();
  g.drawImage(img, x, y, PW, PH);
  g.restore();
  // v2: the label rides inside the frame corner, freeing the strip under
  // the pictures for the toast so it never covers the art.
  g.font = '800 15px "Trebuchet MS", sans-serif';
  const tw = g.measureText(label).width + 22;
  g.fillStyle = 'rgba(10,18,36,.62)';
  g.beginPath(); g.roundRect(x + 10, y + 10, tw, 28, 14); g.fill();
  g.fillStyle = 'rgba(255,247,230,.95)';
  g.textAlign = 'center';
  g.fillText(label, x + 10 + tw / 2, y + 30);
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

function bottomY() {
  const last = LAY.panels[1];
  return last.y + PH + (LAY.portrait ? 8 : 14); // first strip under the pictures
}

function render(t) {
  const { W, H, panels } = LAY;
  const [top, bot] = THEMES[S.level];
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, top); bg.addColorStop(1, bot);
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,255,255,.05)';
  for (let x = 30; x < W; x += 64) for (let y = 24; y < H; y += 64) {
    g.beginPath(); g.arc(x + ((y / 64) % 2) * 32, y, 3, 0, Math.PI * 2); g.fill();
  }
  if (!panelL) { // title backdrop: paint the market isle behind the card
    panelL = paintPanel(LEVELS[2], new Set());
    panelR = paintPanel(LEVELS[2], new Set(LEVELS[2].diffs.map(d => d.k)));
  }
  const shX = S.shake > 0 ? Math.sin(t * 70) * 7 * S.shake * S.shake : 0;
  g.save();
  g.translate(shX, 0);
  drawPanel(panelL, panels[0], 'ORIGINAL');
  drawPanel(panelR, panels[1], 'TWIN');
  // ambient life, identical phase in both panels so it never reads as a difference
  for (const pos of panels) {
    g.save();
    g.beginPath(); g.roundRect(pos.x, pos.y, PW, PH, 10); g.clip();
    g.translate(pos.x, pos.y);
    LEVELS[S.level].ambient(g, t);
    g.restore();
  }
  // medallion between the pictures (side gap in landscape, seam in portrait)
  const mx = LAY.portrait ? W / 2 : W / 2;
  const my = LAY.portrait ? panels[0].y + PH + 7 : panels[0].y + PH / 2;
  const mr = LAY.portrait ? 18 : 30;
  g.save();
  g.fillStyle = '#ffd75e';
  g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 10;
  g.beginPath(); g.arc(mx, my, mr, 0, Math.PI * 2); g.fill();
  g.restore();
  g.fillStyle = '#5a3a08';
  g.font = `900 ${LAY.portrait ? 17 : 24}px "Trebuchet MS", sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('VS', mx, my + 1);
  g.textBaseline = 'alphabetic';

  const lv = LEVELS[S.level];
  for (const i of S.found) {
    const d = lv.diffs[i];
    const m = S.marks.find(mk => !mk.wrong && mk.x === d.x && mk.y === d.y);
    for (const pos of panels)
      drawMarker(pos.x + d.x, pos.y + d.y, Math.max(24, d.r * 0.82), m ? m.t : 9, false);
  }
  for (const m of S.marks.filter(mk => mk.wrong))
    for (const pos of panels)
      drawMarker(pos.x + m.x, pos.y + m.y, m.r, m.t, true);
  if (S.hintPulse) {
    const hp = S.hintPulse;
    const rr = 74 + Math.sin(hp.t * 6) * 10;
    for (const pos of panels) {
      g.save();
      g.globalAlpha = Math.max(0, 1 - hp.t / 2.4);
      g.lineWidth = 5; g.strokeStyle = '#7ee8fa';
      g.setLineDash([12, 9]);
      g.beginPath(); g.arc(pos.x + hp.x, pos.y + hp.y, rr, 0, Math.PI * 2); g.stroke();
      g.restore();
    }
  }
  for (const p of S.particles) {
    g.globalAlpha = Math.max(0, 1 - p.t / p.life);
    g.fillStyle = p.col;
    for (const pos of panels) {
      g.beginPath(); g.arc(pos.x + p.x, pos.y + p.y, p.r, 0, Math.PI * 2); g.fill();
    }
  }
  g.globalAlpha = 1;
  if (S.aimOn && S.screen === 'play') {
    for (const pos of panels) {
      const x = pos.x + S.aim.x, y = pos.y + S.aim.y;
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
  g.restore();

  drawBottomBar(lv);
  if (S.bannerT > 0 && (S.screen === 'play' || shotMode)) drawBanner();
  // v3 z-order: the lens draws last, above the toast strip, so a banner
  // can never cover the magnified picture the finger is inspecting.
  if (S.loupe && S.screen === 'play') {
    g.save();
    g.translate(shX, 0);
    drawLoupe();
    g.restore();
  }
}

/* v3: the lens floats ~130 logical px above the finger (~70-80 CSS px
   on a phone) so the fingertip never covers the magnified centre;
   near the top edge it flips below the finger instead. The inspected
   point itself stays marked with a small ring. Mouse/keyboard use
   (fine pointer) keeps the lens centred on the cursor. */
function loupeCenter() {
  const { x, y, side } = S.loupe;
  const pos = LAY.panels[side];
  const R = 96;
  const px = pos.x + x, py = pos.y + y; // the point under the finger
  const lift = coarsePointer ? 132 : 0;
  let cy = py - lift;
  if (cy - R - 6 < 4) cy = py + lift;
  cy = Math.max(R + 6, Math.min(LAY.H - R - 6, cy));
  const cx = Math.max(R + 6, Math.min(LAY.W - R - 6, px));
  return { cx, cy, px, py, lift, R };
}

function drawLoupe() {
  const { x, y, side } = S.loupe;
  const img = side === 0 ? panelL : panelR;
  const zoom = 2.1;
  const { cx, cy, px, py, lift, R } = loupeCenter();
  g.save();
  g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 16;
  g.fillStyle = '#fff7e6';
  g.beginPath(); g.arc(cx, cy, R + 6, 0, Math.PI * 2); g.fill();
  g.shadowBlur = 0;
  g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.clip();
  const srcR = (R / zoom) * 2; // offscreen panels are 2x
  g.drawImage(img, x * 2 - srcR, y * 2 - srcR, srcR * 2, srcR * 2,
    cx - R, cy - R, R * 2, R * 2);
  g.restore();
  if (lift) {
    g.save();
    g.strokeStyle = '#ffd75e'; g.lineWidth = 3.4;
    g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 5;
    g.beginPath(); g.arc(px, py, 13, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#ffd75e';
    g.beginPath(); g.arc(px, py, 3.2, 0, Math.PI * 2); g.fill();
    g.restore();
  }
}

function drawBottomBar(lv) {
  // v2: compact counter row — the pictures get the height, not the text.
  const remaining = lv.diffs.length - S.found.size;
  const y = bottomY() + (LAY.portrait ? 48 : 52); // toast strip sits above
  g.textAlign = 'center';
  g.font = `900 ${LAY.portrait ? 30 : 34}px "Trebuchet MS", sans-serif`;
  g.fillStyle = '#ffd75e';
  g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 5; g.shadowOffsetY = 2;
  const dy = LAY.portrait ? { text: 26, pips: 46, help: 70 }
    : { text: 34, pips: 58, help: 88 };
  g.fillText(remaining === 0 ? 'All found!' :
    `${remaining} difference${remaining === 1 ? '' : 's'} left`, LAY.W / 2, y + dy.text);
  g.shadowBlur = 0; g.shadowOffsetY = 0;
  const n = lv.diffs.length, gap = 32, x0 = LAY.W / 2 - ((n - 1) * gap) / 2;
  for (let i = 0; i < n; i++) {
    const x = x0 + i * gap;
    g.beginPath(); g.arc(x, y + dy.pips, 10, 0, Math.PI * 2);
    if (i < S.found.size) { g.fillStyle = '#2ec4b6'; g.fill(); }
    else { g.strokeStyle = 'rgba(255,247,230,.65)'; g.lineWidth = 2.6; g.stroke(); }
    if (i < S.found.size) {
      g.strokeStyle = '#0c3a36'; g.lineWidth = 3; g.lineCap = 'round';
      g.beginPath();
      g.moveTo(x - 5, y + dy.pips); g.lineTo(x - 1.5, y + dy.pips + 4);
      g.lineTo(x + 6, y + dy.pips - 5);
      g.stroke();
    }
  }
  g.font = '700 18px "Trebuchet MS", sans-serif';
  g.fillStyle = 'rgba(255,247,230,.85)';
  g.fillText(coarsePointer
    ? 'Tap a difference in either picture'
    : 'Click a difference in either picture · Arrows + Enter · H hint · hold Z magnify · P pause',
    LAY.W / 2, y + dy.help);
}

function drawBanner() {
  // v2: toast lives in the strip under the pictures, never over the art,
  // so a difference near the top edge can no longer hide behind it.
  g.font = '800 25px "Trebuchet MS", sans-serif';
  const w = Math.min(LAY.W - 32, g.measureText(S.banner).width + 52);
  const x = (LAY.W - w) / 2, y = bottomY();
  g.save();
  g.globalAlpha = Math.min(1, S.bannerT / 0.4);
  g.fillStyle = 'rgba(12,20,40,.88)';
  g.beginPath(); g.roundRect(x, y, w, 44, 22); g.fill();
  g.strokeStyle = 'rgba(255,215,94,.8)'; g.lineWidth = 2.4; g.stroke();
  g.fillStyle = '#fff7e6';
  g.textAlign = 'center';
  g.fillText(S.banner, LAY.W / 2, y + 31);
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
    x: (ev.clientX - r.left) * (LAY.W / r.width),
    y: (ev.clientY - r.top) * (LAY.H / r.height),
  };
}
function panelHit(p) {
  for (let side = 0; side < 2; side++) {
    const pos = LAY.panels[side];
    if (p.x >= pos.x && p.x <= pos.x + PW && p.y >= pos.y && p.y <= pos.y + PH)
      return { x: p.x - pos.x, y: p.y - pos.y, side };
  }
  return null;
}

/* Magnifier is a toggle in v2 (touch has no "hold Z"): tap the button to
   switch it on, drag on either picture to look around, tap it again to
   switch off and go back to marking. While it is on, picture taps move
   the loupe instead of marking, so inspecting never costs 5 seconds. */
const zoomBtn = $('btn-zoom');
function setLoupe(on, at) {
  S.loupeOn = on;
  S.loupe = on ? (at || { x: S.aim.x, y: S.aim.y, side: 1 }) : null;
  zoomBtn.classList.toggle('on', on);
  zoomBtn.setAttribute('aria-pressed', String(on));
}
zoomBtn.addEventListener('click', () => {
  setLoupe(!S.loupeOn);
  if (S.loupeOn) banner(coarsePointer
    ? 'Magnifier on — drag to look, tap it again to mark'
    : 'Magnifier on — move to look, click it again to mark');
  sfx.click();
});

cv.addEventListener('pointerdown', ev => {
  const hit = panelHit(toStage(ev));
  if (!hit || S.screen !== 'play') return;
  S.aim = { x: hit.x, y: hit.y };
  if (S.loupeOn) { S.loupe = hit; return; }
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
  if (hit) setLoupe(!S.loupeOn, hit);
}, { passive: false });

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
  if (ev.key.toLowerCase() === 'z' && !S.loupeOn) S.loupe = null;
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

/* ---------- responsive stage: reflow, never block ---------- */
function fit() {
  // v3: size against the *visible* viewport (visualViewport tracks the
  // real height left by mobile browser chrome, like 100dvh), so a short
  // phone never clips or scrolls the frame.
  const vv = window.visualViewport;
  const vw = vv ? vv.width : innerWidth;
  const vh = vv ? vv.height : innerHeight;
  // Portrait phones stack the pictures; everything else stays side by side.
  // Shot mode always uses the landscape frame the dossier expects.
  LAY = (!shotMode && vh > vw * 1.08) ? PORT : LAND;
  const scale = Math.min(vw / LAY.W, vh / LAY.H);
  const stage = $('stage');
  stage.style.width = `${LAY.W}px`;
  stage.style.height = `${LAY.H}px`;
  stage.style.transform = `scale(${scale})`;
  stage.classList.toggle('portrait', LAY.portrait);
  if (cv.width !== LAY.W || cv.height !== LAY.H) {
    cv.width = LAY.W; cv.height = LAY.H;
    cv.style.width = `${LAY.W}px`; cv.style.height = `${LAY.H}px`;
  }
}
new ResizeObserver(fit).observe(document.body);
addEventListener('resize', fit);
addEventListener('orientationchange', fit);
window.visualViewport?.addEventListener('resize', fit);
fit();

/* Touch players get touch instructions — no keyboard hints on a phone. */
if (coarsePointer) {
  $('how-title').textContent =
    'Two pictures, almost the same. Tap every difference you can find ' +
    'in either picture before the clock runs out. Wrong taps cost ' +
    '5 seconds. Tap the magnifier to zoom in for a closer look.';
  zoomBtn.title = 'Magnifier on/off';
  $('btn-hint').title = 'Hint';
}

/* ---------- test hooks (develop-web-game) ---------- */
window.render_game_to_text = () => JSON.stringify({
  screen: S.screen, level: S.level + 1, levelName: LEVELS[S.level].name,
  found: S.found.size, total: LEVELS[S.level].diffs.length,
  remaining: LEVELS[S.level].diffs.length - S.found.size,
  score: S.score, combo: S.combo, hints: S.hints, wrong: S.wrong,
  timeLeft: Math.round(S.timeLeft), aim: S.aim,
  portrait: LAY.portrait, loupeOn: S.loupeOn, coarsePointer,
  note: 'panel coords: origin top-left of either picture, x right, y down, 560x470',
});
window.advanceTime = ms => {
  const steps = Math.max(1, Math.round(ms / (1000 / 60)));
  for (let i = 0; i < steps; i++) step(1 / 60);
  render(clock);
};
window.__twin = { S, LEVELS, startLevel, markAt, useHint, show, loupeCenter,
  layout: () => LAY };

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
