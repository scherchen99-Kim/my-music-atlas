// 일반 인티앰프 (형 2026-12-12 '앰프도 일반 인티 앰프랑 바꿀 수 있게'): 은색 헤어라인 앞판 · 나무 옆판 · 불 켜진 미터 둘 · 큰 볼륨. 특정 제품을 따르지 않은 우리 모양, 상표 없음.
// 자리·뒷면 단자·선은 진공관 앰프와 같음 (폭 26cm, 뒷면 y = 0.180). 좌표는 앰프 자리 기준: 앞 = -y, 바닥 = z 0
import * as G from './gl-util.js';
const FY = -0.1800, TOP = 0.0980, BOT = 0.0110, VU = [[-0.0530, 0.0700], [0.0030, 0.0700]], VW = 0.0255, VH = 0.0165, WIN = [-0.0815, 0.0505, 0.0315, 0.0895], VOL = [0.0820, 0.0560], VR = 0.0225;
const KN = [[-0.0660, 'BASS'], [-0.0380, 'TREBLE'], [-0.0100, 'BALANCE'], [0.0180, 'SOURCE']], KZ = 0.0355, KR = 0.0068, PW = [-0.1020, 0.0700], HP = [-0.1020, 0.0355];
const FS = `#version 300 es
precision highp float; in vec3 vP, vN, vO; out vec4 o; uniform sampler2D uTex; uniform vec4 uRc, uNd; uniform float uK;
void main() { vec2 uv = (vO.xy - uRc.xy) / (uRc.zw - uRc.xy); vec4 t = texture(uTex, uv); vec3 c = t.rgb;
  if (uNd.w > 0.0) { vec2 d = vO.xy - uNd.xy, n = vec2(sin(uNd.z), cos(uNd.z)); float a = dot(d, n), w = abs(d.x * n.y - d.y * n.x), f = fwidth(w) + 1e-6;
    c = mix(c, vec3(0.06, 0.03, 0.02), (1.0 - smoothstep(0.00022, 0.00022 + 1.5 * f, w)) * step(0.0, a) * step(a, uNd.w)); }
  o = vec4(c * uK, t.a); }`;
const fy = (d, x = 0, z = 0, y = FY) => { const o = new Float32Array(d.length); for (let i = 0; i < d.length; i += 6) { o[i] = d[i] + x; o[i + 1] = -d[i + 2] + y; o[i + 2] = d[i + 1] + z; o[i + 3] = d[i + 3]; o[i + 4] = -d[i + 5]; o[i + 5] = d[i + 4]; } return o; };   /* z축(앞으로 튀어나옴) → -y */
const knob = (r, h, e = 0.0007) => G.lathe([[0, h], [r - e, h], [r, h - e], [r, 0.0012], [r - 0.0008, 0.0008], [r - 0.0008, 0]].reverse().map((p) => p), 72);
export class SolidAmp {
  constructor(gl, VS) { this.gl = gl; this.p = G.program(gl, VS, FS); const m = (...l) => G.mesh(gl, G.merge(...l));
    const slots = []; for (let r = 0; r < 2; r++) for (let i = 0; i < 15; i++) { const x = -0.098 + i * 0.014, y = r ? 0.070 : -0.020; slots.push(G.rbox(x - 0.0018, y, x + 0.0018, y + 0.066, TOP - 0.0009, TOP - 0.0007, 0.0018, 0.0001)); }
    this.m = {
      body: m(G.box(-0.1215, FY, BOT, 0.1215, 0.1796, TOP - 0.0010)),
      slot: m(...slots),
      wood: m(G.rbox(-0.1300, FY + 0.0005, -0.1215, 0.1796, BOT - 0.0015, TOP + 0.0010, 0.0012, 0.0010), G.rbox(0.1215, FY + 0.0005, 0.1300, 0.1796, BOT - 0.0015, TOP + 0.0010, 0.0012, 0.0010)),
      face: m(fy(G.rbox(-0.1212, BOT, 0.1212, TOP, 0, 0.0060, 0.0014, 0.0007))),
      win: m(fy(G.rbox(WIN[0], WIN[1], WIN[2], WIN[3], 0.0050, 0.0066, 0.0016, 0.0005))),
      knob: m(...KN.map(([x]) => fy(knob(KR, 0.0175), x, KZ)), fy(G.lathe([[0.0046, 0.0060], [0.0046, 0.0086], [0.0040, 0.0090], [0, 0.0090]], 40), PW[0], PW[1]), fy(G.lathe([[0.0052, 0.0060], [0.0052, 0.0070], [0.0046, 0.0074], [0.0032, 0.0074]], 40), HP[0], HP[1])),
      ring: m(...KN.map(([x]) => fy(G.lathe([[KR + 0.0012, 0.0060], [KR + 0.0012, 0.0066], [0, 0.0066]], 48), x, KZ)), fy(G.lathe([[VR + 0.0018, 0.0060], [VR + 0.0018, 0.0068], [0, 0.0068]], 80), VOL[0], VOL[1]), fy(G.lathe([[0.0056, 0.0060], [0.0056, 0.0064], [0, 0.0064]], 40), PW[0], PW[1]), fy(G.lathe([[0.0033, 0.0065], [0, 0.0065]], 24), HP[0], HP[1])),
      mark: m(...KN.map(([x]) => fy(G.box(-0.0004, 0.0022, 0.0174, 0.0004, KR - 0.0008, 0.01765), x, KZ))),
      vol: m(fy(knob(VR, 0.0240, 0.0012), VOL[0], VOL[1])), vmark: m(fy(G.box(-0.0006, VR * 0.52, 0.0239, 0.0006, VR - 0.0022, 0.02418), VOL[0], VOL[1])),
      led: m(fy(G.lathe([[0.0011, 0.0060], [0.0011, 0.0066], [0, 0.0069]], 20), PW[0], PW[1] + 0.0120)),
      feet: m(...[[-0.098, -0.145], [0.098, -0.145], [-0.098, 0.145], [0.098, 0.145]].map(([x, y]) => { const d = G.cyl(0.0125, 0.0125, 0, BOT, 32); for (let i = 0; i < d.length; i += 6) { d[i] += x; d[i + 1] += y; } return d; })),
    };
    const quad = (x0, z0, x1, z1) => G.mesh(gl, new Float32Array([[x0, z0], [x1, z0], [x1, z1], [x0, z0], [x1, z1], [x0, z1]].flatMap(([x, z]) => [x, z, 0, 0, 0, 1])));
    const tex = (w, h, ppm, draw) => { const c = document.createElement('canvas'); c.width = Math.round(w * ppm); c.height = Math.round(h * ppm); const x = c.getContext('2d'); draw(x, c.width, c.height, ppm); const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8); gl.bindTexture(gl.TEXTURE_2D, null); return t; };
    const font = (x, mm, ppm, w = 400) => { x.font = w + ' ' + (mm * ppm).toFixed(1) + 'px "Helvetica Neue", Helvetica, Pretendard, sans-serif'; try { x.letterSpacing = (mm * ppm * 0.16).toFixed(1) + 'px'; } catch (e) {} x.textAlign = 'center'; x.textBaseline = 'middle'; };
    /* 미터 눈금판 (두 장 같은 그림) — 전구가 위에서 비춰 위가 밝음 */
    this.piv = -0.0150; this.A0 = 0.80;
    this.vuT = tex(VW * 2, VH * 2, 16000, (x, w, h, P) => { const g = x.createRadialGradient(w / 2, h * 0.15, 0, w / 2, h * 0.30, w * 0.62); g.addColorStop(0, '#ffe9b4'); g.addColorStop(0.55, '#f8cd80'); g.addColorStop(1, '#c98436'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2 - this.piv * P, R = 0.0232 * P, S = [['20', 0], ['10', 0.22], ['7', 0.34], ['5', 0.45], ['3', 0.57], ['0', 0.72], ['3', 1]], an = (v) => -Math.PI / 2 + (v * 2 - 1) * this.A0;
      x.lineWidth = 0.00022 * P; x.strokeStyle = '#2a1608'; x.beginPath(); x.arc(cx, cy, R, an(0), an(0.72)); x.stroke(); x.strokeStyle = '#b3200c'; x.lineWidth = 0.00060 * P; x.beginPath(); x.arc(cx, cy, R, an(0.72), an(1)); x.stroke();
      for (const [s, v] of S) { const a = an(v), red = v > 0.72 || (v === 0.72 && s === '0'), c = Math.cos(a), q = Math.sin(a); x.strokeStyle = x.fillStyle = red ? '#b3200c' : '#2a1608'; x.lineWidth = 0.00026 * P; x.beginPath(); x.moveTo(cx + c * R, cy + q * R); x.lineTo(cx + c * (R + 0.0015 * P), cy + q * (R + 0.0015 * P)); x.stroke(); font(x, 0.0020, P, 500); x.letterSpacing = '0px'; x.fillText(s, cx + c * (R + 0.0032 * P), cy + q * (R + 0.0032 * P)); }
      x.fillStyle = '#2a1608'; font(x, 0.0030, P, 500); x.fillText('VU', cx, h * 0.66); });
    this.vuM = VU.map(([x, z]) => quad(x - VW, z - VH, x + VW, z + VH));
    /* 앞판 인쇄 */
    this.fR = [-0.120, 0.012, 0.120, 0.097]; this.fM = quad(...this.fR);
    this.fT = tex(0.240, 0.085, 11000, (x, w, h, P) => { const X = (v) => (v + 0.120) * P, Z = (v) => h - (v - 0.012) * P; x.fillStyle = 'rgba(228,228,228,0.90)'; font(x, 0.0021, P, 500); for (const [k, s] of KN) x.fillText(s, X(k), Z(0.0195)); x.fillText('VOLUME', X(VOL[0]), Z(0.0195)); x.fillText('POWER', X(PW[0]), Z(PW[1] - 0.0105)); x.fillText('PHONES', X(HP[0]), Z(0.0195));
      x.strokeStyle = 'rgba(228,228,228,0.75)'; x.lineWidth = 0.00025 * P; for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 - 2.4 + i * 0.48, r = (VR + 0.0030) * P; x.beginPath(); x.moveTo(X(VOL[0]) + Math.cos(a) * r, Z(VOL[1]) + Math.sin(a) * r); x.lineTo(X(VOL[0]) + Math.cos(a) * (r + 0.0016 * P), Z(VOL[1]) + Math.sin(a) * (r + 0.0016 * P)); x.stroke(); }
      for (const [k] of KN) for (let i = 0; i <= 4; i++) { const a = -Math.PI / 2 - 2.0 + i, r = (KR + 0.0022) * P; x.beginPath(); x.arc(X(k) + Math.cos(a) * r, Z(KZ) + Math.sin(a) * r, 0.00026 * P, 0, 7); x.fill(); } });
    /* 뒷면 인쇄 (뒤에서 볼 때 왼쪽 = +x) */
    this.rR = [-0.120, 0.014, 0.120, 0.096]; this.rM = quad(...this.rR);
    this.rT = tex(0.240, 0.082, 9000, (x, w, h, P) => { const X = (v) => (0.120 - v) * P, Z = (v) => h - (v - 0.014) * P; x.fillStyle = 'rgba(225,225,225,0.9)'; font(x, 0.0023, P, 500); for (const [a, s] of [[0.0775, 'R'], [-0.0775, 'L']]) { x.fillText('+', X(a + 0.0125), Z(0.0555)); x.fillText('−', X(a - 0.0125), Z(0.0555)); x.fillText('SPEAKER ' + s, X(a), Z(0.0650)); } x.fillText('INPUT', X(-0.037), Z(0.0650)); x.fillText('1', X(-0.028), Z(0.0592)); x.fillText('2', X(-0.046), Z(0.0592)); x.fillText('AC IN', X(0), Z(0.0592)); x.fillText('INTEGRATED AMPLIFIER', X(0), Z(0.0840)); font(x, 0.0020, P, 400); x.fillText('AC 220V ~ 60Hz', X(0), Z(0.0785)); });
  }
  items(A, st, g, vol, Ry) { const m = this.m, o = [0, 0, 0], SIL = [0.72, 0.72, 0.73], KB = [0.026, 0.026, 0.028], VK = G.chain(A, G.T(VOL[0], 0, VOL[1]), Ry(-2.4 + vol * 4.8), G.T(-VOL[0], 0, -VOL[1]));
    const L = [[m.body, A, [0.020, 0.020, 0.021], 0.55, 0, 0, o, [0.1, 0.8]], [m.slot, A, [0.002, 0.002, 0.002], 0.95, 0, 0, o, null], [m.feet, A, [0.012, 0.012, 0.012], 0.8, 0, 0, o, null], [m.wood, A, [0.018, 0.018, 0.019], 0.50, 0, 0, o, [0.1, 0.8]] /* 옆판: 나무 → 검정 (형 12/13 '나무 색깔이 너무 튄다, 앞면 옆면 윗면 모두 검은색') 옛 값 [0.36, 0.18, 0.085], 0.45, 0, 12, o, [0.4, 0.6] */,
      [m.face, A, [0.024, 0.024, 0.025], 0.42, 0.30, 6 /* 헤어라인 */, [0.0010 * g, 0.0009 * g, 0.0007 * g] /* 미터 불빛이 앞판에 번짐 */, [0.1, 0.8]] /* 앞판: 은색(SIL, 0.34, 0.45, 번짐 0.026) → 검정, 글씨는 흰색 */, [m.win, A, [0.006, 0.006, 0.007], 0.2, 0, 0, o, [0.6, 0.5]], [m.ring, A, [0.020, 0.020, 0.021], 0.6, 0, 0, o, null],
      [m.knob, A, KB, 0.36, 0.6, 0, o, [0.25, 1.2]], [m.mark, A, [0.55, 0.55, 0.55], 0.5, 0, 0, o, null], [m.vol, VK, KB, 0.34, 0.6, 0, o, [0.25, 1.2]], [m.vmark, VK, [0.55, 0.55, 0.55], 0.5, 0, 0, o, null] /* 형 12/13 '노브 버튼 다 블랙': 은색 손잡이 → 검정, 눈금 표시는 흰빛 */, [m.led, A, [0.3, 0.1, 0.02], 0.4, 0, 0, [2.2 * g, 0.75 * g, 0.10 * g], null]]; if (window.__lpDay) for (const it of L) if (it[2] && Math.max(...it[2]) < 0.05) { it[2] = it[2].map((v) => v * 0.35); it[4] = it[4] * 0.35; }   /* 형 12/16 '이 앰프도 블랙': 낮 햇빛에 회색으로 뜸 → 모던 앰프와 같게 검은 부분 더 검게 */ return L; }
  /* 눈금판·인쇄: 몸통을 다 그린 뒤 얹음 (바닥 반사에도 같이) */
  masks(A) { const q = G.ident(); q[5] = 0; q[6] = 1; q[9] = -1; q[10] = 0; q[13] = FY - 0.00690; const M = G.chain(A, q); return this.vuM.map((me) => [me, M]); }   /* 바늘이 움직이는 자리 (형 12/18 가볍게: 여기만 다시 칠함) */
  draw(A, vp, g, vu) { const gl = this.gl, u = this.p.u, R = (y, sx = 1) => { const q = G.ident(); q[0] = sx; q[5] = 0; q[6] = 1; q[9] = -1; q[10] = 0; q[13] = y; return G.chain(A, q); };
    gl.useProgram(this.p.p); gl.uniformMatrix4fv(u.uVP, false, vp); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u.uTex, 0); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    const go = (me, t, M, rc, k, nd) => { gl.uniformMatrix4fv(u.uM, false, M); gl.uniform4f(u.uRc, rc[0], rc[1], rc[2], rc[3]); gl.uniform1f(u.uK, k); gl.uniform4f(u.uNd, nd[0], nd[1], nd[2], nd[3]); gl.bindTexture(gl.TEXTURE_2D, t); gl.bindVertexArray(me.vao); gl.drawArrays(gl.TRIANGLES, 0, me.count); }, N0 = [0, 0, 0, 0];
    const F = R(FY - 0.00625), W = R(FY - 0.00690); go(this.fM, this.fT, F, this.fR, 1, N0);
    VU.forEach(([x, z], i) => go(this.vuM[i], this.vuT, W, [x - VW, z - VH, x + VW, z + VH], 0.05 + 0.87 * g, [x, z + this.piv, (Math.max(0, Math.min(1.04, (vu && vu[i]) || 0)) * 2 - 1) * this.A0, 0.0250]));
    go(this.rM, this.rT, R(0.1800, -1), this.rR, 0.75, N0);
    gl.bindTexture(gl.TEXTURE_2D, null); gl.depthMask(true); gl.disable(gl.BLEND); }
}
