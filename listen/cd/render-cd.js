// Album Library — top-loading CD player for the Listening Room (형 2026-11-29).
// Shape is our own (no brand), built in code with vinyl's helpers and lighting (MIT, Guillermo Rauch) so it sits
// in the same room as the turntable. Shares the turntable renderer's WebGL context, shadow map and camera.
// World: same as the turntable (metres, +z up, +y away from the viewer). The disc is printed with the album cover.
import * as G from '../vinyl/gl-util.js';
import { COMMON, STD_VS } from '../vinyl/shaders.js?v=ao1';

// 타입1 (형 2026-11-29): 위로 여는 넓적한 상자 · 윗면 둥근 구멍에 디스크와 묵직한 누름쇠(스태빌라이저) · 윗면 앞쪽 버튼 한 줄 · 앞면 화면과 손잡이
export const CD = {
  X0: -0.175, X1: 0.175, Y0: -0.145, Y1: 0.145, TOP: 0, BODY_TOP: -0.008, BOTTOM: -0.062, FLOOR: -0.080,
  D: [-0.030, 0.022], WELL: 0.103, R: 0.096, DISC_Z: -0.0034,
  KNOB: [9, 9], KNOB_R: 0.030, KNOB_Z: 0.018,                                            // 앞면 손잡이는 모양만
  BTN_Y: -0.122, BTN_X: [0.050, 0.083, 0.116, 0.149], BTN_R: 0.0095, BTN_Z: 0.003,     // ◀◀  ▶❚❚  ■  ▶▶ (윗면 앞쪽 오른쪽)
  DISP: [0.040, -0.048, 0.118, -0.016],                                                 // 앞면 화면: x0, z0, x1, z1
  FKNOB: [0.148, -0.032], FKNOB_R: 0.016,
};
const BLACK = [0.012, 0.012, 0.013], CHROME = [0.62, 0.63, 0.66];
const RX90 = (() => { const m = G.ident(); m[5] = 0; m[6] = 1; m[9] = -1; m[10] = 0; return m; })();   // +z -> -y (앞을 보게)
export const CD_FIN = {
  steel: { col: [0.60, 0.61, 0.63], rough: 0.30, metal: 1, mode: 6, btn: [0.46, 0.47, 0.49], knob: [0.62, 0.63, 0.65] },
  black: { col: [0.018, 0.018, 0.020], rough: 0.38, metal: 0.6, mode: 6, btn: [0.05, 0.05, 0.055], knob: [0.10, 0.10, 0.11] },
  white: { col: [0.86, 0.86, 0.85], rough: 0.75, metal: 0, mode: 0, btn: [0.70, 0.70, 0.69], bmetal: 0, knob: [0.84, 0.84, 0.83] }, /* 무광 흰색 (형 2026-11-29: 은색·검정·무광 흰색) */
};

const CD_FS = COMMON + `
in vec3 vP, vN, vO; out vec4 o;
uniform sampler2D uTex; uniform int uKind; uniform vec4 uRect; uniform float uGlow; uniform float uSmear; /* 돌 때 번짐 각도 (형 2026-11-29: 버벅임 대신 모션) */
void main() {
  vec3 N = normalize(vN), V = normalize(uEye - vP), c;
  if (uKind == 0) {                                   // the disc, label side up
    float r = length(vO.xy);
    if (r < 0.0269) { c = shade(vP, N, vec3(0.025), 0.10, 0.0, 1.0); }            // clear hub
    else if (r < 0.0365 || r > 0.0938) {                                           // mirror rings catch a rainbow
      float h = fract(dot(V, N) * 2.2 + r * 23.75 + atan(vO.y, vO.x) * 0.16);
      vec3 rb = 0.5 + 0.5 * cos(6.2832 * (h + vec3(0.0, 0.33, 0.67)));
      c = shade(vP, N, mix(vec3(0.78), rb, 0.45), 0.16, 1.0, 1.0);
    } else {                                                                       // printed artwork under varnish
      vec3 lab = vec3(0.0); for (int k = 0; k < 10; k++) { float a = uSmear * (float(k) / 9.0 - 0.5), ca = cos(a), sa = sin(a); vec2 q = vec2(ca * vO.x - sa * vO.y, sa * vO.x + ca * vO.y); lab += texture(uTex, q / 0.192 + 0.5).rgb; } lab /= 10.0;
      gCoat = 0.45; gAmb = 0.35;
      o = vec4(lab * mix(0.45, 1.0, shadow(vP, N)), 1.0); return; /* 앨범 그림 원본 색 그대로, 그림자 자리만 어둡게 (형 2026-11-29) */
    }
  } else {                                            // front display behind dark glass
    vec2 uv = vec2((vO.x - uRect.x) / (uRect.z - uRect.x), (vO.z - uRect.y) / (uRect.w - uRect.y));
    vec3 e = texture(uTex, uv, -1.0).rgb; /* 한 단계 선명한 글자 (형 2026-11-29) */
    gCoat = 0.25; /* 앞 유리 반사 줄임: 글자 위 뿌연 막 없앰 */
    c = shade(vP, N, vec3(0.003), 0.08, 0.0, 1.0) + e * uGlow;
  }
  o = vec4(tone(c), 1.0);
}`;

// flat top plate with a round well cut out (star-shaped from the well centre)
function plateWithHole(x0, y0, x1, y1, z, cx, cy, R, n = 192) {
  const ang = [];
  for (let i = 0; i < n; i++) ang.push(i / n * 2 * Math.PI);
  for (const [x, y] of [[x1, y1], [x0, y1], [x0, y0], [x1, y0]]) { let a = Math.atan2(y - cy, x - cx); if (a < 0) a += 2 * Math.PI; ang.push(a); }
  ang.sort((a, b) => a - b);
  const edge = (a) => { const c = Math.cos(a), s = Math.sin(a); let t = 1e9;
    if (c > 1e-9) t = Math.min(t, (x1 - cx) / c); if (c < -1e-9) t = Math.min(t, (x0 - cx) / c);
    if (s > 1e-9) t = Math.min(t, (y1 - cy) / s); if (s < -1e-9) t = Math.min(t, (y0 - cy) / s);
    return [cx + t * c, cy + t * s]; };
  const v = [], up = [0, 0, 1];
  for (let i = 0; i < ang.length; i++) {
    const a = ang[i], b = ang[(i + 1) % ang.length];
    const ci = [cx + R * Math.cos(a), cy + R * Math.sin(a), z], cj = [cx + R * Math.cos(b), cy + R * Math.sin(b), z];
    const ei = [...edge(a), z], ej = [...edge(b), z];
    v.push(...ci, ...up, ...ei, ...up, ...ej, ...up, ...ci, ...up, ...ej, ...up, ...cj, ...up);
  }
  return new Float32Array(v);
}
// box without top and bottom faces (side walls only)
function walls(x0, y0, z0, x1, y1, z1) {
  const b = G.box(x0, y0, z0, x1, y1, z1), out = [];
  for (let i = 0; i < b.length; i += 18) if (Math.abs(b[i + 5]) < 0.5) for (let k = 0; k < 18; k++) out.push(b[i + k]);
  return new Float32Array(out);
}
// flat triangles (icons engraved on button tops)
const flat = (z, ...pts) => new Float32Array(pts.flatMap(([x, y]) => [x, y, z, 0, 0, 1]));
// vertical quad facing -y (the display glass)
function frontQuad(x0, z0, x1, z1, y) {
  const n = [0, -1, 0], A = [x0, y, z0], B = [x1, y, z0], C = [x1, y, z1], D = [x0, y, z1];
  return new Float32Array([...A, ...n, ...B, ...n, ...C, ...n, ...A, ...n, ...C, ...n, ...D, ...n]);
}

function topQuad(x0, y0, x1, y1, z) {
  const n = [0, 0, 1], A = [x0, y0, z], B = [x1, y0, z], C = [x1, y1, z], D = [x0, y1, z];
  return new Float32Array([...A, ...n, ...B, ...n, ...C, ...n, ...A, ...n, ...C, ...n, ...D, ...n]);
}

export class CdRenderer {
  constructor(base) {
    this.base = base; const gl = this.gl = base.gl;
    this.prog = G.program(gl, STD_VS, CD_FS);
    const m = (d) => G.mesh(gl, d), L = G.lathe, at = (d, x, y, z = 0) => [d, [x, y, z]], [dx, dy] = CD.D;
    const foot = L([[0, CD.FLOOR], [0.022, CD.FLOOR], [0.024, CD.FLOOR + 0.002], [0.024, CD.BOTTOM - 0.001], [0.020, CD.BOTTOM + 0.001], [0, CD.BOTTOM + 0.001]], 32);
    const btn = L([[0, CD.BODY_TOP + 0.0001], [CD.BTN_R, CD.BODY_TOP + 0.0001], [CD.BTN_R, CD.BTN_Z - 0.0006], [CD.BTN_R - 0.0008, CD.BTN_Z], [0, CD.BTN_Z]], 40); /* 버튼은 유리 밑 스틸 면에 앉고, 유리 구멍을 뚫고 올라옴 (형 2026-11-29) */
    const HOLE = CD.BTN_R + 0.0008, holeWall = L([[HOLE, CD.TOP], [HOLE, CD.BODY_TOP + 0.0002]], 40), holeCap = L([[0, CD.TOP + 0.00003], [HOLE, CD.TOP + 0.00003]], 40);
    const zi = CD.BTN_Z + 0.00005, s = 0.0034, [b0, b1, b2, b3] = CD.BTN_X, y = CD.BTN_Y;
    this.m = {
      floor: m(G.box(-60, -60, CD.FLOOR - 0.02, 60, 60, CD.FLOOR)),
      feet: m(G.merge(at(foot, CD.X0 + 0.045, CD.Y0 + 0.04), at(foot, CD.X1 - 0.045, CD.Y0 + 0.04), at(foot, CD.X0 + 0.045, CD.Y1 - 0.04), at(foot, CD.X1 - 0.045, CD.Y1 - 0.04))),
      body: m(G.rbox(CD.X0, CD.Y0, CD.X1, CD.Y1, CD.BOTTOM, CD.BODY_TOP, 0.0008, 0.0004)), /* 몸체도 유리판처럼 각지게 (형 2026-11-29: 아래는 둥글고 위는 각진 것) */
      plate: m(plateWithHole(CD.X0, CD.Y0, CD.X1, CD.Y1, CD.TOP, dx, dy, CD.WELL)),
      glassLine: m(walls(CD.X0 - 0.0002, CD.Y0 - 0.0002, CD.BODY_TOP, CD.X1 + 0.0002, CD.Y1 + 0.0002, CD.BODY_TOP + 0.0005)), /* 유리와 몸체가 닿는 곳의 가는 빛줄 (형 그림) */
      steelTop: m(plateWithHole(CD.X0, CD.Y0, CD.X1, CD.Y1, CD.BODY_TOP + 0.0001, dx, dy, CD.WELL)), /* 유리 아래 스틸 면 (형 2026-11-29: 헤어라인은 유리 밑에) */
      plateEdge: m(walls(CD.X0, CD.Y0, CD.BODY_TOP, CD.X1, CD.Y1, CD.TOP)), /* 유리판 = 몸체와 같은 크기로 딱 맞게 */ /* 윗판 = 유리 (형 2026-11-29): 옆 단면은 유리 모서리 */
      wellWall: m(G.merge(at(L([[CD.WELL, CD.TOP], [CD.WELL, CD.BODY_TOP + 0.0002]], 128), dx, dy))), /* 구멍 둘레도 유리 윗판의 단면 (형 2026-11-29) */
      well: m(G.merge(at(L([[CD.WELL, CD.BODY_TOP + 0.0002], [0, CD.BODY_TOP + 0.0002]], 96), dx, dy))),
      hub: m(G.merge(at(L([[0.027, CD.BODY_TOP + 0.0002], [0.027, CD.DISC_Z - 0.0013], [0.0076, CD.DISC_Z - 0.0013], [0.0074, CD.DISC_Z + 0.0008], [0, CD.DISC_Z + 0.0008]], 48), dx, dy))),
      disc: m(G.annulus(0.0075, CD.R, 40, 192)),
      edge: m(G.cyl(CD.R, CD.R, -0.0012, 0, 128, false)),
      puck: m(L([[0, 0], [0.036, 0], [0.0365, 0.0005], [0.0365, 0.0045], [0.036, 0.005], [0.033, 0.0058], [0.0295, 0.0075], [0.0275, 0.0095], [0.027, 0.0112], [0.0275, 0.013], [0.0295, 0.0148], [0.033, 0.0162], [0.035, 0.0168], [0.0355, 0.0172], [0.0355, 0.0205], [0.034, 0.022], [0.0145, 0.0222], [0, 0.0222]], 128)), /* 누름쇠: 허리를 오목하게 파서 손으로 잡게 (형 2026-11-29, 참고 사진 실패 모양) — 둥글게 깎아 돌아도 버벅임 없음 */
      puckCap: m(L([[0.0140, 0.02221], [0.0140, 0.0227], [0, 0.0227]], 48)),
      btnN: CD.BTN_X.map((x) => m(G.merge(at(btn, x, y)))),
      btnHole: m(G.merge(...CD.BTN_X.map((x) => at(holeWall, x, y)))), btnCap: m(G.merge(...CD.BTN_X.map((x) => at(holeCap, x, y)))), /* 유리의 버튼 구멍: 벽 + (유리 반사를 막는) 깊이 마개 */
      iconN: [m(flat(zi, [b0 + 0.0002, y], [b0 + s, y - s * 0.8], [b0 + s, y + s * 0.8], [b0 - s + 0.0002, y], [b0 + 0.0002 - 0.0001, y - s * 0.8], [b0 + 0.0002 - 0.0001, y + s * 0.8])), m(flat(zi, [b1 - s * 0.95, y - s * 0.85], [b1 + 0.0002, y], [b1 - s * 0.95, y + s * 0.85], [b1 + 0.0010, y - s * 0.8], [b1 + 0.0019, y - s * 0.8], [b1 + 0.0019, y + s * 0.8], [b1 + 0.0010, y - s * 0.8], [b1 + 0.0019, y + s * 0.8], [b1 + 0.0010, y + s * 0.8],
          [b1 + 0.0026, y - s * 0.8], [b1 + 0.0035, y - s * 0.8], [b1 + 0.0035, y + s * 0.8], [b1 + 0.0026, y - s * 0.8], [b1 + 0.0035, y + s * 0.8], [b1 + 0.0026, y + s * 0.8])), m(flat(zi, [b2 - s * 0.7, y - s * 0.7], [b2 + s * 0.7, y - s * 0.7], [b2 + s * 0.7, y + s * 0.7], [b2 - s * 0.7, y - s * 0.7], [b2 + s * 0.7, y + s * 0.7], [b2 - s * 0.7, y + s * 0.7])), m(flat(zi, [b3 - s, y - s * 0.8], [b3 - 0.0002, y], [b3 - s, y + s * 0.8], [b3 - 0.0001, y - s * 0.8], [b3 + s - 0.0002, y], [b3 - 0.0001, y + s * 0.8]))], /* 버튼마다 따로 — 누르면 그 버튼만 들어감 (형 2026-11-29) */
      knob: m(L([[0, CD.TOP], [CD.KNOB_R + 0.003, CD.TOP], [CD.KNOB_R + 0.003, CD.TOP + 0.0012], [CD.KNOB_R, CD.TOP + 0.0012], [CD.KNOB_R, CD.KNOB_Z - 0.0015], [CD.KNOB_R - 0.0015, CD.KNOB_Z], [0, CD.KNOB_Z]], 96)),
      tick: m(G.box(0.012, -0.0011, CD.KNOB_Z, 0.025, 0.0011, CD.KNOB_Z + 0.0003)),
      bezel: m(G.box(CD.DISP[0] - 0.005, CD.Y0 - 0.0008, CD.DISP[1] - 0.005, CD.DISP[2] + 0.005, CD.Y0 + 0.001, CD.DISP[3] + 0.005)),
      glass: m(frontQuad(CD.DISP[0], CD.DISP[1], CD.DISP[2], CD.DISP[3], CD.Y0 - 0.0009)),
      fknob: m(L([[0, 0], [CD.FKNOB_R, 0], [CD.FKNOB_R, 0.016], [CD.FKNOB_R - 0.0015, 0.0175], [0, 0.0175]], 64)),
      fknobDot: m(G.box(0.0095, -0.0009, 0.0175, 0.0125, 0.0009, 0.0179)), /* 볼륨 노브 표시점: 돌린 만큼 돌아감 (형 2026-11-29) */
      seam: m(G.box(CD.X0 + 0.006, CD.Y0 - 0.0005, CD.BODY_TOP - 0.0016, CD.X1 - 0.006, CD.Y0 + 0.001, CD.BODY_TOP - 0.0008)),
      led: m(G.box(CD.X0 + 0.030, CD.Y0 - 0.0010, -0.0405, CD.X0 + 0.036, CD.Y0 + 0.001, -0.0375)),
    };
    this.tex = { art: gl.createTexture(), disp: gl.createTexture() };
    this.dc = document.createElement('canvas'); this.dc.width = 1024; this.dc.height = 420; this.dispKey = '';
    this.setCover(null); this.setDisplay({});
  }

  _upload(tex, canvas) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  // the album cover printed on the disc (whole face; the shader keeps the printable ring)
  setCover(img) {
    const S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
    x.fillStyle = '#d9d9db'; x.fillRect(0, 0, S, S);
    if (img) { const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, k = Math.max(S / w, S / h); try { x.drawImage(img, S / 2 - w * k / 2, S / 2 - h * k / 2, w * k, h * k); } catch (e) {} }
    this._upload(this.tex.art, c);
  }

  // d: { state: 'play' | 'pause' | 'stop' | 'off', track, tracks, time, msg }
  setDisplay(d) { // 청색 점 표시창 (형 2026-11-29: Gryphon처럼 색 있는 디지털 글자) — 글자를 먼저 그리고 점 격자로 찍음
    const key = JSON.stringify(d); if (key === this.dispKey) return; this.dispKey = key;
    const c = this.dc, x = c.getContext('2d'), W = c.width, H = c.height;
    const t = this.dt || (this.dt = document.createElement('canvas')); t.width = W; t.height = H; const g = t.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    if (d.state !== 'off') {
      g.fillStyle = '#fff'; g.textBaseline = 'middle';
      const mono = '"SF Mono", Menlo, Consolas, monospace';
      if (d.msg) { g.font = '700 150px ' + mono; g.textAlign = 'center'; g.fillText(d.msg, W / 2, H / 2 + 4); }
      else {
        const stop = d.state === 'stop', tr = String(d.track || d.tracks || 0).padStart(2, '0');
        g.textAlign = 'left'; g.font = '700 54px ' + mono; g.fillText(stop ? 'TRACKS' : 'TRACK', 44, H * 0.20);
        g.font = '700 190px ' + mono; g.fillText(tr, 36, H * 0.60);
        g.font = '700 54px ' + mono; g.fillText(d.state === 'play' ? '▶' : d.state === 'pause' ? '❚❚' : '■', 44, H * 0.90);
        g.textAlign = 'right'; g.font = '700 54px ' + mono; g.fillText('TIME', W - 44, H * 0.20);
        g.font = '700 190px ' + mono; g.fillText(stop ? '--:--' : (d.time || '0:00'), W - 36, H * 0.60);
      }
    }
    const px = g.getImageData(0, 0, W, H).data, S = 9, R = 3.4;
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
    for (let yy = S / 2; yy < H; yy += S) for (let xx = S / 2; xx < W; xx += S) {
      const on = px[((yy | 0) * W + (xx | 0)) * 4] > 110;
      x.fillStyle = on ? '#3cc8ff' : 'rgba(60,200,255,0.05)';
      x.beginPath(); x.arc(xx, yy, R, 0, Math.PI * 2); x.fill();
    }
    this._upload(this.tex.disp, c);
  }

  // st: { skin, spin (radians), knob (radians), lit (0..1 display brightness), az, el, ... same camera fields as the turntable }
  draw(st) {
    const base = this.base, gl = this.gl, c = base.canvas, m = this.m, I = G.ident(), [dx, dy] = CD.D;
    const dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const pn = st.pan || [0, 0], cam = base.camera({ ...st, zoom: 0, al: 3, at: [pn[0], pn[1], -0.015] }); /* CD 몸체 가운데(0)를 화면 가운데로 — 턴테이블 기준 0.042 치우침 없앰 (형 2026-11-29) */
    const spin = G.chain(G.T(dx, dy, CD.DISC_Z), G.Rz(-(st.spin || 0)));
    const knob = G.chain(G.T(CD.KNOB[0], CD.KNOB[1], 0), G.Rz(st.knob || 0)), fknob = G.chain(G.T(CD.FKNOB[0], CD.Y0 - 0.0005, CD.FKNOB[1]), RX90, G.Rz(st.knob || 0)); /* 볼륨 올리면 시계 방향 */
    const sk = st.skin, ex = sk ? [sk.coat || 0, sk.amb || 0] : null, off = [0, 0, 0];
    const F = CD_FIN[st.finish] || CD_FIN.steel, bodyCol = F.col, plateCol = F.col, rough = F.rough, metal = F.metal; // CD 색: 은색·검정(헤어라인)·무광 흰색 (형 2026-11-29)
    const lit = st.lit == null ? 1 : st.lit;
    const glassEdge = bodyCol.map((v, i) => v * 0.45 + [0.004, 0.018, 0.012][i]); /* 유리 단면 색 = 아래 몸체가 비친 색 (형 2026-11-29: 흰색에서 시커멓던 것) */
    // [mesh, model, albedo, roughness, metalness, mode, emissive, coat/amb]
    const items = [
      [m.floor, I, [0.020, 0.020, 0.022], 0.55, 0, 5, off], [m.feet, I, BLACK, 0.8, 0, 0, off],
      [m.body, I, bodyCol, rough, metal * 0.7, F.mode, bodyCol.map((v) => v * 0.04), [0.6, 1.4]], /* 몸체도 고른 색이 보이게 (형 2026-11-29: 스틸·검정 몸체가 똑같이 시커멓던 것) */ [m.steelTop, I, plateCol, rough, metal, F.mode, off, [0.2, 0]], [m.plateEdge, I, bodyCol.map((v) => Math.min(1, v * 1.1)), 0.10, 0, 0, off, [0.8, 1.6]], [m.wellWall, I, bodyCol.map((v) => v * 0.7), 0.10, 0, 0, off, [0.8, 1.0]], [m.btnHole, I, bodyCol.map((v) => v * 0.7), 0.10, 0, 0, off, [0.8, 1.0]], [m.glassLine, I, bodyCol.map((v) => Math.min(1, v * 1.25 + 0.03)), 0.08, 0, 0, off, [1.0, 1.0]] /* 이음매 빛줄 = 스스로 빛나지 않고 조명을 받아 반짝이는 유리 아래 모서리 (몸체 색 따라감) */ /* 유리 단면 = 아래 몸체 색이 비친 무채색 (형 그림 2026-11-29) */ /* 투명 유리 단면: 아래 몸체 색이 비치고(초록빛 살짝), 모서리에 반짝 */, /* 유리 윗판: 매끈한 반사 + 초록빛 유리 모서리 */ 
      [m.fknob, fknob, F.knob, F.metal === 0 ? 0.6 : 0.26, metal * 0.7, F.metal === 0 ? 0 : 1, F.knob.map((v) => v * 0.04), [0.4, 1.4]], /* 노브 = 고른 색 재질 (형 2026-11-29) */ [m.fknobDot, fknob, [0.02, 0.02, 0.022], 0.5, 0, 0, off],
      [m.well, I, [0.006, 0.006, 0.007], 0.85, 0, 0, off], [m.hub, I, [0.03, 0.03, 0.032], 0.4, 0.6, 1, off],
      [m.edge, spin, [0.55, 0.56, 0.58], 0.2, 1, 0, off],
      [m.puck, spin, bodyCol, F.metal === 0 ? 0.6 : 0.28, metal * 0.6, F.metal === 0 ? 0 : 1, bodyCol.map((v) => v * 0.05), [0.4, 1.6]], [m.puckCap, spin, F.knob, F.metal === 0 ? 0.5 : 0.18, metal * 0.8, F.metal === 0 ? 0 : 1, off, [0.5, 1.0]], /* 누름쇠 = 고른 색 재질 (형 2026-11-29) */
      ...m.btnN.flatMap((mb, k) => { const P = G.T(0, 0, k === st.press ? -0.0016 : 0); return [[mb, P, F.btn, F.bmetal === 0 ? 0.6 : 0.30, (F.bmetal ?? 0.55) * 0.6, F.mode, F.btn.map((v) => v * 0.04), [0.3, 1.6]], [m.iconN[k], P, F.btn.map((v) => v * 0.17), 0.7, 0.1, 0, off]]; }) /* 누른 버튼만 1.6mm 들어감 */ /* 아이콘 50% 연하게 (형 2026-11-29) */,
      [m.bezel, I, [0.004, 0.004, 0.005], 0.12, 0, 0, off],
    ];
    // 1. shadow map from the key light (the disc and the glass too)
    gl.bindFramebuffer(gl.FRAMEBUFFER, base.fbo); gl.viewport(0, 0, base.shadowSize || 2048, base.shadowSize || 2048); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(base.dep.p); gl.uniformMatrix4fv(base.dep.u.uVP, false, base.lvp);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
    for (const [mesh, M] of [...items.slice(1), [m.disc, spin]]) { gl.uniformMatrix4fv(base.dep.u.uM, false, M); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count); }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    // 2. beauty pass
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h);
    gl.clearColor(0.004, 0.004, 0.005, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow);
    const common = (u) => { gl.uniformMatrix4fv(u.uVP, false, cam.vp); gl.uniformMatrix4fv(u.uLVP, false, base.lvp); gl.uniform3fv(u.uEye, cam.eye); gl.uniform1i(u.uShadow, 3); gl.uniform4f(u.uLamp, 0, 0, 0, 0); };
    let u = base.std.u;
    gl.useProgram(base.std.p); common(u); gl.uniform2f(u.uPivot, 9, 9); gl.uniform4f(u.uFoot, 0, 0, 0.175, 0.145); gl.uniform1f(u.uBot, CD.BOTTOM);
    for (const [mesh, M, col, ro, me, mode, emis, e2] of items) {
      gl.uniformMatrix4fv(u.uM, false, M); gl.uniform3fv(u.uCol, col); gl.uniform3fv(u.uEmis, emis);
      gl.uniform1f(u.uRough, ro); gl.uniform1f(u.uMetal, me); gl.uniform1i(u.uMode, mode);
      gl.uniform1f(u.uCoat, e2 ? e2[0] : 0); gl.uniform1f(u.uAmb, e2 ? e2[1] : 0);
      gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
    }
    u = this.prog.u;
    gl.useProgram(this.prog.p); common(u);
    gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u.uTex, 0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex.art); gl.uniform1i(u.uKind, 0); gl.uniform1f(u.uSmear, Math.min(1.4, st.smear || 0)); gl.uniformMatrix4fv(u.uM, false, spin);
    gl.bindVertexArray(m.disc.vao); gl.drawArrays(gl.TRIANGLES, 0, m.disc.count);
    gl.bindTexture(gl.TEXTURE_2D, this.tex.disp); gl.uniform1i(u.uKind, 1); gl.uniformMatrix4fv(u.uM, false, I);
    gl.uniform4f(u.uRect, CD.DISP[0], CD.DISP[1], CD.DISP[2], CD.DISP[3]); gl.uniform1f(u.uGlow, 1.25 * lit);
    gl.bindVertexArray(m.glass.vao); gl.drawArrays(gl.TRIANGLES, 0, m.glass.count);
    // 3. 투명 유리 윗판 (형 2026-11-29): 색 없이 반사만 더함 — 아래 스틸 헤어라인이 비쳐 보이고, 단면은 초록빛
    u = base.std.u; gl.useProgram(base.std.p); common(u); gl.uniform2f(u.uPivot, 9, 9); gl.uniform4f(u.uFoot, 0, 0, 0.175, 0.145); gl.uniform1f(u.uBot, CD.BOTTOM);
    gl.colorMask(false, false, false, false); gl.uniformMatrix4fv(u.uM, false, I); gl.bindVertexArray(m.btnCap.vao); gl.drawArrays(gl.TRIANGLES, 0, m.btnCap.count); gl.colorMask(true, true, true, true); /* 버튼 구멍 자리엔 유리 반사 없음 */
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
    for (const [mesh, emis] of [[m.plate, [0, 0, 0]]]) {
      gl.uniformMatrix4fv(u.uM, false, I); gl.uniform3fv(u.uCol, [0, 0, 0]); gl.uniform3fv(u.uEmis, emis);
      gl.uniform1f(u.uRough, 0.04); gl.uniform1f(u.uMetal, 0); gl.uniform1i(u.uMode, 0); gl.uniform1f(u.uCoat, 1.0); gl.uniform1f(u.uAmb, 0);
      gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
    }
    gl.depthMask(true); gl.disable(gl.BLEND);
  }
}
