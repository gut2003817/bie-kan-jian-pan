import test from 'node:test';
import A from 'node:assert/strict';
import * as G from '../js/game.js';
import * as T from '../js/timer.js';
const t0 = new Date(2026, 11, 24, 20).getTime(),
  rnd = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
test('獎勵看準確率，速度不影響，亂打不會多賺', () => {
  const r = (acc, o = {}) => G.reward({ src: 'zh', acc, units: 100, hint: 2, ...o }).coin;
  A.ok(r(0.99) > r(0.96) && r(0.96) > r(0.92) && r(0.92) > r(0.5));
  A.ok(r(0.99, { hint: 0 }) > r(0.99));
  A.equal(r(0.5, { hint: 0 }), r(0.5));
  A.ok(r(0.99, { units: 10 }) <= 2);
  A.equal(G.reward({ src: 'zh', acc: 1, units: 10, hint: 2 }).bait, 0);
  A.equal(r(1, { units: 5000 }), r(1, { units: 150 }));
  A.equal(G.reward({ units: 0 }).coin, 0);
});
test('購買：錢不夠、重複買都不會扣錢', () => {
  let s = { ...G.fresh(t0), coin: 50 },
    e;
  [s, e] = G.buy(s, 'item', 'sofa', t0);
  A.match(e, /還差 140/);
  A.equal(s.coin, 50);
  [s, e] = G.buy(s, 'item', 'cushion', t0);
  A.equal(e, '');
  A.equal(s.coin, 20);
  A.ok(s.room.cushion);
  [s, e] = G.buy(s, 'item', 'cushion', t0);
  A.equal(s.coin, 20);
  [s, e] = G.buy(s, 'item', '__proto__', t0);
  A.ok(e);
  A.equal(s.coin, 20);
});
test('擺設不會跑出房間', () => {
  const s = G.place(G.fresh(t0), 'window', 500, -9, t0);
  A.deepEqual(s.room.window, [95, 14]);
});
test('貓不會餓死，餵食會回來', () => {
  let s = { ...G.fresh(t0), tank: [{ f: 'carp', kg: 2 }] };
  A.equal(G.full(s, t0), 100);
  A.equal(G.full(s, t0 + 9e9), 0);
  const n = t0 + 9e9;
  s = G.feed(s, 0, n);
  A.equal(G.full(s, n), 43);
  A.equal(s.tank.length, 0);
  A.equal(G.feed(s, 3, n), s);
});
test('摸貓每天最多加五次好感', () => {
  let s = G.fresh(t0),
    sum = 0,
    x;
  for (let i = 0; i < 9; i++) {
    [s, x] = G.pet(s, t0);
    sum += x;
  }
  A.equal(sum, 5);
  [, x] = G.pet(s, t0 + 864e5);
  A.equal(x, 1);
});
test('釣魚：日夜限定正確，每種都釣得到，用掉一個魚餌', () => {
  const r = rnd(7),
    d = new Set(),
    n = new Set();
  for (let i = 0; i < 20000; i++) {
    d.add(G.roll(r, 12).f);
    n.add(G.roll(r, 22).f);
  }
  A.ok(!d.has('eel') && !d.has('moon') && d.has('ayu'));
  A.ok(n.has('moon') && !n.has('ayu'));
  A.equal(new Set([...d, ...n]).size, Object.keys(G.FISH).length);
  let s = G.fresh(t0),
    o;
  [s, o] = G.land(s, { f: 'salmon', kg: 0.2 }, t0);
  A.equal(s.bait, 1);
  A.equal(s.tank.length, 0);
  A.equal(o.coin, 40);
  [s, o] = G.land(s, { f: 'carp', kg: 3 }, t0);
  A.equal(s.tank.length, 1);
  A.equal(s.dex.carp.max, 3);
  A.equal(s.bait, 0);
});
test('專心：跑完給全額，提早結束給一半，太短不算', () => {
  let g,
    s = G.fresh(t0);
  [s, g] = G.focusDone(s, 25, true, t0);
  A.deepEqual(g, { coin: 25, bait: 3 });
  [s, g] = G.focusDone(s, 12.7, false, t0 + 1);
  A.deepEqual(g, { coin: 6, bait: 0 });
  const n = s.focus.length;
  [s, g] = G.focusDone(s, 3, false, t0 + 2);
  A.equal(g.coin, 0);
  A.equal(s.focus.length, n);
});
test('合併兩台裝置：蒐集不遺失，餘額跟新的', () => {
  const a = {
      ...G.fresh(t0),
      t: 10,
      coin: 5,
      own: ['window', 'sofa'],
      dex: { carp: { n: 2, max: 3 } },
      love: 9,
    },
    b = {
      ...G.fresh(t0),
      t: 20,
      coin: 80,
      own: ['window', 'lamp'],
      dex: { carp: { n: 1, max: 7 } },
    };
  const m = G.merge(a, b);
  A.equal(m.coin, 80);
  A.deepEqual(m.own.sort(), ['lamp', 'sofa', 'window']);
  A.deepEqual(m.dex.carp, { n: 2, max: 7 });
  A.equal(m.love, 9);
  A.deepEqual(G.merge(b, a), G.merge(a, b));
  A.equal(G.merge(null, a), a);
});
test('新手禮只給一次', () => {
  let g,
    s = G.fresh(t0);
  [s, g] = G.welcome(s, 3, t0);
  A.equal(g, 70);
  [s, g] = G.welcome(s, 3, t0);
  A.equal(g, 0);
});
test('番茄鐘：暫停、睡著醒來、第四輪長休息', () => {
  const c = T.DEF;
  let t = T.start(T.init(), c, 0),
    d;
  t = T.pause(t, 6e4);
  A.equal(T.left(t, c, 9e9), 24 * 6e4);
  t = T.start(t, c, 1e7);
  A.equal(T.left(t, c, 1e7), 24 * 6e4);
  A.equal(T.spent(t, 1e7), 6e4);
  [t, d] = T.tick(t, c, 1e12);
  A.deepEqual(d, { ph: 'focus', min: 25 });
  A.equal(t.ph, 'short');
  A.equal(t.st, 'idle');
  for (let i = 0; i < 3; i++) {
    t = T.next(t, c);
    A.equal(t.ph, 'focus');
    t = T.next(t, c);
  }
  A.equal(t.ph, 'long');
  A.equal(T.fmt(61000), '01:01');
  A.deepEqual(T.cfgOk({ focus: 9999, short: 'x', long: 20, every: 3 }), {
    focus: 25,
    short: 5,
    long: 20,
    every: 3,
  });
});
// ---- 審查後補上的規則 ----
test('刷獎勵：極短文、同字連打、短鍵位練習、一分鐘番茄鐘都不划算', () => {
  const r = (o) => G.reward({ src: 'zh', acc: 1, hint: 2, units: 100, ...o });
  A.deepEqual(r({ units: 2, kinds: 2 }), { coin: 0, bait: 0 });
  A.deepEqual(r({ units: 1200, kinds: 2 }), { coin: 0, bait: 0 });
  A.deepEqual(G.reward({ src: 'en', acc: 1, hint: 2, units: 1200, kinds: 3 }), {
    coin: 0,
    bait: 0,
  });
  const drill = r({ src: 'drill', units: 48, kinds: 8 });
  A.equal(drill.bait, 0);
  A.ok(drill.coin / 48 <= r({}).coin / 300, '每按一鍵，鍵位練習不該比文章多');
  A.deepEqual(r({ kinds: 70 }), { coin: 20, bait: 1 });
  let s = G.fresh(t0),
    g,
    sum = 0;
  for (let i = 0; i < 25; i++) {
    [s, g] = G.focusDone(s, 1, true, t0 + i);
    sum += g.bait;
  }
  A.equal(sum, 0);
});
test('同一輪番茄鐘只付一次，紀錄算在結束那天', () => {
  let s = G.fresh(t0),
    g;
  [s, g] = G.focusDone(s, 25, true, t0 + 9e7, t0);
  A.equal(g.coin, 25);
  A.equal(s.focus[0].at, t0);
  const o = s;
  [s, g] = G.focusDone(s, 25, true, t0 + 9e7 + 5, t0);
  A.equal(s, o);
  A.equal(g.coin, 0);
});
test('三方合併：兩邊的收入支出都算，賣掉的魚不會復活，交換順序結果一樣', () => {
  const f = (n, at) => ({ f: n, kg: 1, at }),
    z = {
      ...G.fresh(t0),
      coin: 100,
      bait: 5,
      gift: true,
      tank: [f('carp', 1), f('ayu', 2)],
      dex: { carp: { n: 1, max: 1 } },
    };
  const a = G.sell(z, 0, t0 + 5);
  const [b] = G.buy(
      { ...z, bait: 4, tank: [...z.tank, f('bass', 3)], dex: { carp: { n: 3, max: 4 } } },
      'item',
      'cushion',
      t0 + 9,
    ),
    m = G.merge(a, b, z);
  A.equal(m.coin, 100 + 9 - 30);
  A.equal(m.bait, 4);
  A.deepEqual(
    m.tank.map((x) => x.f),
    ['ayu', 'bass'],
  );
  A.deepEqual(m.dex.carp, { n: 3, max: 4 });
  A.ok(m.own.includes('cushion') && m.room.cushion);
  A.deepEqual(G.mend(G.merge(b, a, z), t0), G.mend(m, t0));
  A.deepEqual(G.mend(G.merge(m, m, m), t0), G.mend(m, t0), '重複合併不會多加');
});
test('三方合併：只改一邊的名字與擺設會留下；兩邊買同一件退一份錢', () => {
  const z = { ...G.fresh(t0), coin: 100 },
    a = { ...z, name: '阿福', t: t0 + 1 },
    b = G.place(z, 'window', 80, 20, t0 + 99);
  let m = G.merge(a, b, z);
  A.equal(m.name, '阿福');
  A.deepEqual(m.room.window, [80, 20]);
  const [x] = G.buy(z, 'item', 'cushion', t0 + 1),
    [y] = G.buy(z, 'item', 'cushion', t0 + 2);
  A.equal(G.merge(x, y, z).coin, 70);
});
test('存檔修補：缺欄位補上、壞值丟掉、認不出來回傳 null、好的存檔不變', () => {
  for (const x of [null, 5, 'x', [], {}, { v: 2, coin: 1 }, { v: 1, coin: '9' }])
    A.equal(G.mend(x), null);
  const s = G.mend(
    {
      v: 1,
      coin: 9,
      own: ['sofa', '炸彈', '__proto__'],
      dex: { carp: { n: 1, max: '<img onerror=1>' }, constructor: { n: 1 } },
      tank: [null, { f: 'carp', kg: '<b>' }, { f: 'toString' }],
      wall: '__proto__',
      room: { sofa: ['a', 0] },
      pals: 7,
      focus: [null, { at: 1, min: '2' }],
    },
    t0,
  );
  A.deepEqual(s.own, ['window', 'sofa']);
  A.deepEqual(s.dex, { carp: { n: 1, max: 0 } });
  A.deepEqual(s.tank, [{ f: 'carp', kg: 0, at: 0 }]);
  A.equal(s.wall, 'warm');
  A.deepEqual(s.pals, []);
  A.deepEqual(s.focus, []);
  A.ok(!JSON.stringify(s).includes('<'));
  A.doesNotThrow(() => G.land(G.pet(s, t0)[0], { f: 'bass', kg: 1 }, t0));
  const good = G.practise(G.fresh(t0), { src: 'zh', acc: 1, units: 100, hint: 0 }, t0)[0];
  A.deepEqual(G.mend(good, t0), good);
});
test('成績修補：1.0 的紀錄原樣保留，壞的那筆丟掉', () => {
  const r = {
    at: 5,
    l: 'zh',
    m: 'text',
    kd: 'zh',
    s: 60,
    a: 0.97,
    ms: 9e4,
    h: 2,
    k: { KeyA: [3, 1, 900], 'Digit1+': [1, 0, 200] },
    pk: 0,
  };
  A.deepEqual(G.mendRuns([null, r, { at: 'x' }, { ...r, at: 6, s: '<img>' }]), [r]);
  A.deepEqual(
    Object.keys(G.mendRuns([{ ...r, k: { '<b>': [1, 1, 1], KeyB: 'x', KeyC: [1, 2, 3] } }])[0].k),
    ['KeyC'],
  );
  A.equal(G.mendRuns({}), null);
});
test('番茄鐘狀態修補：壞掉回到待命，時鐘往回調不會超過一輪', () => {
  const c = T.DEF,
    t = T.start(T.init(), c, 1000);
  A.deepEqual(T.mend(t, 1000), t);
  A.equal(T.mend('x', 0), null);
  A.equal(T.mend({ ...t, end: null }, 1000).st, 'idle');
  A.equal(T.mend({ ...t, ph: 'nap' }, 1000).ph, 'focus');
  A.equal(T.left(T.mend(t, -9e9), c, -9e9), 25 * 6e4);
  const p = T.pause(t, 61000);
  A.deepEqual(T.mend(p, 0), p);
  A.deepEqual(T.mend({ st: 'idle', ph: 'long', round: 4 }, 0), {
    ...T.init(),
    ph: 'long',
    round: 4,
  });
});
