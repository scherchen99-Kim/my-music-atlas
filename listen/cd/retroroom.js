/* 레트로 방 (형 12/14 '모던·레트로 둘 다'): 티크 수납장 · 주름 갓 스탠드 · 액자 · 꽃무늬 러그 — 벽지는 walls.js 에서 고름
   형 12/14 TV 무드 = 빈티지 거실 (형이 올린 사진 두 장: 잔꽃무늬 벽지 · 주름 갓 스탠드 · 액자 · 꽃무늬 러그, 다리 달린 TV가 바닥에 섬)
   빛은 햇살 거실과 같은 낮빛 장치(uDay)를 씀 — 오른쪽 앞 위에서 부드럽게, 창 무늬 그림자 없음.
   o = { floor: 바닥 높이, wallY: 벽 앞면 y } */
import * as G from '../vinyl/gl-util.js';
import { canvasTex, quadVao, WALLS, wallIx, WallPaper } from './walls.js?v=5';
import { FLOORS, RUGS, pick, FloorPaper } from './floors.js?v=1';

const SUN = { d: [-0.74, -0.34, 0.58], c: [2.3, 2.12, 1.80] };   /* 형 12/14 '레트로도 같게': 라디오 햇살 거실 한낮 해 + 나뭇잎 그림자 (전: 오른쪽 앞, 창 무늬 없음) */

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
    const SX = 0.46, SY0 = -0.24, SY1 = WY - 0.01, FZ = SY0 - 0.001, B0 = F + 0.15, T0 = TP - 0.022, gap = (x0, z0, x1, z1) => G.box(x0, FZ - 0.0005, z0, x1, FZ + 0.0012, z1), D = SX / 3;   /* 형 12/14 사진: 미드센추리 티크 — 양옆 미닫이문 · 가운데 서랍 넷 · 받침 테 + 가는 다리 */
    const dz = (T0 - 0.012 - (B0 + 0.012)) / 4, dr = (k) => B0 + 0.012 + dz * k;
    this.sb = { top: m(G.rbox(-SX, SY0 - 0.008, SX, SY1, T0, TP, 0.006, 0.004)), body: m(G.box(-SX + 0.004, SY0, B0, SX - 0.004, SY1 - 0.01, T0)),
      seam: m(G.merge(gap(-SX + 0.012, T0 - 0.013, SX - 0.012, T0 - 0.010), gap(-SX + 0.012, B0 + 0.010, SX - 0.012, B0 + 0.013), gap(-SX + 0.010, B0 + 0.010, -SX + 0.013, T0 - 0.010), gap(SX - 0.013, B0 + 0.010, SX - 0.010, T0 - 0.010),
        gap(-D - 0.002, B0 + 0.010, -D + 0.002, T0 - 0.010), gap(D - 0.002, B0 + 0.010, D + 0.002, T0 - 0.010), ...[1, 2, 3].map((k) => gap(-D, dr(k) - 0.0018, D, dr(k) + 0.0018)),
        ...[0, 1, 2, 3].map((k) => gap(-D * 0.62, dr(k + 1) - 0.016, D * 0.62, dr(k + 1) - 0.0125)))),   /* 서랍 위쪽 손가락 홈 */
      pull: m(G.merge(...[-1, 1].map((d) => G.rbox(d * (SX - 0.034) - 0.005, FZ - 0.008, d * (SX - 0.034) + 0.005, FZ + 0.002, B0 + (T0 - B0) * 0.22, B0 + (T0 - B0) * 0.80, 0.003, 0.002)))),   /* 문 세로 손잡이 */
      rail: m(G.box(-SX + 0.05, SY0 + 0.03, B0 - 0.028, SX - 0.05, SY1 - 0.05, B0 - 0.004)),
      leg: m(L([[0, 0], [0.008, 0], [0.012, 0.06], [0.015, B0 - 0.028 - F], [0, B0 - 0.028 - F]], 20)) };
    this.LEGS = [[-SX + 0.15, SY0 + 0.06], [SX - 0.15, SY0 + 0.06], [-SX + 0.15, SY1 - 0.07], [SX - 0.15, SY1 - 0.07]];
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
    this.wi = wallIx(st.vwall, 'floral'); this.fi = pick(FLOORS, st.vfloor, 'walnut'); this.ri = pick(RUGS, st.vrug, 'floral'); this.k = k; this.SD = SD; this.on = k > 0 && !window.__shotBare; return k > 0 ? this.lvp : baseLvp; }
  /* 그림자를 드리우는 것들 (스탠드·액자) — TV 그림 목록에 같이 넣음 */
  /* 소품 (블렌더 tv/props-retro.glb — tools/tv-props-retro-blender.py): 놋쇠 스탠드·주름 갓 · 액자 넷 · 화병과 꽃 · 책. 갓·전구 불빛만 코드로 */
  items(items, off) { if (!this.on) return; const gl = this.gl, k = this.k;
    if (!this.props) { this.props = { g: null }; import('../vinyl/glb.js?v=1').then(({ loadGLB }) => loadGLB(new URL('../tv/props-retro.glb?v=2', import.meta.url).href)).then((parts) => { this.props.g = parts.map((p) => [p.mat, G.mesh(gl, p.data)]); }).catch((e) => console.warn('tv props', e)); }
    const PM = G.T(0, 0, this.TP);
    if (this.props.g) for (const [mt, me] of this.props.g) { const nm = mt.name || ''; if (/Brass|Gold/.test(nm)) mt.metal = 1;
      const em = /^Bulb$/.test(nm) ? [1.6 * k, 1.3 * k, 0.8 * k] : /Shade/.test(nm) ? [0.30 * k, 0.24 * k, 0.12 * k] : off;   /* 낮에도 갓 속 불빛이 은은히 */
      items.push([me, PM, mt.col.slice(0, 3), mt.rough, mt.metal, 0, em, mt.metal > 0.5 ? null : /^Ceramic$/.test(nm) ? [1.0, 0.08] : /FrameGlass/.test(nm) ? [1.0, 0.03] : [0, 0.4]]); } }
  /* 수납장 (나무 결: 원목 모드) — 방과 같이 그림 */
  _sideboard(gl, u, off) { const s = this.sb, teak = [0.46, 0.20, 0.085], I = G.ident(); gl.uniform1f(u.uMetal, 0);
    for (const [mesh, M, col, ro, mode] of [[s.top, I, teak, 0.35, 40], [s.body, I, teak, 0.45, 40], [s.seam, I, [0.05, 0.03, 0.02], 0.9, 0], [s.pull, I, [0.52, 0.24, 0.10], 0.4, 40], [s.rail, I, teak, 0.45, 40], ...this.LEGS.map(([x, y]) => [s.leg, G.T(x, y, this.F), teak, 0.4, 40])]) {
      gl.uniformMatrix4fv(u.uM, false, M); gl.uniform3fv(u.uCol, col); gl.uniform1f(u.uRough, ro); gl.uniform1i(u.uMode, mode); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count); } gl.uniformMatrix4fv(u.uM, false, I); }
  clear() { const d = this.k; this.gl.clearColor(0.004 + 0.55 * d, 0.004 + 0.51 * d, 0.005 + 0.44 * d, 1); }
  uni(u) { const gl = this.gl; if (u.uDay) gl.uniform4f(u.uDay, this.SD[0], this.SD[1], this.SD[2], this.k); if (u.uSunC) gl.uniform3fv(u.uSunC, SUN.c); if (u.uGobo) gl.uniform4f(u.uGobo, 3, 0.4, 0.6, performance.now() / 1000); }   /* 3 = 나뭇잎 */
  _tex() { const gl = this.gl; this.wp = new WallPaper(gl, this.WY, this.F); this.fp = new FloorPaper(gl, this.F); this.tex = {};
    const F = this.F;
    const rx0 = -0.62, rx1 = 0.62, ry0 = -1.10, ry1 = -0.36, z = F + 0.0006; this.rq = quadVao(gl, [[[rx0, ry0, z], [0, 0]], [[rx1, ry0, z], [1, 0]], [[rx1, ry1, z], [1, 1]], [[rx0, ry1, z], [0, 1]]], [0, 0, 1]); }
  /* 방: 벽·바닥 + 벽지·러그 인쇄 (std 프로그램) */
  draw(base, u, off) { if (!this.on) return; const gl = this.gl, I = G.ident(), m = this.m; if (!this.tex) this._tex();
    if (u.uCtA) { const has = !!(this.props && this.props.g), D = Math.PI / 180;   /* 닿는 그늘: TV · 화병 · 책 */
      gl.uniform4fv(u.uCtA, [-0.0125, -0.01, 0.215, 0.13, ...(has ? [-0.33, 0.12, 0.054, 0.054, 0.33, -0.03, 0.09, 0.07] : new Array(8).fill(0)), 0, 0, 0, 0, 0, 0, 0, 0]); if (u.uCtB) gl.uniform3fv(u.uCtB, [0, 0.02, 0.35, 0, 0.054, 0.8, -5 * D, 0.004, 0.8, 0, 0, 0, 0, 0, 0]); if (u.uCtZ) gl.uniform1f(u.uCtZ, this.TP); }
    base.roomTex(u, { amp: 1 }); gl.uniformMatrix4fv(u.uM, false, I); gl.uniform3fv(u.uEmis, off); gl.uniform1f(u.uMetal, 0); gl.uniform1f(u.uCoat, 0); gl.uniform1f(u.uAmb, 0);
    for (const [mesh, col, ro, mode] of [[m.wall, WALLS[this.wi].base, WALLS[this.wi].ro, 0], [m.skirt, [0.80, 0.76, 0.68], 0.6, 0], [m.floor, FLOORS[this.fi].col, FLOORS[this.fi].ro, FLOORS[this.fi].mode]]) { gl.uniform3fv(u.uCol, col); gl.uniform1f(u.uRough, ro); gl.uniform1i(u.uMode, mode); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count); }
    this._sideboard(gl, u, off);
    if (u.uJk) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -2); gl.depthFunc(gl.LEQUAL); gl.uniform1i(u.uMode, 31); gl.uniform1f(u.uAmb, 0.5); gl.uniform1f(u.uRough, 0.9); gl.activeTexture(gl.TEXTURE12); gl.uniform1i(u.uJk, 12);
      for (const [tex, vao, col, a] of [...this.wp.layers(this.wi), ...this.fp.floor(this.fi), ...this.fp.rug(this.ri, this.rq)]) {
        gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniformMatrix4fv(u.uM, false, I); gl.uniform3fv(u.uCol, col); gl.uniform1f(u.uCoat, a); gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLES, 0, 6); }
      gl.polygonOffset(0, 0); gl.depthFunc(gl.LESS); gl.disable(gl.POLYGON_OFFSET_FILL); gl.disable(gl.BLEND); gl.uniform1i(u.uJk, 7); gl.uniform1i(u.uMode, 0); gl.uniform1f(u.uCoat, 0); gl.uniform1f(u.uAmb, 0); }
    gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); }
  end(progs) { if (this.k > 0) for (const q of progs) { this.gl.useProgram(q.p); if (q.u.uDay) this.gl.uniform4f(q.u.uDay, 0, 0, 0, 0); } }
}
