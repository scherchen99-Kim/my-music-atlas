// 형 12/16 'TV는 고정, 방은 아리가 실제 인테리어처럼': 각도가 고정이라 방은 아리 사진 한 장(tv/room/), TV만 3D로 그 위에 얹음.
// 사진은 화면 높이에 맞춤(3D 카메라와 같은 방식) — 화면이 사진보다 넓으면 가로로 꽉 채움. TV 밑에는 부드러운 그림자 한 줄.
export class TvPhoto {
  constructor(gl, src) { this.gl = gl; this.ready = false; this.src = src; }
  _init() { if (this.p !== undefined) return; const gl = this.gl; this.p = null;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.warn('tvphoto', gl.getShaderInfoLog(o)); return o; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, '#version 300 es\nout vec2 vP; void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); vP = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; in vec2 vP; uniform sampler2D uT; uniform vec4 uMap; uniform vec4 uSh; uniform float uShK; uniform vec4 uK0; uniform vec4 uK1; uniform vec2 uKa; uniform float uAr; out vec4 o; vec3 tx(vec2 q){ return texture(uT, clamp(q, vec2(0.001), vec2(0.999))).rgb; } vec3 knob(vec3 c, vec2 uv, vec4 K, float a){ if (K.z <= 0.0) return c; vec2 d = (uv - K.xy) * vec2(uAr, 1.0); float L = length(d); if (L > K.z * 1.05) return c; if (K.w < 0.5) { float m = 1.0 - smoothstep(K.z * 0.82, K.z, L); vec2 p = vec2(d.x, -d.y); float cs = cos(-a), sn = sin(-a); vec2 r = vec2(cs * p.x - sn * p.y, sn * p.x + cs * p.y); vec2 q = K.xy + vec2(r.x, -r.y) / vec2(uAr, 1.0); return mix(c, tx(q), m); } vec2 dp = vec2(-sin(a), -cos(a)) * K.z * 0.66; float e = 1.0 - smoothstep(K.z * 0.09, K.z * 0.16, length(d - dp)); return c * (1.0 - 0.6 * e); } void main(){ vec2 uv = vec2(0.5 + (vP.x - 0.5) * uMap.x - uMap.z, 0.5 - (vP.y - 0.5) * uMap.y + uMap.w); vec3 c = tx(uv); c = knob(c, uv, uK0, uKa.x); c = knob(c, uv, uK1, uKa.y); vec2 d = (vP - uSh.xy) / uSh.zw; float s = exp(-dot(d, d) * 2.2) * step(uSh.y - uSh.w * 0.25, vP.y); o = vec4(c * (1.0 - uShK * s), 1.0); }'));
    gl.linkProgram(pr); this.p = pr; this.u = {}; for (const k of ['uT', 'uMap', 'uSh', 'uShK', 'uK0', 'uK1', 'uKa', 'uAr']) this.u[k] = gl.getUniformLocation(pr, k); this.vao = gl.createVertexArray();
    const img = new Image(); img.onload = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); this.tex = t; this.ar = img.naturalWidth / img.naturalHeight; this.ready = true; };
    img.src = this.src; }
  ok() { this._init(); return this.ready; }
  /* cam.vp로 TV 밑면 양 끝(a, b: 세계 좌표)을 화면에 찍어 그 아래 그림자. fit = [크기, 좌우, 위아래] */
  draw(cam, w, h, a, b, fit) { if (!this.ok()) return false; const gl = this.gl, F = window.__tvPh || fit || [1, 0, 0], k = F[0];
    const sa = w / h, mx = sa / this.ar / k, my = 1 / k, fx = mx > 1 ? 1 / mx : 1;
    const pj = (q) => { const v = cam.vp, X = v[0] * q[0] + v[4] * q[1] + v[8] * q[2] + v[12], Y = v[1] * q[0] + v[5] * q[1] + v[9] * q[2] + v[13], W = v[3] * q[0] + v[7] * q[1] + v[11] * q[2] + v[15]; return [(X / W) * 0.5 + 0.5, (Y / W) * 0.5 + 0.5]; };
    const A = pj(a), B = pj(b);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.useProgram(this.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.uniform1i(this.u.uT, 0);
    this.map = [mx * fx, my * fx, F[1], F[2]];
    gl.uniform4f(this.u.uMap, mx * fx, my * fx, F[1], F[2]); gl.uniform4f(this.u.uSh, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, Math.abs(B[0] - A[0]) * 0.6, window.__tvShH ?? 0.012); gl.uniform1f(this.u.uShK, window.__tvShK ?? 0.55); const N = this.kn || [], k0 = N[0] || [0, 0, 0, 0, 0], k1 = N[1] || [0, 0, 0, 0, 0]; gl.uniform4f(this.u.uK0, k0[0], k0[1], k0[2], k0[3]); gl.uniform4f(this.u.uK1, k1[0], k1[1], k1[2], k1[3]); gl.uniform2f(this.u.uKa, k0[4], k1[4]); gl.uniform1f(this.u.uAr, this.ar);   /* 형 12/16 '채널부분만 우리가': 사진 속 다이얼 [u, v, 반지름(세로 비율), 0=돌림/1=점만, 각도] */
    gl.bindVertexArray(this.vao); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); return true; }
  /* 사진 속 자리(u, v: 0~1, 위에서 아래) → 화면 CSS 좌표. 사진 TV의 화면 네 모서리에 영상을 얹을 때 */
  toCss(u, v, r) { const M = this.map; if (!M) return null; const px = 0.5 + (u - 0.5 + M[2]) / M[0], py = 0.5 - (v - 0.5 - M[3]) / M[1]; return [r.left + px * r.width, r.top + (1 - py) * r.height]; }
}
