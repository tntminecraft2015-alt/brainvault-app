// ── STORY → MP4 ── node story-render.js stories/knocks.js out.mp4 [--w 1080] [--stills dir] [--keep-audio]
const fs = require('fs'), path = require('path'), http = require('http');
const { spawn } = require('child_process'), { makeAudio, wav } = require('./story-audio');
// where node_modules, fonts and voice models live: next to this file in the cloud, outside OneDrive on the PC
const DEPS = process.env.SKITS_DEPS || (process.platform === 'win32' ? path.join(process.env.LOCALAPPDATA || '', 'brainclips-skits') : __dirname);
const dep = require('module').createRequire(path.join(DEPS, 'package.json')), FFMPEG = process.env.FFMPEG_PATH || dep('ffmpeg-static');
function ffmpeg(args, cwd) { const p = spawn(FFMPEG, ['-y', '-v', 'error', ...args], { cwd, stdio: ['pipe', 'ignore', 'pipe'] }); let err = ''; p.setMaxListeners(0); p.stderr.on('data', d => { err = (err + d).slice(-2000); }); p.stdin.on('error', () => {}); p.done = new Promise((ok, no) => { p.on('error', no); p.on('close', c => c === 0 ? ok() : no(new Error(`ffmpeg ${c}: ${err}`))); }); p.done.catch(() => {}); return p; }
const CHROME = process.env.CHROME_PATH || (process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome');

/** part: { from, to } draws only those frames, silent (the pieces are joined with joinParts). soundOnly stops after the sound. */
async function renderStory(story, out, { w = 1080, stills = null, keepAudio = false, soundOnly = false, part = null, tl: given = null, log = console.log } = {}) {
  const T0 = Date.now(), h = Math.round(w * 16 / 9 / 2) * 2, work = path.resolve(out).replace(/\.mp4$/, '') + '.work'; fs.mkdirSync(work, { recursive: true });
  const tlf = path.join(work, 'tl.json'); let tl;
  if (given) tl = given;
  else if (keepAudio && fs.existsSync(tlf)) { tl = JSON.parse(fs.readFileSync(tlf)); let i = 0; for (const ln of story.lines) for (const s of ln.shots) { const o = tl.shots[i]; tl.shots[i++] = { ...s, t0: o.t0, t1: o.t1, line: o.line }; } }   // new pictures, same sound
  else { const a = await makeAudio(story, dep, DEPS); wav(path.join(work, 'a.wav'), a.L, a.R); tl = a.timeline; fs.writeFileSync(tlf, JSON.stringify(tl)); }
  const tA = Date.now(); log(`sound ${((tA - T0) / 1000).toFixed(0)}s · ${tl.duration.toFixed(1)}s long · ${tl.shots.length} shots`);
  if (soundOnly) return { tl, wav: path.join(work, 'a.wav') };
  const roots = { '/three/': path.join(DEPS, 'node_modules', 'three'), '/fonts/': path.join(DEPS, 'fonts') }; let onFrame;
  const srv = http.createServer((q, r) => { const u = new URL(q.url, 'http://x').pathname; if (u === '/favicon.ico') { r.writeHead(204); return r.end(); } if (u === '/frame') { const p = []; q.on('data', d => p.push(d)); q.on('end', async () => { await onFrame(Buffer.concat(p)); r.end('ok'); }); return; }
    let f = u === '/story.html' ? path.join(__dirname, 'story.html') : null; for (const k in roots) if (u.startsWith(k)) { const z = path.join(roots[k], path.normalize(decodeURIComponent(u.slice(k.length)))); if (z.startsWith(roots[k])) f = z; } if (!f || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.setHeader('Content-Type', f.endsWith('.js') ? 'text/javascript' : f.endsWith('.ttf') ? 'font/ttf' : 'text/html'); fs.createReadStream(f).pipe(r); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); let b, ff;
  try {
    b = await dep('puppeteer-core').launch({ executablePath: CHROME, headless: true, protocolTimeout: 600000, args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', ...(process.env.CHROME_FLAGS ? process.env.CHROME_FLAGS.split(' ') : process.platform === 'win32' ? ['--use-angle=d3d11'] : ['--no-sandbox', '--use-angle=swiftshader'])] }); const pg = await b.newPage(), errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => m.type() === 'error' && errs.push(m.text())); const chk = () => { if (errs.length) throw new Error(errs[0]); };
    await pg.goto(`http://127.0.0.1:${srv.address().port}/story.html?w=${w}&h=${h}`); await pg.waitForFunction('window.ready===true', { timeout: 60000 }).catch(() => { throw new Error('stage did not load: ' + errs.join(' | ')); }); await pg.evaluate(t => window.load(t), tl); chk();
    const gpu = await pg.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'), e = g?.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unknown'; }); log(`drawing with ${gpu}`);
    if (stills) { fs.mkdirSync(stills, { recursive: true }); for (const [i, s] of tl.shots.entries()) { onFrame = x => fs.writeFileSync(path.join(stills, `s${String(i).padStart(2, '0')}.jpg`), x); await pg.evaluate(f => window.shoot(f, 0.85), Math.floor((s.t0 + (s.t1 - s.t0) * 0.55) * tl.fps)); chk(); } return { tl }; }
    const N = Math.round(tl.duration * tl.fps), f0 = part ? part.from : 0, f1 = part ? Math.min(N, part.to) : N; ff = ffmpeg(part ? ['-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(tl.fps), '-i', '-', '-an', '-c:v', 'libx264', '-preset', 'fast', '-crf', '18', '-pix_fmt', 'yuv420p', '-color_range', 'tv', path.resolve(out)] : ['-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(tl.fps), '-i', '-', '-i', 'a.wav', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-t', String(tl.duration), '-movflags', '+faststart', path.resolve(out)], work);
    onFrame = x => ff.stdin.write(x) ? null : new Promise(r => { ff.stdin.once('drain', r); ff.once('close', r); }); for (let f = f0; f < f1; f++) { await pg.evaluate(n => window.shoot(n), f); chk(); if ((f - f0) % 150 === 0) log(`frame ${f}/${N}`); } ff.stdin.end(); await ff.done; ff = null; if (part) return { tl, gpu, picture: (Date.now() - tA) / 1000 };
    const t = ffmpeg(['-ss', '1.2', '-i', path.resolve(out), '-frames:v', '1', '-vf', 'scale=540:-2', path.resolve(out).replace(/\.mp4$/, '.jpg')]); t.stdin.end(); await t.done; return { tl, picture: (Date.now() - tA) / 1000, sound: (tA - T0) / 1000 };
  } finally { await b?.close().catch(() => {}); ff?.kill(); srv.close(); }
}
// silent pieces + sound -> the finished video and its thumbnail
async function joinParts(parts, wavFile, duration, out) {
  const list = out.replace(/\.mp4$/, '.txt'); fs.writeFileSync(list, parts.map(p => `file '${path.resolve(p).replace(/\\/g, '/')}'`).join('\n'));
  let p = ffmpeg(['-f', 'concat', '-safe', '0', '-i', path.resolve(list), '-i', path.resolve(wavFile), '-map', '0:v', '-map', '1:a', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-t', String(duration), '-movflags', '+faststart', path.resolve(out)]); p.stdin.end(); await p.done;
  p = ffmpeg(['-ss', '1.2', '-i', path.resolve(out), '-frames:v', '1', '-vf', 'scale=540:-2', path.resolve(out).replace(/\.mp4$/, '.jpg')]); p.stdin.end(); await p.done;
}
module.exports = { renderStory, joinParts };
if (require.main === module) { const [, , s, o, ...r] = process.argv, v = k => { const i = r.indexOf(k); return i >= 0 ? r[i + 1] : null; }; renderStory(require(path.resolve(s)), o, { w: +(v('--w') || 1080), stills: v('--stills'), keepAudio: r.includes('--keep-audio') }).then(x => { if (x.picture) console.log(`sound ${x.sound.toFixed(0)}s, picture ${x.picture.toFixed(0)}s`); process.exit(0); }).catch(e => { console.error(e); process.exit(1); }); }
