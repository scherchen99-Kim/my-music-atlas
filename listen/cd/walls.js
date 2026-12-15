/* 형 12/14 TV 무드 방 벽지 여섯 (형 사진): 흰 벽돌 · 검은 벽돌 · 돌 · 하운드투스 · 입체 큐브 · 잔꽃무늬
   벽 = 바탕색 상자 + 인쇄 층(무늬 그림 × 색 × 진하기). 방(모던·레트로)이 같이 씀. */
import * as G from '../vinyl/gl-util.js';

export function canvasTex(gl, w, h, fn, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); fn(x, w, h);
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const wr = rep ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wr); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wr);
  const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t;
}
export function quadVao(gl, P, n) { const v = []; for (const i of [0, 1, 2, 0, 2, 3]) v.push(...P[i][0], ...n, ...P[i][1]); const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
  [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([a, s, o]) => { gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, s, gl.FLOAT, false, 32, o); }); gl.bindVertexArray(null); return vao; }
const rnd = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

/* 벽돌 (엇갈려 쌓기, 한 장 = 벽돌 2 × 4줄): 'mortar' 줄눈, 'blot' 벽돌 얼룩, 'face' 벽돌 면 */
function bricks(kind, seed) { return (x, w, h) => { const R = rnd(seed); const bw = w / 2, bh = h / 4, mo = w * 0.016; x.fillStyle = '#fff';   /* 형 12/15 '홈 더 깊게': 줄눈 폭 0.012 → 0.016 */
  if (kind === 'pit') { for (let k = 0; k < 900; k++) { x.globalAlpha = 0.25 + R() * 0.75; const r0 = 0.6 + R() * 1.8; x.beginPath(); x.arc(R() * w, R() * h, r0, 0, 6.29); x.fill(); } x.globalAlpha = 1; return; }   /* 벽돌 겉면 기공 (형 12/15 '벽돌 감 좀 더') */
  if (kind === 'gshade') { const sh = (k, a) => { x.globalAlpha = a; for (let r = 0; r <= 4; r++) x.fillRect(0, r * bh - mo / 2 - 1, w, mo * k + 1); for (let r = 0; r < 4; r++) for (let c = 0; c <= 2; c++) { const xx = c * bw + (r % 2) * bw / 2; x.fillRect(xx - mo / 2 - 1, r * bh, mo * k * 0.9 + 1, bh); } }; sh(1.0, 0.45); sh(0.75, 1.0); x.globalAlpha = 1; return; }   /* 형 12/15 '벽돌 홈 입체감': 줄눈 위쪽·왼쪽 = 벽돌 그늘 */
  if (kind === 'ghi') { for (let r = 0; r < 4; r++) x.fillRect(0, r * bh + mo / 2, w, mo * 0.4); for (let r = 0; r < 4; r++) for (let c = 0; c <= 2; c++) { const xx = c * bw + (r % 2) * bw / 2; x.fillRect(xx + mo / 2, r * bh, mo * 0.35, bh); } return; }   /* 줄눈 아래 벽돌 윗모서리·오른쪽 = 빛 받는 모서리 */
  if (kind === 'mortar') { for (let r = 0; r <= 4; r++) x.fillRect(0, r * bh - mo / 2, w, mo); for (let r = 0; r < 4; r++) for (let c = 0; c <= 2; c++) { const xx = c * bw + (r % 2) * bw / 2; x.fillRect(xx - mo / 2, r * bh, mo, bh); } return; }
  for (let r = 0; r < 4; r++) for (let c = -1; c <= 2; c++) { const x0 = c * bw + (r % 2) * bw / 2 + mo, y0 = r * bh + mo, ww = bw - 2 * mo, hh = bh - 2 * mo;
    if (kind === 'face') { x.globalAlpha = 0.35 + R() * 0.65; x.fillRect(x0, y0, ww, hh); x.globalAlpha = 1; continue; }
    x.globalAlpha = 0.10 + R() * 0.35; for (let k = 0; k < 26; k++) { x.beginPath(); x.ellipse(x0 + R() * ww, y0 + R() * hh, ww * (0.05 + R() * 0.14), hh * (0.12 + R() * 0.3), 0, 0, 6.29); x.fill(); } x.globalAlpha = 0.18; x.fillRect(x0, y0 + hh - hh * 0.10, ww, hh * 0.10); } x.globalAlpha = 1; }; }
/* 돌 쌓기: 줄마다 길이가 다른 돌, 돌마다 세 무리(황토·청회·적갈) 중 하나 — g = 무리 번호, -1 = 그늘(아랫변) */
function stones(g) { return (x, w, h) => { const R = rnd(21), R2 = rnd(77);   /* R = 돌 배치(층마다 같게), R2 = 얼룩 */ x.fillStyle = '#fff'; const rows = [0.09, 0.05, 0.12, 0.07, 0.10, 0.06, 0.11, 0.08, 0.09, 0.05, 0.10, 0.08]; const tot = rows.reduce((a, b) => a + b, 0), gp = w * 0.006; let y = 0;
  for (const rh of rows) { const hh = rh / tot * h; let xx = -R() * w * 0.1; while (xx < w) { const ww = w * (0.06 + R() * 0.16), gi = Math.floor(R() * 3), sh = 0.85 + R() * 0.15, it = hh * R() * 0.22, ib = hh * R() * 0.12, rr = Math.min(ww, hh) * 0.12;   /* 돌마다 높이·모서리 조금씩 다르게 */
      for (const dx of [0, w]) { const x0 = xx - dx; if (g === -1) { x.globalAlpha = 0.8; x.fillRect(x0 + gp, y + hh - ib - gp * 2.2, ww - 2 * gp, gp * 1.4); x.globalAlpha = 0.45; x.fillRect(x0 + ww - gp * 2, y + it + gp, gp * 1.2, hh - it - ib - 2 * gp); } else if (gi === g) { x.globalAlpha = sh; x.beginPath(); x.roundRect(x0 + gp, y + it + gp, ww - 2 * gp, hh - it - ib - 2 * gp, rr); x.fill(); for (let k = 0; k < 6; k++) { x.globalAlpha = sh * (0.25 + R2() * 0.3); x.beginPath(); x.ellipse(x0 + gp + R2() * (ww - 2 * gp), y + it + R2() * (hh - it - ib), ww * 0.12, hh * 0.15, 0, 0, 6.29); x.fill(); } } }
      xx += ww; } y += hh; } x.globalAlpha = 1; }; }
/* 하운드투스: 한 칸 = 왼쪽 위 네모 + 양옆 이빨(삼각) */
function hound() { return (x, w, h) => { x.fillStyle = '#fff'; const n = 8, s = w / n;
  for (let j = -1; j <= n; j++) for (let i = -1; i <= n; i++) { const X = i * s, Y = j * s; x.fillRect(X, Y, s / 2, s / 2); x.beginPath(); x.moveTo(X + s, Y); x.lineTo(X + s, Y + s / 2); x.lineTo(X + s / 2, Y + s / 2); x.closePath(); x.fill();
    x.beginPath(); x.moveTo(X, Y + s / 2); x.lineTo(X + s / 2, Y + s / 2); x.lineTo(X, Y + s); x.closePath(); x.fill();
    x.beginPath(); x.moveTo(X + s * 0.5, Y); x.lineTo(X + s * 0.75, Y); x.lineTo(X + s * 0.5, Y + s * 0.25); x.closePath(); x.fill(); } }; }
/* 입체 큐브(쌓은 상자 착시): f = 0 윗면, 1 왼면 (오른면 = 바탕) */
function cubes(f) { return (x, w, h) => { x.fillStyle = '#fff'; const cw = w / 2, s = cw / Math.sqrt(3);
  for (let r = -1; r <= 4; r++) for (let i = -1; i <= 2; i++) { const cx = i * cw + (r % 2 ? cw / 2 : 0), cy = r * 1.5 * s, P = f === 0 ? [[0, -s], [cw / 2, -s / 2], [0, 0], [-cw / 2, -s / 2]] : [[0, 0], [-cw / 2, -s / 2], [-cw / 2, s / 2], [0, s]];
    x.beginPath(); P.forEach(([a, b], k) => (k ? x.lineTo : x.moveTo).call(x, cx + a, cy + b)); x.closePath(); x.fill(); } }; }
/* 잔꽃무늬 (레트로): 0 꽃, 1 잎·줄기 */
function sprigs(layer) { return (x, w, h) => { const R = rnd(7);
  const pts = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) pts.push([(i + 0.5 + (j % 2) * 0.5) / 4 * w + (R() - 0.5) * w * 0.05, (j + 0.5) / 4 * h + (R() - 0.5) * h * 0.05, R() * 6.28]);
  for (const [cx, cy, a] of pts) for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { x.save(); x.translate(cx + dx, cy + dy); x.rotate(a); x.fillStyle = '#fff'; x.strokeStyle = '#fff';
    if (layer === 0) { for (const [fx, fy, r] of [[0, 0, w * 0.020], [w * 0.035, -w * 0.022, w * 0.014], [-w * 0.030, w * 0.026, w * 0.012]]) { for (let k = 0; k < 5; k++) { const b = k * 1.2566; x.beginPath(); x.arc(fx + Math.cos(b) * r * 0.55, fy + Math.sin(b) * r * 0.55, r * 0.48, 0, 6.29); x.fill(); } } }
    else { x.lineWidth = w * 0.004; x.beginPath(); x.moveTo(-w * 0.03, w * 0.03); x.quadraticCurveTo(0, 0, w * 0.035, -w * 0.022); x.stroke(); for (const [lx, ly, la] of [[-w * 0.012, w * 0.016, 0.9], [w * 0.014, -w * 0.006, -0.5], [-w * 0.040, w * 0.006, 2.2], [w * 0.010, w * 0.030, 1.9]]) { x.save(); x.translate(lx, ly); x.rotate(la); x.beginPath(); x.ellipse(0, 0, w * 0.016, w * 0.0065, 0, 0, 6.29); x.fill(); x.restore(); } }
    x.restore(); } }; }

/* 형 12/16 사진(다올퍼니 거실): 짙은 청록 회벽 — 손으로 바른 미장 얼룩, 'dk' 어두운 구름, 'lt' 밝은 구름, 'sp' 잔 기공 (이어 붙여도 안 끊기게 가장자리 넘친 건 반대편에도) */
function plaster(kind, seed) { return (x, w, h) => { const R = rnd(seed); x.fillStyle = '#fff'; const dup = (fn2) => { for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) fn2(dx, dy); };
  if (kind === 'sp') { for (let k = 0; k < 2200; k++) { const px = R() * w, py = R() * h, r0 = 0.5 + R() * 1.4, a = 0.2 + R() * 0.6; x.globalAlpha = a; x.beginPath(); x.arc(px, py, r0, 0, 6.29); x.fill(); } x.globalAlpha = 1; return; }
  const n = kind === 'dk' ? 140 : 110; for (let k = 0; k < n; k++) { const px = R() * w, py = R() * h, rx = w * (0.04 + R() * 0.16), ry = rx * (0.35 + R() * 0.5), an = (R() - 0.5) * 1.2, a = 0.05 + R() * 0.10;
    x.globalAlpha = a; dup((dx, dy) => { x.beginPath(); x.ellipse(px + dx, py + dy, rx, ry, an, 0, 6.29); x.fill(); }); }
  for (let k = 0; k < 60; k++) { const px = R() * w, py = R() * h, L = w * (0.05 + R() * 0.12), an = (R() - 0.5) * 0.9; x.globalAlpha = 0.04 + R() * 0.07; x.lineWidth = 2 + R() * 6; x.strokeStyle = '#fff'; dup((dx, dy) => { x.beginPath(); x.moveTo(px + dx, py + dy); x.quadraticCurveTo(px + dx + L * 0.5, py + dy + (R() - 0.5) * 20, px + dx + L * Math.cos(an), py + dy + L * Math.sin(an)); x.stroke(); }); }   /* 흙손 자국 */
  x.globalAlpha = 1; }; }

/* 형 12/16 노출 콘크리트 (참고 사진 3장): 거푸집 판 이음 선 · 판마다 6개 폼타이 구멍 · 'seam' 이음 그늘 · 'shi' 이음 빛 · 'hole' 구멍 속 · 'rim' 구멍 아랫테 빛 · 'flow' 거푸집 세로 결 */
function conc(kind, seed) { return (x, w, h) => { const R = rnd(seed || 3); x.fillStyle = '#fff'; x.strokeStyle = '#fff';
  if (kind === 'seam') { x.fillRect(0, 0, w, 3); x.fillRect(0, 0, 3, h); return; }
  if (kind === 'shi') { x.fillRect(0, 4, w, 2); x.fillRect(4, 0, 2, h); return; }
  if (kind === 'flow') { for (let k = 0; k < 90; k++) { const px = R() * w, L = h * (0.2 + R() * 0.7), py = R() * h; x.globalAlpha = 0.04 + R() * 0.08; x.fillRect(px, py, 2 + R() * 8, L); x.fillRect(px, py - h, 2 + R() * 8, L); } x.globalAlpha = 1; return; }
  const r = w * 0.0085; for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) { const cx = w * (1 / 6 + i / 3), cy = h * (0.25 + j * 0.5);
    if (kind === 'hole') { x.beginPath(); x.arc(cx, cy, r, 0, 6.29); x.fill(); } else { x.lineWidth = r * 0.35; x.beginPath(); x.arc(cx, cy, r * 1.05, 0.15 * Math.PI, 0.85 * Math.PI); x.stroke(); } } }; }

/* 목록: id · 이름 · 칸 색(단추) · 바탕 · 한 장 크기(m, 가로·세로) · 층 [그림, 색, 진하기] */
export const WALLS = [
  { id: 'teal', name: 'Teal plaster', sw: '#2f4a4e', base: [0.155, 0.255, 0.27], ro: 0.92, tile: [1.3, 1.3], cw: 1024, ch: 1024, L: [[plaster('dk', 13), [0.05, 0.10, 0.11], 0.9], [plaster('lt', 29), [0.34, 0.46, 0.47], 0.75], [plaster('sp', 41), [0.07, 0.12, 0.13], 0.5]] },   /* 형 12/16 'TV2 벽은 첨부 사진 기준' */
  { id: 'brick', name: 'White brick', sw: '#e6e4df', base: [0.88, 0.87, 0.85], ro: 0.95, tile: [0.42, 0.28], cw: 512, ch: 512, L: [[bricks('face', 31), [0.74, 0.72, 0.69], 0.30], [bricks('blot', 18), [0.56, 0.56, 0.55], 0.70], [bricks('pit', 9), [0.42, 0.41, 0.40], 0.45], [bricks('mortar', 5), [0.46, 0.45, 0.44], 0.90], [bricks('gshade', 5), [0.14, 0.13, 0.12], 0.85], [bricks('ghi', 5), [1.0, 1.0, 0.98], 0.75]] },   /* 형 12/15 줄눈 더 깊게 (전 mortar 0.62·0.75) */
  { id: 'dark', name: 'Dark brick', sw: '#4a4a4d', base: [0.30, 0.30, 0.31], ro: 0.9, tile: [0.42, 0.28], cw: 512, ch: 512, L: [[bricks('face', 31), [0.62, 0.62, 0.64], 0.75], [bricks('blot', 44), [0.08, 0.08, 0.09], 0.8], [bricks('mortar', 5), [0.70, 0.70, 0.70], 0.85], [bricks('gshade', 5), [0.04, 0.04, 0.045], 0.75], [bricks('ghi', 5), [0.62, 0.62, 0.64], 0.45]] },
  { id: 'stone', name: 'Stone', sw: '#a08664', base: [0.10, 0.085, 0.07], ro: 0.9, tile: [0.80, 0.80], cw: 1024, ch: 1024, L: [[stones(0), [0.52, 0.41, 0.27], 1], [stones(1), [0.33, 0.35, 0.37], 1], [stones(2), [0.44, 0.32, 0.27], 1], [stones(-1), [0.10, 0.08, 0.06], 0.7]] },
  { id: 'hound', name: 'Houndstooth', sw: '#8a3226', base: [0.52, 0.19, 0.14], ro: 0.95, tile: [0.36, 0.36], cw: 512, ch: 512, L: [[hound(), [0.32, 0.08, 0.06], 1]] },
  { id: 'cube', name: 'Cubes', sw: '#4d5d6d', base: [0.08, 0.11, 0.15], ro: 0.95, tile: [0.22, 0.38], cw: 512, ch: 886, L: [[cubes(0), [0.19, 0.24, 0.30], 1], [cubes(1), [0.13, 0.17, 0.22], 1]] },
  { id: 'conc', name: 'Exposed concrete', sw: '#7c7c7a', base: [0.33, 0.33, 0.325], ro: 0.88, tile: [1.2, 0.6], cw: 1024, ch: 512, L: [[plaster('dk', 17), [0.16, 0.16, 0.16], 0.55], [plaster('lt', 23), [0.50, 0.50, 0.49], 0.45], [conc('flow', 9), [0.20, 0.20, 0.20], 0.6], [plaster('sp', 37), [0.12, 0.12, 0.12], 0.45], [conc('seam'), [0.10, 0.10, 0.10], 0.85], [conc('shi'), [0.55, 0.55, 0.54], 0.35], [conc('hole'), [0.12, 0.12, 0.12], 0.8], [conc('rim'), [0.62, 0.62, 0.61], 0.6]] },   /* 형 12/16 콘크리트 방: 무채색 */
  { id: 'green', name: 'Green paint', sw: '#4a7a64', base: [0.20, 0.36, 0.29] /* 12/16 참고 사진처럼 조금 깊게 (전 0.25·0.42·0.35) */, ro: 0.93, tile: [1, 1], cw: 4, ch: 4, L: [] },   /* 형 12/16 '그린 방: 이상한 문양 말고 깨끗하게' (참고 사진 4장: 차분한 초록 칠 벽) */
  { id: 'sage', name: 'Sage green', sw: '#5b6e58', base: [0.30, 0.39, 0.30], ro: 0.9, tile: [1, 1], cw: 4, ch: 4, L: [] },   /* 형 12/14 '벽지 대신 이 색상 벽' (액자 참고 사진의 초록 칠 벽) */
  { id: 'floral', name: 'Floral', sw: '#cdb99c', base: [0.80, 0.74, 0.62], ro: 0.92, tile: [0.20, 0.20], cw: 512, ch: 512, L: [[sprigs(1), [0.36, 0.38, 0.24], 0.8], [sprigs(0), [0.55, 0.26, 0.28], 0.85]] },
];
export const WHIDE = ['dark', 'stone'] /* 형 12/15 '이 두 개는 삭제': 단추·고르기에서 뺌 (그림 코드는 남김, 이 줄에서 지우면 되살아남) */, wallIx = (id, def) => { const i = WALLS.findIndex((w) => w.id === id && !WHIDE.includes(id)); return i >= 0 ? i : WALLS.findIndex((w) => w.id === def); };

/* 벽지 인쇄 층 만들기 (처음 쓸 때 한 번) — 돌려주는 것: [[tex, vao, col, 진하기], ...] */
export class WallPaper {
  constructor(gl, WY, F) { this.gl = gl; this.WY = WY - 0.0006; this.F = F; this.c = {}; }
  layers(i) { if (this.c[i]) return this.c[i]; const gl = this.gl, W = WALLS[i], WY = this.WY, F = this.F, SX = 1 / W.tile[0], SZ = 1 / W.tile[1];
    const q = quadVao(gl, [[[-4, WY, F], [0, 0]], [[4, WY, F], [8 * SX, 0]], [[4, WY, F + 2.6], [8 * SX, 2.6 * SZ]], [[-4, WY, F + 2.6], [0, 2.6 * SZ]]], [0, -1, 0]);
    return (this.c[i] = W.L.map(([fn, col, a]) => [canvasTex(gl, W.cw, W.ch, fn, true), q, col, a])); }
}
