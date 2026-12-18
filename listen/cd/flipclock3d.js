/* 형 12/18 '작은 모델 옆에 탁상시계, 하나는 빈티지 시계 첨부한 모양': 크림색 플립 시계 — 실제 시각, 1분마다 넘어감
   구조: 모서리 둥근 통 · 4mm 들어간 검은 앞판 · 윗면 빨강/검정 단추 · 오른쪽 옆 손잡이 · 아래로 좁아지는 받침
   단위 m, 원점 = 밑면 가운데, 앞면 = -y, 위 = +z (clock3d.js와 같은 약속) */
import * as G from '../vinyl/gl-util.js';
const W = 0.140, Z0 = 0.012, Z1 = 0.070, D = 0.074, R = 0.0085, RIM = 0.0042, DEEP = 0.0040, FY = -D / 2 + DEEP;
/* 세 점 — 감는 방향을 법선에 맞춤 */
function T3(v, a, b, c) { const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], k = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; if (k[0] * a[3] + k[1] * a[4] + k[2] * a[5] < 0) v.push(...a, ...c, ...b); else v.push(...a, ...b, ...c); }
/* 둥근 네모 윤곽 (안쪽으로 d만큼 줄임): [x, z, 바깥 법선 x, z] */
export function shell(W, Z0, Z1, R) { const ring = (d) => { const r = Math.max(0.0008, R - d), x0 = -W / 2 + d, x1 = W / 2 - d, z0 = Z0 + d, z1 = Z1 - d, o = [], n = 10;
  for (const [cx, cz, a0] of [[x1 - r, z1 - r, 0], [x0 + r, z1 - r, 0.5], [x0 + r, z0 + r, 1], [x1 - r, z0 + r, 1.5]]) for (let i = 0; i <= n; i++) { const a = (a0 + 0.5 * i / n) * Math.PI, c = Math.cos(a), s = Math.sin(a); o.push([cx + r * c, cz + r * s, c, s]); }
  return o; };
/* 단면 [안으로 d, y, 법선 바깥몫, 법선 y몫]을 차례로 이어 둘레 벽을 만듦 */
const loft = (prof) => { const v = []; for (let p = 0; p + 1 < prof.length; p += 2) { const A = prof[p], B = prof[p + 1], a = ring(A[0]), b = ring(B[0]), V = (q, P) => [q[0], P[1], q[1], q[2] * P[2], P[3], q[3] * P[2]]; for (let i = 0; i < a.length; i++) { const j = (i + 1) % a.length; T3(v, V(a[i], A), V(a[j], A), V(b[j], B)); T3(v, V(a[i], A), V(b[j], B), V(b[i], B)); } } return new Float32Array(v); };
const plate = (d, y, ny) => { const o = ring(d), v = [], m = [0, y, (Z0 + Z1) / 2, 0, ny, 0]; for (let i = 0; i < o.length; i++) { const a = o[i], b = o[(i + 1) % o.length]; T3(v, m, [a[0], y, a[1], 0, ny, 0], [b[0], y, b[1], 0, ny, 0]); } return new Float32Array(v); };
return { ring, loft, plate }; }
const { loft, plate } = shell(W, Z0, Z1, R);
/* 아래로 갈수록 좁아지는 받침 */
function foot() { const v = [], t = [[-0.060, -0.030], [0.060, -0.030], [0.060, 0.031], [-0.060, 0.031]], b = [[-0.054, -0.025], [0.054, -0.025], [0.054, 0.027], [-0.054, 0.027]], N = [[0, -0.92, -0.39], [0.89, 0, -0.45], [0, 0.95, -0.31], [-0.89, 0, -0.45]], zt = Z0 + 0.0006; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, n = N[i]; T3(v, [...t[i], zt, ...n], [...t[j], zt, ...n], [...b[j], 0, ...n]); T3(v, [...t[i], zt, ...n], [...b[j], 0, ...n], [...b[i], 0, ...n]); } return new Float32Array(v); }
const C = Math.SQRT1_2, yF = -D / 2, ch = 0.0014;
export class FlipClock3D {
  constructor(gl) { const m = (d) => G.mesh(gl, d); this.gl = gl; this.min = -1; this.ink = null;
    this.m = {
      body: m(G.merge(loft([[0, D / 2 - ch, 1, 0], [0, yF + ch, 1, 0], [0, yF + ch, 1, 0], [ch * 0.29, yF + ch * 0.29, C, -C], [ch * 0.29, yF + ch * 0.29, C, -C], [ch, yF, 0, -1], [ch, yF, 0, -1], [RIM, yF, 0, -1], [RIM, yF, -1, 0], [RIM, FY + 0.0002, -1, 0], [0, D / 2 - ch, 1, 0], [ch, D / 2, 0, 1]]), plate(ch, D / 2, 1))),
      face: m(plate(RIM - 0.0004, FY, -1)), foot: m(foot()),
      red: m(G.rbox(-0.047, -0.012, -0.021, 0.004, Z1 - 0.001, Z1 + 0.0026, 0.0016, 0.0006)), blk: m(G.rbox(-0.002, -0.012, 0.032, 0.004, Z1 - 0.001, Z1 + 0.0022, 0.0016, 0.0006)),
      knob: m(G.merge(G.cylX(0.0075, W / 2 - 0.001, W / 2 + 0.0055, 28), G.cylX(0.0034, W / 2 - 0.001, W / 2 + 0.0070, 20))),
    }; }
  /* 앞판 그림: 빨간 알람 창 · 넘기는 숫자판 두 장 · 작은 글자. 1분마다 다시 그림 */
  _print() { const gl = this.gl, t = new Date(), mi = t.getMinutes(); if (this.ink && this.min === mi) return; this.min = mi;
    const x0 = -W / 2 + RIM, x1 = W / 2 - RIM, z0 = Z0 + RIM, z1 = Z1 - RIM, cw = 1536, ch = Math.round(cw * (z1 - z0) / (x1 - x0)), c = this.cv || (this.cv = Object.assign(document.createElement('canvas'), { width: cw, height: ch })), x = c.getContext('2d'), F = '"Helvetica Neue", Helvetica, Arial, sans-serif';
    const rr = (a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };
    x.fillStyle = '#17171a'; x.fillRect(0, 0, cw, ch); x.textBaseline = 'middle'; x.textAlign = 'center';
    /* 알람 창 */ rr(cw * 0.045, ch * 0.33, cw * 0.215, ch * 0.27, ch * 0.135); x.fillStyle = '#0b0b0c'; x.fill(); x.lineWidth = ch * 0.018; x.strokeStyle = '#c9c7c0'; x.stroke();
    const g = x.createLinearGradient(0, ch * 0.39, 0, ch * 0.54); g.addColorStop(0, '#e2382c'); g.addColorStop(1, '#9d1a14'); rr(cw * 0.075, ch * 0.39, cw * 0.155, ch * 0.15, ch * 0.035); x.fillStyle = g; x.fill(); x.fillStyle = '#d8d6cf'; x.font = '600 ' + ch * 0.085 + 'px ' + F; x.fillText('ALARM', cw * 0.1525, ch * 0.69);
    /* 숫자판 */ const card = (a, w, s) => { const y0 = ch * 0.15, h = ch * 0.70; rr(a - cw * 0.006, y0 - ch * 0.022, w + cw * 0.012, h + ch * 0.044, ch * 0.03); x.fillStyle = '#060607'; x.fill(); const k = x.createLinearGradient(0, y0, 0, y0 + h); k.addColorStop(0, '#232326'); k.addColorStop(0.495, '#2c2c30'); k.addColorStop(0.505, '#1c1c1f'); k.addColorStop(1, '#242427'); rr(a, y0, w, h, ch * 0.025); x.fillStyle = k; x.fill();
      x.fillStyle = '#f3f1ea'; x.font = '600 ' + ch * 0.62 + 'px ' + F; x.fillText(s, a + w / 2, y0 + h * 0.525); x.fillStyle = '#070708'; x.fillRect(a, y0 + h / 2 - ch * 0.006, w, ch * 0.012); for (const e of [a, a + w - cw * 0.008]) x.fillRect(e, y0 + h / 2 - ch * 0.035, cw * 0.008, ch * 0.07); };
    card(cw * 0.300, cw * 0.205, String(t.getHours() % 12 || 12)); card(cw * 0.525, cw * 0.275, String(mi).padStart(2, '0'));
    /* 오전·오후, 작은 글자 */ x.fillStyle = '#d8d6cf'; x.font = '600 ' + ch * 0.085 + 'px ' + F; const pm = t.getHours() >= 12; x.globalAlpha = pm ? 0.35 : 1; x.fillText('AM', cw * 0.885, ch * 0.36); x.globalAlpha = pm ? 1 : 0.35; x.fillText('PM', cw * 0.885, ch * 0.50); x.globalAlpha = 1; x.fillRect(cw * 0.845, ch * 0.60, cw * 0.08, ch * 0.008); x.font = '500 ' + ch * 0.060 + 'px ' + F; x.fillText('24 HOUR', cw * 0.885, ch * 0.68);
    if (!this.ink) { const tex = gl.createTexture(), y = FY - 0.0002, v = []; for (const [p, uv] of [[[x0, y, z0], [0, 0]], [[x1, y, z0], [1, 0]], [[x1, y, z1], [1, 1]], [[x0, y, z0], [0, 0]], [[x1, y, z1], [1, 1]], [[x0, y, z1], [0, 1]]]) v.push(...p, 0, -1, 0, ...uv);
      const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([i, k, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, gl.FLOAT, false, 32, o); }); gl.bindVertexArray(null); this.ink = { tex, vao }; }
    gl.bindTexture(gl.TEXTURE_2D, this.ink.tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8); }
  items(items, M, off) { const m = this.m, cream = [0.78, 0.69, 0.43], K = [0.022, 0.022, 0.024]; items.push([m.body, M, cream, 0.38, 0, 0, off, [0.45, 0.14]], [m.foot, M, cream, 0.42, 0, 0, off, [0.3, 0.16]], [m.face, M, K, 0.5, 0, 0, off], [m.red, M, [0.55, 0.035, 0.025], 0.38, 0, 0, off, [0.4, 0.12]], [m.blk, M, K, 0.4, 0, 0, off], [m.knob, M, K, 0.42, 0, 0, off]); }
  /* 부른 쪽이 12번 그림 칸을 잡아 둔 상태 — uCoat 2 = 색 그림 그대로 */
  drawInk(u, M) { const gl = this.gl; this._print(); gl.bindTexture(gl.TEXTURE_2D, this.ink.tex); gl.uniformMatrix4fv(u.uM, false, M); gl.uniform3fv(u.uCol, [1, 1, 1]); gl.uniform1f(u.uCoat, 2); gl.bindVertexArray(this.ink.vao); gl.drawArrays(gl.TRIANGLES, 0, 6); }
}
