/* 기계 소리 (형 2026-12-04: 버튼·전원 효과음) — 녹음이 아니라 이 자리에서 만든 소리.
   음악은 건드리지 않음: 따로 만든 소리 장치 하나로 짧은 조각만 냄 (아이폰 포함).
   아이폰은 손가락을 뗄 때 허락이 나므로, 첫 손짓의 소리만 잠깐 들고 있다가 냄. */
const SR = 44100;
/* 조각: c=딸깍(좁은 잡음) m=울림(몸통) r=문지름 t=음 — [종류, 시각, 주파수, 크기, 길이(초)] */
const PIECES = {
  /* TAPE 2 · 무거운 기계식 건반: 눌림 → 걸쇠 철컥 */
  t2key: [0.30, ['c', 0, 1500, 0.5, 0.010], ['m', 0, 310, 0.35, 0.030], ['c', 0.085, 2300, 0.9, 0.012], ['c', 0.097, 1100, 0.8, 0.016], ['m', 0.092, 230, 0.8, 0.055], ['m', 0.092, 1850, 0.14, 0.030]],
  t2play: [0.36, ['c', 0, 1500, 0.5, 0.010], ['m', 0, 290, 0.35, 0.030], ['c', 0.085, 2100, 1, 0.014], ['c', 0.099, 900, 0.9, 0.020], ['m', 0.092, 190, 1, 0.075], ['m', 0.094, 1500, 0.16, 0.035], ['c', 0.175, 1700, 0.35, 0.012], ['r', 0.18, 800, 0.10, 0.22]],
  t2wind: [0.32, ['c', 0, 1500, 0.5, 0.010], ['m', 0, 310, 0.35, 0.030], ['c', 0.085, 2300, 0.9, 0.012], ['m', 0.092, 240, 0.8, 0.055], ['r', 0.11, 1500, 0.14, 0.34]],
  t2stop: [0.30, ['c', 0, 1400, 0.5, 0.010], ['m', 0, 280, 0.4, 0.035], ['c', 0.070, 2700, 0.8, 0.010], ['c', 0.094, 1900, 0.9, 0.012], ['m', 0.090, 260, 0.6, 0.045], ['c', 0.112, 3000, 0.35, 0.008]],
  t2pause: [0.22, ['c', 0, 1700, 0.5, 0.010], ['c', 0.075, 2500, 0.8, 0.010], ['m', 0.078, 340, 0.5, 0.035]],
  lever: [0.16, ['c', 0, 2600, 0.9, 0.008], ['c', 0.013, 1500, 0.5, 0.008], ['m', 0.012, 520, 0.25, 0.022]],
  /* TAPE 1 · 가벼운 건반 + 안쪽 솔레노이드 */
  t1key: [0.22, ['c', 0, 2100, 0.8, 0.010], ['m', 0, 420, 0.3, 0.025], ['c', 0.060, 1200, 0.7, 0.014], ['m', 0.060, 210, 0.6, 0.050]],
  /* CD 1·2 · 요즘 기기의 짧은 단추: '딱' 한 번, 울림·떼는 소리 없음 (형 2026-12-04) */
  cd1key: [0.20, ['c', 0, 3400, 0.9, 0.005], ['m', 0, 1900, 0.35, 0.0035]],
  cd2key: [0.20, ['c', 0, 2900, 0.9, 0.005], ['m', 0, 1500, 0.40, 0.004]],
  lidOpen: [0.15, ['c', 0, 1800, 0.8, 0.010], ['r', 0.02, 900, 0.22, 0.34], ['m', 0.36, 300, 0.25, 0.030]],
  lidClose: [0.22, ['r', 0, 900, 0.16, 0.26], ['c', 0.27, 1500, 0.8, 0.012], ['m', 0.27, 220, 0.8, 0.060]],
  /* LP · 묵직한 단추 + 모터 릴레이 / 바늘 올림대 */
  lpkey: [0.20, ['c', 0, 1700, 0.8, 0.010], ['m', 0, 360, 0.5, 0.030], ['c', 0.070, 1200, 0.6, 0.012], ['m', 0.070, 180, 0.6, 0.060]],
  cue: [0.14, ['c', 0, 2000, 0.8, 0.009], ['m', 0, 480, 0.35, 0.026], ['r', 0.03, 600, 0.12, 0.28]],
  /* 라디오 1 · 플라스틱 단추, 튜닝 바퀴 한 칸 / 라디오 2 · 고무 단추, 노브 한 칸 */
  radkey: [0.18, ['c', 0, 1900, 0.8, 0.010], ['m', 0, 650, 0.35, 0.022], ['c', 0.050, 2400, 0.35, 0.007]],
  detent: [0.08, ['c', 0, 3000, 0.9, 0.005], ['m', 0, 1100, 0.2, 0.010]],
  dabkey: [0.13, ['c', 0, 1300, 0.7, 0.010], ['m', 0, 450, 0.4, 0.024]],
  dabtick: [0.045, ['c', 0, 2200, 0.9, 0.005]],
  /* TV 1 · 무거운 채널 다이얼, 단추 / TV 2 · 부드러운 노브 */
  tvdial: [0.30, ['c', 0, 1300, 0.9, 0.014], ['m', 0, 240, 0.8, 0.050], ['c', 0.030, 2000, 0.6, 0.010], ['m', 0.030, 700, 0.2, 0.025]],
  tv2dial: [0.14, ['c', 0, 1900, 0.8, 0.008], ['m', 0, 480, 0.4, 0.024]],
  /* TV 3 · 전동 스크린: 딸깍 → 모터 윙 3.5초 → 멈춤 턱 (형 12/16) */
  scrDown: [0.15, /* 형 12/16 '절반으로' */ ['c', 0, 1500, 0.35, 0.012], ['m', 0, 300, 0.25, 0.05], ['r', 0.04, 700, 0.5, 3.55], ['r', 0.04, 1700, 0.175, 3.55], ['r', 0.3, 1100, 0.25, 3.0], ['c', 3.62, 1300, 1.8, 0.014], ['m', 3.62, 220, 2.2, 0.09]] /* 형 12/16 '스르륵 절반, 다 내려오면 탁(안 들림)': 모터 절반, 끝 탁 크게 */ /* 12/16 '소리 안 남': 노트북 스피커가 못 내는 낮은 웅 → 윙 하는 중간 음으로, 딸깍은 줄임 */,
  tvkey: [0.22, ['c', 0, 1700, 0.8, 0.011], ['m', 0, 330, 0.5, 0.035], ['c', 0.060, 2200, 0.4, 0.008]],
  /* 전원 — 기기 성격대로 */
  onAmp: [0.26, ['c', 0, 2300, 0.9, 0.012], ['m', 0, 400, 0.35, 0.030], ['c', 0.20, 1500, 0.7, 0.012], ['m', 0.20, 170, 0.8, 0.090]],            /* 스위치 → 잠시 뒤 릴레이 */
  offAmp: [0.20, ['c', 0, 1900, 0.9, 0.012], ['m', 0.004, 190, 0.6, 0.060]],
  onT2: [0.30, ['c', 0, 1600, 0.9, 0.014], ['m', 0, 260, 0.6, 0.045], ['c', 0.032, 2400, 0.5, 0.010], ['c', 0.24, 1300, 0.6, 0.012], ['m', 0.24, 150, 0.7, 0.10]],     /* 레버 → 릴레이 */
  offT2: [0.26, ['c', 0, 1400, 0.9, 0.014], ['m', 0, 230, 0.7, 0.055], ['c', 0.026, 2200, 0.4, 0.010]],
  onRad: [0.18, ['c', 0, 2000, 0.9, 0.011], ['m', 0, 500, 0.35, 0.026], ['m', 0.10, 180, 0.5, 0.080], ['r', 0.10, 2600, 0.06, 0.30]],               /* 딸깍 → 스피커 툭, 살짝 쉭 */
  offRad: [0.14, ['c', 0, 1800, 0.9, 0.010], ['m', 0.01, 200, 0.4, 0.050]],
  onDab: [0.11, ['t', 0, 660, 0.5, 0.16], ['t', 0.11, 988, 0.6, 0.26]],                                                                             /* 디지털: 낮은 음 → 높은 음 */
  offDab: [0.10, ['t', 0, 988, 0.5, 0.14], ['t', 0.10, 660, 0.6, 0.22]],
  onTv: [0.32, ['c', 0, 1500, 0.9, 0.014], ['m', 0, 280, 0.6, 0.040], ['m', 0.06, 118, 0.9, 0.34], ['m', 0.06, 236, 0.35, 0.22], ['r', 0.10, 3800, 0.05, 0.6]], /* 단추 → 브라운관 웅 */
  offTv: [0.26, ['c', 0, 1500, 0.9, 0.014], ['m', 0, 280, 0.6, 0.040], ['r', 0.03, 3000, 0.10, 0.22], ['m', 0.04, 130, 0.4, 0.12]],
  onTv2: [0.18, ['c', 0, 1900, 0.9, 0.010], ['m', 0, 420, 0.4, 0.030], ['m', 0.09, 150, 0.5, 0.12]],
  offTv2: [0.15, ['c', 0, 1800, 0.9, 0.010], ['m', 0, 360, 0.4, 0.030]],
  /* 카세트 문·테이프 (형 2026-12-01 것을 같은 방식으로) */
  unlatch: [0.18, ['c', 0, 2600, 0.8, 0.012], ['c', 0.018, 1200, 0.6, 0.012], ['m', 0.018, 240, 0.4, 0.05], ['r', 0.05, 700, 0.12, 0.55]],
  open: [0.07, ['m', 0, 190, 0.7, 0.06], ['c', 0, 1500, 0.5, 0.008]],
  close: [0.24, ['c', 0, 1900, 0.9, 0.012], ['c', 0.007, 3200, 0.5, 0.008], ['m', 0, 220, 0.7, 0.07]],
  seat: [0.18, ['c', 0, 1400, 0.8, 0.012], ['m', 0, 200, 0.6, 0.06]],
  eject: [0.13, ['c', 0, 2400, 0.8, 0.008], ['r', 0.01, 1200, 0.15, 0.25]],
};
export function renderPiece(name) {
  const P = PIECES[name], list = P.slice(1), N = Math.ceil(SR * (Math.max(...list.map((p) => p[1] + (p[0] === 'm' ? p[4] * 5 : p[0] === 'c' ? p[4] * 1.6 : p[4]))) + 0.02)), d = new Float32Array(N);
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1; };
  for (const [k, at, f, a, len] of list) { const s0 = Math.round(at * SR), n = Math.min(N - s0, Math.round(SR * (k === 'm' ? len * 5 : k === 'c' ? len * 1.6 : len)));
    if (k === 'm' || k === 't') { for (let i = 0; i < n; i++) { const t = i / SR, env = k === 'm' ? Math.min(1, i / 40) * Math.exp(-t / len) : Math.min(1, t / 0.006) * Math.exp(-t / (len * 0.35)) * Math.min(1, (n - i) / 400); d[s0 + i] += a * env * Math.sin(2 * Math.PI * f * t); } continue; }
    /* 잡음: c는 좁게 거른 짧은 알갱이, r은 낮게 거른 긴 쓸림 */
    const Q = k === 'c' ? 1.3 : 0.7, w = 2 * Math.PI * f / SR, al = Math.sin(w) / (2 * Q), c = Math.cos(w), a0 = 1 + al, b = k === 'c' ? [al, 0, -al] : [(1 - c) / 2, 1 - c, (1 - c) / 2];
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < n; i++) { const u = i / n, env = k === 'c' ? Math.exp(-i / (len * SR * 0.3)) : Math.sin(Math.PI * u) ** 0.7, x = rnd() * env, y = (b[0] * x + b[1] * x1 + b[2] * x2 + 2 * c * y1 - (1 - al) * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; d[s0 + i] += a * y * (k === 'c' ? 1.8 : 1.6); } }
  let pk = 0; for (const v of d) pk = Math.max(pk, Math.abs(v)); const g = P[0] / (pk || 1); for (let i = 0; i < N; i++) d[i] *= g * Math.min(1, (N - i) / 200);
  return d;
}
/* 형 12/17 '빠르게 감을 때 찌지직 소리': 진짜 곡 소리는 못 꺼내서(Roon·Apple Music) 감는 동안 효과음을 이어서 틈 — 1초짜리를 끊김 없이 되풀이 */
export function renderLoop(kind) { const N = SR, d = new Float32Array(N); let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1; };
  const bp = (f, Q) => { const w = 2 * Math.PI * f / SR, al = Math.sin(w) / (2 * Q), c = Math.cos(w), a0 = 1 + al; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; return (x) => { const y = (al * x - al * x2 + 2 * c * y1 - (1 - al) * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; }; };
  if (kind === 'tape') { const f1 = bp(1700, 0.6), f2 = bp(420, 0.8); for (let i = 0; i < N; i++) { const t = i / SR, fl = 1 + 0.18 * Math.sin(2 * Math.PI * 6 * t) + 0.08 * Math.sin(2 * Math.PI * 13 * t); d[i] = 0.16 * Math.sin(2 * Math.PI * 118 * t) + 0.06 * Math.sin(2 * Math.PI * 236 * t) + 0.9 * f1(rnd()) * fl + 0.5 * f2(rnd()) * fl; } }   /* 모터 웅 + 테이프 쓸리는 쉬익, 살짝 출렁임 */
  else { const G = 16; for (let g = 0; g < G; g++) { const s0 = Math.round(g * N / G), n = Math.round(SR * 0.03), f = bp(g % 2 ? 3300 : 2400, 1.4), tf = g % 3 === 0 ? 1600 : g % 3 === 1 ? 2000 : 1800; for (let i = 0; i < n && s0 + i < N; i++) { const t = i / SR, env = Math.min(1, i / 30) * Math.exp(-t / 0.009); d[s0 + i] += env * (1.4 * f(rnd()) + 0.25 * Math.sin(2 * Math.PI * tf * t)); } } const h = bp(5000, 0.5); for (let i = 0; i < N; i++) d[i] += 0.05 * h(rnd()); }   /* CD 서치: 1초에 16번 짧은 디지털 '칫' + 아주 약한 바탕 */
  let pk = 0; for (const v of d) pk = Math.max(pk, Math.abs(v)); const g = (kind === 'tape' ? 0.10 : 0.113) / (pk || 1);   /* 형 12/17 '지금의 3분의 1로' */ for (let i = 0; i < N; i++) d[i] *= g; return d; }
export const SFX_NAMES = Object.keys(PIECES);
function wavUrl(d, sr, k) { const n = d.length, v = new DataView(new ArrayBuffer(44 + n * 2)), w = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, d[i] * k)) * 32767, true); return URL.createObjectURL(new Blob([v.buffer], { type: 'audio/wav' })); }
export function createSfx({ phone, getAC }) { return phone ? phoneSfx() : deskSfx(getAC); }
/* 아이폰 (형 2026-12-04: 음악은 나오는데 효과음만 안 남) — WebAudio를 쓰지 않고 음악과 똑같은 소리 요소로 짧은 조각을 틈. 음악 요소는 건드리지 않음 */
/* 효과음 크기 (형 2026-12-04 설정 창): 0 Off · 1 Low · 2 Mid(지금 크기) · 3 High */
const LV = [0, 0.5, 1, 1.8];
export const sfxLevel = () => { const v = +localStorage.getItem('apSfx'); return localStorage.getItem('apSfx') === null || !(v >= 0 && v <= 3) ? 2 : v; };
function phoneSfx() {
  const els = {}; let wait = null, ok = false; /* ok: 손짓 한 번으로 소리 허락을 받음 */
  const el = (k) => { const id = k + sfxLevel(); return els[id] || (els[id] = (() => { const a = new Audio(); a.preload = 'auto'; a.src = wavUrl(renderPiece(k), SR, Math.min(0.9, 0.26 * LV[sfxLevel()])); return a; })()); }; /* 아이폰은 볼륨을 못 바꿔서 크기를 파일에 넣음 */
  const fire = (k, auto) => { const a = el(k); try { if (a.currentTime > 0) a.currentTime = 0; } catch (e) {} window.__sfxAt = Date.now(); const p = a.play(); if (p) p.then(() => { ok = true; api.n++; api.last = k; if (wait && wait.k === k) wait = null; }).catch(() => { if (!auto) wait = { k, t: Date.now() }; }); };
  /* 손가락이 닿는 순간엔 허락이 안 날 수 있음 → 그때는 손을 뗄 때 냄 */
  const up = () => { const w = wait; if (!w) return; wait = null; if (Date.now() - w.t < 900) fire(w.k, true); };
  for (const t of ['touchend', 'click']) addEventListener(t, up, { capture: true, passive: true });
  let lp = null; const loops = {};
  const loopOn = (k) => { if (!sfxLevel()) return; const id = k + sfxLevel(); const a = loops[id] || (loops[id] = (() => { const x = new Audio(); x.loop = true; x.preload = 'auto'; x.src = wavUrl(renderLoop(k), SR, Math.min(0.9, 0.26 * LV[sfxLevel()])); return x; })()); loopOff(); lp = a; try { a.currentTime = 0; } catch (e) {} const p = a.play(); if (p) p.catch(() => {}); };
  const loopOff = () => { if (!lp) return; try { lp.pause(); } catch (e) {} lp = null; };
  const api = { n: 0, last: '', state: () => ok, loop: loopOn, stopLoop: loopOff, play(k, auto) { if (!PIECES[k] || !sfxLevel()) return; try { if (auto && !ok) return; if (!auto && !ok) wait = { k, t: Date.now() }; fire(k, auto); } catch (e) {} } };
  return api;
}
function deskSfx(getAC) {
  let ac = null, out = null, wait = null; const bufs = {};
  const make = () => { if (ac) return ac; ac = getAC(); if (ac) { out = ac.createGain(); out.gain.value = 0.2; out.connect(ac.destination); } return ac; };
  const fire = (name) => { const b = bufs[name] || (bufs[name] = (() => { const d = renderPiece(name), x = ac.createBuffer(1, d.length, SR); x.getChannelData(0).set(d); return x; })()); const s = ac.createBufferSource(); s.buffer = b; s.playbackRate.value = /^(on|off)Dab/.test(name) ? 1 : 0.985 + Math.random() * 0.03; /* 매번 똑같지 않게 */ out.gain.value = 0.2 * LV[sfxLevel()]; s.connect(out); s.start(); api.n++; api.last = name; };
  const go = () => { if (!ac || ac.state !== 'running' || !wait) return; const w = wait; wait = null; if (Date.now() - w.t < 900) fire(w.k); };
  const wake = () => { if (!make()) return; if (!ac._w) { ac._w = 1; ac.addEventListener('statechange', go); } if (ac.state !== 'running') ac.resume().then(() => { go(); setTimeout(go, 60); }).catch(() => {}); else go(); };
  let lsrc = null; const lbufs = {};
  const loopOff = () => { if (!lsrc) return; try { lsrc.stop(); } catch (e) {} lsrc = null; };
  const loopOn = (k) => { if (!sfxLevel() || !make()) return; loopOff(); const b = lbufs[k] || (lbufs[k] = (() => { const d = renderLoop(k), x = ac.createBuffer(1, d.length, SR); x.getChannelData(0).set(d); return x; })()); const s = ac.createBufferSource(); s.buffer = b; s.loop = true; out.gain.value = 0.2 * LV[sfxLevel()]; s.connect(out); if (ac.state !== 'running') ac.resume().catch(() => {}); s.start(); lsrc = s; };
  const api = { n: 0, last: '', state: () => ac && ac.state, loop: loopOn, stopLoop: loopOff,
    play(name, auto) { if (!PIECES[name] || !sfxLevel()) return; try { /* auto = 누른 게 아니라 저절로 나는 소리: 허락 전이면 건너뜀 */
      if (auto && !(navigator.userActivation && navigator.userActivation.hasBeenActive)) return; if (!make()) return; if (ac.state === 'running') fire(name); else { wait = { k: name, t: Date.now() }; wake(); } } catch (e) {} } };
  return api;
}
