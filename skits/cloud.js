// ── CLOUD STEPS ── what modal_app.py runs inside its containers. Also runs by itself for testing.
//   node cloud.js sound  story.json workdir                → workdir/tl.json + a.wav
//   node cloud.js part   workdir from to out.mp4           → silent piece
//   node cloud.js finish workdir callback duration piece…  → joins, uploads, reports done
//   node cloud.js all    story.json callback               → everything in one go (used when a graphics card does the drawing)
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { renderStory, joinParts } = require('./story-render');
const SECRET = process.env.RENDER_SECRET || '', W = +process.env.OUT_WIDTH || 1080, sleep = ms => new Promise(r => setTimeout(r, ms));
async function call(url, opt, tries = 5) { for (let i = 0; ; i++) { try { const r = await fetch(url, { ...opt, headers: { 'x-render-secret': SECRET, ...(opt.headers || {}) }, signal: AbortSignal.timeout(240000) }); if (r.ok) return r; throw new Error(`${r.status} ${(await r.text()).slice(0, 200)}`); } catch (e) { if (i + 1 >= tries) throw e; await sleep(4000 * 2 ** i); } } }   // Mission Control may be waking up
const json = (cb, p, body, tries) => call(`${cb}/${p}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }, tries);
const tick = (cb, progress, msg) => json(cb, 'progress', { progress, msg }, 1).catch(() => {});
async function deliver(cb, file, duration) { const names = []; for (const [f, ext] of [[file, 'mp4'], [file.replace(/\.mp4$/, '.jpg'), 'jpg']]) { const n = `${crypto.randomBytes(12).toString('hex')}.${ext}`; await call(`${cb}/file/${n}`, { method: 'PUT', headers: { 'Content-Type': 'application/octet-stream' }, body: fs.readFileSync(f) }); names.push(n); } await json(cb, 'done', { video: names[0], thumb: names[1], duration }); }

(async () => {
  const [, , cmd, ...a] = process.argv;
  if (cmd === 'sound') { const { tl, wav } = await renderStory(JSON.parse(fs.readFileSync(a[0])), path.join(a[1], 'v.mp4'), { soundOnly: true }); fs.writeFileSync(path.join(a[1], 'tl.json'), JSON.stringify(tl)); fs.copyFileSync(wav, path.join(a[1], 'a.wav')); console.log('FRAMES', Math.round(tl.duration * tl.fps), 'DURATION', tl.duration); }
  else if (cmd === 'part') { const r = await renderStory(null, a[3], { w: W, tl: JSON.parse(fs.readFileSync(path.join(a[0], 'tl.json'))), part: { from: +a[1], to: +a[2] } }); console.log(`piece ${a[1]}-${a[2]} in ${r.picture.toFixed(0)}s with ${r.gpu}`); }
  else if (cmd === 'finish') { const out = path.join(a[0], 'final.mp4'); await joinParts(a.slice(3), path.join(a[0], 'a.wav'), +a[2], out); await tick(a[1], 97, 'Sending it to your phone…'); await deliver(a[1], out, +a[2]); console.log('delivered', (fs.statSync(out).size / 1e6).toFixed(1), 'MB'); }
  else if (cmd === 'all') { const out = path.join(require('os').tmpdir(), `story-${Date.now()}.mp4`); await tick(a[1], 25, 'Recording the voices…'); let last = 0; const r = await renderStory(JSON.parse(fs.readFileSync(a[0])), out, { w: W, log: m => { console.log(m); const f = m.match(/^frame (\d+)\/(\d+)/); if (f) { const p = Math.round(40 + 55 * f[1] / f[2]); if (p > last) tick(a[1], last = p, `Animating… ${Math.round(100 * f[1] / f[2])}%`); } } }); await deliver(a[1], out, r.tl.duration); console.log(`delivered: sound ${r.sound.toFixed(0)}s, picture ${r.picture.toFixed(0)}s`); }
  else throw new Error('unknown step ' + cmd);
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
