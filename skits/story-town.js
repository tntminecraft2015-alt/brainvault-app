// ── AUTOMATIC "IN THIS TOWN" STORIES, CHEAPLY (the Knocks format) ───────────
// One of the two formats the daily video switches between (the other is story-auto.js, "In this world").
// stories.js picks the format; this file is the writer as it was before the world format (commit dc3d5c2).
// Where the money goes is AI output, so the AI writes as little as possible:
//   1. WRITER (Haiku): three drafts of the narration (~200 words each), then one pass that picks and polishes the best.
//      (Sonnet spent 13,000+ tokens thinking per story, about 25x the cost, for this same step.)
//   2. code cuts the narration into shots of a few words each
//   3. DIRECTOR (Haiku): one shorthand line per shot (where, light, shot size, who does what)
//   4. code turns the shorthand into real camera positions for story.html. Free.
// The caller passes ask({ model, effort, system, prompt }) -> text, so this runs on the server or locally.

const WRITER = { model: 'claude-haiku-5-5', effort: 'medium' }, DRAFTS = 3, DIRECTOR = { model: 'claude-haiku-5-5', effort: 'low' };
const PI = Math.PI;

// ── what the stage can show ──
const SPOTS = {   // x, z, and which way the camera looks (-1 = toward -z, +1 = toward +z). depth = how far back the camera can go
  home: ['street', 0, 3.2, -1, 20], neighbor: ['street', 22, 3.2, -1, 20], road: ['street', -3, 8.5, -1, 11], lot: ['street', 22, 3.2, -1, 20],
  frontdoor: ['hall', 0, 5.2, 1, 13], livingroom: ['hall', 0.6, 0.4, 1, 8.8], basement: ['hall', 0, -5.4, -1, 13],
  classroom: ['school', 0, 2.2, -1, 8.4], board: ['school', 0, -4.6, -1, 13],
};
const MOODS = { out: ['day', 'dusk', 'night', 'red'], in: ['warm', 'lamp', 'dark', 'black', 'morning'] };
const CAMS = { wide: [17, 7.2, 3.4, 54], full: [12, 5.6, 3.3, 52], medium: [8, 5.0, 3.7, 50], close: [5.4, 4.6, 3.95, 44], low: [10, 1.5, 4.6, 54], high: [12, 10.5, 2.4, 52], behind: [7.5, 6.4, 3.9, 54] };
const MARKS = { c: [0, 0], l: [-2, 0.2], r: [2, 0], b: [0.9, -3.4], f: [-0.6, 2.4], ll: [-4.2, -0.8], rr: [4.2, -1] };
const DO = ['idle', 'walk', 'run', 'wave', 'salute', 'shock', 'sit', 'freeze', 'think', 'shrug', 'point', 'hide', 'cheer', 'fall', 'sleep', 'reach', 'loom', 'listen', 'polite', 'tiptoe', 'stand'];
const FACES = ['calm', 'happy', 'smug', 'worried', 'scared', 'shock', 'determined', 'sleepy', 'side'];
const FX = ['vanish', 'stone', 'float', 'sink', 'giant', 'tiny'];
const SND = ['hit', 'knock', 'tick', 'buzz', 'creak', 'lock', 'off', 'whoosh', 'bell', 'pop'];
const HAIR = ['messy', 'short', 'long', 'bun', 'bald'], HATS = ['none', 'cap', 'beanie', 'tophat', 'chef', 'police'];
const VOICES = { man: 'am_michael', woman: 'af_bella', kid: 'am_eric', girl: 'af_nova', old: 'bm_george', deep: 'am_onyx' };
const OBJ = ['fridge', 'bed', 'tv', 'box', 'mailbox', 'cake', 'chair', 'table', 'bike', 'dog', 'cat', 'balloon', 'bathtub', 'toaster', 'trashcan', 'umbrella', 'shoes', 'lamp', 'ladder', 'plant'];
// townspeople anyone can be, so a story can mention Mrs. Ruiz without putting her in the cast list
const STOCK = [['lady', 0, '#e8b48c', '#c94f7c', 'bun', '#4a2c1d', 'none'], ['guy', 0, '#8a5a38', '#d98a2b', 'short', '#1c1411', 'none'], ['grandpa', 0, '#f0c9a6', '#6b7f5e', 'bald', '#cccccc', 'none'], ['worker', 0, '#c98d5c', '#4a7fb5', 'short', '#2b1d12', 'cap'], ['girl', 1, '#f3cba4', '#8e5bd0', 'long', '#b5652b', 'none'], ['boy', 1, '#7a4d2e', '#37a06b', 'short', '#17100c', 'beanie']].map(([id, kid, skin, top, hair, hairColor, hat]) => ({ id, kind: 'person', voice: 'man', kid: !!kid, skin, top, hair, hairColor, hat }));
const SNAME = Object.keys(SPOTS).filter(s => s !== 'lot');

const WRITE_SYS = `You write viral one-minute "In this town..." stories. They are narrated by Theo, a kid in a yellow hoodie and a little captain's hat, and acted by blocky 3D game characters. Viewers are teens.

SHAPE
1. "In this town," + one impossible rule, 12 words or fewer, said as a plain everyday fact.
2. What happens if you break it (permanent, cartoonish, visible), then three very short examples in a row. The third one is the joke.
3. Somebody who broke it, and what's left of them. A strange, specific picture.
4. "I'm Theo." and why this rule is a problem for him in particular. A person he loves (dad, mom, sister, best friend).
5. A second small fact about the rule, said like trivia. It decides the ending.
6. "Last night," + one exact time or number. It starts happening to Theo. It gets worse in three clear steps, each caused by the one before. A clue from early on now matters.
7. The scariest moment turns out to be somewhere or someone else than he thought.
8. He wins with the second fact, by DOING something. The threat's reaction is funny or oddly polite.
9. A quiet last picture that shows the rule got someone anyway, then a final line that flips or repeats line one.

STYLE
- Sentences of 3 to 10 words. First person, past tense after the rule. Concrete nouns, exact numbers written as words.
- Every sentence is something you can see. No feelings without a picture. No morals, no "little did I know".
- Creepy and funny at once. The logic must hold: the ending follows from the rule and the second fact.
- Breaking the rule does the SAME thing to everyone, every time. The examples differ in who broke it and why, not in what happened to them.
- Each sentence follows from the one before. If someone moves to another place, say so.
- 160 to 200 spoken words in total. Shorter is better.

ONLY THESE CAN BE SHOWN: a street of houses by day or night, porches, a neighbor's empty lot with only a front door left standing, Theo's living room and hallway, a front door with a window in it, a basement door, a classroom with a blackboard. People walking, running, hiding, freezing, waving, pointing, sitting, falling, sleeping. Someone vanishing, turning to stone, floating up, sinking into the floor, becoming giant or tiny. One tall thin creature. A note, sign, phone message or clock filling the screen. These objects: ${OBJ.join(', ')}. If the rule is about an object, it must be one of these.

Completely original: not the plot of a known video, film or game. No real people or brands. Cartoon danger only: no blood, weapons, abuse, self-harm, or dangerous things a kid could copy.`;

const writePrompt = ({ topic, avoid, learned }) => `${learned?.notes?.length ? `WHAT THE NUMBERS SAY SO FAR (use these when they fit, the rules above win)\n${learned.notes.map(n => `- ${n}`).join('\n')}\n\n` : ''}${learned?.best?.script ? `OUR BEST VIDEO SO FAR, for its rhythm only: how short the lines are, how fast it escalates, how the last line turns. Do not reuse its rule, threat, jokes, numbers or ending.\n<best>\n${learned.best.script}\n</best>\n\n` : ''}${topic ? `Direction from the channel owner: ${topic}\n` : ''}${avoid.length ? `Already made. Yours needs a different rule, a different threat and a different kind of ending:\n${avoid.slice(-20).map(a => `- ${a}`).join('\n')}\n` : ''}Avoid overused rules: lying, blinking, laughing, speaking, waving back, shadows, mirrors, masks, sirens, the floor being lava. Start from a tiny everyday habit instead.

Write exactly this, nothing else:
TITLE: In This Town, ... (under 60 characters)
CAPTION: one short line people will want to answer
TAGS: 3 to 4 words, no #
FACT: the second fact, in one line
CAST: one line per other character, at most 4 ->  id | person or creature | ${Object.keys(VOICES).join('/')} | skin #hex | shirt #hex | ${HAIR.join('/')} | hair #hex | ${HATS.join('/')} | kid or adult
STORY:
one sentence per line. Start a line with "id:" only when a character other than Theo says it out loud.`;

const DIRECT_SYS = `You direct a one-minute animated story. For every numbered piece of narration, write ONE shorthand line saying what is on screen. The picture must show exactly what those words say.

FORMAT, fields separated by spaces:
number spot mood cam who [extras]
spot: ${SNAME.join(' ')} (lot = the neighbor's house is gone and only its front door stands there)
mood: outdoors ${MOODS.out.join('/')} (red = alarm, the creature); indoors ${MOODS.in.join('/')} (warm = safe evening, lamp = late night, dark = spooky, black = lights out)
cam: ${Object.keys(CAMS).join(' ')}
who: id@mark:action/face, several joined with + . Use - for nobody.
  mark: c l r (center, left, right) ll rr (far) b (behind) f (in front)
  action: ${DO.filter(d => !['loom', 'listen', 'polite', 'tiptoe', 'stand'].includes(d)).join(' ')} | for the creature: loom listen polite tiptoe stand
  face: ${FACES.join(' ')} (leave out for the creature)
  add an effect with ! : mom@c:shock/scared!vanish  (${FX.join(' ')})
  add < or > to look left or right, ^ to face away: theo@l:freeze/scared>
extras: obj=${OBJ.join('|')}  snd=${SND.join('|')}  note="words"  sign="words"  phone="words"  clock=11:58  door=open

RULES
- Stay in a place for several pieces in a row, then move. Never the same cam twice in a row.
- About half wide/full/high, a third medium/low/behind, close only for big reactions. Two or more people in half of the shots.
- Anyone mentioned who is not in the cast is played by a townsperson: lady, guy, grandpa, worker, girl or boy. Keep the same one for the same person.
- If the words name or are about an object on the obj list, add obj= in that shot and have somebody use it or react to it.
- Never leave a shot empty: use - only together with a note, sign, phone, clock or obj.
- If the words name an object to read (a clock, a message, a note, a sign), show it with the extra and use - for who.
- Theo is on screen when he talks about himself. When he describes someone else, show them instead.
- The creature is hinted at first and seen fully only when the story reveals it. Everyone who is gone stays gone.
- 4 to 8 sounds in the whole video. Output only the numbered lines, one for every piece.`;

// ── cutting the narration into shots ──
const wc = s => s.split(/\s+/).filter(Boolean);
function cut(sentence, max = 7) {   // returns the word numbers where a new shot starts: at commas and joining words, never leaving a crumb
  const w = wc(sentence), starts = [0]; if (w.length <= max) return starts;
  let from = 0; while (w.length - from > max) { let best = -1, score = -1; for (let i = from + 3; i <= Math.min(from + max, w.length - 2); i++) { const s = (/[,;:.!?]$/.test(w[i - 1]) ? 5 : 0) + (/^(and|but|so|then|because|until|when|with|in|on|to|from|into|for|like|that|who|while)$/i.test(w[i]) ? 3 : 0) + 1 - Math.abs(i - from - 5) * 0.4; if (s > score) { score = s; best = i; } } if (best < 0) break; starts.push(best); from = best; } return starts;
}

const hex = (v, d) => /^#[0-9a-f]{6}$/i.test((v || '').trim()) ? v.trim() : d, pick = (v, l, d) => l.includes((v || '').trim().toLowerCase()) ? v.trim().toLowerCase() : d;
const BANNED = /\b(roblox|minecraft|fortnite|disney|marvel|pokemon|suicide|kill(?:s|ed)? (?:my|your|him|her|them)sel(?:f|ves)|gun|knife|blood|sexy?|drunk|beer|weed)\b/i;

function parseStory(text) {
  const get = k => (text.match(new RegExp(`^\\W*${k}\\W*:\\s*(.+)$`, 'mi')) || [])[1]?.replace(/\*+/g, '').trim() || '', p = [];
  const castTxt = (text.match(/CAST:([\s\S]*?)\n\W*STORY:/i) || [])[1] || '', body = (text.split(/\n\W*STORY\W*:\W*\n?/i)[1] || '').trim();
  const cast = castTxt.split('\n').map(l => l.replace(/^[-*\s]+/, '').split('|').map(x => x.trim())).filter(f => f.length >= 6).slice(0, 4).map(f => ({ id: f[0].toLowerCase().replace(/[^a-z0-9]/g, ''), kind: /creature/i.test(f[1]) ? 'creature' : 'person', voice: pick(f[2], Object.keys(VOICES), 'man'), skin: hex(f[3], '#f0c39a'), top: hex(f[4], '#3f7fbf'), hair: pick(f[5], HAIR, 'short'), hairColor: hex(f[6], '#3b2a1c'), hat: pick(f[7], HATS, 'none'), kid: /kid/i.test(f[8] || '') })).filter(c => c.id && c.id !== 'theo');
  const ids = new Set(cast.map(c => c.id)), lines = body.split('\n').map(l => l.replace(/^[-*\d.\s]+(?=[A-Za-z"“])/, '').trim()).filter(Boolean).map(l => { const m = l.match(/^([a-z0-9]+)\s*:\s*(.+)$/i), by = m && ids.has(m[1].toLowerCase()) ? m[1].toLowerCase() : 'narrator'; return { by, say: (by === 'narrator' ? l.replace(/^theo\s*:\s*/i, '') : m[2]).replace(/[“”"*]/g, '').replace(/[—–]/g, ', ').replace(/\s+,/g, ',').trim() }; }).filter(l => /\w/.test(l.say));
  const all = lines.map(l => l.say).join(' '), n = wc(all).length;
  if (!/^in this town\b/i.test(all)) p.push('the story must start with "In this town,"'); if (lines[0] && wc(lines[0].say).length > 14) p.push('the first sentence is too long (12 words at most)');
  if (n < 135 || n > 225) p.push(`${n} words (want 160 to 200)`); if (lines.length < 18) p.push('put one sentence on each line'); const bad = all.match(BANNED); if (bad) p.push(`not allowed: "${bad[0]}"`); if (!get('TITLE')) p.push('no title');
  return { story: { title: get('TITLE').slice(0, 90), caption: get('CAPTION').slice(0, 180), hashtags: get('TAGS').split(/[,\s]+/).map(t => t.replace(/\W/g, '')).filter(Boolean).slice(0, 4), fact: get('FACT'), cast, lines }, words: n, problems: p };
}

// one shorthand line -> { spot, mood, cam, who, extras }, with anything unknown replaced by something sensible
function parseShot(l, ids, prev) {
  const q = {}; l = l.replace(/(note|sign|phone)\s*=\s*"([^"]*)"/gi, (_, k, v) => { q[k.toLowerCase()] = v.slice(0, 80); return ''; }); const t = l.trim().split(/\s+/).slice(1); for (const x of t.filter(x => x.includes('=') && !x.includes('@'))) { const [k, v] = x.split('='); q[k.toLowerCase()] = v; }
  const spot = t.find(x => SPOTS[x]) || prev?.spot || 'home', out = SPOTS[spot][0] === 'street', moods = out ? MOODS.out : MOODS.in, mood = t.find(x => moods.includes(x)) || (prev && moods.includes(prev.mood) ? prev.mood : out ? 'night' : 'lamp'), cam = t.find(x => CAMS[x]) || 'medium', used = new Set();
  const who = t.filter(x => x.includes('@')).join('+').split('+').filter(Boolean).map(x => { const m = x.match(/^([a-z0-9]+)@([a-z]+):?([a-z]*)\/?([a-z]*)([<>^]?)(?:!([a-z]+))?([<>^]?)/i); if (!m || !ids[m[1].toLowerCase()]) return null; const id = m[1].toLowerCase(), cr = ids[id] === 'creature'; let mk = MARKS[m[2]] ? m[2] : 'c'; if (used.has(mk)) mk = ['l', 'r', 'c', 'll', 'rr', 'b', 'f'].find(z => !used.has(z)); used.add(mk); const cd = ['loom', 'listen', 'polite', 'tiptoe', 'stand'], d = m[3].toLowerCase(); return { id, mark: mk, do: cr ? (cd.includes(d) ? d : d === 'walk' || d === 'run' ? 'tiptoe' : 'stand') : DO.includes(d) && !cd.includes(d) ? d : 'idle', face: FACES.includes(m[4]) ? m[4] : 'calm', look: m[5] || m[7] || '', fx: FX.includes(m[6]) ? m[6] : null }; }).filter(Boolean).slice(0, 4);
  return { spot, mood, cam, obj: OBJ.includes(q.obj) ? q.obj : null, who: who.filter((o, i) => who.findIndex(z => z.id === o.id) === i), snd: SND.includes(q.snd) ? q.snd : null, card: q.note ? ['note', q.note] : q.sign ? ['sign', q.sign] : q.phone ? ['phone', q.phone] : null, clock: /^\d{1,2}:\d\d$/.test(q.clock || '') ? q.clock.split(':').map(Number) : null, open: q.door === 'open' };
}

// shorthand -> positions. The camera keeps everyone in frame, stays inside rooms, and changes side from shot to shot.
function stage(s, i, ids) {
  const [place, sx, sz, dir, depth] = SPOTS[s.spot], face = dir < 0 ? 0 : PI, cr = s.who.some(o => ids[o.id] === 'creature' || o.fx === 'giant'), R = { place, mood: s.mood, who: [] };
  for (const o of s.who) { const [mx, mz] = MARKS[o.mark], big = ids[o.id] === 'creature', inDoor = place !== 'street'; const x = sx - mx * dir * (dir < 0 ? 1 : 1) * (dir < 0 ? -1 : 1) * (dir < 0 ? -1 : 1), px = sx + (dir < 0 ? mx : -mx), pz = sz + (dir < 0 ? mz : -mz); void x; const turn = o.look === '^' ? PI : o.look === '<' ? -0.8 : o.look === '>' ? 0.8 : -Math.sign(mx) * 0.18; const e = { id: o.id, p: [px, pz, face + turn * (o.look === '^' ? 1 : 1), big && inDoor ? -2.4 : 0], do: o.do, face: o.face }; if (o.fx) e.fx = o.fx; if (['walk', 'run', 'tiptoe'].includes(o.do)) { const v = o.do === 'run' ? 5 : 2.4, a = face + (o.look === '<' ? -1.35 : o.look === '^' ? PI : o.look === '>' ? 1.35 : mx > 0 ? -1.2 : 1.2); e.p[2] = a; const s0 = Math.sin(a) * v * 0.5, c0 = Math.cos(a) * v * 0.5; e.p2 = [px + s0, pz + c0, a, e.p[3]]; e.p = [px - s0, pz - c0, a, e.p[3]]; } R.who.push(e); }
  let [d, h, ly, fov] = CAMS[s.cam]; const xs = R.who.map(o => (o.p2 ? (o.p[0] + o.p2[0]) / 2 : o.p[0])), cx = xs.length ? (s.cam === 'close' ? xs[0] : (Math.max(...xs) + Math.min(...xs)) / 2) : sx, span = xs.length > 1 && s.cam !== 'close' ? Math.max(...xs) - Math.min(...xs) : 0, zs = R.who.map(o => o.p[1]), cz = zs.length ? (s.cam === 'close' ? zs[0] : dir < 0 ? Math.max(...zs) : Math.min(...zs)) : sz;
  if (cr) { d = Math.max(d, place === 'street' ? 15 : 11); ly += place === 'street' ? 2.2 : 0.8; if (s.cam !== 'low') h = Math.max(h, 5); } if (['sleep', 'fall', 'hide', 'sit'].includes(R.who[0]?.do) && s.who.length === 1) ly -= 1.1;
  if (!s.who.length) { ly = 4.2; } const sinking = s.who.some(o => o.fx === 'sink' || o.fx === 'tiny'); if (sinking) ly -= 1.2; d = Math.max(d, (span + 3.4) / (2 * Math.tan(fov * PI / 360) * 0.5625)); d = Math.min(d, depth - Math.abs(cz - sz) * 0.5); if (place !== 'street') h = Math.min(h, 8.2); const lim = place === 'hall' ? 2.7 : place === 'school' ? 10 : 60, side = (i % 2 ? 1 : -1) * (s.cam === 'close' ? 0.18 : 0.3), back = s.cam === 'behind' ? -1 : 1, k = s.cam === 'wide' || s.cam === 'high' ? 1.06 : 0.86, clampX = x => Math.max(sx > 10 ? -60 : -lim, Math.min(sx > 10 ? 60 : lim, x));
  if (place === 'street' && s.spot !== 'road' && back < 0) d = 6; const at = q => [+clampX(cx + Math.sin(side) * d * q).toFixed(2), h, +(cz - dir * back * Math.cos(side) * d * q).toFixed(2)], tgt = [+cx.toFixed(2), ly, +(cz + (s.cam === 'behind' ? dir * -4 * -1 : 0)).toFixed(2)];
  R.cam = [at(1), tgt, fov, at(k), [tgt[0], +(ly + (sinking ? -1 : 0.1)).toFixed(2), tgt[2]], fov - 3];
  if (s.obj) { const solo = !s.who.length, ox = solo ? 0 : s.who.length > 1 ? 0.2 : 2.3 * (i % 2 ? 1 : -1), oz = solo ? 0 : -1.7; R.obj = [s.obj, sx + (dir < 0 ? ox : -ox), sz + (dir < 0 ? oz : -oz), face + (solo ? 0.25 : -Math.sign(ox) * 0.3)]; if (solo) { R.cam[1][1] = R.cam[4][1] = 2.6; } else if (s.who.length === 1 && s.cam !== 'close') { const mid = (cx * 1.3 + R.obj[1] * 0.7) / 2; R.cam[0][0] = +clampX(R.cam[0][0] + mid - cx).toFixed(2); R.cam[3][0] = +clampX(R.cam[3][0] + mid - cx).toFixed(2); R.cam[1][0] = R.cam[4][0] = +mid.toFixed(2); } }
  if (s.clock) { R.place = 'hall'; R.mood = MOODS.in.includes(s.mood) ? s.mood : 'lamp'; R.clock = s.clock; R.who = []; R.cam = [[-1.6, 6.9, -5.2], [5.8, 6.6, -5.8], 38, [0.6, 6.8, -5.4], [5.8, 6.6, -5.8], 34]; }
  if (s.card) { R.card = s.card; R.who = []; R.cam = [[sx + 0.2, 5.6, sz - dir * 3.6], [sx, 5.1, sz], 56, [sx + 0.15, 5.5, sz - dir * 3.2], [sx, 5.15, sz], 50]; }
  if (s.spot === 'lot') R.garyGone = 1; if (s.open) R[place === 'street' ? (s.spot === 'neighbor' ? 'garyOpen' : 'frontOpen') : 'baseOpen'] = 1; if (s.snd) R.snd = s.snd; if (s.who.some(o => o.fx === 'vanish' || o.fx === 'giant')) R.fx = ['shake']; R.auto = 1; return R;
}
// the object a piece of narration names, so the picture never misses it
const OBJ_WORDS = { tv: 'tv|television', trashcan: 'trash ?can|garbage', bathtub: 'bathtub|tub', shoes: 'shoes?|sneakers?|boots?', bike: 'bike|bicycle', table: 'table|desk', bed: 'bed', box: 'box|package|boxes', dog: 'dog|puppy', cat: 'cat|kitten', fridge: 'fridge|refrigerator' };
const namedObj = t => OBJ.find(o => new RegExp(`\\b(?:${OBJ_WORDS[o] || o + 's?'})\\b`, 'i').test(t));

/** Make one story ready for story-render.js. `past` = earlier titles. Returns the story; .cost fields are up to the caller's ask(). */
async function makeStory(ask, { topic, learned = null, past = [], tries = 3, log = () => {} } = {}) {   // a tone passed in is ignored: these are always creepy-funny
  const write = extra => ask({ ...WRITER, system: WRITE_SYS, prompt: writePrompt({ topic, avoid: past, learned }) + extra }), SEEDS = ['Start from something people do at home.', 'Start from something that happens on the street or between neighbors.', 'Start from something that happens at school or at bedtime.'];
  const settled = await Promise.allSettled(SEEDS.slice(0, DRAFTS).map(s => write('\n\n' + s))), drafts = settled.filter(x => x.status === 'fulfilled').map(x => x.value); if (!drafts.length) throw new Error(`The story writer did not answer: ${settled[0]?.reason?.message || 'no reason given'}`);
  let r = null, note = ''; for (let i = 0; i < tries; i++) {
    r = parseStory(await write(`\n\nHere are ${drafts.length} drafts. Pick the one with the strongest rule, the clearest logic and the best twist. Then rewrite it better: fix anything confusing or inconsistent, make sure the consequence is identical every time, make sure the second fact is planted early and really wins at the end, cut weak lines, keep every sentence showable, and make the last line land. Send only the finished version in the format above.\n\n${drafts.map((d, k) => `=== DRAFT ${k + 1} ===\n${d}`).join('\n\n')}${note}`));
    if (!r.problems.length) break; log(`polish try ${i + 1}: ${r.problems.join('; ')}`); note = `\n\nYour last try was rejected: ${r.problems.join('; ')}. Send it again, fixed.`; const ok = drafts.map(parseStory).find(d => !d.problems.length); if (i === tries - 1) { if (!ok) throw new Error('No usable story: ' + r.problems.join('; ')); r = ok; } }
  return direct(ask, { ...r.story, words: r.words });
}
/** A finished script (as parseStory returns it) -> every shot. `shorthand` = the director's lines, when a person wrote them. */
async function direct(ask, st, shorthand = null) {
  const r = { words: st.words ?? wc(st.lines.map(l => l.say).join(' ')).length }, ids = { theo: 'person', ...Object.fromEntries(STOCK.map(c => [c.id, 'person'])), ...Object.fromEntries(st.cast.map(c => [c.id, c.kind])) }, pieces = []; st.lines.forEach((l, li) => { const w = wc(l.say), s = cut(l.say); s.forEach((a, k) => pieces.push({ li, w: a, txt: w.slice(a, s[k + 1]).join(' '), by: l.by })); });
  const brief = `CAST: theo (the narrator, a kid)${st.cast.map(c => `, ${c.id} (${c.kind}${c.kid ? ', a kid' : ''})`).join('')}\nSECOND FACT: ${st.fact}\n\nNARRATION, in numbered pieces:\n${pieces.map((p, i) => `${i + 1}. ${p.by === 'narrator' ? '' : `[${p.by} says] `}${p.txt}`).join('\n')}`;
  let shots = {}; for (let i = 0; i < 2; i++) { const missing = pieces.map((_, n) => n + 1).filter(n => !shots[n]); if (missing.length <= (i ? 99 : 0)) if (!missing.length) break; const t = shorthand && !i ? shorthand : await ask({ ...DIRECTOR, system: DIRECT_SYS, prompt: brief + (i ? `\n\nOnly these numbers are missing: ${missing.join(', ')}` : '') }); for (const l of t.split('\n')) { const m = l.trim().match(/^(\d+)[.)]?\s+\S/); if (m && pieces[m[1] - 1]) shots[m[1]] = l.trim(); } }
  let prev = null; const got = pieces.map((p, i) => { const s = shots[i + 1] ? parseShot(shots[i + 1], ids, prev) : { ...prev, snd: null, card: null, clock: null, obj: null, cam: 'medium' }; if (prev && s.cam === prev.cam) s.cam = { wide: 'medium', full: 'low', medium: 'full', close: 'medium', low: 'medium', high: 'medium', behind: 'full' }[s.cam]; if (!s.who.length && !s.card && !s.clock && p.by !== 'narrator') s.who = [{ id: p.by, mark: 'c', do: ids[p.by] === 'creature' ? 'polite' : 'idle', face: 'calm', look: '', fx: null }]; return prev = s; });
  // a card or clock is worth one look: the next shot goes back to the people
  const seen = new Set(); let clocks = 0; got.forEach(s => { if (s.card) { const k = s.card.join(); if (seen.has(k)) s.card = null; seen.add(k); } if (s.clock && clocks++) s.clock = null; });
  got.forEach((s, i) => { const o = namedObj(pieces[i].txt); if (!o || s.card || s.clock) return; s.obj = o; if (/\b(now|just|only|sits?|sat|becomes?|became|turn(s|ed)? into|into|left|of|is|are)\b/i.test(pieces[i].txt) && !/\bI\b/.test(pieces[i].txt) && pieces[i].by === 'narrator') { s.who = []; if (['close', 'wide', 'high'].includes(s.cam)) s.cam = 'medium'; } });
  // an empty street is a wasted second: keep whoever was just there, or Theo watching
  got.forEach((s, i) => { if (!s.who.length && !s.card && !s.clock && !s.obj) { const p = got[i - 1]; s.who = p?.who.length && p.spot === s.spot && !p.who.some(o => ['vanish', 'sink'].includes(o.fx)) ? p.who.map(o => ({ ...o, fx: null })) : [{ id: 'theo', mark: 'c', do: 'think', face: 'worried', look: '', fx: null }]; } if (s.card) s.obj = null; });
  const lines = st.lines.map((l, li) => ({ by: l.by, say: l.say, shots: pieces.map((p, i) => ({ p, i })).filter(x => x.p.li === li).map(({ p, i }) => ({ ...(p.w ? { w: p.w } : {}), ...stage(got[i], i, ids) })) })); lines[0].speed = 1.08;
  return { title: st.title, format: 'town', caption: st.caption, hashtags: [...new Set(['inthistown', ...st.hashtags])].slice(0, 5), fact: st.fact, cast: [...STOCK.filter(c => !st.cast.some(z => z.id === c.id) && got.some(s => s.who.some(o => o.id === c.id))), ...st.cast], voices: Object.fromEntries(st.cast.map(c => [c.id, { voice: VOICES[c.voice], creature: c.kind === 'creature' }])), lines, words: r.words, shots: pieces.length, directed: Object.keys(shots).length };
}
module.exports = { makeStory, direct, parseStory, parseShot, stage, cut, SPOTS };

if (require.main === module) {   // node story-auto.js out.json [--topic "..."]   (local test: uses the Claude Code login on this PC)
  const fs = require('fs'), path = require('path'), os = require('os'), { spawn } = require('child_process'), [, , out, ...a] = process.argv, opt = k => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : null; }, costs = [];
  const ask = ({ model, effort, system, prompt }) => new Promise((ok, no) => { const p = spawn('claude', ['-p', '--model', model, '--effort', effort, '--output-format', 'json', '--tools', '', '--system-prompt', system], { cwd: os.tmpdir() }); let o = '', e = ''; p.stdout.on('data', d => o += d); p.stderr.on('data', d => e += d); p.on('error', no); const t0 = Date.now(); p.on('close', c => { try { const j = JSON.parse(o); if (process.env.SKIT_DEBUG) { fs.appendFileSync(process.env.SKIT_DEBUG, `
===== ${model} ${((Date.now() - t0) / 1000).toFixed(0)}s ${j.usage?.output_tokens} out
${j.result}
`); } if (j.is_error) return no(new Error(j.result)); costs.push({ model, usd: j.total_cost_usd, in: (j.usage.input_tokens || 0) + (j.usage.cache_creation_input_tokens || 0) + (j.usage.cache_read_input_tokens || 0), out: j.usage.output_tokens, models: Object.keys(j.modelUsage || {}) }); ok(j.result); } catch { no(new Error(`claude ${c}: ${(e || o).slice(0, 300)}`)); } }); p.stdin.end(prompt); });
  const dir = path.dirname(path.resolve(out)), past = ['In This Town, Everybody Knocks Twice', ...fs.readdirSync(dir).filter(f => f.endsWith('.story.json') && f !== path.basename(out)).map(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).title)];
  makeStory(ask, { topic: opt('topic'), past, log: console.log }).then(s => { fs.writeFileSync(out, JSON.stringify(s, null, 1)); console.log(`## ${s.title}  (${s.words} words, ${s.shots} shots, ${s.directed} directed)\n${s.lines.map(l => (l.by === 'narrator' ? '' : l.by.toUpperCase() + ': ') + l.say).join('\n')}\nFACT: ${s.fact}`); for (const c of costs) console.log(`${c.model}: ${c.in} in, ${c.out} out, $${c.usd.toFixed(4)} [${c.models}]`); console.log(`TOTAL $${costs.reduce((n, c) => n + c.usd, 0).toFixed(4)}`); }).catch(e => { console.error(e.message); process.exit(1); });
}
