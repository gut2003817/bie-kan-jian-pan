// 番茄鐘狀態機：只存「結束時間」，不靠每秒累加，所以分頁睡著、重新整理都不會跑掉。
export const DEF = { focus: 25, short: 5, long: 15, every: 4 };
export const init = () => ({ st: 'idle', ph: 'focus', round: 0, end: 0, left: 0, len: 0 });
const len = (ph, c) => c[ph] * 6e4;
export const start = (t, c, now) =>
  t.st === 'paused'
    ? { ...t, st: 'run', end: now + t.left, left: 0 }
    : { ...t, st: 'run', len: len(t.ph, c), end: now + len(t.ph, c), left: 0 };
export const pause = (t, now) =>
  t.st === 'run' ? { ...t, st: 'paused', left: Math.max(0, t.end - now), end: 0 } : t;
export const left = (t, c, now) =>
  t.st === 'run' ? Math.max(0, t.end - now) : t.st === 'paused' ? t.left : len(t.ph, c);
export const spent = (t, now) => (t.st === 'idle' ? 0 : t.len - left(t, null, now));
export function next(t, c) {
  if (t.ph !== 'focus') return { ...init(), round: t.round };
  const r = t.round + 1;
  return { ...init(), ph: r % c.every === 0 ? 'long' : 'short', round: r };
}
export const stop = (t) => ({ ...init(), round: t.round });
// 回傳 [新狀態, 剛完成的階段或 null]
export const tick = (t, c, now) =>
  t.st === 'run' && now >= t.end ? [next(t, c), { ph: t.ph, min: t.len / 6e4 }] : [t, null];
export const fmt = (ms) => {
  const s = Math.ceil(ms / 1e3);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};
export const cfgOk = (c) => {
  const g = (k, a, b, d) => {
    const n = Math.round(+c?.[k]);
    return n >= a && n <= b ? n : d;
  };
  return {
    focus: g('focus', 1, 180, 25),
    short: g('short', 1, 60, 5),
    long: g('long', 1, 90, 15),
    every: g('every', 2, 8, 4),
  };
};

// 存檔裡的計時狀態可能壞掉或缺欄位；時鐘被往回調時，剩餘時間也不會超過一輪
export function mend(t, now) {
  const ok = Number.isFinite;
  if (!t || typeof t !== 'object') return null;
  const round = ok(t.round) && t.round >= 0 ? Math.floor(t.round) : 0,
    idle = { ...init(), round };
  if (!['focus', 'short', 'long'].includes(t.ph)) return idle;
  idle.ph = t.ph;
  if (!ok(t.len) || t.len <= 0 || t.len > 180 * 6e4) return idle;
  if (t.st === 'run' && ok(t.end))
    return { ...idle, st: 'run', len: t.len, end: Math.min(t.end, now + t.len) };
  if (t.st === 'paused' && ok(t.left))
    return { ...idle, st: 'paused', len: t.len, left: Math.max(0, Math.min(t.left, t.len)) };
  return idle;
}
