// 寫入前的複查：把抓取那一段的結果當成不可信的輸入，重新檢查一次才併進網站的檔案。
//   node tools/daily/save.mjs out/today.json
import fs from 'node:fs';
import { mendNews, LIMIT } from '../../js/news.js';
import { HEAVY } from './lib.mjs';
const root = new URL('../../', import.meta.url),
  F = new URL('daily/latest.json', root),
  U = new URL('daily/used.json', root),
  read = (f) => {
    try {
      return JSON.parse(fs.readFileSync(f, 'utf8'));
    } catch {
      return [];
    }
  };
if (fs.statSync(process.argv[2]).size > 60000) throw Error('檔案太大');
const [day] = mendNews([JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))]);
if (!day) throw Error('沒有通過檢查，不寫入');
const off = Math.abs(Date.parse(day.d) - Date.now());
if (off > 2 * 864e5) throw Error('日期不對');
for (const k of ['zh', 'en']) if (day[k] && HEAVY.test(day[k].x)) throw Error('內容不合適');
const old = mendNews(read(F)),
  same = old.find((o) => o.d === day.d);
// 同一天重跑時，沒抓到的語言沿用先前那篇
for (const k of ['zh', 'en']) day[k] ??= same?.[k] ?? null;
const all = [day, ...old.filter((o) => o.d !== day.d)]
  .sort((a, b) => (a.d < b.d ? 1 : -1))
  .slice(0, LIMIT.keep);
fs.mkdirSync(new URL('daily/', root), { recursive: true });
fs.writeFileSync(F, JSON.stringify(all, null, 1) + '\n');
const was = read(U).filter((s) => typeof s === 'string' && s.length < 500);
fs.writeFileSync(
  U,
  JSON.stringify(
    [...new Set([day.zh?.url, day.en?.url, ...was].filter(Boolean))].slice(0, 300),
    null,
    1,
  ) + '\n',
);
console.log(`已寫入 ${day.d}，共 ${all.length} 天`);
