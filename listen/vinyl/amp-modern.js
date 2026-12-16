// 요즘 앰프 (형 2026-12-13 '앰프도 옛날 느낌 나는 거 말고 다른 장르 사람들이 많이 쓰는 거'): 검정 알루미늄 통짜 · 글자 화면 하나 · 큰 볼륨 하나.
// 미터·나무·작은 손잡이 없음. 특정 제품을 따르지 않은 우리 모양, 상표 없음. 자리·뒷면 단자·선은 다른 앰프와 같음 (폭 26cm, 뒷면 y = 0.180)
import * as G from './gl-util.js';
const FY = -0.1800, TOP = 0.0880, BOT = 0.0110, DW = [-0.0760, 0.0330, 0.0300, 0.0680], VOL = [0.0800, 0.0505], VR = 0.0230, PW = [-0.1060, 0.0590], HP = [-0.1060, 0.0350];
const FS = `#version 300 es
precision highp float; in vec3 vP, vN, vO; out vec4 o; uniform sampler2D uTex; uniform vec4 uRc, uNd; uniform float uK;
void main() { vec2 uv = (vO.xy - uRc.xy) / (uRc.zw - uRc.xy); vec4 t = texture(uTex, uv); o = vec4(t.rgb * uK, t.a); }`;
const fy = (d, x = 0, z = 0, y = FY) => { const o = new Float32Array(d.length); for (let i = 0; i < d.length; i += 6) { o[i] = d[i] + x; o[i + 1] = -d[i + 2] + y; o[i + 2] = d[i + 1] + z; o[i + 3] = d[i + 3]; o[i + 4] = -d[i + 5]; o[i + 5] = d[i + 4]; } return o; };   /* z축(앞으로 튀어나옴) → -y */
export class ModernAmp {
  constructor(gl, VS) { this.gl = gl; this.p = G.program(gl, VS, FS); const m = (...l) => G.mesh(gl, G.merge(...l));
    const slots = []; for (let r = 0; r < 2; r++) for (let i = 0; i < 22; i++) { const x = -0.1029 + i * 0.0098, y = r ? 0.088 : 0.016; slots.push(G.rbox(x - 0.0012, y, x + 0.0012, y + 0.058, TOP - 0.0009, TOP - 0.0007, 0.0012, 0.0001)); }   /* 윗판 뒤쪽 가는 바람구멍 */
    const zS = TOP - 0.0060, zT = TOP - 0.0010, SW = 0.0012, skin = [G.rbox(-0.1300, FY + 0.0010, 0.1300, 0.016, zS, zT, 0.0045, 0.0012), G.rbox(-0.1300, 0.146, 0.1300, 0.1796, zS, zT, 0.0045, 0.0012), G.rbox(-0.1300, 0.074 - 0.0004, 0.1300, 0.088 + 0.0004, zS, zT, 0.0003, 0.0006)], slotB = [];
    for (const sx of [-1, 1]) skin.push(G.rbox(sx < 0 ? -0.1300 : 0.1041, 0.010, sx < 0 ? -0.1041 : 0.1300, 0.152, zS, zT, 0.0003, 0.0006));   /* 좌우 테두리 */
    for (const y of [0.016, 0.088]) { slotB.push(G.box(-0.1045, y - 0.0002, TOP - 0.0042, 0.1045, y + 0.0582, TOP - 0.0039)); for (let i = 0; i < 21; i++) { const x0 = -0.1029 + i * 0.0098 + SW, x1 = -0.1029 + (i + 1) * 0.0098 - SW; skin.push(G.rbox(x0, y - 0.0004, x1, y + 0.0584, zS, zT, 0.0003, 0.0005)); } }   /* 구멍 사이 살 (모서리 살짝 눌림) + 구멍 바닥 어둡게 */
    const knurl = []; for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, x = Math.cos(a) * VR, z = Math.sin(a) * VR; knurl.push(fy(G.box(-0.00035, -0.00035, 0.0075, 0.00035, 0.00035, 0.0215), VOL[0] + x, VOL[1] + z)); }   /* 볼륨 옆면 잔 홈 */
    this.m = {
      body: m(G.rbox(-0.1300, FY + 0.0010, 0.1300, 0.1796, BOT, TOP - 0.0040, 0.0045, 0.0012), ...skin),   /* 형 12/16 '위 구멍 인쇄한 것 같아, 밝으니 뽀록': 윗판을 진짜로 뚫음 — 몸통은 3mm 낮추고, 윗판(3mm)을 구멍 사이 살·테두리 조각으로 다시 쌓음 */
      slot: m(...slotB),
      face: m(fy(G.rbox(-0.1300, BOT + 0.0004, 0.1300, TOP - 0.0004, 0, 0.0070, 0.0045, 0.0012))),   /* 앞판: 7mm 통 알루미늄 (형 12/13 검정 헤어라인) */
      wood: m(G.box(-0.1296, FY + 0.0012, BOT - 0.0004, 0.1296, 0.1790, BOT + 0.0010)),   /* 밑판 (다른 앰프의 'wood' 자리 — 검정 맞춤 묶음에 같이 들어감) */
      glass: m(fy(G.rbox(DW[0] - 0.0030, DW[1] - 0.0030, DW[2] + 0.0030, DW[3] + 0.0030, 0.0068, 0.0074, 0.0016, 0.0003))),   /* 화면 유리 */
      vol: m(fy(G.lathe([[0, 0.0230], [VR - 0.0016, 0.0230], [VR, 0.0216], [VR, 0.0080], [VR - 0.0010, 0.0070], [0, 0.0070]].reverse(), 96), VOL[0], VOL[1])),
      knurl: m(...knurl),
      vring: m(fy(G.lathe([[VR + 0.0026, 0.0070], [VR + 0.0026, 0.0076], [VR + 0.0008, 0.0076], [VR + 0.0008, 0.0070]], 96), VOL[0], VOL[1])),   /* 볼륨 둘레 은색 띠 (앞판을 깎아 낸 자리) */
      vdot: m(fy(G.lathe([[0.0011, 0.0231], [0, 0.0231]], 20), VOL[0], VOL[1] + VR - 0.0040)),
      pw: m(fy(G.lathe([[0, 0.0098], [0.0040, 0.0098], [0.0046, 0.0092], [0.0046, 0.0070]].reverse(), 40), PW[0], PW[1])),
      pring: m(fy(G.lathe([[0.0056, 0.0075], [0.0047, 0.0075]], 48), PW[0], PW[1])),   /* 전원 둘레 불빛 */
      hp: m(fy(G.lathe([[0.0040, 0.0070], [0.0040, 0.0076], [0.0018, 0.0076], [0.0018, 0.0060], [0, 0.0060]], 32), HP[0], HP[1])),
      feet: m(...[[-0.105, -0.150], [0.105, -0.150], [-0.105, 0.150], [0.105, 0.150]].map(([x, y]) => { const d = G.cyl(0.0140, 0.0140, 0, BOT, 32); for (let i = 0; i < d.length; i += 6) { d[i] += x; d[i + 1] += y; } return d; })),
    };
    const quad = (x0, z0, x1, z1) => G.mesh(gl, new Float32Array([[x0, z0], [x1, z0], [x1, z1], [x0, z0], [x1, z1], [x0, z1]].flatMap(([x, z]) => [x, z, 0, 0, 0, 1])));
    const mkTex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.bindTexture(gl.TEXTURE_2D, null); return t; };
    this.up = (t, c) => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8); gl.bindTexture(gl.TEXTURE_2D, null); };
    const font = (x, mm, ppm, w = 400, sp = 0.16) => { x.font = w + ' ' + (mm * ppm).toFixed(1) + 'px "Helvetica Neue", Helvetica, Pretendard, sans-serif'; try { x.letterSpacing = (mm * ppm * sp).toFixed(1) + 'px'; } catch (e) {} x.textAlign = 'center'; x.textBaseline = 'middle'; };
    this.font = font;
    /* 화면: 검은 바탕에 흰 글자 — 볼륨 숫자가 크게, 아래 가는 막대 (볼륨이 바뀔 때만 다시 그림) */
    this.dR = DW; this.dM = quad(...DW); this.dT = mkTex(); this.dC = document.createElement('canvas'); this.dC.width = Math.round((DW[2] - DW[0]) * 9000); this.dC.height = Math.round((DW[3] - DW[1]) * 9000); this._dv = -1;
    /* 앞판 인쇄 */
    this.fR = [-0.130, BOT, 0.130, TOP]; this.fM = quad(...this.fR); this.fT = mkTex();
    { const c = document.createElement('canvas'), P = 9000; c.width = Math.round(0.260 * P); c.height = Math.round((TOP - BOT) * P); const x = c.getContext('2d'), X = (v) => (v + 0.130) * P, Z = (v) => c.height - (v - BOT) * P;
      x.fillStyle = 'rgba(235,235,235,0.85)'; font(x, 0.0019, P, 500); x.fillText('POWER', X(PW[0]), Z(PW[1] - 0.0090)); x.fillText('PHONES', X(HP[0]), Z(HP[1] - 0.0075)); x.fillText('VOLUME', X(VOL[0]), Z(VOL[1] - VR - 0.0062));
      this.up(this.fT, c); }
    /* 뒷면 인쇄 (뒤에서 볼 때 왼쪽 = +x) */
    this.rR = [-0.120, 0.014, 0.120, 0.086]; this.rM = quad(...this.rR); this.rT = mkTex();
    { const c = document.createElement('canvas'), P = 9000; c.width = Math.round(0.240 * P); c.height = Math.round(0.072 * P); const x = c.getContext('2d'), X = (v) => (0.120 - v) * P, Z = (v) => c.height - (v - 0.014) * P;
      x.fillStyle = 'rgba(225,225,225,0.9)'; font(x, 0.0023, P, 500); for (const [a, s] of [[0.0775, 'R'], [-0.0775, 'L']]) { x.fillText('+', X(a + 0.0125), Z(0.0555)); x.fillText('−', X(a - 0.0125), Z(0.0555)); x.fillText('SPEAKER ' + s, X(a), Z(0.0650)); } x.fillText('INPUT', X(-0.037), Z(0.0650)); x.fillText('1', X(-0.028), Z(0.0592)); x.fillText('2', X(-0.046), Z(0.0592)); x.fillText('AC IN', X(0), Z(0.0592)); x.fillText('INTEGRATED AMPLIFIER', X(0), Z(0.0775)); font(x, 0.0020, P, 400); x.fillText('AC 220V ~ 60Hz', X(0), Z(0.0725));
      this.up(this.rT, c); }
  }
  _disp() { if (this._dv === 1) return; this._dv = 1;   /* 형 12/13 '볼륨 조정 안 되는 게 너무 도드라짐, 분위기만': 숫자·막대 빼고 글자 하나만 은은하게 */
    const c = this.dC, x = c.getContext('2d'), w = c.width, h = c.height, P = 9000; x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,255,255,0.62)'; this.font(x, 0.0042, P, 400, 0.30); x.fillText('STREAMING', w * 0.5, h * 0.52);
    this.up(this.dT, c); }
  items(A, st, g, vol, Ry) { const m = this.m, o = [0, 0, 0], K = [0.020, 0.020, 0.021], VK = G.chain(A, G.T(VOL[0], 0, VOL[1]), Ry(-2.4 + vol * 4.8), G.T(-VOL[0], 0, -VOL[1])); this._v = vol;
    const L = [[m.body, A, K, 0.50, 0.25, 0, o, [0.15, 0.9]], [m.slot, A, [0.002, 0.002, 0.002], 0.95, 0, 0, o, null], [m.feet, A, [0.012, 0.012, 0.012], 0.8, 0, 0, o, null], [m.wood, A, [0.012, 0.012, 0.013], 0.8, 0, 0, o, null],
      [m.face, A, [0.024, 0.024, 0.025], 0.40, 0.35, 6 /* 헤어라인 */, [0.0006 * g, 0.0006 * g, 0.0007 * g] /* 화면 불빛이 앞판에 살짝 */, [0.15, 0.9]], [m.glass, A, [0.004, 0.004, 0.005], 0.12, 0, 0, o, [0.9, 0.6]],
      [m.vring, A, [0.030, 0.030, 0.032], 0.35, 0.6, 0, o, [0.25, 1.0]] /* 은색 띠도 검정 (형 12/13) */, [m.hp, A, [0.022, 0.022, 0.024], 0.45, 0.6, 0, o, [0.2, 0.9]], [m.pw, A, [0.022, 0.022, 0.024], 0.45, 0.4, 0, o, [0.2, 0.9]], [m.pring, A, [0.3, 0.3, 0.3], 0.4, 0, 0, [1.1 * g, 1.1 * g, 1.15 * g], null],
      [m.vol, VK, [0.026, 0.026, 0.028], 0.38, 0.6, 0, o, [0.25, 1.2]], [m.knurl, VK, [0.016, 0.016, 0.017], 0.5, 0.5, 0, o, [0.2, 1.0]], [m.vdot, VK, [0.5, 0.5, 0.5], 0.4, 0, 0, [0.9 * g + 0.02, 0.9 * g + 0.02, 0.92 * g + 0.02], null]]; if (window.__lpDay) for (const it of L) if (it[2] && Math.max(...it[2]) < 0.05) { it[2] = it[2].map((v) => v * 0.35); it[4] = it[4] * 0.35; }   /* 형 12/16 '앰프 LP 기기처럼 블랙': 낮 햇빛에 금속 반사로 회색·샴페인처럼 뜸 → 검은 부분은 더 검고 덜 비치게 */ return L; }
  /* 화면·인쇄: 몸통을 다 그린 뒤 얹음 */
  draw(A, vp, g) { const gl = this.gl, u = this.p.u, R = (y, sx = 1) => { const q = G.ident(); q[0] = sx; q[5] = 0; q[6] = 1; q[9] = -1; q[10] = 0; q[13] = y; return G.chain(A, q); };
    this._disp();
    gl.useProgram(this.p.p); gl.uniformMatrix4fv(u.uVP, false, vp); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u.uTex, 0); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    const go = (me, t, M, rc, k) => { gl.uniformMatrix4fv(u.uM, false, M); gl.uniform4f(u.uRc, rc[0], rc[1], rc[2], rc[3]); gl.uniform1f(u.uK, k); if (u.uNd) gl.uniform4f(u.uNd, 0, 0, 0, 0); gl.bindTexture(gl.TEXTURE_2D, t); gl.bindVertexArray(me.vao); gl.drawArrays(gl.TRIANGLES, 0, me.count); };
    go(this.fM, this.fT, R(FY - 0.00705), this.fR, 1);
    go(this.dM, this.dT, R(FY - 0.00745), this.dR, 0.04 + 0.96 * g);
    go(this.rM, this.rT, R(0.1800, -1), this.rR, 0.75);
    gl.bindTexture(gl.TEXTURE_2D, null); gl.depthMask(true); gl.disable(gl.BLEND); }
}
