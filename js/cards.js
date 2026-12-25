// 明信片：完整專心 25 分鐘，陪你的那隻動物就去一個地方走走，帶一張回來。
import { animal } from './animals.js';
import { ANIMALS, POWERS } from './pets.js';
// 每個地方三句話，依序是白天、傍晚、晚上寫的
export const PLACES = {
  jiufen: [
    '九份',
    ['樓梯好多。我決定住在第三階。', '芋圓很燙，我吹了十分鐘。', '燈籠都亮了，我也想亮。'],
  ],
  alishan: [
    '阿里山',
    [
      '雲在我下面，腳有一點軟，但風景有認真看。',
      '火車開很慢，剛好適合我。',
      '好冷，我把自己捲成一顆球。',
    ],
  ],
  sunmoon: [
    '日月潭',
    [
      '買了一顆茶葉蛋，回程只剩殼。',
      '船長說靠岸了，我假裝沒聽見。',
      '水面很平，我沒有伸手去戳。只戳一下。',
    ],
  ],
  kenting: [
    '墾丁',
    ['沙子跑進耳朵，到現在還在。', '海是橘色的，跟你的游標一樣。', '燈塔跟我揮了一下手。應該是。'],
  ],
  tamsui: [
    '淡水',
    ['鐵蛋比我想的還要鐵。', '夕陽掉進河裡，沒有人去撿。', '風很大，我的鬍鬚全部往同一邊。'],
  ],
  qixing: [
    '七星潭',
    [
      '這裡沒有潭，只有很大的海。我研究了很久。',
      '撿了一顆石頭，後來又放回去了。',
      '浪的聲音很像你在打字。',
    ],
  ],
  tainan: [
    '臺南',
    [
      '早餐吃了三家。你先不要問午餐。',
      '巷子轉了四次，又回到同一隻狗面前。',
      '屋簷下很涼，借我躺一下。',
    ],
  ],
  penghu: [
    '澎湖',
    [
      '石頭排成愛心，海每天幫它們洗兩次。',
      '仙人掌冰是粉紅色的，我的嘴也是。',
      '退潮了，愛心整個露出來。',
    ],
  ],
  pingxi: [
    '平溪',
    ['天燈白天也很努力在飛。', '鐵軌旁邊有一隻貓，牠說牠先來的。', '我寫了你的名字，它飛得很高。'],
  ],
  hehuan: [
    '合歡山',
    ['草很軟，我滾了三圈。', '影子變得好長，我看起來很高大。', '星星太多，數到一半睡著了。'],
  ],
  market: [
    '夜市',
    [
      '我來太早了，攤子還沒開。先占位子。',
      '第一攤就吃飽了，後面都是用看的。',
      '套圈圈沒中，但老闆說我很可愛。',
    ],
  ],
  yilan: [
    '宜蘭',
    ['龜山島一動也不動，我陪牠一起不動。', '水田裡有另一個太陽。', '青蛙在開會，我坐在最後一排。'],
  ],
};
const IDS = Object.keys(PLACES);
export const noteOf = (id) => PLACES[id.split('-')[0]][1]['den'.indexOf(id.split('-')[1])];
export const TIMES = { d: '白天', e: '傍晚', n: '晚上' };
export const slot = (now) => {
  const h = new Date(now).getHours();
  return h >= 5 && h < 16 ? 'd' : h >= 16 && h < 19 ? 'e' : 'n';
};
export const TOTAL = IDS.length * 3;
export const count = (s) => Object.keys(s.cards).length;
// 先去沒去過的地方，再補同一個地方的其他時段；全部收齊就不再寄
export function travel(s, min, full, now, rand = Math.random) {
  if (!full || min < 25) return [s, null];
  const t = slot(now),
    free = IDS.filter((p) => !s.cards[p + '-' + t]),
    fresh = free.filter((p) => !['d', 'e', 'n'].some((x) => s.cards[p + '-' + x])),
    P = fresh.length ? fresh : free;
  if (!P.length) return [s, null];
  const id = P[Math.min(P.length - 1, Math.floor(rand() * P.length))] + '-' + t,
    k = s.buddy,
    z = s.zoo[k] || { xp: 0, forms: [], form: '' };
  return [
    {
      ...s,
      t: Math.max(now, s.t + 1),
      cards: {
        ...s.cards,
        [id]: {
          at: now,
          k,
          st: z.forms.length ? 3 : z.xp >= 140 ? 2 : z.xp >= 40 ? 1 : 0,
          f: z.form,
        },
      },
    },
    id,
  ];
}
export function mendCards(x) {
  const o = {};
  if (x && typeof x === 'object')
    for (const p of IDS)
      for (const t in TIMES) {
        const id = p + '-' + t,
          c = Object.hasOwn(x, id) ? x[id] : null;
        if (c && Number.isFinite(c.at) && Object.hasOwn(ANIMALS, c.k))
          o[id] = {
            at: c.at,
            k: c.k,
            st: [0, 1, 2, 3].includes(c.st) ? c.st : 0,
            f: Object.hasOwn(POWERS, c.f) ? c.f : '',
          };
      }
  return o;
}
// 兩邊都有同一張時留先收到的
export function mergeCards(a, b) {
  const o = {};
  for (const id of Object.keys({ ...a, ...b }).sort()) {
    const x = a[id],
      y = b[id];
    o[id] = !x
      ? y
      : !y
        ? x
        : x.at < y.at || (x.at === y.at && x.k + x.f + x.st <= y.k + y.f + y.st)
          ? x
          : y;
  }
  return o;
}

const PAL = {
  d: {
    s: ['#a9cfd6', '#c3dedf', '#e6eee6'],
    far: '#9dbdb5',
    mid: '#6f9d8c',
    near: '#4f7f69',
    sea: '#6fb0bb',
    sun: '#ffe08a',
    lit: '#fbf8f0',
  },
  e: {
    s: ['#d9775a', '#e99f74', '#f5cfa0'],
    far: '#b9847a',
    mid: '#8d6468',
    near: '#5f4a55',
    sea: '#b0706e',
    sun: '#fff0c4',
    lit: '#ffe3a6',
  },
  n: {
    s: ['#18212d', '#222f3f', '#33455a'],
    far: '#3c5064',
    mid: '#2b3d4c',
    near: '#1f2d38',
    sea: '#274459',
    sun: '#f3ead0',
    lit: '#ffd987',
  },
};
const P = (d, f, x = '') => `<path d="${d}" fill="${f}" ${x}/>`,
  L = (d, c, w = 2, x = '') =>
    `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${x}/>`,
  C = (x, y, r, f, o = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" opacity="${o}"/>`;
const OR = '#ff5a1f';
const waves = (y, c) =>
  L(
    `M30 ${y}h34M120 ${y + 9}h48M214 ${y + 2}h30M262 ${y + 16}h36M72 ${y + 22}h26`,
    c,
    2,
    'opacity=".5"',
  );
const lantern = (x, y, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})">${L('M0-9v4', '#5a3a2c', 1)}<ellipse rx="6" ry="6.500" fill="#d8402a"/><path d="M-3-6h6v2h-6zM-3 5h6v2h-6z" fill="#f2c46d"/></g>`;
const sky = (x, y, s, c = '#f7c873') =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-8 10L-10-6Q0-16 10-6L8 10z" fill="${c}"/><path d="M-8 10h16l-2-7H-6z" fill="${OR}"/></g>`;
const DRAW = {
  jiufen: (c) =>
    P('M0 150Q90 70 170 96 250 60 320 74V200H0z', c.far) +
    P(
      'M130 200V96l30-12 30 12v104zM196 200V80l34-13 34 13v120zM270 200V98l25-10 25 10v102z',
      c.mid,
    ) +
    P('M124 98l36-17 36 17zM190 82l40-18 40 18zM264 100l31-14 31 14z', c.near) +
    [
      [142, 112],
      [166, 112],
      [142, 138],
      [166, 138],
      [210, 98],
      [238, 98],
      [210, 126],
      [238, 126],
      [284, 116],
    ]
      .map(([x, y]) => `<rect x="${x}" y="${y}" width="14" height="16" fill="${c.lit}"/>`)
      .join('') +
    P('M150 200l10-12h34v-12h34v-12h34v36z', '#b9a489') +
    L('M20 96Q100 128 190 92T320 104', '#5a3a2c', 1.5) +
    lantern(60, 119, 1.1) +
    lantern(104, 121, 1.1) +
    lantern(148, 114, 1.1) +
    lantern(232, 98) +
    lantern(274, 104),
  alishan: (c) =>
    P('M0 110L60 60l44 40 60-62 58 58 40-30 58 44v90H0z', c.far) +
    [
      [40, 132, 60],
      [130, 124, 72],
      [230, 134, 66],
      [300, 122, 50],
    ]
      .map(
        ([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="17" fill="#fff" opacity=".78"/>`,
      )
      .join('') +
    P('M0 158Q160 138 320 158V200H0z', c.near) +
    [
      [252, 162, 1],
      [284, 160, 1.3],
      [16, 160, 1.2],
    ]
      .map(([x, y, s]) => P(`M${x} ${y - 58 * s}l${15 * s} ${50 * s}h-${30 * s}z`, c.mid))
      .join('') +
    L('M120 176H320', '#7d5c43', 3) +
    '<rect x="164" y="148" width="34" height="22" rx="4" fill="#c23b2a"/><rect x="202" y="148" width="34" height="22" rx="4" fill="#c23b2a"/>' +
    `<path d="M169 153h9v8h-9zM183 153h9v8h-9zM207 153h9v8h-9zM221 153h9v8h-9z" fill="${c.lit}"/>` +
    [172, 190, 210, 228].map((x) => C(x, 172, 3.5, '#1d1c1b')).join(''),
  sunmoon: (c) =>
    P('M0 116Q60 60 118 98 180 46 240 92 286 72 320 96V130H0z', c.far) +
    P('M0 126Q80 98 150 122 240 96 320 120V134H0z', c.mid) +
    `<rect y="130" width="320" height="70" fill="${c.sea}"/>` +
    waves(146, '#fff') +
    P('M196 158h74l-12 15h-50z', '#fbf8f0') +
    '<rect x="212" y="145" width="42" height="13" rx="2" fill="#ff5a1f"/>' +
    P('M0 176Q70 166 150 184L160 200H0z', c.near),
  kenting: (c) =>
    `<rect y="112" width="320" height="88" fill="${c.sea}"/>` +
    waves(128, '#fff') +
    P('M150 200Q180 142 250 140q50 0 70 12v48z', c.mid) +
    P('M240 142l5-74h20l5 74z', '#fbf8f0') +
    P('M242 112h26l1 14h-28z', '#1d1c1b') +
    '<rect x="243" y="56" width="24" height="13" rx="2" fill="#1d1c1b"/>' +
    `<rect x="248" y="58" width="14" height="9" fill="${c.lit}"/>` +
    P('M241 56l14-11 14 11z', '#1d1c1b') +
    P('M243 60L120 34v38z', c.lit, 'opacity=".35"') +
    P('M0 180Q90 168 170 200H0z', '#d9c39a'),
  tamsui: (c) =>
    P('M0 118L70 82l60 26 60-34 70 32 60-14v26H0z', c.far) +
    `<rect y="122" width="320" height="78" fill="${c.sea}"/>` +
    waves(140, c.sun) +
    L('M120 132Q220 104 320 130', '#fbf8f0', 5) +
    L('M214 118L240 40', '#fbf8f0', 5) +
    L('M240 40L150 126M240 40l-66 82M240 40l40 78M240 40l66 88', '#fbf8f0', 1.4) +
    P('M0 172h140v28H0z', '#8a6446') +
    L('M10 172v-16M50 172v-16M90 172v-16M130 172v-16M4 158h134', '#5f4431', 3),
  qixing: (c) =>
    P('M0 128L40 58l40 40 50-66 56 66 40-30 94 60z', c.far) +
    `<path d="M0 124h320v40H0z" fill="${c.sea}"/>` +
    waves(134, '#fff') +
    P('M0 160Q80 146 160 158t160-4v46H0z', '#fff', 'opacity=".7"') +
    P('M0 166Q80 152 160 164t160-4v40H0z', '#a8a39a') +
    [
      [150, 180, 7, '#8d8880'],
      [176, 190, 9, '#c9c4ba'],
      [206, 178, 6, '#7a766f'],
      [232, 190, 10, '#8d8880'],
      [264, 180, 7, '#c9c4ba'],
      [292, 190, 9, '#7a766f'],
    ]
      .map(
        ([x, y, r, f]) =>
          `<ellipse cx="${x}" cy="${y}" rx="${r * 1.4}" ry="${r * 0.8}" fill="${f}"/>`,
      )
      .join(''),
  tainan: (c) =>
    P('M0 140h320v60H0z', '#c9a97f') +
    P('M130 172V88h170v84z', '#b5563a') +
    P('M122 90q93-34 186 0l-6 10H128z', c.near) +
    L('M130 112h170M130 130h170M130 150h170', '#94432c', 1.5) +
    '<path d="M200 172v-42q15-14 30 0v42z" fill="#5f4431"/>' +
    `<rect x="148" y="116" width="28" height="26" fill="${c.lit}"/><rect x="254" y="116" width="28" height="26" fill="${c.lit}"/>` +
    L('M162 116v26M148 129h28M268 116v26M254 129h28', '#5f4431', 2) +
    L('M34 172Q42 120 30 84M34 130Q56 104 66 96', '#6d4f35', 8) +
    C(20, 74, 30, c.mid) +
    C(54, 62, 32, c.mid) +
    C(78, 88, 22, c.mid) +
    lantern(194, 112) +
    lantern(236, 112),
  penghu: (c) =>
    `<rect y="86" width="320" height="114" fill="${c.sea}"/>` +
    P('M0 88q40-9 90 0zM230 87q40-12 90 0z', c.mid) +
    waves(100, '#fff') +
    `<g fill="none" stroke="#4d4a45" stroke-width="7" stroke-linejoin="round"><path d="M214 176Q150 146 174 122q22-15 40 7 20-22 42-7 22 24-42 54z"/><path d="M214 162Q174 142 188 130q14-7 26 7 12-14 26-7 14 12-26 32z" stroke-width="4"/></g>` +
    P('M0 178Q60 166 140 190L144 200H0z', '#d9c39a'),
  pingxi: (c) =>
    P('M0 124Q70 66 140 104 220 58 320 110V200H0z', c.mid) +
    P('M0 160Q160 146 320 160V200H0z', c.near) +
    L('M196 200L222 156M286 200L236 156', '#8f8b82', 3) +
    L('M202 190h77M208 180h61M213 171h43M219 163h27', '#7d5c43', 3) +
    sky(70, 44, 1.1) +
    sky(128, 74, 0.7, '#f3a08c') +
    sky(182, 30, 0.8) +
    sky(238, 62, 1.25) +
    sky(286, 28, 0.6, '#f3a08c') +
    sky(30, 84, 0.5),
  hehuan: (c) =>
    P('M0 128L50 80l50 34 70-60 70 56 80-40v102H0z', c.far) +
    P('M0 160Q70 104 160 138 250 108 320 148V200H0z', c.mid) +
    P('M0 182Q160 152 320 178V200H0z', c.near) +
    L('M160 138Q190 160 150 176 120 188 150 200', '#cbb98f', 5) +
    [
      [34, 24],
      [70, 50],
      [112, 20],
      [150, 40],
      [196, 18],
      [232, 46],
      [270, 22],
      [300, 56],
      [88, 78],
      [206, 72],
    ]
      .map(([x, y], i) => C(x, y, i % 3 ? 1.6 : 2.6, '#fff', c === PAL.n ? 1 : 0))
      .join(''),
  market: (c) =>
    P('M0 110h44V70h40v40h50V56h46v54h56V78h40v32h44v90H0z', c.mid) +
    [
      [96, OR],
      [172, '#f2c46d'],
      [248, '#4f9b8c'],
    ]
      .map(
        ([x, f]) =>
          `<rect x="${x}" y="126" width="66" height="50" fill="#fbf8f0"/><path d="M${x - 4} 106h74l4 20h-82z" fill="${f}"/><path d="M${x + 10} 106h12l1 20h-14zM${x + 40} 106h12l4 20h-14z" fill="#fff" opacity=".7"/><rect x="${x}" y="150" width="66" height="26" fill="#8a6446"/>`,
      )
      .join('') +
    L('M0 84Q80 108 160 86T320 90', '#5a3a2c', 1.5) +
    [24, 66, 108, 150, 192, 236, 280]
      .map((x, i) => C(x, [90, 95, 95, 88, 84, 86, 90][i], 5, i % 2 ? '#ffd987' : OR))
      .join('') +
    P('M0 174h320v26H0z', c.near),
  yilan: (c) =>
    `<rect y="96" width="320" height="40" fill="${c.sea}"/>` +
    P('M150 98q8-16 26-14 24-32 60-10 24 2 34 24z', c.mid) +
    waves(104, '#fff') +
    P('M0 132h320v68H0z', '#8fb56a') +
    L('M0 148h320M0 170h320M60 132L20 200M160 132v68M256 132l44 68', '#6d9350', 2.5) +
    P('M226 162v-24l20-14 20 14v24z', '#fbf8f0') +
    P('M220 140l26-19 26 19z', '#b5563a'),
};
const heaven = {
  jiufen: [286, 34],
  alishan: [250, 34],
  sunmoon: [60, 40],
  kenting: [70, 50],
  tamsui: [70, 74],
  qixing: [262, 36],
  tainan: [250, 40],
  penghu: [90, 50],
  pingxi: [300, 84],
  hehuan: [250, 70],
  market: [30, 34],
  yilan: [70, 62],
};
export function scene(id, c) {
  const [p, t] = id.split('-'),
    k = PAL[t],
    [x, y] = heaven[p];
  return `<rect width="320" height="200" fill="${k.s[2]}"/><rect width="320" height="92" fill="${k.s[1]}"/><rect width="320" height="48" fill="${k.s[0]}"/>${C(x, y, t === 'e' ? 20 : 14, k.sun)}${
    t === 'n'
      ? [
          [40, 18],
          [98, 30],
          [160, 14],
          [208, 34],
        ]
          .map(([a, b]) => C(a, b, 1.5, '#fff'))
          .join('')
      : ''
  }${DRAW[p](k)}${/yilan|tainan/.test(p) && t !== 'd' ? `<path d="M0 ${p === 'yilan' ? 132 : 140}h320v68H0z" fill="${t === 'n' ? '#0f1a26' : '#5f2f3a'}" opacity="${t === 'n' ? 0.55 : 0.28}"/>` : ''}${c ? `<g transform="translate(66 192) scale(.95)">${animal(c.k, { stage: c.st, form: c.f, coat: c.coat })}</g>` : ''}`;
}
export const postcard = (id, c) =>
  `<svg viewBox="0 0 320 200" role="img" aria-label="${PLACES[id.split('-')[0]][0]}，${TIMES[id.split('-')[1]]}">${scene(id, c)}</svg>`;
