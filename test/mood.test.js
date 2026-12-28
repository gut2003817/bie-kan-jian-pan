import test from 'node:test';
import A from 'node:assert/strict';
import * as G from '../js/game.js';
import * as Z from '../js/pets.js';
import * as M from '../js/mood.js';
import { VOICE, TOPICS, NATURE } from '../js/voices.js';
const at = (h, d = 25) => new Date(2026, 11, d, h).getTime(),
  all = Object.keys(Z.ANIMALS),
  mk = (h, o = {}) => ({ ...G.fresh(at(h)), pals: all.slice(1), bag: {}, fed: at(h), ...o }),
  run = (t, a = 0.97) => ({
    at: t,
    l: 'zh',
    m: 'text',
    kd: 'zh',
    s: 50,
    a,
    ms: 6e4,
    h: 0,
    k: { KeyF: [10, 6, 3000], KeyJ: [20, 0, 3000] },
  }),
  mood = (k, s, runs, now, feel) => M.mood(k, s, M.facts(s, runs, now), now, feel).m;
test('台詞：八種動物每個主題都有，填完沒有空格', () => {
  const s = mk(15, {
      tank: [{ f: 'carp', kg: 1, at: 1 }],
      cards: { 'jiufen-d': { at: at(14), k: 'cat', st: 1, f: '' } },
      focus: [{ at: at(12), min: 25 }],
    }),
    f = { ...M.facts(s, [run(at(14))], at(15)), host: '墨墨', scene: '客廳', pal: '啾啾' };
  A.equal(all.length, 8);
  for (const k of all) {
    A.ok(NATURE[k]);
    for (const t of TOPICS)
      for (const x of VOICE[k][t]) A.ok(!/[{}]|undefined|NaN/.test(M.fill(x, k, s, f)), k + t + x);
  }
  for (const x of VOICE.cat.dip) A.ok(M.fill(x, 'cat', s, f));
});
test('紀錄只算今天的', () => {
  const s = mk(15, {
      focus: [
        { at: at(10, 24), min: 50 },
        { at: at(11), min: 25 },
      ],
    }),
    f = M.facts(s, [run(at(9, 24)), run(at(10)), run(at(11), 0.88)], at(15));
  A.deepEqual([f.n, f.min, f.acc, f.key], [2, 25, 88, 'ㄑ']);
});
test('沒發生的事不會說：沒打字不誇準確率，沒專心不提分鐘', () => {
  const s = mk(9),
    f = M.facts(s, [], at(9));
  for (const k of all) {
    const t = M.topics(k, s, f, at(9), 'calm').map((x) => x[0]);
    for (const x of [
      'type',
      'good',
      'low',
      'key',
      'focus',
      'card',
      'fish',
      'fed',
      'hungry',
      'snack',
      'late',
      'done',
    ])
      A.ok(!t.includes(x), k + x);
    A.ok(t.includes('none'));
  }
});
test('同一個情況，個性不同心情就不同', () => {
  const s = mk(15),
    m = Object.fromEntries(all.map((k) => [k, mood(k, s, [], at(15))]));
  A.equal(m.capy, 'calm');
  A.equal(m.rabbit, 'bored');
  A.equal(m.cat, 'curious');
  A.ok(new Set(Object.values(m)).size >= 3, JSON.stringify(m));
});
test('狀態改變心情：深夜想睡、餓了兔子生氣但水豚不會、打得準鸚鵡得意、有點心柴犬期待', () => {
  A.equal(mood('cat', mk(23), [], at(23)), 'sleepy');
  const hungry = mk(9, { fed: at(9) - 4 * 864e5 });
  A.equal(mood('rabbit', hungry, [], at(9)), 'angry');
  A.notEqual(mood('capy', hungry, [], at(9)), 'angry');
  A.equal(mood('bird', mk(15), [run(at(14))], at(15)), 'proud');
  A.equal(mood('shiba', mk(9, { bag: { bolt: 2 } }), [run(at(8), 0.92)], at(9)), 'excited');
});
test('餵食和摸摸會開心，而且記在那一隻身上', () => {
  let s = mk(15, { bag: { star: 1 } });
  [s] = Z.feedSnack(s, 'pig', 'star', at(15));
  A.equal(mood('pig', s, [], at(15) + 1000), 'happy');
  A.notEqual(mood('chick', s, [], at(15) + 1000), 'happy');
  [s] = Z.stroked(s, 'chick', 0, at(15) + 2000);
  A.equal(mood('chick', s, [], at(15) + 3000), 'happy');
  A.deepEqual(G.mend(s, at(16)).zoo.pig, s.zoo.pig);
});
test('剛發生的事會蓋過其他心情，過了就恢復', () => {
  const s = mk(15),
    feel = { m: 'angry', why: 'x', say: 'poked', until: at(15) + 100 };
  A.equal(mood('cat', s, [], at(15), feel), 'angry');
  A.equal(mood('cat', s, [], at(15) + 200, feel), 'curious');
  const f = M.facts(s, [], at(15));
  A.ok(VOICE.cat.poked.includes(M.line('cat', s, f, at(15), { m: 'angry', feel })));
});
