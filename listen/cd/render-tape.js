// Atlas — cassette player for the Listening Room (형 2026-11-29: 원목 통 + 들어간 앞판 — 티볼리·루악·인켈 같은 구조).
// Our own shape (no brand, no copy of a specific model), built in code with vinyl's helpers and lighting (MIT, Guillermo Rauch).
// Shares the turntable renderer's WebGL context, shadow map and camera. World: metres, +z up, +y away from the viewer.
// 구조: 윗면·아랫면·양옆이 한 장으로 감긴 원목 통(두께 1cm, 바깥 모서리 둥글게, 결은 통을 따라 빙 돎),
// 그 안에 4mm 들어가 끼운 앞판(도장) — 왼쪽 타공 스피커, 오른쪽 카세트 문(문 안에 실제 카세트), 오른쪽 아래 볼륨 노브.
// 뒤판도 안쪽에 끼움. 윗면에 작은 버튼 네 개 (◀◀ ▶❚❚ ■ ▶▶), 누르면 들어감.
import { monoItems, softSlot } from './mono.js?v=6';
import * as G from '../vinyl/gl-util.js?v=wn6';
import { PRE, STD_VS } from '../vinyl/shaders.js?v=wn8'; import { DayRoom } from './dayroom.js?v=48'; import { spineTitle, cutFit } from './title.js?v=1';

export const TAPE = {
  X0: -0.165, X1: 0.165, Y0: -0.070, Y1: 0.070, BOTTOM: -0.072, TOP: 0.118, FLOOR: -0.080,
  WALL: 0.010, RAD: 0.012, RADI: 0.006, INSET: 0.004,                                       // 원목 통 두께 · 바깥 모서리 반지름 · 앞판이 들어간 깊이
  GRILLE: [-0.14659, -0.0528, -0.01411, 0.09959],                          // 구멍 바깥선: 왼쪽 -14.5cm(앞판 끝에서 1cm), 오른쪽은 문에서 1cm, 위는 문 윗선 (형 2026-11-29: 간격 똑같이)
  DOOR: [-0.0057, -0.012, 0.145, 0.098], WIN: [0.0064, 0.0012, 0.1329, 0.0848],     // 문·창·카세트 1.1배 (형 2026-11-29: 라벨 크게) · 앞판 둘레와 타공·문 사이 모두 1cm
  CAS: [-0.0107, -0.0084, 0.1500, 0.0944], CAS_WIN: [0.0510, 0.0362, 0.0878, 0.0547], /* 카세트 가운데 투명 창 (앞면 그림 604~959, 390~564px 자리) */ /* 1.25배 → 5% → 5% → 6% 더 (창 위 검은 틈 가림) (형 2026-11-29): 문 안에 꽉 차게, 가장자리는 문 뒤로 가려짐 */                                      // 카세트 (10 x 6.4cm, 상세창 그림 비율 1568:1003)
  REEL: [[0.0471, 0.04685], [0.0933, 0.04685]], HUB: 0.0090, PACK0: 0.0110, PACK1: 0.0250,
  FKNOB: [0.1284, -0.0354], FKNOB_R: 0.0166, FKNOB_D: 0.0208, /* 1.3배 (형 2026-11-29) */ KY: -0.066,        // KY = 노브가 붙은 앞판 겉면
  BTN_X: [0.01164, 0.05031, 0.08899, 0.12766], BTN_Y: -0.040, BTN_W: 0.03468, /* 버튼 줄 양끝 = 카세트 문 양끝 (형 2026-11-29) */ BTN_HD: 0.009, BTN_Z: 0.122, // ◀◀ ▶❚❚ ■ ▶▶
  ANT: [0.128, 0.086], /* 뒤판 위에 박힘 (형 2026-11-29: 나무와 뒤판 사이 경계에 걸쳐 있던 것) */ ANT_TILT: [0.45, -1.2], ANT_SEG: [0.0032, 0.0028, 0.0024, 0.0020, 0.0016], ANT_L: 0.042, // 뒤판에 붙은 안테나 (형 2026-11-29: 뒤에서 눕혀 왼쪽 위로) · 밑동 x,z · 뒤로/왼쪽으로 기운 각 · 마디 반지름 · 마디 길이
  SLD: [0.0195, 0.145, -0.037], /* VOLUME 글자 왼쪽 정렬 자리 만큼 시작을 오른쪽으로 */ SLD_H: 0.0035, CAP_W: 0.013, CAP_H: 0.016, CAP_D: 0.007, // 볼륨 밀대 (형 2026-11-29: 노브 대신 좌우로) · 홈 x0,x1,z · 홈 높이 · 손잡이 폭·높이·튀어나온 길이
  LBL_VOL: [-0.0057, -0.0410, 0.0190, -0.0330], /* 왼쪽 끝 = 표시등 왼쪽 끝 = 문 왼쪽 끝 (형 2026-11-29: 글자 정렬) */ LBL_PLAY: [0.0003, -0.0260, 0.0203, -0.0180], LBL_TOP: [-0.0060, -0.0578, 0.1470, -0.0502], LBL_DOOR: [0.0064, 0.0870, 0.1329, 0.0960], LBL_PUSH: [0.0447, -0.0096, 0.0947, -0.0016], /* 형 12/18 '아래 PLAY 지우고 그 위에 PUSH, 누르라는 걸 모를 듯': 문 아래 띠 가운데 */ // STEREO CASSETTE: 문 위 띠, 창 왼쪽 끝에 맞춤 // 인쇄 글자 자리 (형 2026-11-29): VOLUME(밀대 왼쪽)·PLAY(표시등 오른쪽)·윗면 버튼 앞 REW·PLAY·STOP·FF — 앞판은 x0,z0,x1,z1 / 윗면은 x0,y0,x1,y1
  SCALE: [-0.0508, -0.0395], /* 홈 바로 아래 0.7mm (형 2026-11-29: 너무 떨어짐) */ // 볼륨 눈금·숫자를 찍은 띠 (z0, z1) — 밀대 아래 (형 2026-11-29)
  KNOB: [9, 9], KNOB_R: 0.03, KNOB_Z: 0.2, R: 0, D: [9, 9], DISC_Z: 0,
};
/* 카세트 껍데기 색 (형 2026-12-07 튜닝): [밝게 얹을 색, 누를 색] — black = 원래 그림 그대로 */
/* 옛 LP 재킷 맨 위 '스테레오 띠' (형 2026-12-07 참고 사진) — 상표는 안 베끼고 일반 단어 + 그 시절 무늬를 새로 그림.
   seed(앨범 제목)로 6가지 중 하나: 앨범마다 다른 띠. 카세트 라벨·케이스 속지에 같이 씀 */
export function stereoBand(x, X, Y, W, H, seed) {
  let hs = 0; for (const ch of String(seed || '')) hs = (hs * 31 + ch.charCodeAt(0)) >>> 0; const k = hs % 6, cx = X + W / 2, cy = Y + H / 2;
  const word = (t, font, col, at = cx, sp = 0) => { x.font = font; x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle'; if (!sp) { x.fillText(t, at, cy + H * 0.04); return x.measureText(t).width; } const ws = [...t].map((c) => x.measureText(c).width), tw = ws.reduce((a, b) => a + b, 0) + sp * (t.length - 1); let px = at - tw / 2; [...t].forEach((c, i) => { x.fillText(c, px + ws[i] / 2, cy + H * 0.04); px += ws[i] + sp; }); return tw; };
  x.save(); x.beginPath(); x.rect(X, Y, W, H); x.clip();
  if (k === 0) {   /* 검정 띠 + 색 점 + 주황 STEREO */
    x.fillStyle = '#141414'; x.fillRect(X, Y, W, H); const C = ['#e2407a', '#f08a24', '#f2c81e', '#5db84a', '#3fa6dc'], r = H * 0.2, n = Math.floor((W * 0.34) / (r * 3.2));
    for (let i = 0; i < n; i++) { x.fillStyle = C[i % 5]; x.beginPath(); x.arc(X + W * 0.05 + i * r * 3.2, cy, r, 0, 7); x.fill(); x.fillStyle = C[(n - 1 - i) % 5]; x.beginPath(); x.arc(X + W * 0.95 - i * r * 3.2, cy, r, 0, 7); x.fill(); }
    word('STEREO', '900 ' + Math.round(H * 0.62) + 'px "Arial Black", "Helvetica Neue", sans-serif', '#f08a24', cx, H * 0.06);
  } else if (k === 1) {   /* 초록 띠 + 흰 화살표 판 */
    x.fillStyle = '#1f8a3a'; x.fillRect(X, Y, W, H); const a0 = cx - W * 0.22, a1 = cx + W * 0.22, t = H * 0.3, h2 = H * 0.32;
    x.fillStyle = '#f4f1e6'; x.beginPath(); x.moveTo(a0, cy); x.lineTo(a0 + H * 0.5, cy - h2); x.lineTo(a0 + H * 0.5, cy - t * 0.5); x.lineTo(a1 - H * 0.5, cy - t * 0.5); x.lineTo(a1 - H * 0.5, cy - h2); x.lineTo(a1, cy); x.lineTo(a1 - H * 0.5, cy + h2); x.lineTo(a1 - H * 0.5, cy + t * 0.5); x.lineTo(a0 + H * 0.5, cy + t * 0.5); x.lineTo(a0 + H * 0.5, cy + h2); x.closePath(); x.fill();
    x.fillRect(cx - W * 0.1, Y + H * 0.14, W * 0.2, H * 0.72); x.strokeStyle = '#141414'; x.lineWidth = Math.max(1.5, H * 0.03); x.strokeRect(cx - W * 0.1, Y + H * 0.14, W * 0.2, H * 0.72);
    word('STEREO', '700 ' + Math.round(H * 0.5) + 'px Georgia, "Times New Roman", serif', '#141414', cx, H * 0.04);
  } else if (k === 2) {   /* 빨강 띠 + 겹친 고리 + 흰 STEREO */
    x.fillStyle = '#d8321f'; x.fillRect(X, Y, W, H); x.lineWidth = Math.max(2, H * 0.05); const r = H * 0.34;
    for (let i = 0; i < 9; i++) { x.strokeStyle = ['#f4b03a', '#f07f2a', '#ffd9a0'][i % 3]; x.beginPath(); x.ellipse(X + W * 0.10 + i * r * 1.05, cy, r, r, 0, 0, 7); x.stroke(); }
    word('STEREO', '700 ' + Math.round(H * 0.58) + 'px Georgia, "Times New Roman", serif', '#fff8ec', X + W * 0.78, H * 0.08);
  } else if (k === 3) {   /* 무지개 띠 + 흰 STEREOPHONIC */
    const g = x.createLinearGradient(X, 0, X + W, 0); ['#c8263a', '#ee6a24', '#f4c21e', '#55b04a', '#2f8fd2', '#6a3f9e'].forEach((c, i) => g.addColorStop(i / 5, c)); x.fillStyle = g; x.fillRect(X, Y, W, H);
    x.lineWidth = Math.max(2, H * 0.06); x.strokeStyle = 'rgba(0,0,0,.55)'; x.font = '700 ' + Math.round(H * 0.56) + 'px Georgia, "Times New Roman", serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.strokeText('STEREOPHONIC', cx, cy + H * 0.04); word('STEREOPHONIC', '700 ' + Math.round(H * 0.56) + 'px Georgia, "Times New Roman", serif', '#fffaf0');
  } else if (k === 4) {   /* 크림 띠 + 비스듬한 노랑·주황 칸 + 보라 판 */
    x.fillStyle = '#f2ead6'; x.fillRect(X, Y, W, H); const bw = H * 0.42;
    for (let i = 0; X + i * bw * 1.6 < X + W; i++) { const px = X + i * bw * 1.6; if (Math.abs(px + bw / 2 - cx) < W * 0.16) continue; x.fillStyle = i % 2 ? '#f08a24' : '#f2c81e'; x.beginPath(); x.moveTo(px + H * 0.2, Y + H * 0.2); x.lineTo(px + H * 0.2 + bw, Y + H * 0.2); x.lineTo(px + bw, Y + H * 0.8); x.lineTo(px, Y + H * 0.8); x.closePath(); x.fill(); }
    x.fillStyle = '#6b2d8a'; x.beginPath(); x.moveTo(cx - W * 0.15, Y + H * 0.2); x.lineTo(cx + W * 0.15 + H * 0.2, Y + H * 0.2); x.lineTo(cx + W * 0.15, Y + H * 0.8); x.lineTo(cx - W * 0.15 - H * 0.2, Y + H * 0.8); x.closePath(); x.fill();
    word('STEREO', 'italic 900 ' + Math.round(H * 0.42) + 'px "Arial Black", "Helvetica Neue", sans-serif', '#fff', cx, H * 0.08);
  } else {   /* 크림 띠 + 가는 물결 + 검은 알약 HIGH FIDELITY STEREO */
    x.fillStyle = '#f3eee2'; x.fillRect(X, Y, W, H); x.strokeStyle = '#1a1a1a'; x.lineWidth = Math.max(1.2, H * 0.025);
    for (const [a, b] of [[X + W * 0.03, cx - W * 0.2], [cx + W * 0.2, X + W * 0.97]]) { x.beginPath(); for (let px = a; px <= b; px += 2) { const amp = H * 0.28 * Math.sin((px - a) / (b - a) * Math.PI); x.lineTo(px, cy + Math.sin(px * 0.35) * amp); } x.stroke(); }
    const pw = W * 0.38, ph = H * 0.62; x.fillStyle = '#1a1a1a'; x.beginPath(); x.moveTo(cx - pw / 2 + ph / 2, cy - ph / 2); x.lineTo(cx + pw / 2 - ph / 2, cy - ph / 2); x.arc(cx + pw / 2 - ph / 2, cy, ph / 2, -Math.PI / 2, Math.PI / 2); x.lineTo(cx - pw / 2 + ph / 2, cy + ph / 2); x.arc(cx - pw / 2 + ph / 2, cy, ph / 2, Math.PI / 2, Math.PI * 1.5); x.fill();
    word('HIGH FIDELITY  STEREO', '700 ' + Math.round(H * 0.34) + 'px "Helvetica Neue", Helvetica, Arial, sans-serif', '#f3eee2', cx, H * 0.03);
  }
  x.restore();
}
export const TAPE_SHELL = { black: null, white: ['#dedbd3', '#f4f1ea'], ivory: ['#cdbf9f', '#f2e9d6'], red: ['#e2281d', '#ffcfc6'], orange: ['#f29a1c', '#ffe0b3'], green: ['#5fae35', '#d6eec6'], sky: ['#3fa6dc', '#cde8f6'], blue: ['#2d5fc4', '#c4d3f2'], clear: ['clear'] }; /* 형 참고 사진(2026-12-07): 쨍한 원색 */
export const TAPE_FIN = {                                                       // 나무 · 앞판 색 조합 · 윗면 버튼은 모두 검정 (형 2026-11-29: 튀어서) (형 2026-11-29 참고 사진 세 장)
  cream: { wood: null, col: [0.72, 0.66, 0.52], key: [0.030, 0.030, 0.032], knob: [0.05, 0.05, 0.055], cloth: [0.035, 0.032, 0.03], back: [0.03, 0.03, 0.03] }, // 전체 크림 (형 2026-11-29): 통·앞판 같은 크림 도장
  walnut: { wood: 'walnut', col: [0.72, 0.66, 0.52], key: [0.030, 0.030, 0.032], knob: [0.13, 0.11, 0.10], cloth: [0.035, 0.032, 0.03], back: [0.03, 0.03, 0.03] }, // 월넛 + 크림
  honey: { sat: 0.75, mul: [1.0, 0.86, 0.78], /* 형 2026-11-29: 너무 노래서 채도만 낮춤 → 참고 사진 같은 담백한 원목색 */ wood: 'honey', col: [0.76, 0.73, 0.63], key: [0.030, 0.030, 0.032], knob: [0.70, 0.68, 0.60], cloth: [0.04, 0.04, 0.038], back: [0.03, 0.03, 0.03] },   // 밝은 나무 + 아이보리
  clear: { wood: null, col: [0.030, 0.030, 0.032], key: [0.030, 0.030, 0.032], knob: [0.05, 0.05, 0.055], cloth: [0.008, 0.008, 0.009], back: [0.02, 0.02, 0.022] }, /* 투명 (형 12/11 'TAPE 1부터'): 통·앞판·뒤판이 투명 아크릴, 속 부품은 LP 투명처럼 크롬·은색 */
  grey: { wood: null, col: [0.030, 0.030, 0.032], key: [0.030, 0.030, 0.032], knob: [0.05, 0.05, 0.055], cloth: [0.008, 0.008, 0.009], back: [0.02, 0.02, 0.022] }, // 검정 한 가지 (형 2026-11-29: 처음 디터 람스 검정 — 테두리 통도 나무 대신 같은 검정 도장)
};
// 원목 통: 바깥은 둥근 사각 관, 안쪽은 반듯한 사각 (앞뒤 끝면은 테두리) — 정점마다 법선 포함
function sleeve(x0, x1, z0, z1, y0, y1, r, t, ri, n = 10) {                    // ri = 안쪽 모서리 반지름 (형 2026-11-29: 안쪽 테두리도 둥글게)
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2, ix = hx - t, iz = hz - t, v = [];
  const ring = (ex, ez, rr) => { const o = []; for (const [ux, uz, a0] of [[ex, -ez, -0.5], [ex, ez, 0], [-ex, ez, 0.5], [-ex, -ez, 1]]) for (let i = 0; i <= n; i++) { const a = (a0 + 0.5 * i / n) * Math.PI, c = Math.cos(a), s = Math.sin(a); o.push([ux + rr * c, uz + rr * s, c, s]); } return o; };
  const P = ring(hx - r, hz - r, r), Q = ring(ix - ri, iz - ri, ri);           // 바깥 둘레 · 안쪽 둘레 (같은 각도끼리 짝)
  const V = (x, y, z, nx, ny, nz) => v.push(cx + x, y, cz + z, nx, ny, nz);
  const quad = (a, b, c, d) => { for (const q of [a, b, c, a, c, d]) V(...q); };
  for (let i = 0; i < P.length; i++) {
    const j = (i + 1) % P.length, p = P[i], q = P[j], ip = Q[i], iq = Q[j];
    quad([p[0], y0, p[1], p[2], 0, p[3]], [q[0], y0, q[1], q[2], 0, q[3]], [q[0], y1, q[1], q[2], 0, q[3]], [p[0], y1, p[1], p[2], 0, p[3]]);   // 바깥면
    quad([ip[0], y0, ip[1], -ip[2], 0, -ip[3]], [ip[0], y1, ip[1], -ip[2], 0, -ip[3]], [iq[0], y1, iq[1], -iq[2], 0, -iq[3]], [iq[0], y0, iq[1], -iq[2], 0, -iq[3]]); // 안쪽면
    quad([p[0], y0, p[1], 0, -1, 0], [q[0], y0, q[1], 0, -1, 0], [iq[0], y0, iq[1], 0, -1, 0], [ip[0], y0, ip[1], 0, -1, 0]);                  // 앞 테두리
    quad([p[0], y1, p[1], 0, 1, 0], [ip[0], y1, ip[1], 0, 1, 0], [iq[0], y1, iq[1], 0, 1, 0], [q[0], y1, q[1], 0, 1, 0]);                      // 뒤 테두리
  }
  return new Float32Array(v);
}
const Rx = (a) => { const m = G.ident(), c = Math.cos(a), s = Math.sin(a); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; };
const Ry = (a) => { const m = G.ident(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; };
const S3 = (x, y, z) => { const m = G.ident(); m[0] = x; m[5] = y; m[10] = z; return m; };
const FACE = Rx(Math.PI / 2);                                                  // lathe axis +z -> -y (faces the viewer)

export const TAPE_FS = PRE + `
in vec3 vP, vN, vO; out vec4 o;
uniform mat4 uM; uniform sampler2D uTex, uWood; uniform float uWoodOn, uWoodSat; uniform vec3 uWoodCol, uWoodMul; uniform int uKind; uniform vec4 uRect; uniform float uTrue, uGlow, uClr /* 투명 카세트: 뒤가 비침 */; uniform vec3 uBody, uCloth; uniform float uShOn; uniform vec4 uMonoA; uniform vec3 uMonoB; /* 한 색 모드: 카세트 앞면(껍데기·라벨) = 그 색의 명암만 */
float perim(vec2 q, vec2 h, float r) {                // 둥근 사각 둘레를 따라 잰 거리 (이음매는 바닥 한가운데)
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
  if (uKind == 3) {                                   // 원목 통: 한 장의 무늬목이 윗면→옆면→아랫면으로 빙 감김, 앞뒤 테두리는 그 결이 접혀 들어옴
    vec2 q = vec2(vP.x, vP.z - uRect.x), h = uRect.yz; float r = uRect.w;
    vec2 d = abs(q) - h + r; float sd = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
    vec2 wuv = vec2(perim(q, h, r), vP.y - N.y * sd);
    vec3 wt = (uToon > 0.5 ? textureLod(uWood, wuv / 0.62 + 0.5, 9.0).rgb : texture(uWood, wuv / 0.62 + 0.5).rgb) /* 일러스트: 나뭇결 없이 그 나무의 평균 색 한 면 */; wt = mix(vec3(dot(wt, vec3(0.299, 0.587, 0.114))), wt, uWoodSat) * uWoodMul; vec3 alb = uWoodOn > 0.5 ? pow(wt, vec3(2.2)) * 0.5 : uWoodCol; /* uWoodSat: 나무 채도 (밝은 나무가 너무 노래서 0.6) */
    gAmb = 0.9; gCoat = 0.15; c = shade(vP, N, alb, 0.5, 0.0, 1.0); o = vec4(tone(c), 1.0); return;
  }
  if (uKind == 8) {                                   // 뒤판 인쇄 (뒤에서 볼 때 왼쪽 = +x)
    vec2 uv = vec2((uRect.z - vO.x) / (uRect.z - uRect.x), (vO.z - uRect.y) / (uRect.w - uRect.y)); float a = texture(uTex, uv).a; if (a < 0.02) discard; o = vec4(uBody, a * uGlow); return;
  }
  if (uKind == 7) {                                   // 윗면 인쇄 (x, y)
    vec2 uv = vec2((vO.x - uRect.x) / (uRect.z - uRect.x), (vO.y - uRect.y) / (uRect.w - uRect.y)); float a = texture(uTex, uv).a; if (a < 0.02) discard; o = vec4(uBody, a * uGlow); return;
  }
  if (uKind == 6) {                                   // 인쇄한 눈금: 앞판이 밝으면 검정, 어두우면 흰색 (글자 원칙)
    vec2 uv = vec2((vO.x - uRect.x) / (uRect.z - uRect.x), (vO.z - uRect.y) / (uRect.w - uRect.y)); float a = texture(uTex, uv).a; if (a < 0.02) discard; o = vec4(uBody, a * uGlow); return;
  }
  if (uKind == 5) { o = vec4(uBody, 1.0); return; }   // 아크릴 투과색 (곱하기로 씀)
  if (uKind == 4) {                                   // 알루미늄 노브 (형 2026-11-29 참고 사진): 윗면은 동심원으로 깎은 결 → 빛 받는 쪽으로 밝은 띠, 옆면은 무광 결
    float r = length(vO.xy), px = fwidth(r); vec3 V = normalize(uEye - vP), alb = uBody;
    if (vO.z > uRect.x - 0.0001) {
      float fade = 1.0 - smoothstep(4e-5, 3e-4, px), b = (hash(vec2(floor(r * 6000.0), 3.0)) - 0.5) * fade;
      vec3 T = normalize(mat3(uM) * vec3(-vO.y, vO.x, 0.0) + 1e-5);
      float sh = gShMin + (1.0 - gShMin) * shadow(vP, N), a1 = dot(T, normalize(L1 + V)), a3 = dot(T, normalize(L3 + V));
      vec3 an = alb * (KEYC * sh * pow(max(1.0 - a1 * a1, 0.0), 40.0) * max(dot(N, L1), 0.0) + RIMC * pow(max(1.0 - a3 * a3, 0.0), 40.0) * max(dot(N, L3), 0.0)) * 1.6;
      gAmb = 0.9; c = shade(vP, N, alb * (1.0 + b * 0.10), 0.5, 0.4, 1.0) + an * (1.0 - uDark);
    } else {
      float b = hash(vec2(floor(atan(vO.y, vO.x) * 900.0), 7.0)) - 0.5;
      gAmb = 0.9; c = shade(vP, N, alb * (1.0 + b * 0.06), 0.38, 0.55, 1.0);
    }
    o = vec4(tone(c), 1.0); return;
  }
  if (uKind == 2) {                                   // 타공: 앞판과 같은 재질 위에 구멍만 (형 2026-11-29) — 가장자리에서 잘리는 구멍 없이 칸 수를 맞춤
    vec2 sz = uRect.zw - uRect.xy, lp = vec2(vO.x, vO.z) - uRect.xy; float sp = sz.x / floor(sz.x / 0.0065 + 0.5); /* 가로는 칸이 폭에 딱 맞게 */
    vec2 n = vec2(floor(sz.x / sp + 0.5), floor(sz.y / sp + 0.001)), o0 = vec2((sz.x - n.x * sp) * 0.5, sz.y - n.y * sp), /* 맨 윗줄을 위 끝에 붙임: 카세트 문 윗선과 줄 맞춤 (형 2026-11-29) */ g = (lp - o0) / sp, cell = floor(g), f = fract(g) - 0.5;
    if (any(lessThan(cell, vec2(0.0))) || any(greaterThanEqual(cell, n))) discard;
    float px = fwidth(g.x) * 0.9, hole = 1.0 - smoothstep(0.26 - px, 0.26 + px, length(f));
    if (uToon > 1.5) { if (hole < 0.02) discard; o = vec4(vec3(0.92), hole * 0.12); return; } /* 선만: 디지털 라디오처럼 면으로 12% (형 2026-12-01) */
    if (hole < 0.02) discard;
    gAmb = 0.3; c = shade(vP, N, uCloth, 0.9, 0.0, 0.55); o = vec4(tone(c), hole); return;
  } else {                                            // 카세트 라벨: 앨범 그림 원본 색 그대로, 그림자 자리만 어둡게
    vec2 uv = vec2((vO.x - uRect.x) / (uRect.z - uRect.x), (vO.z - uRect.y) / (uRect.w - uRect.y));
    vec4 e = texture(uTex, uv); if (e.a < (uClr > 0.5 ? 0.02 : 0.5)) discard;
    if (uToon > 1.5) { o = vec4(e.rgb, 1.0); return; } /* 선만: 선 그림으로 따로 그린 앞면 그대로 (형 2026-12-01: 앨범 빼고 글자 정보만) */
    if (uMonoA.a > 0.5) e.rgb = mix(uMonoA.rgb, uMonoB, dot(e.rgb, vec3(0.299, 0.587, 0.114)));
    float lip = smoothstep(uGlow - 0.0075, uGlow - 0.001, vO.z); gAmb = 0.9; gPic = 1.0; vec3 c1 = shade(vP, N, pow(e.rgb, vec3(2.2)), 0.6, 0.0, 1.0) * (1.0 - 0.32 * lip); o = vec4(tone(c1), uClr > 0.5 ? e.a : 1.0);
    if (uTrue > 0.5) { vec2 p = vec2(uv.x, 1.0 - uv.y) * vec2(1568.0, 1003.0), q = abs(p - vec2(784.0, 410.5)) - vec2(681.0, 293.5), w = vec2(max(abs(p.x - 777.5) - 313.0, 0.0), p.y - 475.5);   /* TAPE 3 (형 12/20): 위에서 받는 조명이 세서 라벨이 연하게 뜸 → 라벨만 원래 색 그대로, 그늘만 반영 */
      float m = (1.0 - smoothstep(-2.0, 0.0, max(max(q.x, q.y), (q.x + q.y + 46.0) * 0.7071))) * smoothstep(138.0, 142.0, length(w)); gSpec = 0.0;
      float L = dot(shade(vP, N, vec3(0.5), 0.6, 0.0, 1.0), vec3(0.6667)); o.rgb = mix(o.rgb, e.rgb * pow(clamp(L / 1.5, 0.0, 1.0), 0.4545), m); }
    return; /* 카세트도 앞판과 같은 빛 (형 2026-11-29: 그림자는 뒤에서 오는 빛) — 앞을 보는 면은 주 조명(뒤 왼쪽 위)을 못 받고 앞쪽 보조광·방 빛만, 창 윗턱 그늘 위쪽 약 6mm */   /* 카세트 앞면 = 상세창과 같은 아리 실사 그림 */
  }
  o = vec4(tone(c), 1.0);
}
void main() { preL(vP, normalize(vN)); mainK(); /* 선만 (형 2026-12-01): 인쇄 글자는 흰색, 화면·그림·불빛은 바탕색 — 글자는 보이게 */
  if (uToon > 1.5) {
    if (uKind == 6 || uKind == 7 || uKind == 8) o.rgb = vec3(0.92);
    else if (false) o.rgb = vec3(0.168) + (1.0 - dot(o.rgb, vec3(0.299, 0.587, 0.114))) * vec3(0.9);
    else if (false) o = vec4(0.0);
    else if (!(uKind == 2 || uKind == 1)) o.rgb = vec3(0.168);
  }
}`;

// 뒤판 부품: 축(+z)으로 만든 모양을 뒤쪽(+y)을 보게 돌려 (x, y, z) 자리에 놓음
function toBack(d, x, y, z) { const o = new Float32Array(d.length); for (let i = 0; i < d.length; i += 6) { o[i] = d[i] + x; o[i + 1] = d[i + 2] + y; o[i + 2] = -d[i + 1] + z; o[i + 3] = d[i + 3]; o[i + 4] = d[i + 5]; o[i + 5] = -d[i + 4]; } return o; }
function backQuad(x0, z0, x1, z1, y) {                                           // vertical quad facing +y (뒤판 인쇄)
  const n = [0, 1, 0], A = [x1, y, z0], B = [x0, y, z0], C = [x0, y, z1], D = [x1, y, z1];
  return new Float32Array([...A, ...n, ...B, ...n, ...C, ...n, ...A, ...n, ...C, ...n, ...D, ...n]);
}
function frontQuad(x0, z0, x1, z1, y) {                                          // vertical quad facing -y
  const n = [0, -1, 0], A = [x0, y, z0], B = [x1, y, z0], C = [x1, y, z1], D = [x0, y, z1];
  return new Float32Array([...A, ...n, ...B, ...n, ...C, ...n, ...A, ...n, ...C, ...n, ...D, ...n]);
}
const flat = (z, ...pts) => new Float32Array(pts.flatMap(([x, y]) => [x, y, z, 0, 0, 1]));

const CPX = (px) => TAPE.CAS[0] + px / 1568 * (TAPE.CAS[2] - TAPE.CAS[0]), CPZ = (py) => TAPE.CAS[3] - py / 1003 * (TAPE.CAS[3] - TAPE.CAS[1]);   /* 카세트 그림(1568×1003) 자리 → 실제 좌표 */
const RL = [CPX(455), CPZ(476)], RR = [CPX(1103.5), CPZ(476)], CR0 = 110 / 1568 * (TAPE.CAS[2] - TAPE.CAS[0]), CR1 = 330 / 1568 * (TAPE.CAS[2] - TAPE.CAS[0]);   /* 릴 두 개 자리 · 감긴 테이프 최소·최대 반지름 */
const GRL = [CPX(300), CPZ(905)], GRR = [CPX(1268), CPZ(905)], GR = 0.00225, TZ = GRL[1] - GR;   /* 아래 안내 롤러 둘 · 테이프가 지나는 높이 */
const HX = CPX(784), FWX = CPX(1010), FWZ = TZ + 0.0013, MX = CPX(784), MZ = 0.079;   /* TAPE 1 투명 속: 헤드 · 캡스턴(=플라이휠 축, 테이프 바로 위) · 모터(위 가운데) */
const TY0 = -0.0590, TY1 = -0.0533;   /* 테이프 폭 (앞뒤) */
export class TapeRenderer {
  constructor(base) { this.dayR = new DayRoom(base.gl, TAPE.FLOOR, { phSee: true, lampB: 1.2, phLit: [-0.35, -0.02, 0.75, -0.2, 0.6], box: [TAPE.X0, TAPE.Y0, TAPE.BOTTOM, TAPE.X1, TAPE.Y1, TAPE.TOP], stone: [0.60, 0.595, 0.58] /* 형 12/19 '돌은 테이프의 책상 전체를 까는 걸로' */, ps: 41 / 35, dx: 0, fx: TAPE.X1, fy: TAPE.Y1, ph: { k: 'flip', x: 0.265, y: 0.10, r: 0.35 } }); /* 형 12/16 'TAPE 무드 = 라디오처럼 햇살 거실': 램프·스피커·선은 그 자리 그대로 */
    this.base = base; const gl = this.gl = base.gl;
    this.prog = G.program(gl, STD_VS, TAPE_FS);
    const m = (d) => G.mesh(gl, d), L = G.lathe, at = (d, x, y, z = 0) => [d, [x, y, z]], T = TAPE, Y0 = T.Y0;
    const [d0, dz0, d1, dz1] = T.DOOR, [w0, wz0, w1, wz1] = T.WIN, FY = Y0 + T.INSET, GAP = 0.0009, DT = 0.003; // FY = 앞판 겉면 (원목 테두리보다 4mm 들어감) · 문은 앞판과 같은 면, 둘레에 1mm 안 되는 틈
    const IX0 = T.X0 + T.WALL, IX1 = T.X1 - T.WALL, IZ0 = T.BOTTOM + T.WALL, IZ1 = T.TOP - T.WALL, DX0 = d0 - GAP, DX1 = d1 + GAP, DZ0 = dz0 - GAP, DZ1 = dz1 + GAP, PT = 0.004, CB = FY + 0.016;
    const foot = L([[0, T.FLOOR], [0.010, T.FLOOR], [0.011, T.FLOOR + 0.001], [0.011, T.BOTTOM + 0.001], [0, T.BOTTOM + 0.001]], 24);
    const key = (x) => G.rbox(x - T.BTN_W / 2, T.BTN_Y - T.BTN_HD, x + T.BTN_W / 2, T.BTN_Y + T.BTN_HD, T.TOP - 0.003, T.BTN_Z, 0.002, 0.0008);
    const kz = T.BTN_Z + 0.00005, s = 0.0030, ky = T.BTN_Y;
    const icon = [
      (k) => flat(kz, [k + 0.0002, ky], [k + s, ky - s * 0.8], [k + s, ky + s * 0.8], [k - s + 0.0002, ky], [k + 0.0001, ky - s * 0.8], [k + 0.0001, ky + s * 0.8]),
      (k) => flat(kz, [k - s * 0.75, ky - s * 0.9], [k + s * 0.95, ky], [k - s * 0.75, ky + s * 0.9]),   /* 형 12/18 '테이프는 포즈나 멈춤이나 같음': 재생 단추는 ▶ 하나만 */
      (k) => flat(kz, [k - s * 0.7, ky - s * 0.7], [k + s * 0.7, ky - s * 0.7], [k + s * 0.7, ky + s * 0.7], [k - s * 0.7, ky - s * 0.7], [k + s * 0.7, ky + s * 0.7], [k - s * 0.7, ky + s * 0.7]),
      (k) => flat(kz, [k - s, ky - s * 0.8], [k - 0.0002, ky], [k - s, ky + s * 0.8], [k - 0.0001, ky - s * 0.8], [k + s - 0.0002, ky], [k - 0.0001, ky + s * 0.8]),
    ];
    this.m = {
      floor: m(G.box(-60, -60, T.FLOOR - 0.02, 60, 60, T.FLOOR)),
      feet: m(G.rbox(T.X0 + 0.016, T.Y0 + 0.014, T.X1 - 0.016, T.Y1 - 0.014, T.FLOOR, T.BOTTOM + 0.001, 0.004, 0.0005)), // 안쪽으로 들어간 받침
      sleeve: m(sleeve(T.X0, T.X1, T.BOTTOM, T.TOP, T.Y0, T.Y1, T.RAD, T.WALL, T.RADI)),   // 원목 통
      slab: m(G.merge(G.box(IX0, FY, IZ0, DX0, FY + PT, IZ1), G.box(DX1, FY, IZ0, IX1, FY + PT, IZ1), G.box(DX0, FY, IZ0, DX1, FY + PT, DZ0), G.box(DX0, FY, DZ1, DX1, FY + PT, IZ1))), // 앞판: 문 자리만 뚫린 한 장
      backP: m(G.box(IX0, T.Y1 - T.INSET - PT, IZ0, IX1, T.Y1 - T.INSET, IZ1)),     // 뒤판 (안쪽에 끼움)
      ...(() => { // 뒤판 꾸밈 (형 2026-11-29: FREE로 돌려 보면 뒤가 맨판 — 실제 라디오 뒷면처럼) — 뒤에서 볼 때 왼쪽 = +x
        const BY = T.Y1 - T.INSET, ux = (u) => IX1 - u * (IX1 - IX0), JZ = -0.031; this._rca = [[ux(0.36), JZ], [ux(0.43), JZ]];   /* 무드 방: 스피커 선 꽂는 자리 (L, R) */
        const ring = (r0, r1, h) => L([[r0, h], [r1, h], [r1, 0], [r0, 0]], 40), disc = (r, h) => L([[0, h], [r, h], [r, 0], [0, 0]], 32);
        const screw = (u, z) => toBack(L([[0, 0.0011], [0.0022, 0.0010], [0.0033, 0.0005], [0.0035, 0], [0, 0]], 24), ux(u), BY, z);
        const S = [[0.035, 0.098], [0.5, 0.098], [0.965, 0.098], [0.035, -0.052], [0.5, -0.052], [0.965, -0.052]];
        return {
          bScrews: m(G.merge(...S.map(([u, z]) => screw(u, z)))),
          bBay: m(G.rbox(ux(0.56), BY - 0.0001, ux(0.07), BY + 0.0002, -0.050, -0.010, 0.004, 0.0005)),                 // 오목한 단자판 (조금 어둡게)
          bJackMetal: m(G.merge(toBack(ring(0.0022, 0.0042, 0.0016), ux(0.27), BY, JZ), toBack(ring(0.0030, 0.0046, 0.0075), ux(0.14), BY, JZ),
            toBack(ring(0.0016, 0.0040, 0.0065), ux(0.36), BY, JZ), toBack(ring(0.0016, 0.0040, 0.0065), ux(0.43), BY, JZ))),           // AUX 링 · FM 동축 · RCA 두 개
          bRcaRed: m(toBack(ring(0.0040, 0.0056, 0.0018), ux(0.43), BY, JZ)), bRcaWhite: m(toBack(ring(0.0040, 0.0056, 0.0018), ux(0.36), BY, JZ)),
          bJackDark: m(G.merge(toBack(disc(0.0022, 0.0004), ux(0.27), BY, JZ), toBack(disc(0.0016, 0.0062), ux(0.36), BY, JZ), toBack(disc(0.0016, 0.0062), ux(0.43), BY, JZ),
            toBack(disc(0.0030, 0.0070), ux(0.14), BY, JZ), toBack(ring(0.0026, 0.0052, 0.0020), ux(0.51), BY, JZ), toBack(disc(0.0026, 0.0003), ux(0.51), BY, JZ))), // 구멍들 · DC 잭(검정)
          bDcPin: m(toBack(disc(0.0009, 0.0016), ux(0.51), BY, JZ)),
          bPortRim: m(toBack(L([[0.0150, 0.0012], [0.0185, 0.0006], [0.0190, 0], [0.0150, 0]], 64), ux(0.80), BY, 0.050)),                   // 저음 구멍 테
          bPortHole: m(toBack(disc(0.0150, 0.0001), ux(0.80), BY - 0.012, 0.050)),                                                          // 구멍 속 (깊이 1.2cm)
          bPortTube: m(toBack(L([[0.0150, 0], [0.0150, -0.012]], 64), ux(0.80), BY, 0.050)),
          bPrint: m(backQuad(IX0, IZ0, IX1, IZ1, BY + 0.00025)),                                                                            // 인쇄 (글자·단자 이름·주의 문구)
        };
      })(),
      cavity: m(G.merge(G.box(DX0, CB, DZ0, DX1, CB + 0.001, DZ1), G.box(DX0 - 0.001, FY + PT, DZ0, DX0, CB, DZ1), G.box(DX1, FY + PT, DZ0, DX1 + 0.001, CB, DZ1),
        G.box(DX0, FY + PT, DZ0 - 0.001, DX1, CB, DZ0), G.box(DX0, FY + PT, DZ1, DX1, CB, DZ1 + 0.001))),  // 문 뒤 카세트 칸 (실제로 뚫린 공간)
      grille: m(frontQuad(T.GRILLE[0], T.GRILLE[1], T.GRILLE[2], T.GRILLE[3], FY - 0.0003)),
      door: m(G.merge(G.box(d0, FY, wz1, d1, FY + DT, dz1), G.box(d0, FY, dz0, d1, FY + DT, wz0),
        G.box(d0, FY, wz0, w0, FY + DT, wz1), G.box(w1, FY, wz0, d1, FY + DT, wz1))),         // 앞판과 같은 면의 문 (창 자리만 뚫림)
      shell: m((() => { const sx0 = d0 + 0.0012, sx1 = d1 - 0.0012, sz0 = T.CAS[1] + 0.0015, sz1 = T.CAS[3] - 0.0015, y0 = FY + DT + 0.0012, [hx0, hz0, hx1, hz1] = T.CAS_WIN;
        return G.merge(G.box(sx0, y0, sz0, sx1, CB, hz0), G.box(sx0, y0, hz1, sx1, CB, sz1), G.box(sx0, y0, hz0, hx0, CB, hz1), G.box(hx1, y0, hz0, sx1, CB, hz1)); })()), /* 카세트 가운데 투명 창 자리는 뚫림 → 뒤로 기계 안쪽이 보임 */
      deckLamp: m(frontQuad(T.CAS_WIN[0] - 0.003, T.CAS_WIN[1] - 0.003, T.CAS_WIN[2] + 0.003, T.CAS_WIN[3] + 0.003, CB - 0.0002)), // 기계 안쪽 주황 표시판 (형 2026-12-01: 테이프가 아니라 기계에 붙은 것 — 테이프를 빼도 남음) // 카세트 몸체 — 폭은 문 안쪽에 딱 (형 2026-12-01: 문 열면 양옆이 튀어나옴)
      face: m(frontQuad(d0 + 0.0012, T.CAS[1], d1 - 0.0012, T.CAS[3], FY + DT + 0.0010)), /* 그림 자리(CAS)는 그대로, 문 밖으로 나간 양끝만 자름 */ // 카세트 앞면 그림 (문 바로 뒤)
      winGlass: m((() => {                                                          // 투명 아크릴 창 (형 2026-11-29): 문 앞에 붙인 1.5mm 두께 판, 네 모서리를 45°쯤 깎음 → 깎인 면이 빛을 받아 판이 있는 게 보임
        const o = 0.0015, c = 0.0012, h = 0.0015, b = [w0 - o, wz0 - o, w1 + o, wz1 + o], t = [b[0] + c, b[1] + c, b[2] - c, b[3] - c], yb = FY - 0.00005, yt = FY - h, v = [];
        const q = (A, B, C, D, n) => { for (const P of [A, B, C, A, C, D]) v.push(...P, ...n); }, nz = Math.hypot(c, h), k1 = c / nz, k2 = h / nz;
        q([t[0], yt, t[1]], [t[2], yt, t[1]], [t[2], yt, t[3]], [t[0], yt, t[3]], [0, -1, 0]);                               // 앞면
        q([t[0], yt, t[3]], [t[2], yt, t[3]], [b[2], yb, b[3]], [b[0], yb, b[3]], [0, -k1, k2]);                               // 위 깎은 면
        q([b[0], yb, b[1]], [b[2], yb, b[1]], [t[2], yt, t[1]], [t[0], yt, t[1]], [0, -k1, -k2]);                              // 아래
        q([b[0], yb, b[1]], [t[0], yt, t[1]], [t[0], yt, t[3]], [b[0], yb, b[3]], [-k2, -k1, 0]);                              // 왼쪽
        q([t[2], yt, t[1]], [b[2], yb, b[1]], [b[2], yb, b[3]], [t[2], yt, t[3]], [k2, -k1, 0]);                               // 오른쪽
        return new Float32Array(v); })()),
      led: m(G.box(-0.0057, FY - 0.0006, -0.024, -0.0017, FY, -0.020)),             // 재생 표시등 (문 아래 왼쪽)
      fknob: m(L([[0, 0], [0.0166, 0], [0.0159, T.FKNOB_D - 0.0013], [0.0146, T.FKNOB_D], [0, T.FKNOB_D]], 96)), // 깎은 알루미늄 원통 노브: 살짝 좁아지는 몸통 + 윗모서리 모따기 (형 2026-11-29 참고 사진)
      lblVol: m(frontQuad(T.LBL_VOL[0], T.LBL_VOL[1], T.LBL_VOL[2], T.LBL_VOL[3], FY - 0.00005)),
      lblDoor: m(frontQuad(T.LBL_DOOR[0], T.LBL_DOOR[1], T.LBL_DOOR[2], T.LBL_DOOR[3], FY - 0.00005)), lblPush: m(frontQuad(T.LBL_PUSH[0], T.LBL_PUSH[1], T.LBL_PUSH[2], T.LBL_PUSH[3], FY - 0.00005)),
      lblPlay: m(frontQuad(T.LBL_PLAY[0], T.LBL_PLAY[1], T.LBL_PLAY[2], T.LBL_PLAY[3], FY - 0.00005)),
      lblTop: m(flat(T.TOP + 0.0003, [T.LBL_TOP[0], T.LBL_TOP[1]], [T.LBL_TOP[2], T.LBL_TOP[1]], [T.LBL_TOP[2], T.LBL_TOP[3]], [T.LBL_TOP[0], T.LBL_TOP[1]], [T.LBL_TOP[2], T.LBL_TOP[3]], [T.LBL_TOP[0], T.LBL_TOP[3]])),
      scale: m(frontQuad(T.SLD[0], T.SCALE[0], T.SLD[1], T.SCALE[1], FY - 0.00005)),   // 앞판에 인쇄한 눈금
      slot: m(G.box(T.SLD[0], FY - 0.0001, T.SLD[2] - T.SLD_H / 2, T.SLD[1], FY + 0.003, T.SLD[2] + T.SLD_H / 2)),   // 앞판에 뚫린 가는 홈 (안쪽 어둡게)
      cap: m(G.rbox(-T.CAP_W / 2, FY - T.CAP_D, T.CAP_W / 2, FY + 0.001, T.SLD[2] - T.CAP_H / 2, T.SLD[2] + T.CAP_H / 2, 0.0015, 0.0012)), // 밀대 손잡이
      fknobDot: m(G.box(0.0078, -0.0004, T.FKNOB_D, 0.0130, 0.0004, T.FKNOB_D + 0.0001)),   // 윗면 눈금 홈
      antRing: m(L([[0.0062, 0.0010], [0.0094, 0.0007], [0.0100, 0], [0.0062, 0]], 48)),
      antBase: m(L([[0, 0], [0.0062, 0], [0.0062, 0.0035], [0.0050, 0.0050], [0, 0.0050]], 40)),       // 윗면에 박힌 둥근 받침 (검정)
      antKnuckle: m(L([[0, 0], [0.0030, 0.0002], [0.0042, 0.0020], [0.0042, 0.0060], [0.0030, 0.0080], [0, 0.0082]], 32)),   // 각도 조절 마디 (크롬)
      antRod: m(L((() => { const o = [[0, 0]]; let z = 0.007; T.ANT_SEG.forEach((r, i) => { o.push([r + 0.0004, z], [r + 0.0004, z + 0.0025], [r, z + 0.0030], [r, z + T.ANT_L]); z += T.ANT_L - 0.004; }); const r = T.ANT_SEG[T.ANT_SEG.length - 1]; z += 0.004;
        for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + Math.PI * i / 8 + Math.PI / 2; o.push([0.0030 * Math.sin(Math.max(a, 0.001)), z + 0.003 - 0.003 * Math.cos(a)]); } return o; })(), 28)), // 겹겹 빼는 크롬 막대 + 끝 구슬
      /* 안테나는 라디오로 옮김 (형 2026-11-30) — 모양은 render-radio.js */
      keyN: T.BTN_X.map((x) => m(key(x))),
      iconN: T.BTN_X.map((x, i) => m(icon[i](x))),
    };
    { /* 형 12/11 'TAPE 1 투명': 투명 통일 때만 그리는 속 부품 — 실제 라디오 카세트 구조대로: 왼쪽 막힌 스피커 칸(풀레인지 유닛), 오른쪽 문 뒤 카세트 기계(철판·릴 받침·플라이휠·모터·고무 벨트), 바닥 기판, 뒤 단자 기판, 위 AM 페라이트 안테나, 앞 볼륨 밀대 저항 */
      const ax = (d, x, y, z) => toBack(d, x, y, z);   /* 축 = +y (앞 → 뒤) */
      const ring = (r0, r1, h) => L([[r0, 0], [r1, 0], [r1, h], [r0, h], [r0, 0]], 48), disc = (r, h, n = 48) => L([[0, 0], [r, 0], [r, h], [0, h]], n);
      const toX = (d, x, y, z) => { const o = new Float32Array(d.length); for (let i = 0; i < d.length; i += 6) { o[i] = d[i + 2] + x; o[i + 1] = d[i + 1] + y; o[i + 2] = -d[i] + z; o[i + 3] = d[i + 5]; o[i + 4] = d[i + 4]; o[i + 5] = -d[i + 3]; } return o; };   /* 축 = +x */
      const pipe = (P, r, seg = 8, closed = false) => { const v = [], n = P.length, R = [];   /* 선·벨트: 꺾이는 데서도 안 찌그러지게 이웃 방향으로 고리 */
        for (let i = 0; i < n; i++) { const a = P[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], b = P[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], tl = Math.hypot(...t) || 1; t[0] /= tl; t[1] /= tl; t[2] /= tl;
          const ref = Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], u0 = [ref[1] * t[2] - ref[2] * t[1], ref[2] * t[0] - ref[0] * t[2], ref[0] * t[1] - ref[1] * t[0]], ul = Math.hypot(...u0) || 1, uu = u0.map((q) => q / ul), w = [t[1] * uu[2] - t[2] * uu[1], t[2] * uu[0] - t[0] * uu[2], t[0] * uu[1] - t[1] * uu[0]];
          R.push(Array.from({ length: seg + 1 }, (_, j) => { const an = j / seg * 2 * Math.PI, c = Math.cos(an), s = Math.sin(an), d = [uu[0] * c + w[0] * s, uu[1] * c + w[1] * s, uu[2] * c + w[2] * s]; return [P[i][0] + d[0] * r, P[i][1] + d[1] * r, P[i][2] + d[2] * r, ...d]; })); }
        const K = closed ? n : n - 1; for (let i = 0; i < K; i++) { const A = R[i], B = R[(i + 1) % n]; for (let j = 0; j < seg; j++) for (const q of [A[j], B[j], B[j + 1], A[j], B[j + 1], A[j + 1]]) v.push(...q); } return new Float32Array(v); };
      const IY0 = FY + PT + 0.0005, IY1 = T.Y1 - T.INSET - PT - 0.0005, IZ0i = T.BOTTOM + T.WALL + 0.0005, IZ1i = T.TOP - T.WALL - 0.0005;
      /* 스피커 (왼쪽 타공 뒤): 철판 테·고무 테두리·종이 콘·먼지 덮개·다리 넷·자석 */
      const SX = (T.GRILLE[0] + T.GRILLE[2]) / 2, SZ = (T.GRILLE[1] + T.GRILLE[3]) / 2, SY = IY0 + 0.0030;
      const surround = L(Array.from({ length: 13 }, (_, i) => { const a = Math.PI * i / 12; return [0.0505 - 0.0045 * Math.cos(a), 0.0012 - 0.0035 * Math.sin(a)]; }), 64);
      const arms = G.merge(...[0.25, 0.75, 1.25, 1.75].map((k) => { const a = k * Math.PI, c = Math.cos(a), s = Math.sin(a); return pipe([[SX + 0.055 * c, SY + 0.004, SZ + 0.055 * s], [SX + 0.040 * c, SY + 0.016, SZ + 0.040 * s], [SX + 0.024 * c, SY + 0.031, SZ + 0.024 * s]], 0.0016, 6); }));
      const wire = (P) => pipe(P, 0.0007, 6);
      const hub = (r, h, nSp) => G.merge(disc(r * 0.35, h), ring(r * 0.82, r, h), ...Array.from({ length: nSp }, (_, k) => { const a = k / nSp * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); return pipe([[r * 0.30 * c, r * 0.30 * s, h / 2], [r * 0.86 * c, r * 0.86 * s, h / 2]], h * 0.32, 6); }));   /* 바퀴: 가운데 통 + 테 + 살 (돌아가는 게 보이게) */
      const gear = (r, n, h, hole = 0) => { const v = [], P = [];   /* 톱니바퀴: 톱니 모양 판을 두께만큼 (축 = z) */
        for (let k = 0; k < n * 4; k++) { const a = k / (n * 4) * 2 * Math.PI, rr = (k % 4 === 1 || k % 4 === 2) ? r : r - 0.0011; P.push([rr * Math.cos(a), rr * Math.sin(a)]); }
        const V = (x, y, z, nx, ny, nz) => v.push(x, y, z, nx, ny, nz), N = P.length;
        for (let k = 0; k < N; k++) { const [x0, y0] = P[k], [x1, y1] = P[(k + 1) % N], ex = x1 - x0, ey = y1 - y0, el = Math.hypot(ex, ey) || 1, nx = ey / el, ny = -ex / el;
          V(0, 0, h, 0, 0, 1); V(x0, y0, h, 0, 0, 1); V(x1, y1, h, 0, 0, 1); V(0, 0, 0, 0, 0, -1); V(x1, y1, 0, 0, 0, -1); V(x0, y0, 0, 0, 0, -1);
          V(x0, y0, 0, nx, ny, 0); V(x1, y1, 0, nx, ny, 0); V(x1, y1, h, nx, ny, 0); V(x0, y0, 0, nx, ny, 0); V(x1, y1, h, nx, ny, 0); V(x0, y0, h, nx, ny, 0); }
        return new Float32Array(v); };
      const PZ = IZ0i + 0.0030, PZ1 = PZ + 0.0016;   /* 바닥 기판 높이 */
      const BY = -0.0420;   /* 벨트가 도는 면 (철판 뒤) */
      const belt = (() => { const S = []; for (const [cx, cz, r] of [[MX, MZ, 0.0041], [FWX, FWZ, 0.0213]]) for (let i = 0; i < 72; i++) { const a = i / 72 * 2 * Math.PI; S.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]); }
        S.sort((p, q) => p[0] - q[0] || p[1] - q[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
        for (const p of S) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
        for (const p of [...S].reverse()) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
        return pipe([...lo.slice(0, -1), ...up.slice(0, -1)].map(([x, z]) => [x, BY, z]), 0.0007, 6, true); })();   /* 두 바퀴를 감싸는 고무 벨트 */
      const capY = [[0.020, 0.030, 0.0050, 0.016], [0.034, 0.030, 0.0050, 0.016], [0.060, 0.045, 0.0040, 0.011], [0.135, 0.040, 0.0060, 0.018], [0.140, 0.020, 0.0040, 0.010], [0.010, 0.004, 0.0035, 0.009]];
      const JX = [0.14, 0.27, 0.36, 0.43, 0.51].map((uu) => IX1 - uu * (IX1 - IX0)), JZ = -0.031;
      Object.assign(this.m, {
        iPart: m(G.box(-0.0105, IY0, IZ0i, -0.0090, IY1, IZ1i)),   /* 스피커 칸 막는 칸막이 (투명) */
        iSpkFrame: m(G.merge(ax(ring(0.0500, 0.0560, 0.0030), SX, SY, SZ), arms, ax(disc(0.0245, 0.0030), SX, SY + 0.0300, SZ), ax(disc(0.0240, 0.0030), SX, SY + 0.0430, SZ))),   /* 철판 테·다리·자석 앞뒤 판 */
        iSpkMag: m(ax(ring(0.0060, 0.0285, 0.0100), SX, SY + 0.0330, SZ)),   /* 페라이트 자석 */
        iSpkEdge: m(ax(surround, SX, SY, SZ)),   /* 고무 테두리 */
        iSpkCone: m(G.merge(ax(L([[0.0150, 0.0240], [0.0470, 0.0020], [0.0464, 0.0026], [0.0144, 0.0244], [0.0150, 0.0240]], 64), SX, SY, SZ), ax(L([[0, 0.0190], [0.0080, 0.0200], [0.0130, 0.0225], [0.0150, 0.0240]], 48), SX, SY, SZ))),   /* 종이 콘 + 먼지 덮개 */
        iSpkW: m(G.merge(wire([[SX + 0.027, SY + 0.036, SZ - 0.010], [SX + 0.045, SY + 0.050, SZ - 0.030], [-0.0098, 0.010, -0.030], [0.004, 0.016, PZ1 + 0.010], [0.006, 0.016, PZ1]]), wire([[SX + 0.027, SY + 0.036, SZ - 0.014], [SX + 0.044, SY + 0.052, SZ - 0.034], [-0.0098, 0.013, -0.033], [0.008, 0.019, PZ1 + 0.010], [0.010, 0.019, PZ1]]))),   /* 스피커 선 */
        iPlate: m(G.merge(G.box(-0.0030, -0.0470, -0.0140, 0.1480, -0.0455, 0.1000), ...[RL, RR].map(([x, z]) => ax(disc(0.0016, 0.0130, 16), x, -0.0600, z)), ax(disc(0.0011, 0.0200, 16), FWX, -0.0610, FWZ))),   /* 기계 은색 철판 (카세트를 마주 봄, 형 12/12 사진) · 릴 축 둘 · 캡스턴 축 */
        iReel: m(ax(G.merge(gear(0.0186, 60, 0.0018), L([[0, -0.0100], [0.0024, -0.0100], [0.0042, -0.0058], [0.0060, -0.0050], [0.0060, 0], [0, 0]], 32), ...[0, 1, 2, 3, 4, 5].map((k) => { const a = k / 6 * 2 * Math.PI, c = Math.cos(a), sn = Math.sin(a); return pipe([[0.0075 * c, 0.0075 * sn, 0.0019], [0.0150 * c, 0.0150 * sn, 0.0019]], 0.0006, 4); })), 0, -0.0491, 0)),   /* 큰 검은 릴 톱니바퀴(60개) + 가운데 축 받침 + 살 (돌아감) — 형 12/12 사진 */
        iFly: m(ax(G.merge(hub(0.0210, 0.0060, 4), ring(0.0180, 0.0213, 0.0060)), 0, -0.0450, 0)),   /* 플라이휠 (캡스턴과 한 축) */
        iMotor: m(G.merge(ax(L([[0, 0], [0.0115, 0], [0.0120, 0.0010], [0.0120, 0.0230], [0.0110, 0.0240], [0, 0.0240]], 48), MX, -0.0400, MZ), ax(disc(0.0008, 0.0040, 12), MX, -0.0440, MZ))),   /* 모터 통 + 축 */
        iPulley: m(G.merge(ax(L([[0, 0], [0.0040, 0], [0.0034, 0.0015], [0.0040, 0.0030], [0, 0.0030]], 24), 0, BY - 0.0015, 0), G.box(-0.0004, BY - 0.0016, 0.0028, 0.0004, BY + 0.0016, 0.0042))),   /* 모터 도르래 (작은 돌기로 도는 게 보이게) */
        iIdler: m(ax(G.merge(gear(0.0075, 20, 0.0020), disc(0.0016, 0.0030, 16)), 0, -0.0490, 0)),   /* 가운데 흰 작은 톱니 (두 릴 사이, 돌아감) */
        iLever: m(ax(pipe([[-0.0030, -0.0120, 0.0010], [-0.0010, -0.0040, 0.0010], [0.0000, 0.0060, 0.0010]], 0.0022, 6), MX, -0.0492, RL[1])),   /* 흰 레버 */
        iCoil: m(G.merge(toX(G.cyl(0.0070, 0.0070, 0, 0.0140, 32), 0.1260, -0.0485, 0.0470), toX(G.cyl(0.0074, 0.0074, 0.0014, 0.0126, 32), 0.1260, -0.0485, 0.0470))),   /* 구리 코일 (솔레노이드, 오른쪽) */
        iBlk: m(G.merge(G.box(0.0040, -0.0490, 0.0800, 0.0280, -0.0470, 0.0960), G.box(0.0540, -0.0490, 0.0840, 0.0840, -0.0470, 0.0960), G.box(0.1120, -0.0490, 0.0800, 0.1400, -0.0470, 0.0960), G.box(0.1240, -0.0490, 0.0380, 0.1260, -0.0470, 0.0560), G.box(0.1400, -0.0490, 0.0380, 0.1420, -0.0470, 0.0560),
          ...T.REEL.map(() => null).filter(Boolean))),   /* 위쪽 검은 플라스틱 틀 셋 · 코일 받침 */
        iSpring: m(pipe(Array.from({ length: 120 }, (_, k) => { const a = k / 120 * 2 * Math.PI * 12; return [HX - 0.0080 + 0.0011 * Math.cos(a), -0.0482 + 0.0011 * Math.sin(a), 0.0120 + k / 120 * 0.0130]; }), 0.00028, 4)),   /* 헤드 판을 당기는 스프링 */
        iHead: m(G.merge(G.rbox(HX - 0.0060, -0.0597, HX + 0.0060, -0.0526, -0.0115, TZ - 0.0003, 0.0020, 0.0006), G.box(HX - 0.0090, -0.0590, -0.0128, HX + 0.0090, -0.0530, -0.0115))),   /* 재생 헤드 (테이프 아래에서 닿음) + 받침 */
        iPinch: m(ax(L([[0, 0], [0.0045, 0], [0.0045, 0.0070], [0, 0.0070]], 32), 0, -0.0597, 0)),   /* 핀치 롤러 (검은 고무, 캡스턴과 테이프를 물고 돎) */
        iPinchArm: m(G.merge(G.box(FWX - 0.0015, -0.0527, TZ - 0.0045 - 0.0012, FWX + 0.0120, -0.0522, TZ - 0.0045 + 0.0012), G.box(FWX + 0.0105, -0.0597, -0.0128, FWX + 0.0135, -0.0522, TZ - 0.0045 + 0.0012))),   /* 롤러 팔 */
        /* 투명 카세트 (카세트 문과 같이 움직임) */
        cShell: m(G.box(T.DOOR[0] + 0.0012, -0.0618, T.CAS[1] + 0.0015, T.DOOR[2] - 0.0012, -0.0502, T.CAS[3] - 0.0015)),   /* 투명 껍데기 */
        cPack: m(ax(disc(1, TY1 - TY0 - 0.0004, 64), 0, TY0 + 0.0002, 0)),   /* 감긴 테이프 뭉치 (반지름은 그릴 때 늘였다 줄임) */
        cHub: m(ax(G.merge(ring(0.0042, CR0, TY1 - TY0 + 0.0016), ...Array.from({ length: 6 }, (_, k) => { const a = k / 6 * 2 * Math.PI, cx = 0.0036 * Math.cos(a), cy = 0.0036 * Math.sin(a); return G.box(cx - 0.0007, cy - 0.0007, 0, cx + 0.0007, cy + 0.0007, TY1 - TY0 + 0.0016); })), 0, TY0 - 0.0008, 0)),   /* 흰 허브 + 안쪽 톱니 여섯 (돌아감) */
        cRoll: m(G.merge(ax(disc(GR, 0.0080, 24), GRL[0], -0.0602, GRL[1]), ax(disc(GR, 0.0080, 24), GRR[0], -0.0602, GRR[1]), ...[[100, 78], [1468, 78], [100, 925], [1468, 925], [783, 805]].map(([px, py]) => ax(L([[0, 0], [0.0026, 0], [0.0026, 0.0006], [0.0018, 0.0010], [0, 0.0010]], 20), CPX(px), -0.0628, CPZ(py))))),   /* 안내 롤러 둘 · 앞 나사 다섯 */
        cTape: m(G.box(0, TY0, -0.00008, 1, TY1, 0.00008)),   /* 테이프 한 토막 (길이·각도는 그릴 때) */
        faceTop: m(frontQuad(CPX(103), CPZ(330), CPX(1465), CPZ(117), FY + DT + 0.0010)),   /* 라벨은 윗부분 띠만 (제목·연주자) */
        iBelt: m(belt),
        iPcb: m(G.merge(G.box(-0.0060, -0.0450, PZ, 0.1520, 0.0560, PZ1), ...[[-0.002, -0.041], [0.148, -0.041], [-0.002, 0.052], [0.148, 0.052]].map(([x, y]) => G.cyl(0.0018, 0.0018, IZ0i, PZ, 12)).map((d, i) => { const [x, y] = [[-0.002, -0.041], [0.148, -0.041], [-0.002, 0.052], [0.148, 0.052]][i]; const o = new Float32Array(d); for (let k = 0; k < o.length; k += 6) { o[k] += x; o[k + 1] += y; } return o; }))),   /* 바닥 기판 + 기둥 넷 */
        iCaps: m(G.merge(...capY.map(([x, y, r, h]) => { const d = G.merge(G.cyl(r, r, PZ1, PZ1 + h, 32), G.cyl(r * 0.85, r * 0.85, PZ1 + h, PZ1 + h + 0.0004, 32)); const o = new Float32Array(d); for (let k = 0; k < o.length; k += 6) { o[k] += x; o[k + 1] += y; } return o; }))),   /* 전해 콘덴서 */
        iSink: m(G.merge(G.box(0.080, 0.0200, PZ1, 0.110, 0.0225, PZ1 + 0.022), ...[0, 1, 2, 3, 4, 5].map((k) => G.box(0.0805 + k * 0.0057, 0.0225, PZ1 + 0.002, 0.0815 + k * 0.0057, 0.0300, PZ1 + 0.022)))),   /* 앰프 방열판 */
        iChips: m(G.merge(G.box(0.088, 0.0172, PZ1 + 0.003, 0.102, 0.0200, PZ1 + 0.013), G.box(0.030, -0.025, PZ1, 0.045, -0.015, PZ1 + 0.0030), G.box(0.055, 0.000, PZ1, 0.066, 0.008, PZ1 + 0.0025))),   /* 검은 칩 (앰프·라디오) */
        iCans: m(G.merge(G.box(0.100, -0.030, PZ1, 0.135, -0.008, PZ1 + 0.010), ...[0.050, 0.062, 0.074].map((x) => G.box(x, -0.0235, PZ1, x + 0.007, -0.0165, PZ1 + 0.008)), G.box(0.017, -0.0615, -0.0425, 0.148, -0.0545, -0.0315))),   /* FM 튜너 통·중간주파 코일 통 셋 · 볼륨 밀대 저항 */
        iJack: m(G.merge(G.box(-0.0060, 0.0500, -0.0520, 0.1340, 0.0516, -0.0080), ...JX.map((x) => G.box(x - 0.0045, 0.0516, JZ - 0.0045, x + 0.0045, IY1, JZ + 0.0045)))),   /* 뒤 단자 기판 + 단자 몸통 */
        iAnt: m(G.merge(toX(G.cyl(0.0045, 0.0045, 0, 0.115, 24), 0.005, 0.050, 0.090), toX(G.cyl(0.0058, 0.0058, 0, 0.030, 24), 0.045, 0.050, 0.090), G.box(0.012, 0.046, 0.0835, 0.016, 0.054, IZ1i), G.box(0.104, 0.046, 0.0835, 0.108, 0.054, IZ1i))),   /* AM 페라이트 막대 + 코일 + 걸쇠 둘 */
        iKeys: m(G.merge(G.box(-0.0040, -0.0500, 0.0960, 0.1400, -0.0300, 0.1040), ...T.BTN_X.map((x) => G.box(x - 0.0035, -0.0440, 0.1040, x + 0.0035, -0.0360, IZ1i)))),   /* 윗면 버튼 스위치 뭉치 + 누름대 넷 */
        iWires: m(G.merge(wire([[MX + 0.004, -0.0185, MZ - 0.008], [MX + 0.010, -0.012, 0.040], [0.082, 0.000, PZ1 + 0.010], [0.083, 0.002, PZ1]]), wire([[MX - 0.004, -0.0185, MZ - 0.008], [MX + 0.006, -0.010, 0.036], [0.078, 0.002, PZ1 + 0.010], [0.079, 0.004, PZ1]]),
          wire([[0.060, 0.050, 0.0845], [0.062, 0.048, 0.040], [0.064, 0.046, PZ1]]), wire([[0.066, 0.050, 0.0845], [0.068, 0.047, 0.040], [0.070, 0.044, PZ1]]), wire([[0.130, -0.0545, -0.037], [0.132, -0.040, PZ1 + 0.008], [0.134, -0.036, PZ1]]))),   /* 모터·안테나·볼륨 선 */
      });
    }
    this.tex = { back: gl.createTexture(), art: gl.createTexture(), scale: gl.createTexture(), lblVol: gl.createTexture(), lblPlay: gl.createTexture(), lblTop: gl.createTexture(), lblDoor: gl.createTexture(), lblPush: gl.createTexture() };
    { // 뒤판 인쇄 (형 2026-11-29: 참고 사진처럼 그럴싸한 가짜) — 뒤에서 볼 때 기준 (왼쪽 u=0)
      const IXa = T.X0 + T.WALL, IXb = T.X1 - T.WALL, IZa = T.BOTTOM + T.WALL, IZb = T.TOP - T.WALL, PPM = 10000, W = Math.round((IXb - IXa) * PPM), H = Math.round((IZb - IZa) * PPM);
      const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), U = (u) => u * W, Z = (z) => (IZb - z) * PPM, mm = PPM / 1000;
      x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.textBaseline = 'middle'; const F = (w, s) => w + ' ' + Math.round(s * mm) + 'px Futura, "Helvetica Neue", Helvetica, sans-serif';
      const rr = (x0, y0, x1, y1, r) => { x.beginPath(); x.moveTo(x0 + r, y0); x.arcTo(x1, y0, x1, y1, r); x.arcTo(x1, y1, x0, y1, r); x.arcTo(x0, y1, x0, y0, r); x.arcTo(x0, y0, x1, y0, r); x.closePath(); };
      x.lineWidth = 0.35 * mm; rr(U(0.075), Z(-0.012), U(0.555), Z(-0.048), 3 * mm); x.stroke();                                   // 단자판 테두리선
      x.font = F(500, 1.9); x.textAlign = 'center';
      [['FM ANT 75\u03A9', 0.14], ['AUX IN', 0.27], ['R', 0.36], ['L', 0.43], ['DC 12V \u2393 1A', 0.51]].forEach(([t, u]) => x.fillText(t, U(u), Z(-0.0425)));
      x.fillText('LINE OUT', U(0.395), Z(-0.0175)); x.lineWidth = 0.3 * mm; x.beginPath(); x.moveTo(U(0.36), Z(-0.0205)); x.lineTo(U(0.36), Z(-0.022)); x.lineTo(U(0.43), Z(-0.022)); x.lineTo(U(0.43), Z(-0.0205)); x.stroke();
      // 이름표: 모델·규격 (그럴싸한 가짜, 상표 없음)
      x.textAlign = 'left'; const L0 = U(0.60);
      x.font = F(600, 3.4); x.fillText('STEREO CASSETTE RECEIVER', L0, Z(0.020));
      /* 모델 번호 뺌 (형 2026-12-01: 상표·모델명 넣지 않기) */
      x.lineWidth = 0.3 * mm; x.beginPath(); x.moveTo(L0, Z(0.0115)); x.lineTo(U(0.955), Z(0.0115)); x.stroke();
      x.font = F(400, 2.0); [['POWER INPUT', 'DC 12V \u2393 1A'], ['TAPE SPEED', '4.76 cm/s'], ['FREQUENCY', '40 Hz \u2013 14 kHz'], ['OUTPUT', '2 \u00D7 5 W'], ['SERIAL NO.', '1129-0062']].forEach(([a, b], i) => { const zz = 0.0075 - i * 0.0036; x.fillText(a, L0, Z(zz)); x.fillText(b, U(0.78), Z(zz)); });
      // 주의 문구 상자
      x.lineWidth = 0.35 * mm; x.strokeRect(L0, Z(-0.0135), U(0.955) - L0, Z(-0.046) - Z(-0.0135));
      x.font = F(600, 2.4); x.textAlign = 'center'; x.fillText('CAUTION', (L0 + U(0.955)) / 2, Z(-0.0185));
      x.font = F(400, 1.7); ['RISK OF ELECTRIC SHOCK \u00B7 DO NOT OPEN', 'NO USER-SERVICEABLE PARTS INSIDE', 'DO NOT EXPOSE TO RAIN OR MOISTURE'].forEach((t, i) => x.fillText(t, (L0 + U(0.955)) / 2, Z(-0.0245 - i * 0.0062)));
      const tri = (cx, cy) => { const s = 2.6 * mm; x.beginPath(); x.moveTo(cx, cy - s); x.lineTo(cx + s * 1.05, cy + s * 0.8); x.lineTo(cx - s * 1.05, cy + s * 0.8); x.closePath(); x.stroke(); x.font = F(700, 2.2); x.fillText('!', cx, cy + 0.4 * mm); };
      tri(L0 + 4 * mm, Z(-0.0185)); tri(U(0.955) - 4 * mm, Z(-0.0185));
      x.font = F(400, 1.6); x.textAlign = 'left'; x.fillText('DESIGNED IN SEOUL', U(0.075), Z(-0.056)); x.textAlign = 'right'; x.fillText('ASSEMBLED BY HAND', U(0.955), Z(-0.056));
      this._backCanvas = c;
    }
    { // 인쇄 글자: 작은 대문자, 자간 넓게, 글자 높이 약 2mm
      const PPM = 60000, cap = 0.0031; /* 과감하게 (형 2026-11-29: 옛날 기기답게) — 글자 높이 약 3mm, 굵게 */
      const mk = (tex, r, items) => { const W = Math.round((r[2] - r[0]) * PPM), H = Math.round((r[3] - r[1]) * PPM), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
        x.fillStyle = '#fff'; x.font = '500 ' + Math.round(cap * PPM * 1.38) + 'px Futura, "Futura PT", Pretendard, sans-serif'; /* 50~60년대 독일 기기 느낌 (형 2026-11-29) */ try { x.letterSpacing = Math.round(cap * PPM * 0.2) + 'px'; } catch (e) {} x.textBaseline = 'middle';
        for (const [t, cx, al] of items) { x.textAlign = al || 'center'; x.fillText(t, (cx - r[0]) * PPM, H / 2); } this._upload(tex, c); };
      mk(this.tex.lblVol, T.LBL_VOL, [['VOLUME', T.LBL_VOL[0], 'left']]);
      mk(this.tex.lblPlay, T.LBL_PLAY, [['PLAY', T.LBL_PLAY[0], 'left']]);
      mk(this.tex.lblDoor, T.LBL_DOOR, [['STEREO CASSETTE', T.LBL_DOOR[0], 'left']]); mk(this.tex.lblPush, T.LBL_PUSH, [['PUSH', (T.LBL_PUSH[0] + T.LBL_PUSH[2]) / 2, 'center']]);
      mk(this.tex.lblTop, T.LBL_TOP, [['REW', T.BTN_X[0]], ['PLAY', T.BTN_X[1]], ['STOP', T.BTN_X[2]], ['FF', T.BTN_X[3]]]);
    }
    { // 볼륨 눈금 (형 2026-11-29): 2마다 짧은 눈금, 10마다 긴 눈금, 아래에 0·20·…·100 — 손잡이 가운데가 가는 길과 같은 폭
      const W = 2048, H = Math.round(W * (T.SCALE[1] - T.SCALE[0]) / (T.SLD[1] - T.SLD[0])), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
      const px = (v) => ((T.SLD[0] + T.CAP_W / 2 + v * (T.SLD[1] - T.SLD[0] - T.CAP_W)) - T.SLD[0]) / (T.SLD[1] - T.SLD[0]) * W;
      x.fillStyle = '#fff'; const k = H / 30;
      for (let i = 0; i <= 50; i++) { const big = i % 5 === 0, X = px(i / 50), w = big ? 1.6 * k : 1.1 * k; x.fillRect(X - w / 2, 0, w, big ? 11 * k : 6 * k); }
      x.font = '500 ' + (9.5 * k) + 'px Futura, "Futura PT", Pretendard, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
      for (let v = 0; v <= 100; v += 20) x.fillText(String(v), px(v / 100), 27 * k);
      this._upload(this.tex.scale, c);
    }
    this.fc = document.createElement('canvas'); this.fc.width = 1024; this.fc.height = Math.round(1024 * 1003 / 1568);
    this.pics = { ok: false }; const base0 = new URL('../../machines/', import.meta.url).href, names = { body: 'tape_black_win3.png', hub: 'tape_black_v2.png', arcL: 'tape_arcL.png', arcR: 'tape_arcR.png' }; let left = 4;
    this._picsGo = () => { if (this._picsGo0) return; this._picsGo0 = 1; for (const [k, f] of Object.entries(names)) { const im = new Image(); im.onload = () => { if (--left === 0) { this.pics.ok = true; this.faceKey = ''; } }; im.src = base0 + f + '?v=3'; this.pics[k] = im; } };   /* 아이폰(형 12/16 메모리): TAPE를 처음 그릴 때 읽음, 데스크탑은 바로 */
    if (new URLSearchParams(location.search).get('phone') !== '1') setTimeout(() => this._picsGo(), document.documentElement.classList.contains('deck-tape') ? 0 : 15000);   /* 형 12/22 윈도우 첫 로딩: 다른 기기를 볼 때 테이프 그림 4장(약 5MB)은 15초 뒤에 (볼 때는 그리면서 바로 받음) */
    this.setCover(null, '', '');
  }

  _upload(tex, canvas) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0); /* 그림자 칸(3번)에 덮어쓰면 그 뒤 그리기가 전부 실패 → 재생 중 앞면 깜빡임 (형 2026-11-29) */
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas); } finally { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); }   /* 형 12/10: 실패해도 뒤집기 설정은 되돌림 */
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  // 카세트 앞면: 상세창 카세트와 똑같이 아리 실사 그림을 겹쳐 그림 (형 2026-11-29: 지난번처럼 실제 같게)
  // 순서: 창 안 테이프(감긴 양만큼 밀림) → 카세트 몸체 그림 → 돌아가는 허브 → 라벨(앨범 그림·제목·연주자)
  setCover(img, title, artist) {
    if (img !== undefined) this.img = img; if (title !== undefined) this.title = title; if (artist !== undefined) this.artist = artist;
    this.bg = [61, 58, 56];
    const im = this.img; if (im) { try { const t = document.createElement('canvas'); t.width = t.height = 16; const tx = t.getContext('2d'); tx.drawImage(im, 0, 0, 16, 16); const d = tx.getImageData(0, 0, 16, 16).data; let r = 0, g = 0, b = 0;
      for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } const n = d.length / 4; this.bg = [r / n, g / n, b / n]; } catch (e) {} }
    this.faceKey = '';
  }
  /* 테이프 종류 (형 2026-12-07 튜닝): normal = TYPE I 갈색 산화철 / chrome = TYPE II 검은 갈색 / metal = TYPE IV 검정 — 창 안 테이프 색과 라벨 표기가 바뀜 */
  /* 라벨 (형 2026-12-07 튜닝): cover = 앨범 표지·대표색(지금 것) / white = 흰 종이에 손글씨 / stripe = 80년대 줄무늬 / kraft = 갈색 크라프트지 / black = 검정에 금박 / silver = 은박 */
  setLabelStyle(k, img, circ) { if (img) { this.lstyle = 'pic'; this.limg = img; this.lcirc = !!circ; this.lpk = k; this.faceKey = ''; return; } /* 형 2026-12-08: 장르 라벨(원 그림 → 가운데를 크게)·내 사진(라벨 틀로 잘라 옴) */ this.lstyle = ['cover', 'white', 'stripe', 'kraft', 'black', 'silver', 'stereo'].includes(k) ? k : 'cover'; this.limg = null; this.faceKey = ''; }
  /* 껍데기 색 (형 2026-12-07 튜닝): 실사 검정 카세트 그림에 색을 '밝게 얹기(screen)'로 입힘 — 결·그림자는 그대로, 나사는 원래 은색 */
  setShell(k) { this.shell = TAPE_SHELL[k] !== undefined ? k : 'black'; this.faceKey = ''; }
  /* 진짜 투명 카세트 (형 12/20 '예전에 너가 만든 것 중에 투명이 있었어'): 예전 투명 그림에서 구워진 테이프만 뺀 것. 고를 때만 읽음 */
  clr(toon) { if (this.shell !== 'clear' || toon === 2) return false; if (!this._clrIm) { const im = this._clrIm = new Image(); im.onload = () => { this._clrOk = 1; this.faceKey = ''; }; im.src = new URL('./tape_clear_shell.webp?v=2', import.meta.url).href; } return !!this._clrOk; }
  clrShell(u, on) { const gl = this.gl; if (on) { gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, 0.10); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); gl.depthMask(false); gl.uniform3fv(u.uCol, [0.62, 0.65, 0.70]); } else { gl.depthMask(true); gl.disable(gl.BLEND); } }
  clrFace(pu, on, toon) { const gl = this.gl, c = on && this.clr(toon); if (on) gl.uniform1f(pu.uClr, c ? 1 : 0); if (c) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); } else if (!on) gl.disable(gl.BLEND); }
  _bodyFor(P) { if (this.clr()) return this._clrIm; const k = this.shell || 'black', C = TAPE_SHELL[k]; if (!C) return P.body; this._bodies = this._bodies || {}; if (this._bodies[k]) return this._bodies[k];
    if (k === 'clear') {   /* 투명 껍데기 (형 2026-12-07): 결·모서리 빛만 옅게 남기고 속이 비치게 — 나사는 그대로 */
      const t = document.createElement('canvas'); t.width = 1568; t.height = 1003; const tx = t.getContext('2d'); tx.drawImage(P.body, 0, 0); tx.globalCompositeOperation = 'source-atop'; tx.fillStyle = 'rgba(214,220,228,.62)'; tx.fillRect(0, 0, 1568, 1003);
      const c = document.createElement('canvas'); c.width = 1568; c.height = 1003; const x = c.getContext('2d'); x.globalAlpha = 0.42; x.drawImage(t, 0, 0); x.globalAlpha = 1;
      for (const [sx, sy] of [[100, 78], [1468, 78], [100, 925], [1468, 925], [783, 805]]) { x.save(); x.beginPath(); x.arc(sx, sy, 30, 0, Math.PI * 2); x.clip(); x.clearRect(sx - 31, sy - 31, 62, 62); x.drawImage(P.body, 0, 0); x.restore(); }
      return (this._bodies[k] = c); }
    const c = document.createElement('canvas'); c.width = 1568; c.height = 1003; const x = c.getContext('2d'); x.drawImage(P.body, 0, 0);
    x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 1; x.fillStyle = C[0]; x.globalCompositeOperation = 'screen'; x.fillRect(0, 0, 1568, 1003); /* 검정 → 그 색, 밝은 곳은 더 밝게 */
    if (C[1]) { x.globalCompositeOperation = 'multiply'; x.fillStyle = C[1]; x.fillRect(0, 0, 1568, 1003); } /* 색이 너무 뜨면 살짝 눌러 줌 */
    x.globalCompositeOperation = 'destination-in'; x.drawImage(P.body, 0, 0); /* 뚫린 자리(창·허브)는 그대로 뚫림 */
    x.globalCompositeOperation = 'source-over'; for (const [sx, sy] of [[100, 78], [1468, 78], [100, 925], [1468, 925], [783, 805]]) { x.save(); x.beginPath(); x.arc(sx, sy, 30, 0, Math.PI * 2); x.clip(); x.clearRect(sx - 31, sy - 31, 62, 62); x.drawImage(P.body, 0, 0); x.restore(); } /* 나사는 원래 은색 */
    return (this._bodies[k] = c); }
  setSide(v) { v = v === 'B' ? 'B' : 'A'; if (v !== this.side) { this.side = v; this.faceKey = ''; } } /* 형 2026-12-09: 카세트 라벨 A·B — 재생 중인 면 */
  setTapeType(k) { this.ttype = ['normal', 'chrome', 'metal'].includes(k) ? k : 'normal'; this.faceKey = ''; }
  // 선만 모드 카세트 앞면 (형 2026-12-01): 앨범 그림 없이 가는 흰 선 + 글자 정보만
  drawFaceLine(q, aL, aR) {
    const key = ['L', Math.round(q * 400), (aL % (Math.PI * 2)).toFixed(2), (aR % (Math.PI * 2)).toFixed(2), this.title, this.artist].join('|'); if (key === this.faceKey) return; this.faceKey = key;
    const c = this.fc, x = c.getContext('2d'), k = c.width / 1568, BG = 'rgb(43,43,43)', W = 'rgba(235,235,230,.95)';
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.setTransform(k, 0, 0, k, 0, 0);
    const rr = (X, Y, w, h, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); };
    x.fillStyle = BG; rr(8, 8, 1552, 987, 46); x.fill(); x.strokeStyle = W; x.lineWidth = 5; x.stroke();          // 몸체
    x.lineWidth = 3.5; rr(103, 117, 1362, 587, 33); x.stroke();                                                       // 라벨
    x.beginPath(); x.moveTo(330, 987); x.lineTo(392, 790); x.lineTo(1176, 790); x.lineTo(1238, 987); x.stroke();     // 아래 사다리꼴
    for (const cx of [560, 1008]) { x.beginPath(); x.arc(cx, 900, 26, 0, Math.PI * 2); x.stroke(); }                  // 아래 구멍
    const r0 = 110, Rm = 330, A = Rm * Rm - r0 * r0, rl = Math.sqrt(r0 * r0 + A * (1 - q)), rq = Math.sqrt(r0 * r0 + A * q);
    x.save(); rr(604, 390, 355, 174, 6); x.clip(); x.lineWidth = 2.5; for (const [cx, r] of [[455, rl], [1103.5, rq]]) { x.beginPath(); x.arc(cx, 476, r, 0, Math.PI * 2); x.stroke(); } x.restore();   // 창 안: 감긴 테이프 둘레
    x.lineWidth = 3.5; rr(604, 390, 355, 174, 6); x.stroke();                                                         // 가운데 창
    x.beginPath(); x.moveTo(464.5, 337); x.lineTo(1090.5, 337); x.arc(1090.5, 475.5, 138.5, -Math.PI / 2, Math.PI / 2); x.lineTo(464.5, 614); x.arc(464.5, 475.5, 138.5, Math.PI / 2, Math.PI * 1.5); x.closePath(); x.stroke();   // 알약 모양 창
    for (const [cx, a] of [[455, aL], [1103.5, aR]]) {                                                               // 허브: 바퀴와 톱니 (돌아감)
      x.beginPath(); x.arc(cx, 476, 58, 0, Math.PI * 2); x.stroke(); x.beginPath(); x.arc(cx, 476, 26, 0, Math.PI * 2); x.stroke();
      for (let i = 0; i < 6; i++) { const t = a + i * Math.PI / 3; x.beginPath(); x.moveTo(cx + Math.cos(t) * 26, 476 + Math.sin(t) * 26); x.lineTo(cx + Math.cos(t) * 42, 476 + Math.sin(t) * 42); x.stroke(); } }
    const fit = (t, f, max, nm) => { x.font = f; return cutFit(x, nm ? t : spineTitle(t), max, nm); };   /* … 없이 딱 끊음 (형 12/19) */
    x.fillStyle = W; x.textBaseline = 'alphabetic'; x.textAlign = 'left';
    x.fillText(fit(this.title, '700 62px Pretendard, -apple-system, sans-serif', 1150), 205, 212); x.globalAlpha = 0.72; x.fillText(fit(this.artist, '500 42px Pretendard, -apple-system, sans-serif', 1150, true), 205, 284); /* 문 창 안쪽에 들어오게 */
    x.globalAlpha = 0.8; x.lineWidth = 3; x.strokeStyle = W; rr(205, 636, 50, 50, 4); x.stroke(); x.font = '700 34px Pretendard, -apple-system, sans-serif'; x.textAlign = 'center'; x.fillText(this.side || 'A', 230, 673);
    x.font = '600 28px Pretendard, -apple-system, sans-serif'; x.textAlign = 'right'; x.fillText('C - 6 0', 1375, 672); x.globalAlpha = 1;
    this._faceUp(c);
  }
  _faceUp(c) { try { this._upload(this.tex.art, c); } catch (e) { /* 형 12/10 TAPE 1 떨림: 다른 곳 그림(앨범 표지·라벨 사진)이 그림판을 막으면 올리기가 실패 → 그 장면 그리기가 중간에 멈춰 깜빡임. 막는 그림을 빼고 다시 그림 */
      if (this.img) this.img = null; else if (this.limg) { this.limg = null; this.lstyle = 'cover'; } this.faceKey = ''; try { console.warn('tape face upload failed', e && e.message); if (window.apT) window.apT('tape face taint ' + (e && e.message)); } catch (x) {} } }
  drawFace(q, aL, aR) {
    this._picsGo(); const P = this.pics; if (!P.ok) { if (!this.faceInit) { this.faceInit = 1; const c = this.fc, x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.fillStyle = '#222'; x.fillRect(0, 0, c.width, c.height); this._upload(this.tex.art, c); } return; }
    const key = [Math.round(q * 400), (aL % (Math.PI * 2)).toFixed(2), (aR % (Math.PI * 2)).toFixed(2), this.title, this.artist, !!this.img, this.ttype || 'normal', this.lstyle === 'pic' ? 'pic:' + this.lpk : this.lstyle || 'cover', this.shell || 'black', this._clrOk || 0].join('|');
    const now = performance.now(); if (key === this.faceKey || (this.faceKey && now - (this.faceAt || 0) < 50 && this.faceKey.split('|').slice(3).join('|') === key.split('|').slice(3).join('|'))) return;
    this.faceKey = key; this.faceAt = now;
    const c = this.fc, x = c.getContext('2d'), k = c.width / 1568;
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.setTransform(k, 0, 0, k, 0, 0);
    const rr6 = (X, Y, W, H, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath(); };
    const r0 = 110, R = 330, A = R * R - r0 * r0, rl = Math.sqrt(r0 * r0 + A * (1 - q)), rr = Math.sqrt(r0 * r0 + A * q);
    const CL = this.clr();
    // 1. 가운데 창 안: 감긴 테이프
    x.save(); rr6(604, 390, 355, 174, 6); x.clip();
    /* 주황 판은 기계 쪽으로 옮김 (형 2026-12-01) — 여기는 비워서 뒤가 보이게 */ /* 창 너머 데크 안쪽의 불 켜진 주황 판 (형 2026-11-29: 상세창처럼 — 감긴 테이프 양이 대비로 보이게) */
    x.drawImage(P.arcL, 308 + (rl - 277), 393, 476, 168); x.drawImage(P.arcR, 784 + (278.5 - rr), 393, 472, 168);
    { const tt = this.ttype || 'normal'; if (tt !== 'normal') { x.globalCompositeOperation = 'source-atop'; x.fillStyle = tt === 'chrome' ? 'rgba(14,10,10,.55)' : 'rgba(6,7,9,.78)'; x.fillRect(600, 385, 365, 185); if (tt === 'metal') { const g = x.createLinearGradient(0, 400, 0, 560); g.addColorStop(0, 'rgba(150,160,175,0)'); g.addColorStop(0.45, 'rgba(150,160,175,.16)'); g.addColorStop(0.6, 'rgba(150,160,175,0)'); x.fillStyle = g; x.fillRect(600, 385, 365, 185); } x.globalCompositeOperation = 'source-over'; } } /* 종류별 테이프 색: 그림 위에만 덧칠 */
        if (!CL) { x.fillStyle = '#0b0b0d'; x.fillRect(600, 385, 365, 16); x.globalAlpha = 0.45; x.fillRect(600, 401, 365, 6); x.globalAlpha = 1; x.fillRect(600, 552, 365, 18); }
    x.restore();
    // 2. 카세트 몸체 (창·허브 자리가 뚫린 그림)
    if (this.shell === 'clear') { /* 투명 껍데기 속: 어두운 안쪽 + 감긴 테이프 뭉치 둘(양만큼) + 아래 테이프 길·롤러 — 창 자리는 이미 그린 테이프를 지키려고 피함 */
      x.save(); rr6(10, 10, 1548, 983, 44); x.clip(); x.beginPath(); x.rect(0, 0, 1568, 1003); x.rect(604, 390, 355, 174); x.clip('evenodd'); x.fillStyle = CL ? 'rgba(226,231,238,.10)' : '#17181b'; x.fillRect(0, 0, 1568, 1003);
      for (const [cx, rad] of [[455, rl], [1103.5, rr]]) { const g = x.createRadialGradient(cx, 476, r0 * 0.9, cx, 476, rad); g.addColorStop(0, CL ? '#2b1f19' : '#4f3829'); g.addColorStop(0.85, CL ? '#3a2a21' : '#6a4a34'); g.addColorStop(1, CL ? '#241913' : '#3e2b1f'); x.fillStyle = g; x.beginPath(); x.arc(cx, 476, rad, 0, Math.PI * 2); x.fill(); x.strokeStyle = 'rgba(255,230,200,.07)'; x.lineWidth = 2; for (let rr2 = r0 + 14; rr2 < rad; rr2 += 22) { x.beginPath(); x.arc(cx, 476, rr2, 0, Math.PI * 2); x.stroke(); } }
      x.strokeStyle = '#3a2a20'; x.lineWidth = 7; x.beginPath(); x.moveTo(455 - rl * 0.6, 476 + rl * 0.8); x.lineTo(300, 905); x.lineTo(1268, 905); x.lineTo(1103.5 + rr * 0.6, 476 + rr * 0.8); x.stroke();
      if (!CL) { x.fillStyle = '#d9dadc'; for (const px of [300, 1268]) { x.beginPath(); x.arc(px, 905, 22, 0, Math.PI * 2); x.fill(); } x.fillStyle = '#c9b48a'; x.fillRect(740, 880, 88, 22); } if (!CL) x.globalCompositeOperation = 'destination-in'; if (!CL) x.drawImage(P.body, 0, 0); x.globalCompositeOperation = 'source-over'; /* 몸체 모양 밖은 비움 */ x.restore(); }
    x.drawImage(this._bodyFor(P), 0, 0, 1568, 1003);
    if (!CL) { x.lineWidth = 6; x.strokeStyle = '#0b0b0d'; rr6(602.5, 389.5, 356, 175, 7); x.stroke();
    x.lineWidth = 1.6; x.strokeStyle = 'rgba(255,255,255,.32)'; rr6(606, 393, 349, 168, 5); x.stroke(); }
    // 3. 허브: 그 자리만 오려서 돌림
    for (const [cx, a] of [[455, aL], [1103.5, aR]]) {
      if (CL) { x.save(); x.beginPath(); x.arc(cx, 476, 92, 0, Math.PI * 2); x.clip(); x.clearRect(cx - 93, 383, 186, 186); x.translate(cx, 476); x.rotate(a); x.translate(-cx, -476); x.drawImage(this._clrIm, 0, 0, 1568, 1003); x.restore(); continue; }
      x.save(); x.beginPath(); x.arc(cx, 476, 92, 0, Math.PI * 2); x.clip(); x.fillStyle = '#0f0e11'; x.fill();
      x.translate(cx, 476); x.rotate(a); x.fillStyle = '#0b0b0d'; x.beginPath(); x.arc(0, 0, 58, 0, Math.PI * 2); x.fill(); x.translate(-cx, -476);
      x.drawImage(P.hub, 0, 0, 1568, 1003); x.restore();
    }
    // 4. 라벨: 바탕은 앨범 그림 대표색, 가운데 알약 모양 창은 비움
    const CH = 46, lab = () => { x.beginPath(); x.moveTo(103 + CH, 117); x.lineTo(1465 - CH, 117); x.lineTo(1465, 117 + CH); x.lineTo(1465, 704 - CH); x.lineTo(1465 - CH, 704); x.lineTo(103 + CH, 704); x.lineTo(103, 704 - CH); x.lineTo(103, 117 + CH); x.closePath(); /* 네 귀 사선 (형 12/20) */
      x.moveTo(464.5, 337); x.lineTo(1090.5, 337); x.arc(1090.5, 475.5, 138.5, -Math.PI / 2, Math.PI / 2); x.lineTo(464.5, 614); x.arc(464.5, 475.5, 138.5, Math.PI / 2, Math.PI * 1.5); x.closePath(); };
    const bg = this.bg || [61, 58, 56], dark = (0.299 * bg[0] + 0.587 * bg[1] + 0.114 * bg[2]) < 140, LS = this.lstyle || 'cover';
    const ink = LS === 'cover' ? (dark ? '#fff' : '#000') : { white: '#1c2a4a', stripe: '#1a1a1a', kraft: '#2b1d12', black: '#d8bd76', silver: '#141414', stereo: '#1a1a1a' }[LS];
    x.save(); lab(); x.clip('evenodd');
    if (LS === 'cover') { x.fillStyle = 'rgb(' + bg.map(Math.round) + ')'; x.fillRect(100, 110, 1370, 600); }
    else if (LS === 'white') { x.fillStyle = '#f3f0e8'; x.fillRect(100, 110, 1370, 600); x.fillStyle = '#c8372d'; x.fillRect(100, 117, 1370, 14); /* 위 빨간 띠 */ x.strokeStyle = 'rgba(70,100,160,.35)'; x.lineWidth = 2.5; for (const yy of [232, 300]) { x.beginPath(); x.moveTo(140, yy); x.lineTo(1430, yy); x.stroke(); } }
    else if (LS === 'stripe') { x.fillStyle = '#f1ebdd'; x.fillRect(100, 110, 1370, 600); ['#e8a33a', '#e0742f', '#c94a35', '#8e3a55'].forEach((c, i) => { x.fillStyle = c; x.fillRect(100, 520 + i * 30, 1370, 24); }); /* 아래 네 줄 */ }
    else if (LS === 'kraft') { x.fillStyle = '#b48d63'; x.fillRect(100, 110, 1370, 600); x.globalAlpha = 0.08; for (let i = 0; i < 900; i++) { x.fillStyle = i % 2 ? '#5a3d22' : '#e6cfa8'; x.fillRect(100 + ((i * 397) % 1370), 110 + ((i * 211) % 600), 3, 2); } x.globalAlpha = 1; /* 종이 결 */ }
    else if (LS === 'black') { x.fillStyle = '#121212'; x.fillRect(100, 110, 1370, 600); x.strokeStyle = '#b89a52'; x.lineWidth = 3; rr6(124, 138, 1320, 545, 24); x.stroke(); /* 금 테 */ }
    else if (LS === 'stereo') { x.fillStyle = '#f2ece0'; x.fillRect(100, 110, 1370, 600); stereoBand(x, 100, 117, 1370, 92, this.title); /* 옛 LP 스테레오 띠 (형 2026-12-07) */ }
    else if (LS === 'pic' && this.limg) { const im = this.limg; try { if (this.lcirc) { const S = 1300; x.drawImage(im, 784 - S / 2, 500 - S / 2, S, S); } /* 원 라벨: 크게 + 아래로 내려서 원 윗부분 그림(로고 글자)이 창 위 띠에 오게. 원 밖 모서리는 listen.js가 테 색으로 채워 둠 */ else { const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, s = Math.max(1362 / w, 587 / h); x.drawImage(im, 784 - w * s / 2, 410.5 - h * s / 2, w * s, h * s); } } catch (e) {} }
    else if (LS === 'silver') { const g = x.createLinearGradient(0, 117, 0, 704); g.addColorStop(0, '#e9eaec'); g.addColorStop(0.45, '#b9bcc1'); g.addColorStop(0.55, '#d4d6da'); g.addColorStop(1, '#9fa3a9'); x.fillStyle = g; x.fillRect(100, 110, 1370, 600); }
    x.restore();
    if (LS === 'cover' && this.img) { x.save(); rr6(146, 146, 172, 172, 6); x.clip(); const im = this.img, w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, s = Math.max(172 / w, 172 / h); try { x.drawImage(im, 232 - w * s / 2, 232 - h * s / 2, w * s, h * s); } catch (e) {} x.restore(); x.lineWidth = 2; x.strokeStyle = 'rgba(0,0,0,.25)'; rr6(146, 146, 172, 172, 6); x.stroke(); }
    if (LS !== 'pic') { /* 그림 라벨엔 글자 없음 (형 2026-12-08) */
    const fit = (t, f, max, nm) => { x.font = f; return cutFit(x, nm ? t : spineTitle(t), max, nm); };   /* … 없이 딱 끊음 (형 12/19) */
    x.fillStyle = ink; x.textBaseline = 'alphabetic'; x.textAlign = 'left';
    const f1 = '700 62px Pretendard, -apple-system, sans-serif', f2 = '500 42px Pretendard, -apple-system, sans-serif';
    { const hand = LS === 'white', tx = LS === 'cover' && this.img ? 345 : 200, mw = 1430 - tx, F1 = hand ? '400 66px Noteworthy, "Marker Felt", "Bradley Hand", cursive' : f1, F2 = hand ? '400 46px Noteworthy, "Marker Felt", "Bradley Hand", cursive' : f2; const sv = LS === 'stereo' ? 58 : 0; /* 띠 아래로 내림 */ x.fillText(fit(this.title, F1, mw), tx, (hand ? 222 : 212) + sv); x.globalAlpha = hand ? 0.85 : 0.72; x.fillText(fit(this.artist, F2, mw, true), tx, (hand ? 290 : 284) + sv * 0.62); }
    x.globalAlpha = 0.7; x.lineWidth = 4; x.strokeStyle = ink; rr6(146, 628, 50, 50, 4); x.stroke(); x.font = '700 34px Pretendard, -apple-system, sans-serif'; x.textAlign = 'center'; x.fillText(this.side || 'A', 171, 665);
    x.globalAlpha = 0.6; x.font = '600 28px Pretendard, -apple-system, sans-serif'; x.textAlign = 'right'; { /* 테이프 종류 표시 (형 2026-12-07 '변화가 없는데?'): 작은 글자 대신 라벨 오른쪽 아래 색 띠 — Normal 선만 / Chrome 파란 띠 / Metal 금속 띠 */
      const TT = this.ttype || 'normal', bw = 330, bh = 58, bx = 1432 - bw, by = 632; x.globalAlpha = 1; x.textAlign = 'center'; x.textBaseline = 'middle';
      const pill = () => { x.beginPath(); x.moveTo(bx + bh / 2, by); x.lineTo(bx + bw - bh / 2, by); x.arc(bx + bw - bh / 2, by + bh / 2, bh / 2, -Math.PI / 2, Math.PI / 2); x.lineTo(bx + bh / 2, by + bh); x.arc(bx + bh / 2, by + bh / 2, bh / 2, Math.PI / 2, Math.PI * 1.5); x.closePath(); };
      if (TT === 'chrome') { pill(); x.fillStyle = '#1d4fa8'; x.fill(); x.fillStyle = '#fff'; x.font = '800 30px Pretendard, -apple-system, sans-serif'; x.fillText('HIGH  ·  CrO₂', bx + bw / 2, by + bh / 2 + 2); }
      else if (TT === 'metal') { pill(); const g = x.createLinearGradient(bx, by, bx + bw, by + bh); g.addColorStop(0, '#5b5f66'); g.addColorStop(0.35, '#e4e6ea'); g.addColorStop(0.55, '#9a9ea6'); g.addColorStop(1, '#3d4046'); x.fillStyle = g; x.fill(); x.lineWidth = 2; x.strokeStyle = 'rgba(0,0,0,.45)'; x.stroke(); x.fillStyle = '#111'; x.font = '900 32px Pretendard, -apple-system, sans-serif'; x.fillText('METAL', bx + bw / 2, by + bh / 2 + 2); }
      x.globalAlpha = 0.6; x.fillStyle = ink; x.textAlign = 'right'; x.font = '600 26px Pretendard, -apple-system, sans-serif'; x.fillText('C - 6 0', TT === 'normal' ? 1432 : bx - 24, by + bh / 2 + 2); /* 종류 단추를 빼서(형 2026-12-07) 보통은 C-60만 */ x.textBaseline = 'alphabetic'; } /* STEREO는 문에 인쇄했으니 라벨엔 C-60만 (형 2026-11-29: 겹침) */ x.globalAlpha = 1; }
    lab(); const gp = x.createLinearGradient(0, 117, 0, 704); gp.addColorStop(0, 'rgba(255,255,255,.12)'); gp.addColorStop(0.5, 'rgba(255,255,255,0)'); gp.addColorStop(1, 'rgba(0,0,0,.14)'); x.fillStyle = gp; x.fill('evenodd'); x.lineWidth = 3; x.strokeStyle = 'rgba(255,255,255,.3)'; x.stroke();
    x.beginPath(); x.moveTo(464.5, 337); x.lineTo(1090.5, 337); x.arc(1090.5, 475.5, 138.5, -Math.PI / 2, Math.PI / 2); x.lineTo(464.5, 614); x.arc(464.5, 475.5, 138.5, Math.PI / 2, Math.PI * 1.5); x.closePath(); x.lineWidth = 6; x.strokeStyle = 'rgba(0,0,0,.55)'; x.stroke();
    this._faceUp(c);
  }

  // 누르기 판정용: 문·창의 네 모서리 (세계 좌표, 지금 열린 각도대로)
  doorQuad(kind) { const T = TAPE, D = this._D || G.ident(), FY = T.Y0 + T.INSET, r = kind === 'win' ? T.WIN : T.DOOR, M = kind === 'win' && this._Cm ? this._Cm : D, y = FY - 0.001;
    return [[r[0], r[3]], [r[2], r[3]], [r[2], r[1]], [r[0], r[1]]].map(([x, z]) => [M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]]); }
  setDisplay() {}                                                               // 숫자 표시창 없음 (형 2026-11-29: 디지털 냄새)

  // st: { finish, q (0..1 how far through the album), spinL, spinR (radians), playing, press, knob, lit, camera fields }
  draw(st) { this.base.mirror(this, st, this.m.floor);   /* 바닥 흐린 반사 (형 12/12) */
    const base = this.base, gl = this.gl, c = base.canvas, m = this.m, I = G.ident(), T = TAPE, Y0 = T.Y0;
    const dpr = window.__apLite ? 1 : Math.min(2, window.__ss || window.devicePixelRatio || 1) /* 아이폰도 2배 (형 2026-12-07 '톱니 느낌') — 예전 1.5 */, w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const pn = st.pan || [0, 0], cam = base.camera({ ...st, zoom: 0, al: 3, at: [pn[0], pn[1], 0.034], el: Math.max(0.03, Math.min(st.el - 0.30 * Math.max(0, 1 - Math.abs(st.az || 0) / 0.785) * Math.max(0, Math.min(1, (1.2 - st.el) / 0.3)), 1.1)) /* 바닥 아래로 못 내려가게 (형 2026-11-30: TV 다음 라디오가 밑에서 보임) */ }); /* FRONT는 더 정면에서 (형 2026-11-29): 0.74 → 0.44, 45°·TOP은 그대로 */
    const F = TAPE_FIN[st.finish] || TAPE_FIN.walnut, off = [0, 0, 0], amb = [0.0, 0.9];
    const q = Math.max(0, Math.min(1, st.q || 0)), A = T.PACK1 ** 2 - T.PACK0 ** 2;
    const rl = Math.sqrt(T.PACK0 ** 2 + A * (1 - q)), rr = Math.sqrt(T.PACK0 ** 2 + A * q);          // tape moves left -> right
    const reel = (i, r, a) => G.chain(G.T(T.REEL[i][0], Y0 - 0.0016, T.REEL[i][1]), FACE, G.Rz(a || 0), S3(r, r, 1));
    const hubM = (i, a) => G.chain(G.T(T.REEL[i][0], Y0 - 0.0028, T.REEL[i][1]), FACE, G.Rz(a || 0));
    const fknob = G.chain(G.T(T.FKNOB[0], T.KY, T.FKNOB[1]), FACE, G.Rz(st.knob || 0));
    const lit = st.lit == null ? 1 : st.lit;
    const P = (k) => G.T(0, 0, k === st.press ? -0.0018 : 0);
    // 카세트 문 (형 2026-12-01): 문 아래 경첩에서 앞으로 기울어 열림, 테이프는 문 속 받침에 실려 같이 나옴 → 위로 뽑아 꺼냄
    const FYd = Y0 + T.INSET, D = G.chain(G.T(0, FYd, T.DOOR[1]), Rx(0.36 * Math.max(0, Math.min(1, st.door || 0))), G.T(0, -FYd, -T.DOOR[1]));
    const lift = Math.max(0, Math.min(1, st.lift || 0)), Cm = G.chain(D, G.T(0, -0.004 * lift, 0.13 * lift * lift)), tapeIn = lift < 0.999; this._D = D; this._Cm = Cm;
    // [mesh, model, albedo, roughness, metalness, mode, emissive, coat/amb]
    const items = [
      ...(window.__shotBare || st.day > 0 /* 햇살 거실: 라디오처럼 바닥 대신 나무 장 */ ? [] : [[m.floor, I, st.amp && !st.day ? [-1, -1, -1] /* 형 12/16 무드 = 나무 바닥 (셰이더가 음수를 나무로 읽음) */ : [0.020, 0.020, 0.022], st.amp ? 0.5 : 0.55, 0, 5, off]]), /* 첫 화면 사진용: 바닥 없이 기기만 (2026-12-02) */ [m.feet, I, [0.025, 0.025, 0.027], 0.7, 0, 0, off],
      'sleeve', [m.slab, I, F.col, 0.62, 0, 0, off, amb], [m.door, D, F.col, 0.62, 0, 0, off, amb], [m.backP, I, F.col, 0.62, 0, 0, off, amb], [m.bBay, I, F.col.map((v) => v * 0.86), 0.7, 0, 0, off, amb], [m.bScrews, I, [0.55, 0.55, 0.57], 0.35, 1, 0, off], /* 뒤판 = 앞판과 같은 도장 (참고 사진) */
      [m.bJackMetal, I, [0.72, 0.72, 0.74], 0.25, 1, 0, off], [m.bRcaRed, I, [0.45, 0.04, 0.03], 0.5, 0, 0, off], [m.bRcaWhite, I, [0.75, 0.75, 0.73], 0.5, 0, 0, off], [m.bJackDark, I, [0.012, 0.012, 0.013], 0.6, 0, 0, off], [m.bDcPin, I, [0.7, 0.7, 0.72], 0.3, 1, 0, off],
      [m.bPortRim, I, F.col.map((v) => v * 0.8), 0.6, 0, 0, off, amb], [m.bPortTube, I, [0.01, 0.01, 0.011], 0.9, 0, 0, off], [m.bPortHole, I, [0.004, 0.004, 0.004], 0.95, 0, 0, off], /* 앞판·문은 같은 도장 */
      [m.cavity, I, [0.010, 0.010, 0.011], 0.85, 0, 0, off], [m.deckLamp, I, [0.80, 0.26, 0.035], 0.6, 0, 0, [0.26, 0.075, 0.010]], ...(tapeIn ? [[m.shell, Cm, [0.03, 0.03, 0.032], 0.5, 0, 0, off], 'face'] : []),
      [m.slot, I, [0.006, 0.006, 0.007], 0.9, 0, 0, off], [m.cap, G.T(T.SLD[0] + T.CAP_W / 2 + Math.max(0, Math.min(1, st.vol == null ? 0.5 : st.vol)) * (T.SLD[1] - T.SLD[0] - T.CAP_W), 0, 0), F.key, 0.6, 0, 0, off, [0, 0.35]],
      /* [m.led, ...] 재생 표시등도 PLAY 글자와 함께 뺌 (형 12/18) */
      ...m.keyN.flatMap((mk, k) => [[mk, P(k), F.key, 0.75, 0, 0, off, [0, 0.2]], [m.iconN[k], P(k), [0.42, 0.42, 0.42], 0.7, 0, 0, off]]),
    ];
    const CLR = st.finish === 'clear' /* SET 통일 중이면 listen.js가 이미 'grey'로 넘김 */, GLS = CLR ? [[m.sleeve, I], [m.slab, I], [m.door, D], [m.backP, I], [m.bBay, I], [m.bPortRim, I], [m.cavity, I], [m.iPart, I], ...(tapeIn ? [[m.cShell, Cm]] : [])] : null;   /* 투명: 이 판들은 유리로 따로 (그림자·불투명 그리기에서 뺌) */
    if (CLR) { const out = new Set([...GLS.map((g) => g[0]), m.shell, m.deckLamp]);   /* 검은 카세트 몸통·주황 판 대신 투명 카세트 */ for (let k = items.length - 1; k >= 0; k--) { const it = items[k]; if (it === 'sleeve' || (typeof it !== 'string' && out.has(it[0]))) items.splice(k, 1); }
      const now = performance.now(); if (st.playing) this._fwA = ((this._fwA || 0) + Math.min(0.1, (now - (this._fwT || now)) / 1000) * 2 * Math.PI * 1.6) % (2 * Math.PI); this._fwT = now;   /* 플라이휠: 재생 중 1초에 1.6바퀴 */
      const Ry = (a) => { const r = G.ident(), c = Math.cos(a), sn = Math.sin(a); r[0] = c; r[2] = -sn; r[8] = sn; r[10] = c; return r; }, at2 = (x, z, a) => G.chain(G.T(x, 0, z), Ry(a));
      const E = [0.075, 0.077, 0.083], CH = (mesh, M = I) => [mesh, M, [0.95, 0.95, 0.97], 0.16, 1, 0, E, [1.0, 0.8, 1]], SV = (mesh, M = I) => [mesh, M, [0.78, 0.79, 0.81], 0.30, 1, 0, E, [1.0, 0.8, 0]], DK = (mesh, M = I) => [mesh, M, [0.018, 0.018, 0.020], 0.6, 0, 0, off];   /* LP 투명과 같은 재질: 쇠 = 거울 크롬, 나머지 = 은색 무광, 고무·선·칩 = 검정 */
      const sp = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], ln = Math.hypot(dx, dz) || 1e-5; return G.chain(Cm, G.T(a[0], 0, a[1]), Ry(Math.atan2(-dz, dx)), S3(ln, 1, 1)); };   /* 테이프 한 토막: a → b */
      const A2 = CR1 * CR1 - CR0 * CR0, cl = Math.sqrt(CR0 * CR0 + A2 * (1 - q)), cr = Math.sqrt(CR0 * CR0 + A2 * q), aL = st.spinL || 0, aR = st.spinR || 0, fw = this._fwA || 0;   /* 감긴 양: 왼쪽에서 풀려 오른쪽에 감김 */
      const TT = { normal: [0.13, 0.075, 0.04], chrome: [0.06, 0.042, 0.03], metal: [0.03, 0.03, 0.035] }[this.ttype || 'normal'] || [0.13, 0.075, 0.04], TP = (mesh, M) => [mesh, M, TT, 0.32, 0, 0, off, [0.6, 0.4]], WP = (mesh, M = I) => [mesh, M, [0.80, 0.80, 0.78], 0.45, 0, 0, off, [0.4, 0.6]];   /* 테이프 = 산화철 갈색(종류별), 허브·롤러 = 흰 플라스틱 */
      items.push(SV(m.iSpkFrame), SV(m.iSpkMag), DK(m.iSpkEdge), SV(m.iSpkCone), DK(m.iSpkW), [m.iPlate, I, [0.80, 0.81, 0.83], 0.38, 1, 0, [0.17, 0.175, 0.185], [1.0, 0.8, 0]] /* 기계 철판은 밝은 은색 (형 사진): 위 버튼 뭉치 그늘에 묻히지 않게 스스로 조금 밝게 */, [m.iReel, at2(RL[0], RL[1], aL), [0.022, 0.022, 0.024], 0.45, 0, 0, off, [0.5, 0.5]], [m.iReel, at2(RR[0], RR[1], aR), [0.022, 0.022, 0.024], 0.45, 0, 0, off, [0.5, 0.5]],   /* 은색 철판 + 검은 톱니바퀴 (형 12/12 사진) */
        WP(m.iIdler, at2(MX, RL[1] - 0.0020, -aR * 2.4)), WP(m.iLever), DK(m.iBlk), [m.iCoil, I, [0.62, 0.30, 0.12], 0.32, 1, 0, off, [0.6, 0.5]], CH(m.iSpring),
        CH(m.iFly, at2(FWX, FWZ, -fw)), CH(m.iMotor), CH(m.iPulley, at2(MX, MZ, -fw * 5.2)), DK(m.iBelt), CH(m.iHead), DK(m.iPinch, at2(FWX, TZ - 0.0045, fw * 0.25)), SV(m.iPinchArm),
        SV(m.iPcb), CH(m.iCaps), SV(m.iSink), DK(m.iChips), SV(m.iCans), SV(m.iJack), SV(m.iAnt), SV(m.iKeys), DK(m.iWires));
      if (tapeIn) items.push(TP(m.cPack, G.chain(Cm, G.T(RL[0], 0, RL[1]), S3(cl, 1, cl))), TP(m.cPack, G.chain(Cm, G.T(RR[0], 0, RR[1]), S3(cr, 1, cr))), WP(m.cHub, G.chain(Cm, G.T(RL[0], 0, RL[1]), Ry(aL))), WP(m.cHub, G.chain(Cm, G.T(RR[0], 0, RR[1]), Ry(aR))), WP(m.cRoll, Cm),
        TP(m.cTape, sp([RL[0] - cl * 0.6, RL[1] - cl * 0.8], [GRL[0] - GR * 0.7, GRL[1] - GR * 0.7])), TP(m.cTape, sp([GRL[0], TZ], [GRR[0], TZ])), TP(m.cTape, sp([GRR[0] + GR * 0.7, GRR[1] - GR * 0.7], [RR[0] + cr * 0.6, RR[1] - cr * 0.8]))); }   /* 투명 카세트 속: 감긴 테이프 둘 · 허브 · 롤러 · 풀려 지나가는 테이프 */
    const LVP = this.dayR.begin(st, base.lvp); base.roomFor(items, st, { key: 'tape1', fz: T.FLOOR, box: [T.X0, T.Y0, T.BOTTOM, T.X1, T.Y1, T.TOP], by: T.Y1 - T.INSET, out: this._rca, noAmp: true, noSpk: true }); if (st.day > 0) { base.dropCords(items); this.dayR.phClock(items, off); this.dayR.phLamp(base, st, items); } /* 형 12/16 '커피랑 책은 여기 쓰지 마, 햇살 분위기만': 소품 안 넣음 */   /* 무드 방: 자체 스피커가 있으니 스탠드만 + 바닥에 카세트 케이스 (형 12/12) */
    const CO = st.jacket && st.amp && this.caseOf && st.toon !== 2 ? this.caseOf : null, cst = { ...st, caseAt: [-0.270, -0.060] }; if (CO) items.push(...CO._caseItems(cst, off));
    // 1. shadow map
    const SZ = base.shadowSize || 2048;
    gl.bindFramebuffer(gl.FRAMEBUFFER, base.fbo); gl.viewport(0, 0, SZ, SZ); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(base.dep.p); gl.uniformMatrix4fv(base.dep.u.uVP, false, LVP);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
    for (const it of items.filter((it) => it[0] !== m.floor && it !== 'jcard' && !it[0].noSh)) { const [mesh, M] = it === 'sleeve' ? [m.sleeve, I] : it === 'face' ? [CLR ? m.faceTop : m.face, Cm] : it === 'knob' ? [m.fknob, fknob] : it; gl.uniformMatrix4fv(base.dep.u.uM, false, M); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count); }
    const OL = st.toon ? items.filter((it) => it[0] !== m.floor).map((it) => it === 'sleeve' ? [m.sleeve, I] : it === 'face' ? [CLR ? m.faceTop : m.face, Cm] : it === 'knob' ? [m.fknob, fknob] : typeof it === 'string' ? null : [it[0], it[1]]).filter(Boolean) : null; /* 일러스트 선 그을 부품들 (형 2026-12-01) */
    if (OL) { const THIN = new Set([m.bScrews, m.bBay, m.bJackMetal, m.bRcaRed, m.bRcaWhite, m.bJackDark, m.bDcPin, m.bPortRim, m.bPortHole, m.bPortTube]); OL.forEach((e) => { if (THIN.has(e[0])) { const d = [null, null, 0, null, 0, false, null]; for (let j = e.length; j < 7; j++) e[j] = d[j]; e[7] = true; } }); } /* 뒷면 부품은 가는 선 (형 2026-12-01: 후면 선은 덜 중요) */
    gl.disable(gl.POLYGON_OFFSET_FILL);
    // 2. beauty pass
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h);
    if (this.dayR.on) this.dayR.clear(); else gl.clearColor(0.004, 0.004, 0.005, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow);
    const common = (u) => { gl.uniformMatrix4fv(u.uVP, false, cam.vp); gl.uniformMatrix4fv(u.uLVP, false, LVP); this.dayR.uni(u); gl.uniform3fv(u.uEye, cam.eye); gl.uniform1i(u.uShadow, 3); gl.uniform4f(u.uLamp, 0, 0, 0, 0); gl.uniform1f(u.uToon, +(st.toon || 0)); /* 일러스트 모드 (형 2026-12-01: 나머지 기기도 같은 규칙) */ base.moodU(u, st); };
    let u = base.std.u;
    gl.useProgram(base.std.p); common(u); gl.uniform2f(u.uPivot, 9, 9); gl.uniform1f(u.uBot, T.BOTTOM); gl.uniform4f(u.uFoot, 0, 0, T.X1, T.Y1); gl.uniform1f(u.uWoodOn, 0); gl.uniform1f(u.uGlass, 0); gl.uniform1f(u.uChrome, 0); if (u.uShSoft) gl.uniform1f(u.uShSoft, CLR ? 1 : 0);   /* LP 투명에서 남은 값 지움 */ base.roomTex(u, st);
    if (st.mono) monoItems(items, st.mono, m.floor, [m.slab, m.door, m.backP], []); softSlot(items, m.slot, [m.slab]);   /* 한 색 모드 (형 2026-12-07) */
    for (const it of items) {
      if (it === 'sleeve') { // 원목 통: 나무 사진을 통 둘레를 따라 감음
        const pu = this.prog.u, wt = !(st.mono && !st.mono.keepBody) && F.wood && base.woodTex ? base.woodTex(F.wood) : null /* 한 색 모드: 나무 없음 */; gl.useProgram(this.prog.p); common(pu); gl.uniformMatrix4fv(pu.uM, false, I); gl.uniform1i(pu.uKind, 3);
        gl.uniform4f(pu.uRect, (T.BOTTOM + T.TOP) / 2, (T.X1 - T.X0) / 2, (T.TOP - T.BOTTOM) / 2, T.RAD);
        gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, wt); gl.uniform1i(pu.uWood, 5); gl.uniform1f(pu.uWoodOn, wt ? 1 : 0); gl.uniform1f(pu.uWoodSat, F.sat ?? 1); gl.uniform3fv(pu.uWoodMul, F.mul || [1, 1, 1]); gl.uniform3fv(pu.uWoodCol, st.mono && !st.mono.keepBody ? st.mono.body : F.wood ? [0.09, 0.05, 0.03] : F.col); /* 나무 없는 색은 통도 앞판과 같은 도장 */ gl.activeTexture(gl.TEXTURE3);
        gl.bindVertexArray(m.sleeve.vao); gl.drawArrays(gl.TRIANGLES, 0, m.sleeve.count);
        gl.useProgram(base.std.p); common(u); gl.uniform2f(u.uPivot, 9, 9); gl.uniform1f(u.uBot, T.BOTTOM); gl.uniform4f(u.uFoot, 0, 0, T.X1, T.Y1); gl.uniform1f(u.uWoodOn, 0); continue;
      }
      if (it === 'jcard') { CO._drawJcard(cst, u); continue; }
      if (it === 'knob') { // 깎은 알루미늄 노브
        const pu = this.prog.u; gl.useProgram(this.prog.p); common(pu); gl.uniformMatrix4fv(pu.uM, false, fknob); gl.uniform1i(pu.uKind, 4); gl.uniform4f(pu.uRect, T.FKNOB_D, 0, 0, 0); gl.uniform3f(pu.uBody, 0.78, 0.76, 0.72);
        gl.bindVertexArray(m.fknob.vao); gl.drawArrays(gl.TRIANGLES, 0, m.fknob.count);
        gl.useProgram(base.std.p); common(u); gl.uniform2f(u.uPivot, 9, 9); gl.uniform1f(u.uBot, T.BOTTOM); gl.uniform4f(u.uFoot, 0, 0, T.X1, T.Y1); gl.uniform1f(u.uWoodOn, 0); continue;
      }
      if (it === 'face') { // 카세트 앞면 그림 (상세창과 같은 아리 실사)
        if (st.toon === 2) this.drawFaceLine(q, st.spinL || 0, st.spinR || 0); else { if (this.faceKey && this.faceKey[0] === 'L') this.faceKey = ''; this.drawFace(q, st.spinL || 0, st.spinR || 0); }
        const pu = this.prog.u; gl.useProgram(this.prog.p); common(pu); gl.uniformMatrix4fv(pu.uM, false, Cm);
        gl.activeTexture(gl.TEXTURE0); gl.uniform1i(pu.uTex, 0); gl.bindTexture(gl.TEXTURE_2D, this.tex.art); gl.uniform1i(pu.uKind, 1); gl.uniform4fv(pu.uMonoA, st.mono && !st.mono.keepFace ? [...st.mono.labA, 1] : [0, 0, 0, 0]); gl.uniform3fv(pu.uMonoB, st.mono ? st.mono.labB : [1, 1, 1]); 
        gl.uniform4f(pu.uRect, T.CAS[0], T.CAS[1], T.CAS[2], T.CAS[3]); gl.uniform1f(pu.uGlow, T.WIN[3]);
        { const fm = CLR ? m.faceTop : m.face; this.clrFace(pu, 1, st.toon); gl.bindVertexArray(fm.vao); gl.drawArrays(gl.TRIANGLES, 0, fm.count); this.clrFace(pu, 0); }   /* 투명: 라벨 윗띠만 */
        gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow); gl.useProgram(base.std.p); common(u); gl.uniform2f(u.uPivot, 9, 9); gl.uniform1f(u.uBot, T.BOTTOM); gl.uniform4f(u.uFoot, 0, 0, T.X1, T.Y1); gl.uniform1f(u.uWoodOn, 0); continue;
      }
      const [mesh, M, col, ro, me, mode, emis, e2] = it;
      gl.uniformMatrix4fv(u.uM, false, M); gl.uniform3fv(u.uCol, col); gl.uniform3fv(u.uEmis, emis);
      gl.uniform1f(u.uRough, ro); gl.uniform1f(u.uMetal, me); gl.uniform1i(u.uMode, mode);
      gl.uniform1f(u.uCoat, e2 ? e2[0] : 0); gl.uniform1f(u.uAmb, e2 ? e2[1] : 0); gl.uniform1f(u.uChrome, e2 && e2[2] ? 1 : 0);
      const cs = mesh === m.shell && this.clr(st.toon); if (cs) this.clrShell(u, 1); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count); if (cs) this.clrShell(u, 0);
    }
    gl.uniform1f(u.uChrome, 0); if (this.dayR.on) { gl.useProgram(base.std.p); common(base.std.u); this.dayR.draw(base, base.std.u, off); u = base.std.u; gl.useProgram(base.std.p); } base._ampGlass(st, common); if (CO) CO._caseClear(cst, common); gl.useProgram(base.std.p); common(u);
    if (GLS && st.toon !== 2) { /* 투명 아크릴 통·앞판·뒤판·칸막이: LP 투명과 같은 유리 (정면은 맑고 모서리만 빛남), 깊이는 안 씀 */
      gl.uniform3fv(u.uEmis, [0, 0, 0]); gl.uniform1f(u.uRough, 0.04); gl.uniform1f(u.uMetal, 0); gl.uniform1f(u.uCoat, 1.0); gl.uniform1f(u.uAmb, 0.35); gl.uniform1i(u.uMode, 0); gl.uniform3fv(u.uCol, [0, 0, 0]);
      gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1f(u.uGlass, 1);
      for (const [mesh, M] of GLS) { gl.uniformMatrix4fv(u.uM, false, M); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count); }
      gl.uniform1f(u.uGlass, 0); gl.depthMask(true); gl.disable(gl.BLEND); }
    u = this.prog.u;
    gl.useProgram(this.prog.p); common(u); gl.uniformMatrix4fv(u.uM, false, I);
    gl.uniform3fv(u.uBody, F.col); gl.uniform3fv(u.uCloth, F.cloth); gl.uniform1i(u.uKind, 2); gl.uniform4f(u.uRect, T.GRILLE[0], T.GRILLE[1], T.GRILLE[2], T.GRILLE[3]); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    if (!CLR) { gl.bindVertexArray(m.grille.vao); gl.drawArrays(gl.TRIANGLES, 0, m.grille.count); }   /* 투명: 타공 대신 스피커가 그대로 보임 */
    { const dark = (F.col[0] + F.col[1] + F.col[2]) / 3 < 0.4; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex.scale); gl.uniform1i(u.uTex, 0); gl.uniform1i(u.uKind, 6);
      gl.uniform3f(u.uBody, dark ? 0.75 : 0.02, dark ? 0.75 : 0.02, dark ? 0.75 : 0.02); gl.uniform1f(u.uGlow, dark ? 0.8 : 0.88); gl.uniform4f(u.uRect, T.SLD[0], T.SCALE[0], T.SLD[1], T.SCALE[1]);
      gl.bindVertexArray(m.scale.vao); gl.drawArrays(gl.TRIANGLES, 0, m.scale.count);
      if (this._backCanvas) { this._upload(this.tex.back, this._backCanvas); this._backCanvas = null; gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow); gl.activeTexture(gl.TEXTURE0); }
      gl.bindTexture(gl.TEXTURE_2D, this.tex.back); gl.uniform1i(u.uKind, 8); gl.uniform4f(u.uRect, T.X0 + T.WALL, T.BOTTOM + T.WALL, T.X1 - T.WALL, T.TOP - T.WALL); gl.bindVertexArray(m.bPrint.vao); gl.drawArrays(gl.TRIANGLES, 0, m.bPrint.count); gl.uniform1i(u.uKind, 6); /* 뒤판 인쇄 */
      for (const [k, r] of [['lblVol', T.LBL_VOL], ['lblDoor', T.LBL_DOOR], ['lblPush', T.LBL_PUSH]]) { /* PLAY 글자 뺌 (형 12/18) — 되살리려면 ['lblPlay', T.LBL_PLAY] */ gl.bindTexture(gl.TEXTURE_2D, this.tex[k]); gl.uniformMatrix4fv(u.uM, false, k === 'lblDoor' || k === 'lblPush' ? D : I); gl.uniform4f(u.uRect, r[0], r[1], r[2], r[3]); gl.bindVertexArray(m[k].vao); gl.drawArrays(gl.TRIANGLES, 0, m[k].count); }
      gl.uniformMatrix4fv(u.uM, false, I); { const tdark = F.wood ? F.wood === 'walnut' : dark; gl.uniform1i(u.uKind, 7); gl.uniform3f(u.uBody, tdark ? 0.8 : 0.02, tdark ? 0.8 : 0.02, tdark ? 0.8 : 0.02); gl.uniform1f(u.uGlow, tdark ? 0.85 : 0.88);
        gl.bindTexture(gl.TEXTURE_2D, this.tex.lblTop); gl.uniform4f(u.uRect, T.LBL_TOP[0], T.LBL_TOP[1], T.LBL_TOP[2], T.LBL_TOP[3]); gl.bindVertexArray(m.lblTop.vao); gl.drawArrays(gl.TRIANGLES, 0, m.lblTop.count); } gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow); }
    gl.disable(gl.BLEND);
    // 3. 테이프 창 아크릴: ① 살짝 연기색으로 뒤를 거름(곱하기) ② 표면·깎은 면 반사를 더함 — 덧그린 띠 없이 실제 판의 성질만
    gl.enable(gl.BLEND); gl.depthMask(false);
    /* 연기색 거름은 뺌 (형 2026-11-29: 탁해서 안이 잘 안 보임) — 깎은 테두리 반사만 */
    u = base.std.u; gl.useProgram(base.std.p); common(u);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.uniformMatrix4fv(u.uM, false, D); gl.uniform3fv(u.uCol, [0, 0, 0]); gl.uniform3fv(u.uEmis, off);
    gl.uniform1f(u.uRough, 0.05); gl.uniform1f(u.uMetal, 0); gl.uniform1i(u.uMode, 0); gl.uniform1f(u.uCoat, 1.0); gl.uniform1f(u.uAmb, 0);
    gl.bindVertexArray(m.winGlass.vao); gl.drawArrays(gl.TRIANGLES, 6, m.winGlass.count - 6); /* 앞면(첫 6점)은 빼고 깎은 네 테두리만: 가장자리에서만 아크릴이 보이게 */
    gl.depthMask(true); gl.disable(gl.BLEND);
    if (OL && CLR) OL.push([m.sleeve, I]);   /* 투명: 바깥 통 선은 남김 */
    this.dayR.end([base.std]); if (OL) base.outline(OL, cam.vp, st.toon);
  }
}
const PHONE_Q = () => new URLSearchParams(location.search).get('phone') === '1';
