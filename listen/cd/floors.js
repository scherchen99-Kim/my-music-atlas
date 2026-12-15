/* 형 12/14 '바닥·카펫 고르기': TV 무드 방 바닥 다섯 · 카펫 다섯(없음 포함). 방(모던·레트로)이 같이 씀.
   바닥 = 바닥 상자(나무 결 모드 40 또는 단색) + 인쇄 층. 카펫 = 방마다 정한 자리(rq)에 인쇄 층. */
import { canvasTex, quadVao } from './walls.js?v=14';
const rnd = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

/* 쪽모이(바스켓): 네모 칸마다 널 넷, 칸마다 가로·세로 번갈아 — 'seam' 이음매, 'tint' 세로 칸만 살짝 진하게 */
function parquet(kind) { return (x, w, h) => { x.fillStyle = '#fff'; const n = 4, c = w / n, p = c / 4, t = Math.max(1.5, w * 0.003);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const X = i * c, Y = j * c, v = (i + j) % 2;
    if (kind === 'tint') { if (v) x.fillRect(X, Y, c, c); continue; }
    x.fillRect(X, Y, c, t); x.fillRect(X, Y, t, c); for (let k = 1; k < 4; k++) v ? x.fillRect(X + k * p, Y, t, c) : x.fillRect(X, Y + k * p, c, t); } }; }
/* 체크 타일: 'blk' 검은 칸, 'grout' 줄눈 */
function checker(kind) { return (x, w, h) => { x.fillStyle = '#fff'; const n = 2, c = w / n, t = w * 0.008;
  if (kind === 'blk') { for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if ((i + j) % 2) x.fillRect(i * c, j * c, c, c); return; }
  for (let k = 0; k <= n; k++) { x.fillRect(k * c - t / 2, 0, t, h); x.fillRect(0, k * c - t / 2, w, t); } }; }
/* 콘크리트 얼룩 */
function concrete(seed) { return (x, w, h) => { const R = rnd(seed); x.fillStyle = '#fff'; for (let k = 0; k < 260; k++) { x.globalAlpha = 0.03 + R() * 0.08; x.beginPath(); x.ellipse(R() * w, R() * h, w * (0.02 + R() * 0.12), h * (0.02 + R() * 0.08), R() * 3, 0, 6.29); x.fill(); } x.globalAlpha = 0.5; const t = w * 0.004; x.fillRect(0, 0, w, t); x.fillRect(0, 0, t, h); x.globalAlpha = 1; }; }

/* 형 12/16 사진: 쉐브론(V자) 바닥 — 세로 줄마다 45° 기울기를 번갈아, 널마다 색 조금씩·결·이음매. 한 장 = 줄 넷 × 널 열둘 */
function chevron(kind) { return (x, w, h) => { x.setTransform(0, 1, 1, 0, 0, 0); /* 형 12/16 사진: V자 줄이 좌우로 이어지게 (가로·세로 바꿈) */ const R = rnd(kind === 'grain' ? 53 : 19), nc = 4, cw = w / nc, np = 12, p = h / np; x.fillStyle = x.strokeStyle = '#fff';
  for (let c = 0; c < nc; c++) { const s = c % 2 ? -1 : 1, x0 = c * cw, x1 = x0 + cw;
    for (let j = -2; j < np + 2; j++) { const y0 = j * p, poly = () => { x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y0 + s * cw); x.lineTo(x1, y0 + s * cw + p); x.lineTo(x0, y0 + p); x.closePath(); }, jj = ((j % np) + np) % np;
      const t = ((c * 131 + jj * 71) % 97) / 97;   /* 널마다 고정된 색 (이어 붙여도 같게) */
      for (const dy of [-h, 0, h]) { x.save(); x.translate(0, dy);
        if (kind === 'tint' || kind === 'lt') { const al = kind === 'tint' ? (t < 0.5 ? (0.5 - t) * 1.7 : 0) : (t > 0.58 ? (t - 0.58) * 2.0 : 0); if (al > 0) { x.globalAlpha = al; poly(); x.fill(); } }   /* 널마다 진하고 옅은 회색 (사진) */
        else if (kind === 'grain') { const R = rnd(1000 + c * 97 + jj * 13); poly(); x.save(); x.clip(); for (let k = 0; k < 14; k++) { const o = (k + R()) / 14 * p; x.globalAlpha = 0.10 + R() * 0.35; x.lineWidth = 0.6 + R() * 1.6; x.beginPath(); x.moveTo(x0 - 4, y0 + o - s * 4); x.lineTo(x1 + 4, y0 + o + s * (cw + 4) + (R() - 0.5) * 3); x.stroke(); } x.restore(); }
        else { x.globalAlpha = 1; x.lineWidth = Math.max(1.5, w * 0.0022); poly(); x.stroke(); }
        x.restore(); } }
    if (kind === 'seam') { x.fillRect(x0 - w * 0.0011, 0, w * 0.0022, h); } }
  x.globalAlpha = 1; }; }

/* 바닥 목록: 바탕(색·거칠기·모드 40=나무 결) · 한 장 크기 m · 층 */
export const FLOORS = [
  { id: 'chevron', name: 'Chevron grey', sw: '#3d3e3c', col: [0.115, 0.118, 0.115], ro: 0.5, mode: 0, tile: 1.0, cw: 1024, L: [[chevron('tint'), [0.035, 0.037, 0.037], 0.8], [chevron('lt'), [0.26, 0.26, 0.25], 0.7], [chevron('grain'), [0.06, 0.06, 0.06], 0.35], [chevron('seam'), [0.025, 0.025, 0.025], 0.8]] },   /* 형 12/16 '바닥 이런 패턴으로, 벽보다 좀 더 어둡게': 회색 V자 (전 밝은 오크: backups/tv2ref-1216/floors.oakchev.js) */
  { id: 'oak', name: 'Light oak', sw: '#d9c3a2', col: [0.95, 0.90, 0.84], ro: 0.45, mode: 40, L: [] },
  { id: 'walnut', name: 'Walnut', sw: '#7a5638', col: [0.62, 0.50, 0.40], ro: 0.45, mode: 40, L: [] },
  { id: 'parquet', name: 'Parquet', sw: '#b08a5e', col: [0.80, 0.64, 0.46], ro: 0.40, mode: 40, tile: 1.2, cw: 1024, L: [[parquet('tint'), [0.40, 0.26, 0.14], 0.22], [parquet('seam'), [0.16, 0.10, 0.06], 0.7]] },
  { id: 'checker', name: 'Checker tile', sw: '#2a2a2c', col: [0.84, 0.82, 0.78], ro: 0.28, mode: 0, tile: 0.60, cw: 512, L: [[checker('blk'), [0.05, 0.05, 0.06], 1], [checker('grout'), [0.55, 0.54, 0.52], 0.8]] },
  { id: 'concrete', name: 'Concrete', sw: '#9b9893', col: [0.60, 0.59, 0.57], ro: 0.75, mode: 0, tile: 1.6, cw: 1024, L: [[concrete(5), [0.30, 0.29, 0.28], 1], [concrete(17), [0.85, 0.84, 0.82], 0.6]] },
];

/* 카펫: 황마 · 꽃무늬 · 베르베르(마름모 선) · 킬림 줄무늬 — 'none' = 없음 */
function jute(layer) { return (x, w, h) => { x.fillStyle = '#fff'; const R = rnd(3);
  if (layer === 0) { x.fillRect(0, 0, w, h); return; }
  if (layer === 1) { for (let j = 0; j < h; j += 6) { x.globalAlpha = 0.35 + R() * 0.4; x.fillRect(0, j, w, 2.5); } for (let i = 0; i < w; i += 9) { x.globalAlpha = 0.15 + R() * 0.2; x.fillRect(i, 0, 1.5, h); } x.globalAlpha = 1; return; }
  const b = w * 0.035; x.fillRect(0, 0, w, b); x.fillRect(0, h - b, w, b); x.fillRect(0, 0, b, h); x.fillRect(w - b, 0, b, h); }; }
function floral(layer) { return (x, w, h) => { x.fillStyle = x.strokeStyle = '#fff'; const R = rnd(11), b = w * 0.05;
  if (layer === 0) { x.fillRect(0, 0, w, h); return; }
  if (layer === 3) { x.lineWidth = w * 0.018; x.strokeRect(b, b, w - 2 * b, h - 2 * b); x.lineWidth = w * 0.006; x.strokeRect(b * 1.8, b * 1.8, w - 3.6 * b, h - 3.6 * b); for (let i = 0; i < 40; i++) { x.fillRect(i / 40 * w, 0, w * 0.006, b * 0.45); x.fillRect(i / 40 * w, h - b * 0.45, w * 0.006, b * 0.45); } return; }
  const pts = []; for (let j = 0; j < 5; j++) for (let i = 0; i < 7; i++) pts.push([b * 2.4 + (i + 0.5) / 7 * (w - b * 4.8) + (R() - 0.5) * w * 0.04, b * 2.4 + (j + 0.5) / 5 * (h - b * 4.8) + (R() - 0.5) * h * 0.05, R() * 6.28, 0.7 + R() * 0.5]);
  for (const [cx, cy, a, k] of pts) { x.save(); x.translate(cx, cy); x.rotate(a); const r = w * 0.028 * k;
    if (layer === 1) { for (let q = 0; q < 3; q++) { x.beginPath(); x.arc(0, 0, r * (1 - q * 0.3), 0.3 + q, 0.3 + q + 4.9); x.lineWidth = r * 0.28; x.stroke(); } x.beginPath(); x.arc(0, 0, r * 0.18, 0, 6.29); x.fill(); }
    else { for (const la of [0.6, 2.4, 4.1]) { x.save(); x.rotate(la); x.beginPath(); x.ellipse(r * 1.55, 0, r * 0.75, r * 0.3, 0, 0, 6.29); x.fill(); x.restore(); } }
    x.restore(); } }; }
function berber(layer) { return (x, w, h) => { x.fillStyle = x.strokeStyle = '#fff'; const R = rnd(29);
  if (layer === 0) { x.fillRect(0, 0, w, h); return; }
  if (layer === 1) { for (let k = 0; k < 2600; k++) { x.globalAlpha = 0.15 + R() * 0.3; x.fillRect(R() * w, R() * h, 2 + R() * 3, 2 + R() * 3); } x.globalAlpha = 1; return; }
  x.lineWidth = w * 0.006; x.lineCap = 'round'; const n = 7, c = w / n; for (let j = -1; j <= Math.ceil(h / c) + 1; j++) for (let i = 0; i <= n; i++) { const X = i * c, Y = j * c * 0.9; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + c / 2, Y + c * 0.45); x.lineTo(X + c, Y); x.stroke(); x.beginPath(); x.moveTo(X, Y + c * 0.9); x.lineTo(X + c / 2, Y + c * 0.45); x.lineTo(X + c, Y + c * 0.9); x.stroke(); }
  const b = w * 0.02; for (let i = 0; i < 90; i++) { x.fillRect(i / 90 * w, 0, w * 0.003, b); x.fillRect(i / 90 * w, h - b, w * 0.003, b); } }; }
/* 킬림: 굵은 띠(0 붉은, 1 주황, 2 남색)와 톱니 */
function kilim(layer) { return (x, w, h) => { x.fillStyle = '#fff'; if (layer === 3) { x.fillRect(0, 0, w, h); return; } const bands = 9, bh = h / bands;
  for (let k = 0; k < bands; k++) { const g = [0, 2, 1, 2, 0, 2, 1, 2, 0][k]; if (g !== layer) continue; const Y = k * bh; x.fillRect(0, Y + bh * 0.15, w, bh * 0.7);
    if (layer === 2) continue; const n = 18, c = w / n; for (let i = 0; i < n; i++) { x.beginPath(); x.moveTo(i * c, Y + bh * 0.15); x.lineTo(i * c + c / 2, Y); x.lineTo(i * c + c, Y + bh * 0.15); x.fill(); x.beginPath(); x.moveTo(i * c, Y + bh * 0.85); x.lineTo(i * c + c / 2, Y + bh); x.lineTo(i * c + c, Y + bh * 0.85); x.fill(); } } }; }

/* 초록 체크 (형 12/14 사진 둘째): 0 짙은 초록 바탕, 1 밝은 세이지 붓결 체크, 2 황토 잔점, 3 테 감침 */
function gcheck(layer) { return (x, w, h) => { let sd = 5 + layer * 17; const R = () => ((sd = (sd * 16807) % 2147483647) / 2147483647), b = w * 0.012; x.fillStyle = x.strokeStyle = '#fff'; x.lineCap = 'round';
  if (layer === 0) { x.fillRect(b, b, w - 2 * b, h - 2 * b); return; }
  if (layer === 3) { x.lineWidth = b * 1.6; x.strokeRect(b, b, w - 2 * b, h - 2 * b); return; }
  const c = w / 14;
  for (let k = 0; k < (layer === 1 ? 60000 : 9000); k++) { const px = b * 2 + R() * (w - b * 4), py = b * 2 + R() * (h - b * 4), u = (px + py) / (c * 1.414), v = (px - py) / (c * 1.414), on = (Math.floor(u) + Math.floor(v)) % 2 === 0;
    if (layer === 1 && !on && R() > 0.18) continue; const an = layer === 1 ? -0.785 + (R() - 0.5) * 0.9 : R() * 6.28, L = w * (layer === 1 ? 0.006 + R() * 0.008 : 0.004 + R() * 0.004);
    x.globalAlpha = layer === 1 ? 0.25 + R() * 0.5 : 0.35 + R() * 0.5; x.lineWidth = w * (layer === 1 ? 0.0022 : 0.0018); x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(an) * L, py + Math.sin(an) * L); x.stroke(); } x.globalAlpha = 1; }; }
export const RUGS = [
  { id: 'none', name: 'No rug', sw: 'transparent', L: [] },
  { id: 'jute', name: 'Jute', sw: '#b39a74', L: [[jute(0), [0.70, 0.60, 0.45], 1], [jute(1), [0.48, 0.38, 0.26], 0.8], [jute(2), [0.56, 0.46, 0.33], 0.9]] },
  { id: 'floral', name: 'Floral rug', sw: '#a8443c', L: [[floral(0), [0.66, 0.55, 0.40], 1], [floral(2), [0.30, 0.38, 0.24], 0.95], [floral(1), [0.55, 0.13, 0.13], 1], [floral(3), [0.36, 0.10, 0.09], 1]] },
  { id: 'berber', name: 'Berber', sw: '#e9e3d6', L: [[berber(0), [0.86, 0.83, 0.77], 1], [berber(1), [0.70, 0.66, 0.58], 0.6], [berber(2), [0.14, 0.13, 0.12], 0.85]] },
  { id: 'gcheck', name: 'Green check', sw: '#2f5a3a', L: [[gcheck(0), [0.035, 0.15, 0.07], 1], [gcheck(1), [0.30, 0.48, 0.30], 0.9], [gcheck(2), [0.42, 0.34, 0.18], 0.75], [gcheck(3), [0.025, 0.10, 0.05], 1]] },
  { id: 'shag', name: 'Green shag', sw: '#6f8f2e', round: 0.42, L: [] },   /* 형 12/14 사진: 둥근 초록 털 러그 — 방이 두께 있는 원판 + 털 결을 그림 */
  { id: 'kilim', name: 'Kilim', sw: '#b5532c', L: [[kilim(3), [0.82, 0.74, 0.60], 1], [kilim(0), [0.58, 0.14, 0.10], 1], [kilim(1), [0.78, 0.42, 0.14], 1], [kilim(2), [0.12, 0.16, 0.30], 1]] },
];
export const pick = (list, id, def) => { const i = list.findIndex((o) => o.id === id); return i >= 0 ? i : list.findIndex((o) => o.id === def); };

/* 처음 쓸 때 한 번 그림 — 돌려주는 것: [[tex, vao, col, 진하기], ...] */
export class FloorPaper {
  constructor(gl, F, WY = null) { this.gl = gl; this.F = F; this.WY = WY; this.f = {}; this.r = {}; }
  floor(i) { if (this.f[i]) return this.f[i]; const gl = this.gl, D = FLOORS[i]; if (!D.L.length) return (this.f[i] = []); const z = this.F + 0.0003, S = 1 / D.tile, E = 6;
    const y0 = this.WY == null ? -E : this.WY - 2 * E, y1 = y0 + 2 * E, u = (x) => (this.WY == null ? x + E : x) * S, v = (y) => (this.WY == null ? y + E : y - this.WY) * S;   /* 형 12/16 '벽에서 애매하게 시작하지 말고 딱 맞혀서, 짜투리 없게': 벽선(WY)에서 무늬 한 칸이 시작, 가운데(x=0)가 이음선 */
    const q = quadVao(gl, [[[-E, y0, z], [u(-E), v(y0)]], [[E, y0, z], [u(E), v(y0)]], [[E, y1, z], [u(E), v(y1)]], [[-E, y1, z], [u(-E), v(y1)]]], [0, 0, 1]);
    return (this.f[i] = D.L.map(([fn, col, a]) => [canvasTex(gl, D.cw, D.cw, fn, true), q, col, a])); }
  rug(j, rq) { if (!this.r[j]) this.r[j] = RUGS[j].L.map(([fn, col, a]) => [canvasTex(this.gl, 1024, 704, fn, false), col, a]); return this.r[j].map(([t, col, a]) => [t, rq, col, a]); }
}
