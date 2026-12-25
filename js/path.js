// 練習路線：十關，一次多學幾個鍵，題目只用學過的鍵。沒有上鎖，會的人可以直接跳。
import Ty from './typing-engine.js';
const Z = (s) => [...s].map((c) => Ty.ZK[c] || Ty.ZP[c]);
export const ROAD = {
  zh: [
    ['手放中排', '左右食指找凸點，八根手指各有一個家', 'ㄇㄋㄎㄑㄕㄘㄨㄜㄠㄤ', ['Space']],
    ['加上聲調', '聲調在數字排，伸上去再回家', 'ˇˋˊ˙'],
    ['上排左手', '往上一格', 'ㄆㄊㄍㄐㄔ'],
    ['上排右手', '往上一格，換右手', 'ㄗㄧㄛㄟㄣ'],
    ['下排左手', '往下一格', 'ㄈㄌㄏㄒㄖ'],
    ['下排右手', '往下一格，換右手', 'ㄙㄩㄝㄡㄥ'],
    ['數字排左手', '最遠的一排，不要急', 'ㄅㄉㄓ'],
    ['數字排右手', '全部的注音到這裡都學完了', 'ㄚㄞㄢㄦ'],
    ['標點符號', '要按 Shift 的那幾個', '，。？！：、「」'],
    ['打成一句話', '不再一個一個想，順著打', ''],
  ],
  en: [
    ['Home row', '八根手指的家，食指找凸點', 'asdfghjkl'],
    ['E and I', '兩手中指往上', 'ei'],
    ['R, T, Y, U', '食指往上，負責最多鍵', 'rtyu'],
    ['O, W, P, Q', '無名指和小指往上', 'owpq'],
    ['C, V, B, N, M', '食指和中指往下', 'cvbnm'],
    ['X, Z', '最少用到，也最容易偷看', 'xz'],
    ['Punctuation', '逗號、句號和它們的鄰居', ",.;'/"],
    ['Capitals', '用另一隻手的小指按 Shift', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'],
    ['Numbers', '最遠的一排，不要急', '1234567890'],
    ['Whole sentences', '不再一個一個想，順著打', ''],
  ],
};
export const LAST = 9;
const keyOf = (l, c) => (l === 'zh' ? Ty.ZK[c] || Ty.ZP[c] : Ty.EK[c]);
const raw = (l, c) => ({ ch: c, alts: [[keyOf(l, c)]] });
// src：{ ZH, EN, WORDS, D }
export function units(l, i, src, rand = Math.random) {
  const pick = (a) => a[Math.min(a.length - 1, Math.floor(rand() * a.length))],
    R = ROAD[l],
    fresh = [...R[i][2]],
    many = (P, n, o = []) => {
      const end = o.length + n;
      while (o.length < end) {
        const u = pick(P);
        if (u !== o.at(-1) || P.length < 2) o.push(u);
      }
      return o;
    };
  if (i === LAST) {
    // 從文章裡挑兩三個完整的句子
    const S = (l === 'zh' ? src.ZH : src.EN)
      .flatMap((a) => a.x.match(l === 'zh' ? /[^。？！]+[。？！]/g : /[A-Z][^.?!]+[.?!]/g) || [])
      .filter((s) =>
        l === 'zh'
          ? !/[「」]/.test(s) && s.length >= 12 && s.length <= 28
          : s.length >= 25 && s.length <= 70,
      );
    const o = [];
    while (o.length < 2) {
      const s = pick(S);
      if (!o.includes(s)) o.push(s);
    }
    return Ty.units(o.join(l === 'zh' ? '' : ' '), l, src.D);
  }
  const warm = many(
    fresh.map((c) => raw(l, c)),
    10,
  );
  if (l === 'zh') {
    if (i === 8)
      return many(
        fresh.map((c) => raw(l, c)),
        14,
        warm,
      ).concat(units(l, LAST, src, rand).slice(0, 30));
    const ok = new Set(['Space']),
      now = new Set(Z(R[i][2]));
    for (let j = 0; j <= i; j++) Z(R[j][2]).forEach((k) => ok.add(k));
    const pool = new Map();
    for (const a of src.ZH)
      for (const u of Ty.units(a.x, 'zh', src.D))
        if (
          u.z &&
          !pool.has(u.ch) &&
          u.alts[0].every((k) => ok.has(k)) &&
          u.alts[0].some((k) => now.has(k))
        )
          pool.set(u.ch, u);
    return many([...pool.values()], 26, warm);
  }
  const W = src.WORDS;
  let words;
  if (i === 6) words = W.map((w) => w + pick([',', '.', ';', "'s", ',', '.']));
  else if (i === 7) words = W.map((w) => w[0].toUpperCase() + w.slice(1));
  else if (i === 8) words = [...Array(40)].map(() => String(Math.floor(10 + rand() * 9990)));
  else {
    const ok = R.slice(0, i + 1)
      .map((r) => r[2])
      .join('');
    words = W.filter(
      (w) => [...w].every((c) => ok.includes(c)) && [...w].some((c) => fresh.includes(c)),
    );
    // 只有中排時能拼的字不夠，用兩到四個字母的組合補
    while (words.length < 12)
      words.push([...Array(2 + Math.floor(rand() * 3))].map(() => pick([...ok])).join(''));
  }
  const o = many(words, i === 8 ? 10 : 12);
  return [...warm, raw(l, ' '), ...Ty.units(o.join(' '), 'en')];
}
export const starsOf = (acc) => (acc >= 0.98 ? 3 : acc >= 0.95 ? 2 : acc >= 0.9 ? 1 : 0);
// 第一次過關送 10 條小魚乾，之後只更新星星
export function pass(s, l, i, acc, now) {
  const n = starsOf(acc),
    had = s.path[l][i] || 0;
  if (n <= had) return [s, 0];
  const a = [...s.path[l]];
  while (a.length < 10) a.push(0);
  a[i] = n;
  const bonus = had ? 0 : 10;
  return [
    {
      ...s,
      t: Math.max(now, s.t + 1),
      path: { ...s.path, [l]: a },
      coin: s.coin + bonus,
      earned: s.earned + bonus,
    },
    bonus,
  ];
}
export const next = (s, l) => {
  const i = Array.from({ length: 10 }, (_, j) => s.path[l][j] || 0).indexOf(0);
  return i < 0 ? LAST : i;
};
export const freshPath = () => ({ zh: [], en: [] });
const list = (x) =>
  Array.isArray(x) ? x.slice(0, 10).map((n) => ([1, 2, 3].includes(n) ? n : 0)) : [];
export const mendPath = (x) => ({ zh: list(x?.zh), en: list(x?.en) });
export const mergePath = (a, b) =>
  Object.fromEntries(
    ['zh', 'en'].map((l) => [
      l,
      Array.from({ length: Math.max(a[l].length, b[l].length) }, (_, i) =>
        Math.max(a[l][i] || 0, b[l][i] || 0),
      ),
    ]),
  );
