/* 打字核心：標準（大千式）注音鍵位、文字轉按鍵、成績計算。瀏覽器與 Node 共用 */
const Ty = (() => {
  const ZK = {
    ㄅ: 'Digit1',
    ㄉ: 'Digit2',
    ˇ: 'Digit3',
    ˋ: 'Digit4',
    ㄓ: 'Digit5',
    ˊ: 'Digit6',
    '˙': 'Digit7',
    ㄚ: 'Digit8',
    ㄞ: 'Digit9',
    ㄢ: 'Digit0',
    ㄦ: 'Minus',
    ㄆ: 'KeyQ',
    ㄊ: 'KeyW',
    ㄍ: 'KeyE',
    ㄐ: 'KeyR',
    ㄔ: 'KeyT',
    ㄗ: 'KeyY',
    ㄧ: 'KeyU',
    ㄛ: 'KeyI',
    ㄟ: 'KeyO',
    ㄣ: 'KeyP',
    ㄇ: 'KeyA',
    ㄋ: 'KeyS',
    ㄎ: 'KeyD',
    ㄑ: 'KeyF',
    ㄕ: 'KeyG',
    ㄘ: 'KeyH',
    ㄨ: 'KeyJ',
    ㄜ: 'KeyK',
    ㄠ: 'KeyL',
    ㄤ: 'Semicolon',
    ㄈ: 'KeyZ',
    ㄌ: 'KeyX',
    ㄏ: 'KeyC',
    ㄒ: 'KeyV',
    ㄖ: 'KeyB',
    ㄙ: 'KeyN',
    ㄩ: 'KeyM',
    ㄝ: 'Comma',
    ㄡ: 'Period',
    ㄥ: 'Slash',
  };
  const ZP = {
    '，': 'Comma+',
    '。': 'Period+',
    '？': 'Slash+',
    '！': 'Digit1+',
    '：': 'Semicolon+',
    '；': 'Semicolon+',
    '、': 'Quote',
    '「': 'BracketLeft',
    '」': 'BracketRight',
  };
  const EK = {};
  for (const c of 'abcdefghijklmnopqrstuvwxyz') {
    EK[c] = 'Key' + c.toUpperCase();
    EK[c.toUpperCase()] = 'Key' + c.toUpperCase() + '+';
  }
  '1234567890'.split('').forEach((c, i) => {
    EK[c] = 'Digit' + c;
    EK['!@#$%^&*()'[i]] = 'Digit' + c + '+';
  });
  Object.entries({
    Minus: '-_',
    Equal: '=+',
    BracketLeft: '[{',
    BracketRight: ']}',
    Backslash: '\\|',
    Semicolon: ';:',
    Quote: '\'"',
    Comma: ',<',
    Period: '.>',
    Slash: '/?',
    Backquote: '`~',
  }).forEach(([k, [a, b]]) => {
    EK[a] = k;
    EK[b] = k + '+';
  });
  EK[' '] = 'Space';
  const KZ = Object.fromEntries(Object.entries(ZK).map((a) => a.reverse()));
  const HAN = /[\u4e00-\u9fff]/;
  const FING = {};
  [
    ['左小指', 'Backquote Digit1 KeyQ KeyA KeyZ'],
    ['左無名指', 'Digit2 KeyW KeyS KeyX'],
    ['左中指', 'Digit3 KeyE KeyD KeyC'],
    ['左食指', 'Digit4 Digit5 KeyR KeyT KeyF KeyG KeyV KeyB'],
    ['右食指', 'Digit6 Digit7 KeyY KeyU KeyH KeyJ KeyN KeyM'],
    ['右中指', 'Digit8 KeyI KeyK Comma'],
    ['右無名指', 'Digit9 KeyO KeyL Period'],
    ['右小指', 'Digit0 Minus Equal KeyP BracketLeft BracketRight Backslash Semicolon Quote Slash'],
    ['大拇指', 'Space'],
  ].forEach(([f, k]) => k.split(' ').forEach((c) => (FING[c] = f)));
  const ALT = {
    一: ['ㄧ', 'ㄧˊ', 'ㄧˋ'],
    不: ['ㄅㄨˋ', 'ㄅㄨˊ'],
    和: ['ㄏㄜˊ', 'ㄏㄢˋ'],
    誰: ['ㄕㄟˊ', 'ㄕㄨㄟˊ'],
    子: ['ㄗˇ', 'ㄗ˙'],
    地: ['ㄉㄧˋ', 'ㄉㄜ˙'],
    個: ['ㄍㄜ˙', 'ㄍㄜˋ'],
    們: ['ㄇㄣ˙', 'ㄇㄣˊ'],
    西: ['ㄒㄧ', 'ㄒㄧ˙'],
    匙: ['ㄕ˙', 'ㄔˊ'],
    露: ['ㄌㄨˋ', 'ㄌㄡˋ'],
    俄: ['ㄜˋ', 'ㄜˊ'],
    括: ['ㄎㄨㄛˋ', 'ㄍㄨㄚ'],
    傍: ['ㄅㄤˋ', 'ㄅㄤ'],
    得: ['ㄉㄜ˙', 'ㄉㄜˊ'],
    娘: ['ㄋㄧㄤˊ', 'ㄋㄧㄤ'],
    喔: ['ㄛ', 'ㄛ˙'],
    嗎: ['ㄇㄚ˙', 'ㄇㄚ'],
    呢: ['ㄋㄜ˙', 'ㄋㄜ'],
  };
  // 斷詞後查多音詞；任何詞都查不到就用單字的常用音
  function read(text, D) {
    const ch = [...text],
      R = ch.map((c) => (D.c[c] ? D.c[c].split(' ')[0] : null));
    if (!HAN.test(text)) return R;
    let off = 0;
    const seg =
      typeof Intl !== 'undefined' && Intl.Segmenter
        ? [...new Intl.Segmenter('zh-Hant', { granularity: 'word' }).segment(text)].map((s) => [
            ...s.segment,
          ])
        : [ch];
    for (const w of seg) {
      for (let i = 0; i < w.length;) {
        let n = Math.min(4, w.length - i),
          hit = 0;
        for (; n > 1; n--) {
          const p = D.p[w.slice(i, i + n).join('')];
          if (p) {
            p.split(' ').forEach((x, j) => (R[off + i + j] = x));
            hit = n;
            break;
          }
        }
        i += hit || 1;
      }
      off += w.length;
    }
    return R;
  }
  const keysOf = (z) => {
    const s = [...z].map((c) => ZK[c]);
    return /[ˊˇˋ˙]$/.test(z) ? s : [...s, 'Space'];
  };
  // 單位：{ch, z, alts:[按鍵陣列…]}
  function units(text, lang, D, loose, fixed) {
    const ch = [...text];
    if (lang === 'en') return ch.filter((c) => EK[c]).map((c) => ({ ch: c, alts: [[EK[c]]] }));
    const R = read(text, D);
    return ch
      .map((c, i) => {
        const z = fixed?.[i] || R[i];
        if (z) {
          const a = [z, ...(ALT[c] || []), ...(loose ? D.c[c].split(' ') : [])];
          return { ch: c, z, alts: [...new Set(a)].map(keysOf) };
        }
        const k = ZP[c] || EK[c];
        return k ? { ch: c, alts: [[k]] } : null;
      })
      .filter(Boolean);
  }
  // 貼上的文字統一成同一套標點，才有一致的練習性
  function clean(s, lang) {
    s = s.replace(/\r/g, '').replace(/[\u200b-\u200f\ufeff]/g, '');
    if (lang === 'en')
      return s
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[‘’‛]/g, "'")
        .replace(/[“”„]/g, '"')
        .replace(/\s*[–—]\s*/g, ', ')
        .replace(/…/g, '...')
        .replace(/\s*\n+\s*/g, ' ')
        .replace(/[^\x20-\x7e]/g, '')
        .replace(/\s+/g, ' ')
        .replace(/ ([,.!?;:])/g, '$1')
        .trim();
    s = s
      .replace(/[ \t\u3000]*\n+[ \t\u3000]*/g, '\n')
      .trim()
      .replace(/([^，。？！：；、\n])\n/g, '$1，')
      .replace(/\n/g, '')
      .replace(/[“『"](?=[^”』"]*[”』"])/g, '「')
      .replace(/[”』"]/g, '」')
      .replace(/(…+|\.{3,}|—+|–+)/g, '，');
    s = s
      .replace(/,/g, '，')
      .replace(/\?/g, '？')
      .replace(/!/g, '！')
      .replace(/:/g, '：')
      .replace(/;/g, '；')
      .replace(/\.(?!\d)|．/g, '。')
      .replace(/([\u4e00-\u9fff，。？！：；、「」])\s+/g, '$1')
      .replace(/\s+(?=[\u4e00-\u9fff，。？！：；、「」])/g, '')
      .replace(/[^\u4e00-\u9fff，。？！：；、「」A-Za-z0-9 ]/g, '')
      .replace(/([，。、：；])[，、。；]+/g, '$1')
      .replace(/^[，。、：；？！]+/, '')
      .replace(/，$/, '。');
    return s && !/[。？！」]$/.test(s) ? s + '。' : s;
  }
  class Run {
    constructor(u) {
      this.u = u;
      this.i = 0;
      this.t = [];
      this.err = new Set();
      this.k = {};
      this.ms = 0;
      this.last = 0;
      this.n = 0;
      this.bad = 0;
      this.miss = false;
    }
    get done() {
      return this.i >= this.u.length;
    }
    opts() {
      return this.u[this.i].alts.filter((a) => this.t.every((k, j) => a[j] === k));
    }
    next() {
      return this.done ? null : this.opts()[0][this.t.length];
    }
    press(code, shift, now) {
      if (this.done) return null;
      const need = this.next(),
        got = code + (shift && code !== 'Space' ? '+' : ''),
        dt = this.last ? now - this.last : 0;
      const ok = this.opts().some(
        (a) => a[this.t.length] === got || (this.u[this.i].z && a[this.t.length] === code),
      );
      if (this.last) this.ms += Math.min(dt, 3000);
      this.last = now;
      const s = (this.k[need] ??= [0, 0, 0]);
      if (!ok) {
        if (!this.miss) {
          this.bad++;
          s[1]++;
        }
        this.miss = true;
        this.err.add(this.i);
        return { ok: false, need };
      }
      if (!this.miss) {
        this.n++;
        s[0]++;
      } else this.n++;
      s[2] += Math.min(dt, 2000);
      this.miss = false;
      this.t.push(this.u[this.i].z ? code : got);
      if (this.opts().some((a) => a.length === this.t.length)) {
        this.i++;
        this.t = [];
      }
      return { ok: true, need };
    }
    stat(lang) {
      const m = Math.max(this.ms, 1) / 60000,
        c = this.i;
      return {
        acc: this.n ? Math.max(0, (this.n - this.bad) / this.n) : 1,
        speed: Math.round(lang === 'en' ? c / 5 / m : c / m),
        kpm: Math.round(this.n / m),
        ms: Math.round(this.ms),
        keys: this.n,
      };
    }
  }
  // 弱點分數：錯誤率為主，再加上比自己平均慢多少
  function weak(runs) {
    const K = {};
    let T = 0,
      N = 0;
    for (const r of runs)
      for (const k in r.k) {
        const [a, b, t] = r.k[k],
          s = (K[k] ??= [0, 0, 0]);
        s[0] += a;
        s[1] += b;
        s[2] += t;
        T += t;
        N += a + b;
      }
    const av = T / Math.max(1, N);
    return Object.entries(K)
      .filter(([k, s]) => s[0] + s[1] >= 4)
      .map(([k, s]) => {
        const n = s[0] + s[1],
          e = s[1] / n,
          slow = s[2] / n / av;
        return { k, n, e, slow, w: e * 4 + Math.max(0, slow - 1) * 0.4 };
      })
      .sort((a, b) => b.w - a.w);
  }
  return { ZK, ZP, EK, KZ, FING, HAN, read, units, clean, Run, weak, keysOf };
})();
export default Ty;
