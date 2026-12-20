// TV 2 (형 2026-12-02 참고 사진: 레트로 느낌의 현대식 TV) — 짙은 원목 통 + 크림 앞판, 위는 둥근 네모 화면이 판 안으로 파여 들어감,
// 아래는 조금 앞으로 나온 조작판(양끝 타원 스피커 · 전원·다음 단추 · 볼륨 노브 · 가운데 큰 채널 다이얼), 긴 원목 다리 넷 + 쇠 받침.
// 화면 속 영상은 TV 1처럼 유튜브 공식 플레이어를 화면 자리에 겹쳐 놓음. 상표 없음. vinyl 도구·조명 (MIT, Guillermo Rauch). +z 위, +y 뒤.
import { monoItems } from './mono.js?v=4';
import * as G from '../vinyl/gl-util.js';
import { tvScreenProg } from './render-tv.js?v=t255mstuz'; import { VintageRoom } from './vintageroom.js?v=73'; import { TvPhoto } from './tvphoto.js?v=25'; /* listen.js와 같은 v */

export const TV2 = {   // 형 2026-12-02 도면 비율 그대로 (1px = 0.7mm): 몸통 54.5×41 · 깊이 18.5 · 다리 17.5cm
  X0: -0.2723, X1: 0.2723, Y0: -0.0924, Y1: 0.0924, BOTTOM: 0.095, TOP: 0.5141, /* 화면 16:9에 맞춰 9.6mm 높임 (형 2026-12-02) */ FLOOR: -0.080, WOOD: 0.0105,
  SCR: [-0.237, 0.2115, 0.237, 0.4781], /* 47.4 × 26.66cm = 16:9 */ SCR_R: 0.006, BEZ: 0.008, DEEP: 0.011,   // 화면 (판 구멍 = 도면 네모, 유리는 8mm 안쪽)
  SPLIT: 0.195, GRL: [-0.178, 0.123, 0.178, 0.1874, 0.006], /* 천: 네모, 모서리만 살짝 둥글게, 판과 같은 면 (형 2026-12-02) */ SPKC: [[-0.2180, 0.1531], [0.2180, 0.1531]], SPKC_R: 0.0273,
  BTN: [[0.2723, 0.180], [0.2723, 0.215]], BTN_R: 0.006,                      // 전원 · 다음 영상 (오른쪽 옆면)
  CH: [-0.2180, 0.1531], CH_R: 0.0255, VOL: [0.2180, 0.1531], VOL_R: 0.0255, /* 형 12/18 '왼쪽 채널 오른쪽 볼륨 이 원칙 지켜': 다시 왼쪽 채널 · 오른쪽 볼륨 (12/16 반대였음) */  // 형 12/16 '왼쪽이 볼륨': 왼쪽 볼륨 · 오른쪽 채널 (사진 TV 2와 같게). 옛: 왼쪽 채널 · 오른쪽 볼륨 (형 2026-12-02: 양쪽 동그라미는 조작 노브)
  LEG: { x: 0.226, y: 0.0554, a: 0.216, r0: 0.0165, r1: 0.008 },             // 다리: 위 중심 · 벌어진 각도 · 위·아래 반지름
};
const T = TV2;
const Rx = (a) => { const m = G.ident(), c = Math.cos(a), s = Math.sin(a); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; };
const Ry = (a) => { const m = G.ident(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; };
const FACE = Rx(Math.PI / 2);
function frontQuad(x0, z0, x1, z1, y) { const n = [0, -1, 0], A = [x0, y, z0], B = [x1, y, z0], C = [x1, y, z1], D = [x0, y, z1]; return new Float32Array([...A, ...n, ...B, ...n, ...C, ...n, ...A, ...n, ...C, ...n, ...D, ...n]); }
function toFront(d, x, y, z) { const o = new Float32Array(d.length); for (let i = 0; i < d.length; i += 6) { o[i] = d[i] + x; o[i + 1] = -d[i + 2] + y; o[i + 2] = d[i + 1] + z; o[i + 3] = d[i + 3]; o[i + 4] = -d[i + 5]; o[i + 5] = d[i + 4]; } return o; }
function toBack(d, x, y, z) { const o = new Float32Array(d.length); for (let i = 0; i < d.length; i += 6) { o[i] = d[i] + x; o[i + 1] = d[i + 2] + y; o[i + 2] = -d[i + 1] + z; o[i + 3] = d[i + 3]; o[i + 4] = d[i + 5]; o[i + 5] = -d[i + 4]; } return o; }
// 둥근 네모 (x0,z0,x1,z1,r) 둘레를 중심에서 나간 각도마다 잰 점들 — 각도 목록은 같이 씀 (구멍판·파인 벽을 같은 줄로 이음)
const insideRR = (x, z, R) => { const [x0, z0, x1, z1, r] = R, cx = Math.max(x0 + r, Math.min(x1 - r, x)), cz = Math.max(z0 + r, Math.min(z1 - r, z)); return x >= x0 && x <= x1 && z >= z0 && z <= z1 && Math.hypot(x - cx, z - cz) <= r + 1e-9; };
const rayHit = (cx, cz, a, inside) => { let lo = 0, hi = 2; for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (inside(cx + mid * Math.cos(a), cz + mid * Math.sin(a))) lo = mid; else hi = mid; } return [cx + lo * Math.cos(a), cz + lo * Math.sin(a)]; };
function angles(cx, cz, rects, rrs = []) { const A = []; for (const [x0, z0, x1, z1, r] of rrs) for (const [ox, oz, a0] of [[x1 - r, z1 - r, 0], [x0 + r, z1 - r, 0.5], [x0 + r, z0 + r, 1], [x1 - r, z0 + r, 1.5]]) for (let i = 0; i <= 24; i++) { const a = (a0 + 0.5 * i / 24) * Math.PI, x = ox + r * Math.cos(a), z = oz + r * Math.sin(a); A.push((Math.atan2(z - cz, x - cx) + 2 * Math.PI) % (2 * Math.PI)); }   /* 둥근 모서리마다 촘촘히: 모서리가 깎여 보이지 않게 (형 2026-12-02) */ for (let i = 0; i < 160; i++) A.push(2 * Math.PI * i / 160); for (const [x0, z0, x1, z1] of rects) for (const [x, z] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) { const a = Math.atan2(z - cz, x - cx); A.push((a + 2 * Math.PI) % (2 * Math.PI)); } return A.sort((p, q) => p - q); }
// 판(바깥 네모)에서 둥근 네모 구멍을 뺀 면 (앞을 봄)
function plateHole(outer, hole, y) { const cx = (hole[0] + hole[2]) / 2, cz = (hole[1] + hole[3]) / 2, A = angles(cx, cz, [outer], [hole]), v = [], n = [0, -1, 0];
  const P = A.map((a) => [rayHit(cx, cz, a, (x, z) => insideRR(x, z, hole)), rayHit(cx, cz, a, (x, z) => x >= outer[0] && x <= outer[2] && z >= outer[1] && z <= outer[3])]);
  for (let i = 0; i < P.length; i++) { const [a0, b0] = P[i], [a1, b1] = P[(i + 1) % P.length]; v.push(a0[0], y, a0[1], ...n, b1[0], y, b1[1], ...n, b0[0], y, b0[1], ...n, a0[0], y, a0[1], ...n, a1[0], y, a1[1], ...n, b1[0], y, b1[1], ...n); }
  return new Float32Array(v); }
// 둥근 네모 둘을 잇는 벽 (y0의 R0 → y1의 R1): 화면 둘레가 판 안으로 비스듬히 파여 들어감
function loftRR(R0, y0, R1, y1) { const cx = (R1[0] + R1[2]) / 2, cz = (R1[1] + R1[3]) / 2, A = angles(cx, cz, [], [R0, R1]), v = [];
  const P = A.map((a) => [rayHit(cx, cz, a, (x, z) => insideRR(x, z, R0)), rayHit(cx, cz, a, (x, z) => insideRR(x, z, R1))]);
  for (let i = 0; i < P.length; i++) { const [a0, b0] = P[i], [a1, b1] = P[(i + 1) % P.length], p = [[a0[0], y0, a0[1]], [a1[0], y0, a1[1]], [b1[0], y1, b1[1]], [b0[0], y1, b0[1]]];
    const u = [p[1][0] - p[0][0], 0, p[1][2] - p[0][2]], w = [p[3][0] - p[0][0], p[3][1] - p[0][1], p[3][2] - p[0][2]]; let nx = u[1] * w[2] - u[2] * w[1], ny = u[2] * w[0] - u[0] * w[2], nz = u[0] * w[1] - u[1] * w[0]; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; if (ny > 0) { nx = -nx; ny = -ny; nz = -nz; }
    for (const k of [0, 2, 1, 0, 3, 2]) v.push(...p[k], nx, ny, nz); }
  return new Float32Array(v); }
function rrPlate(Rr, y) { const cx = (Rr[0] + Rr[2]) / 2, cz = (Rr[1] + Rr[3]) / 2, A = angles(cx, cz, [], [Rr]), P = A.map((a) => rayHit(cx, cz, a, (x, z) => insideRR(x, z, Rr))), v = [], n = [0, -1, 0];
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; v.push(cx, y, cz, ...n, b[0], y, b[1], ...n, a[0], y, a[1], ...n); } return new Float32Array(v); }
function ovalPlate(cx, cz, rx, rz, y, n = 40) { const v = [], N = [0, -1, 0]; for (let i = 0; i < n; i++) { const a = 2 * Math.PI * i / n, b = 2 * Math.PI * (i + 1) / n; v.push(cx, y, cz, ...N, cx + rx * Math.cos(b), y, cz + rz * Math.sin(b), ...N, cx + rx * Math.cos(a), y, cz + rz * Math.sin(a), ...N); } return new Float32Array(v); }

export class Tv2Renderer {
  constructor(base, cd1, radio) {
    this.base = base; this.cd1 = cd1; this.radio = radio;   /* 천은 라디오 천(아리 리넨 사진)을 그대로 씀 (형 2026-12-02) */ const gl = this.gl = base.gl, m = (d) => G.mesh(gl, d), L = G.lathe, W = T.WOOD;
    this.vR = new VintageRoom(gl, { top: T.BOTTOM + 0.002 - (T.BOTTOM - T.FLOOR) * 0.1, wallY: 0.34, sx: 0.58, dl: -0.07, dr: 0.07, ct: [0, 0, 0.27, 0.10], ctB: [0, 0.04, 0.85] /* 형 12/15 그림자 더 진하게 (전 0.35) */, focZ: (T.BOTTOM + T.TOP) / 2 });   /* 형 12/15 'TV 2 = 흰 벽돌 방': TV 1 모던 방을 다리 밑에 (수납장 넓게·소품 비켜) */
    const FY = this.FY = T.Y0 + 0.006, PX0 = T.X0 + W, PX1 = T.X1 - W, PZ0 = T.BOTTOM + W, PZ1 = T.TOP - W, [s0, z0, s1, z1] = T.SCR, B = T.BEZ, R = T.SCR_R;
    const HOLE = [s0 - B, z0 - B, s1 + B, z1 + B, R + B * 0.9], GLASS = [s0, z0, s1, z1, R], GY = this.GY = FY + T.DEEP, ZS = T.SPLIT;
    const [g0, gz0, g1, gz1, gr] = T.GRL, GH = [g0, gz0, g1, gz1, gr], GIN = [g0 + 0.003, gz0 + 0.003, g1 - 0.003, gz1 - 0.003, gr - 0.003], GD = FY + 0.006;
    const CR = T.SPKC_R, circ = ([x, z], d = 0) => [x - CR + d, z - CR + d, x + CR - d, z + CR - d, CR - d], XB = (T.SPKC[1][0] - CR + g1) / 2;
    const LG = T.LEG; this.LEG_L = (T.BOTTOM - T.FLOOR) / (Math.cos(LG.a) * Math.cos(LG.a));
    this.legs = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy]) => ({ x: sx * LG.x, y: sy * LG.y, ax: LG.a * sx, ay: LG.a * sy }));
    this.m = {
      floor: m(G.box(-60, -60, T.FLOOR - 0.02, 60, 60, T.FLOOR)),
      wood: m(G.merge(G.box(T.X0, T.Y0, PZ1, T.X1, T.Y1, T.TOP), G.box(T.X0, T.Y0, T.BOTTOM, T.X1, T.Y1, PZ0), G.box(T.X0, T.Y0, PZ0, PX0, T.Y1, PZ1), G.box(PX1, T.Y0, PZ0, T.X1, T.Y1, PZ1))),   // 원목 통 (받침목 없음, 도면대로)
      back: m(G.box(PX0, T.Y1 - 0.006, PZ0, PX1, T.Y1 - 0.003, PZ1)),
      inner: m(G.box(PX0, GY + 0.002, PZ0, PX1, T.Y1 - 0.006, PZ1)),
      panel: m(G.merge(plateHole([PX0, ZS, PX1, PZ1], HOLE, FY), plateHole([-XB, PZ0, XB, ZS], GH, FY), frontQuad(PX0, PZ0, -XB, ZS, FY), frontQuad(XB, PZ0, PX1, ZS, FY))),   // 흰 앞판 한 장: 화면 · 가운데 긴 스피커 · 양쪽 둥근 스피커 자리 뚫림   // 흰 앞판 한 장 (화면·스피커 자리 뚫림)
      bezel: m(loftRR(HOLE, FY, GLASS, GY)),                                                                 // 화면 둘레: 넓게 둥글게 파여 들어감
      glass: m(frontQuad(s0, z0, s1, z1, GY)),
      grl: m(rrPlate([g0 + 0.0012, gz0 + 0.0012, g1 - 0.0012, gz1 - 0.0012, gr - 0.0008], FY + 0.0018)),   // 천: 판보다 1.8mm 살짝 눌림 (형 2026-12-02: 경계가 안 보임)
      grlWall: m(loftRR(GH, FY, [g0 + 0.0012, gz0 + 0.0012, g1 - 0.0012, gz1 - 0.0012, gr - 0.0008], FY + 0.0018)),   // 판에서 천까지 짧게 꺾여 들어가는 테
      fbezel: m(L([[CR - 0.0070, 0.0005], [CR - 0.0050, 0.0030], [CR - 0.0012, 0.0034], [CR + 0.0002, 0.0020], [CR + 0.0002, 0], [CR - 0.0070, 0]], 72)),   // 판에 박힌 넓은 은색 테 (안쪽으로 비스듬히) — 형 2026-12-02 참고 사진
      fwell: m(L([[0, 0.0004], [CR - 0.0068, 0.0004], [CR - 0.0068, 0], [0, 0]], 48)),                                                   // 테와 노브 사이 어두운 홈
      fknob: m(G.merge(L([[0, 0], [CR - 0.0095, 0], [CR - 0.0095, 0.0060], [CR - 0.0105, 0.0068], [CR - 0.0140, 0.0072], [CR - 0.0140, 0.0090], [CR - 0.0150, 0.0098], [0, 0.0100]], 64),   // 계단진 노브 몸통
        G.rbox(-0.0015, -(CR - 0.0105), 0.0015, CR - 0.0105, 0.0095, 0.0175, 0.0013, 0.0005))),                                       // 가운데를 가로지르는 얇은 지느러미 손잡이
      fdot: m(G.box(-0.0008, CR - 0.0122, 0.0068, 0.0008, CR - 0.0108, 0.0074)),                                                       // 표시점
      knob: m(G.merge(L([[0, 0], [T.CH_R, 0], [T.CH_R, 0.007], [T.CH_R - 0.0012, 0.008], [0, 0.008]], 48), G.box(-0.0007, T.CH_R - 0.006, 0.008, 0.0007, T.CH_R - 0.0015, 0.0083))),
      vknob: m(G.merge(L([[0, 0], [T.VOL_R, 0], [T.VOL_R, 0.007], [T.VOL_R - 0.0012, 0.008], [0, 0.008]], 48), G.box(-0.0007, T.VOL_R - 0.005, 0.008, 0.0007, T.VOL_R - 0.0013, 0.0083))),
      nbtn: m(L([[0, 0], [T.BTN_R, 0], [T.BTN_R, 0.003], [T.BTN_R - 0.0008, 0.0038], [0, 0.0039]], 32)),
      legM: m(L([[0, 0], [T.LEG.r1, 0], [T.LEG.r0, this.LEG_L], [0, this.LEG_L]], 28)),   // 원목 다리: 아래로 가늘어짐
      ...(() => { // 뒷면 (형 2026-12-02: 알아서) — 검은 뒤판 · 위 통풍 홈 세 줄 · 오른쪽 아래 단자칸(HDMI 둘 · USB · 광 · 안테나) · 왼쪽 아래 8자 전원 소켓 · 나사 · 이름판 자리. 뒤에서 볼 때 왼쪽 = +x
        const BY = T.Y1 - 0.003, ring = (r0, r1, h) => L([[r0, h], [r1, h], [r1, 0], [r0, 0]], 28), disc = (r, h) => L([[0, h], [r, h], [r, 0], [0, 0]], 24), Bk = (d, x, z) => toBack(d, x, BY, z), bx = (x0, z0, x1, z1, h) => G.box(x0, BY, z0, x1, BY + h, z1);
        const PB = [0.205, 0.140, 0.075, 0.250];   // 단자칸 (x 큰 쪽이 뒤에서 왼쪽)
        const hdmi = (x, z) => [bx(x - 0.0075, z - 0.0028, x + 0.0075, z + 0.0028, 0.0018)], hdmiIn = (x, z) => bx(x - 0.0062, z - 0.0016, x + 0.0062, z + 0.0018, 0.0020);
        this._rearPorts = { PB, H1: [0.185, 0.222], H2: [0.155, 0.222], USB: [0.125, 0.222], OPT: [0.095, 0.222], ANT: [0.170, 0.172], AC: [-0.180, 0.170] };
        const P = this._rearPorts;
        return {
          bBay: m(bx(PB[2], PB[1], PB[0], PB[3], 0.0006)),                                                                       // 단자칸 판 (조금 밝은 검정)
          bPortRim: m(G.merge(...hdmi(...P.H1), ...hdmi(...P.H2), bx(P.USB[0] - 0.0062, P.USB[1] - 0.0024, P.USB[0] + 0.0062, P.USB[1] + 0.0024, 0.0018), bx(P.OPT[0] - 0.0045, P.OPT[1] - 0.0045, P.OPT[0] + 0.0045, P.OPT[1] + 0.0045, 0.0018))),   // 쇠 테
          bPortIn: m(G.merge(hdmiIn(...P.H1), hdmiIn(...P.H2), bx(P.USB[0] - 0.0052, P.USB[1] - 0.0014, P.USB[0] + 0.0052, P.USB[1] + 0.0014, 0.0020), bx(P.OPT[0] - 0.0030, P.OPT[1] - 0.0030, P.OPT[0] + 0.0030, P.OPT[1] + 0.0030, 0.0020))),   // 구멍 (검정)
          bAnt: m(Bk(L([[0.0022, 0.009], [0.0048, 0.009], [0.0048, 0.002], [0.0070, 0.002], [0.0070, 0], [0.0022, 0]], 24), ...P.ANT)), bAntPin: m(Bk(disc(0.0007, 0.0085), ...P.ANT)),   // 안테나 단자 (나사산 쇠통 + 가운데 핀)
          bInlet: m(G.merge(...[-0.0028, 0.0028].map((dx) => Bk(ring(0.0040, 0.0050, 0.003), P.AC[0] + dx, P.AC[1])))), bInletIn: m(G.merge(...[-0.0028, 0.0028].map((dx) => Bk(disc(0.0040, 0.0010), P.AC[0] + dx, P.AC[1])))),
          bVents: m(G.merge(...[0.455, 0.430, 0.405].flatMap((z) => Array.from({ length: 22 }, (_, i) => { const x = -0.200 + i * 0.019; return G.rbox(x, BY - 0.0001, x + 0.013, BY + 0.0003, z, z + 0.006, 0.0025, 0.0001); })))),   // 통풍 홈: 끝이 둥근 짧은 홈 세 줄
          bScrews: m(G.merge(...[[0.240, 0.480], [-0.240, 0.480], [0.240, 0.125], [-0.240, 0.125], [0, 0.480], [0, 0.125]].map(([x, z]) => Bk(L([[0, 0.0010], [0.0020, 0.0009], [0.0028, 0.0004], [0.0030, 0], [0, 0]], 20), x, z)))),
          bPrint: m((() => { const n = [0, 1, 0], y = BY + 0.0008, x0 = T.X1 - T.WOOD, x1 = T.X0 + T.WOOD, z0 = T.BOTTOM + T.WOOD, z1 = T.TOP - T.WOOD; return new Float32Array([x0, y, z0, ...n, x1, y, z0, ...n, x1, y, z1, ...n, x0, y, z0, ...n, x1, y, z1, ...n, x0, y, z1, ...n]); })()),
        }; })(),
    };
    this.tex = { grl: gl.createTexture(), rear: gl.createTexture() };
    { // 뒷면 인쇄 (뒤에서 볼 때 왼쪽 = +x) — 상표·모델명 없음
      const PPM = 5000, x0 = T.X1 - T.WOOD, x1 = T.X0 + T.WOOD, z0 = T.BOTTOM + T.WOOD, z1 = T.TOP - T.WOOD, c = document.createElement('canvas'); c.width = Math.round((x0 - x1) * PPM); c.height = Math.round((z1 - z0) * PPM); const x = c.getContext('2d');
      const Pp = (wx, wz) => [(x0 - wx) * PPM, (z1 - wz) * PPM], t = (s2, wx, wz, mm = 2.0, w = 600) => { x.font = w + ' ' + Math.round(mm * 0.001 * PPM) + 'px "Helvetica Neue", Helvetica, Pretendard, sans-serif'; const [px, py] = Pp(wx, wz); x.fillText(s2, px, py); };
      x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; try { x.letterSpacing = '3px'; } catch (e) {} const P = this._rearPorts;
      t('HDMI 1', P.H1[0], P.H1[1] + 0.009, 1.6); t('HDMI 2', P.H2[0], P.H2[1] + 0.009, 1.6); t('USB', P.USB[0], P.USB[1] + 0.009, 1.6); t('OPTICAL', P.OPT[0], P.OPT[1] + 0.009, 1.6); t('ANT IN', P.ANT[0], P.ANT[1] - 0.013, 1.6); t('5V ⎓ 0.5A', P.USB[0], P.USB[1] - 0.009, 1.3, 400);
      t('AC IN', P.AC[0], P.AC[1] - 0.012, 1.8); t('AC 220V ~ 60Hz  90W', P.AC[0], P.AC[1] - 0.018, 1.4, 400);
      { const [a, b] = Pp(-0.075, 0.250), [cc, d] = Pp(-0.205, 0.205); x.lineWidth = 3; x.strokeRect(a, b, cc - a, d - b); } t('COLOR TELEVISION', -0.140, 0.238, 1.7); t('DESIGNED IN SEOUL', -0.140, 0.229, 1.4, 400); t('SERIAL NO. 1202-0024', -0.140, 0.220, 1.3, 400); t('CAUTION · DO NOT OPEN', -0.140, 0.211, 1.3, 400);
      this._rearCanvas = c; }
    { const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * (T.GRL[3] - T.GRL[1]) / (T.GRL[2] - T.GRL[0])); const x = c.getContext('2d'); x.fillStyle = 'rgba(255,255,255,0.5)'; for (let yy = 0; yy < c.height; yy += 3) x.fillRect(0, yy, c.width, 1); x.fillStyle = 'rgba(255,255,255,0.25)'; for (let xx = 0; xx < c.width; xx += 3) x.fillRect(xx, 0, 1, c.height); this._grlCanvas = c; }   // 천 결 (가는 가로·세로 줄)
  }
  chPos() { return [T.CH[0], this.FY - 0.012, T.CH[1]]; } volPos() { return [T.VOL[0], this.FY - 0.012, T.VOL[1]]; } btnPos(i) { return [T.X1 + 0.004, T.Y0 + 0.040, T.BTN[i][1]]; }
  screenCorners() { const [x0, z0, x1, z1] = T.SCR, y = this.GY; return [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]]; }
  screenClip() { const [x0, z0, x1, z1] = T.SCR, r = T.SCR_R, W = x1 - x0, H = z1 - z0, pts = []; for (const [cx, cz, a0] of [[x1 - r, z1 - r, 0], [x0 + r, z1 - r, 0.5], [x0 + r, z0 + r, 1], [x1 - r, z0 + r, 1.5]]) for (let i = 0; i <= 6; i++) { const a = (a0 + 0.5 * i / 6) * Math.PI; pts.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]); }
    return 'polygon(' + pts.map(([x, z]) => ((x - x0) / W * 100).toFixed(2) + '% ' + ((z1 - z) / H * 100).toFixed(2) + '%').join(',') + ')'; }

  // st: finish, ch, nch, vol, on, play, press, toon, camera fields
  draw(st) {
    const base = this.base, gl = this.gl, c = base.canvas, m = this.m, I = G.ident(), FY = this.FY, cd = this.cd1;
    const dpr = window.__apLite ? 1 : Math.min(2, window.__ss || window.devicePixelRatio || 1), w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const pn = st.pan || [0, 0], cam = base.camera({ ...st, zoom: 0, al: 3, at: [pn[0], pn[1], 0.21 + (this.vR.TP + 0.12 - 0.21) * (st.vint || 0)] /* 형 12/16 'TV 1·2 가구 위치 통일, TV만 교체': 무드 방에선 기준점 = 수납장 윗면 + 12cm (수납장 높이가 TV마다 달라서 윗면 기준) */, el: Math.min(st.el, 1.5) }); this.cam = cam;
    const off = [0, 0, 0], toon = +(st.toon || 0), fin = st.finish;
    const PANEL = fin === 'black' ? [0.03, 0.03, 0.032] : fin === 'steel' ? [0.60, 0.61, 0.63] : [0.86, 0.86, 0.84];   // 앞판: 흰색(기본) · 검정 · 스틸
    const wood = 'walnut', WOODC = [0.09, 0.05, 0.03], DARK = [0.012, 0.012, 0.013], CHROME = [0.80, 0.80, 0.82], metalPanel = fin === 'steel';
    const nch = st.nch || 10, chA = (((st.ch || 0) % nch) - (nch - 1) / 2) * (Math.PI * 1.6 / Math.max(1, nch - 1)) * -1, volA = Math.PI * 5 / 6 - (st.vol ?? 0.5) * Math.PI * 5 / 3;
    const side = (z, a) => G.chain(G.T(T.X1, T.Y0 + 0.040, z), Ry(Math.PI / 2), G.Rz(a));   // 오른쪽 옆면 (축 +x)
    const LK = st.vint > 0.5 ? 0.1 : 1, SZ1 = G.ident(); SZ1[10] = LK; const legM = (lg) => G.chain(G.T(lg.x, lg.y, T.BOTTOM + 0.002), Ry(-lg.ax), Rx(lg.ay), G.T(0, 0, -this.LEG_L * LK), SZ1);   /* 형 12/15 '탁자 위는 짧은 다리, 지금의 1/10': 무드 방에선 다리 1/10 */   /* 다리 끝이 바깥으로 벌어지게 (형 2026-12-02: 안으로 모여서 넘어질 것 같음) */
    const scrOn = st.on && !st.play ? [0.010, 0.016, 0.028] : off, PN = [PANEL, metalPanel ? 0.3 : 0.55, metalPanel ? 0.7 : 0, metalPanel ? 6 : 0, PANEL.map((v) => v * (fin === 'black' ? 0 : 0.10)), [0.4, 1.6]];   /* 흰 판이 회색으로 죽지 않게 */
    const items = [
      ...(window.__shotBare || st.vint > 0 ? [] : [[m.floor, I, [0.020, 0.020, 0.022], 0.55, 0, 5, off]]), /* 첫 화면 사진용: 바닥 없이 기기만 (2026-12-02) */
      [m.wood, I, WOODC, 0.45, 0, 7, off, [0.3, 0.9]], [m.back, I, [0.02, 0.02, 0.022], 0.6, 0, 0, off], [m.inner, I, DARK, 0.9, 0, 0, off],
      [m.panel, I, ...PN], [m.grlWall, I, PANEL.map((v) => v * 0.55), 0.6, 0, 0, off, [0.3, 0.6]], [m.bezel, I, ...PN], [m.glass, I, [0.010, 0.011, 0.013], 0.08, 0, 0, scrOn, [0.9, 0.2]],
      ...[[T.CH, chA], [T.VOL, volA]].flatMap(([p, a]) => { const F0 = G.chain(G.T(p[0], FY, p[1]), Rx(Math.PI / 2)), K = G.chain(F0, G.Rz(a)), MET = [0.80, 0.80, 0.82];   /* 노브 (형 2026-12-02 사진): 은색 테 · 어두운 홈 · 계단 노브 · 지느러미 */
        return [[m.fbezel, F0, MET, 0.22, 0.7, 1, off, [0.5, 1.6]], [m.fwell, F0, [0.05, 0.05, 0.055], 0.6, 0, 0, off], [m.fknob, K, MET, 0.25, 0.7, 1, off, [0.5, 1.6]], [m.fdot, K, [0.03, 0.03, 0.03], 0.5, 0, 0, off]]; }),
      
      ...this.legs.map((lg) => [m.legM, legM(lg), WOODC, 0.45, 0, 7, off, [0.3, 0.9]]),
      [m.bBay, I, [0.035, 0.035, 0.038], 0.6, 0, 0, off], [m.bPortRim, I, [0.72, 0.72, 0.74], 0.3, 1, 0, off], [m.bPortIn, I, [0.006, 0.006, 0.007], 0.9, 0, 0, off], [m.bAnt, I, [0.78, 0.76, 0.70], 0.3, 1, 0, off], [m.bAntPin, I, [0.8, 0.8, 0.82], 0.3, 1, 0, off],
      [m.bInlet, I, [0.02, 0.02, 0.022], 0.55, 0, 0, off], [m.bInletIn, I, [0.006, 0.006, 0.007], 0.9, 0, 0, off], [m.bVents, I, [0.004, 0.004, 0.004], 0.9, 0, 0, off], [m.bScrews, I, [0.55, 0.55, 0.57], 0.35, 1, 0, off],
    ];
    const LVP = this.vR.begin(st, base.lvp); let WL = st.vwall && st.vwall !== 'green' ? st.vwall : 'day' /* 형 12/16 '콘크리트·빈티지도': 방 단추마다 아리 사진 (없으면 3D 방) */, NW = (!st.theater && st.thDay === false && (WL === 'fire' || (this.phs && this.phs['tv2-' + WL + '-n'])) && (WL === 'fire' || this.phs['tv2-' + WL + '-n'].ok())) ? WL + '-n' : WL /* 형 12/16 TV 2 방도 DAY | NIGHT */, PHK = st.photoTv ? (st.theater ? (st.thDay ? 'tv3-day' : 'tv3-theater') : 'tv2-' + NW) : 'room-' + WL, PHO = st.photo && (st.photoTv || WL === 'day') && (st.theater || st.vint > (st.photoTv ? 0.02 : 0.5)) && ((this.phs = this.phs || {})[PHK] = this.phs[PHK] || new TvPhoto(gl, new URL(st.photoTv ? (st.theater ? (st.thDay ? '../tv/room/tv3-day.webp?v=1' : '../tv/room/tv3-theater.webp?v=1') : '../tv/room/tv2-' + NW + '.webp?v=9') : '../tv/room/retro-day.webp?v=1', import.meta.url).href, st.photoTv && st.theater ? (st.thDay ? null : new URL('../tv/room/tv3-theater-off.webp?v=2', import.meta.url).href) : null /* 형 12/16 TV 3 낮(1)·밤(2): 낮은 스크린 말린 낮 사진 한 장 (우리 스크린이 내려옴) */)).ok(); this.ph = PHO ? this.phs[PHK] : null; this.photoTv = PHO && st.photoTv; { /* 형 12/16 'TV 고르면 3D 방이 먼저 떴다가 사진': 세 방 사진 미리 받고, 새 사진이 다 올 때까지 앞 사진 유지(처음이면 까맣게) */ this.phs = this.phs || {}; const want = st.photo && st.photoTv && (st.theater || st.vint > 0.02); if (want) { for (const x of st.lite ? (st.theater ? [] : [WL, WL + '-n']) /* 아이폰: 고른 방만 */ : !st.theater && !['', '-n'].every((n) => this.phs['tv2-' + WL + n] && this.phs['tv2-' + WL + n].ready) ? [WL, WL + '-n'] /* 형 12/19: 지금 방부터 받고 나머지는 그다음 (여섯 장을 함께 받아 늦게 뜨던 것) */ : ['day', 'conc', 'hound', 'day-n', 'conc-n', 'hound-n', ...(WL === 'fire' ? ['fire', 'fire-n'] : [])]) (this.phs['tv2-' + x] = this.phs['tv2-' + x] || new TvPhoto(gl, new URL('../tv/room/tv2-' + x + '.webp?v=9', import.meta.url).href)).ok(); if (!PHO && this.phLast && this.phLast.ok()) { PHO = true; this.ph = this.phLast; } } if (PHO && st.photoTv) this.phLast = this.ph; this.phWait = want && !PHO; this.photoTv = PHO && st.photoTv; } (PHO || this.vR.items(items, off));
    // 1. 그림자
    const SZ = base.shadowSize || 2048; if (!(PHO && this.photoTv) && !this.phWait) { /* 사진 방은 3D 그림자 지도가 필요 없음 (발열) */ gl.bindFramebuffer(gl.FRAMEBUFFER, base.fbo); gl.viewport(0, 0, SZ, SZ); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(base.dep.p); gl.uniformMatrix4fv(base.dep.u.uVP, false, LVP);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4); for (const it of items.filter((it) => it[0] !== m.floor)) { gl.uniformMatrix4fv(base.dep.u.uM, false, it[1]); gl.bindVertexArray(it[0].vao); gl.drawArrays(gl.TRIANGLES, 0, it[0].count); } gl.disable(gl.POLYGON_OFFSET_FILL); }
    // 2. 본 그림
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.clearColor(0.004, 0.004, 0.005, 1); if (this.vR.on) this.vR.clear(); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); if (this.phWait) return; if (PHO) { this.ph.noSh = !!st.theater || !!st.fit; if (st.theater) { this.ph.roll = st.thRoll ?? 1; this.ph.beam = st.thBeam ?? 1; } this.ph.kn = this.photoTv && !st.theater ? [[0.6077, 0.4995, 0.0159, 1, chA], [0.3941, 0.4995, 0.0159, 1, volA]] : null; /* 사진 노브: 금속 반사는 그대로, 표시 점만 돎 */ this.ph.draw(cam, w, h, [T.X0, 0, this.vR.TP], [T.X1, 0, this.vR.TP], st.fit ? st.fit : st.theater ? [1.08, 0, 0.037] /* 홈시어터: 프로젝터가 아래 메뉴에 안 가리게 살짝 키워 위로 */ : [1, 0, 0]); if (this.photoTv) return; }
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow);
    const common = (u) => { gl.uniformMatrix4fv(u.uVP, false, cam.vp); gl.uniformMatrix4fv(u.uLVP, false, LVP); this.vR.uni(u); gl.uniform3fv(u.uEye, cam.eye); gl.uniform1i(u.uShadow, 3); gl.uniform4f(u.uLamp, 0, 0, 0, 0); gl.uniform1f(u.uToon, toon); };
    const u = base.std.u; gl.useProgram(base.std.p); common(u); gl.uniform2f(u.uPivot, 9, 9); gl.uniform1f(u.uBot, T.FLOOR); gl.uniform4f(u.uFoot, 0, 0, T.X1, T.Y1); if (u.uScrB) gl.uniform4f(u.uScrB, 0, 0, 0, 0);
    { const wt = base.woodTex ? base.woodTex(wood) : null; gl.uniform4f(u.uWoodBox, T.X0, T.X1, T.Y0, T.TOP); gl.uniform4f(u.uWoodTint, ...(fin === 'steel' ? [1.0, 0.86, 0.78] : [1, 1, 1]), 0); /* 월넛 그대로 (형 2026-12-02) */ /* 붉은 원목 (마호가니 느낌) */ gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, wt); gl.uniform1i(u.uWood, 5); gl.uniform1f(u.uWoodOn, wt ? 1 : 0); gl.activeTexture(gl.TEXTURE3); }
    if (st.mono) monoItems(items, st.mono, m.floor, [m.wood], [m.panel, m.bezel], true);   /* 한 색 모드 (형 2026-12-07) */
    for (const [mesh, M, col, ro, me, mode, emis, e2] of items) { gl.uniformMatrix4fv(u.uM, false, M); gl.uniform3fv(u.uCol, col); gl.uniform3fv(u.uEmis, emis); gl.uniform1f(u.uRough, ro); gl.uniform1f(u.uMetal, me); gl.uniform1i(u.uMode, mode); gl.uniform1f(u.uCoat, e2 ? e2[0] : 0); gl.uniform1f(u.uAmb, e2 ? e2[1] : 0); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count); }
    gl.uniform1f(u.uWoodOn, 0); if (this.vR.on && !PHO) { this.vR.draw(base, u, off); gl.uniform1f(u.uWoodOn, 0); }
    if (st.boot > 0 || st.snow > 0 || st.test > 0 || st.icon > 0) { /* 화면조정·눈발·켜짐 = TV 1과 같은 그림 (형 2026-12-04 통일) */ const P = this._scr || (this._scr = tvScreenProg(gl)), su = P.u; gl.useProgram(P.p); common(su); gl.uniformMatrix4fv(su.uM, false, I); gl.uniform1i(su.uKind, 12); gl.uniform4f(su.uRect, ...T.SCR); gl.uniform1f(su.uTime, performance.now() / 1000); gl.uniform1f(su.uSnow, st.snow || 0); gl.uniform1f(su.uBoot, st.boot || 0); gl.uniform1f(su.uTest, st.test || 0); gl.uniform1f(su.uIcon, st.icon || 0); gl.uniform2f(su.uBow, 0, 0); gl.depthFunc(gl.LEQUAL); gl.bindVertexArray(m.glass.vao); gl.drawArrays(gl.TRIANGLES, 0, m.glass.count); gl.depthFunc(gl.LESS); gl.useProgram(base.std.p); }
    { const rd = this.radio, ct = rd && rd.clothTex ? rd.clothTex('linen-grey') /* 라디오 리넨 결 그대로, 색만 회색 (형 2026-12-02: 질감 유지) */ : null;   // 스피커 천: 라디오와 같은 금빛 베이지 리넨
      if (rd) { const pu = rd.prog.u; gl.useProgram(rd.prog.p); common(pu); gl.uniformMatrix4fv(pu.uM, false, I); gl.uniform1i(pu.uKind, 2); gl.uniform3fv(pu.uCloth, [0.20, 0.20, 0.19]); gl.uniform1f(pu.uGlow, ct ? 1 : 0); if (pu.uWoodOn) gl.uniform1f(pu.uWoodOn, 0);
        if (ct) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ct); gl.uniform1i(pu.uTex, 0); gl.uniform4f(pu.uRect, 0.12, 1.5, 0, 0); } gl.bindVertexArray(m.grl.vao); gl.drawArrays(gl.TRIANGLES, 0, m.grl.count); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow); }
      else { gl.uniformMatrix4fv(u.uM, false, I); gl.uniform3fv(u.uCol, [0.20, 0.20, 0.19]); gl.uniform3fv(u.uEmis, off); gl.uniform1f(u.uRough, 0.95); gl.uniform1f(u.uMetal, 0); gl.uniform1i(u.uMode, 0); gl.bindVertexArray(m.grl.vao); gl.drawArrays(gl.TRIANGLES, 0, m.grl.count); } }
    // 3. 인쇄 (CD 1 셰이더)
    const pu = cd.prog.u; gl.useProgram(cd.prog.p); common(pu); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(pu.uTex, 0); gl.uniformMatrix4fv(pu.uM, false, I);
    if (this._grlCanvas) { cd._upload(this.tex.grl, this._grlCanvas); this._grlCanvas = null; gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow); gl.activeTexture(gl.TEXTURE0); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniform1i(pu.uKind, 2);
    if (this._rearCanvas) { cd._upload(this.tex.rear, this._rearCanvas); this._rearCanvas = null; gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow); gl.activeTexture(gl.TEXTURE0); }
    gl.uniform1i(pu.uKind, 5); gl.bindTexture(gl.TEXTURE_2D, this.tex.rear); gl.uniform4f(pu.uRect, T.X0 + T.WOOD, T.BOTTOM + T.WOOD, T.X1 - T.WOOD, T.TOP - T.WOOD); gl.uniform4f(pu.uInk, 0.82, 0.82, 0.82, 0.8); gl.bindVertexArray(m.bPrint.vao); gl.drawArrays(gl.TRIANGLES, 0, m.bPrint.count);
    gl.depthMask(true); gl.disable(gl.BLEND);
    (PHO || this.vR.end([base.std, ...(this._scr ? [this._scr] : [])]));
    if (toon) { const REAR = new Set([m.bBay, m.bPortRim, m.bPortIn, m.bAnt, m.bAntPin, m.bInlet, m.bInletIn, m.bVents, m.bScrews]); base.outline([...items.filter((it) => it[0] !== m.floor).map((it) => [it[0], it[1], 0, null, 0, false, null, REAR.has(it[0]), it[0] === m.wood]), [m.grl, I]], cam.vp, toon); }
    return cam;
  }
}
