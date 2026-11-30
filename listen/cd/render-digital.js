// Atlas — 디지털 라디오 (형 2026-11-30: 현대적인 느낌, 쓰기 편한 게 먼저).
// 구조: 모서리가 둥근 한 덩어리 몸통(무광 도장, 두께 6mm) 안에 3mm 들어간 앞판.
// 왼쪽 = 둥근 구멍이 촘촘한 타공 스피커 · 오른쪽 위 = 검은 유리 화면(방송국 이름 크게, 곡 제목 흐름)
// 화면 아래 = 둥근 버튼 셋(⏻ 전원 · ◀ 이전 · ▶ 다음) · 오른쪽 아래 = 큰 볼륨 노브(좌우로 끌기·마우스 스크롤).
// 상표 없음. vinyl의 도구·조명 사용 (MIT, Guillermo Rauch). 세계 좌표: m, +z 위, +y 뒤.
import * as G from '../vinyl/gl-util.js';
import { COMMON, STD_VS } from '../vinyl/shaders.js?v=lb1';

export const DAB = {
  X0: -0.135, X1: 0.135, Y0: -0.050, Y1: 0.050, BOTTOM: -0.072, TOP: 0.083, FLOOR: -0.080,
  WALL: 0.006, RAD: 0.024, RADI: 0.018, INSET: 0.003,
  GRILLE: [-0.117, -0.054, 0.005, 0.065],                 // 타공 스피커 (앞판 둘레에서 1.2cm)
  DISP: [0.017, 0.031, 0.117, 0.065],                     // 화면 (위 끝 = 스피커 위 끝)
  BTN: [0.034, 0.067, 0.100], BTN_Z: 0.014, BTN_R: 0.0085, BTN_H: 0.003,   // ⏻ ◀ ▶
  KNOB: [0.067, -0.032], KNOB_R: 0.022, KNOB_D: 0.012,
  ANT: [0.108, 0.026], ANT_SEG: [0.0030, 0.0026, 0.0022, 0.0018, 0.0015], ANT_L: 0.024, ANT_TILT: [0.30, -1.05], // 윗면 오른쪽 뒤에 세운 빼는 안테나 (형 2026-11-30: 디지털도 안테나) · 뒤로/왼쪽으로 기운 각    // 큰 볼륨 노브 (아래 끝 = 스피커 아래 끝)
  // 다른 기계와 맞추는 빈 값 (listen.js가 읽음)
  BTN_X: [], BTN_Y: 9, KNOB_Z: 0, R: 0, D: [9, 9], DISC_Z: 0,
};
export const DAB_FIN = {
  white: { col: [0.80, 0.80, 0.78], hole: [0.02, 0.02, 0.022], key: [0.74, 0.74, 0.72], ink: 0.15 },
  black: { col: [0.035, 0.035, 0.038], hole: [0.004, 0.004, 0.005], key: [0.05, 0.05, 0.055], ink: 0.85 },
  blue: { col: [0.25, 0.34, 0.43], hole: [0.015, 0.02, 0.025], key: [0.22, 0.30, 0.38], ink: 0.85 },
  sand: { col: [0.62, 0.56, 0.47], hole: [0.03, 0.025, 0.02], key: [0.56, 0.50, 0.42], ink: 0.15 },
};

function sleeve(x0, x1, z0, z1, y0, y1, r, t, ri, n = 12) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2, ix = hx - t, iz = hz - t, v = [];
  const ring = (ex, ez, rr) => { const o = []; for (const [ux, uz, a0] of [[ex, -ez, -0.5], [ex, ez, 0], [-ex, ez, 0.5], [-ex, -ez, 1]]) for (let i = 0; i <= n; i++) { const a = (a0 + 0.5 * i / n) * Math.PI, c = Math.cos(a), s = Math.sin(a); o.push([ux + rr * c, uz + rr * s, c, s]); } return o; };
  const P = ring(hx - r, hz - r, r), Q = ring(ix - ri, iz - ri, ri);
  const V = (x, y, z, nx, ny, nz) => v.push(cx + x, y, cz + z, nx, ny, nz);
  const quad = (a, b, c, d) => { for (const q of [a, b, c, a, c, d]) V(...q); };
  for (let i = 0; i < P.length; i++) {
    const j = (i + 1) % P.length, p = P[i], q = P[j], ip = Q[i], iq = Q[j];
    quad([p[0], y0, p[1], p[2], 0, p[3]], [q[0], y0, q[1], q[2], 0, q[3]], [q[0], y1, q[1], q[2], 0, q[3]], [p[0], y1, p[1], p[2], 0, p[3]]);
    quad([ip[0], y0, ip[1], -ip[2], 0, -ip[3]], [ip[0], y1, ip[1], -ip[2], 0, -ip[3]], [iq[0], y1, iq[1], -iq[2], 0, -iq[3]], [iq[0], y0, iq[1], -iq[2], 0, -iq[3]]);
    quad([p[0], y0, p[1], 0, -1, 0], [q[0], y0, q[1], 0, -1, 0], [iq[0], y0, iq[1], 0, -1, 0], [ip[0], y0, ip[1], 0, -1, 0]);
    quad([p[0], y1, p[1], 0, 1, 0], [ip[0], y1, ip[1], 0, 1, 0], [iq[0], y1, iq[1], 0, 1, 0], [q[0], y1, q[1], 0, 1, 0]);
  }
  return new Float32Array(v);
}
// 앞판: 둥근 모서리 판 한 장 (몸통 안쪽 둥근 선에 딱 맞음)
function roundPanel(x0, x1, z0, z1, y, ri, n = 12) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2 - ri, hz = (z1 - z0) / 2 - ri, pts = [], v = [];
  for (const [ux, uz, a0] of [[hx, -hz, -0.5], [hx, hz, 0], [-hx, hz, 0.5], [-hx, -hz, 1]]) for (let i = 0; i <= n; i++) { const a = (a0 + 0.5 * i / n) * Math.PI; pts.push([cx + ux + ri * Math.cos(a), cz + uz + ri * Math.sin(a)]); }
  for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; v.push(cx, y, cz, 0, -1, 0, q[0], y, q[1], 0, -1, 0, p[0], y, p[1], 0, -1, 0); }
  return new Float32Array(v);
}
const Rx = (a) => { const m = G.ident(), c = Math.cos(a), s = Math.sin(a); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; };
const FACE = Rx(Math.PI / 2);
function frontQuad(x0, z0, x1, z1, y) { const n = [0, -1, 0], A = [x0, y, z0], B = [x1, y, z0], C = [x1, y, z1], D = [x0, y, z1]; return new Float32Array([...A, ...n, ...B, ...n, ...C, ...n, ...A, ...n, ...C, ...n, ...D, ...n]); }

const DAB_FS = COMMON + `
in vec3 vP, vN, vO; out vec4 o;
uniform mat4 uM; uniform sampler2D uTex; uniform int uKind; uniform vec4 uRect; uniform float uGlow; uniform vec3 uBody, uCloth;
void main() {
  vec3 N = normalize(vN), c;
  if (uKind == 2) {                                   // 타공: 둥근 구멍이 엇갈려 촘촘히 (구멍 속은 어둡게)
    vec2 lp = vec2(vO.x, vO.z) - uRect.xy, sz = uRect.zw - uRect.xy; float sp = 0.0042;
    vec2 g = lp / vec2(sp, sp * 0.866); float row = floor(g.y); g.x += mod(row, 2.0) * 0.5; vec2 f = fract(g) - 0.5; f.y *= 0.866 / 1.0;
    if (lp.x < 0.0 || lp.y < 0.0 || lp.x > sz.x || lp.y > sz.y) discard;
    float px = fwidth(g.x) * 0.9, hole = 1.0 - smoothstep(0.28 - px, 0.28 + px, length(f));
    if (hole < 0.02) discard;
    gAmb = 0.3; c = shade(vP, N, uCloth, 0.9, 0.0, 0.5); o = vec4(tone(c), hole); return;
  }
  if (uKind == 11) {                                  // 화면: 검은 유리 + 빛나는 글자
    vec2 uv = vec2((vO.x - uRect.x) / (uRect.z - uRect.x), (vO.z - uRect.y) / (uRect.w - uRect.y));
    vec3 e = texture(uTex, uv).rgb; gCoat = 0.35; c = shade(vP, N, vec3(0.004), 0.06, 0.0, 1.0) + e * uGlow; o = vec4(tone(c), 1.0); return;
  }
  if (uKind == 7) { vec2 uv = vec2((vO.x - uRect.x) / (uRect.z - uRect.x), (vO.y - uRect.y) / (uRect.w - uRect.y)); float a = texture(uTex, uv).a; if (a < 0.02) discard; o = vec4(uBody, a * uGlow); return; } // 버튼 위 아이콘 (버튼 좌표 x,y)
  if (uKind == 6) { vec2 uv = vec2((vO.x - uRect.x) / (uRect.z - uRect.x), (vO.z - uRect.y) / (uRect.w - uRect.y)); float a = texture(uTex, uv).a; if (a < 0.02) discard; o = vec4(uBody, a * uGlow); return; }
  o = vec4(1.0, 0.0, 1.0, 1.0);
}`;

export class DabRenderer {
  constructor(base) {
    this.base = base; const gl = this.gl = base.gl;
    this.prog = G.program(gl, STD_VS, DAB_FS);
    const m = (d) => G.mesh(gl, d), L = G.lathe, R = DAB, FY = R.Y0 + R.INSET, IX0 = R.X0 + R.WALL, IX1 = R.X1 - R.WALL, IZ0 = R.BOTTOM + R.WALL, IZ1 = R.TOP - R.WALL; this.FY = FY;
    const [d0, dz0, d1, dz1] = R.DISP;
    this.m = {
      floor: m(G.box(-60, -60, R.FLOOR - 0.02, 60, 60, R.FLOOR)),
      feet: m(G.merge(...[[-0.105, -0.025], [0.105, -0.025], [-0.105, 0.025], [0.105, 0.025]].map(([x, y]) => G.rbox(x - 0.012, y - 0.008, x + 0.012, y + 0.008, R.FLOOR, R.BOTTOM + 0.001, 0.006, 0.001)))), // 고무 발 넷
      body: m(sleeve(R.X0, R.X1, R.BOTTOM, R.TOP, R.Y0, R.Y1, R.RAD, R.WALL, R.RADI)),
      panel: m(roundPanel(IX0, IX1, IZ0, IZ1, FY, R.RADI)),
      back: m(roundPanel(IX0, IX1, IZ0, IZ1, R.Y1 - R.INSET, R.RADI).map((v, i) => (i % 6 === 4 ? 1 : v))),
      grille: m(frontQuad(R.GRILLE[0], R.GRILLE[1], R.GRILLE[2], R.GRILLE[3], FY - 0.0002)),
      disp: m(G.rbox(d0, FY - 0.0006, d1, FY + 0.001, dz0, dz1, 0.003, 0.0004)),
      dispFace: m(frontQuad(d0 + 0.0015, dz0 + 0.0015, d1 - 0.0015, dz1 - 0.0015, FY - 0.00065)),
      btn: m(L([[0, R.BTN_H], [R.BTN_R - 0.0012, R.BTN_H], [R.BTN_R, R.BTN_H - 0.0012], [R.BTN_R, 0], [0, 0]], 48)),
      knob: m(L([[0, R.KNOB_D], [R.KNOB_R - 0.0025, R.KNOB_D], [R.KNOB_R, R.KNOB_D - 0.0025], [R.KNOB_R, 0.0015], [R.KNOB_R - 0.0008, 0], [0, 0]], 96)),
      knobDot: m(G.box(-0.0008, R.KNOB_R - 0.0075, R.KNOB_D, 0.0008, R.KNOB_R - 0.0040, R.KNOB_D + 0.0001)),
      antBase: m(L([[0, 0], [0.0055, 0], [0.0055, 0.003], [0.0045, 0.0045], [0, 0.0045]], 40)),
      antKnuckle: m(L([[0, 0], [0.0028, 0.0002], [0.0038, 0.0018], [0.0038, 0.0055], [0.0028, 0.0072], [0, 0.0074]], 32)),
      antRod: m(L((() => { const o = [[0, 0]]; let z = 0.006; R.ANT_SEG.forEach((r) => { o.push([r + 0.0004, z], [r + 0.0004, z + 0.0025], [r, z + 0.003], [r, z + R.ANT_L]); z += R.ANT_L - 0.004; }); z += 0.004;
        for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8; o.push([0.0028 * Math.sin(Math.max(a, 0.001)), z + 0.0028 - 0.0028 * Math.cos(a)]); } return o; })(), 28)),
      knurl: m((() => { const v = [], n = 90, r = R.KNOB_R + 0.0003; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, w = Math.PI * 2 / n * 0.35, c0 = Math.cos(a - w), s0 = Math.sin(a - w), c1 = Math.cos(a + w), s1 = Math.sin(a + w), nn = [Math.cos(a), Math.sin(a), 0];
        for (const P of [[c0 * r, s0 * r, 0.002], [c1 * r, s1 * r, 0.002], [c1 * r, s1 * r, R.KNOB_D - 0.003], [c0 * r, s0 * r, 0.002], [c1 * r, s1 * r, R.KNOB_D - 0.003], [c0 * r, s0 * r, R.KNOB_D - 0.003]]) v.push(...P, ...nn); } return new Float32Array(v); })()), // 노브 옆 가는 결
    };
    // 아이콘 버튼 좌표계: 버튼은 FACE로 앞을 보게 돌리므로, 아이콘 사각형도 같은 변환을 씀 → x,y 평면에 둠
    this.m.ico = m(new Float32Array((() => { const s = R.BTN_R * 0.62, z = R.BTN_H + 0.0001, n = [0, 0, 1]; return [[-s, -s, z], [s, -s, z], [s, s, z], [-s, -s, z], [s, s, z], [-s, s, z]].flatMap((p) => [...p, ...n]); })()));
    this.tex = { disp: gl.createTexture(), ico0: gl.createTexture(), ico1: gl.createTexture(), ico2: gl.createTexture() };
    const icon = (k) => { const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.strokeStyle = '#fff'; const h = S / 2;
      if (k === 0) { x.lineWidth = S * 0.075; x.lineCap = 'round'; x.beginPath(); x.arc(h, h, S * 0.26, -Math.PI * 0.3, Math.PI * 1.3); x.stroke(); x.beginPath(); x.moveTo(h, h - S * 0.32); x.lineTo(h, h - S * 0.05); x.stroke(); }   // ⏻
      else { const d = k === 1 ? -1 : 1, s = S * 0.2; x.beginPath(); x.moveTo(h + d * s, h); x.lineTo(h - d * s, h - s * 1.1); x.lineTo(h - d * s, h + s * 1.1); x.closePath(); x.fill(); }   // ◀ ▶
      return c; };
    this._icons = [icon(0), icon(1), icon(2)];
    this.dc = document.createElement('canvas'); this.dc.width = 1024; this.dc.height = Math.round(1024 * (dz1 - dz0) / (d1 - d0)); this.dispKey = null;
  }
  _upload(tex, canvas) {
    const gl = this.gl; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  // 화면: d = { on, name, freq, title, note } — 흰 글자(어두운 바탕), 곡 제목은 길면 흘러감
  _display(d) {
    const now = performance.now(), key = JSON.stringify(d), c = this.dc, x = c.getContext('2d'), W = c.width, H = c.height;
    const font = '"SF Pro Display", "Helvetica Neue", Pretendard, "Apple SD Gothic Neo", sans-serif';
    x.font = '400 ' + Math.round(H * 0.2) + 'px ' + font; const tw = d.on && d.title ? x.measureText(d.title).width : 0, scroll = tw > W * 0.88;
    if (key === this.dispKey && (!scroll || now - (this.dispAt || 0) < 33)) return; if (key !== this.dispKey) this.disp0 = now; this.dispKey = key; this.dispAt = now;
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
    if (d.on) {
      const P = W * 0.06; x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
      x.globalAlpha = 0.55; x.font = '500 ' + Math.round(H * 0.13) + 'px ' + font; x.textAlign = 'left'; x.fillText('FM ' + d.freq, P, H * 0.22); x.textAlign = 'right'; x.fillText(d.note || '', W - P, H * 0.22);
      x.globalAlpha = 1; x.textAlign = 'left'; x.font = '600 ' + Math.round(H * 0.3) + 'px ' + font;
      let nm = d.name || ''; while (nm.length > 2 && x.measureText(nm).width > W - 2 * P) nm = nm.slice(0, -1); x.fillText(nm, P, H * 0.56);
      if (d.title) { x.globalAlpha = 0.7; x.font = '400 ' + Math.round(H * 0.2) + 'px ' + font; x.save(); x.beginPath(); x.rect(P, H * 0.62, W - 2 * P, H * 0.3); x.clip();
        if (!scroll) x.fillText(d.title, P, H * 0.84); else { const span = tw + W * 0.25, off = ((now - this.disp0) / 1000 * W * 0.08) % span; for (let X = P - off; X < W; X += span) x.fillText(d.title, X, H * 0.84); }
        x.restore(); }
      x.globalAlpha = 1;
    }
    this._upload(this.tex.disp, c);
  }
  btnPos(i) { return [DAB.BTN[i], this.FY - DAB.BTN_H, DAB.BTN_Z]; }
  knobPos() { return [DAB.KNOB[0], this.FY - DAB.KNOB_D, DAB.KNOB[1]]; }

  // st: { finish, on, vol 0..1, press -1..2, disp {…}, camera fields }
  draw(st) {
    const base = this.base, gl = this.gl, c = base.canvas, m = this.m, I = G.ident(), R = DAB, FY = this.FY;
    if (this._icons) { this._icons.forEach((ic, i) => this._upload(this.tex['ico' + i], ic)); this._icons = null; }
    this._display(st.disp || { on: false });
    const dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const pn = st.pan || [0, 0], cam = base.camera({ ...st, zoom: 0, al: 3, at: [pn[0], pn[1], 0.005], el: Math.min(st.el - 0.30 * Math.max(0, 1 - Math.abs(st.az || 0) / 0.785) * Math.max(0, Math.min(1, (1.2 - st.el) / 0.3)), 1.1) });
    const F = DAB_FIN[st.finish] || DAB_FIN.white, off = [0, 0, 0], amb = [0.15, 0.9], vol = st.vol == null ? 0.5 : st.vol;
    const btnM = (i) => G.chain(G.T(R.BTN[i], FY + (st.press === i ? 0.002 : 0), R.BTN_Z), FACE);
    const knobM = G.chain(G.T(R.KNOB[0], FY, R.KNOB[1]), FACE, G.Rz(1.25 * Math.PI - vol * 1.5 * Math.PI));
    const items = [
      [m.floor, I, [0.020, 0.020, 0.022], 0.55, 0, 5, off], [m.feet, I, [0.02, 0.02, 0.022], 0.8, 0, 0, off],
      [m.body, I, F.col, 0.5, 0, 0, off, amb], [m.panel, I, F.col, 0.55, 0, 0, off, amb], [m.back, I, F.col, 0.55, 0, 0, off, amb],
      [m.disp, I, [0.01, 0.01, 0.012], 0.2, 0, 0, off, [0.4, 0.3]],
      [m.btn, btnM(0), F.key, 0.5, 0, 0, off, amb], [m.btn, btnM(1), F.key, 0.5, 0, 0, off, amb], [m.btn, btnM(2), F.key, 0.5, 0, 0, off, amb],
      [m.antBase, G.T(R.ANT[0], R.ANT[1], R.TOP - 0.0005), [0.03, 0.03, 0.032], 0.6, 0, 0, off, [0, 0.2]],
      [m.antKnuckle, G.T(R.ANT[0], R.ANT[1], R.TOP + 0.003), [0.92, 0.92, 0.94], 0.3, 1, 0, off],
      [m.antRod, G.chain(G.T(R.ANT[0], R.ANT[1], R.TOP + 0.0065), G.Ry(R.ANT_TILT[1]), Rx(R.ANT_TILT[0])), [0.92, 0.92, 0.94], 0.3, 1, 0, off],
      [m.knob, knobM, F.key, 0.45, 0, 0, off, amb], [m.knurl, knobM, F.key.map((v) => v * 0.85), 0.6, 0, 0, off, amb], [m.knobDot, knobM, F.ink > 0.5 ? [0.8, 0.8, 0.8] : [0.05, 0.05, 0.05], 0.6, 0, 0, off],
    ];
    const SZ = base.shadowSize || 2048;
    gl.bindFramebuffer(gl.FRAMEBUFFER, base.fbo); gl.viewport(0, 0, SZ, SZ); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(base.dep.p); gl.uniformMatrix4fv(base.dep.u.uVP, false, base.lvp); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
    for (const it of items.slice(1)) { gl.uniformMatrix4fv(base.dep.u.uM, false, it[1]); gl.bindVertexArray(it[0].vao); gl.drawArrays(gl.TRIANGLES, 0, it[0].count); }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h);
    gl.clearColor(0.004, 0.004, 0.005, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow);
    const common = (u) => { gl.uniformMatrix4fv(u.uVP, false, cam.vp); gl.uniformMatrix4fv(u.uLVP, false, base.lvp); gl.uniform3fv(u.uEye, cam.eye); gl.uniform1i(u.uShadow, 3); gl.uniform4f(u.uLamp, 0, 0, 0, 0); };
    let u = base.std.u; gl.useProgram(base.std.p); common(u); gl.uniform2f(u.uPivot, 9, 9); gl.uniform1f(u.uBot, R.BOTTOM); gl.uniform4f(u.uFoot, 0, 0, R.X1, R.Y1); gl.uniform1f(u.uWoodOn, 0);
    for (const [mesh, M, col, ro, me, mode, emis, e2] of items) {
      gl.uniformMatrix4fv(u.uM, false, M); gl.uniform3fv(u.uCol, col); gl.uniform3fv(u.uEmis, emis); gl.uniform1f(u.uRough, ro); gl.uniform1f(u.uMetal, me); gl.uniform1i(u.uMode, mode);
      gl.uniform1f(u.uCoat, e2 ? e2[0] : 0); gl.uniform1f(u.uAmb, e2 ? e2[1] : 0); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
    }
    const pu = this.prog.u; gl.useProgram(this.prog.p); common(pu); gl.uniformMatrix4fv(pu.uM, false, I);
    // 화면
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex.disp); gl.uniform1i(pu.uTex, 0); gl.uniform1i(pu.uKind, 11);
    gl.uniform4f(pu.uRect, R.DISP[0] + 0.0015, R.DISP[1] + 0.0015, R.DISP[2] - 0.0015, R.DISP[3] - 0.0015); gl.uniform1f(pu.uGlow, st.on ? 1.1 : 0);
    gl.bindVertexArray(m.dispFace.vao); gl.drawArrays(gl.TRIANGLES, 0, m.dispFace.count);
    // 타공 + 버튼 아이콘 (흰색은 투명도로)
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform1i(pu.uKind, 2); gl.uniform3fv(pu.uCloth, F.hole); gl.uniform4f(pu.uRect, R.GRILLE[0], R.GRILLE[1], R.GRILLE[2], R.GRILLE[3]);
    gl.bindVertexArray(m.grille.vao); gl.drawArrays(gl.TRIANGLES, 0, m.grille.count);
    gl.uniform1i(pu.uKind, 7); const ink = F.ink; gl.uniform3f(pu.uBody, ink, ink, ink); gl.uniform1f(pu.uGlow, 0.6);
    for (let i = 0; i < 3; i++) { gl.uniformMatrix4fv(pu.uM, false, btnM(i)); gl.bindTexture(gl.TEXTURE_2D, this.tex['ico' + i]); const s = R.BTN_R * 0.62; gl.uniform4f(pu.uRect, -s, -s, s, s); gl.bindVertexArray(m.ico.vao); gl.drawArrays(gl.TRIANGLES, 0, m.ico.count); }
    gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow);
  }
}
