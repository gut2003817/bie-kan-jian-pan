// 練習頁：出題、計分、弱點練習、圖表。獎勵由 main.js 監聽 dlk:done 事件決定，這裡不碰遊戲規則。
import Ty from './typing-engine.js';
import { ZH, EN, WORDS } from './texts.js';
import { ZHL, ENL } from './long.js';
import { TALES } from './tales.js';
import { ANIMALS } from './pets.js';
import { loadNews, SOURCES, LICENSES } from './news.js';
import { animal } from './animals.js';
import * as R from './path.js';
import * as M from './mood.js';
import { game, ls, runs, addRun, editRun, onRuns, onGame } from './store.js';
import { fmt } from './timer.js';
import * as snd from './audio.js';
const $ = (i) => document.getElementById(i),
  E = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt() + ';'),
  Q = (s) => document.querySelectorAll(s),
  clamp = (a, b, c) => Math.max(a, Math.min(b, c));
let cfg = {
    lang: 'zh',
    mode: 'text',
    hint: 2,
    ime: false,
    ix: { zh: 0, en: 0 },
    les: { zh: 0, en: 0 },
    road: { zh: 0, en: 0 },
    mine: { zh: '', en: '' },
    pk: { zh: 'cat0', en: 'cat0' },
    tmin: 3,
  },
  D = null,
  run = null,
  title = '',
  src = '',
  idle,
  fails = 0,
  imeS = null,
  over = false,
  sess = null,
  peek = 0,
  lastAt = 0,
  passed = true,
  goT = 0;
const LS = { get: ls.get, set: ls.put };
cfg.mins = 0;
// 設定可能是 1.0 存的（沒有 mins），也可能缺欄位或壞掉，逐欄檢查，壞的用預設
function mendCfg(x) {
  const d = structuredClone(cfg),
    o = x && typeof x === 'object' ? x : {},
    two = (k, ok) => {
      for (const l of ['zh', 'en']) if (ok(o[k]?.[l])) d[k][l] = o[k][l];
    },
    whole = (n) => Number.isInteger(n) && n >= 0;
  if (['zh', 'en'].includes(o.lang)) d.lang = o.lang;
  if (['road', 'text', 'timed', 'keys', 'weak', 'mine'].includes(o.mode)) d.mode = o.mode;
  if ([0, 1, 2].includes(o.hint)) d.hint = o.hint;
  if ([0, 3, 5, 10, 15, 30].includes(o.mins)) d.mins = o.mins;
  if ([1, 3, 5, 10].includes(o.tmin)) d.tmin = o.tmin;
  d.ime = o.ime === true;
  two('pk', (s) => typeof s === 'string' && /^[a-z0-9-]{1,20}$/.test(s));
  // 6.1 以前存的是第幾篇
  if (o.tm && !o.pk)
    for (const l of ['zh', 'en'])
      d.pk[l] =
        (l === 'zh'
          ? ['cat0', 'cat1', 'cat2', 'short', 'mine']
          : ['cat0', 'cat1', 'short', 'mine'])[o.tm[l]] || 'cat0';
  two('ix', whole);
  two('les', whole);
  two('road', (n) => whole(n) && n <= R.LAST);
  two('mine', (s) => typeof s === 'string');
  return d;
}
cfg = mendCfg(LS.get('dlk-cfg'));
const LES = {
  zh: [
    ['聲調與空白', 'ㄅㄉˇˋㄓˊ˙ㄚ'],
    ['中排', 'ㄇㄋㄎㄑㄕㄘㄨㄜㄠㄤ'],
    ['上排', 'ㄆㄊㄍㄐㄔㄗㄧㄛㄟㄣ'],
    ['下排', 'ㄈㄌㄏㄒㄖㄙㄩㄝㄡㄥ'],
    ['數字排', 'ㄅㄉˇˋㄓˊ˙ㄚㄞㄢㄦ'],
    ['標點', '，。？！：、「」'],
  ],
  en: [
    ['Home row', 'asdfjkl;gh'],
    ['Top row', 'qwertyuiop'],
    ['Bottom row', 'zxcvbnm,./'],
    ['Numbers', '1234567890'],
    ['Punctuation', ',.?!\'":;-()'],
    ['Capitals', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'],
  ],
};
const rnd = (a) => a[Math.floor(Math.random() * a.length)],
  lang = () => cfg.lang,
  name = (k) => {
    const c = k.replace('+', '');
    if (c === 'Space') return '空白';
    const p =
      lang() === 'zh'
        ? k.endsWith('+') || c === 'Quote' || /Bracket/.test(c)
          ? Object.keys(Ty.ZP).find((x) => Ty.ZP[x] === k)
          : Ty.KZ[c]
        : Object.keys(Ty.EK).find((x) => Ty.EK[x] === k);
    return p || c;
  };
const kind = () => (lang() === 'en' ? 'en' : cfg.ime ? 'ime' : 'zh'),
  mine = () => runs.filter((r) => r.l === lang() && Object.keys(r.k || {}).length).slice(-30);
function weakUnits() {
  const W = Ty.weak(mine())
    .filter((w) => w.w > 0.05)
    .slice(0, 6)
    .map((w) => w.k);
  if (W.length < 3) return null;
  if (lang() === 'en') {
    const L = WORDS.map((w) => ({ w, s: [...w].filter((c) => W.includes(Ty.EK[c])).length }))
      .filter((x) => x.s)
      .sort((a, b) => b.s - a.s + Math.random() - 0.5);
    const P = L.length > 8 ? L.slice(0, 70) : WORDS.map((w) => ({ w })),
      o = [];
    while (o.length < 24) {
      const w = rnd(P).w;
      if (w !== o.at(-1)) o.push(w);
    }
    return Ty.units(o.join(' '), 'en');
  }
  const pool = new Map();
  for (const a of ZH)
    Ty.units(a.x, 'zh', D).forEach((u) => {
      if (u.z && !pool.has(u.ch)) {
        const s = u.alts[0].filter((k) => W.includes(k)).length;
        if (s) pool.set(u.ch, u);
      }
    });
  const P = [...pool.values()];
  if (P.length < 5) return null;
  const o = [];
  while (o.length < 40) {
    const u = rnd(P);
    if (u !== o.at(-1)) o.push(u);
  }
  return o;
}
let cs = '',
  ct;
function cat(s, say, ms) {
  if (cs !== s) {
    cs = s;
    const g = game();
    // 陪你走進度條的就是現在帶出門的那隻
    $('cat').innerHTML = animal(g.buddy, {
      pose: { walk: 'walk', sleep: 'sleep', look: 'sit', cheer: 'sit' }[s],
      act: { look: 'look', cheer: 'pet' }[s],
      coat: g.coat,
      z: g.zoo[g.buddy],
    });
  }
  clearTimeout(ct);
  $('say').textContent = say || '';
  if (ms) ct = setTimeout(() => cat('walk'), ms);
}
export const newBuddy = () => {
  const now = cs || 'walk';
  cs = '';
  cat(now, $('say').textContent);
};
const doze = () => {
  clearTimeout(idle);
  idle = setTimeout(() => {
    if (run && !run.done && !over) cat('sleep', '先睡一下，你慢慢想');
  }, 6000);
};
function setProg(p) {
  const W = $('way').clientWidth,
    x = p * (W - 66);
  $('way').firstElementChild.style.width = p * 100 + '%';
  $('cat').style.left = x + 'px';
  const r = p > 0.5;
  $('say').style.left = r ? 'auto' : x + 74 + 'px';
  $('say').style.right = r ? W - x + 10 + 'px' : 'auto';
}
function load() {
  clearTimeout(idle);
  over = false;
  fails = 0;
  peek = 0;
  imeS = null;
  tt = null;
  $('stop').hidden = true;
  $('res').hidden = true;
  $('ime').value = '';
  $('ime').disabled = false;
  const L = lang();
  let u;
  src = cfg.mode;
  $('res').className = src === 'timed' ? 'four' : '';
  if (cfg.mode === 'keys') {
    const l = LES[L][cfg.les[L] % 6],
      s = [...l[1]];
    title = l[0];
    const o = [];
    while (o.length < 48) {
      const c = rnd(s);
      if (c !== o.at(-1)) o.push(c);
    }
    u = o.map((c) => ({ ch: c, alts: [[L === 'zh' ? Ty.ZK[c] || Ty.ZP[c] : Ty.EK[c]]] }));
  } else if (L === 'zh' && !D) {
    run = null;
    $('txt').textContent = '正在準備注音資料';
    return;
  } else if (cfg.mode === 'road') {
    const i = cfg.road[L];
    title = `第 ${i + 1} 關　${R.ROAD[L][i][0]}`;
    u = R.units(L, i, { ZH, EN, WORDS, D });
  } else if (cfg.mode === 'timed') {
    u = timedStart();
  } else if (cfg.mode === 'weak') {
    u = weakUnits();
    title = u ? (L === 'zh' ? '你的弱點字' : 'Your weak keys') : '';
    if (!u) {
      run = null;
      $('ti').textContent = '弱點練習';
      $('txt').innerHTML =
        '<span style="font-size:18px">資料還不夠。先打一兩篇文章，我才知道哪些鍵在搗蛋喔。</span>';
      $('zy').innerHTML = '';
      $('live').textContent = '';
      setProg(0);
      cat('look');
      keys();
      return;
    }
  } else if (cfg.mode === 'mine') {
    const t = cfg.mine[L];
    title = '自己貼的文章';
    if (t) u = Ty.units(t, L, D, true);
    if (!u?.length) {
      run = null;
      $('ti').textContent = title;
      $('txt').innerHTML = '<span style="font-size:18px">在上面貼一段文字，就能開始了。</span>';
      $('zy').innerHTML = '';
      $('live').textContent = '';
      setProg(0);
      cat('walk');
      keys();
      return;
    }
  } else {
    const A = L === 'zh' ? ZH : EN,
      a = A[cfg.ix[L] % A.length];
    title = a.t;
    u = Ty.units(a.x, L, D);
  }
  run = new Ty.Run(u);
  const im = cfg.ime && L === 'zh' && !['keys', 'road'].includes(cfg.mode);
  $('ime').hidden = !im;
  if (src !== 'timed') credit(null);
  $('txt').className = 'txt-' + L + (src === 'timed' ? ' txt-roll' : '');
  $('txt').innerHTML = spans(u, 0);
  SP = [...$('txt').querySelectorAll('[data-i]')];
  $('ti').textContent = src === 'timed' ? `${title}　${cfg.tmin} 分鐘` : title;
  cat('walk', src === 'timed' ? '按下第一個鍵才開始計時' : im ? '' : '直接開始打就好');
  $('txt').scrollTop = 0;
  setProg(0);
  paint(0, true);
  live();
}
let SP = [];
// 英文以單字分組，避免在字中間換行
function spans(u, from) {
  let h = '',
    w = [];
  const fl = () => {
    if (w.length) h += `<span style="white-space:nowrap">${w.join('')}</span>`;
    w = [];
  };
  u.forEach((x, n) => {
    const i = n + from,
      s = `<span data-i="${i}">${E(x.ch)}</span>`;
    if (lang() === 'en' && cfg.mode !== 'keys') {
      if (x.ch === ' ') {
        fl();
        h += s;
      } else w.push(s);
    } else h += s + (cfg.mode === 'keys' && i % 6 === 5 ? ' &nbsp;' : '');
  });
  fl();
  return h;
}
function paint(from, all) {
  if (!run) return;
  const n = run.i;
  for (let i = Math.max(0, from); i < (all ? SP.length : Math.min(SP.length, n + 1)); i++)
    SP[i].className = i < n ? (run.err.has(i) ? 'e' : 'd') : i === n && !imeS ? 'c' : '';
  zy();
  keys();
}
function zy() {
  const u = run && !run.done && run.u[run.i],
    im = !$('ime').hidden;
  $('zy').style.display = lang() === 'zh' ? '' : 'none';
  if (!u || !u.z || cfg.hint === 0 || im) {
    $('zy').innerHTML = '';
    return;
  }
  const o = run.opts()[0];
  $('zy').innerHTML = o
    .map(
      (k, i) =>
        `<b class="${i < run.t.length ? 'ok' : ''}">${k === 'Space' ? '空白' : Ty.KZ[k]}</b>`,
    )
    .join('');
}
const ROW = [
  [
    'Backquote',
    'Digit1',
    'Digit2',
    'Digit3',
    'Digit4',
    'Digit5',
    'Digit6',
    'Digit7',
    'Digit8',
    'Digit9',
    'Digit0',
    'Minus',
    'Equal',
    ['delete', 1.6],
  ],
  [
    ['tab', 1.5],
    ...'QWERTYUIOP'.split('').map((c) => 'Key' + c),
    'BracketLeft',
    'BracketRight',
    'Backslash',
  ],
  [
    ['caps', 1.8],
    ...'ASDFGHJKL'.split('').map((c) => 'Key' + c),
    'Semicolon',
    'Quote',
    ['return', 1.8],
  ],
  [
    ['shift', 2.3, 'ShiftLeft'],
    ...'ZXCVBNM'.split('').map((c) => 'Key' + c),
    'Comma',
    'Period',
    'Slash',
    ['shift', 2.3, 'ShiftRight'],
  ],
  [
    ['', 4],
    ['space', 7, 'Space'],
    ['', 4],
  ],
];
const lab = (c) => {
  const a = Object.keys(Ty.EK).filter((k) => Ty.EK[k] === c && k !== ' ');
  return c.startsWith('Key') ? c[3] : a[0] || '';
};
$('kb').innerHTML = ROW.map(
  (r) =>
    `<div class="r">${r.map((k) => (Array.isArray(k) ? `<div class="k fn" style="--g:${k[1]}${k[0] ? '' : ';visibility:hidden'}" ${k[2] ? `data-k="${k[2]}"` : ''}><span>${k[0]}</span></div>` : `<div class="k ${k === 'KeyF' || k === 'KeyJ' ? 'home' : ''}" data-k="${k}"><span>${E(lab(k))}</span><b>${Ty.KZ[k] || ''}</b></div>`)).join('')}</div>`,
).join('');
const KE = Object.fromEntries([...Q('[data-k]')].map((e) => [e.dataset.k, e]));
function keys(force) {
  Q('.k.n').forEach((e) => e.classList.remove('n'));
  $('kb').className = 'h' + cfg.hint;
  $('kb').style.setProperty('--zh', lang());
  Q('.k b').forEach((b) => (b.style.display = lang() === 'zh' ? '' : 'none'));
  const im = !$('ime').hidden,
    n = run && !run.done && !im ? run.next() : null;
  if (!n) {
    $('fin').textContent = '';
    return;
  }
  const c = n.replace('+', ''),
    sh = n.endsWith('+');
  if (cfg.hint || force) {
    KE[c]?.classList.add('n');
    if (sh) KE[/^右/.test(Ty.FING[c]) ? 'ShiftLeft' : 'ShiftRight'].classList.add('n');
  }
  $('fin').textContent =
    cfg.hint || force
      ? Ty.FING[c] + (sh ? '，另一手按 Shift' : '')
      : '提示關閉中，連錯兩次會偷偷亮一下';
}
function live() {
  if (imeS || !run) return;
  if (tt) {
    const m = spent() / 6e4,
      c = lang() === 'en' ? run.i / 5 : run.i;
    $('live').textContent =
      m > 0.05
        ? `${Math.round(c / m)} ${lang() === 'en' ? 'WPM' : '字/分'}　已打 ${run.i} ${lang() === 'en' ? '個字母' : '字'}`
        : '';
    return;
  }
  const s = run.stat(lang());
  $('live').textContent =
    run.n > 5
      ? `${s.speed} ${lang() === 'en' ? 'WPM' : '字/分'}　準確率 ${Math.round(s.acc * 100)}%`
      : '';
}
function finish(s, k) {
  over = true;
  clearTimeout(idle);
  const r = {
    at: (lastAt = Math.max(Date.now(), lastAt + 1)),
    l: lang(),
    m: src,
    kd: kind(),
    s: s.speed,
    a: +s.acc.toFixed(4),
    ms: s.ms,
    h: peek,
    k,
  };
  const prev = runs.filter((x) => x.kd === r.kd && x.m === 'text'),
    pb = src === 'text' && prev.length && s.speed > Math.max(...prev.map((x) => x.s));
  addRun(r);
  const d = {
    src: src === 'text' ? lang() : src === 'mine' ? lang() : 'drill',
    acc: s.acc,
    units: run.u.length,
    kinds: new Set(run.u.map((x) => x.ch)).size,
    hint: peek,
    reward: null,
    road: src === 'road' ? cfg.road[lang()] : null,
    l: lang(),
  };
  dispatchEvent(new CustomEvent('dlk:done', { detail: d }));
  const g = d.reward || { coin: 0, bait: 0 },
    st = src === 'road' ? R.starsOf(s.acc) : -1;
  passed = st !== 0;
  if (sess) {
    sess.n++;
    sess.acc += s.acc;
    sess.coin += g.coin;
    if (Date.now() < sess.end) {
      cat('walk', g.coin ? `+${g.coin} 小魚乾，下一篇` : '下一篇', 1600);
      stats();
      go(1);
      return;
    }
  }
  const p = s.acc,
    t =
      p < 0.9
        ? st === 0
          ? '差一點點，準確率 90% 就過關。慢慢打，不計時間。'
          : '先慢下來。放慢到每個鍵都有把握，準了再快。'
        : p < 0.96
          ? '差一點就很穩了，下一篇試著少錯三個鍵。'
          : p < 0.985
            ? '很穩，維持這個節奏就好。'
            : '幾乎沒有錯，可以放心加速了。';
  $('res').innerHTML =
    `${st >= 0 ? `<div class="stars" role="img" aria-label="${st} 顆星">${[1, 2, 3].map((n) => `<i class="${n <= st ? 'on' : ''}">★</i>`).join('')}</div>` : ''}${src === 'keys' ? `<div class="n">${s.kpm}<small>鍵/分</small></div>` : `<div class="n">${s.speed}<small>${lang() === 'en' ? 'WPM' : '字/分'}</small></div>`}<div class="n">${Math.round(p * 100)}<small>% 準確</small></div><p>${pb ? '個人新紀錄！' : ''}${t}</p>${sess ? `<p class="q">時間到！這次打了 ${sess.n} 篇，平均準確率 ${Math.round((sess.acc / sess.n) * 100)}%，賺到 ${sess.coin} 條小魚乾。</p>` : `<p class="q" style="color:var(--ort);font-weight:600">${g.coin ? `賺到 ${g.coin} 條小魚乾${g.bait ? `、${g.bait} 份魚餌` : ''}` : '這篇太短或太多重複，沒有小魚乾，但有練到。'}</p>`}<div class="q"><span class="note">說實話，剛剛有偷看鍵盤嗎？</span>${[
      ['0', '沒有'],
      ['1', '一點點 ><'],
      ['2', '有'],
    ]
      .map((x) => `<button class="gh" data-pk="${x[0]}">${x[1]}</button>`)
      .join(
        '',
      )}<button class="pri" id="nx" style="margin-left:auto">${st < 0 ? '下一篇' : !st ? '再試一次' : cfg.road[lang()] >= R.LAST ? '再打一次' : '下一關'}</button></div>`;
  $('res').hidden = false;
  // 打完一篇，陪你的那隻會照剛剛的成績說一句
  const gm = game(),
    now = Date.now(),
    f = M.facts(gm, runs, now),
    topic =
      f.acc >= 95 ? 'good' : f.acc < 90 ? 'low' : f.key && Math.random() < 0.5 ? 'key' : 'type';
  cat(p > 0.96 ? 'cheer' : 'look', M.line(gm.buddy, gm, f, now, { topic }));
  sess = null;
  road();
  setProg(1);
  stats();
  keys();
  zy();
  $('nx').focus({ preventScroll: true });
}
// ---- 限時測驗：選文章和時間，第一個鍵開始計時，時間到馬上停下來算 ----
let tt = null, // { t0, ms, at: [每個字打完的時間], v }
  queue = [],
  cool = 0; // 時間到的瞬間你還在打字，這段時間內的按鍵都不算，免得誤觸按鈕
const longs = () => (lang() === 'zh' ? ZHL : ENL),
  shorts = () => (lang() === 'zh' ? ZH : EN);
// 每天自動抓的真實文章。抓不到就是空的，其他文章照常能打
let news = [];
const MD = (d) => `${+d.slice(5, 7)}/${+d.slice(8)}`;
// 可以選的文章：{ k 代號, t 顯示的名字, g 分組, a 內容, off 還沒解鎖 }
const menu = () => {
  const L = lang(),
    own = ['cat', ...game().pals],
    m = [];
  news.forEach((o) => {
    if (o[L] && m.length < 5)
      m.push({
        k: 'n' + o.d,
        t: `${MD(o.d)}　${cut(o[L].t)}`,
        g: '每日文章',
        a: { ...o[L], t: cut(o[L].t), news: true },
      });
  });
  longs().forEach((a, i) => m.push({ k: 'cat' + i, t: a.t, g: '長文', a }));
  for (const k in TALES)
    own.includes(k)
      ? m.push({ k, t: `${TALES[k][L].t}（${ANIMALS[k].n}）`, g: '動物的文章', a: TALES[k][L] })
      : m.push({ k, t: `養了${ANIMALS[k].n}就能看`, g: '動物的文章', off: true });
  m.push({ k: 'short', t: '短文連打', g: '其他' });
  if (cfg.mine[L]) m.push({ k: 'mine', t: '我貼的文章', g: '其他' });
  return m;
};
const cut = (s) =>
  s.length > (lang() === 'zh' ? 22 : 46) ? s.slice(0, lang() === 'zh' ? 21 : 45).trim() + '…' : s;
const picked = () => {
  const m = menu().filter((x) => !x.off);
  return m.find((x) => x.k === cfg.pk[lang()]) || m.find((x) => x.k === 'cat0');
};
// 真實文章要寫清楚作者、出處和授權。全部用純文字放進去，不會被當成網頁內容
function credit(a) {
  const el = $('credit');
  el.hidden = !a?.news;
  el.textContent = '';
  if (!a?.news) return;
  const S = SOURCES[a.src],
    lic = LICENSES[S.lic],
    link = (t, u) => {
      const e = document.createElement('a');
      e.textContent = t;
      e.href = u;
      e.target = '_blank';
      e.rel = 'noopener noreferrer nofollow';
      return e;
    };
  el.append(
    `${S.n}${a.by && a.by !== S.n ? `，${a.by}` : ''}，${a.date}。`,
    link('看原文', a.url),
    '。授權：',
    link(lic.n, lic.u),
    '。只取文字，並節錄、整理過標點。',
  );
}
const mix = (a) =>
  a
    .map((x) => [Math.random(), x])
    .sort((x, y) => x[0] - y[0])
    .map((x) => x[1]);
// 下一段文字：選的那篇打完就接其他長文，再接短文，所以永遠打不完
function nextText() {
  const L = lang();
  if (!queue.length) queue = mix(shorts());
  const a = queue.shift();
  return Ty.units(a.x, L, D, a.mine);
}
function timedStart() {
  const p = picked(),
    A = longs(),
    more = [
      ...mix(
        menu()
          .filter((x) => x.g === '動物的文章' && x.a)
          .map((x) => x.a),
      ),
      ...mix(A),
    ];
  title = p.a?.t || p.t;
  if (p.k === 'short') queue = mix(shorts());
  else if (p.k === 'mine') queue = [{ x: cfg.mine[lang()], mine: true }, ...more, ...mix(shorts())];
  else queue = [p.a, ...more.filter((a) => a !== p.a), ...mix(shorts())];
  credit(p.a);
  const u = nextText();
  while (u.length < 400) u.push(...gap(), ...nextText());
  return u;
}
const gap = () => (lang() === 'en' ? Ty.units(' ', 'en') : []);
function more() {
  const u = [...gap(), ...nextText()],
    from = run.u.length;
  run.u.push(...u);
  $('txt').insertAdjacentHTML('beforeend', spans(u, from));
  SP = [...$('txt').querySelectorAll('[data-i]')];
}
// 長文只露出幾行，現在這行一直在上面第二行
function roll(i = run?.i || 0) {
  if (src !== 'timed' || !SP[i]) return;
  const h = parseFloat(getComputedStyle($('txt')).lineHeight);
  $('txt').scrollTop = Math.max(0, SP[i].offsetTop - h * 1.15);
}
const spent = () => Math.min(tt.ms, Date.now() - tt.t0);
const prog = () =>
  !run ? 0 : over ? 1 : src === 'timed' ? (tt ? spent() / tt.ms : 0) : run.i / run.u.length;
// 輸入法打的字可能多一個或少一個，後面就全部錯開。用對齊的方式找出真正打對幾個字
export function align(typed, goal) {
  const n = typed.length,
    band = 40;
  let prev = new Map([[0, 0]]);
  for (let j = 1; j <= band; j++) prev.set(j, 0);
  for (let i = 1; i <= n; i++) {
    const now = new Map();
    for (let j = Math.max(0, i - band); j <= Math.min(goal.length, i + band); j++)
      now.set(
        j,
        Math.max(
          prev.get(j) ?? 0,
          now.get(j - 1) ?? 0,
          j && typed[i - 1] === goal[j - 1] ? (prev.get(j - 1) ?? 0) + 1 : 0,
        ),
      );
    prev = now;
  }
  return Math.max(0, ...prev.values());
}
// 英文以單字計，中文以字計（標點也算一個字）
function tally() {
  const ime = !$('ime').hidden,
    en = lang() === 'en',
    chars = ime ? tt.v?.length || 0 : run.i,
    goal = run.u.slice(0, chars + 40).map((x) => x.ch),
    okc = ime ? align(tt.v || [], goal) : chars - [...run.err].filter((i) => i < chars).length;
  let n = chars,
    ok = okc;
  if (en) {
    n = ok = 0;
    let good = true,
      len = 0;
    for (let i = 0; i <= chars; i++) {
      const end = i < chars ? run.u[i].ch === ' ' : run.u[i]?.ch === ' ';
      if (end) {
        if (len) {
          n++;
          if (good) ok++;
        }
        good = true;
        len = 0;
      } else if (i < chars) {
        len++;
        if (run.err.has(i)) good = false;
      }
    }
  }
  return { chars, okc, n, ok };
}
function timeUp(early) {
  if (!tt || over) return;
  const ms = spent(),
    c = tally(),
    L = lang(),
    un = L === 'en' ? '個單字' : '字',
    per = (x) => Math.round((L === 'en' ? x / 5 : x) / (ms / 6e4)),
    mins = early ? 0 : cfg.tmin;
  over = true;
  clearTimeout(idle);
  cool = Date.now() + 1500;
  $('ime').disabled = true;
  document.activeElement?.blur?.();
  if (!c.chars || ms < 5000) {
    restart();
    return;
  }
  const r = {
    at: (lastAt = Math.max(Date.now(), lastAt + 1)),
    l: L,
    m: 'timed',
    kd: kind(),
    s: per(c.chars),
    a: +(c.okc / c.chars).toFixed(4),
    ms: Math.round(ms),
    h: peek,
    k: $('ime').hidden ? run.k : {},
    tm: mins,
    n: c.n,
    ok: c.ok,
  };
  const same = mins ? runs.filter((x) => x.kd === r.kd && x.tm === mins) : [],
    last = same.at(-1),
    best = Math.max(0, ...same.map((x) => x.ok));
  addRun(r);
  const seen = run.u.slice(0, c.chars),
    d = {
      src: L,
      acc: r.a,
      units: c.chars,
      kinds: new Set(seen.map((x) => x.ch)).size,
      hint: peek,
      cap: 20,
      times: Math.max(1, Math.min(10, Math.round(c.chars / (L === 'en' ? 280 : 100)))),
      reward: null,
      road: null,
      l: L,
    };
  dispatchEvent(new CustomEvent('dlk:done', { detail: d }));
  const g = d.reward || { coin: 0, bait: 0 },
    miss = {};
  if ($('ime').hidden)
    for (const i of run.err) if (i < c.chars) miss[run.u[i].ch] = (miss[run.u[i].ch] || 0) + 1;
  const top = Object.entries(miss)
    .filter(([x]) => x !== ' ')
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);
  const cmp = !last
    ? mins
      ? `第一次測 ${mins} 分鐘，之後就跟這次比。`
      : ''
    : c.ok > best
      ? `${mins} 分鐘的新紀錄，比之前最好的多打對 ${c.ok - best} ${un}！`
      : c.ok === last.ok
        ? '跟上次一樣穩。'
        : `比上次${c.ok > last.ok ? '多' : '少'}打對 ${Math.abs(c.ok - last.ok)} ${un}，最好是 ${best} ${un}。`;
  $('res').innerHTML =
    `<div class="n"><em>打了</em>${c.n}<small>${un}</small></div><div class="n hot"><em>打對</em>${c.ok}<small>${un}</small></div><div class="n"><em>速度</em>${r.s}<small>${L === 'en' ? 'WPM' : '字/分'}</small></div><div class="n"><em>準確率</em>${Math.round(r.a * 100)}<small>%</small></div><p>${early ? `提前結束，打了 ${fmt(ms)}，不列入紀錄。` : cmp}只算打對的，速度是 ${per(c.okc)} ${L === 'en' ? 'WPM' : '字/分'}。</p>${pace(ms)}${top.length ? `<p class="q note">最常打錯：${top.map(([x, n]) => `<kbd>${E(x)}</kbd>${n > 1 ? ` ${n} 次` : ''}`).join('　')}</p>` : ''}<p class="q" style="color:var(--ort);font-weight:600">${g.coin ? `賺到 ${g.coin} 條小魚乾${g.bait ? `、${g.bait} 份魚餌` : ''}` : '打的字還太少，沒有小魚乾，但有練到。'}</p><div class="q"><span class="note">說實話，剛剛有偷看鍵盤嗎？</span>${[
      ['0', '沒有'],
      ['1', '一點點 ><'],
      ['2', '有'],
    ]
      .map((x) => `<button class="gh" data-pk="${x[0]}">${x[1]}</button>`)
      .join('')}<button class="pri" id="nx" style="margin-left:auto">再測一次</button></div>`;
  $('res').hidden = false;
  $('ti').textContent = `${title}　${early ? '提前結束' : '時間到'}`;
  $('live').textContent = '';
  $('stop').hidden = true;
  const gm = game(),
    now = Date.now(),
    f = M.facts(gm, runs, now);
  cat(
    r.a > 0.95 ? 'cheer' : 'look',
    M.line(gm.buddy, gm, f, now, { topic: f.acc >= 95 ? 'good' : f.acc < 90 ? 'low' : 'type' }),
  );
  setProg(1);
  stats();
  keys();
  zy();
}
// 每段時間打了幾個字，看得出有沒有越打越累
function pace(ms) {
  const step = ms > 15e4 ? 6e4 : 1e4,
    N = Math.floor(ms / step);
  if (N < 3) return '';
  const b = Array(N).fill(0);
  for (const t of tt.at) if (t < N * step) b[Math.floor(t / step)]++;
  const hi = Math.max(1, ...b),
    w = 100 / N;
  return `<div class="q pace" role="img" aria-label="每${step === 6e4 ? '分鐘' : '十秒'}打的字：${b.join('、')}"><span class="note">每${step === 6e4 ? '分鐘' : ' 10 秒'}打了幾個${lang() === 'en' ? '字母' : '字'}</span><div>${b.map((x) => `<i style="width:${w}%"><b style="height:${Math.max(4, (x / hi) * 100)}%"></b><small>${x}</small></i>`).join('')}</div></div>`;
}
setInterval(() => {
  if (!tt || over) return;
  if (spent() >= tt.ms) return timeUp();
  $('ti').textContent = `${title}　剩 ${fmt(tt.ms - spent())}`;
  setProg(prog());
  live();
}, 200);
// 計時從第一個鍵開始，兩種輸入方式共用
function begin() {
  if (src === 'timed') {
    if (!tt) {
      tt = { t0: Date.now(), ms: cfg.tmin * 6e4, at: [] };
      $('stop').hidden = false;
    }
    return;
  }
  if (cfg.mins && !sess) sess = { end: Date.now() + cfg.mins * 6e4, n: 0, acc: 0, coin: 0 };
}
const pad = () => ($('ime').hidden ? $('desk') : $('ime'));
function restart() {
  sess = null;
  load();
  pad().focus();
}
function press(e) {
  const c = e.code;
  if (!run || over || run.done || !$('ime').hidden) return;
  if (tt && spent() >= tt.ms) return timeUp();
  const f = run.i,
    r = run.press(
      c,
      e.shiftKey !== (e.getModifierState?.('CapsLock') && /^Key/.test(c) && lang() === 'en'),
      performance.now(),
    );
  peek = Math.max(peek, cfg.hint);
  begin();
  KE[c]?.classList.add('dn');
  setTimeout(() => KE[c]?.classList.remove('dn'), 90);
  doze();
  if (!r.ok) {
    snd.wrong();
    fails++;
    SP[run.i].classList.add('e');
    cat('look', rnd(['那個鍵不是喔', '我看到了', '手指回家一下']), 1100);
    if (!cfg.hint && fails >= 2) keys(true);
    return;
  }
  snd.key(c === 'Space');
  // 你打字牠才走，停下來牠就站著等
  $('cat').classList.add('go');
  clearTimeout(goT);
  goT = setTimeout(() => $('cat').classList.remove('go'), 420);
  if (cs === 'sleep' || $('say').textContent) cat('walk');
  fails = 0;
  if (tt && run.i > f) {
    tt.at.push(Date.now() - tt.t0);
    if (run.u.length - run.i < 150) more();
  }
  setProg(prog());
  paint(f);
  roll();
  live();
  if (run.done) finish(run.stat(lang()), run.k);
}
addEventListener('keydown', (e) => {
  const t = e.target;
  if (
    document.body.dataset.tab !== 'type' ||
    document.querySelector('dialog[open]') ||
    t.matches('textarea,select,input')
  )
    return;
  if (e.key === 'Escape') {
    restart();
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (over) {
    if (Date.now() < cool) return e.preventDefault();
    if (e.code === 'Enter' && !t.matches('button')) {
      e.preventDefault();
      go(1);
    }
    return;
  }
  if (
    e.code === 'Tab' ||
    /^(Shift|Caps|Arrow|F\d|Page|Home|End|Enter)/.test(e.code) ||
    !Ty.FING[e.code]
  )
    return;
  if (e.code === 'Space' && t.matches('button:focus-visible')) return;
  e.preventDefault();
  if (e.repeat) return;
  if (t.matches('button')) $('desk').focus({ preventScroll: true });
  press(e);
});
// 輸入法模式：看送出的字，不看按鍵。選字中的 Esc 是給輸入法用的，不能當成重打
$('ime').addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !e.isComposing && e.keyCode !== 229) restart();
});
$('ime').addEventListener('compositionstart', () => {
  if (!imeS) {
    imeS = { t: performance.now() };
    cat('walk');
  }
});
const imeIn = () => {
  if (!run || over) return;
  const v = [...$('ime').value.replace(/\n/g, '')];
  if (tt && spent() >= tt.ms) return timeUp();
  if (!v.length && !tt) return;
  begin();
  peek = Math.max(peek, cfg.hint);
  imeS ??= { t: performance.now() };
  imeS.comp || grade(v);
};
$('ime').addEventListener('compositionupdate', () => {
  if (imeS) imeS.comp = true;
});
$('ime').addEventListener('compositionend', () => {
  if (imeS) imeS.comp = false;
  setTimeout(imeIn, 0);
});
$('ime').addEventListener('input', imeIn);
function grade(v) {
  if (tt) {
    tt.v = v;
    while (tt.at.length > v.length) tt.at.pop();
    while (tt.at.length < v.length) tt.at.push(Date.now() - tt.t0);
    while (run.u.length - v.length < 150) more();
  }
  let bad = 0;
  /* 一次送進整串字（聽寫、自動完成）時間可能是 0，不能除以 0 */ SP.forEach((s, i) => {
    const x = v[i],
      ok = x === run.u[i].ch;
    if (x && !ok) bad++;
    s.className = x ? (ok ? 'd' : 'e') : i === v.length ? 'c' : '';
  });
  const n = Math.min(v.length, SP.length),
    ms = Math.max(1000, tt ? spent() : performance.now() - imeS.t);
  setProg(tt ? prog() : n / SP.length);
  roll(n);
  $('live').textContent =
    `${Math.round(n / (ms / 60000))} 字/分　${bad ? `${bad} 個字要改` : '目前全對'}`;
  doze();
  if (v.length >= SP.length) {
    $('ime').disabled = true;
    finish(
      {
        speed: Math.round((n - bad) / (ms / 60000)),
        acc: (n - bad) / n,
        ms: Math.round(ms),
        kpm: 0,
      },
      {},
    );
  }
}
function go(d) {
  const L = lang();
  if (cfg.mode === 'text')
    cfg.ix[L] =
      (cfg.ix[L] + d + 99 * (L === 'zh' ? ZH : EN).length) % (L === 'zh' ? ZH : EN).length;
  if (cfg.mode === 'road' && passed) cfg.road[L] = Math.min(R.LAST, cfg.road[L] + d);
  if (cfg.mode === 'keys') cfg.les[L] = (cfg.les[L] + d + 6) % 6;
  ui();
  load();
  pad().focus({ preventScroll: true });
}
// 下拉選單現在選的是哪一種東西
const slot = () => ({ text: cfg.ix })[cfg.mode] || cfg.les;
function ui() {
  for (const k of ['lang', 'mode', 'hint'])
    Q(`[data-${k}]`).forEach((b) =>
      b.setAttribute('aria-pressed', b.dataset[k] === String(cfg[k])),
    );
  $('paste').hidden = cfg.mode !== 'mine';
  $('timed').hidden = cfg.mode !== 'timed';
  $('mins').hidden = cfg.mode === 'timed';
  Q('[data-tmin]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.tmin === cfg.tmin));
  road();
  if (document.activeElement !== $('mytxt')) $('mytxt').value = cfg.mine[lang()];
  const L = lang(),
    A =
      cfg.mode === 'text'
        ? (L === 'zh' ? ZH : EN).map((a) => a.t)
        : cfg.mode === 'keys'
          ? LES[L].map((l) => l[0])
          : cfg.mode === 'timed'
            ? menu()
            : null;
  $('pick').hidden = !A;
  if (cfg.mode === 'timed') {
    let g = '',
      h = '';
    for (const o of A) {
      if (o.g !== g) h += (g && '</optgroup>') + `<optgroup label="${(g = o.g)}">`;
      h += `<option value="${E(o.k)}"${o.off ? ' disabled' : ''}>${E(o.t)}</option>`;
    }
    $('pick').innerHTML = h + '</optgroup>';
    $('pick').value = picked().k;
  } else if (A) {
    $('pick').innerHTML = A.map((t, i) => `<option value="${i}">${t}</option>`).join('');
    $('pick').value = slot()[L] % A.length;
  }
  $('next').textContent =
    cfg.mode === 'text' ? '換一篇' : cfg.mode === 'keys' ? '換一組' : '再出一組';
  $('next').hidden = ['mine', 'road', 'timed'].includes(cfg.mode);
  $('imeb').hidden = L !== 'zh' || ['keys', 'road'].includes(cfg.mode);
  $('mins').value = String(cfg.mins);
  $('imeb').textContent = cfg.ime ? '改成直接按鍵練習' : '改用我的輸入法打';
  LS.set('dlk-cfg', cfg);
  stats();
}
// 路線圖：十關排成一條，陪你的動物站在現在這一關
function road() {
  const L = lang(),
    on = cfg.mode === 'road',
    done = game().path[L],
    i = cfg.road[L];
  $('road').hidden = !on;
  if (!on) return;
  $('road').innerHTML =
    `<ol>${R.ROAD[L].map((r, j) => `<li><button data-road="${j}" aria-pressed="${j === i}" aria-label="第 ${j + 1} 關 ${r[0]}，${done[j] || 0} 顆星" title="${r[0]}"><b>${j + 1}</b><small>${'★'.repeat(done[j] || 0) || '・'}</small></button></li>`).join('')}</ol><p><b>${R.ROAD[L][i][0]}</b>　<span class="note">${R.ROAD[L][i][1]}</span></p>`;
}
function line(v, f, lo, hi) {
  const W = Math.max(240, $('ch').clientWidth),
    H = 120,
    X = (i) => (v.length < 2 ? W / 2 : 6 + (i / (v.length - 1)) * (W - 12)),
    Y = (z) => H - 22 - ((z - lo) / (hi - lo || 1)) * (H - 36);
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="最近 ${v.length} 篇，最新 ${f(v.at(-1))}"><line x1="0" x2="${W}" y1="${H - 20}" y2="${H - 20}" stroke="var(--line)"/><polyline points="${v.map((z, i) => X(i) + ',' + Y(z)).join(' ')}" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linejoin="round"/>${v.map((z, i) => `<circle cx="${X(i)}" cy="${Y(z)}" r="${i === v.length - 1 ? 5 : 2.5}" fill="${i === v.length - 1 ? 'var(--or)' : 'var(--ink)'}"><title>${f(z)}</title></circle>`).join('')}<text x="0" y="${H - 2}">${v.length > 1 ? `最近 ${v.length} 篇` : '第一篇'}</text><text x="${W}" y="${H - 2}" text-anchor="end">最新</text></svg>`;
}
function stats() {
  const R = runs
      .filter((r) => r.kd === kind() && ['text', 'mine', 'timed'].includes(r.m))
      .slice(-40),
    d0 = new Date().toDateString(),
    T = runs.filter((r) => new Date(r.at).toDateString() === d0),
    m = Math.round(T.reduce((a, r) => a + r.ms, 0) / 60000);
  $('day').textContent = T.length
    ? `今天練了 ${m || '不到 1'} 分鐘、${T.length} 次`
    : '今天還沒開始';
  if (!R.length) $('ch').innerHTML = '<p class="note">打完第一篇文章，這裡就會開始畫線。</p>';
  else {
    const s = R.map((r) => r.s),
      a = R.map((r) => Math.round(r.a * 100)),
      un = lang() === 'en' ? 'WPM' : '字/分',
      pk = R.filter((r) => r.pk !== undefined),
      np = pk.filter((r) => r.pk === 0).length;
    $('ch').innerHTML =
      `<div>速度 <b>${s.at(-1)}</b> ${un}，最好 ${Math.max(...s)}${line(s, (z) => z + ' ' + un, Math.max(0, Math.min(...s) - 5), Math.max(...s) + 5)}</div><div>準確率 <b>${a.at(-1)}%</b>${line(a, (z) => z + '%', Math.min(85, ...a), 100)}</div>${pk.length ? `<p class="note">誠實紀錄：${pk.length} 篇裡有 ${np} 篇沒偷看鍵盤。</p>` : ''}`;
  }
  const W = Ty.weak(mine())
      .filter((w) => w.w > 0.02)
      .slice(0, 6),
    mx = W[0]?.w || 1;
  $('wk').innerHTML = W.length
    ? W.map(
        (w) =>
          `<div><kbd>${E(name(w.k))}</kbd><i style="width:${clamp(6, 100, (w.w / mx) * 100)}%"></i><span class="note">錯 ${Math.round(w.e * 100)}%${w.slow > 1.25 ? `，慢 ${w.slow.toFixed(1)} 倍` : ''}</span></div>`,
      ).join('')
    : `<p class="note">${mine().length ? '目前每個鍵都很乖。' : '還沒有資料。打幾篇之後，我會列出最常打錯和最慢的鍵。'}</p>`;
}
document.addEventListener('click', (e) => {
  if (document.body.dataset.tab !== 'type' || e.target.closest('dialog,header')) return;
  const b = e.target.closest('button'),
    d = b?.dataset;
  if (!b) {
    if (e.target.closest('#desk') && $('ime').hidden) $('desk').focus({ preventScroll: true });
    return;
  }
  if (d.tmin) {
    cfg.tmin = +d.tmin;
    ui();
    load();
    pad().focus({ preventScroll: true });
  } else if (b.id === 'stop') timeUp(true);
  else if (d.road) {
    sess = null;
    cfg.road[lang()] = +d.road;
    ui();
    load();
    $('desk').focus({ preventScroll: true });
  } else if (d.lang || d.mode) {
    sess = null;
    Object.assign(cfg, d.lang ? { lang: d.lang } : { mode: d.mode });
    ui();
    load();
  } else if (d.hint) {
    cfg.hint = +d.hint;
    ui();
    zy();
    keys();
  } else if (d.pk) {
    editRun(lastAt, { pk: +d.pk });
    Q('[data-pk]').forEach((x) =>
      x.setAttribute('style', x === b ? 'background:var(--ink);color:var(--bg)' : ''),
    );
    cat(
      'look',
      d.pk === '0' ? '很棒，我相信你' : d.pk === '1' ? '誠實加分' : '沒關係，下次再忍一下',
    );
    stats();
  } else if (b.id === 'again') {
    restart();
  } else if (b.id === 'next' || b.id === 'nx') go(1);
  else if (b.id === 'gow') {
    cfg.mode = 'weak';
    ui();
    load();
    $('desk').scrollIntoView({ block: 'center' });
    $('desk').focus({ preventScroll: true });
  } else if (b.id === 'imeb') {
    cfg.ime = !cfg.ime;
    ui();
    load();
    if (!$('ime').hidden) $('ime').focus();
  } else if (b.id === 'use') {
    let t = Ty.clean($('mytxt').value, lang());
    if (lang() === 'zh' && D) t = [...t].filter((c) => !Ty.HAN.test(c) || D.c[c]).join('');
    t = [...t].slice(0, 1200).join('');
    const ok = lang() === 'zh' ? Ty.HAN.test(t) : /[a-z]/i.test(t);
    $('pm').textContent = ok
      ? `整理好了，共 ${t.length} 個字元。`
      : lang() === 'zh'
        ? '裡面沒有中文字喔。'
        : '裡面沒有英文字母喔。';
    if (ok) {
      cfg.mine[lang()] = t;
      $('mytxt').blur();
      ui();
      load();
      pad().focus();
    }
  }
});
$('pick').onchange = (e) => {
  if (cfg.mode === 'timed') cfg.pk[lang()] = e.target.value;
  else slot()[lang()] = +e.target.value;
  sess = null;
  ui();
  load();
  pad().focus();
};
new ResizeObserver(() => {
  stats();
  setProg(prog());
  roll(tt?.v ? tt.v.length : undefined);
}).observe($('way'));
const start = (d) => {
  if (d && d.lang) cfg = mendCfg(d);
  ui();
  load();
  fetch('./zhuyin.json')
    .then((r) => r.json())
    .then((j) => {
      D = j;
      if (lang() === 'zh' && !run) load();
    })
    .catch(() => {
      if (lang() === 'zh' && !run)
        $('txt').textContent = '注音資料沒有載入成功，重新整理一次看看。';
    });
};

$('mins').onchange = (e) => {
  cfg.mins = +e.target.value;
  sess = null;
  ui();
  load();
  pad().focus();
};
setInterval(() => {
  if (sess && run && !over) {
    const l = sess.end - Date.now();
    $('ti').textContent = `${title}　${l > 0 ? '剩 ' + fmt(l) : '時間到，把這篇打完就好'}`;
  }
}, 500);
for (const k of ['paste', 'drop']) $('ime').addEventListener(k, (e) => e.preventDefault());
$('ime').addEventListener('compositionstart', () => {
  if (run && !over) begin();
});
// 另一個分頁剛貼了新文章：跟著更新，否則這裡存設定時會把它蓋掉
addEventListener('storage', (e) => {
  if (e.key === 'dlk-cfg' && e.newValue) cfg.mine = mendCfg(LS.get('dlk-cfg')).mine;
});
onRuns(stats);
// 養了新動物就多一篇文章；沒在打字時才重畫選單
let had = game().pals.join();
onGame((s) => {
  road();
  const now = s.pals.join();
  if (now !== had) {
    had = now;
    if (cfg.mode === 'timed' && resting()) ui();
  }
});
loadNews().then((n) => {
  news = n;
  if (n.length && cfg.mode === 'timed' && resting()) {
    ui();
    load();
  }
});
// 正在打字時不跳視窗打斷
export function resting() {
  return !run || over || (run.i === 0 && !run.t.length && !sess && !tt);
}
// 初次見面選了程度之後，直接帶到適合的練習
export function begin1(mode) {
  cfg.lang = 'zh';
  cfg.mode = mode;
  ui();
  load();
  $('desk').focus({ preventScroll: true });
}
export const boot = start,
  snapshot = () => cfg,
  shown = () => {
    setProg(prog());
    stats();
  };
