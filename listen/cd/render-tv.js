// Atlas — 70~80년대 컬러 TV (형 2026-11-30 참고 사진: 칠한 플라스틱 몸통, 왼쪽 볼록 브라운관, 오른쪽 채널·볼륨 다이얼, 아래 스피커 홈, 토끼 귀 안테나, 크롬 다리).
// 화면 속 영상은 유튜브 공식 플레이어를 화면 자리에 겹쳐 놓음 (tv/overlay.js). 여기선 몸통과 꺼진/켜지는 브라운관만 그림.
// 상표 없음. vinyl의 도구·조명 사용 (MIT, Guillermo Rauch). 세계 좌표: m, +z 위, +y 뒤.
import { monoItems } from './mono.js?v=4';
import * as G from '../vinyl/gl-util.js?v=wn4';
import { VintageRoom } from './vintageroom.js?v=73';
import { RetroRoom } from './retroroom.js?v=55';
import { TvPhoto } from './tvphoto.js?v=25';
import { PRE, STD_VS } from '../vinyl/shaders.js?v=wn7';

export const TV = {
  X0: -0.225, X1: 0.20,   /* 형 2026-11-30: 왼쪽만 2.5cm 늘림 — 화면 왼쪽 검은 면에 여백 */ Y0: -0.14, Y1: -0.02, BOTTOM: 0.020, TOP: 0.320, FLOOR: -0.080,
  RAD: 0.030, WALL: 0.012, RADI: 0.020, INSET: 0.008,
  SCR: [-0.1905, 0.0578, 0.0845, 0.2822], SCR_R: 0.0286, /* 10% 크게 (형 2026-11-30) */ BULGE: 0.014,        // 브라운관: x0,z0,x1,z1 · 모서리 · 볼록한 깊이
  LIP: 0.004, LIP_R: 0.028, RECESS: 0.010, BOW: 0.005,   /* 브라운관 = 공을 얇게 자른 둥근 면: 네 모서리가 가장 뒤(RECESS), 가장자리 가운데는 반쯤 앞, 가운데가 가장 앞 · 테두리 선도 BOW만큼 바깥으로 휨 */                                // 앞판 구멍은 화면보다 LIP만큼 크고, 경사면이 RECESS만큼 안으로 들어가 유리에 닿음 (형 2026-11-30 참고 사진)
  CH: [0.137, 0.2482], CH_R: 0.034, VOL: [0.137, 0.1722], /* 위 끝 = 브라운관 위 끝, 아래 끝 = 브라운관 아래 끝 (형 2026-11-30) */ /* 조작부는 위로, 아래는 스피커 (형 2026-11-30) */ VOL_R: 0.034,   /* 위아래 같은 크기 (형 2026-11-30) */      // 채널 다이얼 · 볼륨 다이얼 (판 반지름)
  BTN: [[0.155, 0.1245], [0.119, 0.1245]], /* 전원은 바깥쪽, 기능(다음 영상)은 안쪽 (형 2026-11-30) */ BTN_R: 0.0062,                    // 전원 · 다음 영상
  SPK: [0.096, 0.032, 0.178, 0.078],                                       // 스피커 홈
  HOOD: [-0.165, 0.165, -0.02, 0.12, 0.045, 0.295],                       // 뒤 덮개 x0,x1,y0,y1,z0,z1
  BTN_X: [], BTN_Y: 9, BTN_Z: 9, KNOB: [9, 9], KNOB_Z: 0, R: 0, D: [9, 9], DISC_Z: 0,
};
export const TV_FIN = {   /* 형 2026-11-30: 나무 · 검정 · 스틸 · 빨강 */
  wood: { col: [0.09, 0.05, 0.03], wood: 'walnut', rough: 0.45, metal: 0, mode: 7, e2: [0.2, 0.9] },
  black: { col: [0.022, 0.022, 0.024], rough: 0.35, metal: 0, mode: 0, e2: [0.5, 0.6] },
  steel: { col: [0.60, 0.61, 0.63], rough: 0.30, metal: 0.7, mode: 6, e2: [0.6, 1.4], emis: 0.04 },   /* CD 은색과 같은 헤어라인 스틸 */
  red: { col: [0.50, 0.07, 0.05], rough: 0.45, metal: 0, mode: 0, e2: [0.35, 0.9] },
};
function sleeve(x0, x1, z0, z1, y0, y1, r, t, ri, n = 12) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2, ix = hx - t, iz = hz - t, v = [];
  const ring = (ex, ez, rr) => { const o = []; for (const [ux, uz, a0] of [[ex, -ez, -0.5], [ex, ez, 0], [-ex, ez, 0.5], [-ex, -ez, 1]]) for (let i = 0; i <= n; i++) { const a = (a0 + 0.5 * i / n) * Math.PI, c = Math.cos(a), s = Math.sin(a); o.push([ux + rr * c, uz + rr * s, c, s]); } return o; };
  const P = ring(hx - r, hz - r, r), Q = ring(ix - ri, iz - ri, ri);
  const V = (x, y, z, nx, ny, nz) => v.push(cx + x, y, cz + z, nx, ny, nz);
  const quad = (a, b, c, d) => { for (const q of [a, b, c, a, c, d]) V(...q); };
  for (let i = 0; i < P.length; i++) {
    const j = (i + 1) % P.length, p = P[i], q = P[j], ip = Q[i], iq = Q[j];
    quad([p[0], y0, p[1], p[2], 0, p[3]], [q[0], y0, q[1], q[2], 0, q[3]], [q[0], y1, q[1], q[2], 0, q[3]], [p[0], y1, p[1], p[2], 0, p[3]]);
    quad([ip[0], y0, ip[1], -ip[2], 0, -ip[3]], [ip[0], y1, ip[1], -ip[2], 0, -ip[3]], [iq[0], y1, iq[1], -iq[2], 0, -iq[3]], [iq[0], y0, iq[1], -iq[2], 0, -iq[3]]);
    quad([p[0], y0, p[1], 0, -1, 0], [q[0], y0, q[1], 0, -1, 0], [iq[0], y0, iq[1], 0, -1, 0], [ip[0], y0, ip[1], 0, -1, 0]);
    quad([p[0], y1, p[1], 0, 1, 0], [ip[0], y1, ip[1], 0, 1, 0], [iq[0], y1, iq[1], 0, 1, 0], [q[0], y1, q[1], 0, 1, 0]);
  }
  return new Float32Array(v);
}
const Rx = (a) => { const m = G.ident(), c = Math.cos(a), s = Math.sin(a); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; };
const Ry = (a) => { const m = G.ident(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; };
const FACE = Rx(Math.PI / 2);
function frontQuad(x0, z0, x1, z1, y) { const n = [0, -1, 0], A = [x0, y, z0], B = [x1, y, z0], C = [x1, y, z1], D = [x0, y, z1]; return new Float32Array([...A, ...n, ...B, ...n, ...C, ...n, ...A, ...n, ...C, ...n, ...D, ...n]); }
// 둥근 네모 고리 (x,z), r=0이면 각진 네모 — 두 고리를 이어 경사면·평면을 만듦
function rring(r4, rad, y, n = 10, m = 0) { const [x0, z0, x1, z1] = r4, o = [], C = [[x1 - rad, z1 - rad, 0], [x0 + rad, z1 - rad, 0.5], [x0 + rad, z0 + rad, 1], [x1 - rad, z0 + rad, 1.5]];
  C.forEach(([cx, cz, a0], k) => { for (let i = 0; i <= n; i++) { const a = (a0 + 0.5 * i / n) * Math.PI; o.push([cx + rad * Math.cos(a), y, cz + rad * Math.sin(a)]); }
    if (m > 1) { const a = o[o.length - 1], [nx, nz, na] = C[(k + 1) % 4], b = [nx + rad * Math.cos(na * Math.PI), y, nz + rad * Math.sin(na * Math.PI)]; for (let i = 1; i < m; i++) { const t = i / m; o.push([a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t]); } } }); return o; }
// 화면 둘레를 둥근 브라운관에 맞춰 휨: 가장자리 가운데가 BOW만큼 바깥으로, 높이는 h(u,w) (u,w = 화면 기준 -1..1)
function bowRing(pts, scr, bow, hf) { const cx = (scr[0] + scr[2]) / 2, cz = (scr[1] + scr[3]) / 2, hx = (scr[2] - scr[0]) / 2, hz = (scr[3] - scr[1]) / 2;
  return pts.map(([x, , z]) => { const u = Math.max(-1, Math.min(1, (x - cx) / hx)), w = Math.max(-1, Math.min(1, (z - cz) / hz)); return [x + Math.sign(x - cx) * bow * (1 - w * w) * Math.min(1, Math.abs(x - cx) / hx), hf(u, w), z + Math.sign(z - cz) * bow * (1 - u * u) * Math.min(1, Math.abs(z - cz) / hz)]; }); }
const crtK = (u, w) => 1 - (u * u + w * w) / 2;   // 둥근 면 높이: 가운데 1 · 가장자리 가운데 0.5 · 모서리 0
function loft(A, B, back = false) { const v = []; for (let i = 0; i < A.length; i++) { const j = (i + 1) % A.length, P = [A[i], A[j], B[j], B[i]];
    const u = [P[2][0] - P[0][0], P[2][1] - P[0][1], P[2][2] - P[0][2]], w = [P[3][0] - P[1][0], P[3][1] - P[1][1], P[3][2] - P[1][2]]; /* 형 12/14 '브라운관 네 모서리가 왜 저래': 모서리는 한 점에 모인 면이라 옛 계산은 방향(법선)이 0 → 엉뚱한 색. 대각선으로 계산 */ let nx = u[1] * w[2] - u[2] * w[1], ny = u[2] * w[0] - u[0] * w[2], nz = u[0] * w[1] - u[1] * w[0]; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; if (back ? ny < 0 : ny > 0) { nx = -nx; ny = -ny; nz = -nz; } /* 앞(-y) 또는 뒤(+y)를 보게 */
    for (const q of [P[0], P[1], P[2], P[0], P[2], P[3]]) v.push(...q, nx, ny, nz); } return new Float32Array(v); }
// 줄(전원선): 점들을 부드럽게 이은 관
function tube(pts, r, sides = 10, seg = 8) { const C = []; for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < seg; k++) { const t = k / seg, t2 = t * t, t3 = t2 * t; C.push([0, 1, 2].map((d) => 0.5 * (2 * p1[d] + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3))); } } C.push(pts[pts.length - 1]);
  const nrm = (a) => { const l = Math.hypot(...a) || 1; return a.map((q) => q / l); }, cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const rings = C.map((p, i) => { const tg = nrm([0, 1, 2].map((d) => C[Math.min(C.length - 1, i + 1)][d] - C[Math.max(0, i - 1)][d])), ref = Math.abs(tg[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], u = nrm(cr(tg, ref)), w = cr(tg, u);
    return Array.from({ length: sides + 1 }, (_, j) => { const a = 2 * Math.PI * j / sides, n = [0, 1, 2].map((d) => u[d] * Math.cos(a) + w[d] * Math.sin(a)); return [p[0] + n[0] * r, p[1] + n[1] * r, p[2] + n[2] * r, ...n]; }); });
  const v = []; for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < sides; j++) { const a = rings[i][j], b = rings[i][j + 1], c = rings[i + 1][j + 1], d = rings[i + 1][j]; v.push(...a, ...b, ...c, ...a, ...c, ...d); }
  return new Float32Array(v); }
// 뒤판: 네모 R0를 구멍(holes)만 빼고 채움 + 구멍마다 안으로 D만큼 들어간 벽·바닥 (음각)
function plateWithHoles(R0, holes, y, D, RR = 0.006, dir = 1, n = 8) { /* dir 1 = 뒤판(+y를 봄), -1 = 앞판(-y를 봄) */ const xs = [...new Set([R0[0], R0[2], ...holes.flatMap((h) => [h[0], h[2]])])].sort((a, b) => a - b), zs = [...new Set([R0[1], R0[3], ...holes.flatMap((h) => [h[1], h[3]])])].sort((a, b) => a - b);
  const v = [], quad = (P, n) => { for (const q of [P[0], P[1], P[2], P[0], P[2], P[3]]) v.push(...q, ...n); }, floor = [];
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) { const cx = (xs[i] + xs[i + 1]) / 2, cz = (zs[j] + zs[j + 1]) / 2; if (holes.some((h) => cx > h[0] && cx < h[2] && cz > h[1] && cz < h[3])) continue;
    quad([[xs[i], y, zs[j]], [xs[i + 1], y, zs[j]], [xs[i + 1], y, zs[j + 1]], [xs[i], y, zs[j + 1]]], [0, dir, 0]); }
  const wall = []; // 홈 귀퉁이 둥글게 (형 2026-11-30) — RR = 반지름 (반폭이면 동그란 홈)
  for (const h of holes) { const [x0, z0, x1, z1] = h, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, a = y, b = y - D * dir, top = rring(h, RR, a, n), bot = rring(h, RR, b, n);
    { const A = rring(h, 0, a, n); for (let k = 0; k < A.length; k++) { const k2 = (k + 1) % A.length; for (const P of [A[k], top[k2], top[k], A[k], A[k2], top[k2]]) v.push(P[0], P[1], P[2], 0, dir, 0); } }   // 네모 구멍 귀퉁이를 메워 둥글게 (법선 직접: 겹친 점이라 계산하면 0이 돼 까맣게 나왔음)
    for (let k = 0; k < top.length; k++) { const p0 = top[k], p1 = top[(k + 1) % top.length], q0 = bot[k], q1 = bot[(k + 1) % top.length], mx = (p0[0] + p1[0]) / 2 - cx, mz = (p0[2] + p1[2]) / 2 - cz, l = Math.hypot(mx, mz) || 1;
      for (const P of [p0, p1, q1, p0, q1, q0]) wall.push(P[0], P[1], P[2], -mx / l, 0, -mz / l); }      // 둥근 안쪽 벽 (안을 보게)
    for (const q of loft(bot, rring([cx - 1e-4, cz - 1e-4, cx + 1e-4, cz + 1e-4], 0, b, n), dir > 0)) floor.push(q); }   // 바닥
  return { plate: new Float32Array(v), wall: new Float32Array(wall), floor: new Float32Array(floor) }; }
// 둥근 날개 (형 2026-11-30: 각져서 플라스틱처럼 보임) — 윤곽 귀퉁이를 깎아 둥글게, 두께 쪽 모서리도 반지름 b로 굴림
function roundWing(pr, t, b) { let P = pr.map((p) => p.slice()); for (let it = 0; it < 4; it++) { const Q = []; for (let i = 0; i < P.length; i++) { const a = P[i], c = P[(i + 1) % P.length], r = 0.14; Q.push([a[0] + (c[0] - a[0]) * r, a[1] + (c[1] - a[1]) * r], [c[0] - (c[0] - a[0]) * r, c[1] - (c[1] - a[1]) * r]); } P = Q; }
  const n = P.length, cy = P.reduce((s, p) => s + p[0], 0) / n, cz = P.reduce((s, p) => s + p[1], 0) / n;
  const NO = P.map((p, i) => { const a = P[(i - 1 + n) % n], c = P[(i + 1) % n]; let ny = c[1] - a[1], nz = -(c[0] - a[0]); const l = Math.hypot(ny, nz) || 1; ny /= l; nz /= l; if ((p[0] - cy) * ny + (p[1] - cz) * nz < 0) { ny = -ny; nz = -nz; } return [ny, nz]; });
  const IN = P.map((p, i) => [p[0] - NO[i][0] * b, p[1] - NO[i][1] * b]), K = 6, rings = [];
  for (const sg of [-1, 1]) for (let k = 0; k <= K; k++) { const th = (sg < 0 ? -Math.PI / 2 + (Math.PI / 2) * k / K : (Math.PI / 2) * k / K), x0 = sg * (t - b); rings.push(IN.map((q, i) => [x0 + b * Math.sin(th), q[0] + NO[i][0] * b * Math.cos(th), q[1] + NO[i][1] * b * Math.cos(th), Math.sin(th), NO[i][0] * Math.cos(th), NO[i][1] * Math.cos(th)])); }
  const v = []; for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; for (const q of [rings[r][i], rings[r][j], rings[r + 1][j], rings[r][i], rings[r + 1][j], rings[r + 1][i]]) v.push(...q); }
  for (const sg of [-1, 1]) for (let i = 0; i < n; i++) { const a = IN[i], c = IN[(i + 1) % n]; v.push(sg * t, cy, cz, sg, 0, 0, sg * t, a[0], a[1], sg, 0, 0, sg * t, c[0], c[1], sg, 0, 0); }   // 앞뒤 평평한 면
  return new Float32Array(v); }
// 볼록한 다각형(y,z)을 x로 두께 t만큼 밀어낸 판 — TV 채널 노브의 넓은 날개
function wing(pr, t) { const v = [], n = pr.length, cy = pr.reduce((a, p) => a + p[0], 0) / n, cz = pr.reduce((a, p) => a + p[1], 0) / n;
  for (const sx of [-1, 1]) for (let i = 0; i < n; i++) { const a = pr[i], b = pr[(i + 1) % n]; v.push(sx * t, cy, cz, sx, 0, 0, sx * t, a[0], a[1], sx, 0, 0, sx * t, b[0], b[1], sx, 0, 0); }
  for (let i = 0; i < n; i++) { const a = pr[i], b = pr[(i + 1) % n], dy = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dy, dz) || 1; let ny = dz / l, nz = -dy / l; if ((a[0] - cy) * ny + (a[1] - cz) * nz < 0) { ny = -ny; nz = -nz; }
    for (const [x, q] of [[-t, a], [t, a], [t, b], [-t, a], [t, b], [-t, b]]) v.push(x, q[0], q[1], 0, ny, nz); }
  return new Float32Array(v); }
// 고리들을 이어 매끈한 곡면 (점마다 둘레·진행 방향으로 기울기를 구해 부드러운 법선) — 뒷부분 (형 2026-11-30: 쳐낸 느낌 X)
function smoothSurf(rings, ref) { const R = rings.length, N = rings[0].length, nrm = [];
  for (let i = 0; i < R; i++) { nrm.push([]); for (let j = 0; j < N; j++) { const p = rings[i][j], a = rings[i][(j + 1) % N], b = rings[i][(j - 1 + N) % N], c = rings[Math.min(R - 1, i + 1)][j], d = rings[Math.max(0, i - 1)][j];
    const t1 = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], t2 = [c[0] - d[0], c[1] - d[1], c[2] - d[2]]; let n = [t1[1] * t2[2] - t1[2] * t2[1], t1[2] * t2[0] - t1[0] * t2[2], t1[0] * t2[1] - t1[1] * t2[0]];
    const l = Math.hypot(...n) || 1, o = [p[0] - ref[0], p[1] - ref[1], p[2] - ref[2]], sg = n[0] * o[0] + n[1] * o[1] + n[2] * o[2] < 0 ? -1 : 1; nrm[i].push(n.map((q) => q * sg / l)); } }
  const v = []; for (let i = 0; i < R - 1; i++) for (let j = 0; j < N; j++) { const k = (j + 1) % N; for (const [a, b] of [[i, j], [i, k], [i + 1, k], [i, j], [i + 1, k], [i + 1, j]]) v.push(...rings[a][b], ...nrm[a][b]); }
  return new Float32Array(v); }
// 스피커 구멍: 작은 동그란 구멍을 바둑판으로 (뒤판, 형 2026-11-30 참고 사진) — 둥근 모서리 밖은 뺌
function holeGrid(x0, z0, x1, z1, pitch, r, y, rad, seg = 10, ny = 1) { const v = [], nx = Math.floor((x1 - x0) / pitch), nz = Math.floor((z1 - z0) / pitch), ox = x0 + ((x1 - x0) - nx * pitch) / 2, oz = z0 + ((z1 - z0) - nz * pitch) / 2;
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const cx = ox + i * pitch, cz = oz + j * pitch, dx = Math.max(0, Math.max(x0 + rad - cx, cx - (x1 - rad))), dz = Math.max(0, Math.max(z0 + rad - cz, cz - (z1 - rad))); if (Math.hypot(dx, dz) > rad + 1e-6) continue; /* 경계에 걸린 구멍: 소수점 오차로 들쭉날쭉 빠지던 것 */
    for (let k = 0; k < seg; k++) { const a = 2 * Math.PI * k / seg, b = 2 * Math.PI * (k + 1) / seg; v.push(cx, y, cz, 0, ny, 0, cx + r * Math.cos(a), y, cz + r * Math.sin(a), 0, ny, 0, cx + r * Math.cos(b), y, cz + r * Math.sin(b), 0, ny, 0); } }
  return new Float32Array(v); }
// 볼록한 브라운관 유리: 가운데가 BULGE만큼 앞으로
function bulgeGlass(r, y, b, bow, nx = 40, nz = 32) { const [X0, Z0, X1, Z1] = r, cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2, hx = (X1 - X0) / 2, hz = (Z1 - Z0) / 2, x0 = X0 - bow, x1 = X1 + bow, z0 = Z0 - bow, z1 = Z1 + bow, v = [], P = (i, j) => { const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz, u = (x - cx) / hx, w = (z - cz) / hz, u0 = u / (1 + bow / hx * (1 - Math.min(1, w * w))), w0 = w / (1 + bow / hz * (1 - Math.min(1, u * u))); return [x, y - b * crtK(u0, w0), z]; }; /* 공을 자른 둥근 면 (가장자리도 볼록) */
  const N = (i, j) => { const e = 1e-3, a = P(i - e, j), c = P(i + e, j), d = P(i, j - e), f = P(i, j + e), tx = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], tz = [f[0] - d[0], f[1] - d[1], f[2] - d[2]]; const n = [tz[1] * tx[2] - tz[2] * tx[1], tz[2] * tx[0] - tz[0] * tx[2], tz[0] * tx[1] - tz[1] * tx[0]], l = Math.hypot(...n) * (n[1] > 0 ? -1 : 1); return n.map((q) => q / l); }; /* 앞(-y)을 보게 통째로 뒤집음 — y만 뒤집으면 옆 기울기가 반대가 돼 평평해 보였음 */
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) for (const [a, c] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]]) v.push(...P(a, c), ...N(a, c));
  return new Float32Array(v); }

export const TV_FS = PRE + `
in vec3 vP, vN, vO; out vec4 o;
uniform mat4 uM; uniform sampler2D uTex; uniform int uKind; uniform vec4 uRect; uniform float uGlow, uTime, uSnow, uBoot, uTest, uIcon; uniform vec3 uBody; uniform vec2 uBow;
float rr(vec2 p, vec2 h, float r) { vec2 d = abs(p) - h + r; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r; }
void mainK() {
  vec3 N = normalize(vN), c;
  if (uKind == 12) {                                  // 브라운관: 꺼지면 검은 회녹색 유리, 켜질 때 가로줄이 위아래로 펴짐, 채널 바꿀 때 눈발
    vec2 h = (uRect.zw - uRect.xy) * 0.5, ctr = (uRect.xy + uRect.zw) * 0.5, p = vec2(vO.x, vO.z) - ctr, s0 = p / h; vec2 q = vec2(p.x / (1.0 + uBow.x * (1.0 - min(s0.y * s0.y, 1.0))), p.y / (1.0 + uBow.y * (1.0 - min(s0.x * s0.x, 1.0)))); if (rr(q, h, uBow.x > 0.0 ? 0.0286 : 0.002) > 0.0030) discard; /* 형 12/14 '빨간 라인': 유리 끝과 경사면 사이 틈으로 몸통 빨강이 보임 → 유리를 3mm까지 남겨 밑으로 더 숨김 */ /* 형 12/14 '각진 거': 오려낸 끝이 경사면 끝과 딱 맞아 사이로 계단·흰 점선 → 유리를 1.2mm 더 남겨 경사면 밑으로 숨김 */ p = q;   // 테두리 선이 바깥으로 휜 화면
    vec2 uv = p / h; vec3 glass = vec3(0.030, 0.036, 0.034); /* 형 12/14 '화면 더 까맣게' */ /* 꺼진 브라운관: 회녹색 */
    float boot = 0.0; if (uBoot > 0.0) { float open = clamp((uBoot - 0.25) / 0.75, 0.0, 1.0), wide = clamp(uBoot / 0.25, 0.0, 1.0); boot = (1.0 - smoothstep(0.0, 0.02 + open, abs(uv.y))) * (1.0 - smoothstep(wide * 0.98, wide, abs(uv.x))) * (1.6 - open * 0.6); }
    float sn = 0.0; if (uSnow > 0.0) { vec2 q = floor(gl_FragCoord.xy / 2.0); sn = hash(q + floor(uTime * 60.0) * 13.1) * uSnow; sn *= 0.75 + 0.25 * sin(uv.y * 240.0 + uTime * 40.0); }
    float vig = 1.0 - 0.45 * dot(uv * uv, vec2(0.6, 0.8));
    vec3 bars = vec3(0.0); if (uTest > 0.0) { vec2 t = uv * 0.5 + 0.5; float k = floor(clamp(t.x, 0.0, 0.9999) * 7.0);   // 화면조정: 일반 색 막대 (형 2026-11-30) — 위 7색 · 가운데 띠 · 아래 띠
      vec3 top[7] = vec3[7](vec3(0.75), vec3(0.75, 0.75, 0.0), vec3(0.0, 0.75, 0.75), vec3(0.0, 0.75, 0.0), vec3(0.75, 0.0, 0.75), vec3(0.75, 0.0, 0.0), vec3(0.0, 0.0, 0.75));
      vec3 mid[7] = vec3[7](vec3(0.0, 0.0, 0.75), vec3(0.075), vec3(0.75, 0.0, 0.75), vec3(0.075), vec3(0.0, 0.75, 0.75), vec3(0.075), vec3(0.75));
      if (t.y > 0.33) bars = top[int(k)]; else if (t.y > 0.25) bars = mid[int(k)]; else { float q = t.x * 6.0; bars = q < 1.0 ? vec3(0.0, 0.13, 0.30) : q < 2.0 ? vec3(1.0) : q < 3.0 ? vec3(0.20, 0.0, 0.42) : vec3(0.075); }
      bars *= uTest * (0.92 + 0.08 * sin(gl_FragCoord.y * 3.14159)); }
    bars = mix(bars, vec3(dot(bars, vec3(0.333))), 0.35) * 0.55;   // 화면조정 색 덜 세게 (형 2026-12-06: 너무 쎄)
    float icon = 0.0; if (uIcon > 0.0) { vec2 a = p / h.y; float d = length(a); icon = 1.0 - smoothstep(0.012, 0.022, abs(d - 0.32)); float x = a.x, tri = smoothstep(0.0, 0.012, x + 0.09) * smoothstep(0.0, 0.012, 0.14 * (0.16 - x) / 0.25 - abs(a.y)); icon = max(icon, tri) * uIcon; }   // TV 2: 화면이 곧 재생 단추 (형 2026-12-06)
    float flt = uBow.x > 0.0 ? 0.0 : 1.0; if (flt > 0.5) glass = vec3(0.004, 0.004, 0.005); gCoat = mix(0.5, 0.18, flt); vec2 hp = (uv - vec2(-0.32, 0.40)) * vec2(1.2, 1.7); float rim = smoothstep(0.55, 1.05, max(abs(uv.x), abs(uv.y))) * (1.0 - flt);   /* 형 12/15 'TV 2 화면은 브라운관 말고 검은 평면': 휜 테 없는 화면(TV 2) = 까만 유리, 번진 빛·가장자리 어둡게 없음 */ c = shade(vP, N, glass, 0.08, 0.0, 1.0) * (1.0 - 0.45 * rim) + vec3(0.80, 0.86, 0.90) * 0.045 * exp(-dot(hp, hp) * 2.2) * (1.0 - uDark * 0.7) * (1.0 - uGlow) * (1.0 - flt) /* 형 12/14 '플레이할 땐 해제, 가운데 허얘져': 켜지면 번진 빛 끔 */   /* 형 12/14 '볼록한 느낌의 은은한 빛 퍼짐': 왼쪽 위로 부드럽게 번진 빛 + 가장자리로 갈수록 어둡게 */ + vec3(0.85, 0.92, 1.0) * (sn * 0.55 + boot) * vig + bars * 1.15 * vig + vec3(icon * 0.3);
    /* 가짜 반사·덧칠 뺌 (형 2026-11-30): 유리 모양이 진짜로 둥글고, 빛은 장면 조명만 */
    o = vec4(tone(c), 1.0); return;
  }
  if (uKind == 6) { vec2 uv = vec2((vO.x - uRect.x) / (uRect.z - uRect.x), (vO.y - uRect.y) / (uRect.w - uRect.y)); float a = texture(uTex, uv).a; if (a < 0.02) discard; o = vec4(uBody, a * uGlow); return; }   // 다이얼 판 숫자 (다이얼 좌표 x,y)
  o = vec4(1.0, 0.0, 1.0, 1.0);
}
void main() { preL(vP, normalize(vN)); mainK(); /* 선만 (형 2026-12-01): 인쇄 글자는 흰색, 화면·그림·불빛은 바탕색 — 글자는 보이게 */
  if (uToon > 1.5) {
    if (uKind == 6) o.rgb = vec3(0.92);
    else if (false) o.rgb = vec3(0.168) + (1.0 - dot(o.rgb, vec3(0.299, 0.587, 0.114))) * vec3(0.9);
    else if (false) o = vec4(0.0);
    else if (!(false)) o.rgb = vec3(0.168);
  }
}`;

export const tvScreenProg = (gl) => G.program(gl, STD_VS, TV_FS);   /* TV 2도 같은 화면조정·눈발·켜짐 (형 2026-12-04 통일) */
export class TvRenderer {
  constructor(base) {
    this.base = base; const gl = this.gl = base.gl; this.prog = G.program(gl, STD_VS, TV_FS); this.rooms = { modern: new VintageRoom(gl, { top: TV.BOTTOM, wallY: 0.34, sx: 0.58, dl: -0.07, dr: 0.07, ctB: [0, 0.04, 0.85], focZ: (TV.BOTTOM + TV.TOP) / 2 }) /* 형 12/16 'TV도 하나의 배경만': TV 2 청록 방을 TV 1도 같이 씀 (TV 2와 같은 수납장·소품) */, retro: new RetroRoom(gl, { top: TV.BOTTOM, wallY: 0.34 }) }; this.vR = this.rooms.modern;   /* 형 12/14 TV 무드 = 빈티지 거실 */
    const m = (d) => G.mesh(gl, d), L = G.lathe, T = TV, FY = T.Y0 + T.INSET; this.FY = FY;
    const YE = T.Y1 + 0.14; const IX0 = T.X0 + T.WALL - 0.001, IX1 = T.X1 - T.WALL + 0.001, IZ0 = T.BOTTOM + T.WALL - 0.001, IZ1 = T.TOP - T.WALL + 0.001, /* 앞판을 몸통 벽 속으로 1mm 넣음: 같은 자리 두 면이 번갈아 보이던 줄무늬 없앰 */ [s0, sz0, s1, sz1] = T.SCR, bz = T.LIP, GY = FY + T.RECESS; this.GY = GY; const OPEN = this.OPEN = [s0 - bz, sz0 - bz, s1 + bz, sz1 + bz], BW = T.BOW, OPB = [OPEN[0] - BW, OPEN[1] - BW, OPEN[2] + BW, OPEN[3] + BW]; /* OPB = 휜 테두리까지 감싸는 앞판 구멍 */
    const leg = (x, y, dx, dy) => { const l = Math.hypot(dx, dy, T.BOTTOM - T.FLOOR); return { x, y, ax: Math.atan2(dx, T.BOTTOM - T.FLOOR), ay: Math.atan2(dy, T.BOTTOM - T.FLOOR), l }; };
    this.legs = [leg(-0.17, -0.11, -0.03, -0.02), leg(0.15, -0.11, 0.03, -0.02), leg(-0.17, -0.008, -0.03, 0.03), leg(0.15, -0.008, 0.03, 0.03)] /* 뒷다리도 몸통 밑에 붙게 */;
    const DW = 0.004; this.DW = DW; { const r = T.CH_R + 0.001; this._front = plateWithHoles([OPB[2], OPB[1], IX1, OPB[3]], [T.CH, T.VOL].map((p) => [p[0] - r, p[1] - r, p[0] + r, p[1] + r]), FY, DW, r, -1, 12); } /* 숫자판 자리 = 앞판에 판 둥근 홈 (형 2026-11-30: 튀어나와 보임 → 들어가게) */
    this.m = {
      floor: m(G.box(-60, -60, T.FLOOR - 0.02, 60, 60, T.FLOOR)),
      body: m(sleeve(T.X0, T.X1, T.BOTTOM, T.TOP, T.Y0, T.Y1 - 0.015, T.RAD, T.WALL, T.RADI)), /* 뒤 끝 1.5cm는 뒤통수 곡면이 이어받음 */
      // 뒷부분 (형 2026-11-30: 따로 노는 상자 X, 뒤 구멍 X) — 몸통 뒷면을 막고, 거기서 브라운관 뒤통수처럼 점점 좁아지는 깔때기가 한 덩어리로 이어짐
      hood: m((() => { const R0 = [-0.10, 0.05, 0.10, 0.20]; this._back = plateWithHoles(R0, [[-0.098, 0.092, -0.058, 0.1495], [-0.098, 0.0565, -0.058, 0.084]], /* 위아래 = 구멍판 높이 */ T.Y1 + 0.14, 0.007); const n = 12, OUT = [T.X0, T.BOTTOM, T.X1, T.TOP], H0 = [T.X0 + 0.025, T.BOTTOM + 0.02, T.X1 - 0.025, T.TOP - 0.02], H1 = [-0.125, 0.035, 0.125, 0.215] /* 뒤통수 중심을 아래로: 위는 많이, 아래는 조금 깎임 (형 2026-11-30) */, cx = 0, cz = (H1[1] + H1[3]) / 2, DOT = [cx - 1e-4, cz - 1e-4, cx + 1e-4, cz + 1e-4];
        const YE = T.Y1 + 0.14, Y0b = T.Y1 - 0.015, CP = [[0, Y0b], [0.0, T.Y1 + 0.004], [0.10, T.Y1 + 0.016], [0.32, T.Y1 + 0.045], [0.62, T.Y1 + 0.085], [0.86, YE - 0.018], [0.97, YE - 0.003], [1, YE]];  // (안으로 들어간 정도, 깊이): 옆면에서 이어져 둥글게 휘어 들어가 맨 뒤 판에 눕듯이 닿음
        const cr = (P, t) => { const k = Math.min(P.length - 2, Math.floor(t * (P.length - 1))), u = t * (P.length - 1) - k, p0 = P[Math.max(0, k - 1)], p1 = P[k], p2 = P[k + 1], p3 = P[Math.min(P.length - 1, k + 2)]; return [0, 1].map((d) => 0.5 * (2 * p1[d] + (-p0[d] + p2[d]) * u + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * u * u + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * u * u * u)); };
        const rings = Array.from({ length: 29 }, (_, i) => { const [f, y] = cr(CP, i / 28); return rring(OUT.map((o, k) => o + (H1[k] - o) * f), T.RAD + (0.045 - T.RAD) * f, y, n); });
        return G.merge(smoothSurf(rings, [(H1[0] + H1[2]) / 2, T.Y1 - 0.06, (H1[1] + H1[3]) / 2]),
          loft(rring(H1, 0.045, YE, n), rring(R0, 0, YE, n), true), this._back.plate); })()),     // 맨 뒤 판 (단자 자리는 음각으로 파임)
      spk: m(holeGrid(-0.040, 0.058, 0.088, 0.148, 0.005, 0.0012, T.Y1 + 0.14 + 0.0004, 0.012)),                         // 뒤 스피커 구멍
      pocketW: m(this._back.wall), pocketF: m(this._back.floor),
      // 뒷면 (형 2026-11-30 참고 사진: 안테나 단자·케이블 잭·통풍 홈·브라운관 목 덮개·전원선) — 상표·글자 없음
      neck: m(G.rbox(-0.045, YE - 0.002, 0.095, YE + 0.022, 0.092, 0.205, 0.008, 0.003)),                                 // 브라운관 목 덮개 (볼록)
      post: m(L([[0, 0.009], [0.0024, 0.009], [0.0026, 0.008], [0.0026, 0.004], [0.0042, 0.004], [0.0042, 0.0025], [0.0022, 0.0025], [0.0022, 0], [0, 0]], 16)), // 놋쇠 나사 단자 (머리·와셔)
      rcaS: m(L([[0.0033, 0.0075], [0.0043, 0.0075], [0.0043, 0], [0.0033, 0]], 24)),                                   // 은색 테
      rcaC: m(L([[0, 0.0068], [0.0034, 0.0068], [0.0034, 0], [0, 0]], 24)),                                             // 색 링
      rcaH: m(L([[0, 0.0070], [0.0012, 0.0070], [0.0012, 0.0060], [0, 0.0060]], 12)),                                   // 가운데 구멍
      vents: m(G.merge(...Array.from({ length: 22 }, (_, i) => G.box(-0.0858 + i * 0.008, YE - 0.0005, 0.165, -0.0858 + i * 0.008 + 0.001 /* 홈 폭 1mm */, YE + 0.0009, 0.185)) /* 짧고 촘촘하게, 윗선·좌우·아래 여유 (형 2026-11-30) */)), // 통풍 홈
      inlet: m(G.merge(...[-0.0028, 0.0028].map((dx) => [L([[0.0040, 0.0030], [0.0050, 0.0030], [0.0050, 0], [0.0040, 0]], 28), [dx, 0, 0]]))), /* 8자 전원 소켓: 테 */ inletIn: m(G.merge(...[-0.0028, 0.0028].map((dx) => [L([[0, 0.0012], [0.0042, 0.0012], [0.0042, 0], [0, 0]], 28), [dx, 0, 0]]))), inletPin: m(G.merge(...[-0.0028, 0.0028].map((dx) => [L([[0, 0.0026], [0.0007, 0.0026], [0.0007, 0], [0, 0]], 10), [dx, 0, 0]]))),   // 전원 소켓 (형 2026-12-01: 안테나 단자 둘을 줄인 자리 아래)
      cord: m(tube([[0.108, YE + 0.001, 0.100], [0.109, YE + 0.028, 0.092], [0.112, YE + 0.055, 0.040], [0.120, YE + 0.075, T.FLOOR + 0.0035], [0.150, YE + 0.120, T.FLOOR + 0.0035], [0.230, YE + 0.150, T.FLOOR + 0.0035]], 0.0032)), // 전원선
      panel: m(G.merge(G.box(IX0, FY, IZ0, IX1, FY + 0.004, OPB[1]), G.box(IX0, FY, OPB[3], IX1, FY + 0.004, IZ1), G.box(IX0, FY, OPB[1], OPB[0], FY + 0.004, OPB[3]))), dialFace: m(this._front.plate), dialWall: m(this._front.wall), dialFloor: m(this._front.floor), /* 구멍 = 화면 + LIP */ // 검은 앞판 (화면 테 자리만 뚫림)
      bezel: m(loft(rring(OPB, 0, FY, 16, 48), bowRing(rring(OPEN, T.LIP_R, FY, 16, 48), OPEN, BW, () => FY))),                                              // 앞판 구멍 모서리를 둥글게 메우는 평면
      funnel: m(loft(bowRing(rring(OPEN, T.LIP_R, FY, 16, 48), OPEN, BW, () => FY), bowRing(rring(T.SCR, T.SCR_R, GY, 16, 48), T.SCR, BW, (u, w) => GY - T.BULGE * crtK(u, w)))), /* 안쪽 끝 = 휜 유리 가장자리 높이 그대로 */                                     // 구멍에서 유리까지 안으로 비스듬히 들어가는 경사면 (형 2026-11-30: 테가 튀어나오면 안 됨)
      scrBack: m(G.box(OPEN[0] - 0.004, GY + 0.0025, OPEN[1] - 0.004, OPEN[2] + 0.004, GY + 0.0045, OPEN[3] + 0.004)), /* 형 12/14 '브라운관 빨간 선 여전': 유리와 경사면 사이 틈으로 몸통 안쪽 빨강이 보임 → 유리 바로 뒤에 검은 판을 댐 */
      glass: m(bulgeGlass(T.SCR, GY + 0.0015, T.BULGE, T.BOW, 160, 128)), /* 1.5mm 뒤로: 유리 끝이 경사면 밖으로 삐져나와 흰 점선 */ /* 형 12/14 '각진 거 고치기': 유리 가장자리·경사면 끝이 굵은 토막이라 서로 어긋나 계단·흰 점선 → 촘촘하게 */                                                                           // 유리: 경사면 안쪽 끝에서 가운데만 볼록
      plate: m(L([[0, 0.002], [1, 0.002], [1, 0], [0, 0]].map(([r, z]) => [r * T.CH_R, z]), 64)),
      plateV: m(L([[0, 0.002], [1, 0.002], [1, 0], [0, 0]].map(([r, z]) => [r * T.VOL_R, z]), 64)),
      knob: m(L([[0, 0.007], [0.0118, 0.007], [0.0135, 0.0066], [0.0148, 0.0057], [0.0157, 0.0044], [0.0165, 0.0022], [0.0175, 0], [0, 0]], 48)), /* 윗모서리 둥글게 */                 // 노브 받침: 납작한 원반 (형 2026-11-30: TV 채널 노브는 날개형)
      wing: m(roundWing([[-0.0215, 0.003], [-0.0215, 0.011], [-0.012, 0.024], [0.012, 0.024], [0.0265, 0.010], [0.0265, 0.003]], 0.00306, 0.0012)), /* 두께 10% 줄임 · 모서리 둥글게 */ // 넓은 날개: 지름 방향으로 높이 섬, 뾰족한 쪽(+y)이 숫자를 가리킴
      btn: m(L([[0, 0.004], [T.BTN_R - 0.001, 0.004], [T.BTN_R, 0.003], [T.BTN_R, 0], [0, 0]], 32)),
      spkPlate: m(G.box(0.100, FY - 0.0015, 0.0578, 0.174, FY + 0.001, 0.1055)),                                                 // 앞면 스피커 망 판 (형 2026-11-30: 옛 TV는 대부분 앞에 스피커)
      spkHoles: m(holeGrid(0.100, 0.0578, 0.174, 0.1055, 0.0032, 0.0008, FY - 0.0002, 0.004, 8, -1)),                      // 망의 작은 구멍
      legM: m(L([[0, 0], [0.0032, 0], [0.0032, 0.012], [0.0022, 0.02], [0.0060, 0.985], [0.0060, 1], [0, 1]], 24)), /* 위는 굵고(12mm) 아래로 갈수록 가늘게(4.4mm), 바닥엔 작은 캡 (형 2026-11-30) */
      antBase: m(L([[0, 0], [0.012, 0], [0.012, 0.006], [0.008, 0.012], [0, 0.012]], 32)),
      antRod: m(L((() => { const o = [[0, 0]]; let z = 0; [0.0030, 0.0023, 0.0017].forEach((r) => { o.push([r + 0.0004, z], [r + 0.0004, z + 0.002], [r, z + 0.0025], [r, z + 0.048]); z += 0.045; }); /* 네 마디 · 약 18cm */ for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8; o.push([0.003 * Math.sin(Math.max(a, 0.001)), z + 0.003 - 0.003 * Math.cos(a)]); } return o; })(), 20)),
    };
    // 다이얼 판 숫자: 채널 1~10, 볼륨 0~10 눈금 (다이얼 좌표 x,y 평면)
    this.tex = { ch: gl.createTexture(), vol: gl.createTexture(), bl: gl.createTexture() };
    { const c = document.createElement('canvas'); c.width = 512; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '600 34px "Helvetica Neue", Helvetica, sans-serif';
      [['POWER', TV.BTN[0][0]], ['NEXT', TV.BTN[1][0]]].forEach(([t, bx]) => x.fillText(t, (bx - 0.107) / 0.060 * 512, 33)); this._blLabel = c; }   // 단추 아래 새긴 글자 (형 2026-11-30: 은색이 켜기로 보임)
    const ring = (n, labels, R, span = Math.PI * 1.6, off = 0) => { const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), h = S / 2; x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '600 ' + Math.round(S * 0.075) + 'px "Helvetica Neue", Helvetica, sans-serif';
      for (let i = 0; i < n; i++) { const a = Math.PI * 0.5 + off + (i - (n - 1) / 2) * (span / (n - 1)) * -1, cx = h + Math.cos(a) * S * 0.39, cy = h - Math.sin(a) * S * 0.39; if (labels) x.fillText(labels[i], cx, cy); x.fillRect(h + Math.cos(a) * S * 0.30 - 3, h - Math.sin(a) * S * 0.30 - 3, 6, 6); }
      return c; };
    this._rings = [ring(10, ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'], TV.CH_R), ring(11, ['0', '', '2', '', '4', '', '6', '', '8', '', '10'], TV.VOL_R, Math.PI * 5 / 3, Math.PI / 6)];
    this.m.label = m(new Float32Array([[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].flatMap(([a, b]) => [a, b, 0.0022, 0, 0, 1])));
  }
  _upload(tex, canvas) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); }
  // 다이얼 각도: i번째 칸 (n칸, 아래쪽 160° 비움)
  static dialA(i, n, span = Math.PI * 1.6, off = 0) { return (i - (n - 1) / 2) * (span / (n - 1)) * -1 + off; }
  chPos() { return [TV.CH[0], this.FY - 0.02, TV.CH[1]]; } volPos() { return [TV.VOL[0], this.FY - 0.02, TV.VOL[1]]; } btnPos(i) { return [TV.BTN[i][0], this.FY - 0.004, TV.BTN[i][1]]; }
  // 화면 네 모서리 (유리 앞면 높이) — 겹쳐 놓을 유튜브 화면 자리
  screenCorners() { const B = TV.BOW, [x0, z0, x1, z1] = TV.SCR.map((v, i) => v + (i < 2 ? -B : B)), y = this.GY - TV.BULGE * 0.4; return [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]]; } /* 휜 테두리까지 감싸는 네모 (형 2026-11-30: 영상이 유리에 꽉 차게) */
  // 영상을 유리와 같은 모양(휜 테두리·둥근 모서리)으로 오려낼 CSS clip-path — 위 네모 안의 % 좌표
  screenClip() { const B = TV.BOW, E = TV.SCR.map((v, i) => v + (i < 2 ? -B : B)), pts = bowRing(rring(TV.SCR, TV.SCR_R, 0, 8, 10), TV.SCR, B, () => 0);
    return 'polygon(' + pts.map(([x, , z]) => ((x - E[0]) / (E[2] - E[0]) * 100).toFixed(2) + '% ' + ((E[3] - z) / (E[3] - E[1]) * 100).toFixed(2) + '%').join(',') + ')'; }

  // st: { finish, legs, ch (0..9), nch, vol 0..1, boot 0..1, snow 0..1, press, camera fields }
  draw(st) {
    const base = this.base, gl = this.gl, c = base.canvas, m = this.m, I = G.ident(), T = TV, FY = this.FY;
    if (this._rings) { this._upload(this.tex.ch, this._rings[0]); this._upload(this.tex.vol, this._rings[1]); this._upload(this.tex.bl, this._blLabel); this._rings = null; }
    const dpr = window.__apLite ? 1 : Math.min(2, window.__ss || window.devicePixelRatio || 1), w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const pn = st.pan || [0, 0], cam = base.camera({ ...st, zoom: 0, al: 3, at: [pn[0], pn[1], 0.13 + (TV.BOTTOM + 0.12 - 0.13) * (st.vint || 0)] /* 형 12/16 'TV 1·2 가구 위치 통일, TV만 교체': 무드 방에선 기준점 = 수납장 윗면 + 12cm (수납장 높이가 TV마다 달라서 윗면 기준) */, el: Math.min(st.el, 1.5) }); /* TV: 각도 버튼 그대로 (형 2026-11-30) */ this.cam = cam;
    const silver = [0.62, 0.62, 0.64], F = TV_FIN[st.finish] || TV_FIN.red, off = [0, 0, 0], amb = [0.35, 0.9], blk = [0.025, 0.025, 0.027], chrome = [0.92, 0.92, 0.94]; const dialC = [0.42, 0.37, 0.28], dialE = [0.25, 0.12];   /* 형 12/14 '채널 부분 허연 거 그림자·입체': 검은 판이 방 주변광(0.9)에 떠서 허옇고 납작 → 크림색 판 + 주변광 줄여 해·그늘이 보이게 */
    const DW = this.DW, dialM = (p, a) => G.chain(G.T(p[0], FY + DW - 0.0025, p[1]), FACE, G.Rz(a)), nch = st.nch || 10;
    const chA = TvRenderer.dialA(st.ch || 0, nch), volA = TvRenderer.dialA(Math.round((st.vol ?? 0.5) * 10), 11, Math.PI * 5 / 3, Math.PI / 6); /* 볼륨: 0 = 6시 → 10 = 4시 (형 2026-12-01) */ /* 볼륨: 0 = 6시 바로 옆, 5 = 12시 (형 2026-12-01) */
    const items = [
      ...(window.__shotBare || st.vint > 0 ? [] : [[m.floor, I, [0.020, 0.020, 0.022], 0.55, 0, 5, off]]), /* 첫 화면 사진용: 바닥 없이 기기만 (2026-12-02) */
      [m.body, I, F.col, F.rough, F.metal, F.mode, F.col.map((v) => v * (F.emis || 0)), F.e2], [m.hood, I, F.col, F.rough, F.metal, F.mode, F.col.map((v) => v * (F.emis || 0)), F.e2] /* 몸통과 한 덩어리: 같은 색·같은 재질 */, [m.panel, I, blk, 0.55, 0, 0, off, [0.2, 0.3]],
      [m.bezel, I, blk, 0.55, 0, 0, off, [0.2, 0.3]], [m.funnel, I, blk, 1.0, 0, 0, off, [0.0, 0.15]], [m.scrBack, I, [0.01, 0.01, 0.01], 1.0, 0, 0, off, [0.0, 0.0]], /* 무광: 아래 경사면 반사가 화면 감상에 방해 (형 2026-11-30) */ /* 경사면 = 앞판과 한 몸 (같은 검은 플라스틱·같은 재질, 형 2026-11-30) */ [m.spkHoles, I, [0.11, 0.11, 0.115], 0.8, 0, 0, off, [0.0, 1.0]], /* 판 없이 검은 앞판에 구멍만 (형 2026-11-30: 구멍은 살짝 밝게) */
      [m.dialFace, I, blk, 0.55, 0, 0, off, [0.2, 0.3]], [m.dialWall, I, blk, 0.7, 0, 0, off, [0.1, 0.2]], [m.dialFloor, I, blk, 0.7, 0, 0, off, [0.1, 0.2]], [m.plate, G.chain(G.T(T.CH[0], FY + DW, T.CH[1]), FACE), dialC, 0.5, 0, 0, off, dialE], [m.plateV, G.chain(G.T(T.VOL[0], FY + DW, T.VOL[1]), FACE), dialC, 0.5, 0, 0, off, dialE], /* 숫자판: 검은 바탕 · 흰 숫자 (형 참고 사진) */ /* 다이얼 판: 무광 은색 (숫자가 보이게) */
      [m.knob, dialM(T.CH, chA), chrome, 0.22, 0.75, 1, off, [0.6, 0.6]], [m.wing, dialM(T.CH, chA), chrome, 0.22, 0.75, 0, off, [0.6, 0.6]],
      [m.knob, dialM(T.VOL, volA), chrome, 0.22, 0.75, 1, off, [0.6, 0.6]], [m.wing, dialM(T.VOL, volA), chrome, 0.22, 0.75, 0, off, [0.6, 0.6]], /* 크롬 날개 노브 (위아래 같은 크기, 형 2026-11-30: 플라스틱처럼 보임 → 크롬) */
      ...T.BTN.map((b, i) => [m.btn, G.chain(G.T(b[0], FY - 0.0003 + (st.press === i ? 0.002 : 0), b[1]), FACE), i === 0 ? [0.5, 0.05, 0.04] : [0.45, 0.45, 0.46], 0.4, 0, 0, i === 0 && st.on ? [0.6, 0.05, 0.03] : off, amb]),
    ];
    { const YE = T.Y1 + 0.14, BK = Rx(-Math.PI / 2), back = [0.032, 0.032, 0.034], brass = [0.55, 0.38, 0.14];
      items.push(/* 목 덮개·전원선·안테나는 뺌 (형 2026-11-30) */ [m.pocketW, I, back, 0.6, 0, 0, off, [0.3, 0.4]], [m.pocketF, I, back, 0.5, 0, 0, off, [0.3, 0.5]], /* 단자 자리: 뒤판 안으로 파인 홈 (형 2026-11-30: 튀어나오지 말고 음각) */ [m.vents, I, [0.006, 0.006, 0.006], 0.9, 0, 0, off], [m.spk, I, [0.008, 0.008, 0.008], 0.9, 0, 0, off], 
        ...[[-0.088, 0.135], [-0.068, 0.135]].map(([x, z]) => [m.post, G.chain(G.T(x, YE - 0.007, z), BK), brass, 0.3, 0, 0, off, amb]), /* 안테나 단자 넷 → 둘 (형 2026-12-01) */
        ...(() => { const M = G.chain(G.T(-0.078, YE - 0.007, 0.107), BK); return [[m.inlet, M, [0.02, 0.02, 0.022], 0.55, 0, 0, off, amb], [m.inletIn, M, [0.006, 0.006, 0.007], 0.8, 0, 0, off], [m.inletPin, M, [0.72, 0.72, 0.74], 0.25, 1, 0, off]]; })(),   /* 그 아래 8자 전원 소켓 */
        ...[[-0.065, [0.78, 0.62, 0.04]], [-0.078, [0.78, 0.78, 0.75]], [-0.091, [0.62, 0.04, 0.04]]] /* 뒤에서 볼 때 왼쪽부터 노랑·흰색·빨강 */.flatMap(([x, col]) => { const M = G.chain(G.T(x, YE - 0.007, 0.0703), BK);
          return [[m.rcaS, M, [0.55, 0.55, 0.56], 0.3, 0, 0, off, amb], [m.rcaC, M, col, 0.45, 0, 0, off, amb], [m.rcaH, M, [0.01, 0.01, 0.01], 0.8, 0, 0, off]]; })); }
    { const ax = (T.X0 + T.X1) / 2 - 0.02, ay = (T.Y0 + T.Y1) / 2 + 0.01, az = T.TOP, B = G.T(ax, ay, az);   /* 형 12/14 'TV 1은 안테나부터' — 토끼 귀: 위 가운데 둥근 받침 + 크롬 막대 둘이 V자로 벌어짐 */
      items.push([m.antBase, B, [0.03, 0.03, 0.032], 0.35, 0, 0, off, [0.4, 0.6]]);
      for (const sg of [-1, 1]) items.push([m.antRod, G.chain(G.T(ax + sg * 0.004, ay, az + 0.009), Ry(sg * 0.68), Rx(-0.22)), chrome, 0.18, 1, 0, off]); }
    this.vR = this.rooms[st.vroom] || this.rooms.modern; const LVP = this.vR.begin(st, base.lvp); let WL = st.vwall && st.vwall !== 'green' ? st.vwall : 'day' /* 형 12/16 '콘크리트·빈티지도': 방 단추마다 아리 사진 (없으면 3D 방) */, NW = (st.photoTv && st.thDay === false && (WL === 'fire' || (this.phs && this.phs['tv1-' + WL + '-n'])) && (WL === 'fire' || this.phs['tv1-' + WL + '-n'].ok())) ? WL + '-n' : WL /* 형 12/16 TV 1 방 DAY | NIGHT: 밤 사진(아리, 같은 구도)이 받아졌으면 밤 */, PHK = st.photoTv ? 'tv1-' + NW : 'room-' + WL, PHO = st.photo && (st.photoTv || WL === 'day') && st.vint > (st.photoTv ? 0.02 : 0.5) && (st.vroom || 'modern') === 'modern' && ((this.phs = this.phs || {})[PHK] = this.phs[PHK] || new TvPhoto(gl, new URL(st.photoTv ? '../tv/room/tv1-' + NW + '.webp?v=12' : '../tv/room/retro-day.webp?v=1', import.meta.url).href)).ok(); this.ph = PHO ? this.phs[PHK] : null; this.photoTv = PHO && st.photoTv; { /* 형 12/16 'TV 고르면 3D 방이 먼저 떴다가 사진': 세 방 사진 미리 받고, 새 사진이 다 올 때까지 앞 사진 유지(처음이면 까맣게) */ this.phs = this.phs || {}; const want = st.photo && st.photoTv && st.vint > 0.02 && (st.vroom || 'modern') === 'modern'; if (want) { for (const x of st.lite ? (st.theater ? [] : [WL, WL + '-n']) /* 아이폰: 고른 방만 */ : !st.theater && !['', '-n'].every((n) => this.phs['tv1-' + WL + n] && this.phs['tv1-' + WL + n].ready) ? [WL, WL + '-n'] /* 형 12/19: 지금 방부터 받고 나머지는 그다음 (여섯 장을 함께 받아 늦게 뜨던 것) */ : ['day', 'conc', 'hound', 'day-n', 'conc-n', 'hound-n', ...(WL === 'fire' ? ['fire', 'fire-n'] : [])]) (this.phs['tv1-' + x] = this.phs['tv1-' + x] || new TvPhoto(gl, new URL('../tv/room/tv1-' + x + '.webp?v=12', import.meta.url).href)).ok(); if (!PHO && this.phLast && this.phLast.ok()) { PHO = true; this.ph = this.phLast; } } if (PHO && st.photoTv) this.phLast = this.ph; this.phWait = want && !PHO; this.photoTv = PHO && st.photoTv; } /* 형 12/16 'TV도 아리가 그린 걸로, 영상만 합성': TV까지 사진이면 3D TV는 안 그림 */ if (!PHO) this.vR.items(items, off);
    if (!(st.vint > 0.5)) for (const lg of this.legs) items.push([m.legM, G.chain(G.T(lg.x, lg.y, T.FLOOR), Ry(-lg.ax), Rx(lg.ay), scaleZ(lg.l)), chrome, 0.2, 1, 0, off]); /* 크롬 다리 넷: 바닥에서 몸통 아래로 안쪽으로 모임 */
    const SZ = base.shadowSize || 2048; if (!(PHO && this.photoTv) && !this.phWait) { /* 사진 방은 3D 그림자 지도가 필요 없음 (발열) */
    gl.bindFramebuffer(gl.FRAMEBUFFER, base.fbo); gl.viewport(0, 0, SZ, SZ); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(base.dep.p); gl.uniformMatrix4fv(base.dep.u.uVP, false, LVP); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
    for (const it of items.filter((it) => it[0] !== m.floor)) { gl.uniformMatrix4fv(base.dep.u.uM, false, it[1]); gl.bindVertexArray(it[0].vao); gl.drawArrays(gl.TRIANGLES, 0, it[0].count); } gl.disable(gl.POLYGON_OFFSET_FILL); }
    const OL = st.toon ? [...items.filter((it) => it[0] !== m.floor).filter((it) => !(st.toon === 2 && it[0] === m.spkHoles)).map((it) => [it[0], it[1], 0, [m.panel, m.dialFace, m.bezel].includes(it[0]) ? 997 : it[0] === m.funnel ? 996 : (it[0] === m.hood || it[0] === m.body) ? 995 : null, 0, it[0] === m.funnel || it[0] === m.hood]), [m.glass, I, 0, 996, 0, true]] : null; /* 화면 둘레는 앞판 구멍 선 하나만 */ /* 경사면·유리는 한 덩어리 — 화면 둘레 선이 겹겹이 생기지 않게 (형 2026-12-01) */ /* 앞판과 다이얼 판은 한 장 — 사이 세로선 없앰 (형 2026-12-01) */ /* 선만: 앞 스피커 망 구멍은 뺌 (형 2026-12-01) */ /* 화면 유리도 넣어야 뒤쪽 부품 선이 비치지 않음 */ /* 일러스트 선 그을 부품들 (형 2026-12-01) */
    if (OL) { const THIN = new Set([m.spk, m.pocketW, m.pocketF, m.rcaS, m.rcaC, m.rcaH, m.vents]); OL.forEach((e) => { if (THIN.has(e[0])) { const d = [null, null, 0, null, 0, false, null]; for (let j = e.length; j < 7; j++) e[j] = d[j]; e[7] = true; } }); } /* 뒷면 부품은 가는 선 (형 2026-12-01: 후면 선은 덜 중요) */
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.clearColor(0.004, 0.004, 0.005, 1); if (this.vR.on) this.vR.clear(); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); if (this.phWait) return; if (PHO) { this.ph.kn = this.photoTv ? [[0.5937, 0.3268, 0.0268, 0, chA], [0.5937, 0.4082, 0.0268, 0, volA - Math.PI / 6]] /* 형 12/16 TV 1 사진 키움(1.2배·가운데) */ : null; /* 사진 다이얼: 채널·볼륨, 사진 모습 = 가운데 값 */ this.ph.noSh = !!st.fit; /* 당겨 잡은 아이폰 화면엔 그림자 자리가 안 맞음 (사진에 이미 있음) */ this.ph.draw(cam, w, h, [T.X0, (T.Y0 + T.Y1) / 2, T.BOTTOM], [T.X1, (T.Y0 + T.Y1) / 2, T.BOTTOM], st.fit || [1, 0, 0]); if (this.photoTv) return; } gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow);
    // 화면 빛 (형 2026-12-01): 화면이 내는 빛의 평균 색·밝기. 색 막대·눈발·켜질 때는 실제 그림의 평균, 영상은 유튜브 화면을 읽을 수 없어 중간 밝기 흰빛으로
    const sl = (() => { const K = 30, /* 형 2026-12-01: 50% 약하게 · 바닥 반사는 더 퍼지게(거칠기 0.7) */ b = st.boot || 0; if (b > 0) return [1, 1, 1, K * 0.35 * Math.min(1, b * 1.6)]; if (st.test) return [0.47, 0.45, 0.47, K * (st.test)];
      if (st.play) return [0.44, 0.46, 0.50, K * 0.9]; if (st.snow) return [0.30, 0.32, 0.36, K * st.snow]; return [0, 0, 0, 0]; })();
    const common = (u) => { gl.uniformMatrix4fv(u.uVP, false, cam.vp); gl.uniformMatrix4fv(u.uLVP, false, LVP); this.vR.uni(u); gl.uniform3fv(u.uEye, cam.eye); gl.uniform1i(u.uShadow, 3); gl.uniform4f(u.uLamp, 0, 0, 0, 0); gl.uniform1f(u.uToon, +(st.toon || 0)); /* 일러스트 모드 (형 2026-12-01: 나머지 기기도 같은 규칙) */ gl.uniform4f(u.uScrA, T.SCR[0], T.SCR[1], T.SCR[2], T.SCR[3]); gl.uniform4f(u.uScrB, this.GY, sl[3], FY, 0); gl.uniform4f(u.uScrO, this.OPEN[0], this.OPEN[1], this.OPEN[2], this.OPEN[3]); gl.uniform3f(u.uScrC, sl[0], sl[1], sl[2]); };
    let u = base.std.u; gl.useProgram(base.std.p); common(u); gl.uniform2f(u.uPivot, 9, 9); gl.uniform1f(u.uBot, T.BOTTOM); gl.uniform4f(u.uFoot, 0, 0, T.X1, T.Y1); { const wt = F.wood && base.woodTex ? base.woodTex(F.wood) : null; gl.uniform4f(u.uWoodBox, T.X0, T.X1, T.Y0, T.TOP); gl.uniform4f(u.uWoodTint, 1, 1, 1, 0); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, wt); gl.uniform1i(u.uWood, 5); gl.uniform1f(u.uWoodOn, wt ? 1 : 0); gl.activeTexture(gl.TEXTURE3); } /* 나무: 원목 사진 */
    if (st.mono) monoItems(items, st.mono, m.floor, [m.body, m.hood], [], true, 1.7);   /* 한 색 모드 (형 2026-12-07) */
    for (const [mesh, M, col, ro, me, mode, emis, e2] of items) { gl.uniformMatrix4fv(u.uM, false, M); gl.uniform3fv(u.uCol, col); gl.uniform3fv(u.uEmis, emis); gl.uniform1f(u.uRough, ro); gl.uniform1f(u.uMetal, me); gl.uniform1i(u.uMode, mode); gl.uniform1f(u.uCoat, e2 ? e2[0] : 0); gl.uniform1f(u.uAmb, e2 ? e2[1] : 0); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count); }
    if (this.vR.on && !PHO) { this.vR.draw(base, u, off); gl.uniform1f(u.uWoodOn, 0); }   /* 빈티지 거실: 벽·바닥·벽지·러그 */
    const pu = this.prog.u; gl.useProgram(this.prog.p); common(pu);
    gl.uniformMatrix4fv(pu.uM, false, I); gl.uniform1i(pu.uKind, 12); gl.uniform4f(pu.uRect, T.SCR[0], T.SCR[1], T.SCR[2], T.SCR[3]); gl.uniform1f(pu.uTime, performance.now() / 1000); gl.uniform1f(pu.uSnow, st.snow || 0); gl.uniform1f(pu.uBoot, st.boot || 0); gl.uniform1f(pu.uTest, st.test || 0); gl.uniform1f(pu.uGlow, st.on ? 1 : 0); gl.uniform2f(pu.uBow, T.BOW / ((T.SCR[2] - T.SCR[0]) / 2), T.BOW / ((T.SCR[3] - T.SCR[1]) / 2));
    gl.bindVertexArray(m.glass.vao); gl.drawArrays(gl.TRIANGLES, 0, m.glass.count);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1i(pu.uKind, 6); gl.uniform3f(pu.uBody, 0.92, 0.92, 0.90); gl.uniform1f(pu.uGlow, 0.9); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(pu.uTex, 0);
    for (const [p, r, tex] of [[T.CH, T.CH_R, this.tex.ch], [T.VOL, T.VOL_R, this.tex.vol]]) { gl.uniformMatrix4fv(pu.uM, false, G.chain(G.T(p[0], FY + this.DW, p[1]), FACE, scaleXY(r))); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform4f(pu.uRect, -1, -1, 1, 1); gl.bindVertexArray(m.label.vao); gl.drawArrays(gl.TRIANGLES, 0, m.label.count); }
    { const s2 = G.ident(); s2[0] = 0.030; s2[5] = 0.00375; gl.uniformMatrix4fv(pu.uM, false, G.chain(G.T(0.137, FY - 0.0002, 0.1140), FACE, s2)); gl.bindTexture(gl.TEXTURE_2D, this.tex.bl); gl.uniform1f(pu.uGlow, 0.7); gl.bindVertexArray(m.label.vao); gl.drawArrays(gl.TRIANGLES, 0, m.label.count); } /* POWER · NEXT */
    gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow);
    gl.useProgram(base.std.p); gl.uniform4f(base.std.u.uScrB, 0, 0, 0, 0); /* 같이 쓰는 그리기 틀이라 다른 기기로 빛이 새지 않게 끔 */
    if (!PHO) this.vR.end([base.std, this.prog]);
    if (OL) base.outline(OL, cam.vp, st.toon);
    if (st.toon === 2) { const su = base.std.u; gl.useProgram(base.std.p); gl.uniformMatrix4fv(su.uVP, false, cam.vp); gl.uniformMatrix4fv(su.uM, false, I); gl.uniform4f(su.uFlat, 0.92, 0.92, 0.92, 0.12); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(m.spkHoles.vao); gl.drawArrays(gl.TRIANGLES, 0, m.spkHoles.count); gl.disable(gl.BLEND); gl.depthMask(true); gl.depthFunc(gl.LESS); gl.uniform4f(su.uFlat, 0, 0, 0, 0); } /* 선만: 앞 스피커 구멍을 카세트·라디오처럼 흰 점 12% (형 2026-12-01) */
  }
}
function scaleZ(s) { const m = G.ident(); m[10] = s; return m; }
function scaleXY(s) { const m = G.ident(); m[0] = s; m[5] = s; return m; }

function scaleXYZ(k) { const m = G.ident(); m[0] = k; m[5] = k; m[10] = k; return m; }
