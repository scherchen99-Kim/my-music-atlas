// TAPE 2 (형 2026-12-02 참고 사진: 70년대 앞으로 넣는 카세트 데크) — 원목 통(윗면·옆면) + 은색 헤어라인 앞판.
// 왼쪽: 전원 레버·헤드폰 잭 / 가운데 왼쪽: 테이프 칸(받침이 앞으로 기울어 열림, 카세트가 통째로 보임) + 아래 누름쇠 건반 6개
// 오른쪽: 카운터 창 · VU 미터 둘(뒤에서 불 켜짐) · 아래 테이프 선택 노브·스위치 둘·볼륨 노브·마이크 잭 둘.
// 카세트 그림·릴은 TAPE 1 것을 크기만 줄여 씀. 글자 인쇄·미터는 CD 1 셰이더를 씀. 상표·모델명 없음.
import { monoItems } from './mono.js?v=4';
import * as G from '../vinyl/gl-util.js';
import { bindPost } from '../vinyl/post.js?v=2'; import { DayRoom } from './dayroom.js?v=50'; import { spineTitle, cutTo } from './title.js?v=1';
import { TAPE, TAPE_SHELL, stereoBand } from './render-tape.js?v=an62tmn';

export const TAPE2 = {
  X0: -0.200, X1: 0.200, Y0: -0.140, Y1: 0.140, BOTTOM: -0.064, TOP: 0.074, FLOOR: -0.080,
  WOOD: 0.012, INSET: 0.004,                                                 // 원목 두께 · 앞판이 나무 앞 끝보다 들어간 깊이
  BAY: [-0.128, -0.036, -0.010, 0.0545], /* 윗선 = 미터 홈 윗선 (형 2026-12-02) */                                     // 테이프 칸 (x0, z0, x1, z1)
  KEY: { x0: -0.1275, w: 0.0215, gap: 0.0025, /* 형 12/18 'PAUSE 빼고 5개로': 같은 폭에 5개 (17.5→21.5mm) */ z0: -0.054, z1: -0.040, d: 0.014 },   // 누름쇠 6개: REC · REW · PLAY · FF · PAUSE · STOP
  CAS_W: 0.100, CAS_C: [-0.069, 0.017],                                     // 카세트 실제 크기(10cm) · 가운데
  PWR: [-0.158, 0.004], PHONES: [-0.158, -0.034], /* 앞판 끝과 테이프 칸 사이 가운데 (형 2026-12-02) */
  CNT: [0.006, 0.040, 0.040, 0.052],                                        // 카운터 창
  VU: [[0.0425, 0.031], [0.1355, 0.031]], /* 좌우 여백 같게 1cm (형 2026-12-02) */ VU_W: 0.0385, VU_H: 0.0195, /* 카운터 빼고 그만큼 넓게 (형 2026-12-02) */         // 미터 반폭·반높이
  SEL: [0.0415, -0.028], SEL_R: 0.0085, TOG: [[0.0695, -0.028], [0.0895, -0.028]], /* 마이크 뺀 만큼 오른쪽으로 (형 2026-12-02) */
  KNOB: [0.1355, -0.027], /* 아래 끝과 띄움 (형 2026-12-02) */ KNOB_R: 0.016, KNOB_D: 0.020, MIC: [[0.168, -0.014], [0.168, -0.042]],
};
const T = TAPE2;
const Rx = (a) => { const m = G.ident(), c = Math.cos(a), s = Math.sin(a); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; };
const S3 = (s) => { const m = G.ident(); m[0] = m[5] = m[10] = s; return m; };
const FACE = Rx(Math.PI / 2);   // 축(+z) → 앞(-y)
function frontQuad(x0, z0, x1, z1, y) { const n = [0, -1, 0], A = [x0, y, z0], B = [x1, y, z0], C = [x1, y, z1], D = [x0, y, z1]; return new Float32Array([...A, ...n, ...B, ...n, ...C, ...n, ...A, ...n, ...C, ...n, ...D, ...n]); }
function toBack(d, x, y, z) { const o = new Float32Array(d.length); for (let i = 0; i < d.length; i += 6) { o[i] = d[i] + x; o[i + 1] = d[i + 2] + y; o[i + 2] = -d[i + 1] + z; o[i + 3] = d[i + 3]; o[i + 4] = d[i + 5]; o[i + 5] = -d[i + 4]; } return o; }   // 축(+z) → 뒤(+y)
function toFront(d, x, y, z) { const o = new Float32Array(d.length); for (let i = 0; i < d.length; i += 6) { o[i] = d[i] + x; o[i + 1] = -d[i + 2] + y; o[i + 2] = d[i + 1] + z; o[i + 3] = d[i + 3]; o[i + 4] = -d[i + 5]; o[i + 5] = d[i + 4]; } return o; } // 축(+z) → 앞(-y)
// (y, z) 다각형을 x0~x1로 민 기둥 (옆면 + 양끝 마개) — 건반 옆모습
function extrudeX(poly, x0, x1) { const v = [], n = poly.length, cy = poly.reduce((a, p) => a + p[0], 0) / n, cz = poly.reduce((a, p) => a + p[1], 0) / n;
  for (let i = 0; i < n; i++) { const [ay, az] = poly[i], [by, bz] = poly[(i + 1) % n], dy = by - ay, dz = bz - az, l = Math.hypot(dy, dz) || 1, ny = -dz / l, nz = dy / l;
    v.push(x0, ay, az, 0, ny, nz, x1, by, bz, 0, ny, nz, x1, ay, az, 0, ny, nz, x0, ay, az, 0, ny, nz, x0, by, bz, 0, ny, nz, x1, by, bz, 0, ny, nz);
    v.push(x0, cy, cz, -1, 0, 0, x0, by, bz, -1, 0, 0, x0, ay, az, -1, 0, 0, x1, cy, cz, 1, 0, 0, x1, ay, az, 1, 0, 0, x1, by, bz, 1, 0, 0); }
  return new Float32Array(v); }
// 건반 윗면에 찍은 기호 (형 2026-12-02: 그 시절엔 기호는 건반에, 글자만 기기에) — 경사면 위 얇은 도형
function keyIcon(k, FY) { const tri = [], T3 = (a, b, c) => tri.push(a, b, c), box = (x0, u0, x1, u1) => { T3([x0, u0], [x1, u0], [x1, u1]); T3([x0, u0], [x1, u1], [x0, u1]); }, s = 0.0021;
  const right = (cx) => T3([cx - s * 0.7, -s], [cx + s * 0.8, 0], [cx - s * 0.7, s]), left = (cx) => T3([cx + s * 0.7, -s], [cx + s * 0.7, s], [cx - s * 0.8, 0]);
  if (k === 0) { T3([-s * 1.1, -s * 0.2], [s * 1.1, -s * 0.2], [0, s * 1.1]); box(-s * 1.1, -s * 1.0, s * 1.1, -s * 0.55); }   // ⏏ (위 = 안쪽)
  else if (k === 1) { left(-s * 0.75); left(s * 0.75); } else if (k === 2) right(0); else if (k === 3) { right(-s * 0.75); right(s * 0.75); }
  else if (k === 4) { box(-s * 0.85, -s, -s * 0.3, s); box(s * 0.3, -s, s * 0.85, s); } else box(-s * 0.85, -s * 0.85, s * 0.85, s * 0.85);
  const yc = FY - 0.016, sl = 0.17, nz = 1 / Math.hypot(1, sl), ny = -sl * nz, v = [];
  for (const [x, u] of tri) { const y = yc + u, z = -0.0510 + sl * (y - (FY - 0.0114)) + 0.00018; v.push(x, y, z, 0, ny, nz); } return new Float32Array(v); }
const keyX = (i) => T.KEY.x0 + (i === 5 ? 4 : i) * (T.KEY.w + T.KEY.gap) + T.KEY.w / 2;   /* 4번(PAUSE)은 없음, STOP이 그 자리 */

/* 스피커 출력 (형 12/12): 뒤에서 볼 때 왼쪽부터 R+ R- L+ L- */
const SPKZ = -0.012, SPK = { r: [[0.150, SPKZ], [0.125, SPKZ]], l: [[0.095, SPKZ], [0.070, SPKZ]] };
export class Tape2Renderer {
  constructor(base, tape1, cd1) { this.dayR = new DayRoom(base.gl, TAPE2.FLOOR, { phSee: true, lampB: 1.2, phLit: [-0.33, 0, 0.6, -0.35, 0.5] /* 형 12/19 '테이프 밤은 너가 알아서': 앞 왼쪽에서 비춰 앞판이 칙칙하지 않게 */, box: [TAPE2.X0, TAPE2.Y0, TAPE2.BOTTOM, TAPE2.X1, TAPE2.Y1, TAPE2.TOP], stone: [0.60, 0.595, 0.58] /* 형 12/19 '돌은 테이프의 책상 전체를 까는 걸로' */, ps: 41 / 35, dx: 0, fx: TAPE2.X1, fy: TAPE2.Y1 }); /* 형 12/16 'TAPE 무드 = 라디오처럼 햇살 거실': 램프·스피커·선은 그 자리 그대로 */
    this.base = base; this.t1 = tape1; this.cd1 = cd1; const gl = this.gl = base.gl, m = (d) => G.mesh(gl, d), L = G.lathe;
    const FY = this.FY = T.Y0 + T.INSET, PX0 = T.X0 + T.WOOD, PX1 = T.X1 - T.WOOD, PZ0 = T.BOTTOM + 0.004, PZ1 = T.TOP - T.WOOD, [bx0, bz0, bx1, bz1] = T.BAY;
    const foot = L([[0, T.FLOOR], [0.016, T.FLOOR], [0.018, T.FLOOR + 0.002], [0.018, T.BOTTOM + 0.001], [0, T.BOTTOM + 0.001]], 28);
    const PT = 0.003;   // 앞판 두께
    const jack = (r) => L([[r * 0.55, 0.0018], [r, 0.0018], [r, 0], [r * 0.55, 0]], 28), hole = (r) => L([[0, 0.0002], [r, 0.0002], [r, 0], [0, 0]], 24);
    this.m = {
      floor: m(G.box(-60, -60, T.FLOOR - 0.02, 60, 60, T.FLOOR)),
      feet: m(G.merge(...[[T.X0 + 0.035, T.Y0 + 0.035], [T.X1 - 0.035, T.Y0 + 0.035], [T.X0 + 0.035, T.Y1 - 0.035], [T.X1 - 0.035, T.Y1 - 0.035]].map(([x, y]) => [foot, [x, y, 0]]))),
      wood: m(G.merge(G.box(T.X0, T.Y0, PZ1, T.X1, T.Y1, T.TOP), G.box(T.X0, T.Y0, T.BOTTOM, PX0, T.Y1, PZ1), G.box(PX1, T.Y0, T.BOTTOM, T.X1, T.Y1, PZ1))),   /* 한 통처럼: 겹침·둥근 모서리 없이 딱 맞물려 이음매 선이 안 생기게 (형 2026-12-02 라인 모드) */   // 원목: 윗면 + 양옆 (참고 사진)
      chassis: m(G.merge(G.box(PX0, FY + 0.047, T.BOTTOM, PX1, T.Y1 - 0.005, PZ1), G.box(PX0, FY + PT, T.BOTTOM, PX1, FY + 0.047, T.BOTTOM + 0.004))),   /* 테이프 칸 뒤부터 (칸을 막지 않게) + 바닥판 */                                    // 속 철판 (검정)
      back: m(G.box(PX0, T.Y1 - 0.006, T.BOTTOM + 0.002, PX1, T.Y1 - 0.003, PZ1)),                           // 뒤판 (검정) — 나무 끝에서 3mm 들어감 (형 2026-12-02: 1.1cm → 5.5mm → 3mm) (형 2026-12-02: 뒤에서도 나무 두께가 보이게)
      panel: m((() => { const H = T.VU.map(([x, z]) => [x - T.VU_W - 0.004, z - T.VU_H - 0.004, x + T.VU_W + 0.004, z + T.VU_H + 0.004]), zA = H[0][1], zB = H[0][3];   // 미터 자리는 뚫림 (형 2026-12-02: 튀어나오지 말고 판 안으로 들어가게)
        return G.merge(G.box(PX0, FY, PZ0, bx0, FY + PT, PZ1), G.box(bx0, FY, bz1, bx1, FY + PT, PZ1), G.box(bx1, FY, PZ0, PX1, FY + PT, zA), G.box(bx1, FY, zB, PX1, FY + PT, PZ1), G.box(bx1, FY, zA, H[0][0], FY + PT, zB), G.box(H[0][2], FY, zA, H[1][0], FY + PT, zB), G.box(H[1][2], FY, zA, PX1, FY + PT, zB)); })()),   // 은색 앞판 (테이프 칸·건반 자리만 비움)
      keyBed: m(G.box(bx0 - 0.003, FY - 0.0006, PZ0, bx1 + 0.003, FY + PT, bz0)),                          // 건반 둘레 검은 띠
      bay: m(G.merge(G.box(bx0, FY + PT, bz0, bx1, FY + 0.046, bz0 + 0.0008), G.box(bx0, FY + PT, bz1 - 0.0008, bx1, FY + 0.046, bz1), G.box(bx0, FY + PT, bz0, bx0 + 0.0008, FY + 0.046, bz1), G.box(bx1 - 0.0008, FY + PT, bz0, bx1, FY + 0.046, bz1), G.box(bx0, FY + 0.045, bz0, bx1, FY + 0.046, bz1))),   // 테이프 칸 속 (검정)
      holder: m((() => { const x0 = bx0 + 0.0015, x1 = bx1 - 0.0015, z0 = bz0 + 0.0015, z1 = bz1 - 0.0015 /* 위 틈 = 좌우 틈 1.5mm (형 2026-12-02) */, cx = T.CAS_C[0], ch = T.CAS_W * 0.64 / 2, w0 = cx - T.CAS_W / 2 + 0.001, w1 = cx + T.CAS_W / 2 - 0.001, wz0 = T.CAS_C[1] - ch + 0.001, wz1 = T.CAS_C[1] + ch - 0.001, y0 = FY + 0.0005, y1 = FY + 0.0035;
        return G.merge(G.box(x0, y0, z0, x1, y1, wz0), G.box(x0, y0, wz0, w0, y1, wz1), G.box(w1, y0, wz0, x1, y1, wz1), G.rbox(x0, y0 - 0.0015, x1, y1, wz1, z1, 0.0010, 0.0004)); })()),   // 카세트 받침: 창 = 카세트 테두리에 딱 맞춤 (형 2026-12-02: 칸이 안 맞음) — 아래 띠(글자) · 양옆 기둥 · 위 턱
      holderBack: m(G.box(bx0 + 0.006, FY + 0.016, bz0 + 0.002, bx1 - 0.006, FY + 0.0175, bz0 + 0.020)),       // 받침 안 카세트가 얹히는 바닥판
      casBody: m(G.box(-0.5, 0.0004, -0.5, 0.5, 0.010, 0.5)),                                                // 카세트 몸통 (그릴 때 크기 맞춤)
      casFace: m(frontQuad(TAPE.CAS[0], TAPE.CAS[1], TAPE.CAS[2], TAPE.CAS[3], 0)),                          // 카세트 앞면 그림 (TAPE 1 좌표)
      keyIcon: [0, 1, 2, 3, 4, 5].map((k) => m(keyIcon(k, FY))),
      key: m((() => { const y = FY, nose = Array.from({ length: 7 }, (_, k) => { const a = Math.PI / 2 + Math.PI * k / 6; return [y - 0.0208 + 0.0014 * Math.cos(a), -0.0552 + 0.0026 * Math.sin(a)]; });   // 앞코: 작고 둥글게
        const P = [[y + 0.004, -0.0405], [y - 0.0114, -0.0510], ...nose, [y - 0.0200, -0.0578], [y + 0.004, -0.0540]];   /* 옆모습 (형 2026-12-02 그림): 뒤는 높고 가파르게 내려오다 꺾여서 완만하게 → 작은 둥근 코, 밑면은 앞으로 살짝 내려감 */
        return extrudeX(P.slice().reverse(), -T.KEY.w / 2, T.KEY.w / 2); })()),
      lever: m(G.merge(L([[0, 0], [0.0055, 0], [0.0055, 0.003], [0, 0.003]], 28), L([[0, 0.003], [0.0022, 0.003], [0.0019, 0.016], [0.0028, 0.017], [0.0028, 0.020], [0, 0.0205]], 24))),   // 전원 레버 (둥근 받침 + 막대)
      toggle: m(G.merge(L([[0, 0], [0.0042, 0], [0.0042, 0.0025], [0, 0.0025]], 24), L([[0, 0.0025], [0.0016, 0.0025], [0.0014, 0.011], [0.0021, 0.012], [0.0021, 0.014], [0, 0.0143]], 20))),
      sel: m(L([[0, 0], [T.SEL_R, 0], [T.SEL_R, 0.011], [T.SEL_R - 0.0012, 0.012], [0, 0.012]], 48)),
      selDot: m(G.box(-0.0006, T.SEL_R - 0.004, 0.012, 0.0006, T.SEL_R - 0.0012, 0.0123)),
      knobSkirt: m(L([[0, 0], [T.KNOB_R + 0.004, 0], [T.KNOB_R + 0.004, 0.003], [T.KNOB_R, 0.0035], [0, 0.0035]], 72)),
      knob: m(L([[0, 0.003], [T.KNOB_R, 0.003], [T.KNOB_R, T.KNOB_D - 0.0015], [T.KNOB_R - 0.0015, T.KNOB_D], [0, T.KNOB_D]], 72)),
      knobDot: m(G.box(-0.0012, T.KNOB_R - 0.0062, T.KNOB_D, 0.0012, T.KNOB_R - 0.0018, T.KNOB_D + 0.0004)), /* 형 2026-12-06: 위치가 보이게 조금 크게 */
      jacks: m(G.merge(...[T.PHONES] /* MIC 잭 뺌 (형 2026-12-02) */.map(([x, z]) => toFront(jack(0.0052), x, FY - 0.0002, z)))),
      jackHoles: m(G.merge(...[T.PHONES] /* MIC 잭 뺌 (형 2026-12-02) */.map(([x, z]) => toFront(hole(0.0030), x, FY - 0.0003, z)))),
      vuFrame: m(G.merge(...T.VU.map(([x, z]) => { const a = x - T.VU_W - 0.004, b = x + T.VU_W + 0.004, c = z - T.VU_H - 0.004, d = z + T.VU_H + 0.004, y0 = FY, y1 = FY + 0.006; return G.merge(G.box(a, y0, c, b, y1, c + 0.0006), G.box(a, y0, d - 0.0006, b, y1, d), G.box(a, y0, c, a + 0.0006, y1, d), G.box(b - 0.0006, y0, c, b, y1, d), G.box(a, y1, c, b, y1 + 0.001, d)); }))),   // 판 안으로 6mm 파인 은색 홈 (벽 넷 + 바닥)
      vuWell: m(G.merge(...T.VU.map(([x, z]) => G.box(x - T.VU_W - 0.004, FY + 0.0056, z - T.VU_H - 0.004, x + T.VU_W + 0.004, FY + 0.0058, z + T.VU_H + 0.004)))),   // 검은 속테 (홈 바닥)
      vuFace: T.VU.map(([x, z]) => m(frontQuad(x - T.VU_W, z - T.VU_H, x + T.VU_W, z + T.VU_H, FY + 0.0055))),
      vuGlass: m(G.merge(...T.VU.map(([x, z]) => frontQuad(x - T.VU_W - 0.001, z - T.VU_H - 0.001, x + T.VU_W + 0.001, z + T.VU_H + 0.001, FY + 0.0015)))),
      recLed: m(toFront(L([[0, 0.0006], [0.0012, 0.0006], [0.0012, 0], [0, 0]], 16), (T.VU[0][0] + T.VU[1][0]) / 2, FY - 0.0002, T.VU[0][1])),
      print: m(frontQuad(PX0, PZ0, PX1, PZ1, FY - 0.00015)),
      keyPrint: m(frontQuad(bx0 + 0.0015, bz0 + 0.003, bx1 - 0.0015, bz0 + 0.0175, FY + 0.0003)),   // 받침 아래 띠에 찍은 글자 (받침과 같이 움직임)
      ...(() => { // 뒷면 (참고 사진): 검은 판 · 가운데 단자판(LINE IN · LINE OUT · DIN) · 이름판 자리 · 전원선은 고무 부싱에서 바닥으로
        const BY = T.Y1 - 0.003, ring = (r0, r1, h) => L([[r0, h], [r1, h], [r1, 0], [r0, 0]], 32), disc = (r, h) => L([[0, h], [r, h], [r, 0], [0, 0]], 28), B = (d, x, z) => toBack(d, x, BY, z);
        const rca = (x, z) => B(L([[0.0036, 0.006], [0.0036, 0.009], [0.0044, 0.009], [0.0046, 0.0085], [0.0046, 0.0015], [0.0058, 0.0015], [0.0058, 0], [0.0036, 0]], 32), x, z);
        const RC = [[0.028, 0.008], [0.028, -0.016], [-0.002, 0.008], [-0.002, -0.016]];   // 뒤에서 볼 때 왼쪽(+x) = LINE IN, 오른쪽 = LINE OUT · 위 R(빨강), 아래 L(흰) (형 12/12)
        const DIN = [0.013, -0.004], X = -0.150, Z = -0.040, F = T.FLOOR + 0.0026, P0 = [X, BY + 0.002, Z], C1 = [X, BY + 0.030, Z + 0.002], C2 = [X - 0.004, BY + 0.040, F], P1 = [X - 0.012, BY + 0.085, F], p = [];
        for (let i = 0; i <= 24; i++) { const t = i / 24, u = 1 - t; p.push([0, 1, 2].map((k) => u * u * u * P0[k] + 3 * u * u * t * C1[k] + 3 * u * t * t * C2[k] + t * t * t * P1[k])); }
        /* 바닥 위 꼬리는 짧게: 바닥 없는 스킨·아이폰에서 기기 뒤 허공에 긴 선이 떠 보이던 오류 (형 2026-12-08) */ for (let i = 1; i <= 2; i++) p.push([X - 0.012 - 0.018 * Math.sin(i * 0.35) * Math.min(1, i / 6), BY + 0.085 + i * 0.03, F]);
        const SP = { red: [], blk: [], gold: [], hole: [] }; for (const q of [SPK.r, SPK.l]) q.forEach(([x, z], i) => { const P = bindPost(); for (const d of P.ins) (i ? SP.blk : SP.red).push(B(d, x, z)); for (const d of P.gold) SP.gold.push(B(d, x, z)); for (const d of P.hole) SP.hole.push(B(d, x, z)); });
        return {
          bSpR: m(G.merge(...SP.red)), bSpK: m(G.merge(...SP.blk)), bSpG: m(G.merge(...SP.gold)), bSpH: m(G.merge(...SP.hole)),
          bRca: m(G.merge(...RC.map(([x, z]) => rca(x, z)))), bRcaHole: m(G.merge(...RC.map(([x, z]) => B(disc(0.0016, 0.0091), x, z)))),
          bInsW: m(G.merge(...RC.filter((r, i) => i % 2 === 1).map(([x, z]) => B(ring(0.0018, 0.0036, 0.00895), x, z)))), bInsR: m(G.merge(...RC.filter((r, i) => i % 2 === 0).map(([x, z]) => B(ring(0.0018, 0.0036, 0.00895), x, z)))),
          bDin: m(G.merge(B(ring(0.0072, 0.0090, 0.0025), DIN[0], DIN[1]), B(disc(0.0072, 0.0010), DIN[0], DIN[1]))), bDinPins: m(G.merge(...[0, 1, 2, 3, 4].map((i) => { const a = Math.PI * (0.15 + 0.175 * i); return B(disc(0.0008, 0.0016), DIN[0] + 0.0045 * Math.cos(a), DIN[1] + 0.0045 * Math.sin(a)); }))),
          bScrews: m(G.merge(...[[0.040, 0.016], [-0.014, 0.016], [0.040, -0.024], [-0.014, -0.024], [0.178, 0.054], [-0.178, 0.054], [0.178, -0.052], [-0.178, -0.052]].map(([x, z]) => B(L([[0, 0.0010], [0.0022, 0.0009], [0.0030, 0.0004], [0.0032, 0], [0, 0]], 20), x, z)))),
          bGrom: m(B(L([[0.0030, 0.0045], [0.0052, 0.0045], [0.0068, 0.0015], [0.0068, 0], [0.0030, 0]], 32), X, Z)), bCord: m(G.tube(p, 0.0026, 14)), bCordL: m(G.tube([...p.slice(0, 25), ...Array.from({ length: 22 }, (_, i) => [X - 0.012 - 0.07 * Math.sin((i + 1) * 0.11), BY + 0.085 + (i + 1) * 0.03, F])], 0.0026, 14)),   /* 형 12/16 '전원선 없당': 무드(바닥 있음)에서만, 뒤로 길게 */
          bPrint: m((() => { const n = [0, 1, 0], y = BY + 0.0004, x0 = PX1, x1 = PX0, z0 = T.BOTTOM + 0.004, z1 = PZ1; return new Float32Array([x0, y, z0, ...n, x1, y, z0, ...n, x1, y, z1, ...n, x0, y, z0, ...n, x1, y, z1, ...n, x0, y, z1, ...n]); })()),
        }; })(),
    };
    /* 카세트 케이스 (형 2026-12-07 테이프 꾸미기 4): 바닥에 눕힌 실제 크기 노렐코 케이스 110×70×17mm.
       층: 투명 뚜껑 → 속지(J카드) 앞면 = 앨범 표지 → 속지 등(경첩 쪽 긴 벽) → 안의 카세트(고른 껍데기 색) → 투명 바닥.
       투명 플라스틱은 CD 쥬얼케이스처럼 색 없이 반사만 더함(_caseClear) */
    { const L = 0.0550, W = 0.0350, H = 0.0170, t = 0.0012;
      this.tc = {
        cas: m(G.box(-0.0500, -0.0315, 0.0016, 0.0500, 0.0315, 0.0136)),   /* 안의 카세트 100×63×12mm */
        win: m(G.box(-0.0150, -0.0080, 0.01361, 0.0150, 0.0080, 0.01366)),   /* 카세트 가운데 창 자리 (위에선 속지에 가려짐, 옆 틈으로만 살짝) */
        spine: m(G.box(-0.0520, -W + t, 0.0014, 0.0520, -W + t + 0.0007, H - t - 0.0004)),   /* 속지 등: 경첩 쪽 긴 벽 안쪽에 선 종이 */
        flap: m(G.box(-0.0520, -W + t, 0.0010, 0.0520, W - 0.0060, 0.0014)),   /* 속지 뒷날개: 카세트 밑 */
        shell: m(G.merge(G.box(-L, -W, H - t, L, W, H), G.box(-L, -W, 0, L, W, t), G.box(-L, -W, t, -L + t, W, H - t), G.box(L - t, -W, t, L, W, H - t), G.box(-L + t, W - t, t, L - t, W, H - t), G.box(-L + t, -W, t, L - t, -W + t, H - t))),   /* 바깥 투명 껍데기: 뚜껑·바닥·네 벽 */
        /* 형 12/20 '케이스는 대부분 투명, 흰 옆면은 없는 제품' (사진): 벽은 비우고 모서리 선만. 예전 edge는 옆면을 회색 판으로 막아 햇빛에 하얗게 떴음 */
        rim: m(G.merge(...[[H - 0.0007, H + 0.0001], [0, 0.0007]].flatMap(([a, b]) => [G.box(-L, -W, a, L, -W + 0.0007, b), G.box(-L, W - 0.0007, a, L, W, b), G.box(-L, -W, a, -L + 0.0007, W, b), G.box(L - 0.0007, -W, a, L, W, b)]), ...[[-L, -W], [L - 0.0008, -W], [-L, W - 0.0008], [L - 0.0008, W - 0.0008]].map(([x, y]) => G.box(x, y, 0.0007, x + 0.0008, y + 0.0008, H - 0.0007)))),
        wall: m(G.merge(G.box(-L, -W, 0.0007, -L + 0.0004, W, H - 0.0007), G.box(L - 0.0004, -W, 0.0007, L, W, H - 0.0007), G.box(-L, W - 0.0004, 0.0007, L, W, H - 0.0007), G.box(-L, -W, 0.0007, L, -W + 0.0004, H - 0.0007))),   /* 네 옆벽: 아주 옅은 플라스틱 기운만 */
        hinge: m(G.merge(G.box(-L, -W - 0.0012, H - 0.0030, -L + 0.0080, -W, H - 0.0002), G.box(L - 0.0080, -W - 0.0012, H - 0.0030, L, -W, H - 0.0002))),   /* 경첩 귀 둘 */
        shade: m(G.box(-L + 0.001, -W + 0.001, 0.00005, L - 0.001, W - 0.001, 0.0002)),   /* 케이스 밑 바닥 그늘 */
      }; }
    this.tex = { print: gl.createTexture(), keyPrint: gl.createTexture(), rear: gl.createTexture(), cnt: gl.createTexture(), vu: [gl.createTexture(), gl.createTexture()], vuL: [gl.createTexture(), gl.createTexture()], jcard: gl.createTexture() };
    const font = (x, mm, w, PPM) => { x.font = w + ' ' + Math.round(mm * 0.001 * PPM) + 'px "Helvetica Neue", Helvetica, Pretendard, sans-serif'; };
    { // 앞판 인쇄 (상표 없음): 왼쪽 이름 · POWER · PHONES · 미터 LEFT/RIGHT · TAPE · NR · INPUT · VOLUME 눈금 0~10 · MIC
      const PPM = 6000, c = document.createElement('canvas'); c.width = Math.round((PX1 - PX0) * PPM); c.height = Math.round((PZ1 - PZ0) * PPM); const x = c.getContext('2d');
      const P = (wx, wz) => [(wx - PX0) * PPM, (PZ1 - wz) * PPM], t = (s, wx, wz, mm = 2.2, w = 500, al = 'center') => { font(x, mm * 1.45, w, PPM); /* 옛날 기기라 글자 크게 (형 2026-12-02) */ x.textAlign = al; const [px, py] = P(wx, wz); x.fillText(s, px, py); };
      x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.textBaseline = 'middle'; try { x.letterSpacing = '3px'; } catch (e) {}
      t('STEREO', -0.158, 0.042, 2.4); t('CASSETTE DECK', -0.158, 0.036, 2.4); t('POWER', -0.158, 0.017, 2.0); t('ON', -0.166, 0.010, 1.6, 400); t('OFF', -0.166, -0.004, 1.6, 400); t('PHONES', -0.158, -0.023, 2.0);
      t('LEFT', T.VU[0][0], 0.0585, 1.9); t('RIGHT', T.VU[1][0], 0.0585, 1.9);
      t('TAPE', T.SEL[0], -0.010, 1.8); t('NORMAL', T.SEL[0] - 0.012, -0.016, 1.3, 400); t('CrO2', T.SEL[0] + 0.012, -0.016, 1.3, 400);
      t('NR', T.TOG[0][0], -0.012, 1.8); t('OFF', T.TOG[0][0] + 0.0065, -0.024, 1.3, 400); t('ON', T.TOG[0][0] + 0.0065, -0.032, 1.3, 400);
      t('INPUT', T.TOG[1][0], -0.012, 1.8); t('LINE', T.TOG[1][0] + 0.0075, -0.024, 1.3, 400); t('MIC', T.TOG[1][0] + 0.0075, -0.032, 1.3, 400);
      t('VOLUME', T.KNOB[0], 0.0035, 2.0);
      for (let i = 0; i <= 20; i++) { const a = -Math.PI / 2 - i / 20 * 5 / 3 * Math.PI, c = Math.cos(a), sn = Math.sin(a), r0 = T.KNOB_R + 0.0050, r1 = T.KNOB_R + (i % 2 ? 0.0063 : 0.0072); const [p0, q0] = P(T.KNOB[0] + r0 * c, T.KNOB[1] + r0 * sn), [p1, q1] = P(T.KNOB[0] + r1 * c, T.KNOB[1] + r1 * sn); x.lineWidth = i % 2 ? 2 : 3; x.beginPath(); x.moveTo(p0, q0); x.lineTo(p1, q1); x.stroke();   /* 눈금: 노브 둘레에 일정하게 (형 2026-12-02: 숫자만 애매하게 떠 있음) */
        if (i % 2 === 0) { const r = T.KNOB_R + 0.0095; t(String(i / 2), T.KNOB[0] + r * c, T.KNOB[1] + r * sn, 1.35, 500); } }   // 6시(0) → 4시(10)
      
      this._printCanvas = c; }
    { // 받침 아래 띠: REC ◀◀ ▶ ▶▶ ❚❚ ■ (참고 사진처럼 글자 + 기호)
      const PPM = 8000, w = T.BAY[2] - T.BAY[0] - 0.003, h = 0.0145, c = document.createElement('canvas'); c.width = Math.round(w * PPM); c.height = Math.round(h * PPM); const x = c.getContext('2d');
      x.textAlign = 'center'; x.textBaseline = 'middle'; try { x.letterSpacing = '1px'; } catch (e) {}
      ['EJECT', 'REWIND', 'PLAY', 'FF', 'PAUSE', 'STOP'].forEach((a, i) => { if (i === 4) return; const cx = (keyX(i) - (T.BAY[0] + 0.0015)) * PPM; x.fillStyle = '#fff'; font(x, 2.4, 600, PPM); x.fillText(a, cx, h * 0.5 * PPM); });   /* 기기엔 글자만 (기호는 건반에) */
      this._keyCanvas = c; }
    { // 뒷면 인쇄 (뒤에서 볼 때 왼쪽 = +x)
      const PPM = 7000, x0 = PX1, x1 = PX0, z0 = T.BOTTOM + 0.004, z1 = PZ1, c = document.createElement('canvas'); c.width = Math.round((x0 - x1) * PPM); c.height = Math.round((z1 - z0) * PPM); const x = c.getContext('2d');
      const P = (wx, wz) => [(x0 - wx) * PPM, (z1 - wz) * PPM], t = (s, wx, wz, mm = 1.8, w = 600) => { font(x, mm, w, PPM); const [px, py] = P(wx, wz); x.fillText(s, px, py); };
      x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; try { x.letterSpacing = '4px'; } catch (e) {}
      { const [a, b] = P(0.046, 0.028), [cc, d] = P(-0.020, -0.034); x.lineWidth = 3; x.beginPath(); x.roundRect(a, b, cc - a, d - b, 18); x.stroke(); }
      t('LINE IN', 0.028, 0.022); t('(REC)', 0.028, 0.0175, 1.4, 400); t('LINE OUT', -0.002, 0.022); t('(PLAY)', -0.002, 0.0175, 1.4, 400); t('R', 0.040, 0.008, 1.8); t('L', 0.040, -0.016, 1.8); t('REC/PLAY (DIN)', 0.013, -0.028, 1.4, 400);
      { const [a, b] = P(0.175, 0.050), [cc, d] = P(0.120, 0.026); x.lineWidth = 3; x.strokeRect(a, b, cc - a, d - b); } t('STEREO CASSETTE DECK', 0.1475, 0.044, 1.5); t('AC 220V ~ 60Hz  18W', 0.1475, 0.037, 1.3, 400); t('DESIGNED IN SEOUL', 0.1475, 0.031, 1.3, 400);
      { const [a, b] = P(0.166, 0.014), [cc, d] = P(0.054, -0.034); x.lineWidth = 3; x.beginPath(); x.roundRect(a, b, cc - a, d - b, 18); x.stroke(); } t('SPEAKERS', 0.110, 0.0085); for (const q of [SPK.r, SPK.l]) { t('+', q[0][0], 0.0005, 2.2); t('\u2212', q[1][0], 0.0005, 2.2); } t('R', 0.1375, -0.0255); t('L', 0.0825, -0.0255); t('6\u201316 \u03A9', 0.110, -0.0295, 1.3, 400);
      t('CAUTION', -0.085, -0.010, 2.0); t('RISK OF ELECTRIC SHOCK', -0.085, -0.017, 1.4, 400); t('DO NOT OPEN', -0.085, -0.023, 1.4, 400);
      this._rearCanvas = c; }
    { // VU 미터 판: 뒤에서 불 켜진 크림색 판 · 검은 눈금 · 오른쪽 빨간 구간 (참고 사진)
      const W = 560, Hh = Math.round(560 * T.VU_H / T.VU_W), c = document.createElement('canvas'); c.width = W; c.height = Hh; const x = c.getContext('2d');
      const g = x.createRadialGradient(W / 2, Hh * 0.9, 20, W / 2, Hh * 0.8, W * 0.7); g.addColorStop(0, '#f7ecc8'); g.addColorStop(1, '#cdb987'); x.fillStyle = g; x.fillRect(0, 0, W, Hh);
      const cx = W / 2, cy = Hh * 1.3, R = Hh * 1.02, a0 = -Math.PI / 2 - 0.62, a1 = -Math.PI / 2 + 0.62, ang = (u) => a0 + (a1 - a0) * u;
      x.lineWidth = 3; x.strokeStyle = '#1e1a10'; x.beginPath(); x.arc(cx, cy, R, a0, ang(0.72)); x.stroke(); x.strokeStyle = '#a8180e'; x.lineWidth = 6; x.beginPath(); x.arc(cx, cy, R, ang(0.72), a1); x.stroke();
      const marks = [['20', 0], ['10', 0.22], ['7', 0.34], ['5', 0.45], ['3', 0.57], ['0', 0.72], ['1', 0.8], ['3', 1]];
      x.font = '600 ' + Math.round(Hh * 0.10) + 'px "Helvetica Neue", Helvetica, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      for (const [s, u] of marks) { const a = ang(u), red = u >= 0.72; x.strokeStyle = x.fillStyle = red ? '#a8180e' : '#1e1a10'; x.lineWidth = 3; x.beginPath(); x.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); x.lineTo(cx + Math.cos(a) * (R + Hh * 0.07), cy + Math.sin(a) * (R + Hh * 0.07)); x.stroke(); x.fillText(s, cx + Math.cos(a) * (R + Hh * 0.16), cy + Math.sin(a) * (R + Hh * 0.16)); }
      x.fillStyle = '#1e1a10'; x.font = '700 ' + Math.round(Hh * 0.15) + 'px "Helvetica Neue", Helvetica, sans-serif'; x.fillText('VU', cx, Hh * 0.68);
      this._vuGeo = { cx, cy, R, Hh, ang }; this._vuBase = c; this._vuCv = [0, 1].map(() => Object.assign(document.createElement('canvas'), { width: W, height: Hh })); this._vuPrev = [-1, -1];
      const lb = document.createElement('canvas'); lb.width = W; lb.height = Hh; const y = lb.getContext('2d'); y.strokeStyle = y.fillStyle = '#fff'; y.lineWidth = 3;   // 선만 모드
      y.strokeRect(2, 2, W - 4, Hh - 4); y.beginPath(); y.arc(cx, cy, R, a0, a1); y.stroke(); y.font = x.font; y.textAlign = 'center'; y.textBaseline = 'middle'; y.fillText('VU', cx, Hh * 0.68);
      this._vuLineBase = lb; this._vuLnCv = [0, 1].map(() => Object.assign(document.createElement('canvas'), { width: W, height: Hh })); this._vuLnPrev = [-1, -1]; }
    this.cc = Object.assign(document.createElement('canvas'), { width: 360, height: Math.round(360 * (T.CNT[3] - T.CNT[1]) / (T.CNT[2] - T.CNT[0])) }); this._cntKey = '';
  }
  // 누르는 자리들 (listen.js가 화면 좌표로 바꿔 씀)
  keyPos(i) { return [keyX(i), this.FY - 0.016, -0.052]; }
  selPos() { return [T.SEL[0], this.FY - 0.010, T.SEL[1]]; }
  togPos(i) { return [T.TOG[i][0], this.FY - 0.010, T.TOG[i][1]]; }
  pwrPos() { return [T.PWR[0], this.FY - 0.010, T.PWR[1]]; }
  knobPos() { return [T.KNOB[0], this.FY - T.KNOB_D, T.KNOB[1]]; }
  doorQuad(kind) { const [bx0, bz0, bx1, bz1] = T.BAY, M = kind === 'win' && this._Cm ? this._Cm : (this._D || G.ident()), y = kind === 'win' ? 0 : this.FY - 0.001;
    const r = kind === 'win' ? TAPE.CAS : [bx0, bz0, bx1, bz1];
    return [[r[0], r[3]], [r[2], r[3]], [r[2], r[1]], [r[0], r[1]]].map(([x, z]) => [M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]]); }
  _counter(n) { const s = String(Math.max(0, Math.floor(n)) % 1000).padStart(3, '0'); if (s === this._cntKey) return; this._cntKey = s; const c = this.cc, x = c.getContext('2d'), W = c.width, H = c.height;
    x.fillStyle = '#0b0b0b'; x.fillRect(0, 0, W, H); x.font = '600 ' + Math.round(H * 0.72) + 'px "Helvetica Neue", Helvetica, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let i = 0; i < 3; i++) { const cx = W * (0.22 + i * 0.28); x.fillStyle = '#e8e4da'; x.fillRect(cx - W * 0.11, H * 0.1, W * 0.22, H * 0.8); x.fillStyle = '#111'; x.fillText(s[i], cx, H * 0.54); }
    this._cntDirty = true; }

  // st: door 0..1, lift 0..1, q (테이프 진행), spinL/R, press (건반 0~5), knob, vu [L,R], power, finish, toon, camera fields
  /* J카드(속지) 앞면 그림: 표지 평균 색의 종이 + 오른쪽 정사각 표지 + 왼쪽 곡명·연주자 (CD 슬리브와 같은 방식) */
  _jcard() { const t1 = this.t1, img = t1.img, key = [!!img, t1.title, t1.artist, img && img.src, t1.lstyle === 'stereo'].join('|'); if (key === this._jcKey) return this._jcOk; this._jcKey = key; this._jcOk = false; if (!img) return false;
    const W = 1000, H = 660, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    let r = 61, g = 58, b = 56; try { const q = document.createElement('canvas'); q.width = q.height = 16; const qx = q.getContext('2d'); qx.drawImage(img, 0, 0, 16, 16); const d = qx.getImageData(0, 0, 16, 16).data; r = g = b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } r /= 256; g /= 256; b /= 256; } catch (e) { return false; }
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0; if (mx !== mn) { const dd = mx - mn; h = mx === r ? ((g - b) / dd) % 6 : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4; h *= 60; if (h < 0) h += 360; }
    const sat = mx ? Math.min(0.55, Math.max(0.30, (mx - mn) / mx * 1.2)) : 0.3; x.fillStyle = 'hsl(' + h.toFixed(0) + ',' + (sat * 100).toFixed(0) + '%,18%)'; x.fillRect(0, 0, W, H); { const q = document.createElement('canvas'); q.width = q.height = 1; const qx = q.getContext('2d'); qx.fillStyle = x.fillStyle; qx.fillRect(0, 0, 1, 1); const d = qx.getImageData(0, 0, 1, 1).data; this._jcBg = [d[0], d[1], d[2]].map((v) => Math.pow(v / 255, 2.2) * 0.75); }   /* 속지 등 색 = 앞면 종이 색 */   /* 어두운 종이 → 글자는 흰색 */
    const sb = t1.lstyle === 'stereo' ? 78 : 0; if (sb) stereoBand(x, 0, 0, W, sb, t1.title);   /* 라벨이 '스테레오 띠'면 속지 위에도 같은 띠 (형 2026-12-07) */
    const cs = H - 60 - sb, cx0 = W - cs - 30, cy0 = 30 + sb, w = img.naturalWidth || img.width, hh = img.naturalHeight || img.height, n = Math.min(w, hh); try { x.drawImage(img, (w - n) / 2, (hh - n) / 2, n, n, cx0, cy0, cs, cs); } catch (e) {}
    const tx = 34, mw = cx0 - tx - 26, wrap = (s, font, max) => { x.font = font; const out = []; let line = ''; for (const wd of String(s || '').split(/\s+/)) { const tryL = line ? line + ' ' + wd : wd; if (x.measureText(tryL).width > mw && line) { out.push(line); line = wd; if (out.length === max) break; } else line = tryL; } if (out.length < max && line) out.push(line); return out; };
    const wrapCut = (s, font, max, nm) => wrap(cutTo(s, (q) => wrap(q, font, max).join(' ').length >= q.split(/\s+/).join(' ').length, nm), font, max);   /* 줄 수를 넘치면 곡·이름 단위로 딱 끊음 (형 12/19) */
    x.fillStyle = 'rgba(255,255,255,.95)'; x.textBaseline = 'top'; let y = 44 + sb; for (const ln of wrapCut(spineTitle(t1.title), '700 40px Georgia, "Times New Roman", serif', 6)) { x.fillText(ln, tx, y); y += 50; }
    x.fillStyle = 'rgba(255,255,255,.7)'; y += 14; for (const ln of wrapCut(t1.artist, '400 30px "Helvetica Neue", Helvetica, Arial, sans-serif', 3, true)) { x.fillText(ln, tx, y); y += 38; }
    x.fillStyle = 'rgba(255,255,255,.45)'; x.font = '600 24px "Helvetica Neue", Helvetica, Arial, sans-serif'; x.fillText('STEREO  ·  C-60', tx, H - 64);
    const sq = document.createElement('canvas'); sq.width = sq.height = 1024; sq.getContext('2d').drawImage(c, 0, 0, 1024, 1024);   /* 셰이더는 윗면 전체에 그림을 펴므로 정사각으로 올려도 비율은 상자 모양대로 */
    this.cd1._upload(this.tex.jcard, sq); this._jcOk = true; return true; }
  _caseP(st) { return G.chain(G.T(st.caseAt ? st.caseAt[0] : -0.303, st.caseAt ? st.caseAt[1] : -0.045, TAPE2.FLOOR + 0.0002), G.Rz(0.30), (() => { const q = G.ident(); q[0] = q[5] = q[10] = 1.1; return q; })()); }   /* 실제 크기에서 10% 크게 (형 2026-12-07) */
  _caseItems(st, off) { const base = this.base; if (!st.jacket || !base.jkOn) return []; const P = this._caseP(st), tc = this.tc, sh = TAPE_SHELL[this.t1.shell || 'black'];
    const cc = sh && sh[0] === 'clear' ? [0.30, 0.31, 0.33] /* 투명 껍데기 = 옅은 회색빛 */ : sh ? sh[0].match(/\w\w/g).map((v) => Math.pow(parseInt(v, 16) / 255, 2.2) * 0.8) : [0.03, 0.03, 0.032];   /* 안의 카세트 = 데크에 든 카세트와 같은 껍데기 색 */
    return [[tc.shade, P, [0.010, 0.010, 0.011], 0.6, 0, 0, off], [tc.flap, P, [0.05, 0.05, 0.05], 0.7, 0, 0, off], [tc.cas, P, cc, 0.45, 0, 0, off, [0.3, 0.5]], [tc.spine, P, (this._jcard() && this._jcBg) || [0.03, 0.03, 0.03], 0.7, 0, 0, off], [tc.win, P, [0.006, 0.006, 0.007], 0.3, 0, 0, off],
      'jcard']; }
  _drawJcard(st, u) { const base = this.base, gl = this.gl, ok = this._jcard(); /* 속지 앞면: 뚜껑 바로 아래 */ gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, ok ? this.tex.jcard : base.tex.jk); gl.uniform1i(u.uJk, 7);
        gl.uniformMatrix4fv(u.uM, false, G.chain(this._caseP(st), G.T(0.0015, 0.0010, 0.0150), (() => { const q = G.ident(); q[0] = 0.1030 / 0.314; q[5] = 0.0660 / 0.314; q[10] = 0.25; return q; })())); gl.uniform3fv(u.uCol, [0.5, 0.5, 0.5]); gl.uniform3fv(u.uEmis, [0, 0, 0]); gl.uniform1f(u.uRough, 0.6); gl.uniform1f(u.uMetal, 0); gl.uniform1i(u.uMode, 9); gl.uniform1f(u.uCoat, 0); gl.uniform1f(u.uAmb, 0);
        gl.bindVertexArray(base.jacket.vao); gl.drawArrays(gl.TRIANGLES, 0, base.jacket.count); gl.bindTexture(gl.TEXTURE_2D, base.tex.jk); gl.activeTexture(gl.TEXTURE3); }   /* TAPE 1 무드도 같이 씀 (형 12/12) */
  _caseClear(st, common) { const base = this.base, gl = this.gl; if (!st.jacket || !base.jkOn || st.toon) return; const P = this._caseP(st), u = base.std.u; gl.useProgram(base.std.p); common(u);
    const put = (mesh, col, ro, coat) => { gl.uniformMatrix4fv(u.uM, false, P); gl.uniform3fv(u.uCol, col); gl.uniform3fv(u.uEmis, [0, 0, 0]); gl.uniform1f(u.uRough, ro); gl.uniform1f(u.uMetal, 0); gl.uniform1i(u.uMode, 0); gl.uniform1f(u.uCoat, coat); gl.uniform1f(u.uAmb, 0.2); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count); }, K = window.__tcK || [0.07, 0.34, 0.12];
    gl.enable(gl.BLEND); gl.depthMask(false); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);   /* 벽·모서리·경첩 귀: 뒤가 비치는 반투명 (밝은 방에서도 하얗게 안 뜸) */
    for (const [mesh, k] of [[this.tc.wall, K[0]], [this.tc.hinge, K[1] * 0.7], [this.tc.rim, K[1]]]) { gl.blendColor(0, 0, 0, k); put(mesh, [0.55, 0.56, 0.58], 0.25, 0); }
    gl.blendFunc(gl.CONSTANT_COLOR, gl.ONE); gl.blendColor(K[2], K[2], K[2], 1); put(this.tc.shell, [0.004, 0.004, 0.005], 0.03, 1.0);   /* 뚜껑 반사: 약하게 (표지가 바래지 않게) */
    gl.depthMask(true); gl.disable(gl.BLEND); }
  draw(st) { this.base.mirror(this, st, this.m.floor);   /* 바닥 흐린 반사 (형 12/12) */
    const base = this.base, gl = this.gl, c = base.canvas, m = this.m, I = G.ident(), cd = this.cd1, t1 = this.t1, FY = this.FY;
    const dpr = window.__apLite ? 1 : Math.min(2, window.__ss || window.devicePixelRatio || 1), w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const pn = st.pan || [0, 0], cam = base.camera({ ...st, zoom: 0, al: 3, at: [pn[0], pn[1], 0.005] });
    const off = [0, 0, 0], lit = st.power === false ? 0 : 1, toon = +(st.toon || 0), black = st.finish === 'grey';
    const gold = st.finish === 'cream' || st.finish === 'walnut'; /* 월넛 칸 = 와인 골드 (형 2026-12-02: 월넛·실버 뺌) */ /* 크림 자리 = 샴페인 골드 앞판 (형 2026-12-02: 첫 번째와 똑같아 보임) */ const ALU = black ? [0.03, 0.03, 0.032] : gold ? [0.78, 0.60, 0.48] /* 붉은빛 도는 와인 골드 (형 2026-12-02) */ : [0.68, 0.68, 0.69], PNL = [ALU, 0.45, black ? 0.3 : 0.35, 6, ALU.map((v) => v * 0.05)], KN = black ? [0.10, 0.10, 0.11] : gold ? [0.82, 0.64, 0.52] : [0.78, 0.78, 0.80], DARK = [0.012, 0.012, 0.013];
    const wood = black ? null : (st.finish === 'honey' ? 'honey' : 'walnut');
    const [bx0, bz0] = T.BAY, door = Math.max(0, Math.min(1, st.door || 0)), lift = Math.max(0, Math.min(1, st.lift || 0)), tapeIn = lift < 0.999;
    const D = this._D = G.chain(G.T(0, FY, bz0), Rx(0.40 * door), G.T(0, -FY, -bz0));   // 받침: 아래 경첩에서 앞으로 기울어 열림
    const k = T.CAS_W / (TAPE.CAS[2] - TAPE.CAS[0]), cx1 = (TAPE.CAS[0] + TAPE.CAS[2]) / 2, cz1 = (TAPE.CAS[1] + TAPE.CAS[3]) / 2;
    const MM = G.chain(G.T(T.CAS_C[0], FY + 0.0105, T.CAS_C[1]), S3(k), G.T(-cx1, 0, -cz1));   // TAPE 1 카세트 → 실제 크기로 받침 안에
    const Cm = this._Cm = G.chain(D, G.T(0, -0.004 * lift, 0.12 * lift * lift), MM);
    const yF1 = TAPE.Y0 + TAPE.INSET + 0.004, MMS = G.chain(G.T(T.CAS_C[0], FY + 0.0105, T.CAS_C[1]), S3(k), G.T(-cx1, -yF1, -cz1)), CmS = G.chain(D, G.T(0, -0.004 * lift, 0.12 * lift * lift), MMS);   // TAPE 1 카세트 몸통·주황 판 (TAPE 1 좌표의 깊이까지 맞춤)
    const casH = (TAPE.CAS[3] - TAPE.CAS[1]) * k, casBodyM = G.chain(D, G.T(0, -0.004 * lift, 0.12 * lift * lift), G.T(T.CAS_C[0], FY + 0.0105, T.CAS_C[1]), (() => { const s = G.ident(); s[0] = T.CAS_W - 0.002; s[10] = casH - 0.002; return s; })());
    { /* 건반 눌림 (형 2026-12-04: 반응 좀 더) — 더 깊이, 빨리 내려갔다가 살짝 천천히 올라옴 */ const t = performance.now(), dt = Math.min(0.1, (t - (this._kt || t)) / 1000); this._kt = t; this._ka = this._ka || [0, 0, 0, 0, 0, 0]; for (let i = 0; i < 6; i++) { const to = i === st.press ? 0.24 : i === st.latch ? 0.15 : 0; this._ka[i] += (to - this._ka[i]) * (1 - Math.exp(-dt / (to > this._ka[i] ? 0.035 : 0.09))); } }
    const P = (i) => { const a = this._ka[i] || 0, /* 재생 중엔 PLAY, 잠시 멈춤엔 PAUSE가 눌린 채로 (진짜 데크처럼) */ yp = FY + 0.004, zp = -0.047; return G.chain(G.T(0, yp, zp), Rx(a), G.T(0, -yp, -zp)); };   // 뒤 축으로 앞이 내려감
    const knobM = G.chain(G.T(T.KNOB[0], FY, T.KNOB[1]), FACE, G.Rz((st.knob || 0) - Math.PI / 2)), selM = G.chain(G.T(T.SEL[0], FY, T.SEL[1]), FACE, G.Rz(st.sel ? -0.6 : 0.6));   /* NORMAL(왼쪽) · CrO2(오른쪽) — 재미로 돌아감 (형 2026-12-02) */
    const pwrM = G.chain(G.T(T.PWR[0], FY, T.PWR[1]), FACE, Rx(st.power === false ? 0.45 : -0.45)) /* 켜짐 = 위(ON) (형 2026-12-02: 반대였음) */, togM = (i, on) => G.chain(G.T(T.TOG[i][0], FY, T.TOG[i][1]), FACE, Rx(on ? 0.4 : -0.4));
    const items = [
      ...(window.__shotBare || st.day > 0 /* 햇살 거실: 라디오처럼 바닥 대신 나무 장 */ ? [] : [[m.floor, I, st.amp && !st.day ? [-1, -1, -1] /* 형 12/16 무드 = 나무 바닥 (셰이더가 음수를 나무로 읽음) */ : [0.020, 0.020, 0.022], st.amp ? 0.5 : 0.55, 0, 5, off]]), /* 첫 화면 사진용: 바닥 없이 기기만 (2026-12-02) */ [m.feet, I, DARK, 0.7, 0, 0, off],
      [m.wood, I, black ? [0.03, 0.03, 0.032] : [0.18, 0.09, 0.05], 0.5, 0, wood ? 7 : 0, off, [0.3, 0.9]],
      [m.chassis, I, DARK, 0.6, 0.2, 0, off], [m.back, I, [0.02, 0.02, 0.022], 0.55, 0.2, 0, off, [0.2, 0.6]],
      [m.panel, I, ...PNL, [0.5, 1.6]], [m.keyBed, I, DARK, 0.5, 0, 0, off], [m.bay, I, [0.008, 0.008, 0.009], 0.85, 0, 0, off],
      [m.holder, D, ...PNL, [0.5, 1.6]], [m.holderBack, D, [0.02, 0.02, 0.022], 0.7, 0, 0, off],
      [t1.m.deckLamp, MMS, [0.80, 0.26, 0.035], 0.6, 0, 0, [0.26, 0.075, 0.010]], /* 카세트 창 뒤 기계의 주황 판: 테이프 남은 양이 잘 보이게 (형 2026-12-02: 회색이라 안 보임) */
      ...(tapeIn ? [[t1.m.shell, CmS, [0.03, 0.03, 0.032], 0.5, 0, 0, off], 'face'] : []),
      ...[0, 1, 2, 3, 5].map((i) => [m.keyIcon[i], G.chain(G.T(keyX(i), 0, 0), P(i)), black ? [0.7, 0.7, 0.7] : [0.02, 0.02, 0.022], 0.6, 0, 0, off]),
      ...[0, 1, 2, 3, 5].map((i) => [m.key, G.chain(G.T(keyX(i), 0, 0), P(i)), ALU, 0.4, black ? 0.3 : 0.55, 6, ALU.map((v) => v * 0.05), [0.5, 1.4]]),
      [m.lever, pwrM, KN, 0.3, 0.7, 1, off, [0.4, 1.5]], [m.toggle, togM(0, !!st.nr), KN, 0.3, 0.7, 1, off], [m.toggle, togM(1, !!st.inp), KN, 0.3, 0.7, 1, off],
      [m.sel, selM, KN, 0.3, 0.7, 1, off, [0.4, 1.5]], [m.selDot, selM, [0.05, 0.05, 0.05], 0.5, 0, 0, off],
      [m.knobSkirt, knobM, KN, 0.5, 0.45, 1, off, [0.4, 1.5]], [m.knob, knobM, KN, 0.5, 0.45, 1, off, [0.4, 1.5]], [m.knobDot, knobM, [0.9, 0.78, 0.55], 0.6, 0, 0, [0.55 * lit, 0.42 * lit, 0.2 * lit]], /* 형 2026-12-06: 볼륨 손잡이는 번쩍임 줄이고(덜 반짝·덜 금속), 표시점은 은은한 불빛 — 꺼지면 불도 꺼짐 */
      [m.jacks, I, [0.72, 0.72, 0.74], 0.3, 1, 0, off], [m.jackHoles, I, [0.006, 0.006, 0.006], 0.9, 0, 0, off],
      [m.vuFrame, I, DARK, 0.6, 0, 0, off], /* 홈 안은 검정으로 깔끔하게: 판 구멍 선 = 검은 선 (형 2026-12-02) */ [m.vuWell, I, DARK, 0.6, 0, 0, off],
      [m.bRca, I, [0.78, 0.62, 0.34], 0.5, 0.6, 0, off, [0.3, 1.6]], [m.bRcaHole, I, [0.006, 0.006, 0.006], 0.9, 0, 0, off], [m.bInsW, I, [0.80, 0.80, 0.78], 0.5, 0, 0, off, [0.2, 1.0]], [m.bInsR, I, [0.60, 0.05, 0.04], 0.5, 0, 0, off, [0.2, 1.0]],
      [m.bSpR, I, [0.42, 0.022, 0.018], 0.35, 0, 0, off], [m.bSpK, I, [0.015, 0.015, 0.016], 0.4, 0, 0, off], [m.bSpG, I, [0.80, 0.62, 0.32], 0.30, 1, 0, off, [0.3, 1.2]], [m.bSpH, I, [0.006, 0.006, 0.006], 0.9, 0, 0, off],   /* 스피커 출력 단자 */
      [m.bDin, I, [0.02, 0.02, 0.022], 0.6, 0, 0, off], [m.bDinPins, I, [0.72, 0.72, 0.74], 0.3, 1, 0, off], [m.bScrews, I, [0.55, 0.55, 0.57], 0.35, 1, 0, off],
      [m.bGrom, I, [0.02, 0.02, 0.022], 0.7, 0, 0, off], /* 전원선(bCord) 안 그림 — 지저분 (형 2026-12-08) */ ...(st.amp && !st.day && !window.__shotBare ? [[m.bCordL, I, [0.010, 0.010, 0.011], 0.62, 0, 22, off]] : []), /* 무드에선 바닥까지 이어진 긴 전원선 (형 12/16) */
      ...this._caseItems(st, off),   /* 카세트 케이스 (형 2026-12-07) */
    ];
    const LVP = this.dayR.begin(st, base.lvp); base.roomFor(items, st, { key: 'tape2', sr: st.day > 0 ? 0.225 : 0.115 /* 오른쪽 스피커 바깥쪽으로 (형 12/12) · 햇살 거실은 왼쪽과 같은 간격 — 정면에서 좌우 똑같이 잘리게 (형 12/16) */, fz: T.FLOOR, box: [T.X0, T.Y0, T.BOTTOM, T.X1, T.Y1, T.TOP], by: T.Y1 - 0.003, spk: SPK, noAmp: true, sl: 0.225 }); if (st.day > 0) base.dropCords(items); this.dayR.phLamp(base, st, items); /* 형 12/16 '커피랑 책은 여기 쓰지 마, 햇살 분위기만': 소품 안 넣음 */   /* 무드 방: 앰프 없이 스탠드·스피커만, 왼쪽 스피커는 스탠드 바로 옆 (형 12/12) */
    // 1. 그림자
    const SZ = base.shadowSize || 2048; gl.bindFramebuffer(gl.FRAMEBUFFER, base.fbo); gl.viewport(0, 0, SZ, SZ); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(base.dep.p); gl.uniformMatrix4fv(base.dep.u.uVP, false, LVP);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
    for (const it of items.filter((it) => it[0] !== m.floor && !it[0].noSh)) { if (typeof it === 'string') continue; gl.uniformMatrix4fv(base.dep.u.uM, false, it[1]); gl.bindVertexArray(it[0].vao); gl.drawArrays(gl.TRIANGLES, 0, it[0].count); }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    // 2. 본 그림
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); if (this.dayR.on) this.dayR.clear(); else gl.clearColor(0.004, 0.004, 0.005, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow);
    const common = (u) => { gl.uniformMatrix4fv(u.uVP, false, cam.vp); gl.uniformMatrix4fv(u.uLVP, false, LVP); this.dayR.uni(u); gl.uniform3fv(u.uEye, cam.eye); gl.uniform1i(u.uShadow, 3); gl.uniform4f(u.uLamp, 0, 0, 0, 0); gl.uniform1f(u.uToon, toon); base.moodU(u, st); };
    let u = base.std.u; const stdOn = () => { gl.useProgram(base.std.p); common(u); gl.uniform2f(u.uPivot, 9, 9); gl.uniform1f(u.uBot, T.BOTTOM); gl.uniform4f(u.uFoot, 0, 0, T.X1, T.Y1);
      const wt = wood && base.woodTex ? base.woodTex(wood) : null; gl.uniform4f(u.uWoodBox, T.X0, T.X1, T.Y0, T.TOP); gl.uniform4f(u.uWoodTint, ...(wood === 'honey' ? [1.0, 0.86, 0.78] : [1, 1, 1]), wood === 'honey' ? 0.75 : 0); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, wt); gl.uniform1i(u.uWood, 5); gl.uniform1f(u.uWoodOn, wt ? 1 : 0); gl.activeTexture(gl.TEXTURE3); };
    stdOn(); base.roomTex(u, st); gl.activeTexture(gl.TEXTURE3);
    if (st.mono) monoItems(items, st.mono, m.floor, [m.wood], [m.panel]);   /* 한 색 모드 (형 2026-12-07) */
    for (const it of items) {
      if (it === 'face') { // 카세트 앞면 그림 (TAPE 1 그림을 같이 씀)
        if (toon === 2) t1.drawFaceLine(st.q || 0, st.spinL || 0, st.spinR || 0); else { if (t1.faceKey && t1.faceKey[0] === 'L') t1.faceKey = ''; t1.drawFace(st.q || 0, st.spinL || 0, st.spinR || 0); }
        const pu = t1.prog.u; gl.useProgram(t1.prog.p); common(pu); gl.uniformMatrix4fv(pu.uM, false, Cm); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(pu.uTex, 0); gl.bindTexture(gl.TEXTURE_2D, t1.tex.art); gl.uniform1i(pu.uKind, 1); gl.uniform4fv(pu.uMonoA, st.mono && !st.mono.keepFace ? [...st.mono.labA, 1] : [0, 0, 0, 0]); gl.uniform3fv(pu.uMonoB, st.mono ? st.mono.labB : [1, 1, 1]); 
        gl.uniform4f(pu.uRect, TAPE.CAS[0], TAPE.CAS[1], TAPE.CAS[2], TAPE.CAS[3]); gl.uniform1f(pu.uGlow, TAPE.WIN[3]); t1.clrFace(pu, 1, toon); gl.bindVertexArray(m.casFace.vao); gl.drawArrays(gl.TRIANGLES, 0, m.casFace.count); t1.clrFace(pu, 0);
        gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow); stdOn(); continue; }
      if (it === 'jcard') { this._drawJcard(st, u); continue; }
      const [mesh, M, col, ro, me, mode, emis, e2] = it;
      gl.uniformMatrix4fv(u.uM, false, M); gl.uniform3fv(u.uCol, col); gl.uniform3fv(u.uEmis, emis); gl.uniform1f(u.uRough, ro); gl.uniform1f(u.uMetal, me); gl.uniform1i(u.uMode, mode);
      gl.uniform1f(u.uCoat, e2 ? e2[0] : 0); gl.uniform1f(u.uAmb, e2 ? e2[1] : 0); const cs = mesh === t1.m.shell && t1.clr(toon); if (cs) t1.clrShell(u, 1); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count); if (cs) t1.clrShell(u, 0);
    }
    gl.uniform1f(u.uWoodOn, 0);
    // 3. 글자·미터·카운터 (CD 1 셰이더)
    const pu = cd.prog.u; gl.useProgram(cd.prog.p); common(pu); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(pu.uTex, 0); gl.uniformMatrix4fv(pu.uM, false, I);
    const up = (tex, cv) => { cd._upload(tex, cv); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow); gl.activeTexture(gl.TEXTURE0); };
    if (this._printCanvas) { up(this.tex.print, this._printCanvas); up(this.tex.keyPrint, this._keyCanvas); up(this.tex.rear, this._rearCanvas); this._printCanvas = null; }
    { const vu = st.vu || [0, 0], G2 = this._vuGeo, LN = toon === 2; for (let i = 0; i < 2; i++) { const v = Math.round(Math.max(0, Math.min(1.04, vu[i])) * 400) / 400, prev = LN ? this._vuLnPrev : this._vuPrev; if (v === prev[i]) continue; prev[i] = v;
        const cv = (LN ? this._vuLnCv : this._vuCv)[i], x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height); x.drawImage(LN ? this._vuLineBase : this._vuBase, 0, 0); const a = G2.ang(v); x.strokeStyle = LN ? '#fff' : '#111'; x.lineWidth = 4; x.beginPath(); x.moveTo(G2.cx, G2.cy); x.lineTo(G2.cx + Math.cos(a) * (G2.R + G2.Hh * 0.05), G2.cy + Math.sin(a) * (G2.R + G2.Hh * 0.05)); x.stroke(); up((LN ? this.tex.vuL : this.tex.vu)[i], cv); } }
    if (toon === 2) { gl.uniform1i(pu.uKind, 2); gl.uniform4f(pu.uInk, 0.92, 0.92, 0.92, 1); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); T.VU.forEach(([x, z], i) => { gl.bindTexture(gl.TEXTURE_2D, this.tex.vuL[i]); gl.uniform4f(pu.uRect, x - T.VU_W, z - T.VU_H, x + T.VU_W, z + T.VU_H); gl.bindVertexArray(m.vuFace[i].vao); gl.drawArrays(gl.TRIANGLES, 0, m.vuFace[i].count); }); gl.depthMask(true); gl.disable(gl.BLEND); }
    else { const ng = Math.min(1, Math.max(0, (this.dayR.n || 0) * (st.day || 0))); if (ng > 0.01) { gl.enable(gl.BLEND); gl.blendFunc(gl.CONSTANT_COLOR, gl.ZERO); gl.blendColor(1, 1 - 0.14 * ng, 1 - 0.40 * ng, 1); } /* 형 12/19 밤: 미터 불빛이 전구색으로 */ gl.uniform1i(pu.uKind, 1); gl.uniform1f(pu.uGlow, 0.15 + 0.55 * lit + 0.12 * ng); T.VU.forEach(([x, z], i) => { gl.bindTexture(gl.TEXTURE_2D, this.tex.vu[i]); gl.uniform4f(pu.uRect, x - T.VU_W, z - T.VU_H, x + T.VU_W, z + T.VU_H); gl.bindVertexArray(m.vuFace[i].vao); gl.drawArrays(gl.TRIANGLES, 0, m.vuFace[i].count); }); if (ng > 0.01) gl.disable(gl.BLEND); }   // 미터 판: 켜면 뒤에서 불
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniform1i(pu.uKind, 2);
    const ink = black ? [0.85, 0.85, 0.85, 0.75] : [0.06, 0.06, 0.06, 0.85];
    gl.bindTexture(gl.TEXTURE_2D, this.tex.print); gl.uniform4f(pu.uRect, T.X0 + T.WOOD, T.BOTTOM + 0.004, T.X1 - T.WOOD, T.TOP - T.WOOD); gl.uniform4f(pu.uInk, ...ink); gl.bindVertexArray(m.print.vao); gl.drawArrays(gl.TRIANGLES, 0, m.print.count);
    gl.uniformMatrix4fv(pu.uM, false, D); gl.bindTexture(gl.TEXTURE_2D, this.tex.keyPrint); gl.uniform4f(pu.uRect, T.BAY[0] + 0.0015, T.BAY[1] + 0.003, T.BAY[2] - 0.0015, T.BAY[1] + 0.0175); gl.bindVertexArray(m.keyPrint.vao); gl.drawArrays(gl.TRIANGLES, 0, m.keyPrint.count); gl.uniformMatrix4fv(pu.uM, false, I);
    gl.uniform1i(pu.uKind, 5); gl.bindTexture(gl.TEXTURE_2D, this.tex.rear); gl.uniform4f(pu.uRect, T.X0 + T.WOOD, T.BOTTOM + 0.004, T.X1 - T.WOOD, T.TOP - T.WOOD); gl.uniform4f(pu.uInk, 0.82, 0.82, 0.82, 0.8); gl.bindVertexArray(m.bPrint.vao); gl.drawArrays(gl.TRIANGLES, 0, m.bPrint.count);
    gl.depthMask(true); gl.disable(gl.BLEND);
    if (this.dayR.on) { stdOn(); this.dayR.draw(base, base.std.u, off); }   /* 햇살 거실 */
    base._ampGlass(st, common);   /* 선 그림자 */
    this._caseClear(st, common);   /* 카세트 케이스 투명 플라스틱 (형 2026-12-07) */
    // 미터 유리: 반사만 더함
    if (toon !== 2) { u = base.std.u; gl.useProgram(base.std.p); common(u); gl.uniform2f(u.uPivot, 9, 9); gl.uniform1f(u.uBot, T.BOTTOM); gl.uniform4f(u.uFoot, 0, 0, T.X1, T.Y1); gl.uniform1f(u.uWoodOn, 0);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.uniformMatrix4fv(u.uM, false, I); gl.uniform3fv(u.uCol, [0, 0, 0]); gl.uniform3fv(u.uEmis, [0, 0, 0]); gl.uniform1f(u.uRough, 0.05); gl.uniform1f(u.uMetal, 0); gl.uniform1i(u.uMode, 0); gl.uniform1f(u.uCoat, 0.6); gl.uniform1f(u.uAmb, 0);
      gl.bindVertexArray(m.vuGlass.vao); gl.drawArrays(gl.TRIANGLES, 0, m.vuGlass.count); gl.depthMask(true); gl.disable(gl.BLEND); }
    this.dayR.end([base.std]);
    if (toon) { const REAR = new Set([m.bSpR, m.bSpK, m.bSpG, m.bSpH, m.bRca, m.bRcaHole, m.bInsW, m.bInsR, m.bDin, m.bDinPins, m.bScrews, m.bGrom, m.jacks, m.jackHoles]); const OL = [...items.filter((it) => it[0] !== m.floor).filter((it) => typeof it !== 'string').map((it) => [it[0], it[1], 0, null, 0, false, null, REAR.has(it[0]), it[0] === m.panel || it[0] === m.wood]), ...(tapeIn ? [[m.casFace, Cm]] : [])]; base.outline(OL, cam.vp, toon); }
    this.cam = cam; return cam;
  }
}
