// CD 3 (형 2026-12-07 '휴대용 CD플레이어'): 둥근 네모 몸체(아래 판 + 위 뚜껑) · 뚜껑 가운데 둥근 연기색 창 · 뒤 경첩으로 열림.
// 앞면: 왼쪽 표시창 · 단추 넷(◀◀ ▶❚❚ ■ ▶▶) · 전원. 오른쪽 옆면 볼륨 단추·헤드폰 구멍. 상표·모델명 없음.
// 판 그림·표시창·픽업·셰이더는 CD 1 것을 같이 씀 (CD 2와 같은 방식).
import { monoItems } from './mono.js?v=4';
import * as G from '../vinyl/gl-util.js'; import { PopRoom } from './poproom.js?v=56';

function drawIcon(x, k, cx, cy, h) { const tri = (x0, d, w) => { x.moveTo(x0, cy - h / 2); x.lineTo(x0 + d * w, cy); x.lineTo(x0, cy + h / 2); x.closePath(); }; x.beginPath();
  if (k === 'play') { const w = h * 0.87; tri(cx - w / 2, 1, w); }
  else if (k === 'pause') { const b = h * 0.3, g = h * 0.26; x.rect(cx - g / 2 - b, cy - h / 2, b, h); x.rect(cx + g / 2, cy - h / 2, b, h); }
  else if (k === 'stop') { const s = h * 0.84; x.rect(cx - s / 2, cy - s / 2, s, s); }
  else if (k === 'next' || k === 'prev') { const d = k === 'next' ? 1 : -1, w = h * 0.84, b = h * 0.16, t = w + b + h * 0.04; tri(cx - d * t / 2, d, w); x.rect(d > 0 ? cx + t / 2 - b : cx - t / 2, cy - h / 2, b, h); } /* 형 12/21 'CD는 되감기가 아니라 이전 곡·다음 곡이 맞지 않아?': ◀◀▶▶(감기) → 세모+막대 */
  else if (k === 'pp') { const w = h * 0.8, b = h * 0.2, g = h * 0.18, sp = h * 0.32, tot = w + sp + b * 2 + g, x0 = cx - tot / 2; tri(x0, 1, w); x.rect(x0 + w + sp, cy - h / 2, b, h); x.rect(x0 + w + sp + b + g, cy - h / 2, b, h); }
  x.fill(); }

export const CD3 = {
  A: 0.072, B: 0.074, N: 9, /* 형 2026-12-07: 옆면은 곧게, 모서리만 둥글게 — 표시창이 휜 면에 걸리지 않게 (옛 5) */                                    // 몸체 반폭·반깊이 (14.4 × 14.8cm) · 둥근 네모 정도 (초타원 지수)
  FLOOR: -0.080, BOTTOM: -0.0785, MID: -0.058, TOP: -0.048,    // 아래 판 2cm + 뚜껑 1cm
  WELL: -0.0655, RIM: 0.0045,                                  // 판 자리 바닥 · 테 두께
  WIN: 0.047,                                                  // 뚜껑 창 반지름
  DISC_S: 0.625,                                               // 판: CD 1 판(지름 19cm) → 실제 12cm
  DISP: [-0.050, -0.0735, -0.012, -0.0635],                    // 앞면 표시창 (x0, z0, x1, z1)
  BTN: [[0.004, -0.0700], [0.0155, -0.0700], [0.027, -0.0700], [0.0385, -0.0700]], /* 형 2026-12-07: 6mm 오른쪽 — 균형 */ BTN_R: 0.0036, BTN_W: 0.0072,   // ◀◀ ▶❚❚ ■ ▶▶
  PWR: [0.0520, -0.0700],                                      // 전원
  VOL: [[-0.036, -0.0685], [-0.022, -0.0685]], VOL_R: 0.0036,   // 형 2026-12-07: 오른쪽 옆면 볼륨 +(앞) / −(뒤) 단추 (y, z) — 휠은 어색해서 뺌
  KNOB: [-0.029, -0.0685], KNOB_R: 0.0080,                     // (볼륨 두 단추 가운데 — 안내 점용)
  JACK: [0.022, -0.0685],                                      // 오른쪽 옆면 헤드폰, 볼륨 단추 뒤 (y, z) — 형 12/12 '선이 CD 케이스 아래로? 잭을 볼륨 쪽으로'
  PRINT: [-0.002, -0.0665, 0.062, -0.0600],                    // 단추 위 기호 줄
  /* 뒷면 (형 2026-12-07 '뒤에 단자 없나'): 뒤에서 볼 때 왼쪽부터 DC IN · HOLD · LINE OUT. 건전지 칸은 실제처럼 밑면 */
  DCIN: [0.022, -0.0700], LOUT: [-0.022, -0.0700], HOLD: [0, -0.0700], RPRINT: [-0.034, -0.0660, 0.034, -0.0612],
};
const T = CD3, PH = 0.0025, HOLE = [0.0194, -0.0081, 0.0563, 0.0081], FPR = [-0.068, -0.070, 0.068, 0.070], ORG = [0.95, 0.30, 0.05];   /* 덮개판 두께 · 픽업 홈 (CD 1 홈 × 판 비율) · 바닥 선 그림 칸 · 주황 포인트 */
const FIN3 = {   // 실버 · 검정 · 흰색 (CD 1·2와 같은 세 색)
  steel: { col: [0.70, 0.70, 0.72], rough: 0.32, metal: 0.55, knob: [0.80, 0.80, 0.82], ink: [0.05, 0.05, 0.05, 0.8] },
  black: { col: [0.030, 0.030, 0.033], rough: 0.35, metal: 0.25, knob: [0.10, 0.10, 0.11], ink: [0.85, 0.85, 0.85, 0.75] },
  white: { col: [0.86, 0.86, 0.85], rough: 0.5, metal: 0, knob: [0.84, 0.84, 0.83], ink: [0.05, 0.05, 0.05, 0.8] },
};
const FACE = (() => { const m = G.ident(); m[5] = 0; m[6] = 1; m[9] = -1; m[10] = 0; return m; })();   // +z → 앞(-y)
const Rx = (a) => { const m = G.ident(), c = Math.cos(a), s = Math.sin(a); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; };
const S3 = (s) => { const m = G.ident(); m[0] = m[5] = m[10] = s; return m; };
const K = 160;   // 둘레 나눔
/* 초타원 둘레 한 점 (각 매개변수 t) — a, b 반지름 */
const se = (a, b, t) => { const c = Math.cos(t), s = Math.sin(t), p = 2 / T.N; return [a * Math.sign(c) * Math.abs(c) ** p, b * Math.sign(s) * Math.abs(s) ** p]; };
/* 앞면(-y) 위치: x에서 몸체 겉면의 y */
export const surfY = (x) => -T.B * Math.max(0, 1 - Math.abs(x / T.A) ** T.N) ** (1 / T.N);
/* 둘레 고리: ['s', 안으로 들인 거리, z] 몸체 모양 · ['c', 반지름, z] 원 · ['o', 0, z] 가운데 한 점 */
const ring = ([k, v, z]) => Array.from({ length: K }, (_, j) => { const t = 2 * Math.PI * j / K; if (k === 'o') return [0, 0, z]; if (k === 'c') return [v * Math.cos(t), v * Math.sin(t), z]; const [x, y] = se(T.A - v, T.B - v, t); return [x, y, z]; });
/* 고리들을 이어 붙인 껍데기 — 바깥쪽이 왼쪽에 오게 진행하면 법선이 바깥. 같은 고리를 두 번 쓰면 모서리가 각짐 */
function loft(prof) {
  const R = prof.map(ring), n = R.length, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = (a) => Math.hypot(a[0], a[1], a[2]);
  const N = R.map((r, i) => r.map((p, j) => { const tu = sub(r[(j + 1) % K], r[(j + K - 1) % K]); let tv = sub(R[Math.min(i + 1, n - 1)][j], R[Math.max(i - 1, 0)][j]);
    if (len(tv) < 1e-7) tv = sub(R[Math.min(i + 2, n - 1)][j], R[Math.max(i - 2, 0)][j]);
    const c = [tu[1] * tv[2] - tu[2] * tv[1], tu[2] * tv[0] - tu[0] * tv[2], tu[0] * tv[1] - tu[1] * tv[0]], l = len(c); return l < 1e-9 ? null : [c[0] / l, c[1] / l, c[2] / l]; }));
  for (let i = 0; i < n; i++) for (let j = 0; j < K; j++) if (!N[i][j]) N[i][j] = (N[i + 1] && N[i + 1][j]) || (N[i - 1] && N[i - 1][j]) || [0, 0, 1];   // 가운데 점: 옆 고리 법선
  const v = [], V = (i, j) => [...R[i][j], ...N[i][j]];
  for (let i = 0; i + 1 < n; i++) for (let j = 0; j < K; j++) { const j1 = (j + 1) % K; v.push(...V(i, j), ...V(i + 1, j), ...V(i + 1, j1), ...V(i, j), ...V(i + 1, j1), ...V(i, j1)); }
  return new Float32Array(v); }
/* 앞면을 따라 휜 띠 (인쇄용): x0~x1, z0~z1, 겉면에서 d 앞 */
function frontStrip(x0, x1, z0, z1, d) { const v = [], n = 48; for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n, ya = surfY(a) - d, yb = surfY(b) - d, N = [0, -1, 0]; v.push(a, ya, z0, ...N, b, yb, z0, ...N, b, yb, z1, ...N, a, ya, z0, ...N, b, yb, z1, ...N, a, ya, z1, ...N); } return new Float32Array(v); }
/* 바닥: 초타원 판에서 네모 구멍(픽업 홈)만 뺀 것 — 가로 줄 띠로 */
function floorWithHole(z, a, b, H) { const Y = [], n = 72; for (let i = 0; i <= n; i++) Y.push(-b + 2 * b * i / n); Y.push(H[1], H[3]); Y.sort((p, q) => p - q);
  const w = (y) => a * Math.max(0, 1 - Math.abs(y / b) ** T.N) ** (1 / T.N), v = [], N = [0, 0, 1], q = (xa0, xa1, xb0, xb1, ya, yb) => v.push(xa0, ya, z, ...N, xa1, ya, z, ...N, xb1, yb, z, ...N, xa0, ya, z, ...N, xb1, yb, z, ...N, xb0, yb, z, ...N);
  for (let i = 0; i + 1 < Y.length; i++) { const ya = Y[i], yb = Y[i + 1]; if (yb - ya < 1e-7) continue; const wa = w(ya), wb = w(yb), ym = (ya + yb) / 2;
    if (ym > H[1] && ym < H[3]) { q(-wa, H[0], -wb, H[0], ya, yb); q(H[2], wa, H[2], wb, ya, yb); } else q(-wa, wa, -wb, wb, ya, yb); }
  return new Float32Array(v); }
/* 뒷면을 따라 휜 띠 (+y) */
function backStrip(x0, x1, z0, z1, d) { const v = [], n = 48, N = [0, 1, 0]; for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n, ya = -surfY(a) + d, yb = -surfY(b) + d; v.push(a, ya, z0, ...N, b, yb, z0, ...N, b, yb, z1, ...N, a, ya, z0, ...N, b, yb, z1, ...N, a, ya, z1, ...N); } return new Float32Array(v); }
/* z축 모양을 y축으로 (앞뒤 축 휠) */
const toY = (d) => { const o = new Float32Array(d.length); for (let i = 0; i < d.length; i += 6) { o[i] = d[i]; o[i + 1] = d[i + 2]; o[i + 2] = -d[i + 1]; o[i + 3] = d[i + 3]; o[i + 4] = d[i + 5]; o[i + 5] = -d[i + 4]; } return o; };
/* z축 모양을 x축으로 (옆면 부품) */
const toX = (d, s = 1) => { const o = new Float32Array(d.length); for (let i = 0; i < d.length; i += 6) { o[i] = s * d[i + 2]; o[i + 1] = d[i + 1]; o[i + 2] = -s * d[i]; o[i + 3] = s * d[i + 5]; o[i + 4] = d[i + 4]; o[i + 5] = -s * d[i + 3]; } return o; };
function sideStrip(y0, y1, z0, z1, d) { const v = [], n = 16, N = [1, 0, 0]; for (let i = 0; i < n; i++) { const a = y0 + (y1 - y0) * i / n, b = y0 + (y1 - y0) * (i + 1) / n, xa = sideX(a) + d, xb = sideX(b) + d; v.push(xa, a, z0, ...N, xb, b, z0, ...N, xb, b, z1, ...N, xa, a, z0, ...N, xb, b, z1, ...N, xa, a, z1, ...N); } return new Float32Array(v); }
const sideX = (y) => T.A * Math.max(0, 1 - Math.abs(y / T.B) ** T.N) ** (1 / T.N);

export class Cd3Renderer {
  constructor(base, cd1) {
    this.base = base; this.cd1 = cd1; this.popR = new PopRoom(base.gl, T.FLOOR, { fx: T.A, fy: T.B, noSpk: true }   /* 형 12/16 'CD 3은 스피커 지우고 헤드폰' */);   /* 형 12/16 CD 2·3도 컬러 방 */ const gl = this.gl = base.gl, m = (d) => G.mesh(gl, d), L = G.lathe, FY = this.FY = -T.B, { BOTTOM: B0, MID, TOP, WELL, RIM, WIN } = T;
    this.KNOB_R = T.KNOB_R; this.BTN_W = T.BTN_W;
    const btn = L([[0, 0], [T.BTN_R, 0], [T.BTN_R, 0.0018], [T.BTN_R - 0.0006, 0.0024], [0, 0.0025]], 40);
    const kx = sideX(T.KNOB[0]) - T.KNOB_R + 0.0030, /* 형 2026-12-07: 휠은 축이 앞뒤 — 테두리만 옆면 밖으로 3mm */ jx = sideX(T.JACK[0]);
    this.m = {
      floor: m(G.box(-60, -60, T.FLOOR - 0.02, 60, 60, T.FLOOR)),
      feet: m(G.merge(...[[-0.045, -0.045], [0.045, -0.045], [-0.045, 0.045], [0.045, 0.045]].map(([x, y]) => [L([[0, T.FLOOR], [0.007, T.FLOOR], [0.0075, T.FLOOR + 0.0005], [0.0075, B0 + 0.0003], [0, B0 + 0.0003]], 24), [x, y, 0]]))),
      /* 아래 판: 바닥 → 둥근 아래 모서리 → 옆벽 → 위 테 (뚜껑 닿는 면) */
      shell: m(loft([['o', 0, B0], ['s', 0.003, B0], ['s', 0.0009, B0 + 0.0006], ['s', 0, B0 + 0.003], ['s', 0, MID - 0.0006], ['s', 0.0004, MID], ['s', 0.0004, MID], ['s', RIM, MID]])),
      /* 판 자리 (형 2026-12-07 참고 사진: 안쪽도 몸체 색): 테 안쪽 벽 + 바닥 (픽업 홈만 뚫림) */
      well: m(loft([['s', RIM, MID], ['s', RIM, MID], ['s', RIM, WELL], ['s', RIM, WELL]])),
      wfloor: m(floorWithHole(WELL, T.A - RIM, T.B - RIM, HOLE)),
      /* 판 아래 흰 덮개판: 가운데 둥근 자리 + 픽업 홈 둘레 띠 + 오른쪽 아래로 꺾인 발 (상표·글자 없음) */
      plate: m(G.merge(L([[0, WELL + PH], [0.0165, WELL + PH], [0.0170, WELL + PH - 0.0005], [0.0170, WELL], [0, WELL]], 64),
        G.rbox(HOLE[0] - 0.004, HOLE[3], HOLE[2] + 0.0045, HOLE[3] + 0.0050, WELL, WELL + PH, 0.0012, 0.0004), G.rbox(HOLE[0] - 0.004, HOLE[1] - 0.0050, HOLE[2] + 0.0045, HOLE[1], WELL, WELL + PH, 0.0012, 0.0004),
        G.rbox(HOLE[2], HOLE[1] - 0.0050, HOLE[2] + 0.0045, HOLE[3] + 0.0050, WELL, WELL + PH, 0.0012, 0.0004), G.rbox(0.010, HOLE[1] - 0.0050, HOLE[0] + 0.0005, HOLE[3] + 0.0050, WELL, WELL + PH, 0.0012, 0.0004),
        G.rbox(0.030, -0.034, HOLE[2] + 0.0045, HOLE[1] - 0.0045, WELL, WELL + PH, 0.0030, 0.0004))),
      /* 가는 틈 (아래 판과 뚜껑 사이 검은 줄) */
      seam: m(loft([['s', 0.0003, MID - 0.0004], ['s', 0.0003, MID + 0.0004]])),
      /* 뚜껑: 통째로 투명 아크릴 (형 2026-12-07 참고 사진) — 겉면(옆벽 → 둥근 윗모서리 → 윗면) + 안쪽 면 2mm 안 */
      lidOut: m(loft([['s', 0.0004, MID + 0.0004], ['s', 0, MID + 0.0016], ['s', 0, TOP - 0.0035], ['s', 0.0012, TOP - 0.0008], ['s', 0.0035, TOP], ['o', 0, TOP]])),
      /* 아크릴이 꺾이는 곳 (형 2026-12-07 '꺾이는 면에 하이라이트'): 윗모서리 둥근 면 · 아래 끝 테 */
      lidEdge: m(G.merge(loft([['s', 0.0006, TOP - 0.0019], ['s', 0.0012, TOP - 0.0008], ['s', 0.0021, TOP - 0.0002]]), loft([['s', 0.0002, MID + 0.0008], ['s', 0, MID + 0.0012]]))),   /* 좁게: 꺾이는 곳만 */
      lidIn: m(loft([['o', 0, TOP - 0.0022], ['s', 0.0024, TOP - 0.0022], ['s', 0.0022, MID + 0.0004], ['s', 0.0004, MID + 0.0004]])),
      hinge: m(G.merge(...[-0.040, 0.040].map((x) => backStrip(x - 0.010, x + 0.010, MID - 0.0011, MID + 0.0011, 0.00012)))),   /* 경첩: 튀어나온 상자 말고 이음매의 짙은 홈 (형 2026-12-07) */
      /* 가운데 축: 흰 받침 + 판 잡는 주황 볼 셋 */
      hub: m(L([[0.0115, WELL + PH], [0.0115, WELL + 0.0045], [0.0075, WELL + 0.0050], [0.0074, WELL + 0.0085], [0.0060, WELL + 0.0095], [0, WELL + 0.0097]], 40)),
      hubPins: m(G.merge(...[0, 1, 2].map((i) => { const a = i * 2 * Math.PI / 3; return [L([[0, -0.0012], [0.0008, -0.0009], [0.0012, 0], [0.0008, 0.0009], [0, 0.0012]], 16), [0.0072 * Math.cos(a), 0.0072 * Math.sin(a), WELL + 0.0075]]; }), L([[0, WELL + 0.0098], [0.0018, WELL + 0.0098], [0.0018, WELL + 0.0094], [0, WELL + 0.0094]], 24))),
      fprint: m((() => { const n = [0, 0, 1], z = WELL + 0.00015, [x0, y0, x1, y1] = FPR; return new Float32Array([x0, y0, z, ...n, x1, y0, z, ...n, x1, y1, z, ...n, x0, y0, z, ...n, x1, y1, z, ...n, x0, y1, z, ...n]); })()),
      lcd: m(frontStrip(T.DISP[0] - 0.0025, T.DISP[2] + 0.0025, T.DISP[1] - 0.0022, T.DISP[3] + 0.0022, 0.00012)),   /* 형 2026-12-07: 튀어나온 상자 말고 몸체 면에 붙은 검은 유리 */
      info: m(frontStrip(T.DISP[0], T.DISP[2], T.DISP[1], T.DISP[3], 0.00025)),
      btn: m(btn),
      pwrBtn: m(L([[0, 0], [0.0028, 0], [0.0028, 0.0016], [0.0022, 0.0021], [0, 0.0021]], 32)),
      /* 볼륨 휠: 옆면에 반쯤 묻힌 톱니 바퀴 */
      vbtn: m(toX(G.merge(L([[0, 0], [T.VOL_R, 0], [T.VOL_R, 0.0016], [T.VOL_R - 0.0006, 0.0022], [0, 0.0023]], 40)))),
      vPlus: m(toX(G.merge(G.box(-0.0016, -0.00028, 0.0022, 0.0016, 0.00028, 0.0027), G.box(-0.00028, -0.0016, 0.0022, 0.00028, 0.0016, 0.0027)))),   /* 단추 위 돋은 + */
      vMinus: m(toX(G.box(-0.0016, -0.00028, 0.0022, 0.0016, 0.00028, 0.0027))),   /* 돋은 − */
      jack: m(toX(L([[0.0022, 0.0006], [0.0040, 0.0006], [0.0040, 0], [0.0022, 0]], 32))), jackHole: m(toX(L([[0, 0.0003], [0.0022, 0.0003], [0.0022, 0], [0, 0]], 24))),
      print: m(frontStrip(T.PRINT[0], T.PRINT[2], T.PRINT[1], T.PRINT[3], 0.0002)),
      rJack: m(G.merge(...[[T.DCIN, 0.0042], [T.LOUT, 0.0036]].map(([[x, z], r]) => [toY(L([[r * 0.6, 0.0007], [r, 0.0007], [r, 0], [r * 0.6, 0]], 32)), [x, -surfY(x) - 0.0002, z]]))),   /* 단자 은색 테 */
      rHole: m(G.merge(...[[T.DCIN, 0.0042], [T.LOUT, 0.0036]].map(([[x, z], r]) => [toY(L([[0, 0.0001], [r * 0.6, 0.0001], [r * 0.6, 0], [0, 0]], 24)), [x, -surfY(x) + 0.0001, z]]))),
      rPin: m(G.merge([toY(L([[0, 0.0004], [0.0007, 0.0004], [0.0007, 0], [0, 0]], 16)), [T.DCIN[0], -surfY(T.DCIN[0]), T.DCIN[1]]])),   /* DC 단자 가운데 핀 */
      hSlot: m(backStrip(T.HOLD[0] - 0.0065, T.HOLD[0] + 0.0065, T.HOLD[1] - 0.0016, T.HOLD[1] + 0.0016, 0.00012)),
      hKnob: m(G.rbox(T.HOLD[0] + 0.0010, T.B - 0.0004, T.HOLD[0] + 0.0055, T.B + 0.0016, T.HOLD[1] - 0.0014, T.HOLD[1] + 0.0014, 0.0005, 0.0002)),   /* HOLD 밀개 (풀림 쪽) */
      rPrint: m(backStrip(T.RPRINT[0], T.RPRINT[2], T.RPRINT[1], T.RPRINT[3], 0.0002)),
      pwrLed: m(G.merge([L([[0, 0.0003], [0.0007, 0.0003], [0.0007, 0], [0, 0]], 16), [0, 0, 0]])),
    };
    this._kx = kx; this._jx = jx;
    { // 단추 위 기호 (흰색/검정 실크)
      const PPM = 8000, P = T.PRINT, c = document.createElement('canvas'); c.width = Math.round((P[2] - P[0]) * PPM); c.height = Math.round((P[3] - P[1]) * PPM); const x = c.getContext('2d');
      const at = (wx, wz) => [(wx - P[0]) * PPM, (P[3] - wz) * PPM]; x.fillStyle = '#fff'; x.strokeStyle = '#fff';
      [['prev', T.BTN[0][0], 2.2], ['pp', T.BTN[1][0], 2.2], ['stop', T.BTN[2][0], 1.9], ['next', T.BTN[3][0], 2.2]].forEach(([k, bx, mm]) => { const [px, py] = at(bx, -0.0632); drawIcon(x, k, px, py, mm * 0.001 * PPM); });
      { const [px, py] = at(T.PWR[0], -0.0632), r = 0.0009 * PPM; x.lineWidth = 0.00028 * PPM; x.lineCap = 'round'; x.beginPath(); x.arc(px, py, r, -Math.PI / 2 + 0.7, -Math.PI / 2 - 0.7 + 2 * Math.PI); x.stroke(); x.beginPath(); x.moveTo(px, py - r * 1.25); x.lineTo(px, py - r * 0.2); x.stroke(); }
      this._printCanvas = c; this.tex = { print: gl.createTexture(), rear: gl.createTexture() }; }
    { // 뒷면 글자 (뒤에서 볼 때 왼쪽 = +x)
      const PPM = 9000, R = T.RPRINT, c = document.createElement('canvas'); c.width = Math.round((R[2] - R[0]) * PPM); c.height = Math.round((R[3] - R[1]) * PPM); const x = c.getContext('2d');
      const t = (s2, wx, mm) => { x.font = '600 ' + Math.round(mm * 0.001 * PPM) + 'px "Helvetica Neue", Helvetica, Pretendard, sans-serif'; x.fillText(s2, (R[2] - wx) * PPM, c.height / 2); };
      x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; try { x.letterSpacing = '3px'; } catch (e) {}
      t('DC IN 4.5V', T.DCIN[0], 1.6); t('HOLD', T.HOLD[0], 1.6); t('LINE OUT', T.LOUT[0], 1.6); this._rearCanvas = c; }
    { // 바닥 선 그림 (형 2026-12-07 참고 사진의 '기판 선' 느낌만 — 상표·모델명 없음): 덮개판 둘레 따라 도는 가는 선 · 축 둘레 원 · 작은 경고 문구
      const PPM = 6000, R = FPR, c = document.createElement('canvas'); c.width = Math.round((R[2] - R[0]) * PPM); c.height = Math.round((R[3] - R[1]) * PPM); const x = c.getContext('2d'), P = (wx, wy) => [(wx - R[0]) * PPM, (R[3] - wy) * PPM];
      x.strokeStyle = x.fillStyle = '#fff'; x.lineWidth = 0.00035 * PPM; x.lineJoin = 'round';
      const path = (pts) => { x.beginPath(); pts.forEach(([a, b], i) => { const [px, py] = P(a, b); i ? x.lineTo(px, py) : x.moveTo(px, py); }); x.stroke(); };
      { const [cx, cy] = P(0, 0); x.beginPath(); x.arc(cx, cy, 0.0205 * PPM, 0, 2 * Math.PI); x.stroke(); }
      path([[-0.004, 0.0205], [-0.004, 0.017], [0.004, HOLE[3] + 0.0085], [HOLE[2] + 0.0085, HOLE[3] + 0.0085], [HOLE[2] + 0.0085, -0.038], [0.026, -0.038], [0.026, HOLE[1] - 0.0085], [0.008, HOLE[1] - 0.0085], [-0.008, -0.026], [-0.040, -0.026]]);
      /* 선 끝 작은 동그라미는 뺌 (형 2026-12-07: 판 가장자리에 걸려 튀어나와 보임) */
      x.textAlign = 'left'; x.textBaseline = 'middle'; try { x.letterSpacing = '4px'; } catch (e) {}
      x.font = '600 ' + Math.round(0.0019 * PPM) + 'px "Helvetica Neue", Helvetica, sans-serif'; { const [px, py] = P(-0.036, 0.034); x.fillText('CAUTION', px, py); }
      x.font = '500 ' + Math.round(0.0011 * PPM) + 'px "Helvetica Neue", Helvetica, sans-serif'; { const [px, py] = P(-0.036, 0.0305); x.fillText('INVISIBLE LASER RADIATION WHEN OPEN', px, py); }
      { const [px, py] = P(-0.036, 0.028); x.fillText('AVOID EXPOSURE TO BEAM', px, py); }
      this._fCanvas = c; this.tex.fl = gl.createTexture();
      /* 음각 ANALOG / PLAY (형 2026-12-07): 축 왼쪽 바닥. 빛이 왼쪽 위에서 오니 글자 안 왼쪽 위 테두리 = 그림자, 오른쪽 아래 테두리 = 밝은 면, 글자 바닥 = 살짝 어둡게 */
      const mk = () => Object.assign(document.createElement('canvas'), { width: c.width, height: c.height });
      const txt = (cv, dx, dy) => { const y = cv.getContext('2d'); y.fillStyle = '#fff'; y.textAlign = 'center'; y.textBaseline = 'middle'; try { y.letterSpacing = Math.round(0.0009 * PPM) + 'px'; } catch (e) {} y.font = '800 ' + Math.round(0.0052 * PPM) /* 두 배 → 90% (형 2026-12-07) */ + 'px "Helvetica Neue", Helvetica, Arial, sans-serif'; y.textAlign = 'left';
        /* 형 2026-12-07: 제품과 같은 각도(가로) — 판이 닿지 않는 앞쪽 벽 따라 왼쪽 (옛: 모서리 45° 사선) */
        const [px, py] = P(-0.0600, -0.0556), [, py2] = P(-0.0600, -0.0614); /* 형 2026-12-07 "고대로 앞으로": 앞쪽 왼쪽, 앞·왼쪽 벽에서 여백 */ /* 뒤쪽 벽 따라 — 앞쪽은 앞벽에 가려 안 보임 */ y.fillText('ANALOG', px + dx, py + dy); y.fillText('PLAY', px + dx, py2 + dy); };
      const rim = (dx, dy) => { const cv = mk(), y = cv.getContext('2d'); txt(cv, 0, 0); y.globalCompositeOperation = 'destination-out'; txt(cv, dx, dy); return cv; };
      const d = Math.max(1, Math.round(0.00018 * PPM)), dark = mk(), dy2 = dark.getContext('2d'); dy2.globalAlpha = 0.05; /* 살짝만 (형 2026-12-07 '너무 깊어') */ { const t = mk(); txt(t, 0, 0); dy2.drawImage(t, 0, 0); } dy2.globalAlpha = 0.22; dy2.drawImage(rim(d, d), 0, 0);
      const lite = mk(), ly = lite.getContext('2d'); ly.globalAlpha = 0.35; ly.drawImage(rim(-d, -d), 0, 0);
      this._engD = dark; this._engL = lite; this.tex.engD = gl.createTexture(); this.tex.engL = gl.createTexture(); }
  }
  setDisplay(d, title) { const key = JSON.stringify([d, title]), now = performance.now(); if (key === this._infoKey && !(this._scroll && now - (this._scrollAt || 0) > 40)) return; if (key !== this._infoKey) this._scrollT0 = now; this._scrollAt = now; this._infoKey = key;
    const c = this.ic || (this.ic = Object.assign(document.createElement('canvas'), { width: 1024, height: Math.round(1024 * (T.DISP[3] - T.DISP[1]) / (T.DISP[2] - T.DISP[0])) })), x = c.getContext('2d'), W = c.width, H = c.height;
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; x.textBaseline = 'middle'; const f = (px, w = 500) => { x.font = w + ' ' + px + 'px "Helvetica Neue", Helvetica, Pretendard, sans-serif'; };
    /* 두 줄: 위 = 상태·곡 번호·시간, 아래 = 음반 이름 (길면 흐름) */
    if (d && d.msg) { f(H * 0.30, 600); x.textAlign = 'center'; x.fillText(d.msg, W / 2, H / 2); this._scroll = false; }
    else if (d) { const y1 = H * 0.32, y2 = H * 0.72; f(H * 0.30, 600); x.textAlign = 'left'; drawIcon(x, d.state === 'play' ? 'play' : d.state === 'pause' ? 'pause' : 'stop', W * 0.06, y1, H * 0.22); x.fillText((d.track ? String(d.track).padStart(2, '0') : String(d.tracks || 0)), W * 0.06 + H * 0.28, y1);
      x.textAlign = 'right'; x.fillText(d.time || d.total || '', W * 0.95, y1); f(H * 0.24, 500); const t = String(title || ''), area = W * 0.89, ax = W * 0.055, tw = x.measureText(t).width; this._scroll = tw > area; x.globalAlpha = 0.75;
      if (!this._scroll) { x.textAlign = 'left'; x.fillText(t, ax, y2); }
      else { const gap = W * 0.1, per = tw + gap, sp = W * 0.12, hold = 1.5, run = per / sp, ph = ((now - (this._scrollT0 || now)) / 1000) % (hold + run), off = ph < hold ? 0 : (ph - hold) * sp; x.save(); x.beginPath(); x.rect(ax, 0, area, H); x.clip(); x.textAlign = 'left'; x.fillText(t, ax - off, y2); x.fillText(t, ax - off + per, y2); x.restore(); }
      x.globalAlpha = 1; }
    this._infoDirty = true; if (!this.tex.info) this.tex.info = this.gl.createTexture(); }
  btnPos(i) { const [x, z] = i === 4 ? T.PWR : T.BTN[i]; return [x, surfY(x) - 0.002, z]; }
  knobPos() { return [sideX(T.KNOB[0]) + 0.002, T.KNOB[0], T.KNOB[1]]; }
  volPos(k) { const [y, z] = T.VOL[k]; return [sideX(y) + 0.0018, y, z]; }
  lidQuad() { const M = this._lidM || G.ident(), a = T.A - 0.012, b = T.B - 0.012, z = T.TOP; return [[-a, -b], [a, -b], [a, b], [-a, b]].map(([x, y]) => [M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]]); }

  /* 헤드폰 (형 12/12 데논 스타일 + 우리 로고): tools/headphone-blender.py 로 깎은 amp/headphone.glb — 무드를 처음 켤 때 한 번 읽음 */
  _hpItems() { const gl = this.gl, base = this.base, Z = T.FLOOR, off = [0, 0, 0];
    if (!this._hp) { this._hp = { g: null };
      import('../vinyl/glb.js?v=1').then(({ loadGLB }) => loadGLB(new URL('../amp/headphone.glb?v=4', import.meta.url).href)).then((parts) => { this._hp.g = parts.map((p) => [p.mat.name, G.mesh(gl, p.data)]); }).catch((e) => console.warn('headphone', e)); }
    if (!this._hp.g) return [];
    const M = this._hp.M = this._hp.M || G.chain(G.T(0.228, 0.015, Z), G.Rz(-62 * Math.PI / 180)), w = (q) => [M[0] * q[0] + M[4] * q[1] + M[12], M[1] * q[0] + M[5] * q[1] + M[13], q[2] + Z];
    if (!this._hp.c) { const { smoothPath, ribbon, loose } = base.wire, rb = 0.0012, rm = 0.0021 /* 형 12/12 '나뉘면 이어폰 쪽이 가늘던지 본체 쪽이 굵던지': 갈라진 선 지름 2.4mm, 합친 선 4.2mm */, fb = Z + rb + 0.0001, fm = Z + rm + 0.0001, jy = T.JACK[0], jz = T.JACK[1], jx = this._jx, Lp = base._lampP || [-0.30, 0.30];
      const a = w([0.05475, -0.0665, 0.0685]), a2 = w([0.05383, -0.0769, 0.0710]), b = w([-0.05475, -0.0665, 0.0685]), b2 = w([-0.05383, -0.0769, 0.0710]), D = [-0.170, 0.985], B0 = [0.1350, 0.1120], BL = 0.0230, BR = 0.0040, zb = Z + BR + 0.0001, ax = (t, o = 0, z = zb) => [B0[0] + D[0] * t + D[1] * o, B0[1] + D[1] * t - D[0] * o, z];   /* Y 스플리터 (형 12/12 '나뉘는 부분 어색, 장치 같은 거, 고급스럽게'): 형이 보낸 사진처럼 곧은 회색 알루미늄 통 + 굵은 쪽 검은 고무 목, 얇은 두 가닥은 나란히 바로 나옴. 축 D 위에 t(앞뒤)·o(옆) */
      const pa = smoothPath([a, a2, [0.168, -0.0745, Z + 0.067], [0.152, -0.0750, Z + 0.048], [0.137, -0.067, Z + 0.021], [0.125, -0.049, Z + 0.005], [0.120, -0.022, fb], [0.121, 0.010, fb], [0.1255, 0.043, fb], [0.1345, 0.073, fb], ax(-0.0170, 0.0023, fb + 0.0005), ax(-0.0060, 0.0014, zb - 0.0004), ax(0.0030, 0.0014)], 14, fb);
      const pb = smoothPath([b, b2, [b2[0] - 0.010, b2[1] - 0.001, Z + 0.067], [b2[0] - 0.018, b2[1] + 0.005, Z + 0.046], [b2[0] - 0.021, b2[1] + 0.018, Z + 0.018], [b2[0] - 0.018, b2[1] + 0.036, Z + 0.004], [0.1235, 0.078, fb], ax(-0.0170, -0.0023, fb + 0.0005), ax(-0.0060, -0.0014, zb - 0.0004), ax(0.0030, -0.0014)], 14, fb);
      const pm = smoothPath([ax(BL - 0.003), ax(BL + 0.0085, 0, zb - 0.0005), [0.1235, 0.1530, fm], [0.1075, 0.1575, fm], [0.0935, 0.1440, fm], [0.0905, 0.1120, fm], [0.0975, 0.076, fm], [0.1045, 0.054, fm], [0.1070, 0.037, fm + 0.002], [jx + 0.0320, jy + 0.0040, jz - 0.003], [jx + 0.0265, jy, jz], [jx + 0.0200, jy, jz]], 16, fm);   /* 갈래에서 뒤로 한 바퀴 돌아 오른쪽 잭으로 — CD 케이스 쪽(왼쪽)으로는 안 감 */
      const X = (pr, x) => { const d = G.alongX(G.lathe(pr, 24)); for (let i = 0; i < d.length; i += 6) { d[i] += x; d[i + 1] += jy; d[i + 2] += jz; } return d; };   /* 오른쪽으로 나오는 플러그 */
      const bar = (pr, o = 0) => { const d = G.lathe(pr, 48), q = new Float32Array(d.length); for (let k = 0; k < d.length; k += 6) { const P = ax(d[k + 2], o + d[k], zb + d[k + 1]); q[k] = P[0]; q[k + 1] = P[1]; q[k + 2] = P[2]; q[k + 3] = D[0] * d[k + 5] + D[1] * d[k + 3]; q[k + 4] = D[1] * d[k + 5] - D[0] * d[k + 3]; q[k + 5] = d[k + 4]; } return q; };
      const sp = G.mesh(gl, bar([[0, 0.0003], [BR - 0.0004, 0.0003], [BR - 0.0003, 0], [BR - 0.0001, 0.0001], [BR, 0.0003], [BR, BL - 0.0003], [BR - 0.0001, BL - 0.0001], [BR - 0.0003, BL], [BR - 0.0004, BL - 0.0003], [0, BL - 0.0003]]));
      const spB = G.mesh(gl, bar([[0.0029, BL - 0.0006], [0.0029, BL + 0.0052], [0.00295, BL + 0.0054], [0.00295, BL + 0.0060], [0.0028, BL + 0.0062], [0.0020, BL + 0.0062]]));   /* 검은 고무 목 */
      const blob = (cx, cy, rx, ry, an, k) => { const o = [], n = 36, c = Math.cos(an), s = Math.sin(an), P = (i) => { const t = i / n * 2 * Math.PI, x = rx * Math.cos(t), y = ry * Math.sin(t); return [cx + c * x - s * y, cy + s * x + c * y, Z + 0.0004, 1, k, 0]; }; for (let i = 0; i < n; i++) o.push(cx, cy, Z + 0.0004, 0, k, 0, ...P(i), ...P(i + 1)); return G.mesh(gl, new Float32Array(o)); };   /* 닿은 자리 부드러운 그늘 */
      const an = -62 * Math.PI / 180, ca = w([0.062, 0.006, 0]), cb = w([-0.062, 0.006, 0]), low = (p) => p.filter((q) => q[2] < Z + 0.011) /* 공중에 뜬 부분은 그림자가 멀리 엉뚱한 데 떨어져서 뺌 */, bp = []; for (let k = 0; k <= 10; k++) { const t = Math.PI * (0.10 + 0.80 * k / 10), q = w([0.068 * Math.cos(t), 0.096 + 0.058 * Math.sin(t), 0]); bp.push([q[0], q[1], Z + 0.010]); }
      this._hp.c = { cord: G.mesh(gl, G.merge(G.tube(pa, rb, 10), G.tube(pb, rb, 10), G.tube(loose(pm, 4.3, 0.004, fm), rm, 12))), sp, spB, plug: G.mesh(gl, G.merge(X([[0, 0.0002], [0.0032, 0.0002], [0.0032, 0.0150], [0.0027, 0.0160], [0.0024, 0.0225], [0, 0.0225]], jx))), band: G.mesh(gl, X([[0.0030, 0.0050], [0.0035, 0.0052], [0.0035, 0.0070], [0.0030, 0.0072]], jx)),
        sh: [blob(ca[0], ca[1], 0.034, 0.052, an, 0.75), blob(cb[0], cb[1], 0.034, 0.052, an, 0.75), ...bp.map((q) => blob(q[0], q[1], 0.026, 0.026, 0, 0.30)), G.mesh(gl, G.merge(ribbon(low(pa.slice(0, -5)), rb, Z, Lp), ribbon(low(pb.slice(0, -5)), rb, Z, Lp), ribbon([0, 0.25, 0.5, 0.75, 1].map((t) => ax(BL * t)), BR * 0.9, Z, Lp), ribbon(low(loose(pm, 4.3, 0.004, fm).slice(5)), rm, Z, Lp)))] }; }
    base._xSh = this._hp.c.sh;
    const LOOK = { Wood: [[1, 1, 1], 0.30, 0, 17, [0.9, 1.3]], Alu: [[0.80, 0.80, 0.82], 0.28, 1, 0, [0.5, 2.2], [0.035, 0.034, 0.033]], Leather: [[0.020, 0.020, 0.021], 0.46, 0, 18, [0.25, 0.9]], Cloth: [[0.006, 0.006, 0.006], 0.95, 0, 0, null], Black: [[0.012, 0.012, 0.013], 0.4, 0, 0, [0.3, 0.8]], Red: [[0.62, 0.015, 0.012], 0.35, 0, 0, [0.4, 1.0], [0.07, 0.002, 0.001]], Thread: [[0.07, 0.07, 0.072], 0.7, 0, 0, null], 'Logo silver': [[0.42, 0.38, 0.35], 0.75, 0, 17, null]   /* 형 12/12 '나무에 그냥 음각, 흰색 채우지 말고': 파인 자리도 같은 나무, 윤기 없이 조금 어둡게 */ };
    const it = this._hp.g.map(([n, me]) => { const L = LOOK[n] || LOOK.Black; return [me, M, L[0], L[1], L[2], L[3], L[5] || off, L[4]]; }), c = this._hp.c, I = G.ident();
    it.push([c.cord, I, [0.030, 0.030, 0.032], 0.6, 0, 14, off, null], [c.sp, I, [0.34, 0.35, 0.38], 0.34, 1, 0, [0.020, 0.020, 0.022], [0.4, 1.8]], [c.spB, I, [0.014, 0.014, 0.015], 0.45, 0, 0, off, [0.3, 0.8]], [c.plug, I, [0.014, 0.014, 0.015], 0.4, 0, 0, off, [0.3, 0.8]], [c.band, I, [0.74, 0.74, 0.76], 0.28, 1, 0, off, [0.5, 1.3]]);
    return it; }
  draw(st) { this.base.mirror(this, st, this.m.floor);   /* 바닥 흐린 반사 (형 12/12) */
    const base = this.base, gl = this.gl, c = base.canvas, m = this.m, I = G.ident(), cd = this.cd1, { MID, TOP, WELL } = T;
    const dpr = window.__apLite ? 1 : Math.min(2, window.__ss || window.devicePixelRatio || 1), w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const pn = st.pan || [0, 0], cam = base.camera({ ...st, zoom: 0, al: 3, at: [pn[0], pn[1], -0.064] });
    const off = [0, 0, 0], lit = st.lit == null ? 1 : st.lit, DARK = [0.012, 0.012, 0.013];
    const F3 = FIN3[st.finish] || FIN3.steel, COL = F3.col, KN = F3.knob, SH = [COL, F3.rough, F3.metal, 0, off, [0.5, 1.4]];
    const la = 1.75 * Math.max(0, Math.min(1, st.lid || 0));   /* 100°: 뒤로 젖힘 */
    const lidM = this._lidM = G.chain(G.T(0, T.B - 0.002, MID), Rx(-la), G.T(0, -(T.B - 0.002), -MID));
    const spin = G.chain(G.T(0, 0, WELL + 0.0068 + (st.discUp || 0)), G.Rz(-(st.spin || 0)), S3(T.DISC_S));
    const VM = (k) => { const [y, z] = T.VOL[k]; return G.T(sideX(y) - 0.0004 - (st.press === 5 + k ? 0.0010 : 0), y, z); };
    const P = (i) => { const [x, z] = T.BTN[i]; return G.chain(G.T(x, surfY(x) + 0.0006, z), FACE, G.T(0, 0, i === st.press ? -0.0012 : 0)); };
    const LVP = this.popR.begin(st, (st.amp && this.base.lvpAt ? this.base.lvpAt(0.10) : this.base.lvp)), POP = this.popR.on;   /* 컬러 방 */
    const items = [
      ...(window.__shotBare || POP ? [] : [[m.floor, I, [0.020, 0.020, 0.022], 0.55, 0, 5, off]]), [m.feet, I, DARK, 0.7, 0, 0, off],
      [m.shell, I, ...SH], [m.seam, I, [0.006, 0.006, 0.007], 0.8, 0, 0, off], [m.well, I, ...SH], [m.wfloor, I, ...SH], [m.plate, I, [0.88, 0.87, 0.84], 0.45, 0, 0, off, [0.3, 1.2]], [m.hub, I, [0.90, 0.89, 0.86], 0.4, 0, 0, off, [0.3, 1.2]], [m.hubPins, I, ORG, 0.35, 0, 0, off, [0.4, 1.2]],
      ...(() => { // 픽업 (CD 1 것을 판 크기 비율로)
        const C1 = cd.CD, [dx, dy] = C1.D, k = T.DISC_S, zf = C1.BODY_TOP + 0.0002, MM = G.chain(G.T(0, 0, WELL + 0.0004), S3(k), G.T(-dx, -dy, -zf));
        const sx = dx + C1.SLOT[0] + 0.009 + Math.max(0, Math.min(1, st.sled || 0)) * (C1.SLOT[2] - C1.SLOT[0] - 0.018), sl = G.chain(MM, G.T(sx, dy, 0)), fl = G.ident(); fl[0] = dx + C1.SLOT[2] - sx;
        return [[cd.m.slotBox, MM, [0.008, 0.008, 0.009], 0.8, 0, 0, off], [cd.m.rails, MM, [0.70, 0.70, 0.72], 0.22, 1, 0, off], [cd.m.motor, MM, [0.25, 0.25, 0.26], 0.4, 1, 0, off],
          [cd.m.sled, sl, [0.015, 0.015, 0.016], 0.55, 0, 0, off], [cd.m.lensRing, sl, [0.55, 0.55, 0.57], 0.3, 1, 0, off], [cd.m.lens, sl, [0.05, 0.03, 0.09], 0.05, 0, 0, off, [1.0, 0]], [cd.m.flex, G.chain(sl, fl), [0.42, 0.20, 0.035], 0.5, 0, 0, off]]; })(),
      [m.hinge, I, [0.025, 0.025, 0.027], 0.4, 0.3, 0, off, [0.3, 1.0]],
      [m.lcd, I, [0.004, 0.004, 0.005], 0.15, 0, 0, off, [0.6, 0]],
      ...T.BTN.map((b, i) => [m.btn, P(i), KN, 0.35, F3.metal * 0.6, 0, off, [0.4, 1.4]]),
      [m.pwrBtn, G.chain(G.T(T.PWR[0], surfY(T.PWR[0]) + 0.0005, T.PWR[1]), FACE, G.T(0, 0, st.press === 4 ? -0.001 : 0)), ORG, 0.35, 0, 0, off, [0.4, 1.4]],
      [m.pwrLed, G.chain(G.T(T.PWR[0] + 0.0055, surfY(T.PWR[0] + 0.0055) + 0.0001, T.PWR[1]), FACE), [0.02, 0.04, 0.08], 0.4, 0, 0, st.power === false ? [0.6, 0.08, 0.02] : [0.3, 0.9, 1.8]],
      [m.vbtn, VM(0), ORG, 0.35, 0, 0, off, [0.4, 1.4]], [m.vbtn, VM(1), ORG, 0.35, 0, 0, off, [0.4, 1.4]], [m.vPlus, VM(0), ORG, 0.35, 0, 0, off, [0.4, 1.4]], [m.vMinus, VM(1), ORG, 0.35, 0, 0, off, [0.4, 1.4]],   /* 주황 포인트 (형 2026-12-07 참고 사진) */
      [m.jack, G.T(this._jx, T.JACK[0], T.JACK[1]), [0.72, 0.72, 0.74], 0.3, 1, 0, off], [m.jackHole, G.T(this._jx + 0.0001, T.JACK[0], T.JACK[1]), [0.004, 0.004, 0.004], 0.9, 0, 0, off],
      [m.rJack, I, [0.72, 0.72, 0.74], 0.3, 1, 0, off], [m.rHole, I, [0.004, 0.004, 0.004], 0.9, 0, 0, off], [m.rPin, I, [0.72, 0.72, 0.74], 0.3, 1, 0, off],
      [m.hSlot, I, [0.006, 0.006, 0.007], 0.9, 0, 0, off], [m.hKnob, I, KN, 0.4, F3.metal * 0.6, 0, off, [0.3, 1.2]],
      [cd.m.edge, spin, [0.55, 0.56, 0.58], 0.2, 1, 0, off],
    ];
    const toon = +(st.toon || 0);
    const LV = LVP;   /* 무드: 그림자 지도를 오른쪽으로 옮겨 헤드폰 그림자가 끝에서 안 잘리게 */
    // 1. 그림자
    const SZ = base.shadowSize || 2048; gl.bindFramebuffer(gl.FRAMEBUFFER, base.fbo); gl.viewport(0, 0, SZ, SZ); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(base.dep.p); gl.uniformMatrix4fv(base.dep.u.uVP, false, LV);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
    const CX = st.amp ? [-0.182, -0.030] /* 케이스는 CD보다 살짝 뒤 */ : -0.20;
    base.roomFor(items, POP ? { ...st, amp: 0 } : st, { key: 'cd3', fz: T.FLOOR, box: [-T.A, -T.B, T.BOTTOM, T.A, T.B, T.TOP], noAmp: true, noSpk: true, lk: 0.72, lx: -0.005, ly: 0.085 /* 형 12/12 '스탠드 20% 줄이고 뒤로, CD가 주인공' */ });   /* 무드: 휴대용이라 스탠드 + 케이스만 (형 12/12) */
    if (/* 형 12/18 'cd3은 헤드폰 다시 살리고 원래 구도' */ ((st.amp && base._lampP) || POP) && !(st.amp && st.amp.ph && base.canvas.clientWidth < base.canvas.clientHeight)) items.push(...this._hpItems()); /* 형 12/13 '헤드폰이 안 보이고 선만 보여': 아이폰 세로 무드에선 헤드폰·선 빼기 (화면 밖이라) */   /* 헤드폰 (형 12/12) */
    items.push(...cd.caseItems(st, CX, T.FLOOR, cd.CD.R * T.DISC_S / 0.060));
    for (const [mesh, M] of [...items.filter((it) => it[0] !== m.floor && !it[0].noSh), [cd.m.disc, spin], ...this.popR.shadowItems()]) { gl.uniformMatrix4fv(base.dep.u.uM, false, M); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count); }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    // 2. 본 그림
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); const PT = base.partBox(this, st, cam.vp, [[...base.ring(spin, cd.CD.R + 0.001, 0), ...base.ring(spin, cd.CD.R + 0.001, 0.006)]], this.popR); if (POP) this.popR.clear(); else gl.clearColor(0.004, 0.004, 0.005, 1); if (!PT) gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow);
    const common = (u) => { gl.uniformMatrix4fv(u.uVP, false, cam.vp); gl.uniformMatrix4fv(u.uLVP, false, LV); this.popR.uni(u); gl.uniform3fv(u.uEye, cam.eye); gl.uniform1i(u.uShadow, 3); gl.uniform4f(u.uLamp, 0, 0, 0, 0); gl.uniform1f(u.uToon, toon); base.moodU(u, st); };
    let u = base.std.u; gl.useProgram(base.std.p); common(u); gl.uniform2f(u.uPivot, 9, 9); gl.uniform1f(u.uBot, T.BOTTOM); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, base.tex.jk); gl.uniform1i(u.uJk, 7); gl.activeTexture(gl.TEXTURE0); base.roomTex(u, st); if (st.amp) { gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, base.woodTex('walnut')); gl.activeTexture(gl.TEXTURE0); } gl.uniform4f(u.uFoot, 0, 0, T.A, T.B);
    gl.uniform1f(u.uWoodOn, 0); gl.activeTexture(gl.TEXTURE3);
    if (st.mono) monoItems(items, st.mono, m.floor, [m.shell, m.well, m.wfloor], []);
    for (const [mesh, M, col, ro, me, mode, emis, e2] of items) {
      gl.uniformMatrix4fv(u.uM, false, M); gl.uniform3fv(u.uCol, col); gl.uniform3fv(u.uEmis, emis); gl.uniform1f(u.uRough, ro); gl.uniform1f(u.uMetal, me); gl.uniform1i(u.uMode, mode);
      gl.uniform1f(u.uCoat, e2 ? e2[0] : 0); gl.uniform1f(u.uAmb, e2 ? e2[1] : 0); gl.uniform1f(u.uChrome, e2 && e2[2] ? 1 : 0); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
    }
    if (POP) (this.popR.dev = { c: SH[0], r: SH[1], m: SH[2] }, this.popR.cs = st.cdCase !== 'digipak' && cd.caseItems(st, CX, T.FLOOR, cd.CD.R * T.DISC_S / 0.060).length ? { x: CX.length ? CX[0] : CX, y: CX.length ? CX[1] : -0.03, k: cd.CD.R * T.DISC_S / 0.060 } : null, this.popR.draw(u, off));   /* 컬러 방 */
    // 판 그림 · 표시창 · 기호 (CD 1 셰이더)
    const pu = cd.prog.u; gl.useProgram(cd.prog.p); common(pu); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(pu.uTex, 0);
    if ((st.discUp || 0) < 0.6) { gl.bindTexture(gl.TEXTURE_2D, cd.tex.art); gl.uniform1i(pu.uKind, 0); gl.uniform1i(pu.uPr, cd.prCode); gl.uniform4fv(pu.uMonoA, st.mono && !st.mono.keepPr ? [...st.mono.labA, 1] : [0, 0, 0, 0]); gl.uniform3fv(pu.uMonoB, st.mono ? st.mono.labB : [1, 1, 1]); gl.uniform1f(pu.uSmear, Math.min(1.9, st.smear || 0)); gl.uniformMatrix4fv(pu.uM, false, spin); gl.bindVertexArray(cd.m.disc.vao); gl.drawArrays(gl.TRIANGLES, 0, cd.m.disc.count); }
    const reShadow = () => { gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow); gl.activeTexture(gl.TEXTURE0); };
    if (this._fCanvas) { cd._upload(this.tex.fl, this._fCanvas); this._fCanvas = null; reShadow(); }
    { const dk = st.finish === 'black'; gl.bindTexture(gl.TEXTURE_2D, this.tex.fl); gl.uniform1i(pu.uKind, 3); gl.uniformMatrix4fv(pu.uM, false, I); gl.uniform4f(pu.uRect, FPR[0], FPR[1], FPR[2], FPR[3]); gl.uniform4f(pu.uInk, 1, 1, 1, dk ? 0.55 : 0.45);
      gl.enable(gl.BLEND); if (dk) gl.blendFunc(gl.ONE, gl.ONE); else gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_COLOR); gl.depthMask(false); gl.bindVertexArray(m.fprint.vao); gl.drawArrays(gl.TRIANGLES, 0, m.fprint.count);
      if (this._engD) { cd._upload(this.tex.engD, this._engD); cd._upload(this.tex.engL, this._engL); this._engD = this._engL = null; reShadow(); }
      gl.bindTexture(gl.TEXTURE_2D, this.tex.engD); gl.uniform4f(pu.uInk, 1, 1, 1, dk ? 0.9 : 1); gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_COLOR); gl.drawArrays(gl.TRIANGLES, 0, m.fprint.count);   /* 음각: 그림자·글자 바닥 */
      gl.bindTexture(gl.TEXTURE_2D, this.tex.engL); gl.uniform4f(pu.uInk, 1, 1, 1, dk ? 0.18 : 0.35); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArrays(gl.TRIANGLES, 0, m.fprint.count);   /* 음각: 밝은 테 */
      gl.depthMask(true); gl.disable(gl.BLEND); }   /* 바닥 선 그림: 밝은 몸체엔 짙게, 검정엔 밝게 */
    const reShadow0 = () => { gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow); gl.activeTexture(gl.TEXTURE0); };
    if (this._infoDirty && this.tex.info) { cd._upload(this.tex.info, this.ic); this._infoDirty = false; reShadow(); }
    if (this.tex.info) { gl.bindTexture(gl.TEXTURE_2D, this.tex.info); gl.uniform1i(pu.uKind, 1); gl.uniformMatrix4fv(pu.uM, false, I); gl.uniform4f(pu.uRect, T.DISP[0], T.DISP[1], T.DISP[2], T.DISP[3]); gl.uniform1f(pu.uGlow, (st.power === false ? 0.1 : 0.8) * lit); gl.bindVertexArray(m.info.vao); gl.drawArrays(gl.TRIANGLES, 0, m.info.count); }
    if (this._printCanvas) { cd._upload(this.tex.print, this._printCanvas); this._printCanvas = null; reShadow(); }
    gl.bindTexture(gl.TEXTURE_2D, this.tex.print); gl.uniform1i(pu.uKind, 2); gl.uniformMatrix4fv(pu.uM, false, I); gl.uniform4f(pu.uRect, T.PRINT[0], T.PRINT[1], T.PRINT[2], T.PRINT[3]); gl.uniform4f(pu.uInk, ...F3.ink);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.bindVertexArray(m.print.vao); gl.drawArrays(gl.TRIANGLES, 0, m.print.count); gl.depthMask(true); gl.disable(gl.BLEND);
    if (this._rearCanvas) { cd._upload(this.tex.rear, this._rearCanvas); this._rearCanvas = null; reShadow(); }
    gl.bindTexture(gl.TEXTURE_2D, this.tex.rear); gl.uniform1i(pu.uKind, 5); gl.uniform4f(pu.uRect, T.RPRINT[0], T.RPRINT[1], T.RPRINT[2], T.RPRINT[3]); gl.uniform4f(pu.uInk, ...F3.ink);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.bindVertexArray(m.rPrint.vao); gl.drawArrays(gl.TRIANGLES, 0, m.rPrint.count); gl.depthMask(true); gl.disable(gl.BLEND);   /* 뒷면 글자 */
    gl.useProgram(base.std.p); gl.uniform1f(base.std.u.uChrome, 0); base._ampGlass(st, common);
    cd.caseClear(st, CX, T.FLOOR, common, cd.CD.R * T.DISC_S / 0.060);
    // 3. 뚜껑: 투명 아크릴 (검정 모델은 연기색) — 안쪽 면 먼저, 겉면 나중
    { const dk = st.finish === 'black'; u = base.std.u; gl.useProgram(base.std.p); common(u); gl.uniformMatrix4fv(u.uM, false, lidM); gl.uniform3fv(u.uCol, dk ? [0.03, 0.03, 0.035] : [0.80, 0.82, 0.85]); gl.uniform3fv(u.uEmis, off); gl.uniform1f(u.uRough, 0.04); gl.uniform1f(u.uMetal, 0); gl.uniform1i(u.uMode, 0); gl.uniform1f(u.uCoat, 1.0); gl.uniform1f(u.uAmb, 0.2);
      gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, toon === 2 ? 1 : dk ? 0.38 : 0.14); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); gl.depthMask(false);
      for (const lm of [m.lidIn, m.lidOut]) { gl.bindVertexArray(lm.vao); gl.drawArrays(gl.TRIANGLES, 0, lm.count); }
      if (toon !== 2) { /* 꺾이는 면 하이라이트: 반사만 더함 (두꺼운 아크릴 모서리가 빛을 모음) */
        gl.uniform3fv(u.uCol, [0.55, 0.56, 0.58]); gl.uniform3fv(u.uEmis, dk ? [0.014, 0.014, 0.015] : [0.024, 0.024, 0.026]); gl.uniform1f(u.uRough, 0.06); gl.uniform1f(u.uCoat, 1.0);
        gl.blendColor(0, 0, 0, dk ? 0.26 : 0.33); /* 형 2026-12-07: 더 가늘고 약하게 */ gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE); gl.bindVertexArray(m.lidEdge.vao); gl.drawArrays(gl.TRIANGLES, 0, m.lidEdge.count); }
      gl.depthMask(true); gl.disable(gl.BLEND); }
    this.popR.end([base.std, cd.prog]); base.partEnd();
    if (toon) { const OL = [...items.filter((it) => it[0] !== m.floor).map((it) => [it[0], it[1], 0, null, 0, false, null, it[0] === m.btn, it[0] === m.shell]), [cd.m.disc, spin, 1], [m.lidOut, lidM]]; base.outline(OL, cam.vp, toon); }
  }
}
