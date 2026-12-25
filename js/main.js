// 進入點：分頁切換、錢包、通知、桌面版選單列。
import * as G from './game.js';
import { ls, game, setGame, onGame, onSync, runs, ready } from './store.js';
import * as snd from './audio.js';
import * as P from './practice.js';
import * as focus from './focus.js';
import * as fishing from './fish.js';
import * as home from './home.js';
import { fmt } from './timer.js';
import { icon } from './art.js';
import { animal, snack } from './animals.js';
import * as Z from './pets.js';
import { pass, starsOf } from './path.js';
import { postcard, noteOf, PLACES, TIMES } from './cards.js';
const $ = (i) => document.getElementById(i),
  TABS = ['type', 'focus', 'fish', 'home'];
let tab = '',
  tt;
export function say(m, sub = '') {
  $('toast').innerHTML = '';
  $('toast').append(
    Object.assign(document.createElement('b'), { textContent: m }),
    ...(sub ? [Object.assign(document.createElement('span'), { textContent: sub })] : []),
  );
  $('toast').hidden = false;
  clearTimeout(tt);
  tt = setTimeout(() => ($('toast').hidden = true), sub ? 9000 : 3500);
}
function show(t) {
  if (!TABS.includes(t)) t = 'type';
  if (tab === 'fish' && t !== 'fish') fishing.leave();
  tab = t;
  document.body.dataset.tab = t;
  for (const k of TABS) {
    $('tab-' + k).hidden = k !== t;
    document
      .querySelector(`[data-go=${k}]`)
      .setAttribute('aria-current', k === t ? 'page' : 'false');
  }
  ls.put('dlk-tab', t);
  setTimeout(party, 400);
  ({ type: P.shown, focus: focus.draw, fish: fishing.draw, home: home.draw })[t]();
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-go]');
  if (b) {
    show(b.dataset.go);
    scrollTo({ top: 0 });
  }
});
$('icoin').innerHTML = icon.coin;
$('ibait').innerHTML = icon.bait;
let last = null,
  was = '';
onGame((s) => {
  const z = Z.one(s, s.buddy),
    sig = [s.buddy, Z.stage(z), z.form, s.coat].join();
  if (sig !== was) {
    was = sig;
    snd.setPal({ k: s.buddy, st: Z.stage(z), el: z.form });
    P.newBuddy();
  }
  today(s);
  $('coin').textContent = s.coin;
  $('bait').textContent = s.bait;
  if (last !== null && s.coin > last) {
    $('wallet').classList.remove('pop');
    void $('wallet').offsetWidth;
    $('wallet').classList.add('pop');
  }
  last = s.coin;
});
addEventListener('dlk:done', (e) => {
  const now = Date.now(),
    r = e.detail.road,
    road =
      r === null || starsOf(e.detail.acc) < 1 ? '' : game().path[e.detail.l][r] ? 'again' : 'new',
    [b, extra] =
      e.detail.road === null
        ? [game(), 0]
        : pass(game(), e.detail.l, e.detail.road, e.detail.acc, now),
    [a, g] = G.practise(b, e.detail, now),
    [s, x] = Z.after(a, 'type', { ...g, acc: e.detail.acc, road, times: e.detail.times }, now);
  setGame(s);
  e.detail.reward = { ...g, coin: g.coin + x.bonus + extra };
  snd.coin();
  if (e.detail.acc >= 0.96) setTimeout(() => snd.voice(), 350);
  pets(x, 900);
});
// 今天的小任務：三件事，沒做完也不會怎樣
function today(s) {
  const q = Z.quests(s, Date.now()),
    left = q.filter((x) => !x.done).length;
  $('today').innerHTML =
    q
      .map(
        (x) =>
          `<button data-go="${x.tab}" class="${x.done ? 'ok' : ''}"><i style="width:${(x.have / x.need) * 100}%"></i><span>${x.n}</span><b>${x.done ? '完成' : `${x.have}／${x.need}`}</b></button>`,
      )
      .join('') +
    `<p class="note">${left ? '三件都做完會拿到神秘點心' : '今天都完成了，明天見'}。印章 ${s.stamps} 個，每 5 個多送三份點心。</p>`;
}
// 養成的好消息：掉點心用提示框，長大和變身才跳視窗。計時或打字中不打斷，先排隊
const line = [];
function pets(x, delay = 0) {
  const news = [];
  if (x.got?.length)
    news.push(
      `撿到${[...new Set(x.got)].map((e) => Z.POWERS[e].snack + (x.got.filter((y) => y === e).length > 1 ? '兩份' : '')).join('、')}`,
    );
  for (const e of x.ev || []) {
    if (e.quest) news.push(`「${e.quest}」完成，多 ${e.coin} 條小魚乾`);
    if (e.all)
      news.push(`今天的任務都做完了，送你${e.got.map((k) => Z.POWERS[k].snack).join('、')}`);
    if (e.grow === 1 || e.grow === 2 || e.form || e.card) line.push(e);
  }
  if (news.length)
    setTimeout(() => say(news[0], news.slice(1).join('。') + (news[1] ? '。' : '')), delay);
  setTimeout(party, delay + 600);
}
addEventListener('dlk:pets', (e) => pets(e.detail));
function party() {
  const typing = tab === 'type' && !P.resting();
  if (
    !line.length ||
    $('evo').open ||
    $('sdlg').open ||
    $('hi').open ||
    mini ||
    typing ||
    (focus.state().busy && tab !== 'home')
  )
    return;
  const e = line.shift();
  if (e.card) return openCard(e.card, true);
  const s = game(),
    k = e.k,
    n = Z.nameOf(s, k);
  $('evoart').innerHTML =
    `<svg viewBox="-70 -112 140 120" aria-hidden="true"><g class="old">${animal(k, { coat: s.coat, stage: e.form ? 2 : e.grow - 1, form: '' })}</g><g class="new">${animal(k, { coat: s.coat, stage: e.form ? 3 : e.grow, form: e.form || '' })}</g></svg>`;
  $('evot').textContent = e.form
    ? `${n}變成${Z.title(k, e.form)}了！`
    : `${n}長成${Z.STAGES[e.grow]}了`;
  $('evop').textContent = e.form
    ? `${Z.POWERS[e.form].d}。帶牠出門，${Z.POWERS[e.form].perk}。`
    : e.grow === 1
      ? '叫聲也變低了一點。'
      : '接下來吃點心，就會長出超能力。';
  $('evo').showModal();
  e.form
    ? snd.evolve({ k, st: 3, el: e.form })
    : (snd.chime(), setTimeout(() => snd.voice({ k, st: e.grow, el: '' }), 900));
}
// 明信片：剛寄到，或在小窩裡點開來看
function openCard(id, fresh) {
  const s = game(),
    c = s.cards[id];
  if (!c || $('evo').open) return;
  const [p, t] = id.split('-');
  $('evo').classList.add('post');
  $('evoart').innerHTML = postcard(id, { ...c, coat: s.coat });
  $('evot').textContent = fresh
    ? `${Z.nameOf(s, c.k)}從${PLACES[p][0]}寄來明信片`
    : `${PLACES[p][0]}的${TIMES[t]}`;
  $('evop').textContent = `「${noteOf(id)}」`;
  $('evon').textContent =
    `${Z.nameOf(s, c.k)}，${new Date(c.at).toLocaleDateString('zh-TW', { month: 'long', day: 'numeric' })}`;
  $('evo').showModal();
  if (fresh) snd.chime();
}
addEventListener('dlk:card', (e) => openCard(e.detail));
$('evoc').onclick = () => $('evo').close();
$('evo').addEventListener('close', () => {
  $('evo').classList.remove('post');
  $('evon').textContent = '';
  redraw();
  setTimeout(party, 300);
});
// 聲音
{
  const v = ls.get('dlk-vol') || {};
  if (v.v >= 0 && v.v <= 1) snd.vol.v = +v.v;
  for (const k of ['key', 'cat']) if (typeof v[k] === 'boolean') snd.vol[k] = v[k];
}
const vu = () => {
  $('snd').textContent = snd.vol.v ? '聲音' : '靜音中';
  $('vv').value = snd.vol.v * 100;
  $('vk').checked = snd.vol.key;
  $('vc').checked = snd.vol.cat;
  ls.put('dlk-vol', snd.vol);
};
$('snd').onclick = () => {
  $('sdlg').showModal();
};
$('vv').oninput = (e) => {
  snd.setVol({ v: e.target.value / 100 });
  vu();
};
$('vk').onchange = (e) => {
  snd.setVol({ key: e.target.checked });
  vu();
  if (e.target.checked) snd.keyTest();
};
$('vc').onchange = (e) => {
  snd.setVol({ cat: e.target.checked });
  vu();
};
$('ktest').onclick = () => {
  $('vk').checked = true;
  snd.setVol({ key: true });
  vu();
  snd.keyTest();
};
$('vtest').onclick = () => {
  snd.wake();
  snd.voice();
};
$('vclose').onclick = () => $('sdlg').close();
vu();
for (const k of ['pointerdown', 'keydown'])
  addEventListener(k, () => snd.wake(), { once: true, capture: true });
// 計時
let desk = null,
  trayT = '',
  wasBusy = false;
const redraw = () => ({ fish: fishing.draw, home: home.draw, focus: focus.draw })[tab]?.();
onSync(redraw);
const base = document.title;
function clock() {
  drawMini();
  focus.check();
  const s = focus.state(),
    on = s.t.st !== 'idle'; // 專心可能從選單列或另一個分頁開始，釣到一半要先收竿，不然餌會在專心時被吃掉
  if (s.busy !== wasBusy) {
    wasBusy = s.busy;
    if (s.busy) fishing.leave();
    if (tab === 'fish') fishing.draw();
  }
  const x = on ? `${s.name} ${fmt(s.left)}${s.t.st === 'paused' ? '（暫停）' : ''}` : '';
  $('pill').hidden = !on || tab === 'focus';
  $('pill').textContent = x;
  document.title = on ? `${fmt(s.left)} ${s.name}` : base;
  if (desk && x !== trayT) {
    trayT = x;
    desk.tray
      .set({
        icon: trayIcon,
        title: on ? fmt(s.left) : '',
        toolTip: x || '還沒開始',
        menu: [
          {
            label: on ? (s.t.st === 'run' ? '暫停' : '繼續') : '開始專心',
            click: () => {
              focus.toggle();
              trayT = ' ';
            },
          },
          { label: '打開視窗', click: () => desk.window.show() },
        ],
      })
      .catch(() => {
        desk = null;
      });
  }
}
$('pill').onclick = () => show('focus');
focus.onEvent({
  done(a, b) {
    say(a, b);
    if (dk?.notification && document.hidden) dk.notification.show({ body: a + b }).catch(() => {});
    if (tab === 'fish') fishing.draw();
    if (tab === 'home') home.draw();
  },
});
// 桌面版：在 Claude 桌面程式安裝後，倒數會出現在選單列
let dk = null;
const png = (sz, black) => {
    const c = document.createElement('canvas');
    c.width = c.height = sz;
    const x = c.getContext('2d'),
      k = sz / 64;
    if (!black) {
      x.fillStyle = '#e9e8e4';
      x.fillRect(0, 0, sz, sz);
    }
    x.fillStyle = black ? '#000' : '#1d1c1b';
    x.scale(k, k);
    x.beginPath();
    x.moveTo(12, 54);
    x.lineTo(13, 8);
    x.lineTo(26, 20);
    x.lineTo(38, 20);
    x.lineTo(51, 8);
    x.lineTo(52, 54);
    x.quadraticCurveTo(32, 62, 12, 54);
    x.fill();
    if (black) x.globalCompositeOperation = 'destination-out';
    else x.fillStyle = '#ff5a1f';
    for (const p of [23, 41]) {
      x.beginPath();
      x.ellipse(p, 36, 4, 5.5, 0, 0, 7);
      x.fill();
    }
    return c.toDataURL('image/png');
  },
  trayIcon = png(64, true);
(async () => {
  dk = await window.claude?.use?.('desktop');
  if (!dk) return;
  if (dk.fs || dk.tray) {
    dk.app?.dock?.setIcon(png(256)).catch(() => {});
    $('inst').hidden = false;
    $('inst').textContent = '倒數放上選單列';
    if (dk.window) {
      $('minib').hidden = false;
      if (ls.get('dlk-mini') === 1) setMini(true);
    }
    $('inst').onclick = async () => {
      desk = dk;
      trayT = ' ';
      clock();
      dk.permissions.request(['notifications']).catch(() => {});
      $('inst').hidden = true;
    };
    const p = await dk.permissions.state('menu-bar').catch(() => '');
    if (p === 'granted') {
      desk = dk;
      trayT = ' ';
      $('inst').hidden = true;
    }
    return;
  }
  // 還沒裝就給安裝鈕；已經裝了就給開啟鈕，Dock 點了沒反應時還有另一條路
  const offer = (st) => {
    const open = st === 'installed' && dk.install.open;
    $('inst').hidden = !(open || st === 'available');
    $('inst').textContent = open ? '打開 App' : '裝成桌面 App';
    $('inst').onclick = async () => {
      const r = await dk.install[open ? 'open' : 'request']().catch((e) => String(e.message || e));
      if (r === 'installed') offer(r);
      else if (r !== 'opened' && r !== 'cancelled')
        say(
          open ? 'App 沒有打開。' : 'App 沒有裝成功。',
          `請把 Claude 完全結束再重開，然後再試一次。（代碼：${r}）`,
        );
    };
  };
  offer(await dk.install?.state());
})().catch(() => {});
// ---- 小視窗：桌面 App 才有。設定視窗會讓頁面重新載入，所以先記下來，載入後再決定要畫哪一種 ----
let mini = false;
function drawMini() {
  if (!mini) return;
  const s = game(),
    f = focus.state(),
    rest = f.t.ph !== 'focus',
    run = f.t.st === 'run',
    key = [s.buddy, s.coat, s.zoo[s.buddy]?.form, s.zoo[s.buddy]?.xp, rest, run].join();
  if ($('mpet').dataset.key !== key) {
    $('mpet').dataset.key = key;
    $('mpet').innerHTML =
      `<svg viewBox="-60 -100 120 106" aria-hidden="true">${animal(s.buddy, { pose: run ? (rest ? 'sleep' : 'study') : 'sit', coat: s.coat, z: s.zoo[s.buddy] })}</svg>`;
  }
  $('mt').textContent = fmt(f.left);
  $('mph').textContent = f.name;
  $('mgo').textContent = run ? '暫停' : f.t.st === 'paused' ? '繼續' : '開始';
}
const setMini = (v) => {
  mini = v;
  ls.put('dlk-mini', v ? 1 : 0);
  document.body.classList.toggle('mini', v);
  drawMini();
};
async function shrink() {
  setMini(true);
  try {
    await dk.window.setOptions({
      alwaysOnTop: true,
      width: 280,
      height: 360,
      minWidth: 220,
      minHeight: 280,
    });
  } catch {
    // 不允許浮在最上層時，至少把視窗縮小
    await dk.window
      .place({ anchor: 'bottom_right', margin: 24, width: 280, height: 360 })
      .catch(() => {});
  }
}
async function expand() {
  setMini(false);
  show(tab);
  await dk?.window.setOptions({ width: 1200, height: 860 }).catch(() => {});
  await dk?.window.place({ anchor: 'center', width: 1200, height: 860 }).catch(() => {});
}
$('minib').onclick = shrink;
$('mbig').onclick = expand;
$('mgo').onclick = () => {
  focus.toggle();
  drawMini();
};
$('mpet').onclick = () => {
  snd.wake();
  snd.voice();
  $('mpet').classList.remove('hop');
  void $('mpet').offsetWidth;
  $('mpet').classList.add('hop');
};
// ---- 初次見面 ----
function hello() {
  const face = () => {
    const s = game();
    $('hiart').innerHTML =
      `<svg viewBox="-60 -72 120 78" aria-hidden="true">${animal('cat', { stage: 0, coat: s.coat })}</svg>`;
    $('hicoat').innerHTML = Object.entries(G.COATS)
      .map(
        ([c, x]) =>
          `<button data-hc="${c}" aria-pressed="${s.coat === c}" aria-label="${x.n}"><i style="background:${x.f}"></i></button>`,
      )
      .join('');
  };
  face();
  $('hiname').value = game().name;
  $('hi').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.hc) {
      setGame({ ...game(), coat: b.dataset.hc, t: Math.max(Date.now(), game().t + 1) });
      face();
      $('hicoat').querySelector(`[data-hc=${b.dataset.hc}]`).focus();
    }
    if (b.dataset.lv) {
      setGame(Z.rename(game(), 'cat', $('hiname').value, Date.now()));
      $('hi').close();
      show('type');
      P.begin1(b.dataset.lv);
      snd.wake();
      snd.voice();
    }
  };
  $('hi').showModal();
}
focus.init();
fishing.init(say);
home.init(say);
setInterval(clock, 250);
const start = (d) => {
  P.boot(d?.cfg);
  show(d?.tab || ls.get('dlk-tab') || 'type');
  clock();
};
window.claude?.hot?.snapshot(() => ({ cfg: P.snapshot(), tab }));
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data);
// 確定雲端沒有舊進度才發新手禮，避免換電腦重複領；離線時等連上線再發
ready.then(() => {
  const [s, g] = G.welcome(game(), runs.length, Date.now());
  if (g) {
    setGame(s);
    // 1.0 就來過的人不用再自我介紹
    if (!runs.length) hello();
  }
  if (g && !$('hi').open) {
    say(`先送你 ${g} 條小魚乾和 2 份魚餌。`, '小窩裡還有三份點心，先去餵墨墨一口吧。');
  }
  redraw();
});
