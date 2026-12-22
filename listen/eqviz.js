/* 형 12/22 '내 파일은 음악 추적 가능하니 데모 때 쓴 이퀄라이저 왼쪽 하단에, 무드 말고 포커스, 타입도 교체 가능하게'
   데스크탑 + 우리가 직접 트는 소리(데모·내 파일)만: 실제 소리를 나눠 그림. Apple Music·Roon은 소리 데이터를 안 줘서 안 띄움.
   누르면 다음 모양 (Glow → Bars → 띠 → 끔), 고른 것은 apEqViz에 기억. */
const TYPES = ['glow', 'bars', 'ribbon', 'off']; /* 형 12/22 '4가지로, 하나는 사라지는 거': off = 안 보임(누를 자리만 남음, 다시 누르면 Glow) */ /* 형 12/22 '1,2,3' — 빛줄기(beam) 그림은 남겨 두고 목록에서만 뺌 */ /* 형 12/22 '첫번째 두번째만' + 클래시컬 아틀라스의 띠·빛줄기 (거기선 소리 흉내, 여기선 실제 소리) */
const COL = [[255, 80, 190], [190, 90, 255], [40, 170, 255], [80, 220, 255], [255, 255, 255], [150, 230, 200], [120, 120, 255], [200, 110, 255]];
let type = (() => { try { const v = localStorage.getItem('apEqViz'); return TYPES.includes(v) ? v : 'glow'; } catch (e) { return 'glow'; } })();
const cv = document.createElement('canvas'); cv.id = 'apEqViz'; cv.title = 'Equalizer — click to change style';
cv.style.cssText = 'position:fixed!important;left:28px!important;top:auto!important;right:auto!important;bottom:30px!important;width:240px!important;height:72px!important;z-index:30;cursor:pointer;opacity:0;transition:opacity .4s;pointer-events:none';
document.body.appendChild(cv); const g = cv.getContext('2d');
cv.addEventListener('click', (e) => { e.stopPropagation(); type = TYPES[(TYPES.indexOf(type) + 1) % TYPES.length]; try { localStorage.setItem('apEqViz', type); } catch (er) {} });
const NB = 24, lv = new Float32Array(NB), pk = new Float32Array(NB); let fd = null, td = null, vu = 0, show = 0, last = 0;
const edges = Array.from({ length: NB + 1 }, (_, i) => 40 * Math.pow(16000 / 40, i / NB));
const bands = (an) => { if (!fd || fd.length !== an.frequencyBinCount) fd = new Uint8Array(an.frequencyBinCount); an.getByteFrequencyData(fd); const hz = an.context.sampleRate / an.fftSize;
  for (let i = 0; i < NB; i++) { const a = Math.max(1, Math.floor(edges[i] / hz)), b = Math.max(a + 1, Math.floor(edges[i + 1] / hz)); let m = 0; for (let k = a; k < b && k < fd.length; k++) m = Math.max(m, fd[k]); const v = Math.pow(m / 255, 1.6); lv[i] += (v - lv[i]) * (v > lv[i] ? 0.4 : 0.09); } };
const cAt = (f) => { const x = f * (COL.length - 1), i = Math.min(COL.length - 2, Math.floor(x)), t = x - i, A = COL[i], B = COL[i + 1]; return [0, 1, 2].map((k) => Math.round(A[k] + (B[k] - A[k]) * t)); };
const draw = {
  glow(W, H) { const base = H - 3, n = 8; g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) { const v = (lv[i * 3] + lv[i * 3 + 1] + lv[i * 3 + 2]) / 3, x = W * (0.06 + 0.88 * (i + 0.5) / n), r = W / n * 1.15, ht = (0.06 + 0.94 * v) * (base - 2), [R, G, B] = COL[i];
      g.save(); g.translate(x, base); g.scale(1, ht / r); const gr = g.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, `rgba(${R},${G},${B},${0.55 + 0.4 * v})`); gr.addColorStop(0.5, `rgba(${R},${G},${B},${0.18 + 0.2 * v})`); gr.addColorStop(1, `rgba(${R},${G},${B},0)`); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, Math.PI, 2 * Math.PI); g.fill(); g.restore(); }
    const ln = g.createLinearGradient(0, 0, W, 0); for (let i = 0; i < n; i++) { const [R, G, B] = COL[i]; ln.addColorStop((i + 0.5) / n, `rgba(${R},${G},${B},.9)`); } g.fillStyle = ln; g.fillRect(0, base - 1, W, 2); g.globalCompositeOperation = 'source-over'; },
  bars(W, H, dpr) { const n = NB, gap = 3 * dpr, bw = (W - gap * (n - 1)) / n;
    for (let i = 0; i < n; i++) { const h = Math.max(2 * dpr, lv[i] * (H - 6 * dpr)); pk[i] = Math.max(pk[i] - 0.012, lv[i]); const x = i * (bw + gap); g.fillStyle = `rgba(255,255,255,${0.35 + 0.5 * lv[i]})`; g.fillRect(x, H - h, bw, h); g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(x, H - pk[i] * (H - 6 * dpr) - 3 * dpr, bw, 1.5 * dpr); } },
  off() {},
  ribbon(W, H, dpr) { const N = 110, mid = Math.round(H * 0.55), A = mid - 2 * dpr, B = (H - mid) * 0.85, xs = (i) => W * i / (N - 1);
    const ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, env = (i) => { const x = i / (N - 1); return ss(0.02, 0.22, x) * ss(0.02, 0.22, 1 - x); };
    const at = (x) => { const f = x * (NB - 1), i = Math.min(NB - 2, Math.floor(f)), t = f - i; return lv[i] + (lv[i + 1] - lv[i]) * t; }; /* 왼쪽 = 낮은음 */
    g.beginPath(); g.moveTo(0, mid); for (let i = 0; i < N; i++) g.lineTo(xs(i), mid - A * Math.min(1, 0.08 + 1.1 * at(i / (N - 1))) * env(i)); g.lineTo(W, mid); g.closePath();
    let gr = g.createLinearGradient(0, 0, 0, mid); gr.addColorStop(0, 'rgba(236,92,140,.95)'); gr.addColorStop(1, 'rgba(236,92,140,.08)'); g.fillStyle = gr; g.shadowColor = 'rgba(236,92,140,.5)'; g.shadowBlur = 8 * dpr; g.fill();
    g.beginPath(); g.moveTo(0, mid); for (let i = 0; i < N; i++) g.lineTo(xs(i), mid + B * Math.min(1, 0.06 + 1.0 * Math.pow(at(i / (N - 1)), 0.75)) * env(i)); g.lineTo(W, mid); g.closePath();
    gr = g.createLinearGradient(0, mid, 0, H); gr.addColorStop(0, 'rgba(40,170,220,.08)'); gr.addColorStop(1, 'rgba(40,170,220,.75)'); g.fillStyle = gr; g.shadowColor = 'rgba(40,170,220,.4)'; g.fill(); g.shadowBlur = 0;
    g.strokeStyle = 'rgba(60,200,200,.7)'; g.lineWidth = dpr; g.beginPath(); g.moveTo(0, mid); g.lineTo(W, mid); g.stroke(); },
  beam(W, H, dpr) { const lobes = ['236,92,140', '170,90,230', '60,140,240', '40,190,220', '60,210,180', '236,92,140', '120,110,240'], n = lobes.length, T = performance.now() / 1000;
    let tot = 0; for (let i = 0; i < NB; i++) tot += lv[i]; tot = Math.min(1, tot / NB * 2.2); g.globalCompositeOperation = 'lighter';
    for (let k = 0; k < n; k++) { const c = (k - (n - 1) / 2) / ((n - 1) / 2), bi = Math.floor(k * NB / n), L = Math.min(1, (lv[bi] + lv[Math.min(NB - 1, bi + 1)] + lv[Math.min(NB - 1, bi + 2)]) / 3 * 1.6), flow = Math.sin(T * (0.5 + k * 0.13) + k) * 0.05, x = W * (0.5 + c * (0.17 + 0.13 * tot) + flow);
      const h = H * (0.15 + 1.05 * L * (1 - Math.abs(c) * 0.35)), w = W * (0.11 + 0.07 * tot), gr = g.createRadialGradient(x, H, 0, x, H, 1);
      gr.addColorStop(0, `rgba(${lobes[k]},${0.55 + 0.35 * L})`); gr.addColorStop(0.45, `rgba(${lobes[k]},${0.22 + 0.2 * L})`); gr.addColorStop(1, `rgba(${lobes[k]},0)`);
      g.save(); g.setTransform(w, 0, 0, h, x * (1 - w), H * (1 - h)); g.fillStyle = gr; g.beginPath(); g.arc(x, H, 1, 0, Math.PI * 2); g.fill(); g.restore(); }
    const cw = W * (0.25 + 0.4 * tot), g2 = g.createLinearGradient(W / 2 - cw, 0, W / 2 + cw, 0); g2.addColorStop(0, 'rgba(60,200,200,0)'); g2.addColorStop(0.5, `rgba(255,255,255,${0.35 + 0.5 * tot})`); g2.addColorStop(1, 'rgba(60,200,200,0)');
    g.fillStyle = g2; g.fillRect(W / 2 - cw, H - 2 * dpr, cw * 2, 2 * dpr); g.globalCompositeOperation = 'source-over'; },
};
const frame = (T) => { requestAnimationFrame(frame); if (T - last < 30) return; last = T;
  const an = window.__demoAn, au = window.__demoAu, play = !!(an && au && !au.paused), mood = window.__apMoodNow ? window.__apMoodNow() : false, off = document.documentElement.classList.contains('ui-off');
  const want = play && !mood && !off; if (want !== !!show) { show = want ? 1 : 0; cv.style.opacity = want ? '1' : '0'; cv.style.pointerEvents = want ? 'auto' : 'none'; } if (!show) return;
  const dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(240 * dpr), H = Math.round(72 * dpr); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  g.clearRect(0, 0, W, H); bands(an); draw[type](W, H, dpr, an); };
requestAnimationFrame(frame);
window.__eqViz = { set: (t) => { if (TYPES.includes(t)) type = t; }, get: () => type, TYPES };
