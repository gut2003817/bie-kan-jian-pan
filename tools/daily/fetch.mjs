// 每天跑一次：抓中文、英文各一篇，寫到指定的檔案。不需要任何密鑰，也沒有用 AI。
//   node tools/daily/fetch.mjs out/today.json
import fs from 'node:fs';
import path from 'node:path';
import { mendNews } from '../../js/news.js';
import { make, rss, toDay } from './lib.mjs';

const root = new URL('../../', import.meta.url),
  D = JSON.parse(fs.readFileSync(new URL('zhuyin.json', root))),
  // 徵才、招標、報名、停機這類公告不適合當練習文章
  DULL =
    /活動預告|招標|招募|徵才|徵件|徵選|報名|維護|停機|下架|終止|轉知|公告】|研習|營隊|名單|開課|休館|票價/,
  json = (map) => (s) => {
    const a = JSON.parse(s.replace(/^\ufeff/, ''));
    if (!Array.isArray(a)) throw Error('不是清單');
    return a
      .filter((o) => o && typeof o === 'object')
      .map(map)
      .filter((o) => !DULL.test(o.t));
  },
  gov = (o) => ({
    t: o['標題'] ?? o.title,
    url: o['來源網址'] ?? o.Source ?? o.Link,
    date: o['發布日期'] ?? o['上版日期'],
    html: o['網頁內容'] ?? o['內容'],
    by: '',
  });
// 網址寫死在這裡。抓回來的內容裡有什麼連結都不會跟著去
const NASA = /^(APOD|Curiosity Blog|NASA (Sets|to Cover|Invites|Awards|Selects)|.*Coverage)/i;
const GV_OK =
    /^(Arts & Culture|Food|Environment|Science|Education|Language|History|Music|Sport|Literature|Technology|Travel|Good News|Film)$/,
  GV_NO = /^(War & Conflict|Politics|Elections|Protest|Law|Censorship|Disaster|Refugees)$/;
const FEEDS = [
  {
    src: 'sinica',
    u: 'https://file.apps.sinica.edu.tw/filepool/opendata/news_ch.json',
    read: json(gov),
  },
  {
    src: 'nmmba',
    u: 'https://www.nmmba.gov.tw/OpenData.aspx?SN=C7A4275096465BFB',
    read: json(gov),
  },
  { src: 'nmth', u: 'https://www.nmth.gov.tw/OpenData.aspx?SN=950A321546EE2012', read: json(gov) },
  { src: 'moda', u: 'https://www-api.moda.gov.tw/OpenData/json/9', read: json(gov) },
  { src: 'acs', u: 'https://www-api.moda.gov.tw/OpenData/json/23', read: json(gov) },
  {
    src: 'nasa',
    u: 'https://www.nasa.gov/news-release/feed/',
    read: (s) => rss(s).filter((o) => !NASA.test(o.t) && !o.cats.includes('APOD')),
  },
  {
    src: 'gv',
    u: 'https://globalvoices.org/feed/',
    read: (s) =>
      rss(s).filter((o) => o.cats.some((c) => GV_OK.test(c)) && !o.cats.some((c) => GV_NO.test(c))),
  },
];
const MAX = 16e6;
async function get(u) {
  const r = await fetch(u, {
    redirect: 'error', // 被轉到別的網站就放棄
    credentials: 'omit',
    signal: AbortSignal.timeout(45000),
    headers: {
      'user-agent':
        'bie-kan-jian-pan daily reader (+https://github.com/gut2003817/bie-kan-jian-pan)',
    },
  });
  if (!r.ok) throw Error('HTTP ' + r.status);
  let n = 0;
  const parts = [];
  for await (const c of r.body) {
    if ((n += c.length) > MAX) throw Error('太大');
    parts.push(c);
  }
  return new TextDecoder('utf-8').decode(Buffer.concat(parts));
}
const now = Date.now(),
  tw = (t) => new Date(t + 8 * 36e5).toISOString().slice(0, 10), // 台灣的日期
  today = tw(now),
  oldest = tw(now - 60 * 864e5);
let past = [];
try {
  past = mendNews(JSON.parse(fs.readFileSync(new URL('daily/latest.json', root))));
} catch {}
let used = [];
try {
  used = JSON.parse(fs.readFileSync(new URL('daily/used.json', root))).filter(
    (s) => typeof s === 'string',
  );
} catch {}
const seen = new Set([
    ...used,
    ...past.filter((p) => p.d !== today).flatMap((p) => [p.zh?.url, p.en?.url]),
  ]),
  day = { d: today, zh: null, en: null };
const got = await Promise.all(
  FEEDS.map(async (f) => {
    try {
      const list = f.read(await get(f.u));
      console.log(`${f.src}：拿到 ${list.length} 篇`);
      return { ...f, list };
    } catch (e) {
      console.log(`${f.src}：這次抓不到（${e.message}）`);
      return { ...f, list: [] };
    }
  }),
);
for (const lang of ['zh', 'en']) {
  // 最近用過的來源排後面，讓每天的主題不一樣
  const recent = past.filter((p) => p.d !== today).map((p) => p[lang]?.src),
    rank = (s) => (recent.indexOf(s) < 0 ? 99 : recent.indexOf(s)),
    order = got
      .filter((f) => (['nasa', 'gv'].includes(f.src) ? 'en' : 'zh') === lang)
      .sort((a, b) => rank(b.src) - rank(a.src));
  for (const f of order) {
    const list = f.list
      .map((o) => ({ ...o, day: toDay(o.date) }))
      .filter((o) => o.day >= oldest && o.day <= today)
      .sort((a, b) => (a.day < b.day ? 1 : -1))
      .slice(0, 25);
    let miss = 0;
    for (const o of list) {
      const a = make(o, f.src, D, (w) => miss++ < 6 && console.log('  跳過 ' + w));
      if (a && !seen.has(a.url)) {
        day[lang] = a;
        break;
      }
    }
    if (day[lang]) break;
  }
  const a = day[lang];
  console.log(a ? `${lang}：${a.src}　${a.t}（${a.x.length}）` : `${lang}：今天沒有合適的文章`);
}
if (!day.zh && !day.en) process.exit(1);
const out = process.argv[2] || 'today.json';
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
fs.writeFileSync(out, JSON.stringify(day, null, 1));
