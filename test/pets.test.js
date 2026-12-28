import test from 'node:test';
import A from 'node:assert/strict';
import * as G from '../js/game.js';
import * as Z from '../js/pets.js';
const t0 = new Date(2026, 11, 24, 20).getTime(),
  rnd = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647,
  fresh = (o = {}) => ({ ...G.fresh(t0), ...o }),
  type = { coin: 20, bait: 2, acc: 0.97 };
test('成長：40 點變少年、140 點變大人，光長大不會有超能力', () => {
  let s = fresh(),
    ev;
  const go = (n) => {
    let zoo;
    [zoo, ev] = Z.gain(s, 'cat', n);
    s = { ...s, zoo };
    return Z.stage(s.zoo.cat);
  };
  A.equal(go(39), 0);
  A.equal(go(1), 1);
  A.deepEqual(ev, [{ k: 'cat', grow: 1 }]);
  A.equal(go(100), 2);
  A.equal(go(5000), 2);
});
test('超能力由吃的點心決定，之後可以多學幾種', () => {
  for (const el of Object.keys(Z.POWERS)) {
    let s = fresh({ bag: { [el]: 30, bolt: el === 'bolt' ? 30 : 9 } }),
      all = [];
    for (let i = 0; i < 18; i++) {
      const [n, ev] = Z.feedSnack(s, 'cat', el, t0 + i);
      s = n;
      all.push(...ev.filter((e) => e.form));
    }
    A.deepEqual(all, [{ k: 'cat', form: el, first: true }]);
    A.equal(s.zoo.cat.form, el);
    A.equal(s.bag[el], 12);
    if (el === 'bolt') continue;
    for (let i = 0; i < 8; i++) [s] = Z.feedSnack(s, 'cat', 'bolt', t0 + 50 + i);
    A.deepEqual([...s.zoo.cat.forms].sort(), [el, 'bolt'].sort());
  }
});
test('寶寶就算吃很多點心也要先長大', () => {
  let s = fresh({ bag: { star: 99 } });
  for (let i = 0; i < 17; i++) [s] = Z.feedSnack(s, 'cat', 'star', t0 + i);
  A.equal(s.zoo.cat.forms.length, 0);
});
test('不能餵沒有的點心、不認識的點心、不在家的動物', () => {
  const s = fresh({ bag: { bolt: 1 } });
  for (const [k, e] of [
    ['cat', 'star'],
    ['cat', '__proto__'],
    ['capy', 'bolt'],
  ])
    A.equal(Z.feedSnack(s, k, e, t0)[0], s);
  A.equal(Z.setBuddy(s, 'capy', t0), s);
  A.equal(Z.setForm(s, 'cat', 'bolt', t0), s);
});
test('掉落：機率跟寫的一樣，連續三次沒有第四次必掉', () => {
  const r = rnd(7),
    n = 60000,
    c = {};
  for (let i = 0; i < n; i++) {
    const e = Z.pickSnack('fish', r);
    c[e] = (c[e] || 0) + 1;
  }
  A.ok(Math.abs(c.tide / n - 0.35) < 0.01 && Math.abs(c.leaf / n - 0.35) < 0.01);
  A.ok(Math.abs(c.bolt / n - 0.075) < 0.01);
  let s = fresh();
  const got = [];
  for (let i = 0; i < 8; i++) {
    const [m, x] = Z.after(s, 'fish', {}, t0 + i, () => 0.99);
    s = m;
    got.push(x.got.length);
  }
  A.deepEqual(got, [0, 0, 0, 1, 0, 0, 0, 1]);
});
test('專心滿 15 分一定有一份、45 分兩份；中途停下看運氣；沒拿到錢就沒有', () => {
  const f = (min, full, coin = min) =>
    Z.after(fresh(), 'focus', { min, full, coin }, t0, () => 0.99)[1].got.length;
  A.deepEqual(
    [f(15, true), f(45, true), f(5, true), f(44, false), f(3, false, 0)],
    [1, 2, 0, 0, 0],
  );
});
test('太短的文章沒有點心、經驗、任務進度', () => {
  const s = fresh(),
    [n, x] = Z.after(s, 'type', { coin: 1, bait: 0, acc: 1 }, t0, () => 0);
  A.equal(n, s);
  A.deepEqual(x.got, []);
});
test('超能力加成只算陪伴的那隻', () => {
  const zoo = { cat: { xp: 200, en: {}, forms: ['bolt', 'leaf'], form: 'bolt', name: '' } },
    s = fresh({ zoo, pals: ['pig'] });
  A.equal(Z.after(s, 'type', type, t0, () => 0.99)[1].bonus, 4);
  A.equal(Z.after({ ...s, buddy: 'pig' }, 'type', type, t0, () => 0.99)[1].bonus, 0);
  A.equal(Z.price(Z.setForm(s, 'cat', 'leaf', t0), 10), 13);
  A.equal(Z.price(s, 10), 10);
});
test('每日任務：各領一次、全做完送點心與印章、第五個印章送四份、隔天重來且不扣東西', () => {
  let s = fresh({ stamps: 4 }),
    ev = [];
  const all = { type: 9, acc: 9, focus: 99, fish: 9, feed: 9, pet: 9 };
  [s, ev] = Z.track(s, all, t0, () => 0.5);
  A.equal(ev.filter((e) => e.quest).length, 3);
  A.equal(ev.find((e) => e.all).got.length, 4);
  A.equal(s.coin, fresh().coin + 45);
  A.equal(s.stamps, 5);
  [s, ev] = Z.track(s, all, t0 + 5);
  A.deepEqual(ev, []);
  A.ok(Z.quests(s, t0 + 864e5).every((q) => q.have === 0 && !q.done));
  const [n] = Z.track(s, { pet: 1 }, t0 + 5 * 864e5);
  A.equal(n.stamps, 5);
});
test('2.0 的存檔：好感換成經驗，但不會直接變大人；寵物都在', () => {
  const s = G.mend({ v: 1, t: 1, coin: 5, bait: 1, love: 900, pals: ['capy'], own: [] }, t0);
  A.equal(s.zoo.cat.xp, 139);
  A.ok(s.zoo.capy);
  A.equal(Z.stage(s.zoo.cat), 1);
});
test('壞掉的養成資料會修好，修過的再修一次不變', () => {
  const s = G.mend(
    {
      v: 1,
      t: 1,
      coin: 5,
      zoo: {
        cat: {
          xp: 'x',
          en: { bolt: -4, star: 3.7, zz: 9 },
          forms: ['star', '__proto__'],
          form: 'bolt',
          name: 7,
        },
        dragon: {},
      },
      buddy: 'dragon',
      bag: { bolt: 1e99, moon: '2' },
      quest: { d: 'a', p: { type: 'x' }, done: ['all', 'zz'] },
      stamps: -1,
    },
    t0,
  );
  A.deepEqual(s.zoo, {
    cat: { xp: 0, en: { star: 3 }, forms: ['star'], form: '', name: '', ate: 0, hug: 0 },
  });
  A.equal(s.buddy, 'cat');
  A.deepEqual(s.quest, { d: 0, p: {}, done: ['all'] });
  A.deepEqual(G.mend(s, t0), s);
});
test('兩台裝置各玩各的：經驗、點心相加，變身取聯集，順序無關', () => {
  const z = G.mend(fresh({ bag: { bolt: 5 }, pals: ['pig'] }), t0);
  let a = z,
    b = z;
  for (let i = 0; i < 3; i++) [a] = Z.feedSnack(a, 'cat', 'bolt', t0 + 10 + i);
  [b] = Z.after(b, 'type', type, t0 + 20, () => 0);
  b = Z.setBuddy(b, 'pig', t0 + 30);
  const m = G.merge(a, b, z);
  A.equal(m.bag.bolt, 3);
  A.equal(m.zoo.cat.xp, 24 + 4);
  A.equal(m.zoo.cat.en.bolt, 3);
  A.equal(m.buddy, 'pig');
  A.deepEqual(G.mend(G.merge(b, a, z), t0), G.mend(m, t0));
  A.deepEqual(G.mend(G.merge(m, m, m), t0), G.mend(m, t0));
});
test('隨便玩兩千步：數值都合法，存檔修補後不變', () => {
  const r = rnd(42),
    pick = (l) => l[Math.floor(r() * l.length)];
  let s = fresh({ pals: ['frog', 'bird'] });
  for (let i = 0; i < 2000; i++) {
    const t = t0 + i * 9e5,
      k = pick(Z.home(s));
    s = pick([
      () => Z.after(s, 'type', type, t, r)[0],
      () => Z.after(s, 'focus', { coin: 25, min: 25, full: true }, t, r)[0],
      () => Z.after(s, 'fish', {}, t, r)[0],
      () => Z.feedSnack(s, k, pick(Object.keys(Z.POWERS)), t)[0],
      () => Z.stroked(s, k, 1, t)[0],
      () => Z.setBuddy(s, k, t),
    ])();
    const h = Z.hint(Z.one(s, k));
    A.ok(h.pct >= 0 && h.pct <= 100 && !/undefined|NaN|-\d/.test(h.text), h.text);
  }
  A.deepEqual(G.mend(s, s.t).zoo, G.mend(G.mend(s, s.t), s.t).zoo);
  A.ok(Z.formsFound(s) > 3);
});

test('變身的提示說再吃幾份，照著吃就真的會變身，不管怎麼混著餵', () => {
  const E = Object.keys(Z.POWERS);
  for (let seed = 0; seed < 60; seed++) {
    let s = fresh({ bag: Object.fromEntries(E.map((e) => [e, 30])) });
    s = { ...s, zoo: { ...s.zoo, cat: { ...s.zoo.cat, xp: 140, en: {} } } };
    for (let i = 0; !s.zoo.cat.forms.length; i++) {
      A.ok(i < 10, '餵了十份還沒變身');
      const left = +(/再吃 (\d+) 份/.exec(Z.hint(s.zoo.cat).text)?.[1] ?? 10);
      A.equal(left, 10 - i);
      [s] = Z.feedSnack(s, 'cat', seed ? E[(i * 7 + seed * (i + 1)) % 6] : E[i % 6], t0 + i);
    }
  }
});
test('舊規則卡住的動物，打開小窩就補上變身，而且只補一次', () => {
  let s = fresh();
  s = {
    ...s,
    zoo: {
      ...s.zoo,
      cat: { ...s.zoo.cat, xp: 300, en: { bolt: 3, star: 3, moon: 3, time: 3, wave: 2, leaf: 3 } },
    },
  };
  const [n, ev] = Z.ripe(s, t0);
  A.equal(n.zoo.cat.forms.length, 1);
  A.ok(ev[0].first && ev[0].form === n.zoo.cat.form);
  A.equal(Z.ripe(n, t0), null);
  A.equal(Z.ripe(fresh(), t0), null);
});
