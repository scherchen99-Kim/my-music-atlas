/* 형 12/17 '세 시계 중 하나를 모델링해서 라디오 옆에': 빨간 탁상 바늘 시계 — 실제 시각, 초침도 1초마다 똑딱
   몸통·판 윤곽 = 형이 준 시계.svg (양옆이 불룩한 배럴 모양, 폭:높이 = 35.9:28.5)
   단위 m, 원점 = 시계 밑면 가운데, 앞면 = -y, 위 = +z */
import * as G from '../vinyl/gl-util.js';

/* 형 시계.svg 윤곽 (Illustrator, 283×113 판) */
const SVG_D = 'M101.567,46.149H76.641c-1.789,0-3.393-1.114-3.994-2.8c-0.93-2.61-2.076-6.578-2.076-11.69c0-4.929,1.065-9.022,1.976-11.378c0.632-1.636,2.206-2.704,3.959-2.704h25.234c1.724,0,3.284,1.033,3.93,2.631c0.836,2.069,1.982,5.845,1.982,11.451c0,5.964-1.26,9.546-2.142,11.821C104.882,45.101,103.304,46.149,101.567,46.149z';
function svgPts(d, n = 10) { const t = d.match(/[MHVCchvLlz]|-?\d*\.?\d+(?:e-?\d+)?/gi), out = []; let i = 0, c = '', x = 0, y = 0; const num = () => +t[i++];
  while (i < t.length) { if (/[a-z]/i.test(t[i])) c = t[i++]; if (c === 'z' || c === 'Z') break;
    if (c === 'M') { x = num(); y = num(); out.push([x, y]); } else if (c === 'H') { x = num(); out.push([x, y]); } else if (c === 'h') { x += num(); out.push([x, y]); } else if (c === 'V') { y = num(); out.push([x, y]); } else if (c === 'v') { y += num(); out.push([x, y]); }
    else if (c === 'c' || c === 'C') { const r = c === 'c', p = [num(), num(), num(), num(), num(), num()]; const [x1, y1, x2, y2, x3, y3] = r ? [x + p[0], y + p[1], x + p[2], y + p[3], x + p[4], y + p[5]] : p; for (let k = 1; k <= n; k++) { const s = k / n, u = 1 - s; out.push([u * u * u * x + 3 * u * u * s * x1 + 3 * u * s * s * x2 + s * s * s * x3, u * u * u * y + 3 * u * u * s * y1 + 3 * u * s * s * y2 + s * s * s * y3]); } x = x3; y = y3; } else i++; }
  return out; }
/* 윤곽을 폭 W(m) 크기, 가운데 (0, cz), 위가 +로; 반시계 방향, 점마다 바깥 법선 */
/* 형 12/17 '우리 브라운관 안쪽 모양처럼': 초타원 (블렌더 radio-clock-blender.py CRT_N·CRT_AR과 같음) */ const CRT_N = 4.2, CRT_AR = 1.20;
function outline(W, cz) { const a = W / 2, b = W / CRT_AR / 2, n = 160, p = []; for (let k = 0; k < n; k++) { const t = 2 * Math.PI * k / n, c = Math.cos(t), s = Math.sin(t); p.push([a * Math.sign(c) * Math.pow(Math.abs(c), 2 / CRT_N), cz + b * Math.sign(s) * Math.pow(Math.abs(s), 2 / CRT_N)]); } return p.map((q, j) => { const A = p[(j - 1 + n) % n], B = p[(j + 1) % n], tx = B[0] - A[0], ty = B[1] - A[1], L = Math.hypot(tx, ty); return [q[0], q[1], ty / L, -tx / L]; }); }
function outlineSvg(W, cz) { let p = svgPts(SVG_D); const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), mx = (Math.min(...xs) + Math.max(...xs)) / 2, my = (Math.min(...ys) + Math.max(...ys)) / 2, k = W / (Math.max(...xs) - Math.min(...xs));
  p = p.map(([x, y]) => [(x - mx) * k, -(y - my) * k + cz]); p = p.filter((q, j) => j === 0 || Math.hypot(q[0] - p[j - 1][0], q[1] - p[j - 1][1]) > 1e-5); if (Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]) < 1e-5) p.pop();
  let A = 0; for (let j = 0; j < p.length; j++) { const a = p[j], b = p[(j + 1) % p.length]; A += a[0] * b[1] - b[0] * a[1]; } if (A < 0) p.reverse();
  return p.map((q, j) => { const a = p[(j - 1 + p.length) % p.length], b = p[(j + 1) % p.length], tx = b[0] - a[0], ty = b[1] - a[1], L = Math.hypot(tx, ty); return [q[0], q[1], ty / L, -tx / L]; }); }
const inset = (o, d) => o.map(([x, y, nx, ny]) => [x - nx * d, y - ny * d, nx, ny]);
/* 윤곽을 z로 뽑기 (rbox와 같은 방식: 옆벽 + 위 모서리 깎기 + 뚜껑) */
function pbox(o, z0, z1, ch) { const v = [], T = (...q) => { for (const p of q) v.push(...p); }, zc = z1 - ch, k = Math.SQRT1_2; let mx = 0, my = 0; for (const q of o) { mx += q[0] / o.length; my += q[1] / o.length; }
  for (let i = 0; i < o.length; i++) { const a = o[i], b = o[(i + 1) % o.length], ai = [a[0] - a[2] * ch, a[1] - a[3] * ch], bi = [b[0] - b[2] * ch, b[1] - b[3] * ch];
    T([a[0], a[1], z0, a[2], a[3], 0], [b[0], b[1], z0, b[2], b[3], 0], [b[0], b[1], zc, b[2], b[3], 0]); T([a[0], a[1], z0, a[2], a[3], 0], [b[0], b[1], zc, b[2], b[3], 0], [a[0], a[1], zc, a[2], a[3], 0]);
    T([a[0], a[1], zc, a[2] * k, a[3] * k, k], [b[0], b[1], zc, b[2] * k, b[3] * k, k], [bi[0], bi[1], z1, b[2] * k, b[3] * k, k]); T([a[0], a[1], zc, a[2] * k, a[3] * k, k], [bi[0], bi[1], z1, b[2] * k, b[3] * k, k], [ai[0], ai[1], z1, a[2] * k, a[3] * k, k]);
    T([mx, my, z1, 0, 0, 1], [ai[0], ai[1], z1, 0, 0, 1], [bi[0], bi[1], z1, 0, 0, 1]); }
  return new Float32Array(v); }
/* 윤곽 그림(XY)을 앞을 보게: (x, y, z) → (x, -z, y) */
const faceFront = (d) => { const o = new Float32Array(d.length); for (let i = 0; i < d.length; i += 6) { o[i] = d[i]; o[i + 1] = -d[i + 2]; o[i + 2] = d[i + 1]; o[i + 3] = d[i + 3]; o[i + 4] = -d[i + 5]; o[i + 5] = d[i + 4]; } return o; };
const faceBack = (d) => { const o = new Float32Array(d.length); for (let t = 0; t < d.length; t += 18) for (let k = 0; k < 3; k++) { const s = t + [0, 2, 1][k] * 6, i = t + k * 6; o[i] = d[s]; o[i + 1] = d[s + 2]; o[i + 2] = d[s + 1]; o[i + 3] = d[s + 3]; o[i + 4] = d[s + 5]; o[i + 5] = d[s + 4]; } return o; };
function prism(poly, y0, y1) { const v = [], P = (x, y, z, n) => v.push(x, y, z, ...n), n = poly.length;
  for (let i = 1; i < n - 1; i++) { for (const j of [0, i, i + 1]) P(poly[j][0], y0, poly[j][1], [0, -1, 0]); for (const j of [0, i + 1, i]) P(poly[j][0], y1, poly[j][1], [0, 1, 0]); }
  for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, N = [dz / L, 0, -dx / L]; P(a[0], y0, a[1], N); P(b[0], y0, b[1], N); P(b[0], y1, b[1], N); P(a[0], y0, a[1], N); P(b[0], y1, b[1], N); P(a[0], y1, a[1], N); }
  return new Float32Array(v); }
const handPoly = (len, w0, w1, tail) => [[-w0 / 2, -tail], [w0 / 2, -tail], [w1 / 2, len * 0.86], [0, len], [-w1 / 2, len * 0.86]];
const cylY = (r, d0, d1, cz) => faceFront(G.merge([G.cyl(r, r, d0, d1, 32, true), [0, cz, 0]]));

const BW = 0.122, Z0 = 0.007, BH = BW / CRT_AR, CZ = Z0 + BH / 2, D = 0.024, FY = -0.0255; /* FY = 판 앞면 (블렌더 radio-clock-blender.py FACE_Y와 같음) */
export class Clock3D {
  constructor(gl) { const m = (d) => G.mesh(gl, d); this.gl = gl;
    const O = outline(BW, CZ), R = inset(O, 0.0062), Dl = inset(O, 0.0082); this.dial = Dl;
    /* 형 12/17 '블렌더로 곡선 다시': 몸통·크롬 테·판·단추·발 = radio/clock.glb (tools/radio-clock-blender.py), 바늘·인쇄만 여기서 */
    this.g = null; import('../vinyl/glb.js?v=1').then(({ loadGLB }) => loadGLB(new URL('../radio/clock.glb?v=5', import.meta.url).href)).then((parts) => { this.g = parts.map((p) => [p.mat, m(p.data)]); }).catch((e) => console.warn('clock glb', e));
    this.m = {
      hour: m(prism(handPoly(0.021, 0.0048, 0.0016, 0.004), FY - 0.0014, FY - 0.0006)),
      min: m(prism(handPoly(0.030, 0.0036, 0.0011, 0.005), FY - 0.0024, FY - 0.0016)),
      sec: m(prism([[-0.0005, -0.009], [0.0005, -0.009], [0.0003, 0.033], [-0.0003, 0.033]], FY - 0.0032, FY - 0.0027)),
      cap: m(cylY(0.0030, -FY + 0.0004, -FY + 0.0040, CZ)),
    };
    this.ink = null; }
  /* 숫자판 인쇄 (책 인쇄와 같은 얇은 잉크: 흰 글자 → 빨강) — 숫자·눈금도 판 윤곽을 따라 */
  _ink() { const gl = this.gl, Dl = this.dial, xs = Dl.map((q) => q[0]), zs = Dl.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), cw = 1024, ch = Math.round(cw * (z1 - z0) / (x1 - x0)), S = cw / (x1 - x0);
    const c = document.createElement('canvas'); c.width = cw; c.height = ch; const x = c.getContext('2d'); x.fillStyle = '#fff';
    /* 가운데에서 각도 a로 뻗은 선이 판 윤곽과 만나는 거리 (m) */ const ray = (a) => { const dx = Math.sin(a), dz = Math.cos(a); let best = 1; for (let i = 0; i < Dl.length; i++) { const p = Dl[i], q = Dl[(i + 1) % Dl.length], ex = q[0] - p[0], ez = q[1] - p[1], px = p[0], pz = p[1] - CZ, den = dx * ez - dz * ex; if (Math.abs(den) < 1e-12) continue; const t = (px * ez - pz * ex) / den, s = (px * dz - pz * dx) / den; if (t > 0 && s >= 0 && s <= 1) best = Math.min(best, t); } return best; };
    const at = (a, f) => { const r = ray(a) * f; return [(Math.sin(a) * r - x0) * S, (z1 - (CZ + Math.cos(a) * r)) * S]; };
    x.font = '700 ' + Math.round(ch * 0.15) + 'px "Futura", "Avenir Next Condensed", "Arial Narrow", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let h = 1; h <= 12; h++) { const a = h / 12 * Math.PI * 2, [px, py] = at(a, 0.74); x.save(); x.translate(px, py); x.scale(h >= 10 ? 0.84 : 1, 1); x.fillText(String(h), 0, ch * 0.006); x.restore(); }
    for (let i = 0; i < 60; i++) { const [px, py] = at(i / 60 * Math.PI * 2, 0.93); x.beginPath(); x.arc(px, py, i % 5 ? ch * 0.0055 : ch * 0.010, 0, Math.PI * 2); x.fill(); }
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    const y = FY - 0.0002, v = []; for (const [p, uv] of [[[x0, y, z0], [0, 0]], [[x1, y, z0], [1, 0]], [[x1, y, z1], [1, 1]], [[x0, y, z0], [0, 0]], [[x1, y, z1], [1, 1]], [[x0, y, z1], [0, 1]]]) v.push(...p, 0, -1, 0, ...uv);
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([i, k, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, gl.FLOAT, false, 32, o); }); gl.bindVertexArray(null);
    this.ink = { tex: t, vao }; }
  /* 부품 목록에 넣기 — M0 = 시계 놓인 자리. 초침은 1초마다 한 칸 (쉬는 동안에도 화면은 초당 4장 그림) */
  items(items, M0, off) { const m = this.m, t = new Date(), sc = t.getSeconds(), mi = t.getMinutes() + sc / 60, hr = (t.getHours() % 12) + mi / 60, at = (a) => G.chain(M0, G.T(0, 0, CZ), G.Ry(a));
    if (!this.g) return; for (const [mt, me] of this.g) { const nm = mt.name || '', chrome = /Chrome/.test(nm); items.push([me, M0, mt.col.slice(0, 3), chrome ? 0.16 : mt.rough, chrome ? 1 : 0, 0, off, /Olive/.test(nm) ? [0.55, 0.10] : /Face/.test(nm) ? [0.8, 0.04] : /Button/.test(nm) ? [0.6, 0.08] : null]); }   /* 올리브 도장·판 = 광택 코팅 한 겹 */
    items.push(      [m.hour, at(hr / 12 * Math.PI * 2), [0.025, 0.025, 0.027], 0.4, 0, 0, off], [m.min, at(mi / 60 * Math.PI * 2), [0.025, 0.025, 0.027], 0.4, 0, 0, off], [m.sec, at(sc / 60 * Math.PI * 2), [0.42, 0.03, 0.02], 0.4, 0, 0, off], [m.cap, M0, [0.80, 0.80, 0.81], 0.3, 1, 0, off]); }
  drawInk(u, M0) { if (!this.g) return; if (!this.ink) this._ink(); const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.ink.tex); gl.uniformMatrix4fv(u.uM, false, M0); gl.uniform3fv(u.uCol, [0.025, 0.025, 0.027]); /* 형 12/17 '글자는 검은색' */ gl.uniform1f(u.uCoat, 0.95); gl.bindVertexArray(this.ink.vao); gl.drawArrays(gl.TRIANGLES, 0, 6); }
}
