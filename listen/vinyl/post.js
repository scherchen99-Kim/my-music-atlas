/* 스피커 단자·바나나 플러그 (형 12/12 '안 보인다고 대충'): 실제 구조, 앰프·스피커·TAPE 2가 같은 부품. z축 = 판에서 바깥쪽, 단위 m */
const turn = (pts, seg = 40) => {   /* 깎은 쇠: 완만한 곳은 매끈하게, 꺾인 모서리는 또렷하게 */
  const fn = []; for (let k = 0; k + 1 < pts.length; k++) { const dr = pts[k + 1][0] - pts[k][0], dz = pts[k + 1][1] - pts[k][1], l = Math.hypot(dr, dz) || 1; fn.push([dz / l, -dr / l]); }
  const nm = (k, j) => { const a = fn[k], b = fn[j]; if (!b || a[0] * b[0] + a[1] * b[1] < 0.8) return a; const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y); return [x / l, y / l]; }, o = [];
  for (let k = 0; k + 1 < pts.length; k++) { const n0 = nm(k, k - 1), n1 = nm(k, k + 1); for (let i = 0; i < seg; i++) { const V = (p, n, t) => { const a = t / seg * 2 * Math.PI, c = Math.cos(a), q = Math.sin(a); return [p[0] * c, p[0] * q, p[1], n[0] * c, n[0] * q, n[1]]; }, A = V(pts[k], n0, i), B = V(pts[k], n0, i + 1), C = V(pts[k + 1], n1, i + 1), D = V(pts[k + 1], n1, i); o.push(...A, ...B, ...C, ...A, ...C, ...D); } }
  return new Float32Array(o); };
const fluted = (R, z0, z1, N, d) => { const o = [], seg = N * 6, rr = (a) => R - d * (0.5 - 0.5 * Math.cos(a * N)), P = (a) => { const e = 1e-3, p = [rr(a) * Math.cos(a), rr(a) * Math.sin(a)], q0 = [rr(a - e) * Math.cos(a - e), rr(a - e) * Math.sin(a - e)], q1 = [rr(a + e) * Math.cos(a + e), rr(a + e) * Math.sin(a + e)], tx = q1[0] - q0[0], ty = q1[1] - q0[1], l = Math.hypot(tx, ty); return [p, [ty / l, -tx / l]]; };   /* 손으로 돌리는 홈 */
  for (let i = 0; i < seg; i++) { const [p, n] = P(i / seg * 2 * Math.PI), [q, m] = P((i + 1) / seg * 2 * Math.PI), A = [...p, z0, ...n, 0], B = [...q, z0, ...m, 0], C = [...q, z1, ...m, 0], D = [...p, z1, ...n, 0]; o.push(...A, ...B, ...C, ...A, ...C, ...D); } return new Float32Array(o); };
export const POST_END = 0.0180, PLUG_LEN = 0.0330;
export const bindPost = () => ({   /* 절연 받침(색) · 나사 기둥 · 홈 파인 금도금 손잡이 · 색 고리 · 바나나 구멍 */
  ins: [turn([[0.0078, 0], [0.0078, 0.0022], [0.0072, 0.0028], [0.0050, 0.0028]], 48), turn([[0.0070, 0.0152], [0.0071, 0.0156], [0.0071, 0.0168], [0.0067, 0.0172]], 48)],
  gold: [turn([[0.0062, 0.0028], [0.0062, 0.0036], [0.0058, 0.0040], [0.0033, 0.0040], [0.0033, 0.0062]], 40), turn([[0.0033, 0.0062], [0.0062, 0.0062], [0.0068, 0.0068]], 48), fluted(0.0071, 0.0068, 0.0146, 20, 0.0006), turn([[0.0068, 0.0146], [0.0062, 0.0152], [0.0062, 0.0153]], 48), turn([[0.0066, 0.0172], [0.0062, 0.0178], [0.0056, POST_END], [0.0026, POST_END], [0.0023, 0.0176], [0.0023, 0.0130]], 48)],
  hole: [turn([[0.0023, 0.0132], [0, 0.0132]], 20)] });
export const bananaPlug = () => ({   /* 원점 = 단자 끝 면. 핀은 구멍 속, 몸통은 단자에 거의 맞닿음 */
  gold: [turn([[0.0020, -0.0046], [0.0020, 0.0010]], 20), turn([[0.0020, 0.0008], [0.0040, 0.0008], [0.0045, 0.0013], [0.0045, 0.0028], [0.0042, 0.0031]], 36)],
  body: [turn([[0.0042, 0.0030], [0.0048, 0.0030], [0.0052, 0.0035], [0.0052, 0.0062], [0.0049, 0.0065], [0.0049, 0.0070], [0.0052, 0.0073], [0.0052, 0.0086], [0.0049, 0.0089], [0.0049, 0.0094], [0.0052, 0.0097], [0.0052, 0.0208], [0.0047, 0.0214], [0.0041, 0.0214]], 44)],
  blk: [turn([[0.0041, 0.0210], [0.0049, 0.0217], [0.0049, 0.0280], [0.0047, 0.0325], [0.0044, 0.0336], [0.0038, 0.0336]], 36), ...[0.0128, 0.0172].map((z) => { const d = turn([[0.0011, 0.00522], [0.0011, 0.00518], [0, 0.00518]], 12), o = new Float32Array(d.length); for (let i = 0; i < d.length; i += 6) { o[i] = d[i]; o[i + 1] = -d[i + 2]; o[i + 2] = d[i + 1] + z; o[i + 3] = d[i + 3]; o[i + 4] = -d[i + 5]; o[i + 5] = d[i + 4]; } return o; })] });   /* 수축 튜브 꼬리 + 선 조이는 나사 자리 둘 */

/* RCA 플러그 (형 12/12 '내 오디오 뒷편 사진'): 금도금 물림쇠 → 긴 무광 금속 통 → 채널 색 고리 → 고정 나사. 원점 = 판, RCA_LEN = 선이 나오는 곳 */
export const RCA_LEN = 0.0460, SPK_R = 0.0040, RCA_R = 0.0036;
export const rcaPlug = () => ({
  gold: [turn([[0.0046, 0.0040], [0.0052, 0.0043], [0.0052, 0.0088], [0.0047, 0.0094], [0.0047, 0.0102]], 40)],
  body: [turn([[0.0046, 0.0100], [0.0053, 0.0100], [0.0056, 0.0104], [0.0056, 0.0382]], 48), turn([[0.0056, 0.0400], [0.0056, 0.0456], [0.0053, RCA_LEN], [0.0037, RCA_LEN], [0.0037, 0.0440]], 48)],
  ring: [turn([[0.0056, 0.0382], [0.00545, 0.0383], [0.00545, 0.0399], [0.0056, 0.0400]], 48)],
  blk: [(() => { const d = turn([[0.0012, 0.00566], [0.0012, 0.00560], [0, 0.00560]], 14), o = new Float32Array(d.length); for (let i = 0; i < d.length; i += 6) { o[i] = d[i]; o[i + 1] = -d[i + 2]; o[i + 2] = d[i + 1] + 0.0430; o[i + 3] = d[i + 3]; o[i + 4] = -d[i + 5]; o[i + 5] = d[i + 4]; } return o; })()] });
/* 엮은 선: 실제 엮음처럼 무늬가 선을 따라 감기도록 둘레·길이 좌표를 함께 담음. N = 한 방향 가닥 수(짝수) */
export function braided(gl, list) { const v = [], SEG = 20;
  for (const [P, r, N] of list) { const n = P.length, R = []; let L = 0;
    for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l], h = Math.hypot(t[0], t[1]) || 1, s = [-t[1] / h, t[0] / h, 0], u = [-t[2] * s[1], t[2] * s[0], t[0] * s[1] - t[1] * s[0]];
      if (i) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]); const ring = [];
      for (let j = 0; j <= SEG; j++) { const q = j / SEG * 2 * Math.PI, c = Math.cos(q), d = Math.sin(q), m = [s[0] * c + u[0] * d, s[1] * c + u[1] * d, u[2] * d]; ring.push([P[i][0] + r * m[0], P[i][1] + r * m[1], P[i][2] + r * m[2], ...m, j / SEG * N, 1 + L / (2 * Math.PI * r) * N]); } R.push(ring); }
    for (let i = 0; i + 1 < n; i++) for (let j = 0; j < SEG; j++) v.push(...R[i][j], ...R[i + 1][j], ...R[i + 1][j + 1], ...R[i][j], ...R[i + 1][j + 1], ...R[i][j + 1]); }
  const vao = gl.createVertexArray(), buf = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
  [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([k, c, o]) => { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, c, gl.FLOAT, false, 32, o); }); gl.bindVertexArray(null); return { vao, count: v.length / 8 }; }
