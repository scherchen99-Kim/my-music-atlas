// Minimal WebGL2 helpers: matrices (column-major), meshes (interleaved position + normal), programs.

export const mul = (a, b) => {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  }
  return o;
};
export const chain = (...m) => m.reduce(mul);
export const ident = () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
export const T = (x, y, z) => { const m = ident(); m[12] = x; m[13] = y; m[14] = z; return m; };
export const Rz = (a) => { const m = ident(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; };
export const Ry = (a) => { const m = ident(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; };
export function perspective(fovy, aspect, near, far) {
  const f = 1 / Math.tan(fovy / 2), m = new Float32Array(16);
  m[0] = f / aspect; m[5] = f; m[10] = (far + near) / (near - far); m[11] = -1; m[14] = 2 * far * near / (near - far);
  return m;
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; };
// returns { m, right, up, fwd } so the same basis can be used for picking rays
export function lookAt(eye, at, upHint = [0, 0, 1]) {
  const f = norm(sub(at, eye)), r = norm(cross(f, upHint)), u = cross(r, f);
  const m = new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0,
    -(r[0] * eye[0] + r[1] * eye[1] + r[2] * eye[2]), -(u[0] * eye[0] + u[1] * eye[1] + u[2] * eye[2]), f[0] * eye[0] + f[1] * eye[1] + f[2] * eye[2], 1]);
  return { m, right: r, up: u, fwd: f };
}

// --- meshes: arrays of [px,py,pz,nx,ny,nz] per vertex, triangles ---
const tri = (v, a, b, c) => { v.push(...a, ...b, ...c); };
// frustum/cylinder about +z from z0 (radius r0) to z1 (radius r1), with caps
export function cyl(r0, r1, z0, z1, seg = 64, caps = true) {
  const v = [], sl = (r0 - r1) / (z1 - z0);
  for (let i = 0; i < seg; i++) {
    const a0 = i / seg * 2 * Math.PI, a1 = (i + 1) / seg * 2 * Math.PI;
    const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
    const n0 = norm([c0, s0, sl]), n1 = norm([c1, s1, sl]);
    const A = [r0 * c0, r0 * s0, z0, ...n0], B = [r0 * c1, r0 * s1, z0, ...n1], C = [r1 * c1, r1 * s1, z1, ...n1], D = [r1 * c0, r1 * s0, z1, ...n0];
    tri(v, A, B, C); tri(v, A, C, D);
    if (caps) {
      tri(v, [0, 0, z1, 0, 0, 1], [r1 * c0, r1 * s0, z1, 0, 0, 1], [r1 * c1, r1 * s1, z1, 0, 0, 1]);
      tri(v, [0, 0, z0, 0, 0, -1], [r0 * c1, r0 * s1, z0, 0, 0, -1], [r0 * c0, r0 * s0, z0, 0, 0, -1]);
    }
  }
  return new Float32Array(v);
}
// same, but along +x (for tubes)
export function cylX(r, x0, x1, seg = 24) {
  const v = cyl(r, r, x0, x1, seg);
  for (let i = 0; i < v.length; i += 3) { const x = v[i], y = v[i + 1], z = v[i + 2]; v[i] = z; v[i + 1] = x; v[i + 2] = y; }
  return v;
}
export function box(x0, y0, z0, x1, y1, z1) {
  const v = [], q = (a, b, c, d, n) => { tri(v, [...a, ...n], [...b, ...n], [...c, ...n]); tri(v, [...a, ...n], [...c, ...n], [...d, ...n]); };
  q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]);
  q([x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [x0, y0, z0], [0, 0, -1]);
  q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0]);
  q([x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [0, 1, 0]);
  q([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [1, 0, 0]);
  q([x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [-1, 0, 0]);
  return new Float32Array(v);
}
// flat annulus in the z=0 plane as a polar grid (so it can be warped in the vertex shader)
export function annulus(r0, r1, nr = 48, na = 160) {
  const v = [], P = (i, j) => { const r = r0 + (r1 - r0) * i / nr, a = j / na * 2 * Math.PI; return [r * Math.cos(a), r * Math.sin(a), 0, 0, 0, 1]; };
  for (let i = 0; i < nr; i++) for (let j = 0; j < na; j++) { tri(v, P(i, j), P(i + 1, j), P(i + 1, j + 1)); tri(v, P(i, j), P(i + 1, j + 1), P(i, j + 1)); }
  return new Float32Array(v);
}

export function mesh(gl, data) {
  const vao = gl.createVertexArray(), buf = gl.createBuffer();
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
  gl.bindVertexArray(null);
  return { vao, count: data.length / 6 };
}
/* 윈도우(Direct3D)는 계산식 하나 번역에 몇 초~수십 초 → 한꺼번에 뒤에서 번역시키고(warm), 처음 그릴 때 마무리 (형 12/20 '윈도우 PC 검은 창') */
const raw = (gl, vs, fs) => { const p = gl.createProgram(); for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, gl.__d3 ? src.replace('precision highp float;', '#define D3D\nprecision highp float;') : src); gl.compileShader(s); gl.attachShader(p, s); } gl.bindAttribLocation(p, 0, 'aP'); gl.bindAttribLocation(p, 1, 'aN'); gl.linkProgram(p); return p; };
const later = (gl, p, vs, fs) => { let r = null; const go = () => p || (p = raw(gl, vs, fs)), f = () => r || (r = done(gl, go())); if (!p) { (gl.__lz = gl.__lz || new Map()).set(vs + fs, { go, p: () => p, d: () => r }); if (fs.length < 24000 || !gl.__d3) line(gl, go); } /* 형 12/21 윈도우 '뒤로 가니 까만 화면, 다른 창도 안 됨': 안 보는 기기의 큰 계산식까지 뒤에서 번역시키면 크롬이 그걸 다 끝낼 때까지 통째로 멈춤 → 윈도우에선 그 기기를 누를 때만 번역 */ return { get p() { return f().p; }, get u() { return f().u; } }; };
/* 나머지 기기 것은 첫 그림이 뜨고 4초 뒤부터 하나씩 (한꺼번에 시키면 첫 그림이 그 뒤로 밀려 25초쯤 멈춤). 그 전에 쓰이면 그때 바로 */
const line = (gl, go) => { if (gl.__ln) { gl.__ln.push(go); return; } const L = gl.__ln = [go]; let cur = null, t0 = 0; const h = setInterval(() => { if (gl.isContextLost()) { clearInterval(h); return; } if (!document.documentElement.classList.contains('gl1') || document.getElementById('apveil') || document.getElementById('apwarm')) return; const n = performance.now(); if (!t0) t0 = n; if (n - t0 < 4000 || (cur && !gl.getProgramParameter(cur, 0x91B1))) return; if (!L.length) { clearInterval(h); gl.__ln = null; return; } cur = L.shift()(); }, 400); };
export const slowGL = (gl) => { try { if (!gl.getExtension('KHR_parallel_shader_compile')) return false; if (/[?&]lite=1/.test(location.search)) return gl.__lite = true; if (/[?&]warm=1/.test(location.search)) return true; const e = gl.getExtension('WEBGL_debug_renderer_info'); gl.__d3 = /Direct3D|D3D1/i.test(String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER))); if (gl.__d3 && !/[?&]nolite=1/.test(location.search)) gl.__lite = true; return gl.__d3;   /* lite=1: 맥에서 가벼운 판 시험, nolite=1: 윈도우에서 끄기 */ /* __d3: 횟수를 숨긴 반복문은 윈도우에서만 — Mac·아이폰(Metal)에선 그림이 5배 느려짐 (12/21) */ } catch (e) { return false; } };
/* 이 기기에 필요한 계산식이 아직이면 번역을 시키고 끝나는 약속을 돌려줌. 다 됐으면 null */
export function need(gl, list) { const M = gl.__lz; if (!gl.__d3 || !M) return null; const w = list.map(([v, f]) => M.get(v + f)).filter((x) => x && !x.d()).map((x) => x.go()).filter((p) => !gl.getProgramParameter(p, 0x91B1)); if (!w.length) return null; return new Promise((ok) => { const t = () => { if (gl.isContextLost() || w.every((p) => gl.getProgramParameter(p, 0x91B1))) ok(); else setTimeout(t, 60); }; setTimeout(t, 60); }); }
/* 형 12/22 '윈도우 첫 로딩 줄이기': 큰 계산식은 먼저 가벼운 판(그림자·반사·드문 조명 뺌, 빛 계산 단순)으로 그리고, 첫 그림이 뜨면 진짜 판을 뒤에서 번역해 다 되면 바꿔 끼움. 윈도우 시험: 라디오 15.6→1.6초, 공통 14→6.8초 (design_versions/winload-1222) */
const LITE_R = [["void preL(vec3 P, vec3 N) { gQs = shadowX(P, N); gQa = ampVisX(P, N); gQl = lampVisX(P, N); if (uDay.w > 0.0) gQg = goboX(P); if (uLsK.w > 0.0 && N.z > 0.86) gQr = roomShX(uLsT, uLsV, uLsK, P, N); }", "void preL(vec3 P, vec3 N) { gQs = 1.0; gQa = vec2(uAmpL.w > 0.0 ? 1.0 : 0.0); }"], ["vec3 env(vec3 r, float rough) {", "vec3 env(vec3 r, float rough) { return vec3(0.010, 0.010, 0.013) + 0.022 * smoothstep(-0.3, 0.7, r.z) + 7.0 / (1.0 + 7.0 * rough * rough) * softbox(r, L1, vec3(1.0, 0.0, 0.0), vec2(0.55, 0.30), 0.02 + 0.9 * rough) * vec3(1.0, 0.95, 0.88); }\nvec3 envX(vec3 r, float rough) {"], ['if (uScrB.y > 0.0 && P.y < uScrB.z - 0.0005) {', 'if (false) {'], ['if (dD > 0.0) for (int gi = 0; gi < 3; gi++)', 'if (false) for (int gi = 0; gi < 3; gi++)'], ["vec3 shade(vec3 P, vec3 N, vec3 alb, float rough, float metal, float ao) {", "vec3 shade(vec3 P, vec3 N, vec3 alb, float rough, float metal, float ao) { if (uToon > 0.5) return toonShade(P, N, alb * mix(1.0, 0.07, metal), ao); vec3 V = normalize(uEye - P), F0 = mix(vec3(0.04), alb, metal), diff = alb * (1.0 - metal); float nv = max(dot(N, V), 0.0), dD = uDay.w; vec3 LK = dD > 0.0 ? dayL(P) : L1; vec3 c = brdf(N, V, LK, F0, diff, rough) * mix(KEYC, SUNC, dD) * (dD > 0.0 ? 1.0 : mix(pool(P), 1.0, gFlat)) + brdf(N, V, L3, F0, diff, rough) * RIMC * roomK() * (1.0 - dD) * ao; if (dD > 0.0) c += diff * ao * dD * mix(vec3(1.0), vec3(0.30, 0.36, 0.50), min(uDark * 1.18, 1.0)); vec3 F = F0 + (max(vec3(1.0 - rough), F0) - F0) * pow(1.0 - nv, 5.0); vec3 res = c + env(reflect(-V, N), rough) * F * ao + diff * 0.015 * ao; if (gAmb > 0.0) res += diff * mix(vec3(0.030, 0.030, 0.034), vec3(0.16, 0.16, 0.17), smoothstep(-0.6, 1.0, N.z)) * gAmb * ao; vec3 warm = ampLight(P, N, V, F0, diff, rough) + lampLight(P, N, V, F0, diff, rough) * gLmpK; return res * dimK() * gRoomK + warm; }\nvec3 shadeX(vec3 P, vec3 N, vec3 alb, float rough, float metal, float ao) {"]];
const liteOf = (fs) => (LITE_R.every(([a]) => fs.includes(a)) ? LITE_R.reduce((x, [a, b]) => x.replace(a, b), fs) : null);
/* 형 12/22 '음반 바꾸니 또 읽네, 한 번 읽으면 끝 아닌가': 음반을 바꾸면 화면을 새로 열어 매번 가벼운 판부터 다시 → 진짜 판을 한 번 다 번역한 적이 있으면(브라우저가 번역본을 보관) 처음부터 진짜 판도 같이 시키고, 3초 안에 되면 가벼운 판 없이 바로 진짜 판 */
const fpOf = (f) => { let h = 0; for (let i = 0; i < f.length; i += 7) h = (h * 31 + f.charCodeAt(i)) | 0; return f.length + ':' + h; };
const fullKnown = () => { try { return JSON.parse(localStorage.getItem('apGLfull') || '[]'); } catch (e) { return []; } };
const fullSave = (fs) => { try { const k = fpOf(fs), l = fullKnown().filter((x) => x !== k); l.push(k); localStorage.setItem('apGLfull', JSON.stringify(l.slice(-12))); } catch (e) {} };
const liteProxy = (gl, L, vs, fs) => { let lr = null, fr = L.ready ? done(gl, L.full) : null; if (fr) return { get p() { return fr.p; }, get u() { return fr.u; } }; const lite = () => lr || (lr = done(gl, L.lp)), hold = +(new URLSearchParams(location.search).get('litehold') || 0);
  const h = setInterval(() => { if (gl.isContextLost()) { clearInterval(h); return; } if (!L.full) { if ((window.__apOK || 0) > 30 || (L.t0 = L.t0 || (document.documentElement.classList.contains('gl1') && performance.now())) && performance.now() - L.t0 > 15000) L.full = raw(gl, vs, fs); return; }   /* 진짜 판 번역은 첫 그림이 30장쯤 매끄럽게 나온 뒤 시작 (첫 화면이 먼저 부드럽게) */ if (performance.now() < hold || !gl.getProgramParameter(L.full, 0x91B1)) return; fr = done(gl, L.full); clearInterval(h); fullSave(fs); window.__apLiteN = (window.__apLiteN || 0) + 1; }, 100);   /* 바꿔 끼우기는 그림 사이(타이머)에서만 → 한 장 안에서 섞이지 않음 */
  return { get p() { return (fr || lite()).p; }, get u() { return (fr || lite()).u; } }; };
export function warm(gl, first) { const E = [], C = gl.__pc = new Map(), LT = gl.__lt = new Map(), go = ([v, f]) => { const lf = gl.__lite && f.length > 24000 ? liteOf(f) : null; if (lf) { const lp = raw(gl, v, lf), L = { lp, full: null }; if (fullKnown().includes(fpOf(f))) { L.full = raw(gl, v, f); E.push(L); } LT.set(v + f, L); C.set(v + f, null); return lp; } const p = raw(gl, v, f); C.set(v + f, p); return p; }, K = 0x91B1; let w = first.map(go);   /* 지금 볼 기기 것만 먼저. 나머지는 각 기기를 만들 때(화면이 뜬 뒤) 뒤에서 번역 — 같이 시키면 서로 늦어짐 (윈도우 시험: 45초) */
  return new Promise((ok) => { let t1 = 0; const t = () => { w = w.filter((p) => !gl.isContextLost() && !gl.getProgramParameter(p, K)); if (w.length) { setTimeout(t, 40); return; } t1 = t1 || performance.now(); for (const L of E) if (!L.ready && !gl.isContextLost() && gl.getProgramParameter(L.full, K)) L.ready = 1; if (E.some((L) => !L.ready) && performance.now() - t1 < 3000) { setTimeout(t, 40); return; } window.__apFullN = E.filter((L) => L.ready).length; ok(); }; t(); }); }   /* 진짜 판이 보관돼 있으면 3초까지 더 기다려 바로 진짜 판으로 */
export function program(gl, vs, fs) {
  if (gl.__pc) { const k = vs + fs, q = gl.__pc.get(k), L = gl.__lt && gl.__lt.get(k); gl.__pc.delete(k); if (L) { gl.__lt.delete(k); return liteProxy(gl, L, vs, fs); } return later(gl, q, vs, fs); }
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) + '\n' + src.split('\n').map((l, i) => `${i + 1}: ${l}`).join('\n'));
    gl.attachShader(p, s);
  }
  gl.bindAttribLocation(p, 0, 'aP'); gl.bindAttribLocation(p, 1, 'aN');
  gl.linkProgram(p); return done(gl, p);
}
function done(gl, p) {
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error((gl.getAttachedShaders(p) || []).map((s) => gl.getShaderInfoLog(s)).join(' ') + gl.getProgramInfoLog(p));
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const name = gl.getActiveUniform(p, i).name.replace(/\[0\]$/, ''); u[name] = gl.getUniformLocation(p, name); }
  if (u.uLeaf || u.uGran) { const c = gl.getParameter(gl.CURRENT_PROGRAM); gl.useProgram(p); if (u.uLeaf) gl.uniform1i(u.uLeaf, 14); if (u.uGran) gl.uniform1i(u.uGran, 15); gl.useProgram(c); }   /* 잎·돌 그림 자리 고정 (형 12/19) */
  return { p, u };
}

// ---------- extra builders for the detailed deck ----------
export function ortho(l, r, b, t, n, f) {
  const m = new Float32Array(16);
  m[0] = 2 / (r - l); m[5] = 2 / (t - b); m[10] = -2 / (f - n);
  m[12] = -(r + l) / (r - l); m[13] = -(t + b) / (t - b); m[14] = -(f + n) / (f - n); m[15] = 1;
  return m;
}
// surface of revolution about +z. pts = [[r, z], ...] ordered bottom-centre -> out -> up -> in, flat per segment
export function lathe(pts, seg = 72) {
  const v = [];
  for (let k = 0; k + 1 < pts.length; k++) {
    const [r0, z0] = pts[k], [r1, z1] = pts[k + 1], l = Math.hypot(r1 - r0, z1 - z0) || 1, nr = (z1 - z0) / l, nz = -(r1 - r0) / l;
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * 2 * Math.PI, a1 = (i + 1) / seg * 2 * Math.PI, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const A = [r0 * c0, r0 * s0, z0, nr * c0, nr * s0, nz], B = [r0 * c1, r0 * s1, z0, nr * c1, nr * s1, nz];
      const C = [r1 * c1, r1 * s1, z1, nr * c1, nr * s1, nz], D = [r1 * c0, r1 * s0, z1, nr * c0, nr * s0, nz];
      tri(v, A, B, C); tri(v, A, C, D);
    }
  }
  return new Float32Array(v);
}
// re-axis a z-axis mesh so its axis is +x
export function alongX(v) {
  for (let i = 0; i < v.length; i += 3) { const x = v[i], y = v[i + 1], z = v[i + 2]; v[i] = z; v[i + 1] = x; v[i + 2] = y; }
  return v;
}
// round tube swept along a polyline of [x, y, z] points
export function tube(path, r, seg = 16) {
  const v = [], rings = [];
  for (let i = 0; i < path.length; i++) {
    const p = path[i], a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)];
    const t = norm(sub(b, a)), n = norm(cross([0, 0, 1], t)), bn = cross(t, n), ring = [];
    for (let j = 0; j <= seg; j++) {
      const an = j / seg * 2 * Math.PI, c = Math.cos(an), s = Math.sin(an), d = [n[0] * c + bn[0] * s, n[1] * c + bn[1] * s, n[2] * c + bn[2] * s];
      ring.push([p[0] + r * d[0], p[1] + r * d[1], p[2] + r * d[2], d[0], d[1], d[2]]);
    }
    rings.push(ring);
  }
  for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < seg; j++) {
    tri(v, rings[i][j], rings[i + 1][j], rings[i + 1][j + 1]); tri(v, rings[i][j], rings[i + 1][j + 1], rings[i][j + 1]);
  }
  return new Float32Array(v);
}
export function bezier(p0, p1, p2, p3, n = 28) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
    out.push([0, 1, 2].map((k) => a * p0[k] + b * p1[k] + c * p2[k] + d * p3[k]));
  }
  return out;
}
// rounded-rectangle slab with a chamfered top edge
export function rbox(x0, y0, x1, y1, z0, z1, rad = 0.004, ch = 0.001, n = 6) {
  const o = [], v = [];
  for (const [cx, cy, a0] of [[x1 - rad, y1 - rad, 0], [x0 + rad, y1 - rad, 0.5], [x0 + rad, y0 + rad, 1], [x1 - rad, y0 + rad, 1.5]]) {
    for (let i = 0; i <= n; i++) { const a = (a0 + 0.5 * i / n) * Math.PI, c = Math.cos(a), s = Math.sin(a); o.push([cx + rad * c, cy + rad * s, c, s]); }
  }
  const zc = z1 - ch, k = Math.SQRT1_2, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  for (let i = 0; i < o.length; i++) {
    const a = o[i], b = o[(i + 1) % o.length];
    const ai = [a[0] - a[2] * ch, a[1] - a[3] * ch], bi = [b[0] - b[2] * ch, b[1] - b[3] * ch];
    tri(v, [a[0], a[1], z0, a[2], a[3], 0], [b[0], b[1], z0, b[2], b[3], 0], [b[0], b[1], zc, b[2], b[3], 0]);
    tri(v, [a[0], a[1], z0, a[2], a[3], 0], [b[0], b[1], zc, b[2], b[3], 0], [a[0], a[1], zc, a[2], a[3], 0]);
    tri(v, [a[0], a[1], zc, a[2] * k, a[3] * k, k], [b[0], b[1], zc, b[2] * k, b[3] * k, k], [bi[0], bi[1], z1, b[2] * k, b[3] * k, k]);
    tri(v, [a[0], a[1], zc, a[2] * k, a[3] * k, k], [bi[0], bi[1], z1, b[2] * k, b[3] * k, k], [ai[0], ai[1], z1, a[2] * k, a[3] * k, k]);
    tri(v, [mx, my, z1, 0, 0, 1], [ai[0], ai[1], z1, 0, 0, 1], [bi[0], bi[1], z1, 0, 0, 1]);
  }
  return new Float32Array(v);
}
// concatenate meshes, optionally offsetting each: merge([data, [dx, dy, dz]], ...)
export function merge(...parts) {
  const items = parts.map((p) => (Array.isArray(p) ? p : [p, [0, 0, 0]]));
  const out = new Float32Array(items.reduce((a, [d]) => a + d.length, 0));
  let o = 0;
  for (const [d, off] of items) {
    for (let i = 0; i < d.length; i += 6) { out[o++] = d[i] + off[0]; out[o++] = d[i + 1] + off[1]; out[o++] = d[i + 2] + off[2]; out[o++] = d[i + 3]; out[o++] = d[i + 4]; out[o++] = d[i + 5]; }
  }
  return out;
}
