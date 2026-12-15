/* 레트로 방 (형 12/14 '모던·레트로 둘 다'): 티크 수납장 · 주름 갓 스탠드 · 액자 · 꽃무늬 러그 — 벽지는 walls.js 에서 고름
   형 12/14 TV 무드 = 빈티지 거실 (형이 올린 사진 두 장: 잔꽃무늬 벽지 · 주름 갓 스탠드 · 액자 · 꽃무늬 러그, 다리 달린 TV가 바닥에 섬)
   빛은 햇살 거실과 같은 낮빛 장치(uDay)를 씀 — 오른쪽 앞 위에서 부드럽게, 창 무늬 그림자 없음.
   o = { floor: 바닥 높이, wallY: 벽 앞면 y } */
import * as G from '../vinyl/gl-util.js';
import { canvasTex, quadVao, WALLS, wallIx, WallPaper } from './walls.js?v=14';
import { FLOORS, RUGS, pick, FloorPaper } from './floors.js?v=15';


/* 형 12/14 '액자 테두리와 내용도 이것 참고' — 액자 자리(블렌더 tools/tv-props-retro-blender.py GALLERY 와 같게) + 속 그림 (사진 느낌, 코드로 그림) */
export const GALLERY = [[-0.78, 0.57, 0.10, 0.10, 'feather'], [-0.64, 0.59, 0.14, 0.11, 'script'], [-0.47, 0.61, 0.13, 0.18, 'field'], [-0.33, 0.61, 0.10, 0.12, 'stay'],
  [-0.80, 0.37, 0.14, 0.15, 'forest'], [-0.62, 0.32, 0.16, 0.26, 'meadow'], [-0.47, 0.38, 0.08, 0.10, 'slice'], [-0.35, 0.42, 0.11, 0.12, 'boat'],
  [-0.80, 0.19, 0.11, 0.10, 'logs'], [-0.47, 0.21, 0.11, 0.11, 'peaks'], [-0.33, 0.21, 0.09, 0.20, 'palm']];
const gR = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const vgrad = (x, w, h, stops) => { const g = x.createLinearGradient(0, 0, 0, h); stops.forEach(([o, c]) => g.addColorStop(o, c)); x.fillStyle = g; x.fillRect(0, 0, w, h); };
export const ARTS = {
  feather: (x, w, h) => { x.fillStyle = '#f2f0ea'; x.fillRect(0, 0, w, h); x.save(); x.translate(w * 0.5, h * 0.5); x.rotate(-0.7); x.strokeStyle = '#2a2a2a'; x.lineWidth = w * 0.012; x.beginPath(); x.moveTo(-w * 0.30, 0); x.lineTo(w * 0.30, 0); x.stroke();
    x.lineWidth = w * 0.006; for (let i = 0; i < 40; i++) { const t = -0.26 + i * 0.013, L = 0.16 * Math.sin((i / 40) * Math.PI) + 0.02; for (const sd of [-1, 1]) { x.globalAlpha = 0.75; x.beginPath(); x.moveTo(w * t, 0); x.lineTo(w * (t + 0.05), sd * w * L); x.stroke(); } } x.restore(); x.globalAlpha = 1; },
  script: (x, w, h) => { x.fillStyle = '#f4f3ef'; x.fillRect(0, 0, w, h); x.fillStyle = '#1e1e1e'; x.textAlign = 'center'; x.font = `italic ${Math.round(h * 0.26)}px Georgia, serif`; x.fillText('Together', w * 0.5, h * 0.50); x.font = `${Math.round(h * 0.09)}px Helvetica, Arial, sans-serif`; x.fillText('MADE  AT  HOME', w * 0.5, h * 0.70); },
  field: (x, w, h) => { vgrad(x, w, h, [[0, '#dfe2d8'], [0.45, '#cfd5c4'], [0.55, '#8b9a5c'], [1, '#5e6b33']]); const R = gR(9); x.strokeStyle = '#4a5528'; for (let i = 0; i < 220; i++) { x.globalAlpha = 0.25 + R() * 0.4; x.lineWidth = 1 + R(); const gx = R() * w, gy = h * (0.55 + R() * 0.45); x.beginPath(); x.moveTo(gx, gy); x.lineTo(gx + (R() - 0.5) * 6, gy - 8 - R() * 14); x.stroke(); }
    x.globalAlpha = 1; x.fillStyle = '#6b4a2e'; x.beginPath(); x.ellipse(w * 0.52, h * 0.56, w * 0.16, h * 0.05, -0.15, 0, 6.29); x.fill(); x.fillRect(w * 0.40, h * 0.57, w * 0.02, h * 0.12); x.fillRect(w * 0.60, h * 0.57, w * 0.02, h * 0.12); x.beginPath(); x.ellipse(w * 0.34, h * 0.62, w * 0.05, h * 0.03, 0.9, 0, 6.29); x.fill();
    x.strokeStyle = '#5a3f27'; x.lineWidth = w * 0.012; x.beginPath(); x.moveTo(w * 0.33, h * 0.58); x.lineTo(w * 0.28, h * 0.44); x.moveTo(w * 0.29, h * 0.47); x.lineTo(w * 0.22, h * 0.44); x.moveTo(w * 0.33, h * 0.58); x.lineTo(w * 0.38, h * 0.43); x.moveTo(w * 0.37, h * 0.46); x.lineTo(w * 0.43, h * 0.42); x.stroke(); },
  stay: (x, w, h) => { x.fillStyle = '#f6f5f1'; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.fillStyle = '#222'; x.font = `bold ${Math.round(h * 0.13)}px Georgia, serif`; x.fillText('PRAY', w * 0.5, h * 0.32); x.fillStyle = '#b8902f'; x.font = `italic bold ${Math.round(h * 0.34)}px Georgia, serif`; x.fillText('Stay', w * 0.5, h * 0.70); },
  forest: (x, w, h) => { vgrad(x, w, h, [[0, '#c9d3b0'], [0.6, '#7d8a55'], [1, '#3e4a26']]); const R = gR(3); for (let i = 0; i < 9; i++) { const tx = R() * w, tw = w * (0.03 + R() * 0.07); x.fillStyle = `rgba(${40 + R() * 30},${36 + R() * 20},${28},${0.55 + R() * 0.4})`; x.fillRect(tx, 0, tw, h); }
    x.fillStyle = 'rgba(160,190,90,0.55)'; for (let i = 0; i < 30; i++) { x.beginPath(); x.ellipse(w * (0.55 + R() * 0.4), h * (0.45 + R() * 0.3), w * 0.03, h * 0.015, R() * 3, 0, 6.29); x.fill(); } x.fillStyle = '#f4f2ec'; x.fillRect(0, h * 0.86, w, h * 0.14); },
  meadow: (x, w, h) => { vgrad(x, w, h, [[0, '#f1ede2'], [0.40, '#e9e4d6'], [0.40, '#2f4a22'], [0.62, '#41602c'], [0.64, '#c9b06a'], [1, '#a88b44']]); const R = gR(17); x.fillStyle = '#2b431f'; for (let i = 0; i < 26; i++) { x.beginPath(); x.arc(R() * w, h * (0.40 + R() * 0.08), w * (0.05 + R() * 0.07), 0, 6.29); x.fill(); }
    x.strokeStyle = 'rgba(120,96,40,0.5)'; for (let i = 0; i < 260; i++) { x.lineWidth = 1; const gx = R() * w, gy = h * (0.64 + R() * 0.36); x.beginPath(); x.moveTo(gx, gy); x.lineTo(gx + (R() - 0.5) * 5, gy - 6 - R() * 10); x.stroke(); }
    x.fillStyle = '#6a4528'; x.beginPath(); x.ellipse(w * 0.46, h * 0.68, w * 0.07, h * 0.022, 0, 0, 6.29); x.fill(); x.fillRect(w * 0.41, h * 0.68, w * 0.012, h * 0.06); x.fillRect(w * 0.50, h * 0.68, w * 0.012, h * 0.06); x.fillRect(w * 0.515, h * 0.62, w * 0.018, h * 0.06); x.beginPath(); x.ellipse(w * 0.53, h * 0.615, w * 0.022, h * 0.012, 0.3, 0, 6.29); x.fill();
    x.fillStyle = '#b8963e'; x.textAlign = 'center'; x.font = `${Math.round(h * 0.045)}px Georgia, serif`; ['GREAT', 'MINDS', 'THINK', 'ALIKE'].forEach((t, i) => x.fillText(t, w * 0.5, h * (0.09 + i * 0.055))); },
  slice: (x, w, h) => { x.fillStyle = '#f3f1ec'; x.fillRect(0, 0, w, h); const cx = w * 0.5, cy = h * 0.5, r = w * 0.32; x.fillStyle = '#c8b08a'; x.beginPath(); x.arc(cx, cy, r, 0, 6.29); x.fill(); x.strokeStyle = 'rgba(110,80,45,0.55)'; for (let i = 1; i < 12; i++) { x.lineWidth = 1 + (i % 3 === 0); x.beginPath(); x.arc(cx, cy, r * i / 12, 0, 6.29); x.stroke(); } x.lineWidth = w * 0.03; x.strokeStyle = '#7a5530'; x.beginPath(); x.arc(cx, cy, r, 0, 6.29); x.stroke(); },
  boat: (x, w, h) => { vgrad(x, w, h, [[0, '#d9dcdc'], [0.55, '#c3c8c9'], [0.55, '#9aa3a6'], [1, '#c0c6c8']]); x.fillStyle = '#5a1c18'; x.fillRect(w * 0.22, h * 0.50, w * 0.56, h * 0.05); x.fillStyle = '#2b2b2b'; x.fillRect(w * 0.30, h * 0.36, w * 0.025, h * 0.14); x.fillRect(w * 0.55, h * 0.30, w * 0.025, h * 0.20); x.fillStyle = 'rgba(90,28,24,0.45)'; x.fillRect(w * 0.22, h * 0.56, w * 0.56, h * 0.04); x.fillStyle = 'rgba(40,40,40,0.25)'; x.fillRect(w * 0.55, h * 0.60, w * 0.025, h * 0.14); },
  logs: (x, w, h) => { x.fillStyle = '#efe9de'; x.fillRect(0, 0, w, h); const R = gR(5); for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const cx = w * (0.16 + c * 0.23 + (r % 2) * 0.1), cy = h * (0.22 + r * 0.24), rad = w * (0.10 + R() * 0.02); x.fillStyle = '#6b4a2c'; x.beginPath(); x.arc(cx, cy, rad, 0, 6.29); x.fill(); x.fillStyle = '#d7b98a'; x.beginPath(); x.arc(cx, cy, rad * 0.82, 0, 6.29); x.fill(); x.strokeStyle = 'rgba(140,100,60,0.5)'; x.lineWidth = 1; for (let k = 1; k < 5; k++) { x.beginPath(); x.arc(cx, cy, rad * 0.82 * k / 5, 0, 6.29); x.stroke(); } } x.fillStyle = '#f4f2ec'; x.fillRect(0, h * 0.80, w, h * 0.2); x.fillStyle = '#333'; x.fillRect(w * 0.38, h * 0.88, w * 0.24, h * 0.02); },
  peaks: (x, w, h) => { vgrad(x, w, h, [[0, '#f2f2f0'], [1, '#e2e3e1']]); const R = gR(41); for (const [base, col, amp] of [[0.62, '#9a9c9e', 0.22], [0.78, '#3a3b3d', 0.30]]) { x.fillStyle = col; x.beginPath(); x.moveTo(0, h); let y = h * base; x.lineTo(0, y); for (let i = 1; i <= 12; i++) { y = h * (base - amp * (0.3 + R() * 0.7) * (i % 2)); x.lineTo(w * i / 12, y); } x.lineTo(w, h); x.fill(); }
    x.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 18; i++) { x.beginPath(); x.moveTo(w * R(), h * (0.50 + R() * 0.2)); x.lineTo(w * R(), h * (0.55 + R() * 0.2)); x.lineTo(w * R(), h * (0.60 + R() * 0.2)); x.fill(); } },
  palm: (x, w, h) => { x.fillStyle = '#2c3a2c'; x.fillRect(0, 0, w, h); x.strokeStyle = '#d9dfcf'; x.lineWidth = w * 0.02; x.beginPath(); x.moveTo(w * 0.5, 0); x.lineTo(w * 0.5, h); x.stroke(); for (let i = 0; i < 26; i++) { const y = h * (i / 26); for (const sd of [-1, 1]) { const g = x.createLinearGradient(w * 0.5, y, w * (0.5 + sd * 0.55), y + h * 0.10); g.addColorStop(0, '#5f7a52'); g.addColorStop(1, '#1d2a1d'); x.fillStyle = g; x.beginPath(); x.moveTo(w * 0.5, y); x.lineTo(w * (0.5 + sd * 0.6), y + h * 0.10); x.lineTo(w * (0.5 + sd * 0.6), y + h * 0.125); x.lineTo(w * 0.5, y + h * 0.028); x.fill(); } } },
};

/* 둥근 초록 털 러그 (형 12/14 사진): 0 밝은 털끝, 1 어두운 털 사이 — 둘레는 털이 삐져나와 보송하게 */
function shag(layer) { return (x, w, h) => { let sd = layer ? 91 : 37; const R = () => ((sd = (sd * 16807) % 2147483647) / 2147483647), cx = w / 2, cy = h / 2, rad = w * 0.47; x.strokeStyle = '#fff'; x.lineCap = 'round';
  for (let k = 0; k < 26000; k++) { const a = R() * 6.2832, rr = Math.sqrt(R()) * rad * 1.02, px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr, an = R() * 6.2832, L = w * (0.006 + R() * 0.012); if (rr > rad * 0.985 && R() < 0.5) continue;
    x.globalAlpha = layer ? 0.10 + R() * 0.25 : 0.12 + R() * 0.35; x.lineWidth = w * (layer ? 0.0028 : 0.0018); x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(an) * L, py + Math.sin(an) * L); x.stroke(); } x.globalAlpha = 1; }; }
const NOFLOWER = true;   /* 형 12/14 '튤립 빼자': 유리병·튤립 숨김 (모델은 glb에 남김, false면 다시 보임) */
const SUN = { d: [-0.50, -0.72, 0.48], c: [2.3, 2.12, 1.80] };   /* 형 12/14 '액자 그림자가 30cm': 해가 벽을 거의 스치듯 와서 그늘이 길게 늘어짐 → 앞쪽에서 오게 (전 d [-0.74, -0.34, 0.58]) */   /* 형 12/14 '레트로도 같게': 라디오 햇살 거실 한낮 해 + 나뭇잎 그림자 (전: 오른쪽 앞, 창 무늬 없음) */

/* 꽃무늬 러그 (한 장): 0 바탕, 1 장미, 2 잎, 3 테두리 */
function rug(layer) { return (x, w, h) => { x.fillStyle = x.strokeStyle = '#fff'; let s = 11; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647); const b = w * 0.05;
  if (layer === 0) { x.fillRect(0, 0, w, h); return; }
  if (layer === 3) { x.lineWidth = w * 0.018; x.strokeRect(b, b, w - 2 * b, h - 2 * b); x.lineWidth = w * 0.006; x.strokeRect(b * 1.8, b * 1.8, w - 3.6 * b, h - 3.6 * b); for (let i = 0; i < 40; i++) { x.fillRect(i / 40 * w, 0, w * 0.006, b * 0.45); x.fillRect(i / 40 * w, h - b * 0.45, w * 0.006, b * 0.45); } return; }
  const pts = []; for (let j = 0; j < 5; j++) for (let i = 0; i < 7; i++) pts.push([b * 2.4 + (i + 0.5) / 7 * (w - b * 4.8) + (R() - 0.5) * w * 0.04, b * 2.4 + (j + 0.5) / 5 * (h - b * 4.8) + (R() - 0.5) * h * 0.05, R() * 6.28, 0.7 + R() * 0.5]);
  for (const [cx, cy, a, k] of pts) { x.save(); x.translate(cx, cy); x.rotate(a); const r = w * 0.028 * k;
    if (layer === 1) { for (let q = 0; q < 3; q++) { x.beginPath(); x.arc(0, 0, r * (1 - q * 0.3), 0.3 + q, 0.3 + q + 4.9); x.lineWidth = r * 0.28; x.stroke(); } x.beginPath(); x.arc(0, 0, r * 0.18, 0, 6.29); x.fill(); }
    else { for (const la of [0.6, 2.4, 4.1]) { x.save(); x.rotate(la); x.beginPath(); x.ellipse(r * 1.55, 0, r * 0.75, r * 0.3, 0, 0, 6.29); x.fill(); x.restore(); } }
    x.restore(); } }; }
/* 주름 갓: 위 좁고 아래 넓은 원뿔, 둘레에 촘촘한 주름 */
function pleatShade(r0, r1, z0, z1, n = 96, pl = 30) { const v = [], P = (i, z, r) => { const a = i / n * Math.PI * 2, k = 1 + 0.035 * Math.abs(Math.cos(a * pl / 2)); return [Math.cos(a) * r * k, Math.sin(a) * r * k, z]; };
  for (let i = 0; i < n; i++) { const a = P(i, z0, r1), b = P(i + 1, z0, r1), c = P(i + 1, z1, r0), d = P(i, z1, r0), e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0]; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    for (const q of [a, b, c, a, c, d]) v.push(...q, nx, ny, nz); for (const q of [a, c, b, a, d, c]) v.push(...q, -nx, -ny, -nz); }   /* 안쪽 면도 (갓 속이 보임) */
  return new Float32Array(v); }

export class RetroRoom {
  constructor(gl, o) { this.gl = gl; this.o = o; const TP = o.top, F = TP - 0.46, WY = o.wallY, m = (d) => G.mesh(gl, d), L = G.lathe; this.F = F; this.WY = WY;
    const LX = 0.60, LY = WY - 0.17; this.LX = LX; this.LY = LY; this.TP = TP;   /* 스탠드 자리: 수납장 오른쪽 */
    /* 형 12/14 'TV 바닥에 놓고 누가 보니, 탁자 위에': 사진 1처럼 티크 수납장 — 윗판 · 몸통 · 왼쪽 문 둘 · 오른쪽 서랍 셋 · 가는 다리 넷 */
    /* 형 12/16 '장식장이 너무 거대함, TV는 작은데' + 서랍장 사진 둘: 폭 92 → 74cm, 3칸×3줄 서랍 · 둥근 손잡이 · 모서리 가는 다리 (전: backups/tv2ref-1216/retroroom.before-chest.js) */
    const SX = 0.37, SY0 = -0.16 /* 형 12/16 '앞뒤도 확 줄여, TV가 끝선 가깝게' (전 -0.24) */, SY1 = WY - 0.01, FZ = SY0 - 0.001, B0 = F + 0.15, T0 = TP - 0.022, E = 0.012, CW = (2 * SX - 2 * E) / 3, gap = (x0, z0, x1, z1) => G.box(x0, FZ + 0.0009, z0, x1, FZ + 0.0012, z1);
    const dz = (T0 - 0.012 - (B0 + 0.012)) / 3, dr = (k) => B0 + 0.012 + dz * k, cx = (j) => -SX + E + CW * j; this.SX = SX;
    const knob = (() => { const d = L([[0, 0], [0.0045, 0], [0.0045, 0.004], [0.003, 0.007], [0.0085, 0.011], [0.0095, 0.015], [0.008, 0.018], [0, 0.019]], 24); for (let i = 0; i < d.length; i += 6) { const y = d[i + 1], z = d[i + 2], ny = d[i + 4], nz = d[i + 5]; d[i + 1] = -z; d[i + 2] = y; d[i + 4] = -nz; d[i + 5] = ny; } return d; })();   /* 버섯 모양 손잡이, 앞(-y)으로 */
    this.sb = { top: m(G.rbox(-SX, SY0 - 0.008, SX, SY1, T0, TP, 0.006, 0.004)), body: m(G.box(-SX + 0.004, SY0, B0, SX - 0.004, SY1 - 0.01, T0)),
      seam: m(G.merge(gap(-SX + E, T0 - 0.013, SX - E, T0 - 0.010), gap(-SX + E, B0 + 0.010, SX - E, B0 + 0.013), gap(-SX + 0.010, B0 + 0.010, -SX + 0.013, T0 - 0.010), gap(SX - 0.013, B0 + 0.010, SX - 0.010, T0 - 0.010),
        ...[1, 2].map((j) => gap(cx(j) - 0.0018, B0 + 0.010, cx(j) + 0.0018, T0 - 0.010)), ...[1, 2].map((k) => gap(-SX + E, dr(k) - 0.0018, SX - E, dr(k) + 0.0018)))),
      pull: m(G.merge(...[0, 1, 2].flatMap((j) => [0, 1, 2].map((k) => [knob, [cx(j) + CW / 2, FZ + 0.001, dr(k) + dz / 2]])))),
      rail: m(G.box(-SX + 0.03, SY0 + 0.03, B0 - 0.028, SX - 0.03, SY1 - 0.05, B0 - 0.004)),
      leg: m(L([[0, 0], [0.008, 0], [0.012, 0.06], [0.015, B0 - 0.028 - F], [0, B0 - 0.028 - F]], 20)) };
    this.LEGS = [[-SX + 0.035, SY0 + 0.035], [SX - 0.035, SY0 + 0.035], [-SX + 0.035, SY1 - 0.045], [SX - 0.035, SY1 - 0.045]];
    this.m = { wall: m(G.box(-4, WY, F - 0.02, 4, WY + 0.03, F + 2.6)), floor: m(G.box(-6, -6, F - 0.02, 6, 6, F)), skirt: m(G.box(-4, WY - 0.012, F, 4, WY, F + 0.07)),
      lampBase: m(L([[0, 0], [0.085, 0], [0.085, 0.006], [0.070, 0.016], [0.020, 0.024], [0, 0.024]], 48)),
      lampPole: m(L((() => { const o = [[0, 0.02], [0.0075, 0.02]]; for (const [z, r] of [[0.40, 0.0075], [0.41, 0.016], [0.435, 0.016], [0.445, 0.0075], [0.56, 0.0075], [0.57, 0.013], [0.59, 0.013], [0.60, 0.0075], [0.80, 0.0060], [0.815, 0.010], [0.825, 0]]) o.push([r, z]); return o; })(), 24)),
      shade: m(pleatShade(0.085, 0.150, 0.66, 0.88)),
      bulb: m(L([[0, 0.70], [0.018, 0.715], [0.022, 0.745], [0.012, 0.775], [0.006, 0.79], [0, 0.79]], 20)),
      frames: [], };
    /* 액자 넷 (TV 왼쪽 위): 테 · 흰 매트 · 그림 */
    this.FR = [[-0.62, 0.62, 0.20, 0.25], [-0.36, 0.66, 0.18, 0.21], [-0.64, 0.34, 0.22, 0.20], [-0.37, 0.40, 0.14, 0.15]].map(([x, z, w, h]) => ({ x, z: TP + z - 0.10, w, h }));
    const fr = [], mat = [], pic = []; for (const f of this.FR) { const x0 = f.x - f.w / 2, x1 = f.x + f.w / 2, z0 = f.z - f.h / 2, z1 = f.z + f.h / 2, t = 0.014, y0 = WY - 0.022;
      fr.push(G.box(x0, y0, z0, x1, WY, z0 + t), G.box(x0, y0, z1 - t, x1, WY, z1), G.box(x0, y0, z0, x0 + t, WY, z1), G.box(x1 - t, y0, z0, x1, WY, z1));
      mat.push(G.box(x0 + t, y0 + 0.008, z0 + t, x1 - t, WY, z1 - t)); const p = Math.min(f.w, f.h) * 0.22; pic.push(G.box(x0 + t + p * 0.8, y0 + 0.0075, z0 + t + p, x1 - t - p * 0.8, y0 + 0.0082, z1 - t - p)); }
    this.m.frame = m(G.merge(...fr)); this.m.mat = m(G.merge(...mat)); this.m.pic = m(G.merge(...pic));
    this.tex = null; this.lvp = null; }
  begin(st, baseLvp) { const k = Math.max(0, Math.min(1, st.vint || 0)), l = Math.hypot(...SUN.d), SD = SUN.d.map((x) => x / l);
    if (!this.lvp) { const c0 = [0, 0.0, this.TP + 0.05], eye = c0.map((v, i) => v + SD[i] * 1.6); this.lvp = G.mul(G.ortho(-1.0, 1.0, -1.0, 1.0, 0.2, 3.2), G.lookAt(eye, c0).m); }
    this.wi = wallIx(st.vwall, 'sage'); this.fi = pick(FLOORS, st.vfloor, 'walnut'); this.ri = pick(RUGS, st.vrug, 'gcheck') /* 형 12/14 '카페트 색상도 통일': 초록 벽 + 크림·검정 (참고 사진 쿠션) */; this.k = k; this.SD = SD; this.on = k > 0 && !window.__shotBare; return k > 0 ? this.lvp : baseLvp; }
  /* 그림자를 드리우는 것들 (스탠드·액자) — TV 그림 목록에 같이 넣음 */
  /* 소품 (블렌더 tv/props-retro.glb — tools/tv-props-retro-blender.py): 놋쇠 스탠드·주름 갓 · 액자 넷 · 화병과 꽃 · 책. 갓·전구 불빛만 코드로 */
  items(items, off) { if (!this.on) return; const gl = this.gl, k = this.k;
    if (!this.props) { this.props = { g: null }; import('../vinyl/glb.js?v=1').then(({ loadGLB }) => loadGLB(new URL('../tv/props-retro.glb?v=15', import.meta.url).href)).then((parts) => { this.props.g = parts.map((p) => [p.mat, G.mesh(gl, p.data)]); }).catch((e) => console.warn('tv props', e)); }
    const PM = G.T(0, 0, this.TP);
    this.vase = []; if (this.props.g) for (const [mt, me] of this.props.g) { const nm = mt.name || ''; if (NOFLOWER && /^(VaseGlass|Water|FlowerStem|Leaf)$|^Bloom/.test(nm)) continue; if (/^(VaseGlass|Water)$/.test(nm)) { this.vase.push([me, PM, nm === 'Water']); continue; }   /* 형 12/14 '화병 너무 튀어, 투명': 유리로 — end()에서 맨 나중에 겹쳐 그림 */ if (/Brass|Gold|Chrome/.test(nm)) mt.metal = 1;
      const em = /^Bulb$/.test(nm) ? [1.6 * k, 1.3 * k, 0.8 * k] : /Shade/.test(nm) ? [0.30 * k, 0.24 * k, 0.12 * k] : off;   /* 낮에도 갓 속 불빛이 은은히 */
      items.push([me, PM, mt.col.slice(0, 3), mt.rough, mt.metal, 0, em, mt.metal > 0.5 ? null : /^Ceramic$/.test(nm) ? [1.0, 0.08] : /FrameGlass/.test(nm) ? [1.0, 0.03] : /ClockCream/.test(nm) ? [0.8, 0.06]: /Bloom|Leaf|FlowerStem/.test(nm) ? [0, 0.9] : [0, 0.4]]); } }
  /* 수납장 (나무 결: 원목 모드) — 방과 같이 그림 */
  _sideboard(gl, u, off) { const s = this.sb, teak = [0.46, 0.20, 0.085], I = G.ident(); gl.uniform1f(u.uMetal, 0);
    for (const [mesh, M, col, ro, mode] of [[s.top, I, teak, 0.35, 40], [s.body, I, teak, 0.45, 40], [s.seam, I, [0.035, 0.02, 0.012], 0.95, 0], [s.pull, I, [0.55, 0.36, 0.20], 0.35, 0], [s.rail, I, teak, 0.45, 40], ...this.LEGS.map(([x, y]) => [s.leg, G.T(x, y, this.F), teak, 0.4, 40])]) {
      gl.uniformMatrix4fv(u.uM, false, M); gl.uniform1f(u.uMetal, mesh === s.pull ? 1 : 0) /* 손잡이 = 구리빛 금속 */; gl.uniform3fv(u.uCol, col); gl.uniform1f(u.uRough, ro); gl.uniform1i(u.uMode, mode); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count); } gl.uniformMatrix4fv(u.uM, false, I); gl.uniform1f(u.uMetal, 0); }
  clear() { const d = this.k; this.gl.clearColor(0.004 + 0.55 * d, 0.004 + 0.51 * d, 0.005 + 0.44 * d, 1); }
  uni(u) { const gl = this.gl; if (u.uFlA) gl.uniform4f(u.uFlA, -this.SX, -0.16, this.SX, this.WY - 0.01); if (u.uFlB) gl.uniform4f(u.uFlB, 0.60, this.WY - 0.17, 0.106, this.F); if (u.uFoc) gl.uniform4f(u.uFoc, -0.0125, -0.01, this.TP + 0.15, this.k); /* 형 12/14 '사방을 눌러 TV에 집중' */ if (u.uDay) gl.uniform4f(u.uDay, this.SD[0], this.SD[1], this.SD[2], this.k); if (u.uSunC) gl.uniform3fv(u.uSunC, SUN.c); if (u.uGobo) { const g = window.__rGobo || [8, 0.4, 0.6]; gl.uniform4f(u.uGobo, g[0], g[1], g[2], performance.now() / 1000); } }   /* 형 12/15 나뭇잎 (8) · 블라인드 6·7 · 넓은 빛 5 */   /* 5 = 넓게 번지는 빛 한 줄기 (형 12/14, 전: 3 나뭇잎) */
  _tex() { const gl = this.gl; this.wp = new WallPaper(gl, this.WY, this.F); this.fp = new FloorPaper(gl, this.F, this.WY); this.tex = {};
    const F = this.F;
    const rx0 = -0.62, rx1 = 0.62, ry0 = -1.10, ry1 = -0.36, z = F + 0.0006; this.rq = quadVao(gl, [[[rx0, ry0, z], [0, 0]], [[rx1, ry0, z], [1, 0]], [[rx1, ry1, z], [1, 1]], [[rx0, ry1, z], [0, 1]]], [0, 0, 1]);   const TP = this.TP, ya = 0.34 - 0.016 + 0.006 - 0.0005;
    { const R0 = 0.42, F = this.F, cx = 0, cy = -0.58, P = [[0, 0.013], [R0 - 0.016, 0.013], [R0 - 0.008, 0.0122], [R0 - 0.003, 0.0098], [R0, 0.0065], [R0 - 0.001, 0.003], [R0 - 0.004, 0.0004], [R0 - 0.010, 0], [0, 0]];
      this.shagM = G.mesh(gl, G.lathe(P, 160)); this.shagAt = G.T(cx, cy, F); const e = R0 * 1.06, z = F + 0.0134;
      this.shagQ = quadVao(gl, [[[cx - e, cy - e, z], [0, 0]], [[cx + e, cy - e, z], [1, 0]], [[cx + e, cy + e, z], [1, 1]], [[cx - e, cy + e, z], [0, 1]]], [0, 0, 1]);
      this.shagT = [[canvasTex(gl, 1024, 1024, shag(1), false), [0.10, 0.17, 0.03], 0.75], [canvasTex(gl, 1024, 1024, shag(0), false), [0.55, 0.68, 0.30], 0.7]]; }
    this.gal = GALLERY.map(([gx, gz, w, h, art]) => { const t = 0.011, p = Math.min(w, h) * 0.13, x0 = gx - w / 2 + t + p, x1 = gx + w / 2 - t - p, z0 = TP + gz - h / 2 + t + p, z1 = TP + gz + h / 2 - t - p, cw = 384, ch = Math.round(cw * (z1 - z0) / (x1 - x0));
      return [canvasTex(gl, cw, ch, ARTS[art], false), quadVao(gl, [[[x0, ya, z0], [0, 0]], [[x1, ya, z0], [1, 0]], [[x1, ya, z1], [1, 1]], [[x0, ya, z1], [0, 1]]], [0, -1, 0])]; }); }
  /* 방: 벽·바닥 + 벽지·러그 인쇄 (std 프로그램) */
  draw(base, u, off) { if (!this.on) return; const gl = this.gl, I = G.ident(), m = this.m; if (!this.tex) this._tex();
    if (u.uCtA) { const has = !!(this.props && this.props.g), D = Math.PI / 180;   /* 닿는 그늘: TV · 화병 · 책 */
      gl.uniform4fv(u.uCtA, [-0.0125, -0.01, 0.215, 0.13, ...(has ? [-0.295, 0.10, 0.054, 0.054, 0.29, -0.035, 0.065, 0.075] : new Array(8).fill(0)), 0, 0, 0, 0, 0, 0, 0, 0]); if (u.uCtB) gl.uniform3fv(u.uCtB, [0, 0.02, 0.6, 0, 0.054, 1.0, -5 * D, 0.004, 1.0, /* 형 12/15 '물체 아래 그림자 좀 더' (전 0.35·0.8·0.8) */ 0, 0, 0, 0, 0, 0]); if (u.uCtZ) gl.uniform1f(u.uCtZ, this.TP); }
    base.roomTex(u, { amp: 1 }); gl.uniformMatrix4fv(u.uM, false, I); gl.uniform3fv(u.uEmis, off); gl.uniform1f(u.uMetal, 0); gl.uniform1f(u.uCoat, 0); gl.uniform1f(u.uAmb, 0);
    for (const [mesh, col, ro, mode] of [[m.wall, WALLS[this.wi].base, WALLS[this.wi].ro, 0], [m.skirt, [0.10, 0.10, 0.105], 0.55, 0] /* 형 12/16 '걸레받이 밝으니 바닥이 잘못 깔린 것 같음' → 진회색 */, [m.floor, FLOORS[this.fi].col, FLOORS[this.fi].ro, FLOORS[this.fi].mode]]) { gl.uniform3fv(u.uCol, col); gl.uniform1f(u.uRough, ro); gl.uniform1i(u.uMode, mode); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count); }
    this._sideboard(gl, u, off);
    if (RUGS[this.ri].round) { gl.uniformMatrix4fv(u.uM, false, this.shagAt); gl.uniform3fv(u.uCol, [0.25, 0.37, 0.07]); gl.uniform1f(u.uRough, 0.95); gl.uniform1f(u.uMetal, 0); gl.uniform1i(u.uMode, 0); gl.bindVertexArray(this.shagM.vao); gl.drawArrays(gl.TRIANGLES, 0, this.shagM.count); gl.uniformMatrix4fv(u.uM, false, I); }   /* 둥근 털 러그 판 */
    if (u.uJk) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -2); gl.depthFunc(gl.LEQUAL); gl.uniform1i(u.uMode, 31); gl.uniform1f(u.uAmb, 0.5); gl.uniform1f(u.uRough, 0.9); gl.activeTexture(gl.TEXTURE12); gl.uniform1i(u.uJk, 12);
      for (const [tex, vao, col, a] of [...this.wp.layers(this.wi), ...this.fp.floor(this.fi), ...(RUGS[this.ri].round ? this.shagT.map(([t, c, k]) => [t, this.shagQ, c, k]) : this.fp.rug(this.ri, this.rq))]) {
        gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniformMatrix4fv(u.uM, false, I); gl.uniform3fv(u.uCol, col); gl.uniform1f(u.uCoat, a); gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLES, 0, 6); }
      if (this.props && this.props.g) { gl.uniform3fv(u.uCol, [1, 1, 1]); gl.uniform1f(u.uCoat, 2); gl.uniform1f(u.uRough, 0.75); for (const [tex, vao] of this.gal) { gl.bindTexture(gl.TEXTURE_2D, tex); gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLES, 0, 6); } }   /* 액자 속 그림 */
      gl.polygonOffset(0, 0); gl.depthFunc(gl.LESS); gl.disable(gl.POLYGON_OFFSET_FILL); gl.disable(gl.BLEND); gl.uniform1i(u.uJk, 7); gl.uniform1i(u.uMode, 0); gl.uniform1f(u.uCoat, 0); gl.uniform1f(u.uAmb, 0); }
    gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); }
  end(progs) { const gl = this.gl; if (this.on && this.vase && this.vase.length && progs[0].u.uGlass) { const u = progs[0].u; gl.useProgram(progs[0].p); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.enable(gl.CULL_FACE);
      gl.uniform1i(u.uMode, 0); gl.uniform1f(u.uGlass, 1); for (const [me, M] of this.vase.slice().sort((p, q) => q[2] - p[2])) { gl.uniformMatrix4fv(u.uM, false, M); gl.bindVertexArray(me.vao); for (const f of [gl.FRONT, gl.BACK]) { gl.cullFace(f); gl.drawArrays(gl.TRIANGLES, 0, me.count); } }   /* 물 먼저, 병 나중 */
      gl.disable(gl.CULL_FACE); gl.uniform1f(u.uGlass, 0); gl.depthMask(true); gl.disable(gl.BLEND); }   /* 유리 화병: 뒷면 → 앞면 */
    if (this.k > 0) for (const q of progs) { this.gl.useProgram(q.p); if (q.u.uDay) this.gl.uniform4f(q.u.uDay, 0, 0, 0, 0); if (q.u.uFoc) this.gl.uniform4f(q.u.uFoc, 0, 0, 0, 0); if (q.u.uFlA) this.gl.uniform4f(q.u.uFlA, 0, 0, 0, 0); } }
}
