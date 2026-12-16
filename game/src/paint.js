// Shared painting helpers. Every scene is drawn procedurally on canvas with a
// seeded RNG, so the left and right panels are pixel-identical except for the
// deliberate differences the level painter switches on.

export const PW = 560; // panel width  (logical px)
export const PH = 470; // panel height (logical px)

// Deterministic RNG (mulberry32): same seed -> same texture in both panels.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function sky(g, stops) {
  const gr = g.createLinearGradient(0, 0, 0, PH);
  for (const [at, col] of stops) gr.addColorStop(at, col);
  g.fillStyle = gr;
  g.fillRect(0, 0, PW, PH);
}

export function circle(g, x, y, r, col) {
  g.fillStyle = col;
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
}

export function ellipse(g, x, y, rx, ry, col, rot = 0) {
  g.fillStyle = col;
  g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); g.fill();
}

export function rect(g, x, y, w, h, col) {
  g.fillStyle = col;
  g.fillRect(x, y, w, h);
}

export function rrect(g, x, y, w, h, r, col) {
  g.fillStyle = col;
  g.beginPath(); g.roundRect(x, y, w, h, r); g.fill();
}

export function poly(g, pts, col) {
  g.fillStyle = col;
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.closePath(); g.fill();
}

export function line(g, x1, y1, x2, y2, col, w = 2) {
  g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
}

export function cloud(g, x, y, s, col) {
  ellipse(g, x, y, 34 * s, 15 * s, col);
  ellipse(g, x - 26 * s, y + 5 * s, 24 * s, 12 * s, col);
  ellipse(g, x + 28 * s, y + 5 * s, 26 * s, 12 * s, col);
  ellipse(g, x + 2 * s, y - 9 * s, 24 * s, 14 * s, col);
}

export function bird(g, x, y, s, col) {
  g.strokeStyle = col; g.lineWidth = 2.4 * s; g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x - 11 * s, y);
  g.quadraticCurveTo(x - 4 * s, y - 7 * s, x, y);
  g.quadraticCurveTo(x + 4 * s, y - 7 * s, x + 11 * s, y);
  g.stroke();
}

export function star(g, x, y, r, col) {
  g.fillStyle = col;
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
  }
  g.closePath(); g.fill();
}

// A little standing person: head, body, legs; optional hat colour.
export function person(g, x, y, s, shirt, pants, skin = '#f2c49b', hat = null) {
  line(g, x - 4 * s, y - 16 * s, x - 5 * s, y, pants, 5 * s);
  line(g, x + 4 * s, y - 16 * s, x + 5 * s, y, pants, 5 * s);
  rrect(g, x - 7 * s, y - 34 * s, 14 * s, 20 * s, 5 * s, shirt);
  line(g, x - 7 * s, y - 30 * s, x - 12 * s, y - 18 * s, shirt, 4.5 * s);
  line(g, x + 7 * s, y - 30 * s, x + 12 * s, y - 18 * s, shirt, 4.5 * s);
  circle(g, x, y - 42 * s, 8 * s, skin);
  if (hat) {
    ellipse(g, x, y - 48 * s, 11 * s, 3.4 * s, hat);
    rrect(g, x - 7 * s, y - 56 * s, 14 * s, 9 * s, 3 * s, hat);
  } else {
    g.fillStyle = '#4a3220';
    g.beginPath(); g.arc(x, y - 44 * s, 8 * s, Math.PI, Math.PI * 2); g.fill();
  }
}

// Round leafy tree with a textured canopy.
export function tree(g, x, y, s, greens, seed) {
  const r = rng(seed);
  rect(g, x - 4 * s, y - 34 * s, 8 * s, 34 * s, '#6b4630');
  for (let i = 0; i < 9; i++) {
    const a = r() * Math.PI * 2, d = r() * 20 * s;
    circle(g, x + Math.cos(a) * d, y - 52 * s + Math.sin(a) * d * 0.7,
      (15 + r() * 11) * s, greens[i % greens.length]);
  }
}

// Pine tree with layered branches; snow dusting optional.
export function pine(g, x, y, s, col, snowCol = null) {
  rect(g, x - 3 * s, y - 14 * s, 6 * s, 14 * s, '#5a3d28');
  for (let i = 0; i < 3; i++) {
    const w = (30 - i * 7) * s, top = y - (66 - i * 20) * s, bot = y - (26 - i * 16) * s;
    poly(g, [[x - w, bot], [x + w, bot], [x, top]], col);
    if (snowCol) poly(g, [[x - w * 0.55, bot - (bot - top) * 0.45],
      [x + w * 0.55, bot - (bot - top) * 0.45], [x, top]], snowCol);
  }
}

// Speckle texture inside a horizontal band (sand, grass, snow, stone).
export function speckle(g, seed, y0, y1, n, cols, rMax = 2.2) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    circle(g, r() * PW, y0 + r() * (y1 - y0), 0.8 + r() * rMax, cols[i % cols.length]);
  }
}

// Soft vignette so panels feel like framed pictures, not flat fills.
export function vignette(g, strength = 0.16) {
  const gr = g.createRadialGradient(PW / 2, PH / 2, PH * 0.42, PW / 2, PH / 2, PH * 0.95);
  gr.addColorStop(0, 'rgba(0,0,0,0)');
  gr.addColorStop(1, `rgba(10,10,30,${strength})`);
  g.fillStyle = gr;
  g.fillRect(0, 0, PW, PH);
}
