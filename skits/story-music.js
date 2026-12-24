// ── MUSIC ── original beds, played by code, so nothing can be claimed or muted. Four feels:
//   dream = the wobbly toy-synth loop this kind of story is known for (our own tune), hype = drumline and brass for NFL,
//   curious = plucks and finger snaps for explainers, and creepy stories keep the drone in story-audio.js.
// bed(kind, dur, { drops }) → [left, right] at 24 kHz. drops = [[from, to]] where everything stops, so a punchline lands in silence.
const SR = 24000, TAU = Math.PI * 2, hz = n => 440 * 2 ** ((n - 69) / 12);
const KINDS = {
  // cowbell and sliding low end, the "let him cook" feel
  phonk: { bpm: 132, gain: 0.62, swing: 0, chords: [[45, 52, 57], [45, 52, 57], [41, 48, 53], [43, 50, 55]], tune: [69, 0, 69, 72, 0, 69, 0, 76, 0, 75, 0, 72, 69, 0, 67, 0, 69, 0, 69, 72, 0, 69, 0, 79, 0, 76, 0, 75, 72, 0, 69, 0] },
  // round four-on-the-floor bass, the funky house feel
  house: { bpm: 126, gain: 0.6, swing: 0.08, chords: [[57, 60, 64, 67], [57, 60, 64, 67], [62, 65, 69, 72], [55, 59, 62, 65]], tune: [0, 0, 33, 0, 0, 36, 0, 33, 0, 0, 33, 45, 0, 43, 40, 0, 0, 0, 33, 0, 0, 36, 0, 38, 0, 40, 0, 38, 36, 0, 31, 0] },
  dream: { bpm: 104, gain: 0.95, swing: 0.1, chords: [[57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65], [52, 55, 59, 62]], tune: [76, 0, 72, 74, 0, 71, 0, 69, 72, 0, 69, 0, 67, 0, 69, 0, 74, 0, 71, 0, 67, 0, 71, 74, 71, 0, 67, 0, 64, 0, 0, 0] },
  hype: { bpm: 142, gain: 0.6, swing: 0, chords: [[50, 57, 62], [50, 57, 62], [46, 53, 58], [48, 55, 60]], tune: [74, 0, 0, 74, 0, 0, 77, 0, 74, 0, 72, 0, 74, 0, 0, 0, 70, 0, 0, 70, 0, 0, 74, 0, 72, 0, 70, 0, 72, 0, 76, 0] },
  curious: { bpm: 112, gain: 0.95, swing: 0.14, chords: [[60, 64, 67, 71], [57, 60, 64, 67], [62, 65, 69, 72], [55, 59, 62, 65]], tune: [79, 0, 76, 0, 0, 74, 76, 0, 72, 0, 0, 0, 71, 0, 72, 0, 77, 0, 74, 0, 0, 72, 74, 0, 71, 0, 0, 0, 67, 0, 0, 0] },
};
function bed(kind, dur, { drops = [] } = {}) {
  if (kind === 'none') return [new Float32Array(Math.ceil(dur * SR)), new Float32Array(Math.ceil(dur * SR))];   // the owner adds a song in the app
  const K = KINDS[kind] || KINDS.dream, N = Math.ceil(dur * SR), L = new Float32Array(N), Q = new Float32Array(N), st = 60 / K.bpm / 4, end = dur; let q = 77; const rn = () => (q = (q * 16807) % 2147483647) / 2147483647 * 2 - 1;
  const add = (t0, len, pan, g, f) => { const o = t0 * SR | 0, n = Math.min(N - o, len * SR | 0), a = g * Math.min(1, 2 * (1 - pan)), b = g * Math.min(1, 2 * pan); for (let i = 0; i < n; i++) { const v = f(i / SR, i / n); L[o + i] += v * a; Q[o + i] += v * b; } };
  const toy = (t0, n, g, pan) => { const f = hz(n); let p = 0, p2 = 0; add(t0, 0.55, pan, g, t => { const w = 1 + 0.006 * Math.sin(TAU * 5.2 * t); p += f * w / SR; p2 += f * 2.003 * w / SR; return (Math.sin(TAU * p) + 0.35 * Math.sin(TAU * p * 3) + 0.4 * Math.sin(TAU * p2)) * Math.exp(-t * 6) * Math.min(1, t * 300); }); };
  const pluck = (t0, n, g, pan) => { const f = hz(n); add(t0, 0.4, pan, g, t => (Math.sin(TAU * f * t) + 0.5 * Math.sin(TAU * f * 2 * t) * Math.exp(-t * 10) + 0.25 * Math.sin(TAU * f * 4 * t) * Math.exp(-t * 22)) * Math.exp(-t * 11) * Math.min(1, t * 500)); };
  const brass = (t0, n, g, pan, len = 0.3) => { const f = hz(n); let y = 0; add(t0, len + 0.12, pan, g, t => { let v = 0; for (let h = 1; h < 8; h++) v += Math.sin(TAU * f * h * t + h) / h * Math.min(1, t * 60 / h); y += 0.45 * (v - y); return y * Math.min(1, t * 80) * Math.min(1, Math.max(0, (len + 0.12 - t) / 0.12)); }); };
  const pad = (t0, n, g, len) => { const f = hz(n); add(t0, len, 0.5, g, (t, k) => (Math.sin(TAU * f * t) + Math.sin(TAU * f * 1.005 * t) + 0.3 * Math.sin(TAU * f * 2 * t)) * Math.min(1, t * 6) * Math.min(1, (1 - k) * 6)); };
  const bass = (t0, n, g, len) => { const f = hz(n); add(t0, len, 0.5, g, (t, k) => Math.tanh(1.6 * Math.sin(TAU * f * t)) * Math.min(1, t * 150) * Math.exp(-t * 2.2) * Math.min(1, (1 - k) * 12)); };
  const kick = (t0, g) => { let p = 0; add(t0, 0.28, 0.5, g, t => { p += (48 + 120 * Math.exp(-t * 34)) / SR; return Math.sin(TAU * p) * Math.exp(-t * 11); }); };
  const snare = (t0, g, tight = 1) => { let y = 0; add(t0, 0.2, 0.5, g, t => { const n = rn(); y += 0.5 * (n - y); return (n - y) * Math.exp(-t * 26 * tight) * 0.9 + Math.sin(TAU * 196 * t) * Math.exp(-t * 34) * 0.5; }); };
  const hat = (t0, g, pan) => { let y = 0; add(t0, 0.05, pan, g, t => { const n = rn(); y += 0.75 * (n - y); return (n - y) * Math.exp(-t * 95); }); };
  const bell = (t0, n, g, pan) => { const f = hz(n); add(t0, 0.3, pan, g, t => Math.tanh(2.2 * (Math.sign(Math.sin(TAU * f * t)) * 0.4 + Math.sign(Math.sin(TAU * f * 1.48 * t)) * 0.32)) * Math.exp(-t * 13) * Math.min(1, t * 700)); };
  const slide = (t0, n, g, len) => { let p = 0; const f = hz(n); add(t0, len, 0.5, g, (t, k) => { p += f * (1 + 0.6 * Math.exp(-t * 16)) / SR; return Math.tanh(2.6 * Math.sin(TAU * p)) * Math.exp(-t * 2.4) * Math.min(1, (1 - k) * 14); }); };
  const stab = (t0, c, g) => { for (const n of c) { const f = hz(n); let y = 0; add(t0, 0.22, 0.5, g, t => { const v = ((t * f) % 1) * 2 - 1 + ((t * f * 1.007) % 1) * 2 - 1; y += (0.08 + 0.3 * Math.exp(-t * 20)) * (v - y); return y * Math.exp(-t * 12) * Math.min(1, t * 400); }); } };
  const snap = (t0, g) => add(t0, 0.09, 0.62, g, t => (rn() * 0.5 + Math.sin(TAU * 1750 * t)) * Math.exp(-t * 70));
  for (let s = 0, t = 0; t < end - 0.1; s++, t = s * st + (s % 2 ? st * K.swing * 2 : 0)) {
    const bar = s >> 4, b = s % 16, c = K.chords[bar % 4], n = K.tune[s % 32], full = bar >= 1 && t < end - 1.2, lift = bar % 8 >= 4 ? 1 : 0;
    if (kind === 'phonk') {
      if (n && (bar % 4 < 3 || b < 12)) bell(t, n, lift ? 0.1 : 0.075, 0.45); if (b === 0 || b === 6 || b === 11) slide(t, c[0] - 12, 0.3, st * (b === 0 ? 5 : 4)); if (b === 0) pad(t, c[1], 0.014, st * 16);
      if (full) { if (b === 0 || b === 6 || b === 8 || b === 11) kick(t, 0.44); if (b === 4 || b === 12) { snare(t, 0.3); snap(t, 0.1); } hat(t, b % 2 ? 0.05 : 0.09, 0.62); if (bar % 4 === 3 && b >= 12) { hat(t, 0.1, 0.4); hat(t + st / 2, 0.08, 0.6); } }
    } else if (kind === 'house') {
      if (n) slide(t, n, 0.26, st * 1.8); if (b === 3 || b === 6 || b === 11 || (lift && b === 14)) stab(t, c, 0.05);
      if (full || bar < 1) { if (b % 4 === 0) kick(t, 0.42); } if (full) { if (b === 4 || b === 12) { snap(t, 0.16); snare(t, 0.13); } if (b % 4 === 2) hat(t, 0.16, 0.6); else hat(t, 0.035, 0.4); }
    } else if (kind === 'hype') {
      if (n) { brass(t, n, 0.07, 0.42); if (lift) brass(t, n - 12, 0.06, 0.6); } if (b === 0) { pad(t, c[0], 0.02, st * 16); bass(t, c[0] - 12, 0.2, st * 6); } if (b === 6 || b === 11) bass(t, c[0] - 12, 0.16, st * 3);
      if (full) { if ([0, 3, 6, 10].includes(b)) kick(t, 0.42); if (b === 4 || b === 12) snare(t, 0.3); else if ([2, 7, 9, 14, 15].includes(b)) snare(t, 0.09, 1.6); if (bar % 4 === 3 && b > 11) snare(t, 0.1 + (b - 11) * 0.035, 1.4); hat(t, b % 4 === 2 ? 0.12 : 0.05, 0.35); }
    } else if (kind === 'curious') {
      if (n) pluck(t, n, 0.13, 0.4); if (b % 4 === 2) for (const x of c.slice(1)) pluck(t, x, 0.045, 0.62); if (b === 0) { pad(t, c[0], 0.018, st * 16); bass(t, c[0] - 24, 0.2, st * 4); } if (b === 8 || b === 14) bass(t, c[b === 8 ? 2 : 0] - 24, 0.15, st * 3);
      if (full) { if (b === 0 || b === 10) kick(t, 0.32); if (b === 4 || b === 12) snap(t, 0.2); hat(t, b % 2 ? 0.03 : 0.06, 0.7); }
    } else {
      if (n) { toy(t, n, 0.075, 0.38); toy(t + st * 3, n, 0.022, 0.72); } if (b === 0) { for (const x of c) pad(t, x, 0.013, st * 16.5); bass(t, c[0] - 24, 0.22, st * 7); } if (b === 10) bass(t, c[0] - 12, 0.13, st * 4); if (lift && b % 4 === 0) toy(t, c[(b / 4) % c.length] + 12, 0.03, 0.66);
      if (full) { if (b === 0 || b === 7 || b === 10) kick(t, 0.34); if (b === 4 || b === 12) snare(t, 0.17); if (b % 2 === 0) hat(t, b % 4 ? 0.075 : 0.045, 0.6); }
    }
  }
  for (let i = 0; i < N; i++) { const t = i / SR; let g = K.gain * Math.min(1, (dur - t) / 0.5); for (const [a, b] of drops) if (t > a - 0.03 && t < b + 0.02) g *= t < a ? (a - t) / 0.03 : t > b ? (t - b) / 0.02 : 0; L[i] = Math.tanh(L[i] * 1.15) * g; Q[i] = Math.tanh(Q[i] * 1.15) * g; }
  return [L, Q];
}
/** Which bed a story gets, or null to keep the creepy drone. */
const bedFor = s => s.music === 'none' ? 'none' : s.music && KINDS[s.music] ? s.music : s.world?.show === 'nfl' ? 'phonk' : s.world?.show ? 'house' : s.world && s.tone !== 'creepy' ? 'dream' : null;
module.exports = { bed, bedFor, KINDS, SR };
