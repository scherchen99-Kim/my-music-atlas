// WebGL2 scene: a dark direct-drive style deck, the disc (drawn from the cut geometry) and the tonearm.
// World = physics world: origin at the spindle, +x right, +y away from the viewer, +z up, metres.
import * as G from './gl-util.js';
import { STD_VS, STD_FS, REC_VS, REC_FS, DEPTH_FS, KEY } from './shaders.js?v=sl2';
import { TAU } from './dsp.js';
import { drawLabel } from './label.js?v=or1';
import {
  ARM_LE, ARM_BETA, PIVOT_X, PIVOT_Y, ALPHA_REST, ALPHA_REST_M, R_DISC, R_LOCK, R_LEADIN, GROOVE_W, thetaForRadius, stylusXY,
} from './geometry.js?v=rs1';

const MD = -0.010; /* 스타일 1: 몸체를 1cm 낮춰 플래터가 두꺼워 보이게 — 판·바늘·암 높이는 그대로 */
const PIVOT_H = 0.030, DECK_Z = -0.022, FLOOR_Z = -0.080, FOV = 30 * Math.PI / 180, PHONE_Q = new URLSearchParams(location.search).get('phone') === '1', SHADOW = PHONE_Q ? 1024 : 2048; // 아이폰: 그림자 지도·화면 해상도를 낮춰 가볍게 (형 2026-11-29)
const CB = Math.cos(ARM_BETA), SB = Math.sin(ARM_BETA), lerp = (a, b, t) => a + (b - a) * t;
// arm tube: a J-shaped bend from the pivot to the headshell collar, in the arm frame (+x = pivot -> stylus)
const P3 = [ARM_LE - 0.040 * CB, 0.040 * SB, -0.0125];
const TUBE = G.bezier([0, 0, 0], [0.075 * Math.cos(0.28), 0.075 * Math.sin(0.28), -0.003], [P3[0] - 0.075 * CB, P3[1] + 0.075 * SB, -0.0085], P3, 32);
// 현대식 톤암을 일자로 (형 2026-11-29: 추–축–관이 한 줄, 헤드셸만 비스듬히 — 실제 직선 톤암처럼). 바늘 자리·재생 계산은 그대로
const P3S = [ARM_LE - 0.040, 0, -0.0125]; /* 헤드셸도 관과 한 줄 (형 2026-11-29) — 바늘 끝·축은 그대로 */
const STUBE = Array.from({ length: 21 }, (_, i) => [P3S[0] * i / 20, P3S[1] * i / 20, P3S[2] * i / 20]);
const SANG = 0;
const REST_PT = STUBE[13];
// 빈티지 톤암 (형 2026-11-29: 일자로 가다가 끝에서만 휨, 큰 검은 헤드셸)
// 형 2026-11-29 설계: 거치대에 쉴 때 곧은 관이 화면 세로로 똑바로(추–축–관 한 줄), 끝에서만 부드럽게 안쪽으로 휘어 헤드셸로
const VHD = [CB, -SB], VANG = Math.atan2(Math.sin(-Math.PI / 2 - ALPHA_REST), Math.cos(-Math.PI / 2 - ALPHA_REST)); // 쉴 때 세로가 되는 방향 (팔 기준 각도)
const VTUBE = (() => { const u = [Math.cos(VANG), Math.sin(VANG)], Ls = 0.082, K = [u[0] * Ls, u[1] * Ls, -0.0050], pts = []; // 곧은 부분은 반쯤, 그다음 길고 완만한 한 번의 곡선 (형 그림 오른쪽)
  for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push([K[0] * t, K[1] * t, K[2] * t]); }
  const bend = G.bezier(K, [K[0] + u[0] * 0.055, K[1] + u[1] * 0.055, K[2] - 0.003], [P3[0] - VHD[0] * 0.050, P3[1] - VHD[1] * 0.050, P3[2]], P3, 40);
  return pts.concat(bend.slice(1)); })();
const STROBE = [-0.158, -0.160], LAMP = [STROBE[0] + 0.7026 * 0.024, STROBE[1] + 0.7115 * 0.024, -0.013];
const BLACK = [0.012, 0.012, 0.013], CHROME = [0.62, 0.63, 0.66], AMBER = [1.0, 0.55, 0.12];

// 핑거 리프트 (형 2026-11-29 그림): 납작한 쇠띠가 셸 옆에서 직각으로 곧게 나가다 끝만 아래로 살짝 휨 — pts = [[y, z], …], 폭 x0..x1, 두께 t
function liftStrip(pts, x0, x1, t) {
  const v = [], q = (a, b, c, d, n) => { for (const P of [a, b, c, a, c, d]) v.push(...P, ...n); };
  for (let i = 0; i + 1 < pts.length; i++) {
    const [y1, z1] = pts[i], [y2, z2] = pts[i + 1], L = Math.hypot(y2 - y1, z2 - z1), ny = -(z2 - z1) / L, nz = (y2 - y1) / L, h = t / 2;
    const T1 = [y1 + ny * h, z1 + nz * h], T2 = [y2 + ny * h, z2 + nz * h], B1 = [y1 - ny * h, z1 - nz * h], B2 = [y2 - ny * h, z2 - nz * h];
    q([x0, ...T1], [x1, ...T1], [x1, ...T2], [x0, ...T2], [0, ny, nz]);
    q([x0, ...B2], [x1, ...B2], [x1, ...B1], [x0, ...B1], [0, -ny, -nz]);
    q([x0, ...B1], [x0, ...T1], [x0, ...T2], [x0, ...B2], [-1, 0, 0]);
    q([x1, ...B2], [x1, ...T2], [x1, ...T1], [x1, ...B1], [1, 0, 0]);
    if (i + 2 === pts.length) q([x0, ...B2], [x0, ...T2], [x1, ...T2], [x1, ...B2], [0, (y2 - y1) / L, (z2 - z1) / L]);
  }
  return new Float32Array(v);
}
const VLBL = [-0.168, -0.183, 0.132, -0.148], MLBL = [-0.140, -0.1865, 0.020, -0.1580], MLBL2 = [0.214, -0.1865, 0.274, -0.1720], VLBL2 = [0.209, -0.1860, 0.279, -0.1715]; // VLBL2: 스타일 2 나무 위 VOLUME (볼륨 홈 앞 끝 아래) // MLBL: 스타일 1 인쇄 자리 (버튼 앞 PLAY·PAUSE·STOP, 오른쪽 33⅓ RPM) // 빈티지 상판 인쇄 자리 x0,y0,x1,y1 (형 2026-11-29: 가라드처럼 레터링)
const TXT_FS = `#version 300 es
precision highp float; in vec3 vP, vN, vO; out vec4 o; uniform sampler2D uTex; uniform vec4 uRect, uInk;
void main() { vec2 uv = vec2((vO.x - uRect.x) / (uRect.z - uRect.x), (vO.y - uRect.y) / (uRect.w - uRect.y)); float a = texture(uTex, uv).a; if (a < 0.02 || vN.z < 0.5) discard; o = vec4(uInk.rgb, a * uInk.a); }`;
export class Renderer {
  constructor(canvas) {
    const gl = this.gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
    if (!gl) throw new Error('WebGL2 is required');
    this.canvas = canvas;
    this.std = G.program(gl, STD_VS, STD_FS); this.txt = G.program(gl, STD_VS, TXT_FS); this.rec = G.program(gl, REC_VS, REC_FS); this.dep = G.program(gl, STD_VS, DEPTH_FS);
    const m = (d) => G.mesh(gl, d), L = G.lathe, at = (d, x, y, z = 0) => [d, [x, y, z]];
    const foot = L([[0, FLOOR_Z], [0.026, FLOOR_Z], [0.028, FLOOR_Z + 0.002], [0.028, -0.066], [0.024, -0.062], [0, -0.062]], 32);
    const led = L([[0.0016, 0], [0.0016, 0.0006], [0, 0.0006]], 12);
    const [rx, ry] = [PIVOT_X + REST_PT[0] * Math.cos(ALPHA_REST) - REST_PT[1] * Math.sin(ALPHA_REST), PIVOT_Y + REST_PT[0] * Math.sin(ALPHA_REST) + REST_PT[1] * Math.cos(ALPHA_REST)];
    const [rxm, rym] = [PIVOT_X + REST_PT[0] * Math.cos(ALPHA_REST_M) - REST_PT[1] * Math.sin(ALPHA_REST_M), PIVOT_Y + REST_PT[0] * Math.sin(ALPHA_REST_M) + REST_PT[1] * Math.cos(ALPHA_REST_M)];
    const restZ = PIVOT_H + REST_PT[2] + 0.005 * REST_PT[0] / ARM_LE - 0.0042;
    const VR = VTUBE[20], [rxv, ryv] = [PIVOT_X + VR[0] * Math.cos(ALPHA_REST) - VR[1] * Math.sin(ALPHA_REST), PIVOT_Y + VR[0] * Math.sin(ALPHA_REST) + VR[1] * Math.cos(ALPHA_REST)], restZv = PIVOT_H + VR[2] + 0.005 * VR[0] / ARM_LE - 0.0040; /* 빈티지 거치대는 빈티지 관 아래 (형 2026-11-29: 판 위에 있던 것) */
    this.m = {
      floor: m(G.box(-60, -60, FLOOR_Z - 0.02, 60, 60, FLOOR_Z)),
      feet: m(G.merge(at(foot, -0.150, -0.155), at(foot, 0.235, -0.155), at(foot, -0.150, 0.155), at(foot, 0.235, 0.155))),
      body: m(G.rbox(-0.185, -0.19, 0.27, 0.19, -0.062, -0.030, 0.014, 0.002)),
      plate: m(G.rbox(-0.183, -0.188, 0.268, 0.188, -0.030, DECK_Z, 0.012, 0.0018)),
      platter: m(L([[0, -0.0215], [0.164, -0.0215], [0.1645, -0.0205], [0.1645, -0.0072], [0.1625, -0.0045], [0.1535, -0.0036], [0.1535, -0.0025], [0, -0.0025]], 160)),
      aPlatter: m(L([[0, DECK_Z + MD + 0.0008], [0.1490, DECK_Z + MD + 0.0008], [0.1505, DECK_Z + MD + 0.0023], [0.1505, -0.0038], [0.1492, -0.0025], [0, -0.0025]], 160)), aMat: m(L([[0.1480, -0.0025], [0.1480, -0.0013], [0, -0.0013]], 96)), /* 판 크기와 거의 같게 (형 2026-11-29: 튀어나오면 고급감 떨어짐) */ /* 스타일 1: 두꺼운 아크릴 플래터 (형 2026-11-29) */
      mat: m(L([[0.1495, -0.0025], [0.1495, -0.0013], [0, -0.0013]], 96)),
      spindle: m(L([[0.0036, -0.003], [0.0036, 0.009], [0.003, 0.0108], [0.0015, 0.0115], [0, 0.0115]], 24)),
      edge: m(G.cyl(R_DISC, R_DISC, -0.0013, 0, 128, false)), disc: m(G.annulus(0.0036, R_DISC, 56, 192)),
      strobe: m(G.merge(at(L([[0.019, DECK_Z], [0.019, -0.006], [0.0175, -0.0045], [0, -0.0045]], 32), STROBE[0], STROBE[1]))),
      lens: m(G.box(-0.0015, -0.006, -0.018, 0.0015, 0.006, -0.008)),
      buttons: m(G.merge(G.rbox(-0.139, -0.184, -0.097, -0.158, DECK_Z, DECK_Z + 0.004, 0.003, 0.0008),
        G.rbox(-0.088, -0.186, -0.066, -0.174, DECK_Z, DECK_Z + 0.003, 0.002, 0.0006), G.rbox(-0.060, -0.186, -0.038, -0.174, DECK_Z, DECK_Z + 0.003, 0.002, 0.0006))), // 뒤쪽 경첩 받침 두 개는 뺌 (형 2026-11-29)
      // Album Library: 둘째 버튼(곡 시작) 윗면에 연하게 음각한 ▶
      playIcon: m(new Float32Array([-0.0776, -0.1832, DECK_Z + 0.00304, 0, 0, 1, -0.0720, -0.1800, DECK_Z + 0.00304, 0, 0, 1, -0.0776, -0.1768, DECK_Z + 0.00304, 0, 0, 1])),
      // Album Library: 셋째 버튼(멈춤·거치대로) 윗면에 연하게 음각한 ■
      stopIcon: m(new Float32Array([-0.0492, -0.1828, DECK_Z + 0.00304, 0, 0, 1, -0.0436, -0.1828, DECK_Z + 0.00304, 0, 0, 1, -0.0436, -0.1772, DECK_Z + 0.00304, 0, 0, 1, -0.0492, -0.1828, DECK_Z + 0.00304, 0, 0, 1, -0.0436, -0.1772, DECK_Z + 0.00304, 0, 0, 1, -0.0492, -0.1772, DECK_Z + 0.00304, 0, 0, 1])),
      fader: m(G.rbox(0.2335, -0.118, 0.2545, -0.102, DECK_Z, DECK_Z + 0.009, 0.002, 0.001)), // Album Library: 볼륨 손잡이 (따로 움직임)
      slot: m(G.rbox(0.2385, -0.170, 0.2495, -0.050, DECK_Z, DECK_Z + 0.0005, 0.002, 0.0002)),
      btnL: [m(G.rbox(-0.128, -0.174, -0.106, -0.162, DECK_Z, DECK_Z + 0.003, 0.002, 0.0006)), m(G.rbox(-0.100, -0.174, -0.078, -0.162, DECK_Z, DECK_Z + 0.003, 0.002, 0.0006)), m(G.rbox(-0.072, -0.174, -0.050, -0.162, DECK_Z, DECK_Z + 0.003, 0.002, 0.0006))], /* 스타일 1 버튼 셋을 따로 — 누르면 그 버튼만 들어감 (형 2026-11-29) */ /* 스타일 1 버튼 셋 같은 크기·아이콘 없음 (형 2026-11-29): 곡 시작 · 잠시 멈춤 · 멈춤 */
      bLed1: m(G.merge(at(led, -0.124, -0.168, DECK_Z + 0.003))), bLed2: m(G.merge(at(led, -0.096, -0.168, DECK_Z + 0.003))), bLed3: m(G.merge(at(led, -0.068, -0.168, DECK_Z + 0.003))),
      vLed1: m(G.merge(at(led, -0.150, -0.168, DECK_Z + 0.0045))), vLed2: m(G.merge(at(led, -0.122, -0.168, DECK_Z + 0.0045))), vLed3: m(G.merge(at(led, -0.094, -0.168, DECK_Z + 0.0045))),
      ledStart: m(G.merge(at(led, -0.132, -0.1635, DECK_Z + 0.004))), led33: m(G.merge(at(led, -0.084, -0.180, DECK_Z + 0.003))),
      led45: m(G.merge(at(led, -0.056, -0.180, DECK_Z + 0.003))), ledPitch: m(G.merge(at(led, 0.229, -0.110, DECK_Z))),
      postV: m(G.merge(at(L([[0.0035, DECK_Z - 0.012], [0.0035, restZv - 0.003], [0.007, restZv - 0.003], [0.007, restZv], [0, restZv]], 20), rxv, ryv))), postM: m(G.merge(at(L([[0.0035, DECK_Z - 0.012], [0.0035, restZ - 0.003], [0.007, restZ - 0.003], [0.007, restZ], [0, restZ]], 20), rxm, rym))), /* 거치대 기둥: 빈티지 / 스타일 1 */
      tower: m(G.merge(at(L([[0.034, DECK_Z - 0.012], [0.034, -0.0195], [0.031, -0.018], [0.021, -0.018], [0.021, 0.008], [0.0185, 0.010], [0.0185, 0.045], [0.017, 0.0465], [0, 0.0465]], 48), PIVOT_X, PIVOT_Y),
        at(L([[0.0095, DECK_Z - 0.012], [0.0095, -0.012], [0.0085, -0.011], [0, -0.011]], 24), PIVOT_X + 0.047, PIVOT_Y + 0.012),
        at(L([[0.006, DECK_Z - 0.012], [0.006, -0.015], [0, -0.015]], 20), PIVOT_X + 0.042, PIVOT_Y - 0.046))),
      towerCap: m(G.merge(at(L([[0.012, 0.0466], [0.012, 0.0476], [0, 0.0476]], 32), PIVOT_X, PIVOT_Y),
        G.tube([[PIVOT_X + 0.042, PIVOT_Y - 0.046, -0.016], [PIVOT_X + 0.056, PIVOT_Y - 0.058, -0.004]], 0.0017, 10))),
      // arm frame
      tube: m(G.tube(STUBE, 0.0042, 20)), rear: m(G.cylX(0.0050, -0.054, 0.002)),
      weight: m(G.alongX(L([[0, -0.094], [0.0160, -0.094], [0.0172, -0.0925], [0.0172, -0.062], [0.0160, -0.0605], [0, -0.0605]], 40))),
      dial: m(G.alongX(L([[0.0135, -0.0605], [0.0135, -0.054], [0.0125, -0.053], [0, -0.053]], 40))),
      // headshell frame (+x = direction of groove travel, stylus tip at z = -PIVOT_H)
      collar: m(G.merge(at(G.alongX(L([[0.0042, -0.047], [0.0060, -0.047], [0.0060, -0.036], [0.0042, -0.036]], 24)), 0, 0, -0.0125),
        at(G.cyl(0.0014, 0.0014, -0.0122, -0.0116, 10), -0.012, 0.0045), at(G.cyl(0.0014, 0.0014, -0.0122, -0.0116, 10), -0.012, -0.0045),
        G.tube([[-0.0045, 0, -0.0270], [0, 0, -0.0297]], 0.00035, 8), G.cyl(0.00004, 0.0004, -0.0300, -0.0296, 8))),
      shell: m(G.merge(G.rbox(-0.037, -0.0095, 0.012, 0.0095, -0.0142, -0.0122, 0.003, 0.0005),
        liftStrip([[0.0090, -0.0130], [0.0270, -0.0130], [0.0295, -0.0132], [0.0318, -0.0139], [0.0336, -0.0150]], -0.0018, 0.0018, 0.0008), /* 핑거 리프트 (형 그림): 셸 옆에서 직각으로 곧게, 끝만 아래로 살짝 휨 */
        G.box(-0.0225, -0.0068, -0.0246, 0.0035, 0.0068, -0.0142))),
      holder: m(G.box(-0.0075, -0.0052, -0.0272, 0.0050, 0.0052, -0.0246)),
      vTube: m(G.tube(VTUBE, 0.0040, 18)), vRear: m(G.cylX(0.0050, -0.054, 0.002)),
      vShell: m(G.rbox(-0.041, -0.0115, 0.010, 0.0115, -0.0275, -0.0105, 0.0055, 0.0018)),
      vBadge: m(G.merge(at(G.cyl(0.0042, 0.0042, -0.0105, -0.0099, 24), -0.016, 0))),
      vLift: m(liftStrip([[0.0110, -0.0150], [0.0330, -0.0150], [0.0358, -0.0153], [0.0384, -0.0161], [0.0404, -0.0174]], -0.0020, 0.0020, 0.0009)), /* 핑거 리프트 (형 그림): 셸 옆 위쪽에서 직각으로 곧게, 끝만 아래로 살짝 휨 */
      vCollar: m(G.merge(at(G.alongX(L([[0.0046, -0.054], [0.0066, -0.054], [0.0066, -0.041], [0.0046, -0.041]], 24)), 0, 0, -0.0125))),
      // 빈티지 아이들러 드라이브 (형 2026-11-29: 1950~60년대 영국 명기 느낌, 이름·로고 없음) — 나무 받침대 + 크림 상판 + 별도 톤암 받침
      vPlinth: m(G.rbox(-0.2137, -0.200, 0.2907, 0.200, -0.11045, -0.028, 0.010, 0.003)), /* 형 2026-11-29: 높이 85% · 가로 95% */ // 옛 명기처럼 두꺼운 받침대 (형 2026-11-29): 바닥을 4.5cm 낮춤 · 둘레는 좁혀 판이 커 보이게 (판·암 위치는 그대로)
      vPlinthTop: m(G.rbox(-0.256, -0.239, 0.312, 0.239, -0.033, -0.031, 0.008, 0.0008)),
      vPlate: m(G.rbox(-0.182, -0.188, 0.150, 0.188, -0.028, DECK_Z, /* 상판이 나무에 묻혀 3mm만 보이게 (형 2026-11-29: 회색 띠) */ 0.030, 0.0018)),
      vArmBoard: m(G.rbox(0.150, -0.020, 0.257, 0.158, -0.028, DECK_Z - 0.001, 0.010, 0.002)),
      vKnob: m(G.merge(at(L([[0.0125, DECK_Z], [0.0125, DECK_Z + 0.010], [0.0110, DECK_Z + 0.0125], [0, DECK_Z + 0.0125]], 32), -0.118, -0.171))),
      vBtn: [m(G.rbox(-0.158, -0.169, -0.142, -0.153, DECK_Z, DECK_Z + 0.0045, 0.002, 0.0008)), m(G.rbox(-0.130, -0.169, -0.114, -0.153, DECK_Z, DECK_Z + 0.0045, 0.002, 0.0008)), m(G.rbox(-0.102, -0.169, -0.086, -0.153, DECK_Z, DECK_Z + 0.0045, 0.002, 0.0008))], /* 글자 자리 때문에 7mm 뒤로 (형 2026-11-29) */ vLbl: m(G.box(VLBL[0], VLBL[1], DECK_Z + 0.00015, VLBL[2], VLBL[3], DECK_Z + 0.00016)), mLbl: m(G.box(MLBL[0], MLBL[1], DECK_Z + 0.00015, MLBL[2], MLBL[3], DECK_Z + 0.00016)), mLbl2: m(G.box(MLBL2[0], MLBL2[1], DECK_Z + 0.00015, MLBL2[2], MLBL2[3], DECK_Z + 0.00016)), vLbl2: m(G.box(VLBL2[0], VLBL2[1], -0.02786, VLBL2[2], VLBL2[3], -0.02785)), /* 빈티지 사각 버튼 셋: 뒤쪽 버튼과 같은 x에서 시작, 순서는 스타일 1과 같음 (형 2026-11-29): 곡 시작 · 잠시 멈춤 · 멈춤 */
      vLevers: m(G.rbox(-0.158, 0.144, -0.118, 0.168, DECK_Z, DECK_Z + 0.003, 0.004, 0.001)),
      vDots: m(G.merge(...Array.from({ length: 96 }, (_, i) => { const a = i / 96 * Math.PI * 2, x = 0.1650 * Math.cos(a), y = 0.1650 * Math.sin(a); return G.box(x - 0.0011, y - 0.0011, -0.0172, x + 0.0011, y + 0.0011, -0.0118); }))), // 플래터 옆면 스트로브 점
    };
    this.wood = {}; /* 나무 사진 텍스처: 고를 때 처음 한 번 불러옴 */
    this.woodTex = (name) => { if (this.wood[name] !== undefined) return this.wood[name]; this.wood[name] = null; const img = new Image(); img.onload = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT); this.wood[name] = t; }; img.src = new URL('./wood/' + name + '.jpg?v=2', import.meta.url).href; return null; };
    this.shadowSize = SHADOW; /* CD·카세트도 같은 크기로 그림자 그림 (아이폰은 1024) */
    this.tex = { lut: gl.createTexture(), vis: gl.createTexture(), label: gl.createTexture(), shadow: gl.createTexture(), vlbl: gl.createTexture(), mlbl: gl.createTexture(), mlbl2: gl.createTexture(), vlbl2: gl.createTexture() };
    { // 빈티지 상판 글자: 버튼 아래 PLAY·PAUSE·STOP, 버튼 오른쪽 33⅓ RPM, 앞 오른쪽 TRANSCRIPTION TURNTABLE — 굵은 대문자, 높이 약 3mm
      const PPM = 12000, W = Math.round((VLBL[2] - VLBL[0]) * PPM), H = Math.round((VLBL[3] - VLBL[1]) * PPM), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
      const X = (v) => (v - VLBL[0]) * PPM, Y = (v) => H - (v - VLBL[1]) * PPM, cap = 0.003;
      x.fillStyle = '#fff'; x.font = '600 ' + Math.round(cap * PPM * 1.38) + 'px "Gill Sans", "Gill Sans MT", Pretendard, sans-serif'; /* 가라드(영국) 시대 글꼴 (형 2026-11-29: 너무 현대적) */ try { x.letterSpacing = Math.round(cap * PPM * 0.2) + 'px'; } catch (e) {} x.textBaseline = 'middle'; x.textAlign = 'center';
      [['PLAY', -0.150], ['PAUSE', -0.122], ['STOP', -0.094]].forEach(([t, cx]) => x.fillText(t, X(cx), Y(-0.176)));
      x.textAlign = 'left'; x.fillText('33\u2153 RPM', X(-0.078), Y(-0.161));
      x.textAlign = 'right'; x.fillText('TRANSCRIPTION TURNTABLE', X(0.128), Y(-0.176));
      { const W2 = Math.round((VLBL2[2] - VLBL2[0]) * PPM), H2 = Math.round((VLBL2[3] - VLBL2[1]) * PPM), c2 = document.createElement('canvas'); c2.width = W2; c2.height = H2; const x2 = c2.getContext('2d');
        x2.fillStyle = '#fff'; x2.font = x.font; try { x2.letterSpacing = x.letterSpacing; } catch (e) {} x2.textBaseline = 'middle'; x2.textAlign = 'center'; x2.fillText('VOLUME', (0.244 - VLBL2[0]) * PPM, H2 / 2); /* 나무 위 볼륨 홈 아래 (형 2026-11-29: 옆과 같은 서체) */
        gl.bindTexture(gl.TEXTURE_2D, this.tex.vlbl2); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c2); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
      gl.bindTexture(gl.TEXTURE_2D, this.tex.vlbl); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    { // 스타일 1 글자 (형 2026-11-29: 현대적인 가는 서체) — 버튼 앞 PLAY·PAUSE·STOP, 버튼 오른쪽 33⅓ RPM
      const PPM = 12000, W = Math.round((MLBL[2] - MLBL[0]) * PPM), H = Math.round((MLBL[3] - MLBL[1]) * PPM), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
      const X = (v) => (v - MLBL[0]) * PPM, Y = (v) => H - (v - MLBL[1]) * PPM, cap = 0.0024;
      x.fillStyle = '#fff'; x.font = '300 ' + Math.round(cap * PPM * 1.38) + 'px "Helvetica Neue", "Avenir Next", Helvetica, Pretendard, sans-serif'; try { x.letterSpacing = Math.round(cap * PPM * 0.32) + 'px'; } catch (e) {} x.textBaseline = 'middle'; x.textAlign = 'center';
      [['PLAY', -0.117], ['PAUSE', -0.089], ['STOP', -0.061]].forEach(([t, cx]) => x.fillText(t, X(cx), Y(-0.1805)));
      x.textAlign = 'left'; x.fillText('33\u2153 RPM', X(-0.043), Y(-0.168));
      { const W2 = Math.round((MLBL2[2] - MLBL2[0]) * PPM), H2 = Math.round((MLBL2[3] - MLBL2[1]) * PPM), c2 = document.createElement('canvas'); c2.width = W2; c2.height = H2; const x2 = c2.getContext('2d');
        x2.fillStyle = '#fff'; x2.font = x.font; try { x2.letterSpacing = x.letterSpacing; } catch (e) {} x2.textBaseline = 'middle'; x2.textAlign = 'center'; x2.fillText('VOLUME', (0.244 - MLBL2[0]) * PPM, H2 / 2); /* 볼륨 홈 앞 끝 아래 (형 2026-11-29) */
        gl.bindTexture(gl.TEXTURE_2D, this.tex.mlbl2); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c2); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
      gl.bindTexture(gl.TEXTURE_2D, this.tex.mlbl); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    gl.bindTexture(gl.TEXTURE_2D, this.tex.shadow);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SHADOW, SHADOW, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, p, v);
    this.fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.tex.shadow, 0);
    gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const c = [0.04, 0, -0.02], eye = c.map((v, i) => v + KEY[i]);
    this.lvp = G.mul(G.ortho(-0.46, 0.46, -0.46, 0.46, 0.3, 1.7), G.lookAt(eye, c).m);
    this.info = null; this.cam = null;
    this.setLabel(['']);
    gl.enable(gl.DEPTH_TEST);
  }

  setLabel(titles) {
    const c = drawLabel(titles);                 // the artwork is in label.js
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.tex.label);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  }

  // rec: record metadata (rTab, thetaEnd, warp, ecc, scratches, condition, tracks); vis: { data, cols, rows }
  setRecord(rec, vis) {
    const gl = this.gl, lut = new Float32Array(2048), rLo = R_LOCK - 0.002, rHi = R_LEADIN + 0.002;
    for (let i = 0; i < 2048; i++) lut[i] = thetaForRadius(rec.rTab, rLo + (rHi - rLo) * i / 2047) / TAU;
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.bindTexture(gl.TEXTURE_2D, this.tex.lut);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, 2048, 1, 0, gl.RED, gl.FLOAT, lut);
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
    gl.bindTexture(gl.TEXTURE_2D, this.tex.vis);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, vis.cols, vis.rows, 0, gl.RED, gl.UNSIGNED_BYTE, vis.data);
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const warp = new Float32Array(9), scr = new Float32Array(48);
    (rec.warp || []).slice(0, 3).forEach((w, i) => warp.set([w.k, w.amp, w.ph], i * 3));
    (rec.scratches || []).slice(0, 12).forEach((s, i) => scr.set([s.r0, s.r1, s.phi0, s.phi1], i * 4));
    this.info = { rLo, rHi, rows: vis.rows, revEnd: rec.thetaEnd / TAU, warp, scr, nScr: Math.min(12, (rec.scratches || []).length), dust: rec.condition?.dust ?? 0, ecc: rec.ecc || [0, 0] };
    this.setLabel(rec.tracks.map((t) => t.title || 'Untitled'));
  }

  // orbit camera: st.az (around the deck), st.el (elevation), st.zoom (0 = whole deck, 1 = at the stylus, < 0 = further away)
  camera(st) {
    const c = this.canvas, asp = c.width / c.height, z = st.zoom, zi = Math.max(0, z), [sx, sy] = stylusXY(st.al);
    const ae = st.aspEff || asp; // Album Library: 양쪽 정보창 사이 폭 기준으로 크기 맞춤
    const pn = st.pan || [0, 0]; // Album Library: 화면 이동
    const at = st.at || [lerp(0.042, sx, zi) + pn[0], lerp(0, sy, zi) + pn[1], lerp(-0.015, 0, zi)], base = Math.max(0.95, 0.95 * 1.5 / ae);
    const dist = (st.distK || 1) * (st.dist || (z >= 0 ? lerp(base, 0.06, z) : base * Math.exp(-0.9 * z))), ce = Math.cos(st.el);   // z < 0 pulls back
    const eye = [at[0] + dist * ce * Math.sin(st.az), at[1] - dist * ce * Math.cos(st.az), at[2] + dist * Math.sin(st.el)];
    const v = G.lookAt(eye, at);
    const sh = G.ident(); sh[12] = st.shift || 0; sh[13] = st.shiftY || 0; // Album Library: 화면 안에서 덱을 옆으로 옮김(렌즈 시프트)
    this.cam = { eye, asp, shift: st.shift || 0, shiftY: st.shiftY || 0, ...v, vp: G.mul(sh, G.mul(G.perspective(FOV, asp, lerp(0.05, 0.004, zi), 150), v.m)) };
    return this.cam;
  }

  // world (x, y) on the horizontal plane at height z under a pointer position
  pick(clientX, clientY, z = 0) {
    const cam = this.cam; if (!cam) return null;
    const b = this.canvas.getBoundingClientRect(), t = Math.tan(FOV / 2);
    const nx = ((clientX - b.left) / b.width * 2 - 1 - (cam.shift || 0)) * t * cam.asp, ny = (1 - (clientY - b.top) / b.height * 2 - (cam.shiftY || 0)) * t;
    const d = [0, 1, 2].map((i) => cam.fwd[i] + nx * cam.right[i] + ny * cam.up[i]);
    if (d[2] >= -1e-6) return null;
    const k = (z - cam.eye[2]) / d[2];
    return [cam.eye[0] + k * d[0], cam.eye[1] + k * d[1]];
  }

  // distance (m) from a point on the arm's plane to the tonearm (tube or headshell), for grabbing it
  armDistance(p, al) {
    const ca = Math.cos(al), sa = Math.sin(al), [sx, sy] = stylusXY(al);
    let best = Math.hypot(p[0] - sx, p[1] - sy) - 0.02;
    for (const T of [STUBE.slice(5), VTUBE.slice(6)]) for (const q of T) { // 지금 톤암 모양(일자·빈티지) 어디를 잡아도
      const x = PIVOT_X + q[0] * ca - q[1] * sa, y = PIVOT_Y + q[0] * sa + q[1] * ca;
      best = Math.min(best, Math.hypot(p[0] - x, p[1] - y));
    }
    return best;
  }

  // st: { thp, al, zt (stylus height above the disc), zoom, az, el, motor, rpm }
  draw(st) {
    const gl = this.gl, c = this.canvas, m = this.m, I = G.ident(), info = this.info, ecc = info ? info.ecc : [0, 0];
    const dpr = Math.min(PHONE_Q ? 1.5 : 2, window.devicePixelRatio || 1), w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const cam = this.camera(st);
    const spin = G.Rz(-st.thp), discM = G.chain(G.T(0, 0, st.discUp || 0), spin, G.T(ecc[0], ecc[1], 0)); /* LP 고르면 판이 위에서 내려앉음 (형 2026-12-01) */
    const arm = G.chain(G.T(PIVOT_X, PIVOT_Y, PIVOT_H), G.Rz(st.al), G.Ry(-Math.asin(Math.max(-0.2, Math.min(0.2, st.zt / ARM_LE)))));
    const head = G.chain(arm, G.T(ARM_LE, 0, 0), G.Rz(-ARM_BETA)), armS = G.chain(arm, G.Rz(SANG)), headS = G.chain(arm, G.T(ARM_LE, 0, 0)); // 뒤쪽 추를 일자 관과 한 줄로
    const lensM = G.chain(G.T(STROBE[0] + 0.7026 * 0.0185, STROBE[1] + 0.7115 * 0.0185, 0), G.Rz(0.7917));
    const on = st.motor ? 1 : 0, r33 = st.led33 != null ? st.led33 : (st.rpm < 40 || st.rpm > 70), // Album Library: 둘째 버튼 = 곡 시작 버튼 불
      r45 = st.led45 != null ? st.led45 : st.rpm > 40, off = [0, 0, 0];
    const glow = (k, col = AMBER) => col.map((v) => v * 2.2 * k);
    // [mesh, model, albedo, roughness, metalness, mode, emissive]
    const D = G.T(0, 0, MD);
    const items = [
      [m.floor, D, [0.020, 0.020, 0.022], 0.55, 0, 5, off], [m.feet, D, BLACK, 0.8, 0, 0, off],
      [m.body, D, (st.skin && st.skin.body) || BLACK, (st.skin && st.skin.rough) || 0.62, 0, st.skin && st.skin.wood ? 7 : 0, off, st.skin ? [st.skin.coat || 0, st.skin.amb || 0] : null], [m.plate, D, (st.skin && st.skin.plate) || [0.045, 0.047, 0.052], (st.skin && st.skin.rough) || 0.46, st.skin ? st.skin.metal : 0.75, st.skin && st.skin.wood ? 7 : 2, off, st.skin ? [st.skin.coat || 0, st.skin.amb || 0] : null], // Album Library: 몸체 색 (형 2026-11-28)
      [m.aPlatter, spin, [0.035, 0.035, 0.038], 0.05, 0, 0, off, [1.0, 1.6]] /* 검정 아크릴: 광택 코팅 + 주변광 (형 2026-11-29) */, [m.aMat, spin, [0.010, 0.010, 0.010], 0.9, 0, 0, off],
      [m.spindle, I, CHROME, 0.14, 1, 1, off],
      [m.strobe, D, [0.02, 0.02, 0.022], 0.4, 0.5, 0, off], [m.lens, G.chain(D, lensM), [0.15, 0.01, 0.01], 0.3, 0, 0, [2.4 * on, 0.16 * on, 0.05 * on]],
      ...m.btnL.map((mb, k) => [mb, k === st.press ? G.chain(D, G.T(0, 0, -0.0018)) : D, [0.028, 0.028, 0.030], 0.42, 0.3, 0, off]), /* 누른 버튼 1.8mm 들어감 */ [m.slot, D, [0.004, 0.004, 0.004], 0.25, 0, 0, off],
      [m.bLed1, st.press === 0 ? G.chain(D, G.T(0, 0, -0.0018)) : D, [0.05, 0.03, 0.01], 0.3, 0, 0, glow(r33 ? 1 : 0)], [m.bLed2, st.press === 1 ? G.chain(D, G.T(0, 0, -0.0018)) : D, [0.05, 0.03, 0.01], 0.3, 0, 0, glow(on)],
      [m.bLed3, st.press === 2 ? G.chain(D, G.T(0, 0, -0.0018)) : D, [0.05, 0.015, 0.012], 0.3, 0, 0, glow(r45 ? 1 : 0, [1.0, 0.10, 0.07])], [m.ledPitch, D, [0.01, 0.05, 0.02], 0.3, 0, 0, glow(st.ledPitch != null ? st.ledPitch : 1, [0.2, 1.0, 0.35])], [m.fader, G.T(0, st.faderY || 0, MD), [0.028, 0.028, 0.030], 0.42, 0.3, 0, off],
      [m.postM, I, [0.020, 0.020, 0.022], 0.38, 0.6, 0, off], [m.tower, I, [0.020, 0.020, 0.022], 0.38, 0.6, 0, off], [m.towerCap, I, CHROME, 0.16, 1, 0, off],
      [m.tube, arm, [0.30, 0.30, 0.32], 0.16, 1, 0, off], [m.rear, armS, [0.30, 0.30, 0.32], 0.16, 1, 0, off], [m.weight, armS, [0.022, 0.022, 0.024], 0.42, 0.7, 0, off], [m.dial, armS, CHROME, 0.28, 1, 0, off],
      [m.collar, headS, CHROME, 0.2, 1, 0, off], [m.shell, headS, [0.014, 0.014, 0.015], 0.4, 0.2, 0, off], [m.holder, headS, [0.80, 0.36, 0.05], 0.42, 0, 0, off],
    ];
    const armV = G.chain(arm, G.Rz(VANG)); // 빈티지: 뒤쪽 추를 일자 관과 한 줄로
    if (st.model === 'vintage') { // 빈티지 아이들러: 나무 받침대 · 크림(또는 고른 색) 상판 · 은색 플래터와 톤암 (형 2026-11-29)
      const WOODS = { oak: [0.22, 0.135, 0.065], honey: [0.27, 0.080, 0.010], walnut: [0.075, 0.034, 0.014], cherry: [0.17, 0.035, 0.020], black: [0.008, 0.0075, 0.0075], bubinga: [0.20, 0.06, 0.035] }, PLATES = { cream: [0.42, 0.39, 0.31], grey: [0.26, 0.27, 0.28] }; // 나무 3 · 상판 2 (형 2026-11-29)
      const pc = PLATES[st.vplate] || PLATES.cream, wood = WOODS[st.vwood] || WOODS.walnut, SILVER = [0.70, 0.71, 0.73];
      items.length = 0;
      items.push([m.floor, G.T(0, 0, -0.0325), /* 받침 높이 85%에 맞춰 바닥도 올림 */ [0.020, 0.020, 0.022], 0.55, 0, 5, off],
        [m.vPlinth, I, wood, 0.40, 0, 7, off, [st.vwood === 'black' ? 0.25 : 0.40, st.vwood === 'black' ? 0.06 : 0.15]], /* 검정 나무 받침은 더 어둡게 (형 2026-11-29) */
        [m.vPlate, I, pc, 0.72, 0.25, 8, off, [0.0, 0.45]], /* 해머톤 도장: 광택 코팅 없음 (형 2026-11-29) */ [m.vArmBoard, I, [0.014, 0.014, 0.015], 0.45, 0, 0, off, [0.4, 0.3]],
        [m.platter, spin, [0.50, 0.51, 0.53], 0.22, 1, 3, off], [m.vDots, spin, [0.015, 0.015, 0.016], 0.5, 0, 0, off], [m.mat, spin, [0.010, 0.010, 0.010], 0.9, 0, 0, off],
        [m.spindle, I, CHROME, 0.14, 1, 1, off], /* 뒤쪽 사각 버튼은 기능이 없어 뺌 (형 2026-11-29) */ ...m.vBtn.map((mb, k) => [mb, k === st.press ? G.T(0, 0, -0.0025) : I, SILVER, 0.18, 1, 0, off]),
        [m.fader, G.T(0, st.faderY || 0, -0.0055), [0.028, 0.028, 0.030], 0.42, 0.3, 0, off], [m.slot, G.T(0, 0, -0.0055), [0.004, 0.004, 0.004], 0.25, 0, 0, off], // 나무 윗면에 딱 붙게
        [m.vLed1, st.press === 0 ? G.T(0, 0, -0.0025) : I, [0.05, 0.03, 0.01], 0.3, 0, 0, glow(r33 ? 1 : 0)], [m.vLed2, st.press === 1 ? G.T(0, 0, -0.0025) : I, [0.05, 0.03, 0.01], 0.3, 0, 0, glow(on)], [m.vLed3, st.press === 2 ? G.T(0, 0, -0.0025) : I, [0.05, 0.015, 0.012], 0.3, 0, 0, glow(r45 ? 1 : 0, [1.0, 0.10, 0.07])],
        [m.tower, I, [0.020, 0.020, 0.022], 0.38, 0.6, 0, off], [m.postV, I, [0.020, 0.020, 0.022], 0.38, 0.6, 0, off], [m.towerCap, I, SILVER, 0.16, 1, 0, off],
        [m.vTube, arm, SILVER, 0.12, 1, 1, off], [m.vRear, armV, SILVER, 0.12, 1, 1, off], [m.weight, armV, [0.025, 0.025, 0.027], 0.35, 0.6, 0, off], [m.dial, armV, CHROME, 0.28, 1, 0, off],
        [m.vCollar, head, CHROME, 0.18, 1, 1, off], [m.vShell, head, [0.010, 0.010, 0.011], 0.18, 0.2, 0, off], [m.vBadge, head, [0.75, 0.55, 0.18], 0.25, 1, 1, off], [m.vLift, head, [0.78, 0.58, 0.20], 0.25, 1, 0, off]);
    }
    if (info) items.push([m.edge, discM, [0.008, 0.008, 0.008], 0.22, 0, 0, off]);

    // 1. shadow map from the key light
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.viewport(0, 0, SHADOW, SHADOW); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.dep.p); gl.uniformMatrix4fv(this.dep.u.uVP, false, this.lvp);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
    for (let i = 1; i < items.length; i++) { gl.uniformMatrix4fv(this.dep.u.uM, false, items[i][1]); gl.bindVertexArray(items[i][0].vao); gl.drawArrays(gl.TRIANGLES, 0, items[i][0].count); }
    if (info && (st.discUp || 0) > 0.0005) { gl.uniformMatrix4fv(this.dep.u.uM, false, discM); gl.bindVertexArray(m.disc.vao); gl.drawArrays(gl.TRIANGLES, 0, m.disc.count); } /* 내려오는 판은 판 전체가 그림자를 드리움 (형 2026-12-01: 테두리만 고리 모양 그림자로 떠 보이던 것) — 앉으면 밑이 가려져 필요 없음 */
    gl.disable(gl.POLYGON_OFFSET_FILL);

    // 2. beauty pass
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h);
    if (st.bare) gl.clearColor(0, 0, 0, 1); else gl.clearColor(0.004, 0.004, 0.005, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.tex.shadow);
    const common = (u) => {
      gl.uniformMatrix4fv(u.uVP, false, cam.vp); gl.uniformMatrix4fv(u.uLVP, false, this.lvp); gl.uniform3fv(u.uEye, cam.eye);
      gl.uniform1i(u.uShadow, 3); gl.uniform4f(u.uLamp, LAMP[0], LAMP[1], LAMP[2], st.model === 'vintage' ? 0 : on); /* 빨간 스트로브 불빛은 스타일 1에만 (형 2026-11-29: 스타일 2에 남아 있던 것) */
    };
    let u = this.std.u;
    gl.useProgram(this.std.p); common(u); gl.uniform2f(u.uPivot, PIVOT_X, PIVOT_Y); { const s1w = st.model !== 'vintage' && st.skin && st.skin.wood, wt = st.model === 'vintage' ? this.woodTex(st.vwood || 'walnut') : s1w ? this.woodTex(st.skin.wood) : null; if (st.model === 'vintage') gl.uniform4f(u.uWoodBox, -0.2137, 0.2907, -0.200, -0.028); else gl.uniform4f(u.uWoodBox, -0.185, 0.27, -0.19, DECK_Z + MD); /* 스타일 1 원목 (형 2026-11-29) */ gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, wt); gl.uniform1i(u.uWood, 5); gl.uniform1f(u.uWoodOn, wt ? 1 : 0); const wtint = st.vwood === 'bubinga' ? [0.72, 0.86, 0.95, 0.75] : [1, 1, 1, 0]; gl.uniform4f(u.uWoodTint, wtint[0], wtint[1], wtint[2], wtint[3]); gl.activeTexture(gl.TEXTURE0); } if (st.model === 'vintage') { gl.uniform4f(u.uFoot, 0.0385, 0, 0.2522, 0.200); gl.uniform1f(u.uBot, -0.11045); } else { gl.uniform4f(u.uFoot, 0.0425, 0, 0.2275, 0.19); gl.uniform1f(u.uBot, -0.062); }
    for (const [mesh, M, col, rough, metal, mode, emis, ex] of st.bare ? items.slice(1) : items) {      // bare: no table under the deck
      gl.uniformMatrix4fv(u.uM, false, M); gl.uniform3fv(u.uCol, col); gl.uniform3fv(u.uEmis, emis);
      gl.uniform1f(u.uRough, rough); gl.uniform1f(u.uMetal, metal); gl.uniform1i(u.uMode, mode);
      gl.uniform1f(u.uCoat, ex ? ex[0] : 0); gl.uniform1f(u.uAmb, ex ? ex[1] : 0);
      gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
    }
    if (st.model === 'vintage') { // 상판 인쇄 글자 (해머톤 판 위 검정)
      const tu = this.txt.u; gl.useProgram(this.txt.p); gl.uniformMatrix4fv(tu.uVP, false, cam.vp); gl.uniformMatrix4fv(tu.uM, false, G.ident());
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex.vlbl); gl.uniform1i(tu.uTex, 0); gl.uniform4f(tu.uRect, VLBL[0], VLBL[1], VLBL[2], VLBL[3]); gl.uniform4f(tu.uInk, 0.02, 0.02, 0.02, 0.82);
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      gl.bindVertexArray(this.m.vLbl.vao); gl.drawArrays(gl.TRIANGLES, 0, this.m.vLbl.count);
      gl.bindTexture(gl.TEXTURE_2D, this.tex.vlbl2); gl.uniform4f(tu.uRect, VLBL2[0], VLBL2[1], VLBL2[2], VLBL2[3]); gl.uniform4f(tu.uInk, 0.92, 0.90, 0.86, 0.85); /* 짙은 나무 위엔 밝은 글자 */ gl.bindVertexArray(this.m.vLbl2.vao); gl.drawArrays(gl.TRIANGLES, 0, this.m.vLbl2.count); gl.depthMask(true); gl.disable(gl.BLEND);
    } else { // 스타일 1 상판 글자: 어두운 상판엔 흰색, 밝은 상판엔 검정
      const pl = (st.skin && (st.skin.plate || st.skin.body)) || [0.012, 0.012, 0.013], lum = pl[0] * 0.3 + pl[1] * 0.59 + pl[2] * 0.11, dk = lum < 0.2 || (st.skin && st.skin.wood);
      const tu = this.txt.u; gl.useProgram(this.txt.p); gl.uniformMatrix4fv(tu.uVP, false, cam.vp); gl.uniformMatrix4fv(tu.uM, false, G.T(0, 0, MD));
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex.mlbl); gl.uniform1i(tu.uTex, 0); gl.uniform4f(tu.uRect, MLBL[0], MLBL[1], MLBL[2], MLBL[3]); gl.uniform4f(tu.uInk, dk ? 0.85 : 0.03, dk ? 0.85 : 0.03, dk ? 0.85 : 0.03, dk ? 0.7 : 0.8);
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      gl.bindVertexArray(this.m.mLbl.vao); gl.drawArrays(gl.TRIANGLES, 0, this.m.mLbl.count);
      gl.bindTexture(gl.TEXTURE_2D, this.tex.mlbl2); gl.uniform4f(tu.uRect, MLBL2[0], MLBL2[1], MLBL2[2], MLBL2[3]); gl.bindVertexArray(this.m.mLbl2.vao); gl.drawArrays(gl.TRIANGLES, 0, this.m.mLbl2.count); gl.depthMask(true); gl.disable(gl.BLEND);
    }
    if (!info) return;
    u = this.rec.u;
    gl.useProgram(this.rec.p); common(u); gl.uniformMatrix4fv(u.uM, false, discM);
    gl.uniform3fv(u.uWarp, info.warp); gl.uniform4fv(u.uScr, info.scr); gl.uniform1i(u.uNScr, info.nScr);
    gl.uniform1f(u.uRLo, info.rLo); gl.uniform1f(u.uRHi, info.rHi); gl.uniform1f(u.uRows, info.rows);
    gl.uniform1f(u.uRevEnd, info.revEnd); gl.uniform1f(u.uW, GROOVE_W); gl.uniform1f(u.uDust, info.dust);
    [['uLut', this.tex.lut], ['uVis', this.tex.vis], ['uLabel', this.tex.label]].forEach(([name, tex], i) => {
      gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(u[name], i);
    });
    gl.bindVertexArray(m.disc.vao); gl.drawArrays(gl.TRIANGLES, 0, m.disc.count);
  }
}
