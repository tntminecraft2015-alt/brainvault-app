// "In this town, everybody counts the stairs." An original story, directed by hand like knocks.js (same shape, new rule).
// Stairs: step i (0 = bottom) is at x -4.85, z 3.4 - 1.05i, top at 0.9(i+1). Counting from the top, number four is i 4 and number five is i 3.
const PI = Math.PI;
const N = (say, shots, o = {}) => ({ by: 'narrator', say, shots, ...o });
const theo = (p, d, face, o = {}) => ({ id: 'theo', p, do: d, face, ...o });
const on = (i, ry = 0) => [-4.85, 3.4 - 1.05 * i, ry, 0.9 * (i + 1)];
const H = (mood, cam, who, o = {}) => ({ place: 'hall', mood, cam, who, ...o });

module.exports = {
  title: 'In This Town, Everybody Counts The Stairs',
  caption: 'how many stairs do you have? go count.', hashtags: ['inthistown', 'robloxstory', 'scarystory', 'animation'],
  clock: '2:13',
  lines: [
    N('In this town, everybody counts the stairs.', [
      H('lamp', [[-1.9, 3.6, 8.5], [-4.7, 4.6, 1.2], 54, [-2.4, 3.8, 7.7], [-4.7, 4.5, 1.4], 50], [theo(on(2, 0.25), 'count', 'happy', { p2: on(1, 0.25) })], { pops: [[0.3, '1'], [0.85, '2'], [1.4, '3']] }),
    ], { speed: 1.08, after: 0.1 }),
    N("Because if there's one extra, it's not a stair.", [
      H('lamp', [[-0.6, 5.0, 8.4], [-4.8, 3.4, 0.8], 54, [-1.6, 4.7, 7.4], [-4.8, 3.2, 0.8], 48], []),
      { w: 5, ...H('black', [[-4.5, 3.6, 6.4], [-4.85, 3.2, 0.7], 46, [-4.6, 3.5, 5.2], [-4.85, 3.2, 0.7], 42], [], { stair: { i: 3, at: 0.25 }, snd: 'creak' }) },
    ], { after: 0.15 }),
    N('The mailman counts them.', [
      { place: 'street', mood: 'day', cam: [[-50.2, 5.6, 4.6], [-44, 3.7, 0.4], 54, [-49.2, 5.4, 4.0], [-44, 3.7, 0.4], 50], who: [{ id: 'mail', p: [-44, 1.4, -0.75, 0.1], do: 'count', face: 'calm' }], pops: [[0.1, '1'], [0.6, '2']] },
    ], { gap: 0.02 }),
    N('My dad counts them.', [
      H('morning', [[0.2, 4.8, 8.6], [-4.6, 5.2, 1.4], 60, [-0.4, 4.6, 8.2], [-4.6, 4.6, 1.8], 56], [{ id: 'dad', p: on(2, 0.35), p2: on(0, 0.35), do: 'walk', face: 'happy', prop: 'case' }], { pops: [[0.1, '1'], [0.6, '2']] }),
    ], { gap: 0.02 }),
    N('Even burglars count them.', [
      H('lamp', [[-0.4, 3.6, 8.6], [-4.6, 4.5, 1.6], 58, [-1.2, 3.6, 8.2], [-4.6, 4.6, 1.8], 52], [{ id: 'robber', p: on(1, 0.5), do: 'count', face: 'side', prop: 'sack' }], { pops: [[0.15, '1'], [0.7, '2']] }),
    ], { after: 0.2, accent: ['burglars'] }),
    N("My neighbor Gary was late for work, so he didn't count.", [
      H('morning', [[1.0, 5.4, 8.4], [-4.3, 6.9, -0.4], 62, [0.2, 5.0, 8.2], [-4.3, 5.4, 1.0], 58], [{ id: 'gary', p: on(4, 0.2), p2: on(2, 0.2), do: 'run', face: 'worried' }]),
      { w: 7, ...H('lamp', [[-4.5, 3.2, 6.9], [-4.8, 5.0, 1.4], 66, [-4.5, 3.0, 6.3], [-4.8, 3.6, 1.6], 58], [{ id: 'gary', p: on(2, 0.1), do: 'shock', face: 'shock', fx: 'sink' }], { stair: { i: 2, at: 0.02 }, fx: ['shake'], snd: 'hit' }) },
    ], { after: 0.2, accent: ['late'] }),
    N("Now he's just slippers.", [
      H('morning', [[-4.55, 4.5, 6.9], [-4.85, 2.4, 2.4], 56, [-4.6, 4.1, 6.2], [-4.85, 2.2, 2.4], 50], [], { obj: ['slippers', -4.85, 2.42, 0.15, 1.8] }),
    ], { after: 0.4, accent: ['slippers'] }),
    N("I'm Theo. We have eight stairs. I count them every night.", [
      H('warm', [[0.9, 5.2, 0.4], [0, 3.5, 6], 58, [0.6, 5.0, 1.3], [0, 3.6, 6], 54], [theo([0, 6.2, 3.1, 0], 'salute', 'happy')]),
      { w: 2, ...H('warm', [[2.6, 6.2, 7.6], [-4.6, 4.2, -0.2], 60, [1.9, 6.0, 7.0], [-4.6, 4.2, -0.2], 56], [], { pops: [[0.35, '8']] }) },
      { w: 6, ...H('warm', [[0.6, 4.6, 8.4], [-4.2, 3.4, 3.6], 54, [0.0, 4.4, 8.2], [-4.2, 3.5, 3.8], 50], [theo([-4.1, 5.1, 0.7, 0], 'count', 'determined')]) },
    ], { accent: ['eight'] }),
    N('Rule two. It only eats what steps on it.', [
      H('lamp', [[-1.6, 3.4, 8.5], [-4.7, 5.2, 1.2], 58, [-2.0, 3.3, 8.1], [-4.7, 5.0, 1.2], 54], [{ id: 'robber', p: on(2, 0.2), do: 'freeze', face: 'worried', prop: 'sack' }], { stair: { i: 2, at: 0.5 } }),
      { w: 5, ...H('black', [[-4.5, 2.8, 6.9], [-4.8, 4.5, 1.4], 60, [-4.6, 2.7, 6.3], [-4.8, 3.1, 1.5], 54], [{ id: 'robber', p: on(2, 0.1), do: 'shock', face: 'shock', fx: 'sink' }], { stair: { i: 2 }, snd: 'hit' }) },
    ], { after: 0.15, accent: ['steps'] }),
    N('Last night, at two thirteen, I went down for water.', [
      H('lamp', [[-1.6, 6.9, -5.2], [5.8, 6.6, -5.8], 38, [0.6, 6.8, -5.4], [5.8, 6.6, -5.8], 34], [], { clock: [2, 13] }),
      { w: 5, ...H('lamp', [[-0.6, 6.4, 7.6], [-4.7, 6.4, -0.6], 50, [-1.1, 6.3, 6.6], [-4.7, 6.5, -0.6], 46], [theo(on(4, 0.35), 'idle', 'sleepy')]) },
    ], { sfx: [['tick', 0], ['tick', 2], ['tick', 4]] }),
    N('I counted first. Eight. Perfect.', [
      H('lamp', [[-0.9, 3.6, 8.2], [-4.7, 5.2, 0.2], 58, [-1.4, 3.8, 7.6], [-4.7, 5.3, 0.2], 54], [theo(on(4, 0.15), 'count', 'calm')]),
      { w: 3, ...H('lamp', [[-3.0, 7.0, 4.4], [-4.8, 7.5, -0.8], 46, [-3.2, 7.0, 3.9], [-4.8, 7.6, -0.8], 42], [theo(on(4, 0.3), 'shrug', 'happy')], { pops: [[0.05, '8']] }) },
    ], { accent: ['Eight'] }),
    N('Then my phone buzzed.', [
      H('lamp', [[0.2, 5.6, -2.4], [0, 5.1, 1.2], 56, [0.15, 5.5, -2.0], [0, 5.15, 1.2], 50], [], { phone: ['Dad', 'hey captain', 'careful, i took the broken stair out today'] }),
    ], { sfx: [['buzz', 2]], after: 1.75 }),
    N('Eight minus one is seven.', [
      H('lamp', [[-3.6, 7.5, 2.6], [-4.85, 7.9, -0.8], 42, [-3.9, 7.6, 1.9], [-4.85, 8.0, -0.8], 36], [theo(on(4, 0.2), 'freeze', 'worried')]),
    ], { after: 0.3, accent: ['seven'] }),
    N('One of them was not a stair. And I was already on number four.', [
      H('lamp', [[0.4, 3.0, 8.5], [-4.6, 5.0, 0], 60, [-0.4, 3.0, 8.0], [-4.6, 5.0, 0], 56], [theo(on(4, 0.1), 'freeze', 'worried')]),
      { w: 7, ...H('lamp', [[-3.2, 9.2, 2.6], [-4.8, 4.2, -0.3], 54, [-3.3, 8.9, 2.4], [-4.8, 4.2, -0.2], 48], [theo(on(4, 0), 'freeze', 'scared')]) },
    ], { accent: ['not', 'four'] }),
    N('I turned to go back up. Something creaked.', [
      H('lamp', [[-0.9, 7.6, 5.2], [-4.7, 6.9, -0.8], 54, [-1.2, 7.5, 4.8], [-4.7, 6.9, -0.8], 50], [theo(on(4, 2.5), 'freeze', 'scared')]),
      { w: 6, ...H('lamp', [[-3.9, 7.6, 2.8], [-4.85, 7.9, -0.8], 44, [-4.1, 7.6, 2.2], [-4.85, 8.0, -0.8], 38], [theo(on(4, 0.25), 'freeze', 'side')]) },
    ], { sfx: [['creak', 7]], after: 0.45, accent: ['creaked'] }),
    N("It wasn't me.", [
      H('black', [[-0.2, 3.2, 8.5], [-4.6, 5.0, 0], 60, [-0.9, 3.2, 8.0], [-4.6, 5.0, 0], 55], [theo(on(4, 0.1), 'freeze', 'scared')], { snd: 'off' }),
    ], { after: 0.4, accent: ['me'] }),
    N('Number five smiled.', [
      H('black', [[-3.7, 2.7, 5.8], [-4.85, 4.1, 0.2], 54, [-4.1, 2.8, 4.7], [-4.85, 3.9, 0.3], 50], [theo(on(4, 0), 'freeze', 'shock')], { stair: { i: 3, at: 0.35 } }),
    ], { after: 0.6, hit: 1, accent: ['smiled'] }),
    N("Stairs don't smile.", [
      H('black', [[-4.3, 7.8, 3.0], [-4.85, 7.9, -0.8], 42, [-4.4, 7.9, 2.4], [-4.85, 8.0, -0.8], 36], [theo(on(4, 0.1), 'freeze', 'worried')]),
    ], { after: 0.25 }),
    { by: 'monster', say: "Keep going. You're doing great.", shots: [
      H('black', [[-4.4, 3.5, 4.8], [-4.85, 3.2, 0.7], 46, [-4.6, 3.4, 4.1], [-4.85, 3.2, 0.7], 42], [], { stair: { i: 3 } }),
      { w: 2, ...H('black', [[-4.2, 2.6, 7.0], [-4.85, 5.2, 0], 56, [-4.4, 2.6, 6.3], [-4.85, 5.3, 0], 54], [theo(on(4, 0), 'freeze', 'shock')], { stair: { i: 3 } }) }], after: 0.35 },
    N('But it only eats what steps on it.', [
      H('black', [[-3.4, 7.2, 3.6], [-4.85, 7.7, -0.8], 46, [-3.7, 7.4, 2.4], [-4.85, 7.9, -0.8], 40], [theo(on(4, 0.15), 'freeze', 'determined')]),
    ], { accent: ['steps'] }),
    N("So I didn't step. I slid.", [
      H('black', [[0.6, 6.4, 5.4], [-4.4, 5.9, 0.0], 54, [0.2, 6.3, 5.0], [-4.4, 5.9, 0.0], 50], [theo([-4.7, -0.8, 0.7, 4.5], 'reach', 'determined')], { stair: { i: 3 } }),
      { w: 4, ...H('lamp', [[-0.9, 3.8, 8.6], [-4.0, 5.6, 1.2], 58, [-1.2, 3.6, 8.6], [-3.9, 4.0, 3.6], 56], [theo([-3.8, 0.5, 0, 5.0], 'slide', 'happy', { p2: [-3.8, 4.3, 0, 1.75] })], { stair: { i: 3 }, snd: 'whoosh' }) },
    ], { after: 0.6, accent: ['slid'] }),
    { by: 'monster', say: "Hey. That's cheating.", shots: [
      H('lamp', [[-4.4, 3.4, 5.4], [-4.85, 3.2, 0.7], 44, [-4.5, 3.4, 4.8], [-4.85, 3.2, 0.7], 40], [], { stair: { i: 3, at: -1 } }),
      { w: 1, ...H('lamp', [[0.2, 5.0, 0.2], [-2.4, 3.3, 6.2], 52, [-0.2, 4.8, 0.8], [-2.4, 3.4, 6.2], 48], [theo([-2.4, 6.2, PI - 0.4, 0], 'shrug', 'smug')]) }], after: 0.35 },
    N('Then it got up and left.', [
      { place: 'street', mood: 'night', frontOpen: 1, cam: [[3.0, 2.8, 13.4], [1.6, 3.4, 2], 54, [4.0, 2.8, 13.8], [3.0, 3.2, 3], 52], who: [theo([-0.4, -1.4, 0.35, 0.5], 'wave', 'worried')], thing: { p: [1.2, 3.4, 0.55], p2: [4.6, 6.2, 0.55] } },
    ], { after: 0.6 }),
    N('This morning, I counted again. Seven. Perfect.', [
      H('morning', [[-4.3, 7.6, 5.6], [-4.85, 3.0, 0.4], 54, [-4.4, 7.4, 4.8], [-4.85, 3.0, 0.2], 48], [], { gap: 3 }),
      { w: 5, ...H('morning', [[1.0, 4.6, 8.4], [-2.4, 4.0, 3.2], 52, [0.5, 4.5, 8.0], [-2.4, 4.0, 3.2], 48], [theo([-2.4, 3.2, 0.5, 0], 'cheer', 'happy')], { gap: 3, pops: [[0.05, '7']] }) },
    ], { after: 0.1, accent: ['Seven'] }),
    N('So I sat down for breakfast.', [
      H('morning', [[3.2, 5.2, 7.4], [0, 3.4, 1.6], 52, [2.6, 5.0, 7.0], [0, 3.4, 1.6], 48], [theo([0, 1.1, 0.1, 1.15], 'sit', 'happy', { prop: 'mug' })], { gap: 3, obj: ['chair5', 0, 1, 0.1] }),
    ]),
    N('My chair has four legs.', [
      H('morning', [[-2.6, 1.2, 8.0], [0, 2.2, 1], 46, [-1.9, 1.1, 7.2], [0, 2.0, 1], 42], [theo([0, 1.1, 0.1, 1.15], 'sit', 'calm')], { gap: 3, obj: ['chair5', 0, 1, 0.1], pops: [[0.35, '1'], [0.65, '2'], [0.95, '3'], [1.25, '4']] }),
    ], { after: 0.25, accent: ['four'] }),
    N('I counted five.', [
      H('morning', [[-0.9, 1.2, 6.4], [0, 1.45, 1.6], 42, [-0.4, 1.2, 4.9], [0, 1.4, 1.6], 36], [theo([0, 1.1, 0.1, 1.15], 'sit', 'calm')], { gap: 3, obj: ['chair5', 0, 1, 0.1], wake: 0.6, pops: [[0.8, '5', 1]] }),
    ], { after: 0.55, accent: ['five'] }),
    { by: 'fx', hold: 0.95, shots: [
      H('morning', [[-0.9, 5.0, 5.6], [0, 4.4, 1.2], 46, [-0.5, 5.0, 4.8], [0, 4.6, 1.2], 36], [theo([0, 1.1, 0.1, 1.15], 'sit', 'shock')], { gap: 3, obj: ['chair5', 0, 1, 0.1], wake: 0, fx: ['shake'] })] },
  ],
};
