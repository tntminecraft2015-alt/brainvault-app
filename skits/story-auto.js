// ── AUTOMATIC "IN THIS WORLD" STORIES, CHEAPLY ───────────────────────────────
// Where the money goes is AI output, so the AI writes as little as possible:
//   1. WRITER (Haiku): three drafts of the narration (~250 words each, about a minute spoken), then one pass that picks and polishes the best.
//      (Sonnet spent 13,000+ tokens thinking per story, about 25x the cost, for this same step.)
//   2. code cuts the narration into shots of a few words each
//   3. DIRECTOR (Haiku): one shorthand line per shot (where, light, shot size, who does what)
//   4. code turns the shorthand into real camera positions for story.html. Free.
// The caller passes ask({ model, effort, system, prompt }) -> text, so this runs on the server or locally.

const WRITER = { model: 'claude-haiku-5-5', effort: 'medium' }, DRAFTS = 3, DIRECTOR = { model: 'claude-haiku-5-5', effort: 'low' };
const PI = Math.PI;

// ── what the stage can show ──
const SPOTS = {   // x, z, and which way the camera looks (-1 = toward -z, +1 = toward +z). depth = how far back the camera can go
  plaza: ['town', 0, 5, -1, 30], law: ['town', -32, 0, -1, 40], shops: ['town', 22, 3, -1, 26], roof: ['roof', 0, 0, -1, 15], edge: ['edge', 0, -3, -1, 28], field: ['field', 0, 0, -1, 22],
  bedroom: ['room', 0.8, 0.4, -1, 8.4], livingroom: ['hall', 0.6, 0.4, 1, 8.8], classroom: ['school', 0, 2.2, -1, 8.4],
  stadium: ['stadium', 0, 0, -1, 26], studio: ['studio', 0, 1.8, -1, 11], dinner: ['dinner', 0, 1.4, -1, 11], hq: ['hq', 0, 1.2, -1, 11], outside: ['street', 0, 3.6, -1, 18], dmv: ['dmv', 0, 1.6, -1, 11], circle: ['circle', 0, 1, -1, 11], lot: ['lot', 0, 2, -1, 22], space: ['space', 0, 0, -1, 24],   // the sets of story-show.js
};
const OUT = new Set(['street', 'town', 'roof', 'edge', 'field', 'stadium', 'lot', 'space']), SHOW_ONLY = ['stadium', 'studio', 'dinner', 'hq', 'outside', 'dmv', 'circle', 'lot', 'space'];
const MOODS = { out: ['day', 'dusk', 'night', 'red'], in: ['warm', 'lamp', 'dark', 'black', 'morning'] };
const CAMS = { wide: [18, 7.6, 3.9, 54], full: [13, 6, 3.9, 52], medium: [9.2, 5.2, 4.4, 50], close: [7, 5, 5.0, 46], low: [10.5, 1.5, 5, 54], high: [12, 12, 2.8, 52], behind: [8.5, 7, 4.4, 54], drone: [60, 54, 2, 58], top: [7, 25, 1, 54] };
const MARKS = { c: [0, 0], l: [-2, 0.2], r: [2, 0], b: [0.9, -3.4], f: [-0.6, 2.4], ll: [-4.2, -0.8], rr: [4.2, -1] };
// ── the world: what everyone wears on their head, and the pattern on the ground ──
const HEAD = ['battery', 'candle', 'block', 'clock', 'hourglass', 'bulb', 'balloon', 'crown', 'star', 'heart', 'moon', 'sun', 'cloud', 'flower', 'key', 'lock', 'bell', 'book', 'cactus', 'fishbowl'], GROUND = ['tiles', 'stripes', 'dots', 'rings', 'diamonds', 'waves'], TONES = ['drama', 'funny', 'creepy'];
const NUMBERED = { battery: [72, 55, 90, 38, 81, 64], candle: [80, 45, 95, 60, 70, 35], hourglass: [70, 40, 85, 55, 25, 60], clock: [3, 7, 11, 5, 9, 1] };
const DO = ['idle', 'walk', 'run', 'wave', 'salute', 'shock', 'sit', 'freeze', 'think', 'shrug', 'point', 'hide', 'cheer', 'fall', 'sleep', 'reach', 'loom', 'listen', 'polite', 'tiptoe', 'stand', 'hold', 'runhold', 'hug', 'kneel', 'jump', 'drop', 'stuck'];
const FACES = ['calm', 'happy', 'smug', 'worried', 'scared', 'shock', 'determined', 'sleepy', 'side', 'sad', 'cry', 'angry', 'love'];
const FX = ['vanish', 'stone', 'float', 'sink', 'giant', 'tiny'], FX_SHOW = [...FX, 'fly', 'stretch'];
const SND = ['hit', 'knock', 'tick', 'buzz', 'creak', 'lock', 'off', 'whoosh', 'bell', 'pop', 'thud', 'click', 'sparkle', 'crash', 'tap'], SND_SHOW = ['boom', 'whistle', 'horn', 'roar', 'scratch', 'honk', 'cricket', 'slide', 'ding', 'gasp'];
const HAIR = ['messy', 'short', 'long', 'bun', 'bald'], HATS = ['none', 'cap', 'beanie', 'tophat', 'chef', 'police'];
const VOICES = { man: 'am_michael', woman: 'af_bella', kid: 'am_eric', girl: 'af_nova', old: 'bm_george', deep: 'am_onyx' };
const OBJ = ['fridge', 'bed', 'tv', 'box', 'mailbox', 'cake', 'chair', 'table', 'bike', 'dog', 'cat', 'balloon', 'bathtub', 'toaster', 'trashcan', 'umbrella', 'shoes', 'lamp', 'ladder', 'plant'];
// townspeople anyone can be, so a story can mention Mrs. Ruiz without putting her in the cast list
const STOCK = [['lady', 0, '#e8b48c', '#c94f7c', 'bun', '#4a2c1d', 'none'], ['guy', 0, '#8a5a38', '#d98a2b', 'short', '#1c1411', 'none'], ['grandpa', 0, '#f0c9a6', '#6b7f5e', 'bald', '#cccccc', 'none'], ['worker', 0, '#c98d5c', '#4a7fb5', 'short', '#2b1d12', 'cap'], ['girl', 1, '#f3cba4', '#8e5bd0', 'long', '#b5652b', 'none'], ['boy', 1, '#7a4d2e', '#37a06b', 'short', '#17100c', 'beanie'], ['guard', 0, '#e0a981', '#2b3350', 'short', '#17100c', 'police'], ['guard2', 0, '#c98d5c', '#2b3350', 'bald', '#17100c', 'police']].map(([id, kid, skin, top, hair, hairColor, hat]) => ({ id, kind: 'person', voice: 'man', kid: !!kid, skin, top, hair, hairColor, hat }));
const STOCK_VOICE = Object.fromEntries(Object.entries({ grandpa: 'old', lady: 'woman', guy: 'man', worker: 'man', girl: 'girl', boy: 'kid', guard: 'deep', guard2: 'deep' }).map(([k, v]) => [k, { voice: VOICES[v] }]));
const SNAME = Object.keys(SPOTS).filter(s => !SHOW_ONLY.includes(s));

// One shape and one example per kind of story. The examples are ours; the writer may learn from them but not borrow from them (see copied()).
const KIND = {
  drama: { what: 'DRAMA: friendship, first love or family, something in the way, an escape. It should sting, then feel good. Keep one joke.', shape: `3. "I'm Theo." and what he has. Then the one person who matters, and why the idea makes it hard for the two of them.
4. "And there's one law nobody breaks." The law, and what happens if you do. The same thing for everyone, every time.
5. Something goes wrong or a secret comes out. A clear want: to see somebody, to save somebody, to get out.
6. They break the law. One second where it is beautiful. Then they are caught, and it costs them something. (Sometimes a person he trusted caused it, for an understandable reason. Not every time.)
7. It looks lost. They win by using the rule itself in a way nobody thought of. It must follow from step 2 or 4.
8. The whole town changes in one picture. The last line brings back the joke from step 2, or turns line one around.`, example: `In this world, everyone is born with a battery on their head. Green means go. Red means slow down. And zero means you stop, right where you are, forever. Runners drain fast. Teachers drain slow. My grandpa hit zero in line for pizza. He's still in line. I'm Theo. My battery charges up every night, like everybody's. But Mia's doesn't. Mia lives next door, and she was born with one charge. One. For her whole life. So she walks slowly. She whispers. She has never run, not once. And there's one law nobody breaks. Never hold hands. Hold someone's hand, and your charge goes into them. The guards unplug you both. Last night, Mia tapped on my window. Two percent. "I want to run," she said. "Just once." So I grabbed her hand. Ten. Thirty. Fifty. And we ran. Past the bakery, past the fountain, faster than anyone. She was laughing so hard. Then the lights came on. Guards on every street. And next to them, my best friend Leo. "Sorry, man. They promised me a full charge." I looked up. I had three percent left. My legs just stopped. Mia could have run. She didn't. She held up my hand and yelled, "Somebody take the other one!" Nobody moved. Then the pizza guy did. Then my teacher. Then everybody, hand in hand, all the way around the square. And every battery in town said the same number. Fifty. Even the guards. Even Leo. And then, way at the back, somebody coughed. "Is my pizza ready?" said Grandpa.`, reused: ['Leo', 'Mia', 'grandpa', 'pizza', 'sorry, man', 'percent', 'tapped on my window', 'in line', 'grabbed her hand', 'best friend'] },
  funny: { what: 'FUNNY: the rule is absurd and everybody takes it completely seriously. It gets out of hand fast. Nobody needs to be in love and nobody needs to betray anyone.', shape: `3. "I'm Theo." and why he has the worst or strangest version of it.
4. "And there's one law nobody breaks." The law, and what happens if you do.
5. He notices a loophole. It is obvious once he says it.
6. He uses it, dead serious. The guards check the rules. It works.
7. Now everybody wants to do it, and the town goes upside down in two or three quick pictures.
8. He gets what he always wanted, and the last line is why that was a mistake. Very short.`, example: `In this world, everyone is born with a number, and that's your place in line. For everything. Number One gets his pizza hot. Forty gets it warm. I'm Theo. I'm nine thousand and twelve. I have never seen a pizza. Just boxes. My sister Nia is nine thousand and eleven. She reminds me every day. And there's one law nobody breaks. Never cut the line. Cut once, and you go to the very back. Then one day, I noticed something. I was already at the very back. So I walked straight to the front. The guards came running. "You're going to the back!" "I live there," I said. They checked the rules. They checked them again. Then they had to give me the pizza. It was hot. I cried. The next morning, everybody wanted to be last. The whole town was pushing backwards. "After you." "No, after you." And Number One stood at the counter, all alone, looking at us. "What's it like back there?" he asked. So we traded. His number for mine. It took four seconds. Now I'm number one. Everybody else is at the back, having a party. With pizza. And I go first. For everything. Like the dentist.`, reused: ['Nia', 'pizza', 'dentist', 'the line', 'at the back', 'nine thousand', 'I live there', 'after you'] },
  creepy: { what: 'CREEPY: the world looks cheerful, but something about the rule is wrong, and Theo finds out what. Cartoon scary, never gory. No romance.', shape: `3. "I'm Theo." and somebody at home who is suddenly a little bit off. One wrong detail, very specific.
4. "And there's one law nobody breaks." The law sounds kind. It is hiding something.
5. At night, the wrong detail gets worse. He has to know.
6. He breaks the law, alone. And he sees what the law was hiding. One big strange picture.
7. He finds the real person, or the real place. They tell him one thing in a whisper, and it is the way out.
8. The whole town uses it at once. The last picture is the threat, confused or lonely. The last line is short and leaves a chill.`, example: `In this world, nobody has ever seen the dark. Everyone is born with a light bulb on their head, and it never turns off. If yours flickers, a nice man comes and takes you away to get it fixed. He's always smiling. You come back the next day, good as new. I'm Theo. My sister June flickered on Tuesday. On Wednesday, she came back. "Hello, Theodore," she said. Nobody calls me Theodore. And there's one law nobody breaks. Never turn off your light. That night, June stood next to my bed. Smiling. Every bulb buzzes a little. Hers didn't. So I did it. I reached up and twisted. Click. Dark. And in the dark, I could finally see them. Strings. Long thin strings, going up from everybody who ever got fixed. June's too. I followed hers across the town, all the way to the edge of the world. And there they were. Hundreds of people, sitting in the grass. And my sister. The real one. "They can only see lights," she whispered. So I ran home and told everybody. Click. Click. Click. The whole town went dark. And all the smiling ones stopped, and looked around. "Hello?" they said. "Is anybody there?" Nobody answered. We were already gone.`, reused: ['June', 'Theodore', 'strings', 'flickered on', 'nice man', 'good as new', 'already gone', 'bulb'] },
};
const copied = (text, tone) => KIND[tone].reused.filter(w => new RegExp('\\b' + w.replace(/[.,']/g, '.?') + '\\b', 'i').test(text));

const writeSys = tone => `You write viral one-minute animated stories. Every video invents a NEW little world built on one big visual idea: everybody is born with some thing on their head, and that thing decides how they live. They are narrated by the hero, Theo, a kid in a yellow hoodie and a little captain's hat, and acted by blocky 3D game characters in a bright little town. Viewers are teens.

SHAPE
1. The hook: the big idea, 12 words or fewer. Open whatever way grabs hardest: a plain fact, a problem already happening, a confession, a line somebody says. "In this world" is allowed but never required. The viewer must understand what is on everyone's head by the second sentence.
2. How it works, in three to five very short sentences: what the different kinds or states mean, with one tiny joke about someone it went wrong for. Remember that someone for the ending.
${KIND[tone].shape}

STYLE
- Sentences of 2 to 9 words, one idea each. First person. Concrete nouns, exact numbers written as words.
- Every sentence is something you can see happen. Feelings are shown by what people do. No morals, no "little did I know".
- The logic must hold all the way. Nothing happens twice. Every sentence follows from the one before.
- At most four short spoken lines by other characters, each doing real work.
- 230 to 265 spoken words in total. Count them. Shorter is better than padded.

THE THING ON THEIR HEADS must be one of: ${HEAD.join(', ')}. (block = a cube showing any letter, number or very short word. battery, candle, hourglass and clock can show a level or number.) It can change during the story: a number goes up or down, it goes out, it disappears.

ONLY THESE PLACES CAN BE SHOWN: the town square with shops, the stone monument with the law on it, a shopping street, a rooftop over the town, the edge where the world simply stops and there are only clouds, a green field beyond the edge, a kid's bedroom with a window, a living room, a classroom. People walking, running, holding hands, hugging, jumping, kneeling, crying, hiding, falling, pointing, frozen in place. Someone vanishing, turning to stone, floating up, sinking, becoming giant or tiny. Guards with searchlights. A note, sign or phone message filling the screen. These objects: ${OBJ.join(', ')}.

Completely original: not the plot of a known video, film, book or game. No chess. No real people or brands. Cartoon danger only: no blood, weapons, abuse, self-harm, or dangerous things a kid could copy. Love stays at holding hands.

AN EXAMPLE of this kind, for rhythm and quality only. Yours must share nothing with it: not the opening line, the thing on their heads, the law, the names, the jokes, any sentence or the ending:
${KIND[tone].example}`;

const writePrompt = ({ topic, avoid, learned, tone }) => `${learned?.notes?.length ? `WHAT THE NUMBERS SAY SO FAR (use these when they fit, the rules above win)\n${learned.notes.map(n => `- ${n}`).join('\n')}\n\n` : ''}${learned?.best?.script ? `OUR BEST VIDEO SO FAR, for its rhythm only: how short the lines are, how fast it escalates, how the last line turns. Do not reuse its rule, threat, jokes, numbers or ending.\n<best>\n${learned.best.script}\n</best>\n\n` : ''}${topic ? `Direction from the channel owner: ${topic}\n` : ''}${avoid.length ? `Already made. Yours needs a different thing on their heads, a different law and a different kind of ending:\n${avoid.slice(-20).map(a => `- ${a}`).join('\n')}\n` : ''}Kind of story: ${KIND[tone].what}

Write exactly this, nothing else:
TITLE: two or three words and one emoji, like the name of a song
CAPTION: one short line people will want to answer
TAGS: 3 to 4 words, no #
FACT: how the rule itself is used to win, in one line
WORLD: thing on heads | its #hex | ground pattern (${GROUND.join('/')}) | light ground #hex | second ground #hex
LAW: the law in 2 to 7 words
THEO: what his thing shows at the start, at most 5 letters or digits, or - for nothing
CAST: one line per other character, at most 4 ->  id | person | ${Object.keys(VOICES).join('/')} | skin #hex | shirt #hex | ${HAIR.join('/')} | hair #hex | ${HATS.join('/')} | kid or adult | what their thing shows, or -
STORY:
one sentence per line. Start a line with "id:" (just the spoken words, no "he said") only when a character other than Theo says it out loud.`;

const DIRECT_SYS = `You direct a one-minute animated story in a bright little blocky 3D town. For every numbered piece of narration, write ONE shorthand line saying what is on screen. The picture must show exactly what those words say.

FORMAT, fields separated by spaces:
number spot mood cam who [extras]
spot: ${SNAME.join(' ')} (plaza = town square, law = the stone monument with the law, edge = where the world stops, field = green grass beyond it)
mood: outdoors ${MOODS.out.join('/')} (red = alarm); indoors ${MOODS.in.join('/')} (morning = daylight, lamp = cozy evening, dark = sad night)
cam: ${Object.keys(CAMS).join(' ')} (drone = the whole town from the air, top = straight down)
who: id@mark:action/face, several joined with + . Use - for nobody.
  mark: c l r (center, left, right) ll rr (far) b (behind) f (in front)
  action: ${DO.filter(d => !['loom', 'listen', 'polite', 'tiptoe', 'stand', 'knock', 'count'].includes(d)).join(' ')}
    (hold = holds hands with the person next to them, runhold = running hand in hand, stuck = switched off and frozen, drop = falls from the sky and lands)
  face: ${FACES.join(' ')}
  add %state to change the thing on their head: mia@l:walk/sad%2  or %off or %gone, and %10-50 to count from 10 to 50 during the shot. It keeps that state until you change it again.
  add an effect with ! : leo@c:shock/scared!vanish  (${FX.join(' ')})
  add < or > to look left or right, ^ to face away: theo@l:freeze/scared>
extras: obj=${OBJ.join('|')}  snd=${SND.join('|')}  note="words"  phone="words"  memory (old brown photo look, for the past)  flash (white flash)  beams (searchlights)

RULES
- Shot 1 is plaza day full with theo@c:drop/happy. Shot 2 or 3 is a drone shot of the town. The law is shown at spot law, cam full, when it is said.
- Start in bright day. The story is usually at night when things go wrong. Stay in a place for several pieces, then move. Never the same cam twice in a row.
- About a third wide/full/high/drone, a third medium/low, a third close. Close for every strong feeling. Two or more people in half of the shots, four for a crowd.
- The faces do the acting: use big ones (cry, love, angry, shock), not calm, whenever the words allow it.
- Anyone mentioned who is not in the cast is played by a townsperson: lady, guy, grandpa, worker, girl, boy, or guard and guard2. Keep the same one for the same person.
- If the words name an object on the obj list, add obj= in that shot and have somebody react to it.
- Never leave a shot empty: use - only together with a note, sign, phone or obj, or at spot law, or with cam drone.
- Use note= or phone= only for something somebody really reads in the story, never for spoken words. For a sign or the law, use spot law.
- Theo is on screen when he talks about himself. When he describes someone else, show them.
- When they get caught: flash and beams, guards on both sides. 8 to 14 sounds in the whole video.
- Output only the numbered lines, one for every piece.`;

// ── cutting the narration into shots ──
const wc = s => s.split(/\s+/).filter(Boolean);
function cut(sentence, max = 6) {   // returns the word numbers where a new shot starts: at commas and joining words, never leaving a crumb
  const w = wc(sentence), starts = [0]; if (w.length <= max) return starts;
  let from = 0; while (w.length - from > max) { let best = -1, score = -1; for (let i = from + 2; i <= Math.min(from + max, w.length - 2); i++) { const s = (/[,;:.!?]$/.test(w[i - 1]) ? 5 : 0) + (/^(and|but|so|then|because|until|when|with|in|on|to|from|into|for|like|that|who|while)$/i.test(w[i]) ? 3 : 0) + 1 - Math.abs(i - from - 4) * 0.4; if (s > score) { score = s; best = i; } } if (best < 0) break; starts.push(best); from = best; } return starts;
}

const hex = (v, d) => /^#[0-9a-f]{6}$/i.test((v || '').trim()) ? v.trim() : d, pick = (v, l, d) => l.includes((v || '').trim().toLowerCase()) ? v.trim().toLowerCase() : d;
const BANNED = /\b(roblox|minecraft|fortnite|disney|marvel|pokemon|suicide|kill(?:s|ed)? (?:my|your|him|her|them)sel(?:f|ves)|gun|knife|blood|sexy?|drunk|beer|weed)\b/i;

const state = v => { const t = String(v || '').replace(/[%"'*]/g, '').trim(); return !t || t === '-' || /^nothing$/i.test(t) ? undefined : t.slice(0, 5); };
function parseStory(text) {
  const get = k => (text.match(new RegExp(`^\\W*${k}\\W*:\\s*(.+)$`, 'mi')) || [])[1]?.replace(/\*+/g, '').trim() || '', p = [];
  const castTxt = (text.match(/CAST:([\s\S]*?)\n\W*STORY:/i) || [])[1] || '', body = (text.split(/\n\W*STORY\W*:\W*\n?/i)[1] || '').trim();
  const cast = castTxt.split('\n').map(l => l.replace(/^[-*\s]+/, '').split('|').map(x => x.trim())).filter(f => f.length >= 6).slice(0, 4).map(f => ({ id: f[0].toLowerCase().replace(/[^a-z0-9]/g, ''), kind: /creature/i.test(f[1]) ? 'creature' : 'person', voice: pick(f[2], Object.keys(VOICES), 'man'), skin: hex(f[3], '#f0c39a'), top: hex(f[4], '#3f7fbf'), hair: pick(f[5], HAIR, 'short'), hairColor: hex(f[6], '#3b2a1c'), hat: pick(f[7], HATS, 'none'), kid: /kid/i.test(f[8] || ''), st: state(f[9]) })).filter(c => c.id && c.id !== 'theo');
  const wf = get('WORLD').split('|').map(x => x.trim()), kind = pick(wf[0], HEAD, 'star'), law = get('LAW').replace(/["“”.*]/g, '').trim(), lw = wc(law), world = { top: { kind, color: hex(wf[1], '#ffd23e'), st: NUMBERED[kind] ? String(NUMBERED[kind][0]) : '' }, ground: pick(wf[2], GROUND, 'tiles'), a: hex(wf[3], '#f2e6cf'), b: hex(wf[4], '#7fb7a6'), law: lw.length > 2 ? [lw.slice(0, lw.length >> 1).join(' '), lw.slice(lw.length >> 1).join(' ')] : [law || 'stay inside'], theo: state(get('THEO')) };
  const ids = new Set([...cast.map(c => c.id), ...STOCK.map(c => c.id)]), lines = body.split('\n').map(l => l.replace(/^[-*\d.\s]+(?=[A-Za-z"“])/, '').trim()).filter(Boolean).map(l => { const m = l.match(/^([a-z0-9]+)\s*:\s*(.+)$/i), by = m && ids.has(m[1].toLowerCase()) ? m[1].toLowerCase() : 'narrator'; return { by, say: (by === 'narrator' ? l.replace(/^theo\s*:\s*/i, '') : m[2]).replace(/[“”"*]/g, '').replace(/[—–]/g, ', ').replace(/\s+,/g, ',').trim() }; }).filter(l => /\w/.test(l.say));
  const all = lines.map(l => l.say).join(' '), n = wc(all).length;
  if (!HEAD.includes((wf[0] || '').toLowerCase())) p.push(`the thing on their heads must be one of: ${HEAD.join(', ')}`); if (!law) p.push('no LAW line'); if (lines[0] && wc(lines[0].say).length > 14) p.push('the first sentence is too long (12 words at most)');
  if (n < 205 || n > 290) p.push(`${n} words (want 230 to 265)`); if (lines.length < 28) p.push('put one sentence on each line'); const bad = all.match(BANNED); if (bad) p.push(`not allowed: "${bad[0]}"`); if (!get('TITLE')) p.push('no title');
  return { story: { title: get('TITLE').slice(0, 90), caption: get('CAPTION').slice(0, 180), hashtags: get('TAGS').split(/[,\s]+/).map(t => t.replace(/\W/g, '')).filter(Boolean).slice(0, 4), fact: get('FACT'), cast, lines, world }, words: n, problems: p };
}

// one shorthand line -> { spot, mood, cam, who, extras }, with anything unknown replaced by something sensible
function parseShot(l, ids, prev) {
  const q = {}; l = l.replace(/(note|sign|phone)\s*=\s*"([^"]*)"/gi, (_, k, v) => { q[k.toLowerCase()] = v.slice(0, 80); return ''; }); const t = l.trim().split(/\s+/).slice(1), low = t.map(x => x.toLowerCase()); for (const x of t.filter(x => x.includes('=') && !x.includes('@'))) { const [k, v] = x.split('='); q[k.toLowerCase()] = v; }
  const spot = t.find(x => SPOTS[x]) || prev?.spot || 'plaza', out = OUT.has(SPOTS[spot][0]), moods = out ? MOODS.out : MOODS.in, mood = t.find(x => moods.includes(x)) || (prev && moods.includes(prev.mood) ? prev.mood : out ? 'day' : 'lamp'), cam = t.find(x => CAMS[x]) || 'medium', used = new Set();
  const who = t.filter(x => x.includes('@')).join('+').split('+').filter(Boolean).map(x => { let top = null, count = null; x = x.replace(/%([a-z0-9]+)(?:-(\d+))?%?/i, (_, a, b) => { if (b && isFinite(a)) { count = [+a, +b]; top = b; } else top = a.toLowerCase() === 'off' || a.toLowerCase() === 'gone' ? a.toLowerCase() : a.slice(0, 5); return ''; }); const m = x.match(/^([a-z0-9]+)@([a-z]+):?([a-z]*)\/?([a-z]*)([<>^]?)(?:!([a-z]+))?([<>^]?)/i); if (!m || !ids[m[1].toLowerCase()]) return null; const id = m[1].toLowerCase(), cr = ids[id] === 'creature'; let mk = MARKS[m[2]] ? m[2] : 'c'; if (used.has(mk)) mk = ['l', 'r', 'c', 'll', 'rr', 'b', 'f'].find(z => !used.has(z)); used.add(mk); const cd = ['loom', 'listen', 'polite', 'tiptoe', 'stand'], d = m[3].toLowerCase(); return { id, mark: mk, do: cr ? (cd.includes(d) ? d : d === 'walk' || d === 'run' ? 'tiptoe' : 'stand') : DO.includes(d) && !cd.includes(d) ? d : 'idle', face: FACES.includes(m[4]) ? m[4] : 'calm', look: m[5] || m[7] || '', top, count, fx: FX_SHOW.includes(m[6]) ? m[6] : null }; }).filter(Boolean).slice(0, 4);
  return { spot, mood, cam, obj: OBJ.includes(q.obj) || ['football', 'trophy', 'globe', 'browncube', 'bills', 'turkey', 'cheese', 'shredder', 'goose', 'recliner', 'grill', 'bus', 'coffee', 'tvcam', 'foldtable', 'broken', 'van', 'ticket', 'pepper', 'milk'].includes(q.obj) ? q.obj : null, who: who.filter((o, i) => who.findIndex(z => z.id === o.id) === i), snd: SND.includes(q.snd) || SND_SHOW.includes(q.snd) ? q.snd : null, card: q.note ? ['note', q.note] : q.sign ? ['sign', q.sign] : q.phone ? ['phone', q.phone] : null, clock: /^\d{1,2}:\d\d$/.test(q.clock || '') ? q.clock.split(':').map(Number) : null, open: q.door === 'open', memory: low.includes('memory'), fx: ['flash', 'beams'].filter(z => low.includes(z)) };
}

// shorthand -> positions. The camera keeps everyone in frame, stays inside rooms, and changes side from shot to shot.
const KIDS = new Set(['theo', 'girl', 'boy']);
function stage(s, i, ids) {
  const [place, sx, sz, dir, depth] = SPOTS[s.spot], face = dir < 0 ? 0 : PI, cr = s.who.some(o => ids[o.id] === 'creature' || o.fx === 'giant'), R = { place, mood: s.mood, who: [] };
  for (const o of s.who) { const [mx, mz] = MARKS[o.mark], big = ids[o.id] === 'creature', inDoor = !OUT.has(place), pair = s.who.length > 1 && ['hold', 'runhold', 'hug'].includes(o.do), near = pair && s.who.length === 2 ? Math.sign(mx || 1) * (o.do === 'hug' ? 1.2 : 1.55) : mx, px = sx + (dir < 0 ? near : -near), pz = sz + (dir < 0 ? (pair ? 0 : mz) : -(pair ? 0 : mz)); const turn = pair && o.do === 'hug' ? -Math.sign(near) * 1.25 : o.look === '^' ? PI : o.look === '<' ? -0.8 : o.look === '>' ? 0.8 : -Math.sign(mx) * 0.18; const e = { id: o.id, p: [px, pz, face + turn * (o.look === '^' ? 1 : 1), big && inDoor ? -2.4 : 0], do: o.do, face: o.face }; if (pair) e.side = near < 0 ? 1 : -1; if (o.count) e.count = o.count; if (o.top != null) e.top = o.top; if (o.do === 'runhold') { const v = 6; e.p2 = [px, pz - dir * v, face, e.p[3]]; e.p = [px, pz + dir * v, face, e.p[3]]; } if (o.fx) e.fx = o.fx; if (['walk', 'run', 'tiptoe'].includes(o.do)) { const v = o.do === 'run' ? 5 : 2.4, a = face + (o.look === '<' ? -1.35 : o.look === '^' ? PI : o.look === '>' ? 1.35 : mx > 0 ? -1.2 : 1.2); e.p[2] = a; const s0 = Math.sin(a) * v * 0.5, c0 = Math.cos(a) * v * 0.5; e.p2 = [px + s0, pz + c0, a, e.p[3]]; e.p = [px - s0, pz - c0, a, e.p[3]]; } R.who.push(e); }
  let [d, h, ly, fov] = CAMS[s.cam]; const xs = R.who.map(o => (o.p2 ? (o.p[0] + o.p2[0]) / 2 : o.p[0])), cx = xs.length ? (s.cam === 'close' ? xs[0] : (Math.max(...xs) + Math.min(...xs)) / 2) : sx, span = xs.length > 1 && s.cam !== 'close' ? Math.max(...xs) - Math.min(...xs) : 0, zs = R.who.map(o => (o.p2 ? (o.p[1] + o.p2[1]) / 2 : o.p[1])), cz = s.who.some(o => o.do === 'runhold') ? sz : zs.length ? (s.cam === 'close' ? zs[0] : dir < 0 ? Math.max(...zs) : Math.min(...zs)) : sz;
  const out = OUT.has(place), air = s.cam === 'drone' || s.cam === 'top'; if (cr) { d = Math.max(d, out ? 15 : 11); ly += out ? 2.2 : 0.8; if (s.cam !== 'low') h = Math.max(h, 5); } if (['sleep', 'fall', 'hide', 'sit'].includes(R.who[0]?.do) && s.who.length === 1) ly -= 1.1;
  if (s.who.length === 1 && ids[s.who[0].id] && KIDS.has(s.who[0].id)) ly -= s.cam === 'close' ? 1.35 : 0.7; if (s.who.some(o => o.do === 'drop' || o.do === 'jump')) { d = Math.max(d, 13); ly += 0.8; } if (s.who.some(o => o.do === 'runhold')) d = Math.max(d, 14); if (!s.who.length && !air) ly = 4.2; if (s.spot === 'law' && !air) { const far = s.who.length ? 22 : 31; if (s.cam !== 'close' && s.cam !== 'medium') { d = Math.max(d, far); ly = 5.6; h = Math.min(h, 5.4); } } const sinking = s.who.some(o => o.fx === 'sink' || o.fx === 'tiny'); if (sinking) ly -= 1.2; d = Math.max(d, (span + 3.4) / (2 * Math.tan(fov * PI / 360) * 0.5625)); if (!air || !out) d = Math.min(d, depth - Math.abs(cz - sz) * 0.5); if (!out) h = Math.min(h, 8.2); const lim = place === 'hall' ? 2.7 : place === 'room' ? 7 : place === 'school' ? 10 : place === 'roof' ? 15 : ['studio', 'dinner', 'hq', 'dmv', 'circle'].includes(place) ? 9 : place === 'stadium' ? 26 : 60, side = (i % 2 ? 1 : -1) * (s.cam === 'close' ? 0.18 : s.spot === 'law' ? 0.1 : s.who.some(o => o.do === 'runhold') ? 0.12 : 0.3), back = s.cam === 'behind' ? -1 : 1, k = s.cam === 'wide' || s.cam === 'high' ? 1.06 : 0.86, clampX = x => Math.max(-lim, Math.min(lim, x));
  if (back < 0) d = Math.min(d, place === 'town' ? 9 : 5.5); const at = q => [+clampX(cx + Math.sin(side) * d * q).toFixed(2), h, +(cz - dir * back * Math.cos(side) * d * q).toFixed(2)].map((v, n) => n === 1 && air ? h * (q < 1 ? 0.8 : 1) : v), tgt = [+cx.toFixed(2), ly, +(cz + (s.cam === 'behind' ? dir * -4 * -1 : 0)).toFixed(2)];
  R.cam = [at(1), tgt, fov, at(k), [tgt[0], +(ly + (sinking ? -1 : 0.1)).toFixed(2), tgt[2]], fov - 3];
  const mv = R.who.filter(o => o.p2); if (mv.length && !air && (mv[0].do === 'runhold' || ['close', 'medium', 'low'].includes(s.cam))) for (const a of [0, 2]) { const w = mv.reduce((n, o) => n + o.p2[a === 2 ? 1 : 0] - o.p[a === 2 ? 1 : 0], 0) / mv.length / 2; for (const c of [0, 1]) R.cam[c][a] = +(R.cam[c][a] - w).toFixed(2); for (const c of [3, 4]) R.cam[c][a] = +(R.cam[c][a] + w).toFixed(2); R.ride = 1; }
  if (s.obj) { const solo = !s.who.length, ox = solo ? 0 : s.who.length > 1 ? 0.2 : 2.3 * (i % 2 ? 1 : -1), oz = solo ? 0 : -1.7; R.obj = [s.obj, sx + (dir < 0 ? ox : -ox), sz + (dir < 0 ? oz : -oz), face + (solo ? 0.25 : -Math.sign(ox) * 0.3)]; if (solo) { R.cam[1][1] = R.cam[4][1] = 2.6; } else if (s.who.length === 1 && s.cam !== 'close') { const mid = (cx * 1.3 + R.obj[1] * 0.7) / 2; R.cam[0][0] = +clampX(R.cam[0][0] + mid - cx).toFixed(2); R.cam[3][0] = +clampX(R.cam[3][0] + mid - cx).toFixed(2); R.cam[1][0] = R.cam[4][0] = +mid.toFixed(2); } }
  if (s.memory) R.tint = 'memory'; if (s.fx?.length) R.fx = [...s.fx]; if (s.clock) { R.place = 'hall'; R.mood = MOODS.in.includes(s.mood) ? s.mood : 'lamp'; R.clock = s.clock; R.who = []; R.cam = [[-1.6, 6.9, -5.2], [5.8, 6.6, -5.8], 38, [0.6, 6.8, -5.4], [5.8, 6.6, -5.8], 34]; }
  if (s.card) { R.card = s.card; R.who = []; R.cam = [[sx + 0.2, 5.6, sz - dir * 3.6], [sx, 5.1, sz], 56, [sx + 0.15, 5.5, sz - dir * 3.2], [sx, 5.15, sz], 50]; }
  if (s.open && place === 'hall') R.baseOpen = 1; if (s.snd) R.snd = s.snd; if (s.who.some(o => o.fx === 'vanish' || o.fx === 'giant')) R.fx = [...(R.fx || []), 'shake']; R.auto = 1; return R;
}
// the object a piece of narration names, so the picture never misses it
const OBJ_WORDS = { tv: 'tv|television', trashcan: 'trash ?can|garbage', bathtub: 'bathtub|tub', shoes: 'shoes?|sneakers?|boots?', bike: 'bike|bicycle', table: 'table|desk', bed: 'bed', box: 'box|package|boxes', dog: 'dog|puppy', cat: 'cat|kitten', fridge: 'fridge|refrigerator' };
const namedObj = t => OBJ.find(o => new RegExp(`\\b(?:${OBJ_WORDS[o] || o + 's?'})\\b`, 'i').test(t));

/** Make one story ready for story-render.js. `past` = earlier titles. Returns the story; .cost fields are up to the caller's ask(). */
async function makeStory(ask, { topic, learned = null, past = [], tone = null, tries = 3, log = () => {} } = {}) {
  tone = TONES.includes(tone) ? tone : TONES[Math.floor(Math.random() * TONES.length)];
  const write = extra => ask({ ...WRITER, system: writeSys(tone), prompt: writePrompt({ topic, avoid: past, learned, tone }) + extra }), SEEDS = [`Use one of these on their heads: ${HEAD.slice(1, 8).join(', ')}.`, `Use one of these on their heads: ${HEAD.slice(8, 14).join(', ')}.`, `Use one of these on their heads: ${HEAD.slice(14).join(', ')}, block.`];
  const settled = await Promise.allSettled(SEEDS.slice(0, DRAFTS).map(s => write('\n\n' + s))), drafts = settled.filter(x => x.status === 'fulfilled').map(x => x.value); if (!drafts.length) throw new Error(`The story writer did not answer: ${settled[0]?.reason?.message || 'no reason given'}`);
  let r = null, note = ''; for (let i = 0; i < tries; i++) {
    r = parseStory(await write(`\n\nHere are ${drafts.length} drafts. Pick the one with the strongest big idea, the clearest logic and the best ending. Then rewrite it better: fix anything confusing or inconsistent, make sure breaking the law does the same thing every time, make sure the way they win was planted early, make sure nothing happens twice, make sure nothing is borrowed from the example, cut weak lines, keep every sentence showable, and make the last line land. Send only the finished version in the format above.\n\n${drafts.map((d, k) => `=== DRAFT ${k + 1} ===\n${d}`).join('\n\n')}${note}`));
    const c = copied(r.story.lines.map(l => l.say).join(' '), tone); if (c.length > 1) r.problems.push(`it borrows from the example: ${c.join(', ')}. Replace all of that with something of your own`);
    if (!r.problems.length) break; log(`polish try ${i + 1}: ${r.problems.join('; ')}`); note = `\n\nYour last try was rejected: ${r.problems.join('; ')}. Send it again, fixed.`; const ok = r.problems.length === 1 && /borrows/.test(r.problems[0]) ? r : drafts.map(parseStory).find(d => !d.problems.length); if (i === tries - 1) { if (!ok) throw new Error('No usable story: ' + r.problems.join('; ')); r = ok; } }
  return direct(ask, { ...r.story, tone, words: r.words });
}
/** A finished script (as parseStory returns it) -> every shot. `shorthand` = the director's lines, when a person wrote them. */
async function direct(ask, st, shorthand = null) {
  const r = { words: st.words ?? wc(st.lines.map(l => l.say).join(' ')).length }; for (const c of st.cast) if (c.kid) KIDS.add(c.id); else KIDS.delete(c.id);
  const ids = { theo: 'person', ...Object.fromEntries(STOCK.map(c => [c.id, 'person'])), ...Object.fromEntries(st.cast.map(c => [c.id, c.kind])) }, pieces = []; st.lines.forEach((l, li) => { const w = wc(l.say), s = cut(l.say); s.forEach((a, k) => pieces.push({ li, w: a, txt: w.slice(a, s[k + 1]).join(' '), by: l.by })); });
  const brief = `ON THEIR HEADS: ${st.world.top.kind}. Theo's shows ${st.world.theo || 'nothing special'}.\nLAW: ${st.world.law.join(' ')}\nCAST: theo (the narrator, a kid)${st.cast.map(c => `, ${c.id} (${c.kind}${c.kid ? ', a kid' : ''}${c.st ? `, shows ${c.st}` : ''})`).join('')}\nHOW THEY WIN: ${st.fact}\n\nNARRATION, in numbered pieces:\n${pieces.map((p, i) => `${i + 1}. ${p.by === 'narrator' ? '' : `[${p.by} says] `}${p.txt}`).join('\n')}`;
  let shots = {}; for (let i = 0; i < 2; i++) { const missing = pieces.map((_, n) => n + 1).filter(n => !shots[n]); if (missing.length <= (i ? 99 : 0)) if (!missing.length) break; const t = shorthand && !i ? shorthand : await ask({ ...DIRECTOR, system: DIRECT_SYS, prompt: brief + (i ? `\n\nOnly these numbers are missing: ${missing.join(', ')}` : '') }); for (const l of t.split('\n')) { const m = l.trim().match(/^(\d+)[.)]?\s+\S/); if (m && pieces[m[1] - 1]) shots[m[1]] = l.trim(); } }
  let prev = null; const got = pieces.map((p, i) => { const s = shots[i + 1] ? parseShot(shots[i + 1], ids, prev) : { ...prev, who: (prev?.who || []).map(o => ({ ...o, count: null, fx: null })), snd: null, card: null, clock: null, obj: null, fx: [], cam: 'medium' }; if (s.card && (p.by !== 'narrator' || s.card[0] === 'sign')) { if (s.card[0] === 'sign' && p.by === 'narrator') Object.assign(s, { spot: 'law', cam: 'full', who: [], mood: OUT.has(SPOTS[prev?.spot || 'plaza'][0]) ? prev?.mood || 'day' : 'day' }); s.card = null; } if (prev && s.cam === prev.cam) s.cam = { wide: 'medium', full: 'low', medium: 'full', close: 'medium', low: 'medium', high: 'medium', behind: 'full', drone: 'wide', top: 'full' }[s.cam]; if (p.by !== 'narrator' && !s.card && !s.clock && !s.who.some(o => o.id === p.by)) s.who = [...s.who.filter(o => o.mark !== 'c').slice(0, 2), { id: p.by, mark: 'c', do: ids[p.by] === 'creature' ? 'polite' : 'idle', face: 'calm', look: '', fx: null }]; return prev = s; });
  // a card or clock is worth one look: the next shot goes back to the people
  const seen = new Set(); let clocks = 0; got.forEach(s => { if (s.card) { const k = s.card.join(); if (seen.has(k)) s.card = null; seen.add(k); } if (s.clock && clocks++) s.clock = null; });
  got.forEach((s, i) => { const o = namedObj(pieces[i].txt); if (!o || o === st.world.top.kind || s.card || s.clock || s.spot === 'law' || ['drone', 'top'].includes(s.cam)) return; if (s.who.length) { s.obj = o; return; } s.obj = o; if (/\b(now|just|only|sits?|sat|becomes?|became|turn(s|ed)? into|into|left|of|is|are)\b/i.test(pieces[i].txt) && !/\bI\b/.test(pieces[i].txt) && pieces[i].by === 'narrator') { s.who = []; if (['close', 'wide', 'high'].includes(s.cam)) s.cam = 'medium'; } });
  // an empty street is a wasted second: keep whoever was just there, or Theo watching
  got.forEach((s, i) => { if (!s.who.length && !s.card && !s.clock && !s.obj && s.spot !== 'law' && s.cam !== 'drone') { const p = got[i - 1]; s.who = p?.who.length && p.spot === s.spot && !p.who.some(o => ['vanish', 'sink'].includes(o.fx)) ? p.who.map(o => ({ ...o, fx: null })) : [{ id: 'theo', mark: 'c', do: 'think', face: 'worried', look: '', fx: null }]; } if (s.card) s.obj = null; });
  // what is on each head stays that way until the story changes it
  const heads = { theo: st.world.theo, ...Object.fromEntries(st.cast.map(c => [c.id, c.st])) }; for (const s of got) for (const o of s.who) { if (o.top != null) heads[o.id] = o.top; else if (heads[o.id] != null) o.top = heads[o.id]; }
  const kind = st.world.top.kind, stock = {}; STOCK.forEach((c, i) => { stock[c.id] = NUMBERED[kind] ? String(NUMBERED[kind][i % 6]) : kind === 'block' ? (/^\d+$/.test(st.world.theo || '') ? String([5, 12, 3, 27, 8, 2, 15, 31][i]) : 'BKMSRTEO'[i]) : undefined; });
  const lines = st.lines.map((l, li) => ({ by: l.by, say: l.say, shots: pieces.map((p, i) => ({ p, i })).filter(x => x.p.li === li).map(({ p, i }) => ({ ...(p.w ? { w: p.w } : {}), ...stage(got[i], i, ids) })) })); for (const [i, l] of lines.entries()) { l.gap = /[.!?]$/.test(l.say) ? 0.05 : 0.02; if (i === lines.length - 1) l.after = 0.7; }
  return { title: st.title, tone: st.tone, world: { ...st.world, tops: Object.fromEntries(Object.entries({ ...stock, theo: st.world.theo }).filter(([, v]) => v != null).map(([k, v]) => [k, { st: v }])) }, names: ['Theo', ...st.cast.map(c => c.id[0].toUpperCase() + c.id.slice(1))], caption: st.caption, hashtags: [...new Set(['robloxstory', ...st.hashtags])].slice(0, 5), fact: st.fact, cast: [...STOCK.filter(c => !st.cast.some(z => z.id === c.id) && got.some(s => s.who.some(o => o.id === c.id))), ...st.cast], voices: { ...STOCK_VOICE, ...Object.fromEntries(st.cast.map(c => [c.id, { voice: VOICES[c.voice], creature: c.kind === 'creature' }])) }, lines, words: r.words, shots: pieces.length, directed: Object.keys(shots).length };
}
module.exports = { makeStory, direct, TONES, parseStory, parseShot, stage, cut, SPOTS, STOCK, STOCK_VOICE, VOICES, HAIR, CAMS, MOODS, MARKS, FACES, SND: [...SND, ...SND_SHOW] };

if (require.main === module) {   // node story-auto.js out.json [--topic "..."]   (local test: uses the Claude Code login on this PC)
  const fs = require('fs'), path = require('path'), os = require('os'), { spawn } = require('child_process'), [, , out, ...a] = process.argv, opt = k => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : null; }, costs = [];
  const ask = ({ model, effort, system, prompt }) => new Promise((ok, no) => { const p = spawn('claude', ['-p', '--model', model, '--effort', effort, '--output-format', 'json', '--tools', '', '--system-prompt', system], { cwd: os.tmpdir() }); let o = '', e = ''; p.stdout.on('data', d => o += d); p.stderr.on('data', d => e += d); p.on('error', no); const t0 = Date.now(); p.on('close', c => { try { const j = JSON.parse(o); if (process.env.SKIT_DEBUG) { fs.appendFileSync(process.env.SKIT_DEBUG, `
===== ${model} ${((Date.now() - t0) / 1000).toFixed(0)}s ${j.usage?.output_tokens} out
${j.result}
`); } if (j.is_error) return no(new Error(j.result)); costs.push({ model, usd: j.total_cost_usd, in: (j.usage.input_tokens || 0) + (j.usage.cache_creation_input_tokens || 0) + (j.usage.cache_read_input_tokens || 0), out: j.usage.output_tokens, models: Object.keys(j.modelUsage || {}) }); ok(j.result); } catch { no(new Error(`claude ${c}: ${(e || o).slice(0, 300)}`)); } }); p.stdin.end(prompt); });
  const dir = path.dirname(path.resolve(out)), past = [...fs.readdirSync(dir).filter(f => f.endsWith('.story.json') && f !== path.basename(out)).map(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).title)];
  makeStory(ask, { topic: opt('topic'), past, tone: opt('tone'), log: console.log }).then(s => { fs.writeFileSync(out, JSON.stringify(s, null, 1)); console.log(`## ${s.title}  (${s.words} words, ${s.shots} shots, ${s.directed} directed)\n${s.lines.map(l => (l.by === 'narrator' ? '' : l.by.toUpperCase() + ': ') + l.say).join('\n')}\nFACT: ${s.fact}`); for (const c of costs) console.log(`${c.model}: ${c.in} in, ${c.out} out, $${c.usd.toFixed(4)} [${c.models}]`); console.log(`TOTAL $${costs.reduce((n, c) => n + c.usd, 0).toFixed(4)}`); }).catch(e => { console.error(e.message); process.exit(1); });
}
