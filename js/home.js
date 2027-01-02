// 小窩：家具可拖曳（滑鼠、觸控或方向鍵），動物會自己走動、長大、變身。
import { TALES } from './tales.js';
import * as G from './game.js';
import * as Z from './pets.js';
import { game, setGame, runs } from './store.js';
import * as M from './mood.js';
import { NATURE, VOICE } from './voices.js';
import * as Y from './yards.js';
import * as snd from './audio.js';
import { item, keepFocus } from './art.js';
import { animal, snack, mark, emote } from './animals.js';
import * as C from './cards.js';
const $ = (i) => document.getElementById(i),
  E = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt() + ';');
const W = 1000,
  F = 400,
  BIG = 1.4;
let sel = '',
  shop = 'pal',
  who = '',
  say,
  pos = { cat: 46, rabbit: 22, shiba: 68, capy: 84, chick: 34, frog: 58, pig: 12, bird: 76 },
  mode = {},
  act = {}, // 正在做的小動作：pet 被摸、look 張望、groom 理毛、stretch 伸懶腰
  goal = {}, // 正要走去哪裡：{ to, v, seat }，或正在跳：{ h, then }
  on = {}, // 坐在哪件家具上：{ id, i }，家具搬走時會跟著走
  yy = {}, // 現在的高度；沒有就是站在自己那一排
  feel = {}, // 剛剛發生的事引起的情緒，有時效
  md = {}, // 上一次的心情，變了才冒符號
  pokes = {},
  first = true,
  scene = '', // 現在在誰家
  guests = [], // 現在來玩的
  stay = {}, // 客人玩到什麼時候
  slot = {}, // 站在前後第幾排
  met = {}, // 上一次身邊有朋友是什麼時候
  after = {}, // 走到之後要做什麼：hi 打招呼、bye 離開、by 陪在誰旁邊
  nextVisit = 0,
  curio = '', // 剛擺出來的新家具，大家會想去看
  moved = false,
  talked = 0,
  busy = {}, // 這個時間之前不要打斷牠
  dir = {},
  drag = null;
const xy = (id) => {
  const p = drag?.id === id && drag.p ? drag.p : game().room[id];
  return (
    p &&
    (G.ITEMS[id].at === 'wall' ? [(p[0] / 100) * W, (p[1] / 100) * F] : [(p[0] / 100) * W, F - 6])
  );
};
// 每件家具上的座位。x、y 是離家具底部中心多遠（房間座標，往上是負的），only 是只有誰上得去
const SEAT = {
  ...Y.YARD_SEATS,
  cushion: [{ x: -4, y: -10, pose: 'sleep' }],
  tank: [
    { x: -44, y: 34, pose: 'back' },
    { x: 46, y: 34, pose: 'back' },
    { x: -14, y: -130, pose: 'dip', only: ['cat'] },
  ],
  sofa: [
    { x: -50, y: -46, pose: 'sit' },
    { x: 46, y: -46, pose: 'sleep' },
  ],
  tower: [
    { x: 29, y: -209, pose: 'sit', only: ['cat', 'bird'] },
    { x: -29, y: -134, pose: 'sit', only: ['cat', 'bird', 'chick', 'frog'] },
  ],
  shelf: [
    { x: 0, y: 30, pose: 'back' },
    { x: 0, y: -211, pose: 'sit', only: ['bird'] },
  ],
  plant: [{ x: -74, y: 18, pose: 'sit', act: 'look' }],
  lamp: [{ x: 58, y: 18, pose: 'flop' }],
  record: [{ x: 88, y: 18, pose: 'sit', act: 'groove' }],
  yarn: [{ x: -52, y: 18, pose: 'sit', act: 'bat' }],
  window: [{ x: 0, y: 44, pose: 'back' }],
};
// 座位現在在房間的哪裡。旁邊的座位如果超出牆邊，就換到另一側
const seatAt = ({ id, i, c }) => {
  const p = xy(id),
    s = SEAT[id][i];
  if (!p) return null;
  let dx = p[0] + s.x > 955 || p[0] + s.x < 45 ? -s.x : s.x;
  // c 是窩在旁邊的位子：緊靠著原本那一隻，臉朝向牠
  if (c) {
    const d = p[0] + dx > 880 ? -NEAR : NEAR;
    return [(p[0] + dx + d) / 10, F - 5 + s.y, d < 0 ? 1 : -1];
  }
  // hang 是吊在半空中的家具，座位跟著它上下
  return [(p[0] + dx) / 10, s.hang ? p[1] + s.hang : F - 6 + s.y, dx < 0 ? 1 : -1];
};
// 睡覺和趴著的位子都可以多窩一隻
const NEAR = 50,
  cozy = (s) => s.pose === 'sleep' || s.pose === 'flop',
  same = (a, b) => !!a && !!b && a.id === b.id && a.i === b.i && !a.c === !b.c,
  // 這張床上已經有誰躺好了，可以去窩在旁邊
  host = (id, i, me) =>
    crew().find((o) => o !== me && same(on[o], { id, i }) && !goal[o] && cozy(SEAT[id][i]));
// 這件家具在現在這個小窩裡，而且有擺出來
const here = (id) => G.ITEMS[id].s === scene && !!game().room[id];
const crew = () => [scene, ...guests].filter((k) => Z.home(game()).includes(k));
// 走進某隻動物的家：一開始只有主人在。朋友過一陣子才會自己來串門子
function visit(k) {
  scene = k;
  sel = '';
  first = true;
  for (const o in on) delete on[o];
  for (const o in goal) delete goal[o];
  for (const o in yy) delete yy[o];
  for (const L of [stay, slot, met, after]) for (const o in L) delete L[o];
  guests = [];
  nextVisit = Date.now() + 25000 + Math.random() * 45000;
  slot[k] = 0;
  pos[k] = 46 + Math.random() * 6 - 3;
  mode[k] = 'sit';
  act[k] = '';
  busy[k] = 0;
}
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches,
  most = () => (scene === 'cat' ? 3 : 2),
  away = () => Z.home(game()).filter((k) => !crew().includes(k));
// 有朋友來敲門：從畫面外走進來，先跟主人打招呼
function arrive(k, ask) {
  if (!k || guests.length >= most()) return;
  const left = Math.random() < 0.5,
    used = crew().map((o) => slot[o]);
  for (const o in stay) if (ask) stay[o] = Math.max(stay[o], Date.now() + 90000);
  for (const L of [on, goal, yy, feel]) delete L[k];
  guests.push(k);
  slot[k] = [0, 1, 2, 3].find((n) => !used.includes(n));
  stay[k] = Date.now() + 120000 + Math.random() * 120000;
  nextVisit = Date.now() + 70000 + Math.random() * 110000;
  met[k] = met[scene] = Date.now();
  busy[k] = 0;
  act[k] = '';
  mode[k] = 'sit';
  pos[k] = still() ? spot(left ? 14 : 86, k) : left ? -7 : 107;
  dir[k] = left ? 1 : -1;
  draw();
  snd.pop();
  if (still()) return;
  after[k] = { hi: 1 };
  walk(k, spot(Math.max(12, Math.min(88, pos[scene] + (left ? -13 : 13))), k));
}
// 玩夠了就回家，走出畫面才消失
function depart(k) {
  if (still()) return gone(k);
  speak(k, null, 'bye');
  after[k] = { bye: 1 };
  walk(k, pos[k] < 50 ? -8 : 108);
}
function gone(k) {
  guests = guests.filter((o) => o !== k);
  for (const L of [on, goal, yy, stay, slot, met, after]) delete L[k];
  draw();
}
// 找一個不會踩到別人的位置，離想去的地方最近
function spot(x, me) {
  const L = crew()
    .filter((o) => o !== me)
    .map((o) => goal[o]?.to ?? pos[o]);
  for (let d = 0; d < 60; d += 2)
    for (const t of [x + d, x - d])
      if (t >= 6 && t <= 94 && L.every((o) => Math.abs(o - t) >= 7)) return t;
  return x;
}
// 落單太久的，會去找朋友：床邊有位子就一起窩，沒有就坐到旁邊
function company(k) {
  const L = crew().filter((o) => o !== k && !goal[o] && !after[o]);
  L.sort((a, b) => Math.abs(pos[a] - pos[k]) - Math.abs(pos[b] - pos[k]));
  for (const o of L) {
    const q = on[o];
    if (q && !q.c && cozy(SEAT[q.id][q.i]) && !taken(q.id, q.i, k, 1)) {
      const seat = { id: q.id, i: q.i, c: 1 };
      return (walk(k, seatAt(seat)[0], seat), true);
    }
  }
  const o = L.find((x) => !on[x] || yy[x] > F - 60);
  if (!o) return false;
  after[k] = { by: o };
  walk(k, spot(pos[o] + (pos[o] > pos[k] ? -9 : 9), k));
  return true;
}
function hearts(k, o) {
  for (const x of [k, o]) {
    const e = petEl(x)?.querySelector('.emo');
    if (e) e.innerHTML = `<g class="pop">${emote.happy}</g>`;
    if (!(feel[x]?.until > Date.now() && feel[x].m === 'angry'))
      feel[x] = {
        m: moodOf(x).m === 'sleepy' ? 'sleepy' : 'happy',
        why: `有${Z.nameOf(game(), x === k ? o : k)}陪在旁邊`,
        until: Date.now() + 60000,
      };
    md[x] = feel[x].m;
    met[x] = Date.now();
  }
}
// 走到了：打招呼、離開、或在朋友旁邊坐下
function reached(k) {
  const a = after[k];
  delete after[k];
  if (!a) return rest(k, 2600);
  if (a.bye) return gone(k);
  const o = a.by || scene;
  dir[k] = pos[o] > pos[k] ? 1 : -1;
  if (!crew().includes(o)) return rest(k, 2600);
  if (a.hi) {
    pose(k, 'sit', '', 5000);
    speak(k, null, 'visit');
    met[k] = met[o] = Date.now();
    // 主人醒著就轉過來迎接
    if (!goal[o] && !on[o] && mode[o] !== 'sleep' && moodOf(o).m !== 'angry') {
      dir[o] = -dir[k];
      pose(o, 'sit', 'jump', 1500);
    }
    setTimeout(() => {
      if (crew().includes(k) && crew().includes(o) && mode[o] !== 'sleep' && !held?.up)
        speak(o, null, 'host', k);
    }, 4700);
    return;
  }
  // 朋友在睡就躺下來一起睡，不然就坐著陪牠
  const low = ['sleep', 'flop'].includes(mode[o]);
  pose(k, low ? mode[o] : 'sit', '', 14000 + Math.random() * 9000);
  hearts(k, o);
  speak(k, null, low ? 'cuddle' : '', o);
}
const cur = () => (Z.home(game()).includes(who) ? who : (who = game().buddy));
const tell = (ev, got = []) =>
  ev.length || got.length ? dispatchEvent(new CustomEvent('dlk:pets', { detail: { got, ev } })) : 0;
let F0 = null; // 今天的紀錄
const now0 = () => (F0 = M.facts(game(), runs, Date.now()));
const moodOf = (k) => M.mood(k, game(), F0 || now0(), Date.now(), feel[k]);
const pic = (k, o = {}) =>
  animal(k, { coat: game().coat, z: Z.one(game(), k), mood: moodOf(k).m, ...o });
const body = (k) => pic(k, { pose: mode[k] || 'sit', act: act[k] });
const row = (k) => F + 26 + ((slot[k] || 0) % 3) * 22;
const place = (k) =>
  `translate(${((pos[k] / 100) * W).toFixed(1)}px,${(yy[k] ?? row(k)).toFixed(1)}px)`;
// 坐在家具上的，位置永遠跟著家具
function sync(k) {
  const p = on[k] && seatAt(on[k]);
  if (p) [pos[k], yy[k]] = p;
}
// 坐進水裡、草裡、洞裡時，把家具的前半部蓋在身上
function over(k) {
  const o = on[k];
  if (!o || !SEAT[o.id][o.i].front || !here(o.id)) return '';
  const p = xy(o.id);
  return `<g transform="translate(${(p[0] - pos[k] * 10).toFixed(1)} ${(p[1] - yy[k]).toFixed(1)}) scale(1.25)">${Y.FRONT[o.id]}</g>`;
}
function petG(k) {
  return `<g class="pet" data-pet="${k}" tabindex="0" role="button" aria-label="摸摸${E(Z.nameOf(game(), k))}，左右鍵帶牠去家具旁" style="transform:${place(k)}"><g class="bodyw" style="transform:scale(${(dir[k] || 1) * BIG},${BIG})">${body(k)}</g><g class="over">${over(k)}</g><g transform="translate(34 -112)"><g class="emo"></g></g></g>`;
}
export function draw() {
  if (!drag && !held?.up) keepFocus($('tab-home'), render);
}
// 晚上房間會暗下來，有立燈的地方是亮的
function night(s) {
  const h = new Date().getHours();
  if (h >= 6 && h < 18) return '';
  const l = s.room.lamp ? (s.room.lamp[0] / 100) * W : null;
  return `<rect class="dim" width="${W}" height="490" fill="#0f1826" opacity=".34"/>${l === null ? '' : `<g class="dim" fill="#ffdf9a"><ellipse cx="${l}" cy="235" rx="210" ry="200" opacity=".13"/><ellipse cx="${l}" cy="225" rx="120" ry="130" opacity=".16"/><path d="M${l - 23} 166h46l17 56h-80z" opacity=".85"/></g>`}`;
}
const drawItem = (id, s) =>
  Y.isYard(id) ? Y.yardItem(id, Y.timeOf(new Date().getHours()) === 'n') : item(id, s);
function render() {
  now0();
  if (!Z.home(game()).includes(scene)) visit(cur());
  if (first) settle();
  grounded();
  crew().forEach(sync);
  const s = game(),
    w = G.WALLS[s.wall] || G.WALLS.warm,
    hr = new Date().getHours(),
    inside = scene === 'cat',
    order = Object.keys(G.ITEMS)
      .filter(here)
      .sort(
        (a, b) =>
          (G.ITEMS[b].at === 'wall') - (G.ITEMS[a].at === 'wall') ||
          (b === 'cushion' ? -1 : 0) - (a === 'cushion' ? -1 : 0),
      );
  $('room').dataset.scene = scene;
  $('room').innerHTML =
    `<svg id="rsvg" viewBox="0 0 ${W} 490">${inside ? `<rect width="${W}" height="${F - 20}" fill="${w.a}"/><rect y="${F - 20}" width="${W}" height="110" fill="${w.b}"/><rect y="${F - 30}" width="${W}" height="10" fill="#fff" opacity=".28"/><path d="M0 ${F + 18}H${W}M0 ${F + 58}H${W}" stroke="#000" stroke-opacity=".07" stroke-width="2"/>` : Y.backdrop(scene, hr)}${order
      .map((id) => {
        const [x, y] = xy(id);
        return `<g class="it ${sel === id ? 'sel' : ''}" data-it="${id}" tabindex="0" role="button" aria-label="${G.ITEMS[id].n}，方向鍵可移動" transform="translate(${x} ${y})"><g transform="scale(1.25)">${drawItem(id, s)}</g></g>`;
      })
      .join('')}${inside ? night(s) : ''}<g id="aim"></g><g id="pets">${crew()
      .sort((a, b) => (yy[a] ?? row(a)) - (yy[b] ?? row(b)))
      .map(petG)
      .join(
        '',
      )}</g>${inside ? '' : Y.dusk(hr) + glow(hr)}<g id="fx"></g></svg><b id="rname">${E(Z.nameOf(s, scene))}的${Y.HOMES[scene]}</b>${away().length ? `<button id="bell" data-bell ${guests.length < most() ? '' : 'disabled'}>叫朋友來玩</button>` : ''}`;
  react();
  side();
  shopUi();
}
// 石燈籠晚上會發光
function glow(hr) {
  if (Y.timeOf(hr) !== 'n' || !here('lantern')) return '';
  const [x] = xy('lantern');
  return `<g class="dim" fill="#ffdf9a"><ellipse cx="${x}" cy="306" rx="150" ry="140" opacity=".12"/><ellipse cx="${x}" cy="304" rx="70" ry="66" opacity=".2"/></g>`;
}
// 哪一條魚拿來餵：最便宜的先吃，稀有的留給你決定
const cheap = (s) =>
  s.tank.map((x, i) => [i, G.FISH[x.f].p]).sort((a, b) => a[1] - b[1])[0]?.[0] ?? -1;
function side() {
  const s = game(),
    n = Date.now(),
    k = cur(),
    z = Z.one(s, k),
    st = Z.stage(z),
    h = Z.hint(z),
    mo = moodOf(k),
    f = G.full(s, n);
  $('ptools').hidden = !sel;
  if (sel) $('selname').textContent = G.ITEMS[sel].n;
  $('who').innerHTML =
    Z.home(s)
      .map(
        (p) =>
          `<button data-who="${p}" aria-pressed="${p === k}"><svg viewBox="-50 -94 100 98" aria-hidden="true">${pic(p)}</svg><span>${E(Z.nameOf(s, p))}</span><small class="${s.buddy === p ? 'out' : ''}">${M.MOODS[moodOf(p).m]}${s.buddy === p ? '，陪你中' : ''}${guests.includes(p) ? '，來玩中' : ''}</small></button>`,
      )
      .join('') +
    Object.entries(G.PALS)
      .filter(([p]) => !s.pals.includes(p))
      .map(
        ([p, x]) =>
          `<button class="lock" data-lock="${p}" aria-label="還沒解鎖：${x.n}，${Y.HOMES[p]}"><svg viewBox="-50 -94 100 98" aria-hidden="true">${animal(p, { stage: 1 })}</svg><span>${Y.HOMES[p]}</span><small>${x.c} 解鎖</small></button>`,
      )
      .join('');
  $('face').innerHTML = `<svg viewBox="-60 -100 120 106" aria-hidden="true">${pic(k)}</svg>`;
  if (document.activeElement !== $('pname')) $('pname').value = Z.nameOf(s, k);
  $('pinfo').innerHTML =
    `<p class="lv"><b>${z.form ? Z.title(k, z.form) : Z.STAGES[st] + Z.ANIMALS[k].n}</b><span>${z.form ? '帶牠出門：' + Z.POWERS[z.form].perk : ''}</span></p>
    <div class="grow"><i style="width:${Math.max(3, Math.min(100, h.pct))}%"></i></div><p class="note">${h.text}</p>
    <div class="en">${Object.entries(Z.POWERS)
      .map(
        ([e, p]) =>
          `<div title="${p.n}系能量"><svg viewBox="-9 -9 18 18" aria-hidden="true">${mark(e)}</svg><i><u style="height:${Math.min(100, ((z.en[e] || 0) / 8) * 100)}%;background:${p.c}"></u></i><b aria-label="${p.n}系">${z.en[e] || 0}</b></div>`,
      )
      .join('')}</div>
    <dl class="soul"><dt>個性</dt><dd><b>${NATURE[k][0]}</b>${NATURE[k][1]}</dd><dt>現在</dt><dd><b>${M.MOODS[mo.m]}</b>${E(mo.why)}</dd></dl>
    <p class="note">大家的肚子${f > 66 ? '都很飽' : f > 30 ? '還可以' : '有點餓，比較想睡'}</p>
    <button class="${s.buddy === k ? 'gh' : 'pri'}" data-buddy="${k}" ${s.buddy === k ? 'disabled' : ''}>${s.buddy === k ? '正在陪你' : '帶牠出門'}</button>`;
  $('coats').hidden = k !== 'cat';
  $('coats').innerHTML = Object.entries(G.COATS)
    .map(
      ([c, x]) =>
        `<button data-coat="${c}" aria-pressed="${s.coat === c}" aria-label="${x.n}" title="${x.n}"><i style="background:${x.f}"></i></button>`,
    )
    .join('');
  $('snacks').innerHTML = Object.entries(Z.POWERS)
    .map(([e, p]) => {
      const have = s.bag[e] || 0;
      return `<div class="card ${have ? '' : 'dim'}"><svg viewBox="-32 -28 64 54" aria-hidden="true">${snack(e)}</svg><b>${p.snack}</b><small>${{ type: '打字', focus: '專心', fish: '釣魚' }[p.from]}較常掉</small><button data-snack="${e}" ${have ? '' : 'disabled'}>${have ? `餵一份（${have}）` : '還沒有'}</button></div>`;
    })
    .join('');
  $('mealh').textContent = `${Z.nameOf(s, k)}愛吃的`;
  $('meals').innerHTML = Y.MEALS[k]
    .map(
      ([n, c, art], i) =>
        `<div class="card"><svg viewBox="-32 -28 64 54" aria-hidden="true">${art}</svg><b>${n}</b><small>${i ? '長比較快，也比較飽' : '吃飽剛剛好'}</small><button data-meal="${i}" ${s.coin < c ? 'disabled' : ''}>${s.coin < c ? `還差 ${c - s.coin}` : `餵（${c}）`}</button></div>`,
    )
    .join('');
  $('pfeed').hidden = !Y.EATS_FISH.includes(k);
  const c = cheap(s);
  $('pfeed').disabled = c < 0;
  $('pfeed').textContent = c < 0 ? '沒有魚可以餵' : `餵一條${G.FISH[s.tank[c].f].n}`;
  $('formn').textContent = `全部 ${Z.formsFound(s)}／${Z.FORMS_ALL}`;
  $('forms').innerHTML = Object.entries(Z.POWERS)
    .map(([e, p]) => {
      const got = z.forms.includes(e);
      return `<div class="card ${got ? '' : 'no'}"><svg viewBox="-52 -98 104 104" aria-hidden="true">${animal(k, { coat: s.coat, stage: 3, form: got ? e : '' })}</svg><b>${got ? Z.title(k, e) : p.n + '系，還沒見過'}</b><small>${got ? p.d : p.perk}</small>${got ? `<button data-form="${z.form === e ? '' : e}">${z.form === e ? '變回原樣' : '變身'}</button>` : ''}</div>`;
    })
    .join('');
  const got = C.count(s);
  $('postn').textContent = `${got}／${C.TOTAL}`;
  $('posttip').textContent = got
    ? `專心滿 25 分鐘，${Z.nameOf(s, s.buddy)}就會再去一個地方。白天、傍晚、晚上的風景不一樣。`
    : `專心滿 25 分鐘，${Z.nameOf(s, s.buddy)}會去一個地方走走，帶一張明信片回來給你。`;
  $('posts').innerHTML = Object.entries(C.PLACES)
    .map(([p, [n]]) => {
      const have = Object.keys(C.TIMES).filter((t) => s.cards[p + '-' + t]);
      const last = have.sort((a, b) => s.cards[p + '-' + b].at - s.cards[p + '-' + a].at)[0];
      return `<div class="pc ${last ? '' : 'no'}">${last ? `<button data-card="${p}-${last}" aria-label="看${n}的明信片">${C.postcard(p + '-' + last, { ...s.cards[p + '-' + last], coat: s.coat })}</button>` : '<div class="ph">？</div>'}<b>${last ? n : '還沒去過'}</b><span>${Object.entries(
        C.TIMES,
      )
        .map(([t, m]) =>
          have.includes(t) ? `<button data-card="${p}-${t}">${m}</button>` : `<small>${m}</small>`,
        )
        .join('')}</span></div>`;
    })
    .join('');
  const B = Z.BADGES.map(([n, t]) => [n, t(s)]);
  $('badgen').textContent = `${B.filter((b) => b[1]).length}／${B.length}`;
  $('badges').innerHTML = B.map(([n, ok]) => `<span class="${ok ? 'ok' : ''}">${n}</span>`).join(
    '',
  );
}
function shopUi() {
  const s = game();
  document.querySelectorAll('[data-shop]').forEach((b) => {
    b.setAttribute('aria-pressed', b.dataset.shop === shop);
    if (b.dataset.shop === 'wall') b.hidden = scene !== 'cat';
    if (b.dataset.shop === 'item') b.textContent = `${Y.HOMES[scene]}家具`;
  });
  const L =
      shop === 'item'
        ? Object.entries(G.ITEMS).filter(([k, i]) => i.s === scene && k !== 'window')
        : shop === 'wall'
          ? Object.entries(G.WALLS)
          : Object.entries(G.PALS),
    own = s[{ item: 'own', wall: 'walls', pal: 'pals' }[shop]];
  $('shop').innerHTML = L.map(([k, x]) => {
    const o = own.includes(k),
      art =
        shop === 'item'
          ? Y.isYard(k)
            ? `<svg viewBox="${x.at === 'wall' ? `${-x.w * 0.7} -66 ${x.w * 1.4} 122` : `${-x.w * 0.6} ${-x.h * 1.1} ${x.w * 1.2} ${x.h * 1.2}`}" aria-hidden="true">${Y.yardItem(k)}</svg>`
            : `<svg viewBox="${x.at === 'wall' ? `${-x.w * 0.6} ${-x.w * 0.4} ${x.w * 1.2} ${x.w * 0.8}` : { cushion: '-60 -50 120 60', yarn: '-40 -45 80 54', plant: '-70 -122 140 128', lamp: '-80 -190 160 198', tank: '-80 -118 160 124', shelf: '-70 -180 140 188', record: '-60 -100 120 106', tower: '-70 -176 140 184', sofa: '-115 -100 230 108' }[k]}" aria-hidden="true">${item(k, { tank: [] })}</svg>`
          : shop === 'wall'
            ? `<svg viewBox="0 0 110 70" aria-hidden="true"><rect width="110" height="48" rx="4" fill="${x.a}"/><rect y="46" width="110" height="24" rx="4" fill="${x.b}"/></svg>`
            : `<svg viewBox="-50 -92 100 96" aria-hidden="true">${animal(k, { stage: o ? 2 : 0 })}</svg>`;
    const lb = !o
      ? `買 ${x.c}`
      : shop === 'item'
        ? s.room[k]
          ? '收起來'
          : '擺出來'
        : shop === 'wall'
          ? s.wall === k
            ? '使用中'
            : '換上'
          : '住在這裡了';
    return `<div class="card">${art}<b>${x.n}</b><small>${shop === 'pal' ? `住在${Y.HOMES[k]}，${o ? '已' : '會'}解鎖文章「${TALES[k].zh.t}」${o ? '' : s.coin >= x.c ? '' : `，還差 ${x.c - s.coin}`}` : x.d || (o ? '已擁有' : s.coin >= x.c ? '買得起' : `還差 ${x.c - s.coin}`)}</small><button data-buy="${k}" ${(!o && s.coin < x.c) || lb === '使用中' || (shop === 'pal' && o) ? 'disabled' : ''}>${lb}</button></div>`;
  }).join('');
}
const petEl = (k) => document.querySelector(`[data-pet=${k}]`);
function redraw(k) {
  const e = petEl(k)?.querySelector('.bodyw');
  if (e) {
    e.innerHTML = body(k);
    e.style.transform = `scale(${(dir[k] || 1) * BIG},${BIG})`;
    petEl(k).querySelector('.over').innerHTML = over(k);
  }
}
const pose = (k, m, a = '', ms = 0) => {
  mode[k] = m;
  act[k] = a;
  busy[k] = ms ? Date.now() + ms : 0;
  redraw(k);
};
// 走路：位置每一格都由這裡算，姿勢跟位置永遠同步。隨時可以停在半路，重畫房間也不會瞬移
const SPEED = { cat: 11, chick: 9, frog: 9, pig: 7, rabbit: 12, bird: 9, shiba: 12, capy: 5 }; // 每秒走房間寬度的百分之幾
let raf = 0,
  lastT = 0;
function step(t) {
  const dt = Math.min(0.05, (t - lastT) / 1000 || 0);
  lastT = t;
  let run = false;
  for (const k in goal) {
    const g = goal[k],
      e = petEl(k);
    if (!g) continue;
    run = true;
    if (!e || document.body.dataset.tab !== 'home') continue;
    if (g.h) {
      // 跳上跳下：一條拋物線，越高跳越久
      const h = g.h;
      h.t = Math.min(1, h.t + dt / h.d);
      pos[k] = h.x0 + (h.x1 - h.x0) * h.t;
      yy[k] = h.y0 + (h.y1 - h.y0) * h.t - Math.sin(Math.PI * h.t) * h.arc;
      e.style.transform = place(k);
      if (h.t >= 1) {
        delete goal[k];
        g.then();
      }
      continue;
    }
    if (g.seat) {
      // 家具被搬動或收走時，邊走邊改目的地
      const p = seatAt(g.seat);
      if (!p) {
        delete goal[k];
        pose(k, 'sit', 'look', 1500);
        continue;
      }
      g.to = Math.max(4, Math.min(96, p[0]));
      const d = g.to > pos[k] ? 1 : -1;
      if (Math.abs(g.to - pos[k]) > 1 && dir[k] !== d) {
        dir[k] = d;
        redraw(k);
      }
    }
    const left = Math.abs(g.to - pos[k]),
      max =
        SPEED[k] *
        [1.15, 1.1, 1, 1][Z.stage(Z.one(game(), k))] *
        (moodOf(k).m === 'excited' ? 1.3 : 1);
    // 起步慢慢加速，快到的時候放慢
    g.v = Math.min(max, g.v + max * 3 * dt, 2.5 + left * 3);
    pos[k] += Math.sign(g.to - pos[k]) * Math.min(left, g.v * dt);
    e.style.transform = place(k);
    if (left < 0.15) {
      delete goal[k];
      if (g.seat) climb(k, g.seat);
      else reached(k);
    }
  }
  raf = run ? requestAnimationFrame(step) : 0;
}
const start = () => {
  if (raf) return;
  lastT = performance.now();
  raf = requestAnimationFrame(step);
};
function halt(k) {
  delete after[k];
  const g = goal[k];
  if (!g) return;
  if (g.h) {
    // 在半空中被摸：直接落到要去的地方
    pos[k] = g.h.x1;
    yy[k] = g.h.y1;
    if (g.h.down) delete yy[k];
    else if (g.seat) on[k] = g.seat;
  }
  delete goal[k];
  const e = petEl(k);
  if (e) e.style.transform = place(k);
}
const taken = (id, i, me, c) =>
  crew().some((o) => o !== me && [on[o], goal[o]?.seat].some((s) => same(s, { id, i, c })));
function hop(k, x1, y1, then, o = {}) {
  const y0 = yy[k] ?? row(k);
  goal[k] = {
    h: {
      x0: pos[k],
      y0,
      x1,
      y1,
      t: 0,
      d: 0.3 + Math.abs(y1 - y0) / 700,
      down: o.down,
      arc: o.arc ?? 46,
    },
    seat: o.seat,
    then,
  };
  start();
}
// 走到家具旁邊之後，跳上去或坐到位子上
function climb(k, seat) {
  const p = seatAt(seat);
  if (!p || taken(seat.id, seat.i, k, seat.c)) return rest(k, 1500);
  // 走過去的時候朋友已經起來了，那就直接睡牠的位子
  if (seat.c && !host(seat.id, seat.i, k) && !taken(seat.id, seat.i, k))
    seat = { id: seat.id, i: seat.i };
  const sit = () => {
    if (!seatAt(seat)) {
      delete yy[k];
      return rest(k, 1500);
    }
    on[k] = seat;
    dir[k] = p[2];
    sync(k);
    petEl(k).style.transform = place(k);
    depth();
    seated(k);
    const o = seat.c && host(seat.id, seat.i, k);
    if (o) {
      hearts(k, o);
      speak(k, null, 'cuddle', o);
    } else if (Math.random() < 0.75) speak(k, seat);
  };
  pose(k, 'sit');
  if (Math.abs(p[1] - (yy[k] ?? row(k))) > 34) hop(k, p[0], p[1], sit, { seat });
  else sit();
}
function seated(k, ms = 14000) {
  const { id, i } = on[k],
    s = SEAT[id][i];
  pose(k, s.pose, s.act || '', ms + Math.random() * 9000);
  react();
}
// 家具也會有反應：有貓在撈，魚會慌；有人在玩，毛線球會滾
function react() {
  const at = crew().filter((k) => on[k]),
    set = (id, c, v) => document.querySelector(`[data-it=${id}]`)?.classList.toggle(c, v);
  set(
    'tank',
    'scare',
    at.some((k) => mode[k] === 'dip'),
  );
  set(
    'yarn',
    'roll',
    at.some((k) => act[k] === 'bat'),
  );
  set(
    'ball',
    'roll',
    at.some((k) => on[k].id === 'ball'),
  );
  set(
    'swing',
    'sway',
    at.some((k) => on[k].id === 'swing'),
  );
  set(
    'bell',
    'ring2',
    at.some((k) => on[k].id === 'bell'),
  );
  // 鏡子照得到站在前面的那隻
  const m = document.querySelector('[data-it=mirror] .refl'),
    f = at.find((k) => on[k].id === 'mirror');
  // 倒影比本尊遠，所以小一點、高一點，再往空的那一側靠
  const lean = f && pos[f] * 10 > xy('mirror')[0] ? -6 : 6;
  if (m)
    m.innerHTML = f
      ? `<g transform="translate(${lean} -24) scale(${-0.78 * (dir[f] || 1)} .78)">${pic(f)}</g>`
      : '';
}
// 前後關係：站得越前面，畫得越後面
function depth() {
  const g = $('pets');
  if (!g) return;
  const L = [...g.children],
    y = (e) => yy[e.dataset.pet] ?? row(e.dataset.pet),
    S = [...L].sort((a, b) => y(a) - y(b));
  if (S.some((e, i) => e !== L[i])) S.forEach((e) => g.append(e));
}
// 停下來的樣子，看牠坐在哪、心情如何
function rest(k, ms = 0) {
  if (on[k]) return seated(k);
  const m = moodOf(k).m;
  if (m === 'angry') return pose(k, 'back', '', ms + 4000);
  pose(k, m === 'sleepy' ? 'sleep' : 'sit', '', ms);
}
function walk(k, to, seat) {
  const go = () => {
    dir[k] = to > pos[k] ? 1 : -1;
    goal[k] = { to, seat, v: 0 };
    pose(k, 'walk');
    start();
  };
  const high = on[k] && Math.abs(yy[k] - row(k)) > 34;
  delete on[k];
  react();
  if (!high) {
    delete yy[k];
    return go();
  }
  pose(k, 'sit');
  const x = Math.max(5, Math.min(95, pos[k] + (to > pos[k] ? 6 : -6)));
  hop(
    k,
    x,
    row(k),
    () => {
      delete yy[k];
      depth();
      go();
    },
    { down: true },
  );
}
// 每種動物喜歡的家具，和每種心情想去的地方
const FAV = {
  cat: ['tank', 'tower', 'yarn'],
  rabbit: ['plant', 'window'],
  shiba: ['yarn', 'sofa'],
  capy: ['lamp', 'sofa', 'cushion'],
  chick: ['lamp', 'cushion'],
  frog: ['tank', 'window', 'plant'],
  pig: ['sofa', 'cushion', 'tank'],
  bird: ['record', 'tower', 'shelf'],
};
const WANT = {
  sleepy: ['cushion', 'sofa', 'lamp'],
  bored: ['yarn', 'window', 'shelf'],
  curious: ['tank', 'plant', 'shelf', 'window', 'yarn'],
  happy: ['record', 'sofa', 'yarn'],
  proud: ['tower', 'sofa'],
  excited: ['yarn', 'record', 'tank'],
  calm: ['lamp', 'sofa', 'cushion', 'window'],
  angry: [],
};
// 新家具不用一件件列，看座位是什麼姿勢就知道適合哪種心情
const suits = (s, m) =>
  !!{
    sleepy: ['sleep', 'flop'].includes(s.pose),
    calm: s.pose === 'flop' || s.act === 'soak',
    bored: s.act === 'bat' || s.act === 'jump2',
    curious: s.pose === 'back' || s.act === 'look',
    happy: ['groove', 'soak', 'jump2'].includes(s.act),
    excited: ['bat', 'eat', 'jump2'].includes(s.act),
    proud: s.y < -60,
  }[m];
function wish(k) {
  const m = moodOf(k).m,
    L = [];
  for (const id in SEAT) {
    if (!here(id)) continue;
    SEAT[id].forEach((s, i) => {
      if (s.only && !s.only.includes(k)) return;
      if (host(id, i, k) && !taken(id, i, k, 1))
        L.push([{ id, i, c: 1 }, m === 'sleepy' ? 12 : m === 'angry' ? 0 : 3]);
      if (taken(id, i, k)) return;
      if (s.pose === 'dip' && !game().tank.length) return; // 沒有魚可以撈
      let w = 1;
      if (FAV[k].includes(id)) w += 3;
      if (k === scene && k !== 'cat') w += 3;
      if (WANT[m].includes(id) || suits(s, m)) w += 3;
      if (curio === id) w += 20;
      if (s.only) w *= 1.8;
      L.push([{ id, i }, w / Math.sqrt(SEAT[id].length)]);
    });
  }
  let r = Math.random() * L.reduce((a, x) => a + x[1], 0);
  for (const [s, w] of L) if ((r -= w) <= 0) return s;
  return null;
}
// 第一次打開小窩時，大家本來就在做自己的事
function settle() {
  first = false;
  for (const k of crew()) {
    const s = Math.random() < 0.65 ? wish(k) : null;
    if (!s) continue;
    on[k] = s;
    sync(k);
    dir[k] = seatAt(s)[2];
    const S = SEAT[s.id][s.i];
    mode[k] = S.pose;
    act[k] = S.act || '';
    busy[k] = Date.now() + 5000 + Math.random() * 14000;
  }
  setTimeout(react, 0);
}
// 心情變了就在頭上冒個符號
function pulse() {
  now0();
  for (const k of crew()) {
    const m = moodOf(k).m;
    if (md[k] === m) continue;
    const had = md[k];
    md[k] = m;
    if (!goal[k]) redraw(k);
    if (had) puff(k);
  }
}
function puff(k) {
  const e = petEl(k)?.querySelector('.emo');
  if (e) e.innerHTML = `<g class="pop">${emote[moodOf(k).m]}</g>`;
}
export function wander() {
  if (document.body.dataset.tab !== 'home' || document.hidden || drag || held?.up) return;
  const late = Z.ripe(game(), Date.now());
  if (late) {
    setGame(late[0]);
    draw();
    return tell(late[1]);
  }
  const now = Date.now(),
    all = crew(),
    P = all.filter((k) => k !== held?.k && !goal[k] && !(busy[k] > now));
  pulse();
  // 誰身邊有朋友。一直沒有的，等一下會去找伴
  for (const k of all)
    if (all.length < 2 || all.some((o) => o !== k && !goal[o] && Math.abs(pos[o] - pos[k]) < 12))
      met[k] = now;
  if (now > nextVisit) {
    nextVisit = now + 70000 + Math.random() * 110000;
    const L = away();
    if (guests.length < (L.length > 3 ? 2 : 1)) arrive(L[Math.floor(Math.random() * L.length)]);
  }
  const home = guests.find((k) => stay[k] < now && P.includes(k) && act[k] !== 'pet');
  if (home) return depart(home);
  // 小動作做完，回到平常的樣子；坐在家具上的等一下再決定要不要離開
  for (const k of P) if (act[k] && !on[k]) rest(k);
  if (now - talked > 7000 && Math.random() < 0.45) {
    const T = all.filter((k) => !goal[k] && mode[k] !== 'sleep' && act[k] !== 'pet');
    let r = Math.random() * T.reduce((a, k) => a + M.chat(k), 0);
    for (const k of T)
      if ((r -= M.chat(k)) <= 0) {
        speak(k);
        break;
      }
  }
  if (!P.length) return;
  const k = P[Math.floor(Math.random() * P.length)],
    m = moodOf(k).m,
    r = Math.random();
  if (still()) return rest(k);
  if (now - met[k] > 40000 && m !== 'angry' && company(k)) return;
  if (on[k] && r < 0.4) return seated(k, 6000);
  // 睡醒先伸懶腰
  if (!on[k] && mode[k] === 'sleep' && m !== 'sleepy') return pose(k, 'sit', 'stretch', 1500);
  if (m === 'angry' && r < 0.6) return on[k] ? seated(k, 4000) : pose(k, 'back', '', 6000);
  const seat = curio || r > (on[k] ? 0.75 : 0.42) ? wish(k) : null;
  if (seat && on[k]?.id !== seat.id) {
    if (seat.id === curio) curio = '';
    return walk(k, seatAt(seat)[0], seat);
  }
  if (!on[k] && r < 0.24) {
    if (m === 'excited' || m === 'happy') return pose(k, 'sit', 'jump', 1500);
    if (m === 'bored' || m === 'calm') return pose(k, 'flop', '', 7000);
    if (m === 'sleepy') return pose(k, 'sleep', '', 9000);
    return pose(k, 'sit', Math.random() < 0.6 ? 'look' : 'groom', 2800);
  }
  // 四處走走，不要坐到別人身上；小雞會去找你帶出門的那隻
  const others = all.filter((o) => o !== k),
    idol = k === 'chick' && Math.random() < 0.6 ? (game().buddy === k ? 'cat' : game().buddy) : '';
  let to = 0;
  for (let i = 0; i < 8; i++) {
    to = idol && i < 2 ? pos[idol] + (i ? -8 : 8) : 8 + Math.random() * 84;
    to = Math.max(6, Math.min(94, to));
    if (
      Math.abs(to - pos[k]) > 5 &&
      others.every((o) => Math.abs((goal[o]?.to ?? pos[o]) - to) > 7)
    )
      break;
  }
  walk(k, to);
}
function stroke(k) {
  // 走到一半被摸，就停在原地
  halt(k);
  const t = Date.now(),
    last = pokes[k]?.at(-1) || 0,
    mad = feel[k]?.say === 'poked' && feel[k].until > t;
  pokes[k] = [...(pokes[k] || []).filter((x) => t - x < 20000), t];
  if (mad && t - last > 8000)
    pokes[k] = [t]; // 讓牠靜一下再摸，就和好了
  else if (mad || pokes[k].length >= M.temper(k)) {
    feel[k] = { m: 'angry', why: '一直被摸，讓牠靜一下就好', say: 'poked', until: t + 40000 };
    md[k] = 'angry';
    $('fx').innerHTML = '';
    pose(k, 'sit', 'pet', 1800);
    puff(k);
    snd.voice({ k, st: Z.stage(Z.one(game(), k)), el: '' });
    if (!mad) speak(k);
    who = k;
    side();
    return;
  }
  delete feel[k];
  $('fx').innerHTML = [0, 1, 2]
    .map(
      (i) =>
        `<path class="heart" style="animation-delay:${i * 0.15}s" transform="translate(${(pos[k] / 100) * W - 22 + i * 22} ${(yy[k] ?? row(k)) - 112})" d="M0 6C-14-4-7-13 0-6 7-13 14-4 0 6z" fill="#ff5a1f"/>`,
    )
    .join('');
  // 小豬是直接躺下來的那種
  pose(k, k === 'pig' ? 'sleep' : 'sit', 'pet', 2400);
  react();
  setTimeout(() => {
    if (act[k] === 'pet' && busy[k] <= Date.now() + 50) rest(k);
  }, 2420);
  const now = Date.now(),
    [s, g] = G.pet(game(), now),
    [n, ev] = Z.stroked(s, k, g, now),
    z = Z.one(n, k);
  setGame(n);
  k === 'cat' && Math.random() < 0.35 ? snd.purr() : snd.voice({ k, st: Z.stage(z), el: z.form });
  const T = {
    cat: '瞇起眼睛',
    rabbit: '抖了一下鼻子',
    shiba: '決定再坐一下',
    capy: '沒有反應，但橘子沒掉',
    chick: '把頭埋進你的手心',
    frog: '鼓了一下，假裝沒事',
    pig: '直接躺下來給你摸',
    bird: '把臉湊過來要抓抓',
  };
  say(g ? `${Z.nameOf(n, k)}${T[k]}。` : `${Z.nameOf(n, k)}今天被摸夠了，但還是讓你摸。`);
  who = k;
  side();
  tell(ev);
}
// 說話：坐到家具旁邊時聊那件家具，其他時候聊今天發生的事
function speak(k, seat, about = '', pal = '') {
  const s = game(),
    f = now0();
  let topic = about;
  if (seat) {
    topic = SEAT[seat.id][seat.i].pose === 'dip' ? 'dip' : seat.id;
    if (topic === 'tank' && !s.tank.length) topic = 'empty';
    if (!VOICE[k][topic]) topic = '';
  }
  if (!topic && k !== scene && Math.random() < 0.4) topic = 'visit';
  f.host = Z.nameOf(s, scene);
  f.pal = pal ? Z.nameOf(s, pal) : '';
  f.scene = Y.HOMES[scene];
  bubble(k, M.line(k, s, f, Date.now(), { m: moodOf(k).m, feel: feel[k], topic }));
}
let bt,
  bk = '';
function bubble(k, text) {
  if (document.body.dataset.tab !== 'home' || drag || (held?.up && held.k !== k)) return;
  bk = k;
  talked = Date.now();
  let b = $('bub');
  if (!b) $('room').append((b = Object.assign(document.createElement('span'), { id: 'bub' })));
  const m = emote[moodOf(k).m];
  b.innerHTML = `${m ? `<svg viewBox="-15 -15 30 30" aria-hidden="true">${m}</svg>` : ''}<i></i>`;
  b.querySelector('i').textContent = text;
  bubbleAt();
  busy[k] = Math.max(busy[k] || 0, Date.now() + 4600);
  b.classList.remove('on');
  void b.offsetWidth;
  b.classList.add('on');
  clearTimeout(bt);
  bt = setTimeout(() => b.remove(), 4800);
}
function bubbleAt() {
  const b = $('bub'),
    k = bk;
  if (!b) return;
  // 對準牠的頭頂，靠牆時往裡面縮
  const R = $('room').getBoundingClientRect(),
    half = b.offsetWidth / 2 + 8,
    low = ['sleep', 'flop', 'dip'].includes(mode[k]),
    tall =
      [0.62, 0.8, 1, 1.05][Z.stage(Z.one(game(), k))] * (low ? 62 : mode[k] === 'held' ? 146 : 118),
    y = (((yy[k] ?? row(k)) - tall) / 490) * R.height - b.offsetHeight - 4;
  b.style.left = Math.max(half, Math.min(R.width - half, (pos[k] / 100) * R.width)) + 'px';
  b.style.top = Math.max(6, y) + 'px';
}
// 家具被搬動：坐在上面的會跟著走，也會有意見
function carried(id, from) {
  const L = crew().filter((k) => on[k]?.id === id);
  if (!L.length || Math.abs(game().room[id][0] - from) < 2) return;
  for (const k of L)
    feel[k] =
      k === 'rabbit'
        ? { m: 'angry', why: '坐到一半，家具被你搬走了', say: 'moved', until: Date.now() + 25000 }
        : {
            m: { capy: 'calm', shiba: 'excited', bird: 'excited' }[k] || 'curious',
            why: '剛剛坐著家具移動了',
            say: 'moved',
            until: Date.now() + 9000,
          };
  pulse();
  speak(L[0]);
}
// 家具收起來了：原本坐在上面的跳回地上
function grounded() {
  for (const k of crew())
    if (on[k] && !game().room[on[k].id]) {
      const high = Math.abs(yy[k] - row(k)) > 34;
      delete on[k];
      pose(k, 'sit', 'look', 2500);
      if (high)
        hop(
          k,
          pos[k],
          row(k),
          () => {
            delete yy[k];
            depth();
            rest(k, 1500);
          },
          { down: true },
        );
      else delete yy[k];
    }
}
// ---- 拎起動物：按住拖曳，靠近能互動的家具會亮起來，放手就坐上去 ----
let held = null; // { k, by, sx, sy, x, y, up, ... }；up 之前只是按著，還不算拎起來
const HOLD = {
  love: [0, 1, 2]
    .map(
      (i) =>
        `<path class="loveh" style="animation-delay:${i * 0.45}s" transform="translate(${i * 17 - 10} ${i % 2 ? -8 : 4})" d="M0 5C-11-3-6-11 0-5 6-11 11-3 0 5z" fill="#ff5a1f"/>`,
    )
    .join(''),
  struggle: `<g class="shakeh">${emote.angry}</g><path class="sweat" d="M22 4q6 9 0 12-7-2 0-12zM30-12q5 8 0 10-6-2 0-10z" fill="#5aa7c4"/>`,
  limp: '',
  curious: `<g class="shakeh slow">${emote.curious}</g>`,
  flap: `<g class="shakeh slow">${emote.happy}</g>`,
};
const gripOf = (k) => [0.68, 0.82, 1, 1.04][Z.stage(Z.one(game(), k))] * 74 * BIG;
// 這隻動物放在這裡的話，會坐到哪個位子
function aim(k, x, y) {
  let best = null;
  for (const id in SEAT) {
    if (!here(id)) continue;
    SEAT[id].forEach((s, i) => {
      if (s.only && !s.only.includes(k)) return;
      if (s.pose === 'dip' && !game().tank.length) return;
      let d;
      const p = seatAt({ id, i }),
        dx = p[0] * 10 - x,
        dy = p[1] - y;
      d = Math.hypot(dx, dy * 0.8);
      // 有別隻坐著也可以放，牠會讓位；旁邊有空位就先選空位
      const c = host(id, i, k) && !taken(id, i, k, 1) ? 1 : 0;
      if (taken(id, i, k)) d += c ? 10 : 30;
      if (d < 125 && (!best || d < best.d)) best = { d, id, i, c };
    });
  }
  return best && { id: best.id, i: best.i, ...(best.c && { c: 1 }) };
}
function mark2(seat) {
  if (held.seat ? same(held.seat, seat) : !seat) return;
  held.seat = seat;
  document
    .querySelectorAll('.it')
    .forEach((e) => e.classList.toggle('want', e.dataset.it === seat?.id));
  const p = seat && seatAt(seat);
  $('aim').innerHTML = p
    ? `<ellipse cx="${p[0] * 10}" cy="${p[1]}" rx="46" ry="11" fill="#ff5a1f" opacity=".28"/><ellipse class="ring" cx="${p[0] * 10}" cy="${p[1]}" rx="46" ry="11" fill="none" stroke="#ff5a1f" stroke-width="3" stroke-dasharray="9 7"/>`
    : '';
}
function react2(r) {
  held.r = r;
  mode[held.k] = 'held';
  act[held.k] = 'h' + r;
  redraw(held.k);
  petEl(held.k).querySelector('.emo').innerHTML = HOLD[r];
}
function lift() {
  const h = held,
    k = h.k;
  h.up = true;
  h.at = Date.now();
  yy[k] ??= row(k);
  delete after[k];
  delete goal[k];
  delete on[k];
  react();
  $('bub')?.remove();
  $('fx').innerHTML = '';
  now0();
  react2(M.held(k, moodOf(k).m));
  petEl(k).classList.add('held');
  $('pets').append(petEl(k));
  $('room').classList.add('lifting');
  who = k;
  const z = Z.one(game(), k);
  snd.voice({ k, st: Z.stage(z), el: '' });
  speak(k, null, h.r === 'struggle' ? 'heldmad' : 'held');
  h.t = performance.now();
  requestAnimationFrame(sway);
}
// 被拎著：身體追著手，手往右移腳就往左甩
function sway(t) {
  const h = held;
  if (!h?.up) return;
  const k = h.k,
    e = petEl(k),
    dt = Math.min(0.05, Math.max(0.001, (t - h.t) / 1000)),
    calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  h.t = t;
  const ox = pos[k] * 10,
    f = calm ? 1 : 1 - Math.exp(-dt * 20),
    nx = ox + (h.x - ox) * f;
  pos[k] = nx / 10;
  yy[k] += (h.y + gripOf(k) - yy[k]) * f;
  if (!calm) {
    const want = Math.max(-42, Math.min(42, ((nx - ox) / dt) * 0.045));
    h.w = (h.w || 0) + ((want - (h.a || 0)) * 95 - (h.w || 0) * 8) * dt;
    h.a = Math.max(-55, Math.min(55, (h.a || 0) + h.w * dt));
  }
  e.style.transform = place(k);
  e.querySelector('.bodyw').style.transform =
    `translate(0,${-gripOf(k)}px) rotate(${(h.a || 0).toFixed(1)}deg) translate(0,${gripOf(k)}px) scale(${(dir[k] || 1) * BIG},${BIG})`;
  bubbleAt();
  mark2(aim(k, pos[k] * 10, yy[k]));
  // 抓太久，沒耐心的會開始掙扎
  if (h.r !== 'struggle' && Date.now() - h.at > M.patience(k)) {
    react2('struggle');
    speak(k, null, 'heldmad');
  }
  requestAnimationFrame(sway);
}
function letGo(cancel) {
  const h = held;
  held = null;
  if (!h?.up) return;
  const k = h.k,
    e = petEl(k),
    seat = cancel ? null : h.seat,
    now = Date.now(),
    cross = h.r === 'struggle';
  moved = true;
  setTimeout(() => (moved = false), 0);
  $('aim').innerHTML = '';
  $('room').classList.remove('lifting');
  document.querySelectorAll('.want').forEach((x) => x.classList.remove('want'));
  e.classList.remove('held');
  e.querySelector('.emo').innerHTML = '';
  $('bub')?.remove();
  feel[k] = cross
    ? { m: 'angry', why: '剛剛被拎起來，不太服氣', say: 'heldmad', until: now + 9000 }
    : {
        m: { love: 'happy', flap: 'excited', limp: 'calm' }[h.r] || 'curious',
        why: '剛剛被你拎著走',
        say: 'held',
        until: now + 9000,
      };
  md[k] = feel[k].m;
  const land = (then) => () => {
    snd.pop();
    pose(k, 'sit', 'land', 520);
    setTimeout(() => {
      if (act[k] === 'land') then();
    }, 520);
  };
  mode[k] = 'held';
  act[k] = 'hdrop';
  redraw(k);
  if (seat) {
    for (const o of crew())
      if (o !== k && [on[o], goal[o]?.seat].some((q) => same(q, seat))) {
        halt(o);
        walk(o, pos[o] > 50 ? pos[o] - 14 : pos[o] + 14);
      }
    const p = seatAt(seat);
    goal[k] = null;
    hop(
      k,
      p[0],
      p[1],
      () => {
        on[k] = seat;
        dir[k] = p[2];
        sync(k);
        depth();
        land(() => {
          if (!on[k]) return;
          seated(k, 20000);
          const o = seat.c && host(seat.id, seat.i, k);
          if (o) hearts(k, o);
          speak(k, o ? null : seat, o ? 'cuddle' : '', o || '');
        })();
      },
      { seat, arc: 14 },
    );
  } else {
    hop(
      k,
      Math.max(5, Math.min(95, pos[k])),
      row(k),
      () => {
        delete yy[k];
        depth();
        land(() => {
          if (cross) pose(k, 'back', '', 5000);
          else if (h.r === 'love' || h.r === 'flap') pose(k, 'sit', 'jump', 1500);
          else rest(k, 2500);
        })();
      },
      { down: true, arc: 0 },
    );
  }
  side();
}
// 鍵盤：選到動物後按左右鍵，牠會自己走去那個方向的下一件家具
function send(k, d) {
  const L = [];
  for (const id in SEAT)
    if (here(id))
      SEAT[id].forEach((s, i) => {
        if ((s.only && !s.only.includes(k)) || taken(id, i, k)) return;
        if (s.pose === 'dip' && !game().tank.length) return;
        const x = seatAt({ id, i })[0];
        if ((x - pos[k]) * d > 1) L.push([Math.abs(x - pos[k]), { id, i }]);
      });
  L.sort((a, b) => a[0] - b[0]);
  if (!L.length || goal[k]?.h) return;
  delete feel[k];
  walk(k, seatAt(L[0][1])[0], L[0][1]);
}
export function init(sayFn) {
  say = sayFn;
  const r = $('room');
  const at = (e) => {
    const s = $('rsvg').getBoundingClientRect();
    return [((e.clientX - s.left) / s.width) * W, ((e.clientY - s.top) / s.height) * 490];
  };
  r.addEventListener('pointerdown', (e) => {
    moved = false;
    if (drag) return;
    const p = e.target.closest('[data-pet]');
    if (p) {
      // 滑鼠拖一下就拎起來；手指要按住一下，不然滑過去會變成不能捲動
      const [x, y] = at(e),
        touch = e.pointerType === 'touch';
      if (held?.up) return;
      clearTimeout(held?.wait);
      held = { k: p.dataset.pet, by: e.pointerId, sx: x, sy: y, x, y, touch };
      if (touch)
        held.wait = setTimeout(() => {
          if (held && !held.up) grab();
        }, 230);
      return;
    }
    const i = e.target.closest('[data-it]');
    if (!i) {
      if (sel) {
        sel = '';
        draw();
      }
      return;
    }
    const id = i.dataset.it,
      [x, y] = at(e);
    if (!xy(id)) return draw();
    const [ix, iy] = xy(id);
    sel = id;
    drag = { id, by: e.pointerId, dx: ix - x, dy: iy - y };
    document.querySelectorAll('.it').forEach((z) => z.classList.toggle('sel', z === i));
    side();
    e.preventDefault();
  });
  const grab = () => {
    try {
      r.setPointerCapture(held.by);
    } catch {}
    lift();
  };
  // 拎起來後圖形會重畫，手指原本碰到的元素會被換掉，所以直接在那個元素上擋捲動
  r.addEventListener(
    'touchstart',
    (e) => {
      if (e.target.closest('[data-pet]'))
        e.target.addEventListener(
          'touchmove',
          (m) => held?.up && m.cancelable && m.preventDefault(),
          {
            passive: false,
          },
        );
    },
    { passive: true },
  );
  r.addEventListener('contextmenu', (e) => held?.touch && e.preventDefault());
  // Chrome 不理會 SVG 內部元素的 touch-action，手指一拖就被當成捲動而中斷，所以按到家具時要自己擋；按在空白處或動物身上照常捲動
  r.addEventListener(
    'touchstart',
    (e) => {
      if (e.cancelable && e.target.closest('[data-it]')) e.preventDefault();
    },
    { passive: false },
  );
  addEventListener('pointermove', (e) => {
    if (held && e.pointerId === held.by) {
      const [x, y] = at(e);
      held.x = Math.max(30, Math.min(970, x));
      held.y = Math.max(20, Math.min(400, y));
      if (!held.up && Math.hypot(x - held.sx, y - held.sy) > 10) {
        if (held.touch) {
          clearTimeout(held.wait);
          held = null;
        } else grab();
      }
      return;
    }
    if (!drag || e.pointerId !== drag.by) return;
    const [x, y] = at(e);
    $('bub')?.remove();
    const w = G.ITEMS[drag.id].at === 'wall',
      px = Math.max(50, Math.min(950, x + drag.dx)),
      py = w ? Math.max(56, Math.min(232, y + drag.dy)) : F - 6;
    drag.p = [(px / W) * 100, (py / F) * 100];
    document
      .querySelector(`[data-it=${drag.id}]`)
      ?.setAttribute('transform', `translate(${px} ${py})`);
    for (const k of crew())
      if (on[k]?.id === drag.id) {
        sync(k);
        petEl(k).style.transform = place(k);
      }
  });
  // 系統中斷觸控（pointercancel）不是使用者放手，家具要回到原位
  const up = (e) => {
    if (held && e.pointerId === held.by) {
      clearTimeout(held.wait);
      return letGo(e.type !== 'pointerup');
    }
    if (!drag || e.pointerId !== drag.by) return;
    const d = drag,
      from = game().room[d.id]?.[0];
    drag = null;
    moved = !!d.p;
    setTimeout(() => (moved = false), 0); // 只擋緊接著的那一次點擊
    if (d.p && e.type === 'pointerup' && xy(d.id))
      setGame(G.place(game(), d.id, d.p[0], d.p[1], Date.now()));
    if (d.p) {
      draw();
      if (game().room[d.id]) carried(d.id, from);
    }
  };
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
  addEventListener('blur', () => letGo(true));
  r.addEventListener('click', (e) => {
    const p = e.target.closest('[data-pet]');
    if (p && !moved) stroke(p.dataset.pet);
  });
  r.addEventListener('keydown', (e) => {
    const p = e.target.closest?.('[data-pet]'),
      i = e.target.closest?.('[data-it]');
    if (p && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault();
      send(p.dataset.pet, e.key === 'ArrowLeft' ? -1 : 1);
    }
    if (p && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      stroke(p.dataset.pet);
    }
    if (i) {
      const d = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] }[
          e.key
        ],
        id = i.dataset.it;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        sel = sel === id ? '' : id;
        draw();
      }
      if (d && game().room[id]) {
        e.preventDefault();
        const o = game().room[id];
        sel = id;
        setGame(G.place(game(), id, o[0] + d[0], o[1] + d[1], Date.now()));
        draw();
        document.querySelector(`[data-it=${id}]`)?.focus();
      }
    }
  });
  $('pname').onchange = (e) => {
    setGame(Z.rename(game(), cur(), e.target.value, Date.now()));
    e.target.blur();
    side();
  };
  $('stash').onclick = () => {
    if (sel) {
      const id = sel;
      setGame(G.stash(game(), id, Date.now()));
      sel = '';
      draw();
      (document.querySelector(`[data-buy=${id}]`) || document.querySelector('[data-shop]')).focus({
        preventScroll: true,
      });
    }
  };
  $('pfeed').onclick = () => {
    const g = game(),
      i = cheap(g),
      k = cur(),
      now = Date.now();
    if (i < 0) return draw();
    const [n, ev] = Z.ateFish(G.feed(g, i, now), k, G.FISH[g.tank[i].f].p, now);
    setGame(n);
    ate(k, ev);
  };
  const ate = (k, ev, food = '') => {
    const z = Z.one(game(), k);
    snd.pop();
    snd.voice({ k, st: Z.stage(z), el: z.form });
    say(`${Z.nameOf(game(), k)}吃得很開心。`);
    draw();
    // 把食物端到面前，牠低頭吃
    if (food && crew().includes(k)) {
      halt(k);
      pose(k, 'sit', 'eat', 3000);
      $('fx').innerHTML =
        `<g class="serve" transform="translate(${pos[k] * 10 + 58} ${(yy[k] ?? row(k)) - 14})">${food}</g>`;
      setTimeout(() => {
        if (act[k] === 'eat') rest(k);
        document.querySelector('.serve')?.remove();
      }, 3000);
    }
    tell(ev);
  };
  $('tab-home').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset,
      n = Date.now();
    if ('bell' in d) {
      const L = away();
      arrive(L[Math.floor(Math.random() * L.length)], true);
    }
    if (d.card) dispatchEvent(new CustomEvent('dlk:card', { detail: d.card }));
    if (d.who) {
      who = d.who;
      if (scene !== who) {
        visit(who);
        if (shop === 'wall') shop = 'item';
        $('room').classList.remove('swap');
        void $('room').offsetWidth;
        $('room').classList.add('swap');
        const y = $('room').getBoundingClientRect().top;
        if (y < 70) scrollBy({ top: y - 90, behavior: 'smooth' });
      }
      draw();
    }
    if (d.buddy) {
      setGame(Z.setBuddy(game(), d.buddy, n));
      const z = Z.one(game(), d.buddy);
      snd.voice({ k: d.buddy, st: Z.stage(z), el: z.form });
      say(`${Z.nameOf(game(), d.buddy)}陪你出門。`, '打字、專心、釣魚都會看到牠，牠也會跟著長大。');
      draw();
    }
    if (d.snack) {
      const k = cur(),
        [x, ev] = Z.feedSnack(game(), k, d.snack, n);
      setGame({ ...x, fed: Math.min(n, x.fed + 288e5) });
      ate(k, ev);
    }
    if ('form' in d) {
      setGame(Z.setForm(game(), cur(), d.form, n));
      if (d.form) snd.evolve({ k: cur(), st: 3, el: d.form });
      draw();
    }
    if (d.lock) {
      shop = 'pal';
      shopUi();
      document
        .querySelector(`[data-buy=${d.lock}]`)
        ?.closest('.card')
        .scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
    if (d.meal) {
      const k = cur(),
        [x, ev] = Z.meal(game(), k, +d.meal, n);
      setGame(x);
      ate(k, ev, Y.MEALS[k][d.meal][2]);
    }
    if (d.shop) {
      shop = d.shop;
      shopUi();
    }
    if (d.coat) {
      setGame({ ...game(), coat: d.coat, t: n });
      draw();
    }
    if (d.buy) {
      const s = game();
      if (shop === 'item' && s.own.includes(d.buy)) setGame(G.stash(s, d.buy, n));
      else if (shop === 'wall' && s.walls.includes(d.buy)) setGame({ ...s, wall: d.buy, t: n });
      else {
        const [x, err] = G.buy(s, shop, d.buy, n);
        if (err) return say(err);
        setGame(x);
        if (shop === 'item' && SEAT[d.buy]) curio = d.buy;
        snd.coin();
        if (shop === 'pal') {
          who = d.buy;
          visit(who);
          scrollTo({ top: 0, behavior: 'smooth' });
          setTimeout(() => snd.voice({ k: d.buy, st: 0, el: '' }), 400);
        }
        say(
          shop === 'pal'
            ? `${G.PALS[d.buy].n}寶寶搬進來了，${Y.HOMES[d.buy]}開張！`
            : '買好了，已經放進房間，可以拖曳調整。',
          shop === 'pal' ? `限時測驗也多了一篇「${TALES[d.buy].zh.t}」可以打。` : '',
        );
      }
      draw();
      document.querySelector(`[data-buy=${d.buy}]`)?.focus({ preventScroll: true });
    }
  });
  setInterval(wander, 2600);
}
