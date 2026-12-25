// 每日文章：把來源當成可能被駭的網站，確認惡意內容進不來
import test from 'node:test';
import A from 'node:assert/strict';
import fs from 'node:fs';
import { article, mendNews, loadNews, safeUrl, SOURCES, LICENSES, LANG_OF } from '../js/news.js';
import { paragraphs, rss, make, tidy, decode, toDay } from '../tools/daily/lib.mjs';
import { TALES } from '../js/tales.js';
import { ANIMALS } from '../js/pets.js';
import Ty from '../js/typing-engine.js';
const D = JSON.parse(fs.readFileSync(new URL('../zhuyin.json', import.meta.url))),
  ZH = '研究團隊在海邊觀察了三年，發現海龜每年都會回到同一片沙灘。'.repeat(20),
  EN = 'The rover drove along the ridge and stopped to look at the rocks. '.repeat(25).trim(),
  U = 'https://www.sinica.edu.tw/News_Content/55/1',
  okZ = { src: 'sinica', t: '海龜回家', by: '', date: '2026-12-25', url: U, x: ZH },
  okE = {
    src: 'nasa',
    t: 'A Rover',
    by: 'NASA',
    date: '2026-12-25',
    url: 'https://www.nasa.gov/a/',
    x: EN,
  };
test('動物文章：七隻都有中英文，每個字都打得出來', () => {
  A.deepEqual(
    Object.keys(TALES).sort(),
    Object.keys(ANIMALS)
      .filter((k) => k !== 'cat')
      .sort(),
  );
  for (const k in TALES) {
    const { zh, en } = TALES[k];
    A.equal(Ty.units(zh.x, 'zh', D).length, [...zh.x].length, zh.t);
    A.equal(Ty.units(en.x, 'en').length, en.x.length, en.t);
    A.ok([...zh.x].length > 550 && en.x.split(' ').length > 340, k);
  }
});
test('正常的文章會通過，每個來源都有授權', () => {
  A.ok(article(okZ, 'zh'));
  A.ok(article(okE, 'en'));
  for (const k in SOURCES) A.ok(LICENSES[SOURCES[k].lic] && LANG_OF[k], k);
});
test('網址：只收白名單上的 https 網站', () => {
  for (const u of [
    'javascript:alert(1)',
    'data:text/html,x',
    'http://www.sinica.edu.tw/',
    '//www.sinica.edu.tw/',
    'https://www.sinica.edu.tw.evil.com/',
    'https://evil.com/www.sinica.edu.tw',
    'https://a:b@www.sinica.edu.tw/',
    'https://www.sinica.edu.tw@evil.com/',
    'https://www.sinica.edu.tw:8443/',
    'https://www.sinica.edu.tw/ onclick=x',
    'https://www.sinica.edu.tw/\u202eevil',
    'https://www.nasa.gov/',
    '',
    null,
    5,
  ])
    A.equal(safeUrl(u, 'sinica'), null, String(u));
  A.equal(safeUrl(U, 'sinica'), U);
});
test('格式不對就整篇不要', () => {
  const bad = (o, l = 'zh') =>
    A.equal(article({ ...okZ, ...o }, l), null, JSON.stringify(o).slice(0, 80));
  bad({ x: ZH + '<img src=x onerror=alert(1)>' });
  bad({ x: ZH + '\u202e' });
  bad({ x: ZH + '\u200b' });
  bad({ x: ZH.repeat(9) });
  bad({ x: '太短。' });
  bad({ x: [ZH] });
  bad({ t: '<script>alert(1)</script>' });
  bad({ t: 'x\u0007' });
  bad({ t: '' });
  bad({ by: '<b>x' });
  bad({ src: '__proto__' });
  bad({ src: 'constructor' });
  bad({ src: 'nasa' });
  bad({ date: '2026-02-31' });
  bad({ date: '2026-12-25<' });
  bad({ onclick: 'x' });
  bad({}, 'en');
  A.equal(article(JSON.parse(`{"__proto__":{"src":"sinica"}}`), 'zh'), null);
});
test('整份檔案壞掉或太大，都不會影響練習', async () => {
  A.deepEqual(mendNews(null), []);
  A.deepEqual(mendNews({ length: 1e9 }), []);
  A.equal(
    mendNews([
      null,
      1,
      { d: 'x' },
      { d: '2026-12-25', zh: okZ, en: { bad: 1 } },
      { d: '2026-12-25', zh: okZ },
    ]).length,
    1,
  );
  A.equal(
    mendNews(
      Array.from({ length: 99 }, (_, i) => ({
        d: `2026-${String(1 + (i % 12)).padStart(2, '0')}-${String(10 + (i % 18)).padStart(2, '0')}`,
        zh: okZ,
      })),
    ).length <= 14,
    true,
  );
  const res =
    (s, ok = true) =>
    async () => ({ ok, text: async () => s });
  A.deepEqual(await loadNews(res('<html>')), []);
  A.deepEqual(await loadNews(res('[]', false)), []);
  A.deepEqual(await loadNews(res('[' + ' '.repeat(5e5) + ']')), []);
  A.deepEqual(
    await loadNews(async () => {
      throw Error('x');
    }),
    [],
  );
});
test('HTML 只留文字：程式碼、樣式、圖說都丟掉', () => {
  const h =
    '<p>第一段。</p><script>alert("壞")</script><style>p{}</style><figure><p>圖說</p></figure><p onclick="x">第二<b>段</b>。<!-- 藏的 --></p><svg><p>x</p></svg><p>第三段';
  A.deepEqual(paragraphs(h), ['第一段。', '第二段。', '第三段']);
  A.deepEqual(paragraphs('<p>a<script>b'), ['a']);
  A.deepEqual(paragraphs('<script'), []);
  A.deepEqual(paragraphs('<p>a</p><!-- 沒關'), ['a']);
  A.equal(decode('&lt;script&gt; &#x202e; &#0; &#xD800; &amp;lt;').includes('\u0000'), false);
});
test('跳脫過的標籤還原之後，也過不了最後一關', () => {
  const raw = {
      t: '&lt;img src=x onerror=alert(1)&gt;海龜',
      url: U,
      date: '2026-12-25',
      html: `<p>${ZH}</p><p>&lt;script&gt;alert(1)&lt;/script&gt;這一段不應該留下來，因為裡面有角括號，而且夠長夠長夠長。</p>`,
    },
    a = make(raw, 'sinica', D);
  A.ok(a);
  A.doesNotMatch(a.t + a.x, /[<>]|script|onerror/);
});
test('轉載自別家、太沉重、別的網站的文章都不收', () => {
  const m = (o) =>
    make({ t: '海龜', url: U, date: '2026-12-25', html: `<p>${ZH}</p>`, ...o }, 'sinica', D);
  A.ok(m({}));
  A.equal(m({ html: `<p>${ZH}</p><p>本文轉載自某報。</p>` }), null);
  A.equal(m({ t: '車禍造成多人死亡' }), null);
  A.equal(m({ url: 'https://evil.com/' }), null);
});
test('聯絡人、電話、信箱不會留在練習文章裡', () => {
  const x = tidy(
    [
      ZH,
      '新聞聯絡人王小明，電話是 02-2789-9999，歡迎來電洽詢更多研究的細節與內容。',
      '有問題請寄信到 someone@example.com 我們會盡快回覆您的來信謝謝。',
    ],
    'zh',
    D,
  );
  A.doesNotMatch(x, /王小明|2789|example/);
});
test('RSS 不展開外部實體，惡意長字串也不會卡住', () => {
  const x =
    '<!DOCTYPE r [<!ENTITY a SYSTEM "file:///etc/passwd">]><rss><item><title>&a;hi</title><link>https://www.nasa.gov/x</link></item></rss>';
  A.doesNotMatch(rss(x)[0].t, /root:/);
  const t = performance.now(),
    N = 200000;
  for (const s of [
    '<'.repeat(N),
    '<p>'.repeat(N),
    '<script>'.repeat(N),
    '<!--'.repeat(N),
    '&'.repeat(N),
    '.'.repeat(N),
    '?"'.repeat(N),
    'a '.repeat(N),
    '1-'.repeat(N),
    '。」'.repeat(N),
    '<item>'.repeat(N),
    '<category>'.repeat(N),
    ' '.repeat(N),
  ]) {
    rss(s);
    rss('<item>' + s + '</item>');
    make({ t: s, url: U, date: '2026-12-25', html: s }, 'sinica', D);
    make({ t: s, url: 'https://www.nasa.gov/', date: '2026-12-25', html: '<p>' + s }, 'nasa', D);
  }
  const ms = performance.now() - t;
  A.ok(ms < 15000, `${ms}`);
});
test('日期看得懂西元、民國與英文格式', () => {
  A.equal(toDay('2026-12-25T10:00:00'), '2026-12-25');
  A.equal(toDay('115-12-05'), '2026-12-05');
  A.equal(toDay('Fri, 25 Dec 2026 20:00:00 +0000'), '2026-12-26');
  A.equal(toDay('亂寫'), '');
});
