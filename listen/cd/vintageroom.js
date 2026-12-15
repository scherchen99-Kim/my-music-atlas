/* 형 12/14 TV 1 무드 = 모던 거실 + 레트로 한 스푼 ('모던 TV인데 지금 올린 사진이 맞을 듯', '모던 느낌, 레트로랑 섞인')
   형 사진: 흰 벽돌 벽 · 밝은 오크 낮은 수납장(문 셋, 미드센추리 가는 다리) · 검은 돔 아치 스탠드 · 큰 화분 · 황마 러그, 왼쪽 창 햇빛. 레트로 = 빨간 TV·가는 다리.
   TV는 다리를 숨기고 수납장 위에 놓임. 빛은 햇살 거실과 같은 낮빛 장치(uDay) — 왼쪽 창에서, 창살 그림자.
   (앞서 만든 티크 수납장·잔꽃무늬 벽지 방은 vintageroom.teak-wallpaper-1214.js 에 보관 — TV 2 빈티지용 후보)
   o = { top: 수납장 윗면 높이(TV 바닥), wallY: 벽 앞면 y } */
import * as G from '../vinyl/gl-util.js';
import { canvasTex, quadVao, WALLS, wallIx, WallPaper } from './walls.js?v=14';
import { FLOORS, RUGS, pick, FloorPaper } from './floors.js?v=15';
import { GALLERY, ARTS } from './retroroom.js?v=55'; /* 형 12/16 빈티지 방: 예전 방 액자들 */

const SUN = { d: [-0.74, -0.34, 0.58], c: [2.3, 2.15, 1.9] };   /* 형 12/16 '사진처럼 조명 부드럽게': 해 세기 2/3 (전 3.4, 3.12, 2.6) */   /* 형 12/14 '조명·소품 먼저': 라디오 햇살 거실 한낮과 같은 해 + 나뭇잎 그림자 */

/* 황마 러그: 0 바탕, 1 촘촘한 짜임 줄, 2 가장자리 띠 */
function jute(layer) { return (x, w, h) => { x.fillStyle = '#fff'; let s = 3; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  if (layer === 0) { x.fillRect(0, 0, w, h); return; }
  if (layer === 1) { for (let j = 0; j < h; j += 6) { x.globalAlpha = 0.35 + R() * 0.4; x.fillRect(0, j, w, 2.5); } for (let i = 0; i < w; i += 9) { x.globalAlpha = 0.15 + R() * 0.2; x.fillRect(i, 0, 1.5, h); } x.globalAlpha = 1; return; }
  const b = w * 0.035; x.fillRect(0, 0, w, b); x.fillRect(0, h - b, w, b); x.fillRect(0, 0, b, h); x.fillRect(w - b, 0, b, h); }; }
const Ry = (a) => { const m = G.ident(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; };
const Rx = (a) => { const m = G.ident(), c = Math.cos(a), s = Math.sin(a); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; };
const Sz = (k) => { const m = G.ident(); m[10] = k; return m; };
const Sa = (k) => { const m = G.ident(); m[0] = m[5] = m[10] = k; return m; };
/* 잎 하나 (바이올린잎 고무나무): 넓은 타원, 가운데 살짝 접힘, 양면 — 잎 길이 1 (y 방향) */
function leafMesh() { const v = [], n = 14, P = (t, u) => { const wdt = Math.sin(Math.PI * Math.pow(t, 0.8)) * 0.42 * (1 - 0.25 * t); return [u * wdt, t, Math.abs(u) * wdt * 0.25]; };
  for (let i = 0; i < n; i++) for (const [u0, u1] of [[-1, 0], [0, 1]]) { const t0 = i / n, t1 = (i + 1) / n, a = P(t0, u0), b = P(t0, u1), c = P(t1, u1), d = P(t1, u0), e1 = b.map((q, k) => q - a[k]), e2 = d.map((q, k) => q - a[k]);
    let nn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const l = Math.hypot(...nn) || 1; nn = nn.map((q) => q / l);
    for (const q of [a, b, c, a, c, d]) v.push(...q, ...nn); for (const q of [a, c, b, a, d, c]) v.push(...q, ...nn.map((z) => -z)); }
  return new Float32Array(v); }

/* 형 12/16 사진 첫째의 큰 추상화 느낌 (우리가 그린 것): 0 바탕 물얼룩, 1 숯색 덩어리, 2 회갈 덩어리, 3 황토 덩어리, 4 흘러내린 물감 */
function art(layer) { return (x, w, h) => { let sd = 11 + layer * 31; const R = () => ((sd = (sd * 16807) % 2147483647) / 2147483647); x.fillStyle = x.strokeStyle = '#fff';
  const blob = (cx, cy, bw, bh, r) => { for (let k = 0; k < 26; k++) { x.globalAlpha = 0.10 + R() * 0.10; const j = (R() - 0.5) * bw * 0.06; x.beginPath(); x.roundRect(cx - bw / 2 + j, cy - bh / 2 + (R() - 0.5) * bh * 0.05, bw * (0.94 + R() * 0.06), bh * (0.92 + R() * 0.08), r); x.fill(); }
    for (let k = 0; k < 90; k++) { x.globalAlpha = 0.05 + R() * 0.12; x.lineWidth = 3 + R() * 10; const yy = cy - bh / 2 + R() * bh; x.beginPath(); x.moveTo(cx - bw / 2 + R() * bw * 0.2, yy); x.lineTo(cx + bw / 2 - R() * bw * 0.2, yy + (R() - 0.5) * 8); x.stroke(); } };
  const drip = (x0, x1, y0, n, L) => { for (let k = 0; k < n; k++) { const xx = x0 + R() * (x1 - x0), ll = L * (0.3 + R()); x.globalAlpha = 0.25 + R() * 0.5; x.lineWidth = 1.5 + R() * 4; x.beginPath(); x.moveTo(xx, y0); x.lineTo(xx + (R() - 0.5) * 3, y0 + ll); x.stroke(); x.beginPath(); x.arc(xx, y0 + ll, x.lineWidth * 0.6, 0, 6.29); x.fill(); } };
  if (layer === 0) { for (let k = 0; k < 70; k++) { x.globalAlpha = 0.04 + R() * 0.08; x.beginPath(); x.ellipse(R() * w, R() * h, w * (0.05 + R() * 0.25), h * (0.03 + R() * 0.15), R() * 3, 0, 6.29); x.fill(); } drip(w * 0.05, w * 0.95, h * 0.05, 40, h * 0.35); }
  if (layer === 1) { blob(w * 0.30, h * 0.13, w * 0.48, h * 0.17, w * 0.06); drip(w * 0.08, w * 0.52, h * 0.21, 12, h * 0.12); }
  if (layer === 2) { blob(w * 0.58, h * 0.36, w * 0.46, h * 0.15, w * 0.07); drip(w * 0.38, w * 0.78, h * 0.43, 10, h * 0.10); }
  if (layer === 3) { blob(w * 0.30, h * 0.73, w * 0.42, h * 0.40, w * 0.08); drip(w * 0.10, w * 0.50, h * 0.92, 8, h * 0.06); }
  if (layer === 4) { drip(w * 0.02, w * 0.98, 0, 60, h * 0.55); }
  x.globalAlpha = 1; }; }

/* 형 12/16 '탁자 느낌': 사진 TV장 = 아카시아 집성목 — 가는 띠(3.75cm)마다 짧은 토막이 핑거조인트(톱니)로 이어지고 토막마다 색이 다름.
   한 장 = 1.2 m × 0.3 m, 띠 여덟. 'dk' 어두운 토막, 'lt' 밝은 토막, 'jt' 톱니 이음·띠 경계 */
/* DVD 앞판 인쇄: 0 흰 글자(로고·단추 이름), 1 표시창 숫자·표시 (형 12/16 '디테일') */
function dvdPrint(layer) { return (x, w, h) => { x.fillStyle = '#fff'; x.textBaseline = 'middle'; const X = (v) => (v + 0.140) / 0.280 * w, Z = (v) => h - v / 0.044 * h;   /* v: 판 아래에서 m */
  if (layer === 0) { x.font = 'bold ' + Math.round(h * 0.17) + 'px Helvetica, Arial, sans-serif'; x.fillText('DVD', X(-0.110), Z(0.0105)); x.font = Math.round(h * 0.075) + 'px Helvetica, Arial, sans-serif'; x.fillText('VIDEO', X(-0.085), Z(0.0102));
    x.font = Math.round(h * 0.07) + 'px Helvetica, Arial, sans-serif'; x.textAlign = 'center'; for (const [t, xx, zz] of [['STANDBY', -0.126, 0.0105], ['OPEN', 0.110, 0.0388], ['PLAY', 0.121, 0.0388], ['STOP', 0.132, 0.0388], ['◀◀', 0.110, 0.0098], ['▶▶', 0.121, 0.0098], ['II', 0.132, 0.0098]]) x.fillText(t, X(xx), Z(zz));
    x.fillRect(X(-0.135), Z(0.0035), X(0.135) - X(-0.135), h * 0.006); return; }
  x.font = Math.round(h * 0.26) + 'px "Courier New", monospace'; x.textAlign = 'right'; x.fillText('0:00:00', X(0.094), Z(0.024)); x.textAlign = 'left'; x.font = Math.round(h * 0.08) + 'px Helvetica, Arial, sans-serif'; x.fillText('DVD', X(0.034), Z(0.0315)); x.fillText('TITLE  CHP', X(0.034), Z(0.0158)); }; }

function finger(kind) { return (x, w, h) => { let sd = 7; const R = () => ((sd = (sd * 16807) % 2147483647) / 2147483647), ns = 8, sh = h / ns, tooth = sh / 4, td = w * 0.006; x.fillStyle = x.strokeStyle = '#fff';
  for (let j = 0; j < ns; j++) { const y0 = j * sh; let cx = -R() * w * 0.2; const ends = [];
    while (cx < w) { const L = w * (0.08 + R() * 0.22), t = R(); ends.push([cx, cx + L, t]); cx += L; }
    ends.forEach(([a, b, t], k) => { const zig = (xx, dir) => { const pts = []; for (let q = 0; q <= 4; q++) pts.push([xx + (q % 2 ? td : 0) * dir, y0 + q * tooth]); return pts; };
      for (const dx of [0, w]) { const A = zig(a - dx, 1), B = zig(b - dx, 1).reverse();
        if (kind === 'jt') { x.globalAlpha = 0.75; x.lineWidth = 1.2; x.beginPath(); A.forEach(([px, py], q) => (q ? x.lineTo(px, py) : x.moveTo(px, py))); x.stroke(); continue; }
        const on = kind === 'dk' ? t < 0.45 : t > 0.62; if (!on) continue; x.globalAlpha = kind === 'dk' ? 0.12 + (0.45 - t) * 0.7 : 0.12 + (t - 0.62) * 0.7;
        x.beginPath(); [...A, ...B].forEach(([px, py], q) => (q ? x.lineTo(px, py) : x.moveTo(px, py))); x.closePath(); x.fill(); } });
    if (kind === 'jt') { x.globalAlpha = 0.35; x.fillRect(0, y0, w, 1.2); } }
  x.globalAlpha = 1; }; }

export class VintageRoom {
  constructor(gl, o) { this.gl = gl; this.o = o; const TP = o.top, F = TP - 0.30, WY = o.wallY, m = (d) => G.mesh(gl, d), L = G.lathe; this.F = F; this.WY = WY; this.TP = TP;
    this.m = { wall: m(G.box(-4, WY, F - 0.02, 4, WY + 0.03, F + 2.6)), floor: m(G.box(-6, -6, F - 0.02, 6, 6, F)) };
    /* 형 12/16 TV2 사진(다올퍼니 루비): 아카시아 낮은 TV장 — 왼·오른 서랍(손잡이 홈) · 가운데 뚫린 칸(작은 은색 기기) + 아래 서랍 · 바깥으로 벌어진 다리 (전 오크 문 셋: backups/tv2ref-1216) */
    const SX = o.sx || 0.50, SY0 = -0.20, SY1 = WY - 0.012, B0 = F + 0.085, FZ = SY0 - 0.001, gap = (x0, z0, x1, z1) => G.box(x0, FZ + 0.0009, z0, x1, FZ + 0.0012, z1), D = SX * 0.34, TT = 0.022, NZ = TP - TT - 0.078, NB = SY0 + 0.27;
    const LH = (B0 - F) / (Math.cos(0.20) * Math.cos(0.10)) + 0.003;
    this.sb = { body: m(G.merge(G.rbox(-SX, SY0, SX, SY1, B0, NZ, 0.003, 0.0015, 4), G.rbox(-SX, SY0, -D, SY1, NZ - 0.002, TP, 0.003, 0.003, 4), G.rbox(D, SY0, SX, SY1, NZ - 0.002, TP, 0.003, 0.003, 4), /* 형 12/16 '둥근 모서리 어색, 직선으로' (전 둥글기 2.2cm) */ G.box(-D - 0.002, SY0 + 0.0015, TP - TT, D + 0.002, SY1, TP))),
      dark: m(G.merge(G.box(-D, NB, NZ, D, NB + 0.01, TP - TT), G.box(-D, SY0 + 0.002, TP - TT - 0.0012, D, NB, TP - TT), G.box(-D, SY0 + 0.002, NZ - 0.002, -D + 0.0012, NB, TP - TT), G.box(D - 0.0012, SY0 + 0.002, NZ - 0.002, D, NB, TP - TT))),   /* 칸 안쪽: 뒤판·천장·옆 (빛이 덜 듦) */
      floorIn: m(G.box(-D, SY0 + 0.002, NZ, D, NB, NZ + 0.0008)),
      seam: m(G.merge(gap(-SX + 0.024, B0 + 0.010, -D - 0.004, B0 + 0.0125), gap(D + 0.004, B0 + 0.010, SX - 0.024, B0 + 0.0125), gap(-D + 0.004, B0 + 0.010, D - 0.004, B0 + 0.0125), gap(-D + 0.004, NZ - 0.0115, D - 0.004, NZ - 0.009),
        gap(-SX + 0.024, TP - 0.0135, -D - 0.004, TP - 0.011), gap(D + 0.004, TP - 0.0135, SX - 0.024, TP - 0.011),
        gap(-D - 0.004, B0 + 0.010, -D - 0.0015, TP - 0.011), gap(D + 0.0015, B0 + 0.010, D + 0.004, TP - 0.011), gap(-D + 0.0015, B0 + 0.010, -D + 0.004, NZ - 0.009), gap(D - 0.004, B0 + 0.010, D - 0.0015, NZ - 0.009))),
      gripLo: m(G.merge(G.box(-SX + 0.09, SY0 - 0.0008, TP - 0.052, -D - 0.09, SY0 + 0.012, TP - 0.0505), G.box(D + 0.09, SY0 - 0.0008, TP - 0.052, SX - 0.09, SY0 + 0.012, TP - 0.0505), G.box(-D + 0.07, SY0 - 0.0008, NZ - 0.040, D - 0.07, SY0 + 0.012, NZ - 0.0385))),   /* 형 12/16 '홈은 확실히 음각': 홈 바닥 턱(빛 받는 아랫면) */
      gripHi: m(G.merge(G.box(-SX + 0.09, SY0 - 0.0008, TP - 0.0445, -D - 0.09, SY0 + 0.012, TP - 0.043), G.box(D + 0.09, SY0 - 0.0008, TP - 0.0445, SX - 0.09, SY0 + 0.012, TP - 0.043), G.box(-D + 0.07, SY0 - 0.0008, NZ - 0.0325, D - 0.07, SY0 + 0.012, NZ - 0.031))),   /* 홈 윗턱 그늘 */
      grip: m(G.merge(G.box(-SX + 0.09, SY0 - 0.0004, TP - 0.052, -D - 0.09, SY0 + 0.012, TP - 0.043), G.box(D + 0.09, SY0 - 0.0004, TP - 0.052, SX - 0.09, SY0 + 0.012, TP - 0.043), G.box(-D + 0.07, SY0 - 0.0004, NZ - 0.040, D - 0.07, SY0 + 0.012, NZ - 0.031))),   /* 손잡이 홈 (사진: 서랍 위쪽 가로로 파인 홈) */
      fill2: m(G.box(-D, SY0, NZ - 0.002, D, SY1 - 0.01, TP - TT + 0.0005)),   /* 형 12/16 그린 방 'DVD 자리에 아래 칸이 위에 하나 더': 열린 칸 → 서랍 */
      seam2: m(G.merge(gap(-D + 0.004, TP - 0.0135, D - 0.004, TP - 0.011), gap(-D + 0.0015, NZ - 0.009, -D + 0.004, TP - 0.011), gap(D - 0.004, NZ - 0.009, D - 0.0015, TP - 0.011))),
      grip2: m(G.box(-D + 0.07, SY0 - 0.0004, TP - 0.052, D - 0.07, SY0 + 0.012, TP - 0.043)), gripLo2: m(G.box(-D + 0.07, SY0 - 0.0008, TP - 0.052, D - 0.07, SY0 + 0.012, TP - 0.0505)), gripHi2: m(G.box(-D + 0.07, SY0 - 0.0008, TP - 0.0445, D - 0.07, SY0 + 0.012, TP - 0.043)),
      leg: m(L([[0, 0], [0.009, 0], [0.016, LH], [0, LH]], 20)),
      ...(() => { /* 형 12/16 '비디오테이프는 DVD 플레이어로, 디테일 살리고': 얇은 검정 몸통 · 은색 앞판 · 디스크 트레이 · 표시창 · 전원·재생 단추 · 발 넷 */
        const X0 = -0.140, X1 = 0.140, YF = SY0 + 0.030, Z0 = NZ + 0.0008 + 0.005, Z1 = Z0 + 0.044, ZM = (Z0 + Z1) / 2, fy = YF - 0.0025, Yc = (d, x, z, y0) => { const o = new Float32Array(d.length); for (let i = 0; i < d.length; i += 6) { o[i] = d[i] + x; o[i + 1] = y0 - d[i + 2]; o[i + 2] = d[i + 1] + z; o[i + 3] = d[i + 3]; o[i + 4] = -d[i + 5]; o[i + 5] = d[i + 4]; } return o; };
        const btn = (x, z, r, h) => Yc(G.cyl(r, r * 0.92, 0, h, 24), x, z, fy);
        this.DVD = { X0, X1, Z0, Z1, ZM, fy };
        return { dvdBody: m(G.rbox(X0, YF, X1, YF + 0.215, Z0, Z1, 0.004, 0.0015)), dvdPlate: m(G.rbox(X0 + 0.001, fy, X1 - 0.001, YF + 0.001, Z0 + 0.0015, Z1 - 0.0015, 0.003, 0.0008)),
          dvdFeet: m(G.merge(...[[X0 + 0.03, YF + 0.03], [X1 - 0.03, YF + 0.03], [X0 + 0.03, YF + 0.18], [X1 - 0.03, YF + 0.18]].map(([x, y]) => G.merge([G.cyl(0.012, 0.011, NZ + 0.0008, Z0 + 0.001, 24), [x, y, 0]])))),
          dvdTray: m(G.merge(G.box(-0.112, fy - 0.0016, ZM + 0.0035, 0.010, fy + 0.0005, ZM + 0.0125), G.box(-0.112, fy - 0.0006, ZM + 0.0005, 0.010, fy, ZM + 0.0020))),   /* 트레이 앞면(살짝 나옴) + 아래 틈 */
          dvdWin: m(G.box(0.030, fy - 0.0007, ZM - 0.0085, 0.098, fy, ZM + 0.0105)),   /* 표시창 검은 유리 */
          dvdBtnS: m(G.merge(btn(0.110, ZM + 0.009, 0.0034, 0.0022), btn(0.121, ZM + 0.009, 0.0034, 0.0022), btn(0.132, ZM + 0.009, 0.0034, 0.0022), btn(0.110, ZM - 0.005, 0.0034, 0.0022), btn(0.121, ZM - 0.005, 0.0034, 0.0022), btn(0.132, ZM - 0.005, 0.0034, 0.0022))),
          dvdPow: m(G.merge(btn(-0.126, ZM + 0.002, 0.0052, 0.0028))), dvdPowRing: m(btn(-0.126, ZM + 0.002, 0.0066, 0.0010)) }; })() };
    /* 형 12/16 '그냥 이 조명 쓰라구' (캡처): 무드 방 첫 스탠드 그대로 — 나무 받침·기둥 + 길쭉한 흰 천 원통 갓 (vinyl/render.js 1067~ 와 같은 치수). 0.85배로 수납장 위에 (유리 원통 판: backups/tv2ref-1216/vintageroom.v47-glasscyl.js) */
    this.CL = { x: -0.42, y: 0.08, s: 0.70 }; /* 형 12/16 '너무 키웠어 좀 줄여' (전 0.85) */ this.CLM = G.chain(G.T(this.CL.x, this.CL.y, TP), Sa(this.CL.s));
    { const rim = (z, d) => { const p = [[0.0920, z], [0.0922, z + 0.0002 * d], [0.0922, z + 0.0012 * d]]; for (let k = 0; k <= 8; k++) { const a = Math.PI * k / 8; p.push([0.09125 + 0.00095 * Math.cos(a), z + (0.0012 + 0.0008 * Math.sin(a)) * d]); } p.push([0.0903, z + 0.0002 * d], [0.0905, z]); return d > 0 ? p : p.reverse(); };
      const ring = (z) => { const pts = []; for (let k = 0; k <= 48; k++) { const a = k / 48 * Math.PI * 2; pts.push([0.0900 * Math.cos(a), 0.0900 * Math.sin(a), z]); } return G.tube(pts, 0.0012, 6); };
      const LB = [G.cyl(0.0125, 0.0125, 0.095, 0.112, 20), G.cyl(0.0140, 0.0140, 0.112, 0.150, 24), G.cylX(0.0022, -0.050, 0.050, 10).map((v, i) => (i % 6 === 2 ? v + 0.118 : v)), ring(0.090)];
      for (let k = 0; k < 3; k++) { const a = k * 2.0944 + 0.5; LB.push(G.tube([[0.0145 * Math.cos(a), 0.0145 * Math.sin(a), 0.122], [0.089 * Math.cos(a), 0.089 * Math.sin(a), 0.094]], 0.0012, 6)); }
      Object.assign(this.m, { lwood: m(L([[0, 0], [0.062, 0], [0.065, 0.004], [0.065, 0.016], [0.061, 0.020], [0, 0.020]], 48)), lcol: m(G.cyl(0.0115, 0.0115, 0.020, 0.095, 24)), lsock: m(G.merge(...LB)),
        lshade: m(G.merge(G.cyl(0.0920, 0.0920, 0.0865, 0.3735, 96, false), G.cyl(0.0905, 0.0905, 0.0865, 0.3735, 96, false).map((v, i) => (i % 6 >= 3 ? -v : v)))), lrim: m(G.merge(L(rim(0.3730, 1), 96), L(rim(0.0870, -1), 96))),
        vlBase: m(L([[0, 0], [0.074, 0], [0.078, 0.004], [0.078, 0.013], [0.072, 0.018], [0, 0.018]], 64)), vlPole: m(G.cyl(0.0055, 0.0055, 0.018, 0.13, 20)),   /* 형 12/16 빈티지 방 스탠드 = 건반 갓 모양만 (선·건반 없이): 둥근 납작 받침 · 가는 봉 · 14각 아래로 벌어진 갓 */
        vlShade: m(G.merge(L([[0.108, 0.105], [0.070, 0.335]], 14), L([[0.1065, 0.105], [0.0685, 0.335]], 14).map((v, i) => (i % 6 >= 3 ? -v : v)))),
        lbulb: m(L([[0, 0.150], [0.010, 0.152], [0.012, 0.162], [0.026, 0.180], [0.031, 0.197], [0.028, 0.214], [0.018, 0.226], [0, 0.230]], 32)) }); }
    this.LH = LH; this.NZ = NZ; this.SBG = { SX, SY0, SY1, B0, D, TT, NZ };
    /* 형 12/16 사진 첫째: 벽에 큰 추상화 (TV 왼쪽) — 캔버스 상자 + 앞면 인쇄 */
    this.ART = [-0.92, -0.38, TP - 0.04, TP + 0.62]; { const [x0, x1, z0, z1] = this.ART; this.m.art = m(G.box(x0, WY - 0.0110, z0, x1, WY - 0.0005, z1)); }
    { const fr = [[], [], [], []], mat = []; this.GAL = GALLERY.filter((g) => g[4] !== 'palm').map(([gx, gz, w, h, art], i) => { gx -= 0.06; gz -= 0.02; const t = 0.011, x0 = gx - w / 2, x1 = gx + w / 2, z0 = TP + gz - h / 2, z1 = TP + gz + h / 2, y0 = WY - 0.009 /* 형 12/16 '액자 그림자 너무 길다': 해가 벽을 비스듬히 스쳐 두께의 약 2.7배로 늘어짐 → 테 두께 2cm → 0.9cm */, p = Math.min(w, h) * 0.13;   /* 형 12/16 빈티지 방 '예전 방에서 썼던 여러 개 액자': 테 · 흰 매트 · 그림 (스탠드 피해 조금 위·왼쪽) */
        fr[i % 4].push(G.box(x0, y0, z0, x1, WY, z0 + t), G.box(x0, y0, z1 - t, x1, WY, z1), G.box(x0, y0, z0, x0 + t, WY, z1), G.box(x1 - t, y0, z0, x1, WY, z1)); mat.push(G.box(x0 + t, y0 + 0.003, z0 + t, x1 - t, WY, z1 - t));
        return [x0 + t + p, x1 - t - p, z0 + t + p, z1 - t - p, art, y0 + 0.0027]; });
      this.m.gfr = fr.map((a) => m(G.merge(...a))); this.m.gmat = m(G.merge(...mat)); }   /* 얇게 해서 수납장 뒤로 내려옴 */
    this.SX = SX; this.DL = o.dl || 0; this.DR = o.dr || 0; /* 형 12/15 TV 2 방: 수납장 넓게, 스탠드는 왼쪽·화병·책은 오른쪽으로 비켜 놓음 */ this.LEGS = [[-SX + 0.10, SY0 + 0.06, 0.20, -0.10], [SX - 0.10, SY0 + 0.06, -0.20, -0.10], [-SX + 0.10, SY1 - 0.07, 0.20, 0.10], [SX - 0.10, SY1 - 0.07, -0.20, 0.10]];   /* x, y, 옆으로 벌림, 앞뒤로 벌림 */
    /* 검은 돔 아치 스탠드 (왼쪽): 둥근 받침 · 곧은 기둥 · 위에서 휘어 앞·옆으로 나온 팔 · 돔 갓 */
    const LX = -0.43, LY = 0.10, H = 0.30, AR = 0.075, Z0 = TP; this.lamp = { x: LX, y: LY };   /* 형 12/14 '탁상 스탠드로': 수납장 위 검은 돔 탁상 스탠드 — 가는 기둥이 위에서 TV 쪽으로 휨 */
    const seg = []; { let p = [LX, LY, Z0 + 0.012]; const pts = [[LX, LY, Z0 + H]]; for (let i = 1; i <= 10; i++) { const a = i / 10 * Math.PI * 0.62; pts.push([LX + AR * (1 - Math.cos(a)), LY - 0.02 * i / 10, Z0 + H + AR * Math.sin(a)]); }
      for (const q of pts) { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d); seg.push(G.chain(G.T(...p), Ry(Math.atan2(d[0], d[2])), Sz(l))); p = q; } this.lampEnd = p; }
    this.lampSeg = seg;
    Object.assign(this.m, { rod: m(L([[0, 0], [0.0045, 0], [0.0045, 1], [0, 1]], 14)), lbase: m(L([[0, 0], [0.058, 0], [0.058, 0.006], [0.052, 0.012], [0.010, 0.014], [0, 0.014]], 48)),
      dome: m(L([[0, 0.009], [0.022, 0.0075], [0.046, -0.0045], [0.061, -0.030], [0.066, -0.058], [0.0635, -0.058], [0.059, -0.031], [0.044, -0.007], [0.021, 0.0045], [0, 0.006]], 48)), bulb: m(L([[0, -0.015], [0.016, -0.022], [0.019, -0.037], [0.010, -0.050], [0, -0.052]], 20)) });
    /* 큰 화분 (오른쪽): 돌 화분 · 줄기 · 넓은 잎 */
    this.PX = 0.70; this.PY = WY - 0.20; let s = 9; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    this.m.pot = m(L([[0, 0], [0.085, 0], [0.11, 0.06], [0.125, 0.16], [0.125, 0.25], [0.115, 0.25], [0.112, 0.235], [0, 0.235]], 40)); this.m.stem = m(L([[0, 0], [0.009, 0], [0.006, 1], [0, 1]], 10)); this.m.leaf = m(leafMesh());
    this.leaves = []; for (let i = 0; i < 34; i++) { const z = 0.42 + 0.70 * Math.pow(i / 33, 0.85), a = i * 2.4 + R() * 0.5, out = 0.02 + 0.05 * R(), sc = 0.11 + 0.05 * R() - 0.03 * (i / 33), tilt = 0.6 + R() * 0.6;
      this.leaves.push(G.chain(G.T(this.PX + Math.cos(a) * out, this.PY + Math.sin(a) * out, F + z), G.Rz(a - Math.PI / 2), Rx(-tilt), Sa(sc))); }
    /* 수납장 위 소품: 흰 도자기 화병 + 가지(왼쪽) · 책 두 권 · 돌 그릇(오른쪽) */
    this.m.vase = m(L([[0, 0], [0.045, 0], [0.060, 0.04], [0.062, 0.08], [0.045, 0.125], [0.025, 0.145], [0.026, 0.155], [0, 0.155]], 36)); this.m.bowl = m(L([[0, 0], [0.04, 0], [0.075, 0.018], [0.085, 0.036], [0.080, 0.036], [0.070, 0.022], [0.04, 0.008], [0, 0.008]], 40));
    this.m.books = m(G.merge(G.box(0.27, -0.10, TP, 0.44, 0.04, TP + 0.018), G.box(0.28, -0.09, TP + 0.018, 0.425, 0.03, TP + 0.032)));
    this.m.twig = m(L([[0, 0], [0.0018, 0], [0.001, 1], [0, 1]], 6));
    this.tex = null; this.lvp = null; }
  begin(st, baseLvp) { const k = Math.max(0, Math.min(1, st.vint || 0)), l = Math.hypot(...SUN.d), SD = SUN.d.map((x) => x / l);
    if (!this.lvp) { const c0 = [0, 0.0, this.TP + 0.15], eye = c0.map((v, i) => v + SD[i] * 1.8); this.lvp = G.mul(G.ortho(-1.3, 1.3, -1.3, 1.3, 0.2, 3.8), G.lookAt(eye, c0).m); }
    this.wi = wallIx(st.vwall, 'green') /* 형 12/16 그린 방 기본 (전 'teal') */; this.fi = pick(FLOORS, st.vfloor, (WALLS[this.wi] || {}).id === 'conc' ? 'concrete' : (WALLS[this.wi] || {}).id === 'hound' ? 'parquet' : 'chevron') /* 콘크리트 방 = 콘크리트 바닥 */; this.ri = pick(RUGS, st.vrug, 'jute'); this.k = k; this.SD = SD; this.on = k > 0 && !window.__shotBare; return k > 0 ? this.lvp : baseLvp; }
  /* 그림자를 드리우는 것들 — TV 그림 목록에 같이 넣음 */
  /* 소품 (블렌더 tv/props-modern.glb — tools/tv-props-blender.py) — 처음 켤 때 한 번 읽음. 스탠드 전구 빛만 코드로 */
  items(items, off) { if (!this.on) return; const gl = this.gl, k = this.k;
    if (!this.props) { this.props = { g: null }; import('../vinyl/glb.js?v=1').then(({ loadGLB }) => loadGLB(new URL('../tv/props-modern.glb?v=9', import.meta.url).href)).then((parts) => { const two = (d) => { const n = d.length, o = new Float32Array(n * 2); o.set(d); for (let t = 0; t < n; t += 18) for (let v = 0; v < 3; v++) { const i = t + (2 - v) * 6, j = n + t + v * 6; for (let c = 0; c < 3; c++) { o[j + c] = d[i + c] - d[i + 3 + c] * 0.0008; o[j + 3 + c] = -d[i + 3 + c]; } } return o; };   /* 형 12/15 '회색 잎도 잡아줘': 잎은 한 겹이라 뒷면이 앞면 빛(거꾸로 된 면)으로 칠해져 회색 → 뒤집은 한 겹을 0.8mm 뒤에 붙여 양면으로 */
      this.props.box = {}; for (const p of parts) { const nm = p.mat.name || '', d = p.data, b = this.props.box[nm] || (this.props.box[nm] = [9, 9, 9, -9, -9, -9]); for (let i = 0; i < d.length; i += 6) for (let c = 0; c < 3; c++) { b[c] = Math.min(b[c], d[i + c]); b[c + 3] = Math.max(b[c + 3], d[i + c]); } }   /* 소품 자리 (빈티지 방 시계·둥근 화분 자리 잡기) */
      this.props.g = parts.map((p) => [p.mat, G.mesh(gl, /Leaf|^Olive$/.test(p.mat.name || '') ? two(p.data) : p.data)]); }).catch((e) => console.warn('tv props', e)); }
    const PM = G.T(0, 0, this.TP), PL = G.T(this.DL, 0, this.TP), PR = G.T(this.DR, 0, this.TP), pmOf = (nm) => /^Lamp|^Brass/.test(nm) ? PL : /^(CeramicMatte|Stone|Olive|OliveStem|Book|Pages|Bottle)/.test(nm) ? PR : PM;
    if (this.props.g) for (const [mt, me] of this.props.g) { const nm = mt.name || '', glaze = /^Ceramic$|^BottleGlass$/.test(nm); if (/Brass/.test(nm)) mt.metal = 1;
      if (/^Lamp|^Brass/.test(nm)) continue;   /* 갓 스탠드 뺌 (12/16) */ const VT = (WALLS[this.wi] || {}).id === 'hound'; if (VT && /^(Bottle|CeramicMatte|Olive|OliveStem|PotStone|PotGroove|Pebble|PebbleDark|Soil)$|^Bottle/.test(nm)) continue; /* 형 12/16 빈티지: 병·화병 → 탁상시계·책, 사각 화분 → 둥근 검정 화분 */ /* 형 12/16 빈티지 방: 검은 병 뺌 */ const VC = VT && nm === 'PotStone' ? [0.07, 0.12, 0.08] : VT && nm === 'PotGroove' ? [0.025, 0.04, 0.03] : VT && nm === 'CeramicMatte' ? [0.50, 0.34, 0.09] : null; /* 빈티지 방 (빨간 하운드투스에 맞춰): 짙은 초록 도자 화분 · 머스터드 유약 화병 */ const lf = /Leaf|^Olive$/.test(nm);   /* 형 12/15 '초록 잎인데 금속 같음': 잎은 코팅 빼고 거칠게 (전 rough 0.45~0.6 + 코팅 0.5) */
      items.push([me, pmOf(nm), VC || mt.col.slice(0, 3), lf ? 0.82 : mt.rough, lf ? 0 : mt.metal, 0, off, mt.metal > 0.5 && !lf ? null : (glaze || (VT && /^(CeramicMatte|PotStone)$/.test(nm))) ? [1.0, 0.08] : lf ? [0.04, 0.7] : [0, 0.4]]); }
    if ((WALLS[this.wi] || {}).id === 'hound' && this.props.g && this.props.box) { const bx = this.props.box, I = G.ident();
      if (!this.vtm) { const ms = (d) => G.mesh(gl, d), L = G.lathe, vb = bx.CeramicMatte || [0.40, 0.0, 0, 0.52, 0.12, 0.2], cx = (vb[0] + vb[3]) / 2 - 0.02, cy = (vb[1] + vb[4]) / 2 + 0.01, pb = bx.PotStone || [0.65, 0.05, -0.3, 0.87, 0.27, -0.05];
        const BK = [[0.24, 0.155, 0.030, 0.00], [0.22, 0.145, 0.026, 0.012], [0.205, 0.14, 0.032, -0.008]]; let z = 0; const books = [], bands = [], pages = [];   /* 그 시절 천 장정 책 셋 (책등이 앞) + 금박 띠 */
        BK.forEach(([w, d, h, o], i) => { const x0 = cx - w / 2 + o, y0 = cy - d / 2; books.push(G.box(x0, y0, z, x0 + w, y0 + d, z + h)); pages.push(G.box(x0 + 0.006, y0 + 0.006, z + 0.003, x0 + w + 0.0015, y0 + d - 0.004, z + h - 0.003)); bands.push(G.box(x0 + 0.02, y0 - 0.0008, z + h * 0.25, x0 + 0.026, y0, z + h * 0.75), G.box(x0 + w - 0.026, y0 - 0.0008, z + h * 0.25, x0 + w - 0.02, y0, z + h * 0.75)); z += h; });
        const zc = z, CW = 0.075, CD = 0.034, CH = 0.085, fy = cy - CD - 0.004, fz = zc + 0.012 + CH;   /* 탁상시계: 받침 · 몸통 · 둥근 지붕 · 놋쇠 테 · 크림 문자판 · 바늘 (앞 = -y) */
        this.vtm = { cx, cy, fy, fz, zc, books: ms(G.merge(books[0])), b2: ms(G.merge(books[1])), b3: ms(G.merge(books[2])), pages: ms(G.merge(...pages)), bands: ms(G.merge(...bands)),
          cBase: ms(G.box(cx - CW - 0.010, cy - CD - 0.008, zc, cx + CW + 0.010, cy + CD + 0.008, zc + 0.012)), cBody: ms(G.box(cx - CW, cy - CD, zc + 0.012, cx + CW, cy + CD, fz)), cArch: ms(G.cyl(CW, CW, -CD, CD, 48)),
          cRing: ms(G.cyl(0.054, 0.054, 0, 0.007, 48)), cFace: ms(G.cyl(0.047, 0.047, 0, 0.0075, 48)), cHand: ms(G.box(-0.0018, -0.0012, 0, 0.0018, 0, 1)), cPin: ms(G.cyl(0.004, 0.004, 0, 0.0095, 16)),
          pot: ms((() => { const W = pb[3] - pb[0], z0 = pb[2], z1 = pb[5], H = z1 - z0, P = [[0, z0], [W * 0.34, z0], [W * 0.38, z0 + 0.006]]; for (let i = 1; i <= 12; i++) { const u = i / 12; P.push([W * (0.38 + 0.15 * Math.sin(Math.min(1, u / 0.92) * Math.PI * 0.85)), z0 + 0.006 + (H - 0.024) * u]); } P.push([W * 0.45, z1 - 0.012], [W * 0.47, z1 - 0.008], [W * 0.47, z1], [W * 0.43, z1], [W * 0.42, z1 - 0.03], [0, z1 - 0.03]); return L(P, 64); })()) /* 옹기: 배가 불룩, 입술 테 */, px: (pb[0] + pb[3]) / 2, py: (pb[1] + pb[4]) / 2 }; }
      const t = this.vtm, PRm = G.T(this.DR, 0, this.TP), PMm = G.T(0, 0, this.TP), C = (x, y, z, r) => G.chain(PRm, G.T(x, y, z), ...(r || [])), now = new Date(), hA = ((now.getHours() % 12) + now.getMinutes() / 60) / 12 * Math.PI * 2, mA = now.getMinutes() / 60 * Math.PI * 2, R90 = Rx(Math.PI / 2);
      items.push(/* 형 12/16 '책은 빼자' (책 모양 코드는 남김) */
        [t.pot, G.chain(PMm, G.T(t.px, t.py, 0)), [0.05, 0.034, 0.024], 0.95, 0, 0, off, null] /* 형 12/16 '금속처럼 광나면 안 됨, 일반 옹기 화분': 무광 흑갈색 옹기 */); }   /* 형 12/16 '화분은 원형 검정' · '화병 대신 옛날 탁상시계와 그 시절 책' (지금 시각을 가리킴) */
      if ((WALLS[this.wi] || {}).id === 'hound' && this.vtm) { const t = this.vtm, PRm = G.T(this.DR, 0, this.TP);
      if (!this.rc) { this.rc = { g: null }; import('../vinyl/glb.js?v=1').then(({ loadGLB }) => loadGLB(new URL('../tv/props-retro.glb?v=15', import.meta.url).href)).then((parts) => { const cl = parts.filter((q) => /^Clock/.test(q.mat.name || '')), b = [9, 9, 9, -9, -9, -9]; for (const q of cl) for (let i = 0; i < q.data.length; i += 6) for (let c = 0; c < 3; c++) { b[c] = Math.min(b[c], q.data[i + c]); b[c + 3] = Math.max(b[c + 3], q.data[i + c]); } this.rc.b = b; this.rc.g = cl.map((q) => [q.mat, G.mesh(gl, q.data)]); }).catch((e) => console.warn('retro clock', e)); }
      if (this.rc.g) { const b = this.rc.b, CM = G.chain(PRm, G.T(t.cx, t.cy - 0.01, 0), Sa(1.25), G.T(-(b[0] + b[3]) / 2, -(b[1] + b[4]) / 2, -b[2])); for (const [mt, me] of this.rc.g) items.push([me, CM, mt.col.slice(0, 3), mt.rough, mt.metal, 0, off, mt.metal > 0.5 ? [0.3, 1.1] : null]); } }   /* 형 12/16 '탁상시계는 어제 만든 것으로': 레트로 방 쌍종 자명종 (props-retro.glb 의 Clock* 부품만) */
    if ((WALLS[this.wi] || {}).id === 'hound') { const FC = [[[0.025, 0.022, 0.02], 0.5, 0], [[0.16, 0.09, 0.045], 0.45, 0], [[0.62, 0.48, 0.24], 0.3, 1], [[0.07, 0.035, 0.02], 0.4, 0]] /* 빈티지: 검정 · 월넛 · 놋쇠 · 짙은 마호가니 */; this.m.gfr.forEach((me, i) => items.push([me, G.ident(), FC[i][0], FC[i][1], FC[i][2], 0, off])); items.push([this.m.gmat, G.ident(), [0.80, 0.73, 0.60], 0.9, 0, 0, off]); /* 바랜 아이보리 매트 */ }   /* 빈티지 방: 액자 (테 네 가지) */
    else items.push([this.m.art, G.ident(), [0.80, 0.77, 0.71], 0.9, 0, 0, off]);   /* 추상화 캔버스 (그림자 드리움) */
    { const M = this.CLM, WD = [0.30, 0.16, 0.075], C = { b: [2.6, 2.4, 2.1], s: [0.15, 0.14, 0.125], e: [0.80, 0.73, 0.62] } /* 무드 방 흰 불빛 (낮 방이라 갓 빛 1.6배) */; const LID = (WALLS[this.wi] || {}).id, BK = LID === 'green' || LID === 'conc' /* 형 12/16 '그린 방 조명: 받침은 은색 스틸, 갓만 그린' (검은 갓 취소) */; if (LID === 'hound') { const BR = [0.62, 0.47, 0.22], IV = [0.16, 0.14, 0.11], IE = [0.95, 0.80, 0.58]; items.push([this.m.vlBase, M, BR, 0.3, 1, 0, off, [0.3, 1.1]], [this.m.vlPole, M, BR, 0.3, 1, 0, off, [0.3, 1.1]], [this.m.lsock, M, [0.74, 0.62, 0.40], 0.3, 1, 0, off, [0.3, 1.2]], [this.m.lbulb, M, [0.9, 0.85, 0.75], 0.2, 0, 0, C.b.map((v) => v * k), null], [this.m.vlShade, M, IV, 0.9, 0, 20, IE.map((v) => v * k), null]); } /* 빈티지: 놋쇠 받침·봉 + 아이보리 갓 (따뜻한 불빛) */ else if (BK) { const ST = [0.78, 0.79, 0.81], Sg = LID === 'conc' ? [0.10, 0.10, 0.10] : [0.05, 0.10, 0.07], Eg = LID === 'conc' ? [0.66, 0.66, 0.65] /* 콘크리트 방: 연회색 갓 */ : [0.42, 0.62, 0.48]; items.push([this.m.lwood, M, ST, 0.28, 1, 0, off, [0.3, 1.0]], [this.m.lcol, M, ST, 0.28, 1, 0, off, [0.3, 1.0]], [this.m.lsock, M, [0.74, 0.62, 0.40], 0.3, 1, 0, off, [0.3, 1.2]], [this.m.lbulb, M, [0.9, 0.85, 0.75], 0.2, 0, 0, C.b.map((v) => v * k), null], [this.m.lshade, M, Sg, 0.9, 0, 20, Eg.map((v) => v * k), null], [this.m.lrim, M, Sg.map((v) => v * 1.2), 0.85, 0, 21, Eg.map((v) => v * k * 0.78), null]); } else items.push([this.m.lwood, M, WD, 0.5, 0, 16, off, null], [this.m.lcol, M, WD, 0.5, 0, 16, off, null], [this.m.lsock, M, [0.74, 0.62, 0.40], 0.3, 1, 0, off, [0.3, 1.2]], [this.m.lbulb, M, [0.9, 0.85, 0.75], 0.2, 0, 0, C.b.map((v) => v * k), null], [this.m.lshade, M, C.s, 0.9, 0, 20, C.e.map((v) => v * k), null], [this.m.lrim, M, C.s.map((v) => v * 1.2), 0.85, 0, 21, C.e.map((v) => v * k * 0.78), null]); } }   /* 나무 받침 원통 갓 스탠드 = 켜진 불 */
  _sideboard(gl, u) { const SID = (WALLS[this.wi] || {}).id, GR = SID === 'green' || SID === 'conc' || SID === 'hound', s = this.sb, W = SID === 'hound' ? [0.30, 0.17, 0.09] /* 빈티지 방: 월넛 */ : SID === 'conc' ? [0.042, 0.042, 0.044] /* 콘크리트 방: 무광 차콜 */ : GR ? [0.07, 0.16, 0.11] : [0.46, 0.30, 0.18] /* 아카시아 (사진 첫째·셋째) · 형 12/16 그린 방: 나무무늬 빼고 벽과 같은 초록 칠 (참고 사진 초록 협탁) */, WM = GR && SID !== 'hound' ? 0 : 40, WR = GR ? 0.5 : 0.42, I = G.ident(); gl.uniform1f(u.uMetal, 0);
    const legM = ([x, y, ax, ay]) => G.chain(G.T(x, y, this.F + 0.085 + 0.004), Ry(ax), Rx(ay), G.T(0, 0, -this.LH));
    const PARTS = [[s.body, I, W, WR, WM], [s.dark, I, W.map((v) => v * 0.42), 0.6, WM], [s.floorIn, I, W.map((v) => v * 0.7), 0.5, WM], [s.seam, I, [0.012, 0.007, 0.004], 1.0, 0], [s.grip, I, [0.035, 0.020, 0.010], 1.0, 0], [s.gripHi, I, [0.004, 0.002, 0.001], 1.0, 0], [s.gripLo, I, W.map((v) => v * 1.25), 0.35, WM],   /* 12/16 회색 면 → 깊은 홈: 속은 어둡게, 윗턱 그늘, 아랫턱 빛 */
      [s.dvdBody, I, [0.028, 0.028, 0.030], 0.38, 0], [s.dvdPlate, I, [0.52, 0.53, 0.55], 0.30, 0, 1], [s.dvdFeet, I, [0.02, 0.02, 0.02], 0.6, 0], [s.dvdTray, I, [0.012, 0.012, 0.013], 0.22, 0], [s.dvdWin, I, [0.006, 0.007, 0.008], 0.08, 0], [s.dvdBtnS, I, [0.70, 0.70, 0.72], 0.25, 0, 1], [s.dvdPowRing, I, [0.08, 0.08, 0.085], 0.4, 0], [s.dvdPow, I, [0.75, 0.75, 0.77], 0.22, 0, 1], ...this.LEGS.map((lg) => [s.leg, legM(lg), W, WR, WM])];
    const DV = new Set(Object.keys(s).filter((k) => /^dvd/.test(k)).map((k) => s[k])), LIST = GR ? PARTS.filter((p) => p[0] !== s.dark && p[0] !== s.floorIn && !DV.has(p[0])).concat([[s.fill2, I, W, WR, WM], [s.seam2, I, [0.012, 0.007, 0.004].map((v) => v * 0.6), 1.0, 0], [s.grip2, I, [0.035, 0.020, 0.010].map((v) => v * 0.6), 1.0, 0], [s.gripHi2, I, [0.003, 0.003, 0.003], 1.0, 0], [s.gripLo2, I, W.map((v) => v * 1.25), 0.35, WM]]) : PARTS;   /* 그린 방: DVD·열린 칸 빼고 위 서랍 */
    const GREY = (c) => { const g = (c[0] + c[1] + c[2]) / 3; return [g, g, g]; }; if (SID === 'conc') for (const p of LIST) if ([s.seam, s.grip, s.gripHi, s.seam2, s.grip2, s.gripHi2].includes(p[0])) p[2] = GREY(p[2]);   /* 콘크리트 방: 홈·틈도 무채색 */
    for (const [mesh, M, col, ro, mode, me] of LIST) {
      gl.uniformMatrix4fv(u.uM, false, M); gl.uniform3fv(u.uCol, col); gl.uniform1f(u.uRough, ro); gl.uniform1f(u.uMetal, me || 0); gl.uniform1i(u.uMode, mode); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count); } gl.uniform1f(u.uMetal, 0); gl.uniformMatrix4fv(u.uM, false, I); }
  clear() { const d = this.k; this.gl.clearColor(0.004 + 0.6 * d, 0.004 + 0.59 * d, 0.005 + 0.57 * d, 1); }
  uni(u) { const gl = this.gl; if (u.uFlA) gl.uniform4f(u.uFlA, -this.SX, -0.20, this.SX, this.WY - 0.012); if (u.uFlB) gl.uniform4f(u.uFlB, 0.76, 0.14, 0.14, this.F); /* 형 12/15 "화분 그림자가 너무 없음": 바닥 화분 밑 (12/16 사각 화분 자리) */ if (u.uFoc) gl.uniform4f(u.uFoc, -0.0125, -0.01, this.o.focZ != null ? this.o.focZ : this.TP + 0.15, this.k); /* 형 12/14 '사방을 눌러 TV에 집중' */ if (u.uDay) gl.uniform4f(u.uDay, this.SD[0], this.SD[1], this.SD[2], this.k); if (u.uSunC) gl.uniform3fv(u.uSunC, SUN.c); if (u.uGobo) gl.uniform4f(u.uGobo, 5, 0.4, 0.6, performance.now() / 1000);
    if (u.uLampL) { const c = this.CL; gl.uniform4f(u.uLampL, c.x, c.y, this.TP + 0.19 * c.s, this.on ? 5.0 * this.k : 0); if (u.uLampH) gl.uniform3fv(u.uLampH, [0.84, 0.76, 0.66]); if (u.uLampF) gl.uniform2f(u.uLampF, this.TP, 0); if (u.uLampE) gl.uniform3fv(u.uLampE, [0, 0, 0.09]); if (u.uLampB) gl.uniform3fv(u.uLampB, [0.060 * c.s, 0.12 * c.s, 0.7]); if (u.uLampD) gl.uniform4fv(u.uLampD, [0, 0, 0, 0]);
      for (const n of ['uDeckB0', 'uDeckB1', 'uSpk0', 'uSpk1']) if (u[n]) gl.uniform3fv(u[n], [9, 9, 9]); } }   /* 형 12/16 원통 무드 조명 빛이 벽·윗판에 은은히 */   /* 3 = 나뭇잎 */
  _tex() { const gl = this.gl; this.wp = new WallPaper(gl, this.WY, this.F); this.fp = new FloorPaper(gl, this.F, this.WY); this.tex = {};
    const F = this.F;
    { const [x0, x1, z0, z1] = this.ART, y = this.WY - 0.0115, q = quadVao(gl, [[[x0, y, z0], [0, 0]], [[x1, y, z0], [1, 0]], [[x1, y, z1], [1, 1]], [[x0, y, z1], [0, 1]]], [0, -1, 0]);
      this.art = [[0, [0.60, 0.55, 0.47], 0.6], [4, [0.52, 0.50, 0.47], 0.35], [1, [0.14, 0.13, 0.125], 0.9], [2, [0.44, 0.38, 0.35], 0.85], [3, [0.50, 0.35, 0.10], 0.88]].map(([l, col, a]) => [canvasTex(gl, 512, 640, art(l), false), q, col, a]); }   /* 형 12/16 벽 추상화 인쇄 */
    { const { SX, SY0, SY1, B0, D, TT, NZ } = this.SBG, TP = this.TP, r = 0.022, U = (v) => (v + 0.6) / 1.2, yF = SY0 - 0.0003, zT = TP + 0.0003,
        fq = (x0, x1, z0, z1) => quadVao(gl, [[[x0, yF, z0], [U(x0), z0 / 0.3]], [[x1, yF, z0], [U(x1), z0 / 0.3]], [[x1, yF, z1], [U(x1), z1 / 0.3]], [[x0, yF, z1], [U(x0), z1 / 0.3]]], [0, -1, 0]),
        qs = [fq(-SX + r, -D - 0.001, B0 + 0.002, TP - 0.003), fq(D + 0.001, SX - r, B0 + 0.002, TP - 0.003), fq(-D + 0.001, D - 0.001, B0 + 0.002, NZ - 0.002), fq(-D - 0.001, D + 0.001, TP - TT + 0.001, TP - 0.003),
          quadVao(gl, [[[-SX + r, SY0 + 0.005, zT], [U(-SX + r), (SY0 + 0.005) / 0.3]], [[SX - r, SY0 + 0.005, zT], [U(SX - r), (SY0 + 0.005) / 0.3]], [[SX - r, SY1 - 0.005, zT], [U(SX - r), (SY1 - 0.005) / 0.3]], [[-SX + r, SY1 - 0.005, zT], [U(-SX + r), (SY1 - 0.005) / 0.3]]], [0, 0, 1])];
      this.fj = [['dk', [0.16, 0.08, 0.035], 1], ['lt', [0.42, 0.26, 0.13], 0.85], ['jt', [0.14, 0.08, 0.035], 0.4]].flatMap(([k, col, a]) => { const t = canvasTex(gl, 2048, 512, finger(k), true); return qs.map((q) => [t, q, col, a]); }); }   /* 형 12/16 집성목 인쇄 (앞면·윗면) */
    { const D = this.DVD, y = D.fy - 0.0018, q = quadVao(gl, [[[-0.140, y, D.Z0], [0, 0]], [[0.140, y, D.Z0], [1, 0]], [[0.140, y, D.Z1], [1, 1]], [[-0.140, y, D.Z1], [0, 1]]], [0, -1, 0]);
      this.dvdP = [[0, [0.80, 0.80, 0.80], 0.75], [1, [0.30, 0.75, 0.80], 0.95]].map(([l, col, a]) => [canvasTex(gl, 1400, 220, dvdPrint(l), false), q, col, a]); }   /* 형 12/16 DVD 글자 */
    { const WY = this.WY, F = this.F, gr = (top) => (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); for (let i = 0; i <= 10; i++) { const t = i / 10, a = Math.pow(1 - t, 2.2); g.addColorStop(top ? t : 1 - t, 'rgba(255,255,255,' + a.toFixed(3) + ')'); } x.fillStyle = g; x.fillRect(0, 0, w, h); };
      const qf = quadVao(gl, [[[-4, WY - 0.42, F + 0.0009], [0, 0]], [[4, WY - 0.42, F + 0.0009], [1, 0]], [[4, WY - 0.0007, F + 0.0009], [1, 1]], [[-4, WY - 0.0007, F + 0.0009], [0, 1]]], [0, 0, 1]),
        qw = quadVao(gl, [[[-4, WY - 0.0010, F], [0, 0]], [[4, WY - 0.0010, F], [1, 0]], [[4, WY - 0.0010, F + 0.50], [1, 1]], [[-4, WY - 0.0010, F + 0.50], [0, 1]]], [0, -1, 0]);
      this.ao = [[canvasTex(gl, 4, 256, gr(true), false), qf, [0, 0, 0], 0.62], [canvasTex(gl, 4, 256, gr(false), false), qw, [0, 0, 0], 0.55]]; }   /* 형 12/16 '벽과 바닥 경계 깊이감 있게 눌러줘': 모서리로 갈수록 진해지는 그늘 (바닥 42cm · 벽 50cm) */
    const rx0 = -0.85, rx1 = 0.85, ry0 = -1.30, ry1 = -0.30, z = F + 0.0006; this.rq = quadVao(gl, [[[rx0, ry0, z], [0, 0]], [[rx1, ry0, z], [1, 0]], [[rx1, ry1, z], [1, 1]], [[rx0, ry1, z], [0, 1]]], [0, 0, 1]); }
  /* 방: 벽·바닥·수납장 + 벽돌·러그 인쇄 (std 프로그램) */
  draw(base, u, off) { if (!this.on) return; const gl = this.gl, I = G.ident(), m = this.m; if (!this.tex) this._tex();
    if (u.uCtA) { const has = !!(this.props && this.props.g), D = Math.PI / 180;   /* 닿는 그늘: TV · 화병 · 스탠드 받침 · 책 (라디오 방과 같은 장치) */
      gl.uniform4fv(u.uCtA, [...(this.o.ct || [-0.0125, -0.01, 0.215, 0.13]), ...(has ? [0.40 + this.DR, 0.21, 0.062, 0.062, this.CL.x, this.CL.y, 0.065 * this.CL.s, 0.065 * this.CL.s, 0, 0, 0, 0] /* 책 뺌 (12/16) */ : new Array(12).fill(0)), ...(has ? [0.40 + this.DR, -0.08, 0.031, 0.031] : [0, 0, 0, 0])]); if (u.uCtB) gl.uniform3fv(u.uCtB, [...(this.o.ctB || [0, 0.02, 0.6]), 0, 0.062, 1.0, 0, 0.065 * this.CL.s, 1.0, 0, 0.003, 1.0, /* 형 12/15 '모던 방도 그림자 진하게' (전 0.35·0.8) */ 0, 0.031, 1.0]); if (u.uCtZ) gl.uniform1f(u.uCtZ, this.TP); }
    base.roomTex(u, { amp: 1 }); gl.uniformMatrix4fv(u.uM, false, I); gl.uniform3fv(u.uEmis, off); gl.uniform1f(u.uMetal, 0); gl.uniform1f(u.uCoat, 0); gl.uniform1f(u.uAmb, 0);
    for (const [mesh, col, ro, mode] of [[m.wall, WALLS[this.wi].base, WALLS[this.wi].ro, 0], [m.floor, FLOORS[this.fi].col, FLOORS[this.fi].ro, FLOORS[this.fi].mode]]) { gl.uniform3fv(u.uCol, col); gl.uniform1f(u.uRough, ro); gl.uniform1i(u.uMode, mode); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count); }
    this._sideboard(gl, u);
    if (u.uJk) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -2); gl.depthFunc(gl.LEQUAL); gl.uniform1i(u.uMode, 31); gl.uniform1f(u.uAmb, 0.5); gl.uniform1f(u.uRough, 0.95); gl.activeTexture(gl.TEXTURE12); gl.uniform1i(u.uJk, 12);
      for (const [tex, vao, col, a] of [...this.wp.layers(this.wi), ...this.fp.floor(this.fi), ...this.fp.rug(this.ri, this.rq), ...this.ao, ...((WALLS[this.wi] || {}).id === 'hound' ? [] : (WALLS[this.wi] || {}).id === 'conc' ? (this.artG || (this.artG = this.art.map(([t, q, c, al]) => { const g = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; return [t, q, [g, g, g], al]; }))) : this.art) /* 콘크리트 방: 그림도 무채색 · 빈티지 방은 액자 */, ...(/^(green|conc|hound)$/.test((WALLS[this.wi] || {}).id) ? [] : this.fj) /* 그린 방: 집성 나무결 덧판 뺌 */, ...(/^(green|conc|hound)$/.test((WALLS[this.wi] || {}).id) ? [] : this.dvdP)]) {
        gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniformMatrix4fv(u.uM, false, I); gl.uniform3fv(u.uCol, col); gl.uniform1f(u.uCoat, a); gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLES, 0, 6); }
      if ((WALLS[this.wi] || {}).id === 'hound') { if (!this.galT) this.galT = this.GAL.map(([x0, x1, z0, z1, art, ya]) => { const cw = 384, ch = Math.round(cw * (z1 - z0) / (x1 - x0)); const AGED = (x, w, h) => { ARTS[art](x, w, h); const d = x.getImageData(0, 0, w, h), q = d.data; for (let i = 0; i < q.length; i += 4) { const r = q[i], g = q[i + 1], b = q[i + 2], L = r * 0.3 + g * 0.59 + b * 0.11, px = (i / 4) % w / w - 0.5, py = Math.floor(i / 4 / w) / h - 0.5, v = 1 - (px * px + py * py) * 0.55;   /* 형 12/16 '액자 그림도 빨간 벽지에 어울리게 빈티지': 바랜 세피아 + 가장자리 살짝 어둡게 */
          q[i] = Math.min(255, (L * 1.02 + 34) * 0.78 + r * 0.22) * v; q[i + 1] = Math.min(255, (L * 0.86 + 20) * 0.78 + g * 0.22) * v; q[i + 2] = Math.min(255, (L * 0.64 + 6) * 0.78 + b * 0.22) * v; } x.putImageData(d, 0, 0); };
        return [canvasTex(gl, cw, ch, AGED, false), quadVao(gl, [[[x0, ya, z0], [0, 0]], [[x1, ya, z0], [1, 0]], [[x1, ya, z1], [1, 1]], [[x0, ya, z1], [0, 1]]], [0, -1, 0])]; }); gl.uniform3fv(u.uCol, [1, 1, 1]); gl.uniform1f(u.uCoat, 2); for (const [tex, vao] of this.galT) { gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniformMatrix4fv(u.uM, false, I); gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLES, 0, 6); } }   /* 액자 속 그림 (원래 색) */
      gl.polygonOffset(0, 0); gl.depthFunc(gl.LESS); gl.disable(gl.POLYGON_OFFSET_FILL); gl.disable(gl.BLEND); gl.uniform1i(u.uJk, 7); gl.uniform1i(u.uMode, 0); gl.uniform1f(u.uCoat, 0); gl.uniform1f(u.uAmb, 0); }
    gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); }
  end(progs) { if (this.k > 0) for (const q of progs) { this.gl.useProgram(q.p); if (q.u.uDay) this.gl.uniform4f(q.u.uDay, 0, 0, 0, 0); if (q.u.uFoc) this.gl.uniform4f(q.u.uFoc, 0, 0, 0, 0); if (q.u.uFlA) this.gl.uniform4f(q.u.uFlA, 0, 0, 0, 0); if (q.u.uLampL) this.gl.uniform4f(q.u.uLampL, 0, 0, 0, 0); } }
}
