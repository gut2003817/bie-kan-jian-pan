// 存檔與同步：每個 device() 都是獨立載入的一份 store.js，配一份假的 localStorage 與假的雲端。
import test from 'node:test';
import A from 'node:assert/strict';
import * as G from '../js/game.js';

// 測試自己決定何時同步，所以略過存檔後的延遲同步與失敗重試（1.5 秒以上、20 秒以下的計時器）
const real = globalThis.setTimeout;
globalThis.setTimeout = (f, ms, ...a) => (ms >= 1500 && ms < 20000 ? 0 : real(f, ms, ...a));

let n = 0;
const memory = (o = {}) => {
  const m = new Map(Object.entries(o));
  return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, String(v)) };
};
const copy = (x) => JSON.parse(JSON.stringify(x));

// 假雲端：只做 store.js 用到的 get、set、orderBy、limit。online=false 時讀取只給快取，寫入會失敗。
function cloud() {
  const docs = new Map(),
    c = { docs, online: true, loseReply: false, writes: 0 };
  const snap = (p) => ({
    exists: docs.has(p),
    data: () => (docs.has(p) ? copy(docs.get(p)) : undefined),
    metadata: { fromCache: false },
  });
  const doc = (p) => ({
    async get() {
      return c.online ? snap(p) : { exists: false, data() {}, metadata: { fromCache: true } };
    },
    async set(v) {
      if (!c.online) throw { code: 'unavailable' };
      c.writes++;
      docs.set(p, copy(v));
      if (c.loseReply) {
        c.loseReply = false;
        throw { code: 'unavailable' };
      }
    },
  });
  const collection = (p) => ({
    doc: (id) => doc(p + '/' + id),
    orderBy: () => ({
      limit: (k) => ({
        async get() {
          const all = c.online
            ? [...docs]
                .filter(
                  ([q]) => q.startsWith(p + '/') && q.split('/').length === p.split('/').length + 1,
                )
                .map(([q]) => snap(q))
            : [];
          return {
            docs: all.sort((a, b) => b.data().at - a.data().at).slice(0, k),
            metadata: { fromCache: !c.online },
          };
        },
      }),
    }),
  });
  c.save = () => docs.get('data/users/u1/lists/save/main');
  c.use = async (name) => (name === 'db' ? { doc, collection } : { id: async () => 'u1' });
  return c;
}
async function device(storage, cl) {
  globalThis.localStorage = storage;
  globalThis.window = cl ? { claude: { use: cl.use } } : {};
  const listeners = {};
  globalThis.addEventListener = (k, f) => (listeners[k] ??= []).push(f);
  const S = await import('../js/store.js?' + n++);
  const on =
    (f) =>
    async (...a) => {
      globalThis.localStorage = storage;
      return f(...a);
    };
  await tick();
  // 每次操作前換回這台的 localStorage
  return {
    S,
    storage,
    sync: on(S.syncNow),
    do: on((f) => S.setGame(f(S.game()))),
    game: () => {
      globalThis.localStorage = storage;
      return S.game();
    },
    use: () => (globalThis.localStorage = storage),
    fire: (k) => listeners.storage.forEach((f) => f({ key: k })),
  };
}
const tick = () => new Promise((r) => setTimeout(r, 20));
const gain = (c) => (s) => ({ ...s, coin: s.coin + c, earned: s.earned + c, t: s.t + 1 });

test('沒有 localStorage 也能玩，進度留在記憶體', async () => {
  const bad = {
      getItem() {
        throw new Error('SecurityError');
      },
      setItem() {
        throw new Error('SecurityError');
      },
    },
    d = await device(bad);
  await d.do(gain(7));
  await d.do(gain(3));
  A.equal(d.game().coin, 10);
  d.S.addRun({ at: 1, l: 'zh', s: 1, a: 1 });
  A.equal(d.S.runs.length, 1);
});
test('空間滿了寫不進去時，不會退回舊的存檔', async () => {
  const m = memory({ 'dlk-game': JSON.stringify({ ...G.fresh(), coin: 5 }) });
  m.setItem = () => {
    throw new Error('Quota');
  };
  const d = await device(m);
  await d.do(gain(1));
  await d.do(gain(1));
  A.equal(d.game().coin, 7);
});
test('壞掉的存檔不會讓頁面掛掉，原文另外留一份', async () => {
  const m = memory({ 'dlk-game': '{壞掉', 'dlk-runs': '{"a":1}' }),
    d = await device(m);
  A.equal(d.game().coin, 0);
  A.deepEqual(d.S.runs, []);
  A.equal(m.getItem('dlk-game-bad'), '{壞掉');
});
test('1.0 的 dlk-runs 直接沿用', async () => {
  const r = {
    at: 5,
    l: 'zh',
    m: 'text',
    kd: 'zh',
    s: 60,
    a: 0.97,
    ms: 9e4,
    h: 2,
    k: { KeyA: [3, 1, 900] },
  };
  const d = await device(memory({ 'dlk-runs': JSON.stringify([r]) }));
  A.deepEqual(d.S.runs, [r]);
});
test('兩個分頁輪流賺錢與打字，不會互相蓋掉，也會收到通知', async () => {
  const m = memory(),
    a = await device(m),
    b = await device(m);
  let heard = 0;
  b.S.onSync(() => heard++);
  await a.do(gain(10));
  await b.do(gain(5));
  await a.do(gain(1));
  A.equal(b.game().coin, 16);
  b.fire('dlk-game');
  A.equal(heard, 1);
  const run = (at) => ({ at, l: 'zh', s: 1, a: 1 });
  a.S.addRun(run(1));
  b.S.addRun(run(2));
  a.S.editRun(1, { pk: 0 });
  b.fire('dlk-runs');
  A.deepEqual(
    b.S.runs.map((r) => [r.at, r.pk]),
    [
      [1, 0],
      [2, undefined],
    ],
  );
});
test('首次使用：雲端是空的，本機進度會上傳', async () => {
  const c = cloud(),
    d = await device(memory(), c);
  A.equal(await d.S.ready, 'cloud');
  await d.do(gain(9));
  await d.sync();
  A.equal(c.save().coin, 9);
  const w = c.writes;
  await d.sync();
  A.equal(c.writes, w, '沒有變動就不寫');
});
test('新裝置：雲端較新，拿到舊進度，等雲端時賺的也保留', async () => {
  const c = cloud(),
    a = await device(memory(), c);
  await a.do(gain(100));
  await a.sync();
  const b = await device(memory(), c);
  A.equal(b.game().coin, 100);
  c.online = false;
  const e = await device(memory(), c);
  await e.do(gain(4));
  await tick();
  c.online = true;
  await e.sync();
  A.equal(e.game().coin, 104);
  A.equal(c.save().coin, 104);
});
test('離線時不當成沒有舊進度，連上線後才確定', async () => {
  const c = cloud();
  c.online = false;
  const d = await device(memory(), c);
  let ok = false;
  d.S.ready.then(() => (ok = true));
  await tick();
  A.equal(ok, false);
  c.online = true;
  await d.sync();
  await tick();
  A.equal(ok, true);
});
test('本機較新、對方也玩過：兩邊的收入都在', async () => {
  const c = cloud(),
    a = await device(memory(), c),
    b = await device(memory(), c);
  await a.do(gain(50));
  await a.sync();
  await b.sync();
  c.online = false;
  await a.do(gain(10));
  await b.do((s) => G.buy(gain(3)(s), 'item', 'cushion', Date.now())[0]);
  await a.sync();
  await b.sync();
  c.online = true;
  await b.sync();
  await a.sync();
  await b.sync();
  A.equal(a.game().coin, 33);
  A.equal(b.game().coin, 33);
  A.ok(a.game().own.includes('cushion'));
});
test('寫入成功但沒收到回覆：下次同步不會重複加錢', async () => {
  const c = cloud(),
    d = await device(memory(), c);
  await d.do(gain(5));
  await d.sync();
  await d.do(gain(20));
  c.loseReply = true;
  await d.sync();
  A.equal(c.save().coin, 25);
  await d.do(gain(1));
  await d.sync();
  A.equal(d.game().coin, 26);
  A.equal(c.save().coin, 26);
});
test('舊版存檔沒有共同起點：餘額跟較新的，蒐集取聯集', async () => {
  const c = cloud(),
    old = { ...G.fresh(), t: 10, coin: 500, own: ['window', 'sofa'], gift: true };
  c.docs.set('data/users/u1/lists/save/main', old);
  const d = await device(
    memory({ 'dlk-game': JSON.stringify({ ...G.fresh(), coin: 80, gift: true }) }),
    c,
  );
  A.equal(d.game().coin, 80);
  A.ok(d.game().own.includes('sofa'));
});
test('離線打的成績，連上線會補傳；雲端的也會拿回來', async () => {
  const c = cloud(),
    run = (at) => ({ at, l: 'en', m: 'text', kd: 'en', s: 30, a: 1, ms: 1, h: 2, k: {} });
  c.docs.set('data/users/u1/3', run(3));
  c.online = false;
  const d = await device(memory({ 'dlk-runs': JSON.stringify([run(1)]) }), c);
  d.S.addRun(run(4));
  await tick();
  c.online = true;
  await d.sync();
  A.deepEqual(
    d.S.runs.map((r) => r.at),
    [1, 3, 4],
  );
  A.ok(c.docs.has('data/users/u1/1') && c.docs.has('data/users/u1/4'));
});
test('沒有寫入權限：不重試，仍可在本機玩', async () => {
  const c = cloud(),
    use = c.use;
  let tries = 0;
  c.use = async (k) => {
    const x = await use(k);
    return k === 'db'
      ? {
          ...x,
          doc: (p) => ({
            ...x.doc(p),
            set: async () => {
              tries++;
              throw { code: 'invalid_argument' };
            },
          }),
        }
      : x;
  };
  const d = await device(memory(), c);
  await d.do(gain(2));
  await d.sync();
  await d.sync();
  A.equal(tries, 1);
  A.equal(d.game().coin, 2);
});
