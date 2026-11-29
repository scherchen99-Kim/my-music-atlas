// Atlas — radio-cassette (boombox) for the Listening Room (형 2026-11-29: 라디오처럼 옆에 스피커가 붙은 카세트데크).
// Our own shape (no brand), built in code with vinyl's helpers and lighting (MIT, Guillermo Rauch) like the CD player.
// Shares the turntable renderer's WebGL context, shadow map and camera. World: metres, +z up, +y away from the viewer.
// Front face at y = Y0: two speakers, a cassette window in the middle (label = album cover, reels turn, tape moves from
// the left reel to the right one as the album plays), a display above it; piano keys on the top edge; a carry handle.
import * as G from '../vinyl/gl-util.js';
import { COMMON, STD_VS } from '../vinyl/shaders.js?v=ao1';

export const TAPE = {
  X0: -0.30, X1: 0.30, Y0: -0.055, Y1: 0.055, BOTTOM: -0.072, TOP: 0.150, FLOOR: -0.080,
  F: -0.079, SPK: [[-0.192, 0.028], [0.192, 0.028]], SPK_R: 0.080,                       // speaker centres (x, z) on the front, radius
  WIN: [-0.096, -0.046, 0.096, 0.074],                                         // cassette window: x0, z0, x1, z1
  CAS: [-0.086, -0.038, 0.086, 0.066], STRIP: [0.000, 0.027],                                         // cassette shell (front view)
  REEL: [[-0.041, 0.0135], [0.041, 0.0135]], HUB: 0.0105, PACK0: 0.0130, PACK1: 0.0315,
  DISP: [-0.070, 0.088, 0.070, 0.122],                                         // display: x0, z0, x1, z1 (front face)
  // keys on the top edge, in cdButton order (◀◀, ▶❚❚, ■, ▶▶); left to right they read ▶❚❚ ◀◀ ▶▶ ■
  BTN_X: [-0.026, -0.078, 0.078, 0.026], BTN_Y: -0.036, BTN_W: 0.046, BTN_R: 0.021, BTN_Z: 0.160,
  KNOB: [9, 9], KNOB_R: 0.03, KNOB_Z: 0.2, R: 0, D: [9, 9], DISC_Z: 0,
};
const BLACK = [0.012, 0.012, 0.013], CHROME = [0.62, 0.63, 0.66];
const Rx = (a) => { const m = G.ident(), c = Math.cos(a), s = Math.sin(a); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; };
const S3 = (x, y, z) => { const m = G.ident(); m[0] = x; m[5] = y; m[10] = z; return m; };
const FACE = Rx(Math.PI / 2);                                                  // lathe axis +z -> -y (faces the viewer)

const TAPE_FS = COMMON + `
in vec3 vP, vN, vO; out vec4 o;
uniform sampler2D uTex; uniform int uKind; uniform vec4 uRect; uniform float uGlow;
void main() {
  vec3 N = normalize(vN), c;
  vec2 uv = vec2((vO.x - uRect.x) / (uRect.z - uRect.x), (vO.z - uRect.y) / (uRect.w - uRect.y));
  vec3 e = texture(uTex, uv).rgb;
  if (uKind == 0) { gCoat = 0.25; gAmb = 0.5; c = shade(vP, N, e * e, 0.55, 0.0, 1.0) + e * e * 0.45; }   // paper label with the album cover
  else { gCoat = 0.7; c = shade(vP, N, vec3(0.003), 0.08, 0.0, 1.0) + e * uGlow; }       // display behind dark glass
  o = vec4(tone(c), 1.0);
}`;

// vertical quad facing -y
function frontQuad(x0, z0, x1, z1, y) {
  const n = [0, -1, 0], A = [x0, y, z0], B = [x1, y, z0], C = [x1, y, z1], D = [x0, y, z1];
  return new Float32Array([...A, ...n, ...B, ...n, ...C, ...n, ...A, ...n, ...C, ...n, ...D, ...n]);
}
// flat triangles on a key top
const flat = (z, ...pts) => new Float32Array(pts.flatMap(([x, y]) => [x, y, z, 0, 0, 1]));

export class TapeRenderer {
  constructor(base) {
    this.base = base; const gl = this.gl = base.gl;
    this.prog = G.program(gl, STD_VS, TAPE_FS);
    const m = (d) => G.mesh(gl, d), L = G.lathe, at = (d, x, y, z = 0) => [d, [x, y, z]], T = TAPE, Y0 = T.Y0, F = T.F; // F = 앞판 겉면
    const foot = G.rbox(-0.022, -0.030, 0.022, 0.030, T.FLOOR, T.BOTTOM + 0.002, 0.006, 0.001);
    // speaker: chrome surround, dark cone with a dust cap (profiles along +z, turned to face -y)
    const ring = L([[T.SPK_R + 0.006, 0], [T.SPK_R + 0.006, 0.004], [T.SPK_R + 0.001, 0.006], [T.SPK_R - 0.004, 0.004], [T.SPK_R - 0.004, 0]], 96);
    const cone = L([[T.SPK_R - 0.004, 0.001], [T.SPK_R - 0.010, -0.002], [0.030, -0.016], [0.022, -0.018], [0, -0.018]], 96);
    const cap = L([[0.022, -0.018], [0.020, -0.012], [0.013, -0.008], [0, -0.0065]], 48);
    const [k0, k1, k2, k3] = T.BTN_X, ky = T.BTN_Y, kz = T.TOP + 0.0102, s = 0.0042;
    this.m = {
      floor: m(G.box(-60, -60, T.FLOOR - 0.02, 60, 60, T.FLOOR)),
      feet: m(G.merge(at(foot, T.X0 + 0.07, 0), at(foot, T.X1 - 0.07, 0))),
      body: m(G.rbox(T.X0, Y0, T.X1, T.Y1, T.BOTTOM, T.TOP, 0.022, 0.004)),
      panel: m(G.rbox(T.X0 + 0.010, F, T.X1 - 0.010, Y0 + 0.002, T.BOTTOM + 0.010, T.TOP - 0.012, 0.016, 0.002)),
      grille: m(G.merge(...T.SPK.flatMap(([x, z]) => Array.from({ length: 13 }, (_, i) => { const zz = z - T.SPK_R + 0.010 + i * 0.0130, hw = Math.sqrt(Math.max(0, T.SPK_R * T.SPK_R - (zz - z) ** 2)) - 0.004;
        return hw > 0.004 ? G.box(x - hw, F - 0.0245, zz - 0.0011, x + hw, F - 0.0228, zz + 0.0011) : null; }).filter(Boolean)))),
      ring: m(ring), cone: m(cone), cap: m(cap),
      winFrame: m(G.merge(G.box(T.WIN[0] - 0.006, F - 0.014, T.WIN[1] - 0.006, T.WIN[2] + 0.006, F + 0.001, T.WIN[1]),
        G.box(T.WIN[0] - 0.006, F - 0.014, T.WIN[3], T.WIN[2] + 0.006, F + 0.001, T.WIN[3] + 0.006),
        G.box(T.WIN[0] - 0.006, F - 0.014, T.WIN[1], T.WIN[0], F + 0.001, T.WIN[3]), G.box(T.WIN[2], F - 0.014, T.WIN[1], T.WIN[2] + 0.006, F + 0.001, T.WIN[3]))),
      winBack: m(frontQuad(T.WIN[0], T.WIN[1], T.WIN[2], T.WIN[3], F - 0.0005)),
      shell: m(G.merge(G.box(T.CAS[0], F - 0.010, T.CAS[1], T.CAS[2], F, T.CAS[3]))),
      label: m(G.merge(frontQuad(T.CAS[0] + 0.006, T.STRIP[1], T.CAS[2] - 0.006, T.CAS[3] - 0.006, F - 0.0125), frontQuad(T.CAS[0] + 0.006, T.CAS[1] + 0.006, T.CAS[2] - 0.006, T.STRIP[0], F - 0.0125))), // 가운데 띠는 비워서 릴이 보이게
      reelWin: m(frontQuad(-0.050, 0.008, 0.050, 0.032, Y0 + 0.0113)),
      hub: m(G.merge(L([[T.HUB, -0.001], [T.HUB, 0.0015], [0.0045, 0.0015], [0.0045, -0.001]], 6))),
      pack: m(L([[1, -0.0008], [1, 0.0008], [0, 0.0008]], 64)),
      dispBezel: m(G.box(T.DISP[0] - 0.005, F - 0.0012, T.DISP[1] - 0.004, T.DISP[2] + 0.005, F + 0.001, T.DISP[3] + 0.004)),
      glass: m(frontQuad(T.DISP[0], T.DISP[1], T.DISP[2], T.DISP[3], F - 0.0013)),
      keys: m(G.merge(...T.BTN_X.map((x) => G.rbox(x - T.BTN_W / 2, ky - 0.018, x + T.BTN_W / 2, ky + 0.018, T.TOP - 0.004, T.TOP + 0.010, 0.003, 0.001)))),
      icons: m(G.merge(
        flat(kz, [k0 + 0.0002, ky], [k0 + s, ky - s * 0.8], [k0 + s, ky + s * 0.8], [k0 - s + 0.0002, ky], [k0 + 0.0001, ky - s * 0.8], [k0 + 0.0001, ky + s * 0.8]),
        flat(kz, [k1 - s, ky - s * 0.85], [k1 + 0.0002, ky], [k1 - s, ky + s * 0.85], [k1 + 0.0012, ky - s * 0.8], [k1 + 0.0022, ky - s * 0.8], [k1 + 0.0022, ky + s * 0.8], [k1 + 0.0012, ky - s * 0.8], [k1 + 0.0022, ky + s * 0.8], [k1 + 0.0012, ky + s * 0.8],
          [k1 + 0.0030, ky - s * 0.8], [k1 + 0.0040, ky - s * 0.8], [k1 + 0.0040, ky + s * 0.8], [k1 + 0.0030, ky - s * 0.8], [k1 + 0.0040, ky + s * 0.8], [k1 + 0.0030, ky + s * 0.8]),
        flat(kz, [k2 - s * 0.7, ky - s * 0.7], [k2 + s * 0.7, ky - s * 0.7], [k2 + s * 0.7, ky + s * 0.7], [k2 - s * 0.7, ky - s * 0.7], [k2 + s * 0.7, ky + s * 0.7], [k2 - s * 0.7, ky + s * 0.7]),
        flat(kz, [k3 - s, ky - s * 0.8], [k3 - 0.0002, ky], [k3 - s, ky + s * 0.8], [k3 - 0.0001, ky - s * 0.8], [k3 + s - 0.0002, ky], [k3 - 0.0001, ky + s * 0.8]))),
      handle: m(G.merge(G.tube([[-0.215, 0.0, T.TOP - 0.004], [-0.205, 0.0, T.TOP + 0.050], [-0.170, 0.0, T.TOP + 0.066], [0.170, 0.0, T.TOP + 0.066], [0.205, 0.0, T.TOP + 0.050], [0.215, 0.0, T.TOP - 0.004]], 0.0085, 14),
        at(G.cyl(0.016, 0.016, T.TOP - 0.002, T.TOP + 0.006, 24), -0.215, 0), at(G.cyl(0.016, 0.016, T.TOP - 0.002, T.TOP + 0.006, 24), 0.215, 0))),
      led: m(G.box(T.DISP[2] + 0.012, F - 0.0014, 0.104, T.DISP[2] + 0.018, F + 0.001, 0.110)),
    };
    this.tex = { art: gl.createTexture(), disp: gl.createTexture() };
    this.dc = document.createElement('canvas'); this.dc.width = 1024; this.dc.height = 248; this.dispKey = '';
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

  // cassette label: cover on the left, title/artist on the right, a clear strip where the reels show through
  setCover(img, title, artist) {
    if (img !== undefined) this.img = img; if (title !== undefined) this.title = title; if (artist !== undefined) this.artist = artist;
    const W = 1024, H = Math.round(1024 * (TAPE.CAS[3] - TAPE.CAS[1] - 0.012) / (TAPE.CAS[2] - TAPE.CAS[0] - 0.012)), c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'), im = this.img;
    let bg = [180, 170, 150];
    if (im) { try { const t = document.createElement('canvas'); t.width = t.height = 16; const tx = t.getContext('2d'); tx.drawImage(im, 0, 0, 16, 16); const d = tx.getImageData(0, 0, 16, 16).data; let r = 0, g = 0, b = 0;
      for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } const n = d.length / 4; bg = [r / n * 0.85, g / n * 0.85, b / n * 0.85]; } catch (e) {} }
    x.fillStyle = 'rgb(' + bg.map(Math.round) + ')'; x.fillRect(0, 0, W, H);
    const th = Math.round(H * 0.36);
    if (im) { const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, k = Math.max(th / w, th / h); x.save(); x.beginPath(); x.rect(24, 22, th, th); x.clip(); try { x.drawImage(im, 24 + th / 2 - w * k / 2, 22 + th / 2 - h * k / 2, w * k, h * k); } catch (e) {} x.restore(); }
    const dark = (0.299 * bg[0] + 0.587 * bg[1] + 0.114 * bg[2]) < 140;
    x.fillStyle = dark ? '#fff' : '#000'; x.textBaseline = 'top';
    const fit = (t, size, maxW) => { x.font = '700 ' + size + 'px Pretendard, -apple-system, sans-serif'; let s = String(t || ''); while (s.length > 2 && x.measureText(s).width > maxW) s = s.slice(0, -2); return s === String(t || '') ? s : s.replace(/\s+$/, '') + '…'; };
    x.fillText(fit(this.title, 58, W - th - 90), th + 56, 34);
    x.globalAlpha = 0.72; x.font = '500 40px Pretendard, -apple-system, sans-serif'; x.fillText(fit(this.artist, 40, W - th - 90).replace(/^(.*)$/, '$1'), th + 56, 110); x.globalAlpha = 1;
    // window strip (reels show through): dark band with a rounded opening
    const y0 = Math.round(H * (1 - (TAPE.STRIP[1] - TAPE.CAS[1] - 0.006) / (TAPE.CAS[3] - TAPE.CAS[1] - 0.012))), y1 = Math.round(H * (1 - (TAPE.STRIP[0] - TAPE.CAS[1] - 0.006) / (TAPE.CAS[3] - TAPE.CAS[1] - 0.012)));
    x.fillStyle = 'rgba(0,0,0,.0)'; x.clearRect(0, y0, W, y1 - y0);
    x.globalAlpha = 0.6; x.font = '600 30px "SF Mono", Menlo, monospace'; x.fillStyle = dark ? '#fff' : '#000'; x.fillText('A', 30, H - 52); x.textAlign = 'right'; x.fillText('STEREO · C-60', W - 30, H - 52); x.globalAlpha = 1;
    this._upload(this.tex.art, c);
  }

  // d: { state: 'play' | 'pause' | 'stop', track, tracks, time, msg }
  setDisplay(d) {
    const key = JSON.stringify(d); if (key === this.dispKey) return; this.dispKey = key;
    const c = this.dc, x = c.getContext('2d'), W = c.width, H = c.height;
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#fff'; x.shadowColor = 'rgba(255,255,255,.75)'; x.shadowBlur = 10; x.textBaseline = 'middle';
    const mono = '"SF Mono", Menlo, Consolas, monospace';
    if (d.msg) { x.font = '600 130px ' + mono; x.textAlign = 'center'; x.fillText(d.msg, W / 2, H / 2 + 4); }
    else {
      const icon = d.state === 'play' ? '▶' : d.state === 'pause' ? '❚❚' : '■';
      x.font = '600 90px ' + mono; x.textAlign = 'left'; x.globalAlpha = 0.85; x.fillText(icon, 30, H / 2 + 6); x.globalAlpha = 1;
      x.font = '600 170px ' + mono; x.fillText(d.track ? String(d.track).padStart(2, '0') : '--', 160, H / 2 + 10);
      x.textAlign = 'right'; x.fillText(d.state === 'stop' ? String(d.tracks || 0).padStart(2, '0') : (d.time || '0:00'), W - 30, H / 2 + 10);
    }
    this._upload(this.tex.disp, c);
  }

  // st: { skin, q (0..1 how far through the album), spinL, spinR (radians), playing, lit, camera fields }
  draw(st) {
    const base = this.base, gl = this.gl, c = base.canvas, m = this.m, I = G.ident(), T = TAPE, Y0 = T.Y0;
    const dpr = Math.min(PHONE_Q() ? 1.5 : 2, window.devicePixelRatio || 1), w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const cam = base.camera({ ...st, zoom: 0, al: 3, at: [0, 0, 0.045], el: Math.min(st.el, 1.1) });
    const sk = st.skin, ex = sk ? [sk.coat || 0, sk.amb || 0] : null, off = [0, 0, 0];
    const bodyCol = (sk && sk.body) || [0.50, 0.51, 0.53], rough = (sk && sk.rough) || 0.36, metal = sk ? sk.metal : 0.85;
    const q = Math.max(0, Math.min(1, st.q || 0)), A = T.PACK1 ** 2 - T.PACK0 ** 2;
    const rl = Math.sqrt(T.PACK0 ** 2 + A * (1 - q)), rr = Math.sqrt(T.PACK0 ** 2 + A * q);          // tape moves left -> right
    const reel = (i, r, a) => G.chain(G.T(T.REEL[i][0], T.F - 0.0110, T.REEL[i][1]), FACE, G.Rz(a || 0), S3(r, r, 1));
    const hubM = (i, a) => G.chain(G.T(T.REEL[i][0], T.F - 0.0122, T.REEL[i][1]), FACE, G.Rz(a || 0));
    const spk = (i) => G.chain(G.T(T.SPK[i][0], T.F - 0.020, T.SPK[i][1]), FACE);
    const lit = st.lit == null ? 1 : st.lit;
    // [mesh, model, albedo, roughness, metalness, mode, emissive, coat/amb]
    const items = [
      [m.floor, I, [0.020, 0.020, 0.022], 0.55, 0, 5, off], [m.feet, I, BLACK, 0.8, 0, 0, off],
      [m.body, I, bodyCol, rough, metal, 0, off, ex], [m.panel, I, [0.018, 0.018, 0.020], 0.6, 0.2, 0, off],
      [m.grille, I, [0.30, 0.31, 0.33], 0.3, 1, 0, off],
      [m.ring, spk(0), CHROME, 0.16, 1, 1, off], [m.ring, spk(1), CHROME, 0.16, 1, 1, off],
      [m.cone, spk(0), [0.010, 0.010, 0.011], 0.85, 0, 0, off], [m.cone, spk(1), [0.010, 0.010, 0.011], 0.85, 0, 0, off],
      [m.cap, spk(0), [0.03, 0.03, 0.032], 0.5, 0.3, 0, off], [m.cap, spk(1), [0.03, 0.03, 0.032], 0.5, 0.3, 0, off],
      [m.winFrame, I, CHROME, 0.2, 1, 1, off], [m.winBack, I, [0.006, 0.006, 0.007], 0.9, 0, 0, off],
      [m.shell, I, [0.020, 0.020, 0.022], 0.35, 0.1, 0, off],
      [m.pack, reel(0, rl), [0.16, 0.085, 0.045], 0.5, 0, 0, off], [m.pack, reel(1, rr), [0.16, 0.085, 0.045], 0.5, 0, 0, off],
      [m.hub, hubM(0, st.spinL), [0.80, 0.79, 0.76], 0.4, 0, 0, off], [m.hub, hubM(1, st.spinR), [0.80, 0.79, 0.76], 0.4, 0, 0, off],
      [m.dispBezel, I, [0.004, 0.004, 0.005], 0.12, 0, 0, off],
      [m.keys, I, [0.42, 0.43, 0.45], 0.24, 1, 1, off], [m.icons, I, [0.012, 0.012, 0.013], 0.7, 0.1, 0, off],
      [m.handle, I, CHROME, 0.14, 1, 1, off],
      [m.led, I, [0.05, 0.015, 0.012], 0.3, 0, 0, st.playing ? [2.2, 0.25, 0.15] : off],
    ];
    // 1. shadow map
    gl.bindFramebuffer(gl.FRAMEBUFFER, base.fbo); gl.viewport(0, 0, PHONE_Q() ? 1024 : 2048, PHONE_Q() ? 1024 : 2048); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(base.dep.p); gl.uniformMatrix4fv(base.dep.u.uVP, false, base.lvp);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
    for (const [mesh, M] of items.slice(1)) { gl.uniformMatrix4fv(base.dep.u.uM, false, M); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count); }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    // 2. beauty pass
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h);
    gl.clearColor(0.004, 0.004, 0.005, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, base.tex.shadow);
    const common = (u) => { gl.uniformMatrix4fv(u.uVP, false, cam.vp); gl.uniformMatrix4fv(u.uLVP, false, base.lvp); gl.uniform3fv(u.uEye, cam.eye); gl.uniform1i(u.uShadow, 3); gl.uniform4f(u.uLamp, 0, 0, 0, 0); };
    let u = base.std.u;
    gl.useProgram(base.std.p); common(u); gl.uniform2f(u.uPivot, 9, 9); gl.uniform1f(u.uBot, TAPE.BOTTOM); gl.uniform4f(u.uFoot, 0, 0, 0.30, 0.055);
    for (const [mesh, M, col, ro, me, mode, emis, e2] of items) {
      gl.uniformMatrix4fv(u.uM, false, M); gl.uniform3fv(u.uCol, col); gl.uniform3fv(u.uEmis, emis);
      gl.uniform1f(u.uRough, ro); gl.uniform1f(u.uMetal, me); gl.uniform1i(u.uMode, mode);
      gl.uniform1f(u.uCoat, e2 ? e2[0] : 0); gl.uniform1f(u.uAmb, e2 ? e2[1] : 0);
      gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
    }
    u = this.prog.u;
    gl.useProgram(this.prog.p); common(u);
    gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u.uTex, 0); gl.uniformMatrix4fv(u.uM, false, I);
    gl.bindTexture(gl.TEXTURE_2D, this.tex.art); gl.uniform1i(u.uKind, 0);
    gl.uniform4f(u.uRect, T.CAS[0] + 0.006, T.CAS[1] + 0.006, T.CAS[2] - 0.006, T.CAS[3] - 0.006); gl.uniform1f(u.uGlow, 0);
    gl.bindVertexArray(m.label.vao); gl.drawArrays(gl.TRIANGLES, 0, m.label.count);
    gl.bindTexture(gl.TEXTURE_2D, this.tex.disp); gl.uniform1i(u.uKind, 1);
    gl.uniform4f(u.uRect, T.DISP[0], T.DISP[1], T.DISP[2], T.DISP[3]); gl.uniform1f(u.uGlow, 1.25 * lit);
    gl.bindVertexArray(m.glass.vao); gl.drawArrays(gl.TRIANGLES, 0, m.glass.count);
  }
}
const PHONE_Q = () => new URLSearchParams(location.search).get('phone') === '1';
