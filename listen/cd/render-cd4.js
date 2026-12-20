// CD 4 (형 2026-12-20 도면 '모던한 CD플레이어 하나 더 · 블랙 무광 · CD 바로 아래 LED 글자로 시간'): 22.2도로 자른 공 + 얇은 네모 받침 + 받침 앞 둥근 단추 넷.
// 치수는 형 도면(px)을 그대로 잰 것: 공 반지름 270 · 자른 면은 중심에서 63.6 위 · 받침 465 × 500 × 53 · 받침 앞끝은 공 중심에서 330 앞. 자른 면의 구멍이 실제 CD(12cm)에 맞게 1px = 0.4306mm.
// 판 그림·픽업·셰이더는 CD 1 것을 같이 씀 (CD 2·3과 같은 방식).
import { monoItems } from './mono.js?v=4';
import * as G from '../vinyl/gl-util.js'; import { PopRoom } from './poproom.js?v=54';

const U = 0.0004306, F0 = -0.080, B0 = F0 + 0.0012, TILT = 22.2 * Math.PI / 180;
export const CD4 = {
  R: 270 * U, H: 63.6 * U, TILT,                               // 공 반지름 · 자른 면까지 높이 · 기울기
  ZC: B0 + 290 * U,                                            // 공 중심 높이
  OPEN: 148.5 * U, DEPTH: 0.0095, DISC_Z: -0.0046, HUB: 32 * U,   // 면의 둥근 구멍 · 깊이 · 판 높이(면 아래) · 가운데 누름쇠 반지름
  FLOOR: F0, BOTTOM: B0, BASE: B0 + 53 * U,                    // 받침 아래·위
  X0: -232.5 * U, X1: 232.5 * U, Y0: -330 * U, Y1: 170 * U, RAD: 18 * U,
  TOP: B0 + 448 * U,
  BTN: [-1.5, -0.5, 0.5, 1.5].map((k) => [k * 47.5 * U, -295 * U]), BTN_R: 11.3 * U, BTN_W: 22.6 * U,
  DISC_S: 0.625,
  LED: [-0.0270, -0.0922, 0.0270, -0.0798], /* 형 12/20 'CD랑 아래 원 중간' → '조금만 올려, 시각적 보정': 가운데(88.5mm)보다 2.5mm 위 */                    // 트랙·시간 글자 칸, 글자 높이 약 7mm (형 12/20 '너무 크다, 트랙도') (자른 면 위 x0, y0, x1, y1): 구멍 바로 아래
};
const T = CD4, PH = 0.0025, HOLE = [0.0194, -0.0081, 0.0563, 0.0081];
const Rx = (a) => { const m = G.ident(), c = Math.cos(a), s = Math.sin(a); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; };
const S3 = (s) => { const m = G.ident(); m[0] = m[5] = m[10] = s; return m; };
/* 자른 면의 자리: 원점 = 면 가운데, +z = 면이 보는 쪽 (앞으로 기울어짐) */
export const FACE4 = G.chain(G.T(0, 0, T.ZC), Rx(TILT), G.T(0, 0, T.H));
const at = (M, x, y, z) => [M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]];
export const facePt = (x, y, z = 0) => at(FACE4, x, y, z);
/* 매끈한 회전체: 점마다 [r, z, 법선r, 법선z] */
function turn(P, seg = 160) { const v = [], q = (p, c, s) => [p[0] * c, p[0] * s, p[1], p[2] * c, p[2] * s, p[3]];
  for (let k = 0; k + 1 < P.length; k++) { const a = P[k], b = P[k + 1]; if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) < 1e-9) continue;
    for (let i = 0; i < seg; i++) { const t0 = i / seg * 2 * Math.PI, t1 = (i + 1) / seg * 2 * Math.PI, c0 = Math.cos(t0), s0 = Math.sin(t0), c1 = Math.cos(t1), s1 = Math.sin(t1);
      v.push(...q(a, c0, s0), ...q(a, c1, s1), ...q(b, c1, s1), ...q(a, c0, s0), ...q(b, c1, s1), ...q(b, c0, s0)); } }
  return new Float32Array(v); }
/* 공 겉면 → 1.5mm 둥근 모서리 → 평평한 면 → 구멍 모서리 → 구멍 벽 */
function bowl() { const { R, H, OPEN, DEPTH } = T, P = [], f = 0.0015, g = 0.0008, a1 = Math.asin((H - f) / (R - f)), rc = (R - f) * Math.cos(a1);
  for (let i = 0; i <= 90; i++) { const a = -Math.PI / 2 + (a1 + Math.PI / 2) * i / 90; P.push([R * Math.cos(a), R * Math.sin(a) - H, Math.cos(a), Math.sin(a)]); }
  for (let i = 1; i <= 8; i++) { const a = a1 + (Math.PI / 2 - a1) * i / 8; P.push([rc + f * Math.cos(a), -f + f * Math.sin(a), Math.cos(a), Math.sin(a)]); }
  for (let i = 0; i <= 6; i++) { const a = Math.PI / 2 + Math.PI / 2 * i / 6; P.push([OPEN + g + g * Math.cos(a), -g + g * Math.sin(a), Math.cos(a), Math.sin(a)]); }
  P.push([OPEN, -DEPTH, -1, 0]); return turn(P); }
/* 둥근 바닥에서 픽업 홈만 뺀 것 */
function floorWithHole(z, a, H) { const Y = [], n = 72; for (let i = 0; i <= n; i++) Y.push(-a + 2 * a * i / n); Y.push(H[1], H[3]); Y.sort((p, q) => p - q);
  const w = (y) => Math.sqrt(Math.max(0, a * a - y * y)), v = [], N = [0, 0, 1], q = (xa0, xa1, xb0, xb1, ya, yb) => v.push(xa0, ya, z, ...N, xa1, ya, z, ...N, xb1, yb, z, ...N, xa0, ya, z, ...N, xb1, yb, z, ...N, xb0, yb, z, ...N);
  for (let i = 0; i + 1 < Y.length; i++) { const ya = Y[i], yb = Y[i + 1]; if (yb - ya < 1e-7) continue; const wa = w(ya), wb = w(yb), ym = (ya + yb) / 2; if (ym > H[1] && ym < H[3]) { q(-wa, H[0], -wb, H[0], ya, yb); q(H[2], wa, H[2], wb, ya, yb); } else q(-wa, wa, -wb, wb, ya, yb); }
  return new Float32Array(v); }
/* 바닥의 빛 점 무늬 (형 12/20 '바닥면에 원 중심부에 맞춰서 이런 패턴의 빛이 모션그래픽으로'): 공 중심에서 고리마다 36점, 고리마다 반 칸씩 엇갈림, 밖으로 갈수록 작아짐. 빛이 안에서 밖으로 번져 나감 */
const DOT_R = [0.0800, 0.0104, 13];   /* 첫 고리 반지름 · 고리 간격 · 고리 수 — 형 12/20 '중앙 검은 면 안 보이게 줄여줘': 첫 고리가 받침(반폭 100mm) 밑에서 시작, 바깥 269 → 205mm */
const FD_VS = `#version 300 es
layout(location=0) in vec3 aP; uniform mat4 uVP; out vec2 vP; void main() { vP = aP.xy; gl_Position = uVP * vec4(aP, 1.0); }`;
const FD_FS = `#version 300 es
precision highp float; in vec2 vP; uniform float uT, uOn; uniform vec3 uG; out vec4 o; const float N = 36.0, TAU = 6.2831853;
void main() { float r = length(vP), a = atan(vP.y, vP.x), A = 0.0, G = 0.0, f = floor((r - uG.x) / uG.y);
  for (int k = -1; k <= 2; k++) { float i = f + float(k); if (i < 0.0 || i >= uG.z) continue;
    float st = TAU / N, sh = mod(i, 2.0) * 0.5, c = (floor(a / st - sh + 0.5) + sh) * st, R = uG.x + i * uG.y, e = i / (uG.z - 1.0);
    float w = 0.5 + 0.5 * cos(TAU * (i / 8.0 - uT)); w = w * w * (3.0 - 2.0 * w);          /* 안 → 밖 물결 */
    float q = mix(0.0053, 0.0018, pow(e, 0.85)) * (1.0 + 0.18 * uOn * (w - 0.5)), d = length(vP - R * vec2(cos(c), sin(c))), aa = max(fwidth(r) * 0.9, 1e-5);
    float b = mix(0.30, 0.10 + 0.82 * w, uOn) * mix(1.12, 0.50, e);
    A = max(A, b * smoothstep(q + aa + q * 0.10, q - aa - q * 0.28, d)); G += b * 0.24 * uOn * exp(-pow(d / (q * 1.9), 2.0)); }
  o = vec4(vec3(1.0), clamp(A + G * (1.0 - A), 0.0, 1.0)); }`;
const quad = ([x0, y0, x1, y1], z) => { const n = [0, 0, 1]; return new Float32Array([x0, y0, z, ...n, x1, y0, z, ...n, x1, y1, z, ...n, x0, y0, z, ...n, x1, y1, z, ...n, x0, y1, z, ...n]); };
const toY = (d) => { const o = new Float32Array(d.length); for (let i = 0; i < d.length; i += 6) { o[i] = -d[i]; o[i + 1] = d[i + 2]; o[i + 2] = d[i + 1]; o[i + 3] = -d[i + 3]; o[i + 4] = d[i + 5]; o[i + 5] = d[i + 4]; } return o; };   /* z축 모양을 뒤(+y)로 */
/* LED 글자: 5×7 점 */
const DOT = { 0: '01110100011000110001100011000101110', 1: '00100011000010000100001000010001110', 2: '01110100010000100010001000100011111', 3: '11111000100010000010000011000101110', 4: '00010001100101010010111110001000010', 5: '11111100001111000001000011000101110', 6: '00110010001000011110100011000101110', 7: '11111000010001000100010000100001000', 8: '01110100011000101110100011000101110', 9: '01110100011000101111000010001001100', '-': '00000000000000011111000000000000000' };

export class Cd4Renderer {
  constructor(base, cd1) {
    this.base = base; this.cd1 = cd1; this.popR = new PopRoom(base.gl, T.FLOOR, { fx: T.R, fy: T.R, noSpk: true }); const gl = this.gl = base.gl, m = (d) => G.mesh(gl, d), L = G.lathe, r = T.BTN_R; this.FY = T.Y0; this.BTN_W = T.BTN_W; this.KNOB_R = 0;
    const WZ = -T.DEPTH;
    this.m = {
      floor: m(G.box(-60, -60, T.FLOOR - 0.02, 60, 60, T.FLOOR)),
      feet: m(G.rbox(T.X0 + 0.006, T.Y0 + 0.006, T.X1 - 0.006, T.Y1 - 0.006, T.FLOOR, T.BOTTOM + 0.0005, 0.006, 0.0002)),   /* 받침 아래 고무판: 1.2mm 떠 보이게 */
      base: m(G.rbox(T.X0, T.Y0, T.X1, T.Y1, T.BOTTOM, T.BASE, T.RAD, 0.0009, 12)),
      bowl: m(bowl()), wfloor: m(floorWithHole(WZ, T.OPEN, HOLE)),
      /* 단추 (형 12/20 '튀어나오는 것 없이 터치식, 디지털'): 받침 면 그대로, 기호만 빛남 */
      ico: T.BTN.map(() => m(quad([-r * 1.5, -r * 1.5, r * 1.5, r * 1.5], 0.00012))),
      /* 가운데: 축 + 판을 누르는 둥근 쇠 (도면의 가운데 원) */
      spindle: m(L([[0.0072, WZ], [0.0072, T.DISC_Z + 0.0010], [0, T.DISC_Z + 0.0010]], 40)), seat: m(L([[0.0150, WZ], [0.0150, T.DISC_Z - 0.0011], [0.0145, T.DISC_Z - 0.0008], [0, T.DISC_Z - 0.0008]], 48)),
      puck: m(turn([[T.HUB, 0.0006, 1, 0], [T.HUB, 0.0044, 1, 0], [T.HUB - 0.0002, 0.0049, 0.8, 0.6], [T.HUB - 0.0007, 0.0052, 0.2, 0.98], [T.HUB - 0.0010, 0.0052, 0, 1], [0, 0.0052, 0, 1]], 72)),
      clear: m(L([[0.0268, 0.0022], [0, 0.0022]], 72)),   /* 판 안쪽 투명한 고리: 검은 받침이 비쳐 검게 */
      led: m(quad(T.LED, 0.00012)),
      rca: m(G.merge(...[-0.034, -0.018].map((x) => [toY(L([[0.0026, 0.0006], [0.0026, 0.0070], [0.0042, 0.0070], [0.0042, 0.0020], [0.0056, 0.0020], [0.0056, 0]].reverse(), 32)), [x, T.Y1, (T.BOTTOM + T.BASE) / 2]]))),
      rcaIn: m(G.merge(...[-0.034, -0.018].map((x) => [toY(L([[0.0027, 0.0066], [0, 0.0066]], 24)), [x, T.Y1, (T.BOTTOM + T.BASE) / 2]]))),
      dc: m(G.merge([toY(L([[0.0060, 0], [0.0060, 0.0004], [0.0030, 0.0004]], 32)), [0.034, T.Y1, (T.BOTTOM + T.BASE) / 2]])), dcIn: m(G.merge([toY(L([[0.0031, 0.0002], [0, 0.0002]], 24)), [0.034, T.Y1, (T.BOTTOM + T.BASE) / 2]])),
    };
    { const q = DOT_R[0] + DOT_R[1] * DOT_R[2]; this.fd = G.program(gl, FD_VS, FD_FS); this.fdM = m(quad([-q, -q, q, q], T.FLOOR + 0.0005)); this._ft = 0; }
    this.tex = { led: gl.createTexture(), ico: T.BTN.map(() => [gl.createTexture(), gl.createTexture()]) };
    this._ico = ['prev', 'pp', 'stop', 'next'].map((k) => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), h = 92, q = 128; x.fillStyle = '#fff'; x.beginPath();
      const tri = (x0, d, w) => { x.moveTo(x0, q - h / 2); x.lineTo(x0 + d * w, q); x.lineTo(x0, q + h / 2); x.closePath(); };
      if (k === 'stop') { const s = h * 0.82; x.rect(q - s / 2, q - s / 2, s, s); } else if (k === 'pp') { const w = h * 0.74, b = h * 0.17, g = h * 0.17, sp = h * 0.2, x0 = q - (w + sp + b * 2 + g) / 2; tri(x0, 1, w); x.rect(x0 + w + sp, q - h / 2, b, h); x.rect(x0 + w + sp + b + g, q - h / 2, b, h); }
      else { const d = k === 'next' ? 1 : -1, w = h * 0.74, b = h * 0.15; tri(q - d * (w + b) / 2, d, w); x.rect(d > 0 ? q + (w + b) / 2 - b : q - (w + b) / 2, q - h / 2, b, h); } x.fill();
      const t = document.createElement('canvas'); t.width = t.height = 256; const y = t.getContext('2d'); { const g = y.createRadialGradient(q, q, 0, q, q, 126); g.addColorStop(0, 'rgba(255,255,255,0.42)'); g.addColorStop(0.6, 'rgba(255,255,255,0.20)'); g.addColorStop(1, 'rgba(255,255,255,0)'); y.fillStyle = g; y.fillRect(0, 0, 256, 256); } y.drawImage(c, 0, 0); return [c, t]; });   /* 평소 · 손 닿았을 때 (둥글게 번지는 빛) */
  }
  /* 트랙 번호 + 시간 (형 12/20): 재생 중 = 곡 번호 · 지난 시간, 멈춤 = 곡 수 · 전체 시간. 밝기는 모두 같게 (형 12/20) */
  setDisplay(d) { const n = d && !d.msg ? String(d.track || d.tracks || 0).padStart(2, '0') : '', t = !d ? '' : d.msg ? '--:--' : String(d.time || d.total || '0:00'), key = n + '|' + t; if (key === this._t) return; this._t = key;
    const c = this._c || (this._c = Object.assign(document.createElement('canvas'), { width: 1400, height: 320 })), x = c.getContext('2d'), W = c.width, H = c.height; x.clearRect(0, 0, W, H);
    const S = 25, R = 10.2, GAP = 5, wd = (ch) => ch === ':' ? 1 : 5, len = (q) => [...q].reduce((a, ch) => a + wd(ch) + 1, -1), tw = ((n ? len(n) + GAP : 0) + len(t)) * S, y0 = H / 2 - 3 * S; let cx = (W - tw) / 2 + S / 2;
    const put = (q, al) => { const P = []; for (const ch of q) { if (ch === ':') P.push([cx, y0 + 2 * S], [cx, y0 + 4 * S]); else { const b = DOT[ch]; if (b) for (let i = 0; i < 35; i++) if (b[i] === '1') P.push([cx + (i % 5) * S, y0 + Math.floor(i / 5) * S]); } cx += (wd(ch) + 1) * S; }
      x.globalAlpha = al; for (const [a, b] of P) { const g = x.createRadialGradient(a, b, R * 0.6, a, b, S * 1.5); g.addColorStop(0, 'rgba(255,255,255,0.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(a - S * 1.5, b - S * 1.5, S * 3, S * 3); }   /* 둘레로 은은하게 번짐 */
      x.fillStyle = '#fff'; x.beginPath(); for (const [a, b] of P) { x.moveTo(a + R, b); x.arc(a, b, R, 0, 2 * Math.PI); } x.fill(); x.globalAlpha = 1; };
    if (n) { put(n, 1); cx += (GAP - 1) * S; } put(t, 1); this._dirty = true; }
  btnPos(i) { const b = T.BTN[i]; return b ? [b[0], b[1], T.BASE] : null; }
  knobPos() { return facePt(0, 0); }
  discRing(n = 40) { return Array.from({ length: n }, (_, i) => { const a = i / n * 2 * Math.PI; return facePt(T.OPEN * Math.cos(a), T.OPEN * Math.sin(a)); }); }
  lidQuad() { return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => facePt(x * T.OPEN * 0.7, y * T.OPEN * 0.7)); }
  draw(st) { this.base.mirror(this, st, this.m.floor);
    const base = this.base, gl = this.gl, c = base.canvas, m = this.m, I = G.ident(), cd = this.cd1, FM = FACE4;
    const dpr = window.__apLite ? 1 : Math.min(2, window.devicePixelRatio || 1), w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const pn = st.pan || [0, 0], cam = base.camera({ ...st, zoom: 0, al: 3, at: [pn[0], pn[1], 0.010] });
    const off = [0, 0, 0], lit = st.lit == null ? 1 : st.lit, BK = window.__c4 || [0.0052, 0.0052, 0.0056], SH = [BK, 0.95, 0, 0, off, [0, 0.6]];   /* 무광 검정 */
    const up = st.discUp || 0, spin = G.chain(FM, G.T(0, 0, T.DISC_Z + up), G.Rz(-(st.spin || 0)), S3(T.DISC_S)), puck = G.chain(FM, G.T(0, 0, T.DISC_Z + up * 1.35));
    const P = (i) => G.T(T.BTN[i][0], T.BTN[i][1], T.BASE);
    const LV = this.popR.begin(st, base.lvp), POP = this.popR.on;
    const items = [
      ...(window.__shotBare || POP ? [] : [[m.floor, I, [0.020, 0.020, 0.022], 0.55, 0, 5, off]]), [m.feet, I, [0.006, 0.006, 0.006], 0.9, 0, 0, off],
      [m.base, I, ...SH], [m.bowl, FM, ...SH], [m.wfloor, FM, [0.010, 0.010, 0.011], 0.7, 0, 0, off, [0.05, 0.8]], [m.seat, FM, [0.012, 0.012, 0.013], 0.6, 0, 0, off], [m.spindle, FM, [0.5, 0.5, 0.52], 0.3, 1, 0, off],
      ...(() => { const C1 = cd.CD, [dx, dy] = C1.D, zf = C1.BODY_TOP + 0.0002, MM = G.chain(FM, G.T(0, 0, -T.DEPTH + 0.0004), S3(T.DISC_S), G.T(-dx, -dy, -zf));   /* 픽업 (CD 1 것을 판 크기 비율로) */
        const sx = dx + C1.SLOT[0] + 0.009 + Math.max(0, Math.min(1, st.sled || 0)) * (C1.SLOT[2] - C1.SLOT[0] - 0.018), sl = G.chain(MM, G.T(sx, dy, 0));
        return [[cd.m.slotBox, MM, [0.008, 0.008, 0.009], 0.8, 0, 0, off], [cd.m.rails, MM, [0.70, 0.70, 0.72], 0.22, 1, 0, off], [cd.m.sled, sl, [0.015, 0.015, 0.016], 0.55, 0, 0, off], [cd.m.lensRing, sl, [0.55, 0.55, 0.57], 0.3, 1, 0, off], [cd.m.lens, sl, [0.05, 0.03, 0.09], 0.05, 0, 0, off, [1.0, 0]]]; })(),
      [cd.m.edge, spin, [0.10, 0.10, 0.105], 0.5, 1, 0, off], [m.puck, puck, [0.0070, 0.0070, 0.0075], 0.8, 0, 0, off, [0, 0.8]], [m.clear, spin, [0.0045, 0.0045, 0.005], 0.6, 0, 0, off, [0, 0.5]],
      [m.rca, I, [0.72, 0.72, 0.74], 0.3, 1, 0, off], [m.rcaIn, I, [0.004, 0.004, 0.004], 0.9, 0, 0, off], [m.dc, I, [0.05, 0.05, 0.052], 0.5, 0, 0, off], [m.dcIn, I, [0.002, 0.002, 0.002], 0.9, 0, 0, off],
    ];
    const toon = +(st.toon || 0), KC = cd.CD.R * T.DISC_S / 0.060, CX = st.amp ? [-0.235, -0.060] : -0.235;
    // 1. 그림자
    const SZ = base.shadowSize || 2048; gl.bindFramebuffer(gl.FRAMEBUFFER, base.fbo); gl.viewport(0, 0, SZ, SZ); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(base.dep.p); gl.uniformMatrix4fv(base.dep.u.uVP, false, LV); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
    base.roomFor(items, POP ? { ...st, amp: 0 } : st, { key: 'cd4', fz: T.FLOOR, box: [-T.R, T.Y0, T.BOTTOM, T.R, T.R, T.TOP], noAmp: true, noSpk: true, lk: 0.95, lx: -0.06, ly: 0.10 });
    items.push(...cd.caseItems(st, CX, T.FLOOR, KC));
    for (const [mesh, M] of [...items.filter((it) => it[0] !== m.floor && !it[0].noSh), [cd.m.disc, spin], ...this.popR.shadowItems()]) { gl.uniformMatrix4fv(base.dep.u.uM, false, M); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count); }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    // 2. 본 그림
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); if (POP) this.popR.clear(); else gl.clearColor(0.004, 0.004, 0.005, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const reSh = () => { gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow); }; reSh();
    const common = (u) => { gl.uniformMatrix4fv(u.uVP, false, cam.vp); gl.uniformMatrix4fv(u.uLVP, false, LV); this.popR.uni(u); gl.uniform3fv(u.uEye, cam.eye); gl.uniform1i(u.uShadow, 3); gl.uniform4f(u.uLamp, 0, 0, 0, 0); gl.uniform1f(u.uToon, toon); base.moodU(u, st); };
    const u = base.std.u; gl.useProgram(base.std.p); common(u); gl.uniform2f(u.uPivot, 9, 9); gl.uniform1f(u.uBot, T.BOTTOM); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, base.tex.jk); gl.uniform1i(u.uJk, 7); gl.activeTexture(gl.TEXTURE0); base.roomTex(u, st); if (st.amp) { gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, base.woodTex('walnut')); gl.activeTexture(gl.TEXTURE0); } gl.uniform4f(u.uFoot, 0, 0, T.X1, T.Y1); gl.uniform1f(u.uWoodOn, 0); gl.activeTexture(gl.TEXTURE3);
    if (st.mono) monoItems(items, st.mono, m.floor, [m.base, m.bowl], []);
    for (const [mesh, M, col, ro, me, mode, emis, e2] of items) { gl.uniformMatrix4fv(u.uM, false, M); gl.uniform3fv(u.uCol, col); gl.uniform3fv(u.uEmis, emis); gl.uniform1f(u.uRough, ro); gl.uniform1f(u.uMetal, me); gl.uniform1i(u.uMode, mode); gl.uniform1f(u.uCoat, e2 ? e2[0] : 0); gl.uniform1f(u.uAmb, e2 ? e2[1] : 0); gl.uniform1f(u.uChrome, e2 && e2[2] ? 1 : 0); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count); }
    if (POP) (this.popR.dev = { c: BK, r: SH[1], m: 0 }, this.popR.cs = st.cdCase !== 'digipak' && cd.caseItems(st, CX, T.FLOOR, KC).length ? { x: CX.length ? CX[0] : CX, y: CX.length ? CX[1] : -0.03, k: KC } : null, this.popR.draw(u, off));
    // 판 그림 · 단추 기호 · LED (CD 1 셰이더)
    const pu = cd.prog.u; gl.useProgram(cd.prog.p); common(pu); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(pu.uTex, 0); const up2 = (t, cv) => { cd._upload(t, cv); reSh(); gl.activeTexture(gl.TEXTURE0); };
    if (up < 0.6) { gl.bindTexture(gl.TEXTURE_2D, cd.tex.art); gl.uniform1i(pu.uKind, 0); gl.uniform1i(pu.uPr, cd.prCode); gl.uniform4fv(pu.uMonoA, st.mono && !st.mono.keepPr ? [...st.mono.labA, 1] : [0, 0, 0, 0]); gl.uniform3fv(pu.uMonoB, st.mono ? st.mono.labB : [1, 1, 1]); gl.uniform1f(pu.uSmear, Math.min(1.9, st.smear || 0)); gl.uniformMatrix4fv(pu.uM, false, spin); gl.uniform1f(pu.uTl, 1); gl.bindVertexArray(cd.m.disc.vao); gl.drawArrays(gl.TRIANGLES, 0, cd.m.disc.count); gl.uniform1f(pu.uTl, 0); }
    if (this._ico) { this._ico.forEach((cv, i) => { up2(this.tex.ico[i][0], cv[0]); up2(this.tex.ico[i][1], cv[1]); }); this._ico = null; } if (this._dirty) { up2(this.tex.led, this._c); this._dirty = false; this._led = true; }
    gl.uniform1i(pu.uKind, 3); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
    { const q = T.BTN_R * 1.5; gl.uniform4f(pu.uRect, -q, -q, q, q); } T.BTN.forEach((b, i) => { const on = i === st.press; gl.uniform4f(pu.uInk, 1, 1, 1, on ? 0.85 : 0.42); gl.bindTexture(gl.TEXTURE_2D, this.tex.ico[i][on ? 1 : 0]); gl.uniformMatrix4fv(pu.uM, false, P(i)); gl.bindVertexArray(m.ico[i].vao); gl.drawArrays(gl.TRIANGLES, 0, m.ico[i].count); });
    if (!base._mir) { const now = performance.now(), on = Math.max(0, Math.min(1, (st.smear || 0) / 0.5)); this._ft = (this._ft + Math.min(0.1, (now - (this._fl || now)) / 1000) * 0.34 * on) % 1; this._fl = now;   /* 판이 도는 만큼 켜지고, 멈추면 은은하게 남음 */
      const fu = this.fd.u; gl.useProgram(this.fd.p); gl.uniformMatrix4fv(fu.uVP, false, cam.vp); gl.uniform1f(fu.uT, this._ft); gl.uniform1f(fu.uOn, on); gl.uniform3fv(fu.uG, DOT_R); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(this.fdM.vao); gl.drawArrays(gl.TRIANGLES, 0, this.fdM.count); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(cd.prog.p); }
    if (this._led && lit) { gl.bindTexture(gl.TEXTURE_2D, this.tex.led); gl.uniform4f(pu.uRect, ...T.LED); gl.uniform4f(pu.uInk, 1, 1, 1, 0.62 * lit); gl.uniformMatrix4fv(pu.uM, false, FM); gl.bindVertexArray(m.led.vao); gl.drawArrays(gl.TRIANGLES, 0, m.led.count); }
    gl.depthMask(true); gl.disable(gl.BLEND);
    gl.useProgram(base.std.p); gl.uniform1f(base.std.u.uChrome, 0); base._ampGlass(st, common); cd.caseClear(st, CX, T.FLOOR, common, KC);
    this.popR.end([base.std, cd.prog]);
    if (toon) base.outline([...items.filter((it) => it[0] !== m.floor).map((it) => [it[0], it[1], 0, null, 0, false, null, false, it[0] === m.base]), [cd.m.disc, spin, 1]], cam.vp, toon);
  }
}
