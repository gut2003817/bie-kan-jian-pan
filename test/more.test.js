import test from 'node:test';
import A from 'node:assert/strict';
import fs from 'node:fs';
import * as G from '../js/game.js';
import * as Z from '../js/pets.js';
import * as P from '../js/path.js';
import * as C from '../js/cards.js';
import * as T from '../js/texts.js';
import Ty from '../js/typing-engine.js';
const D = JSON.parse(fs.readFileSync(new URL('../zhuyin.json', import.meta.url))),
  src = { ...T, D },
  noon = new Date(2026, 11, 24, 12).getTime(),
  rnd = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
test('路線：每關只出學過的鍵，而且真的會用到新的鍵', () => {
  for (const l of ['zh', 'en']) {
    const ok = new Set(['Space']);
    for (let i = 0; i < 10; i++) {
      const fresh = [...P.ROAD[l][i][2]].map((c) => (l === 'zh' ? Ty.ZK[c] || Ty.ZP[c] : Ty.EK[c]));
      fresh.forEach((k) => ok.add(k));
      A.ok(fresh.every(Boolean), l + i);
      for (let n = 0; n < 20; n++) {
        const u = P.units(l, i, src, rnd(n + 1)),
          keys = u.flatMap((x) => x.alts[0]);
        A.ok(u.length >= 20 && u.length <= 120, `${l}${i} ${u.length}`);
        A.ok(keys.every(Boolean));
        if (i < (l === 'zh' ? 8 : 6))
          A.ok(
            keys.every((k) => ok.has(k)),
            l + i,
          );
        if (i < 9) A.ok(keys.filter((k) => fresh.includes(k)).length >= 8, l + i);
      }
    }
    if (l === 'zh')
      A.equal(
        new Set(Object.values(Ty.ZK)).size,
        new Set(P.ROAD.zh.slice(0, 8).flatMap((r) => [...r[2]].map((c) => Ty.ZK[c]))).size +
          (Object.values(Ty.ZK).includes('Space') ? 1 : 0),
        '八關合起來涵蓋全部注音鍵',
      );
  }
});
test('過關：星星只升不降，第一次送 10 條', () => {
  let s = G.fresh(noon),
    b;
  [s, b] = P.pass(s, 'zh', 2, 0.91, noon);
  A.deepEqual([s.path.zh[2], b, s.coin], [1, 10, G.fresh(noon).coin + 10]);
  [s, b] = P.pass(s, 'zh', 2, 0.99, noon);
  A.deepEqual([s.path.zh[2], b], [3, 0]);
  A.equal(P.pass(s, 'zh', 2, 0.92, noon)[0], s);
  A.equal(P.pass(s, 'zh', 3, 0.89, noon)[0], s);
  A.equal(P.next(s, 'zh'), 0);
  A.equal(
    Z.after(s, 'type', { coin: 2, bait: 0, acc: 0.95, road: 'new' }, noon, () => 0.99)[1].got
      .length,
    1,
  );
  A.equal(
    Z.after(s, 'type', { coin: 2, bait: 0, acc: 0.95, road: 'again' }, noon, () => 0.4)[1].got
      .length,
    0,
  );
});
test('明信片：滿 25 分鐘才有，先去沒去過的，36 張不重複，收齊就停', () => {
  let s = G.fresh(noon),
    id;
  A.equal(C.travel(s, 24, true, noon)[1], null);
  A.equal(C.travel(s, 60, false, noon)[1], null);
  const r = rnd(5),
    got = [];
  for (const h of [12, 17, 22])
    for (let i = 0; i < 13; i++) {
      [s, id] = C.travel(s, 25, true, new Date(2026, 11, 24, h).getTime(), r);
      if (id) got.push(id);
    }
  A.equal(new Set(got).size, 36);
  A.equal(got.length, 36);
  A.equal(new Set(got.slice(0, 12).map((x) => x.split('-')[0])).size, 12);
  for (const x of got) A.ok(!/undefined|NaN/.test(C.postcard(x, s.cards[x])), x);
  A.deepEqual(G.mend(s, s.t).cards, s.cards);
});
test('路線與明信片：壞資料修好，兩台裝置合併與順序無關', () => {
  const z = G.mend(
    {
      v: 1,
      t: 1,
      coin: 1,
      path: { zh: [9, 2, 'x'], en: 5 },
      cards: {
        'jiufen-d': { at: 5, k: 'cat', st: 9, f: 'x' },
        'moon-d': { at: 1, k: 'cat' },
        'yilan-n': { at: 1, k: 'dragon' },
        __proto__: {},
      },
    },
    noon,
  );
  A.deepEqual(z.path, { zh: [0, 2, 0], en: [] });
  A.deepEqual(z.cards, { 'jiufen-d': { at: 5, k: 'cat', st: 0, f: '' } });
  const [a] = P.pass(z, 'zh', 0, 0.99, noon + 1),
    [b] = C.travel(P.pass(z, 'zh', 1, 0.99, noon + 2)[0], 25, true, noon + 3, () => 0.5),
    m = G.merge(a, b, z);
  A.deepEqual(m.path.zh.slice(0, 2), [3, 3]);
  A.equal(Object.keys(m.cards).length, 2);
  A.deepEqual(G.mend(G.merge(b, a, z), noon), G.mend(m, noon));
});
