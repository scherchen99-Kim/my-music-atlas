// Atlas — 탁상 라디오 (형 2026-11-30: TAPE 다음 RADIO, 다이얼을 돌려 가며 듣는 라디오).
// 구조: 원목 통(두께 1.2cm, 바깥 모서리 둥글게) 안에 5mm 들어가 끼운 앞판(도장).
// 앞판 위쪽 = 천을 씌운 스피커 (앞판 구멍 3mm 뒤), 가운데 = 가로로 긴 유리 눈금창 (창 9mm 뒤에 인쇄한 눈금판, 뒤에서 전구가 비춤, 빨간 바늘),
// 아래 = 왼쪽 VOLUME 노브 · 가운데 동조 표시등(초록 매직 아이) · 오른쪽 TUNING 노브. 노브 바깥선 = 스피커·눈금창 바깥선 (딱 맞춤).
// 우리 모양 (특정 상표·모델 아님). vinyl의 도구·조명 사용 (MIT, Guillermo Rauch). 세계 좌표: m, +z 위, +y 뒤.
import { monoItems, softSlot } from './mono.js?v=6';
import * as G from '../vinyl/gl-util.js?v=wn7';
import { DayRoom } from './dayroom.js?v=50';
import { PRE, STD_VS } from '../vinyl/shaders.js?v=wn8';
import { STATIONS, BAND, AP_F } from '../radio/tuner.js?v=wh8';
import { antMeshes, antItems, antSeg, antFrame, antFromDir } from './antenna.js?v=a2';

export const RADIO = {
  X0: -0.205, X1: 0.205, Y0: -0.080, Y1: 0.080, BOTTOM: -0.072, TOP: 0.108, FLOOR: -0.080,
  WALL: 0.012, RAD: 0.016, RADI: 0.007, INSET: 0.005,
  GRILLE: [-0.181, 0.022, 0.181, 0.084],                      // 천 스피커 구멍 (앞판 둘레에서 1.2cm)
  DIAL: [-0.181, -0.021, 0.181, 0.010],                       // 눈금창 구멍 (스피커와 같은 폭)
  KR: 0.0175, KD: 0.020, KZ: -0.0405,                         // 노브 반지름·높이·높이 자리 (형 2026-11-30: 작아서 불편 → 1.3배)
  KX: [-0.1635, 0.1635],                                      // VOLUME · TUNING (바깥선 = 창 바깥선)
  EYE: [0, -0.0405], EYE_R: 0.0072,
  ANT: [0.165, 0.082], ANT_TILT: [0.45, -1.2], ANT_SEG: [0.0032, 0.0028, 0.0024, 0.0020, 0.0016], ANT_L: 0.042, // 카세트에서 옮겨 온 안테나 (형 2026-11-30): 뒤판 오른쪽 위에 박혀 뒤로 눕혀 왼쪽 위로
  // 형 2026-11-30: 노브 없앰 — 왼쪽 가로 볼륨 밀대(카세트처럼), 오른쪽 큰 ◀◀ ▶▶ 채널 버튼, 가운데 표시등
  SLD: [-0.181, -0.085], CAP_W: 0.016, CAP_H: 0.020, CAP_D: 0.008, SLOT_H: 0.0036,
  BTN: [[0.137, 0.157], [0.161, 0.181], [0.103, 0.123]], /* 형 12/11: 세 번째 = 전원, ◀ 왼쪽에 1.4cm 띄워 구분 */ /* 형 2026-11-30: 2cm로 더 작게 */
  KEY_Z: [-0.048, -0.033], BTN_D: 0.006,
  WR: 0.070, WH: 0.016, WP: 0.010, WSX: 0.0371, WSZ: 0.0089, /* 형 2026-11-30: 더 크게 — 보이는 폭 7.2cm·높이 1.6cm, 1cm 튀어나옴 (바퀴 뒤끝은 뒤판 안쪽) */   // 가운데 튜닝 휠 (형 2026-11-30 그림): 세로 축 바퀴, 앞판 가로 홈으로 앞부분 6mm만 나옴 · 반지름·높이·튀어나온 길이·홈 반폭·홈 반높이 KEY_Z: [-0.0505, -0.0305], BTN_D: 0.006,
  LBL_VOL: [-0.181, -0.0293, -0.120, -0.0237], LBL_TUNE: [0.110, -0.0293, 0.181, -0.0237], LBL_WH: [-0.030, -0.0293, 0.030, -0.0237], /* 형 12/22 '창 테두리랑 글자가 붙음': 1.5mm 내림 */
  BTN_Z: 9, BTN_Y: 9, BTN_X: [], KNOB: [9, 9], R: 0, D: [9, 9], DISC_Z: 0,
};
export const RADIO_FIN = {
  walnut: { wood: 'walnut', col: [0.72, 0.66, 0.52], key: [0.030, 0.030, 0.032], cloth: [0.30, 0.25, 0.17], clothImg: 'linen', clothTile: 0.12, clothGain: 1.5 },          // 월넛 + 크림 앞판 + 금빛 베이지 천
  honey: { sat: 0.75, mul: [1.0, 0.86, 0.78], wood: 'honey', col: [0.76, 0.73, 0.63], key: [0.030, 0.030, 0.032], cloth: [0.20, 0.20, 0.19], clothImg: 'weave', clothTile: 0.09, clothGain: 1.2 },
  grey: { wood: null, col: [0.030, 0.030, 0.032], key: [0.030, 0.030, 0.032], cloth: [0.035, 0.035, 0.037], clothImg: 'mesh', clothTile: 0.10, clothGain: 2.2 },
  cream: { wood: null, col: [0.72, 0.66, 0.52], key: [0.030, 0.030, 0.032], cloth: [0.16, 0.14, 0.11], clothImg: 'linen', clothTile: 0.12, clothGain: 1.5 },
};
const fx = (f) => { const D = RADIO.DIAL, m = 0.016; return D[0] + m + (f - BAND[0]) / (BAND[1] - BAND[0]) * (D[2] - D[0] - 2 * m); };   // 주파수 → 눈금판 위 x
export const radioFx = fx;

function sleeve(x0, x1, z0, z1, y0, y1, r, t, ri, n = 10) {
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
const FACE = Rx(Math.PI / 2);                                                  // lathe 축 +z → -y (앞을 봄)
function frontQuad(x0, z0, x1, z1, y) { const n = [0, -1, 0], A = [x0, y, z0], B = [x1, y, z0], C = [x1, y, z1], D = [x0, y, z1]; return new Float32Array([...A, ...n, ...B, ...n, ...C, ...n, ...A, ...n, ...C, ...n, ...D, ...n]); }
function backQuad(x0, z0, x1, z1, y) { const n = [0, 1, 0], A = [x1, y, z0], B = [x0, y, z0], C = [x0, y, z1], D = [x1, y, z1]; return new Float32Array([...A, ...n, ...B, ...n, ...C, ...n, ...A, ...n, ...C, ...n, ...D, ...n]); }
function toBack(d, x, y, z) { const o = new Float32Array(d.length); for (let i = 0; i < d.length; i += 6) { o[i] = d[i] + x; o[i + 1] = d[i + 2] + y; o[i + 2] = -d[i + 1] + z; o[i + 3] = d[i + 3]; o[i + 4] = d[i + 5]; o[i + 5] = -d[i + 4]; } return o; }
// 앞판에 뚫린 네모 구멍의 안쪽 벽 (깊이 dep)
function well(r, y, dep, t = 0.0008) { const [x0, z0, x1, z1] = r; y += 0.0004; /* 구멍 안쪽에만, 앞판 앞면과 겹치지 않게 (형 2026-11-30: 겹친 면이 깜빡임) */ return G.merge(G.box(x0, y, z0, x0 + t, y + dep, z1), G.box(x1 - t, y, z0, x1, y + dep, z1), G.box(x0, y, z0, x1, y + dep, z0 + t), G.box(x0, y, z1 - t, x1, y + dep, z1)); }

export const RADIO_FS = PRE + `
in vec3 vP, vN, vO; out vec4 o;
uniform mat4 uM; uniform sampler2D uTex, uWood; uniform float uWoodOn, uWoodSat; uniform vec3 uWoodCol, uWoodMul; uniform int uKind; uniform vec4 uRect; uniform float uGlow, uSig; uniform vec3 uBody, uCloth; uniform float uRWear;   /* 형 12/22 '라디오도 옛날 느낌': 세월 켜짐 */
float perim(vec2 q, vec2 h, float r) {
  vec2 e = h - r, a = abs(q) - e; float W = 2.0 * e.x, H = 2.0 * e.y, C = 1.5707963 * r;
  if (a.x > 0.0 && a.y > 0.0) { vec2 cc = sign(q) * e; float t = atan(q.y - cc.y, q.x - cc.x);
    if (q.x > 0.0 && q.y < 0.0) return e.x + (t + 1.5707963) * r;
    if (q.x > 0.0) return e.x + C + H + t * r;
    if (q.y > 0.0) return e.x + 2.0 * C + H + W + (t - 1.5707963) * r;
    return e.x + 3.0 * C + 2.0 * H + W + (t + 3.1415927) * r; }
  if (a.y > a.x) { if (q.y > 0.0) return e.x + 2.0 * C + H + (e.x - q.x); return q.x >= 0.0 ? q.x : e.x + 4.0 * C + 2.0 * H + W + (q.x + e.x); }
  return q.x > 0.0 ? e.x + C + (q.y + e.y) : e.x + 3.0 * C + H + W + (e.y - q.y);
}
void mainK() {
  vec3 N = normalize(vN), c;
  if (uKind == 3) {                                   // 원목 통 (카세트와 같은 방식: 한 장의 무늬목이 빙 감김)
    vec2 q = vec2(vP.x, vP.z - uRect.x), h = uRect.yz; float r = uRect.w;
    vec2 d = abs(q) - h + r; float sd = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
    vec2 wuv = vec2(perim(q, h, r), vP.y - N.y * sd);
    vec3 wt = (uToon > 0.5 ? textureLod(uWood, wuv / 0.62 + 0.5, 9.0).rgb : texture(uWood, wuv / 0.62 + 0.5).rgb) /* 일러스트: 나뭇결 없이 그 나무의 평균 색 한 면 */; wt = mix(vec3(dot(wt, vec3(0.299, 0.587, 0.114))), wt, uWoodSat) * uWoodMul; vec3 alb = uWoodOn > 0.5 ? pow(wt, vec3(2.2)) * 0.5 : uWoodCol; float rg = 0.5;
    if (uRWear > 0.5 && uWoodOn > 0.5) { vec2 ac = abs(q) - h + r; float cor = step(0.0, ac.x) * step(0.0, ac.y);   /* 둥근 모서리 = 손이 닿아 닳는 자리 */
      float n1 = vnoise(wuv * vec2(60.0, 140.0)), n2 = vnoise(wuv * 9.0 + 4.0);
      float ang = atan(max(ac.y, 0.0), max(ac.x, 0.0)) / 1.5707963, rim = smoothstep(0.30, 0.0, abs(ang - 0.5)) * step(0.85 * r, length(max(ac, 0.0)));   /* 형 12/22 '여기 또 에러': 둥근 면 전체가 밝은 띠 → 가장 바깥 모서리 선에만 가늘게 */ float wr = 0.45 * cor * rim * smoothstep(0.45, 0.80, n1 * 0.6 + n2 * 0.6);   /* 형 12/22 아리 2차 시안: 닳음·얼룩 없는 잘 관리된 고급 빈티지 */ alb = mix(alb, alb * vec3(2.0, 1.75, 1.35) + vec3(0.025, 0.016, 0.008), wr * 0.85);   /* 칠이 벗겨져 밝은 나무 */
      alb *= 1.0 - 0.10 * smoothstep(0.55, 0.95, vnoise(wuv * 22.0 + 7.0)); rg = mix(0.6, 0.75, wr); }   /* 형 12/22 'LP처럼 옛날 기기구나 정도만, 골동품 만들지 말고': 모서리 닳음·옅은 손때·무광만 */
    { vec3 Po = vP + N * 0.010; gQs = shadowX(Po, N); gQl = lampVisX(Po, N); }   /* 형 12/22 '블랙은 얇은 띠': 둥근 모서리가 제 그림자를 잘못 받아 생긴 검은 줄(그림자 끄면 사라짐) → 통만 그림자 재는 자리를 1cm 띄움 */ gAmb = 0.9; if (uRWear > 0.5) rg = max(rg, 0.78); gCoat = uRWear > 0.5 ? 0.0 : 0.15;   /* 형 12/22 '모서리가 따로 다른 마감 덧댄 듯': 둥근 면에 창 빛이 하얀 띠로 비침 → 통은 무광 */   /* 형 12/22 '광택 너무 있음, 옛날 같지 않아': 오래된 오일 마감처럼 은은하게 */ c = shade(vP, N, alb, rg, 0.0, 1.0); o = vec4(tone(c), 1.0); return;
  }
  if (uKind == 2 && uGlow > 0.5) {                    // 스피커 천 = 아리가 그린 천 사진을 반복해 깔기 (형 2026-11-30: 패턴이 확실히 보이게) — uRect.x 한 장 크기(m), uRect.y 밝기
    vec3 t = uToon > 0.5 ? textureLod(uTex, vec2(0.5), 9.0).rgb : texture(uTex, vec2(vO.x, vO.z) / uRect.x).rgb; /* 일러스트: 천 무늬 없이 그 천의 평균 색 한 면 (형 2026-12-01) */ gAmb = 0.6; vec3 ca = pow(t, vec3(2.2)) * uRect.y; if (uRWear > 0.5) ca = vec3(dot(ca, vec3(0.3, 0.59, 0.11))) * vec3(0.92, 0.74, 0.44) * (0.94 + 0.08 * vnoise(vec2(vO.x, vO.z) * 30.0));   /* 형 12/22 '천은 좀 더 누렇게' */   /* 바랜 천 + 먼지 얼룩 */ c = shade(vP, N, ca, 0.95, 0.0, 0.85); o = vec4(tone(c), 1.0); return;
  }
  if (uKind == 2) {                                   // 스피커 천: 가로·세로 실이 엮인 평직, 멀리서는 고른 색
    vec2 p = vec2(vO.x, vO.z) / 0.00065, f = fract(p) - 0.5, cell = floor(p);
    float over = mod(cell.x + cell.y, 2.0), wx = 1.0 - smoothstep(0.30, 0.48, abs(f.y)), wz = 1.0 - smoothstep(0.30, 0.48, abs(f.x));
    float th = mix(wz, wx, over) * 0.55 + max(wx, wz) * 0.45, px = fwidth(p.x);
    float v = mix(0.55 + 0.6 * th, 0.85, smoothstep(0.25, 0.7, px)) * (0.94 + 0.12 * hash(cell * 0.37)); if (uToon > 0.5) v = 0.85;
    gAmb = 0.6; c = shade(vP, N, uCloth * v, 0.95, 0.0, 0.8); o = vec4(tone(c), 1.0); return;
  }
  if (uKind == 9) {                                   // 눈금판: 인쇄한 종이판, 켜면 뒤 전구가 비춤 (아래쪽이 조금 더 밝게)
    vec2 uv = vec2((vO.x - uRect.x) / (uRect.z - uRect.x), (vO.z - uRect.y) / (uRect.w - uRect.y));
    vec4 t = texture(uTex, uv); vec3 paper = uRWear > 0.5 ? vec3(0.63, 0.57, 0.43) : vec3(0.62, 0.57, 0.46), ink = uRWear > 0.5 ? vec3(0.05, 0.03, 0.02) : vec3(0.025, 0.022, 0.02);   /* 누렇게 바랜 눈금판 */
    if (uToon > 1.5) { o = vec4(mix(vec3(0.168), vec3(0.92), t.a), 1.0); return; } /* 선만: 인쇄(글자 칸)만 흰색, 켜짐·꺼짐 상관없이 (형 2026-12-01: 볼륨 내리면 하얗게 됨) */
    vec3 alb = mix(paper, ink, t.a);
    float lamp = uGlow * (0.75 + 0.25 * (1.0 - uv.y)) * (0.80 + 0.20 * (1.0 - pow(abs(uv.x - 0.5) * 2.0, 3.0)));
    gAmb = 0.6; c = shade(vP, N, alb, 0.7, 0.0, 0.6) + alb * vec3(1.0, 0.72, 0.38) * lamp * 1.25; o = vec4(tone(c), 1.0); return;
  }
  if (uKind == 10) {                                  // 동조 표시등 (매직 아이): 초록 형광 부채, 방송이 잡힐수록 검은 틈이 좁아짐
    vec2 q = vec2(vO.x, vO.y) / uRect.x; float r = length(q), a = abs(atan(q.x, q.y));
    float gap = mix(1.25, 0.06, uSig), lit = (1.0 - smoothstep(gap - 0.03, gap + 0.03, a) * 0.0) * smoothstep(gap - 0.04, gap + 0.04, a);
    float ring = smoothstep(0.22, 0.30, r) * (1.0 - smoothstep(0.92, 1.0, r));
    vec3 g = vec3(0.25, 1.0, 0.45) * lit * ring * (0.55 + 0.45 * r) * uGlow * 1.6;
    vec3 glass = shade(vP, N, vec3(0.01, 0.015, 0.012), 0.15, 0.0, 1.0);
    o = vec4(tone(glass + g), 1.0); return;
  }
  if (uKind == 8) { vec2 uv = vec2((uRect.z - vO.x) / (uRect.z - uRect.x), (vO.z - uRect.y) / (uRect.w - uRect.y)); float a = texture(uTex, uv).a; if (a < 0.02) discard; o = vec4(uBody, a * uGlow); return; }
  if (uKind == 6) { vec2 uv = vec2((vO.x - uRect.x) / (uRect.z - uRect.x), (vO.z - uRect.y) / (uRect.w - uRect.y)); float a = texture(uTex, uv).a; if (a < 0.02) discard; o = vec4(uBody, a * uGlow); return; }
  o = vec4(1.0, 0.0, 1.0, 1.0);
}
void main() { preL(vP, normalize(vN)); mainK(); /* 선만 (형 2026-12-01): 인쇄 글자는 흰색, 화면·그림·불빛은 바탕색 — 글자는 보이게 */
  if (uToon > 1.5) {
    if (uKind == 6 || uKind == 8) o.rgb = vec3(0.92);
    else if (uKind == 9) {} /* 눈금판은 위에서 직접 처리 */
    else if (false) o = vec4(0.0);
    else if (!(false)) o.rgb = vec3(0.168);
  }
}`;

/* 형 12/14 책 샘플(커피테이블 책): 책등·표지 인쇄 — 블렌더 책(tools/radio-props-blender.py)과 같은 크기·자리 */
export class RadioRenderer {
  constructor(base) {
    this.base = base; const gl = this.gl = base.gl;
    this.prog = G.program(gl, STD_VS, RADIO_FS); this.dayR = new DayRoom(gl, RADIO.FLOOR, { ps: 41 / 35, dx: 0, fx: RADIO.X1, fy: RADIO.Y1, clock: 0.115, lampT: 'dome' /* 형 12/19 밤 '여기 조명을 새로 그린 조명 넣자': 유리 공(globe, lampB 1.65, [-0.305, 0.12, 1.12]) → 와인색 돔 */, lampB: 1.5, lamp: [-0.315, 0.10, 1.02, 0, 0] /* 형 12/19 '라디오랑 카세트가 비슷, 하나를 교체': 검은 갓 스탠드 → 우윳빛 유리 공 (전: desk [-0.285, 0.17, 0.85, -1.15, 0.62]) */, book: [-0.045, -0.21] /* 형 12/19 '책이랑 조명 너무 붙어 합체된 걸로 보여': 앞·왼쪽으로 (전 -0.01, -0.15) */, phAll: 1, phP: { lamp: [-0.46, 0.20, 1.05, 0, 0], clock: [0.26, 0.18, 0.35] }, box: [RADIO.X0, RADIO.Y0, RADIO.BOTTOM, RADIO.X1, RADIO.Y1, RADIO.TOP] });   /* 형 12/14 '라디오를 35cm로 보고': 소품 41/35배 */ this.ant = antMeshes(gl, RADIO.ANT_SEG, RADIO.ANT_L, 0.0015, 0.003);
    const m = (d) => G.mesh(gl, d), L = G.lathe, R = RADIO, FY = R.Y0 + R.INSET, PT = 0.004;
    const IX0 = R.X0 + R.WALL, IX1 = R.X1 - R.WALL, IZ0 = R.BOTTOM + R.WALL, IZ1 = R.TOP - R.WALL, [g0, gz0, g1, gz1] = R.GRILLE, [d0, dz0, d1, dz1] = R.DIAL;
    this.FY = FY;
    const CLOTH = FY + 0.003, PLATE = FY + 0.009;
    const knob = L([[0, 0], [R.KR, 0], [R.KR, 0.0035], [R.KR - 0.0022, 0.0045], [R.KR - 0.0030, R.KD - 0.0015], [R.KR - 0.0042, R.KD], [0, R.KD]], 72); // 치마가 달린 옛 라디오 노브
    const knurl = (() => { const v = []; const n = 36; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), r0 = R.KR - 0.0029, w = 0.0006; v.push(G.box(-w / 2, -0.0004, 0.0048, w / 2, 0.0004, R.KD - 0.0022)); } return null; })();
    this.m = {
      floor: m(G.box(-60, -60, R.FLOOR - 0.02, 60, 60, R.FLOOR)),
      /* 형 12/14 햇살 거실: 뒤 벽, 밝은 오크 윗판 + 미색 칠 수납장(문 세 짝), 방 바닥 */
      feet: m(G.rbox(R.X0 + 0.020, R.Y0 + 0.016, R.X1 - 0.020, R.Y1 - 0.016, R.FLOOR, R.BOTTOM + 0.001, 0.004, 0.0005)),
      sleeve: m(sleeve(R.X0, R.X1, R.BOTTOM, R.TOP, R.Y0, R.Y1, R.RAD, R.WALL, R.RADI)),
      slab: m(G.merge(                                                           // 앞판: 스피커·눈금창 자리만 뚫린 한 장
        G.box(IX0, FY, IZ0, -R.WSX, FY + PT, dz0), G.box(R.WSX, FY, IZ0, IX1, FY + PT, dz0), G.box(-R.WSX, FY, IZ0, R.WSX, FY + PT, R.KZ - R.WSZ), G.box(-R.WSX, FY, R.KZ + R.WSZ, R.WSX, FY + PT, dz0), /* 아래 띠: 휠 홈만 뚫림 */ G.box(IX0, FY, dz1, IX1, FY + PT, gz0), G.box(IX0, FY, gz1, IX1, FY + PT, IZ1),
        G.box(IX0, FY, dz0, d0, FY + PT, dz1), G.box(d1, FY, dz0, IX1, FY + PT, dz1), G.box(IX0, FY, gz0, g0, FY + PT, gz1), G.box(g1, FY, gz0, IX1, FY + PT, gz1))),
      wells: m(G.merge(well(R.GRILLE, FY, CLOTH - FY), well(R.DIAL, FY, PLATE - FY), well([-R.WSX, R.KZ - R.WSZ, R.WSX, R.KZ + R.WSZ], FY, 0.014))),
      wheel: m((() => { const N = 240, v = [], H = R.WH, rr = (i) => R.WR - (i % 2 ? 0.0005 : 0); /* 둘레에 세로 결 (손가락 걸림) */
        for (let i = 0; i < N; i++) { const a0 = i / N * Math.PI * 2, a1 = (i + 1) / N * Math.PI * 2, r0 = rr(i), r1 = rr(i), p0 = [Math.cos(a0) * r0, Math.sin(a0) * r0], p1 = [Math.cos(a1) * r1, Math.sin(a1) * r1], am = (a0 + a1) / 2, n = [Math.cos(am), Math.sin(am), 0];
          for (const P of [[p0[0], p0[1], 0], [p1[0], p1[1], 0], [p1[0], p1[1], H], [p0[0], p0[1], 0], [p1[0], p1[1], H], [p0[0], p0[1], H]]) v.push(...P, ...n);
          for (const [z, nz] of [[H, 1], [0, -1]]) for (const P of nz > 0 ? [[0, 0], p0, p1] : [[0, 0], p1, p0]) v.push(P[0], P[1], z, 0, 0, nz);
          const q0 = [Math.cos(a1) * rr(i), Math.sin(a1) * rr(i)], q1 = [Math.cos(a1) * rr(i + 1), Math.sin(a1) * rr(i + 1)], tn = [-Math.sin(a1), Math.cos(a1), 0];
          for (const P of [[q0[0], q0[1], 0], [q1[0], q1[1], 0], [q1[0], q1[1], H], [q0[0], q0[1], 0], [q1[0], q1[1], H], [q0[0], q0[1], H]]) v.push(...P, ...tn); }
        return new Float32Array(v); })()),
      cloth: m(frontQuad(g0, gz0, g1, gz1, CLOTH)),
      plate: m(frontQuad(d0, dz0, d1, dz1, PLATE)),
      hlq: m(frontQuad(d0, dz0, d1, dz1, PLATE - 0.00015)), // 잡힌 방송 이름 뒤 불빛
      needle: m(G.box(-0.0006, PLATE - 0.0030, dz0 + 0.0035, 0.0006, PLATE - 0.0022, dz1 - 0.0035)),
      glass: m((() => {                                                          // 눈금창 유리: 1.5mm 판, 네 모서리를 깎아 그 면이 빛을 받음 (카세트 창과 같은 방식)
        const o = 0.0015, c = 0.0012, h = 0.0015, b = [d0 - o, dz0 - o, d1 + o, dz1 + o], t = [b[0] + c, b[1] + c, b[2] - c, b[3] - c], yb = FY - 0.00005, yt = FY - h, v = [];
        const q = (A, B, C, D, n) => { for (const P of [A, B, C, A, C, D]) v.push(...P, ...n); }, nz = Math.hypot(c, h), k1 = c / nz, k2 = h / nz;
        q([t[0], yt, t[1]], [t[2], yt, t[1]], [t[2], yt, t[3]], [t[0], yt, t[3]], [0, -1, 0]);
        q([t[0], yt, t[3]], [t[2], yt, t[3]], [b[2], yb, b[3]], [b[0], yb, b[3]], [0, -k1, k2]);
        q([b[0], yb, b[1]], [b[2], yb, b[1]], [t[2], yt, t[1]], [t[0], yt, t[1]], [0, -k1, -k2]);
        q([b[0], yb, b[1]], [t[0], yt, t[1]], [t[0], yt, t[3]], [b[0], yb, b[3]], [-k2, -k1, 0]);
        q([t[2], yt, t[1]], [b[2], yb, b[1]], [b[2], yb, b[3]], [t[2], yt, t[3]], [k2, -k1, 0]);
        return new Float32Array(v); })()),
      slot: m(G.box(R.SLD[0], FY - 0.0001, R.KZ - R.SLOT_H / 2, R.SLD[1], FY + 0.004, R.KZ + R.SLOT_H / 2)),               // 앞판에 뚫린 가는 홈
      bezel: m(G.merge(...[[g0, gz0, g1, gz1], [d0, dz0, d1, dz1]].flatMap(([a, za, b, zb]) => { const w = 0.0030, y0 = FY - 0.0018, y1 = FY + 0.0004; return [G.box(a - w, y0, za - w, b + w, y1, za), G.box(a - w, y0, zb, b + w, y1, zb + w), G.box(a - w, y0, za, a, y1, zb), G.box(b, y0, za, b + w, y1, zb)]; }))),   /* 형 12/22 '아리 그림처럼 옛날식': 스피커·눈금창 황동 테 (세월 켜질 때만) */
      handle: m(G.merge(G.tube(Array.from({ length: 25 }, (_, i) => { const t = i / 24, x = -0.125 + 0.25 * t, k = Math.sin(Math.PI * t); return [x, 0, R.TOP + 0.006 + 0.030 * Math.pow(k, 0.45)]; }), 0.0042, 14), G.rbox(-0.134, -0.007, -0.116, 0.007, R.TOP - 0.001, R.TOP + 0.009, 0.003, 0.0015), G.rbox(0.116, -0.007, 0.134, 0.007, R.TOP - 0.001, R.TOP + 0.009, 0.003, 0.0015))),   /* 위 들손잡이 (참고 사진 2) */
      cap: m(G.rbox(-R.CAP_W / 2, FY - R.CAP_D, R.CAP_W / 2, FY + 0.001, R.KZ - R.CAP_H / 2, R.KZ + R.CAP_H / 2, 0.002, 0.0012)), // 밀대 손잡이
      btn: R.BTN.map(([a, b]) => m(G.rbox(a, FY - R.BTN_D, b, FY + 0.001, R.KEY_Z[0], R.KEY_Z[1], 0.003, 0.0012))),        // 채널 버튼
      ico: R.BTN.map(([a, b]) => m(frontQuad(a, R.KEY_Z[0], b, R.KEY_Z[1], FY - R.BTN_D - 0.0002))),
      eyeRing: m(L([[R.EYE_R - 0.0002, 0.0022], [R.EYE_R + 0.0016, 0.0022], [R.EYE_R + 0.0024, 0.0010], [R.EYE_R + 0.0024, 0], [R.EYE_R - 0.0002, 0]], 64)),   // 표시등 크롬 테
      eye: m(L([[0, 0.0012], [R.EYE_R, 0.0012], [R.EYE_R, 0], [0, 0]], 64)),
      lblVol: m(frontQuad(R.LBL_VOL[0], R.LBL_VOL[1], R.LBL_VOL[2], R.LBL_VOL[3], FY - 0.00005)),
      lblWh: m(frontQuad(R.LBL_WH[0], R.LBL_WH[1], R.LBL_WH[2], R.LBL_WH[3], FY - 0.00005)),
      lblTune: m(frontQuad(R.LBL_TUNE[0], R.LBL_TUNE[1], R.LBL_TUNE[2], R.LBL_TUNE[3], FY - 0.00005)),
      backP: m(G.box(IX0, R.Y1 - R.INSET - PT, IZ0, IX1, R.Y1 - R.INSET, IZ1)),
      bVents: m(G.merge(...Array.from({ length: 9 }, (_, i) => G.box(-0.090 + i * 0.0225 - 0.004, R.Y1 - R.INSET - 0.0001, 0.030, -0.090 + i * 0.0225 + 0.004, R.Y1 - R.INSET + 0.0002, 0.068)))), // 뒤판 바람 구멍 (속은 어둡게)
      bScrews: m(G.merge(...[[-0.180, 0.088], [0.180, 0.088], [-0.180, -0.050], [0.180, -0.050]].map(([x, z]) => toBack(L([[0, 0.0011], [0.0022, 0.0010], [0.0033, 0.0005], [0.0035, 0], [0, 0]], 24), x, R.Y1 - R.INSET, z)))),
      antRing: m(L([[0.0062, 0.0010], [0.0094, 0.0007], [0.0100, 0], [0.0062, 0]], 48)),
      antBase: m(L([[0, 0], [0.0062, 0], [0.0062, 0.0035], [0.0050, 0.0050], [0, 0.0050]], 40)),
      antKnuckle: m(L([[0, 0], [0.0030, 0.0002], [0.0042, 0.0020], [0.0042, 0.0060], [0.0030, 0.0080], [0, 0.0082]], 32)),
      antRod: m(L((() => { const o = [[0, 0]]; let z = 0.007; R.ANT_SEG.forEach((r) => { o.push([r + 0.0004, z], [r + 0.0004, z + 0.0025], [r, z + 0.0030], [r, z + R.ANT_L]); z += R.ANT_L - 0.004; }); z += 0.004;
        for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8; o.push([0.0030 * Math.sin(Math.max(a, 0.001)), z + 0.003 - 0.003 * Math.cos(a)]); } return o; })(), 28)),
      bPrint: m(backQuad(IX0, IZ0, IX1, IZ1, R.Y1 - R.INSET + 0.00025)),
      ...(() => { // 전원선 (형 2026-12-01: 뒤에 전원 관련이 없음) — 진공관 라디오처럼 뒤판 아래 고무 부싱에서 바로 나와 바닥에 늘어짐 (LP 2와 같은 방식)
        const BY = R.Y1 - R.INSET, X = -0.160, Z = -0.036, F = R.FLOOR + 0.0026, P0 = [X, BY + 0.002, Z], C1 = [X, BY + 0.030, Z + 0.002], C2 = [X - 0.004, BY + 0.040, F], P1 = [X - 0.012, BY + 0.085, F], p = [];
        for (let i = 0; i <= 24; i++) { const t = i / 24, u = 1 - t; p.push([0, 1, 2].map((k) => u * u * u * P0[k] + 3 * u * u * t * C1[k] + 3 * u * t * t * C2[k] + t * t * t * P1[k])); }
        for (let i = 1; i <= 30; i++) p.push([X - 0.012 - 0.018 * Math.sin(i * 0.35) * Math.min(1, i / 6), BY + 0.085 + i * 0.03, F]);
        return { bGrom: m(toBack(L([[0.0030, 0.0045], [0.0052, 0.0045], [0.0068, 0.0015], [0.0068, 0], [0.0030, 0]], 32), X, BY, Z)), bCord: m(G.tube(p, 0.0026, 14)) }; })(),
    };
    void knurl;
    this.tex = { hl: gl.createTexture(), lblWh: gl.createTexture(), ico0: gl.createTexture(), ico1: gl.createTexture(), ico2: gl.createTexture(), plate: gl.createTexture(), lblVol: gl.createTexture(), lblTune: gl.createTexture(), back: gl.createTexture() };
    this.drawPlate(null);
    { // 앞판 글자 (카세트와 같은 Futura, 굵게)
      const PPM = 60000, cap = 0.0031;
      const mk = (key, r, t, al) => { const W = Math.round((r[2] - r[0]) * PPM), H = Math.round((r[3] - r[1]) * PPM), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
        x.fillStyle = '#fff'; x.font = '500 ' + Math.round(cap * PPM * 1.38) + 'px Futura, "Futura PT", Pretendard, sans-serif'; try { x.letterSpacing = Math.round(cap * PPM * 0.2) + 'px'; } catch (e) {} x.textBaseline = 'middle';
        x.textAlign = al; x.fillText(t, al === 'left' ? 0 : W, H / 2); this['_' + key] = c; };
      mk('lblVol', R.LBL_VOL, 'VOLUME', 'left'); mk('lblTune', R.LBL_TUNE, 'STATION', 'right'); { const r = R.LBL_WH, W = Math.round((r[2] - r[0]) * PPM), H = Math.round((r[3] - r[1]) * PPM), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.font = '500 ' + Math.round(cap * PPM * 1.38) + 'px Futura, "Futura PT", Pretendard, sans-serif'; try { x.letterSpacing = Math.round(cap * PPM * 0.2) + 'px'; } catch (e) {} x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillText('TUNING', W / 2, H / 2); this._lblWh = c; }
      R.BTN.forEach(([a, b], i) => { const W = Math.round((b - a) * 20000), H = Math.round((R.KEY_Z[1] - R.KEY_Z[0]) * 20000), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#fff';
        const s = H * 0.17, cx = W / 2, cy = H / 2, tri = (ox, d) => { x.beginPath(); x.moveTo(cx + ox + d * s, cy); x.lineTo(cx + ox - d * s, cy - s); x.lineTo(cx + ox - d * s, cy + s); x.closePath(); x.fill(); };
        if (i === 2) { const r = H * 0.2; x.strokeStyle = '#fff'; x.lineWidth = Math.max(2, H * 0.06); x.lineCap = 'round'; x.beginPath(); x.arc(cx, cy + r * 0.12, r, -Math.PI / 2 + 0.75, -Math.PI / 2 - 0.75 + Math.PI * 2); x.stroke(); x.beginPath(); x.moveTo(cx, cy - r * 1.15); x.lineTo(cx, cy + r * 0.05); x.stroke(); this['_ico' + i] = c; return; } /* ⏻ */ const d = i ? 1 : -1; tri(0, d); /* 형 2026-11-30: 화살표 하나씩만 */ this['_ico' + i] = c; }); // ◀◀ · ▶▶
    }
    { // 뒤판 인쇄 (그럴싸한 가짜, 상표 없음)
      const IXa = IX0, IXb = IX1, PPM = 10000, W = Math.round((IXb - IXa) * PPM), H = Math.round((IZ1 - IZ0) * PPM), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), U = (u) => u * W, Z = (z) => (IZ1 - z) * PPM, mm = PPM / 1000;
      x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.textBaseline = 'middle'; const F = (w, s) => w + ' ' + Math.round(s * mm) + 'px Futura, "Helvetica Neue", Helvetica, sans-serif';
      x.textAlign = 'left'; const L0 = U(0.30);
      x.font = F(600, 3.4); x.fillText('FM STEREO RECEIVER', L0, Z(0.012)); /* 모델 번호 뺌 (형 2026-12-01: 상표·모델명 넣지 않기) */
      x.lineWidth = 0.3 * mm; x.beginPath(); x.moveTo(L0, Z(0.003)); x.lineTo(U(0.70), Z(0.003)); x.stroke();
      x.font = F(400, 2.0); [['FREQUENCY', 'FM 87.5 – 108 MHz'], ['POWER', 'AC 220V ~ 60Hz  14W'], ['OUTPUT', '2 × 4 W'], ['SERIAL NO.', '1130-0058']].forEach(([a, b], i) => { const zz = -0.002 - i * 0.0036; x.fillText(a, L0, Z(zz)); x.fillText(b, U(0.50), Z(zz)); });
      x.lineWidth = 0.35 * mm; x.strokeRect(L0, Z(-0.020), U(0.70) - L0, Z(-0.044) - Z(-0.020)); x.font = F(600, 2.4); x.textAlign = 'center'; x.fillText('CAUTION', (L0 + U(0.70)) / 2, Z(-0.025));
      x.font = F(400, 1.7); ['RISK OF ELECTRIC SHOCK · DO NOT OPEN', 'NO USER-SERVICEABLE PARTS INSIDE'].forEach((t, i) => x.fillText(t, (L0 + U(0.70)) / 2, Z(-0.031 - i * 0.0062)));
      x.font = F(400, 1.6); x.textAlign = 'left'; x.fillText('DESIGNED IN SEOUL', U(0.03), Z(-0.054)); x.textAlign = 'right'; x.fillText('ASSEMBLED BY HAND', U(0.97), Z(-0.054));
      this._backCanvas = c;
    }
  }
  // L = 방송 이름 [{ id, t, f }] (Apple Music) / null = 우리 FM (형 12/19 'Apple Music이면 안의 그림도 Apple에 맞게')
  drawPlate(L) { const R = RADIO; // 눈금판 인쇄: 위 = 주파수 눈금·숫자, 아래 = 방송 이름 (옛 라디오의 도시 이름처럼). 글자는 종이 위 검정 (글자 원칙)
      const D = R.DIAL, PPM = 9000, W = Math.round((D[2] - D[0]) * PPM), H = Math.round((D[3] - D[1]) * PPM), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
      const X = (f) => (fx(f) - D[0]) * PPM, mm = PPM / 1000; x.fillStyle = '#000'; x.strokeStyle = '#000';
      const F = (w, s) => w + ' ' + Math.round(s * mm) + 'px Futura, "Futura PT", "Helvetica Neue", sans-serif';
      const top = 4.5 * mm; x.lineWidth = 0.25 * mm; x.beginPath(); x.moveTo(X(BAND[0]), top); x.lineTo(X(BAND[1]), top); x.stroke();
      if (L) { /* Apple Music: FM 숫자 없이 눈금 + 방송 이름. 이름이 겹치면 글자를 줄임 */
        for (let f = 88; f <= 108.001; f += 0.5) { const b = Math.abs(f - Math.round(f)) < 0.01; x.fillRect(X(f) - 0.14 * mm, top, 0.28 * mm, (b ? 2.6 : 1.6) * mm); }
        x.textAlign = 'center'; x.textBaseline = 'alphabetic'; this._names = {}; let sz = 4.6, cap = 26; const full = L.map((a) => a.t); L = L.map((a) => ({ ...a })); const W2 = (a) => x.measureText(a.t).width / 2;
        for (; cap > 8; ) { sz = Math.round((sz - 0.2) * 10) / 10; if (sz < 3) { sz = 3.6; cap -= 3; } L.forEach((a, i) => { a.t = full[i].length > cap ? full[i].slice(0, cap - 1).trim() + '…' : full[i]; }); /* 이름이 길면 (Roon) 끝을 줄임 */ x.font = F(600, sz); if (L.every((a, i) => { const b = L[i + 2]; return X(a.f) - W2(a) > 1.5 * mm && X(a.f) + W2(a) < W - 1.5 * mm && (!b || X(a.f) + W2(a) + 2.5 * mm < X(b.f) - W2(b)); })) break; }
        L.forEach((a, i) => { const y = (i % 2 ? 25.2 : 15.8) * mm; const hit = i % 2 && [L[i - 1], L[i + 1]].some((b) => b && Math.abs(X(b.f) - X(a.f)) < W2(b) + 1 * mm); /* 윗줄 이름을 가로지르면 짧게 */ x.fillRect(X(a.f) - 0.24 * mm, top, 0.48 * mm, (i % 2 && !hit ? 25.2 : 15.8) * mm - (sz + 0.6) * mm - top); x.fillText(a.t, X(a.f), y); this._names[a.id] = { cx: X(a.f), y, t: a.t, hw: W2(a), sz }; });
        this._plateW = W; this._plateH = H; this._plateF = F(600, sz); this._mm = mm; this._plateCanvas = c; this.hlIdx = -1; return; }
      for (let f = 88; f <= 108.001; f += 0.5) { const big = Math.abs(f - Math.round(f / 2) * 2) < 0.01, mid = !big && Math.abs(f - Math.round(f)) < 0.01; x.fillRect(X(f) - (big ? 0.24 : 0.16) * mm, top, (big ? 0.48 : 0.32) * mm, (big ? 3.8 : mid ? 2.6 : 1.6) * mm); } /* 눈금 한 단계 더 크게 (형 2026-11-30) */
      /* 형 2026-11-30: 숫자·방송 이름이 안 보여 장식 같음 → 크고 굵게 (숫자 4.4mm, 이름 3.1mm), 맨 아래 작은 글씨는 뺌 */
      x.font = F(600, 5.2); x.textAlign = 'center'; x.textBaseline = 'alphabetic'; for (let f = 88; f <= 108; f += 2) x.fillText(String(f), X(f), top + 10.6 * mm);
      x.font = F(700, 4.2); x.textAlign = 'left'; x.fillText('FM', 1.6 * mm, top + 10.6 * mm); x.textAlign = 'right'; x.font = F(600, 3.2); x.fillText('MHz', W - 1.6 * mm, top + 10.6 * mm);
      x.font = F(600, 3.7); x.textAlign = 'center'; this._names = [];
      const rEnd = [-1e9, -1e9]; { const t = 'AP RADIO', hw = x.measureText(t).width / 2 + 1.2 * mm, y = 22.0 * mm; rEnd[0] = X(AP_F) + hw; x.fillRect(X(AP_F) - 0.18 * mm, top + 11.6 * mm, 0.36 * mm, y - 3.8 * mm - (top + 11.6 * mm)); x.fillText(t, X(AP_F), y); this._names.ap = { cx: X(AP_F), y, t, hw: hw - 1.2 * mm, sz: 3.7 }; } /* 형 12/16 우리 방송 자리 */ /* 형 12/11: 방송국이 바뀌어도 이름이 겹치지 않게 — 번갈아 두되 앞 이름과 닿으면 다른 줄 */ STATIONS.forEach((s, i) => { const hw = x.measureText(s.name.toUpperCase()).width / 2 + 1.2 * mm; let r = i % 2; if (X(s.f) - hw < rEnd[r] && X(s.f) - hw >= rEnd[1 - r]) r = 1 - r; rEnd[r] = X(s.f) + hw; const y = r ? 28.2 * mm : 22.0 * mm; x.fillRect(X(s.f) - 0.18 * mm, top + 11.6 * mm, 0.36 * mm, y - 3.8 * mm - (top + 11.6 * mm)); x.fillText(s.name.toUpperCase(), X(s.f), y); this._names[i] = { cx: X(s.f), y, t: s.name.toUpperCase(), hw: hw - 1.2 * mm, sz: 3.7 }; });
      this._plateW = W; this._plateH = H; this._plateF = F(600, 3.7); this._mm = mm;
      this._plateCanvas = c; this.hlIdx = -1;
  }
  setPlate(L) { const k = L ? L.map((a) => a.id + a.t).join('|') : ''; if (k === (this._plateK || '')) return; this._plateK = k; this.drawPlate(L); this._upload(this.tex.plate, this._plateCanvas); }
  // 방송 이름의 네 모서리 (누르기 판정용): [이름표, 모서리들]
  nameQuads() { const D = RADIO.DIAL, P = 9000, yp = this.FY + 0.009, pad = 1.2 * this._mm, o = []; for (const k of Object.keys(this._names || {})) { const n = this._names[k], a = n.cx - n.hw - pad, b = n.cx + n.hw + pad, u = n.y - n.sz * this._mm * 0.85 - pad, v = n.y + pad; o.push([k, [[a, u], [b, u], [b, v], [a, v]].map(([x, y]) => [D[0] + x / P, yp, D[3] - y / P])]); } return o; }
  // 잡힌 방송: 눈금판 그 이름 뒤에 불 (형 2026-11-30) — 잡히는 순간 두 번 깜빡, 듣는 동안 은은하게
  antM(a) { const R = RADIO; return antFrame([R.ANT[0], R.Y1 - R.INSET + 0.0081, R.ANT[1]], Rx(-Math.PI / 2), a); }   // 뒤판에 박힌 밑동: 축 = +y
  antDef() { const o = G.chain(Ry(RADIO.ANT_TILT[1]), Rx(-RADIO.ANT_TILT[0])); return antFromDir(Rx(-Math.PI / 2), [o[8], o[9], o[10]]); }
  antSeg(a, ext) { return antSeg(this.ant, this.antM(a), ext); }
  lightStation(i) { if (i === this.hlIdx) return; this.hlIdx = i; this.hlT0 = performance.now(); if (i === -1 || !this._names || !this._names[i]) return;
    const W = this._plateW, H = this._plateH, mm = this._mm, n = this._names[i], c = this._hlc || (this._hlc = Object.assign(document.createElement('canvas'), { width: W, height: H })), x = c.getContext('2d');
    x.clearRect(0, 0, W, H); x.font = this._plateF; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; const tw = x.measureText(n.t).width;
    const g = x.createRadialGradient(n.cx, n.y - 1.2 * mm, 0, n.cx, n.y - 1.2 * mm, tw * 0.7 + 3 * mm); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.55, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.save(); x.translate(n.cx, n.y - 1.2 * mm); x.scale(1, 0.32); x.translate(-n.cx, -(n.y - 1.2 * mm)); x.fillStyle = g; x.fillRect(0, 0, W, H); x.restore();
    x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; x.fillText(n.t, n.cx, n.y); x.globalCompositeOperation = 'source-over'; /* 글자는 그대로 검정, 뒤만 밝게 */
    this._upload(this.tex.hl, c); }
  clothTex(name) { // 천 사진(반복 깔기용) 불러오기 — 처음 한 번만
    if (!name) return null; this._cloth = this._cloth || {}; if (this._cloth[name] !== undefined) return this._cloth[name]; this._cloth[name] = null;
    const im = new Image(); im.onload = () => { const gl = this.gl, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
      this._cloth[name] = t; }; im.src = new URL('../radio/cloth-' + name + '.jpg?v=1', import.meta.url).href; return null; }
  _upload(tex, canvas) {
    const gl = this.gl; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  // 노브 가운데 (화면 좌표 계산용)
  knobPos(i) { return [RADIO.KX[i], this.FY - RADIO.KD, RADIO.KZ]; }

  // st: { finish, f (MHz), vol 0..1, on, sig 0..1, camera fields }
  draw(st) {
    const base = this.base, gl = this.gl, c = base.canvas, m = this.m, I = G.ident(), R = RADIO, FY = this.FY;
    if (!this._up0) { this._up0 = 1; this._upload(this.tex.plate, this._plateCanvas); this._upload(this.tex.lblVol, this._lblVol); this._upload(this.tex.lblTune, this._lblTune); this._upload(this.tex.ico0, this._ico0); this._upload(this.tex.lblWh, this._lblWh); this._upload(this.tex.ico1, this._ico1); this._upload(this.tex.ico2, this._ico2); this._upload(this.tex.back, this._backCanvas); this._plateCanvas = null; }
    const dpr = window.__apLite ? 1 : Math.min(2, window.__ss || window.devicePixelRatio || 1), w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const pn = st.pan || [0, 0], cam = base.camera({ ...st, zoom: 0, al: 3, at: [pn[0], pn[1], 0.020], el: Math.max(0.03, Math.min(st.el - 0.30 * Math.max(0, 1 - Math.abs(st.az || 0) / 0.785) * Math.max(0, Math.min(1, (1.2 - st.el) / 0.3)), 1.1)) /* 바닥 아래로 못 내려가게 (형 2026-11-30: TV 다음 라디오가 밑에서 보임) */ });
    const LVP = this.dayR.begin(st, base.lvp), day = this.dayR.day; this.steamAt = this.dayR.steam(cam, c);
    const F0 = RADIO_FIN[st.finish] || RADIO_FIN.walnut, WR = (() => { try { return localStorage.getItem('apWear') !== '0'; } catch (e) { return true; } })() && !st.toon && !st.mono, F = WR && F0.wood === 'walnut' ? { ...F0, mul: [1.04, 0.98, 0.92], col: [0.70, 0.63, 0.48], cloth: [0.28, 0.23, 0.15] } /* 형 12/22 '라디오도 옛날 느낌, 나무 재질 달라도 돼': 짙은 월넛 → 호박빛 티크, 누렇게 바랜 크림 앞판 */ : F0, off = [0, 0, 0], amb = [0.0, 0.9], on = !!st.on, glow = st.glow == null ? (on ? 1 : 0) : st.glow;
    const f = st.f || 93.9, vol = st.vol == null ? 0.5 : st.vol;
    const capM = G.T(R.SLD[0] + R.CAP_W / 2 + Math.max(0, Math.min(1, vol)) * (R.SLD[1] - R.SLD[0] - R.CAP_W), 0, 0), pressM = (i) => G.T(0, st.press === i ? 0.003 : 0, 0); /* 누르면 3mm 들어감 */
    const aVol = -0.5 * Math.PI - vol * 2 * Math.PI, /* 0 = 6시 */ aTune = -(f - BAND[0]) / (BAND[1] - BAND[0]) * Math.PI * 2 * 3;   // 튜닝 노브: 끝에서 끝까지 세 바퀴
    const items = [
      ...(window.__shotBare || day > 0 ? [] : [[m.floor, I, [0.020, 0.020, 0.022], 0.55, 0, 5, off]]), /* 첫 화면 사진용: 바닥 없이 기기만 (2026-12-02) */ [m.feet, I, [0.025, 0.025, 0.027], 0.7, 0, 0, off],
      ...(F.brass ? [[m.bezel, I, [0.66, 0.50, 0.24], 0.48, 0.6, 0, off]]   /* 형 12/22 '위에 손잡이는 없애줘' (m.handle 은 남겨 둠) */ : []), 'sleeve', [m.slab, I, F.col, F.brass ? 0.55 : 0.62, F.brass ? 0.45 : 0, 0, off, amb] /* 세월: 앞판 = 바랜 황동 (형 참고 사진) */, [m.backP, I, F.col, 0.62, 0, 0, off, amb], [m.bScrews, I, [0.55, 0.55, 0.57], 0.35, 1, 0, off], [m.bVents, I, [0.006, 0.006, 0.007], 0.9, 0, 0, off], [m.bGrom, I, [0.02, 0.02, 0.022], 0.7, 0, 0, off], /* 전원선(bCord) 안 그림 — 지저분 (형 2026-12-08) */
      [m.wells, I, [0.012, 0.011, 0.010], 0.85, 0, 0, off],
      [m.needle, G.T(fx(f), 0, 0), [0.55, 0.04, 0.02], 0.4, 0, 0, on ? [0.9 * glow, 0.06 * glow, 0.02 * glow] : off],
      [m.slot, I, [0.006, 0.006, 0.007], 0.9, 0, 0, off], [m.cap, capM, F.key, 0.6, 0, 0, off, [0, 0.35]],
      [m.btn[0], pressM(0), F.key, 0.6, 0, 0, off, [0, 0.3]], [m.btn[1], pressM(1), F.key, 0.6, 0, 0, off, [0, 0.3]], [m.btn[2], pressM(2), F.key, 0.6, 0, 0, off, [0, 0.3]],
      [m.wheel, G.chain(G.T(0, FY + R.WR - R.WP, R.KZ - R.WH / 2), G.Rz(-(f - BAND[0]) * Math.PI / 6)), F.key, 0.45, 0, 0, off, [0.2, 0.35]], /* 1MHz = 30° 굴러감 */ /* 표시등은 휠 자리 때문에 뺌 (형 2026-11-30) */
      [m.antBase, G.chain(G.T(R.ANT[0], R.Y1 - R.INSET, R.ANT[1]), Rx(-Math.PI / 2)), [0.03, 0.03, 0.032], 0.6, 0, 0, off, [0, 0.2]], [m.antRing, G.chain(G.T(R.ANT[0], R.Y1 - R.INSET, R.ANT[1]), Rx(-Math.PI / 2)), [0.015, 0.015, 0.016], 0.85, 0, 0, off],
      [m.antKnuckle, G.chain(this.antM(st.ant || this.antDef()), G.T(0, 0, -0.0041)), /* 구슬 관절이 막대와 같이 돎 */ [0.92, 0.92, 0.94], 0.30, 1, 0, off],
      ...antItems(this.ant, this.antM(st.ant || this.antDef()), st.antExt ?? 1, [0.92, 0.92, 0.94], 0.30, 1, off),   /* 빼는 안테나: 끌어서 늘이고 기울임 (형 2026-11-30) */
      'cloth', 'plate',
    ];
    this.dayR.items(items, off); this.dayR.lamp(base, items, st);   /* 햇살 거실 소품 (dayroom.js) */
    // 1. 그림자
    const SZ = base.shadowSize || 2048;
    gl.bindFramebuffer(gl.FRAMEBUFFER, base.fbo); gl.viewport(0, 0, SZ, SZ); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(base.dep.p); gl.uniformMatrix4fv(base.dep.u.uVP, false, LVP); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
    for (const it of items.filter((it) => it[0] !== m.floor && !it[0].noSh /* 갓 그림자 없음 (형 12/12) */)) { if (typeof it === 'string' && it !== 'sleeve') continue; const [mesh, M] = it === 'sleeve' ? [m.sleeve, I] : it; gl.uniformMatrix4fv(base.dep.u.uM, false, M); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count); }
    const OL = st.toon ? items.filter((it) => it[0] !== m.floor).map((it) => it === 'sleeve' ? [m.sleeve, I] : it === 'cloth' ? [m.cloth, I] : it === 'plate' ? [m.plate, I] : typeof it === 'string' || it[0] === m.needle ? null : it[0] === m.wheel ? [it[0], it[1], 0, null, 48] : [it[0], it[1]]).filter(Boolean) /* 바늘은 가늘어서 선을 두르면 굵은 검은 막대가 됨 → 선 없이 빨간 바늘 그대로 */ : null; /* 일러스트 선 그을 부품들 (형 2026-12-01) */
    if (OL) { const THIN = new Set([m.bVents, m.bScrews]); OL.forEach((e) => { if (THIN.has(e[0])) { const d = [null, null, 0, null, 0, false, null]; for (let j = e.length; j < 7; j++) e[j] = d[j]; e[7] = true; } }); } /* 뒷면 부품은 가는 선 (형 2026-12-01: 후면 선은 덜 중요) */
    gl.disable(gl.POLYGON_OFFSET_FILL);
    // 2. 본 그리기
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h);
    this.dayR.clear(); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow);
    const common = (u) => { gl.uniformMatrix4fv(u.uVP, false, cam.vp); gl.uniformMatrix4fv(u.uLVP, false, LVP); this.dayR.uni(u); if (this.dayR.lampAt) base.moodU(u, st); /* 밤: 방 어둡게 + 스탠드 불빛 */ gl.uniform3fv(u.uEye, cam.eye); gl.uniform1i(u.uShadow, 3); gl.uniform4f(u.uLamp, 0, 0, 0, 0); gl.uniform1f(u.uToon, +(st.toon || 0)); /* 일러스트 모드 (형 2026-12-01: 나머지 기기도 같은 규칙) */ };
    const stdOn = () => { const u = base.std.u; gl.useProgram(base.std.p); common(u); gl.uniform2f(u.uPivot, 9, 9); gl.uniform1f(u.uBot, R.BOTTOM); gl.uniform4f(u.uFoot, 0, 0, R.X1, R.Y1); gl.uniform1f(u.uWoodOn, 0); return u; };
    const mine = (kind) => { const pu = this.prog.u; gl.useProgram(this.prog.p); common(pu); gl.uniformMatrix4fv(pu.uM, false, I); gl.uniform1i(pu.uKind, kind); if (pu.uRWear) gl.uniform1f(pu.uRWear, WR ? 1 : 0); return pu; };
    let u = stdOn();
    if (st.mono) monoItems(items, st.mono, m.floor, [m.slab, m.backP], []); softSlot(items, m.slot, [m.slab]);   /* 한 색 모드 (형 2026-12-07) */
    for (const it of items) {
      if (it === 'sleeve') {
        const pu = mine(3), wt = !(st.mono && !st.mono.keepBody) && F.wood && base.woodTex ? base.woodTex(F.wood) : null /* 한 색 모드: 나무 없음 */;
        gl.uniform4f(pu.uRect, (R.BOTTOM + R.TOP) / 2, (R.X1 - R.X0) / 2, (R.TOP - R.BOTTOM) / 2, R.RAD);
        gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, wt); gl.uniform1i(pu.uWood, 5); gl.uniform1f(pu.uWoodOn, wt ? 1 : 0); gl.uniform1f(pu.uWoodSat, F.sat ?? 1); gl.uniform3fv(pu.uWoodMul, F.mul || [1, 1, 1]); gl.uniform3fv(pu.uWoodCol, st.mono && !st.mono.keepBody ? st.mono.body : F.wood ? [0.09, 0.05, 0.03] : F.col); gl.activeTexture(gl.TEXTURE3);
        gl.bindVertexArray(m.sleeve.vao); gl.drawArrays(gl.TRIANGLES, 0, m.sleeve.count); u = stdOn(); continue;
      }
      if (it === 'cloth') { const pu = mine(2); gl.uniform3fv(pu.uCloth, F.cloth); const ct = this.clothTex(F.clothImg);   /* 천은 원래 색 (형 2026-12-07 중요 부분만) */ gl.uniform1f(pu.uGlow, ct ? 1 : 0); if (ct) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ct); gl.uniform1i(pu.uTex, 0); gl.uniform4f(pu.uRect, F.clothTile || 0.07, F.clothGain || 1, 0, 0); } gl.bindVertexArray(m.cloth.vao); gl.drawArrays(gl.TRIANGLES, 0, m.cloth.count); u = stdOn(); continue; }
      if (it === 'plate') { const pu = mine(9); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex.plate); gl.uniform1i(pu.uTex, 0); gl.uniform4f(pu.uRect, R.DIAL[0], R.DIAL[1], R.DIAL[2], R.DIAL[3]); gl.uniform1f(pu.uGlow, glow);
        gl.bindVertexArray(m.plate.vao); gl.drawArrays(gl.TRIANGLES, 0, m.plate.count); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow); u = stdOn(); continue; }
      if (it === 'eye') { const pu = mine(10); gl.uniformMatrix4fv(pu.uM, false, G.chain(G.T(R.EYE[0], FY - 0.0006, R.EYE[1]), FACE)); gl.uniform4f(pu.uRect, R.EYE_R, 0, 0, 0); gl.uniform1f(pu.uGlow, glow); gl.uniform1f(pu.uSig, st.sig || 0);
        gl.bindVertexArray(m.eye.vao); gl.drawArrays(gl.TRIANGLES, 0, m.eye.count); u = stdOn(); continue; }
      const [mesh, M, col, ro, me, mode, emis, e2] = it;
      gl.uniformMatrix4fv(u.uM, false, M); gl.uniform3fv(u.uCol, col); gl.uniform3fv(u.uEmis, emis);
      gl.uniform1f(u.uRough, ro); gl.uniform1f(u.uMetal, me); gl.uniform1i(u.uMode, mode);
      gl.uniform1f(u.uCoat, e2 ? e2[0] : 0); gl.uniform1f(u.uAmb, e2 ? e2[1] : 0);
      gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
    }
    if (this.dayR.on) { u = stdOn(); this.dayR.draw(base, u, off); }   /* 햇살 거실: 닿는 그늘·방·책 인쇄 */
    // 3. 인쇄 글자: 앞판이 밝으면 검정, 어두우면 흰색
    { const pu = mine(6), dark = (F0.col[0] + F0.col[1] + F0.col[2]) / 3 < 0.4; /* 세월로 바랜 앞판도 글자는 검정 */ gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform3f(pu.uBody, dark ? 0.75 : 0.02, dark ? 0.75 : 0.02, dark ? 0.75 : 0.02); gl.uniform1f(pu.uGlow, dark ? 0.8 : 0.88); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(pu.uTex, 0);
      gl.uniform3f(pu.uBody, 0.85, 0.85, 0.85); gl.uniform1f(pu.uGlow, 0.38); /* 흰색은 투명도로 낮춤 (형 2026-11-30: 너무 튐) */ R.BTN.forEach(([a, b], i) => { gl.uniformMatrix4fv(pu.uM, false, pressM(i)); gl.bindTexture(gl.TEXTURE_2D, this.tex['ico' + i]); gl.uniform4f(pu.uRect, a, R.KEY_Z[0], b, R.KEY_Z[1]); gl.bindVertexArray(m.ico[i].vao); gl.drawArrays(gl.TRIANGLES, 0, m.ico[i].count); }); gl.uniformMatrix4fv(pu.uM, false, I);
      gl.uniform3f(pu.uBody, dark ? 0.75 : 0.02, dark ? 0.75 : 0.02, dark ? 0.75 : 0.02); gl.uniform1f(pu.uGlow, dark ? 0.8 : 0.88);
      for (const [k, r] of [['lblVol', R.LBL_VOL], ['lblTune', R.LBL_TUNE], ['lblWh', R.LBL_WH]]) { gl.bindTexture(gl.TEXTURE_2D, this.tex[k]); gl.uniform4f(pu.uRect, r[0], r[1], r[2], r[3]); gl.bindVertexArray(m[k].vao); gl.drawArrays(gl.TRIANGLES, 0, m[k].count); }
      if (this.hlIdx != null && this.hlIdx !== -1 && on) { const t = (performance.now() - this.hlT0) / 1000, a = t < 0.9 ? 0.5 - 0.5 * Math.cos(t / 0.9 * Math.PI * 4) : 0.55; /* 두 번 깜빡 뒤 은은하게 */
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE); gl.uniform3f(pu.uBody, 1.0, 0.72, 0.38); gl.uniform1f(pu.uGlow, a * glow); gl.bindTexture(gl.TEXTURE_2D, this.tex.hl); gl.uniform4f(pu.uRect, R.DIAL[0], R.DIAL[1], R.DIAL[2], R.DIAL[3]); gl.bindVertexArray(m.hlq.vao); gl.drawArrays(gl.TRIANGLES, 0, m.hlq.count); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); }
      gl.uniform1i(pu.uKind, 8); gl.bindTexture(gl.TEXTURE_2D, this.tex.back); gl.uniform4f(pu.uRect, R.X0 + R.WALL, R.BOTTOM + R.WALL, R.X1 - R.WALL, R.TOP - R.WALL); gl.bindVertexArray(m.bPrint.vao); gl.drawArrays(gl.TRIANGLES, 0, m.bPrint.count);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow); gl.disable(gl.BLEND); }
    // 4. 눈금창 유리: 깎은 테두리 반사 + 앞면에 아주 옅은 반사
    gl.enable(gl.BLEND); gl.depthMask(false); u = stdOn(); gl.blendFunc(gl.ONE, gl.ONE);
    gl.uniformMatrix4fv(u.uM, false, I); gl.uniform3fv(u.uCol, [0, 0, 0]); gl.uniform3fv(u.uEmis, off);
    gl.uniform1f(u.uRough, 0.05); gl.uniform1f(u.uMetal, 0); gl.uniform1i(u.uMode, 0); gl.uniform1f(u.uCoat, 1.0); gl.uniform1f(u.uAmb, 0);
    gl.bindVertexArray(m.glass.vao); gl.drawArrays(gl.TRIANGLES, 6, m.glass.count - 6);
    gl.uniform1f(u.uCoat, 0.35); gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.depthMask(true); gl.disable(gl.BLEND);
    this.dayR.end([base.std, this.prog]);   /* 다른 기기로 가면 햇빛 끔 (같은 그리기 프로그램) */
    if (OL) base.outline(OL, cam.vp, st.toon);
    if (st.toon === 2) { const su = base.std.u, nd = items.find((it) => it[0] === m.needle); gl.useProgram(base.std.p); gl.uniformMatrix4fv(su.uVP, false, cam.vp); gl.uniformMatrix4fv(su.uM, false, nd[1]); gl.uniform4f(su.uFlat, 0.92, 0.92, 0.92, 1); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.bindVertexArray(m.needle.vao); gl.drawArrays(gl.TRIANGLES, 0, m.needle.count); gl.depthFunc(gl.LESS); gl.uniform4f(su.uFlat, 0, 0, 0, 0); } /* 선만: 고른 방송 자리 바늘을 흰 선으로 (형 2026-12-04) */
  }
}
