import test from 'node:test';
import A from 'node:assert/strict';
import fs from 'node:fs';
import * as G from '../js/game.js';
import * as Z from '../js/pets.js';
import { ZHL, ENL } from '../js/long.js';
import Ty from '../js/typing-engine.js';
const D = JSON.parse(fs.readFileSync(new URL('../zhuyin.json', import.meta.url))),
  t0 = new Date(2026, 11, 25, 12).getTime();
test('長文：每個字都打得出來，長度夠十分鐘打', () => {
  for (const a of ZHL) {
    A.equal(Ty.units(a.x, 'zh', D).length, [...a.x].length, a.t);
    A.ok([...a.x].length > 1800, a.t);
  }
  for (const a of ENL) {
    A.equal(Ty.units(a.x, 'en').length, a.x.length, a.t);
    A.ok(a.x.split(' ').length > 900, a.t);
  }
});
test('獎勵照打的量給，同樣的字分開打不會比較虧，也不會無上限', () => {
  const one = G.reward({ src: 'zh', acc: 0.97, units: 100, hint: 2, kinds: 80 }),
    ten = G.reward({ src: 'zh', acc: 0.97, units: 1000, hint: 2, kinds: 400, cap: 20 }),
    max = G.reward({ src: 'zh', acc: 1, units: 1e6, hint: 0, kinds: 1e6, cap: 20 });
  A.equal(ten.coin, one.coin * 10);
  A.equal(ten.bait, 5);
  A.ok(max.coin <= 520);
  const [n, x] = Z.after(G.fresh(t0), 'type', { ...ten, acc: 0.97, times: 10 }, t0, () => 0.99);
  A.equal(n.zoo.cat.xp, 20);
  A.equal(x.got.length, 1);
});
test('測驗紀錄存得住，其他紀錄不會多出欄位', () => {
  const r = {
      at: 1,
      l: 'zh',
      m: 'timed',
      kd: 'zh',
      s: 60,
      a: 0.9,
      ms: 6e4,
      h: 2,
      k: {},
      tm: 1,
      n: 60,
      ok: 54,
    },
    [x] = G.mendRuns([r]);
  A.deepEqual([x.tm, x.n, x.ok], [1, 60, 54]);
  A.equal('tm' in G.mendRuns([{ ...r, m: 'text' }])[0], false);
});
