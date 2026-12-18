/* 형 12/18 'cd 옆 시계는 모래시계로, 곡 시간에 맞춘': 곡이 흐르는 만큼 모래가 내려가고, 다음 곡이 되면 뒤집힘. 멈추면 모래도 멈춤, 음악이 없으면 다 내려앉은 채
   구조: CD와 같은 색·재질의 원판 둘(1mm 모따기) · 이음매 없는 얇은 유리 두 방 · 밝은 모래 (부피를 지켜 위가 준 만큼 아래가 쌓임, 위는 가운데가 패고 아래는 봉긋)
   곡 자리 = window.__apTrk { i: 곡 번호, f: 0~1, p: 재생 중 } (listen.js가 매 장 적어 둠). 단위 m, 원점 = 밑면 가운데, 위 = +z */
import * as G from '../vinyl/gl-util.js';
const CT = 0.0060, H = 0.094, M0 = H / 2, HH = M0 - CT + 0.0006, R = 0.0205, RN = 0.0019, WALL = 0.0011, CAPR = 0.0262, FILL = 0.60, SL = 0.52;
/* 유리 안팎 반지름: t = 허리(0) → 뚜껑(1) */
const rg = (t) => { t = Math.min(1, Math.abs(t)); const a = t < 0.60 ? Math.pow((1 - Math.cos(Math.PI * t / 0.60)) / 2, 0.92) : 1 - 0.20 * Math.pow((t - 0.60) / 0.40, 2.2); return RN + (R - RN) * a; };
const ri = (z) => Math.max(0.0009, rg((z - M0) / HH) - WALL);
/* 아래 방 부피표: 뚜껑 쪽 바닥(0)부터 허리까지 */
const N = 160, Zb = CT + 0.0002, dz = (M0 - Zb) / N, VT = [0]; for (let i = 0; i < N; i++) { const r = ri(Zb + (i + 0.5) * dz); VT.push(VT[i] + Math.PI * r * r * dz); }
const V1 = VT[N], zAt = (v) => { v = Math.max(0, Math.min(V1, v)); let a = 0, b = N; while (b - a > 1) { const m = (a + b) >> 1; if (VT[m] <= v) a = m; else b = m; } return Zb + (a + (v - VT[a]) / ((VT[b] - VT[a]) || 1)) * dz; }, vAt = (z) => { const q = Math.max(0, Math.min(N, (z - Zb) / dz)), i = Math.min(N - 1, Math.floor(q)); return VT[i] + (VT[i + 1] - VT[i]) * (q - i); };
const VS = V1 * vAt(Zb + (M0 - Zb) * FILL) / V1;
/* 매끈한 회전체 (점마다 법선을 이어 줌). crease: 꺾인 자리는 점을 두 번 넣음 */
function turn(pts, seg = 56) { const n = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; let x = b[1] - a[1], y = -(b[0] - a[0]); if (i && Math.hypot(p[0] - a[0], p[1] - a[1]) < 1e-9) { x = b[1] - p[1]; y = -(b[0] - p[0]); } else if (i < pts.length - 1 && Math.hypot(p[0] - b[0], p[1] - b[1]) < 1e-9) { x = p[1] - a[1]; y = -(p[0] - a[0]); } const l = Math.hypot(x, y) || 1; return [x / l, y / l]; }), v = [];
  for (let k = 0; k + 1 < pts.length; k++) { const p = pts[k], q = pts[k + 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-9) continue; for (let i = 0; i < seg; i++) { const a = i / seg * 6.2831853, b = (i + 1) / seg * 6.2831853, P = (s, m, w) => [s[0] * Math.cos(w), s[0] * Math.sin(w), s[1], m[0] * Math.cos(w), m[0] * Math.sin(w), m[1]], A = P(p, n[k], a), B = P(p, n[k], b), C = P(q, n[k + 1], b), D = P(q, n[k + 1], a); v.push(...A, ...B, ...C, ...A, ...C, ...D); } } return new Float32Array(v); }
/* 모래 덩이: 아래 방 좌표로 바닥면 zl(가운데 cl만큼 높이 다름) ~ 윗면 zh(가운데 ch), 반지름 한계 rl */
function slab(zl, cl, zh, ch, rl = 1) { const P = [], rr = (z) => Math.min(rl, ri(z)), rL = rr(zl), rH = rr(zh); for (let i = 0; i <= 8; i++) { const t = i / 8; P.push([rL * t, zl + cl * (1 - t)]); } P.push(P[P.length - 1]); const n = Math.max(2, Math.ceil((zh - zl) / 0.0012)); for (let i = 1; i <= n; i++) { const z = zl + (zh - zl) * i / n; P.push([rr(z), z]); } P.push(P[P.length - 1]); for (let i = 7; i >= 0; i--) { const t = i / 8; P.push([rH * t, zh + ch * (1 - Math.pow(t, 1.25))]); } return turn(P, 44); }
const solve = (f, lo, hi) => { for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (f(m) > 0) hi = m; else lo = m; } return (lo + hi) / 2; }, cone = (r, h) => Math.PI * r * r * h * 0.385;   /* 봉긋한 면(1.25제곱)의 부피 */
/* 아래 모래 부피 v → 더미 */
function heap(v) { if (v < 1e-10) return null; const r0 = ri(Zb), vc = cone(r0, r0 * SL); if (v < vc) { const r = Math.cbrt(v / (Math.PI * SL * 0.385)); return { zh: Zb + 0.0001, ch: r * SL, rl: r }; } const z = solve((z) => vAt(z) + cone(ri(z), ri(z) * SL) - v, Zb, M0 - 0.002); return { zh: z, ch: ri(z) * SL, rl: 1 }; }
/* 위 모래 부피 v → 아래 방으로 뒤집어 본 자리: 허리 쪽에서부터 차고, 윗면 가운데가 팸 */
function well(v) { if (v < V1 * 0.0006) return null; const rem = V1 - v, z = solve((z) => -(V1 - vAt(z) - Math.min(cone(ri(z), ri(z) * SL * 0.9), (V1 - vAt(z)) * 0.5) - v), Zb, M0 - 0.0008); return { zl: z, cl: Math.min(ri(z) * SL * 0.9, (M0 - z) * 0.8) }; }
const ease = (t) => t * t * (3 - 2 * t), cl = (x) => Math.max(0, Math.min(1, x));
export class Hourglass3D {
  constructor(gl) { this.gl = gl; const m = (d) => G.mesh(gl, d), c = 0.0010, r = CAPR; this.S = 1; this.foot = [0.0205, 0.0205, 0, 0.016, 0.85];
    const cap = turn([[0, 0], [r - c, 0], [r - c, 0], [r, c], [r, c], [r, CT - c], [r, CT - c], [r - c, CT], [r - c, CT], [0, CT]], 72); this.cap = m(cap);
    const pr = []; for (let i = 0; i <= 72; i++) { const t = -1 + i / 36; pr.push([rg(t), M0 + t * HH]); } this.glass = m(turn(pr, 72));
    this.jet = m(G.cyl(1, 1, 0, 1, 10, false));
    this.sand = [0, 1].map(() => { const vao = gl.createVertexArray(), buf = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); [[0, 0], [1, 12]].forEach(([i, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, o); }); gl.bindVertexArray(null); return { vao, buf, count: 0, k: '' }; });
    this.f = 1; this.i = null; this.fl = 0; this.seen = false; this.t = 0;
    this.pg = G.program(gl, `#version 300 es
in vec3 aP, aN; uniform mat4 uVP, uM; out vec3 p, n; void main(){ vec4 w = uM * vec4(aP, 1.0); p = w.xyz; n = mat3(uM) * aN; gl_Position = uVP * w; }`, `#version 300 es
precision highp float; in vec3 p, n; uniform vec3 uE, uS; uniform float uB; out vec4 o;
void main(){ vec3 V = normalize(uE - p), N = normalize(n); if (dot(N, V) < 0.0) N = -N; float c = dot(N, V), f = 1.0 - c, F = 0.04 + 0.96 * pow(f, 5.0); vec3 L = reflect(-V, N);
  float edge = smoothstep(0.62, 0.97, f), win = smoothstep(0.50, 0.60, dot(L, normalize(vec3(-0.75, -0.50, 0.42)))) * (1.0 - smoothstep(0.90, 0.95, dot(L, normalize(vec3(-0.75, -0.50, 0.42))))) ;
  float strip = smoothstep(0.93, 0.975, dot(L, normalize(vec3(-0.80, -0.48, 0.36)))), sun = pow(max(dot(L, uS), 0.0), 220.0);
  float a = edge * 0.34; vec3 s = vec3(1.0, 0.985, 0.96) * (F * 0.42 + strip * 0.55 + win * 0.05) + vec3(1.0, 0.95, 0.86) * sun * 0.9; s *= uB;
  o = vec4(vec3(0.30, 0.25, 0.22) * a + s, a); }`); }
  _set(k, key, fn) { const s = this.sand[k]; if (s.k === key) return; s.k = key; const d = fn(); s.count = d ? d.length / 6 : 0; if (d) { const gl = this.gl; gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, s.buf); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); } }
  _step() { const now = performance.now(); if (now - this.t < 4) return; const dt = Math.min(0.3, (now - this.t) / 1000); this.t = now; const T = window.__apTrkT || window.__apTrk;
    const i = T ? T.i : null, tf = T ? cl(T.f) : 1; this.p = !!(T && T.p);
    if (!this.seen) { if (T || now - (this.t0 = this.t0 || now) > 2500) { this.seen = true; this.i = i; this.f = tf; } else return; }   /* 들어올 때 이미 재생 중이면 그 자리부터 */
    if (!this.fl && T && this.p && tf < 0.12 && (i !== this.i || this.f - tf > 0.22)) this.fl = 1e-4;   /* 다음 곡·처음부터 다시 = 뒤집기 */
    if (T) this.i = i;
    if (this.fl) { if (this.f < 0.995) this.f = Math.min(1, this.f + dt * 2.6); else { this.f = 1; this.fl += dt / 1.7; if (this.fl >= 1) { this.fl = 0; this.f = 0; } } }
    else this.f += (tf - this.f) * Math.min(1, dt * 3.2); }
  list(M, dev) { this._step(); const K = dev && dev.cap, sc = [0.83, 0.60, 0.34], I = []; let A = M; this.run = false;
    const flat = (z) => { const k = G.ident(); k[5] = -1; k[10] = -1; k[14] = z; return k; };   /* 가로 축으로 180° = 위 방 자리 */
    if (this.fl) { const a = ease(this.fl) * Math.PI, c = Math.cos(a), s = Math.sin(a), lift = Math.max(0, M0 * Math.abs(c) + CAPR * s - M0), Rx = G.ident(); Rx[0] = c; Rx[2] = -s; Rx[8] = s; Rx[10] = c; A = G.chain(M, G.T(0, 0, M0 + lift), Rx, G.T(0, 0, -M0));
      const q = ease(cl((this.fl - 0.46) / 0.36)), b = (V1 - VS) * q, k0 = 1 - cl(this.fl / 0.35), zl = zAt(b), zh = Math.min(M0 - 0.0006, zAt(b + VS)), H0 = heap(VS); this._set(0, 'f' + this.fl.toFixed(3), () => slab(zl + 0.0001, 0, zh + (H0.zh - zh) * k0, H0.ch * k0)); I.push([this.sand[0], A, sc, 1, 0, null]); }
    else { const f = this.f, key = Math.round(f * 900), hp = heap(VS * f), wl = well(VS * (1 - f)); this._set(0, 'h' + key, () => hp && slab(Zb, 0, hp.zh, hp.ch, hp.rl)); this._set(1, 'w' + key, () => wl && slab(wl.zl, wl.cl, M0 - 0.0004, 0));
      if (this.sand[0].count) I.push([this.sand[0], A, sc, 1, 0, null]); if (this.sand[1].count) I.push([this.sand[1], G.chain(A, flat(H)), sc, 1, 0, null]);
      if (this.p && f < 0.997) { const z0 = hp ? hp.zh + hp.ch - 0.0006 : Zb, k = G.ident(), r = 0.00052 * (1 + 0.22 * Math.sin(performance.now() * 0.021)); k[0] = k[5] = r; k[10] = M0 + 0.0012 - z0; k[14] = z0; I.push([this.jet, G.chain(A, k), sc, 1, 0, null]); } }
    const cm = K || [[0.80, 0.80, 0.78], 0.6, 0, null, 0, null]; I.push([this.cap, A, ...cm], [this.cap, G.chain(A, G.T(0, 0, H - CT)), ...cm]);   /* 위아래 = CD 색·재질 그대로 */ this.A = A; return I; }
  /* 유리: 제 프로그램으로 뒷면 먼저, 앞면 나중 — 가장자리는 얇은 선, 왼쪽 창 쪽에 길쭉한 반사 */
  drawInk(u, M, env) { if (!env || !env.cam) return; const gl = this.gl, q = this.pg, was = gl.getParameter(gl.CURRENT_PROGRAM); gl.useProgram(q.p); gl.uniformMatrix4fv(q.u.uVP, false, env.cam.vp); gl.uniformMatrix4fv(q.u.uM, false, this.A || M); gl.uniform3fv(q.u.uE, env.cam.eye); gl.uniform3fv(q.u.uS, env.sun); gl.uniform1f(q.u.uB, env.k);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.bindVertexArray(this.glass.vao); gl.drawArrays(gl.TRIANGLES, 0, this.glass.count); gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null); gl.useProgram(was); }
}
