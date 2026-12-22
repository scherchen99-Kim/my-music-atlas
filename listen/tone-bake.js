/* 아이폰 관 음색 (형 12/22 '아이폰에서는 이퀄라이저 버튼으로 lp는 진공관 선택음향'): 소리 요소는 그대로 하나 — 잠겨도 음악이 이어지게 (형 11/30).
   MP3를 20초씩 풀어 데스크탑과 같은 길(곡선 → 필터 → 크기)을 입혀 WAV로 이어 붙임. 조각마다 앞을 0.5초 겹쳐 풀고 겹친 만큼 버려서 이음매가 없음. 못 하면 null = 원음 그대로 */
import { TONE } from './tube-tone.js?v=1';
const BR1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], BR2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
function frames(b) {   /* MP3 조각(프레임) 자리 */
  let o = 0; if (b[0] === 73 && b[1] === 68 && b[2] === 51) o = 10 + ((b[6] & 127) << 21 | (b[7] & 127) << 14 | (b[8] & 127) << 7 | (b[9] & 127));
  const at = []; let sr = 0, spf = 1152, miss = 0;
  while (o < b.length - 4) { const h = b[o + 1], v = (h >> 3) & 3, l = (h >> 1) & 3, br = b[o + 2] >> 4, s = (b[o + 2] >> 2) & 3, p = (b[o + 2] >> 1) & 1;
    if (b[o] !== 255 || (h & 224) !== 224 || v === 1 || l !== 1 || !br || br === 15 || s === 3) { o++; if (++miss > 65536) break; continue; }
    const r = [44100, 48000, 32000][s] / (v === 3 ? 1 : v === 2 ? 2 : 4); if (sr && r !== sr) { o++; continue; } sr = r; spf = v === 3 ? 1152 : 576;
    const n = Math.floor((v === 3 ? 144 : 72) * (v === 3 ? BR1 : BR2)[br] * 1000 / r) + p; if (o + n > b.length) break;
    if (!at.length) { let x = 0; for (let i = o + 4; i < o + 44; i++) if ((b[i] === 88 && b[i + 1] === 105 && b[i + 2] === 110 && b[i + 3] === 103) || (b[i] === 73 && b[i + 1] === 110 && b[i + 2] === 102 && b[i + 3] === 111)) x = 1; if (x) { o += n; continue; } }   /* 정보만 든 첫 조각은 뺌 */
    at.push(o); o += n; }
  at.push(o); return { at, sr, spf };
}
export function curveOf(T) { const N = 1025, c = new Float32Array(N), P = (i) => (i < 0 ? 2 * T.c[0] - T.c[1] : i > 32 ? 2 * T.c[32] - T.c[31] : T.c[i]); for (let n = 0; n < N; n++) { const p = Math.min(31.9999, n / 32), i = p | 0, t = p - i, A = P(i - 1), B = P(i), C = P(i + 1), D = P(i + 2); c[n] = 0.5 * (2 * B + (C - A) * t + (2 * A - 5 * B + 4 * C - D) * t * t + (3 * B - A - 3 * C + D) * t * t * t); } return c; }
let RAW = null;   /* 지금 곡의 MP3만 들고 있음: 관을 또 바꿀 때 다시 안 받게 */
export async function bake(u, k, get, stop, hold) {
  const T = k === '_' ? { c: Array.from({ length: 33 }, (_, i) => (i - 16) / 12.8), f: [], g: 1 } : k.slice(0, 3) === 'eq:' ? (() => { const q = JSON.parse(k.slice(3)); return { c: Array.from({ length: 33 }, (_, i) => (i - 16) / 12.8), f: q.f, g: q.g }; })() : TONE[k], OC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!T || !OC) return null;
  if (!RAW || RAW.u !== u) { const x = await (await get(u)).arrayBuffer(); if (stop()) return null; if (!hold) return work(new Uint8Array(x)); RAW = { u, b: new Uint8Array(x) }; }
  return work(RAW.b);
  async function work(b) { const { at, sr, spf } = frames(b), n = at.length - 1; if (n < 50 || !sr) return null;
  const L = 24, STEP = Math.round(20 * sr / spf), out = [], curve = curveOf(T); let total = 0;
  const one = async (s, j) => { if (stop()) return;
    const a = Math.max(0, s - L), e = Math.min(n, s + STEP), z = Math.min(n, e + 4), skip = (s - a) * spf, len = (e - s) * spf, ctx = new OC(2, skip + len, sr);
    const part = b.slice(at[a], at[z]).buffer, buf = await new Promise((y, no) => { const p = ctx.decodeAudioData(part, y, no); if (p && p.catch) p.catch(no); });
    const q = ctx.createBufferSource(); q.buffer = buf; const g = ctx.createGain(), w = ctx.createWaveShaper(), o = ctx.createGain(); g.gain.value = 0.8; w.curve = curve; w.oversample = '4x'; o.gain.value = T.g * 0.885;
    const F = T.f.map(([t, f, d, Q]) => { const x = ctx.createBiquadFilter(); x.type = { pk: 'peaking', ls: 'lowshelf', hs: 'highshelf', hp: 'highpass' }[t]; x.frequency.value = f; if (d != null) x.gain.value = d; x.Q.value = t === 'hp' ? -3 : Q || 0.7; return x; });
    [q, g, w, ...F, o].reduce((p, x) => (p.connect(x), x)).connect(ctx.destination); q.start();
    const r = await new Promise((y, no) => { ctx.oncomplete = (ev) => y(ev.renderedBuffer); const p = ctx.startRendering(); if (p && p.catch) p.catch(no); });
    const l = r.getChannelData(0), R = r.getChannelData(1), pcm = new Int16Array(len * 2), lim = (x) => { const m = Math.abs(x); return m <= 0.82 ? x : Math.sign(x) * (0.82 + 0.17 * Math.tanh((m - 0.82) / 0.17)); };   /* 꼭대기만 부드럽게 눌러 깨지지 않게 */
    for (let i = 0; i < len; i++) { pcm[2 * i] = lim(l[skip + i]) * 32767; pcm[2 * i + 1] = lim(R[skip + i]) * 32767; }
    out[j] = new Blob([pcm]); total += pcm.byteLength; };
  let nx = 0; const run = async () => { while (nx * STEP < n && !stop()) { const j = nx++; await one(j * STEP, j); } }; await Promise.all([run(), run(), run(), run()]); if (stop()) return null;   /* 네 조각씩 한꺼번에 (기다림 줄이기) */
  const h = new DataView(new ArrayBuffer(44)), W = (p, t) => { for (let i = 0; i < 4; i++) h.setUint8(p + i, t.charCodeAt(i)); };
  W(0, 'RIFF'); h.setUint32(4, 36 + total, true); W(8, 'WAVE'); W(12, 'fmt '); h.setUint32(16, 16, true); h.setUint16(20, 1, true); h.setUint16(22, 2, true); h.setUint32(24, sr, true); h.setUint32(28, sr * 4, true); h.setUint16(32, 4, true); h.setUint16(34, 16, true); W(36, 'data'); h.setUint32(40, total, true);
  return new Blob([h.buffer, ...out], { type: 'audio/wav' });
}
}
