// Atlas — 디지털 라디오 (형 2026-11-30: 현대적인 느낌, 쓰기 편한 게 먼저).
// 구조: 모서리가 둥근 한 덩어리 몸통(무광 도장, 두께 6mm) 안에 3mm 들어간 앞판.
// 왼쪽 = 둥근 구멍이 촘촘한 타공 스피커 · 오른쪽 위 = 검은 유리 화면(방송국 이름 크게, 곡 제목 흐름)
// 화면 아래 = 둥근 버튼 셋(⏻ 전원 · ◀ 이전 · ▶ 다음) · 오른쪽 아래 = 큰 볼륨 노브(좌우로 끌기·마우스 스크롤).
// 상표 없음. vinyl의 도구·조명 사용 (MIT, Guillermo Rauch). 세계 좌표: m, +z 위, +y 뒤.
import { monoItems } from './mono.js?v=4';
import * as G from '../vinyl/gl-util.js?v=wn7';
import { DayRoom } from './dayroom.js?v=50';
import { PRE, STD_VS } from '../vinyl/shaders.js?v=wn8';
import { antMeshes, antItems, antSeg, antFrame, antFromDir } from './antenna.js?v=a2';

export const DAB = {
  X0: -0.135, X1: 0.135, Y0: -0.050, Y1: 0.050, BOTTOM: -0.072, TOP: 0.083, FLOOR: -0.080,
  WALL: 0.007, RAD: 0.022, RADI: 0.016, INSET: 0.002,    /* 형 2026-11-30: 두 참고 사진을 섞음 — 둥근 통·얇은 테, 2mm 들어간 앞판 */
  GRILLE: [-0.114, -0.056, -0.006, 0.064],                // 왼쪽 동그란 구멍 스피커
  DISP: [0.006, 0.026, 0.114, 0.062],                     // 오른쪽 위 숫자 창
  BTN: [[0.020, -0.005], [0.100, -0.005], [0.100, -0.033], [0.020, -0.033]],   /* 컨트롤 묶음 6mm 위로 (형 2026-11-30) */ BTN_Z: 0, BTN_R: 0.0078, BTN_H: 0.003,   // 노브 양옆 2개씩: 왼쪽 ⏻·■ 멈춤, 오른쪽 ◀·▶ (형 2026-11-30)
  KNOB: [0.060, -0.019], KNOB_R: 0.021, KNOB_D: 0.016, WELL_R: 0.0245, WELL_D: 0.004,    // 큰 볼륨 노브: 창 아래 가운데 · 앞판을 4mm 파낸 둥근 홈에 앉음 (형 2026-11-30)
  ANT: [0.108, 0.026], ANT_SEG: [0.0030, 0.0026, 0.0022, 0.0018, 0.0015], ANT_L: 0.0284 /* 다 뽑으면 13cm (형 2026-11-30: 20% 길게) */, ANT_TILT: [0.30, -1.05], // 윗면 오른쪽 뒤에 세운 빼는 안테나 (형 2026-11-30: 디지털도 안테나) · 뒤로/왼쪽으로 기운 각    // 큰 볼륨 노브 (아래 끝 = 스피커 아래 끝)
  // 다른 기계와 맞추는 빈 값 (listen.js가 읽음)
  BTN_X: [], BTN_Y: 9, KNOB_Z: 0, R: 0, D: [9, 9], DISC_Z: 0,
};
export const DAB_FIN = {   /* 통 색 (앞판은 늘 검정) — 형 2026-11-30: 원목 통 디지털 라디오 */
  walnut: { col: [0.09, 0.05, 0.03], wood: 'walnut', front: 'black' },
  honey: { col: [0.30, 0.20, 0.10], wood: 'honey', front: 'alu', tint: [0.92, 0.74, 0.58, 0.55] },   /* 밝은 나무 + 은색 알루미늄 앞판 (형 2026-11-30: 두 사진 섞음) */
  black: { col: [0.025, 0.025, 0.027], front: 'alu' },
  white: { col: [0.80, 0.80, 0.78], front: 'white' },
};
const FRONTS = {
  black: { col: [0.045, 0.045, 0.048], hole: [0.0, 0.0, 0.0], key: [0.03, 0.03, 0.033], ink: 0.85, knob: [0.03, 0.03, 0.033], kr: 0.45, km: 0, ke: null },
  alu: { col: [0.60, 0.61, 0.63], hole: [0.01, 0.01, 0.012], key: [0.66, 0.66, 0.68], ink: 0.12, knob: [0.80, 0.80, 0.82], kr: 0.28, km: 0.45, ke: [0.5, 1.2], mode: 6, metal: 0.7, rough: 0.30, e2: [0.6, 1.4], emis: 0.04 },   /* 은색 헤어라인 알루미늄 앞판 */
  white: { col: [0.86, 0.86, 0.84], hole: [0.06, 0.06, 0.06], key: [0.84, 0.84, 0.82], ink: 0.12, knob: [0.84, 0.84, 0.82], kr: 0.4, km: 0, ke: [0.35, 1.2] },   /* 흰 앞판: 노브도 흰색 (형 2026-11-30) */   /* 흰 앞판: 회색 구멍·흰 단추·은색 노브 */
};   /* 앞판 무광 검정(구멍이 보이게 살짝 밝게), 구멍 속은 깜깜 */   // 검은 앞판·단추·노브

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
// 앞판: 둥근 모서리 판 한 장 (몸통 안쪽 둥근 선에 딱 맞음)
function roundPanel(x0, x1, z0, z1, y, ri, n = 12) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2 - ri, hz = (z1 - z0) / 2 - ri, pts = [], v = [];
  for (const [ux, uz, a0] of [[hx, -hz, -0.5], [hx, hz, 0], [-hx, hz, 0.5], [-hx, -hz, 1]]) for (let i = 0; i <= n; i++) { const a = (a0 + 0.5 * i / n) * Math.PI; pts.push([cx + ux + ri * Math.cos(a), cz + uz + ri * Math.sin(a)]); }
  for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; v.push(cx, y, cz, 0, -1, 0, q[0], y, q[1], 0, -1, 0, p[0], y, p[1], 0, -1, 0); }
  return new Float32Array(v);
}
// 가죽 손잡이: 납작한 띠를 곡선 따라 (폭 w = y 방향, 두께 t)
function strap(pts, w, t, seg = 10) { const C = []; for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < seg; k++) { const u = k / seg; C.push([0, 1].map((d) => 0.5 * (2 * p1[d] + (-p0[d] + p2[d]) * u + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * u * u + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * u * u * u))); } } C.push(pts[pts.length - 1]);
  const v = [], N = C.map((p, i) => { const a = C[Math.max(0, i - 1)], b = C[Math.min(C.length - 1, i + 1)], tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1; return [tz / l, -tx / l]; });   // (x,z) 곡선의 바깥 방향
  const P = (i, o, y) => [C[i][0] + N[i][0] * o, y, C[i][1] + N[i][1] * o];
  for (let i = 0; i < C.length - 1; i++) { const n0 = N[i], n1 = N[i + 1];
    for (const [o, sg] of [[t, 1], [0, -1]]) { const a = P(i, o, -w / 2), b = P(i + 1, o, -w / 2), c = P(i + 1, o, w / 2), d = P(i, o, w / 2); for (const [q, nn] of [[a, n0], [b, n1], [c, n1], [a, n0], [c, n1], [d, n0]]) v.push(...q, nn[0] * sg, 0, nn[1] * sg); }   // 바깥·안쪽 면
    for (const [y, ny] of [[-w / 2, -1], [w / 2, 1]]) { const a = P(i, 0, y), b = P(i + 1, 0, y), c = P(i + 1, t, y), d = P(i, t, y); for (const q of [a, b, c, a, c, d]) v.push(...q, 0, ny, 0); } }   // 옆 가장자리
  return new Float32Array(v); }
// 둥근 네모 고리 + 두 고리 잇기 (LCD 창 테)
function rr2(r4, rad, y, n = 8) { const [x0, z0, x1, z1] = r4, o = []; for (const [cx, cz, a0] of [[x1 - rad, z1 - rad, 0], [x0 + rad, z1 - rad, 0.5], [x0 + rad, z0 + rad, 1], [x1 - rad, z0 + rad, 1.5]]) for (let i = 0; i <= n; i++) { const a = (a0 + 0.5 * i / n) * Math.PI; o.push([cx + rad * Math.cos(a), y, cz + rad * Math.sin(a)]); } return o; }
function lof(A, B) { const v = []; for (let i = 0; i < A.length; i++) { const j = (i + 1) % A.length, P = [A[i], A[j], B[j], B[i]], u = [P[1][0] - P[0][0], P[1][1] - P[0][1], P[1][2] - P[0][2]], w = [P[3][0] - P[0][0], P[3][1] - P[0][1], P[3][2] - P[0][2]];
    let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n) || 1; n = n.map((q) => q / l); if (n[1] > 0) n = n.map((q) => -q); for (const q of [P[0], P[1], P[2], P[0], P[2], P[3]]) v.push(...q, ...n); } return new Float32Array(v); }
// 앞판: 둥근 바깥 + 네모 안쪽(R0)을 구멍만 빼고 채움, 구멍 귀퉁이는 둥글게 메움 (구멍 = {r: 사각, rad: 둥근 반지름}) — 노브 홈·창 자리 (형 2026-11-30)
function panelHoles(outer, orad, inset, holes, y) { const v = [], push = (q) => v.push(q[0], q[1], q[2], 0, -1, 0), R0 = [outer[0] + inset, outer[1] + inset, outer[2] - inset, outer[3] - inset];
  for (const x of lof(rr2(outer, orad, y), rr2(R0, 0, y))) v.push(x);                                     // 둥근 둘레 띠
  const xs = [...new Set([R0[0], R0[2], ...holes.flatMap((h) => [h.r[0], h.r[2]])])].sort((a, b) => a - b), zs = [...new Set([R0[1], R0[3], ...holes.flatMap((h) => [h.r[1], h.r[3]])])].sort((a, b) => a - b);
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) { const cx = (xs[i] + xs[i + 1]) / 2, cz = (zs[j] + zs[j + 1]) / 2; if (holes.some((h) => cx > h.r[0] && cx < h.r[2] && cz > h.r[1] && cz < h.r[3])) continue;
    const a = [xs[i], y, zs[j]], b = [xs[i + 1], y, zs[j]], c = [xs[i + 1], y, zs[j + 1]], d = [xs[i], y, zs[j + 1]]; for (const q of [a, b, c, a, c, d]) push(q); }
  for (const h of holes) { const A = rr2(h.r, 0, y), B = rr2(h.r, h.rad, y); for (let k = 0; k < A.length; k++) { const k2 = (k + 1) % A.length; for (const q of [A[k], B[k2], B[k], A[k], A[k2], B[k2]]) push(q); } }   // 구멍 귀퉁이 메움
  return new Float32Array(v); }
const Rx = (a) => { const m = G.ident(), c = Math.cos(a), s = Math.sin(a); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; };
const FACE = Rx(Math.PI / 2);
function frontQuad(x0, z0, x1, z1, y) { const n = [0, -1, 0], A = [x0, y, z0], B = [x1, y, z0], C = [x1, y, z1], D = [x0, y, z1]; return new Float32Array([...A, ...n, ...B, ...n, ...C, ...n, ...A, ...n, ...C, ...n, ...D, ...n]); }

export const DAB_FS = PRE + `
in vec3 vP, vN, vO; out vec4 o;
uniform mat4 uM; uniform sampler2D uTex; uniform int uKind; uniform vec4 uRect; uniform float uGlow; uniform vec3 uBody, uCloth;
void mainK() {
  vec3 N = normalize(vN), c;
  if (uKind == 2) {                                   // 타공 스피커 (형 2026-11-30): 반듯한 줄, 가운데 둥근 영역은 큰 구멍 · 바깥은 작은 구멍
    vec2 lp = vec2(vO.x, vO.z) - uRect.xy, sz = uRect.zw - uRect.xy; float sp = 0.0044;
    if (lp.x < 0.0 || lp.y < 0.0 || lp.x > sz.x || lp.y > sz.y) discard;
    vec2 n = floor(sz / sp), off = (sz - n * sp) * 0.5, g = (lp - off) / sp, cell = floor(g), f = fract(g) - 0.5;
    if (cell.x < 0.0 || cell.y < 0.0 || cell.x >= n.x || cell.y >= n.y) discard;
    float dc = length((cell + 0.5) * sp + off - sz * 0.5), rc = min(sz.x, sz.y) * 0.40, r = dc < rc ? 0.33 : 0.20;   // 구멍 반지름 (칸 대비)
    float px = fwidth(g.x) * 0.9, hole = 1.0 - smoothstep(r - px, r + px, length(f));
    if (uToon > 1.5) { if (dc >= rc) discard; /* 선만: 가운데 동그라미 안 큰 구멍만 (형 2026-12-01) */ if (hole < 0.02) discard; o = vec4(vec3(0.92), hole * 0.12); return; } /* 선 말고 면으로, 투명도 12% (형 2026-12-01) */ /* 선만: 구멍 테두리만 흰 원 (형 2026-12-01) */
    if (hole < 0.02) discard;
    gAmb = 0.3; c = shade(vP, N, uCloth, 0.9, 0.0, 0.5); o = vec4(tone(c), hole); return;
  }
  if (uKind == 4) { float r = length(vO.xy - uRect.xy); float g = exp(-r * r / (2.0 * 0.0020 * 0.0020)); if (g < 0.003) discard; o = vec4(uBody * g * uGlow, 1.0); return; }   // 노브 LED 번짐 (더하기)
  if (uKind == 11) {                                  // 화면: 검은 유리 + 빛나는 글자
    vec2 uv = vec2((vO.x - uRect.x) / (uRect.z - uRect.x), (vO.z - uRect.y) / (uRect.w - uRect.y));
    vec3 e = texture(uTex, uv).rgb; gCoat = 0.35; if (uToon > 1.5) { float t = uGlow > 0.0 ? 1.0 - smoothstep(0.15, 0.55, e.g) : 0.0; o = vec4(vec3(mix(0.1686, 0.92, t)), 1.0); return; } /* LINE: 창은 배경색, 글자만 흰색 */ c = uGlow > 0.0 ? shade(vP, N, vec3(0.004), 0.06, 0.0, 1.0) * 0.5 + pow(e, vec3(2.2)) * uGlow : shade(vP, N, vec3(0.020, 0.024, 0.030), 0.3, 0.0, 1.0); o = vec4(tone(c), 1.0); return;   /* 켜지면 연보라 백라이트 LCD (형 2026-12-04: 파랑 대신), 꺼지면 불 꺼진 LCD */
  }
  if (uKind == 7) { vec2 uv = vec2((vO.x - uRect.x) / (uRect.z - uRect.x), (vO.y - uRect.y) / (uRect.w - uRect.y)); float a = texture(uTex, uv).a; if (a < 0.02) discard; o = vec4(uBody, a * uGlow); return; } // 버튼 위 아이콘 (버튼 좌표 x,y)
  if (uKind == 6) { vec2 uv = vec2((vO.x - uRect.x) / (uRect.z - uRect.x), (vO.z - uRect.y) / (uRect.w - uRect.y)); float a = texture(uTex, uv).a; if (a < 0.02) discard; o = vec4(uBody, a * uGlow); return; }
  o = vec4(1.0, 0.0, 1.0, 1.0);
}
void main() { preL(vP, normalize(vN)); mainK(); /* 선만 (형 2026-12-01): 인쇄 글자는 흰색, 화면·그림·불빛은 바탕색 — 글자는 보이게 */
  if (uToon > 1.5) {
    if (uKind == 6 || uKind == 7) o.rgb = vec3(0.92);
    else if (uKind == 11) o.rgb = mix(vec3(0.168), vec3(0.92), smoothstep(0.55, 0.8, dot(o.rgb, vec3(0.299, 0.587, 0.114)))); /* 화면: 글자만 흰색 (형 2026-12-01) */
    else if (false) o.rgb = vec3(0.168) + (1.0 - dot(o.rgb, vec3(0.299, 0.587, 0.114))) * vec3(0.9);
    else if (uKind == 4) o = vec4(0.0);
    else if (!(uKind == 2)) o.rgb = vec3(0.168);
  }
}`;

export class DabRenderer {
  constructor(base) {
    this.base = base; const gl = this.gl = base.gl;
    this.prog = G.program(gl, STD_VS, DAB_FS); this.dayR = new DayRoom(gl, DAB.FLOOR, { ps: 1, dx: 0.05, fx: DAB.X1, fy: DAB.Y1, clock: 0.12, lamp: [-0.21, 0.15, 0.75, -1.2, 0.7], book: [-0.01, -0.13], phAll: 1, phP: { lamp: [-0.26, 0.14, 0.60, -1.0, 0.62], clock: [0.168, 0.20, 0.35] }, box: [DAB.X0, DAB.Y0, DAB.BOTTOM, DAB.X1, DAB.Y1, DAB.TOP], ph: { k: 'red', x: 0.168, y: 0.22, r: 0.35 } });   /* 형 12/14 RADIO 2도 햇살 거실: 실제 크기(27cm) 그대로, 소품은 라디오 옆으로 5cm */ this.ant = antMeshes(gl, DAB.ANT_SEG, DAB.ANT_L, 0.0015, 0.0028); this.antExt = 1; /* 막대 밑동이 구슬 속에서 시작 (형 2026-12-01: 떨어져 보임) */
    const m = (d) => G.mesh(gl, d), L = G.lathe, R = DAB, FY = R.Y0 + R.INSET, IX0 = R.X0 + R.WALL, IX1 = R.X1 - R.WALL, IZ0 = R.BOTTOM + R.WALL, IZ1 = R.TOP - R.WALL; this.FY = FY;
    const [d0, dz0, d1, dz1] = R.DISP;
    this.m = {
      floor: m(G.box(-60, -60, R.FLOOR - 0.02, 60, 60, R.FLOOR)),
      feet: m(G.merge(...[[-0.105, -0.025], [0.105, -0.025], [-0.105, 0.025], [0.105, 0.025]].map(([x, y]) => G.rbox(x - 0.012, y - 0.008, x + 0.012, y + 0.008, R.FLOOR, R.BOTTOM + 0.001, 0.006, 0.001)))), // 고무 발 넷
      body: m(sleeve(R.X0, R.X1, R.BOTTOM, R.TOP, R.Y0, R.Y1, R.RAD, R.WALL, R.RADI)),
      panel: m(panelHoles([IX0, IZ0, IX1, IZ1], R.RADI, 0.0055, [{ r: [d0, dz0, d1, dz1], rad: 0.0045 }, { r: [R.KNOB[0] - R.WELL_R, R.KNOB[1] - R.WELL_R, R.KNOB[0] + R.WELL_R, R.KNOB[1] + R.WELL_R], rad: R.WELL_R }], FY)),   // 앞판: 창 자리·노브 홈만 뚫림
      well: m((() => { const c = [R.KNOB[0], R.KNOB[1]], ring = (r, y) => rr2([c[0] - r, c[1] - r, c[0] + r, c[1] + r], r, y, 16), a = ring(R.WELL_R, FY), b = ring(R.WELL_R - 0.0016, FY + R.WELL_D), v = [];
        for (let k = 0; k < a.length; k++) { const k2 = (k + 1) % a.length, mx = (a[k][0] + a[k2][0]) / 2 - c[0], mz = (a[k][2] + a[k2][2]) / 2 - c[1], l = Math.hypot(mx, mz) || 1, n = [-mx / l * 0.93, -0.37, -mz / l * 0.93];
          for (const q of [a[k], a[k2], b[k2], a[k], b[k2], b[k]]) v.push(...q, ...n); }                                     // 비스듬한 안쪽 벽
        for (const q of lof(b, ring(0.0001, FY + R.WELL_D))) v.push(q); return new Float32Array(v); })()),   // 홈 바닥
      back: m(roundPanel(IX0, IX1, IZ0, IZ1, R.Y1 - R.INSET, R.RADI).map((v, i) => (i % 6 === 4 ? 1 : v))),
      // 뒷면 (형 2026-11-30: 너무 빈 면) — 건전지 덮개·통풍 홈·잭 셋·나사 넷, 글자 없음
      bkGroove: m((() => { const yb = R.Y1 - R.INSET + 0.0002, y1 = yb + 0.0004, w = 0.0008, x0 = -0.062, x1 = 0.062, z0 = -0.056, z1 = -0.012;
        return G.merge(G.box(x0, yb, z0, x1, y1, z0 + w), G.box(x0, yb, z1 - w, x1, y1, z1), G.box(x0, yb, z0, x0 + w, y1, z1), G.box(x1 - w, yb, z0, x1, y1, z1),   // 건전지 덮개 테두리 홈
          ...Array.from({ length: 9 }, (_, i) => G.box(-0.104 + i * 0.0075, yb, 0.036, -0.104 + i * 0.0075 + 0.0028, y1, 0.062))); })()),   // 통풍 홈
      bkLatch: m(G.box(-0.010, R.Y1 - R.INSET, -0.020, 0.010, R.Y1 - R.INSET + 0.0018, -0.015)),   // 덮개 여는 손잡이
      bkRing: m(L([[0.0028, 0.0012], [0.0046, 0.0012], [0.0046, 0], [0.0028, 0]], 24)),   // 잭 둘레 은색 테
      bkHole: m(L([[0, 0.0004], [0.0029, 0.0004], [0.0029, 0], [0, 0]], 20)),             // 잭 구멍
      bkUsb: m(G.box(-0.0048, R.Y1 - R.INSET, -0.0018, 0.0048, R.Y1 - R.INSET + 0.0006, 0.0018)),   // USB 단자 (납작한 둥근 구멍)
      bkScrew: m(L([[0, 0.0012], [0.0022, 0.0010], [0.0030, 0.0004], [0.0030, 0], [0, 0]], 20)),   // 나사 머리
      letters: m(frontQuad(0.002, -0.058, 0.118, 0.022, FY - 0.0003)),   // 앞판 레터링 자리 (형 2026-11-30)
      grille: m(frontQuad(R.GRILLE[0], R.GRILLE[1], R.GRILLE[2], R.GRILLE[3], FY - 0.0002)),
      disp: m(lof(rr2([d0, dz0, d1, dz1], 0.0045, FY, 8), rr2([d0 + 0.0042, dz0 + 0.0042, d1 - 0.0042, dz1 - 0.0042], 0.002, FY + 0.003, 8))),   // 앞판을 비스듬히 3mm 깎아 들어간 창 자리 (같은 재질)
      dispFace: m(frontQuad(d0 + 0.0042, dz0 + 0.0042, d1 - 0.0042, dz1 - 0.0042, FY + 0.003)),
      btn: m(L([[0, R.BTN_H], [R.BTN_R - 0.0012, R.BTN_H], [R.BTN_R, R.BTN_H - 0.0012], [R.BTN_R, 0], [0, 0]], 48)),
      knob: m(L([[0, R.KNOB_D], [R.KNOB_R - 0.0025, R.KNOB_D], [R.KNOB_R, R.KNOB_D - 0.0025], [R.KNOB_R, 0.0015], [R.KNOB_R - 0.0008, 0], [0, 0]], 96)),
      knobDot: m((() => { const v = [], cy = R.KNOB_R - 0.0055, z = R.KNOB_D + 0.0002, r = 0.0011, n = 20; for (let i = 0; i < n; i++) { const a = 2 * Math.PI * i / n, b = 2 * Math.PI * (i + 1) / n; v.push(0, cy, z, 0, 0, 1, r * Math.cos(a), cy + r * Math.sin(a), z, 0, 0, 1, r * Math.cos(b), cy + r * Math.sin(b), z, 0, 0, 1); } return new Float32Array(v); })()),   // 노브 표시점 = 동그란 LED (CD 노브와 같게, 형 2026-11-30)
      knobGlow: m((() => { const cy = R.KNOB_R - 0.0055, z = R.KNOB_D + 0.0003, h = 0.007; return new Float32Array([[-h, cy - h], [h, cy - h], [h, cy + h], [-h, cy - h], [h, cy + h], [-h, cy + h]].flatMap(([x, y]) => [x, y, z, 0, 0, 1])); })()),
      strap: m(strap([[R.X0 - 0.0045, R.TOP - 0.040], [R.X0 - 0.006, R.TOP - 0.008], [R.X0 + 0.030, R.TOP + 0.050], [0, R.TOP + 0.068], [R.X1 - 0.030, R.TOP + 0.050], [R.X1 + 0.006, R.TOP - 0.008], [R.X1 + 0.0045, R.TOP - 0.040]], 0.022, 0.0028)), // 가죽 손잡이 (양옆 나사에 고정)
      bolt: m(L([[0, 0.006], [0.0045, 0.006], [0.0065, 0.0045], [0.0065, 0], [0, 0]], 28)),             // 손잡이 고정 나사 (옆면)
      antBase: m(L([[0, 0], [0.0055, 0], [0.0055, 0.003], [0.0045, 0.0045], [0, 0.0045]], 40)),
      antKnuckle: m(L([[0, 0], [0.0028, 0.0002], [0.0038, 0.0018], [0.0038, 0.0055], [0.0028, 0.0072], [0, 0.0074]], 32)),
      antRod: m(L((() => { const o = [[0, 0]]; let z = 0.006; R.ANT_SEG.forEach((r) => { o.push([r + 0.0004, z], [r + 0.0004, z + 0.0025], [r, z + 0.003], [r, z + R.ANT_L]); z += R.ANT_L - 0.004; }); z += 0.004;
        for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8; o.push([0.0028 * Math.sin(Math.max(a, 0.001)), z + 0.0028 - 0.0028 * Math.cos(a)]); } return o; })(), 28)),
      knurl: m((() => { const v = [], n = 90, r = R.KNOB_R + 0.0003; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, w = Math.PI * 2 / n * 0.35, c0 = Math.cos(a - w), s0 = Math.sin(a - w), c1 = Math.cos(a + w), s1 = Math.sin(a + w), nn = [Math.cos(a), Math.sin(a), 0];
        for (const P of [[c0 * r, s0 * r, 0.002], [c1 * r, s1 * r, 0.002], [c1 * r, s1 * r, R.KNOB_D - 0.003], [c0 * r, s0 * r, 0.002], [c1 * r, s1 * r, R.KNOB_D - 0.003], [c0 * r, s0 * r, R.KNOB_D - 0.003]]) v.push(...P, ...nn); } return new Float32Array(v); })()), // 노브 옆 가는 결
    };
    // 아이콘 버튼 좌표계: 버튼은 FACE로 앞을 보게 돌리므로, 아이콘 사각형도 같은 변환을 씀 → x,y 평면에 둠
    this.m.ico = m(new Float32Array((() => { const s = R.BTN_R * 0.62, z = R.BTN_H + 0.0001, n = [0, 0, 1]; return [[-s, -s, z], [s, -s, z], [s, s, z], [-s, -s, z], [s, s, z], [-s, s, z]].flatMap((p) => [...p, ...n]); })()));
    this.tex = { disp: gl.createTexture(), ico0: gl.createTexture(), ico1: gl.createTexture(), ico2: gl.createTexture(), ico3: gl.createTexture() };
    const icon = (k) => { const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.strokeStyle = '#fff'; const h = S / 2;
      if (k === 0) { x.lineWidth = S * 0.075; x.lineCap = 'round'; x.beginPath(); x.arc(h, h, S * 0.26, -Math.PI * 0.3, Math.PI * 1.3); x.stroke(); x.beginPath(); x.moveTo(h, h - S * 0.32); x.lineTo(h, h - S * 0.05); x.stroke(); }   // ⏻
      else if (k === 3) { const q = S * 0.17; x.fillRect(S / 2 - q, S / 2 - q, q * 2, q * 2); }   // ■ 멈춤 (형 2026-11-30)
      else { const d = k === 1 ? -1 : 1, w = S * 0.27, hh = S * 0.19; x.beginPath(); x.moveTo(h + d * w * 2 / 3, h); x.lineTo(h - d * w / 3, h - hh); x.lineTo(h - d * w / 3, h + hh); x.closePath(); x.fill(); }   // ◀ ▶ 날렵하게, 무게중심 = 단추 가운데 (형 2026-11-30: 45도 돈 네모처럼 보임)
      return c; };
    this._icons = [icon(0), icon(1), icon(2), icon(3)];
    // 레터링: 기능 글자만 (상표·모델명 없음) — 10px = 1mm
    this.tex.letters = gl.createTexture();
    this._letters = (() => { const c = document.createElement('canvas'), K = 10000, X0 = 0.002, Z1 = 0.022; c.width = 1160; c.height = 800; const x = c.getContext('2d'), P = (px, pz) => [(px - X0) * K, (Z1 - pz) * K];
      x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; const f = (sz, w) => (x.font = (w || 600) + ' ' + sz + 'px "Helvetica Neue", Helvetica, Arial, sans-serif');
      const lab = (t, px, pz, sz) => { f(sz || 23); x.save(); const [cx, cy] = P(px, pz); x.translate(cx, cy); x.fillText(t.split('').join(String.fromCharCode(8202)), 0, 0); x.restore(); };
      const B = DAB.BTN; lab('POWER', B[0][0], B[0][1] - 0.0115); lab('STOP', B[3][0], B[3][1] - 0.0115); lab('PREV', B[1][0], B[1][1] - 0.0115); lab('NEXT', B[2][0], B[2][1] - 0.0115);
      const [kx, kz] = DAB.KNOB, [cx, cy] = P(kx, kz), r = (DAB.WELL_R + 0.0035) * K, a0 = Math.PI * 1.18, a1 = Math.PI * 1.82; lab('VOLUME', kx, kz + DAB.WELL_R + 0.0085, 22);
      x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); x.arc(cx, cy, r, a0, a1); x.stroke();   // 둥근 화살표
      for (const [a, d] of [[a0, -1], [a1, 1]]) { const ex = cx + r * Math.cos(a), ey = cy + r * Math.sin(a), tx = -Math.sin(a) * d, ty = Math.cos(a) * d; x.beginPath(); x.moveTo(ex + tx * 14, ey + ty * 14); x.lineTo(ex - ty * 9, ey + tx * 9); x.lineTo(ex + ty * 9, ey - tx * 9); x.closePath(); x.fill(); }
      f(30, 500); x.fillText('−', cx + (r + 26) * Math.cos(a0 - 0.12), cy + (r + 26) * Math.sin(a0 - 0.12)); x.fillText('+', cx + (r + 26) * Math.cos(a1 + 0.12), cy + (r + 26) * Math.sin(a1 + 0.12));
      lab('DIGITAL RADIO', kx, kz - DAB.WELL_R - 0.0055, 19); return c; })();
    this.dc = document.createElement('canvas'); this.dc.width = 1024; this.dc.height = Math.round(1024 * (dz1 - dz0 - 0.0084) / (d1 - d0 - 0.0084)); this.dispKey = null;
  }
  _upload(tex, canvas) {
    const gl = this.gl; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  // 화면: d = { on, name, freq, title, note } — 흰 글자(어두운 바탕), 곡 제목은 길면 흘러감
  _display(d) {
    const now = performance.now(), key = JSON.stringify(d), c = this.dc, x = c.getContext('2d'), W = c.width, H = c.height;
    const font = '"Apple SD Gothic Neo", "Helvetica Neue", sans-serif';
    x.font = '500 ' + Math.round(H * 0.27) + 'px ' + font; const tw = d.on && d.title ? x.measureText(d.title).width : 0, scroll = d.on && !!d.title && tw > W * 0.75;
    if (key === this.dispKey && (!scroll || now - (this.dispAt || 0) < 33)) return; if (key !== this.dispKey) this.disp0 = now; this.dispKey = key; this.dispAt = now;
    // 파란 백라이트 창 + 또렷한 글자 두 줄 (형 2026-11-30: 도트는 못 읽음 → 바로 읽히는 게 먼저)
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#bda4fa'); g.addColorStop(1, '#a98cf2'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    if (d.on) {
      const P = W * 0.05; x.fillStyle = '#0d0a14'; x.textBaseline = 'alphabetic'; x.textAlign = 'left';
      x.font = '700 ' + Math.round(H * 0.33) + 'px ' + font; let nm = d.name || ''; while (nm.length > 2 && x.measureText(nm).width > W - 2 * P) nm = nm.slice(0, -1); x.fillText(nm, P, H * 0.45);
      const l2 = d.title || ('FM ' + d.freq + (d.note ? '   ' + d.note : '')); x.font = '500 ' + Math.round(H * 0.27) + 'px ' + font; const w2 = x.measureText(l2).width; x.save(); x.beginPath(); x.rect(P, H * 0.52, W - 2 * P, H * 0.42); x.clip();
      if (w2 <= W - 2 * P) x.fillText(l2, P, H * 0.86); else { const span = w2 + W * 0.25, o = ((now - this.disp0) / 1000 * W * 0.08) % span; for (let X = P - o; X < W; X += span) x.fillText(l2, X, H * 0.86); }
      x.restore();
    } else if (d.msg) { x.fillStyle = '#0d0a14'; x.textBaseline = 'middle'; x.textAlign = 'center'; x.font = '700 ' + Math.round(H * 0.34) + 'px ' + font; x.fillText(d.msg, W / 2, H * 0.52); } /* 켤 때·대기 글자 (형 2026-12-01) */
    this._upload(this.tex.disp, c);
  }
  antM(a) { return antFrame([DAB.ANT[0], DAB.ANT[1], DAB.TOP + 0.0067], G.ident(), a); }   // 윗면에 세운 밑동: 축 = +z
  antDef() { const o = G.chain(G.Ry(DAB.ANT_TILT[1]), Rx(DAB.ANT_TILT[0])); return antFromDir(G.ident(), [o[8], o[9], o[10]]); }
  antSeg(a, ext) { return antSeg(this.ant, this.antM(a), ext); }
  btnPos(i) { return [DAB.BTN[i][0], this.FY - DAB.BTN_H, DAB.BTN[i][1]]; }
  knobPos() { return [DAB.KNOB[0], this.FY + DAB.WELL_D - DAB.KNOB_D, DAB.KNOB[1]]; }

  // st: { finish, on, vol 0..1, press -1..2, disp {…}, camera fields }
  draw(st) {
    const base = this.base, gl = this.gl, c = base.canvas, m = this.m, I = G.ident(), R = DAB, FY = this.FY;
    if (this._icons) { this._icons.forEach((ic, i) => this._upload(this.tex['ico' + i], ic)); this._icons = null; this._upload(this.tex.letters, this._letters); }
    this._display(st.disp || { on: false });
    const dpr = window.__apLite ? 1 : Math.min(2, window.__ss || window.devicePixelRatio || 1), w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const pn = st.pan || [0, 0], cam = base.camera({ ...st, zoom: 0, al: 3, at: [pn[0], pn[1], 0.005], el: Math.max(0.03, Math.min(st.el - 0.30 * Math.max(0, 1 - Math.abs(st.az || 0) / 0.785) * Math.max(0, Math.min(1, (1.2 - st.el) / 0.3)), 1.1)) /* 바닥 아래로 못 내려가게 (형 2026-11-30: TV 다음 라디오가 밑에서 보임) */ });
    const LVP = this.dayR.begin(st, base.lvp), day = this.dayR.day; this.steamAt = this.dayR.steam(cam, c);
    const B = DAB_FIN[st.finish] || DAB_FIN.walnut, F = FRONTS[B.front || 'black'], off = [0, 0, 0], amb = [0.15, 0.9], vol = st.vol == null ? 0.5 : st.vol;
    const btnM = (i) => G.chain(G.T(R.BTN[i][0], FY + (st.press === i ? 0.002 : 0), R.BTN[i][1]), FACE);
    const knobM = G.chain(G.T(R.KNOB[0], FY + R.WELL_D, R.KNOB[1]), FACE, G.Rz(Math.PI - vol * 5 / 3 * Math.PI) /* 6시(0) → 4시(100%) */ /* 0 = 6시, 50% = 12시 (형 2026-12-01) — 이 노브는 표시점이 +y에 있어 CD(+x)와 시작각이 다름 */);
    const items = [
      ...(window.__shotBare || day > 0 ? [] : [[m.floor, I, [0.020, 0.020, 0.022], 0.55, 0, 5, off]]), /* 첫 화면 사진용: 바닥 없이 기기만 (2026-12-02) */ [m.feet, I, [0.02, 0.02, 0.022], 0.8, 0, 0, off],
      [m.body, I, B.col, 0.45, 0, B.wood ? 7 : 0, off, B.wood ? [0.25, 0.9] : [0.35, 0.9]], [m.well, I, F.col, F.rough ?? 0.8, F.metal || 0, F.mode === 6 ? 0 : (F.mode || 0), F.col.map((v) => v * (F.emis || 0)), F.e2 || [0.0, 0.9]], [m.panel, I, F.col, F.rough ?? 0.8, F.metal || 0, F.mode || 0, F.col.map((v) => v * (F.emis || 0)), F.e2 || [0.0, B.front === 'white' ? 1.4 : 0.7]], [m.back, I, [0.03, 0.03, 0.032], 0.6, 0, 0, off, [0.1, 0.5]],   /* 뒤판: 검은 플라스틱 */
      [m.bkGroove, I, [0.008, 0.008, 0.009], 0.9, 0, 0, off], [m.bkLatch, I, [0.035, 0.035, 0.037], 0.5, 0, 0, off, [0.2, 0.5]],
      ...[[0.040, 1, 1], [0.024, 0.78, 1], [0.088 - 0.080, 0, 0]].flatMap(([z, sc, ring]) => { const M = G.chain(G.T(0.086, R.Y1 - R.INSET, z), Rx(-Math.PI / 2)); return sc ? [[m.bkRing, G.chain(M, scaleXY2(sc)), [0.70, 0.70, 0.72], 0.3, 0.6, 0, off, [0.3, 0.8]], [m.bkHole, G.chain(G.T(0.086, R.Y1 - R.INSET + 0.0011, z), Rx(-Math.PI / 2), scaleXY2(sc)), [0.005, 0.005, 0.006], 0.9, 0, 0, off]] : [[m.bkUsb, G.T(0.086, 0, z), [0.005, 0.005, 0.006], 0.8, 0, 0, off]]; }),   /* 전원 잭 · 이어폰 잭 · USB */
      ...[[-0.112, -0.054], [0.112, -0.054], [-0.112, 0.064], [0.112, 0.064]].map(([x, z]) => [m.bkScrew, G.chain(G.T(x, R.Y1 - R.INSET, z), Rx(-Math.PI / 2)), [0.40, 0.40, 0.42], 0.35, 0.5, 0, off, [0.3, 0.6]]),
      [m.disp, I, F.col, F.rough ?? 0.8, F.metal || 0, F.mode || 0, F.col.map((v) => v * (F.emis || 0)), F.e2 || [0.0, 0.9]],   /* 깎인 경사면 = 앞판과 같은 재질 */
      [m.btn, btnM(0), F.key, 0.5, 0, 0, off, amb], [m.btn, btnM(1), F.key, 0.5, 0, 0, off, amb], [m.btn, btnM(2), F.key, 0.5, 0, 0, off, amb], [m.btn, btnM(3), F.key, 0.5, 0, 0, off, amb],
      ...(st.noAnt ? [] : [   /* 형 12/18 '안테나 고장났어?': 아이폰은 짧은 꼭지만 남아 고장처럼 보임 → 통째로 안 그림 */
      [m.antBase, G.T(R.ANT[0], R.ANT[1], R.TOP - 0.0005), [0.03, 0.03, 0.032], 0.6, 0, 0, off, [0, 0.2]],
      [m.antKnuckle, G.chain(this.antM(st.ant || this.antDef()), G.T(0, 0, -0.0037)), /* 구슬 관절이 막대와 같이 돎 */ [0.92, 0.92, 0.94], 0.3, 1, 0, off],
      ...antItems(this.ant, this.antM(st.ant || this.antDef()), st.antExt ?? 1, [0.92, 0.92, 0.94], 0.3, 1, off)]),   /* 빼는 안테나: 끌어서 늘이고 기울임 (형 2026-11-30) */
      [m.knob, knobM, F.knob, F.kr, F.km, F.km ? 1 : 0, off, F.ke || amb], [m.knurl, knobM, F.knob.map((v) => v * 0.85), 0.5, F.km, 0, off, F.ke || amb], [m.knobDot, knobM, [0.02, 0.03, 0.08], 0.4, 0, 0, st.on ? [1.6, 2.6, 8.0] : [0, 0, 0]],
    ];
    this.dayR.items(items, off); this.dayR.lamp(base, items, st);   /* 햇살 거실 소품 (dayroom.js) */
    const SZ = base.shadowSize || 2048;
    gl.bindFramebuffer(gl.FRAMEBUFFER, base.fbo); gl.viewport(0, 0, SZ, SZ); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(base.dep.p); gl.uniformMatrix4fv(base.dep.u.uVP, false, LVP); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
    for (const it of items.filter((it) => it[0] !== m.floor && !it[0].noSh /* 갓 그림자 없음 (형 12/12) */)) { gl.uniformMatrix4fv(base.dep.u.uM, false, it[1]); gl.bindVertexArray(it[0].vao); gl.drawArrays(gl.TRIANGLES, 0, it[0].count); }
    const OL = st.toon ? [...items.filter((it) => it[0] !== m.floor).map((it) => [it[0], it[1]]), [m.dispFace, I]] : null; /* 화면 면도 넣어 뒤쪽 선이 안 비치게 */ /* 일러스트 선 그을 부품들 (형 2026-12-01) */
    if (OL) { const kn = OL.findIndex((e) => e[0] === m.knurl); if (kn >= 0) OL.splice(kn, 1); } /* 노브 톱니 90개는 선에서 뺌 — 노브 둘레 윤곽만 깔끔하게 (형 2026-12-01: 지저분) */
    if (OL) { const THIN = new Set([m.bkGroove, m.bkLatch, m.bkRing, m.bkHole, m.bkUsb, m.bkScrew]); OL.forEach((e) => { if (THIN.has(e[0])) { const d = [null, null, 0, null, 0, false, null]; for (let j = e.length; j < 7; j++) e[j] = d[j]; e[7] = true; } }); } /* 뒷면 부품은 가는 선 (형 2026-12-01: 후면 선은 덜 중요) */
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h);
    gl.clearColor(0.004, 0.004, 0.005, 1); this.dayR.clear(); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow);
    const common = (u) => { gl.uniformMatrix4fv(u.uVP, false, cam.vp); gl.uniformMatrix4fv(u.uLVP, false, LVP); this.dayR.uni(u); if (this.dayR.lampAt) base.moodU(u, st); /* 밤: 방 어둡게 + 스탠드 불빛 */ gl.uniform3fv(u.uEye, cam.eye); gl.uniform1i(u.uShadow, 3); gl.uniform4f(u.uLamp, 0, 0, 0, 0); gl.uniform1f(u.uToon, +(st.toon || 0)); /* 일러스트 모드 (형 2026-12-01: 나머지 기기도 같은 규칙) */ };
    let u = base.std.u; gl.useProgram(base.std.p); common(u); gl.uniform2f(u.uPivot, 9, 9); gl.uniform1f(u.uBot, R.BOTTOM); gl.uniform4f(u.uFoot, 0, 0, R.X1, R.Y1); { const wt = B.wood && base.woodTex ? base.woodTex(B.wood) : null; gl.uniform4f(u.uWoodBox, R.X0, R.X1, R.Y0, R.TOP); { const t = B.tint || [1, 1, 1, 0]; gl.uniform4f(u.uWoodTint, t[0], t[1], t[2], t[3]); } gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, wt); gl.uniform1i(u.uWood, 5); gl.uniform1f(u.uWoodOn, wt ? 1 : 0); gl.activeTexture(gl.TEXTURE3); } /* 원목 통 */
    if (st.mono) monoItems(items, st.mono, m.floor, [m.body], [m.panel]);   /* 한 색 모드 (형 2026-12-07) */
    for (const [mesh, M, col, ro, me, mode, emis, e2] of items) {
      gl.uniformMatrix4fv(u.uM, false, M); gl.uniform3fv(u.uCol, col); gl.uniform3fv(u.uEmis, emis); gl.uniform1f(u.uRough, ro); gl.uniform1f(u.uMetal, me); gl.uniform1i(u.uMode, mode);
      gl.uniform1f(u.uCoat, e2 ? e2[0] : 0); gl.uniform1f(u.uAmb, e2 ? e2[1] : 0); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
    }
    if (this.dayR.on) this.dayR.draw(base, u, off);   /* 햇살 거실: 닿는 그늘·방·책 인쇄 (std 프로그램 그대로) */
    const pu = this.prog.u; gl.useProgram(this.prog.p); common(pu); gl.uniformMatrix4fv(pu.uM, false, I);
    // 화면
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex.disp); gl.uniform1i(pu.uTex, 0); gl.uniform1i(pu.uKind, 11);
    gl.uniform4f(pu.uRect, R.DISP[0] + 0.0042, R.DISP[1] + 0.0042, R.DISP[2] - 0.0042, R.DISP[3] - 0.0042); gl.uniform1f(pu.uGlow, st.lit != null ? st.lit : st.on ? 0.85 : 0); /* lit: 켤 때 백라이트가 서서히 */
    gl.bindVertexArray(m.dispFace.vao); gl.drawArrays(gl.TRIANGLES, 0, m.dispFace.count);
    // 타공 + 버튼 아이콘 (흰색은 투명도로)
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform1i(pu.uKind, 2); gl.uniform3fv(pu.uCloth, F.hole); gl.uniform4f(pu.uRect, R.GRILLE[0], R.GRILLE[1], R.GRILLE[2], R.GRILLE[3]);
    gl.bindVertexArray(m.grille.vao); gl.drawArrays(gl.TRIANGLES, 0, m.grille.count);
    { const k = F.ink; gl.uniform1i(pu.uKind, 6); gl.uniformMatrix4fv(pu.uM, false, I); gl.bindTexture(gl.TEXTURE_2D, this.tex.letters); gl.uniform4f(pu.uRect, 0.002, -0.058, 0.118, 0.022); gl.uniform3f(pu.uBody, k, k, k); gl.uniform1f(pu.uGlow, k > 0.5 ? 0.75 : 0.95); gl.bindVertexArray(m.letters.vao); gl.drawArrays(gl.TRIANGLES, 0, m.letters.count); }   /* 레터링 (앞판 색에 맞춘 흰/검은 글자) */
    gl.uniform1i(pu.uKind, 7); const ink = F.ink; gl.uniform3f(pu.uBody, ink, ink, ink); gl.uniform1f(pu.uGlow, 0.6);
    for (let i = 0; i < 4; i++) { gl.uniformMatrix4fv(pu.uM, false, btnM(i)); gl.bindTexture(gl.TEXTURE_2D, this.tex['ico' + i]); const s = R.BTN_R * 0.62; gl.uniform4f(pu.uRect, -s, -s, s, s); gl.bindVertexArray(m.ico.vao); gl.drawArrays(gl.TRIANGLES, 0, m.ico.count); }
    if (st.on) { gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.uniform1i(pu.uKind, 4); gl.uniformMatrix4fv(pu.uM, false, knobM); gl.uniform4f(pu.uRect, 0, R.KNOB_R - 0.0055, 0, 0); gl.uniform3f(pu.uBody, 0.18, 0.32, 0.95); gl.uniform1f(pu.uGlow, 0.9); gl.bindVertexArray(m.knobGlow.vao); gl.drawArrays(gl.TRIANGLES, 0, m.knobGlow.count); gl.depthMask(true); }   /* 노브 LED 번짐: 켜져 있을 때만 */
    gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow);
    if (OL) base.outline(OL, cam.vp, st.toon);
    this.dayR.end([base.std, this.prog]);
  }
}

function scaleXY2(k) { const m = G.ident(); m[0] = k; m[5] = k; return m; }
