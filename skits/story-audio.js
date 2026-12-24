// ── STORY SOUND ── narration, character voices, knocks, effects and a music bed, all generated here (nothing to license).
// Returns the timeline (when every line, shot, word and knock happens) and the finished stereo mix.
const fs = require('fs'), path = require('path');
const { bed, bedFor } = require('./story-music');
const SR = 24000, FPS = 30;
const CAST = { narrator: { voice: 'am_puck', speed: 1.24, pitch: 1.25, keep: 1 }, fake: { voice: 'am_michael', speed: 0.94, pitch: 0.97, room: 0.5, muffle: 1 }, monster: { voice: 'am_onyx', speed: 1.02, pitch: 0.8, room: 0.45 } };
const rand = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647 * 2 - 1;
const R = rand(4242), sin = (f, t) => Math.sin(2 * Math.PI * f * t);
const synth = (sec, fn) => Float32Array.from({ length: sec * SR | 0 }, (_, i) => fn(i / SR, i / SR / sec));
const lowpass = (a, f) => { const k = 1 - Math.exp(-2 * Math.PI * f / SR); let y = 0; return a.map(x => y += k * (x - y)); };

// room sound: short echoes plus a noise tail
function room(a, mix, sec = 0.9, dark = 2600) {
  const out = new Float32Array(a.length + sec * SR | 0); out.set(a);
  const taps = []; for (let i = 0; i < 46; i++) { const t = 0.011 + (i / 46) ** 1.4 * sec; taps.push([t * SR | 0, (R() > 0 ? 1 : -1) * Math.exp(-4.5 * t / sec) * 0.32]); }
  const wet = new Float32Array(out.length); for (const [d, g] of taps) for (let i = 0; i + d < wet.length && i < a.length; i++) wet[i + d] += a[i] * g;
  const w = lowpass(wet, dark); for (let i = 0; i < out.length; i++) out[i] += w[i] * mix; return out;
}
const pitch = (a, k) => { const n = a.length / k | 0, o = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i * k, j = x | 0; o[i] = (a[j] || 0) + ((a[j + 1] || 0) - (a[j] || 0)) * (x - j); } return o; };
const SFX = {
  knock: () => room(synth(0.3, t => (sin(168, t) * 0.9 * Math.exp(-t * 30) + sin(402, t) * 0.5 * Math.exp(-t * 48) + sin(905, t) * 0.18 * Math.exp(-t * 80) + R() * 0.7 * Math.exp(-t * 210)) * 1.1), 0.75, 0.8),
  deep: () => room(synth(0.55, t => (sin(82 - 20 * t, t) * 1.1 * Math.exp(-t * 11) + sin(196, t) * 0.5 * Math.exp(-t * 24) + R() * 0.55 * Math.exp(-t * 130))), 1, 1.5, 1500),
  hit: () => room(synth(2.0, t => Math.tanh(2.4 * sin(46 + 22 * Math.exp(-t * 9), t)) * Math.exp(-t * 2) * 0.75 + lowNoise() * 0.5 * Math.exp(-t * 5)), 0.6, 1.4, 900),
  tick: () => synth(0.05, t => (sin(2400, t) + R() * 0.5) * Math.exp(-t * 120) * 0.3),
  buzz: () => synth(0.62, t => (t % 0.36 < 0.24 ? 1 : 0) * Math.tanh(3 * sin(168, t)) * 0.3),
  lock: () => { const a = new Float32Array(SR * 0.4 | 0); for (const [o, g] of [[0, 0.5], [0.11, 0.9]]) for (let i = 0; i < SR * 0.06; i++) a[(o * SR | 0) + i] += (R() * Math.exp(-i / SR * 130) + sin(1250, i / SR) * 0.4 * Math.exp(-i / SR * 90)) * g; return room(a, 0.5, 0.5); },
  creak: () => room(synth(1.1, (t, p) => Math.tanh(4 * sin(210 + 90 * p + 25 * Math.sin(t * 19), t)) * (0.5 + 0.5 * Math.sign(Math.sin(t * (150 + 120 * p)))) * 0.2 * Math.sin(Math.PI * p)), 0.7, 1.1),
  off: () => room(synth(0.7, t => R() * Math.exp(-t * 90) * 0.5 + sin(120 * Math.exp(-t * 3), t) * 0.35 * Math.exp(-t * 5)), 0.6, 1),
  whoosh: () => { let y = 0; return synth(0.34, (t, p) => { y += (0.04 + 0.34 * Math.sin(Math.PI * p)) * (R() - y); return y * Math.sin(Math.PI * p) * 0.8; }); },
};
let ln = 0; const lowNoise = () => ln += 0.03 * (R() - ln) * 1;
// knock patterns: seconds from the start of the pattern, and whether it is the heavy monster knock
const KNOCKS = { front2: { at: [0, 0.2], rel: 'end' }, quick2: { at: [0, 0.17], rel: 'end' }, base2: { at: [0.05, 0.4], rel: 'end' }, slow3: { at: [0.1, 0.55, 1.15], deep: [2] }, slow3b: { at: [0.1, 0.5, 0.95], deep: [0, 1, 2] }, knock3: { at: [0, 0.3, 0.66], deep: [2] }, last: { at: [0.12, 0.5, 1.75], deep: [2] } };

// music: a low drone, a slow minor music-box figure, and a heartbeat that comes in when things get tense
function music(dur, tense, stops) {
  const L = new Float32Array(dur * SR | 0), Rr = new Float32Array(L.length), bar = 2.4, notes = [[0, 440], [0.6, 523.25], [1.2, 659.25], [1.8, 622.25], [2.4, 440], [3.0, 523.25], [3.6, 698.46], [4.2, 659.25], [4.8, 349.23], [5.4, 440], [6.0, 523.25], [6.6, 493.88], [7.2, 329.63], [7.8, 415.3], [8.4, 493.88], [9.0, 415.3]];
  const roots = [110, 110, 87.31, 82.41]; let a = 0, b = 0;
  for (let i = 0; i < L.length; i++) { const t = i / SR, f = roots[Math.floor(t / bar) % 4], k = tense(t); a += f / SR; b += f * 1.006 / SR; const d = (Math.sin(6.2832 * a) + 0.6 * Math.sin(6.2832 * b) + 0.35 * Math.sin(12.566 * a) + k * 0.5 * Math.sin(6.2832 * a * 1.0595 * 2)) * 0.075 * (1 + 0.25 * Math.sin(t * 0.9)); L[i] = d; Rr[i] = d * (0.9 + 0.1 * Math.sin(t * 0.7)); }
  for (let base = 0; base < dur; base += 9.6) for (const [o, f] of notes) { const s = (base + o) * SR | 0, g = 0.07 * (1 - 0.5 * tense(base + o)), pan = 0.5 + 0.3 * Math.sin(f); for (let i = 0; i < SR * 1.5 && s + i < L.length; i++) { const t = i / SR, v = (sin(f, t) + 0.4 * sin(f * 2.01, t) * Math.exp(-t * 5) + 0.16 * sin(f * 4.1, t) * Math.exp(-t * 12)) * Math.exp(-t * 3.4) * g * Math.min(1, t * 300); L[s + i] += v * (1 - pan); Rr[s + i] += v * pan; } }
  for (let t = 0; t < dur; t += 0.82) if (tense(t) > 0.5) for (const [o, g] of [[0, 0.34], [0.2, 0.22]]) { const s = (t + o) * SR | 0; for (let i = 0; i < SR * 0.22 && s + i < L.length; i++) { const x = i / SR, v = sin(52, x) * Math.exp(-x * 17) * g; L[s + i] += v; Rr[s + i] += v; } }
  // the music drops out for a moment where silence is scarier
  for (const [s, e] of stops) for (let i = Math.max(0, (s - 0.05) * SR | 0); i < Math.min(L.length, e * SR); i++) { const t = i / SR, g = t < s ? (s - t) / 0.05 : t > e - 0.3 ? (t - e + 0.3) / 0.3 : 0; L[i] *= g; Rr[i] *= g; }
  return [L, Rr];
}

async function align(asr, a, words) {   // when each word is really spoken; falls back to an estimate when the recognizer disagrees
  const dur = a.length / SR, w = words.map(x => 1.4 + x.replace(/\W/g, '').length + (/[.!?]$/.test(x) ? 3 : /[,;]$/.test(x) ? 1.6 : 0)), tot = w.reduce((p, c) => p + c, 0); let t = 0; const est = words.map((x, i) => { const s = t; t += dur * w[i] / tot; return [s, t]; });
  try { const n = a.length * 16000 / SR | 0, b = new Float32Array(n); for (let i = 0; i < n; i++) b[i] = a[i * SR / 16000 | 0]; const r = await asr(b, { return_timestamps: 'word' }), c = r.chunks.filter(x => /\w/.test(x.text)); if (c.length === words.length) return c.map((x, i) => [Math.min(dur, x.timestamp[0]), Math.min(dur, c[i + 1]?.timestamp[0] ?? dur)]); } catch {} return est;
}

SFX.bell = () => room(synth(1.1, t => (sin(1180, t) + 0.6 * sin(1570, t) + 0.3 * sin(2960, t)) * (0.6 + 0.4 * Math.sign(sin(17, t))) * Math.exp(-t * 2.2) * 0.22), 0.4, 0.8);
SFX.step = () => room(synth(0.22, t => (sin(118, t) * 0.9 * Math.exp(-t * 34) + sin(290, t) * 0.35 * Math.exp(-t * 60) + R() * 0.45 * Math.exp(-t * 190))), 0.5, 0.5);
SFX.thud = () => room(synth(0.5, t => sin(70 + 60 * Math.exp(-t * 26), t) * 1.1 * Math.exp(-t * 12) + R() * 0.4 * Math.exp(-t * 60)), 0.4, 0.6, 1600);
SFX.click = () => room(synth(0.16, t => (R() * 0.9 * Math.exp(-t * 160) + sin(1900, t) * 0.35 * Math.exp(-t * 110))), 0.6, 0.9);
SFX.sparkle = () => synth(0.9, t => [0, 0.07, 0.14, 0.21].reduce((v, o, i) => t < o ? v : v + sin([1568, 1976, 2349, 3136][i], t - o) * Math.exp(-(t - o) * 7), 0) * 0.16);
SFX.crash = () => room(synth(0.9, t => (R() * 0.9 * Math.exp(-t * 7) + sin(140, t) * 0.6 * Math.exp(-t * 14) + sin(620, t) * 0.3 * Math.exp(-t * 9))), 0.5, 0.9, 5000);
SFX.tap = () => { const a = new Float32Array(SR * 0.5 | 0); for (const o of [0, 0.14, 0.28]) for (let i = 0; i < SR * 0.08; i++) a[(o * SR | 0) + i] += (sin(820, i / SR) * 0.6 + R() * 0.3) * Math.exp(-i / SR * 90); return a; };
// comedy sounds
SFX.boom = () => room(synth(1.7, t => Math.tanh(3.2 * sin(41 + 34 * Math.exp(-t * 11), t)) * Math.exp(-t * 2.3) * 0.95 + lowNoise() * 0.8 * Math.exp(-t * 9)), 0.75, 1.8, 700);
SFX.whistle = () => room(synth(0.75, (t, p) => (sin(2350 + 160 * Math.sign(sin(34, t)), t) * 0.5 + R() * 0.16) * Math.min(1, t * 60) * Math.min(1, (1 - p) * 9) * 0.42), 0.35, 0.7, 6000);
SFX.horn = () => synth(0.95, (t, p) => Math.tanh(2.2 * (sin(466, t) + sin(587, t) + sin(698, t))) * 0.3 * Math.min(1, t * 90) * (t < 0.12 || (t > 0.17 && t < 0.29) || t > 0.34 ? 1 : 0.05) * Math.min(1, (1 - p) * 8));
SFX.roar = () => { let a = 0, b = 0; return synth(2.6, (t, p) => { const n = R(); a += 0.16 * (n - a); b += 0.02 * (a - b); return (a - b) * 1.5 * Math.min(1, t * 5) * (1 - p) ** 0.8 * (0.85 + 0.15 * Math.sin(t * 23)); }); };
SFX.scratch = () => { let y = 0; return synth(0.42, (t, p) => { const n = R(), f = 0.1 + 0.6 * Math.abs(Math.sin(p * 9)); y += f * (n - y); return (y * 0.9 + sin(900 - 1500 * p, t) * 0.25) * Math.sin(Math.PI * p) ** 0.5 * 0.7; }); };
SFX.honk = () => room(synth(0.3, (t, p) => { const f = 330 + 60 * Math.sin(p * 3.1), s = ((t * f) % 1) * 2 - 1, q = ((t * f * 1.5) % 1) * 2 - 1; return Math.tanh(1.8 * (s + 0.6 * q)) * 0.5 * Math.min(1, t * 120) * Math.min(1, (1 - p) * 8); }), 0.3, 0.4, 3400);
SFX.cricket = () => synth(1.5, t => sin(4300, t) * (t % 0.75 < 0.32 ? Math.max(0, sin(28, t)) : 0) * 0.13);
SFX.slide = () => synth(0.8, (t, p) => sin(1500 - 620 * p * t, t) * 0.26 * Math.min(1, t * 40) * Math.min(1, (1 - p) * 8));
SFX.ding = () => synth(0.9, t => (sin(1318, t) + 0.5 * sin(2637, t)) * Math.exp(-t * 5) * 0.32);
SFX.gasp = () => { let a = 0; return synth(0.7, (t, p) => { a += (0.05 + 0.3 * p) * (R() - a); return a * Math.sin(Math.PI * p) ** 1.5 * 1.3; }); };
SFX.pop = () => synth(0.16, t => sin(380 + 2400 * t, t) * Math.exp(-t * 24) * 0.55);
const castVoice = (story, by) => story.voices?.[by]?.own || CAST[by] || (v => v ? (v.creature ? { voice: v.voice, speed: 1.02, pitch: 0.82, room: 0.45 } : { voice: v.voice, speed: 1.12 }) : CAST.narrator)(story.voices?.[by]);

async function makeAudio(story, dep, deps) {
  const tf = dep('@huggingface/transformers'); tf.env.cacheDir = path.join(deps, 'models'); const { KokoroTTS } = dep('kokoro-js');
  const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'q8', device: 'cpu' }), asr = await tf.pipeline('automatic-speech-recognition', 'onnx-community/whisper-base.en_timestamped', { dtype: 'q8' });
  let t = 0.06; const items = [], shots = [], words = [], knocks = [], stops = [];
  const put = (at, a, g, pan = 0.5) => items.push([at, a, g, pan]);
  const knock = (name, t0) => { const p = KNOCKS[name]; p.at.forEach((o, i) => { const deep = p.deep?.includes(i); put(t0 + o, deep ? SFX.deep() : SFX.knock(), deep ? 0.95 : 0.62); knocks.push({ t: +(t0 + o).toFixed(3), deep: !!deep, name }); }); return p.at.at(-1); };
  for (const [li, ln] of story.lines.entries()) {
    const t0 = t; let say = [];
    if (ln.before) { const d = knock(ln.before[0], t + 0.02); t += d + 0.3; }
    if (ln.say) {
      const c = castVoice(story, ln.by), raw = (await tts.generate(ln.say, { voice: c.voice, speed: (ln.speed || c.speed) / (c.keep ? c.pitch : 1) })).audio; let s = 0, e = raw.length - 1; while (s < e && Math.abs(raw[s]) < 0.0015) s++; while (e > s && Math.abs(raw[e]) < 0.006) e--;
      let a = raw.slice(Math.max(0, s - 2200), Math.min(raw.length, e + 1500)); const ws = ln.say.split(/\s+/), al = await align(asr, a, ws), k = c.pitch || 1; if (k !== 1) a = pitch(a, k);
      let top = 0.01; for (const v of a) top = Math.max(top, Math.abs(v)); a = a.map(v => v / top * 0.82); const d = a.length / SR; if (c.muffle) a = lowpass(a, 1500).map(v => v * 1.5); if (c.room) a = room(a, c.room);
      if (!story.mute) put(t, a, ln.by === 'narrator' ? 1 : 0.95); say = al.map(([x, y], i) => [t + x / k, t + y / k, ws[i]]); words.push(...say.map(([x, y, w], i) => ({ s: +x.toFixed(3), e: +y.toFixed(3), w, by: ln.by, hot: (ln.accent || []).some(z => w.replace(/\W/g, '') === z), last: i === say.length - 1 }))); t += d;
    } else { if (ln.knocks) stops.push([t - 0.1, t + ln.hold]); if (ln.knocks) knock(ln.knocks[0], t); t += ln.hold; }
    if (ln.say && ln.knocks) { const p = KNOCKS[ln.knocks[0]]; knock(ln.knocks[0], t - 0.02); t += p.at.at(-1) + (ln.by === 'narrator' ? 0.16 : 0); }
    for (const [n, w] of ln.sfx || []) put(say[w][0], SFX[n](), 0.8); if (ln.hit) put(say.at(-1)[0], SFX.hit(), 0.8);
    t += (ln.after || 0) + (ln.gap ?? 0.03); t = Math.round(t * FPS) / FPS;
    const starts = ln.shots.map((s, i) => i === 0 ? (li ? t0 : 0) : s.w != null ? say[s.w][0] - 0.05 : t0 + s.at);
    ln.shots.forEach((s, i) => { const a = Math.round(starts[i] * FPS) / FPS, b = i + 1 < starts.length ? Math.round(starts[i + 1] * FPS) / FPS : t; shots.push({ ...s, t0: a, t1: b, line: li }); if (s.place !== shots.at(-2)?.place) put(Math.max(0, a - 0.14), SFX.whoosh(), 0.28); if (s.mood === 'red' && !s.quiet && shots.at(-2)?.mood !== 'red') put(a, SFX.hit(), 0.6); for (const [o, , bad] of s.pops || []) put(a + o, bad ? SFX.hit() : SFX.step(), bad ? 0.75 : 0.6); if (s.snd && SFX[s.snd]) put(a + 0.05, SFX[s.snd](), 0.6); if ((s.who || []).some(o => o.do === 'drop')) put(a + 0.4, SFX.thud(), 0.8); if ((s.fx || []).includes('beams') && !(shots.at(-2)?.fx || []).includes('beams')) { for (let z = 0; z < 3; z++) put(a + z * 0.16, SFX.click(), 0.9); put(a, SFX.hit(), 0.5); } });
  }
  const dur = t, tA = shots.find(s => s.clock)?.t0 ?? dur * 0.4, tB = shots.filter(s => s.mood === 'black').at(-1)?.t1 ?? dur * 0.8, tense = x => x > tA && x < tB ? Math.min(1, (x - tA) / 8) : 0;
  const caught = shots.find(s => (s.fx || []).includes('beams'))?.t0 ?? dur * 0.6, lastSay = words.length ? words[words.map(w => !!w.last).lastIndexOf(true, words.length - 2) + 1].s : dur, kind = bedFor(story), [L, Rr] = kind ? bed(kind, dur, { drops: [[Math.max(0, lastSay - 0.42), lastSay]] }) : music(dur, story.world ? x => x > caught - 6 ? Math.min(1, (x - caught + 6) / 8) * (x < dur * 0.88 ? 1 : 0) : 0 : tense, stops), N = dur * SR | 0, duck = new Float32Array(N).fill(1); for (const w of words) for (let i = Math.max(0, (w.s - 0.05) * SR | 0); i < Math.min(N, (w.e + 0.1) * SR); i++) duck[i] = 0.62;
  for (let i = 1; i < N; i++) duck[i] = duck[i - 1] + (duck[i] - duck[i - 1]) * 0.0008; for (let i = 0; i < N; i++) { L[i] *= duck[i]; Rr[i] *= duck[i]; }
  // the place itself makes a sound, so a pause is never dead air: a crowd in the stadium, air in a room, wind outside
  if (story.world?.show) { let y = 0, z = 0; const amb = { stadium: [0.12, 0.012, 0.12], lot: [0.03, 0.004, 0.1], outside: [0.03, 0.004, 0.07], street: [0.03, 0.004, 0.07], space: [0.008, 0.0005, 0.16] }; let si = 0, lv = 0; for (let i = 0; i < N; i++) { const t2 = i / SR; while (si < shots.length - 1 && t2 >= shots[si].t1) si++; const q = amb[shots[si].place] || [0.02, 0.002, 0.05], n = R(); y += q[0] * (n - y); z += q[1] * (y - z); lv += 0.0004 * (q[2] - lv); const v = (y - z) * lv * (1 + 0.25 * Math.sin(t2 * 0.8)); L[i] += v; Rr[i] += v * 0.93; } }
  for (const [at, a, g, pan] of items) { const o = at * SR | 0; for (let i = 0; i < a.length && o + i < N; i++) if (o + i >= 0) { L[o + i] += a[i] * g * Math.min(1, 2 * (1 - pan)); Rr[o + i] += a[i] * g * Math.min(1, 2 * pan); } }
  return { timeline: { fps: FPS, clock: story.clock, duration: dur, shots, words, knocks, cast: story.cast || [], world: story.world || null, names: story.names || [], cta: story.cta !== false, creatures: Object.keys(story.voices || {}).filter(k => story.voices[k].creature) }, L: L.map(Math.tanh), R: Rr.map(Math.tanh) };
}
function wav(file, L, R2) { const n = L.length, b = Buffer.alloc(44 + n * 4); b.write('RIFF'); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40); for (let i = 0; i < n; i++) { b.writeInt16LE(Math.round(L[i] * 32000), 44 + i * 4); b.writeInt16LE(Math.round(R2[i] * 32000), 46 + i * 4); } fs.writeFileSync(file, b); }
module.exports = { makeAudio, wav, FPS, SR };
