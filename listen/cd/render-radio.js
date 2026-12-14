// Atlas — 탁상 라디오 (형 2026-11-30: TAPE 다음 RADIO, 다이얼을 돌려 가며 듣는 라디오).
// 구조: 원목 통(두께 1.2cm, 바깥 모서리 둥글게) 안에 5mm 들어가 끼운 앞판(도장).
// 앞판 위쪽 = 천을 씌운 스피커 (앞판 구멍 3mm 뒤), 가운데 = 가로로 긴 유리 눈금창 (창 9mm 뒤에 인쇄한 눈금판, 뒤에서 전구가 비춤, 빨간 바늘),
// 아래 = 왼쪽 VOLUME 노브 · 가운데 동조 표시등(초록 매직 아이) · 오른쪽 TUNING 노브. 노브 바깥선 = 스피커·눈금창 바깥선 (딱 맞춤).
// 우리 모양 (특정 상표·모델 아님). vinyl의 도구·조명 사용 (MIT, Guillermo Rauch). 세계 좌표: m, +z 위, +y 뒤.
import { monoItems } from './mono.js?v=4';
import * as G from '../vinyl/gl-util.js';
import { COMMON, STD_VS } from '../vinyl/shaders.js?v=dy7';
import { STATIONS, BAND } from '../radio/tuner.js?v=wh7';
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
  LBL_VOL: [-0.181, -0.0278, -0.120, -0.0222], LBL_TUNE: [0.110, -0.0278, 0.181, -0.0222], LBL_WH: [-0.030, -0.0278, 0.030, -0.0222],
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

const RADIO_FS = COMMON + `
in vec3 vP, vN, vO; out vec4 o;
uniform mat4 uM; uniform sampler2D uTex, uWood; uniform float uWoodOn, uWoodSat; uniform vec3 uWoodCol, uWoodMul; uniform int uKind; uniform vec4 uRect; uniform float uGlow, uSig; uniform vec3 uBody, uCloth;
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
    vec3 wt = (uToon > 0.5 ? textureLod(uWood, wuv / 0.62 + 0.5, 9.0).rgb : texture(uWood, wuv / 0.62 + 0.5).rgb) /* 일러스트: 나뭇결 없이 그 나무의 평균 색 한 면 */; wt = mix(vec3(dot(wt, vec3(0.299, 0.587, 0.114))), wt, uWoodSat) * uWoodMul; vec3 alb = uWoodOn > 0.5 ? pow(wt, vec3(2.2)) * 0.5 : uWoodCol;
    gAmb = 0.9; gCoat = 0.15; c = shade(vP, N, alb, 0.5, 0.0, 1.0); o = vec4(tone(c), 1.0); return;
  }
  if (uKind == 2 && uGlow > 0.5) {                    // 스피커 천 = 아리가 그린 천 사진을 반복해 깔기 (형 2026-11-30: 패턴이 확실히 보이게) — uRect.x 한 장 크기(m), uRect.y 밝기
    vec3 t = uToon > 0.5 ? textureLod(uTex, vec2(0.5), 9.0).rgb : texture(uTex, vec2(vO.x, vO.z) / uRect.x).rgb; /* 일러스트: 천 무늬 없이 그 천의 평균 색 한 면 (형 2026-12-01) */ gAmb = 0.6; c = shade(vP, N, pow(t, vec3(2.2)) * uRect.y, 0.95, 0.0, 0.85); o = vec4(tone(c), 1.0); return;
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
    vec4 t = texture(uTex, uv); vec3 paper = vec3(0.62, 0.57, 0.46), ink = vec3(0.025, 0.022, 0.02);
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
void main() { mainK(); /* 선만 (형 2026-12-01): 인쇄 글자는 흰색, 화면·그림·불빛은 바탕색 — 글자는 보이게 */
  if (uToon > 1.5) {
    if (uKind == 6 || uKind == 8) o.rgb = vec3(0.92);
    else if (uKind == 9) {} /* 눈금판은 위에서 직접 처리 */
    else if (false) o = vec4(0.0);
    else if (!(false)) o.rgb = vec3(0.168);
  }
}`;

/* 형 12/14 책 샘플(커피테이블 책): 책등·표지 인쇄 — 블렌더 책(tools/radio-props-blender.py)과 같은 크기·자리 */
const PS = 41 / 35, PSM = (() => { const m = G.ident(); m[0] = m[5] = m[10] = PS; return m; })();   /* 형 12/14 '라디오를 35cm로 보고 스케일': 라디오(41cm 모델)는 그대로 두고 소품을 41/35배 — 소품 기준 라디오 = 35cm */
const SUNS = { morning: { d: [-0.80, -0.22, 0.42], c: [3.05, 3.10, 3.15] }, noon: { d: [-0.74, -0.34, 0.58], c: [3.4, 3.12, 2.6] }, afternoon: { d: [-0.78, -0.50, 0.30], c: [3.7, 2.55, 1.45] } };   /* 아침 = 희고 낮게 / 한낮 = 처음 모습 / 늦은 오후 = 주황, 그림자 길게 */
const SHADES = ['grid', 'hblind', 'vblind', 'leaf', 'sheer'];
const BOOKS = [
  { L: 0.290, W: 0.225, T: 0.030, x: -0.410, y: 0.075, z: 0, r: 6, ink: [0.93, 0.91, 0.85], a: 0.92, spine: (x, w, h) => { x.font = 'italic 400 ' + (h * 0.46) + 'px "Bodoni 72", Didot, Georgia, serif'; x.textAlign = 'left'; x.fillText('The Art of Listening', w * 0.06, h * 0.66); x.font = '600 ' + (h * 0.22) + 'px "Helvetica Neue", Helvetica, Arial, sans-serif'; try { x.letterSpacing = (h * 0.06) + 'px'; } catch (e) {} x.textAlign = 'right'; x.fillText('SLOW SOUND', w * 0.94, h * 0.60); } },
  { L: 0.262, W: 0.205, T: 0.026, x: -0.402, y: 0.068, z: 0.030, r: -3, ink: [0.97, 0.95, 0.92], a: 0.95, spine: (x, w, h) => { x.font = '400 ' + (h * 0.44) + 'px "Helvetica Neue", Helvetica, Arial, sans-serif'; x.textAlign = 'left'; x.fillText('Morning Records', w * 0.05, h * 0.66); x.font = '500 ' + (h * 0.30) + 'px "Helvetica Neue", Helvetica, Arial, sans-serif'; x.textAlign = 'right'; x.fillText('Ana Soler', w * 0.93, h * 0.62); } },
  { L: 0.240, W: 0.180, T: 0.028, x: -0.398, y: 0.062, z: 0.056, r: 3, ink: [0.04, 0.04, 0.04], a: 0.88, spine: (x, w, h) => { x.font = '400 ' + (h * 0.42) + 'px Didot, "Bodoni 72", Georgia, serif'; try { x.letterSpacing = (h * 0.20) + 'px'; } catch (e) {} x.textAlign = 'center'; x.fillText('SUNDAY', w * 0.54, h * 0.66); x.font = '500 ' + (h * 0.16) + 'px "Helvetica Neue", Helvetica, Arial, sans-serif'; try { x.letterSpacing = (h * 0.04) + 'px'; } catch (e) {} x.textAlign = 'left'; x.fillText('A QUIET AFTERNOON', w * 0.05, h * 0.58); x.beginPath(); x.arc(w * 0.88, h * 0.5, h * 0.17, 0, 6.2832); x.fill(); x.beginPath(); x.arc(w * 0.88 + h * 0.24, h * 0.5, h * 0.17, 0, 6.2832); x.fill(); },
    cover: (x, w, h) => { x.font = '400 ' + (h * 0.075) + 'px Didot, "Bodoni 72", Georgia, serif'; try { x.letterSpacing = (h * 0.03) + 'px'; } catch (e) {} x.textAlign = 'center'; x.fillText('SUNDAY', w * 0.5, h * 0.16); x.font = '500 ' + (h * 0.028) + 'px "Helvetica Neue", Helvetica, Arial, sans-serif'; x.fillText('A QUIET AFTERNOON', w * 0.5, h * 0.92);
      x.lineWidth = h * 0.006; x.lineCap = 'round'; x.lineJoin = 'round'; const cx = w * 0.5, cy = h * 0.58, s = h * 0.22; x.beginPath(); x.moveTo(cx - s * 0.9, cy - s * 0.35); x.lineTo(cx - s * 0.7, cy + s * 0.6); x.quadraticCurveTo(cx, cy + s * 0.85, cx + s * 0.7, cy + s * 0.6); x.lineTo(cx + s * 0.9, cy - s * 0.35); x.closePath(); x.stroke();
      x.beginPath(); x.ellipse(cx + s * 1.05, cy + s * 0.05, s * 0.28, s * 0.32, 0, -1.4, 1.4); x.stroke(); x.beginPath(); x.ellipse(cx, cy + s * 0.78, s * 1.5, s * 0.22, 0, 0, 3.1416); x.stroke();
      for (const k of [-0.4, 0, 0.4]) { x.beginPath(); x.moveTo(cx + k * s, cy - s * 0.55); x.bezierCurveTo(cx + k * s + s * 0.25, cy - s * 0.85, cx + k * s - s * 0.25, cy - s * 1.05, cx + k * s, cy - s * 1.35); x.stroke(); } } },
];
function bookPrint(gl, G, FLOOR) {
  const out = [], tx = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = x.strokeStyle = '#fff'; fn(x, w, h);
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t; };
  const quad = (P, n) => { const v = []; for (const i of [0, 1, 2, 0, 2, 3]) v.push(...P[i][0], ...n, ...P[i][1]); const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([i, k, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, gl.FLOAT, false, 32, o); }); gl.bindVertexArray(null); return vao; };
  for (const b of BOOKS) { const M = G.chain(G.T(0, 0, FLOOR), PSM, G.T(b.x, b.y, b.z), G.Rz(b.r * Math.PI / 180)), x0 = -b.L / 2 + 0.004, x1 = b.L / 2 - 0.004, y = -b.W / 2 - 0.0003, z0 = 0.0012, z1 = b.T - 0.0012;
    out.push({ M, c: b.ink, a: b.a, n: 6, tex: tx(2048, Math.round(2048 * (z1 - z0) / (x1 - x0)), b.spine), vao: quad([[[x0, y, z0], [0, 0]], [[x1, y, z0], [1, 0]], [[x1, y, z1], [1, 1]], [[x0, y, z1], [0, 1]]], [0, -1, 0]) });
    if (b.cover) { const cx0 = -b.L / 2 + 0.012, cx1 = b.L / 2 - 0.012, cy0 = -b.W / 2 + 0.014, cy1 = b.W / 2 - 0.012, z = b.T + 0.0003; out.push({ M, c: b.ink, a: b.a * 0.9, n: 6, tex: tx(1024, Math.round(1024 * (cy1 - cy0) / (cx1 - cx0)), b.cover), vao: quad([[[cx0, cy0, z], [0, 0]], [[cx1, cy0, z], [1, 0]], [[cx1, cy1, z], [1, 1]], [[cx0, cy1, z], [0, 1]]], [0, 0, 1]) }); } }
  return out;
}

export class RadioRenderer {
  constructor(base) {
    this.base = base; const gl = this.gl = base.gl;
    this.prog = G.program(gl, STD_VS, RADIO_FS); this.ant = antMeshes(gl, RADIO.ANT_SEG, RADIO.ANT_L, 0.0015, 0.003);
    const m = (d) => G.mesh(gl, d), L = G.lathe, R = RADIO, FY = R.Y0 + R.INSET, PT = 0.004;
    const IX0 = R.X0 + R.WALL, IX1 = R.X1 - R.WALL, IZ0 = R.BOTTOM + R.WALL, IZ1 = R.TOP - R.WALL, [g0, gz0, g1, gz1] = R.GRILLE, [d0, dz0, d1, dz1] = R.DIAL;
    this.FY = FY;
    const CLOTH = FY + 0.003, PLATE = FY + 0.009;
    const knob = L([[0, 0], [R.KR, 0], [R.KR, 0.0035], [R.KR - 0.0022, 0.0045], [R.KR - 0.0030, R.KD - 0.0015], [R.KR - 0.0042, R.KD], [0, R.KD]], 72); // 치마가 달린 옛 라디오 노브
    const knurl = (() => { const v = []; const n = 36; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), r0 = R.KR - 0.0029, w = 0.0006; v.push(G.box(-w / 2, -0.0004, 0.0048, w / 2, 0.0004, R.KD - 0.0022)); } return null; })();
    this.m = {
      floor: m(G.box(-60, -60, R.FLOOR - 0.02, 60, 60, R.FLOOR)),
      /* 형 12/14 햇살 거실: 뒤 벽, 밝은 오크 윗판 + 미색 칠 수납장(문 세 짝), 방 바닥 */
      dayWall: m(G.box(-4, 0.30, R.FLOOR - 0.95, 4, 0.33, R.FLOOR + 1.8)),
      dayTop: m(G.box(-0.80, -0.30, R.FLOOR - 0.035, 0.80, 0.30, R.FLOOR)),
      dayBody: m(G.box(-0.78, -0.285, R.FLOOR - 0.80, 0.78, 0.30, R.FLOOR - 0.035)),
      daySeam: m(G.merge(...[-0.26, 0.26].map((x) => G.box(x - 0.0012, -0.2866, R.FLOOR - 0.785, x + 0.0012, -0.2846, R.FLOOR - 0.05)), G.box(-0.78, -0.2866, R.FLOOR - 0.0365, 0.78, -0.2846, R.FLOOR - 0.0345))),
      dayFloor: m(G.box(-6, -6, R.FLOOR - 0.82, 6, 6, R.FLOOR - 0.80)),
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
    { // 눈금판 인쇄: 위 = 주파수 눈금·숫자, 아래 = 방송 이름 (옛 라디오의 도시 이름처럼). 글자는 종이 위 검정 (글자 원칙)
      const D = R.DIAL, PPM = 9000, W = Math.round((D[2] - D[0]) * PPM), H = Math.round((D[3] - D[1]) * PPM), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
      const X = (f) => (fx(f) - D[0]) * PPM, mm = PPM / 1000; x.fillStyle = '#000'; x.strokeStyle = '#000';
      const F = (w, s) => w + ' ' + Math.round(s * mm) + 'px Futura, "Futura PT", "Helvetica Neue", sans-serif';
      const top = 4.5 * mm; x.lineWidth = 0.25 * mm; x.beginPath(); x.moveTo(X(BAND[0]), top); x.lineTo(X(BAND[1]), top); x.stroke();
      for (let f = 88; f <= 108.001; f += 0.5) { const big = Math.abs(f - Math.round(f / 2) * 2) < 0.01, mid = !big && Math.abs(f - Math.round(f)) < 0.01; x.fillRect(X(f) - (big ? 0.24 : 0.16) * mm, top, (big ? 0.48 : 0.32) * mm, (big ? 3.8 : mid ? 2.6 : 1.6) * mm); } /* 눈금 한 단계 더 크게 (형 2026-11-30) */
      /* 형 2026-11-30: 숫자·방송 이름이 안 보여 장식 같음 → 크고 굵게 (숫자 4.4mm, 이름 3.1mm), 맨 아래 작은 글씨는 뺌 */
      x.font = F(600, 5.2); x.textAlign = 'center'; x.textBaseline = 'alphabetic'; for (let f = 88; f <= 108; f += 2) x.fillText(String(f), X(f), top + 10.6 * mm);
      x.font = F(700, 4.2); x.textAlign = 'left'; x.fillText('FM', 1.6 * mm, top + 10.6 * mm); x.textAlign = 'right'; x.font = F(600, 3.2); x.fillText('MHz', W - 1.6 * mm, top + 10.6 * mm);
      x.font = F(600, 3.7); x.textAlign = 'center'; this._names = [];
      const rEnd = [-1e9, -1e9]; /* 형 12/11: 방송국이 바뀌어도 이름이 겹치지 않게 — 번갈아 두되 앞 이름과 닿으면 다른 줄 */ STATIONS.forEach((s, i) => { const hw = x.measureText(s.name.toUpperCase()).width / 2 + 1.2 * mm; let r = i % 2; if (X(s.f) - hw < rEnd[r] && X(s.f) - hw >= rEnd[1 - r]) r = 1 - r; rEnd[r] = X(s.f) + hw; const y = r ? 28.2 * mm : 22.0 * mm; x.fillRect(X(s.f) - 0.18 * mm, top + 11.6 * mm, 0.36 * mm, y - 3.8 * mm - (top + 11.6 * mm)); x.fillText(s.name.toUpperCase(), X(s.f), y); this._names[i] = { cx: X(s.f), y, t: s.name.toUpperCase() }; });
      this._plateW = W; this._plateH = H; this._plateF = F(600, 3.7); this._mm = mm;
      this._plateCanvas = c;
    }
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
  // 잡힌 방송: 눈금판 그 이름 뒤에 불 (형 2026-11-30) — 잡히는 순간 두 번 깜빡, 듣는 동안 은은하게
  antM(a) { const R = RADIO; return antFrame([R.ANT[0], R.Y1 - R.INSET + 0.0081, R.ANT[1]], Rx(-Math.PI / 2), a); }   // 뒤판에 박힌 밑동: 축 = +y
  antDef() { const o = G.chain(Ry(RADIO.ANT_TILT[1]), Rx(-RADIO.ANT_TILT[0])); return antFromDir(Rx(-Math.PI / 2), [o[8], o[9], o[10]]); }
  antSeg(a, ext) { return antSeg(this.ant, this.antM(a), ext); }
  lightStation(i) { if (i === this.hlIdx) return; this.hlIdx = i; this.hlT0 = performance.now(); if (i < 0 || !this._names) return;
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
    if (this._plateCanvas) { this._upload(this.tex.plate, this._plateCanvas); this._upload(this.tex.lblVol, this._lblVol); this._upload(this.tex.lblTune, this._lblTune); this._upload(this.tex.ico0, this._ico0); this._upload(this.tex.lblWh, this._lblWh); this._upload(this.tex.ico1, this._ico1); this._upload(this.tex.ico2, this._ico2); this._upload(this.tex.back, this._backCanvas); this._plateCanvas = null; }
    const dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const pn = st.pan || [0, 0], cam = base.camera({ ...st, zoom: 0, al: 3, at: [pn[0], pn[1], 0.020], el: Math.max(0.03, Math.min(st.el - 0.30 * Math.max(0, 1 - Math.abs(st.az || 0) / 0.785) * Math.max(0, Math.min(1, (1.2 - st.el) / 0.3)), 1.1)) /* 바닥 아래로 못 내려가게 (형 2026-11-30: TV 다음 라디오가 밑에서 보임) */ });
    this.steamAt = null; if ((st.day || 0) > 0.5 && !window.__shotBare) { const pr = (p) => { const v = cam.vp, x = v[0] * p[0] + v[4] * p[1] + v[8] * p[2] + v[12], y = v[1] * p[0] + v[5] * p[1] + v[9] * p[2] + v[13], w = v[3] * p[0] + v[7] * p[1] + v[11] * p[2] + v[15]; return [(x / w * 0.5 + 0.5) * c.clientWidth, (0.5 - y / w * 0.5) * c.clientHeight]; };   /* 형 12/14 '커피 김 모락모락': 잔 입구 자리를 화면 좌표로 (김은 listen.js가 그 위에 그림) */
      const q = (x, y, z) => pr([x * PS, y * PS, R.FLOOR + z * PS]), a = q(-0.262, -0.168, 0.064), b = q(-0.262, -0.168, 0.164), ex = q(-0.262 + 0.034, -0.168, 0.062), ey = q(-0.262, -0.168 + 0.034, 0.062); this.steamAt = { x: a[0], y: a[1], s: Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.1, ex: [ex[0] - a[0], ex[1] - a[1]], ey: [ey[0] - a[0], ey[1] - a[1]] }; }   /* ex·ey: 커피 면 반지름(3.4cm)이 화면에서 차지하는 방향 — 김이 면 전체에서 오르게 */
    const day = Math.max(0, Math.min(1, st.day || 0)), SUN = SUNS[(st.sun && st.sun.t) || 'noon'] || SUNS.noon, SD = (() => { const v = SUN.d, l = Math.hypot(...v); return v.map((x) => x / l); })(), GB = st.sun || {};   /* 형 12/14 시간대: 해 방향·색 */   /* 형 12/14 햇살 거실: 왼쪽 앞 위 창에서 드는 해 */
    if (day > 0 && this._dayKey !== SUN) { this._dayKey = SUN; const c0 = [0, 0.08, -0.04], eye = c0.map((v, i) => v + SD[i] * 1.2); this._dayLvp = G.mul(G.ortho(-0.85, 0.85, -0.85, 0.85, 0.2, 2.6), G.lookAt(eye, c0).m); }
    const LVP = day > 0 ? this._dayLvp : base.lvp;
    const F = RADIO_FIN[st.finish] || RADIO_FIN.walnut, off = [0, 0, 0], amb = [0.0, 0.9], on = !!st.on, glow = st.glow == null ? (on ? 1 : 0) : st.glow;
    const f = st.f || 93.9, vol = st.vol == null ? 0.5 : st.vol;
    const capM = G.T(R.SLD[0] + R.CAP_W / 2 + Math.max(0, Math.min(1, vol)) * (R.SLD[1] - R.SLD[0] - R.CAP_W), 0, 0), pressM = (i) => G.T(0, st.press === i ? 0.003 : 0, 0); /* 누르면 3mm 들어감 */
    const aVol = -0.5 * Math.PI - vol * 2 * Math.PI, /* 0 = 6시 */ aTune = -(f - BAND[0]) / (BAND[1] - BAND[0]) * Math.PI * 2 * 3;   // 튜닝 노브: 끝에서 끝까지 세 바퀴
    const items = [
      ...(window.__shotBare || day > 0 ? [] : [[m.floor, I, [0.020, 0.020, 0.022], 0.55, 0, 5, off]]), /* 첫 화면 사진용: 바닥 없이 기기만 (2026-12-02) */ [m.feet, I, [0.025, 0.025, 0.027], 0.7, 0, 0, off],
      'sleeve', [m.slab, I, F.col, 0.62, 0, 0, off, amb], [m.backP, I, F.col, 0.62, 0, 0, off, amb], [m.bScrews, I, [0.55, 0.55, 0.57], 0.35, 1, 0, off], [m.bVents, I, [0.006, 0.006, 0.007], 0.9, 0, 0, off], [m.bGrom, I, [0.02, 0.02, 0.022], 0.7, 0, 0, off], /* 전원선(bCord) 안 그림 — 지저분 (형 2026-12-08) */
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
    if (day > 0 && !window.__shotBare) {   /* 형 12/14 햇살 거실 소품 (아리 추천, 블렌더 tools/radio-props-blender.py): 커피잔·책 두 권·안경 — 무드를 처음 켤 때 한 번 읽음 */
      if (!this._props) { this._props = { g: null }; import('../vinyl/glb.js?v=1').then(({ loadGLB }) => loadGLB(new URL('../radio/props.glb?v=7', import.meta.url).href)).then((parts) => { this._props.g = parts.map((p) => [p.mat, G.mesh(gl, p.data)]); }).catch((e) => console.warn('props', e)); }
      const PM = G.chain(G.T(0, 0, R.FLOOR), PSM); if (this._props.g) for (const [mt, me] of this._props.g) items.push([me, PM, mt.col.slice(0, 3), mt.rough, mt.metal, 0, off, mt.metal > 0.5 ? null : [mt.rough < 0.3 ? 0.7 : 0, 0.4]]); }
    // 1. 그림자
    const SZ = base.shadowSize || 2048;
    gl.bindFramebuffer(gl.FRAMEBUFFER, base.fbo); gl.viewport(0, 0, SZ, SZ); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(base.dep.p); gl.uniformMatrix4fv(base.dep.u.uVP, false, LVP); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
    for (const it of items.filter((it) => it[0] !== m.floor)) { if (typeof it === 'string' && it !== 'sleeve') continue; const [mesh, M] = it === 'sleeve' ? [m.sleeve, I] : it; gl.uniformMatrix4fv(base.dep.u.uM, false, M); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count); }
    const OL = st.toon ? items.filter((it) => it[0] !== m.floor).map((it) => it === 'sleeve' ? [m.sleeve, I] : it === 'cloth' ? [m.cloth, I] : it === 'plate' ? [m.plate, I] : typeof it === 'string' || it[0] === m.needle ? null : it[0] === m.wheel ? [it[0], it[1], 0, null, 48] : [it[0], it[1]]).filter(Boolean) /* 바늘은 가늘어서 선을 두르면 굵은 검은 막대가 됨 → 선 없이 빨간 바늘 그대로 */ : null; /* 일러스트 선 그을 부품들 (형 2026-12-01) */
    if (OL) { const THIN = new Set([m.bVents, m.bScrews]); OL.forEach((e) => { if (THIN.has(e[0])) { const d = [null, null, 0, null, 0, false, null]; for (let j = e.length; j < 7; j++) e[j] = d[j]; e[7] = true; } }); } /* 뒷면 부품은 가는 선 (형 2026-12-01: 후면 선은 덜 중요) */
    gl.disable(gl.POLYGON_OFFSET_FILL);
    // 2. 본 그리기
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h);
    gl.clearColor(0.004 + 0.6 * day, 0.004 + 0.57 * day, 0.005 + 0.53 * day, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow);
    const common = (u) => { gl.uniformMatrix4fv(u.uVP, false, cam.vp); gl.uniformMatrix4fv(u.uLVP, false, LVP); if (u.uDay) gl.uniform4f(u.uDay, SD[0], SD[1], SD[2], day); if (u.uSunC) gl.uniform3fv(u.uSunC, SUN.c); if (u.uGobo) gl.uniform4f(u.uGobo, SHADES.indexOf(GB.shade) < 0 ? 0 : SHADES.indexOf(GB.shade), GB.w == null ? 0.4 : GB.w, GB.o == null ? 0.6 : GB.o, performance.now() / 1000); gl.uniform3fv(u.uEye, cam.eye); gl.uniform1i(u.uShadow, 3); gl.uniform4f(u.uLamp, 0, 0, 0, 0); gl.uniform1f(u.uToon, +(st.toon || 0)); /* 일러스트 모드 (형 2026-12-01: 나머지 기기도 같은 규칙) */ };
    const stdOn = () => { const u = base.std.u; gl.useProgram(base.std.p); common(u); gl.uniform2f(u.uPivot, 9, 9); gl.uniform1f(u.uBot, R.BOTTOM); gl.uniform4f(u.uFoot, 0, 0, R.X1, R.Y1); gl.uniform1f(u.uWoodOn, 0); return u; };
    const mine = (kind) => { const pu = this.prog.u; gl.useProgram(this.prog.p); common(pu); gl.uniformMatrix4fv(pu.uM, false, I); gl.uniform1i(pu.uKind, kind); return pu; };
    let u = stdOn();
    if (st.mono) monoItems(items, st.mono, m.floor, [m.slab, m.backP], []);   /* 한 색 모드 (형 2026-12-07) */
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
    if (day > 0 && !window.__shotBare) { const u2 = base.std.u; gl.useProgram(base.std.p); if (u2.uCtA) { const k = PS, D = Math.PI / 180, has = !!(this._props && this._props.g);   /* 닿는 그늘 자리: 라디오 · 책 세 권 · 받침 접시 */
        gl.uniform4fv(u2.uCtA, [0, 0, R.X1 || 0.205, R.Y1 || 0.08, ...(has ? [-0.410 * k, 0.075 * k, 0.145 * k, 0.1125 * k, -0.402 * k, 0.068 * k, 0.131 * k, 0.1025 * k, -0.398 * k, 0.062 * k, 0.12 * k, 0.09 * k, -0.262 * k, -0.168 * k, 0.055 * k, 0.055 * k] : new Array(16).fill(0))]); gl.uniform3fv(u2.uCtB, [0, 0.02, 0.30, 6 * D, 0.002, 0.8, -3 * D, 0.002, 0.8, 3 * D, 0.002, 0.8, 0, 0.055 * k, 0.75]); gl.uniform1f(u2.uCtZ, R.FLOOR); } }
    if (day > 0 && !window.__shotBare) { u = stdOn(); base.roomTex(u, { amp: 1 }); gl.uniformMatrix4fv(u.uM, false, I); gl.uniform3fv(u.uEmis, off); gl.uniform1f(u.uMetal, 0); gl.uniform1f(u.uCoat, 0); gl.uniform1f(u.uAmb, 0);   /* 햇살 거실 (그림자를 받기만 함) */
      for (const [mesh, col, ro, mode] of [[m.dayWall, [0.84, 0.78, 0.68], 0.92, 0], [m.dayTop, [1, 1, 1], 0.40, 40], [m.dayBody, [0.86, 0.82, 0.74], 0.6, 0], [m.daySeam, [0.10, 0.095, 0.09], 0.9, 0], [m.dayFloor, [0.85, 0.85, 0.85], 0.5, 40]]) { gl.uniform3fv(u.uCol, col); gl.uniform1f(u.uRough, ro); gl.uniform1i(u.uMode, mode); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count); }
      if (this._props && this._props.g && u.uJk) { if (!this._bk) this._bk = bookPrint(gl, G, R.FLOOR);   /* 책등·표지 인쇄: 책과 같은 빛·그늘을 받는 얇은 잉크 */
        gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -2); gl.uniform1i(u.uMode, 31); gl.uniform1f(u.uAmb, 0.5); gl.uniform1f(u.uRough, 0.5); gl.activeTexture(gl.TEXTURE12); gl.uniform1i(u.uJk, 12);
        for (const d of this._bk) { gl.bindTexture(gl.TEXTURE_2D, d.tex); gl.uniformMatrix4fv(u.uM, false, d.M); gl.uniform3fv(u.uCol, d.c); gl.uniform1f(u.uCoat, d.a); gl.bindVertexArray(d.vao); gl.drawArrays(gl.TRIANGLES, 0, d.n); }
        gl.polygonOffset(0, 0); gl.disable(gl.POLYGON_OFFSET_FILL); gl.disable(gl.BLEND); gl.uniform1i(u.uJk, 7); gl.uniform1i(u.uMode, 0); gl.uniform1f(u.uCoat, 0); gl.uniform1f(u.uAmb, 0); }
      gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); }
    // 3. 인쇄 글자: 앞판이 밝으면 검정, 어두우면 흰색
    { const pu = mine(6), dark = (F.col[0] + F.col[1] + F.col[2]) / 3 < 0.4; gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform3f(pu.uBody, dark ? 0.75 : 0.02, dark ? 0.75 : 0.02, dark ? 0.75 : 0.02); gl.uniform1f(pu.uGlow, dark ? 0.8 : 0.88); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(pu.uTex, 0);
      gl.uniform3f(pu.uBody, 0.85, 0.85, 0.85); gl.uniform1f(pu.uGlow, 0.38); /* 흰색은 투명도로 낮춤 (형 2026-11-30: 너무 튐) */ R.BTN.forEach(([a, b], i) => { gl.uniformMatrix4fv(pu.uM, false, pressM(i)); gl.bindTexture(gl.TEXTURE_2D, this.tex['ico' + i]); gl.uniform4f(pu.uRect, a, R.KEY_Z[0], b, R.KEY_Z[1]); gl.bindVertexArray(m.ico[i].vao); gl.drawArrays(gl.TRIANGLES, 0, m.ico[i].count); }); gl.uniformMatrix4fv(pu.uM, false, I);
      gl.uniform3f(pu.uBody, dark ? 0.75 : 0.02, dark ? 0.75 : 0.02, dark ? 0.75 : 0.02); gl.uniform1f(pu.uGlow, dark ? 0.8 : 0.88);
      for (const [k, r] of [['lblVol', R.LBL_VOL], ['lblTune', R.LBL_TUNE], ['lblWh', R.LBL_WH]]) { gl.bindTexture(gl.TEXTURE_2D, this.tex[k]); gl.uniform4f(pu.uRect, r[0], r[1], r[2], r[3]); gl.bindVertexArray(m[k].vao); gl.drawArrays(gl.TRIANGLES, 0, m[k].count); }
      if (this.hlIdx >= 0 && on) { const t = (performance.now() - this.hlT0) / 1000, a = t < 0.9 ? 0.5 - 0.5 * Math.cos(t / 0.9 * Math.PI * 4) : 0.55; /* 두 번 깜빡 뒤 은은하게 */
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
    if (day > 0) for (const q of [base.std, this.prog]) { gl.useProgram(q.p); if (q.u.uDay) gl.uniform4f(q.u.uDay, 0, 0, 0, 0); }   /* 다른 기기로 가면 햇빛 끔 (같은 그리기 프로그램) */
    if (OL) base.outline(OL, cam.vp, st.toon);
    if (st.toon === 2) { const su = base.std.u, nd = items.find((it) => it[0] === m.needle); gl.useProgram(base.std.p); gl.uniformMatrix4fv(su.uVP, false, cam.vp); gl.uniformMatrix4fv(su.uM, false, nd[1]); gl.uniform4f(su.uFlat, 0.92, 0.92, 0.92, 1); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.bindVertexArray(m.needle.vao); gl.drawArrays(gl.TRIANGLES, 0, m.needle.count); gl.depthFunc(gl.LESS); gl.uniform4f(su.uFlat, 0, 0, 0, 0); } /* 선만: 고른 방송 자리 바늘을 흰 선으로 (형 2026-12-04) */
  }
}
