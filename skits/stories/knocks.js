// "In this town, everybody knocks twice." An original story.
// Each line: who speaks, what they say, and the shots shown while it plays. A shot starts on a word (w = word number, 0-based).
// cam: [from, look at, lens] or [from, look at, lens, end from, end look at, end lens]. Units: a person is about 5 tall.
// Places: street (our house is at x=0, door at z=-4; Gary's lot is x=22) and hall (front door z=9, basement door z=-9).
const PI = Math.PI;
const N = (say, shots, o = {}) => ({ by: 'narrator', say, shots, ...o });
const theo = (p, d, face, o = {}) => ({ id: 'theo', p, do: d, face, ...o });

module.exports = {
  title: 'In This Town, Everybody Knocks Twice',
  caption: 'what would you have done?', hashtags: ['inthistown', 'roblox', 'robloxstory', 'scarystory'],
  music: 'eerie',
  lines: [
    N('In this town, everybody knocks twice.', [
      { place: 'street', mood: 'night', cam: [[7.0, 5.6, -0.5], [0, 4.0, -1.95], 52, [6.0, 5.3, -0.6], [0, 4.1, -1.95], 50], who: [theo([0, -1.5, 2.15, 0.5], 'knock', 'happy')] },
    ], { knocks: ['front2'], after: 0.12, speed: 1.08 }),
    N("Because if you hear three, it's not a person.", [
      { place: 'hall', mood: 'dark', cam: [[0.6, 4.6, -1.6], [0, 4.5, 9], 54, [0.3, 4.6, 2.6], [0, 4.9, 9], 48], behind: 'knocker', who: [] },
      { w: 6, place: 'street', mood: 'red', cam: [[2.6, 1.7, 18], [0, 6.2, 2], 56, [2.0, 1.5, 15.5], [0, 6.6, 2], 54], who: [{ id: 'knocker', p: [0, 2.4, 0.12, 0.05], do: 'loom' }], quiet: 1 },
    ], { after: 0.1 }),   // the rule is said like an ordinary fact: no knocks, boom, shake or stressed words. The picture is the scary part.
    N('The pizza guy knocks twice.', [
      { place: 'street', mood: 'dusk', cam: [[-15.6, 5.8, -0.4], [-22, 4.4, -2.2], 56, [-16.4, 5.6, -0.5], [-22, 4.5, -2.2], 53], who: [{ id: 'pizza', p: [-22, -1.5, 2.1, 0.5], do: 'knock', face: 'happy', prop: 'pizza' }] },
    ], { knocks: ['quick2'], gap: 0.02 }),
    N('The mailman knocks twice.', [
      { place: 'street', mood: 'day', cam: [[-50.4, 5.8, -0.4], [-44, 4.4, -2.2], 56, [-49.6, 5.6, -0.5], [-44, 4.5, -2.2], 53], who: [{ id: 'mail', p: [-44, -1.5, -2.1, 0.5], do: 'knock', face: 'calm', prop: 'letter', left: 1 }] },
    ], { knocks: ['quick2'], gap: 0.02 }),
    N('Even robbers knock twice.', [
      { place: 'street', mood: 'night', cam: [[-15.4, 6.6, 0.4], [-22, 4.3, -2.2], 56, [-16.6, 5.8, -0.2], [-22, 4.5, -2.2], 50], who: [{ id: 'robber', p: [-22, -1.5, 2.1, 0.5], do: 'knock', face: 'side', prop: 'sack' }] },
    ], { knocks: ['quick2'], after: 0.25, accent: ['robbers'] }),
    N('My neighbor Gary answered three knocks once.', [
      { place: 'street', mood: 'night', cam: [[24.6, 5.8, 7.4], [22, 4.2, -3.4], 46, [23.8, 5.6, 5.0], [22, 4.5, -3.4], 42], garyOpen: 1, who: [{ id: 'gary', p: [22, -2.9, 0.15, 0.5], do: 'idle', face: 'smug', prop: 'mug' }] },
      { w: 4, place: 'street', mood: 'red', cam: [[18.6, 2.4, 17], [22.2, 5.8, 0], 54, [19.2, 2.2, 14.5], [22.2, 5.9, 0], 52], garyOpen: 1, who: [{ id: 'gary', p: [21.4, -1.9, 0.1, 0.5], do: 'shock', face: 'shock' }, { id: 'knocker', p: [24.0, 4.2, 3.6, 0.05], do: 'loom' }] },
    ], { accent: ['three'] }),
    N('Now his house is just a door.', [
      { place: 'street', mood: 'day', garyGone: 1, cam: [[24.4, 5.2, 7.5], [22, 3.8, -4], 50, [26.5, 8, 18], [21.4, 3.6, -4], 54], who: [theo([19.0, 1.6, 2.5, 0.1], 'idle', 'worried')] },
    ], { after: 0.35, accent: ['door'] }),
    N("I'm Theo. When my dad works nights, locking up is my job.", [
      { place: 'hall', mood: 'warm', cam: [[0.9, 5.2, 0.4], [0, 3.5, 6], 58, [0.6, 5.0, 1.3], [0, 3.6, 6], 54], who: [theo([0, 6.2, 3.1, 0], 'salute', 'happy')] },
      { w: 2, place: 'street', mood: 'night', cam: [[7, 7.0, 17.5], [2.6, 3.4, -1], 50, [8, 6.6, 16.5], [3.2, 3.4, -1], 48], who: [{ id: 'dad', p: [2.0, 3.6, 1.0, 0.1], p2: [6.0, 5.2, 1.0, 0.1], do: 'walk', face: 'happy', prop: 'case' }, theo([0, -2.2, 0.35, 0.5], 'wave', 'happy')], frontOpen: 1 },
      { w: 7, place: 'hall', mood: 'warm', cam: [[4.8, 6.6, 2.6], [0, 3.8, 8], 56, [4.2, 6.0, 3.6], [0, 3.9, 8.2], 50], who: [theo([-0.6, 6.7, 0.5, 0], 'lock', 'determined')] },
    ], { sfx: [['lock', 9]] }),
    N('Rule two. It can copy any voice it has ever heard.', [
      { place: 'street', mood: 'night', cam: [[-7, 2.2, 21], [-12, 5.4, 1], 48, [-7.6, 2.0, 19], [-12, 5.6, 1], 46], who: [{ id: 'knocker', p: [-12.8, 2.8, 0.75, 0.05], do: 'listen' }, { id: 'mail', p: [-10.4, 5.6, 1.3, 0.1], p2: [-7.2, 5.8, 1.3, 0.1], do: 'walk', face: 'happy' }] },
    ]),
    N('Last night, at eleven fifty-eight, I heard it.', [
      { place: 'hall', mood: 'lamp', cam: [[-1.6, 6.9, -5.2], [5.8, 6.6, -5.8], 38, [0.6, 6.8, -5.4], [5.8, 6.6, -5.8], 34], clock: [11, 58], who: [] },
      { w: 5, place: 'hall', mood: 'lamp', cam: [[-2.8, 7.4, -4.8], [2.9, 3.0, 3.6], 60, [-2.6, 6.6, -3.8], [3.0, 3.1, 3.4], 56], who: [theo([3.9, 2.2, -1.5, 0.35], 'sit', 'sleepy', { prop: 'phone' })] },
    ], { sfx: [['tick', 0], ['tick', 2], ['tick', 4]] }),
    { by: 'fx', hold: 1.75, knocks: ['slow3'], shots: [
      { place: 'hall', mood: 'lamp', cam: [[1.6, 4.0, -1.0], [0, 4.5, 9], 52, [1.2, 4.0, 1.6], [0, 4.6, 9], 46], who: [] },
      { at: 1.2, place: 'hall', mood: 'lamp', cam: [[-1.9, 4.4, 2.0], [3.9, 3.7, 2.2], 46, [-1.0, 4.3, 2.0], [3.9, 3.8, 2.2], 40], who: [theo([3.9, 2.2, -1.5, 0.35], 'sit', 'shock', { prop: 'phone' })], fx: ['shake'] }] },
    { by: 'fake', say: 'Open up, buddy. I forgot my keys.', shots: [
      { place: 'hall', mood: 'lamp', behind: 'dadshape', cam: [[2.6, 7.2, -1.4], [0.2, 4.0, 8.4], 54, [2.2, 6.6, 0.2], [0.2, 4.3, 8.6], 50], who: [theo([1.4, 4.4, -0.3, 0], 'freeze', 'scared')] }], after: 0.1 },
    N('It sounded exactly like my dad.', [
      { place: 'hall', mood: 'lamp', cam: [[-1.3, 4.8, 8.4], [1.3, 3.7, 3.4], 50, [-0.9, 4.7, 7.8], [1.3, 3.8, 3.4], 44], who: [theo([1.3, 3.4, -0.45, 0], 'freeze', 'worried')] },
    ]),
    N("But my dad doesn't call me buddy. He calls me Captain.", [
      { place: 'hall', mood: 'lamp', behind: 'dadshape', cam: [[-1.6, 4.7, 1.6], [0, 4.8, 9], 46, [-1.0, 4.8, 3.6], [0, 5.0, 9], 40], who: [] },
      { w: 7, place: 'hall', mood: 'warm', tint: 'memory', cam: [[0, 5.0, 8.5], [-0.1, 3.9, 0.8], 60, [0, 4.9, 7.9], [-0.1, 4.0, 0.8], 56], who: [{ id: 'dad', p: [1.35, 0.6, -0.12, 0], do: 'salute', face: 'happy' }, theo([-1.5, 1.2, 0.15, 0], 'salute', 'happy')] },
    ], { accent: ['buddy', 'Captain'] }),
    N('Then my phone buzzed.', [
      { place: 'hall', mood: 'lamp', phone: ['Dad', 'still at work', 'did you lock the door, captain?'], cam: [[0.2, 5.6, -2.4], [0, 5.1, 1.2], 56, [0.15, 5.5, -2.0], [0, 5.15, 1.2], 50], who: [] },
    ], { sfx: [['buzz', 2]], after: 1.15 }),
    N('So I looked through the peephole.', [
      { place: 'hall', mood: 'lamp', cam: [[4.6, 5.8, 4.6], [0, 3.8, 7.9], 56, [3.8, 5.4, 5.2], [0, 3.9, 8.0], 50], who: [theo([-0.1, 7.1, 0.55, 0], 'peek', 'scared')] },
    ]),
    N('Nobody was there.', [
      { place: 'street', mood: 'night', peephole: 1, cam: [[0, 5.0, 1.4], [0, 3.6, 14], 88, [0, 5.0, 1.4], [0.9, 3.7, 14], 88], who: [] },
    ], { after: 0.3 }),
    { by: 'fx', hold: 1.6, knocks: ['slow3b'], shots: [
      { place: 'hall', mood: 'lamp', cam: [[0.5, 4.5, 1.6], [0, 3.9, 7], 46, [0.35, 4.4, 2.6], [0, 4.0, 7], 42], who: [theo([0, 6.9, 3.05, 0], 'freeze', 'shock')] }] },
    N("The knocking wasn't coming from the front door.", [
      { place: 'hall', mood: 'lamp', cam: [[2.4, 7.2, 8.6], [-0.1, 3.9, -3], 56, [2.1, 6.8, 8.0], [-0.1, 4.0, -4], 52], who: [theo([0.3, 4.2, 3.14, 0], 'freeze', 'scared')] },
    ], { accent: ['front'] }),
    N('It was coming from the basement.', [
      { place: 'hall', mood: 'dark', cam: [[0.6, 4.6, 1.8], [0, 4.3, -9], 50, [0.2, 4.4, -3.4], [0, 4.5, -9], 44], who: [] },
    ], { accent: ['basement'], after: 0.2, hit: 1 }),
    N('The handle turned. The lights went out.', [
      { place: 'hall', mood: 'dark', handle: 1, cam: [[2.9, 3.7, -5.4], [1.15, 3.2, -8.9], 34, [2.5, 3.6, -6.0], [1.15, 3.15, -8.9], 28], who: [] },
      { w: 3, place: 'hall', mood: 'black', baseOpen: 0.6, eyes: 1, cam: [[2.4, 6.6, 5.6], [0.4, 4.2, -8], 46, [2.1, 6.2, 3.6], [0.5, 4.5, -8], 42], who: [theo([0.1, -2.6, 3.14, 0], 'freeze', 'scared')] },
    ], { sfx: [['creak', 1], ['off', 5]] }),
    N('But if three knocks means a monster, then two means a person.', [
      { place: 'hall', mood: 'black', cam: [[-1.0, 4.8, -7.6], [0.4, 3.6, -2.0], 50, [-0.7, 4.6, -6.6], [0.4, 3.7, -2.0], 46], who: [theo([0.4, -1.8, 3.4, 0], 'freeze', 'worried')] },
      { w: 6, place: 'hall', mood: 'black', cam: [[0.0, 4.2, -5.6], [0.4, 3.85, -1.8], 46, [0.1, 4.15, -5.1], [0.4, 3.9, -1.8], 42], who: [theo([0.4, -1.8, 3.2, 0], 'freeze', 'determined')] },
    ], { accent: ['three', 'two'] }),
    N('So I walked up, and I knocked twice.', [
      { place: 'hall', mood: 'black', eyes: 1, baseOpen: 0.1, cam: [[2.6, 7.2, 2.2], [0.1, 3.8, -8], 50, [2.2, 6.4, -0.4], [0.1, 4.0, -8], 46], who: [theo([0.2, -2.6, 3.14, 0], 'walk', 'determined', { p2: [0.1, -6.2, 3.14, 0] })] },
      { w: 5, place: 'hall', mood: 'black', eyes: 1, baseOpen: 0.1, cam: [[5.5, 5.4, -5.2], [0, 4.1, -7.5], 56, [5.0, 5.2, -5.3], [0, 4.2, -7.5], 52], who: [theo([0, -6.7, 2.15, 0], 'knock', 'determined')] },
    ], { knocks: ['base2'], after: 0.9, accent: ['twice'] }),
    { by: 'monster', say: 'Oh. Sorry. Wrong house.', shots: [
      { place: 'hall', mood: 'lamp', baseOpen: 0.95, cam: [[2.0, 4.6, 4.6], [-0.1, 4.6, -9], 44, [1.7, 4.6, 3.0], [-0.1, 4.8, -9], 40], who: [{ id: 'knocker', p: [0, -8.4, 0.1, -2.6], do: 'polite' }, theo([-1.0, -4.2, 2.9, 0], 'freeze', 'shock')] }], after: 0.45 },
    N('And it left.', [
      { place: 'street', mood: 'night', cam: [[-7, 8.6, 22], [3, 4.4, 2], 50, [-5, 8.0, 21], [6, 4.6, 2], 48], who: [{ id: 'knocker', p: [1.6, 2.4, 1.0, 0], p2: [8, 3.8, 1.0, 0], do: 'tiptoe' }, theo([0, -2.2, -0.3, 0.5], 'idle', 'worried')], frontOpen: 1 },
    ], { after: 0.5 }),
    N('This morning, there were two doors on our street.', [
      { place: 'street', mood: 'day', garyGone: 1, leftGone: 1, cam: [[10.6, 6.4, 9], [24, 3.8, -1], 58, [7.6, 8.0, 12.6], [25, 3.2, 0], 62], who: [theo([15.6, 4.6, 2.0, 0.1], 'idle', 'worried')] },
    ], { after: 0.25, accent: ['two'] }),
    N('Then my dad finally came home.', [
      { place: 'hall', mood: 'morning', behind: 'dadshape', cam: [[2.8, 6.8, -1.4], [0.2, 4.0, 8.4], 54, [2.3, 6.2, 0.4], [0.2, 4.2, 8.6], 50], who: [theo([0.9, 4.0, -0.1, 0], 'salute', 'happy')] },
    ], { after: 0.1 }),
    { by: 'fx', hold: 2.55, knocks: ['last'], shots: [
      { place: 'hall', mood: 'morning', behind: 'dadshape', cam: [[0.9, 4.8, 1.6], [0, 4.7, 9], 46, [0.6, 4.8, 3.2], [0, 4.9, 9], 42], who: [] },
      { at: 1.75, place: 'hall', mood: 'morning', cam: [[-0.2, 4.4, 8.3], [0.9, 3.8, 3.8], 46, [0.1, 4.3, 7.6], [0.9, 3.9, 3.8], 34], who: [theo([0.9, 3.8, -0.2, 0], 'freeze', 'shock')], fx: ['shake'] }] },
  ],
};
