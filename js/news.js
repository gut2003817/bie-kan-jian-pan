// 每日文章的格式與檢查。網頁、排程的抓取程式、寫入前的複查，三個地方都用同一份規則。
// 原則：外面來的東西一律當成純文字，格式不對就整篇不要，不試著修。
export const SOURCES = {
  sinica: { n: '中央研究院', hosts: ['www.sinica.edu.tw'], lic: 'ogdl' },
  nmmba: { n: '國立海洋生物博物館', hosts: ['www.nmmba.gov.tw'], lic: 'ogdl' },
  nmth: { n: '國立臺灣歷史博物館', hosts: ['www.nmth.gov.tw'], lic: 'ogdl' },
  moda: { n: '數位發展部', hosts: ['moda.gov.tw'], lic: 'cc0' },
  acs: { n: '數位發展部資通安全署', hosts: ['moda.gov.tw'], lic: 'cc0' },
  nasa: { n: 'NASA', hosts: ['www.nasa.gov', 'science.nasa.gov'], lic: 'pd' },
  gv: { n: 'Global Voices', hosts: ['globalvoices.org'], lic: 'ccby' },
};
export const LICENSES = {
  ogdl: { n: '政府資料開放授權條款第 1 版', u: 'https://data.gov.tw/license' },
  cc0: { n: 'CC0 公眾領域貢獻宣告', u: 'https://creativecommons.org/publicdomain/zero/1.0/' },
  pd: {
    n: '美國政府著作，公眾領域',
    u: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
  },
  ccby: { n: 'CC BY 3.0', u: 'https://creativecommons.org/licenses/by/3.0/' },
};
export const LANG_OF = {
  sinica: 'zh',
  nmmba: 'zh',
  nmth: 'zh',
  moda: 'zh',
  acs: 'zh',
  nasa: 'en',
  gv: 'en',
};
export const LIMIT = { zh: [350, 1300], en: [1200, 5000], keep: 14, bytes: 400000 };
// 只收打得出來的字。沒有角括號、反斜線、反引號，也沒有看不見的控制字元
const OK = {
  zh: /^[\u4e00-\u9fff，。、？！：；「」（）0-9A-Za-z %.\-+/]+$/,
  en: /^[A-Za-z0-9 .,'"?!:;()%$&+\-/]+$/,
};
const LINE =
  /^[^<>\\`\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff\ufff9-\uffff]+$/;
export const day = (s) =>
  typeof s === 'string' &&
  /^20\d\d-[01]\d-[0-3]\d$/.test(s) &&
  !Number.isNaN(Date.parse(s + 'T00:00:00Z')) &&
  new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s;
export function safeUrl(s, src) {
  if (typeof s !== 'string' || s.length > 500 || !/^https:\/\/[\x21-\x7e]+$/.test(s)) return null;
  try {
    const u = new URL(s);
    return u.protocol === 'https:' &&
      !u.username &&
      !u.password &&
      !u.port &&
      SOURCES[src].hosts.includes(u.hostname)
      ? u.href
      : null;
  } catch {
    return null;
  }
}
const KEYS = ['src', 't', 'by', 'date', 'url', 'x'];
export function article(a, lang) {
  if (!a || typeof a !== 'object' || Array.isArray(a)) return null;
  if (Object.keys(a).some((k) => !KEYS.includes(k)) || !Object.hasOwn(SOURCES, a.src)) return null;
  if (LANG_OF[a.src] !== lang || !day(a.date)) return null;
  const str = (v, n) => typeof v === 'string' && v.length > 0 && v.length <= n && LINE.test(v);
  if (!str(a.t, 160) || !(a.by === '' || str(a.by, 80)) || typeof a.x !== 'string') return null;
  const [lo, hi] = LIMIT[lang];
  if (a.x.length < lo || a.x.length > hi || !OK[lang].test(a.x)) return null;
  const url = safeUrl(a.url, a.src);
  return url && { src: a.src, t: a.t, by: a.by, date: a.date, url, x: a.x };
}
// 整份檔案：[{ d: 抓取日, zh, en }]，新的在前面。壞掉的那一天跳過，其他天照用
export function mendNews(v) {
  if (!Array.isArray(v)) return [];
  const seen = new Set();
  return v
    .slice(0, LIMIT.keep)
    .map((o) => o && day(o.d) && { d: o.d, zh: article(o.zh, 'zh'), en: article(o.en, 'en') })
    .filter((o) => o && (o.zh || o.en) && !seen.has(o.d) && seen.add(o.d));
}
// 只讀自己網站上的檔案。沒有、太大、壞掉，都當成今天沒有文章，不影響練習
export async function loadNews(get = fetch) {
  try {
    const r = await get('./daily/latest.json', {
      cache: 'no-cache',
      credentials: 'same-origin',
      redirect: 'error',
    });
    if (!r.ok) return [];
    const s = await r.text();
    return s.length > LIMIT.bytes ? [] : mendNews(JSON.parse(s));
  } catch {
    return [];
  }
}
