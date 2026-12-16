// Tiny WebAudio synth: no audio files, everything is oscillators.
let ctx = null;

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, t0, dur, type = 'sine', vol = 0.16, slideTo = null) {
  const a = ac();
  if (!a) return;
  const o = a.createOscillator();
  const gn = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, a.currentTime + t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, a.currentTime + t0 + dur);
  gn.gain.setValueAtTime(0, a.currentTime + t0);
  gn.gain.linearRampToValueAtTime(vol, a.currentTime + t0 + 0.012);
  gn.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + t0 + dur);
  o.connect(gn).connect(a.destination);
  o.start(a.currentTime + t0);
  o.stop(a.currentTime + t0 + dur + 0.05);
}

export const sfx = {
  found(combo = 1) {
    const base = 660 + Math.min(combo, 6) * 60;
    tone(base, 0, 0.16, 'triangle', 0.2);
    tone(base * 1.5, 0.07, 0.22, 'triangle', 0.18);
  },
  wrong() { tone(180, 0, 0.22, 'sawtooth', 0.07, 120); },
  hint() { tone(980, 0, 0.3, 'sine', 0.12, 1420); },
  click() { tone(520, 0, 0.07, 'triangle', 0.1); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.34, 'triangle', 0.18)); },
  lose() { [392, 330, 262].forEach((f, i) => tone(f, i * 0.18, 0.36, 'triangle', 0.14)); },
};
