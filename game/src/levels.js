// The four isles. Each painter draws one picture; `on` is the set of
// difference indexes switched on for the right-hand panel (empty = original).
// Difference coordinates are in panel space and double as click targets.
import { PW, PH, rng, sky, circle, ellipse, rect, rrect, poly, line,
  cloud, bird, star, person, tree, pine, speckle, vignette } from './paint.js?v=3';

/* ---------------- 1. Harbor Dawn ---------------- */
function paintHarbor(g, on) {
  sky(g, [[0, '#7ec8e8'], [0.45, '#cdeef7'], [0.72, '#ffe3b3'], [1, '#ffd9a0']]);
  circle(g, 462, 84, 46, 'rgba(255,214,120,.45)');
  circle(g, 462, 84, 30, '#ffd76e');
  cloud(g, 120, 58, 1, 'rgba(255,255,255,.92)');
  cloud(g, 330, 40, 0.75, 'rgba(255,255,255,.85)');
  cloud(g, 505, 150, 0.65, 'rgba(255,244,220,.9)');
  // distant headland
  poly(g, [[0, 238], [90, 196], [190, 224], [300, 202], [430, 230], [560, 210], [560, 270], [0, 270]], '#8fb8a8');
  // gulls — one vanishes on the right
  const gulls = [[258, 78], [296, 58], [352, 52], [398, 84], [318, 102]];
  gulls.forEach(([x, y], i) => { if (!(on.has(1) && i === 2)) bird(g, x, y, 1, '#33506b'); });

  // lighthouse on rocks (left)
  poly(g, [[8, 322], [44, 282], [96, 282], [128, 322]], '#7d7f8c');
  poly(g, [[20, 322], [52, 296], [88, 296], [112, 322]], '#9799a6');
  for (let i = 0; i < 4; i++) {
    const y = 168 + i * 30, w = 30 - i * 2;
    const stripe = i % 2 === 0 ? (on.has(0) ? '#1f9e9a' : '#e2483d') : '#fdf6ec';
    poly(g, [[70 - w / 2, y + 30], [70 + w / 2, y + 30], [70 + (w - 3) / 2, y], [70 - (w - 3) / 2, y]], stripe);
  }
  rrect(g, 52, 146, 36, 24, 3, '#33506b');
  rrect(g, 60, 150, 20, 16, 2, '#ffe9a3');
  poly(g, [[48, 148], [92, 148], [70, 126]], '#e2483d');
  circle(g, 70, 122, 4, '#33506b');
  rrect(g, 63, 262, 14, 24, 6, '#5a3d28');

  // harbour houses
  const houses = [
    { x: 150, w: 74, h: 86, wall: '#f7e3c2', roof: '#c65b3f' },
    { x: 232, w: 66, h: 104, wall: '#f3cfd8', roof: '#8a4a6b' },
    { x: 306, w: 78, h: 92, wall: '#d8ecd2', roof: '#4a7a52' },
    { x: 392, w: 64, h: 110, wall: '#f7e8b8', roof: '#b96a1e' },
    { x: 462, w: 82, h: 84, wall: '#d3e4f5', roof: '#46618c' },
  ];
  houses.forEach((hs, hi) => {
    const top = 322 - hs.h;
    rect(g, hs.x, top, hs.w, hs.h, hs.wall);
    poly(g, [[hs.x - 6, top], [hs.x + hs.w + 6, top], [hs.x + hs.w / 2, top - 30]], hs.roof);
    rect(g, hs.x + hs.w - 20, top - 24, 10, 20, '#9a8f85');
    for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) {
      const wx = hs.x + 12 + c * (hs.w - 36), wy = top + 16 + r * 34;
      const lit = (hi === 1 && r === 0 && c === 1) ? on.has(2) : (hi + r + c) % 3 === 0;
      rrect(g, wx, wy, 16, 20, 2, lit ? '#ffd76e' : '#7fa8c9');
      line(g, wx + 8, wy, wx + 8, wy + 20, 'rgba(60,50,40,.5)', 1.6);
    }
    rrect(g, hs.x + hs.w / 2 - 9, 322 - 30, 18, 30, 7, '#6b4630');
  });

  // market stall with striped awning (difference: awning colour)
  const awn = on.has(3) ? '#7a4fd0' : '#e2483d';
  rect(g, 168, 322, 92, 8, '#8a5a36');
  rect(g, 174, 330, 8, 26, '#6b4630'); rect(g, 246, 330, 8, 26, '#6b4630');
  for (let i = 0; i < 6; i++) {
    poly(g, [[162 + i * 17, 322], [179 + i * 17, 322], [174 + i * 17, 296], [167 + i * 17, 296]],
      i % 2 ? '#fdf6ec' : awn);
  }
  const fruit = ['#f28c28', '#e2483d', '#ffd76e', '#7ab648'];
  for (let i = 0; i < 12; i++) circle(g, 182 + (i % 6) * 13, 314 - Math.floor(i / 6) * 9, 6, fruit[i % 4]);
  person(g, 286, 356, 0.95, '#2e7fa8', '#33506b', '#c98a5e', '#ffd76e');
  person(g, 140, 356, 0.9, '#c65b8f', '#5a3d6b');

  // flag pole (difference: flag gone)
  line(g, 428, 356, 428, 272, '#6b4630', 4);
  if (!on.has(4)) poly(g, [[428, 274], [462, 284], [428, 296]], '#1f9e9a');
  circle(g, 428, 270, 4, '#ffd76e');

  // quay
  rect(g, 0, 356, PW, 26, '#b09a7d');
  speckle(g, 11, 358, 380, 90, ['#9c8668', '#c4ae90']);
  for (let x = 20; x < PW; x += 52) rect(g, x, 372, 10, 18, '#6b4630');
  // crates (difference: one extra crate on the stack)
  const crate = (x, y) => { rrect(g, x, y, 30, 26, 2, '#c98d4e');
    line(g, x, y, x + 30, y + 26, '#a06c34', 2.4); line(g, x + 30, y, x, y + 26, '#a06c34', 2.4); };
  crate(486, 330); crate(518, 330); crate(502, 304);
  if (on.has(5)) crate(502, 278);
  // barrels
  [96, 122].forEach(x => { rrect(g, x, 328, 22, 28, 6, '#8a5a36');
    line(g, x, 336, x + 22, 336, '#6b4630', 3); line(g, x, 348, x + 22, 348, '#6b4630', 3); });

  // water
  const wg = g.createLinearGradient(0, 382, 0, PH);
  wg.addColorStop(0, '#3d9db8'); wg.addColorStop(1, '#1f6f96');
  g.fillStyle = wg; g.fillRect(0, 382, PW, PH - 382);
  const r = rng(23);
  g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; g.lineCap = 'round';
  for (let i = 0; i < 34; i++) {
    const x = r() * (PW - 40), y = 392 + r() * 66, w = 14 + r() * 26;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 3, x + w, y); g.stroke();
  }
  // sailboat (difference: sail colour)
  poly(g, [[238, 438], [322, 438], [306, 456], [254, 456]], '#8a4a2e');
  line(g, 280, 438, 280, 368, '#6b4630', 4);
  poly(g, [[284, 374], [284, 432], [318, 432]], on.has(6) ? '#ffd76e' : '#fdf6ec');
  poly(g, [[276, 380], [276, 432], [248, 432]], '#f3b8c6');
  poly(g, [[280, 368], [298, 374], [280, 382]], '#e2483d');
  // rowing boat + buoy (difference: buoy shifted)
  poly(g, [[392, 446], [452, 446], [440, 460], [404, 460]], '#2e7fa8');
  person(g, 422, 448, 0.7, '#e2a63d', '#33506b');
  const bx = on.has(7) ? 128 : 176;
  ellipse(g, bx, 446, 15, 6, 'rgba(255,255,255,.55)');
  poly(g, [[bx - 9, 446], [bx + 9, 446], [bx + 5, 428], [bx - 5, 428]], '#e2483d');
  rect(g, bx - 7, 434, 14, 5, '#fdf6ec');
  vignette(g, 0.1);
}

function ambientHarbor(g, t) {
  g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2; g.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const x = ((i * 83 + t * 26) % (PW + 60)) - 30;
    const y = 398 + (i % 4) * 17 + Math.sin(t * 2 + i) * 2;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 11, y - 3, x + 22, y); g.stroke();
  }
  bird(g, 90 + Math.sin(t * 0.35) * 46, 118 + Math.cos(t * 0.5) * 8, 0.9, 'rgba(51,80,107,.8)');
}

/* ---------------- 2. Rainforest Temple ---------------- */
function paintTemple(g, on) {
  sky(g, [[0, '#bfe8d8'], [0.5, '#e6f5d8'], [1, '#cfe8b8']]);
  circle(g, 92, 66, 30, 'rgba(255,244,180,.8)');
  // far canopy hills
  ellipse(g, 90, 210, 170, 90, '#7ab648');
  ellipse(g, 470, 196, 180, 100, '#6aa84e');
  ellipse(g, 280, 226, 200, 84, '#86c05c');
  speckle(g, 55, 170, 300, 160, ['rgba(46,107,52,.35)', 'rgba(255,255,220,.25)'], 2.6);
  const bush = (x, y, s) => {
    circle(g, x, y, 16 * s, '#478c46');
    circle(g, x - 14 * s, y + 5 * s, 12 * s, '#3e7d3a');
    circle(g, x + 14 * s, y + 5 * s, 12 * s, '#57a04e');
    circle(g, x - 6 * s, y - 4 * s, 2.6 * s, '#f28cc8');
    circle(g, x + 8 * s, y + 2 * s, 2.6 * s, '#ffd76e');
  };
  bush(150, 262, 1); bush(452, 252, 1.1); bush(508, 300, 0.9);
  bush(120, 322, 0.85); bush(398, 196, 0.8); bush(196, 206, 0.75);
  // waterfall cliff (left)
  poly(g, [[0, 150], [118, 150], [132, 392], [0, 392]], '#8d968c');
  poly(g, [[0, 150], [60, 150], [70, 392], [0, 392]], '#7a8478');
  const wfall = g.createLinearGradient(0, 150, 0, 400);
  wfall.addColorStop(0, '#cfeffb'); wfall.addColorStop(1, '#7cc7e8');
  g.fillStyle = wfall;
  g.beginPath();
  g.moveTo(44, 152); g.quadraticCurveTo(58, 270, 50, 396);
  g.lineTo(92, 396); g.quadraticCurveTo(88, 270, 84, 152);
  g.closePath(); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3; g.lineCap = 'round';
  [56, 68, 80].forEach(x => { g.beginPath(); g.moveTo(x, 168);
    g.quadraticCurveTo(x - 4, 280, x - 2, 388); g.stroke(); });
  ellipse(g, 70, 402, 56, 13, 'rgba(255,255,255,.75)');
  tree(g, 34, 168, 1.1, ['#3e7d3a', '#4c9448', '#5cab54'], 41);
  tree(g, 122, 176, 0.9, ['#3e7d3a', '#57a04e'], 42);

  // stone temple (centre)
  const stone = '#b8ad96', stoneD = '#9a8f76';
  for (let i = 0; i < 4; i++) {
    const w = 216 - i * 40, y = 372 - i * 34;
    rrect(g, 300 - w / 2, y - 34, w, 36, 4, i % 2 ? stoneD : stone);
    speckleBand(g, 300 - w / 2, y - 34, w, 30, 60 + i);
  }
  rrect(g, 258, 196, 84, 52, 4, stone);
  poly(g, [[248, 198], [352, 198], [300, 158]], stoneD);
  rrect(g, 284, 208, 32, 40, 14, '#4a4234');
  circle(g, 300, 186, 9, on.has(4) ? '#e2483d' : '#2ec4b6'); // temple gem
  circle(g, 300, 186, 4, 'rgba(255,255,255,.75)');
  // vines over the temple
  g.strokeStyle = '#3e7d3a'; g.lineWidth = 4; g.lineCap = 'round';
  [[214, 306, 236, 356], [388, 300, 366, 352], [262, 210, 250, 252]].forEach(([x1, y1, x2, y2]) => {
    g.beginPath(); g.moveTo(x1, y1);
    g.quadraticCurveTo((x1 + x2) / 2 + 12, (y1 + y2) / 2, x2, y2); g.stroke();
  });
  const leaf = (x, y, s, c) => ellipse(g, x, y, 10 * s, 5 * s, c, 0.7);
  [[226, 330], [378, 326], [256, 232], [206, 282], [396, 278]].forEach(([x, y]) => leaf(x, y, 1, '#4c9448'));
  // orchid on the vine (difference: blooms only on the right)
  if (on.has(6)) {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ellipse(g, 378 + Math.cos(a) * 8, 326 + Math.sin(a) * 8, 7, 4.5, '#f28cc8', a);
    }
    circle(g, 378, 326, 4, '#ffd76e');
  }

  // guardian statues
  const statue = (x) => {
    rrect(g, x - 16, 330, 32, 44, 6, stoneD);
    circle(g, x, 316, 15, stone);
    circle(g, x - 5, 314, 2.6, '#4a4234'); circle(g, x + 5, 314, 2.6, '#4a4234');
    g.strokeStyle = '#4a4234'; g.lineWidth = 2.4;
    g.beginPath(); g.arc(x, 320, 6, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
    poly(g, [[x - 13, 306], [x + 13, 306], [x, 288]], '#7ab648');
  };
  statue(178); statue(424);

  // branch with monkeys (right) — one monkey vanishes
  g.strokeStyle = '#6b4630'; g.lineWidth = 9; g.lineCap = 'round';
  g.beginPath(); g.moveTo(560, 128); g.quadraticCurveTo(478, 146, 428, 128); g.stroke();
  tree(g, 528, 300, 1.5, ['#35703a', '#478c46', '#57a04e'], 77);
  const monkey = (x, y) => {
    ellipse(g, x, y, 13, 16, '#8a6248');
    circle(g, x, y - 20, 11, '#a67c5a');
    ellipse(g, x, y - 17, 7, 6, '#e8cba8');
    circle(g, x - 12, y - 22, 4.5, '#a67c5a'); circle(g, x + 12, y - 22, 4.5, '#a67c5a');
    g.strokeStyle = '#8a6248'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(x + 10, y + 8);
    g.quadraticCurveTo(x + 30, y + 2, x + 26, y - 18); g.stroke();
  };
  monkey(462, 118);
  if (!on.has(1)) monkey(512, 126);

  // parrots (difference: one changes colour)
  const parrot = (x, y, body) => {
    ellipse(g, x, y, 9, 14, body, 0.25);
    circle(g, x + 5, y - 14, 7.5, body);
    poly(g, [[x + 11, y - 16], [x + 19, y - 12], [x + 11, y - 9]], '#f2f2f2');
    poly(g, [[x - 4, y + 10], [x + 2, y + 10], [x - 8, y + 34]], body);
    circle(g, x + 7, y - 15, 1.8, '#222');
  };
  parrot(150, 120, on.has(0) ? '#3a7bd5' : '#e2483d');
  parrot(196, 96, '#f2b63d');

  // hanging lantern (difference: gone)
  line(g, 330, 60, 330, 96, '#6b4630', 2.4);
  if (!on.has(7)) {
    rrect(g, 316, 96, 28, 34, 9, '#f28c28');
    line(g, 316, 107, 344, 107, '#c96a1e', 2.4);
    line(g, 316, 119, 344, 119, '#c96a1e', 2.4);
    circle(g, 330, 113, 17, 'rgba(255,190,90,.35)');
  }
  // canopy fringe across the top
  const r = rng(99);
  for (let x = -10; x < PW + 10; x += 26) {
    circle(g, x + r() * 12, -6 + r() * 22, 20 + r() * 14,
      ['#2f6b34', '#3e7d3a', '#478c46'][Math.floor(r() * 3)]);
  }

  // pool + lily pads (difference: one pad fewer)
  const pg = g.createLinearGradient(0, 392, 0, PH);
  pg.addColorStop(0, '#5fc4b5'); pg.addColorStop(1, '#2e8f86');
  g.fillStyle = pg; g.fillRect(0, 392, PW, PH - 392);
  rect(g, 0, 386, PW, 10, '#6aa84e');
  const pads = [[196, 428], [262, 448], [348, 432], [442, 450], [500, 424]];
  pads.forEach(([x, y], i) => {
    if (on.has(5) && i === 2) return;
    ellipse(g, x, y, 21, 8, '#3e9e4f');
    poly(g, [[x, y], [x + 20, y - 4], [x + 20, y + 4]], '#2e8f86');
  });
  circle(g, 262, 442, 5, '#f7a8c4'); circle(g, 442, 444, 5, '#f7a8c4');

  // plank bridge (difference: a plank missing)
  for (let i = 0; i < 7; i++) {
    if (on.has(3) && i === 3) continue;
    rrect(g, 150 + i * 24, 398 - Math.sin(i / 6 * Math.PI) * 8, 21, 8, 2, '#a8763e');
  }
  line(g, 148, 392, 322, 392, '#6b4630', 3);

  // foreground flowers + mushrooms (difference: extra mushroom)
  const cols = ['#f28cc8', '#ffd76e', '#f7f3e8', '#b48ce8'];
  const fr = rng(7);
  for (let i = 0; i < 26; i++) {
    const x = 16 + fr() * (PW - 32), y = 396 + fr() * 62;
    if (y > 420 && x > 150 && x < 330) continue;
    circle(g, x, y, 3.4, cols[i % 4]);
    circle(g, x, y, 1.4, '#fff');
  }
  const shroom = (x, y, s) => {
    rrect(g, x - 4 * s, y - 12 * s, 8 * s, 12 * s, 3 * s, '#f3e6d2');
    g.fillStyle = '#d9534f';
    g.beginPath(); g.arc(x, y - 11 * s, 12 * s, Math.PI, Math.PI * 2); g.fill();
    circle(g, x - 5 * s, y - 16 * s, 2.2 * s, '#fff');
    circle(g, x + 4 * s, y - 19 * s, 1.8 * s, '#fff');
  };
  shroom(492, 402, 1); shroom(518, 406, 0.75);
  if (on.has(2)) shroom(462, 404, 0.9);
  // big leaves framing the corners
  [[18, 452, 0.6], [52, 462, 0.35], [540, 450, -0.6], [506, 464, -0.35]].forEach(([x, y, rot]) =>
    ellipse(g, x, y, 42, 15, '#35703a', rot));
  vignette(g, 0.12);
}

function speckleBand(g, x, y, w, h, seed) {
  const r = rng(seed);
  for (let i = 0; i < 26; i++)
    circle(g, x + 4 + r() * (w - 8), y + 4 + r() * (h - 8), 1.6, 'rgba(90,80,60,.35)');
}

function ambientTemple(g, t) {
  for (let i = 0; i < 9; i++) {
    const x = 60 + ((i * 61 + Math.sin(t * 0.6 + i * 2) * 26) % 460);
    const y = 210 + (i % 5) * 38 + Math.cos(t * 0.8 + i) * 9;
    const a = 0.35 + 0.3 * Math.sin(t * 2.4 + i * 1.7);
    circle(g, x, y, 2.6, `rgba(255,240,150,${a.toFixed(2)})`);
  }
  const bx = 240 + Math.sin(t * 0.45) * 90, by = 150 + Math.cos(t * 0.9) * 16;
  const flap = Math.abs(Math.sin(t * 9)) * 0.7 + 0.25;
  ellipse(g, bx - 7, by, 8, 5 * flap + 2, '#b48ce8', -0.5);
  ellipse(g, bx + 7, by, 8, 5 * flap + 2, '#b48ce8', 0.5);
}

/* ---------------- 3. Night Market ---------------- */
function paintMarket(g, on) {
  sky(g, [[0, '#1c2450'], [0.55, '#33306e'], [0.8, '#6b3f74'], [1, '#8a4a63']]);
  const sr = rng(5);
  for (let i = 0; i < 70; i++)
    circle(g, sr() * PW, sr() * 190, 0.8 + sr() * 1.5, `rgba(255,250,220,${0.4 + sr() * 0.6})`);
  // crescent moon (difference: flips sides)
  circle(g, 492, 62, 27, '#f7ead0');
  circle(g, on.has(7) ? 476 : 508, 54, 23, '#232a5c');
  // rooftops silhouette
  poly(g, [[0, 210], [0, 150], [70, 150], [105, 118], [150, 150], [230, 150], [230, 128],
    [300, 128], [340, 158], [430, 158], [430, 138], [560, 138], [560, 210]], '#2a2a52');
  const wr = rng(31);
  for (let i = 0; i < 26; i++)
    rrect(g, 12 + wr() * 530, 140 + wr() * 56, 9, 12, 1, wr() > 0.35 ? '#ffd76e' : '#3d3d70');

  // strings of lanterns (difference: one lantern changes colour)
  const lanternRow = (y0, sag, n, seed) => {
    g.strokeStyle = 'rgba(20,16,40,.8)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(-6, y0);
    g.quadraticCurveTo(PW / 2, y0 + sag * 2, PW + 6, y0); g.stroke();
    const cols = ['#f28c28', '#e2483d', '#ffd76e', '#f28cc8', '#2ec4b6'];
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const x = t * PW;
      const y = y0 + 2 * sag * 2 * t * (1 - t) + 16;
      let col = cols[(i + seed) % cols.length];
      if (seed === 0 && i === 4 && on.has(0)) col = '#3a7bd5';
      circle(g, x, y, 17, 'rgba(255,190,90,.20)');
      ellipse(g, x, y, 12, 14, col);
      line(g, x - 12, y, x + 12, y, 'rgba(90,40,20,.45)', 2);
      rect(g, x - 4, y - 17, 8, 4, '#5a3d28');
      line(g, x, y + 14, x, y + 22, '#ffd76e', 2);
    }
  };
  lanternRow(34, 26, 9, 0);
  lanternRow(104, 20, 11, 2);

  // ground
  rect(g, 0, 392, PW, PH - 392, '#4a3560');
  speckle(g, 17, 396, 466, 110, ['#5a4272', '#3e2c52']);
  ellipse(g, 280, 436, 300, 30, 'rgba(255,190,90,.10)');

  // three stalls
  const stall = (x, awnA, awnB, goods) => {
    rect(g, x, 330, 150, 66, '#6b4630');
    rect(g, x, 330, 150, 10, '#8a5a36');
    rect(g, x + 6, 250, 8, 86, '#5a3d28');
    rect(g, x + 136, 250, 8, 86, '#5a3d28');
    for (let i = 0; i < 8; i++)
      poly(g, [[x - 8 + i * 21, 262], [x + 13 + i * 21, 262],
        [x + 8 + i * 21, 232], [x - 3 + i * 21, 232]], i % 2 ? awnB : awnA);
    goods(x);
    // v3: stall glow kept faint and small — at r44/.13 it read as a
    // translucent artefact disc floating over the goods.
    circle(g, x + 75, 302, 34, 'rgba(255,200,100,.05)');
  };
  // left stall: fruit pyramids
  stall(18, '#e2483d', '#fdf6ec', (x) => {
    const cols = ['#f28c28', '#e2483d', '#7ab648'];
    cols.forEach((c, k) => {
      for (let r = 0; r < 3; r++) for (let i = 0; i < 3 - r; i++)
        circle(g, x + 28 + k * 48 + i * 15 + r * 7, 322 - r * 12, 8, c);
    });
  });
  // middle stall: jars + sign (differences: extra jar, sign symbol)
  stall(205, on.has(6) ? '#2ec4b6' : '#7a4fd0', '#fdf6ec', (x) => {
    const jar = (jx, c) => { rrect(g, jx, 296, 22, 34, 8, c);
      rect(g, jx + 4, 290, 14, 8, '#5a3d28'); };
    jar(x + 18, '#c65b3f'); jar(x + 48, '#3a7bd5'); jar(x + 78, '#e2a63d');
    if (on.has(3)) jar(x + 108, '#7ab648');
    // hanging sign
    line(g, x + 21, 262, x + 21, 276, '#5a3d28', 2.4);
    rrect(g, x + 2, 276, 38, 38, 5, '#3a2a52');
    if (on.has(1)) { circle(g, x + 21, 295, 11, '#ffd76e'); circle(g, x + 28, 290, 9, '#3a2a52'); }
    else star(g, x + 21, 295, 13, '#ffd76e');
  });
  // right stall: fabrics + balloons (difference: one balloon fewer)
  stall(392, '#2e7fa8', '#f7e3c2', (x) => {
    ['#e2483d', '#f28cc8', '#2ec4b6', '#ffd76e', '#7a4fd0'].forEach((c, i) => {
      rrect(g, x + 16 + i * 24, 282, 19, 48, 3, c);
      line(g, x + 16 + i * 24, 296, x + 35 + i * 24, 296, 'rgba(0,0,0,.18)', 3);
    });
  });
  const balloon = (x, y, c) => {
    ellipse(g, x, y, 15, 18, c);
    ellipse(g, x - 5, y - 6, 4.5, 7, 'rgba(255,255,255,.5)');
    g.strokeStyle = 'rgba(255,247,230,.7)'; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(x, y + 18);
    g.quadraticCurveTo(x + 6, y + 44, x - 2, y + 66); g.stroke();
  };
  balloon(520, 196, '#e2483d');
  balloon(548, 222, '#ffd76e');
  if (!on.has(5)) balloon(494, 224, '#2ec4b6');

  // shoppers (difference: one hat gone)
  person(g, 120, 448, 1.15, '#2ec4b6', '#33506b', '#c98a5e', '#e2483d');
  person(g, 196, 456, 1.05, '#f2b63d', '#5a3d6b');
  person(g, 330, 450, 1.12, '#c65b8f', '#2a2a52', '#f2c49b', on.has(2) ? null : '#2e7fa8');
  person(g, 452, 456, 1.0, '#7ab648', '#4a3220', '#8a5a3a');
  // child with a lantern stick
  person(g, 262, 460, 0.72, '#e2483d', '#33506b');
  line(g, 274, 428, 292, 404, '#6b4630', 2.6);
  ellipse(g, 296, 400, 9, 11, '#ffd76e');
  circle(g, 296, 400, 16, 'rgba(255,200,100,.3)');

  // cat on a crate (difference: appears only on the right)
  rrect(g, 36, 424, 40, 32, 3, '#8a5a36');
  line(g, 36, 424, 76, 456, '#6b4630', 2.6); line(g, 76, 424, 36, 456, '#6b4630', 2.6);
  if (on.has(4)) {
    ellipse(g, 56, 416, 15, 9, '#3a3a4a');
    circle(g, 70, 406, 8, '#3a3a4a');
    poly(g, [[64, 401], [66, 392], [70, 400]], '#3a3a4a');
    poly(g, [[71, 400], [76, 392], [77, 402]], '#3a3a4a');
    g.strokeStyle = '#3a3a4a'; g.lineWidth = 4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(42, 418); g.quadraticCurveTo(28, 412, 32, 398); g.stroke();
    circle(g, 73, 405, 1.6, '#ffd76e');
  }
  vignette(g, 0.18);
}

function ambientMarket(g, t) {
  for (let i = 0; i < 8; i++) {
    const x = 40 + i * 66 + Math.sin(t * 0.7 + i * 2.2) * 14;
    const y = 350 + Math.cos(t * 0.55 + i * 1.6) * 22;
    const a = 0.3 + 0.28 * Math.sin(t * 2.8 + i * 2.1);
    circle(g, x, y, 2.4, `rgba(255,226,150,${a.toFixed(2)})`);
  }
  // steam curls over the middle stall
  g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 3; g.lineCap = 'round';
  [248, 278].forEach((x, k) => {
    g.beginPath();
    for (let s = 0; s <= 4; s++) {
      const y = 288 - s * 11;
      const xx = x + Math.sin(t * 2.2 + s * 1.3 + k * 2) * 5;
      if (s === 0) g.moveTo(xx, y); else g.lineTo(xx, y);
    }
    g.stroke();
  });
}

/* ---------------- 4. Snow Observatory ---------------- */
function paintObservatory(g, on) {
  sky(g, [[0, '#101a3e'], [0.5, '#1e2c5e'], [0.82, '#35507e'], [1, '#4a6a96']]);
  // aurora ribbons (difference: one ribbon turns violet)
  const ribbon = (y0, col, ph) => {
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(0, y0);
    for (let x = 0; x <= PW; x += 28)
      g.lineTo(x, y0 + Math.sin(x / 90 + ph) * 20);
    for (let x = PW; x >= 0; x -= 28)
      g.lineTo(x, y0 + 44 + Math.sin(x / 90 + ph) * 20);
    g.closePath(); g.fill();
  };
  ribbon(26, 'rgba(80,255,170,.20)', 0.4);
  ribbon(66, on.has(5) ? 'rgba(190,120,255,.24)' : 'rgba(80,220,255,.16)', 2.1);
  const sr = rng(13);
  for (let i = 0; i < 110; i++)
    circle(g, sr() * PW, sr() * 240, 0.7 + sr() * 1.6, `rgba(255,252,235,${0.35 + sr() * 0.65})`);
  // comet (difference: gone)
  if (!on.has(6)) {
    const cg = g.createLinearGradient(96, 58, 168, 104);
    cg.addColorStop(0, 'rgba(255,255,255,0)');
    cg.addColorStop(1, 'rgba(190,230,255,.9)');
    g.strokeStyle = cg; g.lineWidth = 5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(96, 58); g.lineTo(168, 104); g.stroke();
    circle(g, 172, 106, 6, '#eaf6ff');
  }
  circle(g, 66, 70, 22, '#f2ecd8');
  circle(g, 58, 62, 5, 'rgba(180,175,155,.6)');
  circle(g, 74, 80, 4, 'rgba(180,175,155,.6)');
  // one bright named star (difference: gone in the twin — count, not colour)
  if (!on.has(7)) {
    star(g, 452, 64, 8, 'rgba(255,250,220,.95)');
    circle(g, 452, 64, 2.2, '#ffffff');
  }
  // mountains
  poly(g, [[0, 300], [90, 196], [170, 272], [250, 208], [340, 288], [430, 216], [560, 296], [560, 340], [0, 340]], '#5a7396');
  [[90, 196], [250, 208], [430, 216]].forEach(([x, y]) =>
    poly(g, [[x - 26, y + 34], [x + 26, y + 34], [x, y]], '#e8f2fb'));
  poly(g, [[0, 340], [140, 282], [300, 330], [450, 288], [560, 332], [560, 380], [0, 380]], '#42597c');

  // snowfield
  const sg = g.createLinearGradient(0, 348, 0, PH);
  sg.addColorStop(0, '#eaf3fc'); sg.addColorStop(1, '#c9dcf2');
  g.fillStyle = sg;
  g.beginPath();
  g.moveTo(0, 362);
  g.quadraticCurveTo(150, 338, 300, 358);
  g.quadraticCurveTo(440, 376, 560, 356);
  g.lineTo(560, PH); g.lineTo(0, PH);
  g.closePath(); g.fill();
  speckle(g, 21, 380, 464, 130, ['#ffffff', '#b8cfe8'], 1.8);

  // observatory (left-centre): dome + telescope (difference: telescope angle)
  rect(g, 128, 300, 128, 74, '#8d99b5');
  rect(g, 128, 300, 128, 12, '#74809c');
  for (let i = 0; i < 4; i++) rrect(g, 142 + i * 30, 330, 18, 24, 3, i % 2 ? '#ffd76e' : '#5a7396');
  g.fillStyle = '#d7e2f0';
  g.beginPath(); g.arc(192, 302, 66, Math.PI, Math.PI * 2); g.fill();
  g.strokeStyle = '#a9bad2'; g.lineWidth = 3;
  [0.25, 0.5, 0.75].forEach(f => {
    g.beginPath();
    g.arc(192, 302, 66, Math.PI + f * Math.PI - 0.5, Math.PI + f * Math.PI + 0.5);
    g.stroke();
  });
  poly(g, [[176, 302], [208, 302], [200, 238], [184, 238]], '#2a3a5e');
  const ta = on.has(0) ? -0.62 : -1.02; // telescope tilt
  g.save();
  g.translate(192, 268); g.rotate(ta);
  rrect(g, -11, -86, 22, 92, 8, '#c65b3f');
  rrect(g, -13, -92, 26, 16, 5, '#8a3d28');
  circle(g, 0, -86, 7, '#bfe3ff');
  rrect(g, -4, 4, 8, 18, 3, '#5a3d28');
  g.restore();
  rrect(g, 182, 344, 20, 30, 8, '#5a3d28');

  // cabin (right) — one window goes dark
  rect(g, 392, 312, 118, 66, '#7a5236');
  for (let i = 0; i < 4; i++) line(g, 392, 326 + i * 14, 510, 326 + i * 14, 'rgba(60,38,20,.5)', 2.4);
  poly(g, [[380, 314], [522, 314], [451, 268]], '#5a3d28');
  poly(g, [[392, 306], [510, 306], [451, 268]], '#eaf3fc');
  rect(g, 486, 272, 14, 30, '#8d7a6a');
  // chimney smoke (difference: the twin's fire is out, no smoke at all)
  if (!on.has(9)) {
    circle(g, 493, 260, 6.5, 'rgba(240,246,255,.55)');
    circle(g, 500, 246, 8.5, 'rgba(240,246,255,.45)');
    circle(g, 510, 230, 11, 'rgba(240,246,255,.32)');
  }
  rrect(g, 406, 330, 24, 24, 3, '#ffd76e');
  rrect(g, 472, 330, 24, 24, 3, on.has(3) ? '#3a4a66' : '#ffd76e');
  line(g, 418, 330, 418, 354, 'rgba(90,60,30,.6)', 2.4);
  line(g, 484, 330, 484, 354, 'rgba(90,60,30,.6)', 2.4);
  rrect(g, 440, 336, 22, 42, 4, '#4a3220');
  circle(g, 451, 322, 13, 'rgba(255,200,100,.35)');
  ellipse(g, 451, 322, 7, 9, '#ffb84d');

  // pines, one holding an owl (difference: owl gone)
  pine(g, 52, 392, 1.25, '#2c5a46', '#eaf3fc');
  pine(g, 96, 404, 0.95, '#35704f', '#eaf3fc');
  pine(g, 316, 398, 1.1, '#2c5a46', '#eaf3fc');
  pine(g, 356, 410, 0.85, '#35704f', '#eaf3fc');
  pine(g, 534, 400, 1.15, '#2c5a46', '#eaf3fc');
  if (!on.has(2)) {
    ellipse(g, 316, 352, 10, 13, '#8a6248');
    circle(g, 312, 344, 4.6, '#f3e6d2'); circle(g, 320, 344, 4.6, '#f3e6d2');
    circle(g, 312, 344, 2, '#222'); circle(g, 320, 344, 2, '#222');
    poly(g, [[313, 350], [319, 350], [316, 355]], '#f2b63d');
  }

  // snowman (difference: scarf colour)
  ellipse(g, 292, 448, 30, 10, 'rgba(120,150,190,.4)');
  circle(g, 292, 428, 24, '#f7fbff');
  circle(g, 292, 394, 17, '#f7fbff');
  circle(g, 292, 368, 12, '#f7fbff');
  circle(g, 288, 365, 1.9, '#222'); circle(g, 296, 365, 1.9, '#222');
  poly(g, [[292, 368], [308, 371], [292, 374]], '#f28c28');
  line(g, 276, 390, 252, 374, '#6b4630', 3.4);
  line(g, 308, 390, 332, 372, '#6b4630', 3.4);
  circle(g, 292, 390, 2.4, '#33506b'); circle(g, 292, 400, 2.4, '#33506b');
  const scarf = on.has(1) ? '#2ec4b6' : '#e2483d';
  rrect(g, 278, 376, 28, 9, 4, scarf);
  rrect(g, 300, 382, 9, 22, 4, scarf);

  // sled (difference: shifted along the snow)
  const sx = on.has(4) ? 118 : 168;
  line(g, sx - 34, 452, sx + 38, 452, '#8a4a2e', 4);
  line(g, sx + 38, 452, sx + 48, 442, '#8a4a2e', 4);
  for (let i = 0; i < 4; i++) rrect(g, sx - 30 + i * 18, 436, 15, 7, 2, '#c65b3f');
  line(g, sx - 24, 443, sx - 24, 452, '#6b4630', 3.4);
  line(g, sx + 26, 443, sx + 26, 452, '#6b4630', 3.4);
  rrect(g, sx - 16, 418, 34, 19, 5, '#2e7fa8');
  line(g, sx + 1, 418, sx + 1, 437, '#ffd76e', 4);

  // fence + footprints (difference: one post missing from the twin's fence)
  for (let x = 404; x <= 548; x += 24) {
    if (on.has(8) && x === 476) continue;
    rect(g, x, 404, 6, 26, '#6b4630');
    circle(g, x + 3, 402, 5, '#eaf3fc');
  }
  line(g, 404, 414, 552, 414, '#7a5236', 4);
  const fr = rng(3);
  for (let i = 0; i < 9; i++)
    ellipse(g, 330 + i * 13, 452 - i * 4 + fr() * 4, 4.5, 2.6, 'rgba(140,170,210,.65)', 0.4);
  vignette(g, 0.16);
}

function ambientObservatory(g, t) {
  const r = rng(43);
  for (let i = 0; i < 46; i++) {
    const x = (r() * PW + Math.sin(t * 0.8 + i) * 8 + PW) % PW;
    const y = ((r() * PH + t * (14 + (i % 5) * 5)) % PH);
    circle(g, x, y, 1.4 + (i % 3) * 0.7, 'rgba(255,255,255,.8)');
  }
  const a = 0.5 + 0.5 * Math.sin(t * 3);
  star(g, 392, 92, 5 + a * 2.4, 'rgba(255,250,220,.9)');
  star(g, 238, 56, 4 + (1 - a) * 2, 'rgba(255,250,220,.8)');
}

export const LEVELS = [
  {
    name: 'Harbor Dawn', sub: 'Boats, gulls and a lighthouse', time: 180,
    card: 'linear-gradient(160deg,#2e7fa8,#1f5f86)', paint: paintHarbor, ambient: ambientHarbor,
    // v2 curve 6/7/8/10: the two loudest hue swaps (lighthouse stripes,
    // sail colour) are retired; `k` is the painter switch each diff flips,
    // kept stable so retiring a diff never renumbers the painters.
    diffs: [
      { x: 352, y: 52, r: 26, label: 'a gull is missing', k: 1 },
      { x: 276, y: 250, r: 26, label: 'a window lights up', k: 2 },
      { x: 214, y: 310, r: 38, label: 'stall awning colour', k: 3 },
      { x: 445, y: 285, r: 30, label: 'the flag is gone', k: 4 },
      { x: 517, y: 292, r: 30, label: 'an extra crate', k: 5 },
      { x: 152, y: 438, r: 44, label: 'the buoy drifted', k: 7 },
    ],
  },
  {
    name: 'Rainforest Temple', sub: 'Waterfall, monkeys, old stone', time: 190,
    card: 'linear-gradient(160deg,#35703a,#24522c)', paint: paintTemple, ambient: ambientTemple,
    // parrot colour retired in v2 (pure hue, too easy at this step)
    diffs: [
      { x: 512, y: 112, r: 34, label: 'a monkey is missing', k: 1 },
      { x: 462, y: 396, r: 28, label: 'an extra mushroom', k: 2 },
      { x: 222, y: 396, r: 28, label: 'a bridge plank is gone', k: 3 },
      { x: 300, y: 186, r: 26, label: 'temple gem colour', k: 4 },
      { x: 348, y: 432, r: 30, label: 'a lily pad is missing', k: 5 },
      { x: 378, y: 326, r: 28, label: 'an orchid blooms', k: 6 },
      { x: 330, y: 112, r: 30, label: 'the lantern is gone', k: 7 },
    ],
  },
  {
    name: 'Night Market', sub: 'Lanterns, stalls and shoppers', time: 200,
    card: 'linear-gradient(160deg,#6b3f74,#43295e)', paint: paintMarket, ambient: ambientMarket,
    diffs: [
      { x: 280, y: 82, r: 30, label: 'a lantern changed colour', k: 0 },
      { x: 226, y: 295, r: 30, label: 'sign symbol', k: 1 },
      { x: 330, y: 396, r: 30, label: 'a hat is missing', k: 2 },
      { x: 328, y: 312, r: 28, label: 'an extra jar', k: 3 },
      { x: 58, y: 408, r: 34, label: 'a cat appeared', k: 4 },
      { x: 494, y: 224, r: 30, label: 'a balloon is missing', k: 5 },
      { x: 280, y: 248, r: 40, label: 'awning colour', k: 6 },
      { x: 492, y: 62, r: 36, label: 'the moon flipped', k: 7 },
    ],
  },
  {
    name: 'Snow Observatory', sub: 'Aurora, telescope, snowman', time: 210,
    card: 'linear-gradient(160deg,#35507e,#22365e)', paint: paintObservatory, ambient: ambientObservatory,
    // v2 finale is the hardest isle: +3 quiet count/presence diffs
    // (star, fence post, chimney smoke), none of them hue-only.
    diffs: [
      { x: 202, y: 218, r: 50, label: 'telescope angle', k: 0 },
      { x: 292, y: 388, r: 30, label: 'scarf colour', k: 1 },
      { x: 316, y: 350, r: 28, label: 'the owl is gone', k: 2 },
      { x: 484, y: 342, r: 28, label: 'a cabin window went dark', k: 3 },
      { x: 143, y: 436, r: 52, label: 'the sled moved', k: 4 },
      { x: 150, y: 92, r: 52, label: 'aurora colour', k: 5 },
      { x: 140, y: 84, r: 44, label: 'the comet is gone', k: 6 },
      { x: 452, y: 64, r: 24, label: 'a bright star is missing', k: 7 },
      { x: 479, y: 416, r: 26, label: 'a fence post is missing', k: 8 },
      { x: 500, y: 242, r: 30, label: 'the chimney smoke is gone', k: 9 },
    ],
  },
];
