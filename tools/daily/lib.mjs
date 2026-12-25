// 把外面的網頁內容變成乾淨的純文字。沒有用任何套件，也不執行、不解析外來的程式。
import Ty from '../../js/typing-engine.js';
import { SOURCES, LANG_OF, LIMIT, article, safeUrl } from '../../js/news.js';

const DROP = [
  'script',
  'style',
  'figure',
  'figcaption',
  'table',
  'nav',
  'button',
  'form',
  'iframe',
  'svg',
  'noscript',
  'template',
  'select',
  'video',
  'audio',
  'object',
  'aside',
];
const BLOCK = new Set([
  'p',
  'div',
  'br',
  'li',
  'ul',
  'ol',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'section',
  'article',
  'tr',
  'blockquote',
  'hr',
]);
const ENT = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ensp: ' ',
  emsp: ' ',
  thinsp: ' ',
  hellip: '…',
  mdash: '—',
  ndash: '–',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  middot: '·',
  bull: '•',
  eacute: 'é',
  ntilde: 'ñ',
};
export const decode = (s) =>
  s.replace(/&(#x[0-9a-f]{1,6}|#[0-9]{1,7}|[a-z]{2,8});/gi, (m, e) => {
    if (e[0] !== '#') return ENT[e.toLowerCase()] ?? ' ';
    const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1);
    return n > 31 && n < 0x110000 && !(n >= 0xd800 && n < 0xe000) ? String.fromCodePoint(n) : ' ';
  });
// 逐字往前走一次就結束，不用會來回比對的正則，惡意的長字串也拖不垮
export function paragraphs(html) {
  const out = [];
  let i = 0,
    buf = '',
    skip = null;
  const low = html.toLowerCase(),
    flush = () => {
      const s = decode(buf).replace(/\s+/g, ' ').trim();
      if (s) out.push(s);
      buf = '';
    };
  while (i < html.length) {
    const j = html.indexOf('<', i);
    if (j < 0) {
      if (!skip) buf += html.slice(i);
      break;
    }
    if (!skip) buf += html.slice(i, j);
    if (html.startsWith('<!--', j)) {
      const k = html.indexOf('-->', j + 4);
      if (k < 0) break;
      i = k + 3;
      continue;
    }
    const m = /^<(\/?)([a-z][a-z0-9]{0,15})/.exec(low.slice(j, j + 20));
    if (!m) {
      if (!skip) buf += ' ';
      i = j + 1;
      continue;
    }
    const k = html.indexOf('>', j);
    if (k < 0) break;
    const [, close, tag] = m;
    if (skip) {
      if (tag === skip.tag) skip.n += close ? -1 : 1;
      if (skip.n <= 0) skip = null;
    } else if (DROP.includes(tag) && !close && html[k - 1] !== '/') skip = { tag, n: 1 };
    else if (BLOCK.has(tag)) flush();
    i = k + 1;
  }
  flush();
  return out;
}
// RSS：只找固定幾個標籤。不處理 DTD 與自訂實體，所以沒有 XXE 和實體炸彈
export function rss(xml) {
  const items = [];
  let i = 0;
  const pick = (s, tag) => {
    const a = s.indexOf(`<${tag}>`),
      b = a < 0 ? -1 : s.indexOf(`</${tag}>`, a);
    if (b < 0) return '';
    const v = s.slice(a + tag.length + 2, b).trim();
    return v.startsWith('<![CDATA[') && v.endsWith(']]>') ? v.slice(9, -3) : decode(v);
  };
  while (items.length < 40) {
    const a = xml.indexOf('<item>', i),
      b = a < 0 ? -1 : xml.indexOf('</item>', a);
    if (b < 0) break;
    const s = xml.slice(a, b),
      cats = [];
    for (let p = 0; cats.length < 40;) {
      const q = s.indexOf('<category>', p),
        r = q < 0 ? -1 : s.indexOf('</category>', q);
      if (r < 0) break;
      cats.push(
        decode(
          s
            .slice(q + 10, r)
            .replace('<![CDATA[', '')
            .replace(']]>', ''),
        ),
      );
      p = r;
    }
    items.push({
      t: decode(pick(s, 'title')),
      url: pick(s, 'link'),
      date: pick(s, 'pubDate'),
      by: decode(pick(s, 'dc:creator')),
      html: pick(s, 'content:encoded'),
      cats,
    });
    i = b;
  }
  return items;
}
// 聯絡人、電話、信箱、網址、圖說、活動報名這類段落不適合練打字，也不該留別人的聯絡方式
const NOISE =
  /https?:|www\.|\S@\S|\(at\)|\d{2,4}[-)\s]\d{3,4}[-\s]?\d{3,4}|聯絡人|新聞聯絡|聯絡方式|洽詢|電話|分機|傳真|信箱|發稿|延伸閱讀|media contact|image credit|credit:|originally published (?=on global voices)|-end-/i;
// 這些詞在內文裡也很正常，只有短短一行時才當成圖說或按鈕
const SHORT =
  /新聞稿|發布單位|資料來源|圖說|圖：|照片|攝影|附件|報名|點閱|更新日期|論文|photo|caption|image|follow|subscribe|learn more|more information|read more|watch|click|newsroom|last updated|share|details|editor|download/i;
// 太沉重的題材不放進練習。這只是粗略的字詞檢查，不是完整的審查
export const HEAVY =
  /死亡|身亡|罹難|自殺|自傷|性侵|性騷|虐|屠殺|槍擊|兇殺|毒品|恐怖攻擊|戰爭|爆炸|kill|murder|suicid|rape|sexual|tortur|massacre|genocid|terroris|shooting|corpse|abus|traffick|execut(ed|ion)|war crime|bomb/i;
// 轉載自別家媒體的，授權可能不同，整篇不用
export const THIRD =
  /republish|originally (published|appeared)(?! on Global Voices)|content[- ]sharing|partnership (agreement|with)|media partner|courtesy of|all rights reserved|轉載自|版權所有/i;
// 英文只在「句點加空白」的地方斷句，2.5、U.S. 這種不會被切開
const sentences = (c, lang) =>
  lang === 'zh'
    ? c.match(/[^。？！]*[。？！]」?/g) || []
    : c.split(/(?<=[.?!]["')]{0,2}) +(?=["'(]?[A-Z0-9])/);
export function tidy(ps, lang, D) {
  const good = ps.filter(
    (p) =>
      !NOISE.test(p) &&
      !(p.length < (lang === 'zh' ? 70 : 180) && SHORT.test(p)) &&
      (lang === 'zh'
        ? /[。？！]」?$/.test(p) && p.length > 30
        : /[.?!]["')”’]*$/.test(p) && p.length > 60),
  );
  const out = [];
  let n = 0;
  const [, max] = LIMIT[lang];
  outer: for (const p of good) {
    const c = Ty.clean(
      p.normalize('NFC').replace(/[『』]/g, (q) => (q === '『' ? '「' : '」')),
      lang,
    );
    for (const s0 of sentences(c, lang)) {
      const s = s0.trim(),
        len = s.length + (lang === 'en' ? 1 : 0);
      if (!typable(s, lang, D)) continue outer; // 有打不出來的字，這一段後面就不接了，免得上下文斷掉
      if (n + len > max - 20) break outer;
      out.push(s);
      n += len;
    }
  }
  return out.join(lang === 'en' ? ' ' : '');
}
export function typable(s, lang, D) {
  if (lang === 'en') return /^[A-Za-z0-9 .,'"?!:;()%$&+\-/]+$/.test(s);
  if (/（|）|[A-Za-z]{12}/.test(s) && (s.match(/[A-Za-z]/g) || []).length > 24) return false;
  if ((s.match(/[0-9A-Za-z.\-+/%]/g) || []).length > s.length * 0.2) return false;
  const u = Ty.units(s, 'zh', D);
  return (
    u.length === [...s].length && /^[\u4e00-\u9fff，。、？！：；「」（）0-9A-Za-z %.\-+/]+$/.test(s)
  );
}
const plain = (s, n) =>
  decode(String(s ?? ''))
    .replace(/<[^>]{0,300}>/g, '')
    .normalize('NFC')
    .replace(
      /[<>\\`\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff\ufff9-\uffff]/g,
      ' ',
    )
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, n)
    .trim();
export function toDay(s) {
  s = String(s ?? '').trim();
  const m = /^(\d{2,4})[-/.年](\d{1,2})[-/.月](\d{1,2})/.exec(s);
  if (m)
    return `${+m[1] < 1000 ? +m[1] + 1911 : m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  const t = Date.parse(s);
  return Number.isNaN(t) ? '' : new Date(t + 8 * 36e5).toISOString().slice(0, 10);
}
// 一篇原始資料變成一篇文章；任何一關沒過就是 null，why 會寫進紀錄
export function make(raw, src, D, why = () => {}) {
  const lang = LANG_OF[src],
    no = (w) => (why(`${src}：${w}　${plain(raw.t, 60)}`), null),
    url = safeUrl(String(raw.url || '').trim(), src);
  if (!url) return no('網址不在允許清單');
  const ps = paragraphs(String(raw.html || '').slice(0, 300000)),
    all = plain(raw.t, 200) + ' ' + ps.join(' ');
  const third = THIRD.exec(all);
  if (third)
    return no(
      `轉載自別處，授權不明（${all.slice(Math.max(0, third.index - 60), third.index + 60)}）`,
    );
  if (HEAVY.test(all)) return no('題材太沉重');
  const x = tidy(ps, lang, D);
  if (x.length < LIMIT[lang][0]) return no(`整理後太短（${x.length}）`);
  const a = article(
    {
      src,
      t: plain(raw.t, 160).replace(/^【新聞稿】\s*/, ''),
      by: plain(raw.by, 80),
      date: toDay(raw.date),
      url,
      x,
    },
    lang,
  );
  return a || no('格式檢查沒過');
}
