// 遊戲規則：全部是純函式，收到狀態就回傳新狀態，方便測試，也不會跟畫面綁在一起。
import { YARD_ITEMS, STARTER, spotOf } from './yards.js';
import { ANIMALS, freshPets, mendPets, mergePets, price } from './pets.js';
import { freshPath, mendPath, mergePath } from './path.js';
import { mendCards, mergeCards } from './cards.js';
const LIVING = {
  cushion: { n: '坐墊', c: 30, at: 'floor', w: 110 },
  yarn: { n: '毛線球', c: 20, at: 'floor', w: 40 },
  plant: { n: '龜背芋', c: 45, at: 'floor', w: 90 },
  lamp: { n: '立燈', c: 60, at: 'floor', w: 70 },
  tank: { n: '魚缸', c: 100, at: 'floor', w: 150, d: '會展示你釣到的魚' },
  shelf: { n: '書櫃', c: 120, at: 'floor', w: 120 },
  record: { n: '唱片機', c: 140, at: 'floor', w: 110, d: '解鎖專心音樂' },
  tower: { n: '貓跳台', c: 160, at: 'floor', w: 110 },
  sofa: { n: '沙發', c: 190, at: 'floor', w: 210 },
  window: { n: '窗戶', c: 0, at: 'wall', w: 150, d: '外面的天色跟現在一樣' },
  frame: { n: '小畫', c: 50, at: 'wall', w: 80 },
  lights: { n: '燈串', c: 70, at: 'wall', w: 220 },
  clock: { n: '時鐘', c: 90, at: 'wall', w: 70, d: '會走的' },
};
// 客廳的家具加上七個小窩的家具，用 s 分辨住在哪裡
export const ITEMS = {
  ...Object.fromEntries(Object.entries(LIVING).map(([k, v]) => [k, { ...v, s: 'cat' }])),
  ...YARD_ITEMS,
};
export const WALLS = {
  warm: { n: '暖灰', c: 0, a: '#d8d4cb', b: '#b9a489' },
  sage: { n: '鼠尾草', c: 60, a: '#b9c4b0', b: '#a08667' },
  brick: { n: '磚紅', c: 60, a: '#c98a6e', b: '#8a5f49' },
  night: { n: '深夜', c: 60, a: '#3b4048', b: '#5a4a40' },
};
export const COATS = {
  ink: { n: '黑貓', f: '#1d1c1b' },
  ginger: { n: '橘貓', f: '#d98236' },
  snow: { n: '白貓', f: '#f6f3ec' },
  ash: { n: '灰貓', f: '#85878a' },
};
export const PALS = Object.fromEntries(Object.entries(ANIMALS).filter(([k]) => k !== 'cat'));
// w：出現權重；t：day／night 限定；kind：junk 是雜物，free 是保育類，只拍照不帶走
export const FISH = {
  tilapia: { n: '吳郭魚', w: 22, p: 4, kg: [0.3, 1.8], c: '#8b8f86' },
  crucian: { n: '鯽魚', w: 20, p: 4, kg: [0.1, 0.9], c: '#b59a5a' },
  chub: { n: '溪哥', w: 18, p: 5, kg: [0.02, 0.12], c: '#6fa7a0' },
  loach: { n: '泥鰍', w: 14, p: 6, kg: [0.01, 0.08], c: '#7d6a4c' },
  carp: { n: '鯉魚', w: 10, p: 9, kg: [1, 8], c: '#d9713c' },
  ayu: { n: '香魚', w: 9, p: 10, kg: [0.05, 0.3], c: '#c7b45b', t: 'day' },
  bighead: { n: '大頭鰱', w: 7, p: 12, kg: [2, 18], c: '#6c7278' },
  bass: { n: '鱸魚', w: 7, p: 13, kg: [0.5, 4], c: '#5f7f6b' },
  eel: { n: '鰻魚', w: 6, p: 18, kg: [0.2, 1.6], c: '#3d3a39', t: 'night' },
  culter: { n: '曲腰魚', w: 4, p: 24, kg: [0.4, 3], c: '#a9b4bb' },
  moon: {
    n: '月光魚',
    w: 1.5,
    p: 60,
    kg: [0.1, 0.6],
    c: '#e9dfae',
    t: 'night',
    d: '只在晚上出現，不存在於任何圖鑑',
  },
  salmon: {
    n: '櫻花鉤吻鮭',
    w: 1.5,
    p: 40,
    kg: [0.1, 0.5],
    c: '#d98c86',
    kind: 'free',
    d: '保育類，拍張照就放牠回去',
  },
  boot: { n: '一隻靴子', w: 6, p: 2, kind: 'junk', c: '#6d5443', d: '另一隻還在等它' },
  usb: { n: '泡水的隨身碟', w: 4, p: 6, kind: 'junk', c: '#ff5a1f', d: '所以說要備份' },
  key: { n: '掉下去的 ㄅ 鍵', w: 4, p: 8, kind: 'junk', c: '#efeeea', d: '難怪一直打錯' },
  bottle: { n: '瓶中信', w: 3, p: 15, kind: 'junk', c: '#8fb8ad', d: '上面寫著：記得喝水' },
};
const DAY = 864e5,
  clamp = (a, b, c) => Math.max(a, Math.min(b, c));
export const day = (t) => {
  const d = new Date(t);
  return d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate();
};
export const fresh = (now = Date.now()) => ({
  v: 1,
  t: now,
  coin: 0,
  bait: 2,
  name: '墨墨',
  coat: 'ink',
  love: 0,
  fed: now,
  pet: { d: 0, n: 0 },
  own: ['window'],
  room: { window: [50, 34] },
  walls: ['warm'],
  wall: 'warm',
  pals: [],
  dex: {},
  tank: [],
  focus: [],
  gift: false,
  earned: 0,
  ...freshPets(),
  path: freshPath(),
  cards: {},
});
const up = (s, now, o) => ({ ...s, ...o, t: Math.max(now, s.t + 1) });
const earn = (s, now, coin, bait = 0, o = {}) =>
  up(s, now, {
    ...o,
    coin: s.coin + coin,
    bait: Math.min(99, s.bait + bait),
    earned: s.earned + coin,
  });
// 獎勵看準確率，不看速度，免得為了賺錢亂衝；全盲多給；短文按長度折算。
// kinds 是用到幾種字：整篇只有幾個字重複時，長度最多算 kinds×12，貼一長串同樣的字沒有好處。
export function reward({ src, acc, units, hint, kinds = Infinity, cap = 1.5 }) {
  const long = clamp(0, cap, Math.min(units, kinds * 12) / (src === 'en' ? 250 : 100));
  if (!(units > 0) || long < 0.3) return { coin: 0, bait: 0 };
  const base = acc >= 0.98 ? 20 : acc >= 0.95 ? 15 : acc >= 0.9 ? 9 : 4,
    drill = src === 'drill';
  const coin = Math.max(
    1,
    Math.round((base + (hint === 0 && acc >= 0.9 ? 6 : 0)) * long * (drill ? 0.3 : 1)),
  );
  return { coin, bait: !drill && long >= 0.5 ? Math.max(1, Math.min(5, Math.floor(long / 2))) : 0 }; // 鍵位練習一組只有幾十下，給魚餌會比打文章划算太多
}
export const practise = (s, r, now) => {
  const g = reward(r);
  return [earn(s, now, g.coin, g.bait), g];
};
// at 是這一輪結束的時間，也是這筆紀錄的編號：兩個分頁同時發現時間到，也只會付一次。
export function focusDone(s, min, full, now, at = now) {
  min = Math.floor(min);
  if (full && s.focus.some((f) => f.at === at)) return [s, { coin: 0, bait: 0 }];
  const ok = min >= 5 || full,
    coin = !ok ? 0 : full ? min : Math.floor(min / 2);
  const bait = full && min >= 5 ? Math.ceil(min / 10) : 0; // 不到五分鐘沒有魚餌，不然一直設一分鐘最划算
  return [
    earn(s, now, coin, bait, ok ? { focus: [...s.focus, { at, min }].slice(-400) } : {}),
    { coin, bait },
  ];
}
function settleIn({ own, room }, pals) {
  const need = pals.map((k) => STARTER[k]).filter((id) => id && !own.includes(id));
  return {
    own: [...own, ...need],
    room: { ...room, ...Object.fromEntries(need.map((id) => [id, spotOf(id)])) },
  };
}
export const buy = (s, type, id, now) => {
  const T = { item: ITEMS, wall: WALLS, pal: PALS }[type],
    k = { item: 'own', wall: 'walls', pal: 'pals' }[type],
    x = T && Object.hasOwn(T, id) ? T[id] : null;
  if (!x) return [s, '沒有這個東西'];
  if (s[k].includes(id)) return [s, '已經有了'];
  if (s.coin < x.c) return [s, `還差 ${x.c - s.coin} 條小魚乾`];
  const o = { coin: s.coin - x.c, [k]: [...s[k], id] };
  if (type === 'item')
    o.room = {
      ...s.room,
      [id]:
        x.s !== 'cat'
          ? spotOf(id)
          : x.at === 'wall'
            ? [25 + ((s.own.length * 13) % 55), 30]
            : [20 + ((s.own.length * 17) % 62), 0],
    };
  if (type === 'wall') o.wall = id;
  // 新朋友搬進來時，小窩裡已經有一件牠最需要的東西
  if (type === 'pal') Object.assign(o, settleIn({ own: s.own, room: s.room }, [id]));
  return [up(s, now, o), ''];
};
export const place = (s, id, x, y, now) =>
  s.own.includes(id)
    ? up(s, now, {
        room: {
          ...s.room,
          [id]: [clamp(5, 95, x), ITEMS[id].at === 'wall' ? clamp(14, 58, y) : 0],
        },
      })
    : s;
export const stash = (s, id, now) => {
  const r = { ...s.room };
  if (r[id]) delete r[id];
  else if (s.own.includes(id)) r[id] = ITEMS[id].at === 'wall' ? [50, 30] : [50, 0];
  return up(s, now, { room: r });
};
// 飽足感兩天慢慢降到 0，但不會生病也不會離開，只是比較愛睡
export const full = (s, now) => clamp(0, 100, Math.round(100 - ((now - s.fed) / (2 * DAY)) * 100));
export const pet = (s, now) => {
  const d = day(now),
    n = s.pet.d === d ? s.pet.n : 0;
  return n >= 5 ? [s, 0] : [up(s, now, { pet: { d, n: n + 1 }, love: s.love + 1 }), 1];
};
export function feed(s, i, now) {
  const f = s.tank[i];
  if (!f) return s;
  const h = Math.min(100, full(s, now) + 25 + FISH[f.f].p * 2);
  return up(s, now, {
    tank: s.tank.filter((_, j) => j !== i),
    fed: Math.round(now - ((100 - h) / 100) * 2 * DAY),
    love: s.love + 2 + Math.floor(FISH[f.f].p / 10),
  });
}
export const sell = (s, i, now) => {
  const f = s.tank[i];
  return f ? earn(s, now, price(s, FISH[f.f].p), 0, { tank: s.tank.filter((_, j) => j !== i) }) : s;
};
export const LOVE = [
  [0, '剛認識'],
  [15, '願意靠近'],
  [45, '好朋友'],
  [100, '家人'],
  [220, '會幫你壓論文'],
];
export const bond = (l) => {
  const i = LOVE.findLastIndex((x) => l >= x[0]);
  return { i, n: LOVE[i][1], next: LOVE[i + 1]?.[0] };
};
export function roll(rand, hour) {
  const nt = hour >= 18 || hour < 6,
    P = Object.entries(FISH).filter(([, f]) => !f.t || (f.t === 'night') === nt);
  let x = rand() * P.reduce((a, [, f]) => a + f.w, 0),
    k = P[0][0];
  for (const [id, f] of P) {
    x -= f.w;
    k = id;
    if (x <= 0) break;
  }
  const f = FISH[k],
    u = rand();
  return { f: k, kg: f.kg ? +(f.kg[0] + (f.kg[1] - f.kg[0]) * u * u).toFixed(2) : 0 };
}
export function land(s, c, now) {
  const o = s.dex[c.f],
    F = FISH[c.f],
    dex = { ...s.dex, [c.f]: { n: (o?.n || 0) + 1, max: Math.max(o?.max || 0, c.kg) } },
    base = { bait: Math.max(0, s.bait - 1), dex };
  if (F.kind)
    return [earn({ ...s, bait: base.bait }, now, F.p, 0, { dex }), { first: !o, coin: F.p }];
  if (s.tank.length >= 24)
    return [
      earn({ ...s, bait: base.bait }, now, F.p, 0, { dex }),
      { first: !o, coin: F.p, full: true },
    ];
  return [up(s, now, { ...base, tank: [...s.tank, { ...c, at: now }] }), { first: !o, coin: 0 }];
}
export const lose = (s, now) => up(s, now, { bait: Math.max(0, s.bait - 1) });
export const welcome = (s, runs, now) =>
  s.gift ? [s, 0] : ((g) => [earn(s, now, g, 2, { gift: true }), g])(40 + Math.min(200, runs * 10));
// 合併兩份進度。base 是兩邊上次一致時的內容（跟 git 的三方合併一樣）：
// 有 base，數量類就把兩邊各自的增減都算進去；沒有 base（舊版存檔），餘額與擺設跟較新的那份。
// 兩種情況下，蒐集到的東西都取聯集，不會弄丟。
export function merge(a, b, base) {
  if (!a) return b;
  if (!b) return a;
  const [n, o] = a.t >= b.t ? [a, b] : [b, a],
    z = base;
  const un = (k) => [...new Set([...n[k], ...o[k]])];
  const sum = (x, y, from) => Math.max(0, x + y - from);
  // 單一值：只有一邊改過就用改過的，兩邊都改就用較新的
  const pick = (f) => (z && JSON.stringify(f(n)) === JSON.stringify(f(z)) ? f(o) : f(n));

  const own = un('own'),
    walls = un('walls'),
    pals = un('pals');
  // 兩邊離線時買了同一樣東西會各付一次，退回一份的錢；新手禮領兩次也一樣扣回
  const twice = (k, T) =>
    a[k]
      .filter(
        (id) =>
          b[k].includes(id) && !z.own.includes(id) && !z.walls.includes(id) && !z.pals.includes(id),
      )
      .reduce((c, id) => c + T[id].c, 0);
  const gifts = z && !z.gift && a.gift && b.gift ? 1 : 0;
  const coin = z
    ? Math.max(
        0,
        sum(a.coin, b.coin, z.coin) +
          twice('own', ITEMS) +
          twice('walls', WALLS) +
          twice('pals', PALS) -
          gifts * 40,
      )
    : n.coin;
  const bait = z ? Math.min(99, Math.max(0, sum(a.bait, b.bait, z.bait) - gifts * 2)) : n.bait;

  const dex = {};
  for (const k of Object.keys({ ...o.dex, ...n.dex })) {
    const x = a.dex[k],
      y = b.dex[k];
    dex[k] = {
      n: z ? sum(x?.n || 0, y?.n || 0, z.dex[k]?.n || 0) : Math.max(x?.n || 0, y?.n || 0),
      max: Math.max(x?.max || 0, y?.max || 0),
    };
  }
  // 魚：兩邊都有就留；只有一邊有時，起點沒有代表新釣到，起點有代表另一邊賣掉或餵掉了
  const key = (f) => f.f + f.at + '/' + f.kg,
    has = (l, f) => l.some((x) => key(x) === key(f));
  const tank = !z
    ? n.tank
    : [
        ...n.tank.filter((f) => has(o.tank, f) || !has(z.tank, f)),
        ...o.tank.filter((f) => !has(n.tank, f) && !has(z.tank, f)),
      ].sort((x, y) => x.at - y.at);
  const room = {};
  for (const id of own) {
    const p = z ? pick((s) => s.room[id]) : n.room[id];
    if (p) room[id] = p;
  }
  const focus = [...new Map([...o.focus, ...n.focus].map((f) => [f.at, f])).values()]
    .sort((x, y) => x.at - y.at)
    .slice(-400);
  const pet =
    a.pet.d === b.pet.d
      ? { d: a.pet.d, n: Math.max(a.pet.n, b.pet.n) }
      : a.pet.d > b.pet.d
        ? a.pet
        : b.pet;
  return {
    ...n,
    coin,
    bait,
    name: pick((s) => s.name),
    coat: pick((s) => s.coat),
    wall: pick((s) => s.wall),
    love: z ? sum(a.love, b.love, z.love) : Math.max(a.love, b.love),
    earned: z ? sum(a.earned, b.earned, z.earned) : Math.max(a.earned, b.earned),
    fed: Math.max(a.fed, b.fed),
    pet,
    own,
    walls,
    pals,
    room,
    dex,
    tank,
    focus,
    gift: a.gift || b.gift,
    ...mergePets(a, b, z, pals, pick),
    path: mergePath(a.path, b.path),
    cards: mergeCards(a.cards, b.cards),
  };
}

// 修補存檔：缺欄位補預設、型別不對或不認識的東西丟掉；完全認不出來才回傳 null。
// 存檔與雲端資料都要經過這裡，畫面才能放心把數字放進 HTML。
const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}),
  arr = (x) => (Array.isArray(x) ? x : []);
const num = (x, d, lo = 0, hi = 1e9) => (Number.isFinite(x) ? clamp(lo, hi, x) : d);
export function mend(raw, now = Date.now()) {
  if (obj(raw).v !== 1 || !Number.isFinite(raw.coin)) return null;
  const d = fresh(now),
    ids = (x, T, first) => [...new Set([first, ...arr(x)])].filter((k) => k && Object.hasOwn(T, k));
  const own = ids(raw.own, ITEMS, 'window'),
    walls = ids(raw.walls, WALLS, 'warm'),
    room = {},
    dex = {};
  for (const id of own) {
    const p = raw.room ? raw.room[id] : d.room[id];
    if (Array.isArray(p)) room[id] = [num(p[0], 50, 5, 95), num(p[1], 0, 0, 58)];
  }
  for (const k of Object.keys(FISH)) {
    const x = obj(raw.dex)[k];
    if (Object.hasOwn(obj(raw.dex), k) && x) dex[k] = { n: num(x.n, 1), max: num(x.max, 0) };
  }
  return {
    v: 1,
    t: num(raw.t, now, 0, 1e14),
    coin: Math.max(0, Math.floor(raw.coin)),
    bait: Math.floor(num(raw.bait, d.bait, 0, 99)),
    name:
      typeof raw.name === 'string' && raw.name.trim()
        ? [...raw.name.trim()].slice(0, 8).join('')
        : d.name,
    coat: Object.hasOwn(COATS, raw.coat) ? raw.coat : d.coat,
    love: num(raw.love, 0),
    fed: num(raw.fed, now, 0, now),
    pet: { d: num(obj(raw.pet).d, 0), n: num(obj(raw.pet).n, 0, 0, 5) },
    ...settleIn({ own, room }, ids(raw.pals, PALS)), // 5.0 以前養的動物也要有自己的小窩
    walls,
    wall: walls.includes(raw.wall) ? raw.wall : 'warm',
    pals: ids(raw.pals, PALS),
    dex,
    tank: arr(raw.tank)
      .filter((f) => f && Object.hasOwn(FISH, f.f))
      .map((f, i) => ({ f: f.f, kg: num(f.kg, 0), at: num(f.at, i, 0, 1e14) })),
    focus: arr(raw.focus)
      .filter((f) => Number.isFinite(f?.at) && Number.isFinite(f.min))
      .map((f) => ({ at: f.at, min: num(f.min, 0, 0, 180) }))
      .slice(-400),
    gift: !!raw.gift,
    earned: num(raw.earned, 0),
    ...mendPets(raw, ids(raw.pals, PALS)),
    path: mendPath(raw.path),
    cards: mendCards(raw.cards),
  };
}
// 練習成績也一樣，一筆壞掉只丟那一筆
export function mendRuns(raw) {
  if (!Array.isArray(raw)) return null;
  return raw
    .filter(
      (r) =>
        r &&
        Number.isFinite(r.at) &&
        (r.l === 'zh' || r.l === 'en') &&
        Number.isFinite(r.s) &&
        Number.isFinite(r.a),
    )
    .map((r) => {
      const k = {};
      for (const [c, v] of Object.entries(obj(r.k)))
        if (/^[A-Z][A-Za-z0-9]*\+?$/.test(c) && arr(v).length === 3 && v.every(Number.isFinite))
          k[c] = [...v];
      const x = {
        at: r.at,
        l: r.l,
        m: String(r.m),
        kd: ['zh', 'en', 'ime'].includes(r.kd) ? r.kd : r.l,
        s: num(r.s, 0),
        a: num(r.a, 0, 0, 1),
        ms: num(r.ms, 0),
        h: num(r.h, 2, 0, 2),
        k,
      };
      if ([0, 1, 2].includes(r.pk)) x.pk = r.pk;
      // 限時測驗：幾分鐘、打了幾個字、打對幾個字
      if (r.m === 'timed')
        Object.assign(x, { tm: num(r.tm, 0, 0, 10), n: num(r.n, 0), ok: num(r.ok, 0) });
      return x;
    })
    .sort((a, b) => a.at - b.at)
    .slice(-400);
}
