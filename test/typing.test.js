import T from '../js/typing-engine.js';
import { ZH, EN, WORDS } from '../js/texts.js';
import A from 'node:assert';
import fs from 'node:fs';
const D = JSON.parse(fs.readFileSync(new URL('../zhuyin.json', import.meta.url)));
for (const [l, L] of [
  ['zh', ZH],
  ['en', EN],
])
  for (const a of L) {
    const u = T.units(a.x, l, D);
    A.equal(u.length, [...a.x].length, a.t);
    A.equal(T.clean(a.x, l), a.x, a.t);
    if (l === 'zh') {
      const n = [...a.x].length;
      A.ok(n >= 94 && n <= 114, a.t + n);
    }
    for (const err of [0, 1]) {
      const r = new T.Run(u);
      let t = 1000,
        n = 0;
      while (!r.done) {
        const k = r.next();
        if (err && ++n % 10 === 0) {
          A.equal(r.press('KeyQ' === k ? 'KeyW' : 'KeyQ', false, (t += 100)).ok, false);
          A.equal(r.press('KeyQ' === k ? 'KeyW' : 'KeyQ', false, (t += 100)).ok, false);
        }
        A.ok(r.press(k.replace('+', ''), k.endsWith('+'), (t += 100)).ok, a.t + k);
      }
      const s = r.stat(l);
      if (err) A.ok(Math.abs(s.acc - 0.9) < 0.02);
      else A.equal(s.acc, 1);
      A.ok(s.speed > 0);
    }
  }
const r = (x) => T.read(x, D).join(' ');
console.log(r('請更新鑰匙和背著書包的我們，傍晚露出笑容放在這裡'));
// 換讀音也能過：和＝ㄏㄢˋ
const q = new T.Run(T.units('和', `zh`, D));
['KeyC', 'Digit0', 'Digit4'].forEach((k, i) => A.ok(q.press(k, false, i + 1).ok));
A.ok(q.done);
A.equal(
  T.clean('今天天氣真好\n我想去  散步...你呢?“好啊”', 'zh'),
  '今天天氣真好，我想去散步，你呢？「好啊」',
);
A.equal(T.clean('It’s “fine” — really…\n\nOK', 'en'), 'It\'s "fine", really... OK');
console.log(
  T.clean('他說:「你好」,然後走了', 'zh'),
  '|',
  T.clean('AI 模型很快。', 'zh'),
  '|',
  T.clean('……', 'zh'),
);
A.ok(WORDS.every((w) => /^[a-z]+$/.test(w)));
for (const c of 'abcdefghijklmnopqrstuvwxyz')
  A.ok(WORDS.filter((w) => w.includes(c)).length >= 4, c);
console.log('ok', WORDS.length, ZH.map((a) => [...a.x].length).join());
