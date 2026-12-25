// 存檔：先寫本機，再同步到登入者自己的雲端資料夾（別人看不到，連頁面擁有者也看不到）。
// 兩個原則：寫入前一定先讀最新的（另一個分頁可能剛改過）；上雲端前一定先跟雲端合併。
import { fresh, merge, mend, mendRuns } from './game.js';

const read = (k) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const get = (k) => {
  try {
    return JSON.parse(read(k));
  } catch {
    return null;
  }
};
const put = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {}
};
export const ls = { get, put };

// 會被多個分頁共用的一格資料。每次讀都比對原始字串，別的分頁改過就重新解析。
// localStorage 不能用或已滿時，改用記憶體裡的值，不會退回舊資料。
export function cell(key, clean) {
  let raw,
    val = null;
  return {
    read() {
      const t = read(key);
      if (t !== raw) {
        raw = t;
        let v = null;
        try {
          v = t === null ? null : clean(JSON.parse(t));
        } catch {}
        if (v) val = v;
      }
      return val;
    },
    write(v) {
      val = v;
      put(key, v);
      raw = read(key);
    },
  };
}

// ---- 遊戲進度 ----
const save = cell('dlk-game', mend),
  subs = [],
  syncSubs = [];
const before = read('dlk-game');
// base：上次確定跟雲端一致的內容，三方合併的共同起點。sent：送出但還不知道有沒有成功的那一份。
const link = cell(
  'dlk-base',
  (x) =>
    x && {
      base: mend(x.base),
      sent: x.sent && mend(x.sent.s) ? { id: String(x.sent.id), s: mend(x.sent.s) } : null,
    },
);
if (!save.read()) {
  if (before)
    try {
      localStorage.setItem('dlk-game-bad', before);
    } catch {} // 壞掉的存檔留一份，還有機會救
  const s = fresh();
  save.write(s);
  link.write({ base: s, sent: null });
}
let shown = save.read(),
  tm;
export const game = () => save.read();
export const onGame = (f) => {
  subs.push(f);
  f(game());
};
// 進度被別的分頁或別台裝置改變時通知，讓目前的頁面重畫
export const onSync = (f) => syncSubs.push(f);
function changed(s, outside) {
  shown = s;
  subs.forEach((f) => f(s));
  if (outside) syncSubs.forEach((f) => f(s));
}
export function setGame(n) {
  if (n === game()) return;
  save.write(n);
  changed(n, false);
  clearTimeout(tm);
  tm = setTimeout(syncNow, 1500);
}

// ---- 練習成績：沿用 1.0 的格式與位置，舊資料不用搬 ----
const runCell = cell('dlk-runs', mendRuns),
  rsubs = [];
export let runs = runCell.read() || [];
export const onRuns = (f) => rsubs.push(f);
const latest = () => (runs = runCell.read() || runs);
const storeRuns = (r) => {
  runs = r;
  runCell.write(r);
};
export function addRun(r) {
  storeRuns([...latest(), r].slice(-400));
  sendRun(r);
}
// 用時間戳記找那一筆，不能用「最後一筆」，因為另一個分頁可能剛新增過
export function editRun(at, o) {
  const old = latest().find((r) => r.at === at);
  if (!old) return;
  const r = { ...old, ...o };
  storeRuns(runs.map((x) => (x === old ? r : x)));
  sendRun(r);
}

globalThis.addEventListener?.('storage', (e) => {
  if (e.key !== null && e.key !== 'dlk-game' && e.key !== 'dlk-runs') return;
  if (game() !== shown) changed(game(), true);
  if (runs !== latest()) rsubs.forEach((f) => f());
});

// ---- 雲端 ----
let doc = null,
  col = null,
  runsOk = false,
  busy = false,
  again = false,
  wait = 5000,
  retry;
let isReady; // 確定雲端有沒有舊進度之後才完成；離線時會一直等，新手禮就不會重複發
export const ready = new Promise((r) => (isReady = r));

const limit = (p, ms) => {
  let t;
  return Promise.race([
    p,
    new Promise((_, no) => (t = setTimeout(no, ms, { code: 'timeout' }))),
  ]).finally(() => clearTimeout(t));
};
const FINAL = [
  'invalid_argument',
  'quota_exceeded',
  'revoked',
  'not_granted',
  'capability_disabled',
  'capability_removed',
];

async function sendRun(r) {
  if (!col) return;
  try {
    await limit(col.doc(String(r.at)).set(r), 20000);
  } catch (e) {
    if (!FINAL.includes(e?.code)) {
      runsOk = false;
      later();
    }
  }
}
async function syncRuns() {
  const snap = await limit(col.orderBy('at', 'desc').limit(400).get(), 20000);
  if (snap.metadata?.fromCache) throw { code: 'offline' };
  const remote = mendRuns(snap.docs.map((x) => x.data())) || [],
    by = new Map(remote.map((r) => [r.at, r]));
  const oldest = remote.length >= 400 ? remote[0].at : 0;
  const send = latest().filter(
    (r) =>
      r.at >= oldest && (!by.has(r.at) || (r.pk !== undefined && by.get(r.at).pk === undefined)),
  );
  for (const r of send) by.set(r.at, r);
  storeRuns([...by.values()].sort((a, b) => a.at - b.at).slice(-400));
  rsubs.forEach((f) => f());
  runsOk = true;
  for (const r of send) await sendRun(r);
}

async function syncGame() {
  const g = await limit(doc.get(), 20000);
  if (g.metadata?.fromCache) throw { code: 'offline' }; // 快取不代表雲端現況，不能拿來合併，更不能覆蓋回去
  const remote = g.exists ? mend(g.data()) : null,
    L = link.read() || { base: null, sent: null };
  // 上次送出後沒收到回覆，但雲端其實已經是那一份：共同起點要往前移，否則同一筆收入會加兩次
  const base = remote && L.sent && g.data().syn === L.sent.id ? L.sent.s : L.base;
  const mine = game(),
    m = remote ? merge(mine, remote, base) : mine;
  if (JSON.stringify(m) !== JSON.stringify(mine)) {
    save.write(m);
    changed(m, true);
  }
  isReady('cloud');
  if (remote && JSON.stringify(m) === JSON.stringify(remote)) {
    link.write({ base: remote, sent: null });
    return;
  }
  const id = Math.random().toString(36).slice(2) + Date.now().toString(36);
  link.write({ base: remote || base, sent: { id, s: m } });
  await limit(doc.set({ ...m, syn: id }), 20000);
  link.write({ base: m, sent: null });
}

// 同一個瀏覽器的分頁輪流同步，免得拿著舊的雲端內容去跟新的起點比
async function turn(f) {
  let ran = false;
  const go = () => {
    ran = true;
    return f();
  };
  try {
    return await (globalThis.navigator?.locks ? navigator.locks.request('dlk-sync', go) : go());
  } catch (e) {
    if (ran) throw e;
    return go();
  } // 沙盒裡不能用鎖，但那裡也沒有共用的存檔
}
function later() {
  clearTimeout(retry);
  retry = setTimeout(syncNow, wait);
  wait = Math.min(wait * 2, 300000);
}
export async function syncNow() {
  if (!doc) return;
  if (busy) {
    again = true;
    return;
  }
  busy = true;
  try {
    await turn(syncGame);
    if (!runsOk) await syncRuns();
    wait = 5000;
  } catch (e) {
    if (FINAL.includes(e?.code)) {
      doc = null;
      isReady('local');
    } // 沒有寫入權限或空間滿了，重試也沒用，這次就只存本機
    else later();
  }
  busy = false;
  if (again) {
    again = false;
    return syncNow();
  }
}

(async () => {
  const c = globalThis.window?.claude;
  if (!c?.use) return isReady('local');
  const [db, user] = await Promise.all([c.use('db'), c.use('user')]),
    id = db && (await user?.id());
  if (!id) return isReady('local');
  const mineAt = 'data/users/' + id;
  doc = db.doc(mineAt + '/lists/save/main');
  col = db.collection(mineAt);
  await syncNow();
  globalThis.addEventListener?.('online', syncNow);
  globalThis.document?.addEventListener('visibilitychange', () => {
    if (!document.hidden) syncNow();
  });
})().catch(() => isReady('local'));
