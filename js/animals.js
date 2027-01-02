// 八種動物、四個階段、六種超能力，都用同一套零件組出來：身體＋頭＋能量特效。
// 原點在腳底中心。寶寶不是整隻縮小，而是身體縮得多、頭縮得少，看起來才會幼。
import { POWERS, stage as stageOf } from './pets.js';
const D = '#1d1c1b',
  OR = '#ff5a1f';
const COAT = { ink: '#1d1c1b', ginger: '#d98236', snow: '#f6f3ec', ash: '#85878a' };
const line = (c, w, d) =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
// 眼睛是表情的主角。z：true 閉眼、happy 笑瞇、angry 倒豎、bored 半睜、sleepy 快閉上、excited 發亮、curious 一大一小
const eyes = (x, y, c, z, r = 2.4) => {
  if (z === true) return line(c, 1.9, `M${-x - 3} ${y}q3 2.600 6 0M${x - 3} ${y}q3 2.600 6 0`);
  if (z === 'happy') return line(c, 2.1, `M${-x - 3} ${y + 1}q3-4 6 0M${x - 3} ${y + 1}q3-4 6 0`);
  const big = z === 'excited' ? 1.28 : 1,
    flat = z === 'bored' ? 0.62 : z === 'sleepy' ? 0.4 : z === 'angry' ? 0.8 : 1;
  const E = [-x, x]
    .map((q, i) => {
      const s = big * (z === 'curious' ? (i ? 1.22 : 0.92) : 1),
        h = r * 1.35 * s * flat;
      return `<g class="blink"><ellipse cx="${q}" cy="${y + (flat < 1 ? 1 : 0)}" rx="${r * s}" ry="${h}" fill="${c}"/><circle cx="${q + 0.8}" cy="${y - (flat < 1 ? 0 : 1.2)}" r="${z === 'excited' ? 1.1 : 0.8}" fill="#fff"/>${z === 'excited' ? `<circle cx="${q - 1}" cy="${y + 1.4}" r=".6" fill="#fff"/>` : ''}</g>`;
    })
    .join('');
  if (z === 'angry')
    return E + line(c, 1.8, `M${-x - 3.5} ${y - 5}l6.500 2.600M${x + 3.5} ${y - 5}l-6.500 2.600`);
  if (z === 'bored' || z === 'sleepy')
    return E + line(c, 1.5, `M${-x - 3} ${y - 1.4}h6M${x - 3} ${y - 1.4}h6`);
  if (z === 'curious') return E + line(c, 1.4, `M${x - 2.5} ${y - 6.5}q2.500-2 5-.5`);
  return E;
};
// 側臉只看得到一隻眼睛，表情跟正面的用同一套名字
const eye1 = (x, y, c, z, r = 2.3) => {
  if (z === true) return line(c, 1.9, `M${x - 3} ${y}q3 2.600 6 0`);
  if (z === 'happy') return line(c, 2.1, `M${x - 3} ${y + 1}q3-4 6 0`);
  const s = z === 'excited' ? 1.25 : 1,
    flat = { bored: 0.62, sleepy: 0.4, angry: 0.8 }[z] || 1,
    lid = {
      angry: `M${x - 3.5} ${y - 5}l7 2.800`,
      bored: `M${x - 3} ${y - 1.4}h6`,
      sleepy: `M${x - 3} ${y - 1.4}h6`,
      curious: `M${x - 2.5} ${y - 6}q2.500-2 5-.5`,
    }[z];
  return `<g class="blink"><ellipse cx="${x}" cy="${y}" rx="${r * s}" ry="${r * 1.3 * s * flat}" fill="${c}"/><circle cx="${x + 0.8}" cy="${y - (flat < 1 ? 0 : 1.1)}" r=".8" fill="#fff"/></g>${lid ? line(c, 1.5, lid) : ''}`;
};
const cheeks = (x, y, c = '#f0917f') =>
  `<ellipse cx="${-x}" cy="${y}" rx="3" ry="1.800" fill="${c}" opacity=".55"/><ellipse cx="${x}" cy="${y}" rx="3" ry="1.800" fill="${c}" opacity=".55"/>`;

const KIND = {
  cat: (coat) => {
    const f = COAT[coat] || COAT.ink,
      e = coat === 'ink' || coat === 'ash' || !coat ? OR : D;
    return {
      f,
      belly: coat === 'snow' ? '#fff' : f,
      tail: 'M16-5Q38-2 34-24',
      skull: `<path d="M-16-4L-15-26-6-17.500H6L15-26l1 22Q16 9 0 9T-16-4z" fill="${f}" stroke="${f}" stroke-width="3" stroke-linejoin="round"/>`,
      face: (z) =>
        `${eyes(6.5, -4, e, z)}<path d="M-1.700 1.800h3.400L0 3.800z" fill="#e79a8a"/>${line(e, 1, 'M-21 0l7 1.500M-21 6l7-2M21 0l-7 1.500M21 6l-7-2').replace('/>', ' opacity=".4"/>')}`,
    };
  },
  shiba: () => ({
    f: '#c97b3c',
    belly: '#f6ead8',
    curl: true,
    skull: `<path d="M-16-3L-15-24-7-17H7L15-24l1 21Q16 10 0 10T-16-3z" fill="#c97b3c" stroke="#c97b3c" stroke-width="3" stroke-linejoin="round"/>`,
    face: (z) =>
      `<path d="M-14 3q4-7 9-4l5 3 5-3q5-3 9 4-3 7-14 7T-14 3z" fill="#f6ead8"/><circle cx="-6" cy="-10" r="2" fill="#f6ead8"/><circle cx="6" cy="-10" r="2" fill="#f6ead8"/>${eyes(6.5, -4, D, z, 2.1)}<ellipse cy="1.500" rx="2.800" ry="2" fill="${D}"/>${line(D, 1.3, 'M-3 5.500q3 2.500 6 0')}`,
  }),
  rabbit: () => ({
    f: '#ebe4d8',
    belly: '#fff',
    puff: true,
    skull: `<path d="M-9-10Q-16-42-8-42T-2-13zM9-10Q16-42 8-42T2-13z" fill="#ebe4d8" stroke="#ebe4d8" stroke-width="3"/><ellipse cy="-3" rx="17" ry="14" fill="#ebe4d8"/>`,
    face: (z) =>
      `<path d="M-8-15Q-11-36-8-37T-5-15zM8-15Q11-36 8-37T5-15z" fill="#eeb3a6"/><ellipse cy="-3" rx="17" ry="14" fill="#ebe4d8"/>${eyes(7.5, -4, D, z)}<path d="M-1.700.500h3.400L0 2.500z" fill="#e07f70"/>${line('#b9a99a', 1.3, 'M0 2.500v2.500M-3 6q3 1 3-1 0 2 3 1')}${cheeks(11, 2)}`,
  }),
  capy: () => ({
    f: '#8f6a49',
    belly: '#a57f5d',
    skull: `<circle cx="-13" cy="-17" r="4" fill="#6d4f35"/><circle cx="13" cy="-17" r="4" fill="#6d4f35"/><path d="M-16-6Q-16-20 0-20T16-6V2Q16 11 0 11T-16 2z" fill="#8f6a49"/>`,
    top: `<circle cy="-25" r="6" fill="${OR}"/>${line('#3f7a4c', 2, 'M0-31q3-4 7-2')}`,
    face: (z) =>
      `<path d="M-10 0Q-10-6 0-6T10 0V5Q10 11 0 11T-10 5z" fill="#765438"/>${eyes(11, -8, D, z, 1.9)}${line('#4d3626', 1.8, 'M-4-2v2M4-2v2M0 4v3')}`,
  }),
  chick: () => ({
    f: '#f3c63f',
    belly: '#fadb7c',
    two: true,
    wing: '#e2ad25',
    skull: `${line('#e2ad25', 2.6, 'M0-17q-5-6-2-9M0-17q1-7 5-8')}<ellipse cy="-4" rx="15.500" ry="14" fill="#f3c63f"/>`,
    face: (z) =>
      `${eyes(6.5, -5, D, z, 2.1)}<path d="M-4.500-1Q0-4 4.500-1L0 4.500z" fill="${OR}"/>${cheeks(10.5, 0)}`,
  }),
  frog: () => ({
    f: '#6fae5b',
    belly: '#d9e8b4',
    skull: `<circle cx="-9" cy="-14" r="7" fill="#6fae5b"/><circle cx="9" cy="-14" r="7" fill="#6fae5b"/><ellipse cy="-2" rx="19" ry="12.500" fill="#6fae5b"/>`,
    face: (z) =>
      `${eyes(9, -14, D, z, 2.8)}${line('#3f7038', 1.9, 'M-10 1q10 7 20 0')}${cheeks(13, -1, '#e58a6b')}`,
  }),
  pig: () => ({
    f: '#efa9a5',
    belly: '#f7c9c4',
    curl: 'thin',
    skull: `<path d="M-15-9Q-20-22-12-22-5-20-4-15zM15-9Q20-22 12-22 5-20 4-15z" fill="#de8a88"/><ellipse cy="-3" rx="17" ry="14" fill="#efa9a5"/>`,
    face: (z) =>
      `${eyes(8, -6, D, z, 2)}<ellipse cy="2" rx="7" ry="5" fill="#de8a88"/><circle cx="-2.500" cy="2" r="1.300" fill="#8d4a4a"/><circle cx="2.500" cy="2" r="1.300" fill="#8d4a4a"/>`,
  }),
  bird: () => ({
    f: '#b9b8b4',
    belly: '#e6e4dd',
    two: true,
    wing: '#8f8e8b',
    tail: 'M12-6Q26 2 34 0',
    skull: `${line('#f0d264', 3.4, 'M-1-15q-6-9-12-10M1-15q-3-10-6-14M3-15q1-9 0-14')}<ellipse cy="-4" rx="14.500" ry="14" fill="#f0d264"/>`,
    face: (z) =>
      `${eyes(6.5, -6, D, z, 2.1)}<circle cx="-10" cy="1" r="3.800" fill="${OR}"/><circle cx="10" cy="1" r="3.800" fill="${OR}"/><path d="M-3.500-2Q0-5 3.500-2 3 4 0 6-3 4-3.500-2z" fill="#6d6b68"/>`,
    // 背面：冠羽長在後腦勺，要畫在頭的前面而且顏色深一點，不然會像光頭。脖子後面的灰毛把頭和身體接起來
    rear: {
      tail: `<path d="M-4.500-16L-3 4Q0 7.500 3 4L4.500-16z" fill="#8f8e8b"/>${line('#b9b8b4', 1.2, 'M0-10V2.500')}`,
      body: `<path d="M-16-6Q-23-34-9-43H9Q23-34 16-6 9-1 0-1T-16-6z" fill="#b9b8b4"/><path d="M-12-36Q-25-20-10-5-3-3-1-9-1-27-12-36zM12-36Q25-20 10-5 3-3 1-9 1-27 12-36z" fill="#8f8e8b"/>${line('#f6f3ec', 2.8, 'M-14.500-25Q-16-16-10-9M14.500-25Q16-16 10-9')}`,
      skull: `<ellipse cy="-4" rx="14.500" ry="14" fill="#f0d264"/><path d="M-13.500 2Q0 7 13.500 2 15 8 10 13H-10Q-15 8-13.500 2z" fill="#b9b8b4"/>${line('#deb545', 3.4, 'M-2-7Q-5-21-14-26M0-6Q-2-21-7-30M2-7Q4-20 2-30')}`,
    },
    // 走路專用的側面。鸚鵡站得斜挺，正面的臉配橫躺的身體會像頭黏在枕頭上
    side: {
      at: [10, -45],
      tail: `<path d="M-9-20Q-24-14-38-7-36-4-32-4.500-17-7-4-12z" fill="#8f8e8b"/>${line('#b9b8b4', 1.4, 'M-12-14Q-23-10-33-6.500')}`,
      // 腳趾朝前也朝後，踩在地上才站得穩
      foot: (x) => line(OR, 3, `M${x}-12V-1.500M${x - 3.5}-1.500H${x + 4.5}`),
      body: `<path d="M3-47Q-9-38-14-22-17-11-7-8 6-5 14-15 21-27 18-42z" fill="#b9b8b4"/><path d="M18-38Q21-26 14-15 10-10 4-8.500 12-22 11-36z" fill="#e6e4dd"/><path d="M2-38Q11-33 7-22 1-12-17-9-15-29 2-38z" fill="#8f8e8b"/>${line('#f6f3ec', 3, 'M4-31Q4-22-5-15')}`,
      skull: `${line('#f0d264', 3.4, 'M1-15Q-4-22-13-23M3-16Q0-26-8-30M6-16Q6-25 1-32')}<path d="M10-3Q19-4 18 3 17 8 13.500 8.500 14 4 9 4z" fill="#6d6b68"/><ellipse cy="-4" rx="14" ry="13.500" fill="#f0d264"/>`,
      face: (z) => `${eye1(6, -6, D, z)}<circle cx="0" cy="1.500" r="4.200" fill="${OR}"/>`,
    },
  }),
};

const MARK = {
  bolt: '<path d="M2-7L-4 1h3.500L-2 7 4.500-1H1z"/>',
  star: '<path d="M0-7L2-2.200 7-2 3 1.200 4.500 6.500 0 3.500-4.500 6.500-3 1.200-7-2-2-2.200z"/>',
  moon: '<path d="M2.500-6.500A6.800 6.800 0 1 0 6.500 3 5.600 5.600 0 0 1 2.500-6.500z"/>',
  time: '<path d="M-5-6.500H5V-5L1 0 5 5v1.500H-5V5L-1 0-5-5z"/>',
  tide: '<path d="M0-7.500Q6 0 5 3.500 3.500 7 0 7T-5 3.500Q-6 0 0-7.500z"/>',
  leaf: '<path d="M-6 5Q-7-6 6-6.500 7 5-6 5z"/>',
};
export const mark = (el, x = 0, y = 0, s = 1, c) =>
  `<g transform="translate(${x} ${y}) scale(${s})" fill="${c || POWERS[el].c}">${MARK[el]}</g>`;
export const snack = (el) => {
  const c = POWERS[el].c;
  const b = {
    bolt: `<path d="M-24-8l9 4v8l-9 4zM24-8l-9 4v8l9 4z" fill="${c}" opacity=".6"/><circle r="15" fill="${c}"/>`,
    star: `<path d="M0-21L6-7l15 1L9 4l4 15L0 11l-13 8L-9 4-21-6l15-1z" fill="#d9a05b" stroke="#d9a05b" stroke-width="5" stroke-linejoin="round"/><circle r="10" fill="${c}"/>`,
    moon: `<path d="M-13-12h26l-3 32h-20z" fill="#fff" stroke="#cfcadf" stroke-width="2"/><path d="M-12-2h24l-2 21h-20z" fill="${c}"/>`,
    time: `<path d="M-19 17l5-24h28l5 24z" fill="#f2cf7e"/><path d="M-15-3q3 7 7 2 4 8 8 1 4 7 8-1 4 4 7-2l-1-5h-28z" fill="${c}"/><rect x="-23" y="16" width="46" height="4" rx="2" fill="#dcd5c5"/>`,
    tide: `<path d="M-18 16Q-20-16 0-17T18 16z" fill="${c}" opacity=".85"/><path d="M-11-4q3-8 9-9" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/><rect x="-22" y="15" width="44" height="4" rx="2" fill="#dcd5c5"/>`,
    leaf: `<path d="M-15-2q-8-14 5-15 3 6 2 14M0-2q-4-18 6-19 8 7 2 19M13-2q8-10 6-14-9 0-13 13" fill="${c}"/><path d="M-22-3h44q-3 21-22 21T-22-3z" fill="#fbf8f0" stroke="#dcd5c5" stroke-width="2"/>`,
  }[el];
  return b + mark(el, 0, el === 'leaf' ? 8 : 3, 0.9, '#fff');
};

// 變身後的特效：後面是披風和光圈，前面是額頭的記號和飄浮的小東西
function aura(el) {
  const c = POWERS[el].c;
  return [
    `<ellipse class="glowr" cy="-38" rx="46" ry="48" fill="${c}" opacity=".2"/><ellipse class="glowr g1" cy="-38" rx="35" ry="38" fill="${c}" opacity=".2"/>`,
    [
      [-36, -62, 0.8],
      [38, -70, 1],
      [-41, -26, 0.6],
      [42, -34, 0.65],
    ]
      .map(([x, y, s], i) => `<g class="orb o${i}">${mark(el, x, y, s)}</g>`)
      .join(''),
  ];
}
const cape = (el) =>
  `<path class="cape" d="M-12-36Q-34-14-30 1-16-5-2 1 14-6 30 1 34-14 12-36z" fill="${POWERS[el].c}"/>`;

// z：{ xp, forms, form } 或直接指定 stage
export function animal(
  k,
  { pose = 'sit', coat, z, stage, form = z?.form, act = '', mood = '' } = {},
) {
  const st = stage ?? (z ? stageOf(z) : 2),
    A = KIND[k](coat),
    [b, h] = [
      [0.6, 0.86],
      [0.8, 0.96],
      [1, 1],
      [1.04, 1.04],
    ][st],
    back = pose === 'back',
    side = pose === 'walk' && A.side,
    behind = back && A.rear,
    low = ['sleep', 'flop', 'dip'].includes(pose),
    shut =
      pose === 'sleep' || act === 'groom'
        ? true
        : act === 'soak'
          ? 'happy'
          : pose === 'held'
            ? {
                hlove: 'happy',
                hstruggle: 'angry',
                hlimp: k === 'capy' ? 'bored' : 'sleepy',
                hcurious: 'curious',
                hflap: 'excited',
              }[act] || 'excited'
            : act === 'pet'
              ? mood === 'angry'
                ? 'angry'
                : k === 'capy'
                  ? false
                  : 'happy'
              : mood,
    el = form && MARK[form] ? form : '';
  // 每條腿自己擺，前後腳錯開；尾巴從根部擺。原點寫死在這裡，CSS 只管動作
  const leg = (x, top, c, w, n, foot = '') =>
      `<g class="lg ${n % 2 ? 'b' : ''}" style="transform-origin:${x}px ${top}px"><path d="M${x} ${top}V${foot ? 0 : -3}${foot}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/></g>`,
    wag = (x, y, t) => (t ? `<g class="tail" style="transform-origin:${x}px ${y}px">${t}</g>` : '');
  // 垂著的腳，從肩膀或屁股擺動
  const dangle = (x, y, c, w, n, len, foot = '') =>
    `<g class="dg d${n}" style="transform-origin:${x}px ${y}px"><path d="M${x} ${y}v${len}${foot}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  const legs = A.two ? line(OR, 3, 'M-6-3v3h-3M6-3v3h3') : '';
  const tail =
    A.curl === 'thin'
      ? line(A.f, 3, 'M16-12q8-3 7-9-5-3-6 3 1 5 8 2')
      : A.curl
        ? line(A.f, 8, 'M15-14q14-2 10-13-7-5-9 2')
        : A.puff
          ? `<circle cx="19" cy="-8" r="6" fill="${A.belly}"/>`
          : A.tail
            ? line(A.f, A.two ? 5 : 6.5, A.tail)
            : '';
  const body = {
    sit: `${wag(15, -8, tail)}${legs}<path d="M-18 ${A.two ? -3 : 0}Q-24-37 0-42 24-37 18 ${A.two ? -3 : 0}z" fill="${A.f}" stroke="${A.f}" stroke-width="3" stroke-linejoin="round"/>${A.belly === A.f ? '' : `<path d="M-10 ${A.two ? -4 : -1}Q-13-26 0-28 13-26 10 ${A.two ? -4 : -1}z" fill="${A.belly}"/>`}${A.wing ? `<path d="M-19-28q-7 10 1 18 5-8 3-18zM19-28q7 10-1 18-5-8-3-18z" fill="${A.wing}"/>` : line(D, 1.4, 'M-7-1v-7M7-1v-7').replace('/>', ' opacity=".28"/>')}`,
    walk: side
      ? `${wag(-8, -15, side.tail)}<g class="lg">${side.foot(0)}</g><g class="lg b">${side.foot(2)}</g>${side.body}`
      : `${wag(-22, -22, A.curl === 'thin' ? line(A.f, 3, 'M-24-22q-8-3-7-9 5-3 6 3') : A.curl ? line(A.f, 8, 'M-22-24q-13-4-8-14 8-3 8 5') : A.puff ? `<circle cx="-27" cy="-24" r="6" fill="${A.belly}"/>` : A.tail ? line(A.f, A.two ? 5 : 6, A.two ? 'M-20-22Q-34-18-42-12' : 'M-22-22Q-38-26-34-46') : '')}${A.two ? leg(-2, -10, OR, 3, 0, 'h4') + leg(6, -10, OR, 3, 1, 'h4') : leg(-17, -16, A.f, 7, 0) + leg(-8, -16, A.f, 7, 1) + leg(11, -16, A.f, 7, 1) + leg(20, -16, A.f, 7, 0)}<path d="M-25-18Q-26-35-8-35H13q14 0 13 17-2 7-26 7t-25-7z" fill="${A.f}"/>${A.wing ? `<path d="M-14-28q14-4 18 6-10 8-18-6z" fill="${A.wing}"/>` : ''}`,
    sleep: `<g class="breathe"><path d="M-33 0Q-38-29-5-30 28-30 31 0z" fill="${A.f}" stroke="${A.f}" stroke-width="3" stroke-linejoin="round"/></g>`,
    // 背對你：看不到肚子和臉，尾巴在最前面
    back: behind
      ? `${legs}${behind.body}`
      : `${legs}<path d="M-18 ${A.two ? -3 : 0}Q-24-37 0-42 24-37 18 ${A.two ? -3 : 0}z" fill="${A.f}" stroke="${A.f}" stroke-width="3" stroke-linejoin="round"/>${A.wing ? `<path d="M-17-31q-9 14 9 28 5-14-1-28zM17-31q9 14-9 28-5-14 1-28z" fill="${A.wing}"/>` : ''}`,
    // 被拎著：身體拉長，四隻腳垂下來。鳥和小雞是兩隻腳加翅膀
    held: `${A.curl || A.puff || A.tail ? `<g class="tail" style="transform-origin:0px -16px">${A.puff ? `<circle cx="13" cy="-18" r="6" fill="${A.belly}"/>` : A.curl === 'thin' ? line(A.f, 3, 'M12-18q8 0 7 6-5 4-6-2') : line(A.f, A.two ? 5 : A.curl ? 8 : 6.5, A.two ? 'M4-14Q12 0 10 12' : A.curl ? 'M12-20q12 2 8 12-7 3-8-4' : 'M8-16Q24-8 17 12')}</g>` : ''}${A.two ? dangle(-6, -14, OR, 3, 1, 14, 'h-3') + dangle(6, -14, OR, 3, 2, 14, 'h3') : dangle(-8, -18, A.f, 8, 1, 20) + dangle(8, -18, A.f, 8, 2, 20)}<path d="M-13-18Q-19-50 0-58 19-50 13-18 0-9-13-18z" fill="${A.f}" stroke="${A.f}" stroke-width="3" stroke-linejoin="round"/>${A.belly === A.f ? '' : `<path d="M-8-20Q-11-42 0-45 11-42 8-20 0-14-8-20z" fill="${A.belly}"/>`}${A.wing ? `<g class="wl"><path d="M-14-46q-15 10-10 27 11-6 13-23z" fill="${A.wing}"/></g><g class="wr"><path d="M14-46q15 10 10 27-11-6-13-23z" fill="${A.wing}"/></g>` : `<g opacity=".28">${dangle(-12.5, -42, A.f === D ? '#fff' : D, 10, 3, 18)}${dangle(12.5, -42, A.f === D ? '#fff' : D, 10, 4, 18)}</g>${dangle(-12.5, -42, A.f, 7.5, 3, 18)}${dangle(12.5, -42, A.f, 7.5, 4, 18)}`}`,
  }[{ study: 'sit', flop: 'sleep', dip: 'sleep' }[pose] || pose];
  const at = {
      sit: [0, -47],
      back: [0, -48],
      study: [0, -47],
      walk: side ? side.at : [27, -35],
      sleep: [17, -13],
      flop: [17, -14],
      dip: [24, -9],
      held: [0, -64],
    }[pose],
    glass =
      pose === 'study'
        ? '<g fill="none" stroke="#8f8b82" stroke-width="1.800"><circle cx="-6.500" cy="-4" r="6"/><circle cx="6.500" cy="-4" r="6"/></g>'
        : '';
  const head = `<g transform="translate(${at[0] * b} ${at[1] * b}) scale(${h})"><g class="hd">${(side || behind || A).skull}${back ? '' : (side || A).face(shut)}${A.top || ''}${glass}${el && !back ? mark(el, 0, k === 'capy' ? -15 : k === 'frog' ? -7 : -12, 0.62) : ''}</g></g>`,
    // 理毛的時候舉起一隻手
    paw =
      pose === 'dip'
        ? `<g transform="scale(${b})"><g class="dip">${line('#0000002e', 10, 'M14-5Q28 2 30 27')}${line(A.f, 7.5, 'M14-5Q28 2 30 27')}</g></g>`
        : ['groom', 'bat'].includes(act)
          ? `<g transform="scale(${b})"><g class="paw">${line('#0000003a', 10.5, 'M11-22Q16-33 7-40')}${line(A.wing || A.f, 8, 'M11-22Q16-33 7-40')}</g></g>`
          : '',
    // 背面的尾巴：蓬尾巴在正中間，長尾巴從屁股往旁邊繞出來，描一圈淡邊才看得出來
    rear = !back
      ? ''
      : `<g transform="scale(${b})">${wag(0, behind ? -16 : -7, behind ? behind.tail : A.puff ? `<circle cx="0" cy="-9" r="7.500" fill="${A.belly}"/>` : A.curl === 'thin' ? line('#c97f7d', 2.6, 'M0-10q8-4 6-9-5-3-6 3 1 5 8 2') : A.curl ? line('#0000002e', 10, 'M0-9q15 0 12-13-8-6-11 2') + line('#dd9a5e', 7.5, 'M0-9q15 0 12-13-8-6-11 2') : A.tail ? line('#ffffff2e', A.two ? 7 : 8.5, A.two ? 'M0-8L2 3' : 'M2-6Q30 4 33-16') + line(A.two ? A.wing : A.f, A.two ? 6 : 6.5, A.two ? 'M0-8L2 3' : 'M2-6Q30 4 33-16') : '')}</g>`,
    cls = `ani ${act ? 'a-' + act : ''} ${pose === 'walk' ? (['rabbit', 'frog'].includes(k) ? 'hopping' : side ? 'walking waddle' : 'walking') : ''}`;
  if (!el)
    return `<g class="${cls}"><g transform="scale(${b})">${body}</g>${rear}${head}${paw}</g>`;
  const [glow, front] = aura(el);
  return `<ellipse cy="1" rx="22" ry="4" fill="#000" opacity=".18"/><g class="${low || pose === 'held' ? '' : 'hover'}">${low ? `<g transform="translate(0 20)">${glow}</g>` : glow}<g class="${cls}"><g transform="scale(${b})">${pose === 'walk' ? `<path class="cape" d="M14-34Q-14-44-38-26q6 10 0 18Q-8-14 14-20z" fill="${POWERS[el].c}"/>` : low || back ? '' : cape(el)}${body}${back ? `<path class="cape" d="M-15-38Q-27-14-23-1-12-5 0-1 12-5 23-1 27-14 15-38z" fill="${POWERS[el].c}"/>` : ''}</g>${rear}${head}${paw}</g>${low ? `<g transform="translate(0 20)">${front}</g>` : front}</g>`;
}

// 頭上冒出來的小符號，跟心情一起出現
export const emote = {
  happy:
    '<path d="M-7 6V-7L7-10V3" fill="none" stroke="#d9480f" stroke-width="2.500"/><ellipse cx="-10" cy="6" rx="4" ry="3" fill="#d9480f"/><ellipse cx="4" cy="3" rx="4" ry="3" fill="#d9480f"/>',
  excited:
    '<path d="M-5-11l2 13M5-11L3 2M-3 8h.1M3 8h.1" stroke="#ff5a1f" stroke-width="4" stroke-linecap="round" fill="none"/>',
  proud: '<path d="M0-12L3-3 12 0 3 3 0 12-3 3-12 0-3-3z" fill="#e9b61c"/>',
  curious:
    '<path d="M-5-6Q-5-12 1-12 7-11 6-5 5-1 0 1V4M0 10h.1" fill="none" stroke="#2f7f9c" stroke-width="3.500" stroke-linecap="round"/>',
  bored:
    '<path d="M-9 0h.1M0 0h.1M9 0h.1" stroke="#77736a" stroke-width="5" stroke-linecap="round"/>',
  angry:
    '<path d="M-3-11Q-3-3-11-3M3-11Q3-3 11-3M-3 11Q-3 3-11 3M3 11Q3 3 11 3" fill="none" stroke="#d8402a" stroke-width="3.500" stroke-linecap="round"/>',
  sleepy:
    '<path d="M-10 1h8l-8 9h8M1-12H12L1 0H12" fill="none" stroke="#6a5fb8" stroke-width="2.800" stroke-linejoin="round" stroke-linecap="round"/>',
  calm: '',
};
