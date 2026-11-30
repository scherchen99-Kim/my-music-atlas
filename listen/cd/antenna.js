// 빼는 안테나 (형 2026-11-30): 마디가 빠져나오고(ext 0..1) 밑동 관절에서 좌우로 기울어짐(ay). 라디오 두 대가 같이 씀.
// 보는 재미용 — 수신·소리는 바뀌지 않음.
import * as G from '../vinyl/gl-util.js';

// 마디 메시들: segs = 마디 반지름들(굵은 것부터), L = 마디 길이, z0 = 관절 위 시작 높이, tip = 끝 공 반지름
export function antMeshes(gl, segs, L, z0, tip) {
  const m = (d) => G.mesh(gl, d);
  return { L, z0, n: segs.length, tipR: tip,
    segs: segs.map((r) => m(G.lathe([[0, 0], [r + 0.0004, 0], [r + 0.0004, 0.0025], [r, 0.003], [r, L], [0, L]], 24))),
    tip: m(G.lathe(Array.from({ length: 9 }, (_, i) => { const a = Math.PI * i / 8; return [tip * Math.sin(Math.max(a, 0.001)), tip - tip * Math.cos(a)]; }), 20)) };
}
const step = (A, ext) => ext * (A.L - 0.004);            // 마디끼리 4mm 겹침
export function antTipZ(A, ext) { return A.z0 + step(A, ext) * (A.n - 1) + A.L; }
// 그릴 것들: M = 관절에서 막대가 뻗는 방향(로컬 +z) 변환
export function antItems(A, M, ext, col, ro, me, off) {
  const it = A.segs.map((s, i) => [s, G.chain(M, G.T(0, 0, A.z0 + step(A, ext) * i)), col, ro, me, 0, off]);
  it.push([A.tip, G.chain(M, G.T(0, 0, antTipZ(A, ext))), col, ro, me, 0, off]); return it;
}
// 막대 밑동·끝의 세계 좌표 (누르기 판정·끌기용)
export function antSeg(A, M, ext) { const P = (z) => [M[8] * z + M[12], M[9] * z + M[13], M[10] * z + M[14]]; return [P(A.z0), P(antTipZ(A, ext) + A.tipR)]; }
