// 打字、鈴聲、背景音用 Web Audio 即時合成；動物叫聲是 CC0 錄音。
let ac,
  master,
  amb,
  ambName = '',
  noiseBuf;
export const vol = { v: 0.7, key: true, cat: true };
export function wake() {
  try {
    ac ??= new (window.AudioContext || window.webkitAudioContext)();
    if (!master) {
      master = ac.createGain();
      master.connect(ac.destination);
    }
    master.gain.value = vol.v;
    if (ac.state === 'suspended') ac.resume().catch(() => {});
  } catch {}
  return ac;
}
export function setVol(o) {
  Object.assign(vol, o);
  if (master) master.gain.setTargetAtTime(vol.v, ac.currentTime, 0.05);
}
export const makeNoise = (c, sec = 4, brown = false) => {
  const b = c.createBuffer(1, c.sampleRate * sec, c.sampleRate),
    d = b.getChannelData(0);
  let l = 0;
  for (let i = 0; i < d.length; i++) {
    const w = Math.random() * 2 - 1;
    l = (l + 0.02 * w) / 1.02;
    d[i] = brown ? l * 3.5 : w;
  }
  return b;
};
const on = () => vol.v > 0 && wake() && ac.state !== 'closed';
const env = (c, out, t, pts) => {
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  for (const [dt, v] of pts) g.gain.linearRampToValueAtTime(v, t + dt);
  g.connect(out);
  return g;
};
function tone(f, t, d, v, type = 'sine', f2) {
  const o = ac.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  o.connect(
    env(ac, master, t, [
      [0.008, v],
      [d, 0.0001],
    ]),
  );
  o.start(t);
  o.stop(t + d + 0.05);
}
function puff(t, d, v, freq, q = 1, type = 'bandpass') {
  const s = ac.createBufferSource(),
    f = ac.createBiquadFilter();
  s.buffer = noiseBuf ??= makeNoise(ac, 2);
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  s.connect(f).connect(
    env(ac, master, t, [
      [0.002, v],
      [d, 0.0001],
    ]),
  );
  s.start(t, Math.random());
  s.stop(t + d + 0.05);
}
// 動物叫聲是真的錄音（CC0，來源見 audio/CREDITS.txt）。同一段錄音放快一點，聽起來就是小時候。
const CLIPS = {
  cat: ['cat1', 'cat2', 'cat3', 'cat4', 'cat5'],
  shiba: ['shiba1', 'shiba2', 'shiba3'],
  chick: ['chick1', 'chick2', 'chick3', 'chick4'],
  pig: ['pig1', 'pig2'],
  bird: ['bird1', 'bird2'],
  frog: ['frog1'],
};
const SPEED = {
  cat: [1.34, 1.15, 1],
  chick: [1.06, 1, 0.92], // 本來就是小雞的錄音，不用再加快
  frog: [1.25, 1.1, 1],
  bird: [1.2, 1.1, 1],
};
// 小雞的叫聲又高又尖，同樣的音量聽起來比較刺耳，放小聲一點
const GAIN = { chick: 0.24 };
const cache = {};
const clip = (f) =>
  (cache[f] ??= fetch(`./audio/${f}.mp3`)
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject()))
    .then((b) => ac.decodeAudioData(b))
    .catch(() => {
      delete cache[f];
      return null;
    }));
let pal = { k: 'cat', st: 0, el: '' },
  lastClip = '';
// 告訴這裡現在是誰陪在旁邊，並先把牠的聲音載好
export function setPal(p) {
  const same = p.k === pal.k;
  pal = p;
  if (!same && ac) (CLIPS[p.k] || []).forEach(clip);
}
export async function voice(p = pal, loud = 1) {
  if (!vol.cat || !on()) return;
  const list = CLIPS[p.k];
  if (!list) {
    // 兔子和水豚本來就很安靜，只有啃東西的小聲音
    for (let i = 0; i < 4; i++)
      puff(ac.currentTime + i * 0.11, 0.05, 0.13 * loud, p.k === 'capy' ? 700 : 1900, 2);
  } else {
    const may = list.filter((x) => x !== lastClip),
      f = may[Math.floor(Math.random() * may.length)] || list[0],
      b = await clip(f);
    if (!b || !on()) return;
    lastClip = f;
    const s = ac.createBufferSource(),
      g = ac.createGain();
    s.buffer = b;
    s.playbackRate.value =
      (SPEED[p.k] || [1.3, 1.13, 1])[Math.min(2, p.st)] * (0.96 + Math.random() * 0.08);
    g.gain.value = (GAIN[p.k] || 0.55) * loud;
    s.connect(g).connect(master);
    s.start();
  }
  if (p.el)
    [1047, 1319, 1568].forEach((n, i) => tone(n, ac.currentTime + 0.1 + i * 0.07, 0.5, 0.03));
}
// 變身：一串往上爬的音，最後接牠自己的叫聲
export function evolve(p) {
  if (!on()) return;
  const t = ac.currentTime;
  [392, 494, 587, 784, 988, 1175].forEach((f, i) => tone(f, t + i * 0.11, 0.9, 0.08, 'triangle'));
  [784, 988, 1175, 1568].forEach((f) => tone(f, t + 0.75, 2, 0.05));
  setTimeout(() => voice(p), 1100);
}
export const pop = () => {
  if (on()) tone(520, ac.currentTime, 0.13, 0.1, 'sine', 880);
};
export function purr(sec = 2.2) {
  if (!on() || !vol.cat) return;
  const t = ac.currentTime,
    s = ac.createBufferSource(),
    f = ac.createBiquadFilter(),
    g = ac.createGain(),
    l = ac.createOscillator(),
    lg = ac.createGain();
  s.buffer = makeNoise(ac, 1, true);
  s.loop = true;
  f.type = 'lowpass';
  f.frequency.value = 190;
  g.gain.value = 0.5;
  l.type = 'sine';
  l.frequency.value = 25;
  lg.gain.value = 0.5;
  l.connect(lg).connect(g.gain);
  s.connect(f)
    .connect(g)
    .connect(
      env(ac, master, t, [
        [0.3, 0.9],
        [sec * 0.8, 0.9],
        [sec, 0.0001],
      ]),
    );
  s.start(t);
  l.start(t);
  s.stop(t + sec);
  l.stop(t + sec);
}
// 打字聲：觸點「喀」、鍵帽碰到底板「叩」，放開時再輕輕一聲。每次高低不同，空白鍵比較低沉
export function keySound(c, out, t, big = false, r = Math.random) {
  const buf = (noiseBuf ??= makeNoise(c, 2)),
    hit = (at, d, v, type, f, q) => {
      const s = c.createBufferSource(),
        b = c.createBiquadFilter();
      s.buffer = buf;
      b.type = type;
      b.frequency.value = f;
      b.Q.value = q;
      s.connect(b).connect(
        env(c, out, at, [
          [0.001, v],
          [d, 0.0001],
        ]),
      );
      s.start(at, r() * 1.8);
      s.stop(at + d + 0.02);
    },
    p = (big ? 0.72 : 1) * (0.92 + r() * 0.16),
    v = 0.45 + r() * 0.1, // 量過：和貓叫差不多大聲，不會破音
    o = c.createOscillator();
  hit(t, 0.012, 0.55 * v, 'highpass', 3200, 0.7);
  hit(t + 0.002, 0.045, 1.5 * v, 'bandpass', 1500 * p, 1.4);
  o.type = 'triangle';
  o.frequency.setValueAtTime(230 * p, t);
  o.frequency.exponentialRampToValueAtTime(110 * p, t + 0.06);
  o.connect(
    env(c, out, t, [
      [0.002, 0.34 * v],
      [big ? 0.11 : 0.075, 0.0001],
    ]),
  );
  o.start(t);
  o.stop(t + 0.14);
  hit(t + 0.075 + r() * 0.02, 0.022, 0.4 * v, 'bandpass', 2600 * p, 1.6);
}
// 聲音裝置還沒醒來時先叫醒再播，第一下才不會不見
const when = (f) => {
  if (!on()) return;
  const go = () => f(ac.currentTime + 0.004);
  if (ac.state === 'running') go();
  else ac.resume().then(go, () => {});
};
export const key = (big) => {
  if (vol.key) when((t) => keySound(ac, master, t, big));
};
export const wrong = () => {
  if (vol.key) when((t) => tone(190, t, 0.12, 0.28, 'triangle', 120));
};
// 設定裡的試聽：連打幾個鍵加一個空白
export const keyTest = () =>
  when((t) =>
    [0, 0.13, 0.24, 0.39, 0.5, 0.7].forEach((d, i) => keySound(ac, master, t + d, i === 5)),
  );
export const coin = () => {
  if (on()) {
    const t = ac.currentTime;
    tone(880, t, 0.12, 0.09);
    tone(1318, t + 0.08, 0.22, 0.09);
  }
};
export const chime = () => {
  if (on()) {
    const t = ac.currentTime;
    [523, 659, 784, 1047].forEach((f, i) => {
      tone(f, t + i * 0.2, 1.4, 0.12);
      tone(f * 2, t + i * 0.2, 0.7, 0.025);
    });
  }
};
export const cast = () => {
  if (on()) puff(ac.currentTime, 0.28, 0.1, 1300, 0.8);
};
export const splash = (big) => {
  if (on()) {
    const t = ac.currentTime;
    puff(t, big ? 0.5 : 0.2, big ? 0.28 : 0.14, 700, 0.7);
    puff(t + 0.07, 0.3, 0.1, 1500, 0.7);
    tone(big ? 320 : 460, t, 0.14, 0.08, 'sine', 140);
  }
};
export const tick = () => {
  if (on()) tone(640, ac.currentTime, 0.05, 0.06, 'triangle');
};
export const AMB = { none: '安靜', rain: '雨聲', sea: '海浪', fire: '壁爐', record: '唱片機' };
// 背景音：雨與海是濾過的噪音，唱片機是慢慢隨機彈的五聲音階
export function ambient(name) {
  if (name === ambName) return;
  ambName = name;
  if (amb) {
    const a = amb;
    amb = null;
    clearInterval(a.iv);
    a.g.gain.setTargetAtTime(0, ac.currentTime, 0.4);
    setTimeout(() => {
      a.src.forEach((x) => {
        try {
          x.stop();
        } catch {}
      });
      a.g.disconnect();
    }, 2000);
  }
  if (name === 'none' || !wake()) return;
  const g = ac.createGain(),
    src = [],
    t = ac.currentTime;
  g.gain.value = 0;
  g.gain.setTargetAtTime(1, t, 0.8);
  g.connect(master);
  const noise = (brown, type, f, v) => {
    const s = ac.createBufferSource(),
      b = ac.createBiquadFilter(),
      k = ac.createGain();
    s.buffer = makeNoise(ac, 6, brown);
    s.loop = true;
    b.type = type;
    b.frequency.value = f;
    k.gain.value = v;
    s.connect(b).connect(k).connect(g);
    s.start();
    src.push(s);
    return k;
  };
  let iv;
  const drop = (f, d, v, type = 'sine') => {
    const o = ac.createOscillator(),
      n = ac.currentTime;
    o.type = type;
    o.frequency.value = f;
    o.connect(
      env(ac, g, n, [
        [0.02, v],
        [d, 0.0001],
      ]),
    );
    o.start(n);
    o.stop(n + d + 0.1);
  };
  if (name === 'rain') {
    noise(false, 'highpass', 2600, 0.035);
    noise(true, 'lowpass', 700, 0.3);
    iv = setInterval(
      () => Math.random() < 0.5 && drop(1400 + Math.random() * 1800, 0.05, 0.012),
      110,
    );
  }
  if (name === 'sea') {
    for (const [f, v, r] of [
      [420, 0.4, 0.09],
      [1500, 0.12, 0.07],
    ]) {
      const k = noise(true, 'lowpass', f, v),
        l = ac.createOscillator(),
        lg = ac.createGain();
      l.frequency.value = r;
      lg.gain.value = v * 0.75;
      l.connect(lg).connect(k.gain);
      l.start();
      src.push(l);
    }
  }
  if (name === 'fire') {
    noise(true, 'lowpass', 260, 0.4);
    iv = setInterval(() => {
      if (Math.random() < 0.35) {
        const s = ac.createBufferSource(),
          b = ac.createBiquadFilter(),
          n = ac.currentTime;
        s.buffer = noiseBuf ??= makeNoise(ac, 2);
        b.type = 'bandpass';
        b.frequency.value = 900 + Math.random() * 2600;
        b.Q.value = 2;
        s.connect(b).connect(
          env(ac, g, n, [
            [0.002, 0.05 + Math.random() * 0.12],
            [0.03, 0.0001],
          ]),
        );
        s.start(n, Math.random());
        s.stop(n + 0.06);
      }
    }, 90);
  }
  if (name === 'record') {
    noise(false, 'highpass', 5000, 0.004);
    const S = [196, 220, 261.6, 293.7, 329.6, 392, 440, 523.3];
    let i = 3;
    const play = () => {
      if (document.hidden && Math.random() < 0.2) return;
      i = Math.max(0, Math.min(7, i + Math.floor(Math.random() * 5) - 2));
      drop(S[i], 2.6, 0.05, 'triangle');
      if (Math.random() < 0.35) drop(S[Math.max(0, i - 3)] / 2, 3.4, 0.06);
    };
    play();
    iv = setInterval(play, 900);
  }
  amb = { g, src, iv };
}
