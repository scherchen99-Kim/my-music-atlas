// CD 2 (형 2026-12-01): 정면은 원목 통 + 알루미늄 앞판 (양쪽 둥근 스피커 · 가운데 표시창 · 볼륨 노브 · 버튼 넷),
// 윗면은 은색 판에 뒤로 젖혀 여는 탑로딩 뚜껑 (뚜껑 안쪽에 누름쇠). CD 1이 현대식이라 이건 아날로그 느낌.
// CD 1 렌더러의 판 그림·표시창·셰이더를 같이 씀. 상표·모델명 없음.
import { monoItems } from './mono.js?v=4';
import * as G from '../vinyl/gl-util.js'; import { PopRoom } from './poproom.js?v=56';

/* 재생 기호를 글꼴 대신 도형으로 (형 2026-12-02: 아이폰 사파리에서 ◀▶❚ 글자가 뭉개져 구분 안 됨) */
function drawIcon(x, k, cx, cy, h) { const tri = (x0, d, w) => { x.moveTo(x0, cy - h / 2); x.lineTo(x0 + d * w, cy); x.lineTo(x0, cy + h / 2); x.closePath(); }; x.beginPath();
  if (k === 'play') { const w = h * 0.87; tri(cx - w / 2, 1, w); }
  else if (k === 'pause') { const b = h * 0.3, g = h * 0.26; x.rect(cx - g / 2 - b, cy - h / 2, b, h); x.rect(cx + g / 2, cy - h / 2, b, h); }
  else if (k === 'stop') { const s = h * 0.84; x.rect(cx - s / 2, cy - s / 2, s, s); }
  else if (k === 'next' || k === 'prev') { const d = k === 'next' ? 1 : -1, w = h * 0.84, b = h * 0.16, t = w + b + h * 0.04; tri(cx - d * t / 2, d, w); x.rect(d > 0 ? cx + t / 2 - b : cx - t / 2, cy - h / 2, b, h); } /* 형 12/21 'CD는 되감기가 아니라 이전 곡·다음 곡이 맞지 않아?': ◀◀▶▶(감기) → 세모+막대 */
  else if (k === 'pp') { const w = h * 0.8, b = h * 0.2, g = h * 0.18, sp = h * 0.32, tot = w + sp + b * 2 + g, x0 = cx - tot / 2; tri(x0, 1, w); x.rect(x0 + w + sp, cy - h / 2, b, h); x.rect(x0 + w + sp + b + g, cy - h / 2, b, h); }
  x.fill(); }
export const CD2 = {
  X0: -0.200, X1: 0.200, /* 가로 40cm (형 2026-12-01) */ Y0: -0.150, Y1: 0.150, BOTTOM: -0.060, TOP: 0.100, FLOOR: -0.080,
  WALL: 0.012, INSET: 0, SIDE: 0.016,                          // 앞판 = 섀시 앞면 (형 2026-12-01: 윗면·앞면 한 섀시, 옆면만 원목 판)
  PLT: 0.016,                                                 // 윗면 은색 판 두께 (판 위 뚜껑 자리 깊이)
  LID: [-0.075, -0.085, 0.075, 0.065], /* 형 2026-12-01: 가운데로 */                        // 뚜껑 15cm (실제 CD 12cm + 여유) — 45cm 윗면의 왼쪽 앞, 참고 사진처럼 (x0, y0, x1, y1) · 뒤 끝이 경첩
  DISC_S: 0.625,                                               // 판 크기: CD 1 판(지름 19cm) → 실제 12cm
  SPK: [[-0.160, 0.016], [0.160, 0.016]], SPK_R: 0.058,       // (예전 스피커 자리)
  VU: [[-0.051, 0.046], [0.051, 0.046]], VU_W: 0.045, /* 좌우 1cm씩 줄임 (형 2026-12-01) */ VU_H: 0.021, VU_BOX: [-0.106, -0.008, 0.106, 0.079], INFO: [-0.098, -0.004, 0.098, 0.013], /* 미터 아래 음반 정보 줄 (형 2026-12-01) */ /* 위아래 줄이고 검은 창 하나에 두 개 · 유리 덮개 (형 2026-12-01 참고 사진) */ /* 앰프식: 가운데 나란히 (형 2026-12-01: CD+앰프 올인원) */   // 양옆 레벨 미터 창 (가운데 x, z · 반폭 · 반높이) — 형 2026-12-01: 스피커 대신
  DISP: [-0.106, -0.034, -0.012, -0.008], /* 형 2026-12-01: 8mm 올림 */ /* 형 2026-12-01: 위 공간 생각해 조금 내림 */                        // 표시창 (x0, z0, x1, z1)
  KNOB: [0.147, 0.0355], /* 앞판 끝과 미터 창 끝 사이 가운데 (형 2026-12-01) */ KNOB_R: 0.028, SEL: [-0.147, 0.0355], SEL_R: 0.028, /* 볼륨과 같은 크기 (형 2026-12-01) */ JACK: [0.147, -0.033],   // 오른쪽 큰 볼륨 · 왼쪽 입력 선택 · 헤드폰
  BTN: [[-0.036, -0.026], [-0.012, -0.026], [0.012, -0.026], [0.036, -0.026]], BTN_W: 0.013, BTN_H: 0.013, /* 단순한 동그라미 단추 (형 2026-12-01) */   // ◀◀ ▶❚❚ ■ ▶▶
  PRINT: [-0.235, -0.050, 0.235, 0.092], PWR: [-0.147, -0.031],   // 전원 단추 (형 2026-12-01)
};
const FIN2 = {   // 형 2026-12-01: 실버 · 검정 · 흰색 (앞판·뚜껑 테·노브·버튼)
  steel: { col: [0.66, 0.66, 0.67], rough: 0.45, metal: 0.35, mode: 6, glow: 0.05, knob: [0.72, 0.72, 0.74], kr: 0.35, km: 0.6 },
  black: { col: [0.022, 0.022, 0.024], rough: 0.42, metal: 0.4, mode: 6, glow: 0, knob: [0.09, 0.09, 0.10], kr: 0.35, km: 0.6 },
  white: { col: [0.86, 0.86, 0.85], rough: 0.75, metal: 0, mode: 0, glow: 0, knob: [0.84, 0.84, 0.83], kr: 0.6, km: 0 },
};
const T = CD2, FACE = (() => { const m = G.ident(); m[5] = 0; m[6] = 1; m[9] = -1; m[10] = 0; return m; })();   // +z → 앞(-y)
const Rx = (a) => { const m = G.ident(), c = Math.cos(a), s = Math.sin(a); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; };
const S3 = (s) => { const m = G.ident(); m[0] = m[5] = m[10] = s; return m; };
function frontQuad(x0, z0, x1, z1, y) { const n = [0, -1, 0], A = [x0, y, z0], B = [x1, y, z0], C = [x1, y, z1], D = [x0, y, z1]; return new Float32Array([...A, ...n, ...B, ...n, ...C, ...n, ...A, ...n, ...C, ...n, ...D, ...n]); }

// 볼록 다각형(x,z)을 y0~y1로 밀어 만든 기둥 (옆면 + 앞뒤 마개)
function prism(poly, y0, y1) { const v = [], n = poly.length, cx = poly.reduce((a, p) => a + p[0], 0) / n, cz = poly.reduce((a, p) => a + p[1], 0) / n;
  for (let i = 0; i < n; i++) { const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % n], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, nx = dz / l, nz = -dx / l;
    v.push(ax, y0, az, nx, 0, nz, bx, y0, bz, nx, 0, nz, bx, y1, bz, nx, 0, nz, ax, y0, az, nx, 0, nz, bx, y1, bz, nx, 0, nz, ax, y1, az, nx, 0, nz);
    v.push(cx, y0, cz, 0, -1, 0, bx, y0, bz, 0, -1, 0, ax, y0, az, 0, -1, 0, cx, y1, cz, 0, 1, 0, ax, y1, az, 0, 1, 0, bx, y1, bz, 0, 1, 0); }
  return new Float32Array(v); }
function toBack(d, x, y, z) { const o = new Float32Array(d.length); for (let i = 0; i < d.length; i += 6) { o[i] = d[i] + x; o[i + 1] = d[i + 2] + y; o[i + 2] = -d[i + 1] + z; o[i + 3] = d[i + 3]; o[i + 4] = d[i + 5]; o[i + 5] = -d[i + 4]; } return o; }   // 축(+z) → 뒤(+y)
const arc = (cx, cz, r, a0, a1, k = 8) => Array.from({ length: k + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / k; return [cx + r * Math.cos(a), cz + r * Math.sin(a)]; });
export class Cd2Renderer {
  constructor(base, cd1) {
    this.base = base; this.cd1 = cd1; this.popR = new PopRoom(base.gl, T.FLOOR, { fx: T.X1, fy: T.Y1 });   /* 형 12/16 CD 2·3도 컬러 방 */ const gl = this.gl = base.gl, m = (d) => G.mesh(gl, d), L = G.lathe, FY = this.FY = T.Y0 + T.INSET, TP = T.TOP;
    const [l0, m0, l1, m1] = T.LID, H = T.TOP - T.PLT, GAP = 0.0012, RR = 0.010; /* 윗면은 몸체 안에 바로 (형 2026-12-01: 따로 층 말고) */
    const foot = L([[0, T.FLOOR], [0.020, T.FLOOR], [0.022, T.FLOOR + 0.002], [0.022, T.BOTTOM + 0.001], [0, T.BOTTOM + 0.001]], 32);
    const btn = L([[0, 0], [0.00715, 0], [0.00715, 0.0035], [0.00638, 0.0042], [0, 0.0042]], 40);   /* 형 12/18 '버튼 10% 키워' (지름 13→14.3mm) */
    this.m = {
      floor: m(G.box(-60, -60, T.FLOOR - 0.02, 60, 60, T.FLOOR)),
      feet: m(G.merge(...[[T.X0 + 0.04, T.Y0 + 0.04], [T.X1 - 0.04, T.Y0 + 0.04], [T.X0 + 0.04, T.Y1 - 0.04], [T.X1 - 0.04, T.Y1 - 0.04]].map(([x, y]) => [foot, [x, y, 0]]))),
      ...(() => { // 형 2026-12-01 참고 사진: 두꺼운 은색 앞판 + 윗면·옆면을 한 장으로 감싼 짙은 덮개 (윗모서리 둥글게). 나무 없음
        const FT = 0.008, cx0 = T.X0 + 0.003, cx1 = T.X1 - 0.003, B = T.BOTTOM + 0.002, Tt = TP, r = 0.003 /* 덮개 윗모서리 R 최소 (형 2026-12-01) */, y0 = T.Y0 + FT;
        const full = [[cx0, B], [cx1, B], ...arc(cx1 - r, Tt - r, r, 0, Math.PI / 2), ...arc(cx0 + r, Tt - r, r, Math.PI / 2, Math.PI)];
        const left = [[cx0, B], [l0 - GAP, B], [l0 - GAP, Tt], ...arc(cx0 + r, Tt - r, r, Math.PI / 2, Math.PI)], right = [[l1 + GAP, B], [cx1, B], ...arc(cx1 - r, Tt - r, r, 0, Math.PI / 2), [l1 + GAP, Tt]];
        const fr = 0.0045, plan = [[T.X0 + fr, T.Y0], [T.X1 - fr, T.Y0], ...arc(T.X1 - fr, T.Y0 + fr, fr, -Math.PI / 2, 0, 8), [T.X1, y0], [T.X0, y0], ...arc(T.X0 + fr, T.Y0 + fr, fr, Math.PI, 1.5 * Math.PI, 8)];
        const zx = (d) => { const o = new Float32Array(d.length); for (let i = 0; i < d.length; i += 18) for (const [k, j] of [[0, 0], [1, 2], [2, 1]]) { const a = i + j * 6, b = i + k * 6; o[b] = d[a]; o[b + 1] = d[a + 2]; o[b + 2] = d[a + 1]; o[b + 3] = d[a + 3]; o[b + 4] = d[a + 5]; o[b + 5] = d[a + 4]; } return o; };   // (x,y)평면 다각형을 위아래로 세움
        return { wood: m(zx(prism(plan, T.BOTTOM, T.TOP + 0.003))),   // 은색 앞판: 위에서 보면 바깥 모서리만 둥글고 덮개 쪽은 직각 (형 2026-12-01 그림)
          front: m(G.merge(prism(full, y0 - 0.001, m0 - GAP), prism(full, m1 + GAP, T.Y1), prism(left, m0 - GAP, m1 + GAP), prism(right, m0 - GAP, m1 + GAP))),   // 덮개 (뚜껑 자리만 뚫림)
          plate: m(G.box(0, 0, 0, 0.0001, 0.0001, 0.0001)) }; })(),
      ...(() => { // 뒷면 = 인티앰프 (형 2026-12-01 요즘식 참고 사진): 양옆 세운 손잡이 · 입력 BAL(XLR)·PHONO(+GND)·LINE·AUX · 디지털 출력 · 12V 트리거 · 전원. 뒤에서 볼 때 왼쪽 = +x
        const BY = T.Y1, ring = (r0, r1, h) => L([[r0, h], [r1, h], [r1, 0], [r0, 0]], 32), disc = (r, h) => L([[0, h], [r, h], [r, 0], [0, 0]], 28), B = (d, x, z) => toBack(d, x, BY, z), bx = (x0, z0, x1, z1, h) => G.box(x0, BY, z0, x1, BY + h, z1);
        const rotZ = (d, a) => { const c = Math.cos(a), sn = Math.sin(a), o = new Float32Array(d); for (let i = 0; i < d.length; i += 6) { o[i] = c * d[i] - sn * d[i + 1]; o[i + 1] = sn * d[i] + c * d[i + 1]; o[i + 3] = c * d[i + 3] - sn * d[i + 4]; o[i + 4] = sn * d[i + 3] + c * d[i + 4]; } return o; };
        const rca = (x, z) => B(L([[0.0036, 0.006], [0.0036, 0.009], [0.0044, 0.009], [0.0046, 0.0085], [0.0046, 0.0015], [0.0058, 0.0015], [0.0058, 0], [0.0036, 0]], 32), x, z);
        const IN = [[0.148, 'PHONO'], [0.130, 'LINE'], [0.112, 'AUX']], OUT = [[0.060, 'PRE OUT']] /* 형 12/12 '입력단은 많고 출력단은 하나 혹은 둘': 나가는 단자는 따로 뗀 OUTPUT 칸에 한 쌍 */, RC = [...IN, ...OUT], ZL = 0.012, ZR = -0.014, XB = 0.090, COAX = 0.034;   /* 형 12/12 '스피커 단자는 빼고(앰프가 따로 있음) 전원은 오른쪽, 나머지는 왼쪽으로' */ /* 정렬 (형 2026-12-01): 모든 칸 같은 두 줄 (위 0.012 · 아래 -0.014), 칸 이름 0.034 · 열 이름 0.0255 · 밑글 -0.031 */
        const rcas = [...RC.flatMap(([x]) => [[x, ZL], [x, ZR]]), [COAX, ZL]];   // 입력 세 쌍 + 디지털 동축
        const AC = -0.123, SW = -0.151, CZ = -0.001, TRG = [0.034, 0.015], TZ = -0.014;
        const handle = (x) => { // 형 2026-12-01 참고 사진: 둥근 막대 하나를 크게 구부린 단순한 손잡이 (받침 없이 뒤판에 바로)
          const r = 0.0042, D = 0.026, R = 0.011, z0 = -0.046, z1 = 0.084, P = [], seg = (a, b, n) => { for (let i = 0; i < n; i++) P.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); }, arc2 = (cx, cz, a0, a1, n) => { for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n; P.push([cx + R * Math.cos(a), cz + R * Math.sin(a)]); } };
          seg([-0.001, z0], [D - R, z0], 4); arc2(D - R, z0 + R, -Math.PI / 2, 0, 12); seg([D, z0 + R], [D, z1 - R], 8); arc2(D - R, z1 - R, 0, Math.PI / 2, 12); seg([D - R, z1], [-0.001, z1], 4); P.push([-0.001, z1]);
          const v = [], K = 20, ring = P.map((p, i) => { const q = P[Math.min(i + 1, P.length - 1)], o = P[Math.max(i - 1, 0)], tx = q[0] - o[0], tz = q[1] - o[1], l = Math.hypot(tx, tz) || 1, nx = -tz / l, nz = tx / l; // 단면 원: x축 + (y,z) 평면의 법선
            return Array.from({ length: K + 1 }, (_, k) => { const a = 2 * Math.PI * k / K, c = Math.cos(a), sn = Math.sin(a), N = [c, nx * sn, nz * sn]; return [x + r * N[0], BY + p[0] + r * N[1], p[1] + r * N[2], ...N]; }); });
          for (let i = 0; i < ring.length - 1; i++) for (let k = 0; k < K; k++) { const a = ring[i][k], b = ring[i][k + 1], c = ring[i + 1][k + 1], d = ring[i + 1][k]; v.push(...a, ...c, ...b, ...a, ...d, ...c); }
          const boss = (z) => toBack(L([[0, 0.003], [0.0062, 0.003], [0.0068, 0.0024], [0.0068, 0], [0, 0]], 28), x, BY, z);   // 뒤판에 닿는 둥근 받침 와셔
          return [new Float32Array(v)]; };   /* 와셔 뺌: 막대가 뒤판에 바로 박힌 한몸 (형 2026-12-01) */
        return {
          bHandle: m(G.merge(...handle(0.181), ...handle(-0.181))),   /* 안쪽으로 (형 2026-12-01) */                                                                    // 세운 손잡이 (받침 둘 + 둥근 막대)
          bRca: m(G.merge(...rcas.map(([x, z]) => rca(x, z)))), bRcaHole: m(G.merge(...rcas.map(([x, z]) => B(disc(0.0016, 0.0091), x, z)))),
          bIns: [m(G.merge(...RC.map(([x]) => B(ring(0.0018, 0.0036, 0.00895), x, ZR)))), m(G.merge(...RC.map(([x]) => B(ring(0.0018, 0.0036, 0.00895), x, ZL)))), m(B(ring(0.0018, 0.0036, 0.00895), COAX, ZL))],   // 흰 L · 빨강 R · 주황 동축
          bXlr: m(G.merge(...[ZL, ZR].flatMap((z) => [B(ring(0.0074, 0.0095, 0.0022), XB, z), bx(XB - 0.002, z + 0.0095, XB + 0.002, z + 0.0112, 0.0016)]))),   // XLR 쇠 테 + 걸쇠
          bXlrIn: m(G.merge(...[ZL, ZR].map((z) => B(disc(0.0074, 0.0010), XB, z)))),
          bXlrPin: m(G.merge(...[ZL, ZR].flatMap((z) => [[0.0034, 0.0018], [-0.0034, 0.0018], [0, -0.0036]].map(([dx, dz]) => B(disc(0.0012, 0.0013), XB + dx, z + dz))))),
          bTrg: m(G.merge(...TRG.map((x) => B(ring(0.0016, 0.0036, 0.0024), x, TZ)))), bTrgHole: m(G.merge(...TRG.map((x) => B(disc(0.0016, 0.0005), x, TZ)))),   // 12V 트리거 (3.5mm)
          bGnd: m(B(L([[0, 0.008], [0.0028, 0.008], [0.0028, 0.0065], [0.0020, 0.0065], [0.0020, 0.003], [0.0042, 0.003], [0.0042, 0], [0, 0]], 24), 0.159, -0.031)),
          bOpt: m(bx(0.010, ZL - 0.0045, 0.020, ZL + 0.0045, 0.004)), bOptHole: m(bx(0.0125, ZL - 0.002, 0.0175, ZL + 0.002, 0.0042)),
          bIec: m(G.merge(bx(AC - 0.014, CZ + 0.008, AC + 0.014, CZ + 0.0115, 0.003), bx(AC - 0.014, CZ - 0.0115, AC + 0.014, CZ - 0.008, 0.003), bx(AC - 0.014, CZ - 0.008, AC - 0.011, CZ + 0.008, 0.003), bx(AC + 0.011, CZ - 0.008, AC + 0.014, CZ + 0.008, 0.003))),
          bIecIn: m(bx(AC - 0.011, CZ - 0.008, AC + 0.011, CZ + 0.008, 0.0006)),
          bIecPins: m(G.merge(G.box(AC - 0.0062, BY + 0.0006, CZ - 0.0006, AC - 0.0050, BY + 0.0026, CZ + 0.0034), G.box(AC + 0.0050, BY + 0.0006, CZ - 0.0006, AC + 0.0062, BY + 0.0026, CZ + 0.0034), G.box(AC - 0.0006, BY + 0.0006, CZ - 0.0058, AC + 0.0006, BY + 0.0026, CZ - 0.0022))),
          bSw: m(G.rbox(SW - 0.0065, BY - 0.0001, SW + 0.0065, BY + 0.0020, CZ - 0.0105, CZ + 0.0105, 0.0012, 0.0004)), bRock: m(G.rbox(SW - 0.005, BY + 0.002, SW + 0.005, BY + 0.005, CZ - 0.0001, CZ + 0.0088, 0.001, 0.0005)),
          bVents: m(G.merge(...Array.from({ length: 40 }, (_, i) => { const xc = -0.165 + i * (0.330 / 39), r = 0.002; return prism([...arc(xc, 0.058 + r, r, Math.PI, 2 * Math.PI, 8), ...arc(xc, 0.086 - r, r, 0, Math.PI, 8)], BY, BY + 0.0002); }))),   /* 둥근 끝 · 가늘게(4mm) · 촘촘히 (형 2026-12-01) */
          bScrews: m(G.merge(...[[0.191, 0.092], [-0.191, 0.092], [0.191, -0.052], [-0.191, -0.052]].map(([x, z]) => B(L([[0, 0.0011], [0.0022, 0.001], [0.0031, 0.0005], [0.0033, 0], [0, 0]], 20), x, z)))),
          bPrint: m((() => { const n = [0, 1, 0], y = BY + 0.0004, x0 = T.X1 - 0.006, x1 = T.X0 + 0.006, z0 = T.BOTTOM + 0.004, z1 = T.TOP - 0.004; return new Float32Array([x0, y, z0, ...n, x1, y, z0, ...n, x1, y, z1, ...n, x0, y, z0, ...n, x1, y, z1, ...n, x0, y, z1, ...n]); })()),
        }; })(),
      well: m(G.merge(...(() => { /* 바닥에 픽업 창 (형 2026-12-01: 뚜껑 열면 픽업이 보이게) — CD 1 창을 판 크기 비율로 줄인 자리만 뚫림 */ const C1 = cd1.CD, k = T.DISC_S, cx = (l0 + l1) / 2, cy = (m0 + m1) / 2, hx0 = cx + k * C1.SLOT[0], hx1 = cx + k * C1.SLOT[2], hy0 = cy + k * C1.SLOT[1], hy1 = cy + k * C1.SLOT[3], z0 = H - 0.0005, z1 = H + 0.0004, X0 = l0 - GAP, X1 = l1 + GAP, Y0 = m0 - GAP, Y1 = m1 + GAP;
        return [G.box(X0, Y0, z0, X1, hy0, z1), G.box(X0, hy1, z0, X1, Y1, z1), G.box(X0, hy0, z0, hx0, hy1, z1), G.box(hx1, hy0, z0, X1, hy1, z1)]; })(), /* 원목 윗면과 겹치지 않게 살짝 위 */ G.box(l0 - GAP - 0.001, m0 - GAP, H, l0 - GAP, m1 + GAP, TP - 0.0004), G.box(l1 + GAP, m0 - GAP, H, l1 + GAP + 0.001, m1 + GAP, TP - 0.0004), G.box(l0 - GAP, m0 - GAP - 0.001, H, l1 + GAP, m0 - GAP, TP - 0.0004), G.box(l0 - GAP, m1 + GAP, H, l1 + GAP, m1 + GAP + 0.001, TP - 0.0004))),   // 뚜껑 칸: 검은 바닥 + 네 벽                                                 // 판 아래 검은 칸 바닥
      hub: m(L([[0.016, H], [0.016, H + 0.002], [0.0074, H + 0.002], [0.0072, H + 0.0055], [0, H + 0.0055]], 40)),
      lid: m(G.box(l0, m0, TP - 0.004, l1, m1, TP)),                                                                                   // 뚜껑 (반투명 짙은 아크릴)
      lidFrame: m(G.merge(G.box(l0 - 0.0004, m0 - 0.0004, TP - 0.0044, l1 + 0.0004, m0 + 0.010, TP + 0.0003), G.box(l0 - 0.0004, m1 - 0.006, TP - 0.0044, l1 + 0.0004, m1 + 0.0004, TP + 0.0003))), /* 띠를 뚜껑보다 살짝 크게 (형 2026-12-04): 같은 면이 겹쳐 열 때 띠가 부르르 떨던 것 */ // 뚜껑 앞 손잡이 띠 · 뒤 경첩 띠 (은색)
      clamp: m(L([[0, 0], [0.020, 0], [0.020, -0.003], [0.017, -0.006], [0, -0.006]], 48)),                                          // 뚜껑 안쪽 누름쇠
      spkRim: m(G.merge(...T.SPK.map(([x, z]) => this._face(L([[T.SPK_R - 0.003, 0.0015], [T.SPK_R + 0.002, 0.0015], [T.SPK_R + 0.003, 0], [T.SPK_R - 0.003, 0]], 72), x, FY - 0.0016, z)))),   // 스피커 은색 테
      spkCloth: m(G.merge(...T.SPK.map(([x, z]) => this._face(L([[0, -0.001], [T.SPK_R - 0.003, -0.001], [T.SPK_R - 0.003, 0], [0, 0]], 72), x, FY - 0.0016, z)))),
      vuBezel: m(G.rbox(T.VU_BOX[0], FY - 0.0030, T.VU_BOX[2], FY - 0.0005, T.VU_BOX[1], T.VU_BOX[3], 0.0008, 0.0004)), /* 모서리 거의 직각 (형 2026-12-01) */   // 두 미터를 묶은 검은 창
      info: m(frontQuad(T.INFO[0], T.INFO[1], T.INFO[2], T.INFO[3], FY - 0.0031)),
      vuLbl: m(frontQuad(-0.060, 0.0688, 0.060, 0.0758, FY - 0.0032)),   // 미터 창 위 가운데 글자 자리
      vuGlass: m(frontQuad(T.VU_BOX[0] + 0.0015, T.VU_BOX[1] + 0.0015, T.VU_BOX[2] - 0.0015, T.VU_BOX[3] - 0.0015, FY - 0.0036)),   // 그 위 유리 한 장
      vuFace: T.VU.map(([x, z]) => m(frontQuad(x - T.VU_W, z - T.VU_H, x + T.VU_W, z + T.VU_H, FY - 0.0031))),
      bezel: m(G.rbox(T.DISP[0] - 0.004, FY - 0.0022, T.DISP[2] + 0.004, FY - 0.0005, T.DISP[1] - 0.004, T.DISP[3] + 0.004, 0.002, 0.0005)),
      glass: m(frontQuad(T.DISP[0], T.DISP[1], T.DISP[2], T.DISP[3], FY - 0.0023)),
      knob: m(L([[0, 0], [T.KNOB_R, 0], [T.KNOB_R, 0.020], [T.KNOB_R - 0.002, 0.022], [0, 0.022]], 96)),
      sel: m(L([[0, 0], [T.SEL_R, 0], [T.SEL_R, 0.020], [T.SEL_R - 0.002, 0.022], [0, 0.022]], 96)), selDot: m(G.box(-0.0008, T.SEL_R - 0.008, 0.022, 0.0008, T.SEL_R - 0.003, 0.0223)),
      jack: m(this._face(L([[0.0034, 0.0025], [0.0058, 0.0025], [0.0058, 0], [0.0034, 0]], 32), T.JACK[0], FY - 0.0005, T.JACK[1])), jackHole: m(this._face(L([[0, 0.0003], [0.0034, 0.0003], [0.0034, 0], [0, 0]], 24), T.JACK[0], FY - 0.0006, T.JACK[1])),
      knobDot: m(G.merge([L([[0, 0.022], [0.0014, 0.022], [0.0014, 0.0225], [0, 0.0226]], 24), [0, T.KNOB_R - 0.007, 0]])),
      btn: m(btn),
      pwrWell: m(G.rbox(T.PWR[0] - 0.012, FY - 0.0016, T.PWR[0] + 0.012, FY - 0.0004, T.PWR[1] - 0.010, T.PWR[1] + 0.010, 0.003, 0.0006)),   // 전원 단추 둘레 검은 네모
      pwrBtn: m(L([[0, 0], [0.0072, 0], [0.0072, 0.005], [0.0064, 0.006], [0, 0.0062]], 40)),
      ledGlow: m(new Float32Array([0.004, -0.007, 0.0228, 0, 0, 1, 0.018, -0.007, 0.0228, 0, 0, 1, 0.018, 0.007, 0.0228, 0, 0, 1, 0.004, -0.007, 0.0228, 0, 0, 1, 0.018, 0.007, 0.0228, 0, 0, 1, 0.004, 0.007, 0.0228, 0, 0, 1])), pwrGlow: m(new Float32Array([0.004, -0.007, 0.0008, 0, 0, 1, 0.018, -0.007, 0.0008, 0, 0, 1, 0.018, 0.007, 0.0008, 0, 0, 1, 0.004, -0.007, 0.0008, 0, 0, 1, 0.018, 0.007, 0.0008, 0, 0, 1, 0.004, 0.007, 0.0008, 0, 0, 1])),   /* LED 둘레 번짐 판 (CD 1 셰이더 kind 4: 가운데 (0.011, 0)) */
      pwrLed: m(this._face(L([[0, 0.0006], [0.0013, 0.0006], [0.0013, 0], [0, 0]], 16), T.PWR[0], FY - 0.0005, T.PWR[1] + 0.0155)),
      print: m(frontQuad(T.PRINT[0], T.PRINT[1], T.PRINT[2], T.PRINT[3], FY - 0.0012)),
    };
    // 앞판 인쇄: 버튼 기호 · VOLUME · 아래 한 줄 (상표 없음)
    { const PPM = 6000, P = T.PRINT, c = document.createElement('canvas'); c.width = Math.round((P[2] - P[0]) * PPM); c.height = Math.round((P[3] - P[1]) * PPM); const x = c.getContext('2d');
      const at = (wx, wz) => [(wx - P[0]) * PPM, (P[3] - wz) * PPM], t = (s, wx, wz, mm, w = 600) => { x.font = w + ' ' + Math.round(mm * 0.001 * PPM) + 'px "Helvetica Neue", Helvetica, Pretendard, sans-serif'; const [px, py] = at(wx, wz); x.fillText(s, px, py); };
      x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; try { x.letterSpacing = '6px'; } catch (e) {}
      [['prev', T.BTN[0][0], 3.75], ['pp', T.BTN[1][0], 3.75], ['stop', T.BTN[2][0], 3.25], ['next', T.BTN[3][0], 3.75]] /* 형 12/18 '아이콘 25% 키워' */.forEach(([k, bx, mm]) => { const [px, py] = at(bx, T.BTN[0][1] - 0.0135); drawIcon(x, k, px, py, mm * 0.001 * PPM); });
      t('VOLUME', T.KNOB[0], T.KNOB[1] + T.KNOB_R + 0.008, 2.6); t('INPUT', T.SEL[0], T.SEL[1] + T.SEL_R + 0.014, 2.6);
      [['CD', -0.75], ['LINE', -0.25], ['AUX', 0.25], ['PHONO', 0.75]].forEach(([tt, a]) => t(tt, T.SEL[0] + Math.sin(a) * (T.SEL_R + 0.007), T.SEL[1] + Math.cos(a) * (T.SEL_R + 0.007), 1.9, 500));
      t('PHONES', T.JACK[0], T.JACK[1] - 0.010, 2.0); t('POWER', T.PWR[0], T.PWR[1] + 0.0215, 2.2);
      this._printCanvas = c; this.tex = { print: gl.createTexture(), vu: [gl.createTexture(), gl.createTexture()] }; }
    { // 뒷면 인쇄 (뒤에서 볼 때 왼쪽 = +x)
      const PPM = 9000, x0 = T.X1 - 0.006, x1 = T.X0 + 0.006, z0 = T.BOTTOM + 0.004, z1 = T.TOP - 0.004, c = document.createElement('canvas'); c.width = Math.round((x0 - x1) * PPM); c.height = Math.round((z1 - z0) * PPM); const x = c.getContext('2d');
      const P = (wx, wz) => [(x0 - wx) * PPM, (z1 - wz) * PPM], t = (s2, wx, wz, mm = 2.0, w = 600) => { x.font = w + ' ' + Math.round(mm * 0.001 * PPM) + 'px "Helvetica Neue", Helvetica, Pretendard, sans-serif'; const [px, py] = P(wx, wz); x.fillText(s2, px, py); };
      x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; try { x.letterSpacing = '5px'; } catch (e) {}
      const fr = (xa, za, xb, zb) => { const [p0, q0] = P(xa, zb), [p1, q1] = P(xb, za); x.save(); x.strokeStyle = 'rgba(255,255,255,0.55)'; x.lineWidth = Math.max(2, 0.00035 * PPM); x.beginPath(); x.roundRect(p0, q0, p1 - p0, q1 - q0, 0.004 * PPM); x.stroke(); x.restore(); };   // 묶음 테두리: 높이 맞추고 모서리 살짝 둥글게 (형 2026-12-01)
      fr(0.167, -0.040, 0.076, 0.040); fr(0.069, -0.040, 0.051, 0.040); fr(0.044, -0.040, 0.005, 0.040); fr(-0.100, -0.040, -0.167, 0.040);
      const H = 0.034, C = 0.0255, N = -0.031;   // 칸 이름 · 열 이름 · 밑글 높이 (모든 칸 같게)
      const HS = 2.5, CS = 2.1, NS = 1.8;   /* 형 12/12 '인쇄 글 잘 안 보이는데': 칸 이름 · 열 이름 · 밑글 크기 키움 */
      t('INPUT', 0.1215, H, HS); t('OUTPUT', 0.060, H, HS); t('DIGITAL', 0.0245, H, HS); t('POWER', -0.1335, H, HS);
      t('PHONO', 0.1480, C, CS); t('LINE', 0.1300, C, CS); t('AUX', 0.1120, C, CS); t('BAL', 0.0900, C, CS); t('PRE OUT', 0.0600, C, CS); t('R', 0.1615, 0.012, 2.3); t('L', 0.1615, -0.014, 2.3);   /* 위 R 빨강 · 아래 L 흰 (형 12/12) */ t('GND', 0.1495, N, NS);
      t('COAX', 0.0340, C, CS); t('OPT', 0.0150, C, CS); t('TRIG IN', 0.0345, N, NS); t('TRIG OUT', 0.0145, N, NS);
      t('AC IN', -0.1230, C, CS); t('I / O', -0.1510, C, CS); t('AC 220V ~ 60Hz  150W', -0.1335, N, NS);
      t('CAUTION — RISK OF ELECTRIC SHOCK — DO NOT OPEN', 0, -0.0465, NS); t('DESIGNED IN SEOUL', 0, -0.053, NS);
      { // 그림 모드용 통풍구 테두리: 가는 선 하나로 (형 2026-12-01: 모형 테두리 선은 두껍고 울퉁불퉁)
        const vc = document.createElement('canvas'); vc.width = c.width; vc.height = c.height; const y = vc.getContext('2d'); y.strokeStyle = '#fff'; y.lineWidth = Math.max(1.5, 0.00016 * PPM);
        for (let i = 0; i < 40; i++) { const xc = -0.165 + i * (0.330 / 39), r = 0.002, [px, pt] = P(xc, 0.086 - r), [, pb] = P(xc, 0.058 + r), rp = r * PPM; y.beginPath(); y.arc(px, pt, rp, Math.PI, 2 * Math.PI); y.arc(px, pb, rp, 0, Math.PI); y.closePath(); y.stroke(); }
        this._ventCanvas = vc; this.tex.vent = gl.createTexture(); }
      this._rearCanvas = c; this.tex.rear = gl.createTexture(); }
    { // 레벨 미터 판 (형 2026-12-01 참고 사진): 뒤에서 불 켜진 호박색 판 · 눈금 · 오른쪽 빨간 구간 · 바늘. 상표 없음
      const W = 640, Hh = Math.round(640 * T.VU_H / T.VU_W), c = document.createElement('canvas'); c.width = W; c.height = Hh; const x = c.getContext('2d');
      const g = x.createRadialGradient(W / 2, Hh * 0.95, 20, W / 2, Hh * 0.8, W * 0.7); g.addColorStop(0, '#e8731c'); g.addColorStop(1, '#a8400c'); x.fillStyle = g; x.fillRect(0, 0, W, Hh);
      const cx = W / 2, cy = Hh * 1.25, R = Hh * 1.0, a0 = -Math.PI / 2 - 0.62, a1 = -Math.PI / 2 + 0.62, ang = (u) => a0 + (a1 - a0) * u;
      x.lineWidth = 3; x.strokeStyle = '#2a1a08'; x.beginPath(); x.arc(cx, cy, R, a0, ang(0.72)); x.stroke(); x.strokeStyle = '#b01a10'; x.lineWidth = 6; x.beginPath(); x.arc(cx, cy, R, ang(0.72), a1); x.stroke();
      const marks = [['-20', 0], ['-10', 0.22], ['-7', 0.34], ['-5', 0.45], ['-3', 0.57], ['0', 0.72], ['+1', 0.8], ['+3', 1]];
      x.font = '600 ' + Math.round(Hh * 0.09) + 'px "Helvetica Neue", Helvetica, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      for (const [t, u] of marks) { const a = ang(u), red = u >= 0.72; x.strokeStyle = x.fillStyle = red ? '#b01a10' : '#2a1a08'; x.lineWidth = 3; x.beginPath(); x.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); x.lineTo(cx + Math.cos(a) * (R + Hh * 0.06), cy + Math.sin(a) * (R + Hh * 0.06)); x.stroke(); x.fillText(t, cx + Math.cos(a) * (R + Hh * 0.14), cy + Math.sin(a) * (R + Hh * 0.14)); }
      for (let i = 0; i <= 20; i++) { const a = ang(i / 20); x.strokeStyle = '#2a1a08'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); x.lineTo(cx + Math.cos(a) * (R + Hh * 0.03), cy + Math.sin(a) * (R + Hh * 0.03)); x.stroke(); }
      x.fillStyle = '#2a1a08'; x.font = '700 ' + Math.round(Hh * 0.13) + 'px "Helvetica Neue", Helvetica, sans-serif'; x.fillText('VU', cx, Hh * 0.62);
      this._vuGeo = { W, Hh, cx, cy, R, ang };   // 바늘은 매 장면 따로 그림 (형 2026-12-01: 데모 음원은 실제 소리 크기로 움직임)
      this._vuBase = c; this._vuCv = [0, 1].map(() => Object.assign(document.createElement('canvas'), { width: W, height: Hh })); this._vuPrev = [-1, -1];
      { // 선만 모드용 미터 (형 2026-12-01: 라인에서도 바늘이 움직이게): 바탕 없이 흰 눈금·숫자 + 테두리
        const lb = document.createElement('canvas'); lb.width = W; lb.height = Hh; const y = lb.getContext('2d'); y.strokeStyle = y.fillStyle = '#fff'; y.lineWidth = 3;
        y.strokeRect(2, 2, W - 4, Hh - 4); y.beginPath(); y.arc(cx, cy, R, a0, a1); y.stroke(); y.font = '600 ' + Math.round(Hh * 0.09) + 'px "Helvetica Neue", Helvetica, sans-serif'; y.textAlign = 'center'; y.textBaseline = 'middle';
        for (const [t, u] of marks) { const a = ang(u); y.beginPath(); y.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); y.lineTo(cx + Math.cos(a) * (R + Hh * 0.06), cy + Math.sin(a) * (R + Hh * 0.06)); y.stroke(); y.fillText(t, cx + Math.cos(a) * (R + Hh * 0.14), cy + Math.sin(a) * (R + Hh * 0.14)); }
        y.font = '700 ' + Math.round(Hh * 0.13) + 'px "Helvetica Neue", Helvetica, sans-serif'; y.fillText('VU', cx, Hh * 0.62);
        this._vuLineBase = lb; this._vuLnCv = [0, 1].map(() => Object.assign(document.createElement('canvas'), { width: W, height: Hh })); this.tex.vuL = [gl.createTexture(), gl.createTexture()]; this._vuLnPrev = [-1, -1]; } }
    { const PPM = 6000, c = document.createElement('canvas'); c.width = Math.round(0.120 * PPM); c.height = Math.round(0.007 * PPM); const x = c.getContext('2d');   // 미터 창 안 글자 (형 2026-12-01: 검은 창 위 가운데)
      x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '500 ' + Math.round(0.0024 * PPM) + 'px "Helvetica Neue", Helvetica, Pretendard, sans-serif'; try { x.letterSpacing = '8px'; } catch (e) {} x.fillText('INTEGRATED CD SYSTEM', c.width / 2, c.height / 2); this._vuLblCanvas = c; this.tex.vuLbl = gl.createTexture(); }
  }
  _face(d, x, y, z) { const o = new Float32Array(d.length); for (let i = 0; i < d.length; i += 6) { o[i] = d[i] + x; o[i + 1] = -d[i + 2] + y; o[i + 2] = d[i + 1] + z; o[i + 3] = d[i + 3]; o[i + 4] = -d[i + 5]; o[i + 5] = d[i + 4]; } return o; }   // 축(+z) 모양을 앞(-y)을 보게
  // 미터 창 안 정보 줄: 왼쪽 상태·곡 번호 · 가운데 음반 이름 · 오른쪽 시간 — 주황 (형 2026-12-01)
  setDisplay(d, title) { const key = JSON.stringify([d, title]), now = performance.now(); if (key === this._infoKey && !(this._scroll && now - (this._scrollAt || 0) > 40)) return; if (key !== this._infoKey) this._scrollT0 = now; this._scrollAt = now; this._infoKey = key; /* 긴 곡명은 흐르게 — 그동안만 자주 다시 그림 */ const c = this.ic || (this.ic = Object.assign(document.createElement('canvas'), { width: 1408, height: Math.round(1408 * (T.INFO[3] - T.INFO[1]) / (T.INFO[2] - T.INFO[0])) })), x = c.getContext('2d'), W = c.width, H = c.height;
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.fillStyle = '#f06010'; x.textBaseline = 'middle'; const f = (px, w = 500) => { x.font = w + ' ' + px + 'px "Helvetica Neue", Helvetica, Pretendard, sans-serif'; };
    if (d && d.msg) { f(H * 0.55, 600); x.textAlign = 'center'; x.fillText(d.msg, W / 2, H / 2); }
    else if (d) { f(H * 0.42, 600); x.textAlign = 'left'; drawIcon(x, d.state === 'play' ? 'play' : d.state === 'pause' ? 'pause' : 'stop', W * 0.03 + H * 0.15, H / 2, H * 0.3); x.fillText((d.track ? String(d.track).padStart(2, '0') : String(d.tracks || 0)), W * 0.03 + H * 0.5, H / 2);
      x.textAlign = 'right'; x.fillText(d.time || d.total || '', W * 0.97, H / 2); f(H * 0.40, 500); x.textAlign = 'center'; const t = String(title || ''), area = W * 0.56, ax = W / 2 - area / 2, tw = x.measureText(t).width; this._scroll = tw > area;
      if (!this._scroll) x.fillText(t, W / 2, H / 2);
      else { const gap = W * 0.1, per = tw + gap, sp = W * 0.08, hold = 1.5, run = per / sp, ph = ((now - (this._scrollT0 || now)) / 1000) % (hold + run), off = ph < hold ? 0 : (ph - hold) * sp; x.save(); x.beginPath(); x.rect(ax, 0, area, H); x.clip(); x.textAlign = 'left'; x.fillText(t, ax - off, H / 2); x.fillText(t, ax - off + per, H / 2); x.restore(); } } /* 형 2026-12-06: 곡명이 길면 …로 자르지 않고 LED처럼 흘러감 (처음 1.5초 멈춤) */
    this._infoDirty = true; if (!this.tex.info) this.tex.info = this.gl.createTexture(); }
  btnPos(i) { return i === 4 ? [T.PWR[0], this.FY - 0.006, T.PWR[1]] : [T.BTN[i][0], this.FY - 0.004, T.BTN[i][1]]; }
  knobPos() { return [T.KNOB[0], this.FY - 0.022, T.KNOB[1]]; }
  lidQuad() { const M = this._lidM || G.ident(), [l0, m0, l1, m1] = T.LID, z = T.TOP; return [[l0, m0], [l1, m0], [l1, m1], [l0, m1]].map(([x, y]) => [M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]]); }

  // st: { finish (TAPE_FIN 항목), lid 0..1 (열림), discUp, spin, smear, knob, press, lit, toon, camera fields }
  get VU() { return true; }   /* 바늘 미터가 있어 소리 크기가 바뀌면 다시 그림 */
  draw(st) { this.base.mirror(this, st, this.m.floor);   /* 바닥 흐린 반사 (형 12/12) */
    const base = this.base, gl = this.gl, c = base.canvas, m = this.m, I = G.ident(), cd = this.cd1, FY = this.FY, TP = T.TOP;
    const dpr = window.__apLite ? 1 : Math.min(2, window.__ss || window.devicePixelRatio || 1), w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const pn = st.pan || [0, 0], cam = base.camera({ ...st, zoom: 0, al: 3, at: [pn[0], pn[1], 0.02] });
    const F = st.fin || {}, off = [0, 0, 0], lit = st.lit == null ? 1 : st.lit, DARK = [0.012, 0.012, 0.013];
    const F2 = FIN2[st.finish] || FIN2.steel, ALU = F2.col, KN = F2.knob, PNL = [ALU, F2.rough, F2.metal, F2.mode, ALU.map((v) => v * F2.glow)];   // 앞판 색: 실버·검정·흰색 (형 2026-12-01)
    const cy = (T.LID[1] + T.LID[3]) / 2, cxL = (T.LID[0] + T.LID[2]) / 2, la = 1.80 * Math.max(0, Math.min(1, st.lid || 0)); /* 103°: 뒤로 넘어가게 — 위에서 내려오는 판이 뚜껑을 지나지 않게 (형 2026-12-01) */
    const lidM = this._lidM = G.chain(G.T(0, T.LID[3], TP), Rx(-la), G.T(0, -T.LID[3], -TP));                  // 뒤 끝을 축으로 위로 젖힘
    const spin = G.chain(G.T(cxL, cy, T.TOP - T.PLT + 0.0045 + (st.discUp || 0)), G.Rz(-(st.spin || 0)), S3(T.DISC_S));
    const clampM = G.chain(lidM, G.T(cxL, cy, TP - 0.004), G.Rz(-(st.lid > 0.02 ? 0 : st.spin || 0)));
    const knobM = G.chain(G.T(T.KNOB[0], FY - 0.001, T.KNOB[1]), FACE, G.Rz((st.knob || 0) - Math.PI / 2)), selM = G.chain(G.T(T.SEL[0], FY - 0.001, T.SEL[1]), FACE, G.Rz(0.75)); /* 입력은 CD 고정 */
    const P = (i) => G.chain(G.T(T.BTN[i][0], FY - 0.001, T.BTN[i][1]), FACE, G.T(0, 0, i === st.press ? -0.0025 : 0));
    const woodCol = F.wood ? [0.18, 0.09, 0.05] : (F.col || [0.72, 0.66, 0.52]);
    const LVP = this.popR.begin(st, base.lvp), POP = this.popR.on;   /* 컬러 방 */
    const items = [
      ...(window.__shotBare || POP ? [] : [[m.floor, I, [0.020, 0.020, 0.022], 0.55, 0, 5, off]]), /* 첫 화면 사진용: 바닥 없이 기기만 (2026-12-02) */ [m.feet, I, DARK, 0.7, 0, 0, off],
      [m.wood, I, ...PNL, [0.5, 1.6]], 
      [m.front, I, [0.035, 0.035, 0.038], 0.45, 0.4, 0, off, [0.4, 0.7]] /* 짙은 회색 덮개 */, [m.well, I, DARK, 0.8, 0, 0, off], [m.hub, G.T((T.LID[0] + T.LID[2]) / 2, (T.LID[1] + T.LID[3]) / 2, 0), [0.6, 0.6, 0.62], 0.3, 1, 1, off],
      ...(() => { // 픽업 (CD 1 것을 판 크기 비율로): 창 속 레일·모터·곡 진행만큼 움직이는 픽업·렌즈·케이블
        const C1 = cd.CD, [dx, dy] = C1.D, k = T.DISC_S, zf = C1.BODY_TOP + 0.0002, MM = G.chain(G.T((T.LID[0] + T.LID[2]) / 2, (T.LID[1] + T.LID[3]) / 2, T.TOP - T.PLT + 0.0004), S3(k), G.T(-dx, -dy, -zf));
        const sx = dx + C1.SLOT[0] + 0.009 + Math.max(0, Math.min(1, st.sled || 0)) * (C1.SLOT[2] - C1.SLOT[0] - 0.018), sl = G.chain(MM, G.T(sx, dy, 0)), fl = G.ident(); fl[0] = dx + C1.SLOT[2] - sx;
        return [[cd.m.slotBox, MM, [0.008, 0.008, 0.009], 0.8, 0, 0, off], [cd.m.rails, MM, [0.70, 0.70, 0.72], 0.22, 1, 0, off], [cd.m.motor, MM, [0.25, 0.25, 0.26], 0.4, 1, 0, off],
          [cd.m.sled, sl, [0.015, 0.015, 0.016], 0.55, 0, 0, off], [cd.m.lensRing, sl, [0.55, 0.55, 0.57], 0.3, 1, 0, off], [cd.m.lens, sl, [0.05, 0.03, 0.09], 0.05, 0, 0, off, [1.0, 0]], [cd.m.flex, G.chain(sl, fl), [0.42, 0.20, 0.035], 0.5, 0, 0, off]]; })(),
      [m.vuBezel, I, [0.004, 0.004, 0.005], 0.2, 0, 0, off],
      
      [m.knob, knobM, KN, F2.kr, F2.km, 1, off, [0.4, 1.5]], [m.sel, selM, KN, F2.kr, F2.km, 1, off, [0.4, 1.5]], [m.selDot, selM, [0.05, 0.05, 0.05], 0.5, 0, 0, off], [m.jack, I, [0.72, 0.72, 0.74], 0.3, 1, 0, off], [m.jackHole, I, [0.006, 0.006, 0.006], 0.9, 0, 0, off], [m.knobDot, knobM, [0.08, 0.04, 0.01], 0.4, 0, 0, [7.0 * lit, 2.6 * lit, 0.4 * lit]],
      /* 검은 네모 테두리는 뺌 (형 2026-12-01) */ [m.pwrBtn, G.chain(G.T(T.PWR[0], FY - 0.0005, T.PWR[1]), FACE, G.T(0, 0, st.press === 4 ? -0.002 : 0)), KN, F2.kr, F2.km, 1, off, [0.4, 1.5]],
      [m.pwrLed, I, [0.02, 0.04, 0.08], 0.4, 0, 0, st.power === false ? [0.6, 0.08, 0.02] : [1.8, 0.66, 0.1]],   /* 은은하게 (형 2026-12-01) */   /* 켜짐 주황 (형 2026-12-01: 미터와 같은 주황 불빛) · 꺼짐(대기) 빨강 */
      ...T.BTN.map((b, i) => [m.btn, P(i), KN, F2.kr, F2.km * 0.7, 0, off, [0.4, 1.5]]),
      [m.bHandle, I, [0.025, 0.025, 0.027], 0.4, 0.3, 0, off, [0.3, 1.2]],
      [m.bXlr, I, [0.72, 0.72, 0.74], 0.3, 1, 0, off], [m.bXlrIn, I, [0.02, 0.02, 0.022], 0.6, 0, 0, off], [m.bXlrPin, I, [0.003, 0.003, 0.003], 0.9, 0, 0, off], [m.bTrg, I, [0.72, 0.72, 0.74], 0.3, 1, 0, off], [m.bTrgHole, I, [0.004, 0.004, 0.004], 0.9, 0, 0, off],
      [m.bRca, I, [0.78, 0.62, 0.34], 0.5, 0.6, 0, off, [0.3, 1.6]], [m.bRcaHole, I, [0.006, 0.006, 0.006], 0.9, 0, 0, off], [m.bIns[0], I, [0.80, 0.80, 0.78], 0.5, 0, 0, off, [0.2, 1.0]], [m.bIns[1], I, [0.60, 0.05, 0.04], 0.5, 0, 0, off, [0.2, 1.0]], [m.bIns[2], I, [0.75, 0.32, 0.06], 0.5, 0, 0, off, [0.2, 1.0]],
      [m.bGnd, I, [0.72, 0.72, 0.74], 0.3, 1, 0, off], [m.bOpt, I, [0.02, 0.02, 0.022], 0.6, 0, 0, off], [m.bOptHole, I, [0.004, 0.004, 0.004], 0.9, 0, 0, off],
      [m.bIec, I, [0.02, 0.02, 0.022], 0.55, 0, 0, off], [m.bIecIn, I, [0.006, 0.006, 0.007], 0.9, 0, 0, off], [m.bIecPins, I, [0.72, 0.72, 0.74], 0.25, 1, 0, off], [m.bSw, I, [0.02, 0.02, 0.022], 0.55, 0, 0, off], [m.bRock, I, [0.03, 0.03, 0.032], 0.45, 0, 0, off],
      [m.bVents, I, [0.004, 0.004, 0.004], 0.9, 0, 0, off], [m.bScrews, I, [0.55, 0.55, 0.57], 0.35, 1, 0, off], /* 뒷면 (형 2026-12-01: 인티앰프) */
      [m.lidFrame, lidM, ...PNL, [0.5, 1.6]], [m.clamp, clampM, [0.05, 0.05, 0.055], 0.4, 0.5, 1, off],
      [cd.m.edge, G.chain(spin, G.T(0, 0, 0)), [0.55, 0.56, 0.58], 0.2, 1, 0, off],
    ];
    const toon = +(st.toon || 0);
    // 1. 그림자
    const SZ = base.shadowSize || 2048; gl.bindFramebuffer(gl.FRAMEBUFFER, base.fbo); gl.viewport(0, 0, SZ, SZ); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(base.dep.p); gl.uniformMatrix4fv(base.dep.u.uVP, false, LVP);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
    items.push(...cd.caseItems(st, st.amp ? [-0.318, -0.095] : -0.33, CD2.FLOOR, cd.CD.R * CD2.DISC_S / 0.060));
    base.roomFor(items, POP ? { ...st, amp: 0 } : st, { key: 'cd2', fz: T.FLOOR, box: [T.X0, T.Y0, T.BOTTOM, T.X1, T.Y1, T.TOP], by: T.Y1, out: [[0.060, -0.014], [0.060, 0.012]], pw: [-0.123, -0.001], sl: 0.260 /* 왼쪽 스피커: 스탠드 옆, 케이스가 안 끼게 조금 바깥 (형 12/12 '케이스 찡겨죽겠다') */ });   /* 무드 방 (형 12/12) */   /* CD 2 판은 실제 12cm → 케이스도 실제 크기 (형 2026-12-07) */   /* CD 케이스 바닥 (형 2026-12-06) */
    for (const [mesh, M] of [...items.filter((it) => it[0] !== m.floor && !it[0].noSh), [cd.m.disc, spin], [m.lid, lidM], ...this.popR.shadowItems()]) { gl.uniformMatrix4fv(base.dep.u.uM, false, M); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count); }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    // 2. 본 그림
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); const PT = base.partBox(this, st, cam.vp, [[...base.ring(spin, cd.CD.R + 0.001, 0), ...base.ring(spin, cd.CD.R + 0.001, 0.006)]], this.popR); if (POP) this.popR.clear(); else gl.clearColor(0.004, 0.004, 0.005, 1); if (!PT) gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow);
    const common = (u) => { gl.uniformMatrix4fv(u.uVP, false, cam.vp); gl.uniformMatrix4fv(u.uLVP, false, LVP); this.popR.uni(u); gl.uniform3fv(u.uEye, cam.eye); gl.uniform1i(u.uShadow, 3); gl.uniform4f(u.uLamp, 0, 0, 0, 0); gl.uniform1f(u.uToon, toon); base.moodU(u, st); };
    let u = base.std.u; gl.useProgram(base.std.p); common(u); gl.uniform2f(u.uPivot, 9, 9); gl.uniform1f(u.uBot, T.BOTTOM); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, base.tex.jk); gl.uniform1i(u.uJk, 7); gl.activeTexture(gl.TEXTURE0); gl.uniform4f(u.uFoot, 0, 0, T.X1, T.Y1);
    { const wt = F.wood && base.woodTex ? base.woodTex(F.wood) : null; gl.uniform4f(u.uWoodBox, T.X0, T.X1, T.Y0, T.TOP); gl.uniform4f(u.uWoodTint, ...(F.mul || [1, 1, 1]), F.sat ?? 0); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, wt); gl.uniform1i(u.uWood, 5); gl.uniform1f(u.uWoodOn, wt ? 1 : 0); gl.activeTexture(gl.TEXTURE3); base.roomTex(u, st); }
    if (st.mono) monoItems(items, st.mono, m.floor, [m.wood], []);   /* 한 색 모드 (형 2026-12-07) */
    for (const [mesh, M, col, ro, me, mode, emis, e2] of items) {
      gl.uniformMatrix4fv(u.uM, false, M); gl.uniform3fv(u.uCol, col); gl.uniform3fv(u.uEmis, emis); gl.uniform1f(u.uRough, ro); gl.uniform1f(u.uMetal, me); gl.uniform1i(u.uMode, mode);
      gl.uniform1f(u.uCoat, e2 ? e2[0] : 0); gl.uniform1f(u.uAmb, e2 ? e2[1] : 0); gl.uniform1f(u.uChrome, e2 && e2[2] ? 1 : 0); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
    }
    if (POP) (this.popR.dev = { c: ALU, r: F2.rough, m: F2.metal }, this.popR.cs = st.cdCase !== 'digipak' && cd.caseItems(st, -0.33, T.FLOOR, cd.CD.R * CD2.DISC_S / 0.060).length ? { x: -0.33, y: -0.03, k: cd.CD.R * CD2.DISC_S / 0.060 } : null, this.popR.draw(u, off));   /* 컬러 방: 벽·바닥·펜던트·스피커 */
    gl.uniform1f(u.uWoodOn, 0);
    // 판 그림 · 표시창 · 앞판 인쇄 (CD 1 셰이더)
    const pu = cd.prog.u; gl.useProgram(cd.prog.p); common(pu); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(pu.uTex, 0);
    if ((st.discUp || 0) < 0.6) { gl.bindTexture(gl.TEXTURE_2D, cd.tex.art); gl.uniform1i(pu.uKind, 0); gl.uniform1i(pu.uPr, cd.prCode); gl.uniform4fv(pu.uMonoA, st.mono && !st.mono.keepPr ? [...st.mono.labA, 1] : [0, 0, 0, 0]); gl.uniform3fv(pu.uMonoB, st.mono ? st.mono.labB : [1, 1, 1]);  gl.uniform1f(pu.uSmear, Math.min(1.9, st.smear || 0)); gl.uniformMatrix4fv(pu.uM, false, spin); gl.bindVertexArray(cd.m.disc.vao); gl.drawArrays(gl.TRIANGLES, 0, cd.m.disc.count); }
    if (this._infoDirty) { cd._upload(this.tex.info, this.ic); this._infoDirty = false; gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow); gl.activeTexture(gl.TEXTURE0); }
    gl.bindTexture(gl.TEXTURE_2D, this.tex.info); gl.uniform1i(pu.uKind, 1); gl.uniformMatrix4fv(pu.uM, false, I); gl.uniform4f(pu.uRect, T.INFO[0], T.INFO[1], T.INFO[2], T.INFO[3]); gl.uniform1f(pu.uGlow, 0.75 * lit);
    gl.bindVertexArray(m.info.vao); gl.drawArrays(gl.TRIANGLES, 0, m.info.count);   /* 미터 창 안 음반 정보 (주황) */
    { const vu = st.vu || [0, 0], G2 = this._vuGeo; let up = false; const LN = toon === 2; for (let k = 0; k < 2; k++) { const u = Math.round(Math.max(0, Math.min(1.04, vu[k])) * 400) / 400;
        if (LN) { if (u === this._vuLnPrev[k]) continue; this._vuLnPrev[k] = u; up = true; const c = this._vuLnCv[k], x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.drawImage(this._vuLineBase, 0, 0); const a = G2.ang(u); x.strokeStyle = '#fff'; x.lineWidth = 4; x.beginPath(); x.moveTo(G2.cx, G2.cy); x.lineTo(G2.cx + Math.cos(a) * (G2.R + G2.Hh * 0.04), G2.cy + Math.sin(a) * (G2.R + G2.Hh * 0.04)); x.stroke(); cd._upload(this.tex.vuL[k], c); continue; }
        if (u === this._vuPrev[k]) continue; this._vuPrev[k] = u; up = true;   // 바늘: 0 = 왼쪽 끝(-20)
        const c = this._vuCv[k], x = c.getContext('2d'); x.drawImage(this._vuBase, 0, 0); const a = G2.ang(u); x.strokeStyle = '#111'; x.lineWidth = 4; x.beginPath(); x.moveTo(G2.cx, G2.cy); x.lineTo(G2.cx + Math.cos(a) * (G2.R + G2.Hh * 0.04), G2.cy + Math.sin(a) * (G2.R + G2.Hh * 0.04)); x.stroke(); cd._upload(this.tex.vu[k], c); }
      if (up) { gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow); gl.activeTexture(gl.TEXTURE0); } }
    if (this._vuLblCanvas) { cd._upload(this.tex.vuLbl, this._vuLblCanvas); this._vuLblCanvas = null; gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow); gl.activeTexture(gl.TEXTURE0); }
    gl.bindTexture(gl.TEXTURE_2D, this.tex.vuLbl); gl.uniform1i(pu.uKind, 2); gl.uniform4f(pu.uRect, -0.060, 0.0688, 0.060, 0.0758); gl.uniform4f(pu.uInk, 0.85, 0.85, 0.85, 0.75 * (lit || 0.6)); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.bindVertexArray(m.vuLbl.vao); gl.drawArrays(gl.TRIANGLES, 0, m.vuLbl.count); gl.depthMask(true); gl.disable(gl.BLEND); gl.uniform1i(pu.uKind, 1);
    if (toon === 2) { gl.uniform1i(pu.uKind, 2); gl.uniform4f(pu.uInk, 0.92, 0.92, 0.92, 1); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); T.VU.forEach(([x, z], i) => { gl.bindTexture(gl.TEXTURE_2D, this.tex.vuL[i]); gl.uniform4f(pu.uRect, x - T.VU_W, z - T.VU_H, x + T.VU_W, z + T.VU_H); gl.bindVertexArray(m.vuFace[i].vao); gl.drawArrays(gl.TRIANGLES, 0, m.vuFace[i].count); }); gl.depthMask(true); gl.disable(gl.BLEND); } /* 선만: 흰 눈금 + 움직이는 바늘 */
    if (toon !== 2) { gl.uniform1f(pu.uGlow, 0.5 * lit); T.VU.forEach(([x, z], i) => { gl.bindTexture(gl.TEXTURE_2D, this.tex.vu[i]); gl.uniform4f(pu.uRect, x - T.VU_W, z - T.VU_H, x + T.VU_W, z + T.VU_H); gl.bindVertexArray(m.vuFace[i].vao); gl.drawArrays(gl.TRIANGLES, 0, m.vuFace[i].count); }); } /* 미터 판: 뒤에서 불 켜진 호박색 */
    if (this._printCanvas) { cd._upload(this.tex.print, this._printCanvas); this._printCanvas = null; gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow); gl.activeTexture(gl.TEXTURE0); }
    gl.bindTexture(gl.TEXTURE_2D, this.tex.print); gl.uniform1i(pu.uKind, 2); gl.uniform4f(pu.uRect, T.PRINT[0], T.PRINT[1], T.PRINT[2], T.PRINT[3]); gl.uniform4f(pu.uInk, ...(st.finish === 'black' ? [0.85, 0.85, 0.85, 0.75] : [0.05, 0.05, 0.05, 0.8]));   /* 검정 앞판엔 흰 글자 */
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.bindVertexArray(m.print.vao); gl.drawArrays(gl.TRIANGLES, 0, m.print.count);
    if (this._rearCanvas) { cd._upload(this.tex.rear, this._rearCanvas); this._rearCanvas = null; gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow); gl.activeTexture(gl.TEXTURE0); }
    gl.bindTexture(gl.TEXTURE_2D, this.tex.rear); gl.uniform1i(pu.uKind, 5); gl.uniform4f(pu.uRect, T.X0 + 0.006, T.BOTTOM + 0.004, T.X1 - 0.006, T.TOP - 0.004); gl.uniform4f(pu.uInk, 0.82, 0.82, 0.82, 0.8); gl.bindVertexArray(m.bPrint.vao); gl.drawArrays(gl.TRIANGLES, 0, m.bPrint.count); /* 뒷면 인쇄: 짙은 덮개 위 흰 글자 */
    if (toon) { if (this._ventCanvas) { cd._upload(this.tex.vent, this._ventCanvas); this._ventCanvas = null; gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow); gl.activeTexture(gl.TEXTURE0); }
      gl.bindTexture(gl.TEXTURE_2D, this.tex.vent); gl.uniform1i(pu.uKind, 5); gl.uniform4f(pu.uInk, 0.92, 0.92, 0.92, 0.9); gl.bindVertexArray(m.bPrint.vao); gl.drawArrays(gl.TRIANGLES, 0, m.bPrint.count); }   /* 통풍구 가는 선 (그림 모드만) */
    gl.depthMask(true); gl.disable(gl.BLEND);
    if (toon !== 2) { // LED 둘레 번짐 (형 2026-12-01: 다른 기기처럼, 주황 불빛) — 노브 점 · 전원 표시등
      gl.uniform1i(pu.uKind, 4); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
      gl.uniformMatrix4fv(pu.uM, false, G.chain(knobM, G.T(-0.011, T.KNOB_R - 0.007, 0))); gl.uniform4f(pu.uInk, 0.95, 0.42, 0.08, 0.9 * lit); gl.bindVertexArray(m.ledGlow.vao); gl.drawArrays(gl.TRIANGLES, 0, m.ledGlow.count);
      gl.uniformMatrix4fv(pu.uM, false, G.chain(G.T(T.PWR[0], FY - 0.0005, T.PWR[1] + 0.0155), FACE, G.T(-0.011, 0, 0))); gl.uniform4f(pu.uInk, ...(st.power === false ? [0.9, 0.08, 0.03, 0.2] : [0.95, 0.42, 0.08, 0.25])); gl.bindVertexArray(m.pwrGlow.vao); gl.drawArrays(gl.TRIANGLES, 0, m.pwrGlow.count);
      gl.depthMask(true); gl.disable(gl.BLEND); gl.uniformMatrix4fv(pu.uM, false, I); }
    // 미터 유리: 색 없이 반사만 더함 (뒤 미터가 그대로 비침)
    if (toon === 0) { u = base.std.u; gl.useProgram(base.std.p); common(u); gl.uniformMatrix4fv(u.uM, false, I); gl.uniform3fv(u.uCol, [0, 0, 0]); gl.uniform3fv(u.uEmis, off); gl.uniform1f(u.uRough, 0.04); gl.uniform1f(u.uMetal, 0); gl.uniform1i(u.uMode, 0); gl.uniform1f(u.uCoat, 1.0); gl.uniform1f(u.uAmb, 0);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.bindVertexArray(m.vuGlass.vao); gl.drawArrays(gl.TRIANGLES, 0, m.vuGlass.count); gl.depthMask(true); gl.disable(gl.BLEND); }
    gl.useProgram(base.std.p); gl.uniform1f(base.std.u.uChrome, 0); base._ampGlass(st, common);
    cd.caseClear(st, st.amp ? [-0.318, -0.095] : -0.33, CD2.FLOOR, common, cd.CD.R * CD2.DISC_S / 0.060);   /* 투명 케이스 (형 2026-12-07) */
    // 3. 뚜껑: 짙은 연기색 아크릴 (반투명 — 안의 판이 비침)
    u = base.std.u; gl.useProgram(base.std.p); common(u); gl.uniformMatrix4fv(u.uM, false, lidM); gl.uniform3fv(u.uCol, [0.015, 0.015, 0.017]); gl.uniform3fv(u.uEmis, off); gl.uniform1f(u.uRough, 0.06); gl.uniform1f(u.uMetal, 0); gl.uniform1i(u.uMode, 0); gl.uniform1f(u.uCoat, 1.0); gl.uniform1f(u.uAmb, 0.3);
    gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, toon === 2 ? 1 : 0.72); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); gl.bindVertexArray(m.lid.vao); gl.drawArrays(gl.TRIANGLES, 0, m.lid.count); gl.disable(gl.BLEND);
    // 일러스트 선
    this.popR.end([base.std, cd.prog]); base.partEnd();
    if (toon) { const OL = [...items.filter((it) => it[0] !== m.floor).filter((it) => it[0] !== m.bVents).map((it) => [it[0], it[1], 0, null, 0, false, null, it[0] === m.btn || /^b[A-Z]/.test(Object.keys(m).find((k) => m[k] === it[0] || (Array.isArray(m[k]) && m[k].includes(it[0]))) || ''), (it[0] === m.wood || it[0] === m.front)]), [cd.m.disc, spin, 1], [m.lid, lidM]]; base.outline(OL, cam.vp, toon); }
  }
}
