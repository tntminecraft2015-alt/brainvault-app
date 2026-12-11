// ── "IN THIS WORLD..." STORY MAKER ───────────────────────────────────────────
// You type an idea (or nothing) in Cled → Make. This writes the story (skits/story-auto.js, a few cents),
// hands it to the cloud renderer (skits/modal_app.py), and the finished video lands in Review with a push.
// Nothing is posted from here: posting is the Post button in Review, same as clips.
// Jobs live in data.clips.jobs with type 'story', so Review, Stats and posting treat them like any other video.
//
// Env: STORY_PIN (asked once per phone; this site has no login), RENDER_URL + RENDER_SECRET (the cloud renderer).

const crypto = require('crypto');
const world = require('./skits/story-auto'), town = require('./skits/story-town'), { TONES } = world, { mountLearn } = require('./story-learn');
const FORMATS = { town, world };   // "In this town" (Knocks) and "In this world" (Two Percent). The daily video switches between them, see nextFormat.
const PIN = process.env.STORY_PIN || '', RENDER_URL = (process.env.RENDER_URL || '').replace(/\/+$/, ''), RENDER_SECRET = process.env.RENDER_SECRET || '';
const WORKER_URL = (process.env.WORKER_URL || '').replace(/\/+$/, ''), WORKER_SECRET = process.env.WORKER_SECRET || '';
const BASE = (process.env.PUBLIC_BASE_URL || 'https://brainvault-app.onrender.com').replace(/\/+$/, '');
const PRICE = { 'claude-haiku-5-5': [0.1e-6, 0.5e-6], 'claude-haiku-4-5-20251001': [1e-6, 5e-6] };   // $ per token, in / out
const str = (v, n) => String(v ?? '').trim().slice(0, n), now = () => new Date().toISOString();
const same = (a, b) => { const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || '')); return y.length > 0 && x.length === y.length && crypto.timingSafeEqual(x, y); };

// The PIN check, also used on the YouTube/TikTok post route. Ten wrong tries lock it for 15 minutes.
let wrong = [];
function needPin(req, res, next) {
  if (!PIN) return res.status(503).json({ error: 'Set STORY_PIN on Render first. It keeps strangers from posting to your channel.' });
  wrong = wrong.filter(t => Date.now() - t < 15 * 60e3); if (wrong.length >= 10) return res.status(429).json({ error: 'Too many wrong PINs. Try again in 15 minutes.' });
  const given = req.get('x-pin'); if (same(given, PIN)) return next(); if (given) wrong.push(Date.now()); res.status(401).json({ error: given ? 'Wrong PIN' : 'Enter your PIN', needPin: true });
}

function mountStories(app, { getApiKey, makeClient, getAppData, saveAppData, webpush, pushEnabled }) {
  const clips = d => { d.clips = d.clips || {}; d.clips.jobs = d.clips.jobs || []; return d.clips; };
  const mutate = fn => { const d = getAppData(), out = fn(clips(d), d); saveAppData(d); return out; };
  const find = (c, id) => c.jobs.find(j => j.id === id && j.type === 'story');
  const set = (id, patch) => mutate(c => { const j = find(c, id); if (j) Object.assign(j, patch, { updatedAt: now() }); return j; });
  let ytAccess = async () => { throw new Error('YouTube isn\'t connected'); };
  const live = new Map(), stories = new Map();   // progress ticks, and written stories (kept in memory only, so a failed render can be retried for free)
  const rendererOnly = (req, res, next) => same(req.get('x-render-secret'), RENDER_SECRET) ? next() : res.status(401).json({ error: 'bad secret' });
  const push = (title, body, tag) => { if (pushEnabled) for (const s of getAppData().pushSubscriptions || []) webpush.sendNotification(s, JSON.stringify({ title, body, tag, url: '/?open=clips' }), { TTL: 86400 }).catch(() => {}); };
  const fail = (id, error) => {
    live.delete(id); const j = set(id, { status: 'failed', error: str(error, 300), msg: 'Failed' }); if (!j) return;
    if (!j.daily) return push('🎬 Your video hit a problem', str(error, 120), `story-${id}`);
    const d = mutate(c => { const s = daily(c); if (s.day === j.dailyDay && s.tries >= TRIES) s.last = s.day; return c.daily = s; });
    if (d.last === j.dailyDay) push(`🎬 Today's video failed ${TRIES} times`, str(error, 120), `story-${id}`);
  };

  // Dec 2026 fix: every draft was failing silently ("The story writer did not answer"). The writer asked for 40,000 output tokens and an
  // effort setting the rest of this app never uses. Now it asks for a sane amount, drops the effort setting if the API rejects it, and
  // falls back to the Haiku model the rest of Mission Control already runs on if the newer one is refused. The first fix that works is remembered.
  const FALLBACK = 'claude-haiku-4-5-20251001'; let noEffort = false, useModel = null;
  async function ask({ model, effort, system, prompt }) {
    const key = getApiKey(); if (!key) throw new Error('No Anthropic API key set');
    const call = (m, withEffort) => makeClient(key).messages.stream({ model: m, max_tokens: 32000,   /* drafts measured at ~19k output tokens (thinking included) on 2026-12-11; 8k cut them off */ system, ...(withEffort && effort ? { output_config: { effort } } : {}), messages: [{ role: 'user', content: prompt }] }).finalMessage();
    const why = e => `${e?.status || ''} ${e?.error?.error?.message || e?.message || e}`.trim(), broke = e => /credit balance|billing/i.test(why(e));
    const NO_CREDIT = 'Your Anthropic API credit ran out, so the story can\'t be written. Add credit at console.anthropic.com (Billing), ideally with auto-reload on.';
    let r; model = useModel || model;
    try { r = await call(model, !noEffort); }
    catch (e) {
      console.error(`story writer (${model}${noEffort ? '' : ', effort'}) failed: ${why(e)}`);
      if (e?.status === 401 || e?.status === 403) throw new Error(`The Anthropic API key was refused (${why(e)})`);
      if (broke(e)) { mutate(c => { c.noCreditAt = now(); }); throw new Error(NO_CREDIT); }
      try { r = await call(model, false); noEffort = true; }
      catch (e2) { if (model === FALLBACK) throw new Error(`The story writer failed: ${why(e2)}`); console.error(`story writer (${model}) failed again: ${why(e2)}. Trying ${FALLBACK}.`); try { r = await call(FALLBACK, false); noEffort = true; useModel = model = FALLBACK; } catch (e3) { throw new Error(`The story writer failed: ${why(e3)}`); } }
    }
    if (clips(getAppData()).noCreditAt) mutate(c => { delete c.noCreditAt; });
    const [i, o] = PRICE[model] || [2e-6, 1e-5], usd = (r.usage?.input_tokens || 0) * i + (r.usage?.output_tokens || 0) * o; mutate(c => { c.spendUsd = +((c.spendUsd || 0) + usd).toFixed(5); });
    if (r.stop_reason === 'refusal') throw new Error('The writer declined this idea. Try a different one.');
    return { text: (r.content || []).filter(b => b.type === 'text').map(b => b.text).join(''), usd };
  }

  const learn = mountLearn({ getAppData, saveAppData, ytAccess: () => ytAccess(), ask });

  // Drama, funny and creepy take turns. Once each kind has 3 videos people were really shown, the best kind gets every other video.
  function nextTone(c, id) {
    const kinds = Object.keys(TONES).length && !Array.isArray(TONES) ? Object.keys(TONES) : TONES, used = c.jobs.filter(j => j.type === 'story' && j.id !== id && j.tone && j.status !== 'failed').sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).map(j => j.tone);
    const best = learn.bestTone(kinds); if (best && used[0] !== best) return best;
    const last = t => { const i = used.indexOf(t); return i < 0 ? Infinity : i; }; return kinds.filter(t => t !== best || kinds.length === 1).sort((a, b) => last(b) - last(a))[0];
  }
  // Town and world take turns. Once each has 3 videos YouTube really showed (50+ views), the better one gets 2 of every 3.
  const fmtOf = v => /^in this town\b/i.test(v.title || '') ? 'town' : 'world';
  function bestFormat() {
    const by = { town: [], world: [] }; for (const v of learn.state().videos || []) if (v.views >= 50) by[fmtOf(v)].push(Math.log10(v.views) + (v.pct || 60) / 100);
    if (by.town.length < 3 || by.world.length < 3) return null; const avg = l => l.reduce((a, b) => a + b, 0) / l.length; return avg(by.town) >= avg(by.world) ? 'town' : 'world';
  }
  function nextFormat(c, id) {
    // what went out, newest first: the posted videos (including ones posted by hand), then anything made since that isn't posted yet
    const posted = [...(learn.state().videos || [])].sort((a, b) => new Date(b.at) - new Date(a.at)), since = posted[0] ? new Date(posted[0].at) : 0;
    const used = [...c.jobs.filter(j => j.type === 'story' && j.id !== id && j.format && j.status !== 'failed' && new Date(j.createdAt) > since && !(j.clips || []).some(k => k.ytId)).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).map(j => j.format), ...posted.map(fmtOf)];
    const best = bestFormat(), other = f => f === 'town' ? 'world' : 'town';
    if (!used.length) return 'town';
    if (best) return used[0] === best && used[1] === best ? other(best) : best;
    return other(used[0]);
  }
  async function write(id, prompt) {
    let usd = 0;
    try {
      const past = clips(getAppData()).jobs.filter(j => j.type === 'story' && j.id !== id && j.storyTitle).map(j => j.storyTitle);
      await learn.refresh().catch(e => console.error('story learning skipped:', e.message));   // always fresh: what was posted (even by hand) decides the format
      const c0 = clips(getAppData()), j0 = find(c0, id), format = FORMATS[j0?.format] ? j0.format : nextFormat(c0, id), tone = format === 'world' ? nextTone(c0, id) : null; set(id, { format, tone });
      const learned = await learn.forWriter(format);
      const s = await FORMATS[format].makeStory(async a => { const r = await ask(a); usd += r.usd; return r.text; }, { topic: prompt, learned, tone, past: [...new Set(['In This Town, Everybody Knocks Twice', 'In This Town, Nobody Wears Shoes Inside', 'In This Town, Everybody Counts The Stairs', ...learned.past, ...past])], log: m => console.log(`story ${id}: ${m}`) });
      stories.set(id, s); set(id, { story: s, storyTitle: s.title, format, tone, script: s.lines.map(l => (l.by === 'narrator' ? '' : `${l.by}: `) + l.say).join('\n'), source: { title: s.title, channel: 'BrainClips' }, costUsd: +usd.toFixed(4) }); await render(id);
    } catch (e) { console.error(`story ${id} writing failed:`, e.message); fail(id, e.message.replace(/^The story writer did not answer: (?=Your Anthropic API credit|The Anthropic API key)/, '')); }
  }
  async function render(id) {
    const story = stories.get(id) || find(clips(getAppData()), id)?.story; if (!story) throw new Error('The story text is gone. Tap Try again to write a new one.');
    if (!RENDER_URL || !RENDER_SECRET) throw new Error('The cloud renderer isn\'t connected yet (RENDER_URL and RENDER_SECRET on Render).');
    set(id, { status: 'rendering', progress: 20, msg: 'Story written. Starting the animation…', renderAt: now() });
    const r = await fetch(RENDER_URL, { method: 'POST', signal: AbortSignal.timeout(60000), headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ secret: RENDER_SECRET, id, story, callback: `${BASE}/api/clips/stories/${id}` }) });
    if (!r.ok) throw new Error(`The cloud renderer answered ${r.status}`);
  }

  // ── from your phone ──
  app.get('/api/clips/stories/status', (req, res) => { const c = clips(getAppData()); res.json({ pin: !!PIN, renderer: !!(RENDER_URL && RENDER_SECRET), storage: !!(WORKER_URL && WORKER_SECRET), youtube: !!c.youtube?.tok && !c.youtube?.error, data: !getAppData().__unsafeToSave, daily: daily(c), dailyState: dailyCheck(true), noCredit: !!c.noCreditAt, waiting: c.jobs.filter(j => j.type === 'story').flatMap(j => j.clips || []).filter(x => x.status === 'review').length }); });
  app.post('/api/clips/stories', needPin, (req, res) => {
    const prompt = str(req.body?.prompt, 500), c0 = clips(getAppData()); if (getAppData().__unsafeToSave) return res.status(503).json({ error: 'Mission Control can\'t reach your saved data right now, so it can\'t start a video. Check the GitHub token on Render.' });
    if (!RENDER_URL || !RENDER_SECRET) return res.status(503).json({ error: 'The video renderer isn\'t connected, so a story can\'t become a video yet. Deploy skits/modal_app.py to Modal, then set RENDER_URL and RENDER_SECRET on Render.' });
    if (!getApiKey()) return res.status(503).json({ error: 'No Anthropic API key is set on Render, so the story can\'t be written.' });
    if (c0.jobs.filter(j => j.type === 'story' && !['done', 'failed'].includes(j.status)).length >= 3) return res.status(409).json({ error: 'Three videos are already being made. Wait for one to finish.' });
    const job = start(prompt); res.json({ ok: true, job });
  });
  function start(prompt, extra = {}) {
    const job = { id: `job-${Date.now().toString(36)}${crypto.randomBytes(3).toString('hex')}`, type: 'story', status: 'writing', createdAt: now(), updatedAt: now(), prompt, source: { title: prompt || 'Surprise story', channel: 'BrainClips' }, progress: 5, msg: 'Writing the story…', clips: [], costUsd: 0, ...extra };
    mutate(c => { c.jobs.unshift(job); }); write(job.id, prompt); return job;
  }

  // ── one new video a day ──
  // data.clips.daily = { on, hour, last }. On by default. The clip worker checks in every 2 hours, which wakes this site up, so the
  // video is started at the first check-in after the chosen hour (New York time). It waits in Review: nothing is posted by itself.
  const TZ = process.env.APP_TZ || 'America/New_York', clock = () => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value])); return { day: `${p.year}-${p.month}-${p.day}`, hour: +p.hour }; };
  // data.clips.daily also keeps { day, tries, lastTry }: up to TRIES tries a day, GAP apart. A day only counts as done when its video is
  // ready (or the last try failed), so one bad try no longer uses up the day.
  const daily = c => ({ on: true, hour: 10, last: null, day: null, tries: 0, lastTry: null, ...(c.daily || {}) }), WAITING = 3, TRIES = 3, GAP = 60 * 60e3;
  const at = ms => new Date(ms).toLocaleTimeString('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit' });
  // dry = only say what it would do (for the card in the app). Returns a short reason either way.
  function dailyCheck(dry = false) {
    const d = getAppData(), miss = [d.__unsafeToSave && 'saved data', !PIN && 'PIN', !(RENDER_URL && RENDER_SECRET) && 'cloud renderer', !getApiKey() && 'Anthropic API key'].filter(Boolean);
    if (miss.length) return `not set up: ${miss.join(', ')}`; const c = clips(d), s = daily(c), t = clock(), tries = s.day === t.day ? s.tries : 0;
    if (!s.on) return 'off'; if (s.last === t.day) return 'done today'; if (t.hour < s.hour) return `starts after ${s.hour % 12 || 12} ${s.hour < 12 ? 'AM' : 'PM'}`; const st = c.jobs.filter(j => j.type === 'story');
    if (st.some(j => !['done', 'failed'].includes(j.status))) return 'one is being made'; if (st.flatMap(j => j.clips || []).filter(x => x.status === 'review').length >= WAITING) return `paused: ${WAITING} videos are waiting for you`;
    if (tries >= TRIES) return 'done today'; const wait = tries && s.lastTry ? new Date(s.lastTry).getTime() + GAP - Date.now() : 0;
    if (wait > 0) return `try ${tries + 1} of ${TRIES} after ${at(Date.now() + wait)}${c.noCreditAt ? ' (out of API credit)' : ''}`;
    if (dry) return tries ? `try ${tries + 1} of ${TRIES} at the next check-in` : 'starts at the next check-in';
    mutate(c2 => { const s2 = daily(c2); c2.daily = { ...s2, day: t.day, tries: tries + 1, lastTry: now() }; }); start('', { daily: true, dailyDay: t.day }); return `started (try ${tries + 1} of ${TRIES})`;
  }
  app.post('/api/clips/stories/daily', needPin, (req, res) => { if (getAppData().__unsafeToSave) return res.status(503).json({ error: 'Mission Control can\'t reach your saved data right now. Check the GitHub token on Render.' }); const b = req.body || {}, h = Number(b.hour); const s = mutate(c => c.daily = { ...daily(c), ...(typeof b.on === 'boolean' ? { on: b.on } : {}), ...(Number.isInteger(h) && b.hour !== null && b.hour !== '' && h >= 0 && h <= 23 ? { hour: h } : {}) }); res.json({ ok: true, daily: s, dailyState: dailyCheck(true) }); });
  app.get('/api/clips/stories/learn', (req, res) => res.json(learn.state()));
  app.post('/api/clips/stories/learn', needPin, async (req, res) => { try { await learn.refresh(); res.json(learn.state()); } catch (e) { res.status(502).json({ error: e.message }); } });
  app.post('/api/clips/stories/:id/retry', needPin, async (req, res) => {
    const j = find(clips(getAppData()), req.params.id); if (!j || j.status !== 'failed') return res.status(404).json({ error: 'Nothing to retry' });
    res.json({ ok: true }); if (stories.has(j.id) || j.story) { set(j.id, { error: null }); render(j.id).catch(e => fail(j.id, e.message)); } else { set(j.id, { status: 'writing', error: null, progress: 5, msg: 'Writing the story…' }); write(j.id, j.prompt); }
  });

  // ── from the cloud renderer ──
  app.post('/api/clips/stories/:id/progress', rendererOnly, (req, res) => { const j = find(clips(getAppData()), req.params.id); if (j && j.status === 'rendering') live.set(j.id, { progress: Math.min(99, Math.max(20, +req.body?.progress || 20)), msg: str(req.body?.msg, 120) || j.msg }); res.json({ ok: !!j }); });
  // the finished files are passed straight through to the clip worker's disk, where /clipfiles serves them from
  app.put('/api/clips/stories/:id/file/:name', rendererOnly, async (req, res) => {
    if (!/^[a-f0-9]{24}\.(mp4|jpg)$/.test(req.params.name) || !find(clips(getAppData()), req.params.id)) return res.status(404).json({ error: 'unknown file' });
    try { const r = await fetch(`${WORKER_URL}/store/${req.params.name}`, { method: 'PUT', headers: { 'x-worker-secret': WORKER_SECRET, 'Content-Type': 'application/octet-stream' }, body: req, duplex: 'half', signal: AbortSignal.timeout(180000) }); res.status(r.status).json(await r.json().catch(() => ({}))); }
    catch (e) { res.status(502).json({ error: `storage: ${e.message}` }); }
  });
  app.post('/api/clips/stories/:id/done', rendererOnly, (req, res) => {
    const b = req.body || {}, id = req.params.id, s = stories.get(id) || b.story || {}; if (!/^[a-f0-9]{24}\.mp4$/.test(b.video || '') || !/^[a-f0-9]{24}\.jpg$/.test(b.thumb || '')) return res.status(400).json({ error: 'bad file names' });
    let fresh = false; const j = mutate(c => { const x = find(c, id); if (!x || x.status === 'done') return x; fresh = true; const len = Math.round(+b.duration || 60);
      x.clips = [{ id: `clip-${Date.now().toString(36)}${crypto.randomBytes(3).toString('hex')}`, url: `${BASE}/clipfiles/${b.video}`, thumb: `${BASE}/clipfiles/${b.thumb}`, start: 0, end: len, title: str(s.title || x.storyTitle, 100), hook: '', caption: str(s.caption, 300), hashtags: (s.hashtags || ['robloxstory']).slice(0, 6), score: 0, why: '', evidence: '', kind: 'story', flags: [], rule: str(s.lines?.[0]?.say, 200), status: 'review', views: 0, postLinks: {} }];
      Object.assign(x, { status: 'done', progress: 100, msg: 'Ready to watch', duration: len, finishedAt: now(), updatedAt: now(), error: null }); delete x.story;
      if (x.daily && x.dailyDay) c.daily = { ...daily(c), last: x.dailyDay }; return x; });
    if (!j) return res.status(404).json({ error: 'unknown job' }); live.delete(id); stories.delete(id); if (fresh) push('🎬 Your video is ready', `"${j.storyTitle}". Tap to watch it, then post.`, `story-${id}`); res.json({ ok: true });
  });
  app.post('/api/clips/stories/:id/fail', rendererOnly, (req, res) => { const j = find(clips(getAppData()), req.params.id); if (j && j.status !== 'done') fail(j.id, req.body?.error || 'The animation failed'); res.json({ ok: true }); });

  // a restart loses the work in progress: say so instead of showing a bar that never moves
  setInterval(() => { const t = Date.now(); for (const j of clips(getAppData()).jobs) if (j.type === 'story') { const age = t - new Date(j.renderAt && j.status === 'rendering' ? j.renderAt : j.updatedAt); if ((j.status === 'writing' && age > 12 * 60e3) || (j.status === 'rendering' && age > 50 * 60e3)) fail(j.id, 'This one got stuck and was stopped. Tap Try again.'); }
    if (clips(getAppData()).jobs.some(j => j.story && j.status === 'failed' && t - new Date(j.updatedAt) > 3 * 86400e3)) mutate(c => { for (const j of c.jobs) if (j.story && j.status === 'failed' && t - new Date(j.updatedAt) > 3 * 86400e3) delete j.story; });
    dailyCheck(); }, 60e3).unref();
  return { live: id => live.get(id), dailyCheck, useYoutube: fn => { ytAccess = fn; } };
}
module.exports = { mountStories, needPin };
