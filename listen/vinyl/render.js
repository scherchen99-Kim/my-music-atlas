// WebGL2 scene: a dark direct-drive style deck, the disc (drawn from the cut geometry) and the tonearm.
// World = physics world: origin at the spindle, +x right, +y away from the viewer, +z up, metres.
import { softSlot } from '../cd/mono.js?v=6'; import { drawLed, touchIcons } from '../cd/dots.js?v=2';
import * as G from './gl-util.js?v=wn7'; import { armKit } from '../armkit.js?v=ak10'; /* LP 3 옛 톤암 (형 12/23) */ import { djKit } from '../djkit.js?v=dj3'; /* LP 2 톤암 (형 12/23) */
const LUX = new URLSearchParams(location.search).get('lux') !== '0';   /* 형 12/19 새 낮 방: 몬스테라 그림자 + 호두나무 책상 ('LP 낮방에서 돌은 없애고, 돌은 테이프 책상 전체로'). 옛 낮 방은 ?lux=0 */
import { STD_VS, STD_FS, REC_VS, REC_FS, DEPTH_FS, KEY } from './shaders.js?v=tb1';
import { SolidAmp } from './amp-solid.js?v=7k'; import { ModernAmp } from './amp-modern.js?v=6';
import { Lamps } from './lamps.js?v=57';
import { TAU } from './dsp.js';
import { POST_END, PLUG_LEN, bindPost, bananaPlug, rcaPlug, RCA_LEN, SPK_R, RCA_R, braided } from './post.js?v=2';
import { drawLabel } from './label.js?v=vl36';
import {
  ARM_LE, ARM_BETA, PIVOT_X, PIVOT_Y, ALPHA_REST, ALPHA_REST_M, R_DISC, R_LOCK, R_LEADIN, GROOVE_W, thetaForRadius, stylusXY, SLIM_ARM,
} from './geometry.js?v=rs2';

/* 오래된 아이폰(최대 그림 4096px) 대비: 그보다 큰 글씨 그림은 올릴 때 줄여서 — 안 줄이면 그 글씨가 통째로 안 나옴 (코덱스 검사, 2026-12-02) */
if (typeof WebGL2RenderingContext !== 'undefined' && !WebGL2RenderingContext.prototype.__capTex) { const P = WebGL2RenderingContext.prototype, orig = P.texImage2D; P.__capTex = true; { const cT = P.createTexture, dT = P.deleteTexture; P.createTexture = function () { const t = cT.call(this); (this.__texs || (this.__texs = new Set())).add(t); return t; }; P.deleteTexture = function (t) { if (this.__texs) this.__texs.delete(t); return dT.call(this, t); }; }   /* 나갈 때 한꺼번에 비우려고 세어 둠 */
  P.texImage2D = function (...a) { if (a.length === 6) this.__up = (this.__up || 0) + 1; /* 그림이 새로 올라오면 화면 전체를 다시 그림 (가만히 있는 건 그대로 두기) */ const src = a.length === 6 ? a[5] : null, w = src && (src.width || src.videoWidth), h = src && (src.height || src.videoHeight);
    if (w && h && (src instanceof HTMLCanvasElement || src instanceof HTMLImageElement)) { const M = this.__maxTex || (this.__maxTex = Math.min(this.getParameter(this.MAX_TEXTURE_SIZE) || 4096, /[?&]phone=1/.test(location.search) ? 4096 : 1e9));   /* 아이폰은 4096까지만: 화면 폭의 세 배가 넘어 또렷함은 같고 메모리는 줄어듦 (형 12/20 '다운 안 되게') */
      if (w > M || h > M) { const k = M / Math.max(w, h), c = document.createElement('canvas'); c.width = Math.max(1, Math.floor(w * k)); c.height = Math.max(1, Math.floor(h * k)); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); a[5] = c; orig.apply(this, a); c.width = c.height = 0; return; } }
    return orig.apply(this, a); }; }
/* 옛 iOS(17~18.3)는 캔버스 글자 간격(letterSpacing)을 무시 → 한 글자씩 띄워 그림 (코덱스 검사, 2026-12-02) */
if (typeof CanvasRenderingContext2D !== 'undefined' && !('letterSpacing' in CanvasRenderingContext2D.prototype)) { const P = CanvasRenderingContext2D.prototype, fT = P.fillText, sT = P.strokeText, mT = P.measureText;
  Object.defineProperty(P, 'letterSpacing', { configurable: true, get() { return this.__ls || '0px'; }, set(v) { this.__ls = String(v); } });
  const sp = (c) => parseFloat(c.__ls) || 0;
  P.measureText = function (t) { const m = mT.call(this, t), s = sp(this); if (!s) return m; const w = m.width + s * String(t).length; return new Proxy(m, { get: (o, k) => (k === 'width' ? w : o[k]) }); };
  const draw = (f) => function (t, x, y, ...r) { const s = sp(this); t = String(t); if (!s || t.length < 2) return f.call(this, t, x, y, ...r); const al = this.textAlign, W = this.measureText(t).width; let x0 = al === 'center' ? x - W / 2 : al === 'right' || al === 'end' ? x - W : x; this.textAlign = 'left'; for (const ch of t) { f.call(this, ch, x0, y); x0 += mT.call(this, ch).width + s; } this.textAlign = al; };
  P.fillText = draw(fT); P.strokeText = draw(sT); }
/* 형 12/16 '폰이 뜨뜻·밧데리 빨리 닳음': 모든 기기가 같이 쓰는 그림자 지도(4096²·2048²)를 매 장면 새로 그리던 것 → 아이폰(?phone=1)은 0.125초에 한 번만 다시 그림. 조명·기기는 거의 안 움직이고, 판이 도는 건 둥글어서 그림자가 같음. 한 장면 안에서는 같은 결정(반사 그리기 포함) */
if (typeof WebGL2RenderingContext !== 'undefined' && !WebGL2RenderingContext.prototype.__shThr) { const P = WebGL2RenderingContext.prototype, bf = P.bindFramebuffer, da = P.drawArrays, de = P.drawElements, cl = P.clear; P.__shThr = true;
  P.bindFramebuffer = function (t, f) { if (this.__shF && f && f === this.__shF) { const fr = window.__apFrame || 0; if (this.__shFr !== fr) { this.__shFr = fr; const n = performance.now(); this.__shGo = n - (this.__shT || 0) >= 125; if (this.__shGo) this.__shT = n; } this.__shSkip = !this.__shGo; } else this.__shSkip = false; return bf.call(this, t, f); };
  P.drawArrays = function (m, a, n) { if (this.__shSkip) return; return da.call(this, m, a, n); };
  P.drawElements = function (m, c, ty, o) { if (this.__shSkip) return; return de.call(this, m, c, ty, o); };
  P.clear = function (m) { if (this.__shSkip) return; return cl.call(this, m); }; }
const MD = -0.010; /* 스타일 1: 몸체를 1cm 낮춰 플래터가 두꺼워 보이게 — 판·바늘·암 높이는 그대로 */
const PIVOT_H = 0.030, DECK_Z = -0.022, FLOOR_Z = -0.080, FOV = 30 * Math.PI / 180, PHONE_Q = new URLSearchParams(location.search).get('phone') === '1', LITE = !PHONE_Q && (() => { try { return localStorage.getItem('apLite') === '1'; } catch (e) { return false; } })(), SHADOW = PHONE_Q ? 3072 : LITE ? 2048 : 4096; /* 형 12/16 가벼운 무드: 사양 낮은 PC(무드에서 3D 멈춤)는 아이폰처럼 — 그림자 2048·바닥 반사 없음·그림자 덜 그림·화면 1배 */ /* 형 12/16 '아이폰은 메모리 드는 빛 계산 빼': 1024는 판 둘레 그림자 깨짐 → 2048 (64MB → 16MB) */ if (PHONE_Q || LITE) window.__noRefl = true; if (LITE) window.__apLite = true; /* CD·카세트·라디오·TV 그리기도 화면 1배 (형 12/16 '라디오에도 안 들어갔어') */ /* 아이폰: 바닥 반사(거울 그리기) 안 함 — 기기 하나라 주변과의 관계 계산 필요 없음 */ /* 형 2026-12-09 '그림자 부분 표시 많이 남': FREE 첫 각도가 가까워져 그림자 칸이 크게 보임 → 4096(칸 절반). 되돌리려면 2048 + shaders.js 의 4096.0 도 2048.0 */
const KEEP = !PHONE_Q, DAYN = 6;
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
/* LP 3 = DJ 턴테이블 (형 2026-12-07 '기기 B, DJ 턴테이블부터 · 은색'): LP 1 몸체·버튼 자리 그대로, 판·톤암·볼륨만 DJ 기기 구조로 — 이름·로고 없음 */
const DJTUBE = G.bezier([0, 0, 0], [0.070 * Math.cos(-0.16), 0.070 * Math.sin(-0.16), -0.003], [P3[0] - 0.080 * CB, P3[1] + 0.080 * SB, -0.0085], P3, 40);   /* S자 관: 축에서 바깥으로 살짝, 끝에서 헤드셸 쪽으로 */
/* LP 4 뒷면 단자 (형 12/23 '판때기 2개 어색하다, 아래 칸에 좌우로 한 줄로'): 덧댄 판 없이 아래판(22.5mm)에 바로, 뒤에서 볼 때 왼쪽부터 PHONO L·R · GND …… DC IN · POWER. 좌우 끝에서 같은 거리 */
const SLR = { BY: SLIM_Y1(), ZC: -0.0565, LX: 0.1800, RX: 0.1570, GN: 0.1340, DC: -0.1486, SW: -0.1716, TZ: -0.0467 };
function SLIM_Y1() { return 0.1873; } /* = SLIM.Y1 (SLIM이 뒤에 정의돼서) */
const DJ_REAR = 0.0095; /* LP 2 뒷면 단자를 올리는 높이 */
export const DJF = { x: 0.1345, /* 형 12/20 'LP 1·3과 비슷한 위치로': 왼쪽 앞(-0.158)은 아이폰 화면 밖 */ y0: -0.168, r: 0.0190 /* 형 12/20 '볼륨 원 크기 옆 조명과 맞춰': 왼쪽 조명 손잡이와 같은 19mm (옛 13.5mm) */, dial: true };   /* 형 2026-12-08: 볼륨을 앞 왼쪽 다이얼로 (스트로브 등 자리) — 오른쪽 세로 밀대는 뺌. 되살리려면 render.before-djdial-1208.js */   /* 세로 볼륨 슬라이더: 가운데 y0, 위아래 ±4.5cm (가로 볼륨과 같은 길이) */
const DJLBL = [0.1090, -0.1935, 0.1600, -0.1425];   /* 다이얼 둘레 눈금 자리 */   /* DJ 몸체는 오른쪽으로 3.5cm 더 넓음: 볼륨이 쉬는 바늘과 안 겹치게 (실제 DJ 기기처럼 맨 오른쪽) */
/* LP 4 = 작은 상자형 (형 2026-12-09 '젊은이들 취향, 폭 확 줄이고 뚜껑 닫히게'): 판이 딱 들어가는 낮은 상자 + 앞면 스피커 둘 · 가운데 이어폰 구멍·버튼 셋·볼륨 노브, 톤암은 LP 1 일자 톤암. 되돌리려면 render.before-compact-1209.js */
export const CPB = { x0: -0.170, x1: 0.250, y0: -0.172, y1: 0.168, z0: -0.105, z1: DECK_Z };   /* 몸통 상자 (판 반지름 15.1cm + 여유 2cm, 오른쪽은 톤암 축) */
const CP_R = 0.030;   /* LP 4 모서리 반지름 (몸체·뚜껑·뚜껑 빛 줄 같이) */
export const CPF = { y: -0.172, z: -0.064, btn: [-0.0525, -0.0195, 0.0135, 0.0465] /* 형 12/19 '재생 앞 뒤 리턴' 네 개: 스피커와 노브 사이 가운데 */, br: 0.014, kx: 0.095, jack: -0.030, kr: 0.024,   /* 형 2026-12-09 저녁: 이어폰 구멍 뺌, 단추 반지름 6.8→14mm·노브 13.5→24mm로 크게, 옛 값 = render.before-cpbtn-1209.js */ sz: -0.064, sr: 0.030 };   /* 형 2026-12-09: 조작부는 처음처럼 앞면 가운데(뚜껑 닫고도 조작) — 이어폰 구멍 · 단추 셋 · 볼륨 노브, 양옆은 둥근 스피커 */
/* LP 4 '디지털' (형 2026-12-20 도면 + 'CD랑 세트로 디지털'): CD 4와 같은 무광 검정 · 평평한 터치 단추 · LED. 도면 1px = 0.647mm, 원점 = 판 가운데. 윗판은 판 자리가 앞뒤로 트여 판받침 옆면이 보이고, 팔 기둥은 몸통 뒤에 따로 섬 */
export const SLIM = { X0: -0.1928, X1: 0.2012, Y0: -0.2067, Y1: 0.1873 /* 형 12/20 새 도면 '길어지니까 세로형에서 안 이뻐': 39.4cm 정사각형, 판이 몸체 안쪽 위에 올라감 */, Z1: -0.0150, ZS: -0.0375, GAP: 0.0056, GIN: 0.0046 /* 윗판 22.5mm · 사이 5.6mm (안으로 들어간 목) · 아래판도 윗판과 같은 22.5mm (형 12/20 '막상 놓으니 너무 두껍네') */, GCH: 0.0014, Z0: -0.0656, R: 0.1565, FLOOR: -0.0668, MX: -0.1539, MY: 0.1423, BZ: -0.0085, RP: 0.0095 /* 왼쪽 모터 기둥 · 벨트 높이 · 풀리 반지름 */, PR: 0.0270, PZ: 0.0200, AZ: 0.0150 /* 팔 높이 */, TIP: 0.1760, BW: 0.0070,
  BTN: [0, 1, 2, 3].map((k) => [-0.1183 + k * 0.0310, -0.1810]), BR: 0.0120, VOL: [[0.0247, -0.1810], [0.1263, -0.1810]], LED: [0.0310, -0.1912, 0.1200, -0.1708] /* 형 12/20 '글자들 좀 크게' CD 4 글자 크기와 같게 */ /* 앞 가운데 한 줄: 단추 넷 · − 시간 + (도면의 회색 칸 = 버튼 자리) */ };
const SL_BACK = 0;   /* 정사각형이라 앞줄이 LP 1과 맞음 → 주변을 뒤로 물릴 필요 없음 */
const SL_DROP = SLIM.FLOOR - (-0.080), CPT = (st) => st.model === 'compact' || st.model === 'slim';   /* CPT: LP 1식 상판·스트로브 등이 없는 기기 */
/* 위에서 본 모양(왼쪽으로 도는 점들)을 세운 덩어리: 윗모서리만 ch만큼 깎음. 점 = [x, y, 매끈한 곡면이면 1] */
function slab(P, z0, z1, ch) { const n = P.length, v = [], tri = (...p) => p.forEach((q) => v.push(...q)), nm = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; };
  const E = P.map((p, i) => nm(p, P[(i + 1) % n])), V = P.map((p, i) => { const a = E[(i + n - 1) % n], b = E[i], d = 1 + a[0] * b[0] + a[1] * b[1]; return { m: [(a[0] + b[0]) / d, (a[1] + b[1]) / d], a, b, s: d > 1.9 }; }), zc = z1 - ch, K = Math.SQRT1_2, I = P.map((p, i) => [p[0] - V[i].m[0] * ch, p[1] - V[i].m[1] * ch]), un = (q) => { const l = Math.hypot(q[0], q[1]) || 1; return [q[0] / l, q[1] / l]; };
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, A = P[i], B = P[j], na = V[i].s ? un(V[i].m) : E[i], nb = V[j].s ? un(V[j].m) : E[i];
    tri([A[0], A[1], z0, ...na, 0], [B[0], B[1], z0, ...nb, 0], [B[0], B[1], zc, ...nb, 0]); tri([A[0], A[1], z0, ...na, 0], [B[0], B[1], zc, ...nb, 0], [A[0], A[1], zc, ...na, 0]);
    tri([A[0], A[1], zc, na[0] * K, na[1] * K, K], [B[0], B[1], zc, nb[0] * K, nb[1] * K, K], [...I[j], z1, nb[0] * K, nb[1] * K, K]); tri([A[0], A[1], zc, na[0] * K, na[1] * K, K], [...I[j], z1, nb[0] * K, nb[1] * K, K], [...I[i], z1, na[0] * K, na[1] * K, K]); }
  const L = I.map((_, i) => i), cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);   /* 윗면: 귀 자르기 */
  for (let g = 0; L.length > 2 && g < 20000; g++) { let cut = false; for (let i = 0; i < L.length; i++) { const a = I[L[(i + L.length - 1) % L.length]], b = I[L[i]], c = I[L[(i + 1) % L.length]]; if (cr(a, b, c) <= 1e-13) continue; if (L.some((q) => { const p = I[q]; return p !== a && p !== b && p !== c && cr(a, b, p) > 0 && cr(b, c, p) > 0 && cr(c, a, p) > 0; })) continue;
    tri([...a, z1, 0, 0, 1], [...b, z1, 0, 0, 1], [...c, z1, 0, 0, 1]); L.splice(i, 1); cut = true; break; } if (!cut) break; }
  return new Float32Array(v); }
const CP_DROP = -0.030;   /* 몸통이 높아 바닥을 3cm 내림 (빈티지처럼) */
const RX = (a) => { const m = G.ident(), c = Math.cos(a), s = Math.sin(a); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; };   /* x축 회전: RX(π/2) = 위(+z)를 앞(−y)으로 */
const xf = (d, M) => { const o = new Float32Array(d.length); for (let i = 0; i < d.length; i += 6) { const x = d[i], y = d[i + 1], z = d[i + 2], nx = d[i + 3], ny = d[i + 4], nz = d[i + 5]; o[i] = M[0] * x + M[4] * y + M[8] * z + M[12]; o[i + 1] = M[1] * x + M[5] * y + M[9] * z + M[13]; o[i + 2] = M[2] * x + M[6] * y + M[10] * z + M[14]; o[i + 3] = M[0] * nx + M[4] * ny + M[8] * nz; o[i + 4] = M[1] * nx + M[5] * ny + M[9] * nz; o[i + 5] = M[2] * nx + M[6] * ny + M[10] * nz; } return o; };   /* 정점 묶음을 그 자리로 옮겨 굳힘 */
const LP1F = -0.198, LP1R = -0.004, VF = -0.208, VR = -0.004, DJR = -0.0120, DJRL = -0.0102; /* 형 12/19 '나머지 2개도 앞부분 늘려주고': LP 2(dj)는 LP 1과 같은 앞면, LP 3(vintage) 받침 -200 → -208mm · DJR·DJRL = LP 2 단추·글자 줄 */ /* 형 12/19 '축은 그대로, 모양만 앞으로 살짝': LP 1 몸체 앞면 -190 → -198mm, 앞줄(단추·볼륨·다이얼)은 4mm 앞으로 (listen.js byo·fcy와 같은 값) */
const STROBE = [-0.158, -0.160 + LP1R], LAMP = [STROBE[0] + 0.7026 * 0.024, STROBE[1] + 0.7115 * 0.024, -0.013];
const LOOK = 'glass', XRAY = LOOK === 'xray', GLASSL = LOOK === 'glass', XRAY_ALL = true;   /* 투명 기기 속 모습: 'xray' = 한 색 빛 (형 12/9 '훨 나은 거 같아') · 'glass' = 크롬 속 + 유리 모서리 빛 (형 12/9 '시험 삼아 하나') */   /* 형 2026-12-09 '엑스레이 더 다듬기': 기기 전체를 한 색 엑스레이로. 속만 = XRAY_ALL false */   /* 형 2026-12-09 '엑스레이처럼 단색으로': 투명 기기 속을 한 색 빛으로, 겹친 곳은 더 밝게. 옛 컬러 속 = false */
/* 선을 부드럽게 (형 12/12 '선이 급격하게 꺾였어'): 지나갈 점들을 Catmull-Rom 곡선으로 잇고, 바닥(zmin) 밑으로는 안 내려감 */
/* 형 12/12 '선들의 그림자는?': 선 아래 바닥에 깔 납작한 띠 (공중에 뜬 부분은 넓고 옅게 = 띠 폭이 높이만큼 넓어짐) */
/* 형 12/12 '양쪽 후광 말고 그림자': 스탠드 빛(Lt)에서 선을 바닥에 실제로 비춘 자리에 띠를 깖 → 빛 반대쪽 한쪽으로만 떨어짐. 바닥에 닿은 곳 SH_ON, 떠 있는 곳 SH_UP, 떠 있는 끝은 기기 밑까지 이어서 서서히 사라짐 */
function smoothPath(pts, n = 12, zmin = -9) { const out = [];
  for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let j = i ? 1 : 0; j <= n; j++) { const t = j / n, t2 = t * t, t3 = t2 * t; const q = [0, 1, 2].map((k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)); q[2] = Math.max(zmin, q[2]); out.push(q); } }
  return out; }
const SH_ON = 0.43, SH_UP = 0.18;
function ribbon(path, r, zf, Lt) { const pts = path.map((p) => [p[0], p[1], p[2], 1]), LH = 0.23;   /* 갓 가운데 높이 */
  const ext = (e, q) => { if (e[2] - zf < 0.012) return []; const dx = e[0] - q[0], dy = e[1] - q[1], l = Math.hypot(dx, dy) || 1, o = []; for (let k = 1; k <= 8; k++) { const d = 0.075 * k / 8, t = Math.max(0, (k - 3) / 5); o.push([e[0] + dx / l * d, e[1] + dy / l * d, e[2], 1 - t * t * (3 - 2 * t)]); } return o; };
  const n0 = path.length, all = ext(path[0], path[1]).reverse().concat(pts, ext(path[n0 - 1], path[n0 - 2])), n = all.length, o = [], z = zf + 0.0003;
  const dir = (a, i) => { const q = a[Math.min(n - 1, i + 1)], b = a[Math.max(0, i - 1)], dx = q[0] - b[0], dy = q[1] - b[1], l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };
  const K = all.map((p) => { const dx = p[0] - Lt[0], dy = p[1] - Lt[1], d = Math.hypot(dx, dy) || 1, k = 1.1 * Math.tanh(d / LH / 1.1); return [dx / d * k, dy / d * k]; });   /* 높이 1당 그림자가 밀리는 거리 */
  const F = all.map((p, i) => { const c = Math.max(r, p[2] - zf); return [p[0] + K[i][0] * c, p[1] + K[i][1] * c]; });
  const P = F.map((f, i) => { const [tx, ty] = dir(F, i), kp = Math.abs(K[i][0] * ty - K[i][1] * tx), h = Math.max(0, all[i][2] - zf - r), w0 = r * (1.1 + 0.5 * kp), w = w0 + h * 0.55, s = 1 / (1 + Math.pow(h / 0.012, 1.3));   /* 갓이 커서 뜬 만큼 넓게 번지고 진하기는 그만큼 서서히 빠짐 */ return [f[0] - ty * w, f[1] + tx * w, f[0] + ty * w, f[1] - tx * w, (SH_UP * 0.35 + (SH_ON - SH_UP * 0.35) * s) * all[i][3]]; });
  for (let i = 0; i < n - 1; i++) { const a = P[i], b = P[i + 1]; o.push(a[0], a[1], z, 1, a[4], 0, a[2], a[3], z, -1, a[4], 0, b[0], b[1], z, 1, b[4], 0, a[2], a[3], z, -1, a[4], 0, b[2], b[3], z, -1, b[4], 0, b[0], b[1], z, 1, b[4], 0); } return new Float32Array(o); }
/* 형 12/12 '선이 너무 가지런해, 억지로 놓인 느낌': 바닥에 놓인 부분만 선마다 다르게 느슨히 흔듦 (양 끝 단자 쪽은 그대로) */
function loose(path, seed, amp = 0.014, zf = null) { const n = path.length; if (n < 4) return path; const L = [0]; for (let i = 1; i < n; i++) L.push(L[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1], path[i][2] - path[i - 1][2]));
  const T = L[n - 1], r = (k) => { const x = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); }, f1 = 4 + r(1) * 3, f2 = 9 + r(2) * 5, p1 = r(3) * 6.28, p2 = r(4) * 6.28, a = amp * (0.6 + r(5) * 0.8), sm = (e0, e1, x) => { const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
  return path.map((p, i) => { const q = path[Math.min(n - 1, i + 1)], o = path[Math.max(0, i - 1)], dx = q[0] - o[0], dy = q[1] - o[1], dl = Math.hypot(dx, dy) || 1, env = sm(0.04, 0.34, L[i]) * sm(0.04, 0.34, T - L[i]), w = a * env * Math.sin(L[i] * f1 + p1) /* 잔물결은 뺌: 뻣뻣한 선 */; return [p[0] - dy / dl * w, p[1] + dx / dl * w, p[2]]; }); }
/* 형 12/12 '케이블이 흐물거리지 않아, 탄력이 있거든': 뻣뻣한 선. 위에서 본 길은 하나의 부드러운 곡선(토막 잇기 X), 높이는 한쪽이 수평으로 물린 탄성 막대가 제 무게로 휘어 바닥에 서서히 닿는 모양 z = h(4t³-3t⁴). bend = 단자에서 휘는 반지름(굵을수록 큼) */
function hang(C, zf, h0, h1, bend, n = 170) { const P = []; for (let i = 0; i <= n; i++) { const t = i / n; let Q = C.map((c) => [c[0], c[1]]); while (Q.length > 1) Q = Q.slice(1).map((q, k) => [Q[k][0] + (q[0] - Q[k][0]) * t, Q[k][1] + (q[1] - Q[k][1]) * t]); P.push(Q[0]); }
  const L = [0]; for (let i = 1; i <= n; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const T = L[n], up = (h, q) => { if (!(h > 0)) return 0; const D = Math.min(T * 0.5, Math.max(0.22, 2 * Math.sqrt(12 * h * bend))), t = Math.max(0, 1 - q / D); return h * (4 * t * t * t - 3 * t * t * t * t); };
  return P.map((p, i) => [p[0], p[1], zf + up(h0, L[i]) + up(h1, T - L[i])]); }
const PH_AY = (window.__phM || {}).ay || 0.0001;   /* 폰 무드 앰프 자리: 손잡이가 앞판보다 22mm 튀어나와 있어, 정면에서 두 기기 아랫선이 한 줄로 보이는 자리 (형 12/13 '앞줄 딱 맞춰, 진공관이 더 앞에 있어') */
const uCurve = (a, b, more = 0, wide = 0) => { const dx = Math.abs(b[0] - a[0]), dr = Math.sign(b[0] - a[0]) || 1, H = 0.36 + dx * 0.20 + more, w = (Math.max(0, 0.13 - dx / 2) * 1.5 + wide) * dr; return [a, [a[0], a[1] + H * 0.3], [a[0] - w, a[1] + H], [b[0] + w, b[1] + H], [b[0], b[1] + H * 0.3], b]; };   /* 뒤로 나갔다 크게 돌아오는 길 */
/* 내려오는 구간과 옆으로 도는 구간을 겹쳐, 바닥 닿는 곳이 꺾여 보이지 않게 (형 12/12) */
const awayCurve = (a, dr, back) => [a, [a[0], a[1] + 0.11], [a[0] + dr * 0.01, a[1] + back], [a[0] + dr * 0.20, a[1] + back + 0.02], [a[0] + dr * 0.50, a[1] + back + 0.01], [a[0] + dr * 0.95, a[1] + back + 0.05]];   /* 뒤로 나가 화면 밖으로 */
/* 다른 선과 엇갈리는 곳은 그 위로 타고 넘음 (파고들지 않게) */
function over(path, others, r) { const n = path.length, L = [0]; for (let i = 1; i < n; i++) L.push(L[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1])); const up = [];
  for (const [o, ro] of others) for (let i = 1; i < n; i++) { const a = path[i - 1], b = path[i]; for (let j = 1; j < o.length; j++) { const c = o[j - 1], d = o[j], x1 = b[0] - a[0], y1 = b[1] - a[1], x2 = d[0] - c[0], y2 = d[1] - c[1], q = x1 * y2 - y1 * x2; if (Math.abs(q) < 1e-12) continue; const t = ((c[0] - a[0]) * y2 - (c[1] - a[1]) * x2) / q, u = ((c[0] - a[0]) * y1 - (c[1] - a[1]) * x1) / q; if (t < 0 || t > 1 || u < 0 || u > 1) continue; const zs = a[2] + (b[2] - a[2]) * t, zo = c[2] + (d[2] - c[2]) * u, need = zo + r + ro - zs; if (need > 0 && zo - zs < r + ro) up.push([L[i - 1] + (L[i] - L[i - 1]) * t, need]); } }
  return up.length ? path.map((p, i) => { let z = 0; for (const [l, h] of up) { const t = Math.min(1, Math.abs(L[i] - l) / Math.max(0.085, Math.min(0.20, l, L[n - 1] - l))); z = Math.max(z, h * (1 - t * t) * (1 - t * t)); } return [p[0], p[1], p[2] + z]; }) : path; }
const LAMP0 = { l: [1.0, 0.42, 0.10], b: [2.6, 1.4, 0.45], s: [0.16, 0.07, 0.025], e: [0.42, 0.12, 0.012] };   /* 스탠드 기본 주황: 주변에 비치는 빛 · 전구 · 갓 천 · 갓이 빛나는 색 */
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
const VLBL = [-0.174, -0.183, 0.132, -0.148], MLBL = [-0.140, -0.1865, 0.020, -0.1580], MLBL2 = [0.095, -0.1885, 0.165, -0.1755]; /* 형 2026-12-06: 재생 버튼과 같은 줄, 글자는 버튼 글자와 같은 높이 */ /* 볼륨 가로 (형 2026-12-06): 글자는 홈 아래 가운데 */ // MLBL: 스타일 1 인쇄 자리 (버튼 앞 PLAY·PAUSE·STOP, 오른쪽 33⅓ RPM) // 빈티지 상판 인쇄 자리 x0,y0,x1,y1 (형 2026-11-29: 가라드처럼 레터링)
const TXT_FS = `#version 300 es
precision highp float; in vec3 vP, vN, vO; out vec4 o; uniform sampler2D uTex; uniform vec4 uRect, uInk; uniform float uLine, uBack;
void main() { vec2 uv = uBack > 0.5 ? vec2((uRect.z - vO.x) / (uRect.z - uRect.x), (vO.z - uRect.y) / (uRect.w - uRect.y)) : vec2((vO.x - uRect.x) / (uRect.z - uRect.x), (vO.y - uRect.y) / (uRect.w - uRect.y)); float a = texture(uTex, uv).a; if (a < 0.02 || (uBack > 0.5 ? vN.y < 0.5 : vN.z < 0.5)) discard; /* uBack: 뒷면 인쇄 (뒤에서 볼 때 왼쪽 = +x) */ o = uLine > 0.5 ? vec4(vec3(0.92), a * 0.9) : vec4(uInk.rgb, a * uInk.a); }`; /* 선만: 인쇄 글자 흰색 (형 2026-12-01) */
/* 앰프 윗판 유리 (형 12/12 '상단에 유리 깔자, 관도 불빛도 좀 반사되고 고급스러울 듯'): 거울 자리에서 본 앰프 그림(uTex)을 유리 면에 얹음. 비스듬히 볼수록 더 비침 (실제 유리의 반사율), 가장자리·관 구멍은 연마한 모서리처럼 가는 빛 */
const PANE_FS = `#version 300 es
precision highp float; in vec3 vP, vN, vO; out vec4 o; uniform sampler2D uTex; uniform vec2 uRes; uniform vec3 uEye; uniform vec4 uRect; uniform vec3 uHole[4]; uniform float uG, uR;
void main() { vec3 EC = vec3(1.0, 0.80, 0.56) * uG;
  if (vN.z < -0.5) discard;   /* 유리 아랫면: 옆면 빛이 칠해져 윗판 전체에 갈색 막이 깔리던 것 (형 12/13 '앰프 색이 틀리네') */
  /* 형 12/13 '유리가 사면이 하얗게 보이니 어색': 모서리가 네 변 다 같은 베이지로 칠해져 있었음 → 평소엔 검게 묻히고 관(큰 300B) 가까운 자리만 은은히 빛이 걸림 */
  float lit = 0.0; for (int i = 0; i < 4; i++) { float d = length(vO.xy - uHole[i].xy), s = uHole[i].z > 0.016 ? 0.050 : 0.024; lit += (uHole[i].z > 0.016 ? 1.0 : 0.5) * exp(-d * d / (s * s)); } lit = min(lit, 1.0);
  if (vN.z < 0.5) { o = vec4(vec3(0.020, 0.019, 0.018) + EC * 0.22 * lit, 0.75); return; }
  float e = min(min(vO.x - uRect.x, uRect.z - vO.x), min(vO.y - uRect.y, uRect.w - vO.y)), px = max(fwidth(vO.x), fwidth(vO.y)), w = 0.0007;
  for (int i = 0; i < 4; i++) { float d = length(vO.xy - uHole[i].xy) - uHole[i].z; if (d < 0.0) discard; e = min(e, d); }
  float ed = (1.0 - smoothstep(w, w + px, e)) * min(1.0, w / px) * (0.10 + 0.90 * lit);
  vec2 uv = gl_FragCoord.xy / uRes; vec3 r3 = vec3(0.0);   /* 형 12/12 '바닥 유리 반사는 약간 블러, 분위기만': 관 밑동 가까이는 덜, 멀수록 더 흐림 (실제 크기 기준이라 확대해도 같은 느낌) */
  float bd = 1.0; for (int i = 0; i < 4; i++) bd = min(bd, length(vO.xy - uHole[i].xy) - uHole[i].z);
  float rad = mix(0.0030, 0.0085, smoothstep(0.0, 0.050, bd)) / max(0.5 * (length(dFdx(vO.xy)) + length(dFdy(vO.xy))), 1e-6), lod = max(0.0, log2(rad * 0.42 * float(textureSize(uTex, 0).x) / uRes.x));
  for (int i = 0; i < 32; i++) { float a = float(i) * 2.39996, q = sqrt((float(i) + 0.5) / 32.0); r3 += pow(textureLod(uTex, uv + vec2(cos(a), sin(a)) * q * rad / uRes, lod).rgb, vec3(3.0)); } r3 /= 32.0;
  float c = max(dot(normalize(uEye - vP), vec3(0.0, 0.0, 1.0)), 0.0), F = 0.04 + 0.96 * pow(1.0 - c, 5.0); F = min(1.0, F * 2.8);   /* 유리 앞뒤 두 면 */
  o = vec4(pow(r3 * vec3(1.15, 0.92, 0.72) * F * uR, vec3(1.0 / 2.2)) + EC * ed * 0.22, 0.34); }`;   /* 끝 숫자 = 유리 밑 판이 보이는 정도: 낮을수록 검은 유리 (윗판이 밝게 비쳐 뿌옇던 것) */
/* 트랜스 덮개 앞면에 비친 관 (형 12/13 사진 '후면에도 은은하게 반사됨'): 무광 칠이라 많이 흐리고 옅게, 위로 갈수록 더 옅게 */
const COVER_FS = `#version 300 es
precision highp float; in vec3 vP, vN, vO; out vec4 o; uniform sampler2D uTex; uniform vec2 uRes; uniform vec3 uEye; uniform float uR;
void main() { vec2 uv = gl_FragCoord.xy / uRes; vec3 r3 = vec3(0.0); float ws = 0.0;
  float rad = 0.0055 / max(0.5 * (length(dFdx(vP)) + length(dFdy(vP))), 1e-6), lod = max(0.0, log2(rad * 0.42 * float(textureSize(uTex, 0).x) / uRes.x));
  for (int i = 0; i < 24; i++) { float a = float(i) * 2.39996, q = sqrt((float(i) + 0.5) / 24.0), w = exp(-2.0 * q * q); r3 += w * pow(textureLod(uTex, uv + vec2(cos(a), sin(a)) * q * rad * 1.5 / uRes, lod).rgb, vec3(2.2)); ws += w; } r3 /= ws;
  /* 형 12/13 '후면의 빛이 뭐이리 현란함? 그냥 느낌만 윤곽 있는 정도': 색은 거의 빼고, 밝은 필라멘트는 눌러서 관 윤곽만 */ float Y = dot(r3, vec3(0.3, 0.6, 0.1)); r3 = mix(vec3(Y) * vec3(1.06, 1.0, 0.92), r3, 0.22) * (Y / (Y + 0.014)) * (0.050 / (0.050 + Y));
  float c = abs(dot(normalize(uEye - vP), vec3(0.0, 1.0, 0.0))), F = 0.16 + 0.84 * pow(1.0 - c, 4.0), e = smoothstep(0.1160, 0.1100, abs(vO.x)) * smoothstep(0.1795, 0.1700, vO.z);
  o = vec4(pow(r3 * F * uR * e, vec3(1.0 / 2.2)), 1.0); }`;
/* 무드 바닥의 흐린 반사 (형 12/12 '바닥에 기기·스탠드가 비치는 블러 반사'): 바닥에서 뒤집어 그린 그림을, 물건이 바닥에서 높이 떨어진 만큼 더 흐리고 옅게 */
const FLB_VS = `#version 300 es
out vec2 uv; void main() { vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); uv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;
const FLB_FS = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D uC; uniform highp sampler2D uD; uniform mat4 uInv; uniform vec3 uE; uniform float uFz, uK; uniform vec2 uRes;
vec3 wp(vec2 t, float d) { vec4 p = uInv * vec4(t * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
void main() { vec3 r = normalize(wp(uv, 0.5) - uE); if (r.z <= 0.001) { o = vec4(0.0); return; }
  float D = (uFz - uE.z) / r.z, sp = uK / D, S = 0.045 * sp, hs = 0.0, n = 0.0; vec2 as = vec2(0.75, 1.25);   /* 세로로 조금 더 번짐 (새틴 바닥) */
  for (int i = 0; i < 40; i++) { float a = float(i) * 2.39996, q = sqrt((float(i) + 0.5) / 40.0), w = 1.05 - q; vec2 t = uv + vec2(cos(a), sin(a)) * as * q * S / uRes; float d = texture(uD, t).r; if (d < 0.99999) { hs += clamp(wp(t, d).z - uFz, 0.0, 0.5) * w; n += w; } }
  if (n <= 0.0) { o = vec4(0.0); return; }
  float h = hs / n, rp = min(0.0018 + h * 0.16, 0.040) * uK / (D + h / r.z), lod = max(0.0, log2(rp * 0.40)); vec3 c = vec3(0.0); float W = 0.0;
  for (int i = 0; i < 40; i++) { float a = float(i) * 2.39996, q = sqrt((float(i) + 0.5) / 40.0), w = exp(-2.2 * q * q); c += pow(textureLod(uC, uv + vec2(cos(a), sin(a)) * as * q * rp * 1.35 / uRes, lod).rgb, vec3(2.2)) * w; W += w; }
  o = vec4(pow(c / W * exp(-h * 3.2) * smoothstep(0.0, 0.55, n / 15.3), vec3(1.0 / 2.2)), 1.0); }`;   /* 형 12/13 '바닥 그림자 이상해, 군데군데': 둘레에 물건이 하나라도 걸리면 반사가 확 켜져서 물건 윤곽 따라 직선 경계 → 걸린 만큼(n, 다 걸리면 약 15.3) 서서히 */
const inv4 = (m) => { const a = Array.from({ length: 4 }, (_, r) => [...Array.from({ length: 4 }, (_, c) => m[c * 4 + r]), ...Array.from({ length: 4 }, (_, c) => (c === r ? 1 : 0))]);
  for (let i = 0; i < 4; i++) { let p = i; for (let r = i + 1; r < 4; r++) if (Math.abs(a[r][i]) > Math.abs(a[p][i])) p = r; [a[i], a[p]] = [a[p], a[i]]; const d = a[i][i] || 1e-12; a[i] = a[i].map((v) => v / d); for (let r = 0; r < 4; r++) if (r !== i) { const f = a[r][i]; a[r] = a[r].map((v, c) => v - f * a[i][c]); } }
  const o = new Float32Array(16); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) o[c * 4 + r] = a[r][c + 4]; return o; };
/* 폰 무드 스탠드 (형 12/13 '너무 작아서 어색, 개별로 보면서 크기·위치'): 조명마다 [세로], [가로] = [크기(1 = 실제), 좌우, 앞뒤] */
const PH_LAMP4P = { wood: [0.700, 0.700, 0.220], desk: [1.000, 0.700, 0.220], arch: [1.100, 0.700, 0.220] /* 형 12/13 'LP 4에선 너무 작아, 키워서' */, globe: [0.900, 0.700, 0.220], shade: [0.780, 0.700, 0.220], dome: [0.860, 0.700, 0.220], clef: [0.700, 0.700, 0.220], jazz: [0.700, 0.700, 0.220], logo: [0.700, 0.660, 0.260] };   /* LP 4 세로: 판 바로 뒤에서 오른쪽 뒤로 (형 12/13 '위치가 애매하니 가로처럼 오른쪽으로') */
const PH_LAMP4 = { wood: [0.600, 0.840, -0.010], desk: [0.600, 0.820, -0.070], arch: [0.640, 0.820, -0.070] /* 갓이 기기 쪽을 보게 돌리면서 조금 작게·앞으로: 위가 안 잘리게 */, globe: [0.740, 0.840, -0.010], shade: [0.600, 0.850, -0.010], dome: [0.660, 0.840, -0.010], clef: [0.540, 0.840, -0.010], jazz: [0.540, 0.840, -0.010], logo: [0.640, 0.880, 0.010] };   /* LP 4 가로: 앰프가 없어 비어 있는 오른쪽에 세움 (형 12/13 '가로는 ㅠㅠ 오른쪽으로 이동하는 건 어때') — 판 뒤에 서면 위가 잘리고 받침이 안 보였음 */
const PH_LAMP = { wood: [[0.740, 0.560, 0.315], [0.760, 0.475, 0.262]], desk: [[1.150, 0.535, 0.315], [0.880, 0.450, 0.240]], arch: [[1.010, 0.535, 0.315], [0.920, 0.420, 0.300]] /* 형 12/13 '전체 사이즈 좀 줄여' ×0.88 */ /* 관절 스탠드 가로: 받침이 턴테이블 뒤로 안 숨게 조금 뒤·오른쪽 */ /* 형 12/13 '갓조명은 좀 잘려도 되니 키워줘, 스케일상 너무 작아 더 위에서 비춰야' (전: 0.94 / 0.70) */, globe: [[1.000, 0.555, 0.315], [0.940, 0.490, 0.270]], shade: [[0.840, 0.565, 0.315], [0.740, 0.475, 0.262]], dome: [[0.920, 0.560, 0.315], [0.820, 0.480, 0.265]], clef: [[0.780, 0.550, 0.310], [0.620, 0.480, 0.255]], jazz: [[0.780, 0.550, 0.310], [0.620, 0.480, 0.255]], logo: [[0.820, 0.625, 0.375], [0.840, 0.530, 0.305]] };   /* 가로의 높은음자리는 더 키우면 위가 많이 잘려 그대로 */
export const glOf = (canvas) => canvas.getContext('webgl2', { antialias: true, alpha: false, stencil: KEEP, preserveDrawingBuffer: KEEP });
export const shOf = () => ({ std: [STD_VS, STD_FS], rec: [REC_VS, REC_FS], etc: [[STD_VS, TXT_FS], [STD_VS, DEPTH_FS], [STD_VS, PANE_FS], [STD_VS, COVER_FS]] });
export class Renderer {
  constructor(canvas) {
    const gl = this.gl = glOf(canvas);   /* KEEP: 형 12/18 '무드 화면 무거운 거 고쳐줘' — 안 움직이는 건 그려 둔 걸 그대로 둠 */
    if (!gl) throw new Error('WebGL2 is required');
    this.canvas = canvas;
    this.std = G.program(gl, STD_VS, STD_FS); this.txt = G.program(gl, STD_VS, TXT_FS); this.rec = G.program(gl, REC_VS, REC_FS); this.dep = G.program(gl, STD_VS, DEPTH_FS); this.pane = G.program(gl, STD_VS, PANE_FS); this.cover = G.program(gl, STD_VS, COVER_FS);
    const m = (d) => G.mesh(gl, d), L = G.lathe, at = (d, x, y, z = 0) => [d, [x, y, z]];
    const foot = L([[0, FLOOR_Z], [0.026, FLOOR_Z], [0.028, FLOOR_Z + 0.002], [0.028, -0.066], [0.024, -0.062], [0, -0.062]], 32);
    const led = L([[0.0016, 0], [0.0016, 0.0006], [0, 0.0006]], 12);
    /* 버튼 아이콘 (형 2026-12-07 '동그라미 있으니 뭐가뭔지 모르겠어'): 동그라미 불 대신 ▶ 처음부터 · ❚❚ 잠시 멈춤 · ↩ 멈춤(바늘 돌아감). 버튼 윗면에 얇게, 불은 예전처럼 아이콘이 켜짐 */
    const LPI = [1, 0, 3, 2];   /* 형 12/19 '모든 4개짜리 순서는 TAPE 기준으로 통일': 앞 곡 · 재생 · 리턴 · 뒤 곡 (CD·TAPE와 같은 줄) */
    const ico = (kind, cx, cy, z, k) => {
      const v = [], P = (x, y) => [cx + x * 0.001 * k, cy + y * 0.001 * k, z, 0, 0, 1], T3 = (a, b, c) => v.push(...P(...a), ...P(...b), ...P(...c)), R = (x0, y0, x1, y1) => { T3([x0, y0], [x1, y0], [x1, y1]); T3([x0, y0], [x1, y1], [x0, y1]); };
      if (kind === 0) { T3([-3.5, -2], [0.1, 0], [-3.5, 2]); R(1.0, -2, 2.0, 2); R(2.8, -2, 3.8, 2); }   /* 형 12/19 '버튼 하나 더: 재생 앞 뒤 리턴': ▶❚❚ 재생·일시정지 한 단추 · |◀ 앞 곡 · ▶| 뒤 곡 · ↩ 리턴 */
      else if (kind === 1) { R(-2.3, -2, -1.4, 2); T3([2.3, -2], [2.3, 2], [-1.2, 0]); }
      else if (kind === 2) { T3([-2.3, -2], [1.2, 0], [-2.3, 2]); R(1.4, -2, 2.3, 2); }
      else { const r0 = 1.0, r1 = 1.9, cx2 = 0.4; R(-1.6, 1.0, cx2, 1.9); R(-0.6, -1.9, cx2, -1.0); /* 위 막대 · 아래 막대 */
        for (let i = 0; i < 12; i++) { const a0 = Math.PI / 2 - i / 12 * Math.PI, a1 = Math.PI / 2 - (i + 1) / 12 * Math.PI, q = (r, a) => [cx2 + r * Math.cos(a), r * Math.sin(a)]; T3(q(r0, a0), q(r1, a0), q(r1, a1)); T3(q(r0, a0), q(r1, a1), q(r0, a1)); }
        T3([-0.6, -2.7], [-2.3, -1.45], [-0.6, -0.2]); /* 왼쪽을 가리키는 화살촉 */ }
      return new Float32Array(v);
    };
    const [rx, ry] = [PIVOT_X + REST_PT[0] * Math.cos(ALPHA_REST) - REST_PT[1] * Math.sin(ALPHA_REST), PIVOT_Y + REST_PT[0] * Math.sin(ALPHA_REST) + REST_PT[1] * Math.cos(ALPHA_REST)];
    const [rxm, rym] = [PIVOT_X + REST_PT[0] * Math.cos(ALPHA_REST_M) - REST_PT[1] * Math.sin(ALPHA_REST_M), PIVOT_Y + REST_PT[0] * Math.sin(ALPHA_REST_M) + REST_PT[1] * Math.cos(ALPHA_REST_M)];
    const restZ = PIVOT_H + REST_PT[2] + 0.005 * REST_PT[0] / ARM_LE - 0.0042;
    const VR = VTUBE[20], [rxv, ryv] = [PIVOT_X + VR[0] * Math.cos(ALPHA_REST) - VR[1] * Math.sin(ALPHA_REST), PIVOT_Y + VR[0] * Math.sin(ALPHA_REST) + VR[1] * Math.cos(ALPHA_REST)], restZv = PIVOT_H + VR[2] + 0.005 * VR[0] / ARM_LE - 0.0040; /* 빈티지 거치대는 빈티지 관 아래 (형 2026-11-29: 판 위에 있던 것) */
    this._vRest = [rxv, ryv, PIVOT_H + VR[2] + 0.005 * VR[0] / ARM_LE]; this._vPiv = [PIVOT_X, PIVOT_Y]; { const k = 9, D9 = DJTUBE[k], a = ALPHA_REST_M; this._djRest = [PIVOT_X + D9[0] * Math.cos(a) - D9[1] * Math.sin(a), PIVOT_Y + D9[0] * Math.sin(a) + D9[1] * Math.cos(a), PIVOT_H + D9[2] + 0.005 * D9[0] / ARM_LE]; }
    this.m = {
      floor: m(G.box(-60, -60, FLOOR_Z - 0.02, 60, 60, FLOOR_Z)),
      feet: m(G.merge(at(foot, -0.150, -0.163), at(foot, 0.235, -0.163), at(foot, -0.150, 0.155), at(foot, 0.235, 0.155))),
      body: m(G.rbox(-0.185, LP1F, 0.27, 0.19, -0.062, -0.030, 0.014, 0.002)),
      plate: m(G.rbox(-0.183, LP1F + 0.002, 0.268, 0.188, -0.030, DECK_Z, 0.012, 0.0018)),
      platter: m(L([[0, -0.0215], [0.164, -0.0215], [0.1645, -0.0205], [0.1645, -0.0072], [0.1625, -0.0045], [0.1535, -0.0036], [0.1535, -0.0025], [0, -0.0025]], 160)),
      aPlatter: m(L([[0, DECK_Z + MD + 0.0008], [0.1490, DECK_Z + MD + 0.0008], [0.1505, DECK_Z + MD + 0.0023], [0.1505, -0.0185], [0.1502, -0.0182], [0.1488, -0.0182], [0.1488, -0.0136], [0.1502, -0.0136], [0.1505, -0.0133] /* 벨트 홈: 폭 4.6mm · 깊이 1.7mm, 입구 모서리 0.3mm 깎음 (형 12/23 '플레이트에 홈이 있어서 안에 맞춰져야 안 벗겨지지') */, [0.1505, -0.0038], [0.1492, -0.0025], [0, -0.0025]], 160)), aMat: m(L([[0.1480, -0.0025], [0.1480, -0.0013], [0, -0.0013]], 96)), /* 판 크기와 거의 같게 (형 2026-11-29: 튀어나오면 고급감 떨어짐) */ /* 스타일 1: 두꺼운 아크릴 플래터 (형 2026-11-29) */
      mat: m(L([[0.1495, -0.0025], [0.1495, -0.0013], [0, -0.0013]], 96)),
      spindle: m(L([[0.0036, -0.003], [0.0036, 0.009], [0.003, 0.0108], [0.0015, 0.0115], [0, 0.0115]], 24)),
      /* LP 스테빌라이저 3종 (형 2026-12-10 사진): 은색 홈 줄 + 초록 수평계 / 검정 콘 + 파란 수평계 / 검정 허리형 + 흑단 윗판 */
      lpStabS: m(L([[0.0037, 0.0002], [0.0255, 0.0002], [0.0260, 0.0008], [0.0260, 0.0026], [0.0240, 0.0040], [0.0200, 0.0046], [0.0200, 0.0062], [0.0188, 0.0066], [0.0188, 0.0074], [0.0200, 0.0078], [0.0200, 0.0094], [0.0188, 0.0098], [0.0188, 0.0106], [0.0200, 0.0110], [0.0200, 0.0126], [0.0188, 0.0130], [0.0188, 0.0138], [0.0200, 0.0142], [0.0200, 0.0186], [0.0196, 0.0192], [0.0110, 0.0192], [0.0110, 0.0188], [0, 0.0188]], 128)), lpStabSt: m(L([[0.0110, 0.0187], [0.0110, 0.01885], [0, 0.01885]], 64)),
      lpStabC: m(L([[0.0037, 0.0002], [0.0255, 0.0002], [0.0260, 0.0008], [0.0260, 0.0030], [0.0250, 0.0036], [0.0215, 0.0064], [0.0172, 0.0100], [0.0160, 0.0122], [0.0162, 0.0140], [0.0175, 0.0150], [0.0178, 0.0186], [0.0172, 0.0194], [0.0085, 0.0194], [0.0085, 0.0190], [0, 0.0190]], 128)), lpStabCt: m(L([[0.0085, 0.0189], [0.0085, 0.01905], [0, 0.01905]], 64)),
      lpStabW: m(L([[0.0037, 0.0002], [0.0200, 0.0002], [0.0205, 0.0010], [0.0205, 0.0030], [0.0190, 0.0060], [0.0160, 0.0095], [0.0155, 0.0110], [0.0160, 0.0125], [0.0190, 0.0160], [0.0205, 0.0180], [0.0205, 0.0196], [0.0200, 0.0200], [0.0172, 0.0200], [0.0172, 0.0196], [0, 0.0196]], 128)), lpStabWt: m(L([[0.0172, 0.0196], [0.0172, 0.0201], [0.0168, 0.0204], [0, 0.0204]], 96)),
      edge: m(G.cyl(R_DISC, R_DISC, -0.0013, 0, 128, false)), disc: m(G.annulus(0.0036, R_DISC, 56, 192)),
      strobe: m(G.merge(at(L([[0.019, DECK_Z], [0.019, -0.006], [0.0175, -0.0045], [0, -0.0045]], 32), STROBE[0], STROBE[1]))),
      lens: m(G.box(-0.0015, -0.006, -0.018, 0.0015, 0.006, -0.008)),
      buttons: m(G.merge(G.rbox(-0.139, -0.184, -0.097, -0.158, DECK_Z, DECK_Z + 0.004, 0.003, 0.0008),
        G.rbox(-0.088, -0.186, -0.066, -0.174, DECK_Z, DECK_Z + 0.003, 0.002, 0.0006), G.rbox(-0.060, -0.186, -0.038, -0.174, DECK_Z, DECK_Z + 0.003, 0.002, 0.0006))), // 뒤쪽 경첩 받침 두 개는 뺌 (형 2026-11-29)
      // Album Library: 둘째 버튼(곡 시작) 윗면에 연하게 음각한 ▶
      playIcon: m(new Float32Array([-0.0776, -0.1832, DECK_Z + 0.00304, 0, 0, 1, -0.0720, -0.1800, DECK_Z + 0.00304, 0, 0, 1, -0.0776, -0.1768, DECK_Z + 0.00304, 0, 0, 1])),
      // Album Library: 셋째 버튼(멈춤·거치대로) 윗면에 연하게 음각한 ■
      stopIcon: m(new Float32Array([-0.0492, -0.1828, DECK_Z + 0.00304, 0, 0, 1, -0.0436, -0.1828, DECK_Z + 0.00304, 0, 0, 1, -0.0436, -0.1772, DECK_Z + 0.00304, 0, 0, 1, -0.0492, -0.1828, DECK_Z + 0.00304, 0, 0, 1, -0.0436, -0.1772, DECK_Z + 0.00304, 0, 0, 1, -0.0492, -0.1772, DECK_Z + 0.00304, 0, 0, 1])),
      fader: m(G.rbox(0.122, -0.1745, 0.138, -0.1615, DECK_Z, DECK_Z + 0.009, 0.002, 0.001)), /* 형 2026-12-06: 볼륨을 앞쪽 가로로 — 바늘 쪽과 안 겹치게 */ // Album Library: 볼륨 손잡이 (따로 움직임)
      slot: m(G.rbox(0.085, -0.1725, 0.175, -0.1635, DECK_Z, DECK_Z + 0.0005, 0.002, 0.0002)),
      btnL: [m(G.rbox(-0.128, -0.1745, -0.102, -0.1615, DECK_Z, DECK_Z + 0.003, 0.002, 0.0006)), m(G.rbox(-0.096, -0.1745, -0.070, -0.1615, DECK_Z, DECK_Z + 0.003, 0.002, 0.0006)), m(G.rbox(-0.064, -0.1745, -0.038, -0.1615, DECK_Z, DECK_Z + 0.003, 0.002, 0.0006)), m(G.rbox(-0.032, -0.1745, -0.006, -0.1615, DECK_Z, DECK_Z + 0.003, 0.002, 0.0006))], /* 형 12/17 '33회전 글자 지우고 버튼 키워' → '그렇게 키우면 안 돼, 기존보다 약간': 22×12mm → 26×13mm, 뒤쪽(판 쪽)으로 거의 안 나감, 가운데 -0.115·-0.083·-0.051 */ /* 스타일 1 버튼 셋을 따로 — 누르면 그 버튼만 들어감 (형 2026-11-29) */ /* 스타일 1 버튼 셋 같은 크기·아이콘 없음 (형 2026-11-29): 곡 시작 · 잠시 멈춤 · 멈춤 */
      bLed: [0, 1, 2, 3].map((k) => m(ico(LPI[k], -0.115 + 0.032 * k, -0.168, DECK_Z + 0.0033, 1.3))), /* 형 12/17 '버튼 아이콘 조금 더 키워, 가독성' 0.9→1.3 */
      vLed: [0, 1, 2, 3].map((k) => m(ico(LPI[k], -0.159 + 0.028 * k, -0.161, DECK_Z + 0.0048, 1))),
      ledStart: m(G.merge(at(led, -0.132, -0.1635, DECK_Z + 0.004))), led33: m(G.merge(at(led, -0.084, -0.180, DECK_Z + 0.003))),
      led45: m(G.merge(at(led, -0.056, -0.180, DECK_Z + 0.003))), ledPitch: m(G.merge(at(led, 0.076, -0.168, DECK_Z))),
      postV: m(G.merge(at(L([[0.0035, DECK_Z - 0.012], [0.0035, restZv - 0.003], [0.007, restZv - 0.003], [0.007, restZv], [0, restZv]], 20), rxv, ryv))), postM: m(G.merge(at(L([[0.0035, DECK_Z - 0.012], [0.0035, restZ - 0.003], [0.007, restZ - 0.003], [0.007, restZ], [0, restZ]], 20), rxm, rym))), /* 거치대 기둥: 빈티지 / 스타일 1 */
      tower: m(G.merge(at(L([[0.034, DECK_Z - 0.012], [0.034, -0.0195], [0.031, -0.018], [0.021, -0.018], [0.021, 0.008], [0.0185, 0.010], [0.0185, 0.045], [0.017, 0.0465], [0, 0.0465]], 48), PIVOT_X, PIVOT_Y),
        at(L([[0.0095, DECK_Z - 0.012], [0.0095, -0.012], [0.0085, -0.011], [0, -0.011]], 24), PIVOT_X + 0.047, PIVOT_Y + 0.012),
        at(L([[0.006, DECK_Z - 0.012], [0.006, -0.015], [0, -0.015]], 20), PIVOT_X + 0.042, PIVOT_Y - 0.046))),
      towerCap: m(G.merge(at(L([[0.012, 0.0466], [0.012, 0.0476], [0, 0.0476]], 32), PIVOT_X, PIVOT_Y))),
      cueLever: m(G.tube([[-0.002, 0, 0], [0.018, 0, 0]], 0.0017, 10)), /* 리프트 레버: 기기와 수평, 바늘을 들면 함께 들림 (형 2026-12-04) */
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
        )), /* 카트리지 몸체는 아래 this.carts 로 뺌 (형 2026-12-06: 카트리지 교체) */
      holder: m(G.box(-0.0075, -0.0052, -0.0272, 0.0050, 0.0052, -0.0246)),
      vTube: m(G.tube(VTUBE, 0.0040, 18)), vRear: m(G.cylX(0.0050, -0.054, 0.002)),
      vShell: m(G.rbox(-0.041, -0.0115, 0.010, 0.0115, -0.0275, -0.0105, 0.0055, 0.0018)),
      vBadge: m(G.merge(at(G.cyl(0.0042, 0.0042, -0.0105, -0.0099, 24), -0.016, 0))),
      vLift: m(liftStrip([[0.0110, -0.0150], [0.0330, -0.0150], [0.0358, -0.0153], [0.0384, -0.0161], [0.0404, -0.0174]], -0.0020, 0.0020, 0.0009)), /* 핑거 리프트 (형 그림): 셸 옆 위쪽에서 직각으로 곧게, 끝만 아래로 살짝 휨 */
      vCollar: m(G.merge(at(G.alongX(L([[0.0046, -0.054], [0.0066, -0.054], [0.0066, -0.041], [0.0046, -0.041]], 24)), 0, 0, -0.0125))),
      // 빈티지 아이들러 드라이브 (형 2026-11-29: 1950~60년대 영국 명기 느낌, 이름·로고 없음) — 나무 받침대 + 크림 상판 + 별도 톤암 받침
      vPlinth: m(G.rbox(-0.2137, VF, 0.2907, 0.200, -0.11045, -0.028, 0.010, 0.003)), /* 형 2026-11-29: 높이 85% · 가로 95% */ // 옛 명기처럼 두꺼운 받침대 (형 2026-11-29): 바닥을 4.5cm 낮춤 · 둘레는 좁혀 판이 커 보이게 (판·암 위치는 그대로)
      vPlinthTop: m(G.rbox(-0.256, -0.239, 0.312, 0.239, -0.033, -0.031, 0.008, 0.0008)),
      vPlate: m(G.rbox(-0.182, VF + 0.012, 0.150, 0.188, -0.028, DECK_Z, /* 상판이 나무에 묻혀 3mm만 보이게 (형 2026-11-29: 회색 띠) */ 0.030, 0.0018)),
      vArmBoard: m(G.rbox(0.150, -0.020, 0.257, 0.158, -0.028, DECK_Z - 0.001, 0.010, 0.002)),
      vKnob: m(G.merge(at(L([[0.0125, DECK_Z], [0.0125, DECK_Z + 0.010], [0.0110, DECK_Z + 0.0125], [0, DECK_Z + 0.0125]], 32), -0.118, -0.171))),
      vBtn: [m(G.rbox(-0.167, -0.169, -0.151, -0.153, DECK_Z, DECK_Z + 0.0045, 0.002, 0.0008)), m(G.rbox(-0.139, -0.169, -0.123, -0.153, DECK_Z, DECK_Z + 0.0045, 0.002, 0.0008)), m(G.rbox(-0.111, -0.169, -0.095, -0.153, DECK_Z, DECK_Z + 0.0045, 0.002, 0.0008)), m(G.rbox(-0.083, -0.169, -0.067, -0.153, DECK_Z, DECK_Z + 0.0045, 0.002, 0.0008))], /* 글자 자리 때문에 7mm 뒤로 (형 2026-11-29) */ vLbl: m(G.box(VLBL[0], VLBL[1], DECK_Z + 0.00015, VLBL[2], VLBL[3], DECK_Z + 0.00016)), mLbl: m(G.box(MLBL[0], MLBL[1], DECK_Z + 0.00015, MLBL[2], MLBL[3], DECK_Z + 0.00016)), mLbl2: m(G.box(MLBL2[0], MLBL2[1], DECK_Z + 0.00015, MLBL2[2], MLBL2[3], DECK_Z + 0.00016)), /* 빈티지 사각 버튼 셋: 뒤쪽 버튼과 같은 x에서 시작, 순서는 스타일 1과 같음 (형 2026-11-29): 곡 시작 · 잠시 멈춤 · 멈춤 */
      vLevers: m(G.rbox(-0.158, 0.144, -0.118, 0.168, DECK_Z, DECK_Z + 0.003, 0.004, 0.001)),
      vDots: m(G.merge(...Array.from({ length: 96 }, (_, i) => { const a = i / 96 * Math.PI * 2, x = 0.1650 * Math.cos(a), y = 0.1650 * Math.sin(a); return G.box(x - 0.0011, y - 0.0011, -0.0172, x + 0.0011, y + 0.0011, -0.0118); }))), // 플래터 옆면 스트로브 점
    };
    { /* DJ 턴테이블 부품 */
      const z0 = DECK_Z + 0.0008, S0 = [0.1515, -0.0030], S1 = [0.1660, z0 + 0.0012];   /* 테크닉스식: 경사면이 상판 바로 위까지 내려옴 (형 2026-12-07) */   /* 경사 테두리 (형 2026-12-07 '테두리 경사좀'): 판 바로 밖에서 바깥·아래로 약 38° */
      this.m.djPlatter = m(L([[0, z0], [0.1664, z0], [0.1664, S1[1] - 0.0002], [S1[0], S1[1]], [S1[0] - 0.0001, S1[1] + 0.00005], [S0[0] + 0.0001, S0[1] - 0.00005], [S0[0], S0[1]], [0.1505, -0.0028], [0, -0.0028]], 160));   /* 알루미늄 플래터: 은색 윗테·옆면 */
      const dl = Math.hypot(S1[0] - S0[0], S1[1] - S0[1]), sr = (S1[0] - S0[0]) / dl, sz = (S1[1] - S0[1]) / dl, nr = -sz, nz = sr, v = [];   /* 경사 방향·바깥 법선 */
      [[0.18, 180], [0.40, 184], [0.62, 188], [0.84, 192]].forEach(([t, n]) => { const r = S0[0] + (S1[0] - S0[0]) * t + nr * 0.0005, z = S0[1] + (S1[1] - S0[1]) * t + nz * 0.0005, hw = Math.PI * r / n * 0.42, hs = dl * 0.07;
        for (let i = 0; i < n; i++) { const a = (i + 0.5 * (n % 4)) / n * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a), tx = -sn, ty = c;   /* 점 하나 = 경사면에 붙은 작은 네모 */
          const P = (u, w) => [(r + sr * w) * c + tx * u, (r + sr * w) * sn + ty * u, z + sz * w, nr * c, nr * sn, nz];
          const A = P(-hw, -hs), B = P(hw, -hs), C = P(hw, hs), Dd = P(-hw, hs); v.push(...A, ...B, ...C, ...A, ...C, ...Dd); } });
      this.m.djDots = m(new Float32Array(v));
      this.m.djSlope = m(L([[S1[0] + nr * 0.0002, S1[1] + nz * 0.0002], [S0[0] + nr * 0.0002, S0[1] + nz * 0.0002]], 192));   /* 경사면 띠: 짙은 색 (은색 면 바로 위) */
      this.m.djMat = m(L([[0.1500, -0.0028], [0.1500, -0.0013], [0, -0.0013]], 96));   /* 펠트 슬립매트 */
      this.m.djTube = m(G.tube(DJTUBE, 0.0040, 18));
      /* 볼륨 다이얼 (형 2026-12-08): 가운데가 원점, 위 흰 줄이 +y 쪽 — 그릴 때 자리로 옮기고 돌림 */
      this.m.djKnob = m(L([[DJF.r, DECK_Z], [DJF.r, DECK_Z + 0.0085], [DJF.r - 0.0012, DECK_Z + 0.0100], [0, DECK_Z + 0.0100]], 48));
      this.m.djKnobCap = m(L([[DJF.r - 0.0030, DECK_Z + 0.0100], [DJF.r - 0.0030, DECK_Z + 0.0103], [0, DECK_Z + 0.0103]], 48));
      this.m.djFadLine = m(G.box(-0.0006, 0.0035, DECK_Z + 0.0103, 0.0006, DJF.r - 0.0018, DECK_Z + 0.0105));
      const DR = DJTUBE[16], rx3 = PIVOT_X + DR[0] * Math.cos(ALPHA_REST_M) - DR[1] * Math.sin(ALPHA_REST_M), ry3 = PIVOT_Y + DR[0] * Math.sin(ALPHA_REST_M) + DR[1] * Math.cos(ALPHA_REST_M), rz3 = PIVOT_H + DR[2] + 0.005 * DR[0] / ARM_LE - 0.0040;
      this.m.djPost = m(L([[0.0035, DECK_Z - 0.012], [0.0035, rz3 - 0.003], [0.007, rz3 - 0.003], [0.007, rz3], [0, rz3]], 20).map((v, i) => (i % 6 === 0 ? v + rx3 : i % 6 === 1 ? v + ry3 : v)));   /* 거치대: S자 관 아래 */
      this.m.djBody = m(G.rbox(-0.185, LP1F, 0.270, 0.19, -0.062, -0.030, 0.0025, 0.0015)); this.m.djPlate = m(G.rbox(-0.1835, LP1F + 0.0015, 0.2685, 0.1885, -0.030, DECK_Z, 0.0020, 0.0012));   /* 모서리 각지게 (형 2026-12-07 '밑판각을 사각으로') — 예전 둥근 모서리 0.014·0.012 */
      const fpos = [[-0.150, -0.163], [0.235, -0.163], [-0.150, 0.155], [0.235, 0.155]];   /* 몸체 폭 LP 1과 같게 (형 2026-12-08 '공간 버림') */   /* 큰 둥근 발: 검정 고무 + 아래 은색 고리 (형 사진) */
      this.m.djFeet = m(G.merge(...fpos.map(([x, y]) => at(L([[0, FLOOR_Z + 0.004], [0.031, FLOOR_Z + 0.004], [0.031, -0.066], [0.028, -0.062], [0, -0.062]], 40), x, y))));
      this.m.djFeetR = m(G.merge(...fpos.map(([x, y]) => at(L([[0, FLOOR_Z], [0.0315, FLOOR_Z], [0.0325, FLOOR_Z + 0.001], [0.0325, FLOOR_Z + 0.004], [0, FLOOR_Z + 0.004]], 40), x, y))));
      this.m.djRing = m(G.annulus(0.1666, 0.1682, 2, 192));   /* 판 둘레 파란 불빛 링 (형 사진 2026-12-07) */
      this.m.djLbl = m(G.box(DJLBL[0], DJLBL[1], DECK_Z + 0.00015, DJLBL[2], DJLBL[3], DECK_Z + 0.00016));
    }
    /* 투명 몸체용 공통 도구 (형 2026-12-09) */
    const rz = (d, a) => { const o = new Float32Array(d.length), c = Math.cos(a), sn = Math.sin(a); for (let i = 0; i < d.length; i += 6) { o[i] = c * d[i] - sn * d[i + 1]; o[i + 1] = sn * d[i] + c * d[i + 1]; o[i + 2] = d[i + 2]; o[i + 3] = c * d[i + 3] - sn * d[i + 4]; o[i + 4] = sn * d[i + 3] + c * d[i + 4]; o[i + 5] = d[i + 5]; } return o; };
    const edgeRing = (x0, y0, x1, y1, rad, z, r = 0.0009) => { const path = [], e = Math.min(0.0012, rad * 0.4); for (const [cx, cy, a0] of [[x1 - rad, y1 - rad, 0], [x0 + rad, y1 - rad, 0.5], [x0 + rad, y0 + rad, 1], [x1 - rad, y0 + rad, 1.5]]) for (let k = 0; k <= 14; k++) { const a = (a0 + 0.5 * k / 14) * Math.PI; path.push([cx + (rad - e) * Math.cos(a), cy + (rad - e) * Math.sin(a), z]); } path.push(path[0], path[1]); return G.tube(path, r, 8); };
    const edgeBox = (x0, y0, x1, y1, z0, z1, rad) => G.merge(edgeRing(x0, y0, x1, y1, rad, z1 - 0.0015), edgeRing(x0, y0, x1, y1, rad, z0 + 0.0015), ...[[x1 - rad, y1 - rad, 0.25], [x0 + rad, y1 - rad, 0.75], [x0 + rad, y0 + rad, 1.25], [x1 - rad, y0 + rad, 1.75]].map(([cx, cy, a]) => [G.cyl(0.0007, 0.0007, z0 + 0.0015, z1 - 0.0015, 8), [cx + (rad - Math.min(0.0012, rad * 0.4)) * Math.cos(a * Math.PI), cy + (rad - Math.min(0.0012, rad * 0.4)) * Math.sin(a * Math.PI), 0]]));
    /* 회로판 부품 흩어 놓기 (실제 기판처럼 저항·콘덴서·칩이 빽빽): 정해진 씨앗이라 매번 같은 배치. skip(x,y) = 비울 자리 */
    const parts = (x0, y0, x1, y1, z, n, skip, seed) => { let q = seed; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647; const res = [], resB = [], cap = [], capO = [], ic = [];
      for (let i = 0; i < n; i++) { const x = x0 + 0.006 + rnd() * (x1 - x0 - 0.012), y = y0 + 0.006 + rnd() * (y1 - y0 - 0.012); if (skip && skip(x, y)) continue; const k = rnd(), a = rnd() < 0.5 ? 0 : Math.PI / 2;
        if (k < 0.42) (rnd() < 0.5 ? res : resB).push([rz(G.cylX(0.0010, -0.0032, 0.0032, 10), a), [x, y, z + 0.0011]]);
        else if (k < 0.66) { const r = 0.0022 + rnd() * 0.0028, h = 0.005 + rnd() * 0.008; cap.push([G.cyl(r, r, z, z + h, 18), [x, y, 0]]); }
        else if (k < 0.78) capO.push([rz(G.box(-0.0045, -0.0022, z, 0.0045, 0.0022, z + 0.006), a), [x, y, 0]]);
        else { const w = 0.004 + rnd() * 0.010, h = 0.0035 + rnd() * 0.004; ic.push([rz(G.box(-w, -h, z, w, h, z + 0.0018), a), [x, y, 0]]); } }
      const mg = (L2) => (L2.length ? G.merge(...L2) : G.box(0, 0, 0, 0, 0, 0)); return { res: mg(res), resB: mg(resB), cap: mg(cap), capO: mg(capO), ic: mg(ic) }; };
    /* 벨트 고리 + 움직이는 결(12단계): 큰 바퀴 반지름 rs(원점) · 모터 풀리 (mx,my) 반지름 rp · 높이 z */
    const mkBelt = (rs, mx, my, rp, z) => { const pts = []; for (let k = 0; k < 160; k++) { const a = k / 160 * Math.PI * 2; pts.push([rs * Math.cos(a), rs * Math.sin(a)]); } for (let k = 0; k < 40; k++) { const a = k / 40 * Math.PI * 2; pts.push([mx + rp * Math.cos(a), my + rp * Math.sin(a)]); }
      pts.sort((p, q) => p[0] - q[0] || p[1] - q[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], hi = [];
      for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
      for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (hi.length >= 2 && cr(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p); }
      const hull = lo.slice(0, -1).concat(hi.slice(0, -1)).map(([x, y]) => [x, y, z]), n = hull.length, cum = [0]; for (let k = 1; k <= n; k++) cum.push(cum[k - 1] + Math.hypot(hull[k % n][0] - hull[k - 1][0], hull[k % n][1] - hull[k - 1][1]));
      const LEN = cum[n], NM = 44, SPC = LEN / NM, ptAt = (sv) => { sv = ((sv % LEN) + LEN) % LEN; let k = 1; while (k < n && cum[k] < sv) k++; const a = hull[k - 1], b = hull[k % n], t = (sv - cum[k - 1]) / Math.max(1e-6, cum[k] - cum[k - 1]); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z]; };
      return { belt: m(G.tube([...hull, hull[0], hull[1]], 0.0011, 8)), marks: Array.from({ length: 12 }, (_, ph) => m(G.merge(...Array.from({ length: NM }, (_, j) => { const sv = (j + ph / 12) * SPC; return G.tube([ptAt(sv), ptAt(sv + 0.0035)], 0.0014, 6); })))), spc: SPC, rs }; };
    /* 축 한 줄 (형 2026-12-09 '상단이랑 끊어져 보임'): 축받이 밑에서 판 위 스핀들까지 같은 굵기 쇠 축 하나로 — 투명 플래터를 뚫고 이어짐 (Pro-Ject 단면처럼) */
    this.m.shaftC = m(G.cyl(0.0036, 0.0036, -0.072, -0.003, 20)); this.m.shaftL = m(G.cyl(0.0036, 0.0036, -0.078, -0.003, 20)); this.m.shaftD = m(G.cyl(0.0036, 0.0036, -0.058, -0.003, 20));
    this.mkParts = (P) => ({ res: m(P.res), resB: m(P.resB), cap: m(P.cap), capO: m(P.capO), ic: m(P.ic) });
    { /* 다이렉트 구동 속 (형 2026-12-09 '벨트·다이렉트 나눠서', 자료: Technics SL-1200 — 플래터 밑면에 자석 고리(로터)가 붙어 같이 돌고, 그 안쪽에 고정된 코일 15개(스테이터)가 둘러섬, 벨트·풀리 없음.
         둘레에 속도 제어 회로판, 구석에 트랜스, 전선 다발). LP 1·LP 3 공통 — 몸체 바닥 −6.2cm, 플래터 밑면 −2.12cm 기준 좌표, LP 1은 그릴 때 1cm 내림 */
      const ZB = -0.062, ZP = -0.0212;
      this.m.dRotor = m(G.merge(L([[0.062, ZP], [0.062, ZP - 0.016], [0.056, ZP - 0.016], [0.056, ZP - 0.002], [0.020, ZP - 0.002], [0.020, ZP]], 96)));   /* 로터: 플래터 밑 자석 고리 (같이 돎) */
      this.m.dMag = m(G.merge(...Array.from({ length: 10 }, (_, k) => rz(G.box(0.0548, -0.0075, ZP - 0.0158, 0.0562, 0.0075, ZP - 0.0025), k / 10 * Math.PI * 2)))); this.m.dMag2 = m(G.merge(...Array.from({ length: 10 }, (_, k) => rz(G.box(0.0548, -0.0075, ZP - 0.0158, 0.0562, 0.0075, ZP - 0.0025), (k + 0.5) / 10 * Math.PI * 2))));   /* 안쪽 자석 극 20개 (번갈아 N·S) */
      this.m.dCoil = m(G.merge(...Array.from({ length: 15 }, (_, k) => rz(G.merge(G.box(0.026, -0.0055, ZP - 0.0140, 0.051, 0.0055, ZP - 0.0060), G.box(0.051, -0.0075, ZP - 0.0145, 0.0535, 0.0075, ZP - 0.0055)), k / 15 * Math.PI * 2))));   /* 스테이터 코일 15개 (구리) */
      this.m.dCore = m(G.merge(G.cyl(0.030, 0.030, ZP - 0.0150, ZP - 0.0050, 48), G.cyl(0.054, 0.054, ZP - 0.0185, ZP - 0.0160, 96)));   /* 코일 심 + 받침판 */
      this.m.dBear = m(G.merge(G.cyl(0.0105, 0.0105, ZB + 0.003, ZP - 0.0185, 32), G.cyl(0.020, 0.020, ZB + 0.003, ZB + 0.006, 32)));   /* 축받이 통 */
      const BZ = ZB + 0.0045;
      /* 알루미늄 주물 섀시 (형 사진 Technics 속: 은색 통짜 주물에 모터 우물·보강 갈비뼈·나사 기둥) */
      const CZ0 = ZB + 0.003, CZ1 = -0.031, WR = 0.074;
      this.m.dChassis = m(G.merge(G.box(-0.176, -0.181, CZ0, 0.261, 0.181, CZ0 + 0.003),   /* 주물 바닥판 */
        G.box(-0.176, -0.181, CZ0, -0.170, 0.181, CZ0 + 0.012), G.box(0.255, -0.181, CZ0, 0.261, 0.181, CZ0 + 0.012), G.box(-0.170, -0.181, CZ0, 0.255, -0.175, CZ0 + 0.012), G.box(-0.170, 0.175, CZ0, 0.255, 0.181, CZ0 + 0.012),   /* 둘레 낮은 벽 (높으면 속이 가려짐) */
        L([[WR, CZ0], [WR + 0.006, CZ0], [WR + 0.006, CZ1], [WR, CZ1]], 96),   /* 모터 우물 벽 */
        ...[0.35, 1.2, 2.0, 2.75, 3.55, 4.4, 5.2, 5.85].map((a) => { const r1 = a === 0.35 || a === 5.85 ? 0.012 : 0.15;   /* 회로판 쪽 둘은 판 앞에서 멈춤 (형 12/9 '거슬려': 갈비뼈가 회로판을 뚫고 지나감) */ return rz(G.box(WR + 0.004, -0.0022, CZ0, WR + r1, 0.0022, CZ0 + 0.016), a); }).map((d) => { for (let i = 0; i < d.length; i += 6) { d[i] = Math.max(-0.170, Math.min(0.255, d[i])); d[i + 1] = Math.max(-0.175, Math.min(0.175, d[i + 1])); } return d; })));   /* 보강 갈비뼈 여덟 */
      this.m.dBoss = m(G.merge(...[[-0.160, -0.165], [0.245, -0.165], [-0.160, 0.165], [0.245, 0.165], [0.040, -0.165], [0.040, 0.165], [-0.160, 0.000], [0.245, -0.020]].map(([x, y]) => at(G.merge(G.cyl(0.0065, 0.0065, CZ0, CZ1, 24), G.cyl(0.0040, 0.0040, CZ1, CZ1 + 0.0012, 6)), x, y))));   /* 나사 기둥 + 육각 머리 */
      this.m.dCup = m(G.merge(L([[0.064, CZ0 + 0.003], [0.066, CZ0 + 0.003], [0.066, ZP - 0.020], [0.064, ZP - 0.020]], 96), G.cyl(0.066, 0.066, CZ0 + 0.003, CZ0 + 0.006, 96)));   /* 모터 쇠 컵 (스테이터 받침) */
      this.m.dBoard = m(G.merge(G.box(0.088, -0.150, BZ + 0.004, 0.170, 0.035, BZ + 0.0056)));   /* 속도 제어 회로판 (모터 우물 옆) */
      this.dParts = this.mkParts(parts(0.088, -0.150, 0.170, 0.035, BZ + 0.0056, 55, null, 7));
      this.m.dHeat = m(G.merge(...Array.from({ length: 7 }, (_, k) => G.box(0.100 + k * 0.0045, 0.005, BZ + 0.0056, 0.1015 + k * 0.0045, 0.030, BZ + 0.024)), G.box(0.099, 0.005, BZ + 0.0056, 0.130, 0.030, BZ + 0.008)));   /* 알루미늄 방열판 (지느러미) */
      this.m.dBigCap = m(G.merge(at(G.cyl(0.0095, 0.0095, CZ0 + 0.003, CZ0 + 0.030, 32), -0.112, 0.150), at(G.cyl(0.0095, 0.0095, CZ0 + 0.003, CZ0 + 0.030, 32), -0.090, 0.150)));   /* 큰 전원 콘덴서 둘 */
      this.m.dPot = m(G.merge(G.box(0.090, -0.1725, -0.050, 0.172, -0.1605, -0.0315), G.box(0.122, -0.170, -0.0315, 0.126, -0.163, DECK_Z - 0.0005)));   /* 피치 슬라이드 저항 쇠틀 + 손잡이 다리 */
      this.m.dSw = m(G.merge(...[-0.115, -0.083, -0.051, -0.019].map((x) => G.box(x - 0.007, -0.174, -0.044, x + 0.007, -0.160, -0.0315))));   /* 단추 아래 스위치 */
      this.m.dArmMech = m(G.merge(at(G.cyl(0.026, 0.026, CZ0 + 0.003, -0.031, 48), PIVOT_X, PIVOT_Y), at(G.cyl(0.029, 0.029, -0.044, -0.040, 48), PIVOT_X, PIVOT_Y), at(G.cyl(0.029, 0.029, -0.036, -0.033, 48), PIVOT_X, PIVOT_Y)));   /* 톤암 받침 통 (높이 조절 고리 둘) */
      this.m.dArmSpring = m((() => { const pts = []; for (let k = 0; k <= 90; k++) { const a = k / 90 * Math.PI * 2 * 7; pts.push([PIVOT_X - 0.034 + k / 90 * 0.030, PIVOT_Y - 0.032 + 0.0035 * Math.cos(a), -0.040 + 0.0035 * Math.sin(a)]); } return G.tube(pts, 0.0006, 6); })());   /* 안티스케이팅 스프링 */
      this.m.dTrans = m(G.merge(G.box(-0.160, 0.088, CZ0 + 0.003, -0.124, 0.128, CZ0 + 0.0265) /* 형 12/11 'LP3 투명 찌그러짐': 윗면이 상판 밑면(-0.030)과 딱 붙어 겹쳐 그려짐 → 2.5mm 낮춤 */, G.box(-0.164, 0.086, CZ0 + 0.003, -0.120, 0.130, CZ0 + 0.005)));   /* 형 2026-12-09 '유독 밝은 불': 얇은 판 14장 겹친 게 엑스레이에서 28겹으로 쌓여 하얗게 탐 → 통 한 덩어리 */   /* 트랜스 쇠 적층판 (얇은 철판 겹겹) */
      this.m.dTransC = m(G.merge(G.box(-0.153, 0.080, CZ0 + 0.008, -0.131, 0.136, CZ0 + 0.024), ...[[-0.158, 0.084], [-0.126, 0.084], [-0.158, 0.132], [-0.126, 0.132]].map(([x, y]) => at(G.cyl(0.0018, 0.0018, CZ0 + 0.003, CZ0 + 0.0285, 8), x, y))));   /* 감은 구리 코일 + 조임 볼트 */
      const bund = (pts, cols) => cols.map((_, i) => G.tube(G.bezier(...pts.map((p, j) => [p[0] + (i - cols.length / 2) * 0.0019 * (j > 0 && j < 3 ? 1 : 0.4), p[1], p[2]]), 28), 0.0008, 6));
      const WZ = ZB + 0.008;
      const B1 = [[-0.122, 0.110, WZ + 0.010], [-0.080, 0.150, WZ], [0.060, 0.150, WZ], [0.120, 0.030, BZ + 0.008]];   /* 트랜스 → 회로판 (우물 뒤로 돌아서) */
      const B2 = [[0.150, 0.030, BZ + 0.008], [0.160, 0.050, WZ], [PIVOT_X - 0.030, PIVOT_Y - 0.020, WZ], [PIVOT_X - 0.024, PIVOT_Y - 0.008, -0.045]];   /* 회로판 → 톤암 */
      const B3 = [[0.092, -0.140, BZ + 0.008], [0.040, -0.160, WZ], [-0.040, -0.160, WZ], [-0.089, -0.160, -0.046]];   /* 회로판 → 앞 단추 */
      const W = [[0.48, 0.03, 0.02], [0.60, 0.45, 0.04], [0.03, 0.12, 0.45], [0.70, 0.70, 0.68], [0.02, 0.02, 0.02]];
      this.dWires = W.map((c, i) => [m(G.merge(...[B1, B2, B3].map((B) => bund(B, W)[i]))), c]);   /* 색 전선 다발 셋: 트랜스·톤암·앞 단추 */
      this.m.dArmBase = m(at(G.cyl(0.013, 0.013, ZB + 0.003, -0.030, 32), PIVOT_X, PIVOT_Y));
      this.m.dEdgeL = m(edgeBox(-0.185, LP1F, 0.27, 0.19, -0.062, DECK_Z, 0.014));   /* LP 1 상자 모서리 빛 */
      { /* LP 2 빈티지 = 림(아이들러) 구동 — 가라드 301 설명서(1957, Diagram 5) 기준 (형 2026-12-09 '아는 사람들이 무섭다'):
           위에서 보면 모터 풀리는 축 바로 왼쪽, 고무 바퀴(intermediate wheel)는 그 뒤쪽(왼쪽 뒤)에서 풀리와 플래터 안쪽 테 사이에 낌.
           모터 축엔 계단 풀리(아래 33·가운데 45·위 78)와 맴돌이전류 브레이크 알루미늄 원판(앞쪽에 말굽 자석), 모터는 무거운 주물 통을 스프링 6개로 매닮.
           바퀴는 팔에 달려 당김 스프링으로 붙고, 끄면 물림 해제 스프링으로 물러남. 앞 가운데엔 끌 때 판을 세우는 브레이크 패드.
           다른 점(남김): 실제는 바퀴·풀리·원판이 윗판 위·플래터 아래 공간에 있는데, 우리 기기는 플래터가 윗판에 붙어 있어 조금 아래로 내려 그림 */
        const RI = 0.034, RIM = 0.140, D = RIM - RI, CZ = -0.036, ANG = 2.62, PS = 0.0045;   /* 바퀴 반지름, 테 안쪽 반지름, 바퀴 자리 각도(왼쪽 뒤), 33 계단 반지름 */
        const IX = D * Math.cos(ANG), IY = D * Math.sin(ANG), PX = IX + (RI + PS) * Math.cos(-1.75), PY = IY + (RI + PS) * Math.sin(-1.75);
        this.vI = { PX, PY, IX, IY, RI, RIM, PS };
        const hel = (a, b, r, n) => { const pts = [], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], len = Math.hypot(dx, dy, dz), ux = dx / len, uy = dy / len, uz = dz / len;
          let px = -uy, py = ux, pz = 0; if (Math.hypot(px, py) < 1e-4) { px = 1; py = 0; } const pl = Math.hypot(px, py, pz); px /= pl; py /= pl; pz /= pl; const qx = uy * pz - uz * py, qy = uz * px - ux * pz, qz = ux * py - uy * px;
          for (let j = 0; j <= n * 12; j++) { const t = j / (n * 12), w = t * n * Math.PI * 2, c = Math.cos(w) * r, s = Math.sin(w) * r; pts.push([a[0] + dx * t + px * c + qx * s, a[1] + dy * t + py * c + qy * s, a[2] + dz * t + pz * c + qz * s]); } return G.tube(pts, 0.00055, 5); };   /* 코일 스프링 */
        this.m.vRim = m(L([[RIM, -0.0215], [RIM, CZ - 0.008], [RIM + 0.005, CZ - 0.008], [RIM + 0.005, -0.0215]], 160));   /* 플래터 안쪽 테 (같이 돎) */
        this.m.vIdler = m(L([[RI, CZ - 0.0035], [RI, CZ + 0.0035], [RI - 0.005, CZ + 0.0035], [RI - 0.005, CZ - 0.0035]], 64));   /* 고무 테 */
        this.m.vIdHub = m(G.merge(G.cyl(RI - 0.005, RI - 0.005, CZ - 0.0012, CZ + 0.0012, 64), G.cyl(0.006, 0.006, CZ - 0.005, CZ + 0.005, 24), G.box(RI - 0.013, -0.0012, CZ + 0.0013, RI - 0.007, 0.0012, CZ + 0.0021)));   /* 바퀴 원판 + 축통 + 표시 */
        const AP = [IX + 0.040 * Math.cos(0.25), IY + 0.040 * Math.sin(0.25)];   /* 바퀴 팔 받침점 (오른쪽 뒤) */
        this.m.vIdArm = m(G.merge(G.tube([[IX, IY, CZ - 0.0065], [AP[0], AP[1], CZ - 0.0065]], 0.0032, 10), at(G.cyl(0.0045, 0.0045, -0.024, CZ - 0.004, 16), AP[0], AP[1]), at(G.cyl(0.0022, 0.0022, CZ - 0.0065, CZ + 0.006, 12), IX, IY),
          hel([IX + 0.5 * (AP[0] - IX), IY + 0.5 * (AP[1] - IY), CZ - 0.0065], [IX + 0.5 * (AP[0] - IX) - 0.012, IY + 0.5 * (AP[1] - IY) + 0.030, CZ - 0.0065], 0.0018, 9),   /* 당김 스프링 */
          hel([AP[0] + 0.004, AP[1] + 0.003, CZ - 0.0065], [AP[0] + 0.030, AP[1] + 0.022, CZ - 0.0065], 0.0016, 8)));   /* 물림 해제 스프링 */
        this.m.vStep = m(G.merge(G.cyl(PS, PS, CZ - 0.0035, CZ + 0.0025, 20), G.cyl(0.0060, 0.0060, CZ + 0.0025, CZ + 0.0085, 20), G.cyl(0.0075, 0.0075, CZ + 0.0085, CZ + 0.0145, 20), G.cyl(0.0022, 0.0022, -0.034, CZ - 0.0035, 10), G.box(0.0045, -0.0008, CZ + 0.0143, 0.0072, 0.0008, CZ + 0.0150)));   /* 계단 풀리 33·45·78 + 모터 축 + 표시 */
        const EZ = CZ - 0.014;
        this.m.vEddy = m(G.merge(L([[0.044, EZ - 0.001], [0.044, EZ + 0.001], [0.008, EZ + 0.001], [0.008, EZ - 0.001]], 96), G.cyl(0.008, 0.008, EZ - 0.003, EZ + 0.003, 20), ...[0, 1, 2].map((k) => { const a = k / 3 * Math.PI * 2; return at(G.cyl(0.0045, 0.0045, EZ + 0.001, EZ + 0.0016, 16), 0.026 * Math.cos(a), 0.026 * Math.sin(a)); })));   /* 맴돌이전류 브레이크 원판 (구멍 셋 자리 표시) */
        this.m.vMagnet = m(G.merge(G.box(PX - 0.008, PY - 0.050, EZ + 0.0025, PX + 0.008, PY - 0.032, EZ + 0.0065), G.box(PX - 0.008, PY - 0.050, EZ - 0.0065, PX + 0.008, PY - 0.032, EZ - 0.0025), G.box(PX - 0.008, PY - 0.056, EZ - 0.0065, PX + 0.008, PY - 0.050, EZ + 0.0065)));   /* 말굽 자석 (원판 위아래를 물고, 앞뒤로 밀어 속도 미세 조절) */
        this.m.vMotor = m(G.merge(at(G.cyl(0.038, 0.038, -0.096, -0.040, 64), PX, PY), at(G.cyl(0.031, 0.031, -0.101, -0.096, 48), PX, PY), at(G.cyl(0.040, 0.040, -0.040, -0.035, 64), PX, PY)));   /* 쉐이디드 폴 유도 모터 주물 통 (윗판 아래 약 8cm) */
        this.m.vMotBand = m(G.merge(at(G.cyl(0.0385, 0.0385, -0.072, -0.068, 64), PX, PY), at(L([[0.054, -0.0345], [0.054, -0.0325], [0.040, -0.0325], [0.040, -0.0345]], 64), PX, PY)));   /* 띠 + 클램프 판 고리 */
        this.m.vMotSpring = m(G.merge(...[0, 1, 2, 3, 4, 5].map((k) => { const a = k / 6 * Math.PI * 2 + 0.3, x = PX + 0.050 * Math.cos(a), y = PY + 0.050 * Math.sin(a); return G.merge(hel([x, y, -0.0235], [x, y, -0.0335], 0.0028, 6), G.box(x - 0.003, y - 0.003, -0.0245, x + 0.003, y + 0.003, -0.0230)); })));   /* 매단 스프링 6개 (설명서: six tensioned springs) */
        this.m.vBear = m(G.merge(G.cyl(0.016, 0.016, -0.090, -0.024, 48), G.cyl(0.026, 0.026, -0.027, -0.023, 64), G.cyl(0.018, 0.018, -0.094, -0.090, 40), G.tube([[0.016, 0, -0.045], [0.030, 0, -0.045]], 0.003, 10), at(G.cyl(0.005, 0.005, -0.049, -0.041, 14), 0.032, 0)));   /* 축받이 통 + 옆 그리스 주입구 */
        const BP = [0.000, -(RIM - 0.004)];
        /* 조작 쇠판 (형 12/19 '여기 내부선이 원래 각져 있는 방식?' → '다시 그려'): 가는 막대가 뚝 꺾인 모양 → 설명서 그림처럼 납작한 쇠판을 나사로 이음. 꺾이는 곳은 언제나 나사 축, 겹치는 판은 한 장 두께씩 아래위로 */
        const TH = 0.0014, bar = (a, b, ra, rb, z) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), th = Math.atan2(dy, dx), be = Math.acos(Math.max(-1, Math.min(1, (ra - rb) / l))), N = 14, P = [], e = 0.00035, o = [];
          for (let k = 0; k <= N; k++) { const t = th + be + (2 * Math.PI - 2 * be) * k / N; P.push([a, ra, t]); } for (let k = 0; k <= N; k++) { const t = th - be + 2 * be * k / N; P.push([b, rb, t]); }   /* 양 끝이 둥근 판 (두 끝 폭이 달라도 됨) */
          const at2 = (q, d, zz) => [q[0][0] + (q[1] - d) * Math.cos(q[2]), q[0][1] + (q[1] - d) * Math.sin(q[2]), zz], tri = (A, B, C, n) => { for (const [v, w] of [[A, n[0]], [B, n[1]], [C, n[2]]]) o.push(v[0], v[1], v[2], w[0], w[1], w[2]); }, U = [0, 0, 1], Dn = [0, 0, -1];
          const c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], np = [Math.cos(p[2]), Math.sin(p[2]), 0], nq = [Math.cos(q[2]), Math.sin(q[2]), 0], h = Math.SQRT1_2, bp = [np[0] * h, np[1] * h, h], bq = [nq[0] * h, nq[1] * h, h], z1 = z + TH;
            tri([c[0], c[1], z1], at2(p, e, z1), at2(q, e, z1), [U, U, U]); tri([c[0], c[1], z], at2(q, 0, z), at2(p, 0, z), [Dn, Dn, Dn]);
            tri(at2(p, 0, z1 - e), at2(q, 0, z1 - e), at2(q, e, z1), [bp, bq, bq]); tri(at2(p, 0, z1 - e), at2(q, e, z1), at2(p, e, z1), [bp, bq, bp]);   /* 모서리 깎임 */
            tri(at2(p, 0, z), at2(q, 0, z), at2(q, 0, z1 - e), [np, nq, nq]); tri(at2(p, 0, z), at2(q, 0, z1 - e), at2(p, 0, z1 - e), [np, nq, np]); } return new Float32Array(o); };
        const WS = [], bolt = (p, z0, z1) => { WS.push(at(G.cyl(0.0040, 0.0040, z1, z1 + 0.0005, 28), p[0], p[1])); return at(G.merge(G.cyl(0.0016, 0.0016, z0 - 0.0016, z1, 14), G.cyl(0.0028, 0.0028, z1 + 0.0005, z1 + 0.0023, 6), G.cyl(0.0027, 0.0027, z0 - 0.0016, z0, 6)), p[0], p[1]); }, post = (p, z) => at(G.merge(G.cyl(0.0022, 0.0022, z, -0.0245, 16), G.cyl(0.0042, 0.0042, -0.0262, -0.0240, 20)), p[0], p[1]);   /* 나사+와셔+너트 · 윗판에 매단 고정 축 */
        const BY = -0.165 /* 단추 가운데 줄 */, B4 = [-0.150, -0.122, -0.094, -0.066].map((x) => [x, BY]), Z1 = -0.0420, Z2 = Z1 + TH + 0.0002, J = (p, z0 = Z1, z1 = Z2 + TH) => bolt(p, z0, z1);
        const K1 = [-0.140, -0.076], K1b = [-0.122, -0.066], MG = [PX, PY - 0.054], K2 = [-0.046, -0.074], WA = [AP[0] + 0.004, AP[1] - 0.004], K3 = [-0.036, -0.106], K3p = [-0.018, -0.113], PAD = [BP[0] + 0.001, BP[1] + 0.008], SW = [0.044, -0.146];
        this.m.vTTBrake = m(G.merge(G.box(BP[0] - 0.008, BP[1] - 0.001, CZ - 0.004, BP[0] + 0.008, BP[1] + 0.002, CZ + 0.004), G.box(BP[0] - 0.006, BP[1] + 0.002, Z2, BP[0] + 0.006, BP[1] + 0.0034, CZ + 0.003), bar(K3, K3p, 0.0042, 0.0060, Z2), bar(K3p, PAD, 0.0060, 0.0040, Z2))); const BO = [post(K3p, Z2 + TH), J(K3)];   /* 판 브레이크: 패드 + 가운데 축으로 도는 지렛대 */
        this.m.vSwBox = m(G.merge(G.rbox(SW[0] - 0.002, SW[1] - 0.010, SW[0] + 0.030, SW[1] + 0.014, Z1 - 0.006, Z1 + 0.012, 0.003, 0.0008)));   /* 스위치 상자 (설명서: switch, under cover) */
        BO.push(...B4.map((p) => at(G.merge(G.cyl(0.0030, 0.0030, Z1 + TH, -0.026, 18), G.cyl(0.0046, 0.0046, Z1 + TH, Z1 + TH + 0.0012, 24), G.cyl(0.0027, 0.0027, Z1 - 0.0018, Z1, 6)), p[0], p[1])), J(K1), post(K1b, Z2 + TH), J(MG, Z2, Z2 + TH), J(K2), J(WA, Z2, Z2 + TH), J([SW[0] - 0.0005, SW[1]], Z1, Z1 + TH));
        this.m.vBolt = m(G.merge(...BO));   /* 나사·와셔·축: 판보다 밝게 해서 이음이 보이게 */
        this.m.vWash = m(G.merge(...WS));   /* 와셔: 어둡게 → 나사 머리가 또렷 */
        this.m.vLink = m(G.merge(
          bar(B4[0], K1, 0.0044, 0.0044, Z1), bar(K1, K1b, 0.0044, 0.0056, Z2), bar(K1b, MG, 0.0056, 0.0036, Z2),   /* PREV → 꺾임쇠 → 말굽 자석 */
          bar(B4[1], K2, 0.0044, 0.0044, Z1), bar(K2, WA, 0.0050, 0.0042, Z2),   /* PLAY → 바퀴 팔 (물림) */
          bar(B4[2], K3, 0.0044, 0.0044, Z1),   /* STOP → 판 브레이크 */
          bar(B4[3], SW, 0.0044, 0.0040, Z1)));   /* NEXT → 스위치 */
        this.m.vArmBase = m(at(G.merge(G.cyl(0.022, 0.022, -0.090, -0.028, 48), G.cyl(0.026, 0.026, -0.060, -0.056, 48)), PIVOT_X, PIVOT_Y));   /* 톤암 받침 통 */
        this.m.vWire = m(G.merge(G.tube(G.bezier([PIVOT_X, PIVOT_Y - 0.010, -0.085], [PIVOT_X, 0.150, -0.100], [0.240, 0.190, -0.100], [0.240, 0.198, -0.070], 24), 0.0011, 6), G.tube(G.bezier([PX + 0.030, PY + 0.010, -0.090], [-0.120, 0.150, -0.105], [-0.090, 0.190, -0.105], [-0.090, 0.198, -0.075], 24), 0.0011, 6)));   /* 톤암 선 · 전원선 */
        this.m.shaftV = m(G.cyl(0.0036, 0.0036, -0.092, -0.003, 20));
      }
      this.m.dEdgeD = m(edgeBox(-0.185, LP1F, 0.270, 0.19, -0.062, DECK_Z, 0.0025));   /* LP 3 */
      { /* LP 1 = 벨트 구동 (형 2026-12-09 Pro-Ject 단면 사진 '1번이랑 비슷한 구조'): 큰 플래터 밑 안쪽 플래터에 벨트, 왼쪽 뒤 모터가 받침 안에 박혀 있고, 놋쇠 축받이 통이 받침 밑으로 길게 내려옴.
           섀시·회로판 없음 (받침은 통짜 판) — 전원·속도 작은 기판 하나, 톤암 → 뒤 RCA 선 */
        const PMX = -0.1455, PMY = 0.1505 /* 윗판 모터 통 바로 밑 (12/23) */, PZ = -0.030;   /* 형 2026-12-10 '여기 있으니 너무 이상해, 처음처럼 왼쪽 뒤': 3시 방향 → 왼쪽 뒤로 되돌림 */
        this.pMot = [PMX, PMY];
        this.m.pSub = m(G.merge(L([[0.050, PZ - 0.0045], [0.050, PZ + 0.0045], [0.046, PZ + 0.0050], [0.046, -0.0225], [0.020, -0.0225], [0.020, PZ - 0.0045]], 96), G.cyl(0.0105, 0.0105, PZ - 0.0045, -0.0215, 32)));   /* 안쪽 플래터 (벨트 홈) — 큰 플래터가 이 위에 얹힘 */
        this.pBelt = mkBelt(0.0512, PMX, PMY, 0.0068, PZ);
        this.m.pBear = m(G.merge(G.cyl(0.0135, 0.0135, -0.073, -0.036, 40), G.cyl(0.0225, 0.0225, -0.036, -0.033, 48), G.cyl(0.0145, 0.0145, -0.076, -0.073, 32), G.cyl(0.0040, 0.0040, -0.033, -0.0215, 16)));   /* 놋쇠 축받이 통 (받침 밑으로 1.4cm 나옴 — 바닥엔 안 닿게) + 플랜지 + 쇠 축 */
        this.m.pBall = m(L(Array.from({ length: 9 }, (_, k) => { const a = -Math.PI / 2 + k / 8 * Math.PI; return [0.0042 * Math.cos(a), -0.0685 + 0.0042 * Math.sin(a)]; }), 20));   /* 축 끝 쇠구슬 (통 안, 투명이라 보임) */
        this.m.pMotor = m(G.merge(at(G.cyl(0.0240, 0.0240, -0.068, -0.040, 64), PMX, PMY), at(G.cyl(0.0190, 0.0190, -0.073, -0.068, 48), PMX, PMY), at(G.cyl(0.0050, 0.0050, -0.076, -0.073, 16), PMX, PMY)));   /* 모터 쇠통 (지름 4.8cm, 받침 밑으로 내려옴 — Pro-Ject 단면처럼) + 뒤 뚜껑 */
        this.m.pMotorR = m(G.merge(at(L([[0.0245, -0.041], [0.0300, -0.041], [0.0300, -0.036], [0.0245, -0.036]], 64), PMX, PMY), at(G.cyl(0.0243, 0.0243, -0.056, -0.053, 64), PMX, PMY)));   /* 고무 링 (모터 떨림이 받침으로 안 가게) + 쇠통 띠 */
        this.m.pPulley = m(G.merge(G.cyl(0.0068, 0.0068, PZ - 0.004, PZ + 0.004, 24), G.cyl(0.0055, 0.0055, PZ + 0.004, PZ + 0.010, 24), G.cyl(0.0088, 0.0088, PZ - 0.0055, PZ - 0.004, 24), G.cyl(0.0016, 0.0016, -0.040, PZ - 0.0055, 12)));   /* 2단 풀리 (33·45) + 축 */
        this.m.pPulMark = m(G.box(0.0050, -0.0007, PZ + 0.0098, 0.0075, 0.0007, PZ + 0.0104));
        const PB = [-0.175, -0.172, -0.120, -0.128], PBZ = -0.058;
        this.m.pBoard = m(G.box(PB[0], PB[1], PBZ, PB[2], PB[3], PBZ + 0.0016));   /* 전원·속도 기판 */
        this.pParts = this.mkParts(parts(PB[0], PB[1], PB[2], PB[3], PBZ + 0.0016, 18, null, 11));
        const w2 = (a, b, r = 0.0009) => G.tube(G.bezier(a, [a[0], a[1], -0.058], [b[0], b[1], -0.058], b, 24), r, 6);
        this.m.pWireR = m(G.merge(w2([-0.150, -0.135, -0.055], [PMX + 0.012, PMY - 0.010, -0.058]), w2([PIVOT_X - 0.008, PIVOT_Y + 0.010, -0.058], [0.205, 0.182, -0.050], 0.0012)));   /* 기판 → 모터, 톤암 → RCA (빨강) */
        this.m.pWireW = m(G.merge(w2([-0.146, -0.135, -0.055], [PMX + 0.016, PMY - 0.006, -0.058]), w2([PIVOT_X + 0.004, PIVOT_Y + 0.012, -0.058], [0.192, 0.182, -0.050], 0.0012), w2([-0.130, -0.135, -0.055], [-0.090, 0.182, -0.050])));   /* 흰 선: 모터, RCA, 전원 잭 */
        this.m.pArm = m(G.merge(at(G.cyl(0.024, 0.024, -0.060, -0.031, 48), PIVOT_X, PIVOT_Y), at(G.cyl(0.027, 0.027, -0.034, -0.031, 48), PIVOT_X, PIVOT_Y), ...[0, 1, 2].map((k) => { const a = k / 3 * Math.PI * 2; return at(G.cyl(0.0025, 0.0025, -0.062, -0.029, 8), PIVOT_X + 0.021 * Math.cos(a), PIVOT_Y + 0.021 * Math.sin(a)); })));   /* 톤암 받침 통 + 조임 볼트 셋 */
      }
    }
    { /* LP 4 작은 상자형 부품 */
      const B = CPB, F = CPF, FY = F.y, front = (d, x, z) => xf(d, G.chain(G.T(x, FY, z), RX(Math.PI / 2)));   /* 위를 향한 부품을 앞면에 세워 붙임 */
      this.m.cBody = m(G.rbox(B.x0, B.y0, B.x1, B.y1, B.z0, B.z1, CP_R, 0.004, 14));   /* 모서리 둥근 무광 상자 (형 2026-12-09 저녁 '더 둥글게': 16mm → 30mm, 옛 값 = render.before-cpround-1209.js) */
      const ft = L([[0, B.z0 + CP_DROP * 0 - 0.005], [0.011, B.z0 - 0.005], [0.012, B.z0 - 0.004], [0.012, B.z0], [0, B.z0]], 24);
      this.m.cFeet = m(G.merge(at(ft, B.x0 + 0.030, B.y0 + 0.030), at(ft, B.x1 - 0.030, B.y0 + 0.030), at(ft, B.x0 + 0.030, B.y1 - 0.030), at(ft, B.x1 - 0.030, B.y1 - 0.030)));   /* 작은 고무 발 */
      this.m.cPlatter = m(L([[0, -0.0215], [0.1525, -0.0215], [0.1530, -0.0205], [0.1530, -0.0058], [0.1515, -0.0044], [0.1490, -0.0040], [0.1490, -0.0025], [0, -0.0025]], 160));   /* 얇은 플래터: 판보다 2mm 큼 */
      const cx = (B.x0 + B.x1) / 2, SX = [cx - 0.147, cx + 0.147], R = F.sr;   /* 둥근 스피커 둘: 앞면 가운데에서 좌우로 */
      this.m.cSpk = m(G.merge(...SX.map((x) => front(L([[R, 0], [R, 0.0003], [0, 0.0003]], 72), x, F.sz))));   /* 구멍 뚫린 금속판 (앞면과 같은 높이) */
      this.m.cSpkRing = m(G.merge(...SX.map((x) => front(L([[R - 0.0004, 0], [R + 0.0030, 0], [R + 0.0030, 0.0010], [R + 0.0018, 0.0017], [R - 0.0004, 0.0017], [R - 0.0004, 0.0003]], 72), x, F.sz))));   /* 은색 테두리 */
      this.m.cJack = m(front(L([[0.0021, 0], [0.0042, 0], [0.0042, 0.0008], [0.0021, 0.0008]], 28), F.jack, F.z)); this.m.cJackHole = m(front(L([[0, 0.0002], [0.0021, 0.0002], [0.0021, 0], [0, 0]], 20), F.jack, F.z));   /* 이어폰 구멍 */
      this.m.cBtn = F.btn.map((x) => m(front(L([[F.br, 0], [F.br, 0.0036], [F.br - 0.0008, 0.0044], [0, 0.0044]], 36), x, F.z)));   /* 앞면 은색 버튼 셋 (앞으로 4.4mm, 처음 모양) */
      this.m.cIco = F.btn.map((x, k) => m(xf(ico(LPI[k], 0, 0, 0.00445, 1.95), G.chain(G.T(x, FY, F.z), RX(Math.PI / 2)))));   /* 버튼 얼굴의 ▶ · ❚❚ · ↩ */
      this.m.cKnob = m(L([[F.kr, 0], [F.kr, 0.0105], [F.kr - 0.0012, 0.0125], [0, 0.0125]], 56)); this.m.cKnobLine = m(G.box(-0.0012, 0.004, 0.01255, 0.0012, F.kr - 0.003, 0.0129));   /* 표시선 굵게 (불 들어오는 선) */   /* 볼륨 노브 (원점 기준 — 그릴 때 윗면 자리로 옮기고 돌림) */
      this.m.cKnobRing = m(front(L([[F.kr + 0.0010, 0], [F.kr + 0.0028, 0], [F.kr + 0.0028, 0.0006], [F.kr + 0.0010, 0.0006]], 56), F.kx, F.z));   /* 노브 밑 은색 고리 */
      { const Q = SLIM, at2 = (d, x, y) => G.merge([d, [x, y, 0]]), RC = 0.0040;
        this.m.sTop = m(G.rbox(Q.X0, Q.Y0, Q.X1, Q.Y1, Q.ZS, Q.Z1, RC, 0.0007, 8));   /* 윗판: 통짜 정사각형 */
        this.m.sSeam = m(G.rbox(Q.X0 + Q.GIN, Q.Y0 + Q.GIN, Q.X1 - Q.GIN, Q.Y1 - Q.GIN, Q.ZS - Q.GAP - 0.0005, Q.ZS + 0.0001, 0.0025, 0.0001));   /* 두 판 사이: 안으로 들어간 목 */
        this.m.sBase = m(G.rbox(Q.X0, Q.Y0, Q.X1, Q.Y1, Q.Z0, Q.ZS - Q.GAP, RC, Q.GCH, 8));
        this.m.sFeet = m(G.rbox(Q.X0 + 0.006, Q.Y0 + 0.006, Q.X1 - 0.006, Q.Y1 - 0.006, Q.FLOOR, Q.Z0 + 0.0005, 0.004, 0.0002));
        this.m.sPost = m(at2(L([[Q.PR, Q.Z1 - 0.0005], [Q.PR, Q.PZ - 0.0007], [Q.PR - 0.0007, Q.PZ], [0, Q.PZ]], 96), SLIM_ARM.x, SLIM_ARM.y));   /* 윗판 위에 선 팔 기둥 */
        { const gp = 0.0038, z0 = Q.BZ - gp, z1 = Q.BZ + gp, f = 0.0007, at3 = (d) => at2(d, Q.MX, Q.MY);   /* 왼쪽 모터 기둥 (형 12/20 '왼쪽에도 대칭적으로 있어서 벨트 드라이브'): 오른쪽과 같은 굵기·높이, 벨트 높이에 가는 틈이 있고 그 안에 풀리 */
          this.m.sMot = m(G.merge(at3(L([[Q.PR, Q.Z1 - 0.0005], [Q.PR, z0 - f], [Q.PR - f, z0], [0, z0]], 96)), at3(L([[0, z1], [Q.PR - f, z1], [Q.PR, z1 + f], [Q.PR, Q.PZ - f], [Q.PR - f, Q.PZ], [0, Q.PZ]], 96))));
          this.m.sPul = m(at3(L([[Q.RP, z0 - 0.001], [Q.RP, z1 + 0.001]], 48)));
          /* 벨트: 판받침과 풀리를 바깥으로 감싼 납작한 고무띠 (폭 4mm · 두께 0.8mm) */
          const R = 0.1486 /* 판받침 홈 바닥 (형 12/23 LP 1과 같이) */, r = Q.RP, D = Math.hypot(Q.MX, Q.MY), b0 = Math.atan2(Q.MY, Q.MX), al = Math.acos((R - r) / D), C = [], th = 0.0005, hw = 0.0013 /* 형 12/21 '밧줄 같아, 절반 굵기' → '검은색으로 다시, 얇게 사진처럼': 납작한 고무띠 폭 2.6mm · 두께 0.5mm */, N1 = 160, N2 = 24;
          for (let i = 0; i <= N1; i++) { const a = b0 + al + (2 * Math.PI - 2 * al) * i / N1; C.push([R * Math.cos(a), R * Math.sin(a), Math.cos(a), Math.sin(a)]); }
          for (let i = 0; i <= N2; i++) { const a = b0 - al + 2 * al * i / N2; C.push([Q.MX + r * Math.cos(a), Q.MY + r * Math.sin(a), Math.cos(a), Math.sin(a)]); }
          const v = [], za = Q.BZ - hw, zb = Q.BZ + hw, pt = (c, o, z, n) => v.push(c[0] + c[2] * o, c[1] + c[3] * o, z, ...n), qd = (a, b, oa, za_, ob, zb_, na, nb) => { pt(a, oa, za_, na); pt(b, oa, za_, nb); pt(b, ob, zb_, nb); pt(a, oa, za_, na); pt(b, ob, zb_, nb); pt(a, ob, zb_, na); };
          for (let i = 0; i < C.length; i++) { const a = C[i], b = C[(i + 1) % C.length], no = (c, s) => [c[2] * s, c[3] * s, 0]; qd(a, b, th, za, th, zb, no(a, 1), no(b, 1)); qd(b, a, 0, za, 0, zb, no(b, -1), no(a, -1)); qd(a, b, th, zb, 0, zb, [0, 0, 1], [0, 0, 1]); qd(b, a, th, za, 0, za, [0, 0, -1], [0, 0, -1]); }
          this.m.sBelt = m(new Float32Array(v)); }
        { /* LP 1 윗판 모터 (형 12/23 'LP1 모터 상단으로 올리면? 공간 되나?' · '모양 디테일 위 사진 잘 참고해' · '넣어'): 윗판 왼쪽 뒤에 둥근 통 + 검정 풀리 + 판받침 둘레 벨트. 사진 = design_versions/lp1-motor-ref-1223.jpg */
          const P = [-0.1455, 0.1505] /* 형 12/23 '선이 안 보이는데 조금 띄울까? 거리도': 구석으로 — 플래터와 27mm (전 3mm) */, z0 = DECK_Z + MD, UP = 0.0040 /* 통·풀리·벨트를 같이 4mm 올림 */, zm = -0.0199 + UP, R = 0.1488 /* 플래터 홈 바닥 — 띠 바깥면이 테두리보다 1mm 안쪽 */, r = 0.0100, D = Math.hypot(P[0], P[1]), b0 = Math.atan2(P[1], P[0]), al = Math.acos((R - r) / D), C = [], th = 0.0007, hw = 0.0018 /* 납작한 띠 폭 3.6mm */, at3 = (d) => at2(d, P[0], P[1]);
          this.lp1P = P; this.lp1K = R / r;
          { const h = z0 + 0.0060 + UP, f = 0.0011, rd = [0, 1, 2, 3, 4, 5, 6].map((k) => { const a = k / 6 * Math.PI / 2; return [0.0320 - f + f * Math.cos(a), h - f + f * Math.sin(a)]; }); this.m.tMot = m(at3(L([[0.0320, z0 - 0.0005], ...rd, [0, h]], 160))); this.m.tGap = m(at3(L([[0.0326, z0 - 0.0002], [0.0326, z0 + 0.0002], [0.0318, z0 + 0.0002]], 128))); }   /* 지름 6.4cm · 높이 1cm 둥근 통: 윗모서리 둥글게(빛 한 줄), 몸체와 만나는 가는 틈 */
          const E = (a, b, u, v2, c = 0.0004) => [[a, b], [u - c, b], [u, b + c], [u, v2 - c], [u - c, v2]];   /* 모서리를 0.4mm 깎은 단 */
          const d = -0.0020 + UP;   /* 형 12/23 '아래가 붕 뜬 느낌': 아랫판을 통 윗면에 거의 닿게 (틈 0.4mm, 속은 굵은 축으로 막음) */
          this.m.tPul = m(L([[0.0118, z0 + 0.0058 + UP], [0.0118, -0.0236 + d], ...E(0.0118, -0.0236 + d, 0.0132, -0.0200 + d).slice(1), [r + 0.0004, -0.0198 + d], [r, -0.0197 + d], [r, -0.0160 + d], [r + 0.0002, -0.0158 + d], ...E(0, -0.0158 + d, 0.0123, -0.0134 + d, 0.0002).slice(1), ...E(0, -0.0134 + d, 0.0132, -0.0102 + d).slice(1), [0.0016, -0.0102 + d], [0.0013, -0.0105 + d], [0.0013, -0.0130 + d], [0, -0.0130 + d]], 128));   /* 황동 풀리: 넓은 윗판 · 살짝 좁은 단 · 벨트 홈 · 넓은 아랫판, 가운데 작은 구멍 */
          for (let i = 0; i <= 200; i++) { const a = b0 + al + (2 * Math.PI - 2 * al) * i / 200; C.push([R * Math.cos(a), R * Math.sin(a), Math.cos(a), Math.sin(a)]); } for (let i = 0; i <= 28; i++) { const a = b0 - al + 2 * al * i / 28; C.push([P[0] + r * Math.cos(a), P[1] + r * Math.sin(a), Math.cos(a), Math.sin(a)]); }
          const v = [], za = zm - hw, zb = zm + hw, pt = (c, o, z, n) => v.push(c[0] + c[2] * o, c[1] + c[3] * o, z, ...n), qd = (a, b, oa, z1, ob, z2, na, nb) => { pt(a, oa, z1, na); pt(b, oa, z1, nb); pt(b, ob, z2, nb); pt(a, oa, z1, na); pt(b, ob, z2, nb); pt(a, ob, z2, na); }, no = (c, k) => [c[2] * k, c[3] * k, 0];
          for (let i = 0; i < C.length; i++) { const a = C[i], b = C[(i + 1) % C.length]; qd(a, b, th, za, th, zb, no(a, 1), no(b, 1)); qd(b, a, 0, za, 0, zb, no(b, -1), no(a, -1)); qd(a, b, th, zb, 0, zb, [0, 0, 1], [0, 0, 1]); qd(b, a, th, za, 0, za, [0, 0, -1], [0, 0, -1]); }
          this.m.tBelt = m(new Float32Array(v)); }
        { const r = 0.1500, zt = -0.0030, zb = Q.Z1 + 0.0010, f = 0.0007, rd = [0, 1, 2, 3, 4].map((k) => { const a = k / 4 * Math.PI / 2; return [r - f + f * Math.cos(a), zt - f + f * Math.sin(a)]; });
          this.m.sPlat = m(L([[0, zb], [r - 0.0004, zb], [r, zb + 0.0004], ...[[r, -1], [r - 0.0003, -0.0003], [0.1486, -0.0003], [0.1486, 1.0003], [r - 0.0003, 1.0003], [r, 2]].map(([x, k]) => [x, k < 0.5 ? Q.BZ - 0.0017 + (k === -1 ? -0.0003 : 0) : Q.BZ + 0.0017 + (k === 2 ? 0.0003 : 0)]) /* 벨트 홈: 폭 3.4mm · 깊이 1.4mm */, ...rd, [0.1480, zt], [0.1480, -0.0026], [0, -0.0026]], 200)); }   /* 형 12/22 'LP4도 투명모드': 유리 몸체 모서리 빛 + 속 부품 (축받이·모터·팔 기둥 축·회로판) */ { const ZL = Q.ZS - Q.GAP, AX = SLIM_ARM.x, AY = SLIM_ARM.y, ZW = Q.Z0 + 0.0085;
          this.m.sEdge = m(G.merge(edgeBox(Q.X0, Q.Y0, Q.X1, Q.Y1, Q.ZS, Q.Z1, RC), edgeBox(Q.X0, Q.Y0, Q.X1, Q.Y1, Q.Z0, ZL, RC)));
          this.m.sxBear = m(G.merge(G.cyl(0.0120, 0.0120, Q.Z0 + 0.004, ZL, 40), G.cyl(0.0125, 0.0125, Q.Z0 + 0.003, Q.Z0 + 0.004, 32), G.cyl(0.024, 0.024, ZL - 0.003, ZL, 48), G.cyl(0.0085, 0.0085, ZL, Q.Z1 - 0.003, 32), G.cyl(0.020, 0.020, Q.Z1 - 0.003, Q.Z1, 48)));   /* 놋쇠 축받이: 아래판 기름 통 + 플랜지 + 윗판 목 */
          this.m.sxShaft = m(G.cyl(0.0040, 0.0040, Q.Z0 + 0.006, -0.0045, 20));   /* 축: 축받이 바닥 ~ 판받침 속 */
          this.m.sxMot = m(G.merge(at2(G.merge(G.cyl(0.0165, 0.0165, Q.Z0 + 0.004, Q.Z1 - 0.004, 40), G.cyl(0.0185, 0.0185, Q.Z1 - 0.004, Q.Z1 - 0.0025, 40), G.cyl(0.0021, 0.0021, Q.Z1 - 0.0025, Q.PZ - 0.003, 12), G.cyl(0.0075, 0.0075, Q.PZ - 0.011, Q.PZ - 0.003, 24)), Q.MX, Q.MY)));   /* 모터: 몸통은 받침 속, 축이 기둥 안으로 올라가 풀리·윗 베어링 */
          this.m.sxArmB = m(at2(G.merge(G.cyl(0.0140, 0.0140, Q.Z0 + 0.004, ZL - 0.002, 32), G.cyl(0.0090, 0.0090, Q.Z1, Q.PZ - 0.002, 32), G.cyl(0.0026, 0.0026, Q.Z0 + 0.004, Q.PZ, 12)), AX, AY));   /* 팔 기둥: 받침 고정쇠 + 베어링 통 + 축 */
          this.m.sxBoard = m(G.rbox(-0.132, -0.1865, 0.136, -0.1755, ZL - 0.0028, ZL - 0.0016, 0.0015, 0.0003, 3));   /* 앞 단추·LED 회로판 (검정) */
          this.m.sxChip = m(G.merge(...[[-0.118, -0.170, 0.010], [-0.087, -0.170, 0.010], [-0.056, -0.170, 0.010], [-0.025, -0.170, 0.010], [0.075, -0.168, 0.030], [0.125, -0.170, 0.012]].map(([x, y, w]) => G.box(x - w / 2, y - 0.004, Q.Z0 + 0.0075, x + w / 2, y + 0.004, Q.Z0 + 0.0095))));   /* 단추 넷 아래 감지 칩 · LED 구동 칩 */
          this.m.sxWire = m(G.merge(G.tube([[-0.120, -0.176, ZW], [-0.150, -0.020, ZW], [Q.MX, Q.MY - 0.018, ZW]], 0.0006, 6), G.tube([[0.120, -0.176, ZW], [AX - 0.012, -0.020, ZW], [AX, AY - 0.016, ZW]], 0.0006, 6), G.tube([[AX, AY + 0.014, ZW], [0.172, 0.172, -0.050], [SLR.RX, Q.Y1, SLR.ZC]], 0.0006, 6), G.tube([[SLR.DC, Q.Y1, SLR.ZC], [-0.104, 0.165, -0.052], [Q.MX + 0.014, Q.MY, ZW]], 0.0006, 6))); }   /* 판받침: 옆면 매끈 (형 12/20 '톱니 말고 같은 재질로') */
        const BZ = Q.AZ - PIVOT_H, h = Q.BW / 2; this.m.sArm = m(G.rbox(0.0200, -h, Q.TIP, h, BZ - 0.0025, BZ + 0.0025, 0.0004, 0.0004, 3));   /* 도면의 일자 팔 (너비 7mm) */
        this.m.sCart = m(G.merge(G.box(SLIM_ARM.le - 0.0160, -h + 0.0002, 0.0062 - PIVOT_H, Q.TIP - 0.0004, h - 0.0002, BZ - 0.0024)));   /* 팔과 한 몸인 바늘 통 */
        this.m.sCant = m(G.tube([[SLIM_ARM.le - 0.0080, 0, 0.0064 - PIVOT_H], [SLIM_ARM.le, 0, 0.0012 - PIVOT_H]], 0.00045, 8)); this.m.sTip = m(G.merge([G.cyl(0.0001, 0.0006, 0, 0.0016, 10), [SLIM_ARM.le, 0, 0.0001 - PIVOT_H]]));
        const quad = (a) => { const [x0, y0, x1, y1] = a, z = 0.00012, N = [0, 0, 1]; return new Float32Array([x0, y0, z, ...N, x1, y0, z, ...N, x1, y1, z, ...N, x0, y0, z, ...N, x1, y1, z, ...N, x0, y1, z, ...N]); };
        this.m.sIco = m(quad([-Q.BR, -Q.BR, Q.BR, Q.BR])); this.m.sLed = m(quad(Q.LED)); }
      /* 휴대용 단순 톤암 (형 2026-12-09 참고 사진: 낮은 검정 축통 + 은색 일자 관 + 납작한 검정 헤드셸). 바늘 끝 자리·재생 계산은 LP 1 그대로 */
      const AZ = 0.010 - PIVOT_H;   /* 관 높이: 판 위 1cm (팔 좌표 = 세계 높이 - PIVOT_H) */
      this.m.cPivot = m(G.merge(at(L([[0.019, DECK_Z], [0.019, 0.013], [0.0175, 0.0145], [0, 0.0145]], 48), PIVOT_X, PIVOT_Y)));   /* 낮은 검정 축통 (덮개 아래 3.7cm) */
      this.m.cPivotCap = m(G.merge(at(L([[0.012, 0.0145], [0.012, 0.0153], [0.0112, 0.0157], [0, 0.0157]], 40), PIVOT_X, PIVOT_Y)));   /* 위 은색 뚜껑 */
      this.m.cTube = m(G.merge([G.cylX(0.0032, -0.022, ARM_LE - 0.030, 24), [0, 0, AZ]]));   /* 곧은 은색 관 */
      this.m.cWeight = m(G.merge([G.cylX(0.0085, -0.036, -0.021, 32), [0, 0, AZ]]));   /* 뒤 작은 추 (축통 뒤로 살짝) */
      this.m.cShell = m(G.merge(G.rbox(-0.032, -0.0075, 0.008, 0.0075, AZ - 0.0015, AZ + 0.0015, 0.003, 0.0005), G.box(0.006, -0.0013, AZ - 0.0005, 0.024, 0.0013, AZ + 0.0005)));   /* 납작한 헤드셸 + 앞으로 뻗은 손잡이 */
      { /* LP 4 투명 몸체 속 (형 2026-12-09 제미나이 그림 '투명 + 안쪽 기기 원리'): 벨트 구동 턴테이블 실제 구조 — 축받이·밑 플래터(풀리 링)·모터·고무 벨트·회로판·스피커 유닛·전선.
           몸체가 투명일 때만 그림 (평소엔 안 보이는 속). 크기는 실제 휴대용 기기 비례 */
        const MX = -0.110, MY = 0.112, ZB = -0.030;   /* 모터 자리(왼쪽 뒤), 벨트 높이 */
        this.CLR = { MX, MY };
        /* 흔들림 막는 매단 밑판(서브섀시): 강철판을 코일 스프링 넷이 받치고, 축받이·모터가 이 판에 붙음 (벨트 턴테이블 실제 구조) */
        const SPZ = -0.0445, SP = [[-0.150, -0.040], [0.052, -0.040], [-0.150, 0.150], [0.052, 0.150]];
        this.m.xPlate = m(G.merge(G.rbox(-0.160, -0.052, 0.062, 0.160, SPZ - 0.0025, SPZ, 0.010, 0.0008)));   /* 강철 밑판 */
        this.m.xSpring = m(G.merge(...SP.map(([x, y]) => { const pts = []; for (let k = 0; k <= 120; k++) { const a = k / 120 * Math.PI * 2 * 9; pts.push([x + 0.0058 * Math.cos(a), y + 0.0058 * Math.sin(a), B.z0 + 0.006 + (SPZ - 0.0025 - B.z0 - 0.008) * k / 120]); } return G.tube(pts, 0.0007, 6); })));   /* 코일 스프링 넷 */
        this.m.xSpBase = m(G.merge(...SP.map(([x, y]) => at(G.merge(G.cyl(0.0085, 0.0085, B.z0, B.z0 + 0.006, 24), G.cyl(0.0042, 0.0042, B.z0 + 0.006, SPZ - 0.003, 12)), x, y))));   /* 스프링 받침 + 가운데 쇠막대 */
        this.m.xBear = m(G.merge(G.cyl(0.0115, 0.0115, -0.078, SPZ - 0.0025, 40), G.cyl(0.022, 0.022, SPZ, SPZ + 0.003, 48), G.cyl(0.0080, 0.0080, SPZ + 0.003, -0.034, 32), G.cyl(0.0035, 0.0035, -0.034, -0.022, 16), G.cyl(0.0125, 0.0125, -0.082, -0.078, 32)));   /* 놋쇠 축받이: 아래 통(기름) · 판 위 플랜지 · 축 */
        this.m.xBolt = m(G.merge(...[0, 1, 2].map((k) => { const a = k / 3 * Math.PI * 2 + 0.3; return at(G.cyl(0.0022, 0.0022, SPZ + 0.003, SPZ + 0.0048, 6), 0.016 * Math.cos(a), 0.016 * Math.sin(a)); }), ...[0, 1].map((k) => at(G.cyl(0.0022, 0.0022, SPZ, SPZ + 0.0018, 6), MX + (k ? 0.032 : -0.032), MY))));   /* 육각 볼트 */
        this.m.xSub = m(G.merge(G.cyl(0.046, 0.046, ZB - 0.004, ZB + 0.004, 96), G.cyl(0.012, 0.012, ZB + 0.004, -0.022, 32)));   /* 밑 플래터(벨트가 걸리는 링) — 플래터와 같이 돎 */
        this.m.xMotor = m(G.merge(at(G.cyl(0.0225, 0.0225, -0.086, SPZ - 0.0025, 64), MX, MY), at(G.cyl(0.0175, 0.0175, -0.092, -0.086, 48), MX, MY), at(G.cyl(0.0045, 0.0045, -0.096, -0.092, 16), MX, MY), at(G.box(-0.037, -0.007, SPZ - 0.0045, 0.037, 0.007, SPZ - 0.0025), MX, MY)));   /* 형 2026-12-09 '모터 더 크게': 지름 3.5→4.5cm */   /* 모터 쇠통 + 뒤 뚜껑 + 고정 귀 (판 아래 매달림) */
        this.m.xMotorBand = m(G.merge(at(G.cyl(0.0228, 0.0228, -0.072, -0.068, 64), MX, MY), at(G.cyl(0.0228, 0.0228, -0.058, -0.0555, 64), MX, MY)));   /* 쇠통 띠 */
        this.m.xShaft = m(at(G.cyl(0.0016, 0.0016, SPZ, ZB - 0.0055, 12), MX, MY));   /* 판을 뚫고 올라온 모터 축 */
        this.m.xPulley = m(G.merge(G.cyl(0.0062, 0.0062, ZB - 0.004, ZB + 0.004, 24), G.cyl(0.0080, 0.0080, ZB - 0.0055, ZB - 0.004, 24), G.cyl(0.0080, 0.0080, ZB + 0.004, ZB + 0.0055, 24), G.cyl(0.0016, 0.0016, ZB - 0.009, ZB - 0.0055, 12)));   /* 모터 축 풀리 (빨리 돎) */
        { const pts = []; for (let k = 0; k < 160; k++) { const a = k / 160 * Math.PI * 2; pts.push([0.0468 * Math.cos(a), 0.0468 * Math.sin(a)]); }
          for (let k = 0; k < 40; k++) { const a = k / 40 * Math.PI * 2; pts.push([MX + 0.0072 * Math.cos(a), MY + 0.0072 * Math.sin(a)]); }
          pts.sort((p, q) => p[0] - q[0] || p[1] - q[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], hi = [];
          for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
          for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (hi.length >= 2 && cr(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p); }
          const hull = lo.slice(0, -1).concat(hi.slice(0, -1)).map(([x, y]) => [x, y, ZB]); hull.push(hull[0], hull[1]);
          this.m.xBelt = m(G.tube(hull, 0.0011, 8));
          const cum = [0]; for (let k = 1; k < hull.length - 1; k++) cum.push(cum[k - 1] + Math.hypot(hull[k][0] - hull[k - 1][0], hull[k][1] - hull[k - 1][1])); const LEN = cum[cum.length - 1] + Math.hypot(hull[0][0] - hull[hull.length - 2][0], hull[0][1] - hull[hull.length - 2][1]), NM = 44, SPC = LEN / NM;
          const ptAt = (s) => { s = ((s % LEN) + LEN) % LEN; let k = 1; while (k < cum.length && cum[k] < s) k++; const a = hull[k - 1], b = hull[k % (hull.length - 1)] || hull[0], t = (s - cum[k - 1]) / Math.max(1e-6, (cum[k] != null ? cum[k] : LEN) - cum[k - 1]); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, ZB]; };
          this.beltLen = LEN; this.beltSpc = SPC; this.m.xBeltM = Array.from({ length: 12 }, (_, ph) => m(G.merge(...Array.from({ length: NM }, (_, j) => { const s = (j + ph / 12) * SPC, p0 = ptAt(s), p1 = ptAt(s + 0.0035); return G.tube([p0, p1], 0.00140, 6); })))); }   /* 고무 벨트 + 벨트 결(움직임이 보이게, 12단계) */   /* 고무 벨트: 두 바퀴를 감싸는 고리 */
        const BY0 = B.y0 + 0.014, BY1 = B.y0 + 0.062, BZ = B.z0 + 0.012;
        this.m.xBoard = m(G.box(-0.062, BY0, BZ, 0.128, BY1, BZ + 0.0016));   /* 회로판 */
        this.m.xStand = m(G.merge(...[[-0.056, BY0 + 0.005], [0.122, BY0 + 0.005], [-0.056, BY1 - 0.005], [0.122, BY1 - 0.005]].map(([x, y]) => at(G.cyl(0.0025, 0.0025, B.z0, BZ, 12), x, y))));   /* 판 받침 기둥 */
        this.m.xChip = m(G.merge(G.box(-0.040, BY0 + 0.012, BZ + 0.0016, -0.012, BY0 + 0.034, BZ + 0.0040), G.box(0.004, BY0 + 0.016, BZ + 0.0016, 0.020, BY0 + 0.030, BZ + 0.0032), G.box(0.060, BY0 + 0.010, BZ + 0.0016, 0.104, BY0 + 0.020, BZ + 0.0060)));   /* 칩 · 앰프 칩 · 방열판 */
        this.m.xCap = m(G.merge(...[[0.036, BY0 + 0.036, 0.0050, 0.016], [0.048, BY0 + 0.036, 0.0050, 0.016], [-0.002, BY0 + 0.040, 0.0035, 0.010], [0.112, BY0 + 0.036, 0.0042, 0.013]].map(([x, y, r, h]) => at(G.cyl(r, r, BZ + 0.0016, BZ + 0.0016 + h, 24), x, y))));   /* 콘덴서 */
        this.xParts = this.mkParts(parts(-0.062, BY0, 0.128, BY1, BZ + 0.0016, 70, (x, y) => (x > 0.055 && x < 0.108 && y < BY0 + 0.022) || (x > -0.044 && x < -0.008 && y > BY0 + 0.008 && y < BY0 + 0.038), 3));   /* 기판 부품 빽빽하게 */
        this.m.xDamp = m(G.merge(...[-1, 1].map((k) => at(G.cyl(0.0042, 0.0042, SPZ - 0.0045, SPZ + 0.0015, 16), MX + k * 0.032, MY))));   /* 모터 고무 부싱 (떨림 차단) */
        this.m.xPulMark = m(G.box(0.0050, -0.0007, ZB + 0.0055, 0.0080, 0.0007, ZB + 0.0062));   /* 풀리 고정 나사 (도는 게 보이게) */
        this.m.xSw = m(G.merge(...F.btn.map((x) => G.box(x - 0.007, FY + 0.004, F.z - 0.007, x + 0.007, FY + 0.012, F.z + 0.007))));   /* 단추 뒤 스위치 */
        this.m.xPot = m(front(L([[0.0105, -0.004], [0.0105, -0.016], [0, -0.016]], 32), F.kx, F.z));   /* 볼륨 뒤 가변저항 */
        const SXc = [(B.x0 + B.x1) / 2 - 0.147, (B.x0 + B.x1) / 2 + 0.147], R = F.sr;
        this.m.xCone = m(G.merge(...SXc.map((x) => front(L([[R - 0.001, -0.004], [R - 0.001, -0.0055], [0.010, -0.020], [0, -0.021]], 64), x, F.sz))));   /* 스피커 진동판(콘) */
        this.m.xMag = m(G.merge(...SXc.map((x) => front(L([[0.016, -0.019], [0.016, -0.027], [0.019, -0.027], [0.019, -0.031], [0, -0.031]], 40), x, F.sz))));   /* 스피커 자석 + 뒤 쇠판 */
        this.m.xBasket = m(G.merge(...SXc.map((x) => front(G.merge(L([[R + 0.0012, -0.0035], [R + 0.0012, -0.0060], [R - 0.0020, -0.0060], [R - 0.0020, -0.0035]], 64), ...[0, 1, 2, 3].map((k) => rz(G.tube([[R - 0.002, 0, -0.0055], [0.0165, 0, -0.019]], 0.0011, 6), k * Math.PI / 2 + Math.PI / 4))), x, F.sz))));   /* 스피커 쇠 바구니: 테 + 살 넷 */
        const wire = (a, b) => G.tube(G.bezier(a, [a[0], a[1], B.z0 + 0.003], [b[0], b[1], B.z0 + 0.003], b, 28), 0.0007, 6);   /* 바닥을 따라 깔린 전선 */
        const bd = (x, y) => [x, y, BZ + 0.0025];
        this.m.xWireR = m(G.merge(wire(bd(-0.050, BY1 - 0.004), [MX + 0.010, MY - 0.012, B.z0 + 0.018], 0.020), wire(bd(0.070, BY1 - 0.004), [PIVOT_X - 0.006, PIVOT_Y, -0.060], 0.018), wire(bd(-0.058, BY0 + 0.006), [SXc[0] + 0.010, FY + 0.032, F.sz], 0.010)));   /* 빨간 전선: 모터·톤암·왼쪽 스피커 */
        this.m.xWireK = m(G.merge(wire(bd(-0.046, BY1 - 0.004), [MX + 0.014, MY - 0.008, B.z0 + 0.018], 0.024), wire(bd(0.074, BY1 - 0.004), [PIVOT_X + 0.006, PIVOT_Y, -0.060], 0.022), wire(bd(0.124, BY0 + 0.006), [SXc[1] - 0.010, FY + 0.032, F.sz], 0.010)));   /* 검은 전선 */
        this.m.xArmBase = m(G.merge(at(G.cyl(0.016, 0.016, -0.074, DECK_Z - 0.002, 40), PIVOT_X, PIVOT_Y), at(G.cyl(0.020, 0.020, -0.034, DECK_Z - 0.002, 40), PIVOT_X, PIVOT_Y), at(G.cyl(0.0185, 0.0185, -0.060, -0.056, 40), PIVOT_X, PIVOT_Y)));   /* 톤암 받침 통 + 고정 너트 + 높이 고리 */
        const ring = (z) => { const path = [], rad = CP_R, e = 0.0012; for (const [cx, cy, a0] of [[B.x1 - rad, B.y1 - rad, 0], [B.x0 + rad, B.y1 - rad, 0.5], [B.x0 + rad, B.y0 + rad, 1], [B.x1 - rad, B.y0 + rad, 1.5]]) for (let k = 0; k <= 14; k++) { const a = (a0 + 0.5 * k / 14) * Math.PI; path.push([cx + (rad - e) * Math.cos(a), cy + (rad - e) * Math.sin(a), z]); } path.push(path[0], path[1]); return G.tube(path, 0.0009, 8); };
        this.m.xEdge = m(G.merge(ring(B.z1 - 0.0018), ring(B.z0 + 0.0018), ...[[B.x1 - CP_R, B.y1 - CP_R, 0.25], [B.x0 + CP_R, B.y1 - CP_R, 0.75], [B.x0 + CP_R, B.y0 + CP_R, 1.25], [B.x1 - CP_R, B.y0 + CP_R, 1.75]].map(([cx, cy, a]) => at(G.cyl(0.0007, 0.0007, B.z0 + 0.002, B.z1 - 0.002, 8), cx + (CP_R - 0.0012) * Math.cos(a * Math.PI), cy + (CP_R - 0.0012) * Math.sin(a * Math.PI)))));   /* 네 귀퉁이 세로 모서리도 */   /* 아크릴 상자 위·아래 모서리가 빛을 받아 밝음 */
      }
      this.m.cCart = m(G.box(-0.013, -0.0055, -0.0290, 0.003, 0.0055, AZ - 0.0015));   /* 카트리지 몸체 */
      this.m.cTip = m(G.box(-0.0016, -0.0013, -0.0300, 0.0016, 0.0013, -0.0289));   /* 노란 바늘 (끝 = 0,0,-0.030) */
      { const xr = 0.150, a = ALPHA_REST_M, px = PIVOT_X + xr * Math.cos(a), py = PIVOT_Y + xr * Math.sin(a);
        const nx = -Math.sin(a) * 0.0050, ny = Math.cos(a) * 0.0050, pin = L([[0.0011, 0.0088], [0.0011, 0.0136], [0.0007, 0.0140], [0, 0.0140]], 14)   /* 쉬는 암은 여기서 3.3mm 들려 있음 (zt 5mm × 0.150/0.2286) */;
        this.m.cRest = m(G.merge(at(L([[0.0034, DECK_Z], [0.0034, 0.0088], [0.0068, 0.0090], [0.0068, 0.0100], [0, 0.0100]], 28), px, py), at(pin, px + nx, py + ny), at(pin, px - nx, py - ny))); }   /* 쉬는 자리: 기둥 + 받침판 + 관 양옆 기둥 둘 (형 2026-12-09 '전봇대 위에 암? 받치는 게 없어'), 옛 모양 = render.before-cprest-1209.js */
    }
    /* 카트리지 교체 (형 2026-12-06): 헤드셸 아래 몸체만 바꿈, 바늘 끝(0,0,-0.030)·바늘대는 그대로. 이름·로고 없음, 모양·재질만 그 시절 명기 느낌
       부품 = [메시, 색, 거칠기, 금속, 코팅·주변광, 옮김] — 헤드셸 아래면 z=-0.0142 에 붙임 */
    const RB = (x0, y0, x1, y1, z0, z1, r, c) => m(G.merge(G.rbox(x0, y0, x1, y1, z0, z1, r, c), G.box(x0 + r * 0.3, y0 + r * 0.3, z0, x1 - r * 0.3, y1 - r * 0.3, z0 + 0.0002)));   /* 바닥도 막힌 둥근 상자 */
    /* 형 2026-12-10 '팁이 너무 네모': 8 꼭짓점 육면체(아래 4 + 위 4)로 기울어진·좁아지는 몸통 */
    const HEX = (P) => { const v = [], c = [0, 0, 0]; P.forEach((p) => { c[0] += p[0] / 8; c[1] += p[1] / 8; c[2] += p[2] / 8; });
      const F = (a, b, d, e) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [e[0] - a[0], e[1] - a[1], e[2] - a[2]]; let n = G.norm([u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]); const fc = [(a[0] + d[0]) / 2 - c[0], (a[1] + d[1]) / 2 - c[1], (a[2] + d[2]) / 2 - c[2]]; if (n[0] * fc[0] + n[1] * fc[1] + n[2] * fc[2] < 0) n = n.map((x) => -x); for (const p of [a, b, d, a, d, e]) v.push(p[0], p[1], p[2], n[0], n[1], n[2]); };
      const [b0, b1, b2, b3, t0, t1, t2, t3] = P; F(b0, b1, b2, b3); F(t0, t1, t2, t3); F(b0, b1, t1, t0); F(b1, b2, t2, t1); F(b2, b3, t3, t2); F(b3, b0, t0, t3); return new Float32Array(v); };
    const SH = (d, dx, dy, dz) => { for (let i = 0; i < d.length; i += 6) { d[i] += dx; d[i + 1] += dy; d[i + 2] += dz; } return d; };
    /* 아래(x0,x1,y,z) 위(x0,x1,y,z) — 뒤x·앞x·반폭·높이 */
    const HX = (bx0, bx1, by, bz, tx0, tx1, ty, tz) => HEX([[bx0, -by, bz], [bx1, -by, bz], [bx1, by, bz], [bx0, by, bz], [tx0, -ty, tz], [tx1, -ty, tz], [tx1, ty, tz], [tx0, ty, tz]]);
    this.carts = {
      orig: [[m(G.box(-0.0225, -0.0068, -0.0246, 0.0035, 0.0068, -0.0142)), [0.004, 0.004, 0.0045], 0.2, 0.4] /* 형 12/16 블랙 */, [this.m.holder, [0.80, 0.36, 0.05], 0.42, 0]],
      blue: [   /* 형 2026-12-10 사진 3 느낌: 검정 윗덩어리 + 아래로 좁아지며 앞뒤가 비스듬히 깎인 파란 몸통 */
        [m(G.box(-0.0215, -0.0074, -0.0176, 0.0038, 0.0074, -0.0142)), [0.022, 0.022, 0.026], 0.36, 0, [0.4, 0.5]],
        [m(HX(-0.0140, 0.0016, 0.0030, -0.0262, -0.0212, 0.0040, 0.0074, -0.0176)), [0.020, 0.075, 0.48], 0.10, 0, [1.0, 0.7]]],
      bullet: [   /* 형 2026-12-10 사진 2 느낌: 넓은 윗판 + 앞으로 낮고 가늘어지는 총알 몸통 + 뒤 금색 핀 */
        [RB(-0.0195, -0.0086, 0.0000, 0.0086, -0.0164, -0.0142, 0.0016, 0.0006), [0.016, 0.016, 0.018], 0.42, 0, [0.4, 0.5]],
        [m(HEX([[-0.0205, -0.0060, -0.0252], [0.0052, -0.0022, -0.0266], [0.0052, 0.0022, -0.0266], [-0.0205, 0.0060, -0.0252], [-0.0205, -0.0064, -0.0164], [-0.0030, -0.0050, -0.0164], [-0.0030, 0.0050, -0.0164], [-0.0205, 0.0064, -0.0164]])), [0.012, 0.012, 0.013], 0.22, 0, [0.9, 0.6]],
        [m(G.merge(SH(G.cylX(0.0007, -0.0232, -0.0215, 10), 0, -0.0028, -0.0185), SH(G.cylX(0.0007, -0.0232, -0.0215, 10), 0, -0.0028, -0.0228), SH(G.cylX(0.0007, -0.0232, -0.0215, 10), 0, 0.0028, -0.0185), SH(G.cylX(0.0007, -0.0232, -0.0215, 10), 0, 0.0028, -0.0228))), [0.80, 0.60, 0.24], 0.25, 1]],
      v15: [   /* 검정 몸통 + 은색 바늘 손잡이 + 앞쪽 솔 (70년대 MM) */
        [RB(-0.0215, -0.0080, 0.0015, 0.0080, -0.0238, -0.0142, 0.0016, 0.0006), [0.012, 0.012, 0.013], 0.34, 0, [0.35, 0.5]],
        [RB(-0.0105, -0.0063, 0.0042, 0.0063, -0.0266, -0.0230, 0.0012, 0.0005), [0.58, 0.59, 0.61], 0.26, 1],
        [m(G.box(0.0044, -0.0050, -0.0294, 0.0060, 0.0050, -0.0242)), [0.018, 0.018, 0.020], 0.95, 0]],
      dl103: [   /* 회색 각진 몸통 + 위 날개 + 검정 아래 코 (방송용 MC) */
        [RB(-0.0195, -0.0083, 0.0028, 0.0083, -0.0252, -0.0150, 0.0008, 0.0004), [0.34, 0.35, 0.36], 0.48, 0],
        [m(G.box(-0.0140, -0.0100, -0.0150, -0.0050, 0.0100, -0.0142)), [0.34, 0.35, 0.36], 0.48, 0],
        [m(G.box(-0.0072, -0.0038, -0.0272, 0.0018, 0.0038, -0.0252)), [0.02, 0.02, 0.022], 0.5, 0]],
      red: [   /* 빨간 광택 몸통 + 빨간 바늘 (요즘 MM) */
        [RB(-0.0190, -0.0078, 0.0036, 0.0078, -0.0240, -0.0142, 0.0030, 0.0012), [0.46, 0.018, 0.016], 0.16, 0, [0.9, 0.6]],
        [RB(-0.0088, -0.0058, 0.0062, 0.0058, -0.0268, -0.0234, 0.0022, 0.0008), [0.40, 0.014, 0.012], 0.16, 0, [0.9, 0.6]]],
      koetsu: [   /* 나무 몸통 + 금색 윗판 + 드러난 발전부 (고급 MC) */
        [RB(-0.0172, -0.0084, 0.0028, 0.0084, -0.0254, -0.0152, 0.0012, 0.0005), [0.11, 0.036, 0.016], 0.30, 0, [0.7, 0.5]],
        [m(G.box(-0.0182, -0.0090, -0.0152, 0.0034, 0.0090, -0.0142)), [0.80, 0.60, 0.24], 0.24, 1],
        [m(G.box(-0.0042, -0.0030, -0.0268, 0.0016, 0.0030, -0.0254)), [0.70, 0.52, 0.22], 0.3, 1]],
    };
    const lidBox = (x0, y0, x1, y1, z0, z1, t = 0.003) => m(G.merge(G.box(x0, y0, z1 - t, x1, y1, z1), G.box(x0, y0, z0, x0 + t, y1, z1 - t), G.box(x1 - t, y0, z0, x1, y1, z1 - t), G.box(x0 + t, y0, z0, x1 - t, y0 + t, z1 - t), G.box(x0 + t, y1 - t, z0, x1 - t, y1, z1 - t)));   /* 바닥 없는 아크릴 상자 */
    this.LID = { modern: [-0.188, LP1F - 0.003, 0.273, 0.193, -0.0398, 0.062], dj: [-0.188, LP1F - 0.003, 0.308, 0.193, -0.0298, 0.072], vintage: [-0.2167, VF - 0.003, 0.2937, 0.203, -0.0278, 0.062], compact: [CPB.x0, CPB.y0, CPB.x1, CPB.y1, DECK_Z + 0.0005, 0.021] };   /* 형 2026-12-09 '뚜껑 튀어나가지 않게 본체랑 모양 맞추기': 본체와 같은 크기·같은 둥근 모서리, 본체 윗면에 얹힘 */   /* LP 4: 상자 바깥을 감싸 닫힘, 닫아도 판이 돎 */   /* 먼지 덮개 (형 2026-12-06): x0 y0 x1 y1 아래z 위z */
    this.lidM = { modern: lidBox(...this.LID.modern), dj: lidBox(...this.LID.dj), vintage: lidBox(...this.LID.vintage), compact: m(G.rbox(CPB.x0, CPB.y0, CPB.x1, CPB.y1, DECK_Z + 0.0005, 0.021, CP_R, 0.003, 14)) /* 바닥 없는 둥근 아크릴 뚜껑 */ };
    { /* LP 4 덮개 모서리 빛 (형 2026-12-09 '투명 케이스 모서리 하이라이트'): 윗면 둘레 + 네 귀퉁이 세로줄, 아크릴 모서리가 빛을 받아 밝게 보이는 것 */
      const L4 = this.LID.compact, rad = CP_R, e = 0.0010, zt = L4[5] - 0.0016, path = [];
      for (const [cx, cy, a0] of [[L4[2] - rad, L4[3] - rad, 0], [L4[0] + rad, L4[3] - rad, 0.5], [L4[0] + rad, L4[1] + rad, 1], [L4[2] - rad, L4[1] + rad, 1.5]])
        for (let k = 0; k <= 14; k++) { const a = (a0 + 0.5 * k / 14) * Math.PI; path.push([cx + (rad - e) * Math.cos(a), cy + (rad - e) * Math.sin(a), zt]); }
      path.push(path[0], path[1]);
      const vert = [[L4[2] - rad, L4[3] - rad, 0.25], [L4[0] + rad, L4[3] - rad, 0.75], [L4[0] + rad, L4[1] + rad, 1.25], [L4[2] - rad, L4[1] + rad, 1.75]].map(([cx, cy, a]) => [G.cyl(0.0007, 0.0007, L4[4] + 0.0008, zt, 8), [cx + (rad - e) * Math.cos(a * Math.PI), cy + (rad - e) * Math.sin(a * Math.PI), 0]]);
      this.lidEdge = m(G.tube(path, 0.0008, 8)); /* 형 2026-12-09: 귀퉁이 세로줄은 안 보이게 — 다시 넣으려면 G.merge(G.tube(...), ...vert) */ }
    this.jacket = m(G.box(-0.157, -0.157, 0, 0.157, 0.157, 0.003));   /* 바닥에 놓는 앨범 재킷 31.4cm (형 2026-12-06) */
    this.ampG = null;   /* 300B 싱글 앰프 (형 12/12: 아리 몸통 + Blender로 300B 새로 깎음, amp/amp300b.glb) — 읽기 전에는 앰프를 안 그림 (형 12/12 새로고침하면 옛 코드 앰프가 잠깐 뜨던 것 → 옛 그림은 지움) */
    this._ampSets = {}; this._ampTk = 'w300'; this._ampPk = 'at'; this._ampKey = ''; this._ampWant = (() => { try { const k = localStorage.getItem('apTube'), p = localStorage.getItem('apPre'); return (/^(w300|n300|r34|k34|a23|l6|kt)$/.test(k) ? k : 'w300') + '+' + (/^(ax|au|at|dj|sn|sl)$/.test(p) ? p : 'at'); } catch (e) { return 'w300+at'; } })();   /* 형 12/22 초단관 6종·출력관 3종 추가: 출력관+초단관 짝마다 한 벌 */   /* 처음부터 고른 관을 읽음 (300B가 먼저 떴다 바뀌지 않게) */   /* 관 바꿔 끼우기 (형 12/12 '300B/EL34 두 가지를 갈아 낄 수 있게, 두 타입씩'): w300 = WE 300B, n300 = 가지관 300B 그물판, r34 = EL34 빨간 밑동, k34 = EL34 검은 코팅. 고른 것만 읽음 */
    (PHONE_Q ? new Promise((res) => { window.__ampLoad = () => { window.__ampLoad = null; res(import('./glb.js?v=1')); }; }) : new Promise((res) => { const t0 = performance.now(), k = () => (document.documentElement.classList.contains('deck-lp') || (document.documentElement.classList.contains('deck-tapep') && document.documentElement.classList.contains('ampon')) /* TAPE 무드의 스탠드도 이 파일과 같이 옴 → 15초 기다리지 않음 (12/23: 밤에 스탠드 없이 시커멓던 것) */ || performance.now() - t0 > 15000 ? res(import('./glb.js?v=1')) : setTimeout(k, 300)); setTimeout(k, 600); }))   /* 형 12/22 윈도우 첫 로딩: LP가 아니면 앰프 모델은 15초 뒤 */ /* 형 12/18 아이폰 가로 LP 무드: 처음 가로로 돌릴 때만 읽음 */.then(({ loadGLB, mergeData }) => { const get = async (u) =>   /* 아이폰은 무드가 없어 300B 앰프 모델을 안 읽음 (형 12/16 메모리) */ { for (let n = 0; ; n++) try { return await loadGLB(new URL('../amp/' + u, import.meta.url).href); } catch (e) { if (n >= 4) throw e; await new Promise((r) => setTimeout(r, 800 * 2 ** n)); } };   /* 끊기면 다시 받음 (0.8 → 6.4초) */ const body = get('amp300b.glb?v=1'), files = { w300: 'tube300b.glb?v=9', n300: 'tube_n300.glb?v=3', r34: 'tube_r34.glb?v=2', k34: 'tube_k34.glb?v=3', a23: 'tube_a23.glb?v=1', l6: 'tube_l6.glb?v=1', kt: 'tube_kt.glb?v=gn1' }, busy = {}, one = {}, load1 = (u) => one[u] || (one[u] = get(u).catch((e) => { one[u] = null; throw e; }));
      const pick = (key) => { if (busy[key]) return busy[key]; const [kind, pk] = key.split('+'); return busy[key] = Promise.all([body, load1(files[kind]).catch((e) => { if (kind === 'w300') return null; throw e; }), load1('pre_' + pk + '.glb?v=1').catch(() => null)]).then(([raw, tube300, pre]) => {
          const gl = this.gl, res = [], own = {}; for (const m of ['Buffer', 'VertexArray', 'Texture']) { own[m] = gl['create' + m]; gl['create' + m] = function () { const o = own[m].call(gl); res.push([m, o]); return o; }; }   /* 한 벌이 쓰는 그래픽 메모리를 적어 두었다가, 안 쓰는 벌은 비움 (짝이 40가지라) */
          try { setup(kind, raw.map((p) => ({ ...p, data: p.data.slice() })), tube300, pre, pk); } finally { for (const m in own) delete gl['create' + m]; } this.ampG.res = res; this.ampG.at = performance.now(); this._ampSets[key] = this.ampG; const w = this._ampSets[this._ampWant] ? this._ampWant : key; this.ampG = this._ampSets[w]; this._ampSet(w); }).catch((e) => { busy[key] = null; this._ampBad = { ...(this._ampBad || {}), [key]: 1 }; if (this._ampSets[this._ampKey]) this.ampG = this._ampSets[this._ampKey]; console.warn('tube glb', e); }); };
      this._ampSet = (w) => { this._ampKey = w; [this._ampTk, this._ampPk] = w.split('+'); this.ampG = this._ampSets[w]; this.ampG.at = performance.now(); this._cords = null; const old = Object.keys(this._ampSets).filter((k) => k !== w).sort((a, b) => this._ampSets[b].at - this._ampSets[a].at).slice(2); for (const k of old) { for (const [m, o] of this._ampSets[k].res || []) this.gl['delete' + m](o); delete this._ampSets[k]; busy[k] = null; } };   /* 지금 것 + 최근 둘만 남김 */
      this._ampPick = pick; const setup = (kind, parts, tube300, pre, pk) => { const seats = [], [SX, SZ] = { w300: [0.93, 0.93], n300: [1, 1], r34: [38 / 33, 100 / 104.5], k34: [52 / 44.7, 110 / 98.95], a23: [1, 1], l6: [1, 1], kt: [1, 1] }[kind], NM = { w300: '300B', n300: '300B', r34: 'EL34', k34: 'EL34', a23: '2A3', l6: '6L6', kt: 'KT88' }[kind], PN = { ax: '12AX7', au: '12AU7', at: '12AT7', dj: '6DJ8', sn: '6SN7', sl: '6SL7' }[pk], PQ = { ax: [16.8, 35, 4.2, 36.9, 39.4], au: [15.6, 30.6, 4.85, 34.9, 37.4], at: [18, 28.8, 4.1, 35.9, 38.4], dj: [15.6, 27.2, 4, 39.1, 41], sn: [31, 60.6, 4.9, 50.4, 49.2], sl: [24.6, 50.4, 6.5, 53.6, 55.6] }[pk];   /* 초단관: 판 아래·위(mm), 판 가운데 좌우, 은막이 사라지는 높이 */   /* 실제 크기 (형 12/12): 300B = 지름 6cm, 핀까지 15cm · EL34 = 3.8 × 10cm · 검은 EL34 = KT88 몸체라 5.2 × 11cm */   /* 형 12/12 '300B 속 너무 달라, Blender로 사실적으로': tools/tube300b-blender.py 로 깎은 관 하나(amp/tube300b.glb)를 관 자리마다 */
      const gl = this.gl, cat = (p) => (/ fade$/.test(p.mat.name) ? 'fade' : /glass/i.test(p.mat.name) || /^(Glass_|Stem_)/.test(p.name) ? 'glass' : /heater/i.test(p.mat.name) || /^(Heater|Filament|Power_LED)/.test(p.name) ? 'heat' : /^Volume_knob/.test(p.name) ? 'vol' : 'op');
      let zmin = 1; for (const p of parts) for (let i = 2; i < p.data.length; i += 6) zmin = Math.min(zmin, p.data[i]);
      for (const p of parts) for (let i = 2; i < p.data.length; i += 6) p.data[i] -= zmin;   /* 발 밑 = 바닥 */
      parts = parts.filter((p) => !/^Rear_terminal/.test(p.name));
      for (const p of parts) if (/_pre_/.test(p.name)) for (let i = 1; i < p.data.length; i += 6) p.data[i] -= 0.012;   /* 초단관 12mm 앞으로: 출력관 정면 '300B' 글씨가 안 가리게 (형 12/12 '레터링은 무조건 관 정면 앞에') */
      /* 형 12/12 '초단관 생긴 모양도 사진처럼'(ECC81·E80CC): 총알 유리+검은 밑동 → 곧은 원통 유리 · 위 둥근 어깨 + 배기 꼭지 · 위쪽 은빛 게터 막 · 사각 판 둘 나란히 · 위아래 운모 · 짧은 핀이 납작 소켓에 꽂힘 */
      { const P = (re) => parts.find((q) => re.test(q.name)), M = (re, f) => (P(re) || f || {}).mat, mv = (d, x, y, z) => { const o = new Float32Array(d); for (let i = 0; i < o.length; i += 6) { o[i] += x; o[i + 1] += y; o[i + 2] += z; } return o; };
        const mGlass = M(/^Glass_pre/), mGet = M(/^Getter_300B/), mPlate = M(/^Plate_pre/), mMica = M(/^Mica_pre/), mBake = M(/^Base_pre/), mHeat = M(/^Heater_pre/), mNi = (parts.find((q) => /nickel/i.test(q.mat.name)) || {}).mat || M(/^Plate_pre/);
        const bb = (q) => { const b = [9, -9, 9, -9, 9, -9]; for (let i = 0; i < q.data.length; i += 6) { b[0] = Math.min(b[0], q.data[i]); b[1] = Math.max(b[1], q.data[i]); b[2] = Math.min(b[2], q.data[i + 1]); b[3] = Math.max(b[3], q.data[i + 1]); b[4] = Math.min(b[4], q.data[i + 2]); b[5] = Math.max(b[5], q.data[i + 2]); } return b; };
        const add = []; for (const sd of ['L', 'R']) { const g = parts.find((q) => q.name === 'Glass_pre_' + sd), bs = parts.find((q) => q.name === 'Base_pre_' + sd); if (!g || !bs || !mGlass) continue;
          const G0 = bb(g), B0 = bb(bs), x = (G0[0] + G0[1]) / 2, y = (G0[2] + G0[3]) / 2, r = Math.min(G0[1] - G0[0], G0[3] - G0[2]) / 2 * 0.86, zb = B0[4], z0 = zb + 0.0055, H = r * 4.4, Hs = z0 + H - r * 0.55, top = z0 + H;
          if (pre) { for (const q of pre) { const d = q.data, o = new Float32Array(d); for (let i = 0; i < d.length; i += 6) { o[i] += x; o[i + 1] += y; o[i + 2] += zb; if (/ fade$/.test(q.mat.name)) { const z = d[i + 2] * 1000 + Math.sin(Math.atan2(d[i + 1], d[i]) + 0.9) * 0.4, t = Math.max(0, Math.min(1, (z - PQ[3]) / (PQ[4] - PQ[3]))), a = Math.max(0.002, t * t * (3 - 2 * t)); o[i + 3] *= a; o[i + 4] *= a; o[i + 5] *= a; } } let od = o; if (/^Glass_/.test(q.name)) { const keep = [], zm = zb + PQ[1] * 0.0008; for (let i = 0; i + 17 < o.length; i += 18) { let a = 0, b = 0; for (let j = i; j < i + 18; j += 6) { const px = o[j] - x, py = o[j + 1] - y, l = Math.hypot(px, py) || 1; a += (px * o[j + 3] + py * o[j + 4]) / l; b += o[j + 5] * (o[j + 2] > zm ? 1 : -1); } if (Math.abs(a) > 0.45 ? a > 0 : b > 0) for (let j = i; j < i + 18; j++) keep.push(o[j]); } if (keep.length) od = new Float32Array(keep); }   /* 유리 안쪽 면은 뺌 (테두리 두 줄 방지, 출력관과 같게) */
              add.push({ name: q.name.replace('_300B', '_pre_' + sd), mat: q.mat.name === 'Pre glass' ? { ...q.mat, name: 'Glass pre' } : q.mat, data: od }); } continue; }   /* 형 12/22: 형이 가진 관을 보고 깎은 초단관 (tools/tubes-blender.py). 못 읽으면 아래 옛 코드 그림 */
          const sh = []; for (let k = 0; k <= 10; k++) { const t = k / 10 * Math.PI / 2 * 0.92; sh.push([r * Math.cos(t), Hs + r * 0.55 * Math.sin(t)]); }
          const prof = [[0, 0], [r * 0.80, 0], [r * 0.95, r * 0.05], [r, r * 0.18], ...sh.map(([a, z]) => [a, z - z0]), [r * 0.17, top - z0 + 0.0003], [r * 0.12, top - z0 + 0.0010], [r * 0.10, top - z0 + 0.0019], [r * 0.095, top - z0 + 0.0026], [r * 0.083, top - z0 + 0.0031], [r * 0.058, top - z0 + 0.0035], [r * 0.030, top - z0 + 0.0037], [0, top - z0 + 0.0038]]; /* 형 12/14 '흉기네, 너무 뾰족함 — 절반 이상 줄이고 끝 동글': 배기 꼭지 8.4mm → 3.8mm, 끝은 둥근 머리. 되돌리기 = backups/render.before-pretip-1214.js 의 이 줄 */
          add.push({ name: 'Glass_pre_' + sd, mat: { ...mGlass, name: 'Glass pre' }, data: mv(G.lathe(prof, 40), x, y, z0) });
          if (mGet) add.push({ name: 'Getter_pre_' + sd, mat: { ...mGet, name: 'Getter chrome', col: [0.66, 0.68, 0.73], metal: 1, rough: 0.12 } /* 형 12/12 '크롬 느낌, 지금은 놋쇠 같음' */, data: mv(G.lathe([[r * 0.955, Hs - r * 0.42 - z0], ...sh.map(([a, z]) => [a * 0.955, z - z0 - 0.0004]), [0, top - z0 - 0.0008]], 40), x, y, z0) });   /* 은빛 막: 머리 + 어깨 + 옆면 조금 (형 12/12 '유태인 모자처럼 짧진 않음', 아래는 투명) */
          const pz0 = z0 + H * 0.30, pz1 = z0 + H * 0.66, pw = r * 0.60, pd = r * 0.24;
          if (mPlate) add.push({ name: 'Plate_pre_' + sd, mat: mPlate, data: G.merge(G.box(x - r * 0.68, y - pd, pz0, x - r * 0.68 + pw, y + pd, pz1), G.box(x + r * 0.68 - pw, y - pd, pz0, x + r * 0.68, y + pd, pz1)) });   /* 사각 판 둘 (쌍3극관) */
          if (mMica) add.push({ name: 'Mica_pre_' + sd, mat: { ...mMica, name: 'Mica pre', col: [0.10, 0.098, 0.09] } /* 형 12/13 '초단관 불빛 너무 강함': 운모 원판이 옆 300B 불빛을 받아 하얗게 빛나던 것 */, data: G.merge(mv(G.cyl(r * 0.92, r * 0.92, 0, 0.0007, 32), x, y, pz0 - 0.0048), mv(G.cyl(r * 0.92, r * 0.92, 0, 0.0007, 32), x, y, pz1 + 0.0041)) });   /* 운모 둘 */
          const rods = []; for (const dx of [-0.74, -0.38, 0.38, 0.74]) rods.push(mv(G.cyl(0.00045, 0.00045, z0 + r * 0.12, pz1 + 0.004, 8), x + r * dx, y, 0));   /* 받침 기둥 */
          for (let k = 0; k < 9; k++) { const a = (k + 0.5) / 10 * Math.PI * 2; rods.push(mv(G.cyl(0.00055, 0.00055, zb + 0.0020, z0 + 0.0005, 8), x + r * 0.62 * Math.cos(a), y + r * 0.62 * Math.sin(a), 0)); }   /* 핀 아홉 */
          add.push({ name: 'Rod_pre_' + sd, mat: mNi, data: G.merge(...rods) });
          if (mBake) add.push({ name: 'Socket_pre_' + sd, mat: mBake, data: mv(G.lathe([[0, 0], [r * 1.18, 0], [r * 1.18, 0.0020], [r * 0.9, 0.0024], [0, 0.0024]], 40), x, y, zb) });   /* 납작 소켓 */
          if (mHeat) add.push({ name: 'Heater_pre_' + sd, mat: { ...mHeat, name: 'Heater pre' }, data: G.merge(mv(G.cyl(r * 0.07, r * 0.07, pz0 - 0.003, pz1 + 0.003, 10), x - r * 0.38, y, 0), mv(G.cyl(r * 0.07, r * 0.07, pz0 - 0.003, pz1 + 0.003, 10), x + r * 0.38, y, 0)) }); }   /* 히터: 판 위아래로 살짝 보임 */
        if (add.length) parts = parts.filter((q) => !/_pre_[LR]$/.test(q.name)).concat(add); }
      /* 형 12/12 '300B 가지관 모양 대신 이 관 모양(WE 300B) · 속 구조 다시 · 불빛은 아래 뭉치 말고 사진처럼': 아래 목이 좁고 배가 불렀다 위로 좁아져 곧은 윗목 + 둥근 머리, 검은 베이크라이트 밑동,
         속 = 나팔 스템 · 아래 운모 · 사각 판(앞뒤 두 장, 4줄×2칸 눌린 창 + 가운데 세로 골 + 옆 날개) · 판 속 M자 필라멘트 · 위 운모 · 받침 기둥 */
      { const P = (re) => parts.find((q) => re.test(q.name)), M = (re) => (P(re) || {}).mat, mv = (d, x, y, z) => { const o = new Float32Array(d); for (let i = 0; i < o.length; i += 6) { o[i] += x; o[i + 1] += y; o[i + 2] += z; } return o; };
        const bb = (q) => { const b = [9, -9, 9, -9, 9, -9]; for (let i = 0; i < q.data.length; i += 6) { b[0] = Math.min(b[0], q.data[i]); b[1] = Math.max(b[1], q.data[i]); b[2] = Math.min(b[2], q.data[i + 1]); b[3] = Math.max(b[3], q.data[i + 1]); b[4] = Math.min(b[4], q.data[i + 2]); b[5] = Math.max(b[5], q.data[i + 2]); } return b; };
        const mGlass = M(/^Glass_300B/), mBake = M(/^Base_300B/), mPlate = M(/^Plate_300B/), mMica = M(/^Mica_300B/), mFil = M(/^Filament_300B/) || M(/^Heater/), mNi = (parts.find((q) => /nickel/i.test(q.mat.name)) || {}).mat || mPlate, mBlk = (parts.find((q) => /black/i.test(q.mat.name)) || {}).mat || mBake, mGet = M(/^Getter_300B/);
        const cr = (pts, n = 6) => { const o = []; for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)]; for (let j = i ? 1 : 0; j <= n; j++) { const t = j / n, t2 = t * t, t3 = t2 * t; o.push([0, 1].map((k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3))); } } return o; };
        const add = []; for (const sd of ['L', 'R']) { const g = parts.find((q) => /^Glass_300B_/.test(q.name) && q.name.includes('_' + sd)), bs = parts.find((q) => /^Base_300B_/.test(q.name) && q.name.includes('_' + sd)); if (!g || !bs || !mGlass) continue;
          const G0 = bb(g), B0 = bb(bs), x = (G0[0] + G0[1]) / 2, y = (G0[2] + G0[3]) / 2, R = (G0[1] - G0[0]) / 2, k = R / 0.0306, zb = B0[4], bt = zb + 0.028 * k, zg = bt - 0.003 * k;   /* zb 밑동 바닥 · bt 밑동 윗면 · zg 유리 시작 */
          if (tube300) { seats.push({ x, y, k, zb }); for (const q of tube300) { if (/^Label/.test(q.name)) continue;   /* 글자는 아래 '관 글자'에서 인쇄로 */ const d = q.data, o = new Float32Array(d.length); for (let i = 0; i < d.length; i += 6) { o[i] = d[i] * k * SX + x; o[i + 1] = d[i + 1] * k * SX + y; o[i + 2] = d[i + 2] * k * SZ + zb; const a = d[i + 3] / SX, b = d[i + 4] / SX, c = d[i + 5] / SZ, l = Math.hypot(a, b, c) || 1; o[i + 3] = a / l; o[i + 4] = b / l; o[i + 5] = c / l; } if (/ fade$/.test(q.mat.name)) { const F = { n300: [[99, 99, 48.0, 63.6]], r34: [[85.4, 89.8, 999, 999]], k34: /^Coat/.test(q.name) ? [[23.0, 23.5, 66.0, 66.6]] : [[88.6, 95.5, 999, 999]], a23: [[99, 99, 54, 62]], l6: [[72.4, 77.5, 999, 999]], kt: [[82.8, 88.5, 999, 999]] }[kind][0]; const sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
              for (let i = 0; i < o.length; i += 6) { const z = d[i + 2] * 1000, an = Math.atan2(d[i + 1], d[i]), wv = /^Coat/.test(q.name) ? Math.sin(an * 2 + 0.7) * 0.1 : Math.sin(an + 0.9) * 1.6 + Math.sin(an * 3) * 0.5, a = Math.max(0.002, (F[0] === 99 ? 1 : sm(F[0] + wv, F[1] + wv, z)) * (1 - sm(F[2] + wv, F[3] + wv, z))); o[i + 3] *= a; o[i + 4] *= a; o[i + 5] *= a; } }   /* 은막·검은 막 가장자리가 부드럽게 사라짐 (사진처럼 높이가 살짝 비뚤): 법선 길이에 진하기를 담아 셰이더 28번이 씀 */
            let od = o; if (/^Glass_300B/.test(q.name)) { const n = o.length, zm = zb + 0.055 * k, keep = [];   /* 유리 두께의 안쪽 면은 뺌: 바깥 선·안쪽 선이 겹쳐 테두리가 두 줄로 보이던 것 (형 12/13) */
                for (let i = 0; i + 17 < n; i += 18) { let a = 0, b = 0; for (let j = i; j < i + 18; j += 6) { const px = o[j] - x, py = o[j + 1] - y, l = Math.hypot(px, py) || 1; a += (px * o[j + 3] + py * o[j + 4]) / l; b += o[j + 5] * (o[j + 2] > zm ? 1 : -1); } if (Math.abs(a) > 0.45 ? a > 0 : b > 0) for (let j = i; j < i + 18; j++) keep.push(o[j]); }
                if (keep.length) { q.one = keep.length / n; od = new Float32Array(keep); } }
            add.push({ name: q.name + '_' + sd, mat: /^Stem_300B/.test(q.name) ? { ...q.mat, name: 'Stem glass' } : q.mat, data: od }); } continue; }   /* Blender 관 (없으면 아래 코드 관) */
          const prof = cr([[0.0172, 0], [0.0182, 0.004], [0.0215, 0.011], [0.0262, 0.021], [0.0296, 0.033], [0.0306, 0.045], [0.0300, 0.055], [0.0278, 0.064], [0.0246, 0.072], [0.0228, 0.078], [0.0224, 0.086], [0.0221, 0.093], [0.0200, 0.0985], [0.0150, 0.1025], [0.0080, 0.1052], [0, 0.1062]].map(([r, z]) => [r * k, z * k]));   /* WE 300B 옆선 (사진 비율) */
          add.push({ name: 'Glass_300B_' + sd, mat: mGlass, data: mv(G.lathe([[0, 0], ...prof], 56), x, y, zg) });
          if (mBake) add.push({ name: 'Base_300B_' + sd, mat: mBake, data: mv(G.lathe([[0, 0], [0.0190 * k, 0], [0.0196 * k, 0.0015 * k], [0.0196 * k, 0.0262 * k], [0.0186 * k, 0.028 * k], [0.0172 * k, 0.028 * k]], 48), x, y, zb) });   /* 검은 밑동 */
          const st = cr([[0.0050, 0], [0.0052, 0.010], [0.0068, 0.020], [0.0110, 0.027], [0.0135, 0.030]].map(([r, z]) => [r * k, z * k]), 4);
          add.push({ name: 'Stem_300B_' + sd, mat: mGlass, data: mv(G.lathe([[0, 0], ...st, [0, 0.030 * k]], 40), x, y, bt) });   /* 나팔 스템 (유리) */
          const m0 = bt + 0.042 * k, p0 = bt + 0.046 * k, p1 = bt + 0.091 * k, m1 = bt + 0.094 * k, pw = 0.013 * k, pd = 0.0045 * k, th = 0.0006 * k;
          const plate = [G.box(x - pw, y - pd - th, p0, x + pw, y - pd, p1), G.box(x - pw, y + pd, p0, x + pw, y + pd + th, p1),   /* 앞뒤 판 */
            G.box(x - pw - 0.0026 * k, y - th / 2, p0, x - pw, y + th / 2, p1), G.box(x + pw, y - th / 2, p0, x + pw + 0.0026 * k, y + th / 2, p1),   /* 옆 날개 (접어 붙인 자리) */
            G.box(x - pw, y - pd, p0, x - pw + th, y + pd, p1), G.box(x + pw - th, y - pd, p0, x + pw, y + pd, p1)];
          for (const sy of [-1, 1]) { const f = y + sy * (pd + th); plate.push(G.box(x - 0.0016 * k, Math.min(f, f + sy * 0.0012 * k), p0, x + 0.0016 * k, Math.max(f, f + sy * 0.0012 * k), p1));   /* 가운데 세로 골 */
            for (let r = 0; r < 4; r++) for (const cx of [-1, 1]) { const zc = p0 + (p1 - p0) * (r + 0.5) / 4, hx = x + cx * 0.0074 * k, s2 = 0.0043 * k; plate.push(G.box(hx - s2, Math.min(f, f + sy * 0.0007 * k), zc - s2, hx + s2, Math.max(f, f + sy * 0.0007 * k), zc + s2)); } }   /* 눌린 창 4줄×2칸 */
          if (mPlate) add.push({ name: 'Plate_300B_' + sd, mat: mPlate, data: G.merge(...plate) });
          const holes = []; for (const sy of [-1, 1]) { const f = y + sy * (pd + th + 0.0008 * k); for (let r = 0; r < 4; r++) for (const cx of [-1, 1]) { const zc = p0 + (p1 - p0) * (r + 0.5) / 4, hx = x + cx * 0.0074 * k + cx * 0.0012 * k; holes.push(G.box(hx - 0.0007 * k, Math.min(f, f + sy * 0.0002 * k), zc - 0.0011 * k, hx + 0.0007 * k, Math.max(f, f + sy * 0.0002 * k), zc + 0.0011 * k)); } }
          if (mBlk) add.push({ name: 'PlateHole_300B_' + sd, mat: mBlk, data: G.merge(...holes) });   /* 창 속 작은 구멍 */
          if (mMica) add.push({ name: 'Mica_300B_' + sd, mat: mMica, data: G.merge(G.box(x - 0.0175 * k, y - 0.0085 * k, m0 - 0.0005 * k, x + 0.0175 * k, y + 0.0085 * k, m0 + 0.0005 * k), G.box(x - 0.0165 * k, y - 0.0080 * k, m1 - 0.0005 * k, x + 0.0165 * k, y + 0.0080 * k, m1 + 0.0005 * k)) });   /* 아래·위 운모 */
          const rods = []; for (const [dx, dy] of [[-0.0150, -0.0015], [-0.0150, 0.0015], [0.0150, -0.0015], [0.0150, 0.0015]]) rods.push(mv(G.cyl(0.00055 * k, 0.00055 * k, bt + 0.024 * k, m1 + 0.0035 * k, 8), x + dx * k, y + dy * k, 0));   /* 받침 기둥 */
          for (const dx of [-0.0085, -0.0030, 0.0030, 0.0085]) rods.push(mv(G.cyl(0.00042 * k, 0.00042 * k, bt + 0.026 * k, m0, 8), x + dx * k, y, 0));   /* 스템에서 올라가는 선 */
          add.push({ name: 'Support_300B_' + sd, mat: mNi, data: G.merge(...rods) });
          if (mGet) add.push({ name: 'Getter_300B_' + sd, mat: mGet, data: mv(G.cyl(0.0050 * k, 0.0050 * k, 0, 0.0016 * k, 20), x, y, m1 + 0.0040 * k) });   /* 위 게터 고리 */
          const fil = [], fx = [-0.0066, -0.0022, 0.0022, 0.0066]; for (const dx of fx) fil.push(mv(G.cyl(0.00045 * k, 0.00045 * k, p0 - 0.0010 * k, p1 + 0.0010 * k, 8), x + dx * k, y, 0));   /* M자 필라멘트: 세로 넷 */
          for (const [a0, a1, z] of [[fx[0], fx[1], p1 + 0.0010 * k], [fx[2], fx[3], p1 + 0.0010 * k], [fx[1], fx[2], p0 - 0.0010 * k]]) fil.push(mv(G.cylX(0.00045 * k, a0 * k, a1 * k, 8), x, y, z));
          if (mFil) add.push({ name: 'Filament_300B_' + sd, mat: mFil, data: G.merge(...fil) });
          add.push({ name: 'Spring_300B_' + sd, mat: mNi, data: G.merge(...[fx[0], fx[3]].map((dx) => mv(G.cyl(0.0003 * k, 0.0003 * k, p1 + 0.001 * k, m1, 6), x + dx * k, y, 0))) }); }   /* 필라멘트를 위 운모에 거는 용수철 */
        if (add.length) parts = parts.filter((q) => !/_300B_/.test(q.name)).concat(add); }   /* 흰 마개 단자 → 아래에서 +/- 스피커 단자로 새로 만듦 (형 12/12) */
            for (const p of parts) if (/^Screw/i.test(p.name)) p.mat = { name: 'Screw black', col: [0.014, 0.014, 0.015], metal: 0, rough: 0.5 };   /* 형 12/12 '나사 색깔 블랙으로, 너무 튄다' */
      const groups = new Map(); for (const p of parts) { const k = cat(p) + '|' + p.mat.name; if (!groups.has(k)) groups.set(k, { c: cat(p), mat: p.mat, list: [] }); groups.get(k).list.push(p); }
      const vb = [9, -9, 9, -9]; for (const p of parts) if (cat(p) === 'vol') for (let i = 0; i < p.data.length; i += 6) { vb[0] = Math.min(vb[0], p.data[i]); vb[1] = Math.max(vb[1], p.data[i]); vb[2] = Math.min(vb[2], p.data[i + 2]); vb[3] = Math.max(vb[3], p.data[i + 2]); }
      const ext = [9, -9, 9, -9]; for (const p of parts) if (/^(Chassis|TopPlate|FrontPanel|Transformer)/.test(p.name)) for (let i = 0; i < p.data.length; i += 6) { ext[0] = Math.min(ext[0], p.data[i]); ext[1] = Math.max(ext[1], p.data[i]); ext[2] = Math.min(ext[2], p.data[i + 1]); ext[3] = Math.max(ext[3], p.data[i + 1]); }   /* 앰프 몸통 폭·깊이 (무드 방 배치용) */
      this.ampG = { groups: [...groups.values()].map((g) => ({ c: g.c, mat: g.mat, mesh: G.mesh(gl, mergeData(g.list)) })), vc: [(vb[0] + vb[1]) / 2, (vb[2] + vb[3]) / 2], ext };
      /* 불빛 (형 12/12 사진: 관 속이 주황으로 꽉 차고 윗판에 번짐) — 관마다 아래 불덩이 · 속 기운 · 위 운모 빛 · 윗판 번짐 고리 */
      const tubes = parts.filter((p) => /^Glass_(300B|pre)/.test(p.name)).map((p) => { const b = [9, -9, 9, -9, 9, -9]; for (let i = 0; i < p.data.length; i += 6) { b[0] = Math.min(b[0], p.data[i]); b[1] = Math.max(b[1], p.data[i]); b[2] = Math.min(b[2], p.data[i + 1]); b[3] = Math.max(b[3], p.data[i + 1]); b[4] = Math.min(b[4], p.data[i + 2]); b[5] = Math.max(b[5], p.data[i + 2]); }
        return { x: (b[0] + b[1]) / 2, y: (b[2] + b[3]) / 2, r: (b[1] - b[0]) / 2, z0: b[4], z1: b[5], big: /300B/.test(p.name) }; });
      const top = Math.min(...parts.filter((p) => /^Base_/.test(p.name)).map((p) => { let z = 9; for (let i = 2; i < p.data.length; i += 6) z = Math.min(z, p.data[i]); return z; }).concat([9]));
      const mv = (d, x, y, z) => { const o = new Float32Array(d); for (let i = 0; i < o.length; i += 6) { o[i] += x; o[i + 1] += y; o[i + 2] += z; } return o; }, L = G.lathe;
      const coreP = [], upperP = [], core = [], haze = [], upper = [], rings = Array.from({ length: 20 }, () => []);
      /* 형 12/13 '이건 아니지, 무슨 www www야': 같은 네모 넷(LED 간판 같음) → 가는 필라멘트 선이 판에서 나와 운모 쪽에서 꺾이고(V 둘), 판 끝에서 빛이 은은히 새어 나옴. z0 판 끝, z1 꺾이는 곳 (관 치수 mm, 밑동 바닥에서) */
      const leak = [], wire = (a, b, rr) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, w = d.map((v) => v / l), u = [0, 1, 0], v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]], o = [], N = 8, P = (c, q) => { const n = [u[0] * Math.cos(q) + v[0] * Math.sin(q), u[1] * Math.cos(q) + v[1] * Math.sin(q), u[2] * Math.cos(q) + v[2] * Math.sin(q)]; return [c[0] + n[0] * rr, c[1] + n[1] * rr, c[2] + n[2] * rr, ...n]; };
        for (let i = 0; i < N; i++) { const q0 = i / N * Math.PI * 2, q1 = (i + 1) / N * Math.PI * 2; o.push(...P(a, q0), ...P(a, q1), ...P(b, q1), ...P(a, q0), ...P(b, q1), ...P(b, q0)); } return new Float32Array(o); };
      const fila = (t, q, z0, z1, ry, wx = 4.4) => { const k = q.k * 0.001, X = (m) => t.x + m * k * SX, Z = (m) => q.zb + m * k * SZ, zi = z0 + (z0 - z1) * 0.35; for (const sx of [-1, 1]) { const ax = sx * wx, top = [X(ax), t.y, Z(z1)]; for (const e of [-1, 1]) { const b = [X(ax + e * 2.5), t.y, Z(zi)], f = 0.62, m = [b[0] + (top[0] - b[0]) * f, t.y, b[2] + (top[2] - b[2]) * f]; core.push(wire(b, m, 0.20 * k)); upper.push(wire(m, top, 0.18 * k)); } }
        for (let i = 1; i <= 20; i++) { const f = i / 20, d = G.lathe(Array.from({ length: 9 }, (_, j) => { const a = -Math.PI / 2 + j / 8 * Math.PI; return [Math.max(0, Math.cos(a)), Math.sin(a)]; }), 24), o = new Float32Array(d); for (let n = 0; n < o.length; n += 6) { o[n] = X(o[n] * (3 + 9 * f)); o[n + 1] = t.y + o[n + 1] * ry * (0.35 + 0.65 * f) * k * SX; o[n + 2] = Z(z0 + o[n + 2] * (0.8 + 3.4 * f)); } leak.push(o); } };
      for (const t of tubes) { const h = t.z1 - t.z0, r = t.r;
        if (t.big && kind !== 'w300') { const q = seats.find((u) => Math.abs(u.x - t.x) < 0.02); if (!q) continue; const k = q.k * 0.001, at = (a, b, rr) => mv(G.cyl(rr * k * SX, rr * k * SX, a * k * SZ, b * k * SZ, 24), t.x, t.y, q.zb);   /* 밑동 바닥에서 잰 높이(mm), 반지름 */
          const SP = { n300: [], r34: [[22.6, 24.4, 0.9, 0], [73.5, 74.6, 1.5, 0], [21.8, 25.2, 1.9, 1], [73.2, 76.0, 2.6, 1]], k34: [[22.6, 23.8, 0.9, 0], [75.2, 76.2, 1.5, 0], [21.8, 24.6, 1.9, 1], [74.8, 77.4, 2.6, 1]], a23: [], l6: [[29.4, 31.0, 0.9, 0], [69.2, 70.4, 1.5, 0], [28.6, 31.6, 1.9, 1], [69.0, 71.6, 2.6, 1]], kt: [[31.4, 32.4, 0.9, 0], [70.2, 71.4, 1.5, 0], [30.8, 33.0, 1.9, 1], [70.0, 72.6, 2.8, 1]] }[kind];
          if (kind === 'a23') { fila(t, q, 71.6, 69.6, 6, 8); fila(t, q, 109.0, 113.4, 6, 8); }   /* 2A3: 둥근 통 둘 속의 필라멘트 */
          if (kind === 'n300') { fila(t, q, 71.9, 69.9, 8); fila(t, q, 118.9, 123.6, 8); }
          for (const [a, b, rr, soft] of SP) (soft ? upper : core).push(at(a, b, rr)); t.spots = { n300: [[0.42, 0.14], [0.86, 0.13]], r34: [[0.10, 0.12], [0.68, 0.10]], k34: [[0.07, 0.07], [0.70, 0.11]], a23: [[0.46, 0.12], [0.89, 0.11]], l6: [[0.15, 0.08], [0.69, 0.10]], kt: [[0.14, 0.08], [0.63, 0.10]] }[kind]; continue; }   /* EL34: 빛은 캐소드 통 위아래 끝으로만 새어 나옴 · 가지관: 그물판 위아래 */
        if (t.big) { const k = r / 0.0295, bt = t.z0 + 0.003 * k, m0 = bt + 0.0345 * k, m1 = bt + 0.094 * k, p0 = bt + 0.039 * k, p1 = bt + 0.093 * k;   /* 형 12/12 항아리관 실측 */   /* Blender 관 치수 · 형 12/12 사진: 빛은 아래 뭉치가 아니라 위·아래 운모 띠가 환하고, 판 사이로 필라멘트 빛 */
          { const q = seats.find((u) => Math.abs(u.x - t.x) < 0.02); if (q) { fila(t, q, 66.0, 62.6, 6); fila(t, q, 122.0, 126.6, 6); } }   /* 형 12/13 '특정 부분 빛인데 우린 전체를 꽉 채우다 보니': 원판 대신 필라멘트 끝 점만 */   /* 형 12/12: 운모판이 둥근 투명판이라 빛도 둥글게, 가운데만 은은히 */   /* 운모 크기 그대로의 빛 띠 (넓은 원판 X) */
          continue; }   /* 판 속 필라멘트 빛 기둥은 뺌 — Blender 판 창이 직접 빛남 */
        if (!t.big && pre) { const b0 = Math.min(...parts.filter((p) => /^Base_pre/.test(p.name)).map((p) => { let z = 9; for (let i = 2; i < p.data.length; i += 6) z = Math.min(z, p.data[i]); return z; })), a0 = b0 + PQ[0] * 0.001, a1 = b0 + PQ[1] * 0.001; for (const sx of [-1, 1]) for (const zc of [a0 - 0.0010, a1 + 0.0010]) { const X = t.x + sx * PQ[2] * 0.001; coreP.push(mv(G.cyl(0.0007, 0.0007, zc - 0.0009, zc + 0.0009, 12), X, t.y, 0)); upperP.push(mv(G.cyl(0.0016, 0.0016, zc - 0.0014, zc + 0.0014, 16), X, t.y, 0)); } continue; }   /* 히터 끝은 그 관의 판 위아래에서만 */
        if (!t.big) { const H = r * 4.4, q0 = t.z0 + H * 0.30, q1 = t.z0 + H * 0.66;   /* 형 12/12 사진: 초단관은 판 위·아래로 삐져나온 히터 끝만 작은 주황 점 넷 (관 속 전체 X) */
          for (const dx of [-0.38, 0.38]) for (const zc of [q0 - 0.0018, q1 + 0.0018]) { coreP.push(mv(G.cyl(r * 0.075, r * 0.075, zc - r * 0.09, zc + r * 0.09, 12), t.x + r * dx, t.y, 0)); upperP.push(mv(G.cyl(r * 0.16, r * 0.16, zc - r * 0.16, zc + r * 0.16, 16), t.x + r * dx, t.y, 0)); }
          continue; }   /* 형 12/12 초단관: 속은 히터 둘레만 은은하게 (관 전체 주황 X) */
        core.push(mv(L([[0, 0], [r * 0.62, 0], [r * 0.70, h * 0.10], [r * 0.55, h * 0.22], [0, h * 0.26]], 32), t.x, t.y, t.z0 + h * 0.02));   /* 아래 불덩이 */
        haze.push(mv(L([[0, 0], [r * 0.86, 0], [r * 0.90, h * 0.45], [r * 0.80, h * 0.80], [0, h * 0.86]], 32), t.x, t.y, t.z0 + h * 0.03));   /* 속 기운 */
        upper.push(mv(L([[0, 0], [r * (t.big ? 0.60 : 0.5), 0], [0, 0.0012]], 32), t.x, t.y, t.z0 + h * (t.big ? 0.74 : 0.80)));   /* 위 운모 빛 */
        for (let k = 0; k < 20; k++) { const a = r * (0.92 + k * 0.09), b = r * (0.92 + (k + 1) * 0.09); rings[k].push(mv(L([[a, 0], [b, 0]], 40), t.x, t.y, (top < 9 ? top : t.z0) + 0.0006)); } }   /* 윗판 번짐: 안에서 밖으로 흐려지는 고리 */
      const mk = (l) => G.mesh(gl, mergeData(l.map((d) => ({ data: d }))));
      this.ampG.glow = { core: mk(core), haze: mk(haze), upper: mk(upper), leak: leak.length ? mk(leak) : null, coreP: coreP.length ? mk(coreP) : null, upperP: upperP.length ? mk(upperP) : null, rings: rings.map(mk) }; this.ampG.tubes = tubes;
      /* 관 글자 (형 12/12 '원에 안 맞게 그냥 기울인 느낌', 'EL34 너무 튄다'): 밑동 곡면을 그대로 따라가는 얇은 인쇄. 밑동과 같은 빛·그늘을 받음(스스로 빛나지 않음), 글씨는 똑바로 */
      { const LS = { w300: { R: 17.3, z: 14.5, cap: 4.4, f: '700 % Arial, Helvetica, sans-serif', sp: 0.04, c: [0.62, 0.45, 0.08], a: 0.85, m: 0.5, e: 0.05 }, n300: { R: 16.06, z: 13.2, cap: 4.0, f: '700 % "Times New Roman", Times, serif', sp: 0, c: [0.40, 0.006, 0.012], a: 0.92, m: 0.4, e: 0.06 },
          r34: { R: 16.5, z: 43.5, cap: 3.0, f: '400 % "Helvetica Neue", Helvetica, Arial, sans-serif', sp: 0.06, c: [0.62, 0.62, 0.60], a: 0.65, m: 0.6, e: 0.16 }, k34: { R: 16.5, z: 7.6, cap: 4.8, f: '700 % "DIN Condensed", "Bahnschrift Condensed", "Arial Narrow", "Roboto Condensed", sans-serif', sp: 0.03, c: [0.40, 0.40, 0.41], a: 0.65, m: 0.6, e: 0.14 },
          a23: { R: 17.4, z: 14.0, cap: 4.4, f: '700 % "Helvetica Neue", Helvetica, Arial, sans-serif', sp: 0.06, c: [0.62, 0.62, 0.60], a: 0.75, m: 0.6, e: 0.12 }, l6: { R: 17.0, z: 9.4, cap: 4.0, f: '500 % "Helvetica Neue", Helvetica, Arial, sans-serif', sp: 0.08, c: [0.62, 0.62, 0.60], a: 0.75, m: 0.6, e: 0.12 }, kt: { R: 26.0, z: 40.0, cap: 4.4, f: '700 % "Helvetica Neue", Helvetica, Arial, sans-serif', sp: 0.05, c: [0.55, 0.42, 0.13], a: 0.80, m: 0.4, e: 0.16 } }[kind];
        const PX = 64, HM = LS.cap * 1.8, c = document.createElement('canvas'), x = c.getContext('2d'), tx = NM, set = () => { x.font = LS.f.replace('%', '400px'); const m = x.measureText('E'), fs = 400 * LS.cap * PX / (m.actualBoundingBoxAscent || 286); x.font = LS.f.replace('%', fs.toFixed(1) + 'px'); try { x.letterSpacing = (LS.sp * fs).toFixed(1) + 'px'; } catch (e) {} };   /* 대문자 높이를 mm로 맞춤 */
        set(); const WM = x.measureText(tx).width / PX + 1.5; c.width = Math.round(WM * PX); c.height = Math.round(HM * PX); set(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText(tx, c.width / 2, c.height / 2 + LS.cap * PX / 2);
        const tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
        const v = [], N = 40, A0 = -0.18;   /* 기본 화면에서 보는 방향이 기기마다 0 ~ -0.37이라 그 가운데 */ for (const t of seats) { const k = t.k * 0.001, Rm = LS.R * SX, rr = (Rm + 0.05) * k, z0 = t.zb + (LS.z * SZ - HM / 2) * k, z1 = t.zb + (LS.z * SZ + HM / 2) * k, P = (i, z, w) => { const a = A0 + (i / N - 0.5) * WM / Rm, sn = Math.sin(a), cs = Math.cos(a); return [t.x + rr * sn, t.y - rr * cs, z, sn, -cs, 0, i / N, w]; };
          for (let i = 0; i < N; i++) v.push(...P(i, z0, 0), ...P(i + 1, z0, 0), ...P(i + 1, z1, 1), ...P(i, z0, 0), ...P(i + 1, z1, 1), ...P(i, z1, 1)); }
        const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, o); }); gl.bindVertexArray(null);
        this.ampG.print = { tex, vao, n: v.length / 8, c: LS.c, a: LS.a, m: LS.m, e: LS.e }; }
      /* 윗판 인쇄 (형 12/12 '관 앞 바닥면에 초단관은 12AT7, 출력관 앞에는 300B 흰 글씨') — 관마다 바로 앞 */
      { const TP = parts.filter((p) => /^TopPlate/.test(p.name)); let tz = -9; for (const p of TP) for (let i = 2; i < p.data.length; i += 6) tz = Math.max(tz, p.data[i]);
        if (tz > -9) { const R = [-0.080, -0.160, 0.080, -0.040], PPM = 16000, c = document.createElement('canvas'); c.width = Math.round((R[2] - R[0]) * PPM); c.height = Math.round((R[3] - R[1]) * PPM); const x = c.getContext('2d'), cap = 0.0024;   /* 형 12/12 'LP 글자(PLAY·VOLUME)랑 색·크기 맞춰': 높이 2.4mm · 굵기 300 · 자간 0.32 · 잉크 0.85/0.7 — LP 1 상판 인쇄와 같은 값 */
          x.fillStyle = '#fff'; x.font = '300 ' + Math.round(cap * PPM * 1.38) + 'px "Helvetica Neue", "Avenir Next", Helvetica, Pretendard, sans-serif'; try { x.letterSpacing = Math.round(cap * PPM * 0.32) + 'px'; } catch (e) {} x.textAlign = 'center'; x.textBaseline = 'middle';
          for (const t of tubes) x.fillText(t.big ? NM : PN, (t.x - R[0]) * PPM, (R[3] - (t.y - (t.big ? 0.0290 : 0.0255))) * PPM);   /* 모두 관 정면 */
          const tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
          { const PR = [-0.1265, -0.1675, 0.1265, 0.0187], hz = tz + 0.0032, holes = parts.filter((p) => /^Base_(300B|pre)/.test(p.name)).map((p) => { const b = [9, -9, 9, -9]; for (let i = 0; i < p.data.length; i += 6) { b[0] = Math.min(b[0], p.data[i]); b[1] = Math.max(b[1], p.data[i]); b[2] = Math.min(b[2], p.data[i + 1]); b[3] = Math.max(b[3], p.data[i + 1]); } return [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2, (b[1] - b[0]) / 2 + 0.0008]; });
            while (holes.length < 4) holes.push([9, 9, 0]); this.ampG.pane = { R: PR, h: hz, holes: new Float32Array(holes.slice(0, 4).flat()), mesh: G.mesh(gl, G.box(PR[0], PR[1], tz + 0.0004, PR[2], PR[3], hz)) }; }   /* 3mm 유리: 앞판 턱과 트랜스 덮개 사이에 딱 맞게, 관 자리는 구멍 */
          this.ampG.lbl = { R, tex, mesh: G.mesh(gl, G.box(R[0], R[1], tz, R[2], R[3], tz + 0.0034)) }; } }
      /* 뒤판 (형 12/12 '흰 마개 말고 +- 스피커 단자, 전원 코드도'): 단자 = 빨강(+)/검정(-) 절연 고리 + 금도금 나사 기둥·손잡이, 가운데 전원 소켓 + 플러그 + 바닥으로 늘어진 코드 */
      const toY = (d, x, y0, z) => { const o = new Float32Array(d.length); for (let i = 0; i < d.length; i += 6) { o[i] = d[i] + x; o[i + 1] = d[i + 2] + y0; o[i + 2] = -d[i + 1] + z; o[i + 3] = d[i + 3]; o[i + 4] = d[i + 5]; o[i + 5] = -d[i + 4]; } return o; };   /* z축 원통을 뒤(+y)로 눕힘 */
      const RY = 0.180, TZ = 0.040, red = [], blk = [], gold = [], hole = [];
      for (const [x, plus] of [[-0.090, 0], [-0.065, 1], [0.065, 0], [0.090, 1]] /* 형 12/12: 뒤에서 볼 때 짝마다 왼쪽(+x)이 빨강 */) {
        const B = bindPost(); for (const d of B.ins) (plus ? red : blk).push(toY(d, x, RY, TZ)); for (const d of B.gold) gold.push(toY(d, x, RY, TZ)); for (const d of B.hole) hole.push(toY(d, x, RY, TZ)); }   /* 스피커와 같은 단자 */
      const inlet = G.box(-0.014, RY, 0.024, 0.014, RY + 0.004, 0.046), plug = G.rbox(-0.0115, RY + 0.004, 0.0115, RY + 0.022, 0.0265, 0.0435, 0.003, 0.001, 4);
      const cz = 0.0036, cp = loose(hang(awayCurve([0, RY + 0.022], 1, 0.33), cz, 0.035 - cz, 0, 0.050), 3.3, 0.006);   /* 굵은 전원선: 뒤로 나와 크게 휘며 오른쪽 화면 밖으로 */
      const cord = G.merge(G.tube(cp, 0.0034, 14), toY(G.cyl(0.0052, 0.0040, 0, 0.012, 16), 0, RY + 0.022, 0.035));   /* 코드 + 플러그 꼬리 */
      const IX = [-0.046, -0.028], IZ = [0.050, 0.029], jk = [], jw = [], jr = [], jh = [];   /* RCA 입력 2조 (형 12/12): INPUT 1 · INPUT 2 나란히, 위 R(빨강) · 아래 L(흰) (형 12/12) */
      for (const x of IX) IZ.forEach((z, j) => { const k = 1 - j; jk.push(toY(G.lathe([[0.0036, 0.0060], [0.0036, 0.009], [0.0044, 0.009], [0.0046, 0.0085], [0.0046, 0.0015], [0.0058, 0.0015], [0.0058, 0], [0.0036, 0]], 32), x, RY, z)); (k ? jr : jw).push(toY(G.lathe([[0.0018, 0.00895], [0.0042, 0.00895], [0.0042, 0], [0.0018, 0]], 32), x, RY, z)); jh.push(toY(G.lathe([[0, 0.0091], [0.0016, 0.0091], [0.0016, 0], [0, 0]], 16), x, RY, z)); });
      this.ampG.rca = { in1: [[IX[0], IZ[1]], [IX[0], IZ[0]]] /* L, R */ };
      this.ampG.rear = { jack: mk(jk), jw: mk(jw), jr: mk(jr), jh: mk(jh), red: mk(red), blk: mk(blk), gold: mk(gold), hole: mk(hole), inlet: G.mesh(gl, inlet), plug: G.mesh(gl, plug), cord: G.mesh(gl, cord), cordPath: cp, cordZ: cz - 0.0034 };   /* 형 12/12 '앰프 전원선도 그림자' */
    }; return pick(this._ampWant).then(() => { if (!this.ampG && this._ampWant !== 'w300+at') return pick('w300+at'); }); }).catch((e) => { console.warn('amp glb', e); });
    this.cant = m(G.merge(G.tube([[-0.0045, 0, -0.0270], [0, 0, -0.0297]], 0.00035, 8), G.cyl(0.00004, 0.0004, -0.0300, -0.0296, 8)));   /* 빈티지에 카트리지를 끼울 때 바늘대 */
    this.vPlate = m(G.rbox(-0.041, -0.0115, 0.010, 0.0115, -0.0142, -0.0105, 0.0055, 0.0018));   /* 빈티지: 카트리지를 끼우면 한 덩어리 셸 대신 얇은 헤드셸 판 */
    this.wood = {}; /* 나무 사진 텍스처: 고를 때 처음 한 번 불러옴 */
    const WAVG = { black: [20, 20, 20], 'bubinga-plain': [127, 41, 24], 'bubinga-tiger': [142, 39, 22], bubinga: [128, 26, 8], cherry: [141, 40, 9], honey: [223, 138, 49], walnut: [68, 38, 23] };   /* 형 12/14 '나무 질감이 이전 나무 같은 게 보이고 덧씌워짐': 사진을 읽는 동안 임시 결(다른 나무처럼 보임) 대신 그 나무의 평균 색 한 점 → 사진이 오면 결만 더해짐 */
    this.woodTex = (name) => { if (this.wood[name] !== undefined) return this.wood[name]; const c = WAVG[name] || [90, 55, 30], t0 = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array(c)); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); this.wood[name] = t0; const img = new Image(), ld = (v) => { window.__apLd = (window.__apLd || 0) + v; }; ld(1); img.onerror = () => ld(-1); img.onload = () => { ld(-1); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT); this.wood[name] = t; gl.deleteTexture(t0); }; img.src = new URL('./wood/' + name + '.jpg?v=2', import.meta.url).href; return null; };
    if (!PHONE_Q) setTimeout(() => { for (const w of ['walnut', 'bubinga', 'bubinga-tiger', 'bubinga-plain', 'cherry', 'black', 'honey']) this.woodTex(w); }, 15000);   /* 형 12/22 윈도우 첫 로딩: 나무 사진 7장은 15초 뒤 (쓰는 나무는 그릴 때 바로 읽음) */   /* 아이폰(형 12/16 메모리): 미리 다 읽지 않고 쓰는 나무만 그때 읽음 */   /* 나무 사진은 처음에 다 읽어 둠 → 바꿀 때 바로 */
    this.shadowSize = SHADOW; /* CD·카세트도 같은 크기로 그림자 그림 (아이폰은 1024) */
    this.tex = { pd: gl.createTexture(), jk: gl.createTexture(), lut: gl.createTexture(), vis: gl.createTexture(), label: gl.createTexture(), shadow: gl.createTexture(), vlbl: gl.createTexture(), mlbl: gl.createTexture(), mlbl2: gl.createTexture() };
    { // 빈티지 상판 글자: 버튼 아래 PLAY·PAUSE·STOP, 버튼 오른쪽 33⅓ RPM, 앞 오른쪽 TRANSCRIPTION TURNTABLE — 굵은 대문자, 높이 약 3mm
      const PPM = 12000, W = Math.round((VLBL[2] - VLBL[0]) * PPM), H = Math.round((VLBL[3] - VLBL[1]) * PPM), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
      const X = (v) => (v - VLBL[0]) * PPM, Y = (v) => H - (v - VLBL[1]) * PPM, cap = 0.003;
      x.fillStyle = '#fff'; x.font = '600 ' + Math.round(cap * PPM * 1.38) + 'px "Gill Sans", "Gill Sans MT", Pretendard, sans-serif'; /* 가라드(영국) 시대 글꼴 (형 2026-11-29: 너무 현대적) */ try { x.letterSpacing = Math.round(cap * PPM * 0.2) + 'px'; } catch (e) {} x.textBaseline = 'middle'; x.textAlign = 'center';
      [['PREV', -0.159], ['PLAY', -0.131], ['STOP', -0.103], ['NEXT', -0.075]] /* 형 12/20 '버튼이 판에 너무 붙어있는데 왼쪽으로': 간격 그대로 9mm */.forEach(([t, cx]) => x.fillText(t, X(cx), Y(-0.176)));
      x.textAlign = 'center'; x.fillText('33\u2153 RPM', X(0.002), Y(-0.176));   /* 형 12/19 단추 넷: 옆자리는 판에 가려서 아래 글자 줄로 */
      x.fillText('VOLUME', X(0.0985), Y(-0.176));   /* 형 12/20: 볼륨이 흰 판 안으로 */
      gl.bindTexture(gl.TEXTURE_2D, this.tex.vlbl); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    // 뒷면 (형 2026-12-01: LP도 뒷면 꾸밈) — 금도금 RCA L·R · 접지 단자 · 전원 잭 · 전원 스위치 · 나사 · 인쇄. 뒤에서 볼 때 왼쪽 = +x
    { const toBack = (d, x, y, z) => { const o = new Float32Array(d.length); for (let i = 0; i < d.length; i += 6) { o[i] = d[i] + x; o[i + 1] = d[i + 2] + y; o[i + 2] = -d[i + 1] + z; o[i + 3] = d[i + 3]; o[i + 4] = d[i + 5]; o[i + 5] = -d[i + 4]; } return o; };
      const set = (BY, ZC, k, o = {}) => { const ring = (r0, r1, h) => L([[r0, h], [r1, h], [r1, 0], [r0, 0]], 40), disc = (r, h) => L([[0, h], [r, h], [r, 0], [0, 0]], 32), B = (d, x, z = ZC) => toBack(d, x, BY, z);
        const GAP = o.GAP || (k > 1 ? 0.0110 : 0.0072), RX = o.RX || 0.2025, RZ = [ZC - GAP, ZC + GAP], JK = o.jk || RZ.map((z) => [RX, z]) /* 0 = L 흰색, 1 = R 빨강 */, rca = ([X0, z]) => B(L([[0.0036, 0.0060], [0.0036, 0.009], [0.0044, 0.009], [0.0046, 0.0085], [0.0046, 0.0015], [0.0058, 0.0015], [0.0058, 0], [0.0036, 0]], 40) /* 쇠 통은 테두리만 — 안쪽 색 절연체가 보이게 */, X0, z);   /* 형 12/12 '위가 빨강 아래가 흰색이 오디오계 룰, 좌우는 없어' */
        const GN = o.GN || 0.160, DC = o.DC || -0.090, SW = o.SW || -0.125, scr = (x, z) => B(L([[0, 0.0010], [0.0020, 0.0009], [0.0028, 0.0004], [0.0030, 0], [0, 0]], 24), x, z);
        return { rca: G.merge(...JK.map(rca)), rcaHole: G.merge(...JK.map(([X0, z]) => B(disc(0.0016, 0.0091), X0, z))), ringW: B(ring(0.0018, 0.0042, 0.00895), ...JK[0]), ringR: B(ring(0.0018, 0.0042, 0.00895), ...JK[1]), /* RCA 안쪽 절연체 = 흰색·빨강 (형 2026-12-01) */
          gnd: G.merge(B(L([[0, 0.009], [0.0030, 0.009], [0.0030, 0.0075], [0.0022, 0.0075], [0.0022, 0.003], [0.0045, 0.003], [0.0045, 0], [0, 0]], 32), GN)),                       // 접지 나사 단자 (은색)
          ...(k > 1 ? { dc: B(L([[0.0030, 0.0045], [0.0052, 0.0045], [0.0068, 0.0015], [0.0068, 0], [0.0030, 0]], 32), DC), /* 빈티지: 전원선이 바로 나오는 고무 부싱 (형 2026-12-01: 빈티지는 DC 안 씀) */
            dcHole: G.tube((() => { const F = -0.1125 + 0.0026, P0 = [DC, BY + 0.002, ZC], C1 = [DC, BY + 0.030, ZC + 0.002], C2 = [DC + 0.004, BY + 0.040, F], P1 = [DC + 0.012, BY + 0.085, F], p = [];
              for (let i = 0; i <= 24; i++) { const t = i / 24, u = 1 - t; p.push([0, 1, 2].map((k) => u * u * u * P0[k] + 3 * u * u * t * C1[k] + 3 * u * t * t * C2[k] + t * t * t * P1[k])); }   // 뒤로 나와 무게로 처지며 바닥에 부드럽게 눕는 곡선
              for (let i = 1; i <= 30; i++) { const y = BY + 0.085 + i * 0.03; p.push([DC + 0.012 + 0.018 * Math.sin(i * 0.35) * Math.min(1, i / 6), y, F]); } return p; })(), 0.0026, 14) } /* 전선: 자연스럽게 처져 바닥을 따라 살짝 구불구불 뒤로 (형 2026-12-01) */
          : { dc: G.merge(B(ring(0.0040, 0.0058, 0.0025), DC)), dcHole: G.merge(B(disc(0.0040, 0.0002), DC), B(disc(0.0010, 0.0035), DC)) }),                                         // 전원 잭 + 가운데 핀
          sw: G.rbox(SW - 0.0055, BY - 0.0001, SW + 0.0055, BY + 0.0035, ZC - 0.0080 * k, ZC + 0.0080 * k, 0.0010, 0.0004),                                                // 전원 스위치
          screws: G.merge(...(o.scr ? o.scr.map(([x, z]) => B(L([[0, 0.0007], [0.0011, 0.0006], [0.0016, 0.0003], [0.0017, 0], [0, 0]], 20), x, z)) : [[0.245, 1], [-0.160, 1], [0.040, 1]].map(([x]) => scr(x, ZC)))) }; };
      const a = set(0.190, -0.0555, 0.85), /* 형 2026-12-01: 윗판 마감선에서 떨어지게 4mm 내림 */ b = set(0.200, -0.074, 1.2);
      const sl = set(SLR.BY, SLR.ZC, 0.85, { jk: [[SLR.LX, SLR.ZC], [SLR.RX, SLR.ZC]], GN: SLR.GN, DC: SLR.DC, SW: SLR.SW, scr: [] });
      for (const [p, s2] of [['lr', a], ['vr', b], ['sl', sl]]) for (const k in s2) this.m[p + k] = m(s2[k]);
      const mk = (BY, z0, z1, x0, x1) => { const n = [0, 1, 0], y = BY + 0.0004, A = [x0, y, z0], Bq = [x1, y, z0], C = [x1, y, z1], D = [x0, y, z1]; return m(new Float32Array([...A, ...n, ...Bq, ...n, ...C, ...n, ...A, ...n, ...C, ...n, ...D, ...n])); };
      this.m.lrPrint = mk(0.190, -0.066, -0.032, -0.175, 0.262); this.m.vrPrint = mk(0.200, -0.105, -0.034, -0.205, 0.285);
      this.SLRR = [-0.186, -0.0652, 0.200, -0.0440]; this.m.slPrint = mk(SLR.BY, -0.0652, -0.0440, -0.186, 0.200); this.LRR = [-0.175, -0.066, 0.262, -0.032]; this.VRR = [-0.205, -0.105, 0.285, -0.034];
      const paint = (R, ZC, sl) => { const PPM = 9000, c = document.createElement('canvas'); c.width = Math.round((R[2] - R[0]) * PPM); c.height = Math.round((R[3] - R[1]) * PPM); const x = c.getContext('2d');
        const P = (wx, wz) => [(R[2] - wx) * PPM, (R[3] - wz) * PPM], t = (s2, wx, wz, mm = 2.0, w = 600) => { x.font = w + ' ' + Math.round(mm * 0.001 * PPM) + 'px "Helvetica Neue", Helvetica, Pretendard, sans-serif'; const [px, py] = P(wx, wz); x.fillText(s2, px, py); };
        x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; try { x.letterSpacing = '5px'; } catch (e) {}
        if (sl) [['PHONO L', SLR.LX], ['PHONO R', SLR.RX], ['GND', SLR.GN], ['DC IN', SLR.DC], ['POWER', SLR.SW]].forEach(([q, X0]) => t(q, X0, SLR.TZ, 1.9)); else {
        const g = ZC > -0.06 ? 0.0078 : 0.0105; /* LP 1은 몸체 면이 얇아 글자를 단자에 바짝 (형 2026-12-01: 윗 글자가 면 안에) */ { const q = ZC > -0.06 ? 0.0072 : 0.0110, dx = 0; t('R', 0.2130 - dx, ZC + q); t('L', 0.2130 - dx, ZC - q); t('PHONO', 0.1870 - dx, ZC + 0.0016, 1.9); t('OUT', 0.1870 - dx, ZC - 0.0016, 1.9); } t('GND', 0.160, ZC - g); if (ZC > -0.06) { t('DC IN', -0.090, ZC - g); t('12V ⎓ 1A', -0.090, ZC + g, 1.5, 500); } else { t('AC 220V ~ 60Hz', -0.090, ZC + g + 0.002, 1.6, 600); t('20W', -0.090, ZC - g - 0.002, 1.5, 500); } t('POWER', -0.125, ZC + g + 0.0008, 1.7); t('DESIGNED IN SEOUL', 0.040, ZC - g, 1.5, 500); }
        const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return tex; };
      this.tex.lrear = paint(this.LRR, -0.0555); this.tex.vrear = paint(this.VRR, -0.074); this.tex.slrear = paint(this.SLRR, SLR.ZC, true); }
    }
    { // 스타일 1 글자 (형 2026-11-29: 현대적인 가는 서체) — 버튼 앞 PLAY·PAUSE·STOP, 버튼 오른쪽 33⅓ RPM
      const PPM = 12000, W = Math.round((MLBL[2] - MLBL[0]) * PPM), H = Math.round((MLBL[3] - MLBL[1]) * PPM), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
      const X = (v) => (v - MLBL[0]) * PPM, Y = (v) => H - (v - MLBL[1]) * PPM, cap = 0.0024;
      x.fillStyle = '#fff'; x.font = '300 ' + Math.round(cap * PPM * 1.38) + 'px "Helvetica Neue", "Avenir Next", Helvetica, Pretendard, sans-serif'; try { x.letterSpacing = Math.round(cap * PPM * 0.32) + 'px'; } catch (e) {} x.textBaseline = 'middle'; x.textAlign = 'center';
      [['PREV', -0.115], ['PLAY', -0.083], ['STOP', -0.051], ['NEXT', -0.019]].forEach(([t, cx]) => x.fillText(t, X(cx), Y(-0.1805)));
      { /* LP 3 DJ: 33⅓ RPM 글자 없이 (형 2026-12-07 '요 글자는 빼') */ const cd = document.createElement('canvas'); cd.width = W; cd.height = H; cd.getContext('2d').drawImage(c, 0, 0); this.tex.mlblDj = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tex.mlblDj); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cd); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
      /* 형 12/17 '33회전 레터링 삭제' (LP 1): 그 자리에 버튼이 커짐 */
      { const W2 = Math.round((MLBL2[2] - MLBL2[0]) * PPM), H2 = Math.round((MLBL2[3] - MLBL2[1]) * PPM), c2 = document.createElement('canvas'); c2.width = W2; c2.height = H2; const x2 = c2.getContext('2d');
        x2.fillStyle = '#fff'; x2.font = x.font; try { x2.letterSpacing = x.letterSpacing; } catch (e) {} x2.textBaseline = 'middle'; x2.textAlign = 'center'; x2.fillText('VOLUME', (0.1345 - MLBL2[0]) * PPM, H2 / 2); /* 볼륨 홈 앞 끝 아래 (형 2026-11-29) */
        gl.bindTexture(gl.TEXTURE_2D, this.tex.mlbl2); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c2); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
      gl.bindTexture(gl.TEXTURE_2D, this.tex.mlbl); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    { /* DJ 상판 글자: 세로 볼륨 옆 눈금·+/−, 아래 VOLUME (색은 상판 밝기 따라 검정/흰색) */
      const PPM = 12000, W = Math.round((DJLBL[2] - DJLBL[0]) * PPM), H = Math.round((DJLBL[3] - DJLBL[1]) * PPM), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
      const X = (v) => (v - DJLBL[0]) * PPM, Y = (v) => H - (v - DJLBL[1]) * PPM, cap = 0.0024;
      x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.font = '300 ' + Math.round(cap * PPM * 1.38) + 'px "Helvetica Neue", "Avenir Next", Helvetica, Pretendard, sans-serif'; try { x.letterSpacing = Math.round(cap * PPM * 0.32) + 'px'; } catch (e) {} x.textBaseline = 'middle'; x.textAlign = 'center';
      for (let i = 0; i <= 10; i++) { const t = 0.75 * Math.PI + Math.PI / 2 - i / 10 * 1.5 * Math.PI, big = i === 0 || i === 10 || i === 5, r0 = DJF.r + 0.0022, r1 = r0 + (big ? 0.0042 : 0.0026); x.lineWidth = (big ? 0.0006 : 0.0004) * PPM; x.beginPath(); x.moveTo(X(DJF.x + r0 * Math.cos(t)), Y(DJF.y0 + r0 * Math.sin(t))); x.lineTo(X(DJF.x + r1 * Math.cos(t)), Y(DJF.y0 + r1 * Math.sin(t))); x.stroke(); }   /* 다이얼 둘레 눈금 11개 (형 2026-12-08) */
      this.tex.djlbl = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tex.djlbl); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    gl.bindTexture(gl.TEXTURE_2D, this.tex.shadow);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SHADOW, SHADOW, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, p, v);
    this.fbo = gl.createFramebuffer();
    if (PHONE_Q || LITE) gl.__shF = this.fbo;   /* 아이폰: 그림자 지도 덜 그리기 (위 12/16) */
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.tex.shadow, 0);
    gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const c = [0.04, 0, -0.02], eye = c.map((v, i) => v + KEY[i]);
    const OR = PHONE_Q ? 0.31 : 0.46; this.lvp = G.mul(G.ortho(-OR, OR, -OR, OR, 0.3, 1.7), G.lookAt(eye, c).m);   /* 형 12/16 '아이폰 그림자 해상도 높여줘, 많이 깨짐': 아이폰은 방 없이 기기 하나라 그림자 지도 범위를 기기 둘레로 좁힘(92cm → 62cm) — 같은 2048(메모리 그대로)인데 1.5배 촘촘 */
    this.info = null; this.cam = null;
    this.setLabel(['']);
    gl.enable(gl.DEPTH_TEST);
  }

  /* LP 4 윗판에 뜨는 것: 터치 단추 넷(왼쪽 앞) · 트랙과 시간(오른쪽 앞). 밝기는 CD 4와 같게 */
  _slimUi(st, vp) { const WH = st.slimFin === 'white', C = WH ? [0.36, 0.64, 1.0] : [1, 1, 1]; /* 흰 몸체: 연한 파란 LED (형 12/20) */ const gl = this.gl, m = this.m, tu = this.txt.u, Q = SLIM, up = (t, cv) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); };
    gl.activeTexture(gl.TEXTURE0); if (!this._slT) { this._slT = { ico: touchIcons().map((p) => p.map((cv) => { const t = gl.createTexture(); up(t, cv); return t; })), led: gl.createTexture(), c: Object.assign(document.createElement('canvas'), { width: 1400, height: 320 }), k: null }; }
    const T = this._slT, d = st.disp || ['', '']; if (T.k !== d.join('|')) { T.k = d.join('|'); drawLed(T.c, d[0], d[1]); up(T.led, T.c); }
    gl.useProgram(this.txt.p); gl.uniform1f(tu.uLine, 0); gl.uniform1f(tu.uBack, 0); gl.uniformMatrix4fv(tu.uVP, false, vp); gl.uniform1i(tu.uTex, 0); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    gl.uniform4f(tu.uRect, -Q.BR, -Q.BR, Q.BR, Q.BR); gl.bindVertexArray(m.sIco.vao); [...Q.BTN, ...Q.VOL].forEach((b, i) => { const on = st.press === i; gl.bindTexture(gl.TEXTURE_2D, T.ico[i][on ? 1 : 0]); gl.uniform4f(tu.uInk, ...C, on ? 0.85 + (WH ? 0.15 : 0) : WH ? 0.85 : 0.42); gl.uniformMatrix4fv(tu.uM, false, G.T(b[0], b[1], Q.Z1)); gl.drawArrays(gl.TRIANGLES, 0, m.sIco.count); });
    gl.uniform4f(tu.uRect, ...Q.LED); gl.bindTexture(gl.TEXTURE_2D, T.led); gl.uniform4f(tu.uInk, ...C, WH ? 0.95 : 0.62); gl.uniformMatrix4fv(tu.uM, false, G.T(0, 0, Q.Z1)); gl.bindVertexArray(m.sLed.vao); gl.drawArrays(gl.TRIANGLES, 0, m.sLed.count); gl.depthMask(true); gl.disable(gl.BLEND); }
  lidMat(st) { const k = st.model === 'vintage' || st.model === 'dj' || st.model === 'compact' ? st.model : 'modern', L = this.LID[k], a = 1.25 * Math.max(0, Math.min(1, st.lid || 0)), c = Math.cos(-a), sn = Math.sin(-a), R = G.ident(); R[5] = c; R[6] = sn; R[9] = -sn; R[10] = c;
    return G.chain(G.T(0, L[3], L[4]), R, G.T(0, -L[3], -L[4])); }   /* 뒤 아래 모서리를 축으로 72°까지 젖힘 */
  lidQuad() { const st = this._lidSt; if (!st) return null; const k = st.model === 'vintage' || st.model === 'dj' || st.model === 'compact' ? st.model : 'modern', L = this.LID[k], M = this.lidMat(st), z = L[5];
    const P = (x, y, zz) => [M[0] * x + M[4] * y + M[8] * zz + M[12], M[1] * x + M[5] * y + M[9] * zz + M[13], M[2] * x + M[6] * y + M[10] * zz + M[14]], b = L[4];
    return [[P(L[0], L[1], z), P(L[2], L[1], z), P(L[2], L[3], z), P(L[0], L[3], z)], [P(L[0], L[1], b), P(L[2], L[1], b), P(L[2], L[1], z), P(L[0], L[1], z)], [P(L[0], L[1], b), P(L[0], L[3], b), P(L[0], L[3], z), P(L[0], L[1], z)], [P(L[2], L[1], b), P(L[2], L[3], b), P(L[2], L[3], z), P(L[2], L[1], z)]]; }   /* 윗면·앞면·옆면 둘 */
  partItems(P, M, off) { return [[P.res, M, [0.62, 0.50, 0.32], 0.5, 0, 0, off], [P.resB, M, [0.10, 0.30, 0.55], 0.5, 0, 0, off], [P.cap, M, [0.04, 0.07, 0.30], 0.35, 0.2, 0, off, [0.4, 0.4]], [P.capO, M, [0.75, 0.28, 0.05], 0.5, 0, 0, off], [P.ic, M, [0.015, 0.015, 0.016], 0.4, 0.1, 0, off]]; }   /* 저항(베이지·파랑)·전해 콘덴서(남색)·필름 콘덴서(주황)·칩(검정) */
  _mkStk() {   /* 세월 시안 스티커: 누렇게 바랜 종이 + 빨간 FRAGILE, 모서리 해지고 긁힘 */
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
    x.beginPath(); x.moveTo(6, 10); x.lineTo(500, 4); x.lineTo(508, 246); x.lineTo(30, 252); x.lineTo(4, 228); x.closePath(); x.clip();
    const g = x.createLinearGradient(0, 0, 512, 256); g.addColorStop(0, '#efe4c8'); g.addColorStop(1, '#e2d2ad'); x.fillStyle = g; x.fillRect(0, 0, 512, 256);
    x.strokeStyle = '#a8231b'; x.lineWidth = 9; x.strokeRect(20, 20, 472, 216); x.fillStyle = '#a8231b'; x.textAlign = 'center'; x.font = 'bold 112px Helvetica, Arial, sans-serif'; x.fillText('FRAGILE', 256, 142); x.font = 'bold 30px Helvetica, Arial, sans-serif'; x.fillText('HANDLE WITH CARE', 256, 200);
    let q = 7; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647; x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 140; i++) { x.globalAlpha = 0.25 + rnd() * 0.6; x.beginPath(); x.arc(rnd() * 512, rnd() * 256, 0.6 + rnd() * 2.2, 0, 7); x.fill(); } x.globalAlpha = 0.5; x.lineWidth = 1.2; for (let i = 0; i < 9; i++) { const a = rnd() * 512, b = rnd() * 256; x.beginPath(); x.moveTo(a, b); x.lineTo(a + 40 + rnd() * 120, b + (rnd() - 0.5) * 30); x.stroke(); }
    x.globalCompositeOperation = 'source-over'; x.globalAlpha = 0.10; x.fillStyle = '#5a3a10'; for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(rnd() * 512, rnd() * 256, 20 + rnd() * 50, 0, 7); x.fill(); }
    const gl = this.gl, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE11); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.activeTexture(gl.TEXTURE0); return t; }
  _clear(st, common) {   /* LP 4 투명 아크릴 몸체: 속이 비쳐 보이게 맑은 반투명 + 모서리 빛. 그림자 계산엔 안 넣음 (속 부품이 몸체 그림자에 묻히지 않게) */
    const C = this._clr; if (!C || st.toon === 2) return;
    const gl = this.gl, u = this.std.u; gl.useProgram(this.std.p); common(u); gl.uniform3fv(u.uEmis, [0, 0, 0]); gl.uniform1f(u.uRough, 0.04); gl.uniform1f(u.uMetal, 0); gl.uniform1f(u.uCoat, 1.0); gl.uniform1f(u.uAmb, 0.35);
    gl.depthMask(false);
    if (this._xr) { gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, 0.065 * (this._xrK || 1)); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE); gl.uniform3fv(u.uCol, [0, 0, 0]); gl.uniform1f(u.uRough, 0.5); gl.uniform1f(u.uMetal, 0); gl.uniform1f(u.uCoat, 0); gl.uniform1f(u.uAmb, 0); gl.uniform1i(u.uMode, 0);
      for (const it of this._xr) { const big = it[3] < 0.3 && it[4] > 0.5; gl.uniformMatrix4fv(u.uM, false, it[1]); gl.uniform3fv(u.uEmis, big ? [0.10, 0.20, 0.32] : [0.07, 0.14, 0.24]); gl.bindVertexArray(it[0].vao); gl.drawArrays(gl.TRIANGLES, 0, it[0].count); }   /* 엑스레이: 한 색(푸른 흰빛)으로 겹칠수록 밝게, 쇠붙이는 조금 더 진하게 */
      gl.uniform1f(u.uCoat, 1.0); gl.uniform1f(u.uAmb, 0.35); gl.uniform1f(u.uRough, 0.04); gl.uniform3fv(u.uEmis, [0, 0, 0]); }
    if (this._xr) { gl.uniform3fv(u.uCol, [0, 0, 0]); gl.uniform1f(u.uCoat, 0); gl.uniform1f(u.uAmb, 0); gl.blendColor(0, 0, 0, 0.09); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE);
      for (const [mesh, M, a, mode] of C.items) { gl.uniformMatrix4fv(u.uM, false, M); gl.uniform1i(u.uMode, mode === 11 ? 11 : 0); gl.uniform3fv(u.uEmis, [0.035, 0.070, 0.115].map((v) => v * a / 0.13)); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count); }   /* 엑스레이: 투명 몸체도 같은 푸른빛 아주 옅게 */
      gl.depthMask(true); gl.disable(gl.BLEND); return; }
    const onCol = GLASSL && window.__apSmoke && !st.toon;   /* 형 12/19 '투명해서 아래 배경이 더 잘 보이게, 현재는 흰색이 많이 깔림': 12/10에 덮던 물든 유리색(50%) 뺌 → 배경은 그대로 비치고 톤암·판 그림자만 유리 위에 남김 */
    if (onCol) { const [mb, Mb] = C.items[st.model === 'modern' || !st.model || st.model === 'dj' || st.model === 'vintage' ? 1 : 0]; gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1i(u.uMode, 0); gl.uniform1f(u.uGlass, 0.8); for (const [a, b] of st.model === 'vintage' ? [C.items[0]] : [[mb, Mb]]) { gl.uniformMatrix4fv(u.uM, false, b); gl.bindVertexArray(a.vao); gl.drawArrays(gl.TRIANGLES, 0, a.count); } gl.uniform1f(u.uGlass, 0); gl.disable(gl.BLEND); }
    const m1 = !st.model || st.model === 'modern', BX = m1 ? [this.m.body, this.m.plate] : st.model === 'dj' ? [this.m.djBody, this.m.djPlate] : st.model === 'vintage' ? [this.m.vPlinth] : null;   /* 투명 몸체 앞판 (형 12/21) */
    if (BX) { if (st.model === 'vintage') { gl.uniform3f(u.uGB0, -0.2137, VF, -0.11045); gl.uniform3f(u.uGB1, 0.2907, 0.200, -0.028); } else { const z = m1 ? MD : 0; gl.uniform3f(u.uGB0, -0.185, LP1F, -0.062 + z); gl.uniform3f(u.uGB1, 0.27, 0.19, DECK_Z + z); } gl.uniform4fv(u.uGBk, window.__gbk || [0.0014, 0.50, 0.16, 0.10]); { const H = document.documentElement.classList; gl.uniform1f(u.uGLt, !window.__lpDay && !window.__apDay && !st.amp && (H.contains('monolight') || H.contains('covlt') || H.contains('crlight')) ? 1 : 0); } }
    if (GLASSL) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1f(u.uGlass, 1);
      for (const [mesh, M] of C.items) { gl.uniformMatrix4fv(u.uM, false, M); gl.uniform1i(u.uMode, 0); gl.uniform1f(u.uGlass, mesh === this.m.vPlate && !onCol ? 2 : BX && BX.includes(mesh) ? 0.9 : 1); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count); }
      if (C.slot) { gl.uniform1f(u.uGlass, 0.7); gl.uniformMatrix4fv(u.uM, false, C.slot[1]); gl.bindVertexArray(C.slot[0].vao); gl.drawArrays(gl.TRIANGLES, 0, C.slot[0].count); }   /* 볼륨 홈: 유리에 판 얕은 그늘 (형 12/19 '너무 시커멓다') */
      gl.uniform1f(u.uGlass, 0); gl.depthMask(true); gl.disable(gl.BLEND); return; }
    gl.enable(gl.BLEND); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
    for (const [mesh, M, a, mode] of C.items) { gl.uniformMatrix4fv(u.uM, false, M); gl.uniform3fv(u.uCol, [0.62, 0.64, 0.67]); gl.uniform1i(u.uMode, mode); gl.blendColor(0, 0, 0, a); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count); }
    if (false) { gl.uniformMatrix4fv(u.uM, false, C.edge[1]); gl.uniform1i(u.uMode, 0); gl.uniform3fv(u.uCol, [0.92, 0.93, 0.95]); gl.uniform3fv(u.uEmis, [0.12, 0.12, 0.13]); gl.blendColor(0, 0, 0, 0.55); gl.bindVertexArray(C.edge[0].vao); gl.drawArrays(gl.TRIANGLES, 0, C.edge[0].count); }   /* 형 2026-12-09 '이음새 없애줘': 몸체 모서리 빛 줄(세로·위아래) 안 그림 — 되살리려면 if (false) 를 지움 */
    gl.depthMask(true); gl.disable(gl.BLEND); }
  _coverRefl(st, common, A, g) { const IT = this._reflI, E = this.cam.eye, yc = A[13] + 0.019; if (!IT || this._mir || st.toon || (st.dark || 0) < 0.05 || E[1] > yc - 0.01) return;   /* 앞에서 볼 때만 */
    const gl = this.gl, vp = gl.getParameter(gl.VIEWPORT), W = Math.max(2, Math.round(Math.min(640, vp[2] / 3))), H = Math.max(2, Math.round(W * vp[3] / vp[2])); let T = this._covT; if (!T) T = this._covT = { tex: gl.createTexture(), fbo: gl.createFramebuffer(), rb: gl.createRenderbuffer(), W: 0, H: 0, key: '' };
    gl.activeTexture(gl.TEXTURE0);
    if (T.W !== W || T.H !== H) { T.W = W; T.H = H; T.key = ''; gl.bindTexture(gl.TEXTURE_2D, T.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
      gl.bindRenderbuffer(gl.RENDERBUFFER, T.rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, T.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T.tex, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, T.rb); }
    const Lq = this._lampP || [0, 0, 0, 0], key = [...this.cam.vp, ...E, ...Lq, g, st.dark || 0, ...((st.lampC || LAMP0).l || [])].map((v) => (+v).toFixed(3)).join() + this._ampKey;   /* 화면이 멈춰 있으면 다시 안 그림 (폰 발열) */
    if (T.key !== key) { T.key = key; const cc = gl.getParameter(gl.COLOR_CLEAR_VALUE), Mi = G.ident(); Mi[5] = -1; Mi[13] = 2 * yc; const VP = G.mul(this.cam.vp, Mi), eye = [E[0], 2 * yc - E[1], E[2]], u = this.std.u, cR = (v) => { common(v); if (v.uVP) gl.uniformMatrix4fv(v.uVP, false, VP); if (v.uEye) gl.uniform3fv(v.uEye, eye); };
      gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, T.fbo); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.depthMask(true); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(this.std.p); cR(u); gl.uniform2f(u.uClip, 2, yc - 0.0005); gl.uniform1f(u.uGlass, 0);
      for (const [mesh, M, col, rough, metal, mode, emis, ex] of IT) { if (M !== A) continue;   /* 앰프 것만: 옆 스피커 나무통이 주황으로 비치던 것 */ gl.uniformMatrix4fv(u.uM, false, M); gl.uniform3fv(u.uCol, col); gl.uniform3fv(u.uEmis, emis); gl.uniform1f(u.uRough, rough); gl.uniform1f(u.uMetal, metal); gl.uniform1i(u.uMode, mode); gl.uniform1f(u.uCoat, ex ? ex[0] : 0); gl.uniform1f(u.uAmb, ex ? ex[1] : 0); gl.uniform1f(u.uChrome, ex && ex[2] ? 1 : 0); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count); }
      gl.uniform1f(u.uChrome, 0); if (u.uDim) gl.uniform2f(u.uDim, 0, 0); this._ampGlass(st, cR, true); gl.useProgram(this.std.p); gl.uniform2f(u.uClip, 0, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(vp[0], vp[1], vp[2], vp[3]); gl.clearColor(cc[0], cc[1], cc[2], cc[3]); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.tex); gl.generateMipmap(gl.TEXTURE_2D); }
    if (!this._covQ) this._covQ = G.mesh(gl, new Float32Array([[-0.1165, 0.0690], [0.1165, 0.0690], [0.1165, 0.1800], [-0.1165, 0.0690], [0.1165, 0.1800], [-0.1165, 0.1800]].flatMap(([x, z]) => [x, 0.0186, z, 0, -1, 0])));
    const q = this.cover.u; gl.useProgram(this.cover.p); gl.uniformMatrix4fv(q.uVP, false, this.cam.vp); gl.uniformMatrix4fv(q.uM, false, A); gl.uniform3fv(q.uEye, E); gl.uniform2f(q.uRes, vp[2], vp[3]); gl.uniform1f(q.uR, window.__covR == null ? 1.3 : window.__covR); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.tex); gl.uniform1i(q.uTex, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.bindVertexArray(this._covQ.vao); gl.drawArrays(gl.TRIANGLES, 0, this._covQ.count); gl.depthMask(true); gl.disable(gl.BLEND); gl.bindTexture(gl.TEXTURE_2D, null); }
  _ampPane(st, common, A, g) { const L = this.ampG.pane, IT = this._reflI; if (!L || !IT || this._mir) return; const gl = this.gl, h = A[14] + L.h, vp = gl.getParameter(gl.VIEWPORT), k = vp[2] > 2000 ? 0.5 : 1, W = Math.max(2, Math.round(vp[2] * k)), H = Math.max(2, Math.round(vp[3] * k));
    let T = this._paneT; if (!T) { T = this._paneT = { tex: gl.createTexture(), fbo: gl.createFramebuffer(), rb: gl.createRenderbuffer(), W: 0, H: 0 }; }
    gl.activeTexture(gl.TEXTURE0);
    if (T.W !== W || T.H !== H) { T.W = W; T.H = H; gl.bindTexture(gl.TEXTURE_2D, T.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
      gl.bindRenderbuffer(gl.RENDERBUFFER, T.rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, T.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T.tex, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, T.rb); }
    /* 1. 유리 면을 거울로 뒤집은 눈에서 앰프를 그림 (빛 계산은 실제 자리 그대로). 가만히 있는 화면이면 지난 그림 그대로 */
    const E = this.cam.eye, band = this._part && window.__lpDay && this._sway(); if (!this._part || band) { if (band) { const i = this._dayI || 0, y0 = Math.floor(H * i / DAYN); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, y0, W, Math.ceil(H * (i + 1) / DAYN) - y0); }   /* 낮: 비친 앰프에도 나뭇잎 빛이 움직여서 띠 하나씩 새로 */
    const cc = gl.getParameter(gl.COLOR_CLEAR_VALUE), Mi = G.ident(); Mi[10] = -1; Mi[14] = 2 * h; const VP = G.mul(this.cam.vp, Mi), eye = [E[0], E[1], 2 * h - E[2]], u = this.std.u;
    const cR = (v) => { common(v); if (v.uVP) gl.uniformMatrix4fv(v.uVP, false, VP); if (v.uEye) gl.uniform3fv(v.uEye, eye); };
    gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, T.fbo); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.depthMask(true); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.std.p); cR(u); gl.uniform2f(u.uClip, 1, h); gl.uniform1f(u.uGlass, 0);
    for (const [mesh, M, col, rough, metal, mode, emis, ex] of IT) { gl.uniformMatrix4fv(u.uM, false, M); gl.uniform3fv(u.uCol, col); gl.uniform3fv(u.uEmis, emis); gl.uniform1f(u.uRough, rough); gl.uniform1f(u.uMetal, metal); gl.uniform1i(u.uMode, mode); gl.uniform1f(u.uCoat, ex ? ex[0] : 0); gl.uniform1f(u.uAmb, ex ? ex[1] : 0); gl.uniform1f(u.uChrome, ex && ex[2] ? 1 : 0); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count); }
    gl.uniform1f(u.uChrome, 0); if (u.uDim) gl.uniform2f(u.uDim, 0, 0); this._ampGlass(st, cR, true); gl.useProgram(this.std.p); gl.uniform2f(u.uClip, 0, 0); if (band) gl.disable(gl.SCISSOR_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(vp[0], vp[1], vp[2], vp[3]); gl.clearColor(cc[0], cc[1], cc[2], cc[3]);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.tex); gl.generateMipmap(gl.TEXTURE_2D); }
    /* 2. 유리판을 얹음 */
    const q = this.pane.u; gl.useProgram(this.pane.p); gl.uniformMatrix4fv(q.uVP, false, this.cam.vp); gl.uniformMatrix4fv(q.uM, false, A); gl.uniform3fv(q.uEye, E); gl.uniform2f(q.uRes, vp[2], vp[3]); gl.uniform4f(q.uRect, L.R[0], L.R[1], L.R[2], L.R[3]); gl.uniform3fv(q.uHole, L.holes); gl.uniform1f(q.uG, 0.25 + 0.75 * g); if (q.uR) gl.uniform1f(q.uR, (window.__phM || {}).ar == null ? 0.45 : window.__phM.ar);   /* 유리에 비친 트랜스 주황을 줄여 윗판이 검게 (형 12/13) */
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.tex); gl.uniform1i(q.uTex, 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.SRC_ALPHA); gl.depthMask(false); gl.bindVertexArray(L.mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, L.mesh.count); gl.depthMask(true); gl.disable(gl.BLEND); gl.bindTexture(gl.TEXTURE_2D, null); }
  _ampGlass(st, common, refl) {   /* 진공관 유리 + 미터 유리: 정면은 맑고 둘레만 빛남 (LP 투명과 같은 유리), 관 아래쪽은 히터 빛으로 주황이 살짝 번짐 */
    const A = this._ampM; if ((!A && !this._lampP) || st.toon === 2) return; const gl = this.gl, u = this.std.u, g = Math.max(0, Math.min(1, (st.amp && st.amp.g) || 0));
    if (!refl && !this._mir) { const SH = [].concat((!this._noCord && this._cords && this._cords.sh) || [], this._xSh || [] /* CD 3 헤드폰·선 그림자 */, ...(this._rcaC && this._rcaOn ? [this._rcaC.sh || [], (this._rcaC.dc && this._rcaC.dc.sh) || []] : [])), Lq = this._lampP; if (SH.length && Lq) { gl.useProgram(this.std.p); common(u); gl.uniformMatrix4fv(u.uM, false, G.ident()); gl.uniform3fv(u.uCol, [0, 0, 0]); gl.uniform1f(u.uRough, 1); gl.uniform1f(u.uMetal, 0); gl.uniform1i(u.uMode, 0); if (u.uGlass) gl.uniform1f(u.uGlass, 0); if (u.uCoat) gl.uniform1f(u.uCoat, 0); if (u.uAmb) gl.uniform1f(u.uAmb, 0);
      gl.depthMask(false); gl.enable(gl.BLEND); gl.uniform1i(u.uMode, 15); { const q = 0.35 + 0.65 * Lq[3]; gl.uniform3fv(u.uEmis, [q, q, q]); }   /* 스탠드를 끄면 옅게 */ gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_COLOR); SH.forEach((me) => { gl.bindVertexArray(me.vao); gl.drawArrays(gl.TRIANGLES, 0, me.count); }); gl.disable(gl.BLEND); gl.depthMask(true); } }   /* 형 12/12 '선들의 그림자는?': 선 밑 바닥을 곱해 어둡게 (셰이더 15번) */
    if (!refl && !this._mir && this._lampP && this._lampD) this._lamps.halo(this._lampD.L, this._lampD.LP, this.cam.vp, this.cam.eye, this._lampD.C, this._lampP[3]);   /* 빛 번짐 */
    if (!A) return;   /* TAPE: 앰프 없이 선 그림자만 */
    if (this._solidOn) { if (!refl) this._solid.draw(A, this.cam.vp, g, st.amp && st.amp.vu); return; }   /* 인티앰프: 미터·인쇄 */
    if (!refl && this.ampG && this.ampG.lbl) { this._coverRefl(st, common, A, g); this._ampPane(st, common, A, g); const L = this.ampG.lbl, tu = this.txt.u; gl.useProgram(this.txt.p); gl.uniform1f(tu.uLine, 0); gl.uniform1f(tu.uBack, 0); gl.uniformMatrix4fv(tu.uVP, false, this.cam.vp); gl.uniformMatrix4fv(tu.uM, false, A); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, L.tex); gl.uniform1i(tu.uTex, 0); gl.uniform4f(tu.uRect, L.R[0], L.R[1], L.R[2], L.R[3]); gl.uniform4f(tu.uInk, 0.85, 0.85, 0.85, 0.7);
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.bindVertexArray(L.mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, L.mesh.count); gl.depthMask(true); gl.disable(gl.BLEND); }   /* 유리 → 그 위에 인쇄한 흰 글씨 */
    if (this.ampG) { const GL = this.ampG.groups.filter((q) => q.c === 'glass');   /* GLB 유리: 맑은 유리 먼저, 그 위에 불빛(더하기) — 유리가 주황을 덮어 탁해지지 않게 */
      gl.useProgram(this.std.p); common(u); gl.uniformMatrix4fv(u.uM, false, A); gl.uniform1f(u.uRough, 0.04); gl.uniform1f(u.uMetal, 0); gl.uniform1i(u.uMode, 0); gl.uniform3fv(u.uCol, [0, 0, 0]); gl.depthMask(false); gl.enable(gl.BLEND);
      gl.uniform3fv(u.uEmis, [0, 0, 0]); gl.uniform1f(u.uCoat, 1.0); gl.uniform1f(u.uAmb, 0.35); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1f(u.uGlass, 1.3);
      { const FD = this.ampG.groups.filter((q) => q.c === 'fade'); if (FD.length) { gl.uniform1f(u.uGlass, 0); gl.uniform1i(u.uMode, 28); gl.depthMask(true); for (const q of FD) { const ct = /^(Coat|Pre coat) fade$/.test(q.mat.name), cp = q.mat.name === 'Pre fade' || (q.mat.name === 'Getter fade' && /^(r34|k34|l6|kt)$/.test(this._ampTk)), cs = /silver/.test(q.mat.name); /* 크롬 탑 (형 12/22 '시커멓게 안 되게') */ gl.uniform3fv(u.uCol, ct ? [0.0035, 0.0035, 0.004] : cp ? [0.90, 0.91, 0.94] : [0.50, 0.49, 0.48]); gl.uniform3fv(u.uEmis, ct ? [0, 0, 0] : cp ? [0.006, 0.006, 0.0065] : [0.008, 0.008, 0.0085]); gl.uniform1f(u.uRough, ct ? 0.10 : cp ? 0.12 : 0.16); gl.uniform1f(u.uMetal, ct ? 0 : 1); gl.uniform1f(u.uCoat, ct ? 0.6 : cs ? 3.0 : cp ? 2.0 : 1.0); gl.uniform1f(u.uAmb, ct ? 0.4 : cp ? 1.0 : 0.9); gl.bindVertexArray(q.mesh.vao); gl.enable(gl.CULL_FACE); for (const f of [gl.FRONT, gl.BACK]) { gl.cullFace(f); gl.drawArrays(gl.TRIANGLES, 0, q.mesh.count); } gl.disable(gl.CULL_FACE); }
          gl.depthMask(false); gl.uniform1i(u.uMode, 0); gl.uniform3fv(u.uCol, [0, 0, 0]); gl.uniform3fv(u.uEmis, [0, 0, 0]); gl.uniform1f(u.uRough, 0.04); gl.uniform1f(u.uMetal, 0); gl.uniform1f(u.uCoat, 1.0); gl.uniform1f(u.uAmb, 0.35); gl.uniform1f(u.uGlass, 1.3); } }   /* 유리 속벽의 은막·검은 막: 뒷벽 먼저, 앞벽 나중 */
      for (const st2 of [1, 0]) for (const q of GL) { if ((q.mat.name === 'Stem glass') !== !!st2) continue; gl.uniform1f(u.uGlass, st2 ? 1.4 : q.mat.name === 'Mica glass' ? 1.2 : 1.3); gl.bindVertexArray(q.mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, q.mesh.count); }   /* 속 나팔 유리 먼저(1.4), 겉유리 나중 (형 12/13 '안에도 뿌옇게 대충 한 거 같고') */
      if (g > 0.01) { gl.blendFunc(gl.ONE, gl.ONE); gl.uniform1f(u.uGlass, 0); gl.uniform1f(u.uCoat, 0); gl.uniform1f(u.uAmb, 0); if (u.uDark) gl.uniform1f(u.uDark, 1); if (u.uDim) gl.uniform2f(u.uDim, 1, 1);   /* 옆 관·스탠드 빛이 유리 면 전체에 칠해지던 것 (형 12/13) */   /* 더하기 빛은 조명 반사 없이 불빛만 */
        const W = this.ampG.glow, dm = (me, e) => { gl.uniform3fv(u.uEmis, [e[0] * g, e[1] * g, e[2] * g]); gl.bindVertexArray(me.vao); gl.drawArrays(gl.TRIANGLES, 0, me.count); };
        for (const q of GL) if (q.mat.name !== 'Glass pre' && q.mat.name !== 'Mica glass' && q.mat.name !== 'Stem glass') { const f = {} /* 형 12/13 '지나치게 밝긴 해, 샘플 사진 참조': 사진은 유리가 맑고 위아래 운모 띠만 밝음 */[this._ampTk]; if (f) dm(q.mesh, [0.0015 * f, 0.0004 * f, 0.00005 * f]); }   /* 검은 유리·은막 위에 주황이 덮여 갈색으로 뜨지 않게 관마다 다르게 */   /* 형 12/12 Blender 300B: 유리는 맑게 — 주황은 판 창·운모 띠에서만 */;   /* 초단관 유리는 맑게 (형 12/12 머리 크롬이 놋쇠처럼 보임) */   /* 유리 전체 주황 (사진처럼 붉은 주황) */
        if (W) { /* 속 기운 뺌 (형 12/12 '유리가 불빛이 들어온 느낌') */ { const pt = /^(w300|n300|a23)$/.test(this._ampTk); const FK = window.__fk || [[0.75, 0.20, 0.020], [0.14, 0.026, 0.0015], [0.0013, 0.00030, 0.000016]]; if (W.leak) dm(W.leak, FK[2]); dm(W.core, pt ? FK[0] : [0.07, 0.014, 0.001]); dm(W.upper, pt ? FK[1] : [0.022, 0.0045, 0.0004]); }   /* 형 12/13 '보통 이 정도야'(사진): 관은 어둡고 맑고, 운모에 주황이 살짝 묻는 정도 */ if (W.coreP) { dm(W.coreP, [0.05, 0.011, 0.001]); dm(W.upperP, [0.012, 0.0026, 0.0002]); }
          W.rings.forEach((me, k) => { const f = Math.pow(1 - k / W.rings.length, 2.2) * 0.40; dm(me, [f, f * 0.24, f * 0.03]); }); }
        { const Lp = this._lampP; if (false && Lp && Lp[3] > 0.01) { /* 형 12/12 '왼쪽 스피커 밑에 그림자': 그림자 없는 더하기 빛 웅덩이는 끔 — 바닥 빛은 셰이더 조명(스피커·LP 그림자 계산)으로만. 되살리려면 false && 를 지움 */ if (!this._lampPool) this._lampPool = Array.from({ length: 64 }, (_, k) => G.mesh(gl, G.lathe([[0.07 + k * 0.006, 0], [0.07 + (k + 1) * 0.006, 0]], 64)));   /* 형 12/12 탁상 조명: 바닥에 퍼지는 따뜻한 빛 웅덩이 */
            gl.uniformMatrix4fv(u.uM, false, G.T(Lp[0], Lp[1], Lp[2] + 0.0008)); const on = Lp[3] / Math.max(0.01, g); this._lampPool.forEach((me, k) => { const f = Math.pow(1 - k / 64, 2.0) * 0.06 * on; dm(me, [f, f * 0.42, f * 0.07]); }); gl.uniformMatrix4fv(u.uM, false, A); } }
        if (u.uDim) gl.uniform2f(u.uDim, 0, 0); if (u.uDark) gl.uniform1f(u.uDark, Math.max(0, Math.min(0.95, st.dark || 0))); gl.uniform3fv(u.uEmis, [0, 0, 0]); gl.uniform1f(u.uCoat, 1.0); gl.uniform1f(u.uAmb, 0.35); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); }
      { const I = this.ampG.print; if (I && u.uJk) { gl.uniform1f(u.uGlass, 0); gl.uniform1i(u.uMode, 31); gl.uniform3fv(u.uCol, I.c); gl.uniform3fv(u.uEmis, [I.c[0] * I.e, I.c[1] * I.e, I.c[2] * I.e]); gl.uniform1f(u.uRough, I.m); gl.uniform1f(u.uMetal, 0); gl.uniform1f(u.uCoat, I.a); gl.uniform1f(u.uAmb, 0.5); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
          gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D, I.tex); gl.uniform1i(u.uJk, 12); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -2); gl.enable(gl.CULL_FACE); gl.cullFace(this._mir ? gl.FRONT : gl.BACK); gl.bindVertexArray(I.vao); gl.drawArrays(gl.TRIANGLES, 0, I.n); gl.disable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.polygonOffset(0, 0); gl.disable(gl.POLYGON_OFFSET_FILL); gl.uniform1i(u.uJk, 7); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u.uMode, 0); gl.uniform1f(u.uCoat, 0); } }   /* 관 글자: 밑동과 같은 조명을 받는 얇은 잉크 */
      gl.uniform1f(u.uGlass, 0); gl.depthMask(true); gl.disable(gl.BLEND); } }
  _lid(st, common) {   /* 연기색 아크릴 덮개: 판·암이 비쳐 보이게 반투명, 그림자 계산엔 안 넣음 */
    this._lidSt = st.lid != null && st.lid >= 0 ? st : null; if (!this._lidSt || st.toon === 2) return;
    const gl = this.gl, u = this.std.u; gl.useProgram(this.std.p); common(u); gl.uniformMatrix4fv(u.uM, false, this.lidMat(st)); const cp = st.model === 'compact', clr = cp /* 형 12/14 LP 2 기본 덮개 뺌. 되살리기: cp || st.model === 'vintage' */; gl.uniform3fv(u.uCol, clr ? [0.30, 0.31, 0.32] : [0.014, 0.014, 0.016]); gl.uniform3fv(u.uEmis, [0, 0, 0]); /* LP 4는 맑은 투명 아크릴 (아리 시안): 색 몸체가 회색으로 죽지 않게 */
    gl.uniform1f(u.uRough, 0.05); gl.uniform1f(u.uMetal, 0); gl.uniform1i(u.uMode, 0); gl.uniform1f(u.uCoat, 1.0); gl.uniform1f(u.uAmb, 0.3);
    gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, clr ? 0.15 : 0.26); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); gl.depthMask(false);
    const mm = this.lidM[st.model === 'vintage' || st.model === 'dj' || st.model === 'compact' ? st.model : 'modern']; gl.bindVertexArray(mm.vao); gl.drawArrays(gl.TRIANGLES, 0, mm.count); if (cp && this.lidEdge) { gl.uniform3fv(u.uCol, [0.92, 0.93, 0.95]); gl.uniform3fv(u.uEmis, [0.10, 0.10, 0.11]); gl.blendColor(0, 0, 0, 0.55); gl.bindVertexArray(this.lidEdge.vao); gl.drawArrays(gl.TRIANGLES, 0, this.lidEdge.count); } /* 모서리 빛 줄 */ gl.depthMask(true); gl.disable(gl.BLEND); }
  setPhotoDisc(img) {   /* 내 사진 판 (형 2026-12-06): 정사각으로 가운데 잘라 올림 */
    const gl = this.gl; if (!img) return;
    const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, n = Math.min(w, h), S = Math.min(2048, n), c = document.createElement('canvas'); c.width = c.height = S;
    c.getContext('2d').drawImage(img, (w - n) / 2, (h - n) / 2, n, n, 0, 0, S, S);
    gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, this.tex.pd); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  setJacket(img) {   /* 바닥 재킷 그림: 정사각으로 가운데 잘라 올림 */
    const gl = this.gl; this.jkOn = !!img; if (!img) return;
    const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, n = Math.min(w, h), S = Math.min(2048, n), c = document.createElement('canvas'); c.width = c.height = S;
    c.getContext('2d').drawImage(img, (w - n) / 2, (h - n) / 2, n, n, 0, 0, S, S);
    gl.bindTexture(gl.TEXTURE_2D, this.tex.jk); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  setLabel(titles) {
    try { if (this.onLabel) this.onLabel(); } catch (e) {} const c = drawLabel(titles);                 // the artwork is in label.js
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
    const at = st.at || [lerp(0.042, sx, zi) + pn[0], lerp(0, sy, zi) + pn[1], lerp(-0.015, 0, zi)], base = Math.max(1.677 / Math.sqrt(ae), 0.95 * 1.5 / ae, 1.25, PHONE_Q && ae < 1 ? 2.91 : 0) /* 형 12/13 아이패드 = 아이폰 화면: 세로가 아이폰보다 덜 길쭉해 확대돼 보이던 것 → 위아래로 보이는 범위를 아이폰(폭/높이 0.49)과 같게, 남는 폭은 양옆으로 */; /* 면적 기준 (형 2026-12-02): 쓸 수 있는 화면 넓이에 비례해 기기 넓이가 정해짐 — 형 화면(폭/높이 1.25)에서 지금 크기, 아주 좁으면 가로 폭, 아주 넓어도 위아래는 안 넘게 */
    const dist = (st.distK || 1) * (st.dist || (z >= 0 ? lerp(base, 0.06, z) : base * Math.exp(-0.9 * z))), ce = Math.cos(st.el);   // z < 0 pulls back
    const eye = [at[0] + dist * ce * Math.sin(st.az), at[1] - dist * ce * Math.cos(st.az), at[2] + dist * Math.sin(st.el)];
    const v = G.lookAt(eye, at); globalThis.__eyeX = eye[0];
    const sh = G.ident(); sh[12] = st.shift || 0; sh[13] = st.shiftY || 0; // Album Library: 화면 안에서 덱을 옆으로 옮김(렌즈 시프트)
    this.cam = { eye, asp, shift: st.shift || 0, shiftY: st.shiftY || 0, ...v, vp: G.mul(sh, G.mul(G.perspective(FOV, asp, lerp(0.05, 0.004, zi), 150), v.m)) };
    if (this._mir) { const z0 = this._mir.fz, Mi = G.ident(); Mi[10] = -1; Mi[14] = 2 * z0; this.cam.vp = G.mul(this.cam.vp, Mi); this.cam.eye = [eye[0], eye[1], 2 * z0 - eye[2]]; }   /* 바닥 반사: 바닥에서 뒤집은 눈 */
    return this.cam;
  }
  mirror(owner, st, floor) {   /* 기기마다 draw() 맨 앞에서 부름: 같은 그리기를 뒤집은 눈으로 작은 그림에 한 번 → 흐리게 → 바닥 셰이더(5번)가 얹음 */
    if (this._mir || this._part) return; const gl = this.gl, dk = Math.max(0, Math.min(1, (st.dark || 0) / 0.8)), key = owner.constructor.name + (st.model || ''), same = this._fzKey === key; this._fzKey = key;
    const off = () => { if (this._flOn) { this._flOn = false; gl.useProgram(this.std.p); gl.uniform3f(this.std.u.uReflP, 1, 1, 0); } };
    if (!st.amp || dk < 0.02 || st.toon || !same || this._fz == null || !floor || window.__shotBare || window.__noRefl) { off(); return; }
    off(); const c = this.canvas; if (!c.width) return; const k = Math.min(1, 1200 / c.width), W = Math.max(2, Math.round(c.width * k)), H = Math.max(2, Math.round(c.height * k));
    let F = this._flT; if (!F) { F = this._flT = { W: 0, H: 0, c: gl.createTexture(), d: gl.createTexture(), b: gl.createTexture(), f: gl.createFramebuffer(), f2: gl.createFramebuffer(), p: G.program(gl, FLB_VS, FLB_FS), vao: gl.createVertexArray() }; }
    if (F.W !== W || F.H !== H) { F.W = W; F.H = H; gl.activeTexture(gl.TEXTURE9);
      for (const [t, int, fmt, ty, mn, mg] of [[F.c, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR], [F.b, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR, gl.LINEAR], [F.d, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST, gl.NEAREST]]) { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, int, W, H, 0, fmt, ty, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mn); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mg); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, F.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, F.c, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, F.d, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, F.f2); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, F.b, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
    for (const t of [9, 10]) { gl.activeTexture(gl.TEXTURE0 + t); gl.bindTexture(gl.TEXTURE_2D, null); } gl.activeTexture(gl.TEXTURE0);
    const n0 = floor.count, bf = gl.bindFramebuffer, vp = gl.viewport, cl = gl.clear, da = gl.drawArrays, sh = this.fbo; let cur = null; this._mir = { fz: this._fz }; floor.count = 0;
    /* 화면에 그리던 것을 작은 그림으로 돌리고, 그림자 지도는 지난 화면 것을 그대로 씀 (두 번 안 그림) */
    gl.bindFramebuffer = (t, f) => { cur = f; bf.call(gl, t, f || F.f); }; gl.viewport = (x, y, w, h) => (cur ? vp.call(gl, x, y, w, h) : vp.call(gl, 0, 0, W, H)); gl.clear = (m) => { if (cur !== sh) cl.call(gl, m); }; gl.drawArrays = (m, a, n) => { if (cur !== sh && n) da.call(gl, m, a, n); };
    let ok = true; try { owner.draw(st); } catch (e) { ok = false; console.warn('mirror', e); } finally { for (const q of ['bindFramebuffer', 'viewport', 'clear', 'drawArrays']) delete gl[q]; floor.count = n0; }
    const cam = this.cam; this._mir = null; if (!ok) { window.__noRefl = 1; return; }
    gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_2D, F.c); gl.generateMipmap(gl.TEXTURE_2D); gl.activeTexture(gl.TEXTURE10); gl.bindTexture(gl.TEXTURE_2D, F.d);
    gl.bindFramebuffer(gl.FRAMEBUFFER, F.f2); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.useProgram(F.p.p); const u = F.p.u; gl.uniform1i(u.uC, 9); gl.uniform1i(u.uD, 10); gl.uniformMatrix4fv(u.uInv, false, inv4(cam.vp)); gl.uniform3fv(u.uE, cam.eye); gl.uniform1f(u.uFz, this._fz); gl.uniform1f(u.uK, 0.5 * H / Math.tan(FOV / 2)); gl.uniform2f(u.uRes, W, H);
    gl.bindVertexArray(F.vao); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_2D, F.b); gl.activeTexture(gl.TEXTURE0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.useProgram(this.std.p); gl.uniform1i(this.std.u.uRefl, 9); gl.uniform3f(this.std.u.uReflP, c.width, c.height, dk * (window.__reflK || 0.36)); this._flOn = true; }

  // world (x, y) on the horizontal plane at height z under a pointer position
  pickFront(clientX, clientY, y) {   /* LP 4 앞면: 세로 판(y 고정)과 만나는 곳 [x, z] */
    const cam = this.cam; if (!cam) return null;
    const b = this.canvas.getBoundingClientRect(), t = Math.tan(FOV / 2);
    const nx = ((clientX - b.left) / b.width * 2 - 1 - (cam.shift || 0)) * t * cam.asp, ny = (1 - (clientY - b.top) / b.height * 2 - (cam.shiftY || 0)) * t;
    const d = [0, 1, 2].map((i) => cam.fwd[i] + nx * cam.right[i] + ny * cam.up[i]);
    if (d[1] <= 1e-6 || cam.eye[1] > y) return null;
    const k = (y - cam.eye[1]) / d[1];
    return [cam.eye[0] + k * d[0], cam.eye[2] + k * d[2]];
  }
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
    for (const T of ARM_LE < 0.2 ? [Array.from({ length: 16 }, (_, i) => [0.030 + i * 0.0097, 0])] : [STUBE.slice(5), VTUBE.slice(6)]) for (const q of T) { // 지금 톤암 모양(일자·빈티지) 어디를 잡아도
      const x = PIVOT_X + q[0] * ca - q[1] * sa, y = PIVOT_Y + q[0] * sa + q[1] * ca;
      best = Math.min(best, Math.hypot(p[0] - x, p[1] - y));
    }
    return best;
  }

  // st: { thp, al, zt (stylus height above the disc), zoom, az, el, motor, rpm }
  // 일러스트 모드 선 (형 2026-12-01: "면 + 선"): 부품마다 번호와 면 방향을 따로 한 장에 그린 뒤,
  // 번호가 바뀌는 곳(부품 테두리)·면 방향이 꺾이는 곳(모서리)에만 검은 선을 그음 — 모든 기기가 같이 씀
  outline(list, vp, mode, wipe) {
    const gl = this.gl, c = this.canvas, w = c.width, h = c.height;
    if (!this._ol) {
      const ND_FS = `#version 300 es
precision highp float; in vec3 vP, vN, vO; uniform float uId, uFac, uFn, uQ; uniform vec3 uBd; uniform mat4 uM; out vec4 o;
void main() { vec3 n = normalize(vN); float id = uId; if (uFn > 0.5) n = vec3(0.0, -1.0, 0.0); /* 앞을 보는 한 면으로 침 — 좁은 경사면에 선이 겹치지 않게 */
  if (uFac < -0.5) { float q = floor((atan(vO.y, vO.x) + 3.14159265) / 6.2831853 * -uFac); n = normalize(mat3(uM) * vec3(0.0, 0.0, 1.0)); id += mod(q, 2.0) * 0.004; } /* 노브 둘레 톱니: 톱니마다 선 대신 고른 간격의 가는 선 (형 2026-12-01) */
  if (uFac > 0.5 && abs(n.z) < 0.5) { float q = floor((atan(vO.y, vO.x) + 3.14159265) / 6.2831853 * uFac); n = normalize(mat3(uM) * vec3(0.0, -1.0, 0.0)); id += mod(q, 2.0) * 0.004; } /* 잔결이 많은 둘레(튜닝 휠): 결 대신 고른 간격의 가는 선 (형 2026-12-01) */
  if (uBd.x > 0.0) { n = vec3(0.0, 0.0, 1.0); id += (step(uBd.x, vO.z) + step(uBd.y, vO.z) + step(uBd.z, vO.z)) * 0.004; } /* 둥근 단이 많은 부품(누름쇠): 꺾임 대신 정해 둔 높이에서만 고른 선 (형 2026-12-01) */
  if (uQ > 0.5) { vec3 a = abs(n); n = a.x > a.y && a.x > a.z ? vec3(sign(n.x), 0.0, 0.0) : a.y > a.z ? vec3(0.0, sign(n.y), 0.0) : vec3(0.0, 0.0, sign(n.z)); } /* 상자 모양: 면 방향을 축으로 딱 잘라 — 작은 둥근 모서리를 가까이서 봐도 직각 선이 나오게 (형 2026-12-01) */
  o = vec4(n * 0.5 + 0.5, id); }`;
      const ED_VS = `#version 300 es
const vec2 P[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
void main() { gl_Position = vec4(P[gl_VertexID], 0.0, 1.0); }`;
      const BG_FS = `#version 300 es
precision highp float; out vec4 o; void main() { o = vec4(0.168, 0.168, 0.168, 1.0); }`; /* 선만: 바탕색(LP 선만 모드와 같은 색)으로 한 번 덮음 */
      const ED_FS = `#version 300 es
precision highp float; uniform sampler2D uT; uniform float uPx; uniform vec4 uLC; out vec4 o;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy), sz = textureSize(uT, 0); vec4 c0 = texelFetch(uT, p, 0); float e = 0.0; int k = int(uPx);
  float same = 0.0, a1 = -1.0;
  for (int i = 0; i < 4; i++) { ivec2 d = i == 0 ? ivec2(k, 0) : i == 1 ? ivec2(-k, 0) : i == 2 ? ivec2(0, k) : ivec2(0, -k);
    vec4 c1 = texelFetch(uT, clamp(p + d, ivec2(0), sz - 1), 0); if (k > 1 && c0.a > 0.0 && c1.a > 0.0) { d = d / k; c1 = texelFetch(uT, clamp(p + d, ivec2(0), sz - 1), 0); } /* 규칙 (형 2026-12-01): 배경과 맞닿는 바깥 윤곽선만 굵게, 안쪽 선은 전부 1칸 = 가늘게 */ vec4 c2 = texelFetch(uT, clamp(p + 2 * d, ivec2(0), sz - 1), 0);
    if (i == 0) a1 = c1.a; if (abs(c1.a - a1) < 0.002) same += 1.0;
    if (abs(c1.a - c0.a) > 0.002 && !(abs(c2.a - c0.a) < 0.002 && abs(c2.a - c1.a) > 0.002)) e = 1.0; }          // 부품 테두리: 사방 1칸 — 1칸짜리 잡티(옆 칸만 다르고 그 너머는 다시 같음)는 무시
  if (same > 3.5 && abs(a1 - c0.a) > 0.002) discard;                                                              // 나 혼자 다른 한 점 = 잡티 (형 2026-12-01: 돌리면 흰 점)
  for (int i = 0; i < 4; i++) { int kk = i < 2 ? k : 2 * k; ivec2 d = (i == 0 || i == 2) ? ivec2(kk, 0) : ivec2(0, kk); /* 1칸·2칸 둘 다 (한쪽으로만): 좁은 단도 넓은 단도 각도에 따라 선이 사라지지 않게 */                              // 모서리: 한쪽으로 2칸 — 아주 좁은 면을 건너 비교해 점선이 안 생기고 굵기는 테두리와 같게 (형 2026-12-01)
    d = ivec2(sign(vec2(d))) * (i < 2 ? 1 : 2); vec4 c1 = texelFetch(uT, clamp(p + d, ivec2(0), sz - 1), 0); if (c0.a > 0.0 && abs(c1.a - c0.a) <= 0.002 && dot(c0.rgb * 2.0 - 1.0, c1.rgb * 2.0 - 1.0) < 0.8) e = 1.0; } /* 37° 넘게 꺾이면 선 (형 2026-12-01: 누름쇠 허리 단에 선이 안 보임) */
  o = vec4(e);
}`;
      const CMP_FS = `#version 300 es
precision highp float; uniform sampler2D uE; uniform vec4 uLC; out vec4 o;
void main() { ivec2 p = ivec2(gl_FragCoord.xy), sz = textureSize(uE, 0); if (texelFetch(uE, p, 0).r < 0.5) discard; float n = 0.0;
  for (int y = -3; y <= 3; y++) for (int x = -3; x <= 3; x++) n += texelFetch(uE, clamp(p + ivec2(x, y), ivec2(0), sz - 1), 0).r;
  if (n < 5.0) discard; /* 7x7: 가는 선이 한두 칸 끊겨도 이어서 남고, 작은 덩어리(4점 이하)는 버림 (형 2026-12-01: CD 옆 모서리 점선) */ o = uLC; }`; /* 둘째 단계: 둘레 5x5 안에 선 점이 5개 안 되면(혼자 튄 점·작은 덩어리) 버림 — 이어진 선만 남김 (형 2026-12-01: 돌리면 흰 잡티) */
      this._ol = { nd: G.program(gl, STD_VS, ND_FS), ed: G.program(gl, ED_VS, ED_FS), bg: G.program(gl, ED_VS, BG_FS), cmp: G.program(gl, ED_VS, CMP_FS), fbo2: gl.createFramebuffer(), mask: gl.createTexture(), fbo: gl.createFramebuffer(), tex: gl.createTexture(), rb: gl.createRenderbuffer(), w: 0, h: 0, vao: gl.createVertexArray() };
    }
    const O = this._ol;
    if (O.w !== w || O.h !== h) { O.w = w; O.h = h;
      gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, O.tex); /* 6번 칸에서 — 3번(그림자)을 덮어쓰지 않게 */ gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.bindRenderbuffer(gl.RENDERBUFFER, O.rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, O.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, O.tex, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, O.rb);
      gl.bindTexture(gl.TEXTURE_2D, O.mask); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, O.fbo2); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, O.mask, 0); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, O.fbo); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    gl.useProgram(O.nd.p); gl.uniformMatrix4fv(O.nd.u.uVP, false, vp);
    list.forEach(([mesh, M, back, grp, fac, fn, bd, thin, q], i) => { gl.uniform1f(O.nd.u.uQ, q ? 1 : 0); if (grp != null) i = grp; gl.uniform1f(O.nd.u.uFac, fac || 0); gl.uniform1f(O.nd.u.uFn, fn ? 1 : 0); gl.uniform3f(O.nd.u.uBd, bd ? bd[0] : 0, bd ? bd[1] : 0, bd ? bd[2] : 0); /* grp: 한 판으로 이어진 부품들은 같은 번호 — 이음매에 선이 안 생기게 */ if (!mesh) return; if (back) { gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(4, 8); } else gl.disable(gl.POLYGON_OFFSET_FILL); /* back: 위에 물건이 앉는 판(누름쇠 밑 CD 등) — 맞닿는 면에서 번호가 섞여 점선이 생기지 않게 살짝 뒤로 */ gl.uniform1f(O.nd.u.uId, thin ? 0.94 + (i % 12) * 0.004 : ((i * 37) % 250 + 5) / 255); /* thin: 0.94 넘는 번호 = 가는 선으로 그릴 작은 부품 */ gl.uniformMatrix4fv(O.nd.u.uM, false, M); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count); });
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, O.fbo2); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.BLEND); /* 1단계: 선 자리 표시 */
    gl.useProgram(O.ed.p); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, O.tex); gl.uniform1i(O.ed.u.uT, 6); gl.uniform1f(O.ed.u.uPx, Math.max(1, Math.round(w / Math.max(1, c.clientWidth) * 0.8))); gl.bindVertexArray(O.vao); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    if (mode === 2 && wipe) { gl.disable(gl.BLEND); gl.useProgram(O.bg.p); gl.bindVertexArray(O.vao); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.BLEND); } /* 선만 (형 2026-12-01): 화면·앨범 그림·불빛까지 다 지우고 선만 남김 */
    gl.useProgram(O.cmp.p); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, O.mask); gl.uniform1i(O.cmp.u.uE, 6); if (mode === 2) gl.uniform4f(O.cmp.u.uLC, 0.92, 0.92, 0.90, 0.95); else gl.uniform4f(O.cmp.u.uLC, 0.03, 0.03, 0.035, 0.9); /* 2단계: 이어진 선만 그림 · 선만 = 흰 선 */
    gl.bindVertexArray(O.vao); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.activeTexture(gl.TEXTURE3);
  }
  /* 무드 방 (형 12/12): 앰프·스피커·스탠드·선. LP는 st.model로, CD·TAPE는 st.room = { key, fz 바닥, box 몸통 상자, by 뒷면, out [[x,z] L,R] 출력 단자, pw [x,z] 전원, noAmp } 로 부름 */
  _roomItems(items, st) { const PM = window.__phM || {}, PV = this.canvas.clientWidth < this.canvas.clientHeight, PQ = st.model === 'compact' ? (PV ? PH_LAMP4P[st.lampT] || PH_LAMP4P.wood : (window.__phT4 || PH_LAMP4)[st.lampT] || PH_LAMP4.wood) : ((window.__phT || PH_LAMP)[st.lampT] || PH_LAMP.wood)[PV ? 0 : 1], PB = { vintage: [FLOOR_Z - 0.0325, [-0.2137, VF, -0.11, 0.2907, 0.200, -0.028]], dj: [FLOOR_Z, [-0.185, LP1F, -0.095, 0.270, 0.190, -0.024]], compact: [FLOOR_Z + CP_DROP, [CPB.x0, CPB.y0, CPB.z0, CPB.x1, CPB.y1, CPB.z1]], slim: [SLIM.FLOOR, [SLIM.X0, SLIM.Y0, SLIM.Z0, SLIM.X1, SLIM.Y1, SLIM.Z1]] }[st.model] || [FLOOR_Z + MD, [-0.185, LP1F, -0.095, 0.270, 0.190, -0.024]] /* 폰 무드: LP 1~4 바닥 높이·몸통 상자 (형 12/13 'LP 다른 기기도 적용') — 앰프·스탠드는 LP 1에서 정한 간격을 그대로, 몸통 크기만큼만 옮김 */, RM = st.room ? (st.amp.ph ? (() => { const B = st.room.box, Q = st.room.key === 'cd3' ? (window.__phT3 || [0.595, 0.60, 0.22] /* 형 12/13 'CD3 조명 85%로' (전 0.70) */) : /^tape/.test(st.room.key) ? (() => { const T = ({ ...{ tape1P: [1.10, 0.62, 0.30], tape1L: [0.95, 0.78, 0.06], tape2P: [1.00, 0.43, 0.30], tape2L: [0.90, 0.92, 0.06] } /* 형 12/13 사진 셋: TAPE 1 가로 조금 왼쪽(0.84→0.78) · TAPE 2 세로 왼쪽(0.60→0.43) · TAPE 2 가로 약간 오른쪽(0.84→0.92) */ /* 형 12/13 '테이프 가로형은 둘 다 오른쪽에 조명': 가로는 기기 오른쪽 옆 살짝 뒤 (전 tape1L 0.62·0.26, tape2L 0.60·0.28) */, ...(window.__phTT || {}) })[st.room.key + (PV ? 'P' : 'L')] || [PQ[0] * 0.8, PQ[1], PQ[2]]; return [T[0] * PQ[0] / (PV ? 1.15 : 0.88), T[1], T[2]]; })() /* 책상 스탠드 기준 크기 → 다른 스탠드는 그 비율대로, 자리는 기기 오른쪽 뒤 */ /* 형 12/13 '다음 tape': TAPE 무드 스탠드 자리 */ : st.room.key === 'cd2' && !PV ? (window.__phT2 || [PQ[0], PQ[1] + 0.555, -0.02]) /* 형 12/13 'CD 2 가로는 기기가 길어 뒤에 못 놓음 → 조명을 앰프 오른쪽 옆으로' */ : PQ /* CD 3은 손바닥만 한 휴대용: 스탠드를 작게, 뒤 왼쪽 */; return { ...st.room, key: 'ph_' + st.room.key, ph: true, noSpk: true, nc: true, out: null, pw: null /* 형 12/13 'CD 아이폰용은 뒤에 선 없애줘': 앰프 잇는 RCA·전원선 없음 */, at: G.T((PM.ip || [0.415])[0] + B[3] - 0.270 + (window.__cdAx ?? 0.02), (PM.ip || [0, PH_AY])[1] + B[1] + 0.190, st.room.fz), lx: Q[1] + B[3] - 0.270 - (B[0] + 0.185), ly: Q[2] + B[4] - 0.190, lk: Q[0] }; })() /* 형 12/13 'CD도 적용해줘': 아이폰 CD 무드도 LP와 같은 짜임 — 스피커·뒤 선 없이, 앰프는 기기 앞줄, 스탠드는 PH_LAMP 자리 */ : st.room) : (st.amp.ph ? { key: 'ph_' + st.model, ph: true, fz: PB[0], box: PB[1], noAmp: st.model === 'compact' /* LP 4는 휴대용: PC처럼 스탠드만 */, noSpk: true, at: G.T((PM.ip || [0.415])[0] + PB[1][3] - 0.270, (PM.ip || [0, PH_AY])[1] + PB[1][1] + 0.190, PB[0]) /* 턴테이블과 앞줄 맞춤 (형 12/13 '기기 앞줄로 맞춰') */, nc: true /* 뒤쪽 선 없음 (형 12/13 '여기선 뒤에 선 연결하지 말자, 지저분해') */, lx: PQ[1] + PB[1][3] - 0.270 - (PB[1][0] + 0.185), ly: PQ[2] + PB[1][4] - 0.190, lk: PQ[0] /* 형 12/13 '조금만 왼쪽 그리고 뒤로' (전: 0.517, 0.226) · 스탠드: 톤암 추 왼쪽 — 받침의 전원 단추가 추에 안 가리는 데까지만 오른쪽 (형 12/13 '조명이 오른쪽으로 와야' → '전원버튼이 가린다, 너무 옮겼어' → '버튼이 기기랑 가까우니 약간만 뒤로') */ }   /* 아이폰 무드 (형 12/12 '세로부터'): 기기 + 바로 뒤 스탠드 하나, 12/13 '허전한게' → 형이 B(진공관 앰프)를 고름. 스피커·재킷 없음 */ : st.model === 'compact' ? { key: 'lp4', fz: FLOOR_Z + CP_DROP, box: [CPB.x0, CPB.y0, CPB.z0, CPB.x1, CPB.y1, CPB.z1], noAmp: true, noSpk: true } : null) /* 형 12/12 'LP 4도 휴대용이니 스피커·앰프 빼야': 스탠드 + 재킷만 */, I = G.ident();
      const fz = RM ? RM.fz : st.model === 'slim' ? SLIM.FLOOR : st.model === 'vintage' ? FLOOR_Z - 0.0325 : st.model === 'compact' ? FLOOR_Z + CP_DROP : st.model === 'dj' ? FLOOR_Z : FLOOR_Z + MD, g = Math.max(0, Math.min(1, st.amp.g || 0)), vol = st.amp.vol == null ? 0.5 : st.amp.vol;
      this._fz = fz;
      const AX = { vintage: 0.2907, compact: 0.250, slim: SLIM.X1 }[st.model] || 0.270, A = RM && RM.at ? RM.at : RM ? G.T(RM.box[3] + 0.040 + 0.130, RM.box[1] + 0.180, fz) : G.T(AX + 0.040 + 0.130 + ((window.__ampOff || [0, 0])[0]), -0.010 + (st.model === 'slim' ? SL_BACK : 0) + ((window.__ampOff || [0, 0])[1]) /* 가까이 보기 시험에서만 */, fz), AMP = !(RM && RM.noAmp), SA = AMP && st.amp.t === 'solid' ? (this._solidS = this._solidS || new SolidAmp(this.gl, STD_VS)) : AMP && st.amp.t === 'modern' ? (this._solidM = this._solidM || new ModernAmp(this.gl, STD_VS)) : null; this._solid = SA || this._solid; this._ampM = AMP ? A : null; this._solidOn = !!SA; /* 요즘 앰프 (형 12/13) = 인티앰프와 같은 자리·같은 방식 */   /* 형 12/12 '비스듬히 놓는 경우 없어, 더 가깝게': LP와 나란히, 오른쪽 끝에서 4cm */
      { const tk = (st.amp.tk || 'w300') + '+' + (st.amp.pk || 'at'); if (tk !== this._ampKey) { this._ampWant = tk; if (this._ampSets[tk]) this._ampSet(tk); else if (AMP && !SA && this._ampPick && !(this._ampBad && this._ampBad[tk])) this._ampPick(tk); } }   /* 관 바꿈: 읽는 동안은 먼저 관 그대로 */
      if (AMP && !SA && this.ampG.tubes) { const tw = (x, y, z) => [A[0] * x + A[4] * y + A[8] * z + A[12], A[1] * x + A[5] * y + A[9] * z + A[13], A[2] * x + A[6] * y + A[10] * z + A[14]];   /* 번짐 자리 (화면에서 부드럽게 퍼지는 빛): 필라멘트 아래 · 판 가운데 */
        this.ampSpots = this.ampG.tubes.flatMap((t) => { const h = t.z1 - t.z0; if (t.spots) return t.spots.map(([f, kk], i) => ({ p: tw(t.x, t.y, t.z0 + h * f), r: t.r * (i ? 1.1 : 1), k: kk })); return [{ p: tw(t.x, t.y, t.z0 + h * (t.big ? 0.42 : 0.16)), r: t.r, k: t.big ? 0.17 : 0.10 }, { p: tw(t.x, t.y, t.z0 + h * (t.big ? 0.90 : 0.45)), r: t.r * 1.2, k: t.big ? 0.15 : 0.04 }];   /* 형 12/12: 300B 빛은 운모 띠 높이 (아래·위) */ }); }
      const Ry = (a) => { const r = G.ident(), c = Math.cos(a), sn = Math.sin(a); r[0] = c; r[2] = -sn; r[8] = sn; r[10] = c; return r; }, [vx, vz] = this.ampG.vc, VK = G.chain(A, G.T(vx, 0, vz), Ry(-2.4 + vol * 4.8), G.T(-vx, 0, -vz));
      const ri0 = items.length;
      if (SA) items.push(...SA.items(A, st, g, vol, Ry));
      for (const q of AMP && !SA ? this.ampG.groups : []) { if (q.c === 'glass' || q.c === 'fade') continue; const c = q.mat.col, met = q.mat.metal, bright = (c[0] + c[1] + c[2]) / 3;
        if (q.mat.name === 'Heater pre') items.push([q.mesh, A, [0.05, 0.015, 0.005], 0.6, 0, 0, [0.62 * g, 0.105 * g, 0.008 * g]]);   /* 초단관 히터: 끝만 은은한 주황 점 */
        else if (q.c === 'heat') items.push([q.mesh, A, [0.10, 0.03, 0.01], 0.6, 0, 0, [6.0 * g, 1.9 * g, 0.35 * g]]);
        else if (/aluminum|anodized/i.test(q.mat.name)) items.push([q.mesh, q.c === 'vol' ? VK : A, BLACK, 0.62, 0, 33, [0, 0, 0], [PM.ab == null ? 0.10 : PM.ab, PM.al == null ? 0.30 : PM.al]]);   /* 형 12/12 'LP 기기 검은색과 같은 마감', 12/13 폰·PC 모두: 33 = 관 불빛에 갈색으로 뜨지 않게 */   /* 형 12/12 '앞판 블랙, 금속 검정도 무광 — 진공관 불빛만 눈에 띄게': 앞판·손잡이·몸통 모두 무광 검정 */
        else if (q.mat.name === 'Plate mesh') items.push([q.mesh, A, [0.40, 0.41, 0.44], 0.42, 1, 27, [0.42 * g, 0.095 * g, 0.007 * g], [0.5, 0.9]]);   /* 그물판: 구멍으로 필라멘트 빛 */
        else if (q.mat.name === 'Base silver' && this._ampTk === 'kt') items.push([q.mesh, A, [0.86, 0.87, 0.90], 0.14, 1, 34, [0.006, 0.006, 0.0065], [3.0, 1.0]]);   /* 제네렉스 니켈 통: 반짝이는 은색 (형 사진) */
        else if (q.mat.name === 'Getter smoke') items.push([q.mesh, A, [0.30, 0.30, 0.32], 0.12, 1, 34, [0.003, 0.003, 0.0032], [1.2, 0.8]]);   /* 제네렉스 윗막: 연기빛 짙은 은색 */
        else if (q.mat.name === 'Base silver') items.push([q.mesh, A, [0.30, 0.30, 0.32], 0.40, 1, 0, [0.006, 0.006, 0.0065], [0.2, 0.7]]);   /* 밤에는 은색도 어둡게 (형 12/12) */
        else if (q.mat.name === 'Base red') items.push([q.mesh, A, [0.020, 0.0105, 0.0078] /* 형 12/22 '살구색으로 보이는데 브라운' → 더 짙게 */ /* 형 12/22 '보통 브라운 계열은 이런 채도 낮은 브라운' (6L6GC 사진 #745058 근처): 전 r34 [0.17,0.004,0.008]·나머지 [0.050,0.0070,0.0062] */, 0.30, 0, 0, [0.004, 0.0019, 0.0017], [0.5, 0.8]]);
        else if (q.mat.name === 'Base brown') items.push([q.mesh, A, [0.020, 0.0105, 0.0078], 0.38, 0, 0, [0.0016, 0.0008, 0.0006], [0.4, 0.8]]);   /* KT88 제네렉스 갈색 베이클라이트 테 (형 12/22 사진 #936256, '살구색 말고 브라운') */
        else if (q.mat.name === 'Ink gold') items.push([q.mesh, A, [0.55, 0.40, 0.13], 0.40, 1, 0, [0.060, 0.044, 0.014], [0.5, 0.8]]);   /* 제네렉스 금색 사자 인쇄: 어두운 방에서도 보이게 */
        else if (q.mat.name === 'Pre silver') items.push([q.mesh, A, [0.90, 0.91, 0.94], 0.14, 1, 34, [0.006, 0.006, 0.0065], [3.0, 1.0]]);   /* Sylvania 금속통 = 위 은막과 같은 재질 (형 12/22) */
        else if (q.mat.name === 'Pre grey') items.push([q.mesh, A, [0.40, 0.41, 0.42], 0.30, 1, 34, [0.010, 0.010, 0.0105], [3.0, 1.0]]);   /* 텅솔 6SN7 은회색 판 (형 12/22 사진) */
        else if (/^Pre (nickel|gold|lead|shield)$/.test(q.mat.name)) items.push([q.mesh, A, c, q.mat.rough, 1, 0, [c[0] * 0.022, c[1] * 0.022, c[2] * 0.023], [0.45, 0.6]]);   /* 초단관 속 금속: 어두운 방에서도 은빛·금빛이 남게 */
        else if (q.mat.name === 'Pre red') items.push([q.mesh, A, [0.075, 0.0085, 0.0090] /* 형 12/22 'RCA 레드베이스는 찐한 빨간 립스틱 색' (사진 #96312f) — 브라운은 EL34·KT88만. RCA 레드베이스 (형 12/22 '적색에 갈색이 좀 들어 있는 어두운' → '채도 낮은 브라운') */, 0.32, 0, 0, [0.004, 0.0019, 0.0017], [0.4, 0.8]]);
        else if (/^Pre /.test(q.mat.name)) items.push([q.mesh, A, q.mat.name === 'Pre mica' ? [0.060, 0.056, 0.048] : c, q.mat.rough, 0, 29, q.mat.name === 'Pre mica' ? [0.0015, 0.0014, 0.0011] : (q.mat.name === 'Pre ink' ? [0.115, 0.112, 0.104] : [c[0] * 0.03, c[1] * 0.03, c[2] * 0.03]), [0.3, 0.7]]);
        else if (q.mat.name === 'Plate hole' && this._ampTk === 'kt') items.push([q.mesh, A, [0.02, 0.01, 0.006], 0.6, 0, 0, [0.16 * g, 0.030 * g, 0.002 * g], [0.2, 0.2]]);   /* KT88 둥근 구멍 셋: 속 히터 빛 */
        else if (q.mat.name === 'Plate hole' && this._ampTk === 'r34') items.push([q.mesh, A, [0.02, 0.01, 0.006], 0.6, 0, 0, [0.42 * g, 0.075 * g, 0.005 * g], [0.2, 0.2]]);   /* 판의 작은 창: 속 히터 빛이 새어 나옴 (형 사진) */
        else if (q.mat.name === 'Plate graphite' && this._ampTk === 'w300') items.push([q.mesh, A, [0.016, 0.016, 0.018], 0.55, 0, 29, [0.0012, 0.0012, 0.0013], [0.25, 0.6]]);   /* 형 12/17 '300B 1안 플레이트 검은색으로, 조명 때문에 잘 안 보여': 회색 판 → 무광 검정 */
        else if (/^(Plate graphite|Getter pan|Stem dark|Plate hole)$/.test(q.mat.name) && this._ampTk !== 'w300') items.push([q.mesh, A, [c[0], c[1], c[2]], q.mat.rough, 0, 29, [0.004, 0.004, 0.0045], [0.3, 0.7]]);
        else if (q.mat.name === 'Mica edge') items.push([q.mesh, A, [0.060, 0.050, 0.036], 0.6, 0, 29, [0.0015, 0.0012, 0.0008], [0.1, 0.4]]);   /* 운모 테두리: 흰 고리로 튀던 것 → 어두운 호박색 */
        else if (q.mat.name === 'Getter' && this._ampTk === 'w300') items.push([q.mesh, A, [0.20, 0.20, 0.21], 0.20, 1, 34, [0.0015, 0.0015, 0.0016], [0.4, 0.4]]);
        else if (q.mat.name === 'Bakelite') items.push([q.mesh, A, [0.0035, 0.0035, 0.0038], 0.45, 0, 33, [0, 0, 0], [0.012, 0.22]]);   /* 형 12/13 '까만색일 텐데 허옇게 보임': 받침이 제 관 불빛을 받아 갈색으로 떴음 → 앰프 몸통처럼 검정, 불빛은 거의 안 받음 */
        else if (q.mat.name === 'Getter chrome') items.push([q.mesh, A, [0.72, 0.73, 0.77], 0.16, 1, 34, [0.006, 0.006, 0.0065], [0.6, 0.6]]);   /* 형 12/12 '크롬도 빛이 안 들어와 시커먼 건 아냐': 어두운 방에서도 은빛이 살게 */
        else items.push([q.mesh, q.c === 'vol' ? VK : A, [c[0], c[1], c[2]], Math.max(0.12, q.mat.rough), met > 0.5 ? 1 : 0, 0, met > 0.5 && bright > 0.3 ? [0.06, 0.06, 0.065] : [0.01, 0.01, 0.011], met > 0.5 && bright > 0.3 ? [1.0, 0.8, 1] : [0.6, 0.5]]); }
      this._reflI = AMP && !SA ? items.slice(ri0) : null;   /* 윗판 유리에 비칠 것들 (앰프 + 아래에서 오른쪽 스피커) */
      const R = this.ampG.rear; if (R && AMP) items.push([R.red, A, [0.30, 0.012, 0.010], 0.35, 0, 0, [0, 0, 0], null], [R.blk, A, [0.014, 0.014, 0.015], 0.35, 0, 0, [0, 0, 0], null], [R.gold, A, [0.83, 0.64, 0.33], 0.28, 1, 0, [0, 0, 0], null], [R.hole, A, [0.004, 0.004, 0.004], 0.9, 0, 0, [0, 0, 0], null], [R.inlet, A, [0.008, 0.008, 0.009], 0.7, 0, 0, [0, 0, 0], null], ...(RM && RM.nc ? [] : [[R.plug, A, [0.012, 0.012, 0.013], 0.5, 0, 0, [0, 0, 0], null], [R.cord, A, [0.020, 0.020, 0.022], 0.38, 0, 22, [0, 0, 0], [0.3, 0.8]]])   /* 앰프 전원: 굵은 반광 검정 고무 */, [R.jack, A, [0.78, 0.62, 0.34], 0.5, 0.6, 0, [0, 0, 0], [0.3, 1.6]], [R.jw, A, [0.80, 0.80, 0.78], 0.5, 0, 0, [0, 0, 0], [0.2, 1.0]], [R.jr, A, [0.60, 0.05, 0.04], 0.5, 0, 0, [0, 0, 0], [0.2, 1.0]], [R.jh, A, [0.006, 0.006, 0.006], 0.9, 0, 0, [0, 0, 0], null]);
      this._ampO = [99, 99, 0]; if (RM) this._deckB = RM.box;
      if (AMP && this.ampG.tubes) { const T2 = this.ampG.tubes.filter((t) => t.big), cx = T2.reduce((a, t) => a + t.x, 0) / T2.length, cy = T2.reduce((a, t) => a + t.y, 0) / T2.length, cz = T2.reduce((a, t) => a + t.z0 + (t.z1 - t.z0) * 0.62, 0) / T2.length;   /* 관 불빛이 주변(LP 기기·판·앰프 윗판)에 비침 */
        this._ampL = [A[0] * cx + A[4] * cy + A[8] * cz + A[12], A[1] * cx + A[5] * cy + A[9] * cz + A[13], A[2] * cx + A[6] * cy + A[10] * cz + A[14], SA ? 0 : g * (this._ampTk === 'r34' ? 0.34 /* 형 12/13 '너무 빨개서 폭발할 것 같아' */ : /^(k34|l6|kt)$/.test(this._ampTk) ? 0.45 : 0.62 /* 형 사진 밝기 */)]; this._ampO = [A[12], A[13], A[14]];
        if (!RM) this._deckB = st.model === 'slim' ? [SLIM.X0, SLIM.Y0, SLIM.Z0, SLIM.X1, SLIM.Y1, SLIM.Z1] : st.model === 'vintage' ? [-0.2137, VF, -0.11, 0.2907, 0.200, -0.028] : st.model === 'compact' ? [CPB.x0, CPB.y0, CPB.z0, CPB.x1, CPB.y1, CPB.z1] : [-0.185, LP1F, -0.095, 0.270, 0.190, -0.024]; }   /* 관 불빛 그림자용 LP 몸통 상자 */
      /* 무드 방 (형 12/12 위에서 본 배치 그림): 왼쪽 끝 스피커 · 그 오른쪽 뒤 탁상 조명 · LP · 앰프 · 오른쪽 끝 스피커 — 스피커는 하베스 같은 체리목 북셸프, 조명은 리넨 원통 갓 + 나무 받침 */
      { const D0 = this._deckB || [-0.185, -0.190, -0.095, 0.270, 0.190, -0.024], E = this.ampG.ext || [-0.14, 0.14, -0.15, 0.18], key = (RM ? RM.key : st.model) + '|' + A[12];
        if (!this._room) { const gl = this.gl, mk = (l) => G.mesh(gl, G.merge(...l)), mv = (d, x, y, z) => { const o = new Float32Array(d); for (let i = 0; i < o.length; i += 6) { o[i] += x; o[i + 1] += y; o[i + 2] += z; } return o; };
          const fy = (d, x, y, z) => { const o = new Float32Array(d.length); for (let i = 0; i < d.length; i += 6) { o[i] = d[i] + x; o[i + 1] = -d[i + 2] + y; o[i + 2] = d[i + 1] + z; o[i + 3] = d[i + 3]; o[i + 4] = -d[i + 5]; o[i + 5] = d[i + 4]; } return o; };   /* z축(앞으로 튀어나옴) → -y(보는 쪽) */
          const W = 0.205, Dp = 0.27, H = 0.33, fr = 0.0055, rc = 0.004, wood = [], dark = [], cone = [], brass = [], rear = [], cup = [], lab = [];
          { const PD = 0.0725, t = 0.0018, R = 0.031, cx = 0, cz0 = 0.236; const FD = 0.030; wood.push(G.box(-W / 2, rc + FD, 0, W / 2, Dp - PD, H), G.box(-W / 2, rc, 0, -W / 2 + fr, rc + FD, H), G.box(W / 2 - fr, rc, 0, W / 2, rc + FD, H), G.box(-W / 2, rc, 0, W / 2, rc + FD, fr), G.box(-W / 2, rc, H - fr, W / 2, rc + FD, H) /* 앞판 뒤 3cm는 비움 — 콘·트위터가 판 뒤에 숨어 있었음 (12/12) */, G.box(-W / 2, Dp - PD, 0, -W / 2 + t, Dp, H), G.box(W / 2 - t, Dp - PD, 0, W / 2, Dp, H), G.box(-W / 2, Dp - PD, 0, W / 2, Dp, t), G.box(-W / 2, Dp - PD, H - t, W / 2, Dp, H));   /* 형 12/12 '덕트 구멍 뚫어, 안쪽까지 이어지는 구멍': 몸통 뒤쪽은 속이 빈 껍데기 + 구멍 난 뒤판 */
            wood.push(G.box(-W / 2, Dp - t, 0, cx - R, Dp, H), G.box(cx + R, Dp - t, 0, W / 2, Dp, H), G.box(cx - R, Dp - t, 0, cx + R, Dp, 0.0345), G.box(cx - R, Dp - t, 0.1115, cx + R, Dp, cz0 - R) /* 사이는 단자함 구멍 */, G.box(cx - R, Dp - t, cz0 + R, cx + R, Dp, H));
            { const o = [], n = 64, sq = (a) => { const c = Math.cos(a), s2 = Math.sin(a), k = R / Math.max(Math.abs(c), Math.abs(s2)); return [cx + c * k, cz0 + s2 * k]; };
              for (let i = 0; i < n; i++) { const a0 = Math.PI / 4 + 2 * Math.PI * i / n, a1 = Math.PI / 4 + 2 * Math.PI * (i + 1) / n, p0 = [cx + R * Math.cos(a0), cz0 + R * Math.sin(a0)], p1 = [cx + R * Math.cos(a1), cz0 + R * Math.sin(a1)], q0 = sq(a0), q1 = sq(a1), V = (p) => [p[0], Dp, p[1], 0, 1, 0];
                for (const tri of [[p0, q0, q1], [p0, q1, p1], [p0, q1, q0], [p0, p1, q1]]) for (const p of tri) o.push(...V(p)); }
              wood.push(new Float32Array(o)); } }   /* 구멍 둘레 (네모 → 원) */
          wood.push(G.box(-W / 2, 0, 0, -W / 2 + fr, rc, H), G.box(W / 2 - fr, 0, 0, W / 2, rc, H), G.box(-W / 2, 0, 0, W / 2, rc, fr), G.box(-W / 2, 0, H - fr, W / 2, rc, H));   /* 앞 테두리 (판이 살짝 들어감) */
          const tzH = 0.238, wzH = 0.098, XF = W / 2 - fr, fb = (x0, z0, x1, z1) => G.box(x0, rc - 0.0006, z0, x1, rc, z1), holeP = (cz, R, q) => { const o = [], n = 96, sq = (a) => { const c = Math.cos(a), s = Math.sin(a), k = q / Math.max(Math.abs(c), Math.abs(s)); return [c * k, cz + s * k]; };
            for (let i = 0; i < n; i++) { const a0 = Math.PI / 4 + 2 * Math.PI * i / n, a1 = Math.PI / 4 + 2 * Math.PI * (i + 1) / n, p0 = [R * Math.cos(a0), cz + R * Math.sin(a0)], p1 = [R * Math.cos(a1), cz + R * Math.sin(a1)], q0 = sq(a0), q1 = sq(a1); for (const p of [p0, q0, q1, p0, q1, p1]) o.push(p[0], rc - 0.0006, p[1], 0, -1, 0); } return new Float32Array(o); };
          wood.push(holeP(wzH, 0.0765, 0.0790), holeP(tzH, 0.0300, 0.0400), fb(-XF, fr, XF, wzH - 0.0790), fb(-XF, wzH - 0.0790, -0.0790, wzH + 0.0790), fb(0.0790, wzH - 0.0790, XF, wzH + 0.0790), fb(-XF, wzH + 0.0790, XF, tzH - 0.0400), fb(-XF, tzH - 0.0400, -0.0400, tzH + 0.0400), fb(0.0400, tzH - 0.0400, XF, tzH + 0.0400), fb(-XF, tzH + 0.0400, XF, H - fr));   /* 형 12/12 '앞면 검은색 말고 같은 나무 마감 — 우퍼·트위터랑 이질감': 앞판도 통과 같은 나무 */
          const tz = 0.238, wz = 0.098;
          /* 트위터 = 스캔스픽 실크돔 (형 12/12 사진): 검은 판에 뚫은 자리 여덟(바깥 넷 설치 나사, 안쪽 넷 납작 나사 — 모두 판에 묻힘), 얕은 나팔 → 엣지 → 솟은 실크돔 */
          const felt = [], horn = [], tscr = [], silk = [], sl = (pts, seg) => {   /* 매끈한 회전체: 이웃 면과 법선을 이어 각이 안 보이게 */
            const n = pts.map((p, k) => { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }), o = [];
            for (let k = 0; k + 1 < pts.length; k++) for (let i = 0; i < seg; i++) { const V = (q, t) => { const a = t / seg * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); return [pts[q][0] * c, pts[q][0] * s, pts[q][1], n[q][0] * c, n[q][0] * s, n[q][1]]; }; o.push(...V(k, i), ...V(k, i + 1), ...V(k + 1, i + 1), ...V(k, i), ...V(k + 1, i + 1), ...V(k + 1, i)); }
            return new Float32Array(o); };
          const drv = (PZ, dz) => { const put = (l, d, x = 0, z = 0) => l.push(fy(d, x, rc, dz + z)), o = [], P = (r, a) => [r * Math.cos(a), r * Math.sin(a), PZ, 0, 0, 1], quad = (A, B, C, D) => o.push(...A, ...B, ...C, ...A, ...C, ...D);
            const ring = (r0, r1, a0, a1, n) => { for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n; quad(P(r0, a), P(r1, a), P(r1, b), P(r0, b)); } };
            const band = (rh, q, R, N = 4, big = R > 0.0035) => { const w = q / rh, T = 2 * Math.PI / N; for (let k = 0; k < N; k++) { const c = T / 2 + k * T; ring(rh - q, rh + q, c + w, c + T - w, 24);   /* 나사 구멍 사이 판 */
              for (let i = 0; i < 32; i++) { const E = (t, hole) => { const C = Math.cos(t), S = Math.sin(t), m = hole ? R / q : 1 / Math.max(Math.abs(C), Math.abs(S)); if (hole) { const x = rh + R * C, y = R * S; return P(Math.hypot(x, y), c + Math.atan2(y, x)); } return P(rh + q * C * m, c + w * S * m); }, t0 = Math.PI / 4 + i * Math.PI / 16, t1 = t0 + Math.PI / 16; quad(E(t0, 1), E(t0, 0), E(t1, 0), E(t1, 1)); }
              const x = rh * Math.cos(c), z = rh * Math.sin(c);
              put(felt, G.lathe([[R, PZ], [R, 0.0009]], 32), x, z); put(tscr, G.lathe([[R, 0.0009], [0, 0.0009]], 24), x, z);
              if (big) put(tscr, G.lathe([[0.0033, 0.0009], [0.0033, 0.0026], [0.0029, 0.0030], [0.0016, 0.0030], [0.0016, 0.0014], [0, 0.0014]], 24), x, z);   /* 설치 나사: 판보다 안쪽 */
              else put(tscr, G.lathe([[0.00235, 0.0009], [0.00235, 0.0032], [0.0022, 0.0034], [0.0007, 0.0034], [0.0007, 0.0020], [0, 0.0020]], 24), x, z); } };   /* 안쪽 납작 나사 */
            return { put, ring, band, done: () => put(felt, new Float32Array(o)) }; };
          { const PZ = 0.0036, { put, ring, band, done } = drv(PZ, tz);
            ring(0.0222, 0.0254, 0, 2 * Math.PI, 96); band(0.0284, 0.0030, 0.0026); ring(0.0314, 0.0372, 0, 2 * Math.PI, 96); band(0.0418, 0.0046, 0.0038); ring(0.0464, 0.0482, 0, 2 * Math.PI, 96); done();
            put(felt, sl([[0.0490, 0], [0.0490, 0.0014], [0.0490, 0.0028], [0.0488, 0.0033], [0.0482, 0.0036]], 96));
            const hp = [[0.0222, PZ], [0.0219, 0.0037], [0.0215, 0.0036]]; for (let k = 1; k <= 12; k++) { const t = k / 12; hp.push([0.0215 - 0.0046 * Math.sin(t * Math.PI / 2), 0.0036 - 0.0060 * (1 - Math.cos(t * Math.PI / 2))]); } put(horn, sl(hp, 96));   /* 얕은 나팔 */
            put(horn, G.lathe([[0.0169, -0.0024], [0.0169, -0.0034], [0.0163, -0.0034]], 72));
            { const e = []; for (let k = 0; k <= 10; k++) { const a = Math.PI * k / 10; e.push([0.01505 + 0.00130 * Math.cos(a), -0.0034 + 0.0013 * Math.sin(a)]); } put(silk, sl(e, 72)); }   /* 엣지: 반원으로 불룩 */
            { const h = 0.0078, b = 0.0137, Rs = (b * b + h * h) / (2 * h), am = Math.asin(b / Rs), d = []; for (let k = 0; k <= 18; k++) { const a = am * (1 - k / 18); d.push([Rs * Math.sin(a), -0.0034 + h - Rs + Rs * Math.cos(a)]); } d[18][0] = 0; put(silk, sl(d, 72)); } }   /* 실크돔: 판보다 조금 솟음 */
          /* 우퍼 (형 12/12 사진, '크롬처럼 빛나는 링… 세상에 그런 우퍼는 없어'): 모래결 검은 테 + 묻힌 나사 여섯 · 무광 두툼한 고무 엣지 · 천 짜임 콘 · 같은 재질 돔 캡 */
          const rub = [];
          { const PZ = 0.0040, { put, ring, band, done } = drv(PZ, wz);
            put(felt, sl([[0.0850, 0], [0.0850, 0.0016], [0.0850, 0.0032], [0.0848, 0.0037], [0.0842, 0.0040]], 120)); ring(0.0838, 0.0842, 0, 2 * Math.PI, 120); band(0.0798, 0.0040, 0.0030, 6, true); ring(0.0746, 0.0758, 0, 2 * Math.PI, 120); done();
            put(rub, G.lathe([[0.0746, PZ], [0.0746, 0.0026], [0.0740, 0.0026], [0.0740, 0.0036], [0.0704, 0.0036]], 120));   /* 홈 + 고무 받침 */
            { const e = []; for (let k = 0; k <= 20; k++) { const a = Math.PI * k / 20; e.push([0.0646 + 0.0059 * Math.cos(a), 0.0030 + 0.0062 * Math.sin(a) - 0.0016 * k / 20]); } put(rub, sl(e, 120)); }   /* 엣지 */
            { const e = []; for (let k = 0; k <= 16; k++) { const t = k / 16; e.push([0.0588 - 0.0350 * t, 0.0012 - 0.0195 * Math.pow(t, 0.86)]); } put(cone, sl(e, 120)); }   /* 콘 */
            put(rub, sl([[0.0241, -0.0181], [0.0235, -0.0172], [0.0228, -0.0176]], 96));   /* 캡 둘레 풀 자국 */
            { const h = 0.0125, b = 0.0229, Rs = (b * b + h * h) / (2 * h), am = Math.asin(b / Rs), d = []; for (let k = 0; k <= 20; k++) { const a = am * (1 - k / 20); d.push([Rs * Math.sin(a), -0.0178 + h - Rs + Rs * Math.cos(a)]); } d[20][0] = 0; put(cone, sl(d, 96)); } }   /* 돔 캡 */
          for (const [x, z] of [[-0.082, 0.300], [0.082, 0.300], [-0.082, 0.020], [0.082, 0.020]]) dark.push(fy(G.lathe([[0.0040, 0], [0.0040, 0.0006], [0.0034, 0.0014], [0.0018, 0.0019], [0, 0.0020]], 16), x, rc, z));   /* 검은 둥근머리 나사 */
          const ty = (d, x, y0, z) => { const o = new Float32Array(d.length); for (let i = 0; i < d.length; i += 6) { o[i] = d[i] + x; o[i + 1] = d[i + 2] + y0; o[i + 2] = -d[i + 1] + z; o[i + 3] = d[i + 3]; o[i + 4] = d[i + 5]; o[i + 5] = -d[i + 4]; } return o; };   /* z축 원통을 뒤(+y)로 */
          { const fl = [[0.0322, -0.0015], [0.0324, 0.0012]]; for (let k = 0; k <= 10; k++) { const a = Math.PI / 2 * k / 10; fl.push([0.0318 - 0.0125 * Math.sin(a), 0.0016 - 0.0140 * (1 - Math.cos(a))]); } fl.push([0.0193, -0.070], [0, -0.070]); rear.push(ty(G.lathe(fl, 48), 0, Dp, 0.236)); }   /* 형 12/12 사진(다인오디오 뒷면): 둥글게 말린 나팔 입구 덕트, 무광 검정 */   /* 형 12/12 '뒤에 후면 반사 구멍': 덕트 (나팔 테 + 속 깊은 관) */
          const pr = [], pb = [];
          { const X0 = -0.0375, X1 = 0.0375, Z0 = 0.028, Z1 = 0.118, bw = 0.0065, yb = Dp - 0.0125, yf = Dp + 0.0026; rear.push(G.box(X0, yb, Z0, X1, yf, Z0 + bw), G.box(X0, yb, Z1 - bw, X1, yf, Z1), G.box(X0, yb, Z0, X0 + bw, yf, Z1), G.box(X1 - bw, yb, Z0, X1, yf, Z1));   /* 단자함 테 + 안쪽 벽: 나무를 뚫고 12mm 들어감 */
            cup.push(G.box(X0 + bw, yb - 0.001, Z0 + bw, X1 - bw, yb, Z1 - bw));   /* 바닥 */
            lab.push(G.box(-0.020, yb, 0.090, 0.020, yb + 0.0005, 0.104), G.box(-0.0262, yb, 0.0596, -0.0222, yb + 0.0004, 0.0604), G.box(-0.0246, yb, 0.0580, -0.0238, yb + 0.0004, 0.0620), G.box(0.0222, yb, 0.0596, 0.0262, yb + 0.0004, 0.0604));   /* 이름표 · + · - 표시 */
            for (const [x, z] of [[X0 + 0.0032, Z0 + 0.0032], [X1 - 0.0032, Z0 + 0.0032], [X0 + 0.0032, Z1 - 0.0032], [X1 - 0.0032, Z1 - 0.0032], [X0 + 0.0032, (Z0 + Z1) / 2], [X1 - 0.0032, (Z0 + Z1) / 2]]) rear.push(ty(G.lathe([[0.0021, 0], [0.0021, 0.0004], [0.0015, 0.0009], [0, 0.0010]], 12), x, yf, z));
            for (const [x, plus] of [[0.013, 1], [-0.013, 0]] /* 뒤에서 볼 때 왼쪽(+x)이 빨강 — 본체·앰프와 같게 (형 12/12 '스피커는 반대로 되어 있네') */) { const B = bindPost(); for (const d of B.ins) (plus ? pr : pb).push(ty(d, x, yb, 0.060)); for (const d of B.gold) brass.push(ty(d, x, yb, 0.060)); for (const d of B.hole) cup.push(ty(d, x, yb, 0.060)); } }   /* 단자: 단자함 바닥에 붙음 */
          const L = [], LW = [], LB = [];   /* 조명: 갓(빛남) · 나무 받침·기둥 */
          LW.push(G.lathe([[0, 0], [0.062, 0], [0.065, 0.004], [0.065, 0.016], [0.061, 0.020], [0, 0.020]], 48)); const LC = [G.cyl(0.0115, 0.0115, 0.020, 0.095, 24)];   /* 기둥 */
          const LR = [];   /* 형 12/12 '얇은 종이 같아, 두께 조금': 벽 두께 4mm + 위아래 천을 감아 말아 넣은 테두리(7mm) */
          L.push(G.cyl(0.0920, 0.0920, 0.0865, 0.3735, 96, false), G.cyl(0.0905, 0.0905, 0.0865, 0.3735, 96, false).map((v, i) => (i % 6 >= 3 ? -v : v)));   /* 갓 바깥·안 */
          { const rim = (z, d) => { const p = [[0.0920, z], [0.0922, z + 0.0002 * d], [0.0922, z + 0.0012 * d]]; for (let k = 0; k <= 8; k++) { const a = Math.PI * k / 8; p.push([0.09125 + 0.00095 * Math.cos(a), z + (0.0012 + 0.0008 * Math.sin(a)) * d]); } p.push([0.0903, z + 0.0002 * d], [0.0905, z]); return d > 0 ? p : p.reverse(); };   /* 형 12/12 '두께감이 지나쳐, 살짝만 표나게': 벽 1.5mm, 테두리 2mm */
            LR.push(G.lathe(rim(0.3730, 1), 96), G.lathe(rim(0.0870, -1), 96)); }
          LB.push(G.cyl(0.0125, 0.0125, 0.095, 0.112, 20), G.cyl(0.0140, 0.0140, 0.112, 0.150, 24), G.cylX(0.0022, -0.050, 0.050, 10).map((v, i) => (i % 6 === 2 ? v + 0.118 : v)));   /* 소켓 + 하프 받침대 (가로 막대) */
          const ring = (z) => { const pts = []; for (let k = 0; k <= 48; k++) { const a = k / 48 * Math.PI * 2; pts.push([0.0900 * Math.cos(a), 0.0900 * Math.sin(a), z]); } return G.tube(pts, 0.0012, 6); };
          for (let k = 0; k < 3; k++) { const a = k * 2.0944 + 0.5; LB.push(G.tube([[0.0145 * Math.cos(a), 0.0145 * Math.sin(a), 0.122], [0.089 * Math.cos(a), 0.089 * Math.sin(a), 0.094]], 0.0012, 6)); }   /* 형 12/12 '튀어나오지 않게 안쪽 아래에 심플하게': 갓 아래 고리 + 소켓으로 가는 살 셋 */
          LB.push(ring(0.090));
          const bulb = G.lathe([[0, 0.150], [0.010, 0.152], [0.012, 0.162], [0.026, 0.180], [0.031, 0.197], [0.028, 0.214], [0.018, 0.226], [0, 0.230]], 32);   /* 전구 */
          const led = [fy(G.lathe([[0.0021, 0.0004], [0.0021, 0.0010], [0, 0.0012]], 24), 0, rc, 0.306)];
          /* 북셸프 (형 12/13 '스피커 하나 더: 귀퉁이는 Q Acoustics처럼 둥글게, 우퍼·트위터는 Monitor Audio 참고, 불빛 없음, 패시브'): 모서리가 모두 둥근 통 + 앞판에 접시처럼 파인 자리 + 벌집 오목 자국 은색 콘 + 벌집 그물 트위터. 크기·뒤 단자·덕트 자리는 지금 스피커와 같음 (선·스탠드·그림자 그대로) */
          const BKM = (() => { const r = 0.024, hx = W / 2, hy = Dp / 2, hz = H / 2, cX = hx - r, cY = hy - r, cZ = hz - r, cab = [], cone = [], rb = [], dome = [], gr = [];
            const ax = (c, nm) => { const o = []; for (let k = 6; k > 0; k--) o.push(-(c + r * Math.tan(Math.PI / 4 * k / 6))); for (let k = 0; k <= nm; k++) o.push(-c + 2 * c * k / nm); for (let k = 1; k <= 6; k++) o.push(c + r * Math.tan(Math.PI / 4 * k / 6)); return o; };
            const AX = ax(cX, 8), AY = ax(cY, 10), AZ = ax(cZ, 12), cl = (v, c) => Math.max(-c, Math.min(c, v));
            const Q = (x, y, z) => { const ix = cl(x, cX), iy = cl(y, cY), iz = cl(z, cZ), dx = x - ix, dy = y - iy, dz = z - iz, l = Math.hypot(dx, dy, dz) || 1, nx = dx / l, ny = dy / l, nz = dz / l; return [ix + nx * r, iy + ny * r + hy, iz + nz * r + hz, nx, ny, nz]; };   /* 상자 겉면 점 → 안쪽 상자 + 반지름 r 공 (둥근 모서리) */
            const face = (A, B, f, skip) => { const o = []; for (let i = 0; i + 1 < A.length; i++) for (let j = 0; j + 1 < B.length; j++) { if (skip && skip(A[i], A[i + 1], B[j], B[j + 1])) continue; const q = [f(A[i], B[j]), f(A[i + 1], B[j]), f(A[i + 1], B[j + 1]), f(A[i], B[j + 1])], e1 = [0, 1, 2].map((t) => q[1][t] - q[0][t]), e2 = [0, 1, 2].map((t) => q[2][t] - q[0][t]), cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], fl = cr[0] * (q[0][3] + q[2][3]) + cr[1] * (q[0][4] + q[2][4]) + cr[2] * (q[0][5] + q[2][5]) < 0; for (const k of fl ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) o.push(...q[k]); } return new Float32Array(o); };
            const flat = (a0, a1, b0, b1) => a0 >= -cX - 1e-9 && a1 <= cX + 1e-9 && b0 >= -cZ - 1e-9 && b1 <= cZ + 1e-9;   /* 앞·뒤 평평한 가운데는 따로 (구멍 뚫음) */
            cab.push(face(AY, AZ, (y, z) => Q(hx, y, z)), face(AY, AZ, (y, z) => Q(-hx, y, z)), face(AX, AY, (x, y) => Q(x, y, hz)), face(AX, AY, (x, y) => Q(x, y, -hz)), face(AX, AZ, (x, z) => Q(x, -hy, z), flat), face(AX, AZ, (x, z) => Q(x, hy, z), flat));
            const fq = (x0, z0, x1, z1, y, ny) => { const a = [x0, y, z0, 0, ny, 0], b = [x1, y, z0, 0, ny, 0], c = [x1, y, z1, 0, ny, 0], d = [x0, y, z1, 0, ny, 0]; return new Float32Array(ny < 0 ? [...a, ...b, ...c, ...a, ...c, ...d] : [...a, ...c, ...b, ...a, ...d, ...c]); };
            const rq = (cz, R, q, y, ny) => { const o = [], n = 96, sq = (a) => { const c = Math.cos(a), s2 = Math.sin(a), k = q / Math.max(Math.abs(c), Math.abs(s2)); return [c * k, cz + s2 * k]; }; for (let i = 0; i < n; i++) { const a0 = 2 * Math.PI * i / n, a1 = 2 * Math.PI * (i + 1) / n, p0 = [R * Math.cos(a0), cz + R * Math.sin(a0)], p1 = [R * Math.cos(a1), cz + R * Math.sin(a1)], q0 = sq(a0), q1 = sq(a1); for (const pp of (ny < 0 ? [p0, q0, q1, p0, q1, p1] : [p0, q1, q0, p0, p1, q1])) o.push(pp[0], y, pp[1], 0, ny, 0); } return new Float32Array(o); };   /* 네모 칸 → 둥근 구멍 */
            const wz = 0.098, Qw = 0.070, Rw = 0.066, tz = 0.238, Qt = 0.040, Rt = 0.032, Z0 = r, Z1 = H - r;
            cab.push(fq(-cX, Z0, cX, wz - Qw, 0, -1), fq(-cX, wz - Qw, -Qw, wz + Qw, 0, -1), fq(Qw, wz - Qw, cX, wz + Qw, 0, -1), fq(-cX, wz + Qw, cX, tz - Qt, 0, -1), fq(-cX, tz - Qt, -Qt, tz + Qt, 0, -1), fq(Qt, tz - Qt, cX, tz + Qt, 0, -1), fq(-cX, tz + Qt, cX, Z1, 0, -1), rq(wz, Rw, Qw, 0, -1), rq(tz, Rt, Qt, 0, -1));   /* 앞판 */
            cab.push(fq(-cX, Z0, -0.0375, Z1, Dp, 1), fq(0.0375, Z0, cX, Z1, Dp, 1), fq(-0.0375, Z0, 0.0375, 0.028, Dp, 1), fq(-0.0375, 0.118, 0.0375, 0.205, Dp, 1), fq(-0.0375, 0.267, 0.0375, Z1, Dp, 1), fq(-0.0375, 0.205, -0.031, 0.267, Dp, 1), fq(0.031, 0.205, 0.0375, 0.267, Dp, 1), rq(0.236, 0.031, 0.031, Dp, 1));   /* 뒤판: 단자함·덕트 구멍 (지금 것과 같은 자리) */
            const at = (l, d, z) => l.push(fy(d, 0, 0, z));
            const dimp = (pr, seg, lam) => { const N = pr.length, V = pr.map((_, k) => { const a = pr[Math.max(0, k - 1)], b = pr[Math.min(N - 1, k + 1)], dr = b[0] - a[0], dh = b[1] - a[1], l = Math.hypot(dr, dh) || 1; return [dh / l, -dr / l, dr / l, dh / l]; }); let sm = 0; const S = pr.map((q, k) => (k ? (sm += Math.hypot(q[0] - pr[k - 1][0], q[1] - pr[k - 1][1])) : 0)), o = [];
              const vt = (k, i) => { const [rr, h] = pr[k], a = i / seg * 2 * Math.PI, c = Math.cos(a), s2 = Math.sin(a), [nr, nh, mr, mh] = V[k], nA = Math.max(6, 2 * Math.round(Math.PI * rr / lam)), u = S[k] / lam, v = (i % seg) / seg * nA, K = 2 * Math.PI; let gu = 0, gv = 0;
                for (const [eu, ev] of [[0, 1], [0.866, 0.5], [-0.866, 0.5]]) { const sn = Math.sin(K * (eu * u + ev * v)); gu -= K * eu * sn; gv -= K * ev * sn; }
                const t = 0.028, n = [nr * c - t * (gu * mr * c - gv * s2), nr * s2 - t * (gu * mr * s2 + gv * c), nh - t * gu * mh], l = Math.hypot(n[0], n[1], n[2]); return [rr * c, rr * s2, h, n[0] / l, n[1] / l, n[2] / l]; };   /* 벌집 배열 오목 자국: 모양은 매끈하게 두고 빛 받는 방향(법선)만 기울임 */
              for (let k = 0; k + 1 < N; k++) for (let i = 0; i < seg; i++) o.push(...vt(k, i), ...vt(k, i + 1), ...vt(k + 1, i + 1), ...vt(k, i), ...vt(k + 1, i + 1), ...vt(k + 1, i));
              return new Float32Array(o); };
            /* 우퍼: 통 색 접시 → 얇은 검은 테 → 고무 엣지 → 오목 자국 은색 콘(가운데까지) */
            at(cab, sl([[0.0660, 0], [0.0658, -0.0012], [0.0645, -0.0040], [0.0620, -0.0060], [0.0600, -0.0066]], 120), wz);
            at(rb, sl([[0.0600, -0.0066], [0.0598, -0.0050], [0.0590, -0.0044], [0.0575, -0.0044], [0.0568, -0.0052], [0.0566, -0.0070]], 120), wz);
            { const e = []; for (let k = 0; k <= 16; k++) { const a = Math.PI * k / 16; e.push([0.0515 + 0.0050 * Math.cos(a), -0.0085 + 0.0050 * Math.sin(a)]); } at(rb, sl(e, 120), wz); }
            { const e = []; for (let k = 0; k <= 34; k++) { const t = k / 34; e.push([0.0465 - 0.0365 * t, -0.0090 - 0.0170 * Math.pow(t, 0.8)]); } at(cone, dimp(e, 256, 0.0052), wz); }
            at(cone, sl([[0.0100, -0.0260], [0.0080, -0.0236], [0.0050, -0.0223], [0, -0.0219]], 64), wz);
            /* 트위터: 통 색 접시 → 검은 테 → 금속 돔 → 벌집 그물 (불빛 없음) */
            at(cab, sl([[0.0320, 0], [0.0318, -0.0012], [0.0300, -0.0040], [0.0260, -0.0068], [0.0200, -0.0080]], 96), tz);
            at(rb, sl([[0.0200, -0.0080], [0.0198, -0.0068], [0.0190, -0.0062], [0.0172, -0.0062], [0.0168, -0.0070], [0.0166, -0.0090]], 96), tz);
            { const h = 0.0075, b = 0.0150, Rs = (b * b + h * h) / (2 * h), am = Math.asin(b / Rs), d = []; for (let k = 0; k <= 18; k++) { const a = am * (1 - k / 18); d.push([Rs * Math.sin(a), -0.0090 + h - Rs + Rs * Math.cos(a)]); } d[18][0] = 0; at(dome, sl(d, 72), tz); }
            { const sd = 0.0011, RG = 0.0158, hg = (x, y) => -0.0085 + 0.0090 * Math.sqrt(Math.max(0, 1 - (x * x + y * y) / (0.0162 * 0.0162))), seen = new Set();
              for (let i = -12; i <= 12; i++) for (let j = -10; j <= 10; j++) { const cx = i * 1.5 * sd, cy = (j + (i & 1) / 2) * 1.7321 * sd;
                for (let k = 0; k < 6; k++) { const a0 = Math.PI / 3 * k, a1 = a0 + Math.PI / 3, p0 = [cx + sd * Math.cos(a0), cy + sd * Math.sin(a0)], p1 = [cx + sd * Math.cos(a1), cy + sd * Math.sin(a1)]; if (Math.hypot(...p0) > RG || Math.hypot(...p1) > RG) continue;
                  const key = [p0, p1].map((q) => q.map((v) => Math.round(v * 1e5)).join(',')).sort().join('|'); if (seen.has(key)) continue; seen.add(key);
                  const m = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2]; gr.push(G.tube([p0, m, p1].map((q) => [q[0], q[1], hg(q[0], q[1])]), 0.00019, 4)); } }
              const rim = []; for (let k = 0; k <= 72; k++) { const a = k / 72 * 2 * Math.PI; rim.push([RG * Math.cos(a), RG * Math.sin(a), hg(RG, 0)]); } gr.push(G.tube(rim, 0.00045, 6));
              for (const g of gr.splice(0)) gr.push(fy(g, 0, 0, tz)); }
            return { cab: mk(cab), cone: mk(cone), rub: mk(rb), dome: mk(dome), grill: mk(gr) }; })();   /* 스튜디오 모니터 앞 전원 불 (형 12/13) */
          this._room = { k: key, bk: BKM, led: mk(led), felt: mk(felt), silk: mk(silk), horn: mk(horn), tscr: mk(tscr), rub: mk(rub), rear: mk(rear), cup: mk(cup), lab: mk(lab), pr: mk(pr), pb: mk(pb), wood: mk(wood), dark: mk(dark), cone: mk(cone), brass: mk(brass), shade: mk(L), srim: mk(LR), lwood: mk(LW), lcol: mk(LC), lsock: mk(LB), bulb: G.mesh(gl, bulb) }; for (const k of ['shade', 'srim', 'lcol', 'lsock', 'bulb']) this._room[k].noSh = true;   /* 형 12/12 '갓 그림자 보기 싫어, 아예 없애': 천장 조명이 스탠드 갓을 비춰 기기 위에 지던 그림자 (받침 그림자만 남김) */ }
        const R0 = this._room, gx = D0[0], fF = D0[1], on = (window.__lpDay ? 1 : Math.max(0, Math.min(1, (st.dark || 0) / 0.9))) * (st.lamp == null ? 1 : st.lamp);   /* 낮(형 12/16): 방이 밝아도 스탠드는 켬 */   /* 형 12/12 '스탠드 위 버튼으로 켜고 끄기' */
        const LD0 = (this._lamps = this._lamps || new Lamps(this.gl, STD_VS)).get(st.lampT), LD = LD0 && LD0.pose ? (LD0.pose(st.lampA), LD0) : LD0 /* 책상 스탠드: 끌어 맞춘 각도 */, SL = G.T(gx - (RM ? Math.max(RM.sl || 0.300, (LD && LD.sl) || 0) /* 로고 조명은 넓어서 왼쪽 스피커를 비켜 줌 */ : 0.395) /* 형 12/12 '왼쪽 스피커 좀 안쪽으로': 전엔 0.457. LP는 재킷 모서리 바로 옆까지, CD·TAPE는 케이스가 작아 더 안쪽 */ - 0.1025, fF, fz), SR = G.T(AMP ? A[12] + E[1] + 0.016 + 0.1025 : D0[3] + ((RM && RM.sr) || 0.060) + 0.1025, fF, fz), LK = ((RM && RM.lk) || 1) * (RM && RM.key !== 'cd3' && !RM.ph && LD && LD.rm || 1) /* 스탠드 크기 */, LS = (RM && LD && (RM.key === 'cd3' ? LD.cd3 : RM.ph ? [0, 0] /* 폰은 PH_LAMP 표 값 그대로 */ : [LD.rmx || 0, 0])) || [0, 0], LX = gx - 0.118 + ((RM && RM.lx) || 0) + LS[0], LY = 0.091 + (!RM && st.model === 'slim' ? SL_BACK : 0) + ((RM && RM.ly) || 0) + LS[1], LP = G.T(LX, LY, fz); if (LK !== 1) { LP[0] = LP[5] = LP[10] = LK; }
        const WOOD = [0.50, 0.24, 0.10], WD2 = [0.30, 0.16, 0.075].map((v) => v * (0.30 + 0.70 * on)) /* 형 12/12 '조명 껐을 때 나무색 너무 밝음, 켜면 밝게' */;   /* 체리 · 스탠드 나무 (형 12/12 '기둥 나무 질감으로 통일': 받침도 기둥처럼 짙은 나무) */
        /* 스피커 통 칠 (형 12/12 '스피커 색상, 나무에 추가로 블랙, 흰색, 빨강'): 나무 = 원목 사진, 나머지 = 반광 도장 한 겹. 바닥에 비칠 땐 나무처럼 약하게 */
        const STU = st.spkT === 'studio', BKS = st.spkT === 'book' && R0.bk, SPC = { black: [0.0060, 0.0060, 0.0064], white: [0.60, 0.595, 0.58], red: [0.36, 0.006, 0.010] }[st.spk] || null, spw = (M, mir, W0 = R0.wood) => SPC ? [W0, M, SPC.map((v) => v * (mir ? 0.45 : 1)), 0.34, 0, 32, [0, 0, 0], [0.35, 0.5]] : null; this._spkRad = BKS ? 0.024 : 0;   /* 북셸프는 모서리 2.4cm 둥긂 → 그림자도 둥글게 */   /* 형 12/13 '스피커도 다른 장르에 어울리는 프로 장비': 스튜디오 모니터 = 고른 색 칠 + 흰 우퍼 + 앞 전원 불, 나사 안 보임 */
        if (BKS) for (const M of RM && RM.noSpk ? [] : [SL, SR]) items.push(spw(M, this._mir, BKS.cab) || [BKS.cab, M, WOOD, this._mir ? 0.42 * (window.__woodK || 0.5) : 0.42, 0, 12, [0, 0, 0], [0.5, 0.4]], (!SPC || st.spk === 'black' ? [BKS.cone, M, [0.0075, 0.0075, 0.0078], 0.60, 0, 23, [0.0009, 0.0009, 0.0009], [0.12, 0.30]] : [BKS.cone, M, [0.62, 0.62, 0.63], 0.34, 1, 0, [0, 0, 0], [0.3, 1.2]]) /* 은색 금속 콘 — 형 12/16 '나무·검정엔 흰색 안 씀': 나무·검정 통은 검정 콘 */, [BKS.rub, M, [0.0050, 0.0050, 0.0052], 0.62, 0, 0, [0, 0, 0], [0.12, 0.30]], [BKS.dome, M, [0.05, 0.05, 0.052], 0.30, 1, 0, [0, 0, 0], [0.3, 1.2]], [BKS.grill, M, [0.55, 0.55, 0.57], 0.40, 1, 0, [0, 0, 0], [0.3, 1.2]] /* 벌집 그물: 은색 */, [R0.brass, M, [0.80, 0.62, 0.32], 0.30, 1, 0, [0, 0, 0], [0.3, 1.2]], [R0.pr, M, [0.42, 0.022, 0.018], 0.35, 0, 0, [0, 0, 0], null], [R0.rear, M, [0.026, 0.026, 0.027], 0.55, 0, 0, [0, 0, 0], [0.3, 0.8]], [R0.cup, M, [0.016, 0.016, 0.017], 0.7, 0, 0, [0, 0, 0], null], [R0.lab, M, [0.55, 0.55, 0.56], 0.35, 1, 0, [0, 0, 0], [0.5, 1.0]], [R0.pb, M, [0.015, 0.015, 0.016], 0.4, 0, 0, [0, 0, 0], null]);   /* 북셸프 (형 12/13): 뒤 단자·덕트는 원래 것 */
        else for (const M of RM && RM.noSpk ? [] : [SL, SR]) items.push(spw(M, this._mir) || [R0.wood, M, WOOD, this._mir ? 0.42 * (window.__woodK || 0.5) : 0.42 /* 바닥에 비칠 때만 나무를 약하게 (형 12/12 '메인이 아니니') — 셰이더 12번이 이 값으로 밝기를 낮춤 */, 0, 12, [0, 0, 0], [0.5, 0.4]]   /* 형 12/12 '스피커 무늬 싸구려, LP에 쓴 나무 질감으로': 체리 나무 사진 */, ...(STU ? [] /* 형 12/18 '패시브 스피커야, 전원 불 없애': 스튜디오 모니터 앞 흰 점 지움 */ : [[R0.dark, M, [0.010, 0.010, 0.011], 0.6, 0, 0, [0, 0, 0], null]]), /* 형 12/13 '우퍼·트위터 테두리 포함 더 블랙, 완전 시커먼 게 제품 색상': 어두운 방에서도 스스로 밝던 값(빛·주변광)을 빼고 색 자체를 검정으로 — 밝은 곳은 조명이 닿는 데만 */ STU && SPC && st.spk !== 'black' /* 형 12/16 나무·검정 통은 검정 콘 */ ? [R0.cone, M, [0.62, 0.62, 0.60], 0.72, 0, 23, [0.004, 0.004, 0.004], [0.10, 0.25]] : [R0.cone, M, [0.0075, 0.0075, 0.0078], 0.60, 0, 23, [0.0009, 0.0009, 0.0009], [0.12, 0.30]], [R0.rub, M, [0.0050, 0.0050, 0.0052], 0.62, 0, 0, [0, 0, 0], [0.12, 0.30]], [R0.brass, M, [0.80, 0.62, 0.32], 0.30, 1, 0, [0, 0, 0], [0.3, 1.2]], [R0.felt, M, [0.0085, 0.0085, 0.0088], 0.55, 0, 19, [0, 0, 0], [0.15, 0.30]], [R0.silk, M, [0.0080, 0.0076, 0.0072], 0.42, 0, 23, [0.0018, 0.0017, 0.0016], [0.35, 0.40]], [R0.horn, M, [0.0065, 0.0065, 0.0068], 0.30, 0, 0, [0, 0, 0], [0.4, 0.40]], [R0.tscr, M, [0.010, 0.010, 0.011], 0.34, 0, 0, [0, 0, 0], [0.6, 1.2]], [R0.pr, M, [0.42, 0.022, 0.018], 0.35, 0, 0, [0, 0, 0], null], [R0.rear, M, [0.026, 0.026, 0.027], 0.55, 0, 0, [0, 0, 0], [0.3, 0.8]], [R0.cup, M, [0.016, 0.016, 0.017], 0.7, 0, 0, [0, 0, 0], null], [R0.lab, M, [0.55, 0.55, 0.56], 0.35, 1, 0, [0, 0, 0], [0.5, 1.0]], [R0.pb, M, [0.015, 0.015, 0.016], 0.4, 0, 0, [0, 0, 0], null]);
        if (this._reflI && !(RM && RM.noSpk)) /* 스피커 없는 방(아이폰 무드 등)에선 유리 상판에도 안 비침 (형 12/13 '스피커 없어졌는데 나무 그림자') */ this._reflI.push(...(BKS ? [spw(SR, 0, BKS.cab) || [BKS.cab, SR, WOOD, 0.42, 0, 12, [0, 0, 0], [0.5, 0.4]]] : [spw(SR, 0) || [R0.wood, SR, WOOD, 0.42, 0, 12, [0, 0, 0], [0.5, 0.4]], [R0.dark, SR, [0.010, 0.010, 0.011], 0.6, 0, 0, [0, 0, 0], null]]));
        const LC = st.lampC || LAMP0; this._lampD = LD && { L: LD, LP, C: LC };   /* 형 12/12 '스탠드 조명도 선택할 수 있게': 고른 스탠드 (없으면 첫 나무 스탠드) */
        if (LD) items.push(...this._lamps.items(LD, LP, LC, on, !!this._mir)); else items.push([R0.lwood, LP, WD2, 0.5, 0, 16, [0, 0, 0], null], [R0.lcol, LP, WD2, 0.5, 0, 16, [0, 0, 0], null], [R0.lsock, LP, [0.74, 0.62, 0.40], 0.3, 1, 0, [0, 0, 0], [0.3, 1.2]], [R0.bulb, LP, [0.9, 0.85, 0.75], 0.2, 0, 0, (st.lampC || LAMP0).b.map((v) => v * on), null], [R0.shade, LP, (st.lampC || LAMP0).s, 0.9, 0, 20, (st.lampC || LAMP0).e.map((v) => v * on), null], [R0.srim, LP, (st.lampC || LAMP0).s.map((v) => v * 1.2), 0.85, 0, 21, (st.lampC || LAMP0).e.map((v) => v * on * 0.78), null]   /* 형 12/12 '스탠드도 같은 계열(주황)' */);   /* 갓은 무드에서 켜진 불빛 */
        this._lampP = [LX, LY, fz, on, LK]; this.lampHead = LD && LD.head ? { o: LD.head.o.map((v, i) => v * LK + [LX, LY, fz][i]), ax: LD.head.ax, len: LD.head.len * LK, r0: LD.head.r0 * LK, r1: LD.head.r1 * LK, L: LD } : null; { const q = LD ? LD.btn : [0, -0.050, 0.024]; this.lampBtn = [LX + q[0] * LK, LY + q[1] * LK, fz + q[2] * LK, (q[3] || 0.012) * LK]; } this._spkL = [SL[12] - 0.1025, fF, fz, SL[12] + 0.1025, fF + 0.27, fz + 0.33]; this._occ = [this._spkL, [SR[12] - 0.1025, fF, fz, SR[12] + 0.1025, fF + 0.27, fz + 0.33], (LD ? LD.occ : [-0.09, -0.09, 0.085, 0.09, 0.09, 0.375]).map((v, i) => v * LK + [LX, LY, fz][i % 3])];
        if (RM && RM.noSpk) { const far = [0, 0, -9, 0, 0, -9]; this._spkL = null; this._occ = [far, far, this._occ[2]]; }   /* TAPE 1: 스피커 없음 → 그림자도 없음 */
        const cs = LD ? LD.cord : [0.030, 0.056], ck = key + '|' + E.join(',') + '|' + cs.join(',') + LS.join(',');
        const CC = this._cordC = this._cordC || {}; this._cords = CC[ck] || null;   /* 기기마다 한 번만 만들어 둠 */
        if (!this._cords) { const cz = fz + SPK_R - 0.0001, lx = LX, ly = LY, sp = [], tm = [], spm = [], ctl = [], gld = [], shp = [];
          const laid = AMP && this.ampG.rear ? [[this.ampG.rear.cordPath.map((q) => [q[0] + A[12], q[1] + A[13], q[2] + A[14]]), 0.0034]] : [], run = (a, b, dd) => hang(uCurve(a, b, dd * 1.8), cz, a[2] - cz, b[2] - cz, 0.050);   /* 이미 놓인 선들(앰프 전원선부터) */
          const yb = Math.max(A[13] + 0.199, fF + 0.29) + 0.10;
          if (!(RM && RM.noSpk)) for (const [ax, S, mid] of [[1, SR, (aX, tX) => [[(aX + tX) / 2, yb + 0.03, cz]]], [-1, SL, (aX, tX) => [[aX - 0.06, yb + 0.05, cz], [(aX + tX) / 2, yb + 0.07, cz], [tX + 0.05, yb + 0.04, cz]]]])
            for (const [ox, tx, dd] of [[0.090, 0.013, 0], [0.065, -0.013, 0.006]]) { const Lc = PLUG_LEN, pj = AMP ? null : RM.spk[ax > 0 ? 'r' : 'l'][ox > 0.08 ? 0 : 1], a0 = pj ? [pj[0], RM.by + POST_END, pj[1]] : [A[12] + (ax > 0 ? ox : ox - 0.155), A[13] + 0.180 + POST_END, fz + 0.040],   /* 앰프 없는 TAPE 2: 기기 뒤 스피커 출력 단자 (형 12/12 'RCA에서 스피커로 나뉘다니, 출력단자부터 다시') */ t0 = [S[12] + tx, fF + 0.27 - 0.0125 + POST_END, fz + 0.060], a = [a0[0], a0[1] + Lc, a0[2]], t = [t0[0], t0[1] + Lc, t0[2]], plus = ox > 0.08;   /* 형 12/12 '단자가 휜 게 어딨니': 곧은 바나나 플러그(빨강 +, 검정 -)를 단자에 꽂고 선은 그 끝에서 시작 */
              const _pp = loose(run(a, t, (ax > 0 ? (ox > 0.08 ? 0 : 0.018) : (ox > 0.08 ? 0.012 : 0)) /* 오른쪽은 긴 선이 바깥 고리 → 안 엉킴 */), ax * 3 + ox * 40, 0.004, cz), _pq = over(_pp, laid, SPK_R); laid.push([_pq, SPK_R]); shp.push([_pq, cz - SPK_R]); sp.push([_pq, SPK_R, 16]);
              const oy = (d, q) => { const o = new Float32Array(d.length); for (let j = 0; j < d.length; j += 6) { o[j] = d[j] + q[0]; o[j + 1] = d[j + 2] + q[1]; o[j + 2] = -d[j + 1] + q[2]; o[j + 3] = d[j + 3]; o[j + 4] = d[j + 5]; o[j + 5] = -d[j + 4]; } return o; };
              for (const q of [a0, t0]) { const B = bananaPlug(); for (const d of B.body) (plus ? tm : spm).push(oy(d, q)); for (const d of B.blk) ctl.push(oy(d, q)); for (const d of B.gold) gld.push(oy(d, q)); } }   /* 플러그: 색 몸통 · 홈 · 검은 꼬리 · 금도금 목 */
          const lc = over(loose(hang([[lx + cs[0] * LK, ly + cs[1] * LK], [lx + cs[0] * LK, ly + 0.130], [lx + 0.020, ly + 0.260], [lx - 0.150, ly + 0.360], [lx - 0.420, ly + 0.420], [lx - 0.800, ly + 0.500]], fz + 0.0015, 0, 0, 0.03), 9.7, 0.005), laid, 0.0013);   /* 스탠드 전선: 받침 뒤에서 나와 바닥을 따라 왼쪽 화면 밖 */
          const btn = G.merge(G.cyl(0.0068, 0.0068, 0.0195, 0.0225, 24), G.cyl(0.0052, 0.0046, 0.0225, 0.0255, 24)).map((v, i) => (i % 6 === 1 ? v - 0.050 : v));   /* 켜고 끄는 단추: 나무 받침 앞쪽 (갓 위 구조를 없애서) */
          this._cords = CC[ck] = { k: ck, laid, spk: braided(this.gl, sp), bandR: G.mesh(this.gl, G.merge(...tm)), bandK: G.mesh(this.gl, G.merge(...spm)), ctl: G.mesh(this.gl, G.merge(...ctl)), gld: G.mesh(this.gl, G.merge(...gld)), lamp: braided(this.gl, [[lc, 0.0013, 8]]), sh: RM && RM.nc ? [] : [G.mesh(this.gl, G.merge(...shp.map(([pp, zf]) => ribbon(pp, SPK_R, zf, this._lampP)), ribbon(lc, 0.0013, fz, this._lampP), ...(this.ampG.rear && AMP ? [ribbon(this.ampG.rear.cordPath.map((q) => [q[0] + A[12], q[1] + A[13], q[2] + A[14]]), 0.0034, this.ampG.rear.cordZ + A[14], this._lampP)] : [])))], btn: G.mesh(this.gl, btn) }; }
        const Cd = this._cords, I0 = G.ident();
        items.push([Cd.spk, I0, [0.014, 0.013, 0.013], 0.55, 0, 13, [0, 0, 0], null], [Cd.bandR, I0, [0.50, 0.035, 0.03], 0.30, 1, 0, [0, 0, 0], [0.5, 1.0]], [Cd.bandK, I0, [0.020, 0.020, 0.022], 0.30, 1, 0, [0, 0, 0], [0.5, 1.0]], [Cd.ctl, I0, [0.012, 0.012, 0.013], 0.45, 0, 0, [0, 0, 0], null], [Cd.gld, I0, [0.83, 0.64, 0.33], 0.25, 1, 0, [0, 0, 0], [0.3, 1.2]]   /* 스피커 선: 검정+구리 엮은 선(굵게), 끝은 빨강(+)·검정(-) 알루미늄 바나나 플러그 (형 사진) */, ...(RM && RM.nc ? [] : [[Cd.lamp, I0, [0.09, 0.06, 0.035], 0.75, 0, 13, [0, 0, 0], null]])   /* 조명 선: 갈색 천 선, 가늘게 */   /* 형 12/12 '흰 선 금지, 가늘게' */, ...(LD ? [] : [[Cd.btn, LP, [0.78, 0.60, 0.30], 0.3, 1, 0, [0, 0, 0], [0.3, 1.2]]])); }
      /* RCA 선 (형 12/12 '앰프랑 연결된 선 보여줘'): LP 뒤 PHONO OUT(L 흰·R 빨강) → 앰프 뒤 INPUT 1 — 모델·자리 바뀔 때만 새로 만듦 */
      const SLM = !RM && st.model === 'slim'; this._rcaOn = AMP && !!this.ampG.rca && (RM ? !!RM.out : st.model !== 'compact');
      if (this._rcaOn) { const key = (RM ? RM.key : st.model) + '|' + A[12] + '|' + A[14], RC = this._rcaCC = this._rcaCC || {}; this._rcaC = RC[key] || null;
        if (!this._rcaC) { const V = st.model === 'vintage', BY = RM ? RM.by : SLM ? SLR.BY : V ? 0.200 : 0.190, GNX = SLM ? SLR.GN : 0.160, ZC0 = SLM ? SLR.ZC : V ? -0.074 : -0.0555 + (st.model === 'dj' ? DJ_REAR : 0), FZ = A[14] + RCA_R - 0.0001, R = this.ampG.rca.in1, P = [], C = [], K = [], Gd = [], Bk = [];
          (RM ? RM.out : SLM ? [[SLR.LX, ZC0], [SLR.RX, ZC0]] : [[0.2025, ZC0 - (V ? 0.0110 : 0.0072)], [0.2025, ZC0 + (V ? 0.0110 : 0.0072)]]).forEach(([dx, ZC], i) => { const [ax, az] = R[i]; const s0 = [dx, BY + RCA_LEN - 0.001, ZC], s1 = [A[12] + ax, A[13] + 0.180 + RCA_LEN - 0.001, A[14] + az], yb = Math.max(s0[1], s1[1]) + 0.05 + i * 0.012;
            const _rp = over(loose(hang(uCurve(s0, s1, (i ? 0.03 : -0.04), i ? 0.03 : -0.01), FZ, ZC - FZ, s1[2] - FZ, 0.042), 7, 0.003, FZ)   /* 위 빨강 = 바깥 고리, 아래 흰색 = 안쪽: 서로 안 파고듦 */, [...((this._cords && this._cords.laid) || []), ...(i ? this._rcaSh.map((q) => [q, RCA_R]) : [])], RCA_R); C.push(G.tube(_rp, RCA_R, 20)); (this._rcaSh = i === 0 ? [] : this._rcaSh || []).push(_rp);
            for (const [q, by] of [[[dx, BY, ZC], 1], [[s1[0], A[13] + 0.180, s1[2]], 1]]) { const at = (d) => { const o = new Float32Array(d.length); for (let j = 0; j < d.length; j += 6) { o[j] = d[j] + q[0]; o[j + 1] = d[j + 2] + q[1]; o[j + 2] = -d[j + 1] + q[2]; o[j + 3] = d[j + 3]; o[j + 4] = d[j + 5]; o[j + 5] = -d[j + 4]; } return o; };
              const W = rcaPlug(); P.push(...W.body.map(at)); Gd.push(...W.gold.map(at)); Bk.push(...W.blk.map(at)); K[i] = (K[i] || []).concat(W.ring.map(at)); } });
          const mk = (l) => G.mesh(this.gl, G.merge(...l)); this._rcaC = RC[key] = { k: key, V, BY, ZC: RM ? (RM.pw || [0, 0])[1] : ZC0, FZ, sh: [G.mesh(this.gl, G.merge(...this._rcaSh.map((pp) => ribbon(pp, RCA_R, FZ - RCA_R, this._lampP || [-0.30, 0.091]))))], cable: mk(C), plug: mk(P), gold: mk(Gd), blk: mk(Bk), white: mk(K[0]), red: mk(K[1]) };
          if (!RM) { const GR = 0.0011, FZg = A[14] + GR - 0.0001, GX = 0.035, GZ = 0.042, s0 = [GNX, BY + 0.0055, ZC0 - 0.0135], s1 = [A[12] + GX, A[13] + 0.180 + 0.0055, A[14] + GZ - 0.0135];   /* 형 12/14 '포노 케이블은 접지단자가 있어서 연결해야 해': LP 뒤 접지 나사(x 0.160) → 앰프 뒤 접지 나사, 가는 검정 선 + 양끝 금색 말발굽 단자(Y자) + 검정 수축 튜브 */
            const lug = (x, y, z) => [G.box(x - 0.0047, y - 0.0003, z - 0.0046, x + 0.0047, y + 0.0003, z - 0.0021), G.box(x - 0.0047, y - 0.0003, z - 0.0021, x - 0.0021, y + 0.0003, z + 0.0046), G.box(x + 0.0021, y - 0.0003, z - 0.0021, x + 0.0047, y + 0.0003, z + 0.0046), G.box(x - 0.0016, y - 0.0003, z - 0.0080, x + 0.0016, y + 0.0003, z - 0.0046)];   /* 나사 둘레를 감싸는 Y자 판 */
            const slv = (x, y, z) => { const d = G.cyl(0.0019, 0.0016, -0.0150, -0.0075, 16); for (let j = 0; j < d.length; j += 6) { d[j] += x; d[j + 1] += y; d[j + 2] += z; } return d; };
            const gp = over(loose(hang(uCurve(s0, s1, 0.05, 0.02), FZg, s0[2] - FZg, s1[2] - FZg, 0.040), 9, 0.004, FZg), [...((this._cords && this._cords.laid) || []), ...this._rcaSh.map((q) => [q, RCA_R])], GR);
            const ap = G.lathe([[0, 0.009], [0.0030, 0.009], [0.0030, 0.0075], [0.0022, 0.0075], [0.0022, 0.003], [0.0045, 0.003], [0.0045, 0], [0, 0]], 32), post = new Float32Array(ap.length); for (let j = 0; j < ap.length; j += 6) { post[j] = ap[j] + A[12] + GX; post[j + 1] = ap[j + 2] + A[13] + 0.180; post[j + 2] = -ap[j + 1] + A[14] + GZ; post[j + 3] = ap[j + 3]; post[j + 4] = ap[j + 5]; post[j + 5] = -ap[j + 4]; }   /* 앰프 뒤 접지 나사 (LP 것과 같은 모양) */
            this._rcaC.gnd = { wire: G.mesh(this.gl, G.tube(gp, GR, 8)), lug: mk([...lug(GNX, BY + 0.0055, ZC0), ...lug(A[12] + GX, A[13] + 0.180 + 0.0055, A[14] + GZ)]), slv: mk([slv(GNX, BY + 0.0055, ZC0), slv(A[12] + GX, A[13] + 0.180 + 0.0055, A[14] + GZ)]), post: G.mesh(this.gl, post) };
            this._rcaC.sh.push(G.mesh(this.gl, ribbon(gp, GR, FZg - GR, this._lampP || [-0.30, 0.091]))); } }
        if (!this._rcaC.dc && (!RM || RM.pw)) {   /* 형 12/14 'LP 2도 전기코드 — 1·3번이랑 같은 전기줄': 같은 플러그·선 */ const { BY, ZC } = this._rcaC, DCX = RM ? RM.pw[0] : -0.090, PR = RM ? 0.0032 : 0.0022, FZ = this._rcaC.FZ - RCA_R + PR, q = [DCX, BY, ZC], at = (d) => { const o = new Float32Array(d.length); for (let j = 0; j < d.length; j += 6) { o[j] = d[j] + q[0]; o[j + 1] = d[j + 2] + q[1]; o[j + 2] = -d[j + 1] + q[2]; o[j + 3] = d[j + 3]; o[j + 4] = d[j + 5]; o[j + 5] = -d[j + 4]; } return o; };   /* LP 전원 (형 12/12 'LP도 전원선'): DC 플러그 + 선, 뒤로 처져 왼쪽 화면 밖으로 */
          const cp = over(loose(hang(awayCurve([DCX, BY + 0.022], -1, 0.30), FZ, ZC - FZ, 0, RM ? 0.042 : 0.034), 5.1, 0.006), (this._cords && this._cords.laid) || [], PR);
          this._rcaC.dc = { plug: G.mesh(this.gl, RM ? G.merge(at(G.rbox(-0.0105, -0.0070, 0.0105, 0.0070, 0.0010, 0.0190, 0.0025, 0.0008)), at(G.cyl(0.0050, 0.0036, 0.0185, 0.0250, 18))) : G.merge(at(G.cyl(0.0048, 0.0048, 0.0030, 0.0165, 20)), at(G.cyl(0.0030, 0.0024, 0.0165, 0.0225, 16)))), cord: G.mesh(this.gl, G.tube(cp, PR, 12)), sh: [G.mesh(this.gl, ribbon(cp, PR, FZ - PR, this._lampP || [-0.30, 0.091]))] }   /* 형 12/12 LP 전원선 그림자 */; }
        const Q = this._rcaC; if (Q.gnd) items.push([Q.gnd.wire, I, [0.012, 0.012, 0.013], 0.5, 0, 22, [0, 0, 0], null], [Q.gnd.slv, I, [0.010, 0.010, 0.011], 0.55, 0, 0, [0, 0, 0], null], [Q.gnd.lug, I, [0.83, 0.64, 0.33], 0.28, 1, 0, [0, 0, 0], null], [Q.gnd.post, I, [0.72, 0.72, 0.74], 0.3, 1, 0, [0, 0, 0], null]); if (Q.dc) items.push([Q.dc.plug, I, [0.014, 0.014, 0.015], 0.35, 0, 0, [0, 0, 0], null], [Q.dc.cord, I, [0.010, 0.010, 0.011], 0.62, 0, 22, [0, 0, 0], null]   /* LP 전원: 가는 무광 검정 */); items.push([Q.cable, I, [0.022, 0.046, 0.150], 0.36, 0, 22, [0, 0, 0], [0.35, 1.0]]   /* RCA는 블루. 형 12/12 사진처럼 매끈한 피복에 은은한 윤 */, [Q.plug, I, [0.50, 0.49, 0.47], 0.38, 1, 0, [0, 0, 0], [0.2, 1.0]], [Q.gold, I, [0.83, 0.64, 0.33], 0.25, 1, 0, [0, 0, 0], [0.3, 1.2]], [Q.blk, I, [0.01, 0.01, 0.01], 0.6, 0, 0, [0, 0, 0], null], [Q.white, I, [0.80, 0.80, 0.78], 0.45, 0, 0, [0, 0, 0], null], [Q.red, I, [0.60, 0.05, 0.04], 0.45, 0, 0, [0, 0, 0], null]); }
  }
  /* CD·TAPE가 부르는 것 셋: 시작(값 지우고 방 부품 넣기) · 조명 값 · 유리와 선 그림자 */
  lvpAt(dx) { const m = new Float32Array(this.lvp); for (let k = 0; k < 4; k++) m[12 + k] -= m[k] * dx; return m; }   /* 그림자 지도를 x로 dx 옮긴 것 */
  dropCords(items) { const Cd = this._cords || {}, Q = this._rcaC || {}; this._noCord = true; this._rcaOn = false; const K = new Set([Cd.spk, Cd.bandR, Cd.bandK, Cd.ctl, Cd.gld, Cd.lamp, Q.cable, Q.plug, Q.gold, Q.blk, Q.white, Q.red, Q.dc && Q.dc.plug, Q.dc && Q.dc.cord, ...(Q.gnd ? Object.values(Q.gnd) : [])].filter(Boolean)); for (let k = items.length - 1; k >= 0; k--) if (typeof items[k] !== 'string' && K.has(items[k][0])) items.splice(k, 1); }   /* 형 12/16 '선 없애자, 벽 다 통과': 햇살 거실 TAPE는 스피커·조명 선 없음 */
  get wire() { return { smoothPath, ribbon, loose }; }
  roomFor(items, st, room) { this._noCord = false; this._xSh = null; this._ampM = this._occ = this.ampSpots = this._ampL = this._ampO = this._lampP = this._ledL = this._spkL = null; this._rcaOn = false; this.lampBtn = this.lampHead = null;
    if (st.amp && this.ampG && !window.__shotBare && st.toon !== 2) this._roomItems(items, { ...st, room, }); }
  /* CD 방도 움직이는 자리만 새로 그림 (형 12/20 '화면 끊어지는 느낌'): 햇살이 가만히 있으니 눈·기기·색이 지난 장면과 같으면 → 도는 판·바닥 점 불빛·움찔거리는 스피커를 감싼 네모들만 칠하고 나머지는 그려 둔 그림 그대로.
     조금이라도 달라지면 전부, 그대로여도 1초에 한 번은 전부. pts = 감쌀 점들. 휴대폰은 그림을 안 남겨 두므로 예전처럼. 끄기: window.__noPart = 1 */
  partBox(who, st, vp, pts, pop) { const gl = this.gl, c = this.canvas, w = c.width, h = c.height, now = performance.now(); this._pbOn = false;
    if (this._mir) return false;
    const ok = KEEP && pop && pop.on && !pop._flat && !st.toon && !window.__noPart && !window.__shotBare && !gl.isContextLost() && !pop.clock(); if (!ok) { this._pbK = ''; return false; }
    const ids = this._kIds = this._kIds || new WeakMap(), rd = (k, v) => { if (typeof v === 'number') return Math.round(v * 1e4); if (!v || typeof v !== 'object' || Array.isArray(v) || Object.getPrototypeOf(v) === Object.prototype) return v; if (ArrayBuffer.isView(v)) return Array.from(v); let n = ids.get(v); if (!n) ids.set(v, n = this._kIdN = (this._kIdN || 0) + 1); return '#' + n; }, o = [who.constructor.name, w, h, gl.__up, Math.round((pop.n || 0) * 1e4), Math.round((pop.k || 0) * 1e4), (pop.cs || 0), Array.from(vp, (v) => Math.round(v * 1e5)).join()];
    for (const k in st) if (k !== 'spin' && k !== 'smear' && k !== 'sled' && !(k === 'vu' && !who.VU)) o.push(k, st[k]);
    const key = JSON.stringify(o, rd), same = key === this._pbK && now - (this._pbT || 0) < 1000; this._pbK = key; if (!same) { this._pbT = now; return false; }
    const B = []; for (const g of [...pts, ...(pop.noSpk ? [] : [pop.coneRing()])]) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; if (!g) continue; for (const [x, y, z] of g) { const W = vp[3] * x + vp[7] * y + vp[11] * z + vp[15]; if (W <= 0) { this._pbK = ''; return false; } const X = ((vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) / W + 1) / 2 * w, Y = ((vp[1] * x + vp[5] * y + vp[9] * z + vp[13]) / W + 1) / 2 * h; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
      x0 = Math.max(0, Math.floor(x0) - 8); y0 = Math.max(0, Math.floor(y0) - 8); x1 = Math.min(w, Math.ceil(x1) + 8); y1 = Math.min(h, Math.ceil(y1) + 8); if (x1 > x0 && y1 > y0) B.push([x0, y0, x1 - x0, y1 - y0]); }
    gl.stencilMask(255); gl.clearStencil(0); gl.clear(gl.STENCIL_BUFFER_BIT); gl.clearStencil(1); pop.clear(); gl.enable(gl.SCISSOR_TEST); for (const b of B) { gl.scissor(...b); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT); } gl.disable(gl.SCISSOR_TEST); gl.clearStencil(0);
    gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 1, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP); this._pbOn = true; window.__pbN = (window.__pbN || 0) + 1; return true; }
  partEnd() { if (this._pbOn) { this._pbOn = false; this.gl.disable(this.gl.STENCIL_TEST); } }
  ring(M, r, z = 0, n = 40) { return Array.from({ length: n }, (_, i) => { const a = i / n * 2 * Math.PI, x = r * Math.cos(a), y = r * Math.sin(a); return [M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]]; }); }
  _sway() { const g = this._gob; return g === 9 || g === 3 || g === 8; }   /* 흔들리는 나뭇잎 빛일 때만 화면 전체를 차례로 다시 칠함. 가만한 햇살은 밤처럼 움직인 것만 */
  roomTex(u, st) { if (!u.uWood2) return; const gl = this.gl; gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, st.amp ? this.woodTex(LUX && window.__lpDay ? 'walnut' : 'honey') : null); gl.uniform1i(u.uWood2, 6); gl.activeTexture(gl.TEXTURE0); }
  /* 위에서 본 기기 깊이 그림 → 암·카트리지·누름쇠가 판 위에 진짜 그림자 (형 12/12) */
  _roomShadow(st, items, n, disc) { const gl = this.gl; this._ls = null; this._dk = st.dark || 0; if (this._mir || !st.amp || !this._deckB || st.toon) return;
    if ((PHONE_Q || LITE) && this._lsKeep && this._lsF && this._lsN === n && performance.now() - this._lsT < 125) { this._ls = this._lsKeep; gl.activeTexture(gl.TEXTURE13); gl.bindTexture(gl.TEXTURE_2D, this._lsF.t); gl.activeTexture(gl.TEXTURE0); return; }   /* 아이폰: 위 그림자도 0.125초마다만 */
    const Lp = this._lampP, B = this._deckB, on = Lp ? Math.min(1, Math.max(0, Lp[3])) : 0, at = [(B[0] + B[3]) / 2, (B[1] + B[4]) / 2, B[5] + 0.02];
    /* 그림자는 하나만: 스탠드가 켜져 있으면 그쪽으로 기운 위쪽에서, 꺼지면 바로 위에서 (형 12/12 '두 갈래로 나누었넹') */
    let dx = 0, dy = 0; if (on > 0) { const x = Lp[0] - at[0], y = Lp[1] - at[1], l = Math.hypot(x, y) || 1; dx = x / l * 0.30 * on; dy = y / l * 0.30 * on; } const s = [[at[0] + dx, at[1] + dy - 0.001, B[5] + 0.62], 0.15];
    const N = window.__lsN || 1536; if (!this._lsF) this._lsF = (() => { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE13); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, N, N, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null); for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); return { t, f }; })();
    gl.useProgram(this.dep.p); gl.viewport(0, 0, N, N); gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.DEPTH_TEST);
    const V = G.lookAt(s[0], at).m; let nz = 9, fz = 0, th = 0;
      for (let c = 0; c < 8; c++) { const p = [B[c & 1 ? 3 : 0], B[c & 2 ? 4 : 1], c & 4 ? B[5] + 0.085 : B[5] - 0.03], x = V[0] * p[0] + V[4] * p[1] + V[8] * p[2] + V[12], y = V[1] * p[0] + V[5] * p[1] + V[9] * p[2] + V[13], z = Math.max(0.03, -(V[2] * p[0] + V[6] * p[1] + V[10] * p[2] + V[14])); nz = Math.min(nz, z); fz = Math.max(fz, z); th = Math.max(th, Math.abs(x) / z, Math.abs(y) / z); }
      nz = Math.max(0.03, nz * 0.9); fz += 0.05; th = Math.min(3, th * 1.03); gl.bindFramebuffer(gl.FRAMEBUFFER, this._lsF.f); gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(this.dep.u.uVP, false, G.mul(G.perspective(2 * Math.atan(th), 1, nz, fz), V));
      for (let j = 1; j < n; j++) { const it = items[j]; if (it[0].noSh) continue; gl.uniformMatrix4fv(this.dep.u.uM, false, it[1]); gl.bindVertexArray(it[0].vao); gl.drawArrays(gl.TRIANGLES, 0, it[0].count); }
      if (disc) { gl.uniformMatrix4fv(this.dep.u.uM, false, disc[1]); gl.bindVertexArray(disc[0].vao); gl.drawArrays(gl.TRIANGLES, 0, disc[0].count); }
      this._ls = { V, K: [nz, fz, th, s[1]] }; this._lsKeep = this._ls; this._lsT = performance.now(); this._lsN = n;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE13); gl.bindTexture(gl.TEXTURE_2D, this._lsF.t); gl.activeTexture(gl.TEXTURE0); }
  _lsU(u) { const gl = this.gl, q = this._ls; if (!u.uLsK) return; gl.uniform4fv(u.uLsK, q ? q.K : [0, 0, 0, 0]); if (!q) return; gl.uniform1f(u.uLsG, (window.__lsG || 0.55) * Math.min(1, (this._dk || 0) * 1.15)); gl.uniformMatrix4fv(u.uLsV, false, q.V); gl.uniform1i(u.uLsT, 13); }
  _lampU(u, st) { if (!u.uLampL) return; const gl = this.gl, Lp = this._lampP, D = Lp && this._lampD && this._lampD.L, q = D ? D.light : { p: [0, 0, 0.23], k: 1 }, k = Lp ? Lp[4] || 1 : 1;   /* 스탠드 → 주변 (형 12/12) */
    gl.uniform4f(u.uLampL, Lp ? Lp[0] + q.p[0] * k : 0, Lp ? Lp[1] + q.p[1] * k : 0, Lp ? Lp[2] + q.p[2] * k : 0, Lp && st.amp ? Lp[3] * 4.0 * q.k : 0); gl.uniform3fv(u.uLampH, (st.lampC || LAMP0).l); if (u.uLampF) gl.uniform2f(u.uLampF, Lp ? Lp[2] : 0, Lp ? (D ? D.cone : 1) * k : 0);
    if (u.uLampE) gl.uniform3fv(u.uLampE, (q.e || [0, 0, 0]).map((v) => v * k)); if (u.uLampB) gl.uniform3fv(u.uLampB, q.f ? [q.f[0] * k, q.f[1] * k, q.f[2]] : [0, 0, 0]); if (u.uLampD) gl.uniform4fv(u.uLampD, q.d || [0, 0, 0, 0]); }
  moodU(u, st) { const gl = this.gl;
    if (u.uDark) gl.uniform1f(u.uDark, Math.max(0, Math.min(0.95, st.dark || 0)));
    if (u.uAmpO && this._ampO) { gl.uniform3fv(u.uAmpO, this._ampO); gl.uniform3f(u.uDeckB0, this._deckB[0], this._deckB[1], this._deckB[2]); gl.uniform3f(u.uDeckB1, this._deckB[3], this._deckB[4], this._deckB[5]); }
    if (u.uLedL) gl.uniform4f(u.uLedL, 0, 0, 0, 0);
    if (u.uSpk0) { const S = this._spkL || [0, 0, -9, 0, 0, -9]; gl.uniform3f(u.uSpk0, S[0], S[1], S[2]); gl.uniform3f(u.uSpk1, S[3], S[4], S[5]); } if (u.uSpkR0) { const S = (this._occ && this._occ[1]) || [0, 0, -9, 0, 0, -9]; gl.uniform3f(u.uSpkR0, S[0], S[1], S[2]); gl.uniform3f(u.uSpkR1, S[3], S[4], S[5]); } if (u.uSpkRad) gl.uniform1f(u.uSpkRad, this._occ ? this._spkRad || 0 : 0);
    this._lampU(u, st); if (u.uLsK) gl.uniform4f(u.uLsK, 0, 0, 0, 0);   /* CD·TAPE는 아직 상자 그림자만 */
    if (u.uAmpL) { const L = this._ampL; gl.uniform4f(u.uAmpL, L ? L[0] : 0, L ? L[1] : 0, L ? L[2] : 0, L ? L[3] * L[3] * 10 : 0); } }
  moodOff() {   /* LP 무드 값 지우기 — CD·TAPE가 같은 그리기 프로그램을 써서 남아 있던 것 (형 12/12) */
    const gl = this.gl; for (const k in this) { const q = this[k]; if (!q || !q.p || !q.u || !(q.u.uDark || q.u.uAmpL || q.u.uLampL)) continue; gl.useProgram(q.p); const u = q.u;
      if (u.uDark) gl.uniform1f(u.uDark, 0); if (u.uDayLP) gl.uniform1f(u.uDayLP, 0); /* 12/20 LP 낮 방의 '검정 누르기'가 CD에 남아 CD 4가 시커멓게 얼룩지던 것 */ for (const n of ['uAmpL', 'uLampL', 'uLedL']) if (u[n]) gl.uniform4f(u[n], 0, 0, 0, 0); }
    if (this._flOn) { this._flOn = false; gl.useProgram(this.std.p); gl.uniform3f(this.std.u.uReflP, 1, 1, 0); }
    this._ampM = this._occ = this.ampSpots = this._ampL = this._ampO = this._lampP = this._ledL = this._spkL = null; this.lampBtn = this.lampHead = null; }
  /* 가만히 있는 건 그대로 (형 12/18 '무드화면부터 무거운거 고쳐줘'): 한 장 그리는 시간의 대부분이 바닥·스피커·앰프·반사처럼 안 움직이는 것이었음.
     눈·불빛·색이 지난 장면과 같으면 → 움직인 것(판·플래터·암)이 덮는 자리만 새로 칠하고 나머지는 그려 둔 그림을 남김. 화면은 한 줄씩 차례로(48번에 한 바퀴) 다시 칠해 암 그림자 같은 느린 변화도 따라감.
     조금이라도 애매하면(돌려 보기·바늘 옮기기·불 켜지는 중·낮 햇살·투명 기기·일러스트) 예전처럼 전부 그림. 끄기: window.__noPart = 1 */
  _keepKey(st) { const a = st.amp || {}, o = [], ids = this._kIds = this._kIds || new WeakMap(), idOf = (k, v) => { if (typeof v === 'number') return Math.round(v * 1e5); /* 눈에 안 보이는 떨림은 무시 */ if (!v || typeof v !== 'object' || Array.isArray(v) || Object.getPrototypeOf(v) === Object.prototype) return v; if (ArrayBuffer.isView(v)) return Array.from(v); let n = ids.get(v); if (!n) ids.set(v, n = this._kIdN = (this._kIdN || 0) + 1); return '#' + n; }; for (const k in st) { if (k === 'thp' || k === 'al' || k === 'zt' || k === 'amp' || k === 'ledPitch') continue; const v = st[k]; o.push(k, v && typeof v === 'object' ? JSON.stringify(v, idOf) : typeof v === 'number' ? Math.round(v * 1e5) : v); } return o.join('|') + '|' + [a.g, a.t, a.tk, a.vol, this.canvas.clientWidth, this.canvas.clientHeight, window.__ss || window.devicePixelRatio, window.__dprCap || 0, window.__noRefl ? 1 : 0, window.__lpDay ? 1 : 0, window.__apSmoke ? 1 : 0, String(window.__apSmokeCol || ''), this.jkOn ? 1 : 0, this._ampWant || '', this.ampG ? 1 : 0, this.gl.__up].join('|'); }
  _movers(items, st, discM) {   /* 지난 장면과 견줘 움직인 것들. 크게 움직였거나 색이 바뀌었으면 null = 전부 그림 */
    const K = this._kItems, N = items.map((it) => ({ m: it[0], M: it[1], c: it[2], e: it[6], r: it[3], t: it[4], o: it[5] })), ch = (a, b) => a && b && (Math.abs(a[0] - b[0]) > 2e-4 || Math.abs(a[1] - b[1]) > 2e-4 || Math.abs(a[2] - b[2]) > 2e-4); this._kItems = N; const D0 = this._kDisc; this._kDisc = discM;
    if (!K || K.length !== N.length || !D0) return null; const out = [[this.m.disc, D0], [this.m.disc, discM]];
    for (let i = 0; i < N.length; i++) { const a = K[i], b = N[i]; if (a.m !== b.m || a.r !== b.r || a.t !== b.t || a.o !== b.o || ch(a.c, b.c) || ch(a.e, b.e)) return null; if (a.M === b.M) continue; let d = 0, ax = 0; for (let k = 0; k < 16; k++) { const q = Math.abs(a.M[k] - b.M[k]); if (q > d) d = q; if (k > 7 && q > ax) ax = q; } if (!d) continue; if (ax > 1e-3 || (d > 3e-4 && Math.max(Math.abs(b.M[8]), Math.abs(b.M[9])) > 1e-3)) return null; out.push([b.m, a.M], [b.m, b.M]); }
    if (Math.hypot(discM[12] - D0[12], discM[13] - D0[13], discM[14] - D0[14]) > 1e-3) return null; if (this._solidOn && this._solid && this._ampM) if (this._solid.masks) out.push(...this._solid.masks(this._ampM));   /* 미터 바늘 */ return out; }
  _keepBegin(mv, w, h, vp) {   /* 새로 칠할 자리를 표시(스텐실)하고 그 자리만 지움 */
    const gl = this.gl; if (!this._kClr) { this._kClr = { ...G.program(gl, '#version 300 es\nvoid main() { vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); gl_Position = vec4(p, 1.0, 1.0); }', '#version 300 es\nprecision highp float; uniform vec3 uC; out vec4 o; void main() { o = vec4(uC, 1.0); }'), vao: gl.createVertexArray() }; }
    gl.disable(gl.SCISSOR_TEST); gl.stencilMask(255); gl.clearStencil(0); gl.clear(gl.STENCIL_BUFFER_BIT); const n = 48, i = this._kRow = ((this._kRow || 0) + 1) % n, y0 = Math.floor(h * i / n), y1 = Math.ceil(h * (i + 1) / n); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, y0, w, y1 - y0); gl.clearStencil(1); gl.clear(gl.STENCIL_BUFFER_BIT); gl.disable(gl.SCISSOR_TEST); gl.clearStencil(0);
    gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.ALWAYS, 1, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE); gl.colorMask(false, false, false, false); gl.depthMask(false); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.useProgram(this.dep.p);
    for (const [dx, dy] of [[0, 0], [1.5, 1.5], [-1.5, 1.5], [1.5, -1.5], [-1.5, -1.5]]) { const J = G.ident(); J[12] = 0; const V = new Float32Array(vp); for (let c = 0; c < 4; c++) { V[c * 4] += vp[c * 4 + 3] * dx * 2 / w; V[c * 4 + 1] += vp[c * 4 + 3] * dy * 2 / h; } gl.uniformMatrix4fv(this.dep.u.uVP, false, V); for (const [me, M] of mv) { gl.uniformMatrix4fv(this.dep.u.uM, false, M); gl.bindVertexArray(me.vao); gl.drawArrays(gl.TRIANGLES, 0, me.count); } }   /* 가장자리는 1.5픽셀 넉넉히 */
    if (window.__lpDay && this._sway()) {   /* 낮 (형 12/18 '낮 화면도 가볍게'): 나뭇잎 그림자가 늘 살랑거려 화면 전체가 변함 → 2픽셀 가로줄을 여섯 묶음으로 나눠 한 장에 한 묶음씩 새로 칠함 (늦어도 0.1초 안, 그림자가 흐리고 느려 줄은 안 보임) */
      if (!this._kLn) this._kLn = { ...G.program(gl, '#version 300 es\nvoid main() { vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); gl_Position = vec4(p, 0.0, 1.0); }', '#version 300 es\nprecision highp float; uniform vec2 uK; out vec4 o; void main() { if (abs(mod(floor(gl_FragCoord.y / 2.0), uK.x) - uK.y) > 0.5) discard; o = vec4(0.0); }') };
      gl.useProgram(this._kLn.p); gl.uniform2f(this._kLn.u.uK, DAYN, this._dayI = ((this._dayI || 0) + 1) % DAYN); gl.bindVertexArray(this._kClr.vao); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.stencilFunc(gl.EQUAL, 1, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP); gl.colorMask(true, true, true, true); gl.depthMask(true); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.ALWAYS); gl.useProgram(this._kClr.p); gl.uniform3fv(this._kClr.u.uC, this._day ? [0.231, 0.192, 0.161] : [0.004, 0.004, 0.005]); gl.bindVertexArray(this._kClr.vao); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthFunc(this._kDF || gl.LESS); }
  draw(st) { if (this._mir) return this._draw(st); if (window.__gpuT) { window.__st = st; window.__R = this; } const gl = this.gl, ok = KEEP && (st.amp ? !st.amp.ph : !window.__noFPart) /* 포커스도 (형 12/21 '무드보다 포커스가 버벅') */ && !st.toon && !this._clr && !window.__noPart && !(st.bare || window.__shotBare) && !gl.isContextLost(), k = ok ? this._keepKey(st) : ''; this._part = !!(ok && k === this._kKey && this._kItems && Math.abs(st.al - this._kAl) < 0.02 /* 암이 꽤 갔으면 바닥에 비친 것도 새로 */); if (!this._part) this._kAl = st.al; this._kKey = k; if (!ok) this._kItems = null;
    try { this._draw(st); } catch (e) { if (ok && !window.__noPart) { window.__noPart = 1; gl.colorMask(true, true, true, true); gl.depthMask(true); gl.enable(gl.DEPTH_TEST); } throw e; /* 부분 그리기에서 탈이 나면 다음 장면부터 예전 방식 */ } finally { this._part = false; if (KEEP) gl.disable(gl.STENCIL_TEST); } if (!ok || this._clr) this._kItems = null; }
  _fig(K) { const m = this.m, gl = this.gl, Q = m.figQ || (m.figQ = {}), H = m.figH || (m.figH = {}); if (Q[K]) return H[K]; Q[K] = 1;   /* 피규어 모양: 고른 사람만 받음. 점(1/400mm)·면 번호·법선(길이 = 오목한 곳 어둡기), 만드는 법 design_versions/lp-figure-1220 */
    fetch(new URL('../fig/' + { fig: 'horn', violin: 'violin', singer: 'singer', guitar: 'guitar', sax: 'sax', bass: 'bass' }[K] + '.bin?v=1', import.meta.url)).then((q) => { if (!q.ok) throw q.status; return q.arrayBuffer(); }).then((b) => { const [n, c] = new Uint32Array(b, 0, 2), P = new Int16Array(b, 8, n * 3), I = new Uint16Array(b, 8 + n * 6, c), N = new Int8Array(b, 8 + n * 6 + c * 2, n * 3), o = new Float32Array(c * 6); for (let i = 0; i < c; i++) for (let k = 0; k < 3; k++) { o[i * 6 + k] = P[I[i] * 3 + k] / 4e5; o[i * 6 + 3 + k] = N[I[i] * 3 + k] / 127; } if (!gl.isContextLost()) H[K] = G.mesh(gl, o); }).catch(() => { setTimeout(() => { Q[K] = 0; }, 5000); }); }
  stoneTex() { this._lux([]); }   /* TAPE 책상: 돌 그림 자리(15번)에 올림 */
  _lux(items) { const gl = this.gl, F = FLOOR_Z, L = window.__lux || {}, fl = items.find((it) => it[0] === this.m.floor); if (!this._lx) { const tex = (n, wrap) => { const t = gl.createTexture(), im = new Image(); gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array(n === 15 ? [205, 196, 180] : [0, 0, 0])); gl.activeTexture(gl.TEXTURE0);
      im.onload = () => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const a of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, a, wrap); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an && n === 15) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8); gl.activeTexture(gl.TEXTURE0); }; window.__apLd = (window.__apLd || 0) + 1; { const dn = () => { window.__apLd--; }; im.addEventListener('load', dn); im.addEventListener('error', dn); } im.src = new URL('./wood/' + (n === 15 ? 'granite' : 'monstera') + '.webp?v=' + (L.v || 1), import.meta.url).href; return t; };
      this._lx = { g: tex(15, gl.REPEAT), l: tex(14, gl.CLAMP_TO_EDGE) }; }
    gl.activeTexture(gl.TEXTURE14); gl.bindTexture(gl.TEXTURE_2D, this._lx.l); gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D, this._lx.g); gl.activeTexture(gl.TEXTURE0);
    if (!fl) return; fl[2] = L.w || [0.74, 0.67, 0.61]; fl[3] = 0.34; fl[5] = 40; }
  _draw(st) { this.mirror(this, st, this.m.floor); this._ledL = null;
    const gl = this.gl, c = this.canvas, m = this.m, I = G.ident(), info = this.info, ecc = info ? info.ecc : [0, 0];
    const dpr = LITE ? 1 : window.__dprCap ? Math.min(window.__dprCap, window.devicePixelRatio || 1) /* 형 12/18 '벌써 뜨뜻': 아이폰 가로 무드는 해상도 낮춤 */ : Math.min(2, window.__ss || window.devicePixelRatio || 1) /* 아이폰도 2배 (형 2026-12-07 '톱니 느낌') — 예전 1.5 */, w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const cam = this.camera(st);
    const spin = G.Rz(-st.thp), fl = st.flip || 0, flM = (() => { const m = G.ident(), c = Math.cos(fl), s = Math.sin(fl); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; })() /* 판 뒤집기 (형 2026-12-09 A·B면): 지름을 축으로 돌림 */, discM = G.chain(G.T(0, 0, st.discUp || 0), flM, spin, G.T(ecc[0], ecc[1], 0)); /* LP 고르면 판이 위에서 내려앉음 (형 2026-12-01) */
    const cueM = G.chain(G.T(PIVOT_X + 0.042, PIVOT_Y - 0.046, -0.0135), G.Rz(-Math.PI / 2), /* 앞뒤 방향 — 앞쪽으로 (형 2026-12-04: 90° 틀렸던 것) */ G.Ry(-0.42 * Math.max(0, Math.min(1, (st.zt || 0) / 5e-3)))); /* 바늘 높이만큼 레버가 위로 (최대 약 24°) */
    const arm = G.chain(G.T(PIVOT_X, PIVOT_Y, PIVOT_H), G.Rz(st.al), G.Ry(-Math.asin(Math.max(-0.2, Math.min(0.2, st.zt / ARM_LE)))));
    const head = G.chain(arm, G.T(ARM_LE, 0, 0), G.Rz(-ARM_BETA)), armS = G.chain(arm, G.Rz(SANG)), headS = G.chain(arm, G.T(ARM_LE, 0, 0)); // 뒤쪽 추를 일자 관과 한 줄로
    const lensM = G.chain(G.T(STROBE[0] + 0.7026 * 0.0185, STROBE[1] + 0.7115 * 0.0185, 0), G.Rz(0.7917));
    this._ledL = st.model === 'vintage' || CPT(st) ? null : [STROBE[0] + 0.7026 * 0.0225, STROBE[1] + 0.7115 * 0.0225, DECK_Z + 0.006, st.motor ? 1 : 0];   /* 형 12/12 'LP 2·3·4는 불빛 없어야, 1에만 해당' */   /* 형 12/12 '노브 주황 불빛이 바닥·윗판에도': 렌즈 앞 작은 점 조명 */
    const on = st.motor ? 1 : 0, r33 = st.led33 != null ? st.led33 : (st.rpm < 40 || st.rpm > 70), // Album Library: 둘째 버튼 = 곡 시작 버튼 불
      r45 = st.led45 != null ? st.led45 : st.rpm > 40, off = [0, 0, 0];
    const glow = (k, col = AMBER) => col.map((v) => v * 2.2 * k), bOn = [st.press === 0 ? 1 : 0, r33 && on ? 1 : 0, r45 ? 1 : 0, st.press === 3 ? 1 : 0];   /* 단추 불 넷: 앞(누를 때만) · 재생 중 · 리턴(돌아가는 동안) · 뒤(누를 때만) */
    // [mesh, model, albedo, roughness, metalness, mode, emissive]
    const D = G.T(0, 0, MD);
    const cartK = this.carts[st.cart] ? st.cart : 'orig', vCart = cartK !== 'orig';
    const cartItems = (M) => this.carts[cartK].map(([mesh, col, rough, metal, ext, off3]) => [mesh, off3 ? G.chain(M, G.T(...off3)) : M, col, rough, metal, metal >= 1 ? 1 : 0 /* 금속 부품은 크롬처럼 반사 */, off, ext || null]);
    const items = [
      [m.floor, D, [0.020, 0.020, 0.022], 0.55, 0, 5, off], [m.feet, D, BLACK, 0.8, 0, 0, off],
      [m.body, D, (st.skin && st.skin.body) || BLACK, (st.skin && st.skin.rough) || 0.62, 0, st.skin && st.skin.wood ? 7 : 0, off, st.skin ? [st.skin.coat || 0, st.skin.amb || 0] : null], [m.plate, D, (st.skin && st.skin.plate) || [0.045, 0.047, 0.052], (st.skin && st.skin.rough) || 0.46, st.skin ? st.skin.metal : 0.75, st.skin && st.skin.wood ? 7 : 2, off, st.skin ? [st.skin.coat || 0, st.skin.amb || 0] : null], // Album Library: 몸체 색 (형 2026-11-28)
      [m.aPlatter, spin, st.toon && st.skin && st.skin.body && (st.skin.body[0] + st.skin.body[1] + st.skin.body[2]) / 3 > 0.4 ? [0.50, 0.50, 0.52] : [0.035, 0.035, 0.038], /* 일러스트 + 밝은 몸체: 플래터 옆면을 밝은 회색으로 (형 2026-12-01) */ 0.05, 0, 0, off, [1.0, 1.6]] /* 검정 아크릴: 광택 코팅 + 주변광 (형 2026-11-29) */, ...(m.tMot && (!st.model || st.model === 'modern') ? [(() => { const K = st.skin && !st.skin.clear && !st.skin.wood ? st.skin : null; return [m.tMot, I, (K && K.plate) || [0.045, 0.047, 0.052], (K && K.rough) || 0.40, K ? K.metal : 0.75, 2, off, K ? [K.coat || 0, K.amb || 0] : null]; })() /* 형 12/23 '모니터에서는 차이가 나네, 같은 재질로': 결 처리도 윗판과 같게(2) · 몸체와 같은 색, 나무·투명 몸체에선 검정 */, [m.tGap, I, [0.004, 0.004, 0.004], 0.9, 0, 0, off], [m.tPul, G.chain(G.T(this.lp1P[0], this.lp1P[1], 0), G.Rz(-st.thp * this.lp1K)), [0.040, 0.041, 0.045], 0.34, 0.55, 0, off, [0.10, 0.9]] /* 형 12/23 '금색 말고 검은색 통일' (전: 황동 [0.70,0.455,0.20] 거침 0.36 금속 0.74) */, [m.tBelt, I, [0.030, 0.030, 0.032], 0.38, 0, 0, off, [0.35, 1.0]] /* 고무띠에 빛이 살짝 걸리게 — 검은 몸체에서도 선이 보이게 */] : []), [m.aMat, spin, [0.010, 0.010, 0.010], 0.9, 0, 0, off],
      [m.spindle, I, CHROME, 0.14, 1, 1, off],
      [m.strobe, D, [0.02, 0.02, 0.022], 0.4, 0.5, 0, off], [m.lens, G.chain(D, lensM), [0.15, 0.01, 0.01], 0.3, 0, 0, [2.4 * on, 0.16 * on, 0.05 * on]],
      ...m.btnL.map((mb, k) => [mb, G.chain(D, G.T(0, LP1R, k === st.press ? -0.0018 : 0)), [0.028, 0.028, 0.030], 0.42, 0.3, 0, off]), /* 누른 버튼 1.8mm 들어감 */ [m.slot, G.chain(D, (() => { const M = G.T(0.0175, LP1R, 0); M[0] = 0.9; return M; })()) /* 형 12/20 'LP 1도 왼쪽 10% 줄여' */, [0.004, 0.004, 0.004], 0.25, 0, 0, off],
      ...m.bLed.map((mb, k) => [mb, G.chain(D, G.T(0, LP1R, st.press === k ? -0.0018 : 0)), [0.62, 0.62, 0.62], 0.3, 0, 0, k === 2 ? glow(bOn[2], [1.0, 0.10, 0.07]) : glow(bOn[k])]),
      [m.ledPitch, G.chain(D, G.T(0.009, LP1R, 0)) /* 홈이 짧아진 만큼 초록 불도 같이 */, [0.01, 0.05, 0.02], 0.3, 0, 0, glow(st.ledPitch != null ? st.ledPitch : 1, [0.2, 1.0, 0.35])], [m.fader, G.T(st.faderY || 0, LP1R, MD), [0.028, 0.028, 0.030], 0.42, 0.3, 0, off],
      [m.postM, I, [0.020, 0.020, 0.022], 0.38, 0.6, 0, off], [m.tower, I, [0.020, 0.020, 0.022], 0.38, 0.6, 0, off], [m.towerCap, I, CHROME, 0.16, 1, 0, off], [m.cueLever, cueM, CHROME, 0.16, 1, 0, off],
      [m.tube, arm, [0.30, 0.30, 0.32], 0.16, 1, 0, off], [m.rear, armS, [0.30, 0.30, 0.32], 0.16, 1, 0, off], [m.weight, armS, [0.022, 0.022, 0.024], 0.42, 0.7, 0, off], [m.dial, armS, CHROME, 0.28, 1, 0, off],
      [m.collar, headS, CHROME, 0.2, 1, 0, off], [m.shell, headS, [0.004, 0.004, 0.0045], 0.2, 0.4, 0, off] /* 형 12/16 '카트리지가 기기 색이랑 같아 못 찾음 → 암 관처럼 블랙': 짙은 검정 + 살짝 광택 */, ...cartItems(headS),
    ];
    const armV = G.chain(arm, G.Rz(VANG)); // 빈티지: 뒤쪽 추를 일자 관과 한 줄로
    if (st.model === 'dj') { /* LP 3 DJ 턴테이블: LP 1 몸체·버튼 + 알루미늄 플래터(옆 스트로브 점)·펠트 매트·S자 톤암·세로 볼륨 */
      const D = I; /* LP 3: 몸체를 LP 1보다 1cm 높게 — 판받침 옆면이 얇게 (형 2026-12-07 '두께 너무 높지 않니') */ const KN = G.chain(D, G.T(DJF.x, DJF.y0, 0), G.Rz(0.75 * Math.PI - (st.dialV == null ? 0.5 : st.dialV) * 1.5 * Math.PI)), BLU = [0.10, 0.45, 1.0], ICB = [0.05, 0.22, 0.60], BTN = [0.030, 0.030, 0.032], DK = [0.018, 0.018, 0.020], ALU = [0.56, 0.57, 0.59], DB = G.chain(D, G.T(0, DJR, 0))   /* 형 12/19 단추 넷: 리턴이 파란 링에 안 걸치게 조금 더 앞으로 (옛 -0.003) */, pr = (k) => (st.press === k ? G.chain(DB, G.T(0, 0, -0.0018)) : DB);   /* 버튼 줄 3mm 앞으로: 파란 링과 안 부딪히게 (형 2026-12-07) */
      items.length = 0;
      items.push([m.floor, D, [0.020, 0.020, 0.022], 0.55, 0, 5, off], [m.djFeet, D, BLACK, 0.7, 0, 0, off], [m.djFeetR, D, [0.62, 0.63, 0.65], 0.2, 1, 1, off],
        [m.djBody, D, (st.skin && st.skin.body) || [0.50, 0.51, 0.53], (st.skin && st.skin.rough) || 0.40, 0, 0, off, st.skin ? [st.skin.coat || 0, st.skin.amb || 0] : [0.1, 0.5]],
        [m.djPlate, D, (st.skin && st.skin.plate) || [0.58, 0.59, 0.61], (st.skin && st.skin.rough) || 0.38, st.skin ? st.skin.metal : 0.85, 2, off, st.skin ? [st.skin.coat || 0, st.skin.amb || 0] : [0.1, 0.5]],
        [m.djPlatter, spin, ALU, 0.22, 1, 1, off], [m.djSlope, spin, [0.020, 0.020, 0.022], 0.45, 0.3, 0, off], [m.djDots, spin, [0.78, 0.79, 0.81], 0.25, 1, 1, off], [m.djMat, spin, [0.012, 0.012, 0.013], 0.95, 0, 0, off],
        [m.spindle, I, CHROME, 0.14, 1, 1, off],
        [m.djRing, G.T(0, 0, DECK_Z + 0.0002), [0.02, 0.06, 0.16], 0.3, 0, 0, glow(on ? 0.9 : 0.12, BLU)],
                ...m.btnL.map((mb, k) => [mb, pr(k), BTN, 0.42, 0.3, 0, off]),
        ...m.bLed.map((mb, k) => [mb, pr(k), ICB, 0.3, 0, 0, glow(bOn[k] ? 1 : 0.25, BLU)]),   /* 꺼져 있어도 파란 아이콘, 켜지면 밝게 (형 2026-12-07) */   /* 버튼 아이콘 불도 파랑 (형 2026-12-07) */
        [m.strobe, D, [0.02, 0.02, 0.022], 0.4, 0.5, 0, off], [m.lens, G.chain(D, lensM), [0.01, 0.04, 0.15], 0.3, 0, 0, glow(2.4 * on, BLU)],   /* 형 12/20: 왼쪽 앞 파란 조명 */
        [m.djKnob, KN, DK, 0.42, 0.3, 0, off], [m.djKnobCap, KN, [0.045, 0.045, 0.048], 0.30, 0.6, 0, off], [m.djFadLine, KN, [0.95, 0.95, 0.95], 0.4, 0, 0, off],   /* 볼륨 다이얼: st.dialV 0~1 → 왼쪽 아래(−135°)에서 시계 방향 270° */);
      if (st.toon || window.__djArmOld) items.push(
        [m.djPost, I, DK, 0.38, 0.6, 0, off], [m.tower, I, DK, 0.38, 0.6, 0, off], [m.towerCap, I, CHROME, 0.16, 1, 0, off], [m.cueLever, cueM, CHROME, 0.16, 1, 0, off],
        [m.djTube, arm, ALU, 0.14, 1, 1, off], [m.rear, arm, ALU, 0.14, 1, 1, off], [m.weight, arm, DK, 0.42, 0.7, 0, off], [m.dial, arm, CHROME, 0.28, 1, 0, off],
        [m.vCollar, head, CHROME, 0.18, 1, 1, off], [this.vPlate, head, DK, 0.30, 0.3, 0, off], [this.cant, head, CHROME, 0.2, 1, 0, off], ...cartItems(head), [m.vLift, head, CHROME, 0.2, 1, 0, off]);
      else { /* 형 12/23 'LP 1·2 암이랑 헤드셸이 거의 유사, LP 2를 테크닉스 모델과 비슷하게' (djkit.js). 옛 모양은 window.__djArmOld */
        const K = this._djK = this._djK || djKit(gl, { px: this._vPiv[0], py: this._vPiv[1], H: PIVOT_H, deck: DECK_Z, path: DJTUBE, restPt: this._djRest }), P = (A, M) => { for (const [mm, c, ro, me] of A) items.push([mm, M, c, ro, me, 0, off]); };
        P(K.W, I); P(K.L, G.chain(G.T(this._vPiv[0] + 0.0235, this._vPiv[1] - 0.0215, DECK_Z + 0.0168), G.Rz(-1.18), G.Ry(-0.38 * Math.max(0, Math.min(1, (st.zt || 0) / 5e-3))))); items.push([K.tube, arm, [0.60, 0.605, 0.62], 0.15, 1, 0, off]); P(K.A, arm); P(K.H, head); items.push([this.cant, head, CHROME, 0.2, 1, 0, off], ...cartItems(head)); }   /* 형 12/13 '주황색 팁인데 왜 파란색': 고른 카트리지 색 그대로 (전: 12/07 '팁도 블루'로 늘 파랑 덮어씀 — 파랑은 카트리지 목록의 Blue로) */
    }
    if (st.model === 'vintage') { // 빈티지 아이들러: 나무 받침대 · 크림(또는 고른 색) 상판 · 은색 플래터와 톤암 (형 2026-11-29)
      const WOODS = { oak: [0.22, 0.135, 0.065], honey: [0.27, 0.080, 0.010], walnut: [0.075, 0.034, 0.014], cherry: [0.17, 0.035, 0.020], black: [0.008, 0.0075, 0.0075], bubinga: [0.20, 0.06, 0.035] }, PLATES = { cream: [0.42, 0.39, 0.31], grey: [0.26, 0.27, 0.28] }; // 나무 3 · 상판 2 (형 2026-11-29)
      const pc = PLATES[st.vplate] || PLATES.cream, wood = WOODS[st.vwood] || WOODS.walnut, SILVER = [0.70, 0.71, 0.73];
      items.length = 0;
      items.push([m.floor, G.T(0, 0, -0.0325), /* 받침 높이 85%에 맞춰 바닥도 올림 */ [0.020, 0.020, 0.022], 0.55, 0, 5, off],
        [m.vPlinth, I, wood, 0.40, 0, 7, off, [st.vwood === 'black' ? 0.25 : 0.40, st.vwood === 'black' ? 0.06 : 0.15]], /* 검정 나무 받침은 더 어둡게 (형 2026-11-29) */
        [m.vPlate, I, pc, 0.72, 0.25, 8, off, [0.0, 0.45]], /* 해머톤 도장: 광택 코팅 없음 (형 2026-11-29) */ [m.vArmBoard, I, [0.014, 0.014, 0.015], 0.45, 0, 0, off, [0.4, 0.3]],
        [m.platter, spin, [0.50, 0.51, 0.53], 0.22, 1, 3, off], ...(st.toon ? [] : [[m.vDots, spin, [0.015, 0.015, 0.016], 0.5, 0, 0, off]]), /* 일러스트: 플래터 테두리 점(스트로브)은 오돌토돌해 보여 뺌 (형 2026-12-01) */ [m.mat, spin, [0.010, 0.010, 0.010], 0.9, 0, 0, off],
        [m.spindle, I, CHROME, 0.14, 1, 1, off], /* 뒤쪽 사각 버튼은 기능이 없어 뺌 (형 2026-11-29) */ ...m.vBtn.map((mb, k) => [mb, G.T(0, VR, k === st.press ? -0.0025 : 0), SILVER, 0.18, 1, 0, off]),
        [m.fader, G.T((st.faderY || 0) - 0.036, 0.001, 0) /* 형 12/20 '볼륨 흰색판 안으로': 나무 위 → 흰 판 안 (아이폰 세로에서 화면 밖으로 잘려 Roon 볼륨을 못 만졌음) */, [0.028, 0.028, 0.030], 0.42, 0.3, 0, off], [m.slot, (() => { const M = G.T(-0.036 + 0.175 * 0.1, 0.001, 0); M[0] = 0.9; return M; })() /* 형 12/20 '왼쪽은 10프로 줄여' */, [0.004, 0.004, 0.004], 0.25, 0, 0, off], // 흰 판 윗면
        ...m.vLed.map((mb, k) => [mb, G.T(0, VR, st.press === k ? -0.0025 : 0), [0.62, 0.62, 0.62], 0.3, 0, 0, k === 2 ? glow(bOn[2], [1.0, 0.10, 0.07]) : glow(bOn[k])]));
      if (st.toon || window.__vArmOld) items.push(
        [m.tower, I, [0.020, 0.020, 0.022], 0.38, 0.6, 0, off], [m.postV, I, [0.020, 0.020, 0.022], 0.38, 0.6, 0, off], [m.towerCap, I, SILVER, 0.16, 1, 0, off], [m.cueLever, cueM, SILVER, 0.16, 1, 0, off],
        [m.vTube, arm, SILVER, 0.12, 1, 1, off], [m.vRear, armV, SILVER, 0.12, 1, 1, off], [m.weight, armV, [0.025, 0.025, 0.027], 0.35, 0.6, 0, off], [m.dial, armV, CHROME, 0.28, 1, 0, off],
        [m.vCollar, head, CHROME, 0.18, 1, 1, off], ...(vCart ? [[this.vPlate, head, [0.010, 0.010, 0.011], 0.18, 0.2, 0, off], [this.cant, head, CHROME, 0.2, 1, 0, off], ...cartItems(head)] : [[m.vShell, head, [0.010, 0.010, 0.011], 0.18, 0.2, 0, off]]), /* 형 2026-12-06: 카트리지를 고르면 헤드셸 판 + 그 카트리지 */ [m.vBadge, head, [0.75, 0.55, 0.18], 0.25, 1, 1, off], [m.vLift, head, [0.78, 0.58, 0.20], 0.25, 1, 0, off]);
      else { /* 형 12/23 '기기는 옛날 건데 암이랑 헤드셸은 현대적임' → 옛 정밀 톤암 (armkit.js). 옛 모양은 window.__vArmOld */
        const K = this._vK = this._vK || armKit(gl, { px: this._vPiv[0], py: this._vPiv[1], H: PIVOT_H, deck: DECK_Z - 0.001, rest: this._vRest, path: VTUBE }), P = (A, M) => { for (const [mm, c, ro, me] of A) items.push([mm, M, c, ro, me, 0, off]); };
        P(K.W, I); P(K.L, cueM); items.push([K.tube, arm, [0.60, 0.60, 0.60], 0.16, 1, 0, off]); P(K.V, armV);
        { const h = K.hook, a = [0, 1, 2].map((k) => armV[k] * h[0] + armV[4 + k] * h[1] + armV[8 + k] * h[2] + armV[12 + k]), d = K.loop.map((v, k) => v - a[k]), l = Math.hypot(...d), x = d.map((v) => v / l), y = [-x[1], x[0], 0], yl = Math.hypot(y[0], y[1]) || 1; y[0] /= yl; y[1] /= yl; const z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; items.push([K.thread, new Float32Array([...d, 0, ...y, 0, ...z, 0, ...a, 1]), [0.55, 0.53, 0.48], 0.6, 0, 0, off]); }
        if (vCart) { P(K.shell, head); items.push([this.cant, head, CHROME, 0.2, 1, 0, off], ...cartItems(head)); } else P(K.H, head); }
    }
    if (st.model === 'slim') { const WH = st.slimFin === 'white', BK = WH ? [0.80, 0.80, 0.79] : [0.0052, 0.0052, 0.0056], SH = [BK, 0.95, 0, 0, off, [0, 0.6]];   /* CD 4와 같은 무광 검정 */
      this._clr = null; items.length = 0;
      items.push([m.floor, G.T(0, 0, SL_DROP), [0.020, 0.020, 0.022], 0.55, 0, 5, off], [m.sFeet, I, [0.006, 0.006, 0.006], 0.9, 0, 0, off], [m.sBase, I, ...SH], [m.sSeam, I, WH ? [0.10, 0.10, 0.10] : [0.0010, 0.0010, 0.0010], 0.95, 0, 0, off], [m.sTop, I, ...SH], [m.sPost, I, ...SH], [m.sMot, I, ...SH], [m.sPul, I, [0.62, 0.63, 0.65], 0.28, 1, 0, off], [m.sBelt, I, [0.0045, 0.0045, 0.0048], 0.42, 0, 0, off, [0.10, 0.7]] /* 검은 고무 — 조명에 갈색으로 뜨지 않게 짙게 */,
        [m.sPlat, spin, ...SH], [m.mat, spin, [0.010, 0.010, 0.010], 0.9, 0, 0, off], [m.spindle, I, CHROME, 0.14, 1, 1, off],
        [m.sArm, arm, WH ? [0.74, 0.74, 0.73] : [0.115, 0.118, 0.125] /* 검은 몸체에선 회색 팔 (형 12/21 '전체가 검은색이라 눈에 안 띄어') */, WH ? 0.70 : 0.50, 0, 0, off, [0.05, 0.8]], [m.sCart, arm, WH ? [0.0060, 0.0060, 0.0064] : [0.115, 0.118, 0.125] /* 팁도 팔과 같은 회색 (형 12/21) */, WH ? 0.75 : 0.50, 0, 0, off, WH ? [0, 0.7] : [0.05, 0.8]], [m.sCant, arm, [0.62, 0.63, 0.65], 0.25, 1, 0, off], [m.sTip, arm, [0.7, 0.7, 0.72], 0.2, 1, 0, off]);
      if (st.slimFin === 'clear') { /* 형 12/22 'LP4도 투명모드': 몸체·기둥·판받침은 유리, 속 부품은 크롬 */ const GLASS = [m.sFeet, m.sBase, m.sTop, m.sSeam, m.sPost, m.sMot, m.sPlat, m.mat];   /* sFeet = 몸체 크기 검은 받침판 → 검은 네모로 비쳐서 뺌 */ for (let k = items.length - 1; k >= 0; k--) if (GLASS.includes(items[k][0])) items.splice(k, 1);
        this._xrN = items.length; items.push([m.sxBear, I, [0.70, 0.52, 0.22], 0.25, 1, 1, off], [m.sxShaft, I, CHROME, 0.14, 1, 1, off], [m.sxMot, I, [0.58, 0.59, 0.61], 0.28, 1, 1, off], [m.sxArmB, I, [0.60, 0.61, 0.63], 0.25, 1, 1, off], [m.sxBoard, I, [0.012, 0.012, 0.013], 0.5, 0, 0, off], [m.sxWire, I, [0.015, 0.015, 0.016], 0.4, 0, 0, off]);   /* 칩은 하얀 네모로 튀어서 뺌 */
        this._clr = { edge: [m.sEdge, I], items: [[m.sBase, I, 0.13, 0], [m.sTop, I, 0.13, 0], [m.sSeam, I, 0.10, 0], [m.sPost, I, 0.13, 0], [m.sMot, I, 0.13, 0], [m.sPlat, spin, 0.16, 0]] }; } }
    if (st.model === 'compact') { /* LP 4 작은 상자형 (형 2026-12-09): 무광 색 상자 · 앞면 스피커·버튼·노브 · LP 1 일자 톤암 */
      const sk = st.skin || { body: [0.62, 0.56, 0.44], rough: 0.55 }, SIL = [0.70, 0.71, 0.73], F = CPF;
      const pr = (k) => (st.press === k ? G.T(0, 0.0022, 0) : I);   /* 누른 버튼은 안으로 2.2mm */
      const KN = G.chain(G.T(F.kx, F.y, F.z), RX(Math.PI / 2), G.Rz(0.75 * Math.PI - (st.dialV == null ? 0.5 : st.dialV) * 1.5 * Math.PI));   /* 볼륨 노브: 앞에서 볼 때 왼쪽 아래(작게)→ 시계 방향 270° (크게) */
      items.length = 0;
      items.push([m.floor, G.T(0, 0, CP_DROP), [0.020, 0.020, 0.022], 0.55, 0, 5, off], [m.cFeet, I, [0.03, 0.03, 0.032], 0.8, 0, 0, off],
        [m.cBody, I, sk.body, sk.rough || 0.55, 0, 0, off, [sk.coat || 0.08, sk.amb || 0.35]],
        [m.cPlatter, spin, [0.030, 0.030, 0.033], 0.35, 0.2, 0, off], [m.mat, spin, [0.010, 0.010, 0.010], 0.9, 0, 0, off],
        [m.spindle, I, CHROME, 0.14, 1, 1, off],
        [m.cSpk, I, sk.body, sk.rough || 0.55, 0, 11, off, [sk.coat || 0.08, sk.amb || 0.35]] /* 몸체 색 그대로, 구멍만 (금속판·은색 테두리 뺌) */, /* 이어폰 구멍 숨김 (형 2026-12-09) — 다시 켜려면 [m.cJack, ...], [m.cJackHole, ...] 를 여기 다시 넣기 */
        ...m.cBtn.map((mb, k) => [mb, pr(k), sk.body, sk.rough || 0.55, 0, 0, off, [sk.coat || 0.08, sk.amb || 0.35]]),   /* 형 2026-12-09: 단추도 몸체 색 */
        ...m.cIco.map((mb, k) => [mb, pr(k), [0.03, 0.03, 0.03], 0.4, 0, 0, glow(bOn[k] ? 1.6 : 0.55, [1, 1, 1])]),   /* 형 '불 들어오는 게 안 보임': 형 '누르기 전에 불이 들어와 있어야': 평소에도 흰 불, 작동 중인 단추는 더 밝게 */
        [m.cKnobRing, I, sk.body.map((v) => v * 0.8), sk.rough || 0.55, 0, 0, off, [sk.coat || 0.08, sk.amb || 0.35]], [m.cKnob, KN, sk.body, sk.rough || 0.55, 0, 0, off, [sk.coat || 0.08, sk.amb || 0.35]] /* 노브도 몸체 색 */, [m.cKnobLine, KN, [0.05, 0.05, 0.05], 0.5, 0, 0, glow(0.55, [1, 1, 1])] /* 형 '볼륨도': 노브 표시선에 늘 흰 불 */,
        [m.cPivot, I, [0.016, 0.016, 0.018], 0.45, 0.2, 0, off], [m.cPivotCap, I, SIL, 0.22, 1, 1, off], [m.cRest, I, [0.016, 0.016, 0.018], 0.5, 0.1, 0, off], /* 큐 레버 숨김 (형 2026-12-09 '아예 빼자') — 다시 켜려면 [m.cueLever, cueM, [0.016, 0.016, 0.018], 0.45, 0.1, 0, off] */
        [m.cTube, arm, [0.78, 0.79, 0.81], 0.22, 0.55, 0, off, [0.4, 0.9]] /* 밝은 은색: 거울 금속이면 검게 비쳐서 */, [m.cWeight, arm, [0.016, 0.016, 0.018], 0.45, 0.2, 0, off],
        [m.cShell, headS, [0.014, 0.014, 0.015], 0.4, 0.2, 0, off], [m.cCart, headS, [0.02, 0.02, 0.022], 0.45, 0.1, 0, off], [m.cTip, headS, [0.85, 0.58, 0.12], 0.3, 1, 0, off]);   /* LP 4 단순 톤암 */
      this._clr = null;
      if (sk.clear) { /* 형 2026-12-09: 메인 색(한 색 모드)이 켜져 있어도 투명이 이김 */ /* 투명 (형 2026-12-09): 몸체·플래터·단추·노브는 맑은 아크릴(따로 반투명으로), 속 부품을 그림 */
        const GLASS = [m.cBody, m.cPlatter, m.mat, m.cSpk, m.cKnob, m.cKnobRing, ...m.cBtn]; for (let k = items.length - 1; k >= 0; k--) if (GLASS.includes(items[k][0])) items.splice(k, 1);
        const C = this.CLR, pul = G.chain(G.T(C.MX, C.MY, 0), G.Rz(-st.thp * 7.4));   /* 풀리는 밑 플래터 지름비만큼 빨리 */
        const ALU = [0.62, 0.63, 0.66], DK = [0.018, 0.018, 0.020], CU = [0.72, 0.42, 0.20];
        this._xrN = items.length;   /* 여기부터 넣는 속 부품 = 엑스레이로 그릴 것 */
        items.push([m.xBear, I, [0.70, 0.52, 0.22], 0.25, 1, 1, off], [m.shaftC, I, CHROME, 0.14, 1, 1, off], [m.xSub, spin, ALU, 0.22, 1, 1, off], [m.xMotor, I, [0.58, 0.59, 0.61], 0.28, 1, 1, off], [m.xPulley, pul, CHROME, 0.15, 1, 1, off],
          [m.xBelt, I, [0.012, 0.012, 0.012], 0.55, 0, 0, off], [m.xBoard, I, GLASSL ? [0.016, 0.018, 0.021] : [0.010, 0.060, 0.030], 0.45, 0, 0, off, [0.3, 0.4]], [m.xStand, I, ALU, 0.3, 1, 0, off], [m.xChip, I, DK, 0.4, 0.1, 0, off],
          [m.xCap, I, [0.02, 0.05, 0.16], 0.35, 0.2, 0, off, [0.4, 0.4]], [m.xDamp, I, [0.012, 0.012, 0.012], 0.8, 0, 0, off], ...this.partItems(this.xParts, I, off),
          [m.xPlate, I, [0.34, 0.35, 0.37], 0.32, 1, 1, off], [m.xSpring, I, [0.60, 0.61, 0.63], 0.2, 1, 1, off], [m.xSpBase, I, [0.25, 0.26, 0.28], 0.35, 1, 0, off], [m.xBolt, I, [0.55, 0.56, 0.58], 0.25, 1, 1, off],
          [m.xMotorBand, I, [0.12, 0.12, 0.13], 0.4, 0.6, 0, off], [m.xShaft, I, CHROME, 0.15, 1, 1, off], [m.xPulMark, pul, [0.02, 0.02, 0.02], 0.4, 0.5, 0, off], [m.xBasket, I, [0.30, 0.31, 0.33], 0.3, 1, 0, off],
          [m.xBeltM[Math.floor((((-st.thp * 0.0468 / this.beltSpc) % 1) + 1) % 1 * 12) % 12], I, [0.030, 0.030, 0.030], 0.5, 0, 0, off], [m.xSw, I, DK, 0.45, 0.1, 0, off], [m.xPot, I, [0.20, 0.21, 0.22], 0.3, 1, 0, off],
          [m.xCone, I, [0.035, 0.035, 0.037], 0.7, 0, 0, off], [m.xMag, I, [0.40, 0.41, 0.43], 0.25, 1, 1, off], [m.xWireR, I, [0.45, 0.02, 0.02], 0.4, 0, 0, off], [m.xWireK, I, [0.015, 0.015, 0.016], 0.4, 0, 0, off], [m.xArmBase, I, CU.map((v) => v * 0.6), 0.3, 1, 0, off]);
        this._clr = { edge: [m.xEdge, I], items: [[m.cBody, I, 0.13, 0], [m.cPlatter, spin, 0.16, 0], [m.cSpk, I, 0.22, 11], [m.cKnob, G.chain(G.T(CPF.kx, CPF.y, CPF.z), RX(Math.PI / 2), G.Rz(0.75 * Math.PI - (st.dialV == null ? 0.5 : st.dialV) * 1.5 * Math.PI)), 0.30, 0], [m.cKnobRing, I, 0.30, 0], ...m.cBtn.map((mb, k) => [mb, st.press === k ? G.T(0, 0.0022, 0) : I, 0.30, 0])] }; }
    }
    if (st.model !== 'compact') { const p = st.model === 'vintage' ? 'vr' : st.model === 'slim' ? 'sl' : 'lr', WHS = st.slimFin === 'white', n0 = items.length; const off2 = [0, 0, 0], RI = st.model === 'dj' ? G.T(0, 0, DJ_REAR) : I; /* 형 12/23 '뒷판 아래에 선 단자가 있어': LP 2는 몸체가 얇아 단자·나사·글자를 뒷판 가운데로 올림 */ items.push([m[p + 'rca'], RI, [0.78, 0.62, 0.34], 0.5, 0.6, 0, off2, [0.3, 1.6]], [m[p + 'rcaHole'], RI, [0.006, 0.006, 0.006], 0.9, 0, 0, off2], [m[p + 'ringW'], RI, [0.80, 0.80, 0.78], 0.5, 0, 0, off2, [0.2, 1.0]], [m[p + 'ringR'], RI, [0.60, 0.05, 0.04], 0.5, 0, 0, off2, [0.2, 1.0]],
      [m[p + 'gnd'], RI, [0.72, 0.72, 0.74], 0.3, 1, 0, off2], ...(p === 'vr' ? [[m.vrdc, RI, [0.02, 0.02, 0.022], 0.7, 0, 0, off2]] /* 전원선(vrdcHole) 안 그림 — 지저분 (형 2026-12-08) */ : [[m[p + 'dc'], RI, [0.65, 0.65, 0.67], 0.3, 1, 0, off2], [m[p + 'dcHole'], RI, [0.008, 0.008, 0.008], 0.9, 0, 0, off2]]), [m[p + 'sw'], RI, [0.03, 0.03, 0.032], 0.5, 0, 0, off2], [m[p + 'screws'], RI, [0.55, 0.55, 0.57], 0.35, 1, 0, off2]); this._rearN = 9; if (p === 'sl' && st.slimFin === 'clear') { const q = items.splice(n0); items.splice(this._xrN, 0, ...q); this._xrN += q.length; } /* 투명: 속 부품(크롬)보다 앞에 둬야 빨강·흰색이 제 색 */ } /* 뒷면 (형 2026-12-01) — LP 4는 단자판 두 장 (형 12/23) */
    if ((st.model === 'modern' || st.model === 'dj') && st.skin && st.skin.clear) { /* 투명 LP 1·LP 3 = 다이렉트 구동 속 (형 2026-12-09) */
      const dj = st.model === 'dj', Dz = dj ? I : G.T(0, 0, MD), GLASS = dj ? [m.djBody, m.djPlate, m.djPlatter, m.djSlope, m.djMat] : [m.body, m.plate, m.aPlatter, m.aMat];
      for (let k = items.length - 1; k >= 0; k--) if (GLASS.includes(items[k][0])) items.splice(k, 1);
      const rot = G.chain(Dz, spin), CU = [0.62, 0.30, 0.10], DK = [0.02, 0.02, 0.022];
      this._xrN = items.length;
      if (!dj) { const pul = G.chain(Dz, G.T(this.pMot[0], this.pMot[1], 0), G.Rz(-st.thp * 7.5)), B = this.pBelt, ph = Math.floor((((-st.thp * B.rs / B.spc) % 1) + 1) % 1 * 12) % 12;   /* LP 1 벨트 구동 */
        items.push([m.pSub, rot, [0.60, 0.61, 0.63], 0.22, 1, 1, off], /* 속 벨트·풀리는 안 그림: 벨트가 윗판으로 나옴 (12/23) */
          [m.pBear, Dz, [0.70, 0.52, 0.22], 0.25, 1, 1, off], [m.shaftL, I, CHROME, 0.14, 1, 1, off], [m.pBall, Dz, CHROME, 0.1, 1, 1, off], [m.pMotor, Dz, [0.58, 0.59, 0.61], 0.28, 1, 1, off], [m.pMotorR, Dz, [0.012, 0.012, 0.012], 0.8, 0, 0, off],
          [m.pBoard, Dz, GLASSL ? [0.016, 0.018, 0.021] : [0.02, 0.10, 0.04], 0.45, 0, 0, off, [0.3, 0.4]], ...this.partItems(this.pParts, Dz, off),
          [m.pWireR, Dz, [0.45, 0.02, 0.02], 0.4, 0, 0, off], [m.pWireW, Dz, [0.70, 0.70, 0.68], 0.4, 0, 0, off], [m.pArm, Dz, [0.30, 0.31, 0.33], 0.3, 1, 1, off]);
      } else items.push([m.dRotor, rot, [0.06, 0.06, 0.065], 0.35, 0.8, 0, off], [m.dMag, rot, [0.30, 0.04, 0.03], 0.45, 0.2, 0, off], [m.dMag2, rot, [0.04, 0.06, 0.25], 0.45, 0.2, 0, off], [m.dCoil, Dz, CU, 0.35, 1, 0, off, [0.2, 0.5]], [m.dCore, Dz, [0.30, 0.31, 0.33], 0.35, 1, 0, off],
        [m.dBear, Dz, [0.70, 0.52, 0.22], 0.25, 1, 1, off], [m.shaftD, I, CHROME, 0.14, 1, 1, off], [m.dBoard, Dz, GLASSL ? [0.016, 0.018, 0.021] : [0.36, 0.17, 0.05], 0.5, 0, 0, off, [0.2, 0.4]], ...this.partItems(this.dParts, Dz, off),
        ...(GLASSL ? [] : [[m.dChassis, Dz, [0.56, 0.57, 0.59], 0.42, 1, 0, off, [0.1, 0.5]]]) /* 형 12/19 '밑판이 있을 경우 구조적으로 투명하게': 쇠 밑판을 유리로 (_clr에서 그림) */, [m.dBoss, Dz, [0.50, 0.51, 0.53], 0.35, 1, 0, off], [m.dCup, Dz, [0.20, 0.21, 0.23], 0.35, 1, 1, off], [m.dHeat, Dz, [0.62, 0.63, 0.66], 0.3, 1, 1, off],
        [m.dBigCap, Dz, [0.03, 0.05, 0.20], 0.35, 0.2, 0, off, [0.4, 0.4]], /* m.dPot 뺌 (12/19): 옛 밀기식 볼륨의 속 부품 — LP 2 볼륨은 다이얼로 바뀌어 하얀 막대로만 보였음 */ [m.dSw, G.chain(Dz, G.T(0, dj ? DJR : LP1R, 0)), [0.02, 0.02, 0.022], 0.45, 0.1, 0, off], [m.dArmMech, Dz, [0.40, 0.41, 0.43], 0.3, 1, 1, off], [m.dArmSpring, Dz, [0.66, 0.67, 0.69], 0.2, 1, 1, off],
        [m.dTrans, Dz, [0.28, 0.29, 0.31], 0.45, 1, 0, off], [m.dTransC, Dz, [0.62, 0.32, 0.10], 0.35, 1, 0, off], ...this.dWires.map(([mm, c]) => [mm, Dz, c, 0.45, 0, 0, off]));
      this._clr = { edge: [dj ? m.dEdgeD : m.dEdgeL, Dz], items: [[dj ? m.djBody : m.body, Dz, 0.13, 0], [dj ? m.djPlate : m.plate, Dz, 0.10, 0], [dj ? m.djPlatter : m.aPlatter, spin, 0.16, 0], ...(dj && GLASSL ? [[m.dChassis, Dz, 0.10, 0]] : [])] };
    } else if (st.model === 'vintage' && st.vwood === 'clear') { /* 투명 LP 2 = 림(아이들러) 구동 */
      const GLASS = [m.vPlinth, m.vPlate, m.vArmBoard, m.platter, m.vDots, m.mat]; for (let k = items.length - 1; k >= 0; k--) if (GLASS.includes(items[k][0])) items.splice(k, 1);
      this._xrK = 1.8;   /* 빈티지는 받침이 깊고 판이 덮어서 속을 더 밝게 */
      const V = this.vI, idl = G.chain(G.T(V.IX, V.IY, 0), G.Rz(-st.thp * V.RIM / V.RI)), stp = G.chain(G.T(V.PX, V.PY, 0), G.Rz(st.thp * V.RIM / V.PS));   /* 아이들러는 판과 같은 쪽, 풀리는 반대로 빨리 */
      this._xrN = items.length;
      items.push([m.vRim, spin, [0.55, 0.56, 0.58], 0.3, 1, 1, off], [m.vIdler, idl, [0.012, 0.012, 0.012], 0.8, 0, 0, off], [m.vIdHub, idl, [0.55, 0.56, 0.58], 0.25, 1, 1, off], [m.vIdArm, I, [0.40, 0.41, 0.43], 0.3, 1, 1, off],
        [m.vStep, stp, CHROME, 0.15, 1, 1, off], [m.vEddy, stp, [0.62, 0.63, 0.65], 0.2, 1, 1, off], [m.vMagnet, I, [0.30, 0.31, 0.33], 0.3, 1, 1, off], [m.vTTBrake, I, [0.45, 0.46, 0.48], 0.3, 1, 1, off], [m.vMotor, I, [0.45, 0.46, 0.48], 0.3, 1, 1, off], [m.vMotBand, I, [0.30, 0.31, 0.33], 0.3, 1, 0, off], [m.vMotSpring, I, [0.62, 0.63, 0.65], 0.2, 1, 1, off],
        [m.vBear, I, [0.70, 0.52, 0.22], 0.25, 1, 1, off], [m.shaftV, I, CHROME, 0.14, 1, 1, off], [m.vLink, I, [0.50, 0.51, 0.53], 0.25, 1, 1, off], [m.vBolt, I, CHROME, 0.2, 1, 1, off], [m.vWash, I, [0.2, 0.2, 0.21], 0.3, 1, 1, off], [m.vSwBox, I, [0.10, 0.10, 0.11], 0.45, 0, 0, off], [m.vArmBase, I, [0.30, 0.31, 0.33], 0.3, 1, 1, off], [m.vWire, I, [0.02, 0.02, 0.02], 0.5, 0, 0, off]);
      this._clr = { edge: [m.dEdgeD, I], items: [[m.vPlinth, I, 0.13, 0], [m.vPlate, I, 0.10, 0], [m.vArmBoard, I, 0.10, 0], [m.platter, spin, 0.16, 0]] };
    } else if (st.model !== 'compact' && st.model !== 'slim') this._clr = null;
    if (!(st.model === 'vintage' && st.vwood === 'clear')) this._xrK = 1;
    if (GLASSL && this._clr && this._xrN != null) for (let k = this._xrN; k < items.length; k++) { const it = items[k]; if (Math.max(it[2][0], it[2][1], it[2][2]) > 0.035) { const wasM = it[4] > 0.5 && it[0] !== m.xPlate && it[0] !== m.pSub && st.model !== 'vintage';   /* LP 2: 속이 비어 크롬이 비출 게 없어 어두움 → 스스로 빛나는 은색 무광 (형 12/10) */   /* 넓고 평평한 판은 거울이면 하얗게 타서 은색 무광 */ it[2] = it[4] > 0.5 ? [0.95, 0.95, 0.97] : [0.78, 0.79, 0.81]; it[3] = it[4] > 0.5 ? 0.16 : 0.30; it[4] = 1; it[5] = 0; it[6] = st.model === 'vintage' ? [0.20, 0.205, 0.22] : [0.075, 0.077, 0.083];
        if (st.model === 'vintage') { const VT = new Map([[m.vMotor, 0.26], [m.vMotBand, 0.50], [m.vMotSpring, 1.0], [m.vEddy, 0.95], [m.vMagnet, 0.12], [m.vStep, 1.0], [m.vIdHub, 0.85], [m.vIdArm, 0.55], [m.vBear, 0.45], [m.vRim, 0.70], [m.vLink, 0.60], [m.vBolt, 1.0], [m.vSwBox, 0.22], [m.vWash, 0.20], [m.vTTBrake, 0.40], [m.vArmBase, 0.30], [m.shaftV, 0.9]]), t = VT.get(it[0]);   /* LP 2 부품마다 밝기를 달리해 뭉치지 않게 (형 12/10 '너무 뭉침'): 모터 통은 어둡게, 브레이크 원판·스프링·풀리는 밝게 */
          if (t != null) { it[2] = [0.95 * t, 0.96 * t, 0.98 * t]; it[6] = [0.26 * t, 0.265 * t, 0.28 * t]; } } it[7] = [1.0, 0.8, wasM ? 1 : 0];   /* 원래 쇠였던 건 거울 크롬, 나머지는 은색 무광 · LP 2는 부품이 판 밑에 깊이 있어 판·유리 너머로 묻힘 → 더 밝게 (형 12/9 '지금 고쳐') */ } }   /* 크롬+유리: 속 부품은 전부 거울 쇠 (검은 고무·선은 그대로) */
    this._xr = XRAY && this._clr && this._xrN != null ? items.splice(XRAY_ALL ? 1 : this._xrN) : null; this._xrN = null;   /* XRAY_ALL: 톤암·스핀들·발까지 기기 전체를 엑스레이로 (바닥만 남김) */   /* 엑스레이: 속 부품은 그림자·불투명 그리기에서 빼고 _clear에서 빛으로 겹쳐 그림 */
    { const n = performance.now() / 1000, d = Math.min(0.1, Math.max(0, n - (this._vtL || n))); this._vtL = n; this._vtS = (this._vtS || 0) + ((st.motor ? 1 : 0.18) - (this._vtS || 0)) * Math.min(1, d * 1.5); this._vt = ((this._vt || 0) + d * this._vtS) % 3600; }   /* 소용돌이 판: 돌 때만 제 속도로 빨려 들고, 멈추면 아주 느리게 */
    const VT2 = (h) => [[0.012, 0.17, 1.0, 9], [this._vt, h, 0]];
    const VC = { vortex: VT2(0), vortex1: VT2(1), rings: [[0.95, 0.42, 0.80, 8], [(performance.now() / 1000) % 3600, 0, 0]] /* 빛 고리 판 (형 12/13): 분홍·보라 빛, 둘째 값 = 시간 */, glow: [[0.5, 0.5, 0.5, 7], [(performance.now() / 1000) % 3600, 0, 0]] /* 빛 그라데이션 판 (형 12/13): 둘째 값 = 시간 */, auto: [[...((st.vcA && st.vcA[0]) || [0.30, 0.02, 0.03]), 6], (st.vcA && st.vcA[1]) || [0.70, 0.68, 0.64]] /* 앨범 색 판 (형 12/13) */, gold: [[0.56, 0.225, 0.026, 1.25]] /* 황금 판 (형 12/20), 1.25 = 금속 */, red: [[0.40, 0.004, 0.006, 1]], blue: [[0.008, 0.04, 0.26, 1]], yellow: [[0.66, 0.36, 0.006, 1]], white: [[0.62, 0.61, 0.58, 1]], marble: [[0.62, 0.61, 0.58, 2], [0.012, 0.012, 0.013]], swirl: [[0.62, 0.12, 0.20, 3]], spiral: [[0.62, 0.61, 0.58, 4], [0.012, 0.012, 0.013]], photo: [[0.02, 0.02, 0.022, 5]], mimi: [[0.02, 0.02, 0.022, 5]], sun: [[0.02, 0.02, 0.022, 5]], 'jp-wave': [[0.02, 0.02, 0.022, 5]], 'jp-ume': [[0.02, 0.02, 0.022, 5]], 'kr-nacre': [[0.02, 0.02, 0.022, 5]], 'cn-dragon': [[0.02, 0.02, 0.022, 5]], zodiac: [[0.02, 0.02, 0.022, 5]], 'nacre-magnolia': [[0.02, 0.02, 0.022, 5]], 'nacre-notes': [[0.02, 0.02, 0.022, 5]], 'nacre-pine': [[0.02, 0.02, 0.022, 5]], 'zoe-violin': [[0.02, 0.02, 0.022, 5]], 'zoe-neon': [[0.02, 0.02, 0.022, 5]], 'zoe-lotus': [[0.02, 0.02, 0.022, 5]], 'zoe-dahlia': [[0, 0.02, 0.022, 5]], 'paper': [[0, 0.02, 0.03, 5]], 'paper1': [[0, 0, 0.03, 5]] /* 흰 판 (형 12/20) */, 'zoe-dahlia1': [[0, 0, 0.022, 5]] /* 라벨까지 다알리아 = 한 송이 */, 'zoe-wave': [[0.02, 0.02, 0.022, 5]], 'zoe-sax': [[0.02, 0.02, 0.022, 5]] }, vc0 = VC[st.vc] || [[0, 0, 0, 0]], vc2 = st.mono && !st.mono.keepDisc ? [0, 0, 0] : vc0[1] || [0, 0, 0];   /* 판 색깔 (형 2026-12-06) */
    let vc = vc0; if (st.mono && !st.mono.keepDisc) vc = [st.mono.rec];   /* 한 색 모드: 판도 그 색의 한 단계 */
    if (info && st.lpStab && !fl && !(st.discUp > 0.0005)) { const sM = G.chain(G.T(0, 0, 0.0004), spin), K = st.lpStab;   /* LP 스테빌라이저: 판 따라 돎, 판 올리기·뒤집기 땐 숨김 */
      if (/^(fig|bass|violin|singer|guitar|sax)$/.test(K)) { const fH = this._fig(K), si = fH ? items.findIndex((x) => x[0] === m.spindle) : -1; if (si >= 0) items.splice(si, 1); /* 다리 사이로 보이던 판 꽂이 심 */ if (fH) items.push(window.__lpDay ? [fH, sM, [0.56, 0.555, 0.54], 0.22, 0, 45, off, [0.7, 0.8]] : [fH, sM, [0.90, 0.905, 0.91], 0.16, 0, 45, off, [1.2, 1.2]]); }   /* 형 12/20 '넣어 줘': 흰 도자기 트럼펫 연주자, 판과 같이 돎 */
      if (K === 'std') items.push([m.lpStabS, sM, [0.62, 0.63, 0.66], 0.24, 0.5, 0, off, [0.8, 1.8]], [m.lpStabSt, sM, [0.42, 0.72, 0.12], 0.12, 0, 0, [0.05, 0.10, 0.01], [1.0, 0.8]]);
      else if (K === 'black') items.push([m.lpStabC, sM, [0.020, 0.020, 0.022], 0.30, 0.6, 1, off, [0.4, 1.6]], [m.lpStabCt, sM, [0.10, 0.28, 0.66], 0.12, 0, 0, [0.01, 0.03, 0.08], [1.0, 0.8]]);
      else if (K === 'wood') items.push([m.lpStabW, sM, [0.016, 0.016, 0.018], 0.40, 0.3, 0, off, [0.4, 0.6]], [m.lpStabWt, sM, [0.045, 0.020, 0.011], 0.24, 0, 0, off, [0.9, 0.5]]); }   /* 흑단: 아주 짙은 갈색 광택 */
    if (info) items.push([m.edge, discM, vc[0][3] > 0.5 && vc[0][3] < 8.5 /* 블랙홀은 검은 판 */ ? vc[0].slice(0, 3) : [0.008, 0.008, 0.008], 0.22, 0, 0, off]);   /* 투명 판은 검은 옆테 없음 */
    if (st.mono) { const Mo = st.mono, BODY = [m.body, m.vPlinth, m.djBody, m.cBody, m.sTop, m.sBase, m.sPost, m.sMot], PLATE = [m.plate, m.tMot, m.vPlate, m.djPlate], CPB_ON = Mo.keepBody ? [] : [m.cSpk, m.cKnob, m.cKnobRing, ...(m.cBtn || [])];   /* 한 색 모드 (형 2026-12-07): 바닥·본체·플래터·톤암·버튼·볼륨까지 고른 한 색의 명도 단계로 — 원목·다른 색 없음. 원래 밝기 순서는 지킴 */
      for (let k = 0; k < items.length; k++) { const it = items[k]; if (it[5] === 9) continue; /* 바닥 재킷은 앨범 그대로 */ if (Mo.keepBody && (BODY.includes(it[0]) || PLATE.includes(it[0]))) continue; /* SET 뒤 본체 색을 바꾸면 본체는 그 색 */
        if (CPB_ON.includes(it[0])) { items[k] = [it[0], it[1], it[0] === m.cKnobRing ? Mo.body.map((v) => v * 0.8) : Mo.body, it[3], it[4], it[5], it[6], it[7]]; continue; }   /* 형 2026-12-09: LP 4 볼륨·단추·스피커도 한 색 모드에서 몸체 색 */
        if (it[0] !== m.floor && !BODY.includes(it[0]) && !PLATE.includes(it[0])) continue;
        if (it[0] === m.floor && !(st.amp && st.amp.ph) && (st.dark || 0) > 0.45) continue;   /* 형 12/13 데스크탑 '무드 조명인데 무지개색 바탕이 같이 적용': 무드(불 꺼짐)에선 바닥은 원래 바닥 그대로. 아이폰은 그대로 둠 */   /* 형 2026-12-07 '중요 부분만': 바닥·본체만, 톤암·버튼 등은 원래 색 */
        const c = it[0] === m.floor ? Mo.floor : BODY.includes(it[0]) ? Mo.body : PLATE.includes(it[0]) ? Mo.plate : Mo.map(it[2]);
        const e = it[6] && (it[6][0] + it[6][1] + it[6][2]) > 0 ? Mo.glow(it[6]) : it[6];
        items[k] = [it[0], it[1], c, it[3], it[4], it[5] === 7 ? 0 : it[5], e, it[7]]; } }

    if (this._clr && GLASSL) { const k = items.findIndex((x) => x[0] === m.slot); if (k >= 0) this._clr.slot = items.splice(k, 1)[0]; } else softSlot(items, m.slot, [m.body, m.vPlinth, m.djBody]);
    this._xSh = null; this._ampM = null; this._occ = null; this.ampSpots = null; this._ampL = null; this._ampO = null; this._lampP = null; this._rcaOn = false;
    const nDeck = items.length; if (st.amp && this.ampG && !(st.bare || window.__shotBare) && st.toon !== 2) this._roomItems(items, st);
    // 1. shadow map from the key light
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.viewport(0, 0, SHADOW, SHADOW); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.dep.p); gl.uniformMatrix4fv(this.dep.u.uVP, false, this.lvp);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
    const clrIn = GLASSL && this._clr ? [m.pSub, m.xSub, m.shaftC, m.xBear] : []; /* 형 12/22 '투명 LP 바닥 둥근 그림자 — 연하게': 유리 몸체 속 받침(밑 플래터)은 반쯤만 */ for (let i = 1; i < items.length; i++) { if (items[i][0].noSh) continue; const dth = clrIn.includes(items[i][0]); if (dth && this.dep.u.uDith) gl.uniform1f(this.dep.u.uDith, 1); gl.uniformMatrix4fv(this.dep.u.uM, false, items[i][1]); gl.bindVertexArray(items[i][0].vao); gl.drawArrays(gl.TRIANGLES, 0, items[i][0].count); if (dth && this.dep.u.uDith) gl.uniform1f(this.dep.u.uDith, 0); }
    const clrDisc = !!(GLASSL && this._clr && !st.toon && info && !st.vcBlk /* 검정 판을 직접 고르면 검은 판 (형 12/20) */ && (vc[0][3] < 0.5 || (vc[0][3] < 1.5 && Math.max(vc[0][0], vc[0][1], vc[0][2]) < 0.05)));   /* 형 12/19 '검은 판도 투명으로': 투명 몸체에선 검은 판만 맑은 유리 판 (라벨·색 판·그림 판은 그대로) */
    if (this._clr && GLASSL && !clrDisc /* 투명 판·플래터는 짙은 그림자를 안 드리움 */) { for (const [mesh, M, al] of this._clr.items) if (al > 0.14) { gl.uniformMatrix4fv(this.dep.u.uM, false, M); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count); }   /* 플래터·판만 그림자를 드리움 — 몸체·윗판 유리까지 넣으면 바닥 전체를 덮어서 뺌 (형 12/10 '그림자가 다 덮고 있어') (형 12/9 'LP·플레이트 그림자가 없어 이상') — 투명 기기 그림자는 연하게라 은은히 */
      if (info && !((st.discUp || 0) > 0.0005)) { gl.uniformMatrix4fv(this.dep.u.uM, false, discM); gl.bindVertexArray(m.disc.vao); gl.drawArrays(gl.TRIANGLES, 0, m.disc.count); } }
    if (info && (st.discUp || 0) > 0.0005) { gl.uniformMatrix4fv(this.dep.u.uM, false, discM); gl.bindVertexArray(m.disc.vao); gl.drawArrays(gl.TRIANGLES, 0, m.disc.count); } /* 내려오는 판은 판 전체가 그림자를 드리움 (형 2026-12-01: 테두리만 고리 모양 그림자로 떠 보이던 것) — 앉으면 밑이 가려져 필요 없음 */
    gl.disable(gl.POLYGON_OFFSET_FILL);

    const DAY = window.__lpDay ? 1 : 0; this._day = DAY;   /* 형 12/16 시험 'LP 무드 낮 분위기 — 라디오처럼 창 그림자': 햇살 방향으로 그림자 지도 */
    if (DAY) for (const it of items) if (it[0] === this.m.floor) it[2] = (window.__lpDayO || {}).fl || [0.30, 0.25, 0.19];   /* 낮: 바닥 밝게 */
    if (DAY) { if (!this._baseLvp) this._baseLvp = this.lvp; if (!this._dayLvp) { const d = [-0.74, -0.34, 0.58], l = Math.hypot(...d); this._sd = d.map((x) => x / l); const c0 = [0.04, 0.06, -0.04], eye = c0.map((v, i) => v + this._sd[i] * 1.4); this._dayLvp = G.mul(G.ortho(-0.9, 0.9, -0.9, 0.9, 0.2, 2.8), G.lookAt(eye, c0).m); } this.lvp = this._dayLvp; } else if (this._baseLvp) this.lvp = this._baseLvp;
    this._roomShadow(st, items, nDeck, info && (st.discUp || 0) > 0.0005 ? [m.disc, discM] : null);
    if (DAY && LUX && !window.__shotBare) this._lux(items);
    if (DAY) {   /* 형 12/16 '벽을 없애면?': 벽은 wall:1일 때만, 파스텔 바닥은 그대로 */ const W = window.__lpDayO || {}, F = FLOOR_Z, fl = items.find((it) => it[0] === m.floor), off = fl ? fl[6] : 0; if (!this._dayW) { const gl = this.gl; this._dayW = { b: G.mesh(gl, G.box(-4, 0.30, F - 0.95, 4, 0.33, F + 1.8)), l: G.mesh(gl, G.box(-1.63, -4, F - 0.95, -1.60, 0.33, F + 1.8)) }; }   /* 형 12/16 'CD 바탕처럼 파스텔톤으로 하고 벽 세우면?': 뒷벽 + 왼벽 (CD 컬러 방과 같은 자리) — 그림자 지도엔 안 넣음(창 빛은 나뭇잎 그림자 장치가 만듦) */
      const P = W.pal || [[0.26, 0.42, 0.78], [0.36, 0.50, 0.80]];   /* 파스텔 파랑 (햇빛이 세서 넣는 값은 진하게) */ if (W.wall === 1) items.push([this._dayW.b, G.ident(), P[0], 0.92, 0, 0, off], [this._dayW.l, G.ident(), P[1], 0.92, 0, 0, off]); if (fl && !LUX) { fl[2] = W.fl || [0.18, 0.11, 0.07]; fl[5] = W.fm == null ? 40 : W.fm; fl[3] = W.fr == null ? 0.4 : W.fr; } }   /* 형 12/16 '3번 더 진하게': 진한 호두나무 바닥 (나무 결 모드 40) */   /* fm: 바닥 재질 시험 (12 = 나무 결) */

    // 2. beauty pass
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h);
    if (st.bare || window.__shotBare) gl.clearColor(0, 0, 0, 1); else if (DAY) gl.clearColor(0.231, 0.192, 0.161, 1); /* 낮 방: 마루가 끝나는 곳 위가 검은 띠로 보이던 것 → 마루 끝 색으로 이어짐 (형 12/21) */ else gl.clearColor(0.004, 0.004, 0.005, 1);
    const mv = this._mir || !KEEP || !this._kKey ? null : this._movers(items, st, info ? discM : I); if (this._part && !mv) { this._part = false; this._kKey = ''; } if (!this._mir) window.__partN = (window.__partN || 0) + (this._part ? 1 : 0);
    if (this._part) this._keepBegin(mv, w, h, cam.vp); else gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.tex.shadow);
    const common = (u) => {
      if (u.uDark) gl.uniform1f(u.uDark, Math.max(0, Math.min(0.95, st.dark || 0)));   /* 무드: 방 불 끄기 */
      if (u.uDayLP) gl.uniform1f(u.uDayLP, this._day ? (LUX ? 2 : 1) : 0); if (u.uDay) { if (this._day) { const W = window.__lpDayO || {}; gl.uniform4f(u.uDay, this._sd[0], this._sd[1], this._sd[2], 1); if (u.uSunC) gl.uniform3fv(u.uSunC, W.c || (LUX ? [4.5, 3.75, 2.75] : [3.4, 3.12, 2.6])); if (u.uGobo) gl.uniform4f(u.uGobo, (this._gob = W.g == null ? (window.__gob || 10) : W.g) /* 창문 햇살만 (형 12/20 '나뭇잎을 빼자' — 전: 몬스테라 9, 나뭇잎 3) */, W.w == null ? 0.4 : W.w, W.o == null ? 0.6 : W.o, window.__gT != null ? window.__gT : performance.now() / 1000); if (u.uDark) gl.uniform1f(u.uDark, W.dk == null ? 0 : W.dk); } else gl.uniform4f(u.uDay, 0, 0, 0, 0); }   /* 낮 시험: 해 · 창 그림자 · 방 불 조금 */
      if (u.uAmpO && this._ampO) { gl.uniform3fv(u.uAmpO, this._ampO); gl.uniform3f(u.uDeckB0, this._deckB[0], this._deckB[1], this._deckB[2]); gl.uniform3f(u.uDeckB1, this._deckB[3], this._deckB[4], this._deckB[5]); }
      if (u.uLedL) { const L = this._ledL; gl.uniform4f(u.uLedL, L ? L[0] : 0, L ? L[1] : 0, L ? L[2] : 0, L ? L[3] * 0.0004 : 0); }
      if (u.uSpk0) { const S = this._spkL || [0, 0, -9, 0, 0, -9]; gl.uniform3f(u.uSpk0, S[0], S[1], S[2]); gl.uniform3f(u.uSpk1, S[3], S[4], S[5]); } if (u.uSpkR0) { const S = (this._occ && this._occ[1]) || [0, 0, -9, 0, 0, -9]; gl.uniform3f(u.uSpkR0, S[0], S[1], S[2]); gl.uniform3f(u.uSpkR1, S[3], S[4], S[5]); } if (u.uSpkRad) gl.uniform1f(u.uSpkRad, this._occ ? this._spkRad || 0 : 0);   /* 형 12/12 '스피커 앞 바닥에 뒤 진공관 불빛': 오른쪽 스피커도 관 불빛을 가림 */
      this._lampU(u, st);   /* 탁상 조명 → 주변 (형 12/12) */
      this._lsU(u);
      if (u.uAmpL) { const L = this._ampL; gl.uniform4f(u.uAmpL, L ? L[0] : 0, L ? L[1] : 0, L ? L[2] : 0, L ? L[3] * L[3] * 10 : 0); }   /* 관 불빛 → 주변 */
      gl.uniformMatrix4fv(u.uVP, false, cam.vp); gl.uniformMatrix4fv(u.uLVP, false, this.lvp); gl.uniform3fv(u.uEye, cam.eye);
      if (u.uShSoft) gl.uniform1f(u.uShSoft, !PHONE_Q && !this._day && this._clr && GLASSL ?   /* 형 12/16 '투명으로 가면 스피커 그림자도 사라져': 낮 햇살 그림자 지도는 넓어서 흐림·연하게가 그림자를 지워버림 → 낮엔 보통 그림자 */ (st.model === 'vintage' ? 2 : 1) : 0);   /* 아이폰: 49번 읽는 부드러운 그림자 뺌 */   /* 투명 기기면 그림자 흐리게·연하게 */
      gl.uniform1i(u.uShadow, 3); gl.uniform4f(u.uLamp, LAMP[0], LAMP[1], LAMP[2], st.model === 'vintage' || CPT(st) ? 0 : on); /* LP 3·4는 스트로브 등을 뺌 (형 2026-12-08) · LP 2는 파란 등 (형 12/20 '볼륨 있던 자리에 LP 1처럼 조명, 파란불') */ if (u.uLampC) { if (st.model === 'dj') gl.uniform3f(u.uLampC, 0.10, 0.45, 1.0); else gl.uniform3f(u.uLampC, 1.0, 0.10, 0.04); } gl.uniform1f(u.uToon, +(st.toon || 0)); /* 일러스트 모드 (형 2026-12-01 시안) */ /* 빨간 스트로브 불빛은 스타일 1에만 (형 2026-11-29: 스타일 2에 남아 있던 것) */
    };
    const drawDisc = () => { let u;
    u = this.rec.u;
    gl.useProgram(this.rec.p); common(u); if (u.uVcK) gl.uniform2fv(u.uVcK, window.__vcK || [0.50, 0.45]); if (u.uLow) gl.uniform1f(u.uLow, window.__low != null ? window.__low : !PHONE_Q && gl.canvas.width < gl.canvas.clientWidth * 1.6 ? 1 : 0); gl.uniformMatrix4fv(u.uM, false, discM);
    gl.uniform3fv(u.uWarp, info.warp); gl.uniform4fv(u.uScr, info.scr); gl.uniform1i(u.uNScr, info.nScr);
    gl.uniform1f(u.uRLo, info.rLo); gl.uniform1f(u.uRHi, info.rHi); gl.uniform1f(u.uRows, info.rows);
    gl.uniform1f(u.uRevEnd, info.revEnd); gl.uniform1f(u.uW, GROOVE_W); gl.uniform1f(u.uDust, info.dust); gl.uniform4fv(u.uVc, vc[0]); gl.uniform3fv(u.uVc2, vc2); gl.uniform4fv(u.uMonoA, st.mono && !st.mono.keepLabel ? [...st.mono.labA, 1] : [0, 0, 0, st.lbBlk ? 0.2 + 0.1 * (window.__lbK || 0.5 /* 형 12/18 "지나치게 검던데": 0.22 → 0.5, 검은 종이로 보이게 */) : 0]); gl.uniform3fv(u.uMonoB, st.mono ? st.mono.labB : [1, 1, 1]);
    [['uLut', this.tex.lut], ['uVis', this.tex.vis], ['uLabel', this.tex.label]].forEach(([name, tex], i) => {
      gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(u[name], i);
    });
    gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, this.tex.pd); gl.uniform1i(u.uPd, 8); gl.activeTexture(gl.TEXTURE0);   /* 내 사진 판: 8번 칸 (3번은 그림자) */
    if (clrDisc) { gl.uniform1f(u.uClear, 4); gl.uniform4fv(u.uVc, [0, 0, 0, 0]); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(m.disc.vao); gl.drawArrays(gl.TRIANGLES, 0, m.disc.count); gl.disable(gl.BLEND); gl.uniform1f(u.uClear, 0); } else
    { const clr = false && !!(this._clr && !st.toon);   /* 형 2026-12-10 'LP판이랑 라벨은 원래 재질 살리자 투명하지 말고': 투명 기기여도 판·라벨은 보통 그대로 (되살리려면 false && 지우기) */ gl.uniform1f(u.uClear, clr ? 1 : 0); if (clr) { gl.uniform4fv(u.uVc, [0.05, 0.055, 0.065, 1]); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); if (XRAY) gl.depthMask(false); }   /* 투명 기기면 판도 맑은 투명 바이닐 */
      gl.bindVertexArray(m.disc.vao); if (clr && GLASSL) { gl.uniform1f(u.uClear, 2); gl.blendFunc(gl.ZERO, gl.SRC_COLOR); gl.depthMask(false); gl.drawArrays(gl.TRIANGLES, 0, m.disc.count); gl.disable(gl.BLEND); gl.depthMask(true); gl.uniform1f(u.uClear, 3); }   /* 크롬+유리: 판은 곱하기로 한 번, 라벨은 보통으로 한 번 */
      gl.drawArrays(gl.TRIANGLES, 0, m.disc.count); if (clr) { gl.disable(gl.BLEND); gl.depthMask(true); } }
    };
    /* 판에 가려 안 보이는 바닥·몸체·플래터는 조명 계산을 건너뜀 (형 12/18): 깊이만 먼저 깔고 → 판 → 나머지 */
    const PZ = KEEP && (st.amp || !window.__noFPart) && !this._mir && !st.toon && !this._clr && !window.__noPz;
    if (PZ) { gl.useProgram(this.dep.p); gl.uniformMatrix4fv(this.dep.u.uVP, false, cam.vp); gl.colorMask(false, false, false, false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 4);
      for (const it of st.bare || window.__shotBare ? items.slice(1) : items) { if (it[5] === 31) continue; gl.uniformMatrix4fv(this.dep.u.uM, false, it[1]); gl.bindVertexArray(it[0].vao); gl.drawArrays(gl.TRIANGLES, 0, it[0].count); }
      gl.disable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(0, 0); gl.colorMask(true, true, true, true); }
    const discFirst = PZ && info && !this._xr; if (discFirst) drawDisc();
    let u = this.std.u;
    gl.useProgram(this.std.p); common(u); gl.uniform2f(u.uPivot, PIVOT_X, PIVOT_Y); { const s1w = st.model !== 'vintage' && st.skin && st.skin.wood, wt0 = st.model === 'vintage' ? this.woodTex(st.vwood && st.vwood !== 'clear' ? st.vwood : 'walnut') : s1w ? this.woodTex(st.skin.wood) : null, wantW = st.model === 'vintage' || !!s1w, wt = wt0 || (wantW ? this._lastWt || null : null); if (wt0) this._lastWt = wt0;   /* 형 12/14 '나무 질감이 한 번에 안 바뀌고 이전 나무 같은 게 보이고 덧씌워짐': 새 나무 사진을 읽는 동안 임시 그린 결(다른 나무처럼 보임) 대신 직전 사진을 그대로 */ if (st.model === 'vintage') gl.uniform4f(u.uWoodBox, -0.2137, 0.2907, VF, -0.028); else gl.uniform4f(u.uWoodBox, -0.185, 0.27, LP1F, DECK_Z + MD); /* 스타일 1 원목 (형 2026-11-29) */ gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, wt); gl.uniform1i(u.uWood, 5); gl.uniform1f(u.uWoodOn, wt ? 1 : 0); const wtint = st.vwood === 'bubinga' ? [0.72, 0.86, 0.95, 0.75] : [1, 1, 1, 0]; gl.uniform4f(u.uWoodTint, wtint[0], wtint[1], wtint[2], wtint[3]); { const wOn = st.model === 'vintage' && st.wear && st.vwood !== 'clear' && !st.toon; if (u.uWb0) { gl.uniform4f(u.uWb0, -0.2137, VF, -0.11045, wOn ? 1 : 0); gl.uniform3f(u.uWb1, 0.2907, 0.200, -0.028); } if (wOn && u.uStk) { if (!this._stkT) this._stkT = this._mkStk(); gl.activeTexture(gl.TEXTURE11); gl.bindTexture(gl.TEXTURE_2D, this._stkT); gl.uniform1i(u.uStk, 11); gl.uniform4f(u.uStkR, -0.140, -0.068, window.__apStk ? 0.088 : 0, 0.044); /* 형 12/22 '스티커는 떼고' (다시 붙이려면 __apStk) */ if (u.uWpl) gl.uniform4f(u.uWpl, (-0.182 + 0.150) / 2, (VF + 0.012 + 0.188) / 2, (0.150 + 0.182) / 2, (0.188 - VF - 0.012) / 2); } }   /* 형 12/22 세월 시안 (LP 3) */ if (u.uWood2) { gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, st.amp ? this.woodTex(LUX && window.__lpDay ? 'walnut' : 'honey') : null); gl.uniform1i(u.uWood2, 6); } gl.activeTexture(gl.TEXTURE0); } if (st.model === 'vintage') { gl.uniform4f(u.uFoot, 0.0385, (0.200 + VF) / 2, 0.2522, (0.200 - VF) / 2); gl.uniform1f(u.uBot, -0.11045); } else if (st.model === 'compact') { gl.uniform4f(u.uFoot, (CPB.x0 + CPB.x1) / 2, (CPB.y0 + CPB.y1) / 2, (CPB.x1 - CPB.x0) / 2, (CPB.y1 - CPB.y0) / 2); gl.uniform1f(u.uBot, CPB.z0); } else { gl.uniform4f(u.uFoot, 0.0425, (0.19 + LP1F) / 2, 0.2275, (0.19 - LP1F) / 2); gl.uniform1f(u.uBot, -0.062); }
    if (st.jacket && this.jkOn && !(st.bare || window.__shotBare)) { const fz = st.model === 'slim' ? SLIM.FLOOR : st.model === 'vintage' ? FLOOR_Z - 0.0325 : st.model === 'compact' ? FLOOR_Z + CP_DROP : st.model === 'dj' ? FLOOR_Z : FLOOR_Z + MD; const mo = st.amp ? 1 : 0 /* 형 12/12 '움직이지 말고 바로 나와야지': 재킷은 미끄러지지 않고 제자리에 바로 */, jx0 = st.model === 'vintage' || st.model === 'slim' ? -0.43 : -0.40, jx1 = (st.model === 'vintage' ? -0.2137 : st.model === 'slim' ? SLIM.X0 : -0.185) - 0.185; items.push([this.jacket, G.chain(G.T(jx0 + (jx1 - jx0) * mo, -0.02 + (-0.186 + 0.02 + (st.model === 'slim' ? SL_BACK : 0)) * mo, fz + 0.0004), G.Rz(0.34 + 0.02 * mo)), [0.3, 0.3, 0.3], 0.55, 0, 9, off]); }   /* 형 12/12 무드 배치: 재킷은 조명 앞쪽으로 */   /* 바닥 재킷: 받침 왼쪽 바닥에 살짝 비스듬히 */
    /* 형 12/13 '암 부분도 블랙으로 색상 맞춰야': 검정 톤암은 세로로 서서 관 불빛·스탠드 빛을 정면으로 받아 갈색으로 떴음 → 그 빛을 덜 받게 (몸통 윗판·앰프와 같은 검정). 은색 암(LP 2·3)은 그대로 */
    const lp1 = !st.model || st.model === 'modern', ARM = new Set([m.body, m.tMot, m.tPul, m.tBelt, m.sTop, m.sBase, m.sPost, m.sMot, m.sPlat /* 12/23 밤 교차 점검: LP 4 검정도 스탠드 불빛에 몸체가 갈색이었음 (흰색은 밝아서 이 규칙에 안 걸림) */ /* 형 12/23 벨트 모터만 조명에 갈색으로 뜨던 것 */, m.aPlatter, m.aMat, m.strobe, m.fader, m.slot, ...m.btnL, m.edge /* 같은 날 'LP가 블랙인데 갈색': 몸통 옆면·판받침·손잡이도 */, m.postM, m.tower, m.postV, m.weight, m.shell, m.vShell, this.vPlate, ...this.carts[cartK].map((q) => q[0]), ...(this._solidOn && this._solid ? [this._solid.m.body, this._solid.m.wood, this._solid.m.face] : []) /* 검정 인티앰프도 같은 검정 (형 12/13) */]), ARM1 = new Set(lp1 ? [m.tube, m.rear, m.towerCap, m.cueLever, m.dial, m.collar] : []), AK = window.__armK || [0.60, 0.55, 0.15, 0.15];
    const DIM = (q, c, md) => (md !== 7 && ARM.has(q) && Math.max(c[0], c[1], c[2]) < 0.06 ? [AK[0], AK[1]] : ARM1.has(q) ? [AK[2], AK[3]] : [0, 0]);
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, this.tex.jk); gl.uniform1i(u.uJk, 7); gl.activeTexture(gl.TEXTURE0);
    for (const [mesh, M, col, rough, metal, mode, emis, ex] of st.bare || window.__shotBare ? items.slice(1) : items) {      // bare: no table under the deck
      gl.uniformMatrix4fv(u.uM, false, M); gl.uniform3fv(u.uCol, col); gl.uniform3fv(u.uEmis, emis);
      gl.uniform1f(u.uRough, rough); gl.uniform1f(u.uMetal, metal); gl.uniform1i(u.uMode, mode);
      gl.uniform1f(u.uCoat, ex ? ex[0] : 0); gl.uniform1f(u.uAmb, ex ? ex[1] : 0); gl.uniform1f(u.uChrome, ex && ex[2] ? 1 : 0);
      if (u.uDim) { const d = DIM(mesh, col, mode); gl.uniform2f(u.uDim, d[0], d[1]); }
      gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
    }
    gl.uniform1f(u.uChrome, 0); if (u.uDim) gl.uniform2f(u.uDim, 0, 0);
    if (st.model === 'vintage') { // 상판 인쇄 글자 (해머톤 판 위 검정)
      const tu = this.txt.u; gl.useProgram(this.txt.p); gl.uniform1f(tu.uLine, st.toon === 2 ? 1 : 0); gl.uniformMatrix4fv(tu.uVP, false, cam.vp); gl.uniformMatrix4fv(tu.uM, false, G.T(0, VR, 0));
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex.vlbl); gl.uniform1i(tu.uTex, 0); gl.uniform4f(tu.uRect, VLBL[0], VLBL[1], VLBL[2], VLBL[3]); gl.uniform4f(tu.uInk, 0.02, 0.02, 0.02, 0.82);
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      gl.bindVertexArray(this.m.vLbl.vao); gl.drawArrays(gl.TRIANGLES, 0, this.m.vLbl.count);
      gl.depthMask(true); gl.disable(gl.BLEND);   /* 형 12/20: 나무 위 글자는 없음 (볼륨이 흰 판으로 들어옴) */
    } else if (st.model === 'slim') { this._slimUi(st, cam.vp); } else if (st.model !== 'compact') { // 스타일 1 상판 글자: 어두운 상판엔 흰색, 밝은 상판엔 검정 (LP 4는 상판 글자 없음)
      const pl = (st.skin && (st.skin.plate || st.skin.body)) || (st.model === 'dj' ? [0.58, 0.59, 0.61] : [0.012, 0.012, 0.013]), lum = pl[0] * 0.3 + pl[1] * 0.59 + pl[2] * 0.11, dk = lum < 0.2 || (st.skin && st.skin.wood);
      const tu = this.txt.u; gl.useProgram(this.txt.p); gl.uniform1f(tu.uLine, st.toon === 2 ? 1 : 0); gl.uniformMatrix4fv(tu.uVP, false, cam.vp); gl.uniformMatrix4fv(tu.uM, false, st.model === 'dj' ? G.T(0, DJRL, 0) : G.T(0, LP1R, MD));
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, st.model === 'dj' ? this.tex.mlblDj : this.tex.mlbl); gl.uniform1i(tu.uTex, 0); gl.uniform4f(tu.uRect, MLBL[0], MLBL[1], MLBL[2], MLBL[3]); gl.uniform4f(tu.uInk, dk ? 0.85 : 0.03, dk ? 0.85 : 0.03, dk ? 0.85 : 0.03, dk ? 0.7 : 0.8);
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      gl.bindVertexArray(this.m.mLbl.vao); gl.drawArrays(gl.TRIANGLES, 0, this.m.mLbl.count);
      if (st.model === 'dj') { gl.uniformMatrix4fv(tu.uM, false, G.ident()); gl.bindTexture(gl.TEXTURE_2D, this.tex.djlbl); gl.uniform4f(tu.uRect, DJLBL[0], DJLBL[1], DJLBL[2], DJLBL[3]); gl.bindVertexArray(this.m.djLbl.vao); gl.drawArrays(gl.TRIANGLES, 0, this.m.djLbl.count); } else { gl.bindTexture(gl.TEXTURE_2D, this.tex.mlbl2); gl.uniform4f(tu.uRect, MLBL2[0], MLBL2[1], MLBL2[2], MLBL2[3]); gl.bindVertexArray(this.m.mLbl2.vao); gl.drawArrays(gl.TRIANGLES, 0, this.m.mLbl2.count); } gl.depthMask(true); gl.disable(gl.BLEND);
    }
    if (st.model !== 'compact') { const vin = st.model === 'vintage', slm = st.model === 'slim', R = vin ? this.VRR : slm ? this.SLRR : this.LRR, wood = !slm && (vin || (st.skin && st.skin.wood)), bc = slm ? (st.slimFin === 'white' ? [0.62, 0.62, 0.62] : [0.016, 0.016, 0.017]) : vin ? [0.2, 0.2, 0.2] : (st.skin && st.skin.body) || (st.model === 'dj' ? [0.50, 0.51, 0.53] : [0.012, 0.012, 0.013]), dk = wood || bc[0] * 0.3 + bc[1] * 0.59 + bc[2] * 0.11 < 0.2;   // 뒷면 인쇄: 어두운 몸체(나무 포함)엔 흰색
      const tu = this.txt.u; gl.useProgram(this.txt.p); gl.uniform1f(tu.uLine, st.toon === 2 ? 1 : 0); gl.uniform1f(tu.uBack, 1); gl.uniformMatrix4fv(tu.uVP, false, cam.vp); gl.uniformMatrix4fv(tu.uM, false, st.model === 'dj' ? G.T(0, 0, DJ_REAR) : G.ident());
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, vin ? this.tex.vrear : slm ? this.tex.slrear : this.tex.lrear); gl.uniform1i(tu.uTex, 0); gl.uniform4f(tu.uRect, R[0], R[1], R[2], R[3]); gl.uniform4f(tu.uInk, dk ? 0.88 : 0.03, dk ? 0.88 : 0.03, dk ? 0.86 : 0.03, dk ? 0.8 : 0.85);
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); const pm = vin ? this.m.vrPrint : slm ? this.m.slPrint : this.m.lrPrint; gl.bindVertexArray(pm.vao); gl.drawArrays(gl.TRIANGLES, 0, pm.count); gl.depthMask(true); gl.disable(gl.BLEND); gl.uniform1f(tu.uBack, 0); }
    const OL = st.toon ? [...items.slice(1).map((it) => [it[0], it[1], 0, null, 0, false, null, /^(lr|vr|sl[A-Zdgrs])/.test(Object.keys(m).find((k) => m[k] === it[0]) || '')]), ...(info ? [[m.disc, discM]] : [])] : null; /* 일러스트 선 그을 부품들 */
    if (!info) { this._clear(st, common); this._lid(st, common); this._ampGlass(st, common); if (OL) this.outline(OL, cam.vp, st.toon); return; }
    if (this._xr) this._clear(st, common);   /* 엑스레이: 속 빛을 먼저, 판은 그 위에 (형 2026-12-09 '너무 하얘서 플레이를 못함' — 판·홈이 보여야 바늘을 놓음) */
    if (!discFirst && !clrDisc) drawDisc();
    if (!this._xr) this._clear(st, common); if (!discFirst && clrDisc) drawDisc(); /* 투명 판은 유리 몸체 위에 겹침 */ this._lid(st, common); this._ampGlass(st, common);
    if (OL) this.outline(OL, cam.vp, st.toon);
  }
}
