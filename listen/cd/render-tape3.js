// TAPE 3 (형 2026-12-07 '휴대용 워크맨' · 참고 사진: 첫 세대 휴대용 카세트 — 구조만, 상표·로고 없음): 테이블에 눕힌 13.3 × 8.9 × 2.9cm.
// 윗면 = 문(헤어라인 금속) · 가운데 좁은 창으로 카세트 릴 둘이 보임 · 창 옆 화살표 · 'STEREO'. 문은 왼쪽 끝 경첩으로 열림(오른쪽이 들림).
// 앞쪽 긴 은색 띠(따로 붙은 부품처럼 살짝 도드라짐): 앞면에 볼륨 +/−(왼쪽) · 건반 넷 ■⏏ ◀◀ ▶ ▶▶(오른쪽), 띠 윗면에 기호 인쇄. 오른쪽 끝면 헤드폰.
// 카세트 그림·릴은 TAPE 1 것을, 글자 인쇄는 CD 1 셰이더를 같이 씀 (TAPE 2·CD 3와 같은 방식).
import { monoItems } from './mono.js?v=4';
import * as G from '../vinyl/gl-util.js';
import { TAPE } from './render-tape.js?v=an61mstuxn1n1';

function drawIcon(x, k, cx, cy, h) { const tri = (x0, d, w) => { x.moveTo(x0, cy - h / 2); x.lineTo(x0 + d * w, cy); x.lineTo(x0, cy + h / 2); x.closePath(); }; x.beginPath();
  if (k === 'play') { const w = h * 0.87; tri(cx - w / 2, 1, w); }
  else if (k === 'next' || k === 'prev') { const w = h * 0.62, d = k === 'next' ? 1 : -1; tri(cx - d * w, d, w); tri(cx, d, w); }
  else if (k === 'plus') { const b = h * 0.2; x.rect(cx - h / 2, cy - b / 2, h, b); x.rect(cx - b / 2, cy - h / 2, b, h); }
  else if (k === 'minus') { const b = h * 0.2; x.rect(cx - h / 2, cy - b / 2, h, b); }
  else if (k === 'arrow') { const L = h * 4.2, hw = h * 0.16; x.rect(cx - L / 2, cy - hw / 2, L - h * 0.5, hw); x.moveTo(cx + L / 2, cy); x.lineTo(cx + L / 2 - h * 0.75, cy - h * 0.42); x.lineTo(cx + L / 2 - h * 0.75, cy + h * 0.42); x.closePath(); }
  else if (k === 'stopej') { const s = h * 0.78, g = h * 0.45, ex = cx + (s + g) / 2, x0 = cx - (s + g) / 2 - s / 2; x.rect(x0, cy - s / 2, s, s);   /* ■ + ⏏ (멈춤 · 한 번 더 = 문 열림) */
    const ew = h * 0.9; x.moveTo(ex - ew / 2, cy + h * 0.12); x.lineTo(ex + ew / 2, cy + h * 0.12); x.lineTo(ex, cy - h * 0.5); x.closePath(); x.rect(ex - ew / 2, cy + h * 0.28, ew, h * 0.2); }
  x.fill(); }

export const TAPE3 = {
  A: 0.0675, B: 0.0470, N: 20,                                 // 몸체 반길이·반폭 · 거의 네모 (모서리만 살짝 둥글게)
  FLOOR: -0.080, BOTTOM: -0.0785, TOP: -0.0495,                // 두께 2.9cm
  SY: -0.0280,                                                 // 앞 은색 띠 안쪽 끝 (띠 폭 1.9cm) — 띠 속이 AA 건전지 두 개 칸 (형 2026-12-07: 카세트에 딱 맞으면 안 됨)
  OPEN: [-0.0635, -0.0280, 0.0480, 0.0430],                    // 문 자리 (x0, y0, x1, y1) — 오른쪽 1.85cm는 고정 띠
  DT: 0.0022, BAY: -0.0665,                                    // 문 두께 · 테이프 칸 바닥
  CX: -0.0078, CY: 0.0075, CAS_W: 0.100,                       // 카세트 가운데 · 실제 크기 10cm
  WIN: [-0.0368, -0.0020, 0.0212, 0.0200],                     // 문 창 (릴 둘 + 가운데 창)
  KEYS: [[5, 0.0050], [1, 0.0185], [2, 0.0320], [3, 0.0455]], KEY_W: 0.0115, KEY_H: 0.0068, KEY_D: 0.0016, KZ: -0.0640,   // 건반: [listen 번호, x] ■⏏ · ◀◀ · ▶ · ▶▶
  VOLX: [-0.0440, -0.0330], VOL_W: 0.0090,                      // 볼륨 +(왼) / −(오른)
  JACK: [0.0120, -0.0640],                                     // 오른쪽 끝면 헤드폰 (y, z)
};
const T = TAPE3, FY = -T.B - 0.0001;   // 몸체 앞면 (형 2026-12-07 '한 몸통': 따로 붙은 은색 띠 없앰)
const FIN3 = {   // 형 참고 사진 세 색: 파랑(은색 띠) · 골드 · 검정
  blue: { col: [0.085, 0.145, 0.30], rough: 0.34, metal: 0.55, bar: [0.60, 0.60, 0.62], key: [0.64, 0.64, 0.66], ink: [1, 1, 1], add: true, barAdd: false },
  gold: { col: [0.60, 0.50, 0.36], rough: 0.34, metal: 0.6, bar: [0.66, 0.57, 0.43], key: [0.70, 0.62, 0.48], ink: [1, 1, 1], add: true, barAdd: false },
  black: { col: [0.028, 0.028, 0.031], rough: 0.36, metal: 0.25, bar: [0.045, 0.045, 0.05], key: [0.06, 0.06, 0.065], ink: [1, 1, 1], add: true, barAdd: true },
};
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
  constructor(base, tape1, cd1) {
    this.base = base; this.t1 = tape1; this.cd1 = cd1; const gl = this.gl = base.gl, m = (d) => G.mesh(gl, d), L = G.lathe, { BOTTOM: B0, TOP, DT, BAY, CX, CY, WIN, SY } = T;
    this.FY = FY; this.KNOB_R = 0.008;
    const [ox0, oy0, ox1, oy1] = T.OPEN, g = 0.0004, d0 = [ox0 + g, oy0 + g, ox1 - g, oy1 - g], zb = TOP - DT, [w0, wy0, w1, wy1] = WIN, BT = TOP;
    const sa = T.A - 0.003, sb = T.B - 0.003, sw = (y) => sa * Math.max(0, 1 - Math.abs(y / sb) ** T.N) ** (1 / T.N);
    this.m = {
      floor: m(G.box(-60, -60, T.FLOOR - 0.02, 60, 60, T.FLOOR)),
      feet: m(G.merge(...[[-0.050, -0.030], [0.050, -0.030], [-0.050, 0.032], [0.050, 0.032]].map(([x, y]) => [L([[0, T.FLOOR], [0.0045, T.FLOOR], [0.005, T.FLOOR + 0.0005], [0.005, B0 + 0.0003], [0, B0 + 0.0003]], 24), [x, y, 0]]))),
      /* 몸체: 바닥 → 둥근 아래 모서리 → 옆벽 → 둥근 윗모서리 / 윗면은 문 자리만 뚫린 판 */
      shell: m(G.merge(loft([['o', 0, B0], ['s', 0.003, B0], ['s', 0.0009, B0 + 0.0006], ['s', 0, B0 + 0.003], ['s', 0, TOP - 0.003], ['s', 0.0009, TOP - 0.0006], ['s', 0.003, TOP]].map(sring)),
        plate(TOP, -sb, sb, (y) => -sw(y), sw, T.OPEN, 1))),
      /* 테이프 칸: 문 자리 벽 + 바닥 (검은 속) */
      well: m(G.merge(walls(ox0, oy0, ox1, oy1, BAY, TOP - 0.00005), new Float32Array(quad([ox0, oy0, BAY], [ox1, oy0, BAY], [ox1, oy1, BAY], [ox0, oy1, BAY], [0, 0, 1])))),
      /* 앞 은색 띠: 따로 붙은 부품처럼 앞·위로 0.3~0.4mm 도드라짐 */
      bar: m(G.rbox(-T.A - 0.0003, FY, T.A + 0.0003, SY, B0 + 0.0004, BT, 0.0035, 0.0007)),
      slot: m(new Float32Array([...quad([T.KEYS[0][1] - 0.0075, FY - 0.0001, T.KZ - 0.0050], [T.KEYS[3][1] + 0.0075, FY - 0.0001, T.KZ - 0.0050], [T.KEYS[3][1] + 0.0075, FY - 0.0001, T.KZ + 0.0050], [T.KEYS[0][1] - 0.0075, FY - 0.0001, T.KZ + 0.0050], [0, -1, 0]),
        ...quad([T.VOLX[0] - 0.0062, FY - 0.0001, T.KZ - 0.0050], [T.VOLX[1] + 0.0062, FY - 0.0001, T.KZ - 0.0050], [T.VOLX[1] + 0.0062, FY - 0.0001, T.KZ + 0.0050], [T.VOLX[0] - 0.0062, FY - 0.0001, T.KZ + 0.0050], [0, -1, 0])])),   /* 건반 뒤 검은 홈 */
      /* 칸 속 기계: 릴 축 둘(흰 톱니) · 앞쪽 헤드(은색) · 핀치 롤러(검정) · 캡스턴(은색 핀) */
      spindle: m(G.merge(...[-0.0213, 0.0213].map((x) => [G.merge(L([[0, BAY + 0.0090], [0.0026, BAY + 0.0090], [0.0030, BAY + 0.0086], [0.0030, BAY + 0.0010], [0.0055, BAY + 0.0010], [0.0055, BAY], [0, BAY]], 24),
        ...[0, 1, 2, 3, 4, 5].map((k) => rotZ(G.box(-0.0005, 0.0022, BAY + 0.0020, 0.0005, 0.0038, BAY + 0.0088), k * Math.PI / 3))), [CX + x, CY + 0.0015, 0]]))),
      head: m(G.rbox(CX - 0.0050, CY - 0.0352, CX + 0.0050, CY - 0.0318, BAY, BAY + 0.0075, 0.0010, 0.0003)),
      pinch: m(G.merge(...[-0.0150, 0.0150].map((x) => [L([[0, BAY + 0.0072], [0.0026, BAY + 0.0072], [0.0026, BAY], [0, BAY]], 24), [CX + x, CY - 0.0338, 0]]))),
      capstan: m(G.merge(...[-0.0118, 0.0118].map((x) => [L([[0, BAY + 0.0080], [0.0007, BAY + 0.0080], [0.0007, BAY], [0, BAY]], 12), [CX + x, CY - 0.0330, 0]]))),
      /* 문: 윗면(창 자리 뚫림) · 아랫면 · 가장자리(윗모서리 살짝 둥글게) */
      door: m(G.merge(rrPlate(TOP, d0[0] + 0.0004, d0[1] + 0.0004, d0[2] - 0.0004, d0[3] - 0.0004, 0.0011, WIN, 1), rrPlate(zb, ...d0, 0.0015, WIN, -1))),
      doorEdge: m(loft([rrRing(...d0, 0.0015, zb), rrRing(...d0, 0.0015, TOP - 0.0005), rrRing(d0[0] + 0.0004, d0[1] + 0.0004, d0[2] - 0.0004, d0[3] - 0.0004, 0.0011, TOP)])),
      /* 창: 은색 가는 테 + 안쪽 벽 + 연기색 유리 */
      winRim: m(G.merge(rrPlate(TOP + 0.00015, w0 - 0.0012, wy0 - 0.0012, w1 + 0.0012, wy1 + 0.0012, 0.0010, WIN, 1), walls(w0, wy0, w1, wy1, zb, TOP + 0.00015))),
      winGlass: m(new Float32Array(quad([w0, wy0, TOP - 0.0010], [w1, wy0, TOP - 0.0010], [w1, wy1, TOP - 0.0010], [w0, wy1, TOP - 0.0010], [0, 0, 1]))),
      dPrint: m(new Float32Array(quad([d0[0], d0[1], TOP + 0.00008], [d0[2], d0[1], TOP + 0.00008], [d0[2], d0[3], TOP + 0.00008], [d0[0], d0[3], TOP + 0.00008], [0, 0, 1]))),
      bPrint: m(new Float32Array(quad([-T.A, FY, BT + 0.00008], [T.A, FY, BT + 0.00008], [T.A, SY, BT + 0.00008], [-T.A, SY, BT + 0.00008], [0, 0, 1]))),
      casFace: m(new Float32Array(quad([TAPE.CAS[0], 0, TAPE.CAS[1]], [TAPE.CAS[2], 0, TAPE.CAS[1]], [TAPE.CAS[2], 0, TAPE.CAS[3]], [TAPE.CAS[0], 0, TAPE.CAS[3]], [0, -1, 0]))),   // 카세트 앞면 그림 (TAPE 1 좌표)
      key: m(swapYZ(G.rbox(-T.KEY_W / 2, -T.KEY_H / 2, T.KEY_W / 2, T.KEY_H / 2, -T.KEY_D, 0.0008, 0.0010, 0.0004))),
      vkey: m(swapYZ(G.rbox(-T.VOL_W / 2, -T.KEY_H / 2, T.VOL_W / 2, T.KEY_H / 2, -T.KEY_D, 0.0008, 0.0010, 0.0004))),
      /* 오른쪽 끝면 헤드폰 */
      /* 왼쪽 끝면: 건전지 뚜껑 (가는 홈 테두리 + 미끄럼 방지 줄) */
      batLid: m((() => { const x = -T.A - 0.0001, y0 = FY + 0.0030, y1 = SY - 0.0030, z0 = B0 + 0.0045, z1 = TOP - 0.0035, l = 0.0004, n = [-1, 0, 0], Q = (a0, b0, a1, b1) => quad([x, a0, b0], [x, a1, b0], [x, a1, b1], [x, a0, b1], n);
        return new Float32Array([...Q(y0, z0, y1, z0 + l), ...Q(y0, z1 - l, y1, z1), ...Q(y0, z0, y0 + l, z1), ...Q(y1 - l, z0, y1, z1), ...[0, 1, 2, 3].map((i) => Q(y0 + 0.003, z0 + 0.010 + i * 0.0018, y1 - 0.003, z0 + 0.010 + i * 0.0018 + 0.0005)).flat()]); })()),
      jack: m(toX(L([[0.0022, 0.0006], [0.0040, 0.0006], [0.0040, 0], [0.0022, 0]], 32))), jackHole: m(toX(L([[0, 0.0003], [0.0022, 0.0003], [0.0022, 0], [0, 0]], 24))),
    };
    this.tex = { door: gl.createTexture(), bar: gl.createTexture() };
    const font = (x, mm, w, PPM) => { x.font = w + ' ' + Math.round(mm * 0.001 * PPM) + 'px "Helvetica Neue", Helvetica, Pretendard, sans-serif'; };
    { // 문 인쇄 (참고 사진): 창 왼쪽 'STEREO' · 창 앞 화살표 (상표·모델명 없음)
      const PPM = 7000, R = d0, c = document.createElement('canvas'); c.width = Math.round((R[2] - R[0]) * PPM); c.height = Math.round((R[3] - R[1]) * PPM); const x = c.getContext('2d'), P = (wx, wy) => [(wx - R[0]) * PPM, (R[3] - wy) * PPM];
      x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; try { x.letterSpacing = Math.round(0.0006 * PPM) + 'px'; } catch (e) {}
      font(x, 4.2, 700, PPM); { const [px, py] = P((d0[0] + w0) / 2 - 0.0005, (wy0 + wy1) / 2); x.fillText('STEREO', px, py); }
      { const [px, py] = P((w0 + w1) / 2, wy0 - 0.0085); drawIcon(x, 'arrow', px, py, 0.0026 * PPM); }
      this._doorCanvas = c; }
    { // 은색 띠 윗면 인쇄: 건반 기호 · VOL + −
      const PPM = 7000, c = document.createElement('canvas'); c.width = Math.round(2 * T.A * PPM); c.height = Math.round((SY - FY) * PPM); const x = c.getContext('2d'), P = (wx, wy) => [(wx + T.A) * PPM, (SY - wy) * PPM];
      x.fillStyle = '#fff'; const yI = FY + 0.0045, ICON = { 5: ['stopej', 1.9], 1: ['prev', 2.2], 2: ['play', 2.2], 3: ['next', 2.2] };
      T.KEYS.forEach(([i, kx]) => { const [k, mm] = ICON[i]; const [px, py] = P(kx, yI); drawIcon(x, k, px, py, mm * 0.001 * PPM); });
      [['plus', T.VOLX[0]], ['minus', T.VOLX[1]]].forEach(([k, vx]) => { const [px, py] = P(vx, yI); drawIcon(x, k, px, py, 0.0022 * PPM); });
      x.textAlign = 'center'; x.textBaseline = 'middle'; try { x.letterSpacing = '4px'; } catch (e) {} font(x, 1.6, 600, PPM); { const [px, py] = P((T.VOLX[0] + T.VOLX[1]) / 2, FY + 0.0100); x.fillText('VOLUME', px, py); }
      this._barCanvas = c; }
  }
  /* 누르는 자리들 (listen.js가 화면 좌표로 바꿔 씀) — i = listen 번호 (5 ■⏏ · 1 ◀◀ · 2 ▶ · 3 ▶▶) */
  keyPos(i) { const k = T.KEYS.find((q) => q[0] === i); if (!k) return null; return [k[1], FY - T.KEY_D, T.KZ]; }
  volPos(k) { return [T.VOLX[k], FY - T.KEY_D, T.KZ]; }
  knobPos() { return [(T.VOLX[0] + T.VOLX[1]) / 2, FY - T.KEY_D, T.KZ]; }
  /* 'door' = 문 윗면 (움직임 따라) · 'bay' = 문 자리 (테이프 칸) · 'win' = 카세트 앞면 */
  doorQuad(kind) { const [x0, y0, x1, y1] = T.OPEN, z = T.TOP, M = kind === 'door' ? (this._D || G.ident()) : kind === 'win' && this._Cm ? this._Cm : G.ident();
    const P = kind === 'win' ? [[TAPE.CAS[0], 0, TAPE.CAS[3]], [TAPE.CAS[2], 0, TAPE.CAS[3]], [TAPE.CAS[2], 0, TAPE.CAS[1]], [TAPE.CAS[0], 0, TAPE.CAS[1]]] : [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];
    return P.map(([x, y, zz]) => [M[0] * x + M[4] * y + M[8] * zz + M[12], M[1] * x + M[5] * y + M[9] * zz + M[13], M[2] * x + M[6] * y + M[10] * zz + M[14]]); }

  // st: door 0..1, lift 0..1, q, spinL/R, press (listen 번호, 10/11 = 볼륨 +/−), latch, finish, toon, mono, camera fields
  draw(st) {
    const base = this.base, gl = this.gl, c = base.canvas, m = this.m, I = G.ident(), cd = this.cd1, t1 = this.t1, { TOP, DT, CX, CY } = T;
    const dpr = window.__apLite ? 1 : Math.min(2, window.devicePixelRatio || 1), w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const pn = st.pan || [0, 0], cam = base.camera({ ...st, zoom: 0, al: 3, at: [pn[0], pn[1], -0.064] });
    const off = [0, 0, 0], toon = +(st.toon || 0), DARK = [0.012, 0.012, 0.013];
    const F3 = FIN3[st.finish] || FIN3.blue, SH = [F3.col, F3.rough, F3.metal, 6, off, [0.5, 1.4]], BAR = [F3.bar, 0.36, F3.barAdd ? 0.25 : 0.5, 6, off, [0.5, 1.6]]   /* 앞면이 어둡게 죽지 않게 금속감 낮춤 */;
    const door = Math.max(0, Math.min(1, st.door || 0)), lift = Math.max(0, Math.min(1, st.lift || 0)), tapeIn = lift < 0.999;
    const hx = T.OPEN[0] + 0.0004, D = this._D = G.chain(G.T(hx, 0, TOP), Ry(1.30 * door), G.T(-hx, 0, -TOP));   /* 문: 왼쪽 끝 경첩 — 오른쪽이 75° 들림 */
    const k = T.CAS_W / (TAPE.CAS[2] - TAPE.CAS[0]), cx1 = (TAPE.CAS[0] + TAPE.CAS[2]) / 2, cz1 = (TAPE.CAS[1] + TAPE.CAS[3]) / 2, yF1 = TAPE.Y0 + TAPE.INSET + 0.004, zF = TOP - DT - 0.0010;
    const seat = G.chain(G.T(CX, CY, zF), Rx(-Math.PI / 2)), up = G.T(0.03 * lift * lift, -0.02 * lift * lift, 0.045 * lift);   /* 꺼낼 때: 위로 들렸다가 오른쪽 앞으로 — 젖힌 문과 안 겹치게 */
    const Cm = this._Cm = G.chain(up, seat, SC(k, k, k), G.T(-cx1, 0, -cz1));                   // 앞면 그림
    const CmS = G.chain(up, seat, SC(k, 1, k), G.T(-cx1, -yF1, -cz1));                          // 몸통: 두께 1.2cm
    const lampM = G.chain(seat, SC(k, 1, k), G.T(-cx1, -yF1, -cz1));                            // 칸 바닥 주황 판 (기계에 붙음)
    { /* 건반 눌림: 빨리 들어갔다 천천히 나옴 · 재생 중엔 ▶가 눌린 채 */ const t = performance.now(), dt = Math.min(0.1, (t - (this._kt || t)) / 1000); this._kt = t; this._ka = this._ka || {};
      for (const i of [5, 1, 2, 3, 10, 11]) { const to = i === st.press ? 0.0013 : i === st.latch ? 0.0010 : 0, a = this._ka[i] || 0; this._ka[i] = a + (to - a) * (1 - Math.exp(-dt / (to > a ? 0.03 : 0.08))); } }
    const KM = (i, x) => G.T(x, FY + (this._ka[i] || 0), T.KZ);
    const items = [
      ...(window.__shotBare ? [] : [[m.floor, I, [0.020, 0.020, 0.022], 0.55, 0, 5, off]]), [m.feet, I, DARK, 0.7, 0, 0, off],
      [m.shell, I, ...SH], [m.well, I, [0.018, 0.018, 0.020], 0.6, 0, 0, off], [m.slot, I, [0.006, 0.006, 0.007], 0.8, 0, 0, off],
      [m.spindle, I, [0.86, 0.86, 0.84], 0.45, 0, 0, off, [0.3, 1.0]], [m.head, I, [0.70, 0.70, 0.72], 0.2, 1, 0, off], [m.pinch, I, [0.02, 0.02, 0.022], 0.7, 0, 0, off], [m.capstan, I, [0.72, 0.72, 0.74], 0.2, 1, 0, off],
      [t1.m.deckLamp, lampM, [0.80, 0.26, 0.035], 0.6, 0, 0, [0.26, 0.075, 0.010]],   /* 카세트 창 아래 주황 판: 테이프 남은 양이 보이게 (TAPE 1·2와 같음) */
      ...(tapeIn ? [[t1.m.shell, CmS, [0.03, 0.03, 0.032], 0.5, 0, 0, off], 'face'] : []),
      [m.door, D, ...SH], [m.doorEdge, D, ...SH], [m.winRim, D, F3.bar, 0.25, F3.barAdd ? 0.3 : 0.8, 0, off, [0.5, 1.4]],
      ...T.KEYS.map(([i, x]) => [m.key, KM(i, x), F3.key, 0.38, F3.barAdd ? 0.25 : 0.3, 6, off, [0.4, 1.6]]),
      ...T.VOLX.map((x, q) => [m.vkey, KM(10 + q, x), F3.key, 0.38, F3.barAdd ? 0.25 : 0.3, 6, off, [0.4, 1.6]]),
      [m.batLid, I, [0.006, 0.006, 0.007], 0.8, 0, 0, off],
      [m.jack, G.T(T.A, T.JACK[0], T.JACK[1]), [0.72, 0.72, 0.74], 0.3, 1, 0, off], [m.jackHole, G.T(T.A + 0.0001, T.JACK[0], T.JACK[1]), [0.004, 0.004, 0.004], 0.9, 0, 0, off],
    ];
    // 1. 그림자
    const SZ = base.shadowSize || 2048; gl.bindFramebuffer(gl.FRAMEBUFFER, base.fbo); gl.viewport(0, 0, SZ, SZ); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(base.dep.p); gl.uniformMatrix4fv(base.dep.u.uVP, false, base.lvp);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
    for (const it of items) { if (typeof it === 'string' || it[0] === m.floor) continue; gl.uniformMatrix4fv(base.dep.u.uM, false, it[1]); gl.bindVertexArray(it[0].vao); gl.drawArrays(gl.TRIANGLES, 0, it[0].count); }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    // 2. 본 그림
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.clearColor(0.004, 0.004, 0.005, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow);
    const common = (u) => { gl.uniformMatrix4fv(u.uVP, false, cam.vp); gl.uniformMatrix4fv(u.uLVP, false, base.lvp); gl.uniform3fv(u.uEye, cam.eye); gl.uniform1i(u.uShadow, 3); gl.uniform4f(u.uLamp, 0, 0, 0, 0); gl.uniform1f(u.uToon, toon); };
    let u = base.std.u; const stdOn = () => { gl.useProgram(base.std.p); common(u); gl.uniform2f(u.uPivot, 9, 9); gl.uniform1f(u.uBot, T.BOTTOM); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, base.tex.jk); gl.uniform1i(u.uJk, 7); gl.uniform4f(u.uFoot, 0, 0, T.A, T.B); gl.uniform1f(u.uWoodOn, 0); gl.activeTexture(gl.TEXTURE3); };
    stdOn();
    if (st.mono) monoItems(items, st.mono, m.floor, [m.shell, m.door, m.doorEdge], []);
    for (const it of items) {
      if (it === 'face') { // 카세트 앞면 그림 (TAPE 1 그림을 같이 씀)
        if (toon === 2) t1.drawFaceLine(st.q || 0, st.spinL || 0, st.spinR || 0); else { if (t1.faceKey && t1.faceKey[0] === 'L') t1.faceKey = ''; t1.drawFace(st.q || 0, st.spinL || 0, st.spinR || 0); }
        const pu = t1.prog.u; gl.useProgram(t1.prog.p); common(pu); gl.uniformMatrix4fv(pu.uM, false, Cm); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(pu.uTex, 0); gl.bindTexture(gl.TEXTURE_2D, t1.tex.art); gl.uniform1i(pu.uKind, 1); gl.uniform4fv(pu.uMonoA, st.mono && !st.mono.keepFace ? [...st.mono.labA, 1] : [0, 0, 0, 0]); gl.uniform3fv(pu.uMonoB, st.mono ? st.mono.labB : [1, 1, 1]);
        gl.uniform4f(pu.uRect, TAPE.CAS[0], TAPE.CAS[1], TAPE.CAS[2], TAPE.CAS[3]); gl.uniform1f(pu.uGlow, TAPE.WIN[3]); gl.bindVertexArray(m.casFace.vao); gl.drawArrays(gl.TRIANGLES, 0, m.casFace.count);
        gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow); stdOn(); continue; }
      const [mesh, M, col, ro, me, mode, emis, e2] = it;
      gl.uniformMatrix4fv(u.uM, false, M); gl.uniform3fv(u.uCol, col); gl.uniform3fv(u.uEmis, emis); gl.uniform1f(u.uRough, ro); gl.uniform1f(u.uMetal, me); gl.uniform1i(u.uMode, mode);
      gl.uniform1f(u.uCoat, e2 ? e2[0] : 0); gl.uniform1f(u.uAmb, e2 ? e2[1] : 0); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
    }
    // 3. 글자 (CD 1 셰이더, 윗면 인쇄): 문 'STEREO'·화살표 · 은색 띠 기호
    const pu = cd.prog.u; gl.useProgram(cd.prog.p); common(pu); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(pu.uTex, 0);
    if (this._doorCanvas) { cd._upload(this.tex.door, this._doorCanvas); cd._upload(this.tex.bar, this._barCanvas); this._doorCanvas = this._barCanvas = null; gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow); gl.activeTexture(gl.TEXTURE0); }
    gl.enable(gl.BLEND); gl.depthMask(false); gl.uniform1i(pu.uKind, 3);
    const d0 = [T.OPEN[0] + 0.0004, T.OPEN[1] + 0.0004, T.OPEN[2] - 0.0004, T.OPEN[3] - 0.0004];
    gl.uniformMatrix4fv(pu.uM, false, D); gl.bindTexture(gl.TEXTURE_2D, this.tex.door); gl.uniform4f(pu.uRect, ...d0); gl.uniform4f(pu.uInk, 1, 1, 1, F3.add ? 0.75 : 0.8);
    if (F3.add) gl.blendFunc(gl.ONE, gl.ONE); else gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_COLOR); gl.bindVertexArray(m.dPrint.vao); gl.drawArrays(gl.TRIANGLES, 0, m.dPrint.count);   /* 짙은 문엔 밝은 글자 */
    gl.uniformMatrix4fv(pu.uM, false, I); gl.bindTexture(gl.TEXTURE_2D, this.tex.bar); gl.uniform4f(pu.uRect, -T.A, FY, T.A, T.SY); gl.uniform4f(pu.uInk, 1, 1, 1, F3.add ? 0.75 : 0.85);
    if (F3.add) gl.blendFunc(gl.ONE, gl.ONE); else gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_COLOR); gl.bindVertexArray(m.bPrint.vao); gl.drawArrays(gl.TRIANGLES, 0, m.bPrint.count);   /* 은색 띠엔 짙은 기호 */
    gl.depthMask(true); gl.disable(gl.BLEND);
    // 4. 문 창: 연기색 투명 — 카세트 릴이 비침
    if (toon !== 2) { u = base.std.u; gl.useProgram(base.std.p); common(u); gl.uniformMatrix4fv(u.uM, false, D); gl.uniform3fv(u.uCol, [0.05, 0.05, 0.06]); gl.uniform3fv(u.uEmis, off); gl.uniform1f(u.uRough, 0.04); gl.uniform1f(u.uMetal, 0); gl.uniform1i(u.uMode, 0); gl.uniform1f(u.uCoat, 1.0); gl.uniform1f(u.uAmb, 0.2);
      gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, 0.25); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); gl.depthMask(false); gl.bindVertexArray(m.winGlass.vao); gl.drawArrays(gl.TRIANGLES, 0, m.winGlass.count); gl.depthMask(true); gl.disable(gl.BLEND); }
    if (toon) { const OL = [...items.filter((it) => typeof it !== 'string' && it[0] !== m.floor).map((it) => [it[0], it[1], 0, null, 0, false, null, it[0] === m.key || it[0] === m.vkey, it[0] === m.shell]), ...(tapeIn ? [[m.casFace, Cm]] : [])]; base.outline(OL, cam.vp, toon); }
    this.cam = cam; return cam;
  }
}
