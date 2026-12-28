import { MEALS } from './yards.js';
// 養成規則：成長、隨機點心、超能力、每日任務。跟 game.js 一樣是純函式。
export const ANIMALS = {
  cat: { n: '貓', c: 0, pre: '喵' },
  chick: { n: '小雞', c: 180, pre: '啾' },
  frog: { n: '青蛙', c: 260, pre: '蛙' },
  pig: { n: '小豬', c: 350, pre: '豬' },
  rabbit: { n: '兔子', c: 450, pre: '兔' },
  bird: { n: '玄鳳鸚鵡', c: 520, pre: '鳥' },
  shiba: { n: '柴犬', c: 600, pre: '柴' },
  capy: { n: '水豚', c: 900, pre: '豚' },
};
export const STAGES = ['寶寶', '少年', '大人', '超能力'];
export const NEED = [0, 40, 140];
// 六種能量。from 是最容易掉的活動；perk 是帶牠出門時的效果，刻意都很小，不影響公平
export const POWERS = {
  bolt: {
    n: '雷',
    c: '#e9b61c',
    snack: '靜電糖',
    from: 'type',
    perk: '打字獎勵多兩成',
    d: '尾巴會放電，但保證不影響鍵盤',
  },
  star: {
    n: '星',
    c: '#ef6f98',
    snack: '星星餅乾',
    from: 'type',
    perk: '更容易拿到點心',
    d: '走過的地方會掉一點亮粉',
  },
  moon: {
    n: '夢',
    c: '#8579d1',
    snack: '月亮牛奶',
    from: 'focus',
    perk: '專心獎勵多兩成',
    d: '可以把你的睏意借走',
  },
  time: {
    n: '時',
    c: '#b9803a',
    snack: '沙漏布丁',
    from: 'focus',
    perk: '每日任務獎勵多一半',
    d: '牠說剛剛那五分鐘可以重來',
  },
  tide: {
    n: '潮',
    c: '#2f9cc0',
    snack: '浪花果凍',
    from: 'fish',
    perk: '釣魚的橘色區塊變寬',
    d: '洗澡從此變得很有氣勢',
  },
  leaf: {
    n: '森',
    c: '#4f9b58',
    snack: '嫩芽沙拉',
    from: 'fish',
    perk: '賣魚多三成',
    d: '頭上那片葉子是真的',
  },
};
const KEYS = Object.keys(POWERS);
const day = (t) => {
  const d = new Date(t);
  return d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate();
};
export const blank = () => ({ xp: 0, en: {}, form: '', forms: [], name: '', ate: 0, hug: 0 });
// 新來的（包括從 2.0 升上來的）先有三份點心，可以馬上試餵
const WELCOME = { bolt: 1, star: 1, moon: 1 };
export const freshPets = () => ({
  zoo: { cat: blank() },
  buddy: 'cat',
  bag: { ...WELCOME },
  dry: 0,
  quest: { d: 0, p: {}, done: [] },
  stamps: 0,
});
export const home = (s) => ['cat', ...s.pals];
export const one = (s, k) => s.zoo[k] || blank();
export const nameOf = (s, k) => (k === 'cat' ? s.name : one(s, k).name || ANIMALS[k].n);
export const stage = (z) => (z.forms.length ? 3 : z.xp >= NEED[2] ? 2 : z.xp >= NEED[1] ? 1 : 0);
export const title = (k, el) => POWERS[el].n + ANIMALS[k].pre;
export const total = (en) => Object.values(en).reduce((a, b) => a + b, 0);
export const top = (en) => KEYS.reduce((a, k) => ((en[k] || 0) > (en[a] || 0) ? k : a), KEYS[0]);
export const buddyForm = (s) => one(s, s.buddy).form;
export const formsFound = (s) => home(s).reduce((a, k) => a + one(s, k).forms.length, 0);
export const FORMS_ALL = Object.keys(ANIMALS).length * KEYS.length;

const up = (s, now, o) => ({ ...s, ...o, t: Math.max(now, s.t + 1) });

// 總共吃滿幾份點心就會第一次變身。以前還要求同一種滿 4 份，平均餵的人會一直卡在「再吃 1 份」
const FIRST = 10;
// 早就吃夠了卻還沒變身的（舊規則卡住的、兩台裝置合併出來的），補上
export function ripe(s, now) {
  for (const k of home(s)) {
    const [zoo, ev] = gain(s, k, 0);
    if (ev.some((e) => e.form)) return [up(s, now, { zoo }), ev];
  }
  return null;
}
// 給畫面用的下一步提示：還差什麼才會長大或變身
export function hint(z) {
  const st = stage(z);
  if (st < 2)
    return {
      pct: ((z.xp - NEED[st]) / (NEED[st + 1] - NEED[st])) * 100,
      text: `再 ${NEED[st + 1] - z.xp} 點長成${STAGES[st + 1]}`,
    };
  const t = top(z.en),
    n = z.en[t] || 0;
  if (st === 2) {
    const need = Math.max(FIRST - total(z.en), 1);
    return {
      pct: Math.min(96, (total(z.en) / FIRST) * 100),
      text: n
        ? `再吃 ${need} 份點心就會變身，現在最像${POWERS[t].n}系`
        : '吃點心累積能量，就會長出超能力',
    };
  }
  const next = KEYS.filter((k) => !z.forms.includes(k)).sort(
    (a, b) => (z.en[b] || 0) - (z.en[a] || 0),
  )[0];
  return next
    ? {
        pct: ((z.en[next] || 0) / 8) * 100,
        text: `${POWERS[next].snack}吃滿 8 份，會多一種${POWERS[next].n}系變身（現在 ${z.en[next] || 0} 份）`,
      }
    : { pct: 100, text: '六種超能力都收集到了' };
}

// 讓一隻動物得到經驗或能量，回傳發生了什麼事（長大、變身）
export function gain(s, k, xp, el) {
  const z = one(s, k),
    was = stage(z),
    n = { ...z, xp: z.xp + xp, en: el ? { ...z.en, [el]: (z.en[el] || 0) + 1 } : z.en },
    ev = [];
  if (stage(n) > was) ev.push({ k, grow: stage(n) });
  if (stage(n) >= 2) {
    // 一樣多的時候，算剛剛吃的那一種
    const m = top(n.en),
      t = el && n.en[el] === n.en[m] ? el : m;
    const add = n.forms.length
      ? KEYS.filter((e) => (n.en[e] || 0) >= 8 && !n.forms.includes(e))
      : total(n.en) >= FIRST
        ? [t]
        : [];
    for (const e of add) {
      n.forms = [...n.forms, e];
      n.form = e;
      ev.push({ k, form: e, first: n.forms.length === 1 });
    }
  }
  return [{ ...s.zoo, [k]: n }, ev];
}

// 隨機點心：該活動的兩種各 35%，其他四種各 7.5%
export function pickSnack(src, rand) {
  const w = KEYS.map((k) => (POWERS[k].from === src ? 35 : 7.5));
  let x = rand() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < KEYS.length; i++) if ((x -= w[i]) <= 0) return KEYS[i];
  return KEYS[KEYS.length - 1];
}
export const RATE = { type: 0.6, focus: 0.5, fish: 0.3 };
function drops(s, src, sure, rand, half) {
  const p = (half ? RATE[src] / 2 : RATE[src]) + (buddyForm(s) === 'star' ? 0.15 : 0);
  // 連續三次沒掉，第四次一定有
  let n = sure || (rand() < p || s.dry >= 3 ? 1 : 0);
  const got = [];
  while (n-- > 0) got.push(pickSnack(src, rand));
  const bag = { ...s.bag };
  for (const g of got) bag[g] = Math.min(999, (bag[g] || 0) + 1);
  return [{ ...s, bag, dry: got.length ? 0 : s.dry + 1 }, got];
}

// ---- 每日任務：每天三件小事，沒做完不扣任何東西，也沒有「中斷」 ----
const Q = {
  type: { n: '打完 2 篇或過 2 關', need: 2, tab: 'type' },
  acc: { n: '一篇或一關準確率 95%', need: 1, tab: 'type' },
  focus: { n: '專心 25 分鐘', need: 25, tab: 'focus' },
  fish: { n: '釣到 2 樣東西', need: 2, tab: 'fish' },
  feed: { n: '餵動物 2 次', need: 2, tab: 'home' },
  pet: { n: '摸摸動物 3 次', need: 3, tab: 'home' },
};
export function quests(s, now) {
  const d = day(now),
    q = s.quest.d === d ? s.quest : { d, p: {}, done: [] };
  const ids = [d % 2 ? 'type' : 'acc', 'focus', ['fish', 'feed', 'pet'][d % 3]];
  return ids.map((id) => ({
    id,
    ...Q[id],
    have: Math.min(Q[id].need, q.p[id] || 0),
    done: q.done.includes(id),
  }));
}
export function track(s, add, now, rand = Math.random) {
  const d = day(now),
    q = s.quest.d === d ? s.quest : { d, p: {}, done: [] },
    p = { ...q.p };
  for (const k in add) p[k] = Math.min(999, (p[k] || 0) + add[k]);
  let n = up(s, now, { quest: { d, p, done: [...q.done] } });
  const ev = [],
    each = buddyForm(s) === 'time' ? 23 : 15;
  for (const x of quests(n, now))
    if (!x.done && x.have >= x.need) {
      n = {
        ...n,
        coin: n.coin + each,
        earned: n.earned + each,
        quest: { ...n.quest, done: [...n.quest.done, x.id] },
      };
      ev.push({ quest: x.n, coin: each });
    }
  if (ev.length && !n.quest.done.includes('all') && quests(n, now).every((x) => x.done)) {
    const stamps = n.stamps + 1,
      num = stamps % 5 ? 1 : 4,
      bag = { ...n.bag },
      got = [];
    for (let i = 0; i < num; i++) {
      const g = KEYS[Math.min(5, Math.floor(rand() * 6))];
      got.push(g);
      bag[g] = (bag[g] || 0) + 1;
    }
    n = { ...n, stamps, bag, quest: { ...n.quest, done: [...n.quest.done, 'all'] } };
    ev.push({ all: true, stamps, got });
  }
  return [n, ev];
}

// 打完一篇、專心一輪、釣到東西之後呼叫。i 是 game.js 已經算好的結果，這裡只處理養成的部分
export function after(s, src, i, now, rand = Math.random) {
  // i.road：路線過關。'new' 是第一次過這關，一定有點心；'again' 是重打，機率和經驗減半，免得一直刷第一關
  const real = src === 'type' ? i.bait > 0 || !!i.road : src === 'focus' ? i.coin > 0 : true;
  if (!real) return [s, { bonus: 0, got: [], ev: [] }];
  const f = buddyForm(s),
    bonus =
      (src === 'type' && f === 'bolt') || (src === 'focus' && f === 'moon')
        ? Math.round(i.coin * 0.2)
        : 0;
  // i.times：限時測驗一次等於打了幾篇，經驗和任務照比例算
  const times = src === 'type' ? i.times || 1 : 1,
    again = i.road === 'again',
    xp =
      src === 'type'
        ? again
          ? 2
          : 4 * Math.min(5, times)
        : src === 'focus'
          ? Math.max(1, Math.floor(i.min / 5))
          : 1;
  const sure =
    i.road === 'new' || times >= 4
      ? 1
      : src === 'focus' && i.full
        ? i.min >= 45
          ? 2
          : i.min >= 15
            ? 1
            : 0
        : 0;
  let [zoo, ev] = gain(s, s.buddy, xp),
    n = up(s, now, { zoo, coin: s.coin + bonus, earned: s.earned + bonus }),
    got,
    q;
  [n, got] = drops(n, src, sure, rand, again);
  const add =
    src === 'type'
      ? { type: times, ...(i.acc >= 0.95 ? { acc: 1 } : {}) }
      : src === 'focus'
        ? { focus: Math.floor(i.min) }
        : { fish: 1 };
  [n, q] = track(n, add, now, rand);
  return [n, { bonus, got, ev: [...ev, ...q] }];
}
// 記下時間，心情用得到
const stamp = (zoo, k, f, now) => ({ ...zoo, [k]: { ...zoo[k], [f]: now } });
export function feedSnack(s, k, el, now) {
  if (!Object.hasOwn(POWERS, el) || !(s.bag[el] > 0) || !home(s).includes(k)) return [s, []];
  const [zoo, ev] = gain(s, k, 8, el),
    [n, q] = track(
      up(s, now, { zoo: stamp(zoo, k, 'ate', now), bag: { ...s.bag, [el]: s.bag[el] - 1 } }),
      { feed: 1 },
      now,
    );
  return [n, [...ev, ...q]];
}
// 買牠愛吃的東西當場餵：便宜的填肚子，貴的長比較多
export function meal(s, k, i, now) {
  const m = MEALS[k]?.[i];
  if (!m || !home(s).includes(k) || s.coin < m[1]) return [s, []];
  const two = 2 * 864e5,
    [zoo, ev] = gain(s, k, i ? 7 : 3),
    [n, q] = track(
      up(s, now, {
        coin: s.coin - m[1],
        fed: Math.min(now, Math.max(s.fed, now - two) + two * (i ? 0.45 : 0.25)),
        zoo: stamp(zoo, k, 'ate', now),
      }),
      { feed: 1 },
      now,
    );
  return [n, [...ev, ...q]];
}
// price 是那條魚的價值；飽足度由 game.js 的 feed 先處理
export function ateFish(s, k, price, now) {
  const [zoo, ev] = gain(s, k, 3 + Math.floor(price / 8)),
    [n, q] = track(up(s, now, { zoo: stamp(zoo, k, 'ate', now) }), { feed: 1 }, now);
  return [n, [...ev, ...q]];
}
export function stroked(s, k, counted, now) {
  const [zoo, ev] = counted ? gain(s, k, 1) : [{ ...s.zoo, [k]: one(s, k) }, []],
    [n, q] = track(up(s, now, { zoo: stamp(zoo, k, 'hug', now) }), { pet: 1 }, now);
  return [n, [...ev, ...q]];
}
export const setBuddy = (s, k, now) => (home(s).includes(k) ? up(s, now, { buddy: k }) : s);
export const setForm = (s, k, f, now) =>
  f === '' || one(s, k).forms.includes(f)
    ? up(s, now, { zoo: { ...s.zoo, [k]: { ...one(s, k), form: f } } })
    : s;
export const rename = (s, k, v, now) => {
  const n = [...String(v).trim()].slice(0, 8).join('');
  return !n || !home(s).includes(k)
    ? s
    : k === 'cat'
      ? up(s, now, { name: n })
      : up(s, now, { zoo: { ...s.zoo, [k]: { ...one(s, k), name: n } } });
};
export const price = (s, p) => (buddyForm(s) === 'leaf' ? Math.round(p * 1.3) : p);

export const BADGES = [
  ['第一次變身', (s) => formsFound(s) > 0],
  ['收集三種變身', (s) => formsFound(s) >= 3],
  ['收集十二種變身', (s) => formsFound(s) >= 12],
  ['家裡有四隻動物', (s) => home(s).length >= 4],
  ['八種動物都到齊', (s) => home(s).length >= 8],
  ['全員長大', (s) => home(s).length >= 3 && home(s).every((k) => stage(one(s, k)) >= 2)],
  ['釣魚圖鑑過半', (s) => Object.keys(s.dex).length >= 8],
  ['釣魚圖鑑全滿', (s) => Object.keys(s.dex).length >= 16],
  ['專心滿十小時', (s) => s.focus.reduce((a, f) => a + f.min, 0) >= 600],
  ['練習路線全部過關', (s) => ['zh', 'en'].some((l) => s.path[l].filter(Boolean).length >= 10)],
  ['收到十二張明信片', (s) => Object.keys(s.cards).length >= 12],
  ['十個任務印章', (s) => s.stamps >= 10],
  ['賺過一千條小魚乾', (s) => s.earned >= 1000],
  ['收集二十件家具', (s) => s.own.length >= 20],
];

// ---- 存檔 ----
const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}),
  num = (x, d, hi = 1e6) => (Number.isFinite(x) ? Math.max(0, Math.min(hi, Math.floor(x))) : d);
const counts = (x) =>
  Object.fromEntries(
    KEYS.filter((k) => Object.hasOwn(obj(x), k) && num(x[k], 0) > 0).map((k) => [k, num(x[k], 0)]),
  );
export function mendPets(raw, pals) {
  const Z = obj(raw.zoo),
    zoo = {};
  for (const k of ['cat', ...pals]) {
    const z = Object.hasOwn(Z, k)
      ? obj(Z[k])
      : k === 'cat' && !raw.zoo
        ? { xp: Math.min(139, num(raw.love, 0)) }
        : {}; // 2.0 的好感換算成經驗，不會從頭來
    const forms = KEYS.filter((e) => Array.isArray(z.forms) && z.forms.includes(e));
    zoo[k] = {
      xp: num(z.xp, 0),
      en: counts(z.en),
      forms,
      form: forms.includes(z.form) ? z.form : '',
      name: typeof z.name === 'string' ? [...z.name.trim()].slice(0, 8).join('') : '',
      ate: num(z.ate, 0, 1e14), // 上次吃東西、被摸的時間，只用來算心情
      hug: num(z.hug, 0, 1e14),
    };
  }
  const q = obj(raw.quest),
    p = {};
  for (const k in Q) if (num(obj(q.p)[k], 0)) p[k] = num(q.p[k], 0);
  return {
    zoo,
    buddy: Object.hasOwn(zoo, raw.buddy) ? raw.buddy : 'cat',
    bag: raw.zoo ? counts(raw.bag) : { ...WELCOME },
    dry: num(raw.dry, 0, 3),
    quest: {
      d: num(q.d, 0, 1e9),
      p,
      done: (Array.isArray(q.done) ? q.done : []).filter((x) => x === 'all' || Object.hasOwn(Q, x)),
    },
    stamps: num(raw.stamps, 0),
  };
}
// a、b 是兩台裝置，z 是上次一致的內容；pick 沿用 game.js 的「誰改過就用誰」
export function mergePets(a, b, z, pals, pick) {
  const add = (x = 0, y = 0, o = 0) => (z ? Math.max(0, x + y - o) : Math.max(x, y)),
    map = (x, y, o = {}) =>
      Object.fromEntries(KEYS.map((k) => [k, add(x[k], y[k], o[k])]).filter((e) => e[1] > 0));
  const zoo = {};
  for (const k of ['cat', ...pals]) {
    const x = one(a, k),
      y = one(b, k),
      o = z ? one(z, k) : blank(),
      forms = KEYS.filter((e) => x.forms.includes(e) || y.forms.includes(e));
    zoo[k] = {
      xp: add(x.xp, y.xp, o.xp),
      en: map(x.en, y.en, o.en),
      forms,
      form: pick((s) => one(s, k).form),
      name: pick((s) => one(s, k).name),
      ate: Math.max(x.ate || 0, y.ate || 0),
      hug: Math.max(x.hug || 0, y.hug || 0),
    };
  }
  const [q, r] = a.quest.d >= b.quest.d ? [a.quest, b.quest] : [b.quest, a.quest];
  const quest =
    q.d !== r.d
      ? q
      : {
          d: q.d,
          p: Object.fromEntries(
            Object.keys({ ...q.p, ...r.p })
              .sort()
              .map((k) => [k, Math.max(q.p[k] || 0, r.p[k] || 0)]),
          ),
          done: [...new Set([...q.done, ...r.done])].sort(),
        };
  return {
    zoo,
    buddy: pick((s) => s.buddy),
    bag: map(a.bag, b.bag, z?.bag),
    dry: Math.min(a.dry, b.dry),
    quest,
    stamps: add(a.stamps, b.stamps, z?.stamps),
  };
}
