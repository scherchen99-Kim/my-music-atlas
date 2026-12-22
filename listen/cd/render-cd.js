// Album Library — top-loading CD player for the Listening Room (형 2026-11-29).
// Shape is our own (no brand), built in code with vinyl's helpers and lighting (MIT, Guillermo Rauch) so it sits
// in the same room as the turntable. Shares the turntable renderer's WebGL context, shadow map and camera.
// World: same as the turntable (metres, +z up, +y away from the viewer). The disc is printed with the album cover.
import { monoItems } from './mono.js?v=4';
import * as G from '../vinyl/gl-util.js?v=wn7';
import { INK_KEYS, drawInk } from './cd-ink.js?v=7b'; import { drawWalk, drawPiano, drawHorse } from './walk.js?v=10';   /* CD 인쇄 6종 — 거울 위 색 잉크 (형 2026-12-07) */
import { PRE, STD_VS } from '../vinyl/shaders.js?v=wn8'; import { PopRoom } from './poproom.js?v=56'; import { spineTitle, trimEnd2 } from './title.js?v=1';

// 타입1 (형 2026-11-29): 위로 여는 넓적한 상자 · 윗면 둥근 구멍에 디스크와 묵직한 누름쇠(스태빌라이저) · 윗면 앞쪽 버튼 한 줄 · 앞면 화면과 손잡이
/* 재생 기호를 글꼴 대신 도형으로 (형 2026-12-02: 아이폰 사파리에서 ◀▶❚ 글자가 뭉개져 구분 안 됨) */
function drawIcon(x, k, cx, cy, h) { const tri = (x0, d, w) => { x.moveTo(x0, cy - h / 2); x.lineTo(x0 + d * w, cy); x.lineTo(x0, cy + h / 2); x.closePath(); }; x.beginPath();
  if (k === 'play') { const w = h * 0.87; tri(cx - w / 2, 1, w); }
  else if (k === 'pause') { const b = h * 0.3, g = h * 0.26; x.rect(cx - g / 2 - b, cy - h / 2, b, h); x.rect(cx + g / 2, cy - h / 2, b, h); }
  else if (k === 'stop') { const s = h * 0.84; x.rect(cx - s / 2, cy - s / 2, s, s); }
  else if (k === 'next' || k === 'prev') { const d = k === 'next' ? 1 : -1, w = h * 0.84, b = h * 0.16, t = w + b + h * 0.04; tri(cx - d * t / 2, d, w); x.rect(d > 0 ? cx + t / 2 - b : cx - t / 2, cy - h / 2, b, h); } /* 형 12/21 'CD는 되감기가 아니라 이전 곡·다음 곡이 맞지 않아?': ◀◀▶▶(감기) → 세모+막대 */
  else if (k === 'pp') { const w = h * 0.8, b = h * 0.2, g = h * 0.18, sp = h * 0.32, tot = w + sp + b * 2 + g, x0 = cx - tot / 2; tri(x0, 1, w); x.rect(x0 + w + sp, cy - h / 2, b, h); x.rect(x0 + w + sp + b + g, cy - h / 2, b, h); }
  x.fill(); }
export const CD = {
  X0: -0.175, X1: 0.175, Y0: -0.145, Y1: 0.145, TOP: 0, BODY_TOP: -0.008, BOTTOM: -0.062, FLOOR: -0.080,
  D: [-0.030, 0.000], /* 판 홈 왼쪽·위·아래 여백 같게 5.7cm (형 2026-12-07) */ WELL: 0.103, R: 0.096, DS: 0.85, /* 판·홈·픽업 85% (형 2026-12-07: 기기에 비해 CD가 너무 큼) — 메쉬는 그대로, 그릴 때 줄임 (CD 2는 원래 크기 메쉬를 씀) */ DISC_Z: -0.0034,
  KNOB: [9, 9], KNOB_R: 0.030, KNOB_Z: 0.018,                                            // 앞면 손잡이는 모양만
  BTN_Y: -0.115, /* 글자 자리로 7mm 뒤로 (형 2026-11-29) */ BTN_X: [0.050, 0.083, 0.116, 0.149], BTN_R: 0.0095, BTN_Z: 0.003,     // ◀◀  ▶❚❚  ■  ▶▶ (윗면 앞쪽 오른쪽)
  DISP: [0.039, -0.0465, 0.119, -0.0215],                                               // 앞면 화면: x0, z0, x1, z1 — 은색 앞면 안에 떠 있는 검은 창 (형 2026-11-29: 참고 사진 Audionet처럼)
  LBLV: [0.128, -0.0150, 0.168, -0.0108], // VOLUME: 노브 바로 위 (형 2026-11-29)
  LBL: [-0.168, -0.0212, -0.064, -0.0160], /* 4mm 내리고 4mm 왼쪽 (형 2026-11-29) */ /* 몸체 앞면 왼쪽 위(유리 아래 금속 면) — 형 2026-11-29: 유리 옆면 말고 기계에 */ LBLT: [0.035, -0.1395, 0.165, -0.1315], // 정면 유리 띠 왼쪽 = COMPACT DISC TRANSPORT(검정) · 윗판 버튼 앞 = REW·PLAY·STOP·FF(흰색 실크) (형 2026-11-29)                                                // COMPACT DISC TRANSPORT: 정면 맨 위 유리 단면(8mm 띠)에 실크 인쇄 (형 2026-11-29) — 오른쪽 끝 = 노브 오른쪽 끝 · x0, z0, x1, z1                                                 // 앞면 화면: x0, z0, x1, z1
  FKNOB: [0.148, -0.032], FKNOB_R: 0.016,
  PWR: [-0.150, -0.040], LBLP: [-0.165, -0.0545, -0.135, -0.0500],   // 앞면 왼쪽 전원 단추 · POWER 글자 (형 2026-12-01)
  SLOT: [0.031, -0.013, 0.090, 0.013], SLOT_D: 0.016,   // 판 밑 픽업 창 (판 가운데 기준 x0, y0, x1, y1 · 깊이) — 형 2026-12-01: 판 없을 때 픽업 구조가 보이게
};
const BLACK = [0.012, 0.012, 0.013], CHROME = [0.62, 0.63, 0.66];
const RX90 = (() => { const m = G.ident(); m[5] = 0; m[6] = 1; m[9] = -1; m[10] = 0; return m; })();   // +z -> -y (앞을 보게)
/* CD 케이스 바닥 (형 2026-12-06: LP 바닥 재킷처럼) — base.jacket(재킷 상자 ±0.157)을 12.5cm로 줄여 앨범 그림을 윗면에 */
/* 쥬얼케이스 (형 2026-12-07 '이게 최선이니'): 실제 층대로 — 검은 안쪽 트레이 + 속지(표지) 는 불투명,
   바깥 껍데기·뚜껑·경첩 줄무늬는 투명 플라스틱 = 반사만 더함(caseClear). 예전엔 테두리를 불투명 회색으로 그려 흰 틀처럼 보였음 */
const caseOn = (base, st) => st.jacket && base.jkOn && base.jacket;
const SCm = (sx, sy, sz) => { const q = G.ident(); q[0] = sx; q[5] = sy; q[10] = sz; return q; };
const caseP = (x, floorZ, ks = CD.R * CD.DS / 0.060) => G.chain(G.T(x.length ? x[0] : x, x.length ? x[1] : -0.03, floorZ + 0.0002), G.Rz(0.30), SCm(ks, ks, ks));   /* ks: 판 크기에 맞춘 배율 — CD 1은 1.6배, CD 2는 실제 크기 (형 2026-12-07) */   /* 스케일 (형 2026-12-06): 3D 속 CD는 지름 19cm(실제 12cm의 1.6배) — 케이스도 같은 배율 */
const sleeveM = (P) => G.chain(P, SCm(0.142 / 0.314, 0.125 / 0.314, 3.3));   /* 쥬얼케이스 크기 종이 슬리브 (142×125mm, 두께 약 10mm) */
export function caseItems(base, cm, st, x, floorZ, ks) {
  if (!caseOn(base, st)) return [];
  const off = [0, 0, 0], dig = st.cdCase === 'digipak', obi = st.cdCase === 'obi', P = caseP(x, floorZ, ks);
  if (dig) { const k = 0.125 / 0.314; return [[base.jacket, G.chain(P, SCm(k, k, 2.0)), [0.5, 0.5, 0.5], 0.5, 0, 9, off]]; }   /* 종이 디지팩 */
  if (st.cdCase === 'sleeve') return [[base.jacket, sleeveM(P), [0.5, 0.5, 0.5], 0.6, 0, 9, off]];   /* 종이 슬리브: 일단 표지로 그리고, caseClear에서 같은 자리에 슬리브 그림을 덧그림 */
  /* 형 12/19 '알려준 사이트 참조하라니까' (X 영상 7~11초): 통째로 투명한 케이스, 둥근 모서리, 하얗게 빛나는 모서리 선, 등에는 제목 종이, 속은 검은 받침 + 판 + 네 귀퉁이 고리 */
  const cover = st.cdIn !== 'disc' /* 형 12/19 'CD는 CDP 안에 들어가 있잖아': 케이스엔 표지 */, out = [[cm.jTray, P, [0.012, 0.012, 0.013], 0.40, 0, 0, off, [0.35, 0.4]], [cm.jDent, P, [0.012, 0.012, 0.013], 0.40, 0, 0, off, [0.35, 0.4]], [cm.jPaper, P, [0.50, 0.49, 0.46], 0.8, 0, 0, off]];
  if (cover) out.push([base.jacket, G.chain(P, G.T(0.0070, 0, 0.0079), SCm(0.1240 / 0.314, 0.1212 / 0.314, 0.36)), [0.5, 0.5, 0.5], 0.5, 0, 9, off]);
  else out.push([cm.jDisc, G.chain(P, G.T(0.0069, 0, 0.0034), SCm(0.1190 / 0.314, 0.1190 / 0.314, 1)), [0.5, 0.5, 0.5], 0.5, 0, 9, off], [cm.jDiscE, P, [0.55, 0.56, 0.58], 0.25, 0, 0, off, [0.6, 0.8]], [cm.jHub, P, [0.009, 0.009, 0.010], 0.62, 0, 0, off, [0.05, 0.12]]);   /* 네 귀퉁이는 고리가 아니라 받침판이 살짝 눌린 사출 자국 = jDent (형 12/19) */
  if (obi) out.push([cm.obiW, P, [0.82, 0.81, 0.78], 0.7, 0, 0, off], [cm.obiR, P, [0.55, 0.03, 0.04], 0.6, 0, 0, off]);
  return out;
}
/* 투명 플라스틱: 색 없이 반사만 더함 (CD 윗판 유리와 같은 방식) — 불투명 그림 다 그린 뒤 부름 */
export function caseClear(gl, base, cm, st, x, floorZ, common, sleeveTex, ks, spineTex) {
  if (!caseOn(base, st) || st.cdCase === 'digipak') return;
  const P = caseP(x, floorZ, ks), u = base.std.u; gl.useProgram(base.std.p); common(u);
  if (st.cdCase === 'sleeve') {   /* 종이 슬리브 (형 2026-12-07 Esoteric 사진): 같은 상자에 슬리브 그림을 다시 그림 (깊이 같음 → LEQUAL) */
    if (!sleeveTex) return;
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, sleeveTex); gl.uniform1i(u.uJk, 7); gl.activeTexture(gl.TEXTURE0);
    gl.uniformMatrix4fv(u.uM, false, sleeveM(P)); gl.uniform3fv(u.uCol, [0.5, 0.5, 0.5]); gl.uniform3fv(u.uEmis, [0, 0, 0]); gl.uniform1f(u.uRough, 0.6); gl.uniform1f(u.uMetal, 0); gl.uniform1i(u.uMode, 9); gl.uniform1f(u.uCoat, 0); gl.uniform1f(u.uAmb, 0);
    gl.depthFunc(gl.LEQUAL); gl.bindVertexArray(base.jacket.vao); gl.drawArrays(gl.TRIANGLES, 0, base.jacket.count); gl.depthFunc(gl.LESS);
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, base.tex.jk); gl.activeTexture(gl.TEXTURE0); return;
  }
  if (spineTex) {   /* 등 종이: 표지 색 + 제목 */
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, spineTex); gl.uniform1i(u.uJk, 7); gl.activeTexture(gl.TEXTURE0);
    gl.uniformMatrix4fv(u.uM, false, G.chain(P, G.T(-0.0630, 0, 0.0068), SCm(0.0124 / 0.314, 0.1206 / 0.314, 0.36))); gl.uniform3fv(u.uCol, [0.5, 0.5, 0.5]); gl.uniform3fv(u.uEmis, [0, 0, 0]); gl.uniform1f(u.uRough, 0.6); gl.uniform1f(u.uMetal, 0); gl.uniform1i(u.uMode, 9); gl.uniform1f(u.uCoat, 0); gl.uniform1f(u.uAmb, 0);
    gl.bindVertexArray(base.jacket.vao); gl.drawArrays(gl.TRIANGLES, 0, base.jacket.count);
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, base.tex.jk); gl.activeTexture(gl.TEXTURE0);
  }
  if (st.toon) return;
  gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false);   /* 아래에서 위로: 바닥 벽, 뚜껑 벽, 뚜껑 윗면, 빛나는 모서리 선 */
  for (const [mesh, col, amb, eg, rf] of JW) {
    gl.uniformMatrix4fv(u.uM, false, P); gl.uniform3fv(u.uCol, col); gl.uniform3fv(u.uEmis, [0, 0, 0]);
    gl.uniform1f(u.uRough, rf); gl.uniform1f(u.uMetal, eg); gl.uniform1i(u.uMode, 41); gl.uniform1f(u.uCoat, 0); gl.uniform1f(u.uAmb, amb);
    gl.bindVertexArray(cm[mesh].vao); gl.drawArrays(gl.TRIANGLES, 0, cm[mesh].count);
  }
  gl.depthMask(true); gl.disable(gl.BLEND); return;
  gl.enable(gl.BLEND); gl.blendFunc(gl.CONSTANT_COLOR, gl.ONE); gl.depthMask(false);   /* 반사 세기: 뚜껑 윗면은 약하게(표지가 바래지 않게), 모서리·줄무늬는 또렷하게 */
  for (const [mesh, col, ro, k] of [[cm.caseShell, [0.004, 0.004, 0.005], 0.03, 0.16], [cm.caseRim, [0.030, 0.031, 0.034], 0.05, 1.0]]) {
    gl.blendColor(k, k, k, 1);
    gl.uniformMatrix4fv(u.uM, false, P); gl.uniform3fv(u.uCol, col); gl.uniform3fv(u.uEmis, [0, 0, 0]);
    gl.uniform1f(u.uRough, ro); gl.uniform1f(u.uMetal, 0); gl.uniform1i(u.uMode, 0); gl.uniform1f(u.uCoat, 1.0); gl.uniform1f(u.uAmb, 0.2);
    gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
  }
  gl.depthMask(true); gl.disable(gl.BLEND);
}
const JW = [['jWallB', [0.80, 0.81, 0.82], 0.50, 0.5, 1], ['jWallL', [0.92, 0.93, 0.94], 0.42, 0.8, 1], ['jLid', [0.5, 0.5, 0.5], 0, 0.3, 0.55], ['jLine2', [1, 1, 1], 0.34, 0.6, 1], ['jLine', [1.3, 1.3, 1.3], 0.86, 1, 1]];   /* 면, 색, 진하기, 빛 모음, 반사 */
/* 둥근 네모 둘레를 따라 두 단면(안쪽으로 들어간 거리, 높이)을 잇는 띠 */
function ringStrip(x0, y0, x1, y1, rad, pairs, n = 7) {
  const at = (d) => { const r = Math.max(rad - d, 0.0002), o = []; for (const [cx, cy, a0] of [[x1 - d - r, y1 - d - r, 0], [x0 + d + r, y1 - d - r, 0.5], [x0 + d + r, y0 + d + r, 1], [x1 - d - r, y0 + d + r, 1.5]]) for (let i = 0; i <= n; i++) { const a = (a0 + 0.5 * i / n) * Math.PI; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a), Math.cos(a), Math.sin(a)]); } return o; };
  const v = []; for (const [d0, z0, d1, z1] of pairs) { const A = at(d0), B = at(d1), L = Math.hypot(d1 - d0, z1 - z0) || 1, h = (z1 - z0) / L, u = (d1 - d0) / L; for (let i = 0; i < A.length; i++) { const k = (i + 1) % A.length, q = (p, z) => [p[0], p[1], z, p[2] * h, p[3] * h, u]; v.push(...q(A[i], z0), ...q(A[k], z0), ...q(B[k], z1), ...q(A[i], z0), ...q(B[k], z1), ...q(B[i], z1)); } }
  return new Float32Array(v);
}
export const CD_FIN = {
  steel: { col: [0.60, 0.61, 0.63], rough: 0.30, metal: 1, mode: 6, btn: [0.46, 0.47, 0.49], knob: [0.62, 0.63, 0.65] },
  black: { col: [0.018, 0.018, 0.020], rough: 0.38, metal: 0.6, mode: 6, btn: [0.05, 0.05, 0.055], knob: [0.10, 0.10, 0.11] },
  white: { col: [0.86, 0.86, 0.85], rough: 0.75, metal: 0, mode: 0, btn: [0.70, 0.70, 0.69], bmetal: 0, knob: [0.84, 0.84, 0.83] }, /* 무광 흰색 (형 2026-11-29: 은색·검정·무광 흰색) */
};

export const CD_FS = PRE + `
in vec3 vP, vN, vO; out vec4 o;
uniform sampler2D uTex; uniform vec4 uMonoA; uniform vec3 uMonoB; /* 한 색 모드 (형 2026-12-07): 인쇄 = 그 색의 명암만, 반사 테 = 그 색 */ uniform vec4 uInk; uniform int uKind; uniform vec4 uRect; uniform float uGlow; uniform int uPr; /* 인쇄면 (형 2026-12-06): 0 표지 1 은색+글자 2 흰색+글자 3 골드+글자 */ uniform float uTl; /* 기울어진 판 (CD 4): 거울 테가 위 조명을 정면으로 비춰 하얗게 날아가지 않게 */ uniform float uSmear; /* 돌 때 번짐 각도 (형 2026-11-29: 버벅임 대신 모션) */
/* 골드 CD = 황금 LP와 같은 금속 결 (형 12/20 '이 질감 CD 골드에도'): 동심원 골에 빛이 부채꼴로 퍼짐. 식은 vinyl/shaders.js 의 auTone·auFan 과 같음 */
vec3 auTone(float w, vec3 g) { vec3 d = g * vec3(0.20, 0.145, 0.10), h = vec3(0.92, 0.53, 0.175); return mix(mix(d, g, smoothstep(0.0, 0.55, w)), h, smoothstep(0.50, 1.25, w)); }
float auFan(vec3 T, vec3 H, vec3 N, float s) { vec3 h = H - N * dot(N, H); float th = dot(T, h) / sqrt(dot(h, h) + 0.004); return exp(-th * th / (2.0 * s * s)); }
vec3 auCD(vec3 N, vec3 V, float r, vec3 T, float px) {
  vec3 g = vec3(0.56, 0.225, 0.026), Hn = normalize(vec3(0.53, -0.85, 0.0) * 0.55 + vec3(0.0, 0.0, 1.0)), H1 = normalize(L1 + V), h1 = H1 - N * dot(N, H1), k1 = cross(N, h1);
  float sh = mix(shadow(vP, N), 1.0, uDark), kk = 0.35 + 0.65 * sh, fine = 1.0 - smoothstep(0.9e-4, 4e-4, px);
  float ce = r / 0.0058, cf = fract(ce), gl = (1.0 - smoothstep(0.0, 0.00016 + px, abs(cf - 0.25 - 0.5 * hash(vec2(floor(ce), 7.0))) * 0.0058)) * step(0.0385, r) * step(r, 0.0925);   /* 곡 사이 가는 줄 */
  float ri = 1.0 + fine * 0.16 * (hash(vec2(floor(r / 1.5e-4), 3.0)) - 0.5) + 0.10 * sin(r * 2600.0) * fine + 0.42 * gl;
  float w = 0.13 + 0.80 * auFan(T, H1, N, 0.24) * kk + 0.36 * auFan(T, H1, N, 0.08) * kk + 0.30 * auFan(T, Hn, N, 0.13)
    + 0.34 * auFan(T, N + h1 * 0.45 + k1 * 0.90, N, 0.16) * kk + 0.20 * auFan(T, N + h1 * 0.78 - k1 * 0.62, N, 0.09) * kk + 0.13 * auFan(T, N - h1 * 0.12 + k1, N, 0.07);
  if (r < 0.0365 || r > 0.0938) w = 0.24 + 0.62 * w;   /* 안쪽·바깥 테: 골 없는 매끈한 금 */
  float ed = 1.0 - smoothstep(0.0, 0.00035 + px, min(abs(r - 0.0365), abs(r - 0.0938))); w *= ri * (1.0 - 0.35 * ed);
  w = 0.17 + 0.92 * w; g = vec3(0.58, 0.262, 0.040); return auTone(w, g) * (0.62 + 0.38 * sh); }   /* CD는 작고 기울어 보여 짙은 쪽이 주황으로 몰림 → 조금 밝고 노란 금 */
void mainK() {
  vec3 N = normalize(vN), V = normalize(uEye - vP), c, rgE = vec3(0.0); float kE = 1.0, auW = fwidth(length(vO.xy)) * 0.8;
  vec2 auA = dFdx(vO.xy), auB = dFdy(vO.xy); vec3 auPx = dFdx(vP), auPy = dFdy(vP); float auD = auA.x * auB.y - auA.y * auB.x;
  if (uKind == 4) {                                   // LED 둘레 번짐: 가운데서 가우시안으로 퍼짐 (더하기)
    float r = length(vO.xy - vec2(0.011, 0.0)); float g = exp(-r * r / (2.0 * 0.0022 * 0.0022)); if (g < 0.003) discard; o = vec4(uInk.rgb * g * uInk.a, 1.0); return;
  }
  if (uKind == 3) {                                   // 윗판 유리 실크 (x, y) — 뒤집기 섞기용: 색 = 글자 세기
    vec2 uv = vec2((vO.x - uRect.x) / (uRect.z - uRect.x), (vO.y - uRect.y) / (uRect.w - uRect.y)); float a = texture(uTex, uv).a; if (a < 0.02) discard; o = vec4(vec3(a * uInk.a), 1.0); return;
  }
  if (uKind == 5) {                                   // 뒷면 인쇄 (뒤에서 볼 때 왼쪽 = +x)
    vec2 uv = vec2((uRect.z - vO.x) / (uRect.z - uRect.x), (uRect.w - vO.z) / (uRect.w - uRect.y)); float a = texture(uTex, vec2(uv.x, 1.0 - uv.y)).a; if (a < 0.02) discard; o = vec4(uInk.rgb, a * uInk.a); return;
  }
  if (uKind == 2) {                                   // 윗판 유리 실크 인쇄 글자
    vec2 uv = vec2((vO.x - uRect.x) / (uRect.z - uRect.x), (vO.z - uRect.y) / (uRect.w - uRect.y)); float a = texture(uTex, uv).a; if (a < 0.02) discard; o = vec4(uInk.rgb, a * uInk.a); return; /* 정면 유리 띠 (x, z) */
  }
  if (uKind == 0) {                                   // the disc, label side up
    float r = length(vO.xy), pw = max(auW, 1e-6), kP = smoothstep(0.0365 - pw, 0.0365 + pw, r) * (1.0 - smoothstep(0.0938 - pw, 0.0938 + pw, r));   /* 인쇄면이 덮은 비율: 경계 한두 점을 섞어 계단을 없앰 (형 12/21 윈도우 '모서리깨짐') */
    if (r < 0.0269) { c = shade(vP, N, vec3(0.025), 0.10, 0.0, 1.0); }            // clear hub
    else if (uPr == 3 && uMonoA.a < 0.5) {
      vec2 ro = normalize(vO.xy), to = vec2(-ro.y, ro.x); vec3 T = abs(auD) > 1e-12 ? normalize(((to.x * auB.y - to.y * auB.x) / auD) * auPx + ((auA.x * to.y - auA.y * to.x) / auD) * auPy) : vec3(1.0, 0.0, 0.0);
      vec3 mt = vec3(0.92, 0.50, 0.12); c = auCD(N, V, r, T, length(auA) + length(auB));
      if (uDark > 0.001) c = c * (1.0 - 0.72 * uDark) + ampLight(vP, N, V, mt * 0.5, mt * 0.25, 0.40) + lampLight(vP, N, V, mt * 0.5, mt * 0.25, 0.40);
    }
    else { if (kP < 0.999) {                                           // mirror rings catch a rainbow
      float h = fract(dot(V, N) * 2.2 + r * 23.75 + atan(vO.y, vO.x) * 0.16);
      vec3 rb = 0.5 + 0.5 * cos(6.2832 * (h + vec3(0.0, 0.33, 0.67)));
      c = shade(vP, N, uMonoA.a > 0.5 ? pow(uMonoB, vec3(2.2)) * 0.85 : uPr == 3 ? mix(vec3(0.95, 0.70, 0.32), rb, 0.12) : mix(vec3(0.78), rb, 0.45), 0.16, 1.0, 1.0);   /* 골드 CD는 반사면도 금색 */
      if (uTl > 0.5 && uDark < 0.5) c = (uMonoA.a > 0.5 ? pow(uMonoB, vec3(2.2)) * 0.85 : mix(vec3(0.62), rb, 0.20)) * (0.07 + 0.22 * max(dot(N, L1), 0.0) * (0.4 + 0.6 * shadow(vP, N)));
    rgE = tone(c); } if (kP > 0.001) { kE = kP;                                    // printed artwork under varnish
      vec4 lab4 = vec4(0.0); float wsum = 0.0, jt = hash(gl_FragCoord.xy); for (int k = 0; k < 24; k++) { float tk = (float(k) + jt) / 24.0 - 0.5, wk = exp(-tk * tk / 0.045), a = uSmear * tk, /* 가우시안 무게 (형 2026-11-29): 번짐 양끝이 부드럽게 사라짐 */ ca = cos(a), sa = sin(a); vec2 q = vec2(ca * vO.x - sa * vO.y, sa * vO.x + ca * vO.y); lab4 += texture(uTex, q / 0.192 + 0.5) * wk; wsum += wk; } lab4 /= wsum; vec3 lab = lab4.rgb; if (uMonoA.a > 0.5) lab = mix(uMonoA.rgb, uMonoB, dot(lab, vec3(0.299, 0.587, 0.114))); /* 24번 + 칸마다 어긋나게: 겹쳐 찍힌 글자 자국 없이 */
      if (uPr > 0) {   /* 은색·골드 = 반사면 위에 글자만, 흰색 = 무광 흰 인쇄 위에 글자 (형 2026-12-06) */
        float h = fract(dot(V, N) * 2.2 + r * 23.75 + atan(vO.y, vO.x) * 0.16); vec3 rb = 0.5 + 0.5 * cos(6.2832 * (h + vec3(0.0, 0.33, 0.67)));
        vec3 mt = uPr == 3 ? mix(vec3(0.92, 0.58, 0.16), rb, 0.08) : mix(vec3(0.82), rb, 0.30);   /* 골드는 채도 있게 */ vec3 base;
        if (uPr == 2) base = shade(vP, N, vec3(0.80, 0.80, 0.79), 0.55, 0.0, 1.0);
        else {   /* 금속 인쇄면 (형 2026-12-07 '이미지는 이쁜데 실제로는 안 이뻐'): 고르게 밝히던 것 빼고, 동심원 결이 만드는 빛줄기(나비 모양) — 조명 따라 움직이는 띠 */
          vec2 ro = normalize(vO.xy), to = vec2(-ro.y, ro.x); vec2 a2 = dFdx(vO.xy), b2 = dFdy(vO.xy); float det = a2.x * b2.y - a2.y * b2.x;
          vec3 T = abs(det) > 1e-12 ? normalize(((to.x * b2.y - to.y * b2.x) / det) * dFdx(vP) + ((a2.x * to.y - a2.y * to.x) / det) * dFdy(vP)) : vec3(1.0, 0.0, 0.0);
          float st = 0.0; vec3 Ls[2] = vec3[2](L1, L3); for (int i = 0; i < 2; i++) { vec3 H = normalize(Ls[i] + V); float th = dot(T, H); st += pow(max(1.0 - th * th, 0.0), 90.0) * (i == 0 ? 1.0 : 0.45); }
          float sh2 = shadow(vP, N), ndl = max(dot(N, L1), 0.0) * (0.4 + 0.6 * sh2), rg = 1.0 + 0.07 * sin(r * 2600.0);   /* 위 큰 조명을 거울처럼 그대로 비추면 하얗게 날아감 → 금속 색은 중간 밝기로 두고 밝은 건 빛줄기만 */
          base = mt * rg * (0.09 + 0.20 * ndl) + env(reflect(-V, N), 0.35) * mt * 0.05 + mt * st * (0.35 + 0.65 * sh2) * 2.2;
          if (uDark > 0.001) base = base * (1.0 - uDark) + ampLight(vP, N, V, mt * 0.5, mt * 0.25, 0.40) + lampLight(vP, N, V, mt * 0.5, mt * 0.25, 0.40);
        }   /* 인쇄 밑 반사면은 살짝 무광 — 어두운 방을 그대로 비춰 까매지지 않게 (실제 CD 인쇄면 은색처럼 밝게) */
        c = mix(base, shade(vP, N, vec3(0.012), 0.5, 0.0, 1.0), clamp(lab4.a, 0.0, 1.0));
        if (uPr == 4) { float ia = clamp(lab4.a, 0.0, 1.0); vec3 ink = pow(clamp(lab4.rgb / max(ia, 0.004), 0.0, 1.0), vec3(2.2)); c = mix(base, shade(vP, N, ink * 0.70, 0.5, 0.0, 1.0), ia); }   /* 색 잉크 (형 2026-12-07): 미리 곱한 알파라 가장자리 검은 테 없음 */
      } else {
      gCoat = 0.45; gAmb = 0.35;
      o = vec4(lab * mix(0.45, 1.0, shadow(vP, N)), 1.0);
      if (uDark > 0.001) { gCoat = 0.0; gAmb = 0.9; gPic = 1.0; o.rgb = mix(o.rgb, tone(shade(vP, N, pow(lab, vec3(2.2)), 0.6, 0.0, 1.0)), clamp(uDark / 0.9, 0.0, 1.0)); }   /* 무드: LP 라벨처럼 스탠드·진공관 빛을 받음 (형 12/12) */
      o.rgb = mix(rgE, o.rgb, kE); return; /* 앨범 그림 원본 색 그대로, 그림자 자리만 어둡게 (형 2026-11-29) */
    }
    } }
  } else {                                            // front display behind dark glass
    vec2 uv = vec2((vO.x - uRect.x) / (uRect.z - uRect.x), (vO.z - uRect.y) / (uRect.w - uRect.y));
    vec3 e = texture(uTex, uv, -1.0).rgb; /* 한 단계 선명한 글자 (형 2026-11-29) */
    gCoat = 0.25; /* 앞 유리 반사 줄임: 글자 위 뿌연 막 없앰 */
    c = shade(vP, N, vec3(0.003), 0.08, 0.0, 1.0) + e * uGlow;
  }
  o = vec4(mix(rgE, tone(c), kE), 1.0);
}
void main() { preL(vP, normalize(vN)); mainK(); /* 선만 (형 2026-12-01): 인쇄 글자는 흰색, 화면·그림·불빛은 바탕색 — 글자는 보이게 */
  if (uToon > 1.5) {
    if (uKind == 2 || uKind == 5) o.rgb = vec3(0.92);
    else if (uKind == 1) o.rgb = mix(vec3(0.168), vec3(0.92), smoothstep(0.22, 0.5, dot(o.rgb, vec3(0.299, 0.587, 0.114)))); /* 표시창: 글자만 흰색 (형 2026-12-01) */
    else if (false) o.rgb = vec3(0.168) + (1.0 - dot(o.rgb, vec3(0.299, 0.587, 0.114))) * vec3(0.9);
    else if (uKind == 4) o = vec4(0.0);
    else if (uKind == 0) { float r = length(vO.xy), an = atan(vO.y, vO.x), s = max(uSmear * 0.3, 1e-3), ln = vO.x > 0.0 && abs(vO.y) < fwidth(vO.y) * 1.1 ? 1.0 : 0.0, on = step(0.0365, r) * step(r, 0.0938) /* 라벨 끝 → 판 가장자리 한 줄: 판이 도는 게 보이게, 돌 땐 뒤로 옅게 번짐 (형 2026-12-04: LP처럼) */; o.rgb = mix(vec3(0.168), vec3(0.92), on * max(ln, 0.28 * smoothstep(0.05, 0.4, uSmear) * exp(-an * an / (2.0 * s * s)))); }
    else if (!(uKind == 3)) o.rgb = vec3(0.168);
  }
}`;

// flat top plate with a round well cut out (star-shaped from the well centre)
function plateWithHole(x0, y0, x1, y1, z, cx, cy, R, n = 192) {
  const ang = [];
  for (let i = 0; i < n; i++) ang.push(i / n * 2 * Math.PI);
  for (const [x, y] of [[x1, y1], [x0, y1], [x0, y0], [x1, y0]]) { let a = Math.atan2(y - cy, x - cx); if (a < 0) a += 2 * Math.PI; ang.push(a); }
  ang.sort((a, b) => a - b);
  const edge = (a) => { const c = Math.cos(a), s = Math.sin(a); let t = 1e9;
    if (c > 1e-9) t = Math.min(t, (x1 - cx) / c); if (c < -1e-9) t = Math.min(t, (x0 - cx) / c);
    if (s > 1e-9) t = Math.min(t, (y1 - cy) / s); if (s < -1e-9) t = Math.min(t, (y0 - cy) / s);
    return [cx + t * c, cy + t * s]; };
  const v = [], up = [0, 0, 1];
  for (let i = 0; i < ang.length; i++) {
    const a = ang[i], b = ang[(i + 1) % ang.length];
    const ci = [cx + R * Math.cos(a), cy + R * Math.sin(a), z], cj = [cx + R * Math.cos(b), cy + R * Math.sin(b), z];
    const ei = [...edge(a), z], ej = [...edge(b), z];
    v.push(...ci, ...up, ...ei, ...up, ...ej, ...up, ...ci, ...up, ...ej, ...up, ...cj, ...up);
  }
  return new Float32Array(v);
}
// box without top and bottom faces (side walls only)
function walls(x0, y0, z0, x1, y1, z1) {
  const b = G.box(x0, y0, z0, x1, y1, z1), out = [];
  for (let i = 0; i < b.length; i += 18) if (Math.abs(b[i + 5]) < 0.5) for (let k = 0; k < 18; k++) out.push(b[i + k]);
  return new Float32Array(out);
}
// flat triangles (icons engraved on button tops)
const flat = (z, ...pts) => new Float32Array(pts.flatMap(([x, y]) => [x, y, z, 0, 0, 1]));
// vertical quad facing -y (the display glass)
function frontQuad(x0, z0, x1, z1, y) {
  const n = [0, -1, 0], A = [x0, y, z0], B = [x1, y, z0], C = [x1, y, z1], D = [x0, y, z1];
  return new Float32Array([...A, ...n, ...B, ...n, ...C, ...n, ...A, ...n, ...C, ...n, ...D, ...n]);
}

// 바닥판: 둥근 판에서 네모 창만 뚫음 (세로 띠로 나눠 창 가장자리는 정확히) — 판 가운데 기준 좌표
function floorWithSlot(R, z, sl, n = 256) {
  const xs = []; for (let i = 0; i <= n; i++) xs.push(-R + 2 * R * i / n); xs.push(sl[0], sl[2]); xs.sort((a, b) => a - b);
  const v = [], up = [0, 0, 1], q = (a, b, c, d) => v.push(...a, ...up, ...b, ...up, ...c, ...up, ...a, ...up, ...c, ...up, ...d, ...up), H = (x) => Math.sqrt(Math.max(0, R * R - x * x));
  for (let i = 0; i < xs.length - 1; i++) { const a = xs[i], b = xs[i + 1]; if (b - a < 1e-7) continue; const m = (a + b) / 2, ha = H(a), hb = H(b);
    const spans = m > sl[0] && m < sl[2] ? [[-1, sl[1]], [sl[3], 1]] : [[-1, 1]];
    for (const [y0, y1] of spans) { const A0 = y0 === -1 ? -ha : y0, B0 = y0 === -1 ? -hb : y0, A1 = y1 === 1 ? ha : y1, B1 = y1 === 1 ? hb : y1; q([a, A0, z], [b, B0, z], [b, B1, z], [a, A1, z]); } }
  return new Float32Array(v);
}
// 위 평면을 뺀 상자 (속이 보이는 창 밑으로 몸체 윗면이 덮지 않게)
function noTop(d, z) { const o = []; for (let i = 0; i < d.length; i += 18) { let top = true; for (let k = 0; k < 3; k++) if (d[i + k * 6 + 5] < 0.999 || Math.abs(d[i + k * 6 + 2] - z) > 1e-6) top = false; if (!top) for (let k = 0; k < 18; k++) o.push(d[i + k]); } return new Float32Array(o); }
function topQuad(x0, y0, x1, y1, z) {
  const n = [0, 0, 1], A = [x0, y0, z], B = [x1, y0, z], C = [x1, y1, z], D = [x0, y1, z];
  return new Float32Array([...A, ...n, ...B, ...n, ...C, ...n, ...A, ...n, ...C, ...n, ...D, ...n]);
}

// 뒤판 부품: 축(+z)으로 만든 모양을 뒤쪽(+y)을 보게 돌려 (x, y, z) 자리에 놓음 (카세트와 같은 방식)
function toBack(d, x, y, z) { const o = new Float32Array(d.length); for (let i = 0; i < d.length; i += 6) { o[i] = d[i] + x; o[i + 1] = d[i + 2] + y; o[i + 2] = -d[i + 1] + z; o[i + 3] = d[i + 3]; o[i + 4] = d[i + 5]; o[i + 5] = -d[i + 4]; } return o; }
export class CdRenderer {
  constructor(base) {
    this.base = base; const gl = this.gl = base.gl;
    this.prog = G.program(gl, STD_VS, CD_FS); this.popR = new PopRoom(gl, CD.FLOOR, { fx: CD.X1, fy: CD.Y1, ph: { x: 0.255, y: 0.04, r: 0.5 } });   /* 형 12/16 CD 무드 = 컬러 방 */
    this.CD = CD;   /* CD 2가 픽업을 빌려 씀 */
    const m = (d) => G.mesh(gl, d), L = G.lathe, at = (d, x, y, z = 0) => [d, [x, y, z]], [dx, dy] = CD.D;
    const foot = L([[0, CD.FLOOR], [0.022, CD.FLOOR], [0.024, CD.FLOOR + 0.002], [0.024, CD.BOTTOM - 0.001], [0.020, CD.BOTTOM + 0.001], [0, CD.BOTTOM + 0.001]], 32);
    const btn = L([[0, CD.BODY_TOP + 0.0001], [CD.BTN_R, CD.BODY_TOP + 0.0001], [CD.BTN_R, CD.BTN_Z - 0.0006], [CD.BTN_R - 0.0008, CD.BTN_Z], [0, CD.BTN_Z]], 40); /* 버튼은 유리 밑 스틸 면에 앉고, 유리 구멍을 뚫고 올라옴 (형 2026-11-29) */
    const HOLE = CD.BTN_R + 0.0008, holeWall = L([[HOLE, CD.TOP], [HOLE, CD.BODY_TOP + 0.0002]], 40), holeCap = L([[0, CD.TOP + 0.00003], [HOLE, CD.TOP + 0.00003]], 40);
    const zi = CD.BTN_Z + 0.00005, s = 0.0034, [b0, b1, b2, b3] = CD.BTN_X, y = CD.BTN_Y;
    this.m = {
      floor: m(G.box(-60, -60, CD.FLOOR - 0.02, 60, 60, CD.FLOOR)),
      feet: m(G.merge(at(foot, CD.X0 + 0.045, CD.Y0 + 0.04), at(foot, CD.X1 - 0.045, CD.Y0 + 0.04), at(foot, CD.X0 + 0.045, CD.Y1 - 0.04), at(foot, CD.X1 - 0.045, CD.Y1 - 0.04))),
      body: m(noTop(G.rbox(CD.X0, CD.Y0, CD.X1, CD.Y1, CD.BOTTOM, CD.BODY_TOP, 0.0008, 0.0004), CD.BODY_TOP)), /* 윗면은 스틸 판·바닥판이 덮음 → 빼서 픽업 창 속이 보이게 */ /* 몸체도 유리판처럼 각지게 (형 2026-11-29: 아래는 둥글고 위는 각진 것) */
      plate: m(plateWithHole(CD.X0, CD.Y0, CD.X1, CD.Y1, CD.TOP, dx, dy, CD.WELL * CD.DS)),
      glassLine: m(walls(CD.X0 - 0.0002, CD.Y0 - 0.0002, CD.BODY_TOP, CD.X1 + 0.0002, CD.Y1 + 0.0002, CD.BODY_TOP + 0.0005)), /* 유리와 몸체가 닿는 곳의 가는 빛줄 (형 그림) */
      steelTop: m(plateWithHole(CD.X0, CD.Y0, CD.X1, CD.Y1, CD.BODY_TOP + 0.0001, dx, dy, CD.WELL * CD.DS)), /* 유리 아래 스틸 면 (형 2026-11-29: 헤어라인은 유리 밑에) */
      plateEdge: m(walls(CD.X0, CD.Y0, CD.BODY_TOP, CD.X1, CD.Y1, CD.TOP)), /* 유리판 = 몸체와 같은 크기로 딱 맞게 */ /* 윗판 = 유리 (형 2026-11-29): 옆 단면은 유리 모서리 */
      wellWall: m(G.merge(at(L([[CD.WELL * CD.DS, CD.TOP], [CD.WELL * CD.DS, CD.BODY_TOP + 0.0002]], 128), dx, dy))), /* 구멍 둘레도 유리 윗판의 단면 (형 2026-11-29) */
      well: m(G.merge(at(floorWithSlot(CD.WELL, CD.BODY_TOP + 0.0002, CD.SLOT), dx, dy))),
      ...(() => { // 픽업 (형 2026-12-01): 창 속에 두 줄 쇠 레일 · 그 위를 미끄러지는 검은 픽업 몸체 · 가운데 렌즈(보랏빛 코팅) · 뒤로 이어진 납작 케이블
        const [s0, t0, s1, t1] = CD.SLOT, zf = CD.BODY_TOP + 0.0002, zb = zf - CD.SLOT_D, P = (d) => G.merge(at(d, dx, dy));
        return {
          slotBox: m(P(G.merge(walls(s0, t0, zb, s1, t1, zf), G.box(s0, t0, zb - 0.001, s1, t1, zb)))),
          rails: m(P(G.merge(at(G.cylX(0.0011, s0, s1, 20), 0, t0 + 0.0040, zb + 0.0070), at(G.cylX(0.0011, s0, s1, 20), 0, t1 - 0.0040, zb + 0.0070)))),
          motor: m(P(G.merge(at(L([[0, zb], [0.014, zb], [0.014, zb + 0.009], [0, zb + 0.009]], 48), 0, 0)))), // 회전 모터 (허브 밑)
          sled: m(G.merge(G.box(-0.0070, t0 + 0.0015, zb + 0.0045, 0.0070, t1 - 0.0015, zf - 0.0035), G.box(-0.0040, t0 + 0.0025, zf - 0.0035, 0.0040, t1 - 0.0025, zf - 0.0025))), // 픽업 몸체 (판 가운데 기준 x=0에 두고 옮김)
          lensRing: m(L([[0.0022, zf - 0.0025], [0.0034, zf - 0.0025], [0.0034, zf - 0.0020], [0.0022, zf - 0.0018]], 40)),
          lens: m(L(Array.from({ length: 9 }, (_, i) => { const a = Math.PI / 2 * i / 8; return [0.0021 * Math.cos(a), zf - 0.0022 + 0.0011 * Math.sin(a)]; }), 32)),
          flex: m(G.box(0, -0.0045, zb + 0.0002, 1, 0.0045, zb + 0.0005)),  // 납작 케이블 (길이는 그릴 때 늘임)
        };
      })(),
      hub: m(G.merge(at(L([[0.027, CD.BODY_TOP + 0.0002], [0.027, CD.DISC_Z - 0.0013], [0.0076, CD.DISC_Z - 0.0013], [0.0074, CD.DISC_Z + 0.0008], [0, CD.DISC_Z + 0.0008]], 48), dx, dy))),
      disc: m(G.annulus(0.0075, CD.R, 40, 192)),
      edge: m(G.cyl(CD.R, CD.R, -0.0012, 0, 128, false)),
      puck: m(L([[0, 0], [0.036, 0], [0.0365, 0.0005], [0.0365, 0.0045], [0.036, 0.005], [0.033, 0.0058], [0.0295, 0.0075], [0.0275, 0.0095], [0.027, 0.0112], [0.0275, 0.013], [0.0295, 0.0148], [0.033, 0.0162], [0.035, 0.0168], [0.0355, 0.0172], [0.0355, 0.0205], [0.034, 0.022], [0.0145, 0.0222], [0, 0.0222]], 128)), /* 누름쇠: 허리를 오목하게 파서 손으로 잡게 (형 2026-11-29, 참고 사진 실패 모양) — 둥글게 깎아 돌아도 버벅임 없음 */
      puckCap: m(L([[0.0140, 0.02221], [0.0140, 0.0227], [0, 0.0227]], 48)),
      /* 쥬얼케이스 (형 2026-12-06 참고 사진): 14.2×12.5cm, 검은 받침 + 줄무늬 검은 경첩 + 투명 뚜껑 테두리 — 속지(앨범 표지)는 뚜껑 아래 */
      caseInsert: m(G.box(-0.0688, -0.0608, 0.0010, 0.0696, 0.0608, 0.0062)),   /* 검은 트레이 (바깥 벽에서 2mm 안쪽) */
      caseFloor: m(G.box(-0.0700, -0.0615, 0.0000, 0.0702, 0.0615, 0.0004)),
      caseShell: m(G.merge(G.box(-0.0561, -0.0625, 0, 0.0710, 0.0625, 0.0104), G.box(-0.0710, -0.0625, 0, -0.0561, -0.0610, 0.0104), G.box(-0.0710, 0.0610, 0, -0.0561, 0.0625, 0.0104))),   /* 검은 등 위는 덮지 않음 (등이 겉면). 등 앞뒤 끝은 투명 벽 (형 2026-12-07 사진) */   /* 바깥 투명 껍데기 = 뚜껑 윗면 + 네 벽 */
      caseRim: m(G.merge(G.box(-0.0710, -0.0625, 0.0098, 0.0710, -0.0617, 0.0106), G.box(-0.0710, 0.0617, 0.0098, 0.0710, 0.0625, 0.0106), G.box(0.0702, -0.0617, 0.0098, 0.0710, 0.0617, 0.0106))),   /* 뚜껑 가장자리 턱: 두꺼운 투명 모서리가 빛을 받음 */
      caseSpine: m(G.box(-0.0710, -0.0609, 0.0004, -0.0561, 0.0609, 0.0102)),
      caseEdge: m(G.merge(G.box(-0.0710, -0.0625, 0, 0.0710, -0.0611, 0.0099), G.box(-0.0710, 0.0611, 0, 0.0710, 0.0625, 0.0099), G.box(0.0696, -0.0611, 0, 0.0710, 0.0611, 0.0099))),   /* 앞·뒤·오른쪽 벽: 두꺼운 투명 플라스틱은 옆에서 보면 은빛 회색 (형 사진 2026-12-07) */   /* 형 2026-12-07: 10% 좁게 */   /* 왼쪽 검은 등 (형 참고 사진 2026-12-07): 불투명 검정 띠 */
      caseRibs: m(G.merge(...Array.from({ length: 21 }, (_, i) => G.box(-0.0707 + i * 0.00070, -0.0607, 0.0102, -0.07035 + i * 0.00070, 0.0607, 0.01045)))),   /* 등 위 가는 세로 줄무늬 */
      ...(() => { const O = [-0.0710, -0.0625, 0.0710, 0.0625], cx = 0.0069;
        return {
          jDent: m(G.merge(...[[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([sx, sy]) => { const X = cx + sx * 0.0455, Y = sy * 0.0455, R0 = 0.0096, W = 0.0016, v = [], N = 56, K = 6, q = (i, j) => { const t = j / K, rr = R0 - W * t, a = i / N * 2 * Math.PI, c = Math.cos(a), n = Math.sin(a), b = 0.55 * Math.sin(Math.PI * t), l = Math.hypot(b, 1); return [X + rr * c, Y + rr * n, 0.00503, -b * c / l, -b * n / l, 1 / l]; };   /* 높이는 그대로, 테두리 1.6mm만 안쪽으로 기운 면처럼 빛을 받음 = 얕게 눌린 자국 */
            for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) v.push(...q(i, j), ...q(i + 1, j), ...q(i + 1, j + 1), ...q(i, j), ...q(i + 1, j + 1), ...q(i, j + 1)); return new Float32Array(v); }))),
          jPaper: m(G.box(-0.0692, -0.0603, 0.0010, 0.0692, 0.0603, 0.0013)),
          jTray: m(G.merge(G.rbox(-0.0548, -0.0604, 0.0688, 0.0604, 0.0014, 0.0050, 0.0016, 0.0005))),
          jDisc: m(G.annulus(0.0165 / 0.1190 * 0.314, 0.157, 4, 160).map((v, i) => i % 6 === 2 ? 0.0036 : v)), jDiscE: m(at(L([[0.0595, 0.0058], [0.0595, 0.0070]], 160), cx, 0)),
          jHub: m(G.merge(at(L([[0.0168, 0.0055], [0.0168, 0.0069], [0.0165, 0.00705], [0.0098, 0.0071], [0.0094, 0.0078], [0.0086, 0.0080], [0.0050, 0.0074], [0, 0.0072]], 72), cx, 0), ...Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 2 * Math.PI, c = Math.cos(a), q = Math.sin(a); return G.tube([[cx + 0.0022 * c, 0.0022 * q, 0.0076], [cx + 0.0055 * c, 0.0055 * q, 0.0081], [cx + 0.0084 * c, 0.0084 * q, 0.0082]], 0.0006, 8); }))),
          jWallB: m(ringStrip(...O, 0.0022, [[0, 0.0000, 0, 0.0030]])), jWallL: m(ringStrip(...O, 0.0022, [[0, 0.0034, 0, 0.0099]])),
          jLid: m(G.rbox(-0.0704, -0.0619, 0.0704, 0.0619, 0.0100, 0.0104, 0.0018, 0.0001)),
          jLine2: m(G.merge(ringStrip(...O, 0.0022, [[0.0005, 0.0104, 0.0015, 0.0104]]), G.box(-0.0566, -0.0612, 0.0070, -0.0550, 0.0612, 0.0104))),
          jLine: m(G.merge(ringStrip(...O, 0.0022, [[0, 0.0099, 0.0005, 0.0104], [0.0015, 0.01045, 0.0018, 0.01045], [0, 0.0030, 0, 0.0034]]), G.box(-0.0568, -0.0612, 0.0103, -0.0565, 0.0612, 0.01045), G.box(-0.0552, -0.0612, 0.0103, -0.0549, 0.0612, 0.01045))),
        }; })(),
      obiW: m(G.box(-0.0712, -0.0630, 0.0104, -0.0470, 0.0630, 0.0110)),   /* 일본반 띠(오비): 흰 종이 */
      obiR: m(G.box(-0.0712, 0.0230, 0.0110, -0.0470, 0.0480, 0.0112)),   /* 띠 위 빨간 칸 */
      puckS: m(L([[0, 0], [0.0205, 0], [0.021, 0.0005], [0.021, 0.0078], [0.0200, 0.0090], [0.0185, 0.0094], [0, 0.0094]], 96)),   /* 작은 자석 누름쇠 (형 2026-12-06: 스테빌라이저 교체) */
      btnN: CD.BTN_X.map((x) => m(G.merge(at(btn, x, y)))),
      btnHole: m(G.merge(...CD.BTN_X.map((x) => at(holeWall, x, y)))), btnCap: m(G.merge(...CD.BTN_X.map((x) => at(holeCap, x, y)))), /* 유리의 버튼 구멍: 벽 + (유리 반사를 막는) 깊이 마개 */
      iconN: [m(flat(zi, [b0 - 0.0017, y], [b0 + 0.0028, y - s * 0.8], [b0 + 0.0028, y + s * 0.8], [b0 - 0.0028, y - s * 0.8], [b0 - 0.0019, y - s * 0.8], [b0 - 0.0019, y + s * 0.8], [b0 - 0.0028, y - s * 0.8], [b0 - 0.0019, y + s * 0.8], [b0 - 0.0028, y + s * 0.8])), m(flat(zi, [b1 - s * 0.95, y - s * 0.85], [b1 + 0.0002, y], [b1 - s * 0.95, y + s * 0.85], [b1 + 0.0010, y - s * 0.8], [b1 + 0.0019, y - s * 0.8], [b1 + 0.0019, y + s * 0.8], [b1 + 0.0010, y - s * 0.8], [b1 + 0.0019, y + s * 0.8], [b1 + 0.0010, y + s * 0.8],
          [b1 + 0.0026, y - s * 0.8], [b1 + 0.0035, y - s * 0.8], [b1 + 0.0035, y + s * 0.8], [b1 + 0.0026, y - s * 0.8], [b1 + 0.0035, y + s * 0.8], [b1 + 0.0026, y + s * 0.8])), m(flat(zi, [b2 - s * 0.7, y - s * 0.7], [b2 + s * 0.7, y - s * 0.7], [b2 + s * 0.7, y + s * 0.7], [b2 - s * 0.7, y - s * 0.7], [b2 + s * 0.7, y + s * 0.7], [b2 - s * 0.7, y + s * 0.7])), m(flat(zi, [b3 - 0.0028, y - s * 0.8], [b3 + 0.0017, y], [b3 - 0.0028, y + s * 0.8], [b3 + 0.0019, y - s * 0.8], [b3 + 0.0028, y - s * 0.8], [b3 + 0.0028, y + s * 0.8], [b3 + 0.0019, y - s * 0.8], [b3 + 0.0028, y + s * 0.8], [b3 + 0.0019, y + s * 0.8]))], /* 버튼마다 따로 — 누르면 그 버튼만 들어감 (형 2026-11-29) */
      knob: m(L([[0, CD.TOP], [CD.KNOB_R + 0.003, CD.TOP], [CD.KNOB_R + 0.003, CD.TOP + 0.0012], [CD.KNOB_R, CD.TOP + 0.0012], [CD.KNOB_R, CD.KNOB_Z - 0.0015], [CD.KNOB_R - 0.0015, CD.KNOB_Z], [0, CD.KNOB_Z]], 96)),
      tick: m(G.box(0.012, -0.0011, CD.KNOB_Z, 0.025, 0.0011, CD.KNOB_Z + 0.0003)),
      bezel: m(G.rbox(CD.DISP[0] - 0.003, CD.Y0 - 0.0008, CD.DISP[2] + 0.003, CD.Y0 + 0.001, CD.DISP[1] - 0.003, CD.DISP[3] + 0.003, 0.0015, 0.0004)), /* 검은 창: 사방 3mm 테두리, 몸체 끝선과는 확실히 떨어짐 */
      glass: m(frontQuad(CD.DISP[0], CD.DISP[1], CD.DISP[2], CD.DISP[3], CD.Y0 - 0.0009)),
      lbl: m(frontQuad(CD.LBL[0], CD.LBL[1], CD.LBL[2], CD.LBL[3], CD.Y0 - 0.00015)),
      lblv: m(frontQuad(CD.LBLV[0], CD.LBLV[1], CD.LBLV[2], CD.LBLV[3], CD.Y0 - 0.00015)),
      lblt: m((() => { const z = CD.TOP + 0.0001, [a, b, c, d] = CD.LBLT, n = [0, 0, 1]; return new Float32Array([a, b, z, ...n, c, b, z, ...n, c, d, z, ...n, a, b, z, ...n, c, d, z, ...n, a, d, z, ...n]); })()),
      fknob: m(L([[0, 0], [CD.FKNOB_R, 0], [CD.FKNOB_R, 0.016], [CD.FKNOB_R - 0.0015, 0.0175], [0, 0.0175]], 64)),
      fknobDot: m(G.merge(at(L([[0, 0.0175], [0.0011, 0.0175], [0.0011, 0.0180], [0.0008, 0.01815], [0, 0.01815]], 32), 0.011, 0))), /* 볼륨 노브 표시점 = 동그란 LED (형 2026-11-29: 네모 말고 동그랗게) — 돌린 만큼 돌아감 */
      fknobGlow: m(new Float32Array([0.005, -0.006, 0.0183, 0, 0, 1, 0.017, -0.006, 0.0183, 0, 0, 1, 0.017, 0.006, 0.0183, 0, 0, 1, 0.005, -0.006, 0.0183, 0, 0, 1, 0.017, 0.006, 0.0183, 0, 0, 1, 0.005, 0.006, 0.0183, 0, 0, 1])), /* LED 둘레로 은은히 퍼지는 빛 */
      seam: m(G.box(CD.X0 + 0.006, CD.Y0 - 0.0005, CD.BODY_TOP - 0.0016, CD.X1 - 0.006, CD.Y0 + 0.001, CD.BODY_TOP - 0.0008)),
      pwrBtn: m(L([[0, 0], [0.0068, 0], [0.0068, 0.0042], [0.0060, 0.0050], [0, 0.0052]], 48)), pwrLed: m(L([[0, 0.0006], [0.0011, 0.0006], [0.0011, 0], [0, 0]], 20)),   // 전원 단추 + 위 표시등
      lblp: m(frontQuad(CD.LBLP[0], CD.LBLP[1], CD.LBLP[2], CD.LBLP[3], CD.Y0 - 0.00015)),
      ...(() => { // 뒷면 (형 2026-12-01): 전원 인렛·스위치 · 디지털 출력(AES/EBU XLR·동축·광) · 아날로그 출력(밸런스 XLR L/R·RCA L/R) · 나사 · 통풍구 — 뒤에서 볼 때 왼쪽 = +x
        const BY = CD.Y1, ZC = -0.034, ring = (r0, r1, h) => L([[r0, h], [r1, h], [r1, 0], [r0, 0]], 40), disc = (r, h) => L([[0, h], [r, h], [r, 0], [0, 0]], 32);
        const B = (d, x, z, y = BY) => toBack(d, x, y, z), bx = (x0, z0, x1, z1, h, y = BY) => G.box(x0, y, z0, x1, y + h, z1);
        const XL = [0.064, -0.012, -0.040], RX = -0.085, RC = [-0.0425, -0.0255] /* 아래 L 흰 · 위 R 빨강 (형 12/12) */, CO = 0.040, OP = 0.020, AC = 0.138, SW = 0.112;
        const xlrPins = (x) => G.merge(...[[-0.0042, 0.0022], [0.0042, 0.0022], [0, -0.0040]].map(([dx2, dz2]) => B(disc(0.0007, 0.004), x + dx2, ZC + dz2, BY - 0.001)));
        const rca = (z, x = RX) => B(L([[0.0036, 0.0060], [0.0036, 0.009], [0.0044, 0.009], [0.0046, 0.0085], [0.0046, 0.0015], [0.0058, 0.0015], [0.0058, 0], [0.0036, 0]], 40) /* 쇠 통은 테두리만 — 안쪽 색 절연체가 보이게 */, x, z);
        const screw = (x, z) => B(L([[0, 0.0011], [0.0022, 0.0010], [0.0031, 0.0005], [0.0033, 0], [0, 0]], 24), x, z);
        return {
          rBay: m(G.merge(G.rbox(-0.108, BY - 0.0001, 0.082, BY + 0.0004, -0.055, -0.013, 0.003, 0.0004))),                                    // 단자판 (살짝 어둡게 · 형 그림: 오디오 뒷면 단자 판)
          rShell: m(G.merge(...XL.map((x) => B(ring(0.0084, 0.0108, 0.0035), x, ZC)))),                                                         // XLR 쇠 테
          rXlrIn: m(G.merge(...XL.map((x) => B(disc(0.0084, 0.0006), x, ZC)), ...XL.map((x) => bx(x - 0.0018, ZC + 0.0084, x + 0.0018, ZC + 0.0106, 0.0036)))),  // XLR 안쪽 검은 판 · 위쪽 걸쇠 홈
          rPins: m(G.merge(...XL.map(xlrPins))),                                                                                                    // XLR 핀 세 개
          rRca: m(G.merge(...RC.map((z) => rca(z)), rca(ZC, CO))),                                                                                                // 금도금 RCA (아날로그 L·R, 디지털 동축)
          rRcaHole: m(G.merge(...[[RX, RC[0]], [RX, RC[1]], [CO, ZC]].map(([x, z]) => B(disc(0.0016, 0.0091), x, z)))),
          rRingW: m(B(ring(0.0018, 0.0042, 0.00895), RX, RC[0])), rRingR: m(B(ring(0.0018, 0.0042, 0.00895), RX, RC[1])), rRingO: m(B(ring(0.0018, 0.0042, 0.00895), CO, ZC)), /* RCA 안쪽 절연체 색 (형 2026-12-01) */  // L 흰색 · R 빨강 · 동축 주황
          rOpt: m(G.merge(bx(OP - 0.0055, ZC - 0.0050, OP + 0.0055, ZC + 0.0050, 0.0045))), rOptHole: m(bx(OP - 0.0025, ZC - 0.0022, OP + 0.0025, ZC + 0.0022, 0.0047)), // 광 출력 (네모)
          rIec: m(G.merge(bx(AC - 0.0140, ZC + 0.0080, AC + 0.0140, ZC + 0.0115, 0.0030), bx(AC - 0.0140, ZC - 0.0115, AC + 0.0140, ZC - 0.0080, 0.0030), bx(AC - 0.0140, ZC - 0.0080, AC - 0.0110, ZC + 0.0080, 0.0030), bx(AC + 0.0110, ZC - 0.0080, AC + 0.0140, ZC + 0.0080, 0.0030))),   // 전원 인렛 테 (가운데는 실제로 파인 구멍)
          rIecIn: m(bx(AC - 0.0110, ZC - 0.0080, AC + 0.0110, ZC + 0.0080, 0.0006)),                                                     // 구멍 바닥 (어둡게)
          rIecPins: m(G.merge(bx(AC - 0.0062, ZC - 0.0006, AC - 0.0050, ZC + 0.0034, 0.0026, BY + 0.0006), bx(AC + 0.0050, ZC - 0.0006, AC + 0.0062, ZC + 0.0034, 0.0026, BY + 0.0006), bx(AC - 0.0006, ZC - 0.0058, AC + 0.0006, ZC - 0.0022, 0.0026, BY + 0.0006))),
          rSw: m(G.merge(G.rbox(SW - 0.0065, BY - 0.0001, SW + 0.0065, BY + 0.0020, ZC - 0.0105, ZC + 0.0105, 0.0012, 0.0004))),         // 전원 스위치 테
          rRock: m(G.rbox(SW - 0.0050, BY + 0.0020, SW + 0.0050, BY + 0.0050, ZC - 0.0001, ZC + 0.0088, 0.0010, 0.0005)),                // 시소 스위치 (I 쪽이 튀어나옴)
          rRock2: m(G.rbox(SW - 0.0050, BY + 0.0020, SW + 0.0050, BY + 0.0032, ZC - 0.0088, ZC - 0.0001, 0.0010, 0.0005)),
          rScrews: m(G.merge(...[[0.168, -0.016], [0.168, -0.054], [-0.168, -0.016], [-0.168, -0.054], [0.0, -0.057]].map(([x, z]) => screw(x, z)))),
          rVents: m(G.merge(...Array.from({ length: 9 }, (_, i) => bx(-0.160 + i * 0.0045, -0.050, -0.158 + i * 0.0045, -0.020, 0.0002)))),   // 통풍 구멍 (어두운 틈)
          rPrint: m((() => { const n = [0, 1, 0], y = BY + 0.0005, x0 = CD.X1 - 0.004, x1 = CD.X0 + 0.004, z0 = CD.BOTTOM + 0.003, z1 = CD.BODY_TOP - 0.002, A = [x0, y, z0], Bq = [x1, y, z0], C = [x1, y, z1], D = [x0, y, z1];
            return new Float32Array([...A, ...n, ...Bq, ...n, ...C, ...n, ...A, ...n, ...C, ...n, ...D, ...n]); })()),
        };
      })(),
    };
    this.tex = { art: gl.createTexture(), disp: gl.createTexture(), lbl: gl.createTexture(), lblt: gl.createTexture(), lblv: gl.createTexture(), lblp: gl.createTexture(), sleeve: gl.createTexture(), spine: gl.createTexture() };
    { // 뒷면 인쇄 (형 2026-12-01): 단자 이름 · 전원 표기 · 주의 문구 — 상표·모델명 없음. 뒤에서 볼 때 왼쪽 = +x
      const PPM = 11000, x0 = CD.X1 - 0.004, x1 = CD.X0 + 0.004, z0 = CD.BOTTOM + 0.003, z1 = CD.BODY_TOP - 0.002, c = document.createElement('canvas'); c.width = Math.round((x0 - x1) * PPM); c.height = Math.round((z1 - z0) * PPM);
      const x = c.getContext('2d'), P = (wx, wz) => [(x0 - wx) * PPM, (z1 - wz) * PPM], F = (mm, w = 500) => { x.font = w + ' ' + Math.round(mm * 0.001 * PPM) + 'px "Helvetica Neue", Helvetica, Pretendard, sans-serif'; };
      const t = (s, wx, wz, mm = 2.2, w = 500, al = 'center') => { F(mm, w); x.textAlign = al; const [px, py] = P(wx, wz); x.fillText(s, px, py); };
      x.fillStyle = '#fff'; x.textBaseline = 'middle'; try { x.letterSpacing = '6px'; } catch (e) {}
      t('AC IN', 0.138, -0.0505, 2.4, 600); t('100–240V ~ 50/60Hz  20W', 0.138, -0.0545, 1.7); t('POWER', 0.112, -0.0185, 2.2, 600); t('I', 0.104, -0.0285, 1.8); t('O', 0.104, -0.0395, 1.8);
      t('DIGITAL OUT', 0.042, -0.0175, 2.4, 600); t('AES/EBU', 0.064, -0.0505, 1.8); t('COAXIAL', 0.040, -0.0505, 1.8); t('OPTICAL', 0.020, -0.0505, 1.8);
      t('ANALOG OUT', -0.054, -0.0175, 2.4, 600); t('L', -0.012, -0.0485, 2.0, 600); t('R', -0.040, -0.0485, 2.0, 600); t('R', -0.0745, -0.0255, 2.0, 600); t('L', -0.0745, -0.0425, 2.0, 600);
      t('BALANCED', -0.026, -0.0535, 1.7); t('UNBALANCED', -0.085, -0.0535, 1.7);
      t('CAUTION — DO NOT OPEN', -0.141, -0.0150, 1.5); t('DESIGNED IN SEOUL', -0.141, -0.0545, 1.5); t('SERIAL NO.', 0.155, -0.0170, 1.4, 500, 'center');
      x.strokeStyle = '#fff'; x.lineWidth = 3; for (const [a, b] of [[0.078, 0.006], [-0.002, -0.106]]) { const [pa, py] = P(a, -0.0205), [pb] = P(b, -0.0205); x.beginPath(); x.moveTo(pa, py); x.lineTo(pb, py); x.stroke(); }   // 묶음 밑줄
      this._rearCanvas = c; this.tex.rear = gl.createTexture(); }
    { // COMPACT DISC TRANSPORT (형 2026-11-29: CDT를 풀어서, 윗판 유리에 실크 인쇄) — 90년대 기기 느낌의 Helvetica, 오른쪽 끝 = 손잡이 오른쪽 끝
      const PPM = 60000, r = CD.LBL, W = Math.round((r[2] - r[0]) * PPM), H = Math.round((r[3] - r[1]) * PPM), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), cap = 0.0026;
      x.fillStyle = '#fff'; x.font = '500 ' + Math.round(cap * PPM * 1.38) + 'px "Helvetica Neue", Helvetica, Pretendard, sans-serif'; try { x.letterSpacing = Math.round(cap * PPM * 0.25) + 'px'; } catch (e) {}
      x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillText('COMPACT DISC TRANSPORT', 0, H / 2); this._lblCanvas = c;
      const r2 = CD.LBLT, W2 = Math.round((r2[2] - r2[0]) * PPM), H2 = Math.round((r2[3] - r2[1]) * PPM), c2 = document.createElement('canvas'); c2.width = W2; c2.height = H2; const x2 = c2.getContext('2d');
      x2.fillStyle = '#fff'; x2.font = x.font; try { x2.letterSpacing = x.letterSpacing; } catch (e) {} x2.textBaseline = 'middle'; x2.textAlign = 'center';
      [['PREV', CD.BTN_X[0]], ['PLAY', CD.BTN_X[1]], ['STOP', CD.BTN_X[2]], ['NEXT', CD.BTN_X[3]]].forEach(([t, bx]) => x2.fillText(t, (bx - r2[0]) * PPM, H2 / 2)); this._lblCanvas2 = c2;
      const r3 = CD.LBLV, c3 = document.createElement('canvas'); c3.width = Math.round((r3[2] - r3[0]) * PPM); c3.height = Math.round((r3[3] - r3[1]) * PPM); const x3 = c3.getContext('2d');
      x3.fillStyle = '#fff'; x3.font = x.font; try { x3.letterSpacing = x.letterSpacing; } catch (e) {} x3.textBaseline = 'middle'; x3.textAlign = 'center'; x3.fillText('VOLUME', (CD.FKNOB[0] - r3[0]) * PPM, c3.height / 2); this._lblCanvas3 = c3;
      const r4 = CD.LBLP, c4 = document.createElement('canvas'); c4.width = Math.round((r4[2] - r4[0]) * PPM); c4.height = Math.round((r4[3] - r4[1]) * PPM); const x4 = c4.getContext('2d');
      x4.fillStyle = '#fff'; x4.font = x.font; try { x4.letterSpacing = x.letterSpacing; } catch (e) {} x4.textBaseline = 'middle'; x4.textAlign = 'center'; x4.fillText('POWER', (CD.PWR[0] - r4[0]) * PPM, c4.height / 2); this._lblCanvas4 = c4;
    }
    this.dc = document.createElement('canvas'); this.dc.width = 1024; this.dc.height = Math.round(1024 * (CD.DISP[3] - CD.DISP[1]) / (CD.DISP[2] - CD.DISP[0])); this.dispKey = '';
    this.setCover(null); this.setDisplay({});
  }

  _upload(tex, canvas, pm) {   /* pm: 알파를 미리 곱해서 올림 (잉크 가장자리 번짐에 검은 테 방지) */
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); if (pm) gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  // the album cover printed on the disc (whole face; the shader keeps the printable ring)
  setCover(img, title, artist, tracks) { this._img = img || null; if (title !== undefined) this._ti = [title || '', artist || '']; if (tracks) this._tr = tracks; this._art(); this._sleeve(); }   /* tracks: 곡목 (주황 인쇄에 씀) */
  /* 인쇄면 (형 2026-12-06): 'cover' 표지 그림 / 'silver'·'gold' 반사면에 글자만 / 'white' 흰 인쇄에 글자 / 그림 판(미미 등)은 setPrintImg */
  setPrint(p, pimg) { this.pr = p || 'cover'; this._pimg = pimg || null; this._art(); }
  caseItems(st, x, z, ks) { return caseItems(this.base, this.m, st, x, z, ks); }
  caseClear(st, x, z, common, ks) { caseClear(this.gl, this.base, this.m, st, x, z, common, this._slOk ? this.tex.sleeve : null, ks, this._slOk ? this.tex.spine : null); }
  get prCode() { return INK_KEYS.includes(this.pr) || (this.pr === 'walk' && !this._pimg) || this.pr === 'piano' || this.pr === 'horse' ? 4 : ({ silver: 1, white: 2, gold: 3 }[this.pr] || 0); }
  _sleeve() {   /* 종이 슬리브 그림 (형 2026-12-07): 표지 평균 색으로 종이, 왼쪽 물결 칸에 작곡가·곡명·연주자, 오른쪽에 표지 */
    const img = this._img; this._slOk = false; if (!img) return;
    const W = 1136, H = 1000, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    const t = document.createElement('canvas'); t.width = t.height = 16; const tx = t.getContext('2d'); try { tx.drawImage(img, 0, 0, 16, 16); } catch (e) { return; }
    let r = 0, g = 0, b = 0; try { const d = tx.getImageData(0, 0, 16, 16).data; for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } } catch (e) { return; } r /= 256; g /= 256; b /= 256;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0; if (mx !== mn) { const dd = mx - mn; h = mx === r ? ((g - b) / dd) % 6 : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4; h *= 60; if (h < 0) h += 360; }
    const sat = mx ? Math.min(0.55, Math.max(0.32, (mx - mn) / mx * 1.2)) : 0.3, bg = 'hsl(' + h.toFixed(0) + ',' + (sat * 100).toFixed(0) + '%,20%)', pn = 'hsl(' + h.toFixed(0) + ',' + (sat * 100).toFixed(0) + '%,25%)';   /* 어두운 종이 → 글자는 흰색 */
    x.fillStyle = bg; x.fillRect(0, 0, W, H);
    x.fillStyle = pn; x.beginPath(); x.moveTo(0, 0); x.lineTo(306, 0); x.bezierCurveTo(294, 300, 344, 460, 326, 640); x.bezierCurveTo(314, 780, 290, 880, 302, H); x.lineTo(0, H); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 3; x.beginPath(); x.moveTo(306, 0); x.bezierCurveTo(294, 300, 344, 460, 326, 640); x.bezierCurveTo(314, 780, 290, 880, 302, H); x.stroke();
    const cs = 720, cx0 = 376, cy0 = (H - cs) / 2 + 20; x.fillStyle = '#ebe8e0'; x.fillRect(cx0 - 16, cy0 - 16, cs + 32, cs + 32);
    const w = img.naturalWidth || img.width, hh = img.naturalHeight || img.height, n = Math.min(w, hh); try { x.drawImage(img, (w - n) / 2, (hh - n) / 2, n, n, cx0, cy0, cs, cs); } catch (e) {}
    const SER = 'Georgia, "Times New Roman", serif', SAN = '"Helvetica Neue", Helvetica, Arial, sans-serif';
    x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'right'; x.font = '600 34px ' + SER; x.fillText('ANALOG PLAY', W - 40, 58);
    x.textAlign = 'center'; x.font = '600 30px ' + SER; x.fillText('ANALOG PLAY', 150, 70); x.fillRect(70, 100, 160, 2);
    const [T, A] = this._ti || ['', '']; const ci = T.indexOf(':'), comp = ci > 0 ? T.slice(0, ci).trim() : '', work = ci > 0 ? T.slice(ci + 1).trim() : T;
    const wrap = (s0, y, size, wt, font, maxL, alpha) => { s0 = String(s0 || '').trim(); if (!s0) return y; let z = size, rows; const mw = 262;
      for (; z >= 28; z -= 2) { x.font = wt + ' ' + z + 'px ' + font; rows = []; let cur = ''; for (const wd of s0.split(/\s+/)) { const tt = cur ? cur + ' ' + wd : wd; if (x.measureText(tt).width <= mw || !cur) cur = tt; else { rows.push(cur); cur = wd; } } if (cur) rows.push(cur); if (rows.length <= maxL && rows.every((q) => x.measureText(q).width <= mw)) break; }
      if (rows.length > maxL) { rows = rows.slice(0, maxL); rows[maxL - 1] = rows[maxL - 1].replace(/.?$/, '…'); }
      x.fillStyle = 'rgba(255,255,255,' + alpha + ')'; rows.forEach((q, i) => x.fillText(q, 150, y + i * z * 1.18)); return y + rows.length * z * 1.18 + 26; };
    let y = 196; y = wrap(comp.toUpperCase(), y, 52, '700', SER, 4, 1); y = wrap(work, y, 44, '', SER, 5, 0.95); x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(110, y - 8, 80, 2); y += 34; wrap(A, y, 40, 'italic', SER, 4, 0.9);
    x.font = '600 20px ' + SAN; x.fillStyle = 'rgba(255,255,255,.7)'; x.fillText('STEREO · COMPACT DISC', 150, H - 60);
    const sq = document.createElement('canvas'); sq.width = sq.height = 1024; sq.getContext('2d').drawImage(c, 0, 0, 1024, 1024);   /* 정사각 그림으로 — 상자 비율(142×125)이 되돌려 줌 */
    this._upload(this.tex.sleeve, sq); this._slOk = true;
    { const q = document.createElement('canvas'); q.width = 256; q.height = 1024; const y2 = q.getContext('2d'); y2.save(); y2.scale(256 / 103, 1); y2.fillStyle = bg; y2.fillRect(0, 0, 103, 1024); try { y2.drawImage(img, (w - n) / 2, (hh - n) / 2, n * 0.103 / 0.17, n, 0, 0, 103, 170); } catch (e) {}
      y2.translate(51, 190); y2.rotate(Math.PI / 2); y2.fillStyle = '#fff'; y2.textBaseline = 'middle'; y2.textAlign = 'left'; const fit = (t, lo) => { let z = 48; for (; z > lo; z -= 2) { y2.font = '600 ' + z + 'px ' + SER; if (y2.measureText(t).width <= 800) return z; } y2.font = '600 ' + lo + 'px ' + SER; return y2.measureText(t).width <= 800 ? lo : 0; };
      let tt = spineTitle(T), z = fit(tt, 38); if (!z) { tt = tt.split(/\s+[-–—\/|]\s+|\s*;\s*/)[0]; z = fit(tt, 38); } while (!z && /\s/.test(tt)) { tt = trimEnd2(tt.replace(/\s+\S+$/, '')); z = fit(tt, 38); } z = z || 38;   /* 형 12/19 '… 들어가면 어떡해, 딱 끊어야지 · 작곡가 제목만': 낱말 단위로 딱 끊음, 말줄임표 없음 */
      y2.fillText(tt, 0, 2, 800);   /* 가수 이름은 안 넣음 (형 12/19 '가수 이름도 빼줘') */ y2.restore();
      this._upload(this.tex.spine, q); }
  }
  _art() {
    const S = 1024, C = S / 2, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
    if (!this.prCode) {
      const img = this._pimg || this._img;
      x.fillStyle = '#d9d9db'; x.fillRect(0, 0, S, S);
      if (img) { const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, k = Math.max(S / w, S / h); try { x.drawImage(img, S / 2 - w * k / 2, S / 2 - h * k / 2, w * k, h * k); } catch (e) {} }
    } else if (this.pr === 'horse') { drawHorse(x, S, this._pimg); this._upload(this.tex.art, c, true); return;
    } else if (this.pr === 'piano') { drawPiano(x, S); this._upload(this.tex.art, c, true); return;
    } else if (this.pr === 'walk' && !this._pimg) { drawWalk(x, S); this._upload(this.tex.art, c, true); return;
    } else if (this.prCode === 4) { const [T, A] = this._ti || ['', '']; drawInk(x, this.pr, T, A, this._tr || []); this._upload(this.tex.art, c, true); return;
    } else if (this.prCode === 1 || this.prCode === 3) {   /* 은색·금색 = 글자 없는 맨 거울 판 (형 12/18 '도는데 글자 타이틀 나오는 게 의미가 없더라구') — 투명 그대로. 옛 글자는 아래 흰 인쇄에만 남음 */
    } else {   /* 글자만: 투명 바탕에 검은 잉크 — 위엔 앨범 이름·연주자, 아래엔 ANALOG PLAY */
      const [T, A] = this._ti || ['', ''], F = '"Helvetica Neue", Arial, sans-serif';
      x.fillStyle = '#000'; x.textAlign = 'center'; x.textBaseline = 'middle';
      const fit = (t, y, maxW, size, min, wt, lines) => { t = String(t || '').trim(); if (!t) return y; let z = size, rows;
        for (; z >= min; z -= 2) { x.font = wt + ' ' + z + 'px ' + F; rows = []; let cur = ''; for (const w of t.split(/\s+/)) { const tt = cur ? cur + ' ' + w : w; if (x.measureText(tt).width <= maxW || !cur) cur = tt; else { rows.push(cur); cur = w; } } if (cur) rows.push(cur); if (rows.length <= lines && rows.every((r) => x.measureText(r).width <= maxW)) break; }
        if (rows.length > lines) { rows = rows.slice(0, lines); let l = rows[lines - 1]; while (l && x.measureText(l + '…').width > maxW) l = l.slice(0, -1); rows[lines - 1] = l + '…'; }
        rows.forEach((r, i) => x.fillText(r, C, y + i * z * 1.15)); return y + rows.length * z * 1.15; };
      const n = (T.length > 34 ? 2 : 1), y0 = C - (n > 1 ? 400 : 372);
      const y1 = fit(T, y0, 560, 50, 30, 'bold', 2);
      fit(A, y1 + 8, 520, 36, 24, '', 1);
      x.font = '600 26px ' + F; x.letterSpacing = '6px'; x.fillText('ANALOG PLAY', C, C + 330); x.font = '22px ' + F; x.letterSpacing = '4px'; x.fillText('DIGITAL STEREO', C, C + 380); x.letterSpacing = '0px';
    }
    this._upload(this.tex.art, c);
  }

  // d: { state: 'play' | 'pause' | 'stop' | 'off', track, tracks, time, msg }
  setDisplay(d) { // 청색 점 표시창 (형 2026-11-29: Gryphon처럼 색 있는 디지털 글자) — 글자를 먼저 그리고 점 격자로 찍음
    const key = JSON.stringify(d); if (key === this.dispKey) return; this.dispKey = key;
    const c = this.dc, x = c.getContext('2d'), W = c.width, H = c.height;
    const t = this.dt || (this.dt = document.createElement('canvas')); t.width = W; t.height = H; const g = t.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    if (d.state !== 'off') {
      g.fillStyle = '#fff'; g.textBaseline = 'middle';
      const vf = '"DIN Alternate", "DIN Condensed", "Helvetica Neue", Helvetica, sans-serif'; /* VFD 화면 글씨: 참고 사진처럼 단정한 산세리프 */
      if (d.msg) { g.font = '600 130px ' + vf; g.textAlign = 'center'; g.fillText(d.msg, W / 2, H / 2 + 4); }
      else { // 참고 사진(Audionet)처럼: 왼쪽 큰 ▶, 가운데 'Track' 위 곡 번호, 오른쪽 'Track Time' · 'min sec' 위 시간
        const stop = d.state === 'stop', tr = String(d.track || d.tracks || 0).padStart(2, '0'), tm = stop ? (d.total || '--:--') : (d.time || '0:00'); /* 멈춤엔 전체 시간 (형 2026-11-30) */
        g.textAlign = 'center'; drawIcon(g, d.state === 'play' ? 'play' : d.state === 'pause' ? 'pause' : 'stop', W * 0.10, H * 0.69 - 52, 104);
        g.font = '500 62px ' + vf; g.fillText(stop ? 'Tracks' : 'Track', W * 0.33, H * 0.16); g.font = '500 190px ' + vf; g.fillText(tr, W * 0.33, H * 0.71);
        g.font = '500 62px ' + vf; g.fillText(stop ? 'Total Time' : 'Track Time', W * 0.72, H * 0.16); g.font = '500 190px ' + vf; g.fillText(tm, W * 0.72, H * 0.71); /* 형 2026-11-30: 위 글자와 숫자 사이 띄움 (0.24/0.66 → 0.16/0.71) */ /* 'min sec' 줄 빼고 Track과 같은 높이 한 줄 (형 2026-11-29) */
      }
    }
    const px = g.getImageData(0, 0, W, H).data, S = 6, R = 2.6; /* 촘촘한 VFD 점 — 멀리선 매끈한 글자 */
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#2fd3ff'; x.beginPath(); /* 켜진 점을 한 번에 칠함 (형 2026-11-29: 시간이 바뀔 때마다 점 수천 개를 하나씩 칠해 CD가 1초마다 멈칫하던 것) */
    for (let yy = S / 2; yy < H; yy += S) for (let xx = S / 2; xx < W; xx += S) {
      if (px[((yy | 0) * W + (xx | 0)) * 4] <= 110) continue;
      x.moveTo(xx + R, yy); x.arc(xx, yy, R, 0, Math.PI * 2);
    }
    x.fill();
    this._upload(this.tex.disp, c);
  }

  // st: { skin, spin (radians), knob (radians), lit (0..1 display brightness), az, el, ... same camera fields as the turntable }
  draw(st) { this.base.mirror(this, st, this.m.floor);   /* 바닥 흐린 반사 (형 12/12) */
    const CX = [-0.302, -0.130];   /* 무드: 케이스는 스탠드 앞쪽 */
    const base = this.base, gl = this.gl, c = base.canvas, m = this.m, I = G.ident(), [dx, dy] = CD.D;
    const dpr = window.__apLite ? 1 : Math.min(2, window.__ss || window.devicePixelRatio || 1), w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const pn = st.pan || [0, 0], cam = base.camera({ ...st, zoom: 0, al: 3, at: [pn[0], pn[1], -0.015] }); /* CD 몸체 가운데(0)를 화면 가운데로 — 턴테이블 기준 0.042 치우침 없앰 (형 2026-11-29) */
    const DS = CD.DS, SDM = G.chain(G.T(dx, dy, 0), SCm(DS, DS, 1), G.T(-dx, -dy, 0));   /* 판 가운데 기준 가로세로만 85% (홈·허브·픽업) */
    const spin = G.chain(G.T(dx, dy, CD.DISC_Z + (st.discUp || 0)), G.Rz(-(st.spin || 0)), SCm(DS, DS, DS));   /* 판·누름쇠는 통째로 85% */
    const puckM = G.chain(G.T(0, 0, (st.puckUp || 0) - (st.discUp || 0)), spin), discIn = (st.discUp || 0) < 0.4; /* 누름쇠는 판 위에서 따로 내려앉음 (형 2026-12-01) */
    const sx = dx + CD.SLOT[0] + 0.009 + Math.max(0, Math.min(1, st.sled || 0)) * (CD.SLOT[2] - CD.SLOT[0] - 0.018), sledM = G.chain(SDM, G.T(sx, dy, 0)), flexL = dx + CD.SLOT[2] - sx; /* 픽업은 곡 진행만큼 바깥으로 */
    const knob = G.chain(G.T(CD.KNOB[0], CD.KNOB[1], 0), G.Rz(st.knob || 0)), fknob = G.chain(G.T(CD.FKNOB[0], CD.Y0 - 0.0005, CD.FKNOB[1]), RX90, G.Rz(st.knob || 0)); /* 볼륨 올리면 시계 방향 */
    const sk = st.skin, ex = sk ? [sk.coat || 0, sk.amb || 0] : null, off = [0, 0, 0];
    const F = CD_FIN[st.finish] || CD_FIN.steel, bodyCol = F.col, plateCol = F.col, rough = F.rough, metal = F.metal; // CD 색: 은색·검정(헤어라인)·무광 흰색 (형 2026-11-29)
    const lit = st.lit == null ? 1 : st.lit;
    const pwrM = G.chain(G.T(CD.PWR[0], CD.Y0 - 0.0005, CD.PWR[1]), RX90, G.T(0, 0, st.press === 4 ? -0.002 : 0)), pwrLedM = G.chain(G.T(CD.PWR[0], CD.Y0 - 0.0003, CD.PWR[1] + 0.0115), RX90);
    const glassEdge = bodyCol.map((v, i) => v * 0.45 + [0.004, 0.018, 0.012][i]); /* 유리 단면 색 = 아래 몸체가 비친 색 (형 2026-11-29: 흰색에서 시커멓던 것) */
    // [mesh, model, albedo, roughness, metalness, mode, emissive, coat/amb]
    const LVP = this.popR.begin(st, base.lvp), POP = this.popR.on;   /* 컬러 방: 햇살 그림자 지도 */
    const items = [
      ...(window.__shotBare || POP ? [] : [[m.floor, I, [0.020, 0.020, 0.022], 0.55, 0, 5, off]]), /* 첫 화면 사진용: 바닥 없이 기기만 (2026-12-02) */ [m.feet, I, BLACK, 0.8, 0, 0, off],
      [m.body, I, bodyCol, rough, metal * 0.7, F.mode, bodyCol.map((v) => v * 0.04), [0.6, 1.4]], /* 몸체도 고른 색이 보이게 (형 2026-11-29: 스틸·검정 몸체가 똑같이 시커멓던 것) */ [m.steelTop, I, plateCol, rough, metal, F.mode, off, [0.2, 0]], [m.plateEdge, I, bodyCol.map((v) => Math.min(1, v * 1.1)), 0.10, 0, 0, off, [0.8, 1.6]], [m.wellWall, I, bodyCol.map((v) => v * 0.7), 0.10, 0, 0, off, [0.8, 1.0]], ...(st.toon ? [[m.btnHole, I, bodyCol.map((v) => v * 0.7), 0.10, 0, 0, off, [0.8, 1.0]]] : [])   /* 유리 구멍 벽: 3D에선 유리 패스에서 반사만 (형 2026-12-01: 불투명 벽이 뒤를 보고 있어 버튼 아래가 바닥처럼 시커멓게 보이던 것) · 그림 모드에선 버튼 기둥 선 가림용 */, [m.glassLine, I, bodyCol.map((v) => Math.min(1, v * 1.25 + 0.03)), 0.08, 0, 0, off, [1.0, 1.0]] /* 이음매 빛줄 = 스스로 빛나지 않고 조명을 받아 반짝이는 유리 아래 모서리 (몸체 색 따라감) */ /* 유리 단면 = 아래 몸체 색이 비친 무채색 (형 그림 2026-11-29) */ /* 투명 유리 단면: 아래 몸체 색이 비치고(초록빛 살짝), 모서리에 반짝 */, /* 유리 윗판: 매끈한 반사 + 초록빛 유리 모서리 */ 
      [m.fknob, fknob, F.knob, F.metal === 0 ? 0.6 : 0.26, metal * 0.7, F.metal === 0 ? 0 : 1, F.knob.map((v) => v * 0.04), [0.4, 1.4]], /* 노브 = 고른 색 재질 (형 2026-11-29) */ [m.fknobDot, fknob, [0.02, 0.06, 0.08], 0.4, 0, 0, [1.4 * lit, 5.0 * lit, 7.0 * lit]],
      [m.pwrBtn, pwrM, F.knob, F.metal === 0 ? 0.6 : 0.26, metal * 0.7, F.metal === 0 ? 0 : 1, F.knob.map((v) => v * 0.04), [0.4, 1.4]], [m.pwrLed, pwrLedM, [0.02, 0.04, 0.08], 0.4, 0, 0, st.power === false ? [0.5, 0.06, 0.02] : [0.5, 1.6, 2.4]],   /* 전원 단추 · 표시등: 켜짐 하늘색 · 꺼짐(대기) 흐린 빨강 */ /* 노브 표시점 = 화면과 같은 하늘색 LED, 아주 밝게 (형 2026-11-29) */
      [m.well, SDM, [0.006, 0.006, 0.007], 0.85, 0, 0, off], [m.hub, SDM, [0.03, 0.03, 0.032], 0.4, 0.6, 1, off],
      [m.slotBox, SDM, [0.008, 0.008, 0.009], 0.8, 0, 0, off], [m.rails, SDM, [0.70, 0.70, 0.72], 0.22, 1, 0, off], [m.motor, SDM, [0.25, 0.25, 0.26], 0.4, 1, 0, off],
      [m.sled, sledM, [0.015, 0.015, 0.016], 0.55, 0, 0, off], [m.lensRing, sledM, [0.55, 0.55, 0.57], 0.3, 1, 0, off], [m.lens, sledM, [0.05, 0.03, 0.09], 0.05, 0, 0, off, [1.0, 0]],
      [m.flex, G.chain(SDM, G.T(sx, dy, 0), G.chain(G.ident(), (() => { const k = G.ident(); k[0] = flexL; return k; })())), [0.42, 0.20, 0.035], 0.5, 0, 0, off],
      [m.edge, spin, [0.55, 0.56, 0.58], 0.2, 1, 0, off],
      ...(st.stab === 'small' ? [[m.puckS, puckM, [0.016, 0.016, 0.018], 0.32, 0.5, 1, off, [0.5, 1.2]]]
        : st.stab === 'black' ? [[m.puck, puckM, [0.018, 0.018, 0.020], 0.34, 0.6, 1, off, [0.4, 1.6]], [m.puckCap, puckM, [0.10, 0.10, 0.11], 0.18, 0.8, 1, off, [0.5, 1.0]]]
        : st.stab === 'brass' ? [[m.puck, puckM, [0.86, 0.64, 0.32], 0.30, 1, 1, [0.030, 0.021, 0.009], [0.4, 3.0]], [m.puckCap, puckM, [0.70, 0.50, 0.24], 0.20, 1, 1, off, [0.5, 2.0]]]
        : [[m.puck, puckM, bodyCol, F.metal === 0 ? 0.6 : 0.28, metal * 0.6, F.metal === 0 ? 0 : 1, bodyCol.map((v) => v * 0.05), [0.4, 1.6]], [m.puckCap, puckM, F.knob, F.metal === 0 ? 0.5 : 0.18, metal * 0.8, F.metal === 0 ? 0 : 1, off, [0.5, 1.0]]]),   /* 스테빌라이저 교체 (형 2026-12-06): 기본(본체 색)·검정·황동·작은 자석형 */ /* 누름쇠 = 고른 색 재질 (형 2026-11-29) */
      ...m.btnN.flatMap((mb, k) => { const P = G.T(0, 0, k === st.press ? -0.0016 : 0); return [[mb, P, F.btn, F.bmetal === 0 ? 0.6 : 0.30, (F.bmetal ?? 0.55) * 0.6, F.mode, F.btn.map((v) => v * 0.04), [0.3, 1.6]], [m.iconN[k], P, F.btn.map((v) => v * 0.17), 0.7, 0.1, 0, off]]; }) /* 누른 버튼만 1.6mm 들어감 */ /* 아이콘 50% 연하게 (형 2026-11-29) */,
      [m.bezel, I, [0.004, 0.004, 0.005], 0.12, 0, 0, off],
      [m.rBay, I, bodyCol.map((v) => v * 0.8), rough, metal * 0.5, 0, off, [0.4, 1.0]], [m.rShell, I, [0.74, 0.74, 0.76], 0.35, 1, 0, off, [0.3, 1.2]], [m.rXlrIn, I, [0.015, 0.015, 0.016], 0.7, 0, 0, off], [m.rPins, I, [0.80, 0.70, 0.45], 0.25, 1, 0, off],
      [m.rRca, I, [0.78, 0.62, 0.34], 0.5, 0.6, 0, off, [0.3, 1.6]], [m.rRcaHole, I, [0.006, 0.006, 0.006], 0.9, 0, 0, off], [m.rRingW, I, [0.78, 0.78, 0.76], 0.5, 0, 0, off], [m.rRingR, I, [0.50, 0.05, 0.04], 0.5, 0, 0, off], [m.rRingO, I, [0.75, 0.32, 0.06], 0.5, 0, 0, off],
      [m.rOpt, I, [0.02, 0.02, 0.022], 0.6, 0, 0, off], [m.rOptHole, I, [0.004, 0.004, 0.004], 0.9, 0, 0, off],
      [m.rIec, I, [0.02, 0.02, 0.022], 0.55, 0, 0, off], [m.rIecIn, I, [0.006, 0.006, 0.007], 0.9, 0, 0, off], [m.rIecPins, I, [0.72, 0.72, 0.74], 0.25, 1, 0, off],
      [m.rSw, I, [0.02, 0.02, 0.022], 0.55, 0, 0, off], [m.rRock, I, [0.03, 0.03, 0.032], 0.45, 0, 0, off], [m.rRock2, I, [0.03, 0.03, 0.032], 0.45, 0, 0, off],
      [m.rScrews, I, [0.55, 0.55, 0.57], 0.35, 1, 0, off], [m.rVents, I, [0.006, 0.006, 0.006], 0.9, 0, 0, off], /* 뒷면 단자·나사·통풍 (형 2026-12-01) */
    ];
    items.push(...caseItems(base, m, st, st.amp ? CX : -0.35, CD.FLOOR));
    base.roomFor(items, POP ? { ...st, amp: 0 } : st, { key: 'cd1', fz: CD.FLOOR, box: [CD.X0, CD.Y0, CD.BOTTOM, CD.X1, CD.Y1, CD.TOP], by: CD.Y1, out: [[-0.085, -0.0425], [-0.085, -0.0255]], pw: [0.138, -0.034], sl: 0.270 /* 왼쪽 스피커: 스탠드 옆, 케이스가 안 끼게 조금 바깥 (형 12/12 '케이스 찡겨죽겠다') */ });   /* 무드 방 (형 12/12 'CD까지는 같이 써먹어도') */
    // 1. shadow map from the key light (the disc and the glass too)
    gl.bindFramebuffer(gl.FRAMEBUFFER, base.fbo); gl.viewport(0, 0, base.shadowSize || 2048, base.shadowSize || 2048); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(base.dep.p); gl.uniformMatrix4fv(base.dep.u.uVP, false, LVP);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
    for (const [mesh, M] of [...items.filter((it) => it[0] !== m.floor && !it[0].noSh), [m.disc, spin], ...this.popR.shadowItems()]) { gl.uniformMatrix4fv(base.dep.u.uM, false, M); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count); }
    const REAR = new Set([m.rBay, m.rShell, m.rXlrIn, m.rPins, m.rRca, m.rRcaHole, m.rRingW, m.rRingR, m.rRingO, m.rOpt, m.rOptHole, m.rIec, m.rIecIn, m.rIecPins, m.rSw, m.rRock, m.rRock2, m.rScrews, m.rVents]); /* 뒷면 작은 부품: 가는 선 */
    const OL = st.toon ? [...items.filter((it) => it[0] !== m.floor).map((it) => it[0] === m.puck ? [it[0], it[1], 0, null, 0, false, [0.0049, 0.0167, 0.0210]] : REAR.has(it[0]) ? [it[0], it[1], 0, null, 0, false, null, true] : (it[0] === m.body || it[0] === m.plateEdge || it[0] === m.glassLine) ? [it[0], it[1], 0, null, 0, false, null, false, true] : [it[0], it[1]]), [m.disc, spin, 1], [m.plate, I]] /* 누름쇠: 아래 턱·위 턱·윗모서리 세 줄만 · 유리 윗판도 넣어 그 아래 선이 비치지 않게 (형 2026-12-01) */ : null; /* 일러스트 선 그을 부품들 (형 2026-12-01) */
    gl.disable(gl.POLYGON_OFFSET_FILL);
    // 2. beauty pass
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h);
    const PT = base.partBox(this, st, cam.vp, [[...base.ring(spin, CD.R + 0.001, 0), ...base.ring(spin, CD.R + 0.001, 0.006)]], this.popR);
    if (POP) this.popR.clear(); else gl.clearColor(0.004, 0.004, 0.005, 1); if (!PT) gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow);
    const common = (u) => { gl.uniformMatrix4fv(u.uVP, false, cam.vp); gl.uniformMatrix4fv(u.uLVP, false, LVP); this.popR.uni(u); gl.uniform3fv(u.uEye, cam.eye); gl.uniform1i(u.uShadow, 3); gl.uniform4f(u.uLamp, 0, 0, 0, 0); gl.uniform1f(u.uToon, +(st.toon || 0)); /* 일러스트 모드 (형 2026-12-01: 나머지 기기도 같은 규칙) */ base.moodU(u, st); };
    let u = base.std.u;
    gl.useProgram(base.std.p); common(u); gl.uniform2f(u.uPivot, 9, 9); gl.uniform4f(u.uFoot, 0, 0, 0.175, 0.145); gl.uniform1f(u.uBot, CD.BOTTOM); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, base.tex.jk); gl.uniform1i(u.uJk, 7); gl.activeTexture(gl.TEXTURE0);   /* 케이스 앨범 그림 */ base.roomTex(u, st);
    if (st.mono) monoItems(items, st.mono, m.floor, [m.body], [m.steelTop]);   /* 한 색 모드 (형 2026-12-07) */
    const TOPS = new Set([m.steelTop, ...m.btnN, ...m.iconN]);   /* 윗면 부품 (형 12/18) */
    for (const [mesh, M, col, ro, me, mode, emis, e2] of items) {
      gl.uniformMatrix4fv(u.uM, false, M); gl.uniform3fv(u.uCol, col); gl.uniform3fv(u.uEmis, emis);
      gl.uniform1f(u.uRough, ro); gl.uniform1f(u.uMetal, me); gl.uniform1i(u.uMode, mode);
      gl.uniform1f(u.uCoat, e2 ? e2[0] : 0); gl.uniform1f(u.uAmb, e2 ? e2[1] : 0); gl.uniform1f(u.uChrome, e2 && e2[2] ? 1 : 0); gl.uniform1f(u.uTopS, POP && TOPS.has(mesh) ? 1 : 0); if (POP && (mesh === m.plateEdge || mesh === m.wellWall)) { gl.uniform1f(u.uCoat, 0); gl.uniform1f(u.uRough, 0.75); gl.uniform1f(u.uAmb, 0.6); }   /* 테두리가 해를 되비쳐 베이지 띠로 보이던 것 */ if (POP && m.btnN.includes(mesh)) { gl.uniform1f(u.uCoat, 0.1); gl.uniform1f(u.uAmb, 0.5); }   /* 버튼 옆면이 하얗게 날아가던 것 */
      gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
    }
    gl.uniform1f(u.uTopS, 0);
    if (POP) (this.popR.dev = { c: bodyCol, r: rough, m: metal, cap: F === CD_FIN.steel ? [[0.69, 0.675, 0.645], 0.30, 0.52, [0.6, 1.4], F.mode, [0.030, 0.029, 0.027], 1] /* 은색: 모래시계는 CD 그늘 안이라 햇빛 받는 CD와 같은 색으로 보이게 잰 값 (윗면 215/212/208) */ : [bodyCol, rough, metal * 0.7, [1.0, 1.4], F.mode, bodyCol.map((v) => v * 0.04), 1] /* 몸체·윗판과 같은 재질(유리 윗판 반사는 코팅으로) — 모래시계 위아래 (형 12/18 'CD 기기 색이랑 맞춰') */ }, this.popR.cs = caseOn(this.base, st) && st.cdCase !== 'digipak' ? (() => { const x = st.amp ? CX : -0.35; return { x: x.length ? x[0] : x, y: x.length ? x[1] : -0.03, k: CD.R * CD.DS / 0.060 }; })() : null, this.popR.cam = cam, this.popR.draw(u, off));   /* 컬러 방: 벽·바닥·받침대·펜던트 */
    u = this.prog.u;
    gl.useProgram(this.prog.p); common(u);
    gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u.uTex, 0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex.art); gl.uniform1i(u.uKind, 0); gl.uniform1i(u.uPr, this.prCode); gl.uniform4fv(u.uMonoA, st.mono && !st.mono.keepPr ? [...st.mono.labA, 1] : [0, 0, 0, 0]); gl.uniform3fv(u.uMonoB, st.mono ? st.mono.labB : [1, 1, 1]);  gl.uniform1f(u.uSmear, Math.min(1.9, st.smear || 0)); gl.uniformMatrix4fv(u.uM, false, spin);
    gl.bindVertexArray(m.disc.vao); gl.drawArrays(gl.TRIANGLES, 0, m.disc.count);
    gl.bindTexture(gl.TEXTURE_2D, this.tex.disp); gl.uniform1i(u.uKind, 1); gl.uniformMatrix4fv(u.uM, false, I);
    gl.uniform4f(u.uRect, CD.DISP[0], CD.DISP[1], CD.DISP[2], CD.DISP[3]); gl.uniform1f(u.uGlow, 1.25 * lit);
    gl.bindVertexArray(m.glass.vao); gl.drawArrays(gl.TRIANGLES, 0, m.glass.count);
    if (this._rearCanvas) { this._upload(this.tex.rear, this._rearCanvas); this._rearCanvas = null; gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow); gl.activeTexture(gl.TEXTURE0); }
    { const dk = st.finish === 'black'; gl.bindTexture(gl.TEXTURE_2D, this.tex.rear); gl.uniform1i(u.uKind, 5); gl.uniformMatrix4fv(u.uM, false, I); gl.uniform4f(u.uRect, CD.X0 + 0.004, CD.BOTTOM + 0.003, CD.X1 - 0.004, CD.BODY_TOP - 0.002); gl.uniform4f(u.uInk, dk ? 0.8 : 0.03, dk ? 0.8 : 0.03, dk ? 0.8 : 0.03, dk ? 0.75 : 0.85);
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.bindVertexArray(m.rPrint.vao); gl.drawArrays(gl.TRIANGLES, 0, m.rPrint.count); gl.depthMask(true); gl.disable(gl.BLEND); } /* 뒷면 인쇄 */
    if (this._lblCanvas) { this._upload(this.tex.lbl, this._lblCanvas); this._lblCanvas = null; this._upload(this.tex.lblt, this._lblCanvas2); this._lblCanvas2 = null; this._upload(this.tex.lblv, this._lblCanvas3); this._lblCanvas3 = null; this._upload(this.tex.lblp, this._lblCanvas4); this._lblCanvas4 = null; gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow); gl.activeTexture(gl.TEXTURE0); }
    { const dk = st.finish === 'black'; /* 실크 인쇄: 은색·흰색 판엔 짙은 회색, 검정 판엔 흰색 */ gl.bindTexture(gl.TEXTURE_2D, this.tex.lbl); gl.uniform1i(u.uKind, 2); gl.uniform4f(u.uRect, CD.LBL[0], CD.LBL[1], CD.LBL[2], CD.LBL[3]); gl.uniform4f(u.uInk, dk ? 0.8 : 0.02, dk ? 0.8 : 0.02, dk ? 0.8 : 0.02, dk ? 0.75 : 0.85);
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.bindVertexArray(m.lbl.vao); gl.drawArrays(gl.TRIANGLES, 0, m.lbl.count); gl.bindTexture(gl.TEXTURE_2D, this.tex.lblv); gl.uniform4f(u.uRect, CD.LBLV[0], CD.LBLV[1], CD.LBLV[2], CD.LBLV[3]); gl.bindVertexArray(m.lblv.vao); gl.drawArrays(gl.TRIANGLES, 0, m.lblv.count);
      gl.bindTexture(gl.TEXTURE_2D, this.tex.lblp); gl.uniform4f(u.uRect, CD.LBLP[0], CD.LBLP[1], CD.LBLP[2], CD.LBLP[3]); gl.bindVertexArray(m.lblp.vao); gl.drawArrays(gl.TRIANGLES, 0, m.lblp.count);
      gl.depthMask(true); gl.disable(gl.BLEND); }
    // 3. 투명 유리 윗판 (형 2026-11-29): 색 없이 반사만 더함 — 아래 스틸 헤어라인이 비쳐 보이고, 단면은 초록빛
    u = base.std.u; gl.useProgram(base.std.p); common(u); gl.uniform2f(u.uPivot, 9, 9); gl.uniform4f(u.uFoot, 0, 0, 0.175, 0.145); gl.uniform1f(u.uBot, CD.BOTTOM);
    gl.colorMask(false, false, false, false); gl.uniformMatrix4fv(u.uM, false, I); gl.bindVertexArray(m.btnCap.vao); gl.drawArrays(gl.TRIANGLES, 0, m.btnCap.count); gl.colorMask(true, true, true, true); /* 버튼 구멍 자리엔 유리 반사 없음 */
    gl.uniform1f(u.uTopS, POP ? 2 : 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
    for (const [mesh, emis] of [[m.plate, [0, 0, 0]], ...(st.toon || POP ? [] : [[m.btnHole, [0, 0, 0]]])]) {
      gl.uniformMatrix4fv(u.uM, false, I); gl.uniform3fv(u.uCol, [0, 0, 0]); gl.uniform3fv(u.uEmis, emis);
      gl.uniform1f(u.uRough, 0.04); gl.uniform1f(u.uMetal, 0); gl.uniform1i(u.uMode, 0); gl.uniform1f(u.uCoat, 1.0); gl.uniform1f(u.uAmb, 0);
      gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
    }
    gl.uniform1f(u.uTopS, 0); gl.depthMask(true); gl.disable(gl.BLEND);
    { // 버튼 글자: 유리 윗면에 찍은 실크 → 유리 반사 위에 (형 2026-11-29: L45에서 반사에 묻혀 안 보이던 것)
      u = this.prog.u; gl.useProgram(this.prog.p); common(u); gl.uniformMatrix4fv(u.uM, false, I); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u.uTex, 0);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE_MINUS_DST_COLOR, gl.ONE_MINUS_SRC_COLOR); gl.depthMask(false); /* 바탕을 뒤집는 글자: 밝은 반사 위엔 검정, 어두운 판 위엔 흰색 — 어느 각도·색에서도 보임 (형 2026-11-29: R45 검정 CD에서 안 보임) */
      gl.bindTexture(gl.TEXTURE_2D, this.tex.lblt); gl.uniform1i(u.uKind, 3); gl.uniform4f(u.uRect, CD.LBLT[0], CD.LBLT[1], CD.LBLT[2], CD.LBLT[3]); gl.uniform4f(u.uInk, 1, 1, 1, 0.92); /* 버튼 글자: 흰색 실크, 흰 몸체에선 검정 (형 2026-11-29) */
            gl.bindVertexArray(m.lblt.vao); gl.drawArrays(gl.TRIANGLES, 0, m.lblt.count); gl.depthMask(true); gl.disable(gl.BLEND);
      gl.uniform1i(u.uKind, 4); gl.uniformMatrix4fv(u.uM, false, fknob); gl.uniform4f(u.uInk, 0.18, 0.62, 0.95, 0.9 * lit); /* 노브 LED 번짐 (형 2026-11-29: 블러로 은은하게 퍼지게) */
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.bindVertexArray(m.fknobGlow.vao); gl.drawArrays(gl.TRIANGLES, 0, m.fknobGlow.count);
      gl.uniformMatrix4fv(u.uM, false, G.chain(pwrLedM, G.T(-0.011, 0, -0.0180))); gl.uniform4f(u.uInk, ...(st.power === false ? [0.9, 0.08, 0.03, 0.2] : [0.18, 0.62, 0.95, 0.3])); gl.drawArrays(gl.TRIANGLES, 0, m.fknobGlow.count); /* 전원 표시등 번짐: 은은하게 */ gl.depthMask(true); gl.disable(gl.BLEND);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow);
    }
    gl.useProgram(base.std.p); gl.uniform1f(base.std.u.uChrome, 0); base._ampGlass(st, common);
    this.caseClear(st, st.amp ? CX : -0.35, CD.FLOOR, common);   /* 투명 케이스 (형 2026-12-07) */
    if (OL) base.outline(OL, cam.vp, st.toon);
    this.popR.end([base.std, this.prog]); base.partEnd();
  }
}
