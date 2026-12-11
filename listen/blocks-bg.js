/* 형 2026-12-10 '그냥 이걸로 일단 넣어줘': 유리 블록 배경 (시안 design_versions/blocks/blocks3d.html).
   비스듬히 누운 바닥에 유리 블록이 깔리고 박자마다 몇 개씩 낮게 솟음 + 8박 물결, 위·아래 흐림.
   바탕 = 고른 색, 유리 다섯 색 = 그 색의 밝은·더 밝은·어두운·더 어두운·흰빛 톤. 감상실 화면과 따로 그래픽 칩 판 하나를 써서 그림 → listen.js가 그림으로 받아 씀 */
export function makeBlocks() {
const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { antialias: true, preserveDrawingBuffer: true, alpha: false }), N = 64;
if (!gl) return null;
const monoPal = (rgb) => { const [r, g, b] = rgb, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; let h = 0, s2 = 0; if (d) { s2 = d / (1 - Math.abs(2 * l - 1)); h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; if (h < 0) h += 1; }
  const hsl = (hh, ss, ll) => { ss = Math.min(1, Math.max(0, ss)); ll = Math.min(1, Math.max(0, ll)); const q = ll < 0.5 ? ll * (1 + ss) : ll + ss - ll * ss, p = 2 * ll - q, f = (t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }; return [f(hh + 1 / 3), f(hh), f(hh - 1 / 3)]; };
  return { bg: hsl(h, s2, l * 0.92), pal: [hsl(h, s2, l + 0.14), hsl(h, s2 * 0.85, l + 0.28), hsl(h, s2, l - 0.14), hsl(h, s2 * 0.5, 0.88), hsl(h, s2, l - 0.26)] }; };
const HASH = `uint hu(uint x){x^=x>>16;x*=0x7feb352dU;x^=x>>15;x*=0x846ca68bU;x^=x>>16;return x;}
float h3(int a,int b,int c){return float(hu(uint(a)*73856093U^uint(b)*19349663U^uint(c)*83492791U))/4294967295.;}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=h3(int(i.x),int(i.y),5),b=h3(int(i.x)+1,int(i.y),5),c=h3(int(i.x),int(i.y)+1,5),d=h3(int(i.x)+1,int(i.y)+1,5);return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
float eo(float x){x=clamp(x,0.,1.);return 1.-pow(1.-x,3.);}`;
const VS = `#version 300 es
precision highp float;precision highp int;
layout(location=0) in vec3 P;layout(location=1) in vec3 Nn;
uniform mat4 VP;uniform float bt,scr;uniform vec3 pal[5];uniform int NN;uniform vec3 eye;
out vec3 vN;out vec3 vC;out float vY;out vec3 vW;out vec3 vL;out float vT;
${HASH}
float lift(int i,int j){float b=floor(bt),f=bt-b,h=0.;
 for(int k=0;k<2;k++){int bb=int(b)-k;float ff=f+float(k);if(h3(i,j,bb)<0.11){h=max(h,eo(ff/0.2)*(1.-eo((ff-0.9)/0.7)));}}
 float w8=bt/8.;int wb=int(floor(w8));float wf=(w8-float(wb))*8.;
 if(((i+j+wb)&1)==0&&h3(i,j,wb+50)<0.55){float r=length(vec2(float(i)-float(int(scr))-float(NN)*.5,float(j)-float(NN)*.5))*0.22,x=wf-r;if(x>0.&&x<1.6)h=max(h,sin(x/1.6*3.14159)*0.7);}
 return h;}
void main(){int li=gl_InstanceID%NN,lj=gl_InstanceID/NN;int i=li+int(floor(scr)),j=lj;
 vec2 bx=vec2(float(li)-fract(scr)-float(NN)*.5,float(lj)-float(NN)*.5);float fr=clamp(dot(normalize(eye.xz),bx)/(float(NN)*.35),0.,1.);   /* 형 12/11 '움직임 더, 특히 앞쪽(기기 아래)': 보는 쪽에 가까운 칸일수록 더 높이 솟음 */
 float h=lift(i,j)*(0.4+0.55*fr);
 vec3 p=P;float top=0.16+h;p.y=p.y*top;                                       /* 판 두께 0.28 + 솟는 높이 */
 p.xz*=0.94;                                                                   /* 칸 사이 틈 */
 vec3 w=p+vec3(float(li)-fract(scr)-float(NN)*.5,0.,float(lj)-float(NN)*.5);
 int ci=int(h3(int(floor(float(i)/2.6+vn(vec2(float(i),float(j))*0.3)*1.6)),int(floor(float(j)/2.6+vn(vec2(float(j)*0.3+9.,float(i)*0.3))*1.6)),11)*5.);
 vC=pal[ci];vN=Nn;vY=p.y;vW=w;vL=p;vT=top;gl_Position=VP*vec4(w,1.);}`;
const FS = `#version 300 es
precision highp float;in vec3 vN;in vec3 vC;in float vY;in vec3 vW;in vec3 vL;in float vT;uniform vec3 eye;out vec4 o;
/* 형 2026-12-10 '투명으로, 너무 튀어나오지 말고': 유리 블록 — 속은 옅게 비치고 모서리만 빛남 */
void main(){vec3 n=normalize(vN);float ax=abs(n.x),ay=abs(n.y);float hx=0.47-abs(vL.x),hz=0.47-abs(vL.z),hy=min(vY,vT-vY);
 float e=ay>.5?min(hx,hz):ax>.5?min(hz,hy):min(hx,hy);
 float edge=(1.-smoothstep(0.003,0.02,e))*(ay>.5?0.8:0.55)*(0.55+0.45*smoothstep(0.17,0.3,vT));   /* 모서리는 은은하게, 솟은 블록만 또렷 */
 vec3 V=normalize(eye-vW);float fr=pow(1.-max(dot(n,V),0.),3.);
 vec3 L=normalize(vec3(-0.45,1.,0.35));float d=max(dot(n,L),0.);
 vec3 tint=vC*(0.75+0.35*d);
 float a=(ay>.5?0.22:0.12)+fr*0.22;
 vec3 c=mix(tint,vec3(1.)*0.9+vC*0.2,edge);a=max(a,edge);
 c+=vec3(1.)*pow(max(dot(reflect(-L,n),V),0.),40.)*0.5*(ay>.5?1.:0.);
 o=vec4(c*a,a);}`;
const QV = `#version 300 es
layout(location=0) in vec2 p;out vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
const BLUR = `#version 300 es
precision highp float;in vec2 v;uniform sampler2D T;uniform vec2 dir;out vec4 o;
void main(){vec4 s=vec4(0.);float w[5]=float[](0.227,0.194,0.121,0.054,0.016);s+=texture(T,v)*w[0];for(int k=1;k<5;k++){s+=texture(T,v+dir*float(k))*w[k];s+=texture(T,v-dir*float(k))*w[k];}o=s;}`;
const COMP = `#version 300 es
precision highp float;in vec2 v;uniform sampler2D S,B;out vec4 o;
/* 형 12/11 '블러가 너무 급격': 선명→흐림을 두 장 섞기 대신, 거리만큼 반경이 커지는 흐림 → 멀리선 아래 흐린 판으로 이어짐 */
void main(){float d=abs(v.y-0.48),k=pow(clamp(d/0.52,0.,1.),1.3);vec2 px=1./vec2(textureSize(S,0));float r=k*11.;vec3 c=texture(S,v).rgb*0.2;float ws=0.2;
for(int i=0;i<12;i++){float a=float(i)*0.5236+0.26,rr=r*(i%2==0?1.:0.55);c+=texture(S,v+vec2(cos(a),sin(a))*rr*px).rgb*0.0667;ws+=0.0667;}c/=ws;
o=vec4(mix(c,texture(B,v).rgb,smoothstep(0.6,1.,k)*0.85),1.);}`;
const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
const prog = (a, b) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, a)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, b)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; };
const pB = prog(VS, FS), pBl = prog(QV, BLUR), pC = prog(QV, COMP);
/* 정육면체: 바닥 y=0 ~ 위 y=1, 옆 -0.5~0.5 */
const F = [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]], vd = [];
for (const n of F) { const u = n[1] ? [1, 0, 0] : [0, 1, 0], w = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
  const c = (a, b) => [0.5 * n[0] + a * u[0] * 0.5 + b * w[0] * 0.5, 0.5 + 0.5 * n[1] + a * u[1] * 0.5 + b * w[1] * 0.5, 0.5 * n[2] + a * u[2] * 0.5 + b * w[2] * 0.5];
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) vd.push(...c(a, b), ...n); }
const vaoB = gl.createVertexArray(); gl.bindVertexArray(vaoB); const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vd), gl.STATIC_DRAW);
gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
const vaoQ = gl.createVertexArray(); gl.bindVertexArray(vaoQ); const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
const mkT = (w, h) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
let FB = null;
function fbs(W, H) { if (FB && FB.W === W && FB.H === H) return FB; const S = mkT(W, H), w4 = Math.max(1, W >> 2), h4 = Math.max(1, H >> 2), B1 = mkT(w4, h4), B2 = mkT(w4, h4);
  const fs = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fs); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, S, 0); const rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
  const f1 = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f1); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, B1, 0);
  const f2 = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f2); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, B2, 0);
  return (FB = { W, H, w4, h4, S, B1, B2, fs, f1, f2 }); }
const per = (f, a, n, fa) => { const t = 1 / Math.tan(f / 2); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (fa + n) / (n - fa), -1, 0, 0, 2 * fa * n / (n - fa), 0]; };
const look = (e, c) => { const z = norm(sub(e, c)), x = norm(cross([0, 1, 0], z)), y = cross(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
const mul = (a, b) => { const o = new Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return o; };
const U = (p, n) => gl.getUniformLocation(p, n);

function render(t, bt, rgb, W, H, az, el) { if (az == null) az = 0.785; if (el == null) el = 0.687; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } const fb = fbs(W, H), MP = monoPal(rgb), BGC = MP.bg, PAL = MP.pal;
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb.fs); gl.viewport(0, 0, W, H); gl.clearColor(BGC[0], BGC[1], BGC[2], 0.999);   /* 1이면 listen.js의 바탕 가로채기(clearColor)가 이 판에도 끼어듦 → 0.999 (판이 불투명이라 똑같음) */ gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.useProgram(pB); const asp = W / H, D = 27, ce = Math.cos(el), eye = [D * ce * Math.sin(az), D * Math.sin(el), D * ce * Math.cos(az)];   /* 형 2026-12-10 '각도만 밑바닥 기울기에 맞게': 기기 첫 화면과 같은 내려다보는 각도·도는 각도 */
  const vp = mul(per(asp < 1 ? 0.9 : 0.55, asp, 1, 90), look(eye, [0, 0, 0]));
  gl.uniformMatrix4fv(U(pB, 'VP'), false, vp); gl.uniform3fv(U(pB, 'eye'), eye); gl.uniform1f(U(pB, 'bt'), bt); gl.uniform1f(U(pB, 'scr'), t * 0.35); gl.uniform1i(U(pB, 'NN'), N); gl.uniform3fv(U(pB, 'pal'), PAL.flat());
  gl.bindVertexArray(vaoB); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, N * N); gl.disable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
  gl.bindVertexArray(vaoQ); gl.useProgram(pBl); gl.uniform1i(U(pBl, 'T'), 0); gl.activeTexture(gl.TEXTURE0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb.f1); gl.viewport(0, 0, fb.w4, fb.h4); gl.bindTexture(gl.TEXTURE_2D, fb.S); gl.uniform2f(U(pBl, 'dir'), 1.6 / fb.w4, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb.f2); gl.bindTexture(gl.TEXTURE_2D, fb.B1); gl.uniform2f(U(pBl, 'dir'), 0, 1.6 / fb.h4); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(pC); gl.uniform1i(U(pC, 'S'), 0); gl.uniform1i(U(pC, 'B'), 1);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, fb.S); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, fb.B2); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.activeTexture(gl.TEXTURE0); }
return { cv, render };
}
