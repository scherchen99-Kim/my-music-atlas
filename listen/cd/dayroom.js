/* 형 12/14 햇살 거실 (라디오 무드) — RADIO 1·2가 같이 씀: 벽·수납장·바닥, 블렌더 소품(커피·책), 책 인쇄, 햇살 시간대·창 그림자, 닿는 그늘, 커피 김 자리
   o = { ps: 소품 배율, dx: 소품을 x로 옮김, fx·fy: 라디오 반폭·반깊이(닿는 그늘) } */
import * as G from '../vinyl/gl-util.js';
export const SUNS = { morning: { d: [-0.80, -0.22, 0.42], c: [3.05, 3.10, 3.15] }, noon: { d: [-0.74, -0.34, 0.58], c: [3.4, 3.12, 2.6] }, afternoon: { d: [-0.78, -0.50, 0.30], c: [3.7, 2.55, 1.45] } };   /* 아침 = 희고 낮게 / 한낮 = 처음 모습 / 늦은 오후 = 주황, 그림자 길게 */
export const SHADES = ['grid', 'hblind', 'vblind', 'leaf', 'sheer'];
const BOOKS = [
  { L: 0.290, W: 0.225, T: 0.030, x: -0.410, y: 0.075, z: 0, r: 6, ink: [0.93, 0.91, 0.85], a: 0.92, spine: (x, w, h) => { x.font = 'italic 400 ' + (h * 0.46) + 'px "Bodoni 72", Didot, Georgia, serif'; x.textAlign = 'left'; x.fillText('The Art of Listening', w * 0.06, h * 0.66); x.font = '600 ' + (h * 0.22) + 'px "Helvetica Neue", Helvetica, Arial, sans-serif'; try { x.letterSpacing = (h * 0.06) + 'px'; } catch (e) {} x.textAlign = 'right'; x.fillText('SLOW SOUND', w * 0.94, h * 0.60); } },
  { L: 0.262, W: 0.205, T: 0.026, x: -0.402, y: 0.068, z: 0.030, r: -3, ink: [0.97, 0.95, 0.92], a: 0.95, spine: (x, w, h) => { x.font = '400 ' + (h * 0.44) + 'px "Helvetica Neue", Helvetica, Arial, sans-serif'; x.textAlign = 'left'; x.fillText('Morning Records', w * 0.05, h * 0.66); x.font = '500 ' + (h * 0.30) + 'px "Helvetica Neue", Helvetica, Arial, sans-serif'; x.textAlign = 'right'; x.fillText('Ana Soler', w * 0.93, h * 0.62); } },
  { L: 0.240, W: 0.180, T: 0.028, x: -0.398, y: 0.062, z: 0.056, r: 3, ink: [0.04, 0.04, 0.04], a: 0.88, spine: (x, w, h) => { x.font = '400 ' + (h * 0.42) + 'px Didot, "Bodoni 72", Georgia, serif'; try { x.letterSpacing = (h * 0.20) + 'px'; } catch (e) {} x.textAlign = 'center'; x.fillText('SUNDAY', w * 0.54, h * 0.66); x.font = '500 ' + (h * 0.16) + 'px "Helvetica Neue", Helvetica, Arial, sans-serif'; try { x.letterSpacing = (h * 0.04) + 'px'; } catch (e) {} x.textAlign = 'left'; x.fillText('A QUIET AFTERNOON', w * 0.05, h * 0.58); x.beginPath(); x.arc(w * 0.88, h * 0.5, h * 0.17, 0, 6.2832); x.fill(); x.beginPath(); x.arc(w * 0.88 + h * 0.24, h * 0.5, h * 0.17, 0, 6.2832); x.fill(); },
    cover: (x, w, h) => { x.font = '400 ' + (h * 0.075) + 'px Didot, "Bodoni 72", Georgia, serif'; try { x.letterSpacing = (h * 0.03) + 'px'; } catch (e) {} x.textAlign = 'center'; x.fillText('SUNDAY', w * 0.5, h * 0.16); x.font = '500 ' + (h * 0.028) + 'px "Helvetica Neue", Helvetica, Arial, sans-serif'; x.fillText('A QUIET AFTERNOON', w * 0.5, h * 0.92);
      x.lineWidth = h * 0.006; x.lineCap = 'round'; x.lineJoin = 'round'; const cx = w * 0.5, cy = h * 0.58, s = h * 0.22; x.beginPath(); x.moveTo(cx - s * 0.9, cy - s * 0.35); x.lineTo(cx - s * 0.7, cy + s * 0.6); x.quadraticCurveTo(cx, cy + s * 0.85, cx + s * 0.7, cy + s * 0.6); x.lineTo(cx + s * 0.9, cy - s * 0.35); x.closePath(); x.stroke();
      x.beginPath(); x.ellipse(cx + s * 1.05, cy + s * 0.05, s * 0.28, s * 0.32, 0, -1.4, 1.4); x.stroke(); x.beginPath(); x.ellipse(cx, cy + s * 0.78, s * 1.5, s * 0.22, 0, 0, 3.1416); x.stroke();
      for (const k of [-0.4, 0, 0.4]) { x.beginPath(); x.moveTo(cx + k * s, cy - s * 0.55); x.bezierCurveTo(cx + k * s + s * 0.25, cy - s * 0.85, cx + k * s - s * 0.25, cy - s * 1.05, cx + k * s, cy - s * 1.35); x.stroke(); } } },
];
function bookPrint(gl, FLOOR, PM) {
  const out = [], tx = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = x.strokeStyle = '#fff'; fn(x, w, h);
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t; };
  const quad = (P, n) => { const v = []; for (const i of [0, 1, 2, 0, 2, 3]) v.push(...P[i][0], ...n, ...P[i][1]); const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([i, k, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, gl.FLOAT, false, 32, o); }); gl.bindVertexArray(null); return vao; };
  for (const b of BOOKS) { const M = G.chain(PM, G.T(b.x, b.y, b.z), G.Rz(b.r * Math.PI / 180)), x0 = -b.L / 2 + 0.004, x1 = b.L / 2 - 0.004, y = -b.W / 2 - 0.0003, z0 = 0.0012, z1 = b.T - 0.0012;
    out.push({ M, c: b.ink, a: b.a, n: 6, tex: tx(2048, Math.round(2048 * (z1 - z0) / (x1 - x0)), b.spine), vao: quad([[[x0, y, z0], [0, 0]], [[x1, y, z0], [1, 0]], [[x1, y, z1], [1, 1]], [[x0, y, z1], [0, 1]]], [0, -1, 0]) });
    if (b.cover) { const cx0 = -b.L / 2 + 0.012, cx1 = b.L / 2 - 0.012, cy0 = -b.W / 2 + 0.014, cy1 = b.W / 2 - 0.012, z = b.T + 0.0003; out.push({ M, c: b.ink, a: b.a * 0.9, n: 6, tex: tx(1024, Math.round(1024 * (cy1 - cy0) / (cx1 - cx0)), b.cover), vao: quad([[[cx0, cy0, z], [0, 0]], [[cx1, cy0, z], [1, 0]], [[cx1, cy1, z], [1, 1]], [[cx0, cy1, z], [0, 1]]], [0, 0, 1]) }); } }
  return out;
}


export class DayRoom {
  constructor(gl, FLOOR, o) { const m = (d) => G.mesh(gl, d); this.gl = gl; this.F = FLOOR; this.o = o;
    const S = (() => { const k = o.ps, s = G.ident(); s[0] = s[5] = s[10] = k; return s; })(); this.PM = G.chain(G.T(o.dx || 0, 0, FLOOR), S);
    this.m = { wall: m(G.box(-4, 0.30, FLOOR - 0.95, 4, 0.33, FLOOR + 1.8)), top: m(G.box(-0.80, -0.30, FLOOR - 0.035, 0.80, 0.30, FLOOR)), body: m(G.box(-0.78, -0.285, FLOOR - 0.80, 0.78, 0.30, FLOOR - 0.035)),
      seam: m(G.merge(...[-0.26, 0.26].map((x) => G.box(x - 0.0012, -0.2866, FLOOR - 0.785, x + 0.0012, -0.2846, FLOOR - 0.05)), G.box(-0.78, -0.2866, FLOOR - 0.0365, 0.78, -0.2846, FLOOR - 0.0345))), floor: m(G.box(-6, -6, FLOOR - 0.82, 6, 6, FLOOR - 0.80)),
      /* 형 12/14 '빛이 들어오는 쪽이 이 색깔로 비어 있어도 되나': 왼쪽에 창이 난 벽 — 해가 들어오는 창(밝게 날아간 유리) + 창틀·창살 */
      side: m(G.merge(G.box(-1.63, -4, FLOOR - 0.95, -1.60, 0.33, FLOOR + 0.10), G.box(-1.63, -4, FLOOR + 1.25, -1.60, 0.33, FLOOR + 1.8), G.box(-1.63, -4, FLOOR + 0.10, -1.60, -1.60, FLOOR + 1.25), G.box(-1.63, -0.10, FLOOR + 0.10, -1.60, 0.33, FLOOR + 1.25))),
      frame: m(G.merge(G.box(-1.625, -1.62, FLOOR + 0.08, -1.57, -0.08, FLOOR + 0.12), G.box(-1.625, -1.62, FLOOR + 1.23, -1.59, -0.08, FLOOR + 1.27), G.box(-1.625, -1.62, FLOOR + 0.08, -1.59, -1.58, FLOOR + 1.27), G.box(-1.625, -0.12, FLOOR + 0.08, -1.59, -0.08, FLOOR + 1.27),
        G.box(-1.615, -0.87, FLOOR + 0.12, -1.595, -0.83, FLOOR + 1.23), ...[0.50, 0.88].map((z) => G.box(-1.615, -1.58, FLOOR + z - 0.015, -1.595, -0.12, FLOOR + z + 0.015)))),
      glass: m(G.box(-1.70, -1.62, FLOOR + 0.08, -1.66, -0.08, FLOOR + 1.27)) };
    this.props = null; this.bk = null; this.key = null; this.lvp = null; }
  /* 매 장면 처음: 햇살 세기·방향, 그림자 지도 */
  begin(st, baseLvp) { const day = Math.max(0, Math.min(1, st.day || 0)), SUN = SUNS[(st.sun && st.sun.t) || 'noon'] || SUNS.noon, l = Math.hypot(...SUN.d), SD = SUN.d.map((x) => x / l);
    if (day > 0 && this.key !== SUN) { this.key = SUN; const c0 = [0, 0.08, -0.04], eye = c0.map((v, i) => v + SD[i] * 1.2); this.lvp = G.mul(G.ortho(-0.85, 0.85, -0.85, 0.85, 0.2, 2.6), G.lookAt(eye, c0).m); }
    this.day = day; this.SUN = SUN; this.SD = SD; this.GB = st.sun || {}; this.on = day > 0 && !window.__shotBare; return day > 0 ? this.lvp : baseLvp; }
  /* 소품 (블렌더 radio/props.glb) — 처음 켤 때 한 번 읽음 */
  /* 형 12/17 '라디오 옆 공간에 시계': 빨간 탁상 바늘 시계(clock3d.js), 실제 시각. o.clock = 라디오 오른쪽 몇 m */
  clockM() { return G.chain(G.T(this.o.fx + this.o.clock, -0.004, this.F), G.Rz(-0.16)); }
  items(items, off) { if (!this.on) return; const gl = this.gl;
    if (this.o.clock) { if (!this.ck) { this.ck = { c: null }; import('./clock3d.js?v=8').then(({ Clock3D }) => { this.ck.c = new Clock3D(gl); }).catch((e) => console.warn('clock', e)); } if (this.ck.c) this.ck.c.items(items, this.clockM(), off); }
    if (!this.props) { this.props = { g: null }; import('../vinyl/glb.js?v=1').then(({ loadGLB }) => loadGLB(new URL('../radio/props.glb?v=20', import.meta.url).href)).then((parts) => { this.props.g = parts.map((p) => [p.mat, G.mesh(gl, p.data)]); }).catch((e) => console.warn('props', e)); }
    if (this.props.g) for (const [mt, me] of this.props.g) { const cer = /Ceramic/.test(mt.name || ''); if (/Silver/.test(mt.name || '')) mt.metal = 1;   /* 형 12/14 '왜 플라스틱': 블렌더는 금속 1을 기본값이라 파일에 안 적음 → 읽을 때 0으로 되던 것 */ items.push([me, this.PM, cer ? mt.col.slice(0, 3).map((v) => v * 0.88) : mt.col.slice(0, 3), cer ? 0.30 : mt.rough, mt.metal, 0, off, mt.metal > 0.5 ? null : cer ? [1.0, 0.08] : [mt.rough < 0.3 ? 0.7 : 0, 0.4]]); } }   /* 도자기: 유약 한 겹(코팅 1) — 속은 살짝 무르게, 겉은 창·해가 또렷이 비침 (형 12/14) */
  clear() { const d = this.day; this.gl.clearColor(0.004 + 0.6 * d, 0.004 + 0.57 * d, 0.005 + 0.53 * d, 1); }
  uni(u) { const gl = this.gl, GB = this.GB; if (u.uDay) gl.uniform4f(u.uDay, this.SD[0], this.SD[1], this.SD[2], this.day); if (u.uSunC) gl.uniform3fv(u.uSunC, this.SUN.c); if (u.uGobo) gl.uniform4f(u.uGobo, SHADES.indexOf(GB.shade) < 0 ? 0 : SHADES.indexOf(GB.shade), GB.w == null ? 0.4 : GB.w, GB.o == null ? 0.6 : GB.o, performance.now() / 1000); }
  /* 커피 김 자리 (화면 좌표) — listen.js가 그 위에 그림 */
  steam(cam, c) { if (this.day <= 0.5 || window.__shotBare) return null; const P = this.PM, pr = (q) => { const p = [P[0] * q[0] + P[12], P[5] * q[1] + P[13], P[10] * q[2] + P[14]], v = cam.vp, x = v[0] * p[0] + v[4] * p[1] + v[8] * p[2] + v[12], y = v[1] * p[0] + v[5] * p[1] + v[9] * p[2] + v[13], w = v[3] * p[0] + v[7] * p[1] + v[11] * p[2] + v[15]; return [(x / w * 0.5 + 0.5) * c.clientWidth, (0.5 - y / w * 0.5) * c.clientHeight]; };
    const a = pr([-0.262, -0.168, 0.064]), b = pr([-0.262, -0.168, 0.164]), ex = pr([-0.262 + 0.034, -0.168, 0.062]), ey = pr([-0.262, -0.168 + 0.034, 0.062]); return { x: a[0], y: a[1], s: Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.1, ex: [ex[0] - a[0], ex[1] - a[1]], ey: [ey[0] - a[0], ey[1] - a[1]] }; }
  /* 닿는 그늘 자리 + 방 + 책 인쇄 (std 프로그램, stdOn이 준비해 둔 상태로) */
  draw(base, u, off) { if (!this.on) return; const gl = this.gl, I = G.ident(), m = this.m;
    if (u.uCtA) { const k = this.o.ps, dx = this.o.dx || 0, D = Math.PI / 180, has = !!(this.props && this.props.g), X = (x) => x * k + dx;   /* 라디오 · 책 세 권 · 받침 접시 */
      gl.uniform4fv(u.uCtA, [0, 0, this.o.fx, this.o.fy, ...(has ? [X(-0.410), 0.075 * k, 0.145 * k, 0.1125 * k, X(-0.402), 0.068 * k, 0.131 * k, 0.1025 * k, X(-0.398), 0.062 * k, 0.12 * k, 0.09 * k, X(-0.262), -0.168 * k, 0.055 * k, 0.055 * k] : new Array(16).fill(0))]); gl.uniform3fv(u.uCtB, [0, 0.02, 0.30, 6 * D, 0.002, 0.8, -3 * D, 0.002, 0.8, 3 * D, 0.002, 0.8, 0, 0.055 * k, 0.75]); gl.uniform1f(u.uCtZ, this.F); }
    base.roomTex(u, { amp: 1 }); gl.uniformMatrix4fv(u.uM, false, I); gl.uniform3fv(u.uEmis, off); gl.uniform1f(u.uMetal, 0); gl.uniform1f(u.uCoat, 0); gl.uniform1f(u.uAmb, 0);   /* 그림자를 받기만 함 */
    for (const [mesh, col, ro, mode] of [[m.wall, [0.84, 0.78, 0.68], 0.92, 0], [m.top, [1, 1, 1], 0.40, 40], [m.body, [0.86, 0.82, 0.74], 0.6, 0], [m.seam, [0.10, 0.095, 0.09], 0.9, 0], [m.floor, [0.85, 0.85, 0.85], 0.5, 40], [m.side, [0.84, 0.78, 0.68], 0.92, 0], [m.frame, [0.93, 0.92, 0.89], 0.5, 0], [m.glass, [0, 0, 0], 1, 0, [2.6, 2.55, 2.4]]]) { gl.uniform3fv(u.uEmis, off); if (mesh === m.glass) gl.uniform3fv(u.uEmis, [2.6 * this.day, 2.55 * this.day, 2.4 * this.day]); gl.uniform3fv(u.uCol, col); gl.uniform1f(u.uRough, ro); gl.uniform1i(u.uMode, mode); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count); }
    gl.uniform3fv(u.uEmis, off);
    if (this.props && this.props.g && u.uJk) { if (!this.bk) this.bk = bookPrint(gl, this.F, this.PM);   /* 책등·표지 인쇄: 책과 같은 빛·그늘을 받는 얇은 잉크 */
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -2); gl.uniform1i(u.uMode, 31); gl.uniform1f(u.uAmb, 0.5); gl.uniform1f(u.uRough, 0.5); gl.activeTexture(gl.TEXTURE12); gl.uniform1i(u.uJk, 12);
      for (const d of this.bk) { gl.bindTexture(gl.TEXTURE_2D, d.tex); gl.uniformMatrix4fv(u.uM, false, d.M); gl.uniform3fv(u.uCol, d.c); gl.uniform1f(u.uCoat, d.a); gl.bindVertexArray(d.vao); gl.drawArrays(gl.TRIANGLES, 0, d.n); }
      gl.polygonOffset(0, 0); gl.disable(gl.POLYGON_OFFSET_FILL); gl.disable(gl.BLEND); gl.uniform1i(u.uJk, 7); gl.uniform1i(u.uMode, 0); gl.uniform1f(u.uCoat, 0); gl.uniform1f(u.uAmb, 0); }
    if (this.ck && this.ck.c && u.uJk) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -2); gl.uniform1i(u.uMode, 31); gl.uniform1f(u.uAmb, 0.5); gl.uniform1f(u.uRough, 0.5); gl.activeTexture(gl.TEXTURE12); gl.uniform1i(u.uJk, 12); this.ck.c.drawInk(u, this.clockM());
      gl.polygonOffset(0, 0); gl.disable(gl.POLYGON_OFFSET_FILL); gl.disable(gl.BLEND); gl.uniform1i(u.uJk, 7); gl.uniform1i(u.uMode, 0); gl.uniform1f(u.uCoat, 0); gl.uniform1f(u.uAmb, 0); }   /* 시계 숫자판 인쇄 */
    gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); }
  end(progs) { if (this.day > 0) for (const q of progs) { this.gl.useProgram(q.p); if (q.u.uDay) this.gl.uniform4f(q.u.uDay, 0, 0, 0, 0); } }   /* 다른 기기로 가면 햇빛 끔 (같은 그리기 프로그램) */
}
