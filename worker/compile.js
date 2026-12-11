// ── WEEKLY COMPILATION: join story videos, upload the result to YouTube ─────────
// Mission Control (stories.js) picks the week's posted stories and sends their file names, the YouTube title/description
// and a fresh upload token to POST /compile. This always-on worker does the work, because the free web service falls
// asleep after 15 quiet minutes and could stop a long upload halfway. Kept separate from worker.js so it can be tested alone.
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');

const FFMPEG = process.env.FFMPEG || 'ffmpeg';
function ff(args, timeoutMs) {
  return new Promise((ok, no) => {
    const p = spawn(FFMPEG, args); let tail = '';
    const t = setTimeout(() => p.kill('SIGKILL'), timeoutMs);
    p.stderr.on('data', d => { tail = (tail + d).slice(-1500); });
    p.on('error', no); p.on('close', c => { clearTimeout(t); c === 0 ? ok() : no(new Error(`ffmpeg ${c}: ${tail.trim().split('\n').pop()}`)); });
  });
}

/** Joins mp4 files back to back into `out`. The stories all come from the same renderer, so a straight copy (seconds) normally
 *  works; if it doesn't, everything is re-encoded to the stories' own format (1080x1920, 30 fps). */
async function joinVideos(files, out) {
  const list = out + '.txt';
  fs.writeFileSync(list, files.map(f => `file '${f.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n'));
  try {
    try { await ff(['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', out], 10 * 60e3); return 'copy'; }
    catch (e) {
      console.log(`compilation: straight join failed (${e.message}), re-encoding`);
      await ff(['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-vf', 'scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2,fps=30', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-movflags', '+faststart', out], 50 * 60e3);
      return 'encode';
    }
  } finally { fs.rmSync(list, { force: true }); }
}

/** Uploads a file to YouTube with a resumable upload, streamed from disk. meta = { snippet, status }. Returns { id, privacy }. */
async function uploadToYoutube(file, meta, token, base = 'https://www.googleapis.com') {
  const size = fs.statSync(file).size;
  const init = await fetch(`${base}/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status`, {
    method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Length': String(size), 'X-Upload-Content-Type': 'video/mp4' }, body: JSON.stringify(meta) });
  if (!init.ok) { const e = await init.json().catch(() => ({})); throw new Error(e.error?.errors?.[0]?.reason === 'quotaExceeded' ? 'YouTube\'s daily upload limit is used up. It will try again later.' : `YouTube refused the upload (${e.error?.message || init.status})`); }
  const up = await fetch(init.headers.get('location'), { method: 'PUT', headers: { 'Content-Type': 'video/mp4', 'Content-Length': String(size) }, body: fs.createReadStream(file), duplex: 'half', signal: AbortSignal.timeout(45 * 60e3) });
  const v = await up.json().catch(() => ({}));
  if (!up.ok || !v.id) throw new Error(`YouTube upload failed (${v.error?.message || up.status})`);
  return { id: v.id, privacy: v.status?.privacyStatus || 'public' };
}

/** POST /compile handler. `deps` = { secretOk, dirs, ensureSpace, callServer }. One at a time; the answer comes back by callback. */
function mountCompile(app, { secretOk, dirs, ensureSpace, callServer }) {
  let running = null;
  app.post('/compile', (req, res) => {
    if (!secretOk(req.get('x-worker-secret'))) return res.status(401).json({ error: 'bad secret' });
    const b = req.body || {}, files = Array.isArray(b.files) ? b.files : [];
    if (!/^wk-[0-9a-z-]+$/.test(b.id || '') || files.length < 2 || files.length > 14 || !files.every(f => /^[a-f0-9]{24}\.mp4$/.test(f)) || typeof b.token !== 'string' || !b.meta?.snippet) return res.status(400).json({ error: 'bad compilation' });
    const missing = files.filter(f => !fs.existsSync(path.join(dirs.out, f))); if (missing.length) return res.status(410).json({ error: `${missing.length} of the videos are no longer stored`, missing });
    if (running) return res.status(409).json({ error: `already making ${running}` });
    const need = files.reduce((n, f) => n + fs.statSync(path.join(dirs.out, f)).size, 0) * 1.1 + 50e6;
    try { ensureSpace(need, 'the compilation'); } catch (e) { return res.status(507).json({ error: e.message }); }
    running = b.id; res.status(202).json({ ok: true });
    const out = path.join(dirs.out, `${b.id}.mp4`);   // in out/, where a low-disk sweep only removes files over an hour old
    (async () => {
      const t0 = Date.now(), how = await joinVideos(files.map(f => path.join(dirs.out, f)), out);
      console.log(`compilation ${b.id}: joined ${files.length} videos (${how}) in ${Math.round((Date.now() - t0) / 1000)}s, ${(fs.statSync(out).size / 1e6).toFixed(0)} MB`);
      const v = await uploadToYoutube(out, b.meta, b.token);
      console.log(`compilation ${b.id}: uploaded as ${v.id}`);
      return v;
    })().then(v => callServer('/api/clips/stories/weekly/done', { id: b.id, ytId: v.id, privacy: v.privacy }), e => { console.error(`compilation ${b.id} failed:`, e.message); return callServer('/api/clips/stories/weekly/fail', { id: b.id, error: String(e.message).slice(0, 300) }); })
      .catch(e => console.error(`compilation ${b.id}: could not report back:`, e.message))
      .finally(() => { running = null; fs.rmSync(out, { force: true }); });
  });
}

module.exports = { mountCompile, joinVideos, uploadToYoutube };
