// 專心頁：番茄鐘。時間到由 main.js 每 250ms 檢查，分頁在背景也準。
import * as T from './timer.js';
import * as G from './game.js';
import { ls, cell, game, setGame } from './store.js';
import * as snd from './audio.js';
import { item, keepFocus } from './art.js';
import { animal } from './animals.js';
import * as Z from './pets.js';
import { travel } from './cards.js';
const $ = (i) => document.getElementById(i),
  E = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt() + ';');
let cfg = T.cfgOk(ls.get('dlk-tcfg')),
  box = cell('dlk-timer', (x) => T.mend(x, Date.now())),
  t = box.read() || T.init(),
  amb = ls.get('dlk-amb'),
  hooks = {};
if (!Object.hasOwn(snd.AMB, amb)) amb = 'none';
// 背景音只由按下開始的那個分頁播放，兩個分頁才不會疊在一起
let player = !document.hidden;
const NM = { focus: '專心', short: '短休息', long: '長休息' },
  save = () => box.write(t);
// 計時狀態由所有分頁共用：動作之前先看別的分頁有沒有按過
function refresh() {
  const n = box.read();
  if (n && n !== t) {
    t = n;
    player = false;
    if (t.st === 'idle') cfg = T.cfgOk(ls.get('dlk-tcfg'));
    draw();
  }
}
export const state = () => ({
  t,
  left: T.left(t, cfg, Date.now()),
  name: NM[t.ph],
  busy: t.st !== 'idle' && t.ph === 'focus',
});
export const onEvent = (h) => (hooks = h);
function pay(min, full, at) {
  const [s, g] = G.focusDone(game(), min, full, Date.now(), at);
  const [n, x] = Z.after(s, 'focus', { coin: g.coin, min, full }, Date.now());
  const [m, card] = g.coin ? travel(n, min, full, Date.now()) : [n, null];
  if (card) x.ev = [...x.ev, { card }];
  setGame(m);
  if (g.coin) setTimeout(() => dispatchEvent(new CustomEvent('dlk:pets', { detail: x })), 1200);
  return { ...g, coin: g.coin + x.bonus };
}
export function check() {
  refresh();
  const end = t.end,
    [n, d] = T.tick(t, cfg, Date.now());
  if (d) {
    t = n;
    save();
    snd.wake();
    snd.chime();
    if (d.ph === 'focus') {
      const g = pay(d.min, true, end);
      setTimeout(() => snd.voice(), 1000);
      if (g.coin)
        hooks.done?.(
          `專心 ${d.min} 分鐘完成，獲得 ${g.coin} 條小魚乾${g.bait ? `、${g.bait} 份魚餌` : ''}。`,
          '休息一下，可以去釣魚或回小窩看看。',
        );
    } else hooks.done?.('休息結束。', '準備好就開始下一輪，不急。');
    draw();
  }
  paint();
  sound();
  return !!d;
}
const sound = () => {
  const want =
    player &&
    t.st === 'run' &&
    t.ph === 'focus' &&
    (amb !== 'record' || game().own.includes('record'))
      ? amb
      : 'none';
  snd.ambient(want);
};
// 剛好時間到才按下按鈕（例如電腦剛醒來）：先結算那一輪，不把這一下當成暫停或提早結束
export function toggle() {
  snd.wake();
  if (check()) return;
  const n = Date.now();
  player = true;
  t = t.st === 'run' ? T.pause(t, n) : T.start(t, cfg, n);
  save();
  draw();
  sound();
}
function end() {
  if (check()) return;
  const m = T.spent(t, Date.now()) / 6e4;
  if (t.ph === 'focus' && t.st !== 'idle') {
    const g = pay(m, false);
    hooks.done?.(
      m >= 5
        ? `這次專心了 ${Math.floor(m)} 分鐘，先給 ${g.coin} 條小魚乾。`
        : '先停在這裡，沒關係。',
      m >= 5 ? '' : '滿五分鐘才會記錄喔。',
    );
  }
  t = T.stop(t);
  save();
  draw();
  sound();
}
function skip() {
  if (check()) return;
  t = { ...T.init(), round: t.round };
  save();
  draw();
  sound();
}
function paint() {
  const l = T.left(t, cfg, Date.now()),
    L = t.st === 'idle' ? 1 : t.len;
  $('ft').textContent = T.fmt(l);
  $('fring').style.width = (t.st === 'idle' ? 0 : (1 - l / L) * 100) + '%';
}
function scene() {
  const h = new Date().getHours(),
    nt = h < 6 || h >= 18,
    s = game(),
    rest = t.ph !== 'focus',
    on = t.st === 'run';
  return `<svg viewBox="0 0 800 330" role="img" aria-label="${E(Z.nameOf(s, s.buddy))}在書桌前陪你"><rect width="800" height="330" fill="${nt ? '#2a2d31' : '#d8d4cb'}"/><rect y="262" width="800" height="68" fill="${nt ? '#3b322b' : '#b9a489'}"/><g transform="translate(600 112) scale(1.150)">${item('window')}</g><g transform="translate(130 262)">${item('plant')}</g>
<g transform="translate(400 222) scale(1.350)" class="${on ? 'nod' : ''}">${animal(s.buddy, { pose: rest ? 'sleep' : 'study', coat: s.coat, z: s.zoo[s.buddy] })}</g><rect x="262" y="218" width="296" height="13" rx="4" fill="#8a6446"/><path d="M284 231v76M536 231v76" stroke="#5f4431" stroke-width="9"/>
<path d="M352 214q24-10 48 0 24-10 48 0v5h-96z" fill="#fbf8f0"/><path d="M400 214v5" stroke="#b9b3a6" stroke-width="2"/><rect x="486" y="194" width="22" height="24" rx="4" fill="#ff5a1f"/><path d="M508 200q11 0 9 8-2 6-9 5" stroke="#ff5a1f" stroke-width="4" fill="none"/>${on ? '<path class="steam" d="M493 188q-5-8 0-15t0-14M501 188q5-8 0-15" stroke="#fff" stroke-width="2" fill="none" opacity=".6"/>' : ''}
<path d="M300 218V168l26-24" stroke="#1d1c1b" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M318 132l26 18-6 12-32-18z" fill="#f2c46d"/>${on && !rest ? '<path d="M308 146l34 18 60 54H290z" fill="#ffe7ad" opacity=".2"/>' : ''}${Z.home(
    s,
  )
    .filter((k) => k !== s.buddy)
    .slice(0, 1)
    .map(
      (k) =>
        `<g transform="translate(690 306)">${animal(k, { pose: rest ? 'sit' : 'sleep', coat: s.coat, z: s.zoo[k] })}</g>`,
    )
    .join('')}</svg>`;
}
function week() {
  const D = [...Array(7)].map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - 6 + i);
      return d;
    }),
    v = D.map((d) =>
      game()
        .focus.filter((f) => G.day(f.at) === G.day(d))
        .reduce((a, f) => a + f.min, 0),
    ),
    m = Math.max(60, ...v);
  $('fweek').innerHTML = D.map(
    (d, i) =>
      `<div><span>${v[i] || ''}</span><i style="height:${(v[i] / m) * 90}px" class="${i === 6 ? 'td' : ''}"></i><small>${i === 6 ? '今天' : '日一二三四五六'[d.getDay()]}</small></div>`,
  ).join('');
  $('fsum').textContent = `這七天專心 ${v.reduce((a, b) => a + b, 0)} 分鐘`;
}
export function draw() {
  $('fscene').innerHTML = scene();
  $('fph').textContent =
    NM[t.ph] + (t.ph === 'focus' ? `，第 ${(t.round % cfg.every) + 1} 輪，共 ${cfg.every} 輪` : '');
  $('fgo').textContent =
    t.st === 'run'
      ? '暫停'
      : t.st === 'paused'
        ? '繼續'
        : t.ph === 'focus'
          ? '開始專心'
          : '開始休息';
  $('fend').hidden = t.st === 'idle' || t.ph !== 'focus';
  $('fskip').hidden = t.ph === 'focus';
  document.querySelectorAll('[data-pre]').forEach((b) => {
    b.setAttribute('aria-pressed', b.dataset.pre === `${cfg.focus},${cfg.short}`);
    b.disabled = t.st !== 'idle';
  });
  for (const k of ['focus', 'short', 'long', 'every']) {
    const e = $('t' + k);
    if (document.activeElement !== e) e.value = cfg[k];
    e.disabled = t.st !== 'idle';
  }
  keepFocus(
    $('famb'),
    () =>
      ($('famb').innerHTML = Object.entries(snd.AMB)
        .map(([k, n]) =>
          k === 'record' && !game().own.includes('record')
            ? `<button disabled title="買了唱片機才會解鎖">${n}（未解鎖）</button>`
            : `<button data-amb="${k}" aria-pressed="${k === amb}">${n}</button>`,
        )
        .join('')),
  );
  week();
  paint();
}
export function init() {
  $('fgo').onclick = toggle;
  $('fend').onclick = end;
  $('fskip').onclick = skip;
  $('fnote').value = ls.get('dlk-fnote') || '';
  $('fnote').oninput = (e) => ls.put('dlk-fnote', e.target.value);
  $('tab-focus').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.pre) {
      const [f, s] = b.dataset.pre.split(',').map(Number);
      cfg = { ...cfg, focus: f, short: s };
      ls.put('dlk-tcfg', cfg);
      draw();
    }
    if (b.dataset.amb) {
      amb = b.dataset.amb;
      ls.put('dlk-amb', amb);
      snd.wake();
      player = true;
      draw();
      sound();
    }
  });
  for (const k of ['focus', 'short', 'long', 'every'])
    $('t' + k).onchange = (e) => {
      cfg = T.cfgOk({ ...cfg, [k]: e.target.value });
      ls.put('dlk-tcfg', cfg);
      e.target.value = cfg[k];
      draw();
    };
  draw();
}
