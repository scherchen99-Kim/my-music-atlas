/* 형 12/16 CD 무드 = 컬러 방 (형 사진 다섯 장): 무광 색 벽 모서리 · 색 바닥 · 무광 받침대 · 천장 반구 펜던트 · 창밖 나뭇잎 빛이 살랑
   햇살 거실(dayroom.js)과 같은 해·나뭇잎 그림자 장치를 씀 (같은 그리기 프로그램, 같은 FLOOR -0.080)
   o = { fx·fy: 기기 반폭·반깊이(닿는 그늘) } */
import * as G from '../vinyl/gl-util.js';
/* 형 12/16 '바닥과 벽이 같은 컬러': 바닥 = 뒷벽 색 */ /* 색 조합: back = 뒷벽, side = 왼벽(창), floor = 바닥, plinth = 받침대, lamp = 펜던트 겉 */
export const POPS = {
  /* 형 12/16 '색상 조합 4세트 추가' (캡처 4장) */
  keys: { backL: [0.045, 0.127, 0.465], back: [0.89, 0.50, 0.36], side: [0.045, 0.127, 0.465], floor: [0.85, 0.79, 0.72], fr: 0.85, plinth: [0.62, 0.60, 0.56], lamp: [0.89, 0.50, 0.36], clr: [0.89, 0.60, 0.50] },   /* 키보드: 파랑 | 살구 + 크림 바닥 */
  lichen: { backL: [0.45, 0.55, 0.70], back: [0.81, 0.55, 0.43], side: [0.45, 0.55, 0.70], floor: [0.37, 0.20, 0.10], fr: 0.85, plinth: [0.62, 0.60, 0.56], lamp: [0.81, 0.55, 0.43], clr: [0.81, 0.60, 0.50] },   /* Light Lichen | Wash + Grain 바닥 */
  pop: { backL: [0.10, 0.46, 0.43], back: [0.75, 0.066, 0.032], side: [0.10, 0.46, 0.43], floor: [0.89, 0.55, 0.026], fr: 0.85, plinth: [0.62, 0.60, 0.56], lamp: [0.75, 0.066, 0.032], clr: [0.80, 0.20, 0.10] },   /* 청록 | 빨강 + 노랑 바닥 */
  terra: { backL: [0.21, 0.44, 0.40], back: [0.40, 0.066, 0.04], side: [0.21, 0.44, 0.40], floor: [0.86, 0.82, 0.76], fr: 0.85, plinth: [0.62, 0.60, 0.56], lamp: [0.21, 0.44, 0.40], clr: [0.30, 0.50, 0.46] },   /* 청록 | 테라코타 + 밝은 바닥 (형 12/16 '같은 모양 지켜야지': 다른 세트처럼 세로로 나눔) */
  duo: { backL: [0.26, 0.70, 0.76], back: [0.95, 0.64, 0.07], side: [0.42, 0.80, 0.84], floor: [0.88, 0.16, 0.025], fr: 0.85, plinth: [0.62, 0.60, 0.56], lamp: [0.86, 0.50, 0.035], clr: [0.40, 0.72, 0.76] },   /* 형 12/16 캡처: 벽 자체가 하늘색|노랑으로 나뉨(판 덧대기 아님, 경계 x=-0.42), 노랑·하늘색은 사진 쪽 밝게, 바닥 주황(시험) */
  rose: { backL: [0.328, 0.105, 0.156], back: [0.631, 0.195, 0.06], side: [0.328, 0.105, 0.156], floor: [0.009, 0.014, 0.04], fr: 0.85, plinth: [0.62, 0.60, 0.56], lamp: [0.631, 0.195, 0.06], clr: [0.631, 0.195, 0.06] },   /* 형 12/16 첨부: Old Pink | Orange + Navy 바닥 */
  solar: { backL: [1.0, 0.93, 0.235], back: [0.117, 0.223, 0.468], side: [1.0, 0.93, 0.235], floor: [0.002, 0.019, 0.136], fr: 0.85, plinth: [0.62, 0.60, 0.56], lamp: [0.117, 0.223, 0.468], clr: [0.117, 0.223, 0.468] },   /* 형 12/16 첨부: 솔라 플레어 | 글로커스 블루 + 다크 사파이어 바닥 */
  blush: { backL: [0.165, 0.279, 0.242], back: [0.745, 0.168, 0.175], side: [0.165, 0.279, 0.242], floor: [0.823, 0.485, 0.451], fr: 0.85, plinth: [0.62, 0.60, 0.56], lamp: [0.745, 0.168, 0.175], clr: [0.745, 0.168, 0.175] },   /* 형 12/16 첨부: 그린그레이 | 코랄 + 연분홍 바닥 */
  yellow: { back: [0.72, 0.52, 0.06], side: [0.78, 0.60, 0.10], floor: [0.72, 0.52, 0.06], fr: 0.85, plinth: [0.62, 0.60, 0.56], lamp: [0.70, 0.50, 0.06], clr: [0.80, 0.64, 0.20] },
  corner: { back: [0.56, 0.13, 0.03], side: [0.86, 0.62, 0.18], floor: [0.56, 0.13, 0.03], fr: 0.85, plinth: [0.86, 0.62, 0.18], lamp: [0.86, 0.80, 0.70], clr: [0.76, 0.42, 0.20] },
  mint: { back: [0.18, 0.52, 0.42], side: [0.24, 0.58, 0.48], floor: [0.18, 0.52, 0.42], fr: 0.85, plinth: [0.64, 0.64, 0.62], lamp: [0.88, 0.88, 0.86], clr: [0.46, 0.72, 0.64] },
};
export const POP0 = 'blush';
/* 스피커 앞판: 네모에 둥근 구멍 + 구멍 안쪽 벽(깊이 dp) + 옆·위 두께 — 우퍼가 안으로 들어가 앉게 (형 12/16 '우퍼는 들어간 것처럼') */
function frontPlate(h, zc, r, dp, n = 96, sides = true) { const v = [], P = (x, y, z, nx, ny, nz) => v.push(x, y, z, nx, ny, nz), y0 = -h;
  for (let i = 0; i < n; i++) { const a0 = i / n * 2 * Math.PI, a1 = (i + 1) / n * 2 * Math.PI, C = (a) => [r * Math.cos(a), r * Math.sin(a)], Q = (a) => { const c = Math.cos(a), s = Math.sin(a), k = h / Math.max(Math.abs(c), Math.abs(s)); return [c * k, s * k]; };
    const c0 = C(a0), c1 = C(a1), q0 = Q(a0), q1 = Q(a1);
    for (const p of [c0, q0, q1, c0, q1, c1]) P(p[0], y0, zc + p[1], 0, -1, 0);
    [c0, c1, c1, c0, c1, c0].forEach((p, j) => { const yy = [0, 0, 1, 0, 1, 1][j] ? y0 + dp : y0; P(p[0], yy, zc + p[1], -p[0] / r, 0, -p[1] / r); }); }
  if (sides) for (const sx of [-1, 1]) for (const p of [[0, 0], [dp, 0], [dp, 2 * h], [0, 0], [dp, 2 * h], [0, 2 * h]]) P(sx * h, y0 + p[0], zc - h + p[1], sx, 0, 0);
  if (sides) for (const p of [[-h, 0], [h, 0], [h, dp], [-h, 0], [h, dp], [-h, dp]]) P(p[0], y0 + p[1], zc + h, 0, 0, 1);
  return new Float32Array(v); }
/* 주사위처럼 모든 모서리가 고르게 깎인 정육면체 (형 12/16 '모양내지 말고 주사위같이 깎인 육면체') — 가운데 z = h, 바닥 z = 0. 앞면(-y) 평평한 가운데는 비움(구멍 앞판이 채움) */
function diceCube(h, r, k = 8) { const v = [], a = h - r, T = []; for (let i = 0; i <= k; i++) T.push(-h + r * i / k); for (let i = 0; i <= k; i++) T.push(a + r * i / k);
  const map = (p) => { const q = p.map((x) => Math.max(-a, Math.min(a, x))), d = p.map((x, i) => x - q[i]), l = Math.hypot(...d) || 1, n = d.map((x) => x / l); return [q[0] + n[0] * r, q[1] + n[1] * r, q[2] + n[2] * r + h, ...n]; };
  const faces = [[0, 1, 2, -1], [0, 1, 2, 1], [1, 0, 2, -1], [1, 0, 2, 1], [2, 0, 1, -1], [2, 0, 1, 1]];   /* [고정 축, u 축, v 축, 부호] */
  for (const [ax, ua, va, sg] of faces) for (let i = 0; i + 1 < T.length; i++) for (let j = 0; j + 1 < T.length; j++) {
    if (ax === 1 && sg < 0 && i === k && j === k) continue;   /* 앞면 가운데 평평한 칸 */
    const pt = (u, w) => { const p = [0, 0, 0]; p[ax] = sg * h; p[ua] = u; p[va] = w; return map(p); };
    const A = pt(T[i], T[j]), B = pt(T[i + 1], T[j]), C = pt(T[i + 1], T[j + 1]), D = pt(T[i], T[j + 1]); v.push(...A, ...B, ...C, ...A, ...C, ...D); }
  return new Float32Array(v); }
/* 형 12/19 'CD도 밤 모드, 천장조명 활용': 해를 끄고 천장에 매달린 공 조명이 빛과 그림자를 만듦. p = 화면 밖 앞쪽에 매달린 공(주 조명), c = 빛 색, R = 퍼지는 크기 */
const PEN = { p: [-0.20, -0.30, 0.52], c: [13.6, 11.0, 8.2], R: 0.045, g: 5, gr: 0.016, e: [1.35, 1.06, 0.70], dark: 0.86 };
const SUN = { d: [-0.78, -0.40, 0.48], c: [3.3, 3.05, 2.55] };   /* 왼쪽 위 창으로 드는 오후 햇살 */

export class PopRoom {
  constructor(gl, FLOOR, o) { const m = (d) => G.mesh(gl, d); this.gl = gl; this.F = FLOOR; this.o = o; const F = FLOOR;
    const dome = G.lathe([[0.130, 0], [0.128, 0.022], [0.118, 0.052], [0.098, 0.080], [0.068, 0.101], [0.034, 0.113], [0, 0.117]], 72),   /* 반구 갓 (겉) */
      domeIn = G.lathe([[0, 0.110], [0.034, 0.106], [0.066, 0.094], [0.095, 0.073], [0.114, 0.046], [0.123, 0.018], [0.126, 0.001]], 72),   /* 갓 안쪽 (흰 반사면) */
      bulb = G.lathe([[0, -0.062], [0.026, -0.056], [0.046, -0.040], [0.058, -0.018], [0.062, 0.004]], 48);   /* 아래 반구 유리(젖빛) — Flowerpot 펜던트처럼 */
    this.LP = [-0.30, 0.24, F + 0.30];
    /* 형 12/16 캡처: 젖빛 유리 공 펜던트 여러 개 — 크기·높이 다르게, 가는 줄, 은은하게 켜짐 [x, y, 공 가운데 z, 반지름] */
    this.GLB = [[-0.40, 0.08, F + 0.35, 0.062], [-0.20, 0.26, F + 0.22, 0.040], [-0.62, 0.10, F + 0.23, 0.050]];   /* 형 12/16 스피커가 오른쪽에 서서 펜던트는 왼쪽 위로 */
    this._SP = [o && o.spx != null ? o.spx : 0.40, o && o.spy != null ? o.spy : 0.06, F];   /* CD 3은 작아서 스피커를 가까이 (형 12/16) */   /* 스피커 자리 (바닥 가운데) */   /* 펜던트 갓 아래 끝 자리: 기기 오른쪽 뒤 위 */
    this.m = { back: m(G.box(-4, 0.30, F - 0.95, 4, 0.33, F + 1.8)), backL: m(G.box(-4, 0.30, F - 0.95, -0.42, 0.33, F + 1.8)), backR: m(G.box(-0.42, 0.30, F - 0.95, 4, 0.33, F + 1.8)), backB: m(G.box(-4, 0.30, F - 0.95, 4, 0.33, F + 0.16)), backT: m(G.box(-4, 0.30, F + 0.16, 4, 0.33, F + 1.8)), floor: m(G.box(-6, -6, F - 0.02, 6, 6, F)),   /* 형 12/16 '탁자 말고 그냥 바닥과 벽': 기기가 바로 바닥에 */
      side: m(G.box(-1.63, -4, F - 0.95, -1.60, 0.33, F + 1.8)),   /* 형 12/21 '화면을 아래위로 줄이니 옆면 파란 게 보여': 창틀 없는 창 구멍이 파란 판처럼 보임 → 막아서 한 벽으로 (햇살 무늬는 따로 계산이라 그대로) */
      sideR: m(G.box(3.0, -4, F - 0.95, 3.03, 0.33, F + 1.8)),   /* 오른쪽 끝 벽: 넓고 납작한 창에서 뒷벽이 끝나 검은 구멍이 보이던 것 (형 12/21) */
      dome: m(dome), domeIn: m(domeIn), bulb: m(bulb), globe: m(G.lathe(Array.from({ length: 33 }, (_, i) => { const t = i / 32 * Math.PI; return [Math.sin(t), -Math.cos(t)]; }), 72)),
      gCord: this.GLB.map(([, , , r]) => m(G.merge(G.cyl(0.0011, 0.0011, r, 2.0, 10), G.cyl(0.0055, 0.0055, r - 0.004, r + 0.004, 20)))), cord: m(G.cyl(0.0022, 0.0022, 0.117, 2.0, 12)), cap: m(G.cyl(0.009, 0.009, 0.112, 0.134, 24)),
      /* 형 12/16 '모던한 스피커 한쪽, 방과 같은 색, 기하학 형태에 심플한 우퍼': 둥근 모서리 기둥 + 앞면 우퍼 하나 (우퍼는 z가 바깥 — 앞(-y)으로 돌려 붙임) */
      /* 형 12/16 캡처 '정사각형에 우퍼만 달린 같은 색': 둥근 정육면체 + 앞 테두리 + 큰 우퍼(굵은 고무 테·같은 색 콘·짙은 가운데 돔) + 구석 나사 넷 */
      spk: m(diceCube(0.10, 0.024)), spkFront: m(frontPlate(0.076, 0.10, 0.068, 0.04, 96, false)),
      spkRim: m(G.merge(G.box(-0.088, -0.1035, 0.010, 0.088, -0.0995, 0.016), G.box(-0.088, -0.1035, 0.184, 0.088, -0.0995, 0.190), G.box(-0.088, -0.1035, 0.010, -0.082, -0.0995, 0.190), G.box(0.082, -0.1035, 0.010, 0.088, -0.0995, 0.190))),
      wSur: m(G.lathe(Array.from({ length: 17 }, (_, i) => { const t = i / 16 * Math.PI; return [0.058 + 0.0115 * Math.cos(t), 0.0115 * Math.sin(t)]; }), 72)),
      wCone: m(G.lathe([[0.047, 0], [0.038, -0.008], [0.028, -0.016], [0.020, -0.021]], 72)),
      wCap: m(G.lathe(Array.from({ length: 25 }, (_, i) => { const r = 0.020 * (1 - i / 24), R = 0.029, h = 0.008; return [r, -0.021 + Math.sqrt(R * R - r * r) - (R - h)]; }), 96)),   /* 형 12/16 '요기 너무 튀어나왔다, 다른 스피커 모양 참조': 반구 → 콘 안에 얕게 앉은 납작한 돔 (높이 8mm, 콘 입구보다 안쪽), 결 안 보이게 촘촘히 */
      screw: m(G.lathe(Array.from({ length: 7 }, (_, i) => { const t = i / 6 * Math.PI / 2; return [0.0085 * Math.cos(t), 0.004 * Math.sin(t)]; }), 32)) };
    this.on = false; this.lvp = null; }
  begin(st, baseLvp) { { /* 형 12/16 '소리 날 때 우퍼 앞뒤로': Roon·Apple Music은 소리를 안 주니 판이 돌 때(재생 중) 박자 꿍 — 120bpm, 켜고 끌 때 부드럽게 */
      const t = performance.now() / 1000, sp = st.spin || 0, mv = Math.abs(sp - (this._sp ?? sp)) > 1e-5; this._sp = sp; this._mv = mv ? t : (this._mv || 0); this.env = (this.env || 0) + (((t - this._mv) < 0.4 ? 1 : 0) - (this.env || 0)) * 0.06;
      const ph = (t * 2) % 1, ac = Math.floor(t * 2) % 4 === 0 ? 1 : 0.7; this.pump = this.env * (0.0042 * ac * Math.exp(-ph * 6) + 0.0006 * Math.sin(t * 13)); }
    const k = Math.max(0, Math.min(1, st.pop ? st.popK ?? 1 : 0)), l = Math.hypot(...SUN.d), SD = SUN.d.map((x) => x / l);
    { const t = performance.now(), dt = t - (this.nt || 0), g = st.pop && st.pop.n ? 1 : 0; this.nt = t; if (!st.pop) this.n = null; else /* 형 12/21: 포커스에 있다 밤 무드로 오면 낮 방이 먼저 번쩍하던 것 */ this.n = this.n == null || dt > 400 ? g : this.n + Math.sign(g - this.n) * Math.min(Math.abs(g - this.n), dt / 700); }   /* 낮→밤: 햇빛이 먼저 지고, 그다음 펜던트가 켜짐 */
    const ni = this.n > 0.5, Q = this.Q = (typeof window !== 'undefined' && window.__pen) || PEN, c0 = [0, 0.08, -0.04]; this.KP = [Q.p[0], Q.p[1], this.F + Q.p[2]]; if (ni) { const v = this.KP.map((x, i) => x - c0[i]), q = Math.hypot(...v); v.forEach((x, i) => { SD[i] = x / q; }); } this.ni = ni; this.nk = ni ? this.n * 2 - 1 : 1 - this.n * 2; if (k > 0) st.dark = this.n * Q.dark * k;
    if (!this.lvp || this.lni !== ni) { this.lni = ni; const eye = c0.map((v, i) => v + SD[i] * 1.2); this.lvp = G.mul(G.ortho(-0.85, 0.85, -0.85, 0.85, 0.2, 2.6), G.lookAt(eye, c0).m); }
    this.k = k; this.SD = SD; this.P = POPS[(st.pop && st.pop.c) || POP0] || POPS[POP0]; this.on = k > 0 && !window.__shotBare; return this.on ? this.lvp : baseLvp; }
  clear() { const c = this.P.clr, k = this.k * (1 - 0.92 * this.n); this.gl.clearColor(0.004 + c[0] * k, 0.004 + c[1] * k, 0.005 + c[2] * k, 1); }
  uni(u) { const gl = this.gl; if (u.uDayLP) gl.uniform1f(u.uDayLP, 0); if (u.uGlb) gl.uniform4fv(u.uGlb, this.GLB.flatMap(([x, y, z, r]) => [x, y, z, this.on ? this.k * (5 + (this.Q.g - 5) * this.n) * r / 0.06 : 0])); if (u.uDay) gl.uniform4f(u.uDay, this.SD[0], this.SD[1], this.SD[2], this.on ? this.k : 0); if (u.uSunC) gl.uniform3fv(u.uSunC, (this.ni ? this.Q.c : SUN.c).map((v) => v * (this.nk ?? 1))); if (u.uKeyP && this.KP) gl.uniform3fv(u.uKeyP, this.KP); if (u.uGobo && this.ni) gl.uniform4f(u.uGobo, -2, this.Q.R, this.Q.gr, 0); else if (u.uGobo) gl.uniform4f(u.uGobo, window.__gob2 == null ? 10 : window.__gob2, 0.4, 0.55, performance.now() / 1000); }   /* 10 = 창문 햇살만 (형 12/20 '나뭇잎을 빼자', 전: 3 나뭇잎) */
  /* 그림자 지도에 넣을 것: 펜던트 */
  get SP() { const q = typeof window !== 'undefined' && window.__phPopSP; return q ? [(this.o.fx || 0) + q[0], q[1], this._SP[2]] : this._SP; }   /* q[0] = 기기 오른쪽 끝에서 떨어진 거리 */   /* 형 12/18 아이폰 가로: 스피커 조금 뒤로·CD 가까이 */
  spkBase() { const S = this.SP, a = -0.32, c = Math.cos(a), n = Math.sin(a), r = G.ident(); r[0] = c; r[1] = n; r[4] = -n; r[5] = c; return G.chain(G.T(S[0], S[1], S[2]), r); }   /* 형 12/16 '스피커 자연스럽게 각도 틀어, 앰프(CD)랑 같은 각도 말고': 약 18° 안쪽(CD 쪽)으로 */
  get noSpk() { return this.o.noSpk || (typeof window !== 'undefined' && !!window.__phNoProps); }   /* 형 12/18 '아이폰 가로형에서 스피커·헤드폰 같은 부가적인 건 없애줘' — 데스크탑은 그대로 */
  /* 형 12/18 'cd1에도 시계': 아이폰 가로, 스피커 자리에 모던 시계. o.ph = { x, y, r } */
  get phc() { return typeof window !== 'undefined' && window.__phNoProps && this.o.ph ? (window.__phCk || this.o.ph) : null; }
  clock() { const p = this.phc; if (!this.on || !p) return null; if (!this.ck) { this.ck = { c: null }; (p.led ? import('./modernclock3d.js?v=6').then((q) => { this.ck.c = new q.ModernClock3D(this.gl); }) : import('./hourglass3d.js?v=3').then((q) => { this.ck.c = new q.Hourglass3D(this.gl); }))   /* 형 12/18: LED 시계 → 모래시계. 되돌리려면 ph에 led: 1 */.catch((e) => console.warn('clock', e)); } return this.ck.c ? { c: this.ck.c, M: G.chain(G.T(p.x, p.y, this.F), G.Rz(p.r), (() => { const k = G.ident(); k[0] = k[5] = k[10] = this.ck.c.S || 0.86; return k; })()) } : null; }
  coneRing() { const M = G.chain(this.spkBase(), G.T(0, -0.094, 0.104)), o = []; for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * Math.PI, x = 0.062 * Math.cos(a), z = 0.062 * Math.sin(a); for (const y of [-0.012, 0.004]) o.push([M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]]); } return o; }   /* 움찔거리는 스피커 앞 자리 */
  shadowItems() { const K = this.clock(); if (K) return K.c.list(K.M).map((e) => [e[0], e[1]]); if (!this.on || this.noSpk) return []; const S = this.SP, sc = (r) => { const k = G.ident(); k[0] = k[5] = k[10] = r; return k; }; return [[this.m.spk, G.chain(this.spkBase(), G.T(0, 0, 0.002))]]; }
  draw(u, off) { if (!this.on) return; const gl = this.gl, I = G.ident(), m = this.m, P = this.P, M = G.T(...this.LP);
    if (u.uCtA) { const S = this.SP, cs = this.cs, w = 0.024, A = [0, 0, this.o.fx, this.o.fy, 0, 0, this.o.fx + w, this.o.fy + w, S[0], S[1], 0.10, 0.10, S[0], S[1], 0.10 + w, 0.10 + w], B = [0, 0.02, 0.9, 0, 0.02 + w, 0, -0.32, 0.024, this.noSpk ? 0 : 0.9, -0.32, 0.024 + w, 0];   /* 형 12/16 '퍼뜨리지 말고 제품 아래만 자연스럽게 눌러주기': 넓은 옅은 그늘 끔(진하기 0), 바로 밑만 */
      if (cs) A.push(cs.x, cs.y, 0.071 * cs.k, 0.0625 * cs.k), B.push(0.30, 0.004, 0.8); else A.push(0, 0, 0, 0), B.push(0, 0, 0);
      if (this.phc && this.ck && this.ck.c) { const p = this.phc, t = this.ck.c.foot || [0.052, 0.020, p.r, 0.018, 0.85]; A.splice(8, 4, p.x, p.y, t[0], t[1]); B.splice(6, 3, t[2], t[3], t[4]); }
      gl.uniform4fv(u.uCtA, A); gl.uniform3fv(u.uCtB, B); gl.uniform1f(u.uCtZ, this.F); }   /* 형 12/16 '제품들 밑에 그림자 좀 더 어두운 게 조금 부드럽게 있어야 입체감': CD·스피커·케이스 바로 밑 진한 그늘 + 둘레에 넓고 옅은 그늘 (전: CD만 0.30) */
    gl.uniform3fv(u.uEmis, off); gl.uniform1f(u.uMetal, 0); gl.uniform1f(u.uCoat, 0); gl.uniform1f(u.uAmb, 0); if (u.uChrome) gl.uniform1f(u.uChrome, 0);
    const D = [...(P.backLo ? [[m.backB, I, P.backLo, 0.95], [m.backT, I, P.back, 0.95]] : P.backL ? [[m.backL, I, P.backL, 0.95], [m.backR, I, P.back, 0.95]] : [[m.back, I, P.back, 0.95]]), ...(window.__eyeX < -1.52 ? [] : [[m.side, I, P.side, 0.95]]) /* 눈이 왼벽 밖으로 나가면 벽이 화면을 가림 → 안 그림 */, [m.sideR, I, P.back, 0.95], [m.floor, I, P.floor, P.fr],
      ...this.GLB.flatMap(([x, y, z, r], i) => { const k = G.ident(); k[0] = k[5] = k[10] = r; return [[m.globe, G.chain(G.T(x, y, z), k), [0.95, 0.90, 0.82], 0.9, [0.75, 0.62, 0.42].map((v, i) => v + (this.Q.e[i] - v) * this.n)], [m.gCord[i], G.T(x, y, z), [0.80, 0.80, 0.80], 0.6]]; })];   /* 젖빛 공: 흰 무광 + 은은한 빛, 줄·꼭지 흰색 */
    if (!this.noSpk) { const S = this.SP, Z = this.spkBase(), B = G.chain(Z, G.T(0, 0, 0.002)), R = (() => { const r = G.ident(); r[5] = 0; r[6] = 1; r[9] = -1; r[10] = 0; return r; })(), W = G.chain(Z, G.T(0, -0.088, 0.102), R), Wf = G.chain(Z, G.T(0, -0.1, 0.102), R), Wc = G.chain(W, G.T(0, 0, this.pump || 0)), dk = [0.035, 0.035, 0.04], dv = this.dev || { c: P.back, r: 0.75, m: 0 }, SC = dv.c, sr = 0.95, sm = 0;   /* 형 12/16 '광택 내지 마' — 색만 따라가고 무광 */   /* 형 12/16 '스피커 색은 CD 색에 연동': 몸통·콘·나사·가운데 = CD 몸통 색·마감 */
      D.push([m.spk, B, SC, sr, null, sm], [m.spkFront, G.chain(Z, G.T(0, -0.024, 0.002)), SC, sr, null, sm], [m.wSur, W, SC.map((v) => v * 0.85), 0.95, null, 0], [m.wCone, Wc, SC.map((v) => v * 0.9), Math.max(0.5, sr), null, sm * 0.5], [m.wCap, Wc, SC, sr, null, 0],
        ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [m.screw, G.chain(Wf, G.T(a * 0.071, b * 0.071, 0)), SC, sr, null, 0])); }   /* 형 12/16 '나사·가운데도 같은 색': 고무 테만 짙은 회색 */
    const K = this.clock(); if (K) for (const [me, MM, c, r, mt, co, mo, em, ts] of K.c.list(K.M, this.dev)) D.push([me, MM, c, r, em, mt, co, mo, ts]);
    for (const [mesh, MM, col, ro, em, me, co, mo, ts] of D) { gl.uniform1f(u.uTopS, ts || 0); gl.uniformMatrix4fv(u.uM, false, MM); gl.uniform3fv(u.uCol, col); gl.uniform3fv(u.uEmis, em || off); gl.uniform1f(u.uRough, ro); gl.uniform1f(u.uMetal, me || 0); gl.uniform1i(u.uMode, mo || 0); gl.uniform1f(u.uCoat, co ? co[0] : 0); gl.uniform1f(u.uAmb, co ? co[1] : 0); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count); }
    gl.uniform3fv(u.uEmis, off); gl.uniform1f(u.uCoat, 0); gl.uniform1f(u.uAmb, 0); gl.uniform1f(u.uMetal, 0); gl.uniform1i(u.uMode, 0); gl.uniform1f(u.uTopS, 0); if (K && u.uJk) K.c.drawInk(u, K.M, { cam: this.cam, sun: this.SD, k: this.k }); }
  end(progs) { if (this.on) for (const q of progs) { this.gl.useProgram(q.p); if (q.u.uDay) this.gl.uniform4f(q.u.uDay, 0, 0, 0, 0); } }   /* 다른 기기로 가면 햇빛 끔 */
}
