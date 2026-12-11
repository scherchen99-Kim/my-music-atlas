/* GLB 읽기 (형 12/12 진공관 앰프: 아리 모델 → Blender 다듬기 → 우리 장면).
   glTF(위 +Y, 앞 +Z) → 우리 좌표(위 +z, 앞 −y): (x, y, z) = (gx, −gz, gy).
   돌려주는 것: [{ name, mat, data }] — data = 정점마다 [x, y, z, nx, ny, nz] 삼각형 목록 (G.mesh 형식), mat = glTF 재질 이름·색·거칠기·금속·발광·투명 */
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
const I4 = () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
function trs(n) {
  if (n.matrix) return new Float32Array(n.matrix);
  const [tx, ty, tz] = n.translation || [0, 0, 0], [qx, qy, qz, qw] = n.rotation || [0, 0, 0, 1], [sx, sy, sz] = n.scale || [1, 1, 1];
  const x2 = qx + qx, y2 = qy + qy, z2 = qz + qz, xx = qx * x2, xy = qx * y2, xz = qx * z2, yy = qy * y2, yz = qy * z2, zz = qz * z2, wx = qw * x2, wy = qw * y2, wz = qw * z2;
  return new Float32Array([(1 - (yy + zz)) * sx, (xy + wz) * sx, (xz - wy) * sx, 0, (xy - wz) * sy, (1 - (xx + zz)) * sy, (yz + wx) * sy, 0, (xz + wy) * sz, (yz - wx) * sz, (1 - (xx + yy)) * sz, 0, tx, ty, tz, 1]);
}
export async function loadGLB(url) {
  const buf = await (await fetch(url)).arrayBuffer(), dv = new DataView(buf);
  const jl = dv.getUint32(12, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl)));
  const bin = 20 + jl + 8;
  const acc = (i) => { const a = J.accessors[i], bv = J.bufferViews[a.bufferView], n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], off = bin + (bv.byteOffset || 0) + (a.byteOffset || 0), st = bv.byteStride;
    const T = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array }[a.componentType], sz = T.BYTES_PER_ELEMENT;
    if (!st || st === n * sz) return [new T(buf.slice(off, off + a.count * n * sz)), n];
    const o = new T(a.count * n); for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) o[i * n + k] = new T(buf.slice(off + i * st + k * sz, off + i * st + (k + 1) * sz))[0]; return [o, n]; };
  const out = [];
  const walk = (ni, P) => { const n = J.nodes[ni], W = mul(P, trs(n));
    if (n.mesh != null) for (const pr of J.meshes[n.mesh].primitives) {
      const [pos] = acc(pr.attributes.POSITION), nrm = pr.attributes.NORMAL != null ? acc(pr.attributes.NORMAL)[0] : null, idx = pr.indices != null ? acc(pr.indices)[0] : null;
      const cnt = idx ? idx.length : pos.length / 3, d = new Float32Array(cnt * 6);
      const tp = (i) => { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; return [W[0] * x + W[4] * y + W[8] * z + W[12], W[1] * x + W[5] * y + W[9] * z + W[13], W[2] * x + W[6] * y + W[10] * z + W[14]]; };
      const tn = (i) => { const x = nrm[i * 3], y = nrm[i * 3 + 1], z = nrm[i * 3 + 2]; const v = [W[0] * x + W[4] * y + W[8] * z, W[1] * x + W[5] * y + W[9] * z, W[2] * x + W[6] * y + W[10] * z], l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
      for (let t = 0; t < cnt; t += 3) { const ii = [0, 1, 2].map((k) => (idx ? idx[t + k] : t + k)), p = ii.map(tp);
        let fn = null; if (!nrm) { const a = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]], b = [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]], c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...c) || 1; fn = [c[0] / l, c[1] / l, c[2] / l]; }
        for (let k = 0; k < 3; k++) { const q = p[k], nn = fn || tn(ii[k]), o = (t + k) * 6; d[o] = q[0]; d[o + 1] = -q[2]; d[o + 2] = q[1]; d[o + 3] = nn[0]; d[o + 4] = -nn[2]; d[o + 5] = nn[1]; } }
      const M = pr.material != null ? J.materials[pr.material] : {}, pb = M.pbrMetallicRoughness || {};
      out.push({ name: n.name || '', mat: { name: M.name || '', col: (pb.baseColorFactor || [0.8, 0.8, 0.8, 1]), rough: pb.roughnessFactor == null ? 0.5 : pb.roughnessFactor, metal: pb.metallicFactor == null ? 0 : pb.metallicFactor, emis: M.emissiveFactor || [0, 0, 0], blend: M.alphaMode === 'BLEND' }, data: d }); }
    for (const c of n.children || []) walk(c, W); };
  for (const r of J.scenes[J.scene || 0].nodes) walk(r, I4());
  return out;
}
/* 같은 무리끼리 하나로 합침 (그리는 횟수 줄이기) */
export function mergeData(list) { let n = 0; for (const p of list) n += p.data.length; const o = new Float32Array(n); let k = 0; for (const p of list) { o.set(p.data, k); k += p.data.length; } return o; }
