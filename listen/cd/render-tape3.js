// TAPE 3 (형 12/20 'Tape3은 예전에 너가 했던 이 디자인으로 하자'): 책상에 눕힌 13.8cm 정사각형 데크. 예전 Album Library 첫 화면의 검은 데크 그림을 실제 치수로 3D로.
// 윗면 = 유리 뚜껑(뒤쪽 경첩) 아래 카세트 · 이름 · 빨간 불 · 앞쪽에 넓은 단추 넷. 볼륨 +/−와 헤드폰은 오른쪽 옆면.
// 크기는 그림의 카세트 폭 432px = 실제 10cm로 잼. 옛 휴대용(워크맨)은 git 기록(67d6351)에 있음.
// 카세트 그림·릴은 TAPE 1 것을, 글자 인쇄는 CD 1 셰이더를 같이 씀 (TAPE 2·CD 3와 같은 방식).
import { monoItems } from './mono.js?v=4';
import * as G from '../vinyl/gl-util.js';
import { TAPE } from './render-tape.js?v=an62tmn';
import { DayRoom } from './dayroom.js?v=50';

function drawIcon(x, k, cx, cy, h) { const tri = (x0, d, w) => { x.moveTo(x0, cy - h / 2); x.lineTo(x0 + d * w, cy); x.lineTo(x0, cy + h / 2); x.closePath(); }; x.beginPath();
  if (k === 'stop') { const q = h * 0.86; x.rect(cx - q / 2, cy - q / 2, q, q); }
  else if (k === 'pp') { const w = h * 0.87, b = h * 0.26, sp = h * 0.42, gp = h * 0.2, t0 = cx - (w + sp + 2 * b + gp) / 2; tri(t0, 1, w); x.rect(t0 + w + sp, cy - h / 2, b, h); x.rect(t0 + w + sp + b + gp, cy - h / 2, b, h); }
  else if (k === 'play') { const w = h * 0.87; tri(cx - w / 2, 1, w); }
  else if (k === 'next' || k === 'prev') { const w = h * 0.62, d = k === 'next' ? 1 : -1; tri(cx - d * w, d, w); tri(cx, d, w); }
  else if (k === 'plus') { const b = h * 0.2; x.rect(cx - h / 2, cy - b / 2, h, b); x.rect(cx - b / 2, cy - h / 2, b, h); }
  else if (k === 'minus') { const b = h * 0.2; x.rect(cx - h / 2, cy - b / 2, h, b); }
  else if (k === 'arrow') { const L = h * 4.2, hw = h * 0.16; x.rect(cx - L / 2, cy - hw / 2, L - h * 0.5, hw); x.moveTo(cx + L / 2, cy); x.lineTo(cx + L / 2 - h * 0.75, cy - h * 0.42); x.lineTo(cx + L / 2 - h * 0.75, cy + h * 0.42); x.closePath(); }
  else if (k === 'stopej') { const s = h * 0.78, g = h * 0.45, ex = cx + (s + g) / 2, x0 = cx - (s + g) / 2 - s / 2; x.rect(x0, cy - s / 2, s, s);   /* ■ + ⏏ (멈춤 · 한 번 더 = 문 열림) */
    const ew = h * 0.9; x.moveTo(ex - ew / 2, cy + h * 0.12); x.lineTo(ex + ew / 2, cy + h * 0.12); x.lineTo(ex, cy - h * 0.5); x.closePath(); x.rect(ex - ew / 2, cy + h * 0.28, ew, h * 0.2); }
  x.fill(); }

export const TAPE3 = {
  A: 0.0691, B: 0.0691, R: 0.0050,                             // 반길이·반폭 · 모서리 둥글기
  FLOOR: -0.080, BOTTOM: -0.0785, TOP: -0.0500,                // 두께 2.85cm
  DOOR: [-0.0546, -0.0195, 0.0546, 0.0532],                    // 유리 뚜껑 바깥 테
  OPEN: [-0.0513, -0.0165, 0.0513, 0.0504],                    // 유리 = 테이프 칸
  DT: 0.0020, BAY: -0.0680,                                    // 뚜껑 두께 · 칸 바닥
  CX: 0, CY: 0.0170, CAS_W: 0.100,                             // 카세트 가운데 · 실제 크기 10cm
  TRAY: [-0.0658, -0.0650, 0.0658, -0.0450], TD: 0.0060,       // 단추 자리 (깊이 6mm)
  KEYS: [[1, -0.04905], [2, -0.01635], [5, 0.01635], [3, 0.04905]], KEY_W: 0.0320, KEY_H: 0.0190, KY: -0.0550, KUP: 0.0010,   // 앞 곡 · 재생 · 멈춤 · 뒤 곡 (형 12/19 '모든 기기 이 순서')
  LED: [0.0568, -0.0304], NAME: [-0.0587, -0.0304],
  VOLY: [-0.0400, -0.0260], VOL_R: 0.0042, VZ: -0.0640,        // 오른쪽 옆면 볼륨 +(앞) / −(뒤)
  JACK: [0.0120, -0.0640],                                     // 오른쪽 옆면 헤드폰 (y, z)
};
const T = TAPE3, FY = -T.B - 0.0001;
const FIN3 = { black: { col: [0.011, 0.0112, 0.012], rough: 0.62, metal: 0, key: [0.0085, 0.0087, 0.0092] },   /* 그림대로 무광 먹색 하나 */
  white: { col: [0.86, 0.86, 0.85], rough: 0.62, metal: 0, key: [0.82, 0.82, 0.81] }, red: { col: [0.22, 0.003, 0.003], rough: 0.55, metal: 0, key: [0.20, 0.0028, 0.0028] }, blue: { col: [0.004, 0.028, 0.165], rough: 0.55, metal: 0, key: [0.0037, 0.026, 0.152] } };   /* 형 12/20 '색상 흰색 빨강 파랑 추가': 몸체·뚜껑 테·단추가 한 색 */
const LUM = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const Rx = (a) => { const m = G.ident(), c = Math.cos(a), s = Math.sin(a); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; };
const Ry = (a) => { const m = G.ident(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[2] = s; m[8] = -s; m[10] = c; return m; };   // +x 쪽이 위로
const SC = (x, y, z) => { const m = G.ident(); m[0] = x; m[5] = y; m[10] = z; return m; };
const K = 160;
const se = (a, b, t) => { const c = Math.cos(t), s = Math.sin(t), p = 2 / T.N; return [a * Math.sign(c) * Math.abs(c) ** p, b * Math.sign(s) * Math.abs(s) ** p]; };
const sring = ([k, v, z]) => Array.from({ length: K }, (_, j) => { const t = 2 * Math.PI * j / K; if (k === 'o') return [0, 0, z]; const [x, y] = se(T.A - v, T.B - v, t); return [x, y, z]; });
/* 둥근 네모 둘레 (반시계) */
const rrRing = (x0, y0, x1, y1, r, z) => { const out = [], n = K / 4; for (const [cx, cy, a0] of [[x1 - r, y1 - r, 0], [x0 + r, y1 - r, 0.5], [x0 + r, y0 + r, 1], [x1 - r, y0 + r, 1.5]]) for (let i = 0; i < n; i++) { const a = (a0 + 0.5 * i / (n - 1)) * Math.PI; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a), z]); } return out; };
/* 고리들을 이어 붙인 껍데기 — 위로 올라가며 이으면 법선이 바깥 */
function loft(R) {
  const n = R.length, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = (a) => Math.hypot(a[0], a[1], a[2]);
  const N = R.map((r, i) => r.map((p, j) => { const tu = sub(r[(j + 1) % K], r[(j + K - 1) % K]); let tv = sub(R[Math.min(i + 1, n - 1)][j], R[Math.max(i - 1, 0)][j]);
    if (len(tv) < 1e-7) tv = sub(R[Math.min(i + 2, n - 1)][j], R[Math.max(i - 2, 0)][j]);
    const c = [tu[1] * tv[2] - tu[2] * tv[1], tu[2] * tv[0] - tu[0] * tv[2], tu[0] * tv[1] - tu[1] * tv[0]], l = len(c); return l < 1e-9 ? null : [c[0] / l, c[1] / l, c[2] / l]; }));
  for (let i = 0; i < n; i++) for (let j = 0; j < K; j++) if (!N[i][j]) N[i][j] = (N[i + 1] && N[i + 1][j]) || (N[i - 1] && N[i - 1][j]) || [0, 0, 1];
  const v = [], V = (i, j) => [...R[i][j], ...N[i][j]];
  for (let i = 0; i + 1 < n; i++) for (let j = 0; j < K; j++) { const j1 = (j + 1) % K; v.push(...V(i, j), ...V(i + 1, j), ...V(i + 1, j1), ...V(i, j), ...V(i + 1, j1), ...V(i, j1)); }
  return new Float32Array(v); }
/* 평평한 판 (가로 줄 띠): wl(y), wr(y) = 그 줄의 왼·오른 끝 · H = 네모 구멍 · nz 법선 위(1)/아래(-1) */
function plate(z, y0, y1, wl, wr, H, nz = 1) { const Y = [], n = 72; for (let i = 0; i <= n; i++) Y.push(y0 + (y1 - y0) * i / n); if (H) Y.push(H[1], H[3]); Y.sort((p, q) => p - q);
  const v = [], N = [0, 0, nz], q = (xa0, xa1, xb0, xb1, ya, yb) => v.push(xa0, ya, z, ...N, xa1, ya, z, ...N, xb1, yb, z, ...N, xa0, ya, z, ...N, xb1, yb, z, ...N, xb0, yb, z, ...N);
  for (let i = 0; i + 1 < Y.length; i++) { const ya = Y[i], yb = Y[i + 1]; if (yb - ya < 1e-7) continue; const ym = (ya + yb) / 2;
    if (H && ym > H[1] && ym < H[3]) { q(wl(ya), H[0], wl(yb), H[0], ya, yb); q(H[2], wr(ya), H[2], wr(yb), ya, yb); } else q(wl(ya), wr(ya), wl(yb), wr(yb), ya, yb); }
  return new Float32Array(v); }
const rrW = (x0, y0, x1, y1, r) => { const ins = (y) => { const d = y < y0 + r ? y0 + r - y : y > y1 - r ? y - (y1 - r) : 0; return r - Math.sqrt(Math.max(0, r * r - d * d)); }; return [(y) => x0 + ins(y), (y) => x1 - ins(y)]; };
const rrPlate = (z, x0, y0, x1, y1, r, H, nz) => { const [wl, wr] = rrW(x0, y0, x1, y1, r); return plate(z, y0, y1, wl, wr, H, nz); };
const quad = (A, B, C, D, n) => [...A, ...n, ...B, ...n, ...C, ...n, ...A, ...n, ...C, ...n, ...D, ...n];
const walls = (x0, y0, x1, y1, za, zb, inward = 1) => new Float32Array([...quad([x0, y0, za], [x0, y1, za], [x0, y1, zb], [x0, y0, zb], [inward, 0, 0]), ...quad([x1, y0, za], [x1, y1, za], [x1, y1, zb], [x1, y0, zb], [-inward, 0, 0]),
  ...quad([x0, y0, za], [x1, y0, za], [x1, y0, zb], [x0, y0, zb], [0, inward, 0]), ...quad([x0, y1, za], [x1, y1, za], [x1, y1, zb], [x0, y1, zb], [0, -inward, 0])]);
const toX = (d, s = 1) => { const o = new Float32Array(d.length); for (let i = 0; i < d.length; i += 6) { o[i] = s * d[i + 2]; o[i + 1] = d[i + 1]; o[i + 2] = -s * d[i]; o[i + 3] = s * d[i + 5]; o[i + 4] = d[i + 4]; o[i + 5] = -s * d[i + 3]; } return o; };
const swapYZ = (d) => { const o = new Float32Array(d.length); for (let i = 0; i < d.length; i += 6) { o[i] = d[i]; o[i + 1] = d[i + 2]; o[i + 2] = d[i + 1]; o[i + 3] = d[i + 3]; o[i + 4] = d[i + 5]; o[i + 5] = d[i + 4]; } return o; };
const rotZ = (d, a) => { const o = new Float32Array(d.length), c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < d.length; i += 6) { o[i] = c * d[i] - s * d[i + 1]; o[i + 1] = s * d[i] + c * d[i + 1]; o[i + 2] = d[i + 2]; o[i + 3] = c * d[i + 3] - s * d[i + 4]; o[i + 4] = s * d[i + 3] + c * d[i + 4]; o[i + 5] = d[i + 5]; } return o; };

export class Tape3Renderer {
  constructor(base, tape1, cd1) { this.dayR = new DayRoom(base.gl, T.FLOOR, { lampB: 1.2, lamp: [-0.235, 0.175, 0.95, -0.80, 0.55], phAll: 1, phP: { lamp: [-0.235, 0.175, 0.95, -0.80, 0.55] }, box: [-T.A, -T.B, T.BOTTOM, T.A, T.B, T.TOP], stone: [0.60, 0.595, 0.58], ps: 1, dx: 0, fx: T.A, fy: T.B });
    this.base = base; this.t1 = tape1; this.cd1 = cd1; const gl = this.gl = base.gl, m = (d) => G.mesh(gl, d), L = G.lathe, { BOTTOM: B0, TOP, DT, BAY, CX, CY } = T;
    this.FY = FY; this.KNOB_R = 0.008;
    const [ox0, oy0, ox1, oy1] = T.OPEN, g = 0.0003, D0 = T.DOOR, d0 = [D0[0] + g, D0[1] + g, D0[2] - g, D0[3] - g], zb = TOP - DT, A = T.A, R = T.R, TR = T.TRAY, tz = TOP - T.TD, ring = (v, z) => rrRing(-A + v, -T.B + v, A - v, T.B - v, Math.max(0.0005, R - v), z), [wl, wr] = rrW(-A + 0.0012, -T.B + 0.0012, A - 0.0012, T.B - 0.0012, R - 0.0012);
    this.m = {
      floor: m(G.box(-60, -60, T.FLOOR - 0.02, 60, 60, T.FLOOR)),
      feet: m(G.merge(...[[-0.055, -0.055], [0.055, -0.055], [-0.055, 0.055], [0.055, 0.055]].map(([x, y]) => [L([[0, T.FLOOR], [0.0050, T.FLOOR], [0.0055, T.FLOOR + 0.0005], [0.0055, B0 + 0.0003], [0, B0 + 0.0003]], 24), [x, y, 0]]))),
      /* 몸체: 바닥 → 옆벽 → 1.2mm 둥근 윗모서리 / 윗면은 단추 자리와 뚜껑 자리 둘만 뚫린 판 */
      shell: m(G.merge(loft([Array.from({ length: K }, () => [0, 0, B0]), ring(0.0012, B0), ring(0.0003, B0 + 0.0004), ring(0, B0 + 0.0012), ring(0, TOP - 0.0012), ring(0.00035, TOP - 0.00035), ring(0.0012, TOP)]),
        plate(TOP, -T.B + 0.0012, -0.0325, wl, wr, TR, 1), plate(TOP, -0.0325, T.B - 0.0012, wl, wr, D0, 1))),
      tray: m(G.merge(walls(...TR, tz, TOP - 0.00005), new Float32Array(quad([TR[0], TR[1], tz], [TR[2], TR[1], tz], [TR[2], TR[3], tz], [TR[0], TR[3], tz], [0, 0, 1])))),   /* 단추 자리 검은 홈 */
      /* 테이프 칸: 뚜껑 턱 + 벽 + 바닥 */
      well: m(G.merge(walls(...D0, zb - 0.0004, TOP - 0.00005), rrPlate(zb - 0.0004, ...D0, 0.0004, T.OPEN, 1), walls(ox0, oy0, ox1, oy1, BAY, zb - 0.0004), new Float32Array(quad([ox0, oy0, BAY], [ox1, oy0, BAY], [ox1, oy1, BAY], [ox0, oy1, BAY], [0, 0, 1])))),
      spindle: m(G.merge(...[-0.0213, 0.0213].map((x) => [G.merge(L([[0, BAY + 0.0090], [0.0026, BAY + 0.0090], [0.0030, BAY + 0.0086], [0.0030, BAY + 0.0010], [0.0055, BAY + 0.0010], [0.0055, BAY], [0, BAY]], 24),
        ...[0, 1, 2, 3, 4, 5].map((k) => rotZ(G.box(-0.0005, 0.0022, BAY + 0.0020, 0.0005, 0.0038, BAY + 0.0088), k * Math.PI / 3))), [CX + x, CY + 0.0015, 0]]))),
      head: m(G.rbox(CX - 0.0050, CY - 0.0330, CX + 0.0050, CY - 0.0300, BAY, BAY + 0.0075, 0.0010, 0.0003)),
      pinch: m(G.merge(...[-0.0150, 0.0150].map((x) => [L([[0, BAY + 0.0072], [0.0024, BAY + 0.0072], [0.0024, BAY], [0, BAY]], 24), [CX + x, CY - 0.0308, 0]]))),
      capstan: m(G.merge(...[-0.0118, 0.0118].map((x) => [L([[0, BAY + 0.0080], [0.0007, BAY + 0.0080], [0.0007, BAY], [0, BAY]], 12), [CX + x, CY - 0.0312, 0]]))),
      /* 뚜껑: 윤나는 검은 테 (윗면·아랫면·안팎 벽) + 유리 */
      door: m(G.merge(rrPlate(TOP + 0.0004, d0[0] + 0.0005, d0[1] + 0.0005, d0[2] - 0.0005, d0[3] - 0.0005, 0.0030, T.OPEN, 1), rrPlate(zb, ...d0, 0.0035, T.OPEN, -1), walls(ox0, oy0, ox1, oy1, zb, TOP + 0.0004))),
      doorEdge: m(loft([rrRing(...d0, 0.0035, zb), rrRing(...d0, 0.0035, TOP - 0.0001), rrRing(d0[0] + 0.0005, d0[1] + 0.0005, d0[2] - 0.0005, d0[3] - 0.0005, 0.0030, TOP + 0.0004)])),
      winGlass: m(new Float32Array(quad([ox0, oy0, TOP], [ox1, oy0, TOP], [ox1, oy1, TOP], [ox0, oy1, TOP], [0, 0, 1]))),
      casFace: m(new Float32Array(quad([TAPE.CAS[0], 0, TAPE.CAS[1]], [TAPE.CAS[2], 0, TAPE.CAS[1]], [TAPE.CAS[2], 0, TAPE.CAS[3]], [TAPE.CAS[0], 0, TAPE.CAS[3]], [0, -1, 0]))),   // 카세트 앞면 그림 (TAPE 1 좌표)
      key: m(G.rbox(-T.KEY_W / 2, -T.KEY_H / 2, T.KEY_W / 2, T.KEY_H / 2, -T.TD + 0.0018, T.KUP, 0.0014, 0.0006)),
      kPrint: T.KEYS.map(([, x]) => m(new Float32Array(quad([x - T.KEY_W / 2, T.KY - T.KEY_H / 2, 0], [x + T.KEY_W / 2, T.KY - T.KEY_H / 2, 0], [x + T.KEY_W / 2, T.KY + T.KEY_H / 2, 0], [x - T.KEY_W / 2, T.KY + T.KEY_H / 2, 0], [0, 0, 1])))),
      tPrint: m(new Float32Array(quad([-A, -0.0440, TOP + 0.00006], [A, -0.0440, TOP + 0.00006], [A, -0.0200, TOP + 0.00006], [-A, -0.0200, TOP + 0.00006], [0, 0, 1]))),
      ledRing: m(L([[0.0013, 0.0005], [0.0019, 0.0006], [0.0022, 0.0002], [0.0022, 0]], 32)), led: m(L([[0, 0.0008], [0.0007, 0.0007], [0.0012, 0.0004], [0.0013, 0]], 24)),
      glow: m(new Float32Array(quad([0.002, -0.009, 0], [0.020, -0.009, 0], [0.020, 0.009, 0], [0.002, 0.009, 0], [0, 0, 1]))),
      vkey: m(toX(L([[0, 0.0016], [T.VOL_R - 0.0004, 0.0016], [T.VOL_R, 0.0012], [T.VOL_R, 0]], 40))),
      vPlus: m(G.merge(G.box(0.0016, -0.0015, -0.0003, 0.0018, 0.0015, 0.0003), G.box(0.0016, -0.0003, -0.0015, 0.0018, 0.0003, 0.0015))), vMinus: m(G.box(0.0016, -0.0015, -0.0003, 0.0018, 0.0015, 0.0003)),
      jack: m(toX(L([[0.0022, 0.0006], [0.0040, 0.0006], [0.0040, 0], [0.0022, 0]], 32))), jackHole: m(toX(L([[0, 0.0003], [0.0022, 0.0003], [0.0022, 0], [0, 0]], 24))),
    };
    this.tex = { top: gl.createTexture(), keys: gl.createTexture() };
    { const PPM = 7000, c = document.createElement('canvas'); c.width = Math.round(2 * A * PPM); c.height = Math.round(0.024 * PPM); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.textBaseline = 'middle';   /* 이름 */
      try { x.letterSpacing = Math.round(0.00075 * PPM) + 'px'; } catch (e) {} x.font = '500 ' + Math.round(0.0033 * PPM) + 'px Pretendard, "Helvetica Neue", Helvetica, sans-serif'; x.fillText('ANALOG PLAY', (T.NAME[0] + A) * PPM, (-0.0200 - T.NAME[1]) * PPM); this._topCanvas = c; }
    { const PPM = 7000, c = document.createElement('canvas'); c.width = Math.round((TR[2] - TR[0]) * PPM); c.height = Math.round((TR[3] - TR[1]) * PPM); const x = c.getContext('2d'); x.fillStyle = '#fff';
      for (const [i, kx] of T.KEYS) drawIcon(x, { 1: 'prev', 2: 'pp', 3: 'next', 5: 'stop' }[i], (kx - TR[0]) * PPM, (TR[3] - T.KY) * PPM, 0.0032 * PPM); this._keyCanvas = c; }
  }
  /* 누르는 자리들 (listen.js가 화면 좌표로 바꿔 씀) — i = listen 번호 (5 ■⏏ · 1 ◀◀ · 2 ▶ · 3 ▶▶) */
  keyPos(i) { const k = T.KEYS.find((q) => q[0] === i); if (!k) return null; return [k[1], T.KY, T.TOP + T.KUP]; }
  volPos(k) { return [T.A + 0.0016, T.VOLY[k], T.VZ]; }
  knobPos() { return [T.A + 0.0016, (T.VOLY[0] + T.VOLY[1]) / 2, T.VZ]; }
  /* 'door' = 문 윗면 (움직임 따라) · 'bay' = 문 자리 (테이프 칸) · 'win' = 카세트 앞면 */
  doorQuad(kind) { const [x0, y0, x1, y1] = T.DOOR, z = T.TOP, M = kind === 'door' ? (this._D || G.ident()) : kind === 'win' && this._Cm ? this._Cm : G.ident();
    const P = kind === 'win' ? [[TAPE.CAS[0], 0, TAPE.CAS[3]], [TAPE.CAS[2], 0, TAPE.CAS[3]], [TAPE.CAS[2], 0, TAPE.CAS[1]], [TAPE.CAS[0], 0, TAPE.CAS[1]]] : [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];
    return P.map(([x, y, zz]) => [M[0] * x + M[4] * y + M[8] * zz + M[12], M[1] * x + M[5] * y + M[9] * zz + M[13], M[2] * x + M[6] * y + M[10] * zz + M[14]]); }

  /* 헤드폰 (형 12/21 '휴대용 CDP처럼 헤드폰, 대신 같은 검은색·검은 줄'): tools/headphone-black-blender.py 로 만든 amp/headphone-black.glb — 무드를 처음 켤 때 한 번 읽음. 상표 없음 */
  _hpItems(st = {}) { const gl = this.gl, base = this.base, Z = T.FLOOR, off = [0, 0, 0];
    if (!this._hp) { this._hp = { g: null };
      import('../vinyl/glb.js?v=1').then(({ loadGLB }) => loadGLB(new URL('../amp/headphone-black.glb?v=1', import.meta.url).href)).then((parts) => { this._hp.g = parts.map((p) => [p.mat.name, G.mesh(gl, p.data)]); }).catch((e) => console.warn('headphone', e)); }
    if (!this._hp.g) return [];
    const an = -62 * Math.PI / 180, M = this._hp.M = this._hp.M || G.chain(G.T(0.226, 0.020, Z), G.Rz(an)), w = (q) => [M[0] * q[0] + M[4] * q[1] + M[12], M[1] * q[0] + M[5] * q[1] + M[13], q[2] + Z];
    if (!this._hp.c) { const { smoothPath, ribbon, loose } = base.wire, r = 0.0014, f = Z + r + 0.0001, jx = T.A, [jy, jz] = T.JACK, Lp = base._lampP || [-0.2, 0.1];
      const a = w([-0.07135, -0.06155, 0.04546]), b = w([-0.07062, -0.07192, 0.04699]);
      const p = loose(smoothPath([a, b, [b[0] - 0.009, b[1] - 0.007, Z + 0.043], [0.1190, 0.028, Z + 0.022], [0.1200, 0.013, Z + 0.006], [0.1280, -0.008, f], [0.1450, -0.036, f], [0.1540, -0.068, f], [0.1420, -0.097, f], [0.1160, -0.102, f], [0.0990, -0.084, f], [0.0980, -0.056, f], [0.1070, -0.024, f], [0.1130, -0.004, f + 0.0015], [0.1090, 0.0085, jz - 0.0025], [0.1000, jy, jz], [0.0900, jy, jz]], 16, f), 4.3, 0.003, f);   /* 왼쪽 컵 → 바닥에서 앞으로 한 바퀴 → 옆면 잭 */
      const X = (pr) => { const d = G.alongX(G.lathe(pr, 24)); for (let i = 0; i < d.length; i += 6) { d[i] += jx; d[i + 1] += jy; d[i + 2] += jz; } return d; };
      const blob = (cx, cy, rx, ry, k) => { const o = [], n = 36, c = Math.cos(an), s = Math.sin(an), P = (i) => { const t = i / n * 2 * Math.PI, x = rx * Math.cos(t), y = ry * Math.sin(t); return [cx + c * x - s * y, cy + s * x + c * y, Z + 0.0004, 1, k, 0]; }; for (let i = 0; i < n; i++) o.push(cx, cy, Z + 0.0004, 0, k, 0, ...P(i), ...P(i + 1)); return G.mesh(gl, new Float32Array(o)); };
      const low = p.filter((q) => q[2] < Z + 0.010), ca = w([0.073, 0.002, 0]), cb = w([-0.073, 0.002, 0]), bp = []; for (let k = 0; k <= 12; k++) { const t = Math.PI * (0.06 + 0.88 * k / 12); bp.push(w([0.0745 * Math.cos(t), 0.080 + 0.058 * Math.sin(t), 0])); }
      this._hp.c = { cord: G.mesh(gl, G.tube(p, r, 12)), plug: G.mesh(gl, X([[0, 0.0002], [0.0034, 0.0002], [0.0034, 0.0140], [0.0028, 0.0150], [0.0022, 0.0215], [0, 0.0215]])), band: G.mesh(gl, X([[0.0032, 0.0030], [0.0036, 0.0032], [0.0036, 0.0042], [0.0032, 0.0044]])),
        sh: [blob(ca[0], ca[1], 0.030, 0.046, 0.75), blob(cb[0], cb[1], 0.030, 0.046, 0.75), ...bp.map((q) => blob(q[0], q[1], 0.024, 0.024, 0.28)), G.mesh(gl, ribbon(low, r, Z, Lp))] }; }
    base._xSh = this._hp.c.sh;
    const LOOK = { Body: [[0.012, 0.0121, 0.0128], 0.44, 0, 0, [0.22, 1.1]], Leather: [[0.012, 0.012, 0.0125], 0.46, 0, 18, [0.22, 0.9]], Cloth: [[0.005, 0.005, 0.005], 0.95, 0, 0, null], Black: [[0.006, 0.006, 0.0065], 0.35, 0, 0, [0.3, 0.8]], Metal: [[0.20, 0.20, 0.21], 0.28, 1, 0, [0.4, 1.4]] }, I = G.ident(), c = this._hp.c;
    const dq = Math.max(0, Math.min(1, (st.day || 0) * (1 - (window.__dayN || 0)))), it = this._hp.g.map(([n, me]) => { const L = LOOK[String(n).split('.')[0]] || LOOK.Black, mt = L[2] > 0.5; return [me, M, mt ? L[0] : L[0].map((v) => v * (1 - 0.45 * dq)), mt ? L[1] : L[1] + (0.72 - L[1]) * dq, L[2], L[3], off, L[4] && !mt ? [L[4][0] * (1 - 0.75 * dq), L[4][1] * (1 - 0.65 * dq)] : L[4]]; });   /* 낮 햇빛에 가죽이 쇠처럼 번들거리지 않게 무광으로 */
    it.push([c.cord, I, [0.013, 0.013, 0.014], 0.5, 0, 0, off, [0.12, 0.8]], [c.plug, I, [0.012, 0.012, 0.013], 0.4, 0, 0, off, [0.3, 0.8]], [c.band, I, [0.30, 0.30, 0.31], 0.28, 1, 0, off, [0.4, 1.2]]); return it; }

  // st: door 0..1, lift 0..1, q, spinL/R, press (listen 번호, 10/11 = 볼륨 +/−), latch, finish, toon, mono, camera fields
  draw(st) {
    const base = this.base, gl = this.gl, c = base.canvas, m = this.m, I = G.ident(), cd = this.cd1, t1 = this.t1, { TOP, DT, CX, CY } = T;
    const dpr = window.__apLite ? 1 : Math.min(2, window.__ss || window.devicePixelRatio || 1), w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const pn = st.pan || [0, 0], cam = base.camera({ ...st, zoom: 0, al: 3, at: [pn[0], pn[1], -0.064] });
    const off = [0, 0, 0], toon = +(st.toon || 0), DARK = [0.012, 0.012, 0.013];
    const F3 = FIN3[st.finish] || FIN3.black, KD = LUM(F3.key) > 0.35, TD = LUM(st.mono && !st.mono.keepBody ? st.mono.body : F3.col) > 0.35 /* 밝은 몸체엔 검은 글자 */, OWN = F3 !== FIN3.black, DM = OWN && !TD ? 44 : 0, SH = [F3.col, F3.rough, F3.metal, DM, off, [0.06, 1.2]], on = st.off ? 0 : 1, LVP = this.dayR.begin(st, base.lvp), RM = this.dayR.on;   /* 형 12/21 '이 아이는 무드가 없네, 바닥은 다른 테이프랑 통일': TAPE 1·2와 같은 돌 책상 방 */
    const door = Math.max(0, Math.min(1, st.door || 0)), lift = Math.max(0, Math.min(1, st.lift || 0)), tapeIn = lift < 0.999;
    const hy = T.DOOR[3] - 0.0006, D = this._D = G.chain(G.T(0, hy, TOP), Rx(-1.18 * door), G.T(0, -hy, -TOP));   /* 뚜껑: 뒤쪽 경첩 — 앞이 68° 들림 */
    const k = T.CAS_W / (TAPE.CAS[2] - TAPE.CAS[0]), cx1 = (TAPE.CAS[0] + TAPE.CAS[2]) / 2, cz1 = (TAPE.CAS[1] + TAPE.CAS[3]) / 2, yF1 = TAPE.Y0 + TAPE.INSET + 0.004, zF = TOP - DT - 0.0010;
    const seat = G.chain(G.T(CX, CY, zF), Rx(-Math.PI / 2)), up = G.T(0, -0.050 * lift * lift, 0.045 * lift);   /* 꺼낼 때: 위로 들렸다가 앞으로 — 젖힌 뚜껑과 안 겹치게 */
    const Cm = this._Cm = G.chain(up, seat, SC(k, k, k), G.T(-cx1, 0, -cz1));                   // 앞면 그림
    const CmS = G.chain(up, seat, SC(k, 1, k), G.T(-cx1, -yF1, -cz1));                          // 몸통: 두께 1.2cm
    const lampM = G.chain(G.T(0, 0, 0.0085 * (1 - lift)), seat, SC(k, 1, k), G.T(-cx1, -yF1, -cz1));                            // 칸 바닥 주황 판 (기계에 붙음)
    { /* 건반 눌림: 빨리 들어갔다 천천히 나옴 · 재생 중엔 ▶가 눌린 채 */ const t = performance.now(), dt = Math.min(0.1, (t - (this._kt || t)) / 1000); this._kt = t; this._ka = this._ka || {};
      for (const i of [5, 1, 2, 3, 10, 11]) { const to = i === st.press ? (i > 9 ? 0.0009 : 0.0016) : i === st.latch ? 0.0011 : 0, a = this._ka[i] || 0; this._ka[i] = a + (to - a) * (1 - Math.exp(-dt / (to > a ? 0.03 : 0.08))); } }
    const KM = (i, x) => G.T(x, T.KY, TOP - (this._ka[i] || 0)), VM = (q) => G.T(T.A - (this._ka[10 + q] || 0), T.VOLY[q], T.VZ), LM = G.T(T.LED[0], T.LED[1], TOP);
    const items = [
      ...(window.__shotBare || RM ? [] : [[m.floor, I, [0.020, 0.020, 0.022], 0.55, 0, 5, off]]), [m.feet, I, DARK, 0.7, 0, 0, off],
      [m.shell, I, ...SH], [m.well, I, [0.018, 0.018, 0.020], 0.6, 0, 0, off], [m.tray, I, [0.006, 0.006, 0.007], 0.8, 0, 0, off],
      [m.spindle, I, [0.86, 0.86, 0.84], 0.45, 0, 0, off, [0.3, 1.0]], [m.head, I, [0.70, 0.70, 0.72], 0.2, 1, 0, off], [m.pinch, I, [0.02, 0.02, 0.022], 0.7, 0, 0, off], [m.capstan, I, [0.72, 0.72, 0.74], 0.2, 1, 0, off],
      [t1.m.deckLamp, lampM, [0.36, 0.095, 0.010], 0.8, 0, 0, [0.12, 0.030, 0.003]],   /* 카세트 창 아래 주황 판: 테이프 남은 양이 보이게 (TAPE 1·2와 같음) */
      ...(tapeIn ? [[t1.m.shell, CmS, [0.03, 0.03, 0.032], 0.5, 0, 0, off], 'face'] : []),
      [m.door, D, OWN ? F3.col : [0.008, 0.008, 0.009], 0.35, 0, DM, off, [0.14, 1.0]], [m.doorEdge, D, OWN ? F3.col : [0.012, 0.012, 0.013], 0.35, 0, DM, off, [0.14, 1.0]],
      ...T.KEYS.map(([i, x]) => [m.key, KM(i, x), F3.key, 0.60, 0, DM, off, [0.06, 1.2]]),
      [m.ledRing, LM, [0.30, 0.30, 0.31], 0.25, 1, 0, off], [m.led, LM, [0.20, 0.010, 0.008], 0.35, 0, 0, on ? [0.75, 0.035, 0.015] : off, [0.2, 0.6]],
      ...[0, 1].flatMap((q) => [[m.vkey, VM(q), F3.key, 0.60, 0, DM, off, [0.06, 1.2]], [q ? m.vMinus : m.vPlus, VM(q), KD ? [0.03, 0.03, 0.03] : [0.55, 0.55, 0.55], 0.6, 0, 0, off]]),
      [m.jack, G.T(T.A, T.JACK[0], T.JACK[1]), [0.72, 0.72, 0.74], 0.3, 1, 0, off], [m.jackHole, G.T(T.A + 0.0001, T.JACK[0], T.JACK[1]), [0.004, 0.004, 0.004], 0.9, 0, 0, off],
    ];
    base._ampM = base._xSh = null; const CO = RM && st.jacket && this.caseOf && st.toon !== 2 ? this.caseOf : null, cst = { ...st, caseAt: [-0.196, -0.062] };
    if (RM) { this.dayR.lamp(base, items, st); items.push(...this._hpItems(st)); if (CO) items.push(...CO._caseItems(cst, off)); }   /* 형 '요거 넣어 주고' = 검은 스탠드 + 카세트 케이스 */
    // 1. 그림자
    const SZ = base.shadowSize || 2048; gl.bindFramebuffer(gl.FRAMEBUFFER, base.fbo); gl.viewport(0, 0, SZ, SZ); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(base.dep.p); gl.uniformMatrix4fv(base.dep.u.uVP, false, LVP);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
    for (const it of items) { if (typeof it === 'string' || it[0] === m.floor || it[0].noSh) continue; gl.uniformMatrix4fv(base.dep.u.uM, false, it[1]); gl.bindVertexArray(it[0].vao); gl.drawArrays(gl.TRIANGLES, 0, it[0].count); }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    // 2. 본 그림
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); if (RM) this.dayR.clear(); else gl.clearColor(0.004, 0.004, 0.005, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow);
    const common = (u) => { gl.uniformMatrix4fv(u.uVP, false, cam.vp); gl.uniformMatrix4fv(u.uLVP, false, LVP); this.dayR.uni(u); if (this.dayR.lampAt) base.moodU(u, st); gl.uniform3fv(u.uEye, cam.eye); gl.uniform1i(u.uShadow, 3); gl.uniform4f(u.uLamp, 0, 0, 0, 0); gl.uniform1f(u.uToon, toon); };
    let u = base.std.u; const stdOn = () => { gl.useProgram(base.std.p); common(u); gl.uniform2f(u.uPivot, 9, 9); gl.uniform1f(u.uBot, T.BOTTOM); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, base.tex.jk); gl.uniform1i(u.uJk, 7); gl.uniform4f(u.uFoot, 0, 0, T.A, T.B); gl.uniform1f(u.uWoodOn, 0); gl.activeTexture(gl.TEXTURE3); };
    stdOn();
    if (st.mono) monoItems(items, st.mono, m.floor, [m.shell, m.door, m.doorEdge], []);
    for (const it of items) {
      if (it === 'face') { // 카세트 앞면 그림 (TAPE 1 그림을 같이 씀)
        if (toon === 2) t1.drawFaceLine(st.q || 0, st.spinL || 0, st.spinR || 0); else { if (t1.faceKey && t1.faceKey[0] === 'L') t1.faceKey = ''; t1.drawFace(st.q || 0, st.spinL || 0, st.spinR || 0); }
        const pu = t1.prog.u; gl.useProgram(t1.prog.p); common(pu); gl.uniformMatrix4fv(pu.uM, false, Cm); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(pu.uTex, 0); gl.bindTexture(gl.TEXTURE_2D, t1.tex.art); gl.uniform1i(pu.uKind, 1); gl.uniform1f(pu.uTrue, 1); gl.uniform4fv(pu.uMonoA, st.mono && !st.mono.keepFace ? [...st.mono.labA, 1] : [0, 0, 0, 0]); gl.uniform3fv(pu.uMonoB, st.mono ? st.mono.labB : [1, 1, 1]);
        gl.uniform4f(pu.uRect, TAPE.CAS[0], TAPE.CAS[1], TAPE.CAS[2], TAPE.CAS[3]); gl.uniform1f(pu.uGlow, TAPE.WIN[3]); t1.clrFace(pu, 1, toon); gl.bindVertexArray(m.casFace.vao); gl.drawArrays(gl.TRIANGLES, 0, m.casFace.count); t1.clrFace(pu, 0); gl.uniform1f(pu.uTrue, 0);
        gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow); stdOn(); continue; }
      if (it === 'jcard') { CO._drawJcard(cst, u); continue; }
      const [mesh, M, col, ro, me, mode, emis, e2] = it;
      gl.uniformMatrix4fv(u.uM, false, M); gl.uniform3fv(u.uCol, col); gl.uniform3fv(u.uEmis, emis); gl.uniform1f(u.uRough, ro); gl.uniform1f(u.uMetal, me); gl.uniform1i(u.uMode, mode);
      gl.uniform1f(u.uCoat, e2 ? e2[0] : 0); gl.uniform1f(u.uAmb, e2 ? e2[1] : 0); const cs = mesh === t1.m.shell && t1.clr(toon); if (cs) t1.clrShell(u, 1); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count); if (cs) t1.clrShell(u, 0);
    }
    if (RM) { stdOn(); this.dayR.draw(base, base.std.u, off); this.cam = cam; base.cam = base.cam || cam; base._ampGlass(st, common); if (CO) CO._caseClear(cst, common); }   /* 방 · 바닥 그늘 · 불빛 번짐 · 케이스 투명 */
    // 3. 글자 (CD 1 셰이더, 윗면 인쇄): 이름 · 단추 기호(단추와 같이 눌림) · 빨간 불 번짐
    const pu = cd.prog.u; gl.useProgram(cd.prog.p); common(pu); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(pu.uTex, 0);
    if (this._topCanvas) { cd._upload(this.tex.top, this._topCanvas); cd._upload(this.tex.keys, this._keyCanvas); this._topCanvas = this._keyCanvas = null; gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow); gl.activeTexture(gl.TEXTURE0); }
    gl.enable(gl.BLEND); gl.depthMask(false); gl.uniform1i(pu.uKind, 3); gl.blendFunc(gl.ONE, gl.ONE);
    const pr = (mesh, M, tex, rect, ink) => { gl.uniformMatrix4fv(pu.uM, false, M); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform4f(pu.uRect, ...rect); gl.uniform4f(pu.uInk, ...ink); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count); };
    const INK = (dark) => (dark ? gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_COLOR) : gl.blendFunc(gl.ONE, gl.ONE)); INK(TD);
    pr(m.tPrint, I, this.tex.top, [-T.A, -0.0440, T.A, -0.0200], [1, 1, 1, TD ? 0.80 : OWN ? 0.75 : 0.50]); INK(KD);
    T.KEYS.forEach(([i], n) => pr(m.kPrint[n], G.T(0, 0, TOP + T.KUP + 0.00006 - (this._ka[i] || 0)), this.tex.keys, T.TRAY, [1, 1, 1, 0.72]));
    INK(0); if (on) { gl.uniform1i(pu.uKind, 4); pr(m.glow, G.T(T.LED[0] - 0.011, T.LED[1], TOP + 0.0010), this.tex.top, [0, 0, 1, 1], [0.95, 0.07, 0.04, 0.55]); gl.uniform1i(pu.uKind, 3); }
    gl.depthMask(true); gl.disable(gl.BLEND);
    // 4. 문 창: 연기색 투명 — 카세트 릴이 비침
    if (toon !== 2) { u = base.std.u; gl.useProgram(base.std.p); common(u); gl.uniformMatrix4fv(u.uM, false, D); gl.uniform3fv(u.uCol, [0.05, 0.05, 0.06]); gl.uniform3fv(u.uEmis, off); gl.uniform1f(u.uRough, 0.04); gl.uniform1f(u.uMetal, 0); gl.uniform1i(u.uMode, 0); gl.uniform1f(u.uCoat, 1.0); gl.uniform1f(u.uAmb, 0.2);
      gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, 0.10); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); gl.depthMask(false); gl.bindVertexArray(m.winGlass.vao); gl.drawArrays(gl.TRIANGLES, 0, m.winGlass.count); gl.depthMask(true); gl.disable(gl.BLEND); }
    if (toon) { const OL = [...items.filter((it) => typeof it !== 'string' && it[0] !== m.floor).map((it) => [it[0], it[1], 0, null, 0, false, null, it[0] === m.key || it[0] === m.vkey, it[0] === m.shell]), ...(tapeIn ? [[m.casFace, Cm]] : [])]; base.outline(OL, cam.vp, toon); }
    this.dayR.end([base.std, cd.prog, t1.prog]); this.cam = cam; return cam;
  }
}
