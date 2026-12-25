import test from 'node:test';
import A from 'node:assert/strict';
import * as G from '../js/game.js';
import * as Z from '../js/pets.js';
import * as Y from '../js/yards.js';
import { VOICE } from '../js/voices.js';
const t0 = new Date(2026, 11, 25, 12).getTime();
test('八個小窩都完整：場景、五件以上家具、兩種食物、主人對每件家具都有話說', () => {
  for (const k of Object.keys(Z.ANIMALS)) {
    A.ok(Y.HOMES[k]);
    const L = Object.entries(G.ITEMS).filter(([, x]) => x.s === k);
    A.ok(L.length >= 5, k);
    A.equal(Y.MEALS[k].length, 2);
    if (k === 'cat') continue;
    A.equal(G.ITEMS[Y.STARTER[k]].c, 0);
    for (const h of [9, 17, 22]) A.ok(!/undefined|NaN/.test(Y.backdrop(k, h) + Y.dusk(h)), k);
    for (const [id] of L) {
      A.ok(!/undefined|NaN/.test(Y.yardItem(id, true)) && Y.yardItem(id).length > 50, id);
      A.ok(VOICE[k][id], k + id);
      A.ok(
        Y.YARD_SEATS[id].some((s) => !s.only || s.only.includes(k)),
        '主人自己坐得上去 ' + id,
      );
      for (const s of Y.YARD_SEATS[id]) if (s.front) A.ok(Y.FRONT[id], id);
    }
  }
});
test('買新朋友會附一件專屬家具，舊存檔的動物也會補上，而且只補一次', () => {
  const [s] = G.buy({ ...G.fresh(t0), coin: 2000 }, 'pal', 'capy', t0);
  A.ok(s.own.includes('onsen') && s.room.onsen);
  A.equal(s.coin, 1100);
  const old = G.mend(
    {
      v: 1,
      t: 1,
      coin: 5,
      pals: ['frog', 'bird'],
      own: ['window', 'sofa'],
      room: { sofa: [30, 0] },
    },
    t0,
  );
  A.deepEqual(old.own, ['window', 'sofa', 'pond', 'perch']);
  const away = G.stash(old, 'pond', t0 + 1);
  A.equal(G.mend(away, t0 + 2).room.pond, undefined, '收起來的不會自己跑回來');
  A.deepEqual(G.mend(old, t0), old);
});
test('食物：扣錢、變飽、長經驗、算進任務；錢不夠或不是家裡的動物就不行', () => {
  const s = { ...G.fresh(t0), coin: 20, pals: ['capy'], fed: t0 - 864e5 },
    [n] = Z.meal(s, 'capy', 1, t0);
  A.equal(n.coin, 6);
  A.equal(n.zoo.capy.xp, 7);
  A.ok(G.full(n, t0) > G.full(s, t0) + 40);
  A.equal(n.quest.p.feed, 1);
  A.equal(Z.meal(n, 'capy', 1, t0)[0], n);
  A.equal(Z.meal(s, 'frog', 0, t0)[0], s);
  A.equal(Z.meal(s, 'capy', 7, t0)[0], s);
  A.ok(G.full(Z.meal({ ...s, fed: t0 - 864e6 }, 'capy', 0, t0)[0], t0) >= 24, '餓很久也一餵就有感');
});
