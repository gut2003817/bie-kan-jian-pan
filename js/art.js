// 全部手繪 SVG。生物以腳底中心為原點，臉朝右。
import { FISH } from './game.js';
const OR = '#ff5a1f';
export function fish(id) {
  const F = FISH[id],
    c = F.c,
    d = '#1d1c1b';
  if (id === 'boot')
    return `<path d="M-14-22H6v18q18 2 20 14v6h-40z" fill="${c}"/><path d="M-14 11h40v6h-40z" fill="${d}"/><path d="M-14-16H6" stroke="#cbb399" stroke-width="3"/>`;
  if (id === 'usb')
    return `<rect x="-26" y="-9" width="36" height="18" rx="4" fill="${c}"/><rect x="10" y="-6" width="14" height="12" fill="#c9c7c1"/><path d="M14-3h3v2h-3zM14 2h3v2h-3z" fill="${d}"/><path d="M-20 16q4 5 0 8-4-3 0-8zM0 14q4 5 0 8-4-3 0-8z" fill="#7fb4c9"/>`;
  if (id === 'key')
    return `<rect x="-18" y="-16" width="36" height="36" rx="7" fill="#b7b3a9"/><rect x="-18" y="-20" width="36" height="35" rx="7" fill="${c}"/><text x="0" y="4" text-anchor="middle" font-size="20" font-weight="700" fill="${d}">ㄅ</text>`;
  if (id === 'bottle')
    return `<path d="M-26-9H6q4-5 14-5v20Q10 6 6 9h-32q-5-9 0-18z" fill="${c}" opacity=".75"/><rect x="20" y="-5" width="8" height="8" fill="#a77b52"/><rect x="-18" y="-5" width="18" height="10" rx="2" fill="#f6efdc"/>`;
  const L = id === 'eel' || id === 'loach';
  if (L)
    return `<path d="M-30 6Q-16-14 0 0T28-4" fill="none" stroke="${c}" stroke-width="${id === 'eel' ? 11 : 8}" stroke-linecap="round"/><circle cx="27" cy="-6" r="1.800" fill="#fff"/>`;
  const h =
    {
      carp: 14,
      bighead: 17,
      tilapia: 15,
      crucian: 14,
      culter: 10,
      chub: 7,
      ayu: 8,
      bass: 12,
      moon: 16,
      salmon: 10,
    }[id] || 12;
  return `<path d="M-20 0L-34-${h * 0.8}q5 ${h * 0.8} 0 ${h * 1.6}z" fill="${c}"/><path d="M-24 0Q-4-${h * 1.35} 20-${h * 0.3} 28 0 20 ${h * 0.3} -4 ${h * 1.35} -24 0z" fill="${c}"/><path d="M-4-${h * 0.8}q6-${h * 0.6} 12 1z" fill="${c}"/><path d="M-20 ${h * 0.12}Q-2 ${h * 1.2} 19 ${h * 0.3} 0 ${h * 0.5}-20 ${h * 0.12}z" fill="#fff" opacity=".35"/>${id === 'salmon' ? '<path d="M-10-5v9M-3-6v11M4-6v11" stroke="#7a3f3c" stroke-width="2.500" opacity=".6"/>' : ''}${id === 'moon' ? '<circle cx="-3" cy="-3" r="4" fill="#fff" opacity=".8"/>' : ''}<circle cx="16" cy="-2" r="2.200" fill="${d}"/>`;
}
export const sky = (h) =>
  h >= 6 && h < 16.5
    ? ['#a9cfd6', '#e6eee6']
    : h >= 16.5 && h < 18.5
      ? ['#e0885e', '#f3cfa0']
      : h >= 5 && h < 6
        ? ['#7f8fa8', '#e8bfa0']
        : ['#1c2530', '#3a4a58'];
const P = '#fbf8f0',
  I = '#1d1c1b';
export function item(id, s = {}) {
  const n = s.now || new Date(),
    hr = n.getHours() + n.getMinutes() / 60;
  switch (id) {
    case 'cushion':
      return `<ellipse cx="0" cy="-7" rx="52" ry="11" fill="#b5492a"/><ellipse cx="0" cy="-12" rx="50" ry="10" fill="${OR}"/><circle cx="0" cy="-12" r="2.500" fill="#b5492a"/>`;
    case 'yarn':
      return `<circle cx="0" cy="-13" r="13" fill="#c94f3d"/><path d="M-11-18Q0-8 11-18M-12-11Q0-2 11-8M-6-25Q4-14 2-1" stroke="#f0a08c" stroke-width="1.800" fill="none"/><path d="M10-4q14 6 24 3" stroke="#c94f3d" stroke-width="2" fill="none"/>`;
    case 'plant':
      return `<path d="M0-26Q-6-60-2-92M0-30Q14-58 26-70M0-30Q-16-54-28-62" stroke="#35664a" stroke-width="3" fill="none"/><path d="M-2-92q-22-2-20-24 24-2 26 10 0 10-6 14zM26-70q-6-20 12-28 14 16 2 28-6 4-14 0zM-28-62q-20 4-24-14 16-12 26-2 4 8-2 16z" fill="#4b8a62"/><path d="M-2-92l-12-16M26-70l9-18M-28-62l-14-10" stroke="#35664a" stroke-width="1.500"/><path d="M-18-28h36l-5 28h-26z" fill="${P}"/><path d="M-18-28h36l-1 6h-34z" fill="#dcd5c5"/>`;
    case 'lamp':
      return `<path d="M0-4V-150" stroke="${I}" stroke-width="4"/><ellipse cx="0" cy="-3" rx="20" ry="4" fill="${I}"/><path d="M-60 0L-24-140H24L60 0z" fill="#ffe7ad" opacity=".22"/><path d="M-18-182h36l14 44h-64z" fill="#f2c46d"/>`;
    case 'tank':
      return `<rect x="-66" y="-30" width="132" height="30" rx="3" fill="#7d5c43"/><rect x="-62" y="-106" width="124" height="78" rx="6" fill="#9cc9cc" opacity=".85"/><path d="M-62-94H62" stroke="#fff" stroke-width="2" opacity=".6"/><path d="M-44-30q-8-20 2-36M-36-30q8-14 0-26M46-30q6-20-2-32" stroke="#3f7a5c" stroke-width="4" fill="none" stroke-linecap="round"/>${(
        s.tank || []
      )
        .slice(-4)
        .map(
          (f, i) =>
            `<g class="swim s${i}"><g transform="translate(${[-22, 20, -8, 30][i]} ${[-78, -62, -46, -84][i]}) scale(${i % 2 ? -0.6 : 0.6} .6)">${fish(f.f)}</g></g>`,
        )
        .join(
          '',
        )}<rect x="-62" y="-106" width="124" height="78" rx="6" fill="none" stroke="#fff" stroke-width="3" opacity=".7"/>`;
    case 'shelf':
      return `<rect x="-52" y="-170" width="104" height="170" rx="4" fill="#8a6446"/>${[
        -162, -110, -58,
      ]
        .map(
          (y, r) =>
            `<rect x="-45" y="${y}" width="90" height="44" fill="#5f4431"/>${[0, 1, 2, 3, 4, 5]
              .slice(0, 5 + (r % 2))
              .map(
                (i) =>
                  `<rect x="${-42 + i * 13}" y="${y + 8 + ((i * 5) % 9)}" width="10" height="${36 - ((i * 5) % 9)}" fill="${[OR, P, '#5d7f78', '#d9a94a', '#b9b3a6', '#a6462f'][(i + r * 2) % 6]}"/>`,
              )
              .join('')}`,
        )
        .join('')}`;
    case 'record':
      return `<rect x="-44" y="-52" width="88" height="6" fill="#5f4431"/><path d="M-36-46v46M36-46v46" stroke="#5f4431" stroke-width="5"/><rect x="-40" y="-72" width="80" height="20" rx="4" fill="#b5492a"/><ellipse cx="-8" cy="-74" rx="28" ry="7" fill="${I}"/><ellipse cx="-8" cy="-74" rx="8" ry="2" fill="${OR}"/><path d="M28-74V-90L8-78" stroke="#dcd5c5" stroke-width="3" fill="none"/>`;
    case 'tower':
      return `<path d="M-24 0V-100M22 0V-160" stroke="#c9ab7c" stroke-width="13"/><path d="M-24-10h.1M22-10h.1" /><rect x="-52" y="-108" width="58" height="10" rx="5" fill="#8a6446"/><rect x="-8" y="-168" width="62" height="10" rx="5" fill="#8a6446"/><rect x="-46" y="-8" width="92" height="8" rx="4" fill="#8a6446"/><path d="M-42-98v26" stroke="${I}" stroke-width="1.500"/><circle cx="-42" cy="-68" r="6" fill="${OR}"/>`;
    case 'sofa':
      return `<path d="M-88-14V0M88-14V0" stroke="${I}" stroke-width="6"/><rect x="-94" y="-88" width="188" height="66" rx="18" fill="#54736d"/><rect x="-84" y="-48" width="168" height="36" rx="10" fill="#6b8d86"/><path d="M0-46v32" stroke="#54736d" stroke-width="2.500"/><rect x="-106" y="-58" width="26" height="48" rx="12" fill="#486560"/><rect x="80" y="-58" width="26" height="48" rx="12" fill="#486560"/><rect x="-66" y="-68" width="34" height="28" rx="6" fill="#f2c46d" transform="rotate(-9 -49 -54)"/>`;
    case 'window': {
      const [a, b] = sky(hr),
        nt = hr < 5 || hr >= 18.5;
      return `<rect x="-72" y="-58" width="144" height="116" rx="4" fill="${P}"/><rect x="-64" y="-50" width="128" height="100" fill="${a}"/><rect x="-64" y="0" width="128" height="50" fill="${b}"/>${nt ? `<circle cx="32" cy="-24" r="11" fill="#f4e9c0"/><path d="M-44-30h.1M-20-14h.1M4-36h.1M-34 4h.1" stroke="#fff" stroke-width="3" stroke-linecap="round"/>` : `<circle cx="30" cy="${hr > 16 ? -2 : -24}" r="13" fill="#ffd98a"/>`}<path d="M-64 50V26l16-10 14 8 12-20 16 12v14l14-8 16 12 14-14 26 18v12z" fill="${nt ? '#11171e' : '#7a9a93'}"/><path d="M0-50V50M-64 0H64" stroke="${P}" stroke-width="5"/><rect x="-80" y="56" width="160" height="9" rx="3" fill="${P}"/>`;
    }
    case 'frame':
      return `<rect x="-38" y="-30" width="76" height="60" fill="${I}"/><rect x="-32" y="-24" width="64" height="48" fill="#efe3c8"/><path d="M-32 24V8L-12-8 4 8 14 0 32 14V24z" fill="#5d7f78"/><circle cx="16" cy="-11" r="6" fill="${OR}"/>`;
    case 'lights':
      return `<path d="M-108-10Q-54 26 0 0T108-10" stroke="${I}" stroke-width="2" fill="none"/>${[-92, -66, -40, -14, 14, 40, 66, 92].map((x, i) => `<circle class="glow g${i % 3}" cx="${x}" cy="${[2, 9, 11, 8, 2, 3, 5, 1][i]}" r="6" fill="${['#ffd98a', '#ff9a6b', '#fff1c9'][i % 3]}"/>`).join('')}`;
    case 'clock':
      return `<circle r="32" fill="${P}" stroke="${I}" stroke-width="5"/><path d="M0-25v5M0 25v-5M-25 0h5M25 0h-5" stroke="${I}" stroke-width="2.500"/><path d="M0 0V-13" stroke="${I}" stroke-width="4" stroke-linecap="round" transform="rotate(${(hr % 12) * 30})"/><path d="M0 0V-20" stroke="${OR}" stroke-width="3" stroke-linecap="round" transform="rotate(${n.getMinutes() * 6})"/><circle r="3" fill="${I}"/>`;
  }
  return '';
}
// 重畫一塊畫面時，把鍵盤焦點放回同一顆按鈕，不然用鍵盤的人每按一次都要從頭 Tab
export function keepFocus(box, draw) {
  const e = document.activeElement,
    d =
      e !== box && box.contains(e)
        ? Object.entries(e.dataset)
            .map(([k, v]) => `[data-${k}="${v}"]`)
            .join('')
        : '';
  draw();
  if (d && !box.contains(document.activeElement))
    box.querySelector(d)?.focus({ preventScroll: true });
}
export const icon = {
  coin: `<svg viewBox="-36 -14 66 28" width="30" height="16" aria-hidden="true"><path d="M-20 0L-32-10q5 10 0 20z" fill="#c98a3c"/><path d="M-24 0Q-4-16 20-4 26 0 20 4-4 16-24 0z" fill="#c98a3c"/><path d="M-10-5v10M-3-6v12M4-6v12" stroke="#8a5a22" stroke-width="2"/><path d="M13-3l4 4M17-3l-4 4" stroke="#3a240c" stroke-width="1.800"/></svg>`,
  bait: `<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M10 1v10a4.500 4.500 0 1 1-9 0" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="10" cy="2" r="1.800" fill="currentColor"/><path d="M12 13q3-4 6 0" stroke="#d2604a" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`,
};
