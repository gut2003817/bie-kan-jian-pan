// 情緒：從今天的紀錄算出來，不存檔。純函式，畫面只負責把結果演出來。
// 心情不好也不會扣任何東西，摸一下、餵一口或等一會兒就好。
import Ty from './typing-engine.js';
import { FISH, full } from './game.js';
import { one, hint, stage, quests, nameOf } from './pets.js';
import { PLACES } from './cards.js';
import { VOICE } from './voices.js';
export const MOODS = {
  happy: '開心',
  excited: '期待',
  proud: '得意',
  curious: '好奇',
  bored: '無聊',
  angry: '生氣',
  sleepy: '想睡',
  calm: '平靜',
};
// 個性：同一件事，每種動物的反應大小不同。temper 是連續被摸幾下會生氣
const N = {
  cat: { curious: 1.7, happy: 0.9, bored: 1.1, temper: 6, chat: 1 },
  rabbit: { angry: 2, bored: 1.25, calm: 0.5, temper: 3, chat: 1 },
  shiba: { happy: 1.4, excited: 1.5, bored: 0.7, angry: 0.3, temper: 99, chat: 1.2 },
  capy: { calm: 2.2, excited: 0.6, bored: 0.4, angry: 0, temper: 99, chat: 0.6 },
  chick: { excited: 1.2, happy: 1.25, bored: 1.3, angry: 0.2, temper: 99, chat: 1.1 },
  frog: { calm: 1.7, curious: 0.8, excited: 0.6, angry: 0.6, temper: 8, chat: 0.6 },
  pig: { happy: 1.2, excited: 1.35, sleepy: 1.35, angry: 0.7, temper: 12, chat: 0.9 },
  bird: { proud: 1.8, happy: 1.1, bored: 1.35, temper: 7, chat: 1.8 },
};
export const temper = (k) => N[k].temper;
export const chat = (k) => N[k].chat;
// 被拎起來的反應：love 冒愛心、struggle 掙扎、limp 整隻放軟、curious 東張西望、flap 拍翅膀
const HELD = {
  cat: { happy: 'love', excited: 'love', sleepy: 'limp', calm: 'limp', _: 'curious' },
  rabbit: { happy: 'curious', sleepy: 'limp', _: 'struggle' },
  shiba: { sleepy: 'limp', _: 'love' },
  capy: { happy: 'love', angry: 'limp', _: 'limp' },
  chick: { sleepy: 'limp', _: 'love' },
  frog: { happy: 'love', _: 'limp' },
  pig: { happy: 'love', excited: 'love', _: 'limp' },
  bird: { sleepy: 'limp', happy: 'love', _: 'flap' },
};
export const held = (k, m) => HELD[k][m] || (m === 'angry' ? 'struggle' : HELD[k]._);
// 被拎多久會開始不耐煩（毫秒）
export const patience = (k) =>
  ({ cat: 7000, rabbit: 4000, bird: 9000, pig: 15000, chick: 20000 })[k] || Infinity;
const day = (t) => new Date(t).toDateString();
const H = 36e5;

// 把今天發生的事整理成一份簡單的紀錄
export function facts(s, runs, now) {
  const d = day(now),
    R = runs.filter((r) => day(r.at) === d && r.at <= now + 6e4),
    F = s.focus.filter((f) => day(f.at) === d),
    q = quests(s, now),
    today = q.length && s.quest.d === dnum(now) ? s.quest.p : {},
    worst = R.length ? Ty.weak(R).find((w) => w.w > 0.08) : null,
    cards = Object.entries(s.cards)
      .filter(([, c]) => day(c.at) === d)
      .sort((a, b) => b[1].at - a[1].at),
    last = Math.max(0, ...R.map((r) => r.at), ...F.map((f) => f.at));
  return {
    n: R.length,
    acc: R.length ? Math.round(R.at(-1).a * 100) : 0,
    accAt: R.at(-1)?.at || 0,
    key: worst
      ? Ty.KZ[worst.k] && R.at(-1).l === 'zh'
        ? Ty.KZ[worst.k]
        : worst.k.replace(/^Key|^Digit|\+$/g, '')
      : '',
    min: F.reduce((a, f) => a + f.min, 0),
    fishing: today.fish || 0,
    fed: today.feed || 0,
    pet: today.pet || 0,
    fish: s.tank.length ? FISH[s.tank.at(-1).f].n : '',
    snack: Object.values(s.bag).reduce((a, b) => a + b, 0),
    full: full(s, now),
    done: q.every((x) => x.done),
    left: q.filter((x) => !x.done).length,
    place: cards[0] ? PLACES[cards[0][0].split('-')[0]][0] : '',
    cardBy: cards[0]?.[1].k || '',
    idle: last ? (now - last) / H : 99,
    hour: new Date(now).getHours(),
  };
}
const dnum = (t) => {
  const d = new Date(t);
  return d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate();
};
const late = (h) => h >= 23 || h < 5;
const nearly = (s, k) => {
  const z = one(s, k);
  return stage(z) < 2 && hint(z).pct >= 75;
};

// feel 是剛剛發生的事（被摸煩了、床被搬走），有時效，會蓋過其他感覺
export function mood(k, s, f, now, feel) {
  if (feel && feel.until > now) return { m: feel.m, why: feel.why };
  const z = one(s, k),
    since = (t) => (t ? (now - t) / H : 99),
    P = [
      ['calm', 1, '沒什麼事，這樣很好'],
      ['curious', 1.1, f.fish ? `在想魚缸裡的${f.fish}` : '想到處看看'],
    ],
    add = (m, v, why) => P.push([m, v, why]);
  if (since(z.ate) < 2) add('happy', 2.6 - since(z.ate) * 0.6, '剛吃飽');
  if (since(z.hug) < 1) add('happy', 2.3 - since(z.hug), '剛剛被你摸');
  if (f.done) add('happy', 2.2, '今天的任務都做完了');
  if (nearly(s, k)) add('excited', 2.1, '快要長大了');
  if (f.snack) add('excited', 1.35 + Math.min(0.5, f.snack / 20), '袋子裡有點心');
  if (f.left === 1) add('excited', 1.7, '今天的任務剩最後一個');
  if (f.acc >= 96 && since(f.accAt) < 3) add('proud', 1.9, `你剛剛準確率 ${f.acc}%`);
  if (f.cardBy === k) add('proud', 2, `今天去了${f.place}`);
  if (f.min >= 25) add('proud', 1.5, `今天陪你專心了 ${f.min} 分鐘`);
  if (f.full < 30) add('angry', 1.3 + (30 - f.full) / 30, '肚子餓了');
  if (!f.n && !f.min && f.hour >= 10) add('bored', 1.5, '今天還沒有一起練習');
  else if (f.idle > 3) add('bored', Math.min(2, 1.1 + f.idle / 10), '有一陣子沒動靜了');
  if (late(f.hour)) add('sleepy', 2.7, '很晚了');
  else if (f.hour >= 13 && f.hour < 14) add('sleepy', 1.4, '午睡時間');
  let best = null;
  for (const [m, v, why] of P) {
    const p = v * (N[k][m] ?? 1);
    if (!best || p > best.p) best = { m, why, p };
  }
  return { m: best.m, why: best.why };
}

// 想說什麼：先列出今天真的發生過的事，再依心情挑。沒發生的事不會講
export function topics(k, s, f, now, m, feel) {
  const z = one(s, k),
    o = [];
  const add = (t, w) => o.push([t, w]);
  if (feel && feel.until > now) {
    if (feel.say) return [[feel.say, 1]];
  }
  if (!f.n) add('none', 2);
  else {
    add('type', 2.5);
    if (f.acc >= 95) add('good', 2.5);
    if (f.acc < 90) add('low', 2);
    if (f.key) add('key', 1.5);
  }
  if (f.min) add('focus', 2.5);
  if (f.cardBy === k) add('card', 2);
  if (f.fishing) add('fish', 1.5);
  if (z.ate && now - z.ate < 3 * H) add('fed', 1.5);
  if (f.full < 35) add('hungry', 3);
  if (f.snack) add('snack', m === 'excited' ? 2.5 : 1);
  if (stage(z) < 2) add('grow', m === 'excited' ? 2.5 : 0.8);
  if (late(f.hour)) add('late', 3);
  if (f.done) add('done', 2.5);
  if (m === 'bored') add('bored', 3);
  add('idle', 1);
  return o;
}
const recent = [];
export function fill(t, k, s, f) {
  const z = one(s, k),
    left = stage(z) < 2 ? [40, 140][stage(z)] - z.xp : 0;
  return t.replace(/\{(\w+)\}/g, (_, x) =>
    x === 'me' ? nameOf(s, k) : x === 'left' ? left : f[x],
  );
}
// 挑一句，盡量不重複最近說過的
export function line(k, s, f, now, { m = '', feel, topic, rand = Math.random } = {}) {
  const T = topic ? [[topic, 1]] : topics(k, s, f, now, m, feel),
    all = T.flatMap(([t, w]) => VOICE[k][t].map((x) => [x, w / VOICE[k][t].length])),
    fresh = all.filter(([x]) => !recent.includes(x)),
    L = fresh.length ? fresh : all;
  let r = rand() * L.reduce((a, x) => a + x[1], 0),
    pick = L[L.length - 1][0];
  for (const [x, w] of L)
    if ((r -= w) <= 0) {
      pick = x;
      break;
    }
  recent.push(pick);
  if (recent.length > 14) recent.shift();
  return fill(pick, k, s, f);
}
