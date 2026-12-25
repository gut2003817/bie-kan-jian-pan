// 釣魚頁：拋竿 → 等 → 咬餌時按 → 收線對準三次。空手也不扣好感，純粹放鬆。
import * as G from './game.js';
import { game, setGame } from './store.js';
import * as snd from './audio.js';
import { fish, sky, keepFocus } from './art.js';
import { animal } from './animals.js';
import * as Z from './pets.js';
import { EATS_FISH } from './yards.js';
// 帶出門的那隻不吃魚的話，就餵給家裡的貓
const eater = (g) => (EATS_FISH.includes(g.buddy) ? g.buddy : 'cat');
import * as focus from './focus.js';
const $ = (i) => document.getElementById(i),
  E = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt() + ';');
let st = 'idle',
  tm,
  c = null,
  hit = 0,
  miss = 0,
  t0 = 0,
  z = [0.4, 0.6],
  raf,
  msg = '';
const wide = () =>
    c
      ? Math.max(0.13, 0.27 - G.FISH[c.f].p * 0.0025) + (Z.buddyForm(game()) === 'tide' ? 0.05 : 0)
      : 0.25,
  newZone = () => {
    const w = wide(),
      a = 0.08 + Math.random() * (0.84 - w);
    z = [a, a + w];
  },
  pos = () => {
    const v = 0.55 + hit * 0.12,
      x = (((performance.now() - t0) / 1e3) * v) % 2;
    return x < 1 ? x : 2 - x;
  };
function scene() {
  const h = new Date().getHours() + new Date().getMinutes() / 60,
    [a, b] = sky(h),
    nt = h < 5 || h >= 18.5,
    W = nt ? ['#1f3440', '#16252e'] : h >= 16.5 ? ['#a8695a', '#5a5560'] : ['#7fb0b3', '#4f8489'];
  return `<svg viewBox="0 0 800 380" role="img" aria-label="湖邊"><defs><linearGradient id="sk" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><linearGradient id="wt" x2="0" y2="1"><stop stop-color="${W[0]}"/><stop offset="1" stop-color="${W[1]}"/></linearGradient></defs><rect width="800" height="220" fill="url(#sk)"/>${nt ? '<circle cx="610" cy="66" r="26" fill="#f4e9c0"/><path d="M90 50h.1M190 90h.1M330 40h.1M450 84h.1M520 36h.1M720 120h.1M250 30h.1" stroke="#fff" stroke-width="3.500" stroke-linecap="round" opacity=".8"/>' : `<circle cx="610" cy="${h > 16 ? 168 : 76}" r="32" fill="#ffd98a"/>`}
<path d="M0 220V160q90-60 190-10 90-80 210-14 120-60 210 6 90-40 190 6v72z" fill="${nt ? '#24323a' : '#8fada4'}"/><path d="M0 220v-34q140-34 260 4 150-40 300 0 130-26 240 4v26z" fill="${nt ? '#1a262c' : '#6b8f83'}"/><rect y="218" width="800" height="162" fill="url(#wt)"/><path class="rip" d="M430 262h70M560 300h110M380 336h60M640 250h50M500 350h80" stroke="#fff" stroke-opacity=".28" stroke-width="3" stroke-linecap="round"/>${nt ? '<path d="M590 240h40M582 256h54M596 272h28" stroke="#f4e9c0" stroke-opacity=".5" stroke-width="4" stroke-linecap="round"/>' : ''}
<path d="M0 262H262v14H0z" fill="#8a6446"/><path d="M0 276H262v7H0z" fill="#5f4431"/><path d="M60 283v70M150 283v60M240 283v50" stroke="#5f4431" stroke-width="10"/><g transform="translate(178 262) scale(1.500)">${animal(game().buddy, { coat: game().coat, z: game().zoo[game().buddy] })}</g><g id="rod" class="${st}"><path d="M206 226L372 126" stroke="#3a2a1e" stroke-width="5" stroke-linecap="round"/>${st === 'idle' || st === 'got' ? '<path d="M372 126v40" stroke="#fff" stroke-width="1.500" opacity=".7"/>' : '<path d="M372 126Q440 170 470 282" stroke="#fff" stroke-width="1.500" fill="none" opacity=".8"/>'}</g>${st === 'wait' || st === 'bite' || st === 'reel' ? `<g transform="translate(470 284)"><g class="bob ${st}"><ellipse cy="5" rx="${st === 'bite' ? 34 : 18}" ry="5" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2"/><path d="M-7 0a7 7 0 0 1 14 0z" fill="#ff5a1f"/><path d="M-7 0a7 7 0 0 0 14 0z" fill="#fff"/></g></g>` : ''}${st === 'got' && c ? `<g transform="translate(372 196) rotate(-70) scale(1.300)">${fish(c.f)}</g>` : ''}</svg>`;
}
function go(s, m) {
  st = s;
  if (m !== undefined) msg = m;
  draw();
}
function wait() {
  clearTimeout(tm);
  tm = setTimeout(
    () => {
      if (st !== 'wait') return;
      snd.splash();
      go('bite', '有東西！快按！');
      tm = setTimeout(() => {
        if (st === 'bite') {
          setGame(G.lose(game(), Date.now()));
          go('idle', '牠把餌吃掉就走了。很有禮貌，但沒有留下名字。');
        }
      }, 1300);
    },
    2200 + Math.random() * 5200,
  );
}
export function act() {
  snd.wake();
  if (focus.state().busy) return;
  if (st === 'idle' || st === 'got') {
    if (!game().bait) {
      go('idle', '沒有魚餌了。打一篇文章，或專心一輪就有。');
      return;
    }
    c = null;
    snd.cast();
    go('wait', '等浮標動，先看看風景。');
    wait();
  } else if (st === 'wait') {
    clearTimeout(tm);
    go('idle', '太早收竿了，魚餌還在，再來一次。');
  } else if (st === 'bite') {
    clearTimeout(tm);
    c = G.roll(Math.random, new Date().getHours());
    hit = miss = 0;
    t0 = performance.now();
    newZone();
    snd.splash(true);
    go('reel', '指針進到橘色區塊時按，成功三次就上岸。');
    loop();
  } else if (st === 'reel') {
    const p = pos();
    if (p >= z[0] && p <= z[1]) {
      hit++;
      snd.tick();
      if (hit >= 3) {
        cancelAnimationFrame(raf);
        const [s, o] = G.land(game(), c, Date.now());
        const [n, x] = Z.after(s, 'fish', {}, Date.now());
        setGame(n);
        setTimeout(() => dispatchEvent(new CustomEvent('dlk:pets', { detail: x })), 900);
        snd.splash(true);
        setTimeout(() => {
          snd.coin();
          if (o.first) snd.voice();
        }, 250);
        const F = G.FISH[c.f];
        go(
          'got',
          `${o.first ? '第一次遇到！' : ''}${F.n}${c.kg ? `，${c.kg < 1 ? Math.round(c.kg * 1e3) + ' 公克' : c.kg + ' 公斤'}` : ''}。${F.d ? F.d + '。' : ''}${o.coin ? `換到 ${o.coin} 條小魚乾。` : '放進魚簍了，可以賣掉或餵動物。'}`,
        );
        return;
      }
    } else {
      miss++;
      snd.wrong();
      if (miss >= 3) {
        cancelAnimationFrame(raf);
        setGame(G.lose(game(), Date.now()));
        go('idle', '線鬆掉了，牠游走了。下次會更好。');
        return;
      }
    }
    t0 = performance.now() - Math.random() * 400;
    newZone();
    bar();
  }
}
const bar = () => {
  $('rzone').style.left = z[0] * 100 + '%';
  $('rzone').style.width = (z[1] - z[0]) * 100 + '%';
  $('rhit').textContent = `成功 ${hit}／3　失誤 ${miss}／3`;
};
function loop() {
  if (st !== 'reel') return;
  $('rpin').style.left = pos() * 100 + '%';
  raf = requestAnimationFrame(loop);
}
export function leave() {
  clearTimeout(tm);
  cancelAnimationFrame(raf);
  if (st !== 'got') st = 'idle';
  msg = '';
}
// 瀏覽器分頁切到背景時計時器會變慢，咬餌那一秒根本來不及按，所以先收竿、不扣魚餌
export function rest() {
  if (st === 'wait' || st === 'bite') {
    leave();
    go('idle', '你離開了一下，先幫你收竿，魚餌還在。');
  }
}
export function draw() {
  const g = game(),
    b = focus.state().busy;
  $('fishsc').innerHTML = scene();
  $('reel').hidden = st !== 'reel';
  if (st === 'reel') bar();
  $('cast').disabled = b;
  $('cast').textContent = b
    ? '專心結束後再來'
    : { idle: '拋竿', got: '再拋一次', wait: '收竿', bite: '拉！', reel: '收線' }[st];
  $('cast').classList.toggle('hot', st === 'bite');
  $('fmsg').textContent = b
    ? '現在是專心時間，魚會等你的。'
    : msg ||
      (g.bait
        ? `還有 ${g.bait} 份魚餌。按按鈕或空白鍵拋竿。`
        : '沒有魚餌了。打一篇文章，或專心一輪就有。');
  keepFocus(
    $('bag'),
    () =>
      ($('bag').innerHTML = g.tank.length
        ? g.tank
            .map(
              (f, i) =>
                `<div class="card"><svg viewBox="-40 -26 80 52" aria-hidden="true">${fish(f.f)}</svg><b>${G.FISH[f.f].n}</b><small>${f.kg < 1 ? Math.round(f.kg * 1e3) + ' 公克' : f.kg + ' 公斤'}</small><div class="two"><button data-feed="${i}">餵${E(Z.nameOf(g, eater(g)))}</button><button data-sell="${i}">賣 ${Z.price(g, G.FISH[f.f].p)}</button></div></div>`,
            )
            .join('')
        : '<p class="note">魚簍是空的。</p>'),
  );
  const all = Object.entries(G.FISH);
  $('dexn').textContent = `${Object.keys(g.dex).length}／${all.length}`;
  $('dex').innerHTML = all
    .map(([k, f]) => {
      const o = g.dex[k];
      return `<div class="card ${o ? '' : 'no'}"><svg viewBox="-40 -26 80 52" aria-hidden="true">${fish(k)}</svg><b>${o ? f.n : '還沒遇到'}</b><small>${o ? (o.max ? `最大 ${o.max < 1 ? Math.round(o.max * 1e3) + ' 公克' : o.max + ' 公斤'}，` : '') + `共 ${o.n} 次` : f.t === 'night' ? '晚上才有' : f.t === 'day' ? '白天才有' : '再等等'}</small></div>`;
    })
    .join('');
}
export function init(say) {
  $('cast').onclick = act;
  $('fishsc').onclick = () => {
    if (st === 'bite' || st === 'reel') act();
  };
  $('bag').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const n = Date.now(),
      i = +(b.dataset.feed ?? b.dataset.sell);
    if (!game().tank[i]) return draw();
    if (b.dataset.feed) {
      const g = game(),
        [s, ev] = Z.ateFish(G.feed(g, i, n), eater(g), G.FISH[g.tank[i].f].p, n);
      setGame(s);
      snd.voice();
      say(`${Z.nameOf(s, eater(g))}吃得很開心。`);
      dispatchEvent(new CustomEvent('dlk:pets', { detail: { got: [], ev } }));
    } else {
      setGame(G.sell(game(), i, n));
      snd.coin();
    }
    draw();
    if (!$('bag').contains(document.activeElement)) $('cast').focus({ preventScroll: true });
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) rest();
  });
  addEventListener('keydown', (e) => {
    if (
      document.body.dataset.tab !== 'fish' ||
      e.code !== 'Space' ||
      e.repeat ||
      e.target.matches('input,textarea,select') ||
      (e.target.matches('button') && e.target.id !== 'cast') ||
      document.querySelector('dialog[open]')
    )
      return;
    e.preventDefault();
    act();
  });
  addEventListener('keyup', (e) => {
    if (document.body.dataset.tab === 'fish' && e.code === 'Space' && e.target.id === 'cast')
      e.preventDefault();
  });
}
