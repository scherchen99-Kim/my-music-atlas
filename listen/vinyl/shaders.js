// GLSL. Physically based shading (GGX + Fresnel) under a small procedural studio: one shadowed key
// softbox overhead, a cool rim strip from behind, a faint fill. The disc shader additionally draws
// the actual spiral (from the lathe's radius table) and scatters light according to how hard each
// revolution is modulated (from the cut groove data).

const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
export const KEY = unit([-0.38, 0.30, 0.87]); /* 주 조명을 더 위로 → 그림자 짧게 (형 2026-11-29) */
const RIM = unit([0.55, 0.78, 0.30]), FILL = unit([0.30, -0.80, 0.50]), STRIP = unit([-0.92, -0.10, 0.38]);
const v3 = (v) => `vec3(${v.map((x) => x.toFixed(5)).join(', ')})`;

export const COMMON = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
uniform sampler2DShadow uShadow; uniform float uZero; /* 늘 0: 윈도우가 반복문을 펼쳐 번역하지 않게 (12/20) */
#ifdef D3D
#define NN(n) (n + int(uZero))
#else
#define NN(n) n
#endif
 uniform mat4 uLVP; uniform vec3 uEye; uniform vec4 uLamp; uniform vec3 uLampC;   // lamp: xyz, on · 불빛 색 (LP 3 DJ = 파랑, 형 2026-12-07)
uniform vec4 uFoc, uFlA, uFlB; /* 바닥 그늘 (형 12/14 '바닥에 그림자 넣어 입체감'): uFlA 수납장 바닥 자리 x0,y0,x1,y1 · uFlB 스탠드 받침 x,y,반지름,바닥 높이 */ /* 형 12/14 'TV 방: 사방을 눌러 TV에 집중' — xyz 가운데, w 세기 */ uniform vec4 uScrA, uScrB, uScrO; uniform vec3 uScrC; uniform float uToon; uniform float uDark; uniform vec4 uAmpL; uniform vec3 uAmpO, uDeckB0, uDeckB1; uniform vec4 uLampL; uniform vec2 uLampF; uniform vec3 uLampE, uLampB; uniform vec4 uLampD; /* 스탠드 종류마다: E 길쭉한 빛의 반길이, B 받침이 가리는 바닥 그늘(안·밖 반지름·진하기), D 갓이 막아 나가는 방향과 퍼짐 */ /* 스탠드 바닥 높이, 크기 */ uniform vec3 uLampH; uniform vec3 uSpk0, uSpk1, uSpkR0, uSpkR1; uniform float uSpkRad; uniform vec4 uLedL; uniform vec4 uDay; uniform vec4 uGlb[3]; /* 형 12/16 CD 색 방 젖빛 공 조명: xyz 자리, w 세기 — 공은 광원이라 그림자 대신 벽·바닥에 은은한 빛 */ /* 형 12/14 라디오·TV 햇살 거실: xyz 해 방향, w 세기 (0 = 끔) */   // uDark: 무드 (형 12/12 진공관 앰프 — 방 불 끄고 관 불빛만)
//   // uToon: 일러스트 모드 (형 2026-12-01 시안) — 같은 3D를 납작한 면 색 3단계로   // TV 화면 = 네모 면광원 (형 2026-12-01): A 화면 x0,z0,x1,z1 · B (화면 y, 세기, 앞판 y) · O 앞판 구멍 · C 빛 색
const vec3 L1 = ${v3(KEY)}, L2 = ${v3(FILL)}, L3 = ${v3(RIM)}, LS = ${v3(STRIP)};
const vec3 KEYC = vec3(2.5, 2.38, 2.2), RIMC = vec3(0.55, 0.62, 0.75), FILLC = vec3(0.16, 0.16, 0.18); /* 보조 조명 올림 → 그림자 속이 덜 까맣게, 경계는 그대로 (형 2026-11-29) */
float gPic = 0.0;   /* 1 = 인쇄된 그림(재킷·라벨·그림 판): 아래 '검정 마감도 최소 이만큼은 빛을 받음'을 빼서 어두운 부분 명암을 원본대로 (형 12/13 '얼굴이 시커멓게 떡지는데') */
float gCoat = 0.0, gAmb = 0.0, gFlat = 0.0, gShMin = 0.0; /* 바닥 그림자 최소 밝기 (형 2026-11-29) */   // gFlat: 칠한 윗판은 스포트 얼룩 없이 깨끗한 그라데이션   // Album Library: 칠한 몸체용 클리어코트·주변광 (형 2026-11-28)
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float softbox(vec3 r, vec3 d, vec3 u, vec2 half_, float s) {
  float t = dot(r, d); if (t <= 0.02) return 0.0;
  u = normalize(u - d * dot(u, d)); vec3 w = cross(d, u), p = r / t - d;
  vec2 e = smoothstep(half_ + s, half_ - s, abs(vec2(dot(p, u), dot(p, w))));
  return e.x * e.y;
}
/* 형 12/12 '스탠드는 왼쪽 뒤인데 오른쪽에서 빛이 오는 거 같아, 바닥 반사가 옆면보다 밝아': 방 조명의 오른쪽 뒤 푸른 빛(RIM)과 왼쪽 띠(STRIP)는 무드에서 완전히 끔 — 스탠드와 같은 왼쪽 뒤 위 조명(KEY)만 아주 조금 남음 */
float roomK() { return 1.0 - clamp(uDark * 1.25, 0.0, 1.0); }
float dimK() { return 1.0 - uDark * 0.84; }   /* 형 12/14 '같은 검정·같은 각도인데 무드는 그냥 시커매': 무드에서도 방 빛을 다 끄지 않고 16% 남겨 기기 모양(모서리·윗판 결)이 보이게 */
/* 형 12/14 햇살 거실: 왼쪽 벽 창(x = -0.95)을 지나 들어온 햇빛 — 창틀(가로 3·세로 2칸)의 그림자, 멀수록 경계가 흐려짐 */
uniform vec3 uSunC; uniform vec4 uGobo; uniform vec4 uCtA[6]; uniform vec3 uCtB[6]; uniform float uCtZ;   /* 형 12/14 '그림자가 평면적': 물건 바로 밑 닿는 그늘 — A (가운데 x,y, 반폭, 반깊이), B (돌린 각, 모서리 둥글기), Z 윗판 높이 */
float contactK(vec3 P) { if (abs(P.z - uCtZ) > 0.004) return 1.0; float k = 1.0;
  for (int i = 0; i < 6; i++) { vec4 A = uCtA[i]; if (A.z <= 0.0) continue; float c = cos(uCtB[i].x), s = sin(uCtB[i].x); vec2 q = P.xy - A.xy; q = vec2(c * q.x + s * q.y, -s * q.x + c * q.y);
    float r = uCtB[i].y; vec2 e = abs(q) - (A.zw - r); float d = max(length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - r, 0.0);
    k *= 1.0 - uCtB[i].z * (0.36 * exp(-d / 0.004) + 0.12 * exp(-d / 0.018)); }   /* 형 12/14 '바로 아래는 그늘' → '너무 과해, 특히 라디오': 물건마다 진하기(B.z), 라디오는 발로 떠 있어 옅게 */
  return k; }   /* 형 12/14 햇살 고르기: 해 색(시간대) / 창 그림자 x 종류(0 격자 1 가로 블라인드 2 세로 블라인드 3 나뭇잎 4 얇은 커튼) y 날 간격 z 열림 w 시간 */
#define SUNC uSunC
float gHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float gNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(gHash(i), gHash(i + vec2(1, 0)), f.x), mix(gHash(i + vec2(0, 1)), gHash(i + vec2(1, 1)), f.x), f.y); }
uniform sampler2D uLeaf;   /* 몬스테라 잎 모양 (형 12/19 '저런 나뭇잎이 흔들려야'): 흰 = 빛을 가림 */
float leafS(vec2 w, vec2 at, float ang, float size, float ph, float bl) { float T = uGobo.w, a = ang + 0.050 * sin(T * 0.62 + ph) + 0.020 * sin(T * 1.37 + ph * 2.3); vec2 q = w - at - vec2(0.010 * sin(T * 0.41 + ph), 0.0); float c = cos(a), s = sin(a); q = vec2(c * q.x + s * q.y, -s * q.x + c * q.y) / size; q.x /= 0.80 + 0.10 * sin(ph * 5.0) + 0.05 * sin(T * 0.5 + ph * 1.7); q += vec2(0.5, 0.293);
  if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) return 0.0; float b = bl / size, ld = max(log2(b * 1024.0) - 0.6, 0.0), v = 0.0; for (int i = 0; i < 8; i++) { float g = float(i) * 2.39996, rr = sqrt((float(i) + 0.5) / 8.0) * b * 1.1; v += textureLod(uLeaf, q + rr * vec2(cos(g), sin(g)), ld).r; } return v / 8.0; }
float monstera(vec2 w, float t) { float b = 0.004 + 0.0055 * t, k = 1.0;   /* 가까운 잎은 또렷, 먼 잎은 흐리게 */
  k *= 1.0 - leafS(w, vec2(-1.04, 0.36), -0.86, 0.66, 0.0, b * 0.7); /* 뒤쪽 잎 뺌 (형 12/19 '앞쪽은 괜찮은데 뒤에 나뭇잎은 거슬림') */ k *= 1.0 - leafS(w, vec2(-1.30, 1.16), -2.10, 0.70, 3.1, b * 0.8);
   return k; }
uniform vec3 uKeyP; /* 형 12/19 'CD 밤모드, 천장조명 활용': 밤엔 해 대신 천장 펜던트 자리에서 오는 빛 (uGobo.x = -2) */ bool penOn() { return uGobo.x < -1.5; } vec3 dayL(vec3 P) { return penOn() ? normalize(uKeyP - P) : uDay.xyz; }
float gQg = 1.0; /* 윈도우 번역 시간 줄이기 (12/20): PRE = 한 점에서 한 번만 셈 */ float goboX(vec3 P) { if (penOn()) { vec3 g = uKeyP - P; return 1.0 / (1.0 + dot(g, g) / uGobo.y); } if (uGobo.x < -0.5) return uGobo.y; /* 방 없는 화면(아이폰 세로 단색 바탕): 창·나무 그림자 없이 고른 빛 (형 12/19) */ vec3 L = uDay.xyz; if (L.x > -0.05) return 1.0; float t = (-0.95 - P.x) / L.x, fd = uGobo.x > 4.5 ? smoothstep(0.55, -0.30, -0.95 - P.x) : 1.0; if (t <= 0.0 && uGobo.x < 4.5) return 0.0; t = max(t, 0.0); vec3 Q = P + L * t;   /* 형 12/14 '벽 조명 칼같이 짤리는 거 여전': 큰 창(5)은 창 면에서 칼같이 끊지 말고 앞뒤 85cm에 걸쳐 서서히 */   /* 형 12/14 '이거 언제 고침': 창 면보다 바깥(왼쪽 벽·그 앞 바닥)이 햇빛 다 받아 경계가 칼같이 갈렸음 → 창 밖은 햇빛 없음 */
  float ty = uGobo.x; vec2 w = vec2(Q.y, Q.z), lo = vec2(-1.05, -0.02), hi = vec2(0.30, 1.05); float b = (ty > 3.5 ? 0.03 : 0.002) + (ty > 3.5 ? 0.06 : 0.010) * t;
  if (ty > 9.5) { vec2 lo2 = vec2(-1.45, -0.20), hi2 = vec2(0.42, 1.50), cs3 = (hi2 - lo2) / vec2(3.0, 2.0); float b2 = 0.010 + 0.035 * t; vec2 e2 = smoothstep(lo2 - b2, lo2 + b2, w) * smoothstep(hi2 + b2, hi2 - b2, w), g3 = abs(fract((w - lo2) / cs3 + 0.5) - 0.5) * cs3, gg = smoothstep(vec2(0.030 - b2), vec2(0.030 + b2), g3); return e2.x * e2.y * mix(0.10, 1.0, gg.x * gg.y); }   /* 10 = 창문 햇살만, 가만히 (형 12/20 '화면 끊어지는 느낌, 나뭇잎을 빼자') */
  if (ty > 8.5) { float b2 = 0.02 + 0.05 * t, win = smoothstep(-1.45 - b2, -1.45 + b2, w.x) * smoothstep(0.42 + b2, 0.42 - b2, w.x) * smoothstep(1.50 + b2, 1.50 - b2, w.y); return win * mix(0.05, 1.0, monstera(w, t)); }   /* 9 = 몬스테라 (형 12/19) */
  if (ty > 7.5) { float b2 = 0.03 + 0.06 * t, win = smoothstep(lo.x - b2, lo.x + b2, w.x) * smoothstep(hi.x + b2, hi.x - b2, w.x) * smoothstep(lo.y - b2, lo.y + b2, w.y) * smoothstep(hi.y + b2, hi.y - b2, w.y);   /* 8 = 레트로 방 나뭇잎 (형 12/15 '나뭇잎 비치는 그걸로'): 라디오 나뭇잎(3) + 창 밖은 서서히 */
    vec2 q = w * 7.0 + vec2(sin(uGobo.w * 0.7) * 0.25, sin(uGobo.w * 0.53 + 1.3) * 0.18) * smoothstep(-0.2, 1.0, w.y); float n = gNoise(q) * 0.6 + gNoise(q * 2.3 + 4.1) * 0.4, lit = smoothstep(0.50 - b * 8.0 - 0.04, 0.50 + b * 8.0 + 0.04, n); vec2 cs2 = (hi - lo) / vec2(3.0, 2.0), g2 = abs(fract((w - lo) / cs2 + 0.5) - 0.5) * cs2; float gr2 = smoothstep(0.016 - b2 * 0.5, 0.016 + b2 * 0.5, g2.x) * smoothstep(0.016 - b2 * 0.5, 0.016 + b2 * 0.5, g2.y); return fd * win * gr2 * mix(0.12, 1.0, lit); }
  if (ty > 5.5) { float bb = 0.03 + 0.06 * t, win = smoothstep(lo.x - bb, lo.x + bb, w.x) * smoothstep(hi.x + bb, hi.x - bb, w.x) * smoothstep(lo.y - bb, lo.y + bb, w.y) * smoothstep(hi.y + bb, hi.y - bb, w.y);   /* 6 = 레트로 방 가로 블라인드 (형 12/15 '라디오에 썼던 블라인드 효과'): 라디오 블라인드 + 창 밖은 서서히 */
    float p = mix(0.022, 0.24, uGobo.y), hw = (1.0 - mix(0.10, 0.92, uGobo.z)) * p * 0.5, d = abs(fract((ty > 6.5 ? w.x : w.y) / p) - 0.5) * p, sb = 0.002 + 0.010 * t;   /* 7 = 세로 블라인드 */ return fd * win * smoothstep(hw - sb * 0.7, hw + sb * 0.7, d); }
  if (ty > 4.5) { float bb = 0.07 + 0.14 * t; return fd * smoothstep(lo.x - bb, lo.x + bb, w.x) * smoothstep(hi.x + bb, hi.x - bb, w.x) * smoothstep(lo.y - bb, lo.y + bb, w.y) * smoothstep(hi.y + bb, hi.y - bb, w.y); }   /* 5 = 큰 창 하나로 넓게 번지는 빛만 (형 12/14 '라디오처럼 자잘하게 말고 심플하게 빛 들어온다는 느낌') */
  float inW = smoothstep(lo.x - b, lo.x + b, w.x) * smoothstep(hi.x + b, hi.x - b, w.x) * smoothstep(lo.y - b, lo.y + b, w.y) * smoothstep(hi.y + b, hi.y - b, w.y);
  vec2 cs = (hi - lo) / vec2(3.0, 2.0), g = abs(fract((w - lo) / cs + 0.5) - 0.5) * cs; float bw = 0.016;
  float grid = smoothstep(bw - b, bw + b, g.x) * smoothstep(bw - b, bw + b, g.y);
  if (ty < 0.5) return inW * grid;
  if (ty < 2.5) { float p = mix(0.022, 0.10, uGobo.y), hw = (1.0 - mix(0.10, 0.92, uGobo.z)) * p * 0.5, d = abs(fract((ty < 1.5 ? w.y : w.x) / p) - 0.5) * p;   /* 블라인드: 날 간격 p, 열림만큼 빛 */
    return inW * smoothstep(hw - b * 0.7, hw + b * 0.7, d); }
  if (ty < 3.5) { vec2 q = w * 7.0 + vec2(sin(uGobo.w * 0.7) * 0.25, sin(uGobo.w * 0.53 + 1.3) * 0.18) * smoothstep(-0.2, 1.0, w.y);   /* 나뭇잎: 창 너머 나무가 살랑 */
    float n = gNoise(q) * 0.6 + gNoise(q * 2.3 + 4.1) * 0.4, lit = smoothstep(0.50 - b * 8.0 - 0.04, 0.50 + b * 8.0 + 0.04, n); return inW * grid * mix(0.12, 1.0, lit); }
  return inW * mix(1.0, grid, 0.35) * (0.62 + 0.06 * sin(w.x * 55.0 + sin(w.x * 9.0) * 2.0)); }
#ifdef PRE
#define gobo(P) gQg
#else
#define gobo(P) goboX(P)
#endif
/* 얇은 커튼: 흐리고 부드럽게, 주름 결만 살짝 */
float gSil = 0.0;   /* 1 = 관 꼭대기 은막: 방에 없는 조명(스튜디오 조명판)을 비추지 않고 어두운 방의 은은한 명암만 (형 12/13 '문양 같은 허연 게 보기 싫어') */
uniform float uDayLP; /* 형 12/16 LP 낮 방: 벽이 없어 낮게 보면 바닥이 하얀 빈 조명을 비춰 허옇게 → 따뜻하고 어두운 방 색을 비춤 */
vec3 env(vec3 r, float rough) {                      // what a reflection sees: a dark room with softboxes
  float s = 0.02 + 0.9 * rough, k = 1.0 / (1.0 + 7.0 * rough * rough);
  vec3 c = vec3(0.010, 0.010, 0.013) + 0.022 * smoothstep(-0.3, 0.7, r.z);
  if (uDay.w > 0.0) {   /* 햇살 거실: 밝은 벽·천장이 비치고, 왼쪽 창이 크게 밝게 */
    vec3 d = mix(vec3(0.62, 0.47, 0.30), vec3(0.50, 0.48, 0.45), smoothstep(-0.10, 0.25, r.z)) * mix(1.0, 0.55, smoothstep(0.2, 0.9, r.x)) + 30.0 * k * softbox(r, normalize(vec3(-1.0, 0.10, 0.02)), vec3(0.0, 1.0, 0.0), vec2(0.55, 0.50), s) + 12.0 * k * softbox(r, normalize(vec3(-1.0, -0.25, 0.35)), vec3(0.0, 1.0, 0.0), vec2(0.40, 0.32), s) + 1.2 * smoothstep(0.55, 1.0, r.z)   /* 형 12/14 '처음 은색이 나았어·지금은 독 묻은 색': 위를 보는 면(숟가락)에 높은 창빛과 밝은 천장이 비치게 */ * vec3(1.0, 0.95, 0.86);   /* 형 12/14 '도자기 반사': 아래는 나무 탁자, 오른쪽은 그늘진 방, 왼쪽 창은 밝게 — 유약에 비치는 명암 */
    if (uDayLP > 1.5) { vec3 wd = normalize(vec3(-0.80, -0.50, 0.34)), wu = vec3(0.0, 0.0, 1.0), wr = normalize(cross(wd, wu)); float pn = 0.0; for (int i = 0; i < 4; i++) { vec3 pd = normalize(wd + wr * (i % 2 == 0 ? -0.17 : 0.17) + wu * (i < 2 ? -0.20 : 0.20)); pn += softbox(r, pd, wu, vec2(0.175, 0.145), 0.012 + 0.9 * rough); }   /* 새 방: 유광 면에 창살 있는 창이 또렷이 비침 */
      d = vec3(0.085, 0.066, 0.050) * (0.55 + 0.45 * smoothstep(-0.2, 0.7, r.z)) + vec3(1.0, 0.90, 0.74) * 9.0 * k * pn; }
    else if (uDayLP > 0.5) d = vec3(0.075, 0.055, 0.040) * (0.6 + 0.4 * smoothstep(-0.2, 0.6, r.z)) + 0.35 * d * smoothstep(0.15, 0.7, r.z);   /* LP 낮: 수평 쪽은 어두운 나무 방, 위쪽만 은은히 밝게 */
    d *= mix(vec3(1.0), vec3(0.13, 0.16, 0.22), min(uDark * 1.18, 1.0));   /* 형 12/19 밤 거실: 창이 어두우니 비치는 것도 어둡고 푸르게 */
    if (uGobo.x < -1.5) { float a = dot(r, normalize(uKeyP)), w = 0.07 + 0.55 * rough; d = mix(vec3(0.17, 0.12, 0.095), vec3(0.36, 0.31, 0.26), smoothstep(-0.1, 0.7, r.z)) + vec3(0.46, 0.39, 0.32) * smoothstep(0.1, 0.9, -r.y) /* 불빛 받은 앞쪽 방이 은색 앞판에 비침 */ + vec3(0.95, 0.76, 0.56) * pow(max(a, 0.0), 4.0) + vec3(9.0, 6.6, 4.0) * k * smoothstep(cos(w + 0.03 + s), cos(w), a) * min(1.0, 0.006 / (w * w)); }   /* 펜던트 밤: 어두운 방 + 천장의 둥근 불빛이 은은하게 비침 */
    c = mix(c + 7.0 * k * softbox(r, L1, vec3(1.0, 0.0, 0.0), vec2(0.55, 0.30), s) * vec3(1.0, 0.95, 0.88), d, uDay.w); return c; }
  if (gSil > 1.5) { float h = smoothstep(-0.10, 0.80, r.z); return mix(gSil > 2.5 ? vec3(0.095, 0.096, 0.098) : vec3(0.020, 0.019, 0.018), vec3(0.60, 0.605, 0.63), h * h) + vec3(0.15, 0.065, 0.022) * (gSil > 2.5 ? 0.35 : 1.0) * (1.0 - smoothstep(-0.55, 0.05, r.z)) + vec3(0.75) * smoothstep(0.80, 0.98, dot(r, vec3(-0.45, -0.35, 0.822))) + (gSil > 2.5 ? vec3(0.42, 0.42, 0.43) * smoothstep(0.80, 1.0, dot(normalize(r.xy + 1e-5), vec2(-0.62, -0.785))) * (1.0 - smoothstep(0.3, 0.8, r.z)) : vec3(0.0)); }   /* 크롬 탑 (형 12/22 '시커멓게 안 되게'): 위는 밝게, 옆은 어둡게, 아래는 바닥의 따뜻한 빛 — 무늬 없이 매끈하게 */
  if (gSil > 0.5) return vec3(0.008, 0.008, 0.009) + vec3(0.085, 0.082, 0.080) * pow(smoothstep(-0.35, 1.0, r.z), 2.0);
  c += 7.0 * k * softbox(r, L1, vec3(1.0, 0.0, 0.0), vec2(0.55, 0.30), s) * vec3(1.0, 0.95, 0.88);
  c += roomK() * 3.0 * k * softbox(r, LS, vec3(0.0, 1.0, 0.0), vec2(0.60, 0.07), s) * vec3(0.80, 0.88, 1.0);
  c += roomK() * 4.0 * k * softbox(r, L3, vec3(0.0, 0.0, 1.0), vec2(0.34, 0.10), s) * vec3(0.85, 0.92, 1.0);
  return c;
}
uniform vec4 uTopL; /* 형 12/20 '전체가 블랙, 조명 하나 더 써서 윗면 밝은 느낌': xyz 위 조명 자리, w 세기. 켜지면 나뭇잎 그림자도 이 부품엔 안 짐 ('윗면 아래쪽 검은 얼룩') */ uniform float uTopS; /* 형 12/18 'CD 버튼 그림자 거슬려, 상단만 조명 조정': 컬러 방 햇빛을 이 부품에서만 부드럽게 (0 = 끔) */
uniform float uShSoft; /* 투명 기기: 유리 너머 바닥 그림자를 흐리고 연하게 (형 2026-12-09 '도드라진다, 블러에 약하게') */
float gQs = 1.0; /* 윈도우 번역 시간 줄이기 (12/20): PRE = 한 점에서 한 번만 셈 */ float shadowX(vec3 P, vec3 N) {
  vec4 q = uLVP * vec4(P + N * 0.0012, 1.0); vec3 s = q.xyz / q.w * 0.5 + 0.5;
  if (s.x < 0.0 || s.x > 1.0 || s.y < 0.0 || s.y > 1.0 || s.z > 1.0) return 1.0;
  float a = 0.0, t = 1.4 / 4096.0; /* 그림자 지도 4096 (형 2026-12-09) */   /* 원래 그림자로 되돌림 (형 2026-11-29: 부드럽게 하니 제품 표면이 뭉개짐) */
  if (uShSoft > 0.5) { float b = 0.0, w = 5.0 / 4096.0; for (int i = -3; i <= 3; i++) for (int j = -3; j <= 3; j++) b += textureLod(uShadow, vec3(s.xy + vec2(float(i) + 0.5 * float(j & 1), float(j)) * w, s.z - 0.0012), 0.0); return mix(1.0, b / 49.0, 0.55); }
  float tz = float(textureSize(uShadow, 0).x); if (tz < 4000.0) { float u = 1.0 / tz; /* 형 12/16 '밝은 색에서 그림자 계단 흉함': 아이폰 2048 지도에 4096용 좁은 3×3을 쓰던 것 → 4×4 넓게 */ for (int i = 0; i < 4; i++) for (int j = 0; j < 4; j++) a += textureLod(uShadow, vec3(s.xy + (vec2(float(i), float(j)) - 1.5) * u * 1.1, s.z - 0.0028), 0.0); return a / 16.0; }   /* 형 12/16 '1024로 줄이니 그림자 깨짐, 줄 모양 안 생기게': 작은 그림자 지도(아이폰)는 4×4칸을 칸 간격으로 읽어 경계를 부드럽게 + 줄무늬(자기 그림자) 막게 띄움 */
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) a += textureLod(uShadow, vec3(s.xy + vec2(float(i), float(j)) * t, s.z - 0.0009), 0.0);
  return a / 9.0;
}
#ifdef PRE
#define shadow(P, N) gQs
#else
#define shadow(P, N) shadowX(P, N)
#endif

float pool(vec3 P) { return mix(0.05, 1.0, smoothstep(0.95, 0.20, length(P.xy - vec2(0.04, 0.0)))); }   // the key is a spot
float gSpec = 1.0;   /* 바닥에 진짜 반사가 켜지면 0: 가짜 윤기(관·스탠드 빛의 번들거림)가 앰프 앞면 자리까지 덮던 것 (형 12/12 '이 반사가 맞나') */
vec3 brdf(vec3 N, vec3 V, vec3 L, vec3 F0, vec3 diff, float rough) {
  float nl = max(dot(N, L), 0.0); if (nl <= 0.0) return vec3(0.0);
  vec3 H = normalize(L + V); float nh = max(dot(N, H), 0.0), nv = max(dot(N, V), 1e-3), a = rough * rough, a2 = a * a;
  float d = nh * nh * (a2 - 1.0) + 1.0, D = min(a2 / (3.14159 * d * d), 40.0), k = (rough + 1.0) * (rough + 1.0) / 8.0;
  vec3 F = F0 + (1.0 - F0) * pow(1.0 - max(dot(H, V), 0.0), 5.0);
  return (diff + gSpec * D * F / (4.0 * (nl * (1.0 - k) + k) * (nv * (1.0 - k) + k))) * nl;
}
vec3 toonShade(vec3 P, vec3 N, vec3 alb, float ao) {   // 일러스트: 반사·결 없이 면 색 + 밝음/중간/그늘 3단 + 둥근 가장자리에 가는 선
  if (uToon > 1.5) return max(alb.r, max(alb.g, alb.b)) > 0.0001 ? vec3(0.03) : vec3(0.0); /* 색 없는 유리 반사 덧칠(더하기)은 0 */               // 선만 (형 2026-12-01): 모든 면을 어두운 바탕과 같은 색으로 — 흰 선만 보이게
  vec3 V = normalize(uEye - P); float l = max(dot(N, L1), 0.0) * (N.z > 0.7 ? 0.3 + 0.7 * shadow(P, N) : 1.0) * mix(0.6, 1.0, ao); /* 그림자는 위를 보는 면(바닥·윗판)에만 — 옆면·곡면에 얼룩진 그림자 띠가 각도마다 생겼다 사라지던 것 (형 2026-12-01: 누름쇠 허리) */
  float b = l > 0.5 ? 1.0 : l > 0.18 ? 0.78 : 0.58, nv = dot(N, V);
  vec3 c = alb * b * 1.25 + alb * 0.12;
  return c; /* 가장자리 어둡게 하던 가짜 선은 뺌 — 진짜 선(outline)이 따로 그려짐 (형 2026-12-01: 누름쇠 아래 점점이) */
}
float ampBox(vec3 o, vec3 d, vec3 b0, vec3 b1) {   /* 선분 o→o+d 가 상자를 지나면 1 */
  vec3 dd = d + vec3(1e-6) * sign(d + vec3(1e-9)), t0 = (b0 - o) / dd, t1 = (b1 - o) / dd, tn = min(t0, t1), tf = max(t0, t1);
  float a = max(max(tn.x, tn.y), tn.z), b = min(min(tf.x, tf.y), tf.z); return (a < b && b > 1e-3 && a < 0.999) ? 1.0 : 0.0;
}
float spkBox(vec3 o, vec3 d, vec3 b0, vec3 b1) {   /* 형 12/14 '둥근 스피커인데 그림자는 네모': 북셸프 스피커(모서리 반지름 uSpkRad)는 둥근 상자로 가림을 셈 — 네모 상자로 걸러낸 뒤 그 구간을 10점 찍어 둥근 상자 안에 드는지 봄 */
  if (uSpkRad <= 0.0) return ampBox(o, d, b0, b1);
  vec3 dd = d + vec3(1e-6) * sign(d + vec3(1e-9)), t0 = (b0 - o) / dd, t1 = (b1 - o) / dd, tn = min(t0, t1), tf = max(t0, t1);
  float a = max(max(max(tn.x, tn.y), tn.z), 1e-3), b = min(min(min(tf.x, tf.y), tf.z), 0.999); if (a >= b) return 0.0;
  vec3 c = (b0 + b1) * 0.5, h = (b1 - b0) * 0.5 - uSpkRad;
  for (int i = 0; i < 10; i++) { vec3 p = o + d * mix(a, b, (float(i) + 0.5) / 10.0), q = abs(p - c) - h; if (length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - uSpkRad < 0.0) return 1.0; }
  return 0.0;
}
float rrectD(vec2 p, vec2 b0, vec2 b1, float r) { vec2 q = abs(p - (b0 + b1) * 0.5) - (b1 - b0) * 0.5 + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }   /* 둥근 바닥 사각형까지 거리 */
float skinBox(vec3 o, vec3 d, vec3 b0, vec3 b1) { vec3 q = min(o - b0, b1 - o); float dp = min(min(q.x, q.y), b1.z - o.z); return dp > 0.0 && dp < 0.0031 && o.z - b0.z > 0.0031 && o.z > uLampF.x + 0.0015 ? 0.0 : ampBox(o, d, b0, b1); }   /* 형 12/16 '턴테이블 하단 흰색 라인': 상자 밑면이 바닥보다 1.5cm 아래라, 상자 테두리 안쪽 3mm 바닥 띠도 겉면으로 쳐서 불이 켜졌음 → 바닥은 예외에서 뺌 */   /* 형 12/14 'LP1·3 턴테이블 바닥에 네모칸': 바닥 면(상자 밑면)은 겉껍질로 치지 않음 — 다리 안쪽 바닥이 불 켜진 네모로 보였음 */   /* 형 12/14 'TAPE 1 귀퉁이 조명이 말이 안 돼': 둥근 모서리 면은 기기 상자 안쪽(최대 3.5mm)에 있어 상자에 가린 걸로 잘못 계산돼 띠처럼 어두웠음 → 상자 겉 3mm 안쪽의 겉면은 제 상자에 안 가림 */
float skinBox2(vec3 o, vec3 d, vec3 b0, vec3 b1) { vec3 q = min(o - b0, b1 - o); return min(q.x, min(q.y, q.z)) > 0.0 ? 0.0 : spkBox(o, d, b0, b1); }   /* 스피커: 그 상자 안은 전부 스피커 제 겉면 → 제 상자에 안 가림 (형 12/14 무드 방 스피커 3 둥근 모서리) */
float rectD(vec2 p, vec2 b0, vec2 b1) { vec2 q = abs(p - (b0 + b1) * 0.5) - (b1 - b0) * 0.5; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }   /* 바닥 점에서 기기 바닥 사각형까지 거리 */
/* 무드 불빛의 진짜 그림자 (형 12/12 '제일 중요한 암이랑 바늘이 그림자가 없어 붕 뜬 느낌'): 위에서 본 깊이 그림 하나. 처음엔 스탠드·관·바로 위 셋이었는데 암 그림자가 두 갈래, 옆면에 얼룩 → 하나만 (형 '두 갈래로 나누었넹'). 가리는 것이 가까우면 또렷하고 멀면 불빛 크기만큼 퍼짐. K = 가까운 끝, 먼 끝, 화각, 불빛 반지름(0 = 끔) */
uniform sampler2D uLsT; uniform mat4 uLsV; uniform vec4 uLsK; uniform float uLsG;
float lsInv(sampler2D T, vec2 uv, vec4 K) { float d = textureLod(T, uv, 0.0).r; return d >= 0.99999 ? 0.0 : (K.y + K.x - (2.0 * d - 1.0) * (K.y - K.x)) / (2.0 * K.x * K.y); }   /* 1 / 거리 */
float gQr = 1.0; /* 윈도우 번역 시간 줄이기 (12/20): PRE = 한 점에서 한 번만 셈 */ float roomShX(sampler2D T, mat4 V, vec4 K, vec3 P, vec3 N) {
  if (K.w <= 0.0) return 1.0;
  vec2 e = max(uDeckB0.xy - P.xy, P.xy - uDeckB1.xy); if (max(e.x, e.y) > 0.004 || P.z < uDeckB0.z + 0.004) return 1.0;   /* 기기 위에서만 (바닥은 상자 그림자가 맡음) */
  vec3 p = (V * vec4(P + N * 0.0008, 1.0)).xyz, n = mat3(V) * N; float z = -p.z; if (z <= K.x) return 1.0;
  vec2 c = p.xy / z; float d = dot(n, p), th = K.z; if (d > -1e-5) return 1.0;   /* 빛을 등진 면 */
  float rs = min(K.w * (z - K.x) / K.x, 0.040) / z, sum = 0.0, cnt = 0.0, rot = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));   /* 형 12/14 '암 그림자 너무 지저분': 모든 점이 같은 무늬로 뽑아 줄무늬 얼룩이 짐 → 점마다 무늬를 돌려 고르게 번지게 */
  for (int i = 0; i < 12; i++) { float a = float(i) * 2.39996 + rot, r = sqrt((float(i) + 0.5) / 12.0); vec2 q = c + rs * r * vec2(cos(a), sin(a)); float iv = lsInv(T, q / th * 0.5 + 0.5, K), me = max(dot(n, vec3(q, -1.0)) / d, 0.0); if (iv > me * 1.0035 + 0.0001) { sum += iv; cnt += 1.0; } }
  if (cnt < 0.5) { float iv = lsInv(T, c / th * 0.5 + 0.5, K); if (iv <= 1.0035 / z) return 1.0; sum = iv; cnt = 1.0; }
  float zb = cnt / sum, w = max(clamp(K.w * (z - zb) / zb, 0.0005, 0.040) / z, th * 0.0045), o = 0.0;   /* 형 12/14 '그림자 처리 다듬어야': 그림자 지도 한 칸(계단)보다 늘 넓게 번져 계단·줄무늬가 안 보이게 */
  for (int i = 0; i < 26; i++) { float a = float(i) * 2.39996 + 0.7 + rot, r = sqrt((float(i) + 0.5) / 26.0); vec2 q = c + w * r * vec2(cos(a), sin(a)); float iv = lsInv(T, q / th * 0.5 + 0.5, K), me = max(dot(n, vec3(q, -1.0)) / d, 0.0); o += iv > me * 1.0035 + 0.0001 ? 1.0 : 0.0; }
  return 1.0 - o / 26.0;
}
#ifdef PRE
#define roomSh(T, V, K, P, N) gQr
#else
#define roomSh(T, V, K, P, N) roomShX(T, V, K, P, N)
#endif

float contactSh(vec3 P, vec3 N) { float f = smoothstep(0.86, 0.985, N.z); return uLsK.w <= 0.0 || f <= 0.0 ? 1.0 : mix(1.0, roomSh(uLsT, uLsV, uLsK, P, N), uLsG * f);   /* 평평한 윗면만: 모서리 깎인 면에 끊긴 검은 줄이 생겼음 */ }   /* 암·카트리지·누름쇠 바로 밑: 둘레에서 오는 빛이 가려진 그늘 — 가까울수록 또렷하고 진함 */
vec3 gSN = vec3(0.0);   /* 홈·결을 넣기 전의 진짜 면 방향 */
float gRoomK = 1.0;   /* 밤에 남는 방 빛을 받는 정도 (칠한 스피커 윗면이 회색으로 뜨지 않게) */
float gNeu = 0.0;   /* 검정 톤암: 비친 불빛의 갈색을 빼 검은 금속으로 읽히게 (모양은 보이게) */
float gLmpK = 1.0;   /* 스탠드 빛을 받는 정도 */
float gAmpK = 1.0;   /* 관 속 부품이 제 불빛을 받는 정도 (은막·그물판은 덜) */
vec2 gQa = vec2(1.0); vec2 ampVisX(vec3 P, vec3 N) { if (uAmpL.w <= 0.0) return vec2(0.0); vec3 o = P + N * 0.0006; vec2 r = vec2(0.0);
  for (int k = 0; k < 2; k++) { vec3 T = uAmpL.xyz + vec3(k == 0 ? -0.061 : 0.061, 0.0, 0.0); float vis = 0.0;
    for (int i = 0; i < 2; i++) { vec3 d = T + vec3(0.0, 0.0, i == 0 ? -0.02 : 0.02) - o;   /* 그림자: 관 위아래 2점에서 앰프 몸통·트랜스 덮개·기기·스피커에 가리는지 */
      float h = max(ampBox(o, d, uAmpO + vec3(-0.130, -0.182, 0.0), uAmpO + vec3(0.130, 0.180, 0.0665)), ampBox(o, d, uAmpO + vec3(-0.117, 0.019, 0.0665), uAmpO + vec3(0.117, 0.171, 0.181)));
      h = max(h, ampBox(o, d, uDeckB0, uDeckB1)); h = max(h, max(spkBox(o, d, uSpk0, uSpk1), spkBox(o, d, uSpkR0, uSpkR1))); vis += 0.5 - 0.5 * h; }
    if (k == 0) r.x = vis; else r.y = vis; }
  return r; }
#ifdef PRE
#define ampVis(P, N) gQa
#else
#define ampVis(P, N) ampVisX(P, N)
#endif
vec3 ampLight(vec3 P, vec3 N, vec3 V, vec3 F0, vec3 diff, float rough) {   /* 진공관 불빛이 주변에 비침 (형 12/12 'LP 기기랑 판에도 은은하게'): 따뜻한 점 조명, 무드에 안 어두워짐 */
  if (uAmpL.w <= 0.0) return vec3(0.0);
  /* 형 12/12 '빛나는 건 300B 두 개인데 가운데 빛이 뭉치는 게 말이 되는지': 빛은 관마다 하나씩. 거리 제곱으로 약해져 관 바로 뒤 벽·발치가 가장 밝고 사이는 덜 밝음 */
  vec3 sum = vec3(0.0); vec2 va2 = ampVis(P, N);
  for (int k = 0; k < 2; k++) { vec3 T = uAmpL.xyz + vec3(k == 0 ? -0.061 : 0.061, 0.0, 0.0), lp = T - P; float d2 = dot(lp, lp), vis = 0.0;
    vis = k == 0 ? va2.x : va2.y;
    if (vis <= 0.0) continue;
    if (P.z > uAmpO.z + 0.074) vis *= mix(0.30, 1.0, smoothstep(0.022, 0.040, length(lp.xy)));   /* 형 12/12: 관 속(판·운모·밑동)은 자기 불빛을 덜 받음 — 판은 어둡게 */
    sum += vis * min(0.0016 / (d2 + 0.0006), 0.50) * (1.0 + 1.3 * smoothstep(0.012, 0.060, d2)) * brdf(N, V, lp * inversesqrt(d2), F0, max(diff, vec3(0.06 * (1.0 - gPic))), max(rough, 0.30)); }   /* 검정 마감도 따뜻한 기운이 은은히 묻게 (아주 검은 칠은 빛을 거의 안 돌려줌) */
  return sum * vec3(1.0, 0.32, 0.06) * uAmpL.w * gAmpK;
}
float gPool = 0.0;
float gBlk = 0.0;   /* 1 = 앰프 몸통: 스탠드 빛에도 바닥값 없이 검게 (형 12/13) */
/* 갓 아래 뚫린 곳으로 바로 쏟아지는 전구 빛 (형 12/12 '갓이 없으니 바로 바닥으로 빛이 쏟아져 둥근 원처럼 밝은 느낌'): 전구(높이 197mm, 반지름 31mm)에서 갓 아래 구멍(높이 86.5mm, 반지름 90.5mm)을 지나는 원뿔. 가장자리는 전구 크기만큼 흐려지고, 받침(반지름 65mm)이 가린 자리는 그늘 */
/* 형 12/12 '영역이 너무 큰 거 같아': 빛 나오는 높이를 197→300mm로 올려 계산 → 바닥 원 반지름 161→127mm */
vec3 lampCone(vec3 P, vec3 N, vec3 diff) {
  if (uLampL.w <= 0.0 || uLampF.y <= 0.0) return vec3(0.0);
  vec2 q = (P.xy - uLampL.xy) / uLampF.y; float z = (P.z - uLampF.x) / uLampF.y, r = length(q); if (z > 0.086 || r > 0.22) return vec3(0.0);
float k = r * 0.300 / (0.300 - z), v = 1.35 * exp(-k * k / 0.0085) * (1.0 - smoothstep(0.13, 0.22, k));   /* 형 12/12 '그라데이션처럼 자연스럽게, 재킷에 뭐 묻은 거로 보여': 원 경계 없이 받침에서 멀어질수록 서서히 사라짐 */
  if (z < 0.0165) { float b = 0.065 * (0.300 - z) / 0.282, bw = 0.048 * (0.018 - z) / 0.282 + 0.0050; v *= smoothstep(b - bw, b + bw, r); } else if (z < 0.03) v *= 0.5 * mix(0.45, 1.0, smoothstep(0.010, 0.040, r));   /* 받침 윗면 가운데: 소켓이 가림 */
  vec3 L = vec3(-q, 0.300 - z); float d2 = dot(L, L), e = max(dot(N, L * inversesqrt(d2)), 0.0) * 0.0900 / d2 * v; gPool = v;
  vec3 a = max(diff, vec3(0.05 * (1.0 - gPic))); a *= 0.4 / (0.4 + max(a.r, max(a.g, a.b)));   /* 흰 재킷이 하얗게 날아가지 않게 */
  return a * e * uLampH * vec3(1.0, 0.92, 0.80) * uLampL.w * 0.5;
}
float gQl = 16.0; float lampVisX(vec3 P, vec3 N) { if (uLampL.w <= 0.0) return 0.0; vec3 LC = uLampL.xyz, o = P + N * 0.0006; float ee = dot(uLampE, uLampE), vis = 0.0; if (ee > 0.0) LC += uLampE * clamp(dot(P - LC, uLampE) / ee, -1.0, 1.0);
  if (dot(uLampD.xyz, uLampD.xyz) > 0.0) { vec3 q = LC - P; if (smoothstep(uLampD.w, 0.93, dot(-q * inversesqrt(dot(q, q)), uLampD.xyz)) <= 0.0) return 0.0; }   /* 갓이 막아 빛이 안 가는 곳은 그림자도 안 셈 */
  vec3 jq = fract(gl_FragCoord.xyx * vec3(0.1031, 0.1030, 0.0973)); jq += dot(jq, jq.yzx + 33.33); float jn = fract((jq.x + jq.y) * jq.z), jm = fract((jq.x + jq.z) * jq.y);   /* 형 12/16 'LP 1·2 그림자 에러(바닥 사선 줄)': 빛 점 흩는 값이 화면 좌표 사선 무늬(IGN)라 그림자 가장자리에 빗금이 보였음 → 무늬 없는 고른 흩음 */
  for (int i = 0; i < NN(16); i++) { float gx = (float(i - (i / 4) * 4) + jn) / 4.0 - 0.5, gy = (float(i / 4) + jm) / 4.0 - 0.5; vec3 L = (ee > 0.0 ? uLampL.xyz + uLampE * (gx * 2.0) : LC) + vec3(gx * 0.10, gy * 0.10, 0.0); vis += 1.0 - max(skinBox(o, L - o, uDeckB0, uDeckB1), skinBox2(o, L - o, uSpk0, uSpk1)); }   /* LP 기기·왼쪽 스피커에 가리면 그림자. 형 12/13 '바닥 그림자 이상해, 군데군데': 빛 점 4개 → 경계가 직선 4단 계단으로 끊겼음 → 4×4 = 16개 + 점마다 살짝 흩어서 부드럽게 번지게 */
  if (vis > 0.5 && vis < 15.5) { vis = 0.0; for (int i = 0; i < NN(64); i++) { float gx = (float(i - (i / 8) * 8) + fract(jn + float(i) * 0.618)) / 8.0 - 0.5, gy = (float(i / 8) + fract(jm + float(i) * 0.382)) / 8.0 - 0.5; vec3 L = (ee > 0.0 ? uLampL.xyz + uLampE * (gx * 2.0) : LC) + vec3(gx * 0.10, gy * 0.10, 0.0); vis += 1.0 - max(skinBox(o, L - o, uDeckB0, uDeckB1), skinBox2(o, L - o, uSpk0, uSpk1)); } vis *= 0.25; }   /* 형 12/16 '그대로야': 그림자 가장자리(빛이 일부만 가림)만 8×8 = 64점으로 다시 셈 — 16점이면 빗금이나 자글자글한 점이 보임. 가장자리 아닌 곳은 16점 그대로라 무겁지 않음 */  return vis; }
#ifdef PRE
#define lampVis(P, N) gQl
#else
#define lampVis(P, N) lampVisX(P, N)
#endif
vec3 lampLight(vec3 P, vec3 N, vec3 V, vec3 F0, vec3 diff, float rough) {   /* 탁상 조명 (형 12/12 '스피커·LP·바닥·재킷 조명 계산'): 갓 속 주황 점 조명, LP 기기에 가리면 그림자 */
  if (uLampL.w <= 0.0) return vec3(0.0);
  vec3 LC = uLampL.xyz; float ee = dot(uLampE, uLampE), sp = 1.0; if (ee > 0.0) LC += uLampE * clamp(dot(P - LC, uLampE) / ee, -1.0, 1.0);   /* 길쭉한 빛(높은음자리표·로고): 가장 가까운 자리에서 */
  vec3 lp = LC - P; float d2 = dot(lp, lp); float vis = 0.0;
  vec3 bnc = diff * uLampH * uLampL.w * 0.070 * (0.55 + 0.45 * max(dot(N, normalize(lp + vec3(0.0, 0.0, 0.25))), 0.0)) / (1.0 + d2 / 0.07);   /* 형 12/14 '무드가 완전 깜깜해': 갓 빛이 책상·재킷에 맞고 튀어 주변을 은은히 밝히는 빛 — 갓 방향·그림자와 상관없이 스탠드 둘레 */
  if (dot(uLampD.xyz, uLampD.xyz) > 0.0) { float c = dot(-lp * inversesqrt(d2), uLampD.xyz); sp = smoothstep(uLampD.w, 0.93, c); if (sp <= 0.0) return bnc; }   /* 책상 스탠드: 갓이 막아 앞쪽으로만 */
  if (uLampB.y > 0.0 && P.z < uLampF.x + 0.004) sp *= mix(1.0, smoothstep(uLampB.x, uLampB.y, length(P.xy - uLampL.xy)), uLampB.z);   /* 받침 그늘 */
  vis = lampVis(P, N); vis *= sp / 16.0; if (vis <= 0.0) return bnc;
  return bnc + vis * brdf(N, V, lp * inversesqrt(d2), F0, max(diff, vec3((1.0 - gPic) * mix(mix(0.008, 0.035, smoothstep(0.6, 0.9, N.z)) /* 형 12/22 '라디오2 스탠드 켰는데 받침 경사면이 어두워짐': 갓 바로 밑 받침 윗면은 불빛에 은은히 밝게 (몸통·봉은 그대로 검게) */, 0.05, smoothstep(0.0048, 0.0075, max(diff.r, max(diff.g, diff.b))) * (1.0 - gBlk)))) /* 아주 검은 스탠드 몸통은 불빛 아래서도 검게 (형 12/12 'LP 기기 검은색에 가깝게'). 앰프 몸통(33)도 — 형 12/13 '앰프 블랙으로 바꿨는데 왜 또 돌아갔지': 스탠드를 키운 뒤 이 바닥값(0.05) 때문에 갈색으로 떴음 */, max(rough, 0.30)) * uLampH /* 스탠드 빛 색 (형 12/12 '조명 색상 바꾸기') */ * uLampL.w / (1.0 + d2 / 0.011)   /* 가까울수록 더 밝게 (형 12/12) */;
}
vec3 ledLight(vec3 P, vec3 N, vec3 V, vec3 F0, vec3 diff, float rough) {   /* LP 노브 렌즈 주황 불빛 → 윗판·바닥 (형 12/12) */
  if (uLedL.w <= 0.0) return vec3(0.0); vec3 lp = uLedL.xyz - P; float d2 = dot(lp, lp);
  return brdf(N, V, lp * inversesqrt(d2), F0, max(diff, vec3(0.05 * (1.0 - gPic))), max(rough, 0.35)) * (uLampC.b > 0.5 ? vec3(0.10, 0.45, 1.0) : vec3(1.0, 0.28, 0.05)) * uLedL.w / (d2 + 0.0003);
}
vec3 shade(vec3 P, vec3 N, vec3 alb, float rough, float metal, float ao) {
  if (uToon > 0.5) return toonShade(P, N, alb * mix(1.0, 0.07, metal), ao); /* 금속(크롬 암·추)은 일러스트에선 반사가 없어 흰색처럼 튐 → 한 톤 낮춘 회색 (형 2026-12-01) */
  vec3 V = normalize(uEye - P), F0 = mix(vec3(0.04), alb, metal), diff = alb * (1.0 - metal);
  /* 형 12/12 '불 켜졌을 때 이 그림자 맞나': 무드엔 방 불이 꺼져 방 조명 그림자 없음 — 그림자는 탁상 조명·관 불빛 것만 */ float sh = mix(gShMin + (1.0 - gShMin) * shadow(P, N), 1.0, uDay.w > 0.0 ? 0.0 : uDark /* 밤 거실은 달빛 그림자가 있음 (형 12/19) */), nv = max(dot(N, V), 1e-3);
  if (uDayLP > 1.5 && metal < 0.5 && rough > 0.25) gSpec *= mix(0.30, 1.0, smoothstep(0.01, 0.10, max(alb.r, max(alb.g, alb.b))));   /* 새 방: 검은 기기가 햇빛에 갈색으로 뜨지 않게 */
  float dD = uDay.w, gb = dD > 0.0 ? gobo(P) : 1.0; vec3 LK = dD > 0.0 ? dayL(P) : L1;
  if (dD > 0.0) sh *= smoothstep(0.0, 0.12, dot(N, LK));   /* 형 12/14 '수납장·TV 옆면·뒷면 빛이 이상': 해를 등진 면에 그림자 지도를 읽어 얼룩 그늘이 생겼음 → 등진 면은 고르게 그늘 */   /* 햇살 거실: 위 조명 대신 왼쪽 창 햇빛 (그림자 지도도 해 방향) */
  float tS = dD > 0.0 ? min(uTopS, 1.0) : 0.0; sh = mix(sh, 1.0, 0.82 * tS);
  vec3 c = brdf(N, V, LK, F0, diff, rough) * mix(KEYC, SUNC, dD) * (1.0 - 0.58 * tS) * sh * (dD > 0.0 ? (uTopL.w > 0.0 && !penOn() ? 0.80 : gb) : mix(pool(P), 1.0, gFlat)) + brdf(N, V, L3, F0, diff, rough) * RIMC * roomK() * (1.0 - dD) * ao + brdf(N, V, L2, F0, diff, rough) * FILLC;
  if (dD > 0.0) c += diff * ao * dD * (uDayLP > 1.5 ? 0.62 : 1.0) /* 새 방: 그늘을 더 깊게 */ * mix(vec3(1.0), penOn() ? vec3(0.17, 0.15, 0.14) /* 펜던트 밤: 따뜻하게 */ : vec3(0.30, 0.36, 0.50), min(uDark * 1.18, 1.0)) /* 형 12/19 밤 거실: 방에서 튀는 빛도 어둡고 푸르게 → 스탠드 불빛이 살아남 */ * (1.0 - 0.30 * smoothstep(0.0, 1.0, N.x) * step(P.x, -0.80) * 0.0 - 0.30 * smoothstep(0.0, 1.0, N.x) * (1.0 - step(P.x, -0.80)) - 0.25 * smoothstep(0.0, 1.0, N.y)) * (mix(vec3(0.24, 0.19, 0.13), vec3(0.30, 0.275, 0.24), smoothstep(-0.7, 1.0, N.z))   /* 형 12/14 '잔·접시 테두리 시커먼 선 — 가위로 오려 붙인 것 같아': 아래를 보는 면(접시 테 밑·잔 굽)에 밝은 나무 책상에서 튀어 오른 빛 */ + vec3(0.20, 0.175, 0.14) * smoothstep(-0.2, 1.0, -N.x) + vec3(0.42, 0.40, 0.36) * smoothstep(0.5, 1.0, N.x) * (1.0 - smoothstep(-0.93, -0.80, P.x)) * (0.75 + 0.25 * smoothstep(0.0, 1.0, P.z)));   /* 형 12/14 '윗쪽은 여전히': 창이 난 왼쪽 벽은 해는 못 받아도 햇빛 든 방에서 튀어 온 빛으로 밝음 → 모서리에서 칼같이 시커멓게 갈리지 않게 */   /* 밝은 방에서 튀어 온 빛: 위·창 쪽이 밝음 */
  vec3 lp = uLamp.xyz - P; float ld = length(lp);
  if (dD > 0.0) for (int gi = 0; gi < 3; gi++) { if (uGlb[gi].w <= 0.0) continue; vec3 gp = uGlb[gi].xyz - P; float g2 = dot(gp, gp); c += diff * vec3(1.0, 0.86, 0.66) * uGlb[gi].w * (0.30 + 0.70 * max(dot(N, gp * inversesqrt(g2)), 0.0)) / (1.0 + g2 / (penOn() ? uGobo.z : 0.006)); }   /* 공 둘레 벽·바닥이 따뜻하게 밝아짐 (가까울수록 진하게) */
  c += brdf(N, V, lp / ld, F0, diff, max(rough, 0.3)) * uLampC * uLamp.w * 1.6 / (1.0 + ld * ld / 0.0012);
  if (uScrB.y > 0.0 && P.y < uScrB.z - 0.0005) {      // 화면 빛: 화면을 4x3 조각으로 나눠 각 조각에서 오는 빛을 더함 · 앞판 구멍 밖으로 가리면 안 옴 → 자연히 번진 빛 웅덩이
    vec3 e = vec3(0.0); float dA = (uScrA.z - uScrA.x) * (uScrA.w - uScrA.y) / 12.0;
    for (int i = 0; i < 4; i++) for (int j = 0; j < 3; j++) {
      vec3 S = vec3(mix(uScrA.x, uScrA.z, (float(i) + 0.5) / 4.0), uScrB.x, mix(uScrA.y, uScrA.w, (float(j) + 0.5) / 3.0)), d = S - P; float d2 = dot(d, d); vec3 l = d * inversesqrt(d2);
      float t = (uScrB.z - P.y) / d.y; vec2 h = P.xz + d.xz * t; float vis = step(uScrO.x, h.x) * step(h.x, uScrO.z) * step(uScrO.y, h.y) * step(h.y, uScrO.w);
      e += brdf(N, V, l, F0, diff, max(rough, 0.7)) * max(l.y, 0.0) * vis / max(d2, 1e-4);
    }
    c += e * dA * uScrC * uScrB.y;
  }
  vec3 F = F0 + (max(vec3(1.0 - rough), F0) - F0) * pow(1.0 - nv, 5.0);
  vec3 eR = reflect(-V, N), eA = env(eR, rough), eB = gCoat > 0.0 ? env(eR, 0.05) : vec3(0.0);
  vec3 res = c + eA * F * ao * (0.45 + 0.55 * sh) * (1.0 - 0.8 * gFlat) + diff * 0.015 * ao;
  if (gAmb > 0.0) {                                   // 방 안에서 튀어 온 빛: 위는 밝게, 아래는 바닥 반사로 살짝
    vec3 sky = mix(vec3(0.030, 0.030, 0.034), vec3(0.16, 0.16, 0.17), smoothstep(-0.6, 1.0, N.z));
    res += diff * sky * gAmb * ao * (0.6 + 0.4 * sh);
  }
  if (gCoat > 0.0) {                                  // 투명 코팅 한 겹: 또렷한 조명 반사와 모서리 반짝임
    float Fc = 0.04 + 0.96 * pow(1.0 - nv, 5.0);
    vec3 coat = uDay.w > 0.0 ? brdf(N, V, dayL(P), vec3(0.04), vec3(0.0), 0.035) * SUNC * 3.0 * sh * gb * uDay.w + eB * Fc * ao * mix(0.35, 1.0, smoothstep(-0.3, 0.3, dot(N, dayL(P))))   /* 형 12/14 'TV 옆면 그림자 져야 하는데 밝아': 창을 등진 면은 방 반사도 줄임 */   /* 형 12/14 '테두리 시커먼 선': 햇살 거실 코팅에 방 반사가 빠져 있어 비스듬한 가장자리가 까맣게 됨 → 밝은 방이 비치게 */   /* 형 12/14 '도자기라 반사·역광': 햇살 거실에선 코팅이 해(창)를 또렷이 비춤 */
              : brdf(N, V, L1, vec3(0.04), vec3(0.0), 0.09) * KEYC * sh * mix(pool(P), 1.0, gFlat) * (1.0 - 0.85 * gFlat) + brdf(N, V, L3, vec3(0.04), vec3(0.0), 0.12) * RIMC * roomK()
              + eB * Fc * ao * (0.5 + 0.5 * sh) * (1.0 - 0.7 * gFlat);
    coat *= 1.0 - 0.65 * tS;
    res = res * (1.0 - gCoat * Fc) + gCoat * coat;
  }
  if (uTopL.w > 0.0) { vec3 tl = uTopL.xyz - P; float t2 = dot(tl, tl); tl *= inversesqrt(t2); float lum = dot(res, vec3(0.30, 0.59, 0.11)); res = 0.36 * mix(res, lum * vec3(1.0, 0.985, 0.97), 0.85); res += uTopL.w * vec3(1.0, 0.985, 0.96) * pow(max(dot(N, tl), 0.0), 3.0) * (0.35 + 0.65 * sh) * ao / (1.0 + pow(t2 / 0.055, 2.0)); }   /* 몸체는 깊은 검정, 빛 가까운 윗면만 밝게 번짐 */
  if (uDayLP > 1.5 && metal < 0.5) { float bk = 1.0 - smoothstep(0.02, 0.07, max(alb.r, max(alb.g, alb.b))); bk *= 1.0 - smoothstep(1.25, 1.6, alb.r / max(alb.b, 1e-4)); /* 나무·와인색은 그대로 */ if (gPic < 0.5) res = mix(res, vec3(dot(res, vec3(0.30, 0.59, 0.11))) * vec3(0.80, 0.79, 0.79), 0.85 * bk); }   /* 새 방: 검정은 검정으로 (햇빛 주황기를 뺌) */
  if (uTopS > 1.5 && dD > 0.0) res *= 0.30;   /* 2 = 유리 윗판: 더해지는 반사 자체를 눌러 테두리 베이지 띠를 없앰 */
  vec3 warm = ampLight(P, N, V, F0, diff, rough) + lampLight(P, N, V, F0, diff, rough) * gLmpK; warm = mix(warm, vec3(dot(warm, vec3(0.30, 0.60, 0.10))) * vec3(1.06, 1.0, 0.95), gNeu);
  if (gNeu > 0.0 && metal > 0.5 && uDark > 0.01) { float gz = mix(0.06, 1.0, smoothstep(0.05, 0.60, nv)), dk = min(uDark * 2.0, 1.0); warm *= gz; warm = warm / (1.0 + warm * 9.0); res = mix(res, res * gz / (1.0 + res * gz * 2.5), dk); }   /* 검정 톤암 봉의 맨 가장자리에 한 점 폭으로 튀던 흰 점선 (형 12/13): 스치는 각도의 반짝임만 눌러 줌 */
  float flk = 1.0; if (uFlA.z > uFlA.x && N.z > 0.9 && P.z < uFlB.w + 0.004) { vec2 c = (uFlA.xy + uFlA.zw) * 0.5, h = (uFlA.zw - uFlA.xy) * 0.5, q = abs(P.xy - c) - h; float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
    flk = (1.0 - 0.78 * (1.0 - smoothstep(-0.12, 0.10, d))) * (1.0 - 0.34 * (1.0 - smoothstep(0.0, 0.40, d)));   /* 형 12/15 '탁자 아래 그림자 더 강하게' (전 0.62·0.22) */ if (uFlB.z > 0.0) flk *= 1.0 - 0.80 * (1.0 - smoothstep(-0.03, 0.12, length(P.xy - uFlB.xy) - uFlB.z));   /* 형 12/15 '물체 아래 그림자 좀 더': 수납장 둘레 35cm 더 넓게, 스탠드 받침 더 진하게 */
    flk *= mix(1.0, 0.55, smoothstep(0.55, 2.2, length(P.xy - (uFlA.xy + uFlA.zw) * 0.5))); }   /* 형 12/15 '바닥 깊은 곳은 좀 더 눌러': 수납장에서 멀어질수록 바닥을 어둡게 */
  float fk = uFoc.w > 0.0 ? mix(1.0, 0.50, uFoc.w * smoothstep(0.40, 1.45, length((P - uFoc.xyz) / vec3(0.62, 1.2, 0.42)))) : 1.0;   /* TV에서 멀수록 빛을 눌러 줌 */
  return ((res * dimK() * gRoomK + warm + lampCone(P, N, diff)) * contactSh(P, dot(gSN, gSN) > 0.5 ? gSN : N) + ledLight(P, N, V, F0, diff, rough)) * fk * flk;
}
void preL(vec3 P, vec3 N) { gQs = shadowX(P, N); gQa = ampVisX(P, N); gQl = lampVisX(P, N); if (uDay.w > 0.0) gQg = goboX(P); if (uLsK.w > 0.0 && N.z > 0.86) gQr = roomShX(uLsT, uLsV, uLsK, P, N); }

vec3 tone(vec3 x) {
  x = clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
  return pow(x, vec3(1.0 / 2.2)) + (hash(gl_FragCoord.xy) - 0.5) / 255.0 * (1.0 - uToon);
}
`;

export const PRE = COMMON.replace("precision highp float;", "#define PRE\nprecision highp float;");
export const STD_VS = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aT;   /* aT: 엮은 선의 둘레·길이 (없으면 0) */
uniform mat4 uVP, uM; out vec3 vP, vN, vO; out vec2 vT;
void main() { vec4 w = uM * vec4(aP, 1.0); vP = w.xyz; vN = mat3(uM) * aN; vO = aP; vT = aT; gl_Position = uVP * w; }`;

const STROBE_ON = new URLSearchParams(location.search).get('phone') === '1' ? 'false' : 'true';   /* 형 12/16 '아이폰에선 빼줘': 판받침 옆 스트로보 점이 작은 화면에선 그림자 가장자리 점선처럼 보임 → 아이폰만 없앰 */
export const DEPTH_FS = `#version 300 es
precision mediump float;
uniform float uDith; /* 형 12/22 '투명 LP 속 받침 그림자 연하게': 한 칸씩 걸러 그려 반쯤만 가림 */
void main() { if (uDith > 0.5 && mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.0) > 0.5) discard; }`;

// uMode: 0 plain, 1 turned metal, 2 deck plate, 3 platter with strobe dots, 5 table top, 6 hairline brushed
export const STD_FS = COMMON + `
in vec3 vP, vN, vO; in vec2 vT; out vec4 o;
uniform sampler2D uRefl; uniform vec3 uReflP; /* 무드 바닥의 흐린 반사 그림 (형 12/12): 화면 크기 xy, 세기 */
uniform sampler2D uGran; uniform sampler2D uWood; uniform sampler2D uWood2; uniform float uWoodOn; uniform vec4 uWoodTint; uniform vec4 uWoodBox; uniform vec4 uWb0; uniform vec3 uWb1; uniform sampler2D uStk; uniform vec4 uStkR; uniform vec4 uWpl; /* 흰 판 가운데 xy · 반 너비 xy (둥근 모서리 3cm) */ /* 세월 (형 12/22 '옛날기기는 좀 더 옛스럽게'): 상자 x0 y0 z0 켜짐 / x1 y1 z1, 스티커 자리 x z 너비 높이 */ /* 나무 상자: x0, x1, y0(앞면), 윗면 z */ /* rgb 곱 + 채도 (부빙가: 형이 보낸 사진 색감) */ /* 아리가 만든 진짜 나무판 사진 (형 2026-11-29) */
uniform mat4 uM; uniform vec3 uCol, uEmis; uniform float uRough, uMetal, uCoat, uAmb; uniform vec2 uDim; uniform int uMode; uniform vec2 uPivot; uniform vec4 uFoot; uniform float uBot; /* 바닥 그늘 자리: 기기 가운데 xy, 반폭 xy (형 2026-11-29: CD 주변 검은 칠) */
float wnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
float wfbm(vec2 p) { float a = 0.5, s = 0.0; for (int k = 0; k < 4; k++) { s += a * wnoise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return s; }
uniform sampler2D uJk; /* 바닥에 놓은 앨범 재킷 그림 (형 2026-12-06) */
uniform float uChrome; /* 크롬 (형 12/9 '쨍한 크롬 반사'): 스튜디오 조명을 계산해서 비춤 — 위 큰 조명·세로 줄 조명·어두운 바닥 */
uniform float uGlass; /* 유리 (형 2026-12-09 크롬+유리 시안): 정면은 맑고 모서리·휘는 면만 빛남 */
uniform vec3 uGB0, uGB1; uniform vec4 uGBk; uniform float uGLt; /* 1 = 밝은 바탕 */ /* 투명 몸체 상자 · 선 굵기·선·번짐·막 */ uniform vec2 uClip; /* 유리 반사 그릴 때만: 이 높이 아래는 안 그림 (켜짐, z) */
uniform vec4 uFlat; /* 단색으로 칠하기 (선만 모드 구멍 등) — a > 0 일 때만 */
float cordFade() { float y0 = max(uDeckB1.y, 0.185); return mix(1.0, mix(0.06, 1.0, 1.0 - smoothstep(y0 - 0.06, y0 + 0.16, vP.y)), (1.0 - smoothstep(-0.10, 0.35, uEye.y)) * clamp(uDark * 1.15, 0.0, 1.0)); }   /* 형 12/12 '뒤쪽 선들은 지저분하니 어둡게 그라데이션으로 흐리게': 앞에서 볼 때만 뒤로 갈수록 어둠에 묻힘, 뒤에서 보면 그대로 */
void main() {
  if (uClip.x > 1.5 ? vP.y > uClip.y : uClip.x > 0.5 && vP.z < uClip.y) discard;   /* 2 = 세로 거울(트랜스 덮개 앞면) 뒤쪽은 안 그림 */
  if (uFlat.a > 0.0) { o = uFlat; return; }
  if (uMode == 15) { vec3 e = transpose(mat3(uM)) * vN / dot(uM[0].xyz, uM[0].xyz); float f = 1.0 - e.x * e.x; f = max(f, 0.0); o = vec4(vec3(e.y * uEmis.x * f * f * cordFade() + (hash(gl_FragCoord.xy) - 0.5) / 255.0), 1.0); return; }   /* 형 12/12 선 그림자: 법선 자리에 (가로 위치 -1~1, 진하기)를 담아 가장자리가 저절로 흐려짐. tone()을 거치지 않아 적은 값 = 화면에 보이는 진하기 */
  gSN = normalize(vN); float gE = 1.0; vec3 N = gSN, alb = uCol; float rough = uRough, metal = uMetal, ao = 1.0; gCoat = uCoat; gAmb = uAmb;
  if (uMode == 41) {   /* 투명 플라스틱 (형 12/18 CD 케이스 구조 다시): 속은 비치고, 비스듬히 볼수록 빛을 되비침. uMetal = 잘린 두꺼운 단면이 모으는 빛, uAmb = 두께만큼 흐려지는 정도. 미리 곱한 알파 (ONE, ONE_MINUS_SRC_ALPHA) */
    vec3 V = normalize(uEye - vP), n = dot(N, V) < 0.0 ? -N : N; float nv = max(dot(n, V), 0.0), F = (0.04 + 0.96 * pow(1.0 - nv, 5.0)) * uRough /* 이 모드에선 반사 세기 */, sh = 0.45 + 0.55 * shadow(vP, n);
    vec3 R = reflect(-V, n), T2 = refract(-V, n, 0.67) * vec3(1.0, 1.0, -1.0); float a = uAmb * (0.75 + 0.25 * sh);   /* 세기는 화면 밝기에서 섞음 (선형에서 더하면 4% 반사도 뿌옇게 뜸) */
    vec3 rf = tone(env(R, 0.08)) * F, bd = tone(env(normalize(T2), 0.6) * uCol) * a, hi = tone(brdf(n, V, L1, vec3(0.04), vec3(0.0), 0.12)) * 0.5 * uMetal * sh;
    o = vec4(rf * sh + bd + hi, clamp(F + a, 0.0, 1.0)); return; }
  if (uMode == 0 && uDay.w > 0.0) alb *= contactK(vP);   /* 형 12/16 '제품들 밑에 그림자 좀 더 어둡게, 부드럽게': CD 색 방 바닥(무늬 없는 면)에도 닿는 그늘 — 전엔 나무 책상(모드 11)에만 먹었음 */
  /* 옆면 아래쪽을 어둡게 하던 처리 뺌 (형 2026-11-29: 물에 잠긴 듯 두 톤) */ /* 기기마다 자기 바닥 높이 기준 (형 2026-11-29: CD 두꺼워지자 위아래 두 톤) */   // 몸체 아래쪽, 바닥에 닿는 곳은 어둡게
  float ro = length(vO.xy), px = fwidth(vO.x) + fwidth(vO.y) + fwidth(vO.z);
  if (uMode == 1 || uMode == 3) {                       // lathe-turned: fine concentric brushing
    float b = hash(vec2(floor(ro * 5000.0), 3.0)) - 0.5, fade = 1.0 - smoothstep(1e-4, 6e-4, px);
    if (abs(N.z) > 0.5) { N = normalize(N + mat3(uM) * vec3(vO.xy / max(ro, 1e-4), 0.0) * b * 0.10 * fade); rough += b * 0.10 * fade; }
  }
  if (${STROBE_ON} && uMode == 3 && ro > 0.160 && abs(N.z) < 0.4) {     // strobe dots around the platter rim
    float row = clamp(floor((vO.z + 0.0200) / 0.003125), 0.0, 3.0), n = 180.0 - 6.0 * row;
    vec2 cell = vec2((fract(atan(vO.y, vO.x) / 6.2831853 * n) - 0.5) * 1.0336 / n, (fract((vO.z + 0.0200) / 0.003125) - 0.5) * 0.003125);
    float dot_ = 1.0 - smoothstep(0.0008, 0.0010 + px, length(cell));
    alb = mix(vec3(0.02), vec3(0.80, 0.80, 0.82), dot_); rough = mix(0.5, 0.22, dot_);
  }
  if (uMode == 2 && N.z > 0.5) {                        // deck plate: paint texture + contact occlusion
    alb *= 0.88 + 0.24 * hash(floor(vP.xy * 2500.0)) * (1.0 - smoothstep(2e-4, 1e-3, px));
    ao *= mix(gAmb > 0.0 ? 0.8 : 0.35, 1.0, smoothstep(0.163, 0.205, length(vP.xy))) * mix(0.45, 1.0, smoothstep(0.028, 0.060, length(vP.xy - uPivot)));
    if (gAmb > 0.0) { gFlat = 1.0; alb *= mix(0.80, 1.10, smoothstep(-0.19, 0.19, vP.y)); }   // 칠한 윗판: 뒤에서 앞으로 고르게 어두워짐
  }
  if (uMode == 6) {                                     // hairline brushed metal (CD players, 형 2026-11-29): 한 방향 가는 결
    float line = abs(N.z) > 0.5 ? vP.y : vP.z;
    float b = hash(vec2(floor(line * 9000.0), 7.0)) - 0.5, b2 = hash(vec2(floor(line * 1400.0), 11.0)) - 0.5, fade = 1.0 - smoothstep(1e-4, 9e-4, px);
    alb *= 1.0 + (b * 0.10 + b2 * 0.04) * fade; rough = rough + b * 0.05 * fade; /* 헤어라인 세기 절반 (형 2026-11-29) */
    N = normalize(N + (abs(N.z) > 0.5 ? vec3(0.0, b, 0.0) : vec3(0.0, 0.0, b)) * 0.07 * fade);
  }
  if (uMode == 8) {                                     // 해머톤 도장 (형 2026-11-29: 옛 가라드처럼 입자 굵고 투박한 무광)
    vec2 q = (abs(N.z) > 0.5 ? vP.xy : (abs(N.y) > abs(N.x) ? vP.xz : vP.yz)) * 700.0;
    float n0 = vnoise(q), n1 = vnoise(q * 2.3 + 7.1), e = 0.002;
    vec2 gq = vec2(vnoise(q + vec2(e * 700.0, 0.0)) - n0, vnoise(q + vec2(0.0, e * 700.0)) - n0) * 0.9;
    if (abs(N.z) > 0.5) N = normalize(N + mat3(uM) * vec3(-gq, 0.0) * (1.0 - smoothstep(1e-4, 8e-4, px)));
    alb *= 0.86 + 0.20 * n0 + 0.06 * n1;
    rough = 0.70 + 0.12 * n1; gCoat = 0.0;
  }
  if (uMode == 16) {   /* (11번은 LP 4 스피커 구멍과 겹쳐 받침에 검은 줄이 찍혔음) 형 12/12 '받침은 오크 나무 질감': 무드 방 원목 (스탠드 오크·스피커 체리) — 결은 위아래(z) 또는 받침은 가로(x), 물결치는 결 + 잔 무늬 */
    vec3 q = vP * 70.0; float up = step(0.5, abs(N.z));
    float w = sin(q.y * 0.6 + q.z * 0.35) * 1.6 + sin(q.y * 1.7 + q.x * 0.4) * 0.5;
    float t = up > 0.5 ? q.y * 2.2 + w + sin(q.x * 0.5) * 1.2 : (abs(N.x) > abs(N.y) ? q.y : q.x) * 2.2 + w + sin(q.z * 0.25) * 0.8;
    float ring = fract(t + hash(vec2(floor(t), 3.0)) * 0.35), g = smoothstep(0.0, 0.18, ring) * (1.0 - smoothstep(0.55, 1.0, ring));
    float fine = hash(vec2(floor(t * 9.0), floor(q.z * 0.2 + q.x * 0.2)));
    alb *= 0.74 + 0.30 * g + 0.08 * fine; rough = 0.55 + 0.15 * (1.0 - g);
  }
  if (uMode == 17) {   /* 형 12/12 헤드폰 나무 컵: 호두나무 사진, 물건 기준 자리(놓인 각도가 바뀌어도 결이 따라감) */
    vec3 lp = transpose(mat3(uM)) * (vP - uM[3].xyz); vec2 wuv = vec2(lp.y, lp.z * 1.15 + lp.x * 0.45) / 0.17 + vec2(0.36, 0.62);
    vec3 wc = texture(uWood2, wuv).rgb; alb = pow(wc, vec3(2.0)) * vec3(2.3, 1.75, 1.40) * uCol; rough = uRough;
  } else
  if (uMode == 27) {   /* 가지관 300B 그물판 (형 12/12 사진): 가로로 긴 잔 구멍이 줄줄이, 구멍 너머로 필라멘트 세로 줄이 비침. 멀면 고르게 섞임 */
    const float P = 0.00086; vec2 q = vec2(abs(normalize(vN).x) > 0.72 ? vO.y : vO.x, vO.z) / P, w = fwidth(q), f = abs(fract(q) - 0.5), e = max(w, vec2(0.04));
    float h = (1.0 - smoothstep(0.35 - e.x, 0.35 + e.x, f.x)) * (1.0 - smoothstep(0.23 - e.y, 0.23 + e.y, f.y)); h = mix(h, 0.32, smoothstep(0.35, 0.8, max(w.x, w.y)));
    float x = abs(vO.x) - 0.061, s = 0.0; for (int k = 0; k < 4; k++) { float c = (float(k) - 1.5) * 0.0062 + sign(x) * 0.0004, d = (x - c) / 0.0011; s += exp(-d * d); }
    alb *= 1.0 - 0.94 * h; metal *= 1.0 - h; gE = h * (0.10 + 0.90 * min(s, 1.0)); gAmpK = 0.45; }
  float ink = 1.0; if (uMode == 31) { vec4 tj = texture(uJk, vT); gCoat = 0.0; if (uCoat > 1.5) alb = pow(tj.rgb, vec3(2.2)); else { ink = tj.a * uCoat; if (ink < 0.004) discard; } }   /* uCoat 2 = 색 그림 그대로 (액자 속 그림, 형 12/14) */   /* 관 글자 인쇄: uCoat = 잉크 진하기 */
  if (uMode == 32) gRoomK = mix(1.0, 0.30, uDark);   /* 칠한 스피커 통 */
  gAmpK *= 1.0 - uDim.x; gLmpK *= 1.0 - uDim.y; gNeu = uDim.x > 0.0 ? 0.88 : 0.0;   /* 검정 톤암 (형 12/13 '암 부분도 블랙으로') */
  if (uMode == 28 || uMode == 34) { gAmpK = 0.10; if (uDark > 0.3) gSil = 1.0; if (uCoat > 1.5) { gCoat = 0.5; if (uDark > 0.3) gSil = uCoat; } }
  if (uMode == 33) { gAmpK = uCoat; gLmpK = uAmb; gCoat = 0.0; gAmb = 0.0; gBlk = 1.0; }   /* 앰프 몸통: 관 바로 옆이라 검정이 갈색으로 뜨던 것 — 제 불빛을 받는 정도를 uCoat로 (형 12/13 'LP와 같이 블랙으로') */
  if (uMode == 29) gAmpK = 0.35;   /* 관 속 쇠붙이 */
  if (uMode == 24) {   /* 우윳빛 유리·네온 관: 마주 보는 가운데가 밝고 가장자리로 갈수록 은은히 어두워짐 */
    float f = abs(dot(normalize(vN), normalize(uEye - vP))); gE = mix(0.42, 1.12, pow(f, 0.75));
  } else
  if (uMode == 26) {   /* 스탠드 황동: 어두운 방에서도 금속으로 읽히게 앞·옆으로 길게 비친 빛 (빛을 켰을 때만) */
    vec3 nd = normalize(vN); float a = atan(nd.x, -nd.y); gE = 0.10 + exp(-pow((a + 0.45) / 0.20, 2.0)) + 0.45 * exp(-pow((a - 0.95) / 0.26, 2.0)) + 0.20 * exp(-pow((a + 1.35) / 0.18, 2.0)); gE = mix(gE * (1.0 - 0.75 * abs(nd.z)), 0.42, max(nd.z, 0.0) * max(nd.z, 0.0));
  } else
  if (uMode == 25) {   /* 건반 갓의 우윳빛 아크릴판 (형 12/12 사진): 속 전구 쪽이 밝고 아래로 부드럽게 옅어짐, 세로로 흐르는 아주 옅은 결, 겉은 매끈한 윤 */
    float an = atan(vO.y, vO.x), g = exp(-pow((vO.z - 0.232) / 0.052, 2.0)), w = vnoise(vec2(an * 14.0, vO.z * 26.0)) * 0.65 + vnoise(vec2(an * 40.0 + 7.0, vO.z * 60.0)) * 0.35; gE = mix(0.40, 1.20, g) * (0.91 + 0.18 * w);
  } else
  if (uMode == 20 || uMode == 21) {   /* 스탠드 갓 (형 12/12 '얇은 종이 같아'): 전구 높이가 가장 밝고 위아래로 어두워짐, 안쪽은 더 밝게, 리넨 짜임. 21 = 말린 테두리(천이 겹쳐 덜 비침) */
    float z = vO.z, an = atan(vO.y, vO.x) * 0.092, inn = step(dot(vN.xy, vO.xy), 0.0), fade = 1.0 - smoothstep(2e-4, 9e-4, px);
    float g = exp(-pow((z - 0.205) / 0.135, 2.0)); gE = uMode == 21 ? 1.0 : mix(0.62, 1.16, g) * mix(1.0, 1.25, inn);
    float t1 = vnoise(vec2(an * 2600.0, z * 160.0)), t2 = vnoise(vec2(an * 160.0, z * 2600.0)), slub = vnoise(vec2(an * 35.0, z * 900.0)); gE *= 1.0 + ((t1 + t2 - 1.0) * 0.20 + (slub - 0.5) * 0.10) * fade; alb *= 0.9 + 0.2 * t1 * t2;
    if (uMode == 21) gE *= 0.72 + 0.28 * abs(N.z);
  } else
  if (uMode == 19) {   /* 트위터 판 (형 12/12 스캔스픽 사진): 검은 가루 도장의 잔 모래결 */
    vec2 q = vO.xz * 2300.0; float n0 = vnoise(q), n1 = vnoise(q * 2.1 + 5.3), fd = 1.0 - smoothstep(1.5e-4, 7e-4, fwidth(vO.x) + fwidth(vO.z)); alb *= mix(0.85, 0.50 + 0.9 * n0 * n1 + 0.5 * n1 * n1, fd); rough = uRough; gCoat = 0.0;
  } else
  if (uMode == 23) {   /* 실크돔: 코팅한 비단의 촘촘한 올 (멀면 사라짐) */
    vec2 q = vO.xz * 5200.0; float fd = 1.0 - smoothstep(1.0e-4, 3.5e-4, fwidth(vO.x) + fwidth(vO.z)), w = 0.5 + 0.25 * (sin(q.x) + sin(q.y)); alb *= mix(1.0, 0.55 + 0.9 * w, fd); rough = uRough + 0.10 * (1.0 - w) * fd; gCoat = 0.0; vec3 nd = normalize(vN); gE = 0.5 + (5.5 * pow(max(dot(nd, normalize(vec3(-0.22, -0.92, 0.34))), 0.0), 26.0) + 1.5 * pow(max(dot(nd, normalize(vec3(0.0, -0.75, 0.66))), 0.0), 8.0)) * mix(1.0, 0.6 + 0.8 * w, fd);   /* 비단 윤기: 돔 위쪽 은은한 빛 (볼록해 보이게) */
  } else
  if (uMode == 18) {   /* 헤드폰 가죽: 잔 알갱이 결 */
    vec3 q = (transpose(mat3(uM)) * (vP - uM[3].xyz)) * 1500.0; float n0 = vnoise(q.xy + q.z * 0.7), n1 = vnoise(q.yz * 1.7 + q.x); alb *= 0.82 + 0.36 * n0 * n1 + 0.1 * n1; rough = 0.42 + 0.16 * n0;
  } else
  if (uMode == 14) {   /* 형 12/12 RCA: 파란 엮음 (구리 실 없이, 지그재그 결) */
    float k = 2100.0, a1 = sin((vP.x + vP.y * 0.7 + vP.z) * k), a2 = sin((vP.x - vP.y * 0.7 - vP.z) * k + 0.8), w = max(smoothstep(0.0, 0.8, a1), smoothstep(0.0, 0.8, a2));
    alb *= 0.35 + 1.0 * w; rough = mix(0.80, 0.45, w);
  } else
  if (uMode == 13 && vT.y > 0.5) {   /* 형 12/12 사진: 진짜 엮음. 두 방향 가닥이 한 칸씩 위아래로 번갈아 지나감 */
    float A = vT.x + vT.y, B = vT.x - vT.y, w = max(fwidth(vT.x), fwidth(vT.y)), fd = 1.0 - smoothstep(0.22, 0.75, w);
    float top = mod(floor(A) + floor(B), 2.0), f = top < 0.5 ? fract(A) : fract(B), g = top < 0.5 ? fract(B) : fract(A);
    vec3 px1 = dFdx(vP), py1 = dFdy(vP); vec2 tx = dFdx(vT), ty = dFdy(vT); float dt = tx.x * ty.y - tx.y * ty.x; dt = abs(dt) < 1e-9 ? 1e-9 : dt;
    vec3 eu = (px1 * ty.y - py1 * tx.y) / dt, es = (py1 * tx.x - px1 * ty.x) / dt; eu /= max(length(eu), 1e-6); es /= max(length(es), 1e-6);
    vec3 ac = normalize(eu + (top < 0.5 ? es : -es)), al = normalize(eu - (top < 0.5 ? es : -es));
    N = normalize(N + (ac * (f - 0.5) * 1.25 + al * (g - 0.5) * 0.65) * fd);
    float gap = smoothstep(0.0, 0.16, f) * smoothstep(0.0, 0.16, 1.0 - f);
    float cu = uRough < 0.7 && top < 0.5 && mod(floor(A), 8.0) < 0.5 ? 1.0 : 0.0;   /* 여덟 가닥에 하나 구리색 실: 선을 따라 나선으로 감김 */
    alb = mix(alb, vec3(0.30, 0.13, 0.055), cu * 0.8 * fd + (uRough < 0.7 ? 0.05 * (1.0 - fd) : 0.0)) * mix(0.85, 0.30 + 0.80 * gap, fd); rough = mix(rough, 0.42, 0.5 * gap * fd);
  } else
  if (uMode == 13) {   /* 형 12/12 엮은 선(브레이드) 질감: 사선 두 방향 결이 엇갈림 */
    float k = 1800.0, a1 = sin((vP.x + vP.y * 0.7 + vP.z) * k), a2 = sin((vP.x - vP.y * 0.7 - vP.z) * k * 1.1 + 1.3), w = max(smoothstep(0.1, 0.9, a1), smoothstep(0.1, 0.9, a2));
    float cu = smoothstep(0.55, 0.95, a2) * step(0.0, sin((vP.x + vP.y + vP.z) * 260.0));   /* 형 12/12 사진: 검정 엮음 사이로 구리색 실 무늬 */
    alb = mix(alb * (0.6 + 0.6 * w), vec3(0.30, 0.13, 0.055), cu * 0.85); rough = mix(0.70, 0.38, max(w, cu));
  } else
  if (uMode == 42) {   /* 화강암 판 (형 12/19 '나무 탁상 위에 돌판도 참 고급스럽구만'): 윤 낸 윗면, 옆면은 결이 이어짐 */
    vec2 gv = abs(N.z) > 0.6 ? vP.xy : (abs(N.x) > abs(N.y) ? vec2(vP.x + vP.z, vP.y) : vec2(vP.x, vP.y + vP.z)); vec3 gc = texture(uGran, gv / 0.52 + vec2(0.62, 0.47)).rgb; gc = mix(vec3(0.70, 0.685, 0.655), gc, 0.30); /* 책상 전체라 촘촘하고 차분하게 */ float gd = dot(gc, vec3(0.30, 0.59, 0.11));
    alb = pow(gc, vec3(2.35)) * uCol * contactK(vP); rough = mix(0.16, 0.30, gd); gCoat = 0.55;
  } else
  if (uMode == 40) {   /* 형 12/14 햇살 거실 원목(수납장 윗판·바닥): 밝은 오크 — 주황기 빼고 결은 가로 */
    vec2 wuv = abs(N.z) > 0.5 ? vec2(vP.y, vP.x) : (abs(N.x) > abs(N.y) ? vec2(vP.z, vP.y) : vec2(vP.z, vP.x));
    vec3 wc = texture(uWood2, wuv / 0.9 + 0.5).rgb; float wl = dot(wc, vec3(0.299, 0.587, 0.114)); wc = mix(vec3(wl), wc, 0.35) * vec3(1.06, 1.0, 0.90);
    alb = pow(wc, vec3(2.2)) * 0.95 * uCol * contactK(vP); rough = uRough; if (uDayLP > 1.5) { vec3 t1 = texture(uWood2, vP.yx / vec2(0.62, 0.74) + vec2(0.13, 0.5) /* 결이 거울처럼 접히는 선이 앞 가운데에 안 오게 */).rgb, t2 = texture(uWood2, vP.yx / vec2(0.21, 0.90) + 0.4).rgb; vec3 wt = pow(t1, vec3(2.0)) * mix(vec3(1.0), t2 / max(dot(t2, vec3(0.333)), 0.02), 0.25); { float wy = dot(wt, vec3(0.30, 0.59, 0.11)); alb = mix(vec3(pow(wy, 0.86) * 0.80) * vec3(1.36, 0.95, 0.68), wt, 0.18) * uCol * contactK(vP); } rough = mix(0.30, 0.46, smoothstep(0.05, 0.30, dot(t1, vec3(0.333)))); gCoat = 0.18; }   /* 새 방: 반광 호두나무 책상 */
  } else
  if (uMode == 12) {   /* 형 12/12 스피커 통: 체리 나무 사진, 결은 세로(옆·앞뒤), 윗면은 앞뒤로 */
    vec2 wuv = abs(N.z) > 0.5 ? vec2(vP.y, vP.x) : (abs(N.x) > abs(N.y) ? vec2(vP.z, vP.y) : vec2(vP.z, vP.x));
    vec3 wc = texture(uWood2, wuv / 0.55 + 0.5).rgb; wc = mix(vec3(dot(wc, vec3(0.299, 0.587, 0.114))), wc, 0.55) * vec3(1.12, 0.98, 0.78); alb = pow(wc, vec3(2.2)) * 0.62; { float wk = min(uRough / 0.42, 1.0); alb *= wk * mix(vec3(0.45, 1.45, 1.40), vec3(1.0), wk); }   /* 바닥에 비친 나무: 약하게, 어두워지며 빨갛게 도는 것 막음 */   /* 밝은 오크 톤 (형 12/12 사진) */ rough = 0.42; if (uDayLP > 1.5) { float sl = dot(alb, vec3(0.30, 0.59, 0.11)); alb = mix(vec3(sl) * vec3(1.35, 0.97, 0.70), alb, 0.25) * 1.9; }   /* 새 방: 스피커 통도 호두나무 톤 */
  } else
  if (uMode == 7 && uWoodOn > 0.5) {                    // 나무 사진 입히기: 윗면은 xy, 앞뒤 옆면은 xz, 좌우 옆면은 yz (결은 x 방향)
    float dz = uWoodBox.w - vP.z; /* 윗면에서 내려온 거리: 같은 판을 모서리에서 접은 것처럼 무늬가 이어지게 (형 2026-11-29) */
    vec2 wuv = abs(N.z) > 0.5 ? vP.xy : (abs(N.y) > abs(N.x) ? vec2(vP.x, vP.y + sign(N.y) * dz) : vec2(N.x > 0.0 ? uWoodBox.y + (vP.y - uWoodBox.z) : uWoodBox.x - (vP.y - uWoodBox.z), uWoodBox.z - dz)); /* 앞뒤 = 윗면에서 접혀 내려옴, 좌우 = 앞면 결이 모서리를 돌아 가로로 이어짐 (실제 원목 상자처럼) */
    vec3 wc = (uToon > 0.5 ? textureLod(uWood, wuv / 0.62 + 0.5, 9.0).rgb : texture(uWood, wuv / 0.62 + 0.5).rgb) /* 일러스트: 나뭇결 없이 그 나무의 평균 색 한 면 */;
    if (uWoodTint.a > 0.0) wc = mix(vec3(dot(wc, vec3(0.299, 0.587, 0.114))), wc, uWoodTint.a) * uWoodTint.rgb;
    alb = pow(wc, vec3(2.2)) * 0.5; /* 사진 밝기 → 실제 나무 반사율 정도로 (조명이 밝아서 그대로면 노랗게 뜸) */
  } else
  if (uMode == 7) {                                     // wood (빈티지 받침대, 형 2026-11-29): 결이 x 방향으로 흐르고 옆면은 겹겹 합판 결
    float side = 1.0 - step(0.5, abs(N.z));
    float t = (side > 0.5 ? vP.z * 900.0 : vP.y * 140.0 + sin(vP.x * 9.0 + vP.y * 3.0) * 0.9 + sin(vP.x * 31.0) * 0.18);
    float ring = fract(t + hash(vec2(floor(t), 5.0)) * 0.3), fine = hash(vec2(floor(vP.x * 60.0), floor(t * 6.0)));
    alb *= mix(0.88, 1.04, smoothstep(0.15, 0.85, ring)) * (0.97 + 0.06 * fine); // 결 대비 줄임 (형 2026-11-29)
    rough = rough + (ring - 0.5) * 0.04;
  }
  if (uWb0.w > 0.5 && metal > 0.5 && all(greaterThan(vO, uWb0.xyz - 0.01)) && all(lessThan(vO, uWb1 + vec3(0.01, 0.01, 0.20)))) {   /* 형 12/22 'LP3 크롬 무광 황동빛' (참고 사진: 오래된 금속은 거울 아닌 새틴, 살짝 누런 황동빛) */
    float bl = dot(alb, vec3(0.30, 0.59, 0.11)), kb = smoothstep(0.25, 0.45, bl) * smoothstep(0.03, 0.045, vO.y - (uWpl.y - uWpl.w));   /* 앞쪽 단추 줄은 그대로 */   /* 검은 금속(단추·추)은 그대로 */ alb = mix(alb, bl * vec3(1.18, 0.98, 0.66), 0.85 * kb); rough = mix(rough, max(rough, 0.34) + 0.08 * vnoise(vO.xy * 300.0 + vO.z * 200.0), kb); }
  if (uWb0.w > 0.5 && (uMode == 7 || uMode == 8) && all(greaterThan(vO, uWb0.xyz - 0.002)) && all(lessThan(vO, uWb1 + vec3(0.002, 0.002, 0.03)))   /* 흰 판 윗면은 나무보다 높음 */) {   /* 세월 (기기 자체 좌표 vO — 무드에선 기기가 옮겨져 그려짐): 실제로 닳는 자리만 — 모서리 칠 벗겨짐, 윗면 잔 긁힘, 손때 얼룩, 흰 판은 살짝 바램 */
    vec3 F = normalize(vN), d3 = min(vO - uWb0.xyz, uWb1 - vO); float wf = 1.0 - smoothstep(1e-4, 9e-4, px);
    float pn = vnoise(vO.xy * 260.0 + vO.z * 310.0) * 0.6 + vnoise(vec2(vO.y + vO.x, vO.z) * 900.0) * 0.4;
    if (uMode == 7) { float de = abs(F.z) > 0.5 ? min(d3.x, d3.y) : (abs(F.y) > abs(F.x) ? min(d3.x, d3.z) : min(d3.y, d3.z));
      float edge = (1.0 - smoothstep(0.0010, 0.0085, de + (pn - 0.5) * 0.008)) * smoothstep(0.30, 0.55, pn + 0.15);
      alb = mix(alb, alb * vec3(2.1, 1.8, 1.45) + vec3(0.035, 0.024, 0.012), edge * 0.9); rough = mix(rough, 0.88, edge); gCoat *= 1.0 - edge; }
    else { alb *= vec3(1.0, 0.975, 0.92);   /* 형 12/22 '너무 더럽게, 모서리 정도만 + 광택 없애기': 가장자리 때·칠 까짐만, 나머지는 무광 */
      vec2 q = abs(vO.xy - uWpl.xy) - (uWpl.zw - 0.030); float dp = -(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.030);
      float rim = 1.0 - smoothstep(0.0, 0.006, dp + (pn - 0.5) * 0.004); alb *= 1.0 - rim * 0.22;
      float chip = step(0.80, vnoise(vO.xy * 520.0 + 11.0)) * (1.0 - smoothstep(0.0010, 0.0040, dp)); alb = mix(alb, vec3(0.045, 0.043, 0.040), chip * 0.8 * wf);
      rough = max(rough, 0.92); gCoat = 0.0; }
    if (uMode == 7 && F.z > 0.5) { float sc = 0.0; for (int k = 0; k < 4; k++) { float a = 0.5 + float(k) * 1.37; vec2 r = mat2(cos(a), -sin(a), sin(a), cos(a)) * vO.xy; float h = hash(floor(r * vec2(28.0, 520.0)) + float(k) * 17.0); sc = max(sc, step(0.93, h) * (1.0 - smoothstep(0.0, 0.07, abs(fract(r.y * 520.0) - 0.5)))); }
      sc *= wf; alb = mix(alb, alb * 1.9 + 0.03, sc * 0.75); rough = mix(rough, 0.95, sc * 0.8); gCoat *= 1.0 - sc * 0.7; }
    float gr = smoothstep(0.55, 0.95, vnoise(vO.xy * 38.0 + vO.z * 20.0 + 3.0)); if (uMode == 7) alb *= 1.0 - gr * 0.18;
    if (uMode == 7 && F.y < -0.5 && uStkR.z > 0.0 /* 형 12/22 '스티커는 떼고' → uStkR.z 0 = 없음 */) { vec2 sp = vec2(vO.x - uStkR.x, vO.z - uStkR.y); sp = mat2(0.9976, 0.0698, -0.0698, 0.9976) * sp; vec2 su = sp / uStkR.zw + 0.5;   /* 앞면 스티커 (살짝 비뚤게) */
      if (su.x > 0.0 && su.x < 1.0 && su.y > 0.0 && su.y < 1.0) { vec4 sk = texture(uStk, vec2(su.x, 1.0 - su.y)); alb = mix(alb, pow(sk.rgb, vec3(2.2)) * 0.82, sk.a); rough = mix(rough, 0.6, sk.a); gCoat *= 1.0 - sk.a; } }
  }
  if (uMode == 10) {   /* 스피커 천 (형 2026-12-09 LP 4): 가로·세로 실이 엇갈려 짜인 결, 반사 없음 */
    vec2 q = (abs(N.y) > abs(N.x) ? vP.xz : vP.yz) * 950.0, f = fract(q) - 0.5, c = floor(q);
    float over = mod(c.x + c.y, 2.0), th = over > 0.5 ? 1.0 - abs(f.x) * 2.0 : 1.0 - abs(f.y) * 2.0, fade = 1.0 - smoothstep(2e-4, 1.2e-3, px);
    alb *= mix(1.0, 0.62 + 0.45 * smoothstep(0.0, 0.7, th) + 0.06 * (hash(c) - 0.5), fade); alb *= 0.92 + 0.16 * wnoise(vP.xz * 260.0); /* 멀리서도 보이는 천의 얼룩덜룩한 결 */
    rough = 0.96; gCoat = 0.0;
  }
  if (uMode == 11) {   /* LP 4 스피커 (형 2026-12-09 '우리 라디오처럼'): 몸체에 바로 뚫은 둥근 구멍, 반듯한 줄 3.8mm 간격, 동그라미 안에 온전한 구멍만 */
    vec2 c = vec2(vP.x < 0.040 ? -0.107 : 0.187, -0.064), lp = vP.xz - c; float sp = 0.0038;   /* 두 스피커 가운데 (render.js CPF·SX와 같은 값) */
    vec2 g = lp / sp + 0.5, cell = floor(g), f = fract(g) - 0.5;
    float inC = step(length(cell * sp), 0.0285), r = length(cell * sp) < 0.018 ? 0.33 : 0.24, pw = fwidth(g.x) * 0.9;   /* 가운데는 큰 구멍 · 바깥은 작은 구멍 (라디오와 같음) */
    float hole = inC * (1.0 - smoothstep(r - pw, r + pw, length(f)));
    alb = mix(alb, vec3(0.006), hole); rough = mix(rough, 0.95, hole);
  }
  if (uMode == 9) {   /* 앨범 재킷: 윗면 = 표지 그림 원본 색, 옆면 = 판지 */
    if (vO.z > 0.0028) { gPic = 1.0; alb = pow(texture(uJk, vO.xy / 0.314 + 0.5).rgb, vec3(2.2)) * 0.75; rough = 0.6; } else { alb = vec3(0.30, 0.29, 0.27); rough = 0.8; }
  }
  if (uMode == 45) alb *= min(1.0, length(vN));   /* 도자기 피규어: 오목한 곳 */
  if (uMode == 44) gSpec = 0.12;   /* TAPE 3 빨강·파랑 (형 12/20): 위 조명의 흰 반사에 색이 씻겨 연해지던 것 */
  if (uMode == 5 && uReflP.z > 0.0) gSpec = 0.0;
  if (uMode == 5) gShMin = 0.5;  /* 바닥 그림자만 연하게 (흐리게 번지지 않고 경계는 그대로) */
  if (uMode == 5) {                                     // table: occlusion under the plinth
    if (uCol.r < -0.5) { vec2 fp = vP.xy; float pw = 0.085, rw = floor(fp.y / pw), sh = hash(vec2(rw, 3.0)), pl = 0.62, cx = fp.x / pl + sh * 5.0, ci = floor(cx); vec2 wuv = vec2(fp.x * 0.55 + hash(vec2(rw, ci)) * 3.1, (fp.y - rw * pw) * 0.55 + sh * 2.3); wuv = abs(fract(wuv * 0.5) * 2.0 - 1.0); vec3 wc = texture(uWood2, wuv).rgb; wc = mix(vec3(dot(wc, vec3(0.299, 0.587, 0.114))), wc, 0.9) * mix(0.93, 1.05, hash(vec2(rw, ci + 7.0))); float ey = min(fract(fp.y / pw), 1.0 - fract(fp.y / pw)) * pw, ex = min(fract(cx), 1.0 - fract(cx)) * pl; alb = pow(wc, vec3(2.2)) * 0.62 * mix(0.55, 1.0, smoothstep(0.0, 0.0011, min(ey, ex))); }   /* 형 12/16 TAPE 무드 = 책상 같은 밝은 오크 판자 바닥 (판자 폭 8.5cm, 이음매 살짝 어둡게) */
    vec2 q = abs(vP.xy - uFoot.xy) - uFoot.zw;
    ao *= mix(0.15, 1.0, smoothstep(-0.01, 0.07, length(max(q, 0.0)) + min(max(q.x, q.y), 0.0)));
    alb *= 0.9 + 0.2 * mix(hash(floor(vP.xy * 900.0)) * (1.0 - smoothstep(5e-4, 3e-3, px)), 0.5, clamp(uDark * 4.0, 0.0, 1.0));   /* 형 12/13 '그림자 부분에 노이즈 같은 게 끼이네': 무드에서는 바닥 잔알갱이를 빼고 고르게 — 스탠드 빛 아래 기기 둘레에서만 도드라졌음 */
    if (uDark > 0.01) { float cd = min(min(rectD(vP.xy, uDeckB0.xy, uDeckB1.xy), rectD(vP.xy, uAmpO.xy + vec2(-0.130, -0.182), uAmpO.xy + vec2(0.130, 0.180))), min(rrectD(vP.xy, uSpk0.xy, uSpk1.xy, uSpkRad), rrectD(vP.xy, uSpkR0.xy, uSpkR1.xy, uSpkRad)));
      alb *= mix(1.0, mix(0.30, 1.0, smoothstep(0.0, 0.11, cd)), clamp(uDark * 1.1, 0.0, 1.0)); }   /* 형 12/12 '기기에 가까울수록 더 어둡게': 무드에서 기기·스피커 둘레 바닥은 빛이 덜 닿음 */
  }
  if (uToon > 0.5) { N = normalize(vN); if (!(uMode == 7 && uWoodOn > 0.5) && uMode != 9) alb = uCol; } /* 일러스트: 도장 입자·헤어라인·결·칠 얼룩 없이 원래 색 한 면 (형 2026-12-01) */
  if (uChrome > 0.5 && uMode != 34) { vec3 V = normalize(uEye - vP), R = reflect(-V, N); float z = R.z, a = atan(R.y, R.x);
    float top = smoothstep(0.62, 0.82, z) * 0.62,   /* 형 12/9 '하얗게 너무 큰 면' → 위 조명판 작고 약하게 */ strip = smoothstep(0.90, 0.985, abs(sin(a * 2.0 + 0.6))) * smoothstep(-0.05, 0.25, z) * (1.0 - top), side = smoothstep(0.93, 0.99, abs(sin(a * 1.0 - 0.4))) * (1.0 - smoothstep(0.1, 0.45, abs(z - 0.1)));
    float base = mix(0.015, 0.07, smoothstep(-0.8, 0.2, z)) * (1.0 - smoothstep(0.0, 0.2, abs(z - 0.18)) * 0.8);
    float nv = max(dot(N, V), 0.0); vec3 c = alb * (base + 1.7 * top + 1.3 * strip + 0.9 * side) + alb * 0.04 * nv;
    c *= mix(uShSoft > 1.5 ? 0.88 : 0.62, 1.0, mix(shadow(vP, N), 1.0, uDark));   /* LP 2는 기계가 판 바로 밑이라 그림자 덜 (형 12/10) */   /* 크롬 부품도 그림자를 받음 (형 12/9 '다른 부품은 그림자 없어 어색') */
    o = vec4(tone(c * dimK()), 1.0); return; }   /* 거울 쇠: 검정·흰 반사 줄무늬가 또렷하게 */
  if (uGlass > 1.1 && uGlass < 1.5) {   /* 진공관 유리 (형 12/13 '경계가 자연스러워야 하는데 선으로 테두리를 그린 거 같아'): 예전엔 가장자리에 늘 같은 흰 선을 더했음. 이제 둥글게 휘는 만큼 넓고 옅게, 빛이 닿는 쪽만 밝고 맨 끝은 어둠에 묻힘 */
    vec3 N1 = normalize(vN), V = normalize(uEye - vP); if (dot(N1, V) < 0.0) N1 = -N1; float e = 1.0 - max(dot(N1, V), 0.0), band = pow(e, 2.6) * (1.0 - 0.80 * smoothstep(0.80, 1.0, e));
    vec3 li = lampLight(vP, N1, V, vec3(0.04), vec3(1.0), 0.25);   /* 형 12/13 '관끼리 서로 영향 준다고 붙은 면을 밝게 한 것도 어색': 관 불빛은 관 유리에 안 비춤 */ li = min(li, vec3(0.25));
    vec3 g = env(reflect(-V, N1), 0.06) * (0.10 + 0.30 * band) * (1.0 - uDark) + (vec3(0.030, 0.029, 0.028) + li * 0.22) * band;
    float pt = 0.0; if (uAmpL.w > 0.0) { vec3 R = reflect(-V, N1);   /* 형 12/13 '면으로 넓게 영향 주는 게 아니라 유리관에 불빛이 반사되는 거지': 옆 관의 필라멘트 위·아래 불빛이 작은 점으로만 비침 */
      for (int k = 0; k < 4; k++) { vec3 T = uAmpL.xyz + vec3(k < 2 ? -0.061 : 0.061, 0.0, (k == 0 || k == 2) ? -0.028 : 0.028) - vP; float d = length(T); pt += smoothstep(0.045, 0.060, d) * exp((dot(R, T / d) - 1.0) * 420.0); } }
    g += vec3(1.0, 0.42, 0.10) * pt * 0.30 * uAmpL.w;
    if (uGlass > 1.35) {   /* 관 밑 나팔 유리: 맑은 유리라 속은 비치고, 휘는 곳에만 필라멘트 빛이 맺힘. 위(필라멘트 쪽)가 밝고 아래로 갈수록 검정 */
      float sd = vP.x - uAmpL.x < 0.0 ? -0.061 : 0.061, up = smoothstep(uAmpO.z + 0.066 + 0.026, uAmpO.z + 0.066 + 0.050, vP.z); vec3 T = vec3(uAmpL.x + sd, uAmpL.y, uAmpL.z - 0.012) - vP; float sp = pow(max(dot(reflect(-V, N1), normalize(T)), 0.0), 24.0), rim = pow(e, 3.0);
      g = vec3(1.0, 0.40, 0.10) * uAmpL.w * (0.22 * sp + 0.10 * rim) * mix(0.15, 1.0, up) + vec3(0.012) * rim; o = vec4(tone(g), clamp(0.04 + 0.45 * rim + 0.55 * sp, 0.0, 0.8)); return; }
    if (uGlass < 1.25) {   /* 운모 원판: 흰 선 대신 얇은 반투명 판 — 필라멘트 둘레만 따뜻하게 비침 (형 12/13 '하얀 둥근 플레이트 선이 너무 억지스러워') */
      vec2 c0 = uAmpL.xy + vec2(vP.x < uAmpL.x ? -0.061 : 0.061, 0.0); float rr = length(vP.xy - c0); o = vec4(tone(vec3(0.016, 0.014, 0.011) + vec3(1.0, 0.36, 0.07) * uAmpL.w * 0.05 * exp(-rr * rr / 1.1e-4)), 0.20); return; }
    /* 형 12/13 '관이 윤곽 정도만 보여, 샘플 사진처럼 굴곡이 있고 반사가 있고 명확한 덩어리': 왼쪽 스탠드·오른쪽 밝은 면·천장이 유리 곡면을 따라 세로로 휘어 비침 + 뒤쪽 유리벽에 한 번 더 옅게. 가장자리는 유리가 두꺼워 보여 어두워짐 */
    vec2 ld = uLampL.w > 0.0 ? normalize(uLampL.xy - vP.xy) : vec2(-0.95, 0.31); vec3 Vh = normalize(vec3(V.xy, 1e-4)), N2 = normalize(2.0 * dot(N1, Vh) * Vh - N1); vec2 sd2 = vec2(-Vh.y, Vh.x); float lsg = dot(ld, sd2) < 0.0 ? -1.0 : 1.0, hl = 0.0, lo = 0.0, tp = 0.0;
    for (int k = 0; k < 2; k++) { vec3 R = reflect(-V, k == 0 ? N1 : N2); float w = k == 0 ? 1.0 : 0.22, lh = length(R.xy); vec2 q = R.xy / max(lh, 1e-4); float hz = smoothstep(0.12, 0.45, lh), zz = mix(0.30, 1.0, smoothstep(-0.95, 0.10, R.z)) * (1.0 - 0.6 * smoothstep(0.55, 0.95, R.z));
      /* 형 12/13 '가장자리보단 가운데와 외곽 사이가 반사지잖아': 빛이 보는 쪽 앞 옆에서 들어옴 → 중심과 테두리 사이에 넓은 면으로 비침. 스탠드가 있는 쪽이 크고 밝고, 반대쪽은 좁고 옅게 */
      float ph = atan(dot(q, sd2), dot(q, Vh.xy)), a1 = abs(ph * lsg - 1.20), a2 = abs(ph * lsg + 1.12);
      hl += w * hz * zz * (1.0 - smoothstep(0.42, 0.62, a1)) * mix(0.72, 1.0, smoothstep(0.5, -0.5, ph * lsg - 1.20)); lo += w * hz * zz * (1.0 - smoothstep(0.22, 0.42, a2)); tp += w * (1.0 - smoothstep(0.10, 0.42, length(R.xy - vec2(-0.25, 0.10)))) * smoothstep(0.3, 0.8, R.z); }
    float lampOn = clamp(uLampL.w * 0.25, 0.0, 1.0); vec3 lc = mix(vec3(0.75, 0.80, 0.88) * 0.45, mix(uLampH / max(max(uLampH.r, max(uLampH.g, uLampH.b)), 1e-3), vec3(1.0, 0.90, 0.78), 0.55), lampOn);
    vec3 rc = lc * hl * 0.60 + vec3(0.80, 0.82, 0.86) * (lo * 0.20 + tp * 0.50); float ra = clamp(hl * 0.34 + lo * 0.17 + tp * 0.22, 0.0, 0.6), dk = 0.42 * smoothstep(0.55, 0.88, e) * (1.0 - 0.5 * smoothstep(0.93, 1.0, e));
    vec3 cr = tone(rc / max(hl + lo + tp, 0.6)) ; vec3 cg = tone(g); float ag = clamp(0.03 + 0.15 * band + 0.5 * pt, 0.0, 0.8);
    /* 세 겹: 어두운 가장자리 → 옅은 유리 → 반사 */ float A = 1.0 - (1.0 - dk) * (1.0 - ag) * (1.0 - ra); vec3 C = (cg * ag) * (1.0 - ra) + cr * ra;
    o = vec4(C / max(A, 1e-3), A); return; }
  if (uGlass > 0.65 && uGlass < 0.75) { o = vec4(0.0, 0.0, 0.0, 0.30); return; }   /* 유리에 판 볼륨 홈 */
  if (uGlass > 0.75 && uGlass < 0.85) { o = vec4(0.0, 0.0, 0.0, N.z > 0.5 ? (1.0 - shadow(vP, N)) * 0.36 * mix(1.0, 0.4, uDark) : 0.0); return; }   /* 유리 윗면에 지는 그림자만 */
  if (uGlass > 0.87 && uGlass < 0.93) {   /* 투명 LP 1·2·3 몸체 (형 12/21 '앞판은 아예 안 보여, 외형이 안 보여서'): 아크릴 통처럼 가장자리에 빛이 모이고, 앞·옆면엔 위에서 아래로 옅어지는 얇은 막. 선은 따로 안 긋고 면 안에서 번짐 (12/9 '이음새 없애줘') */
    vec3 V = normalize(uEye - vP), q = min(vP - uGB0, uGB1 - vP); float nv = abs(dot(N, V)), fr = pow(1.0 - nv, 3.0), dm = max(max(min(q.x, q.y), min(max(q.x, q.y), q.z)), 0.0), px = fwidth(dm);   /* dm = 가장 가까운 모서리까지 */
    float w = max(uGBk.x, px * 1.5), ln = 1.0 - smoothstep(w * 0.45, w, dm), rim = 1.0 - smoothstep(0.0, w * 0.5, dm), ha = exp(-dm / 0.0065), sd = 1.0 - smoothstep(0.3, 0.8, abs(N.z)), up = clamp((vP.z - uGB0.z) / (uGB1.z - uGB0.z), 0.0, 1.0), fc = dot(N, V) > 0.0 || abs(N.z) > 0.8 ? 1.0 : 0.45;
    float aE = uGBk.y * ln * (1.0 - 0.5 * rim) + uGBk.z * ha * mix(0.45, 1.0, sd), aF = sd * uGBk.w * mix(0.45, 1.0, up * up), A = clamp((aE + aF) * fc + 0.035 + 0.6 * fr * (1.0 - 0.4 * uDark), 0.0, 0.85);
    vec3 C = vec3(0.70, 0.73, 0.77) * mix(1.0, 0.55, uDark) + env(reflect(-V, N), 0.02) * 0.25 * mix(1.0, 0.42, uDark) + lampLight(vP, N, V, vec3(0.04), vec3(0.10), 0.12) * uDark; C *= mix(1.0, 0.25, rim * (1.0 - uDark)); if (uGLt > 0.5) { C = vec3(0.10, 0.105, 0.115); A = clamp((0.42 * ln + 0.13 * ha * mix(0.4, 1.0, sd) + sd * 0.07 * mix(0.45, 1.0, up * up)) * fc + 0.10 * fr, 0.0, 0.6); }   /* 흰·밝은 바탕에선 밝은 빛이 안 보임 → 모서리를 옅은 그늘로 */
    o = vec4(tone(C), A); return; }
  if (uGlass > 0.5) { vec3 V = normalize(uEye - vP); float nv = abs(dot(N, V)), fr = pow(1.0 - nv, 3.0); vec3 g = env(reflect(-V, N), 0.02) * (0.10 + 0.9 * fr) + vec3(0.85) * smoothstep(0.75, 1.0, 1.0 - nv); float a0 = 0.035;
    if (uGlass > 1.5) { g += vec3(0.30, 0.31, 0.33) * (0.6 + 0.4 * N.z) + vec3(0.9) * smoothstep(0.55, 1.0, 1.0 - nv); a0 = 0.30; }   /* 젖빛 유리판 (LP 2 윗판, 형 12/10 '밝게 빼면'): 뿌옇게 밝고 모서리 빛 */
    o = vec4(tone(g * mix(1.0, 0.42, uDark) + lampLight(vP, N, V, vec3(0.04), vec3(0.0), 0.08) * uDark), clamp(a0 + 0.9 * fr + 0.5 * smoothstep(0.75, 1.0, 1.0 - nv), 0.0, 0.92) * mix(1.0, 0.70, uDark)); return; }   /* 형 12/14 'LP1 투명 — 안이 비치게 좀 밝게, 그림자에 묻혀 너무 어두워': 무드에서 유리가 검은 막처럼 덮였음 → 방 빛 16% 남기고 스탠드 불빛이 유리에 비치게, 유리는 더 맑게 */   /* 유리: 모서리일수록 진하고 밝게 */
  float und = 1.0; if (uDark > 0.01 && uEye.z < uDeckB0.z - 0.004) {   /* 바닥 반사를 그릴 때만 (눈이 바닥 아래로 뒤집힘). 형 12/12 'LP 4 아래 빨간 후광이?': 몸통에 바닥판이 없어 속의 윗판 안쪽이 비쳤음 → 뒤에서 본 면은 검게, 바닥에 붙은 밑면도 빛이 안 닿게 */
    und = smoothstep(-0.02, 0.02, dot(normalize(vN), normalize(uEye - vP))) * mix(1.0, 0.03, smoothstep(0.5, 0.9, -normalize(vN).z) * (1.0 - smoothstep(0.022, 0.050, vP.z - uDeckB0.z))); }
  o = vec4(tone(shade(vP, N, alb, clamp(rough, 0.06, 1.0), metal, ao) * und + uEmis * gE * (uToon > 1.5 ? 0.0 : 1.0)), 1.0); /* 선만: 불빛 끔 */
  if (uMode == 5 && uReflP.z > 0.0) { vec3 t = texture(uRefl, gl_FragCoord.xy / uReflP.xy).rgb, r = pow(t, vec3(2.8)); const vec3 W = vec3(0.3, 0.6, 0.1); r *= min(dot(pow(t, vec3(2.2)), W) / max(dot(r, W), 1e-5), 4.0);   /* 색은 진하게(2.8), 밝기는 제대로(2.2): 스탠드 받침처럼 어두운 것도 비침 */ float c = max(normalize(uEye - vP).z, 0.0), F = mix(1.0, 0.26, c);   /* 낮게 볼수록 더 비침 */
    o.rgb = pow(pow(o.rgb, vec3(2.2)) + r * F * uReflP.z * (1.0 - 0.75 * min(gPool, 1.0)), vec3(1.0 / 2.2)) + (hash(gl_FragCoord.xy) - 0.5) / 255.0; }
  if (uMode == 5 && uDayLP < 0.5) o.rgb *= smoothstep(0.0, 0.075, normalize(uEye - vP).z);   /* 바닥 끝이 검은 배경과 줄로 갈리지 않게 스르르 (형 12/21) */
  if (uMode == 31) o.a = ink;
  if (uMode == 28) o.a = clamp(length(vN), 0.0, 1.0);   /* 관 속 은막·검은 막: 법선 길이 = 진하기 */
  if (uMode == 13 || uMode == 14 || uMode == 22 /* 매끈한 전원선 */ || uMode == 5) o.rgb *= mix(cordFade(), 1.0, gPool);   /* 선과 바닥을 같이 어둡게 — 선만 어두우면 검은 줄로 도드라짐 */
}`;

export const REC_VS = `#version 300 es
layout(location=0) in vec3 aP;
uniform mat4 uVP, uM; uniform vec3 uWarp[3];   // (harmonic k, amplitude m, phase)
out vec3 vP, vN; out vec2 vQ;
void main() {
  float r = length(aP.xy), phi = atan(aP.y, aP.x), t = max(0.0, (r - 0.0532) / (0.1508 - 0.0532));
  float z = 0.0, dzr = 0.0, dzp = 0.0;
  for (int i = 0; i < 3; i++) {
    float a = uWarp[i].x * phi + uWarp[i].z;
    z += uWarp[i].y * t * t * cos(a); dzr += uWarp[i].y * 2.0 * t / 0.0976 * cos(a); dzp -= uWarp[i].y * t * t * uWarp[i].x * sin(a);
  }
  vec2 er = aP.xy / max(r, 1e-5), ep = vec2(-er.y, er.x);
  vec3 n = normalize(vec3(-dzr * er - dzp / max(r, 1e-3) * ep, 1.0));
  vec4 w = uM * vec4(aP.xy, z, 1.0);
  vP = w.xyz; vN = mat3(uM) * n; vQ = aP.xy; gl_Position = uVP * w;
}`;

export const REC_FS = PRE + `
in vec3 vP, vN; in vec2 vQ; out vec4 o;
uniform mat4 uM; uniform sampler2D uLut, uVis, uLabel; uniform sampler2D uPd; /* 내 사진 판 (형 2026-12-06: 미미 사진) */
uniform float uLow; /* 1배 화면(형 윈도우)이면 1 — 화소보다 가는 홈·라벨 끝을 여러 점 평균으로 (형 12/21 '이 부분 정말 못 봐줄 정도') */ uniform vec2 uVcK; /* 홈 반짝임 세기: 스탠드, 관 */ uniform float uRLo, uRHi, uRows, uRevEnd, uW, uDust, uClear; uniform vec4 uScr[12]; uniform int uNScr; uniform vec4 uVc; uniform vec3 uVc2; uniform vec4 uMonoA; uniform vec3 uMonoB;   /* 한 색 모드 라벨: 어두운 색(rgb)~밝은 색, a=켬 */   /* 판 색깔 (형 2026-12-06): a 0=검정 1=한 색 2=마블(rgb↔uVc2) */
float lut(float r) {
  float x = clamp((r - uRLo) / (uRHi - uRLo), 0.0, 1.0) * 2047.0; int i = int(floor(x));
  return mix(texelFetch(uLut, ivec2(i, 0), 0).r, texelFetch(uLut, ivec2(min(i + 1, 2047), 0), 0).r, x - float(i));
}
float vno(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0)), f.x), f.y); }
float vfb(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * vno(p); p = p * 2.03 + 17.1; a *= 0.5; } return v; }
/* 황금 판 (형 12/20): 금속 골에 빛이 부채꼴로 퍼짐. w = 빛 세기, 어두운 곳은 짙은 호박색 → 금색 → 밝은 크림빛 */
vec3 auTone(float w, vec3 g) { vec3 d = g * vec3(0.20, 0.145, 0.10), h = vec3(0.92, 0.53, 0.175); return mix(mix(d, g, smoothstep(0.0, 0.55, w)), h, smoothstep(0.50, 1.25, w)); }
float auFan(vec3 T, vec3 H, vec3 N, float s) { vec3 h = H - N * dot(N, H); float th = dot(T, h) / sqrt(dot(h, h) + 0.004); return exp(-th * th / (2.0 * s * s)); }   /* 빛 쪽으로 난 골에서만 반짝: 각도로 재서 어느 시점에서도 같은 폭 */
void main() {
  float r = length(vQ), phi = atan(vQ.y, vQ.x), ph = phi / 6.28318531;
  vec3 N = normalize(vN), V = normalize(uEye - vP); gSN = N; preL(vP, N);
  vec3 Tw = normalize(mat3(uM) * vec3(-sin(phi), cos(phi), 0.0));
  float px = fwidth(vQ.x) + fwidth(vQ.y), sh = mix(shadow(vP, N), 1.0, uDark), key = sh * pool(vP);
  float pr = fwidth(r); vec2 pdX = dFdx(vQ) / 0.304, pdY = dFdy(vQ) / 0.304; float pw = max(length(vec2(dFdx(r), dFdy(r))), 1e-7);   /* 판 그림 흐림 단계는 갈래 밖에서 계산: 라벨 경계에 점선이 생기던 것 (12/18) */
  vec3 c, va = uVc.rgb, c0 = vec3(0.0); float cov0 = 0.0, gvi = 0.0, gcv = 0.0; vec3 gl6 = vec3(0.0); /* 앨범 색 판 반짝이 (형 12/13) */   /* va = 판 그림·무늬 색 (일러스트에서도 씀) */
  bool bh = uVc.a > 8.5, au = uVc.a > 1.1 && uVc.a < 1.4; float auR = 1.0, auS = 0.2;
  if (bh) {   /* 블랙홀 (형 12/18): 판은 보통 검은 판 그대로(홈 반사·곡 사이 줄), 검은 라벨 제 크기. 빛은 형이 좋다고 한 첫 버전(커밋 52b0acd)의 가운데 테두리 빛 식 그대로 — 점선만 뺌. uVc2.x = 흐른 시간 */
    float tt = uVc2.x, dd = r - 0.0515;
    float wb = 0.0011 * sin(phi * 3.0 + tt * 0.9) + 0.0008 * sin(phi * 5.0 - tt * 1.3) + 0.0005 * sin(phi * 9.0 + tt * 1.9);
    float e = max(dd + wb * 1.3, 0.0), th = 0.0046 + 0.0019 * sin(phi * 4.0 - tt * 1.1) + 0.0011 * sin(phi * 7.0 + tt * 0.8), rim = exp(-pow(e / max(th, 0.0007), 1.35));
    float hot = exp(-e / max(th * 0.42, 0.0006)), big = exp(-e / 0.016);
    vec3 wr = mix(uVc.rgb, vec3(0.6, 0.85, 1.0), 0.5);
    gl6 = (uVc.rgb * rim * 2.2 + wr * hot * 2.0 + uVc.rgb * big * 0.30) * smoothstep(0.0500, 0.0500 + px * 0.8, r);
  }
  /* 종이 라벨 빛은 여기서 한 번만 계산 (형 12/21 '윈도우 이젠 열리지도 않아'): 라벨 끝을 섞느라 같은 계산을 세 군데 적어 두니 윈도우 번역이 그만큼 길어짐 */
  bool lbE = uLow > 0.5 && r >= 0.05 && r < 0.05 + 1.3 * pw; vec3 lab = vec3(0.0), pap = vec3(0.0);
  if (r < 0.05 || lbE) { lab = textureGrad(uLabel, vQ / 0.1 * (lbE ? 0.0498 / r : 1.0) + 0.5, pdX * 3.04, pdY * 3.04).rgb; if (uMonoA.a > 0.5 && !(lbE && uClear > 3.5)) lab = mix(uMonoA.rgb, uMonoB, dot(lab, vec3(0.299, 0.587, 0.114)));   /* 한 색 모드: 라벨도 그 색의 명암만 */
    gAmb = 0.9; gPic = 1.0; pap = shade(vP, N, pow(lab, vec3(2.2)), 0.6, 0.0, 1.0); gAmb = 0.0; gPic = 0.0; }
  if (r < 0.05) {                                              // paper label
    if (uClear > 1.5 && uClear < 2.5) { o = vec4(1.0); return; }   /* 곱하기 판: 라벨 자리는 그대로 둠 (다음 번에 라벨만 그림) */
    if (uClear > 0.5 && uClear < 1.5) { float lm = dot(lab, vec3(0.299, 0.587, 0.114)); o = vec4(tone(vec3(0.10, 0.20, 0.32) * (0.35 + 1.1 * lm)), 0.55); return; }   /* 투명(엑스레이) 기기: 라벨 그림도 한 색 푸른빛으로 비침 (형 2026-12-09) */
    if (bh && uVc2.y > 0.5) { va = vec3(0.0015); c = vec3(0.0012); }   /* 소용돌이 판: 라벨 자리 = 검은 구멍 */ else
    if (uVc.a > 4.5 && uVc.a < 5.5 && uVc.r + uVc.g < 0.005) { vec3 alb = pow(textureGrad(uPd, vQ / 0.304 + 0.5, pdX, pdY).rgb, vec3(2.2)) * 0.9; va = alb; gAmb = 0.3; c = shade(vP, N, alb, 0.95, 0.0, 1.0) * 0.55; gAmb = 0.0; }   /* 다알리아 (형 12/18): 판·라벨이 한 송이 — 라벨 자리도 판과 같은 재질로, 이음새 없이 */ else {
    o = vec4(tone(pap * (uMonoA.a > 0.2 && uMonoA.a < 0.35 ? (uMonoA.a - 0.2) * 10.0 : 1.0) /* 블랙 라벨: 종이 반사로 회색이 되지 않게 (12/18) */), 1.0); if (uLow < 0.5 && uVc.a < 0.5 && uClear < 0.5 && uToon < 0.5) o.rgb = mix(o.rgb, vec3(0.045), smoothstep(0.05 - pr * 1.5, 0.05, r)); /* 검은 판: 라벨 끝 한 점을 판 색과 섞어 계단을 없앰 (형 12/21 윈도우 '많이 깨짐') */ return; /* 라벨 = 종이: 판과 같은 조명·그림자 (형 2026-11-30: 조명 없이 혼자 튐 → 카세트처럼 예외). 인쇄·코팅 흉내는 여전히 금지 */ }
  } else {
    float revs = lut(r);
    float pitch = 2e-4 / max(1e-5, abs(lut(r - 1e-4) - lut(r + 1e-4)));   // metres between neighbouring grooves
    float g = revs - ph, n = floor(g + 0.5);                   // g is an integer on a groove centreline
    float inside = step(0.01, revs) * step(revs, uRevEnd - 0.01) * step(r, 0.1492);
    float dist = abs(fract(g + 0.5) - 0.5) * pitch;            // metres to the nearest groove centre
    float sharp = clamp((uW - dist) / max(px, 1e-7) + 0.5, 0.0, 1.0);
    float cover = inside * mix(sharp, min(1.0, 2.0 * uW / pitch), smoothstep(0.25, 0.9, px / pitch));
    float vis = texture(uVis, vec2(fract(ph), (n + floor(ph) + 0.5) / uRows)).r;   // modulation of this revolution
    if (uLow > 0.5) {   /* 한 화소 안에 든 홈 다섯 군데를 재서 평균 — 줄이 점선으로 끊기지 않음 */
      float sv = 0.0, sc = 0.0, si = 0.0;
      for (int k = 0; k < 5; k++) { float rk = r + (float(k) - 2.0) * 0.32 * pw, Rk = lut(rk), pk = 2e-4 / max(1e-5, abs(lut(rk - 1e-4) - lut(rk + 1e-4))), gk = Rk - ph, nk = floor(gk + 0.5), ik = step(0.01, Rk) * step(Rk, uRevEnd - 0.01) * step(rk, 0.1492), wk = 1.0 - 0.22 * abs(float(k) - 2.0);
        float dk = abs(fract(gk + 0.5) - 0.5) * pk, hk = clamp((uW - dk) / max(px, 1e-7) + 0.5, 0.0, 1.0);
        sv += wk * textureLod(uVis, vec2(fract(ph), (nk + floor(ph) + 0.5) / uRows), 0.0).r; sc += wk * ik * mix(hk, min(1.0, 2.0 * uW / pk), smoothstep(0.25, 0.9, px / pk)); si += wk; }
      vis = sv / si; cover = sc / si; }
    gvi = vis; gcv = cover;
    // groove walls: a radial fan of 45-degree mirrors -> anisotropic streaks, widened by modulation
    float sig = 0.014 + 0.085 * vis; vec3 groove = vec3(0.0016) + vis * 0.003;
    for (int i = 0; i < 3; i++) {
      vec3 L = i == 0 ? L1 : (i == 1 ? L3 : LS), H = normalize(L + V);
      vec3 lc = i == 0 ? KEYC * key : (i == 1 ? RIMC * 1.6 : vec3(0.5, 0.56, 0.66));
      float th = dot(Tw, H), s = exp(-th * th / (2.0 * sig * sig)) * 0.0085 / sig * (0.3 + 0.7 * max(dot(N, H), 0.0));
      groove += s * lc * (vec3(0.72, 0.71, 0.70) + 0.06 * cos(6.2832 * (th * 9.0 + r * 55.0 + vec3(0.0, 0.33, 0.67))));
    }
    { vec3 Hn = normalize(vec3(0.53, -0.85, 0.0) * 0.55 + vec3(0.0, 0.0, 1.0)); float th = dot(Tw, Hn), sg = sig, s = exp(-th * th / (2.0 * sg * sg)) * 0.0085 / sg * max(dot(N, Hn), 0.0); groove += s * vec3(0.85, 0.85, 0.83); }   /* 형 12/16 '바늘 놓는 자리가 어두움': 홈에만 비치는 빛 하나 — 바늘 내려앉는 쪽(앞 오른쪽, 약 -58°) 반지름 줄을 따라 결이 반짝이게. 다른 재질·앨범 색엔 안 닿음 */
    float fr = pow(1.0 - max(dot(N, V), 0.0), 5.0);
    vec3 land = vec3(0.0012) + env(reflect(-V, N), 0.07) * (0.045 + 0.955 * fr) * (0.5 + 0.5 * sh) + brdf(N, V, L1, vec3(0.045), vec3(0.002), 0.12) * KEYC * key;
    c = mix(land, groove, cover);
    for (int i = 0; i < uNScr; i++) {                          // scratches catch the light
      vec4 s = uScr[i];
      if (r > s.x && r < s.y) {
        float d = abs(mod(phi - mix(s.z, s.w, (r - s.x) / (s.y - s.x)) + 3.14159265, 6.28318531) - 3.14159265) * r;
        c += 0.03 * (0.3 + key) * (1.0 - 0.5 * uLow) * (1.0 - smoothstep(0.0, 40e-6 + px, d));
      }
    }
    if (uVc.a > 0.5 && !bh) {   /* 컬러 바이닐: 색 몸통 위에 홈 반짝임만 얹음 */
      vec3 alb = uVc.rgb;
      if (uVc.a > 7.5) {   /* 빛 고리 판 (형 12/13 '검은 LP 테두리에 감각적인 동심원 불빛'): 검은 판 + 바깥 가장자리에 짧은 점선 고리 4줄이 은은히 빛남, 밝은 물결이 고리를 따라 천천히 돎. uVc.rgb = 빛 색, uVc2.x = 시간 */
        alb = vec3(0.012, 0.012, 0.013); float tt = uVc2.x, gsum = 0.0;
        for (int k = 0; k < 4; k++) { float rk = 0.1455 - float(k) * 0.0042, nd = 96.0 - float(k) * 12.0;
          float rp = 1.0 - smoothstep(0.00035, 0.00035 + px * 1.5, abs(r - rk));
          float ds = fract(phi / 6.28318531 * nd), dm = smoothstep(0.0, 0.08, ds) * (1.0 - smoothstep(0.48, 0.56, ds));
          float wv = 0.5 + 0.5 * cos(phi - tt * (0.9 - 0.15 * float(k)) * (k == 1 || k == 3 ? -1.0 : 1.0));
          gsum += rp * dm * (0.18 + 0.82 * pow(wv, 3.0)) * (1.0 - 0.18 * float(k)); }
        float halo = exp(-pow((r - 0.139) / 0.0075, 2.0)) * 0.05;
        gl6 = uVc.rgb * (gsum * 1.6 + halo);
      } else
      if (uVc.a > 6.5) {   /* 빛 그라데이션 판 (형 12/13 '안에 색상이 그라데이션이 왔다갔다'): 청록·호박·파랑·자주가 천천히 흘러 바뀜, 판과 같이 돌고 시간에 따라 섞임이 움직임. 어둠에서도 은은히 빛남. uVc2.x = 시간(초) */
        float tt = uVc2.x; vec2 w = vQ / 0.15; float rr = length(w), aa = atan(w.y, w.x) / 6.28318531;
        float hh = fract(tt * 0.025 + 0.12 * sin(6.2832 * aa) + 0.22 * vno(w * 0.8 + vec2(tt * 0.05, -tt * 0.035)) + 0.10 * rr) * 5.0;   /* 한때엔 이웃한 두세 색만, 시간이 가며 다음 색으로 천천히 넘어감 (참고 영상처럼) */
        vec3 K0 = vec3(0.67, 0.005, 0.012), K1 = vec3(0.75, 0.12, 0.007), K2 = vec3(0.006, 0.22, 0.041), K3 = vec3(0.008, 0.14, 0.72), K4 = vec3(0.025, 0.06, 0.30), K5 = vec3(0.64, 0.019, 0.14);   /* 형 12/13 '우리 컬러로만': 메인 색 빨강 #d60f1c·주황 #e0621a·초록 #12803c·파랑 #1568dc·네이비 #1c2a5a(판 위에선 검게 보여 밝힘)·분홍 #d02a68 (선형값, 무지개 순서). 검정 없음 */
        hh = hh * 1.2; float ff = smoothstep(0.30, 0.70, fract(hh)); int ki = int(floor(hh));   /* 섞이는 폭을 좁혀 두 색 사이 탁한 중간색을 줄임 */
        alb = ki == 0 ? mix(K0, K1, ff) : ki == 1 ? mix(K1, K2, ff) : ki == 2 ? mix(K2, K3, ff) : ki == 3 ? mix(K3, K4, ff) : ki == 4 ? mix(K4, K5, ff) : mix(K5, K0, ff);
        alb *= 0.7; gl6 = alb * 0.16;   /* 검게 잦아드는 띠는 뺌 (형 '검은 느낌은 안 들게'), 어둠에서도 은은히 빛남 */
      } else
      if (uVc.a > 5.5) {   /* 앨범 색 판 (형 12/13 'MD Vinyl처럼'): 표지의 주된 색 몸통 + 표지의 밝은 색 물감 튄 자국 + 판과 같이 도는 반짝이 — 반짝이 조각마다 기운 면이 있어 판이 돌면 빛을 받았다 놓쳤다 함 */
        float s1 = vfb(vQ * 140.0 + 5.3), s2 = vfb(vQ * 320.0 + 11.7);   /* 잔 물감 점 (큰 얼룩은 위장 무늬처럼 보여서 작게) */
        alb = mix(uVc.rgb, uVc2, clamp(smoothstep(0.70, 0.72, s1) + smoothstep(0.73, 0.75, s2), 0.0, 1.0));
        vec2 gc = floor(vQ / 7e-4); float h = hash(gc);
        if (h < 0.09) { float d = length(vQ / 7e-4 - gc - 0.5), a = hash(gc + 7.1) * 6.28318531, t = 0.5 + 0.45 * hash(gc + 3.3);
          vec3 Nf = normalize(N + t * normalize(mat3(uM) * vec3(cos(a), sin(a), 0.0)));
          float g = pow(max(dot(Nf, normalize(L1 + V)), 0.0), 80.0) * key * (1.0 - uDark);
          if (uLampL.w > 0.0) g += pow(max(dot(Nf, normalize(normalize(uLampL.xyz - vP) + V)), 0.0), 80.0) * uLampL.w * 0.8;
          gl6 = vec3(1.0, 0.97, 0.92) * g * (1.0 - smoothstep(0.20, 0.45, d)) * 2.2; }
      } else
      if (uVc.a > 4.5) {   /* 내 사진 판: 판 전체에 사진 인쇄 (픽처 디스크) — 사진 색 그대로, 판과 같이 돎 */
        alb = pow(textureGrad(uPd, vQ / 0.304 + 0.5, pdX, pdY).rgb, vec3(2.2)) * 0.9;
      } else
      if (uVc.a > 3.5) {   /* 최면 나선 (형 2026-12-07: 바둑판 나선 대신, 형이 고름) — 흑백 두 줄 아르키메데스 나선, 판이 돌면 안으로 빨려 드는 것처럼 보임 */
        float a = ph * 2.0 + r * 60.0, wa = 0.5 * px * (2.0 / (6.28318531 * max(r, 1e-3)) + 60.0);   /* 가장자리 흐림은 한 화소만 */
        float sa = clamp((0.25 - abs(fract(a) - 0.5)) / max(wa, 1e-4), -1.0, 1.0);
        alb = mix(uVc2, uVc.rgb, 0.5 + 0.5 * sa);
      } else
      if (uVc.a > 2.5) {   /* 소용돌이 (형 2026-12-06: 아이스크림 소용돌이 착시) — 판과 같이 돌아서 빨려 드는 것처럼 */
        float t = fract(ph * 3.0 + r * 16.0), e = 0.04;
        vec3 A = vec3(0.62, 0.12, 0.20), B = vec3(0.78, 0.74, 0.62), C3 = vec3(0.10, 0.36, 0.42);
        alb = t < 1.0 / 3.0 ? mix(A, B, smoothstep(1.0 / 3.0 - e, 1.0 / 3.0, t)) : t < 2.0 / 3.0 ? mix(B, C3, smoothstep(2.0 / 3.0 - e, 2.0 / 3.0, t)) : mix(C3, A, smoothstep(1.0 - e, 1.0, t));
      } else
      if (uVc.a > 1.5) {   /* 마블: 가운데로 감긴 흐름 + 가는 검은 결 */
        float sa = r * 22.0, cs = cos(sa), sn = sin(sa); vec2 q = mat2(cs, sn, -sn, cs) * vQ * 26.0;
        float w = vfb(q + 1.8 * vec2(vfb(q + 3.1), vfb(q + 7.7)));
        float vein = 1.0 - smoothstep(0.0, 0.035, abs(w - 0.5) - 0.012);
        alb = mix(uVc.rgb, uVc2, clamp(0.9 * vein + 0.55 * smoothstep(0.58, 0.72, w), 0.0, 1.0));
      }
      float gk = uVc.a > 4.5 && uVc.a < 5.5 && uVc.r < 0.005 ? (uVc.b > 0.028 ? 0.12 : 0.45) /* 흰 판(0.03): 홈이 글자를 가리지 않게 은은히 */ : 1.0;   /* 다알리아 판 (형 12/18): 홈 반사 넣되 꽃이 가려지지 않게 조금 약하게 */ va = alb; c0 = groove * cover * gk; cov0 = cover; gAmb = 0.3; c *= gk; c += shade(vP, N, alb, 0.95, 0.0, 1.0) * 0.55 * (1.0 - (uVc.a > 4.5 && uVc.a < 5.5 && uVc.b > 0.028 ? 0.10 : 0.62) * cover) + (groove - vec3(0.0016)) * cover * 1.6 * gk; gAmb = 0.0;   /* 홈은 색을 더 눌러 결이 보이게 + 홈 반짝임 키움 (형 2026-12-06: 색 판은 홈이 거의 안 보임) */   /* 검정 판의 반사·홈 결은 그대로 두고 색 몸통(무광 확산)만 더함 */
    }
    if (au) {
      float gap = inside * (1.0 - smoothstep(0.004, 0.03, vis)), flatz = 1.0 - inside, fine = 1.0 - smoothstep(1.2e-4, 5e-4, px);
      auR = 1.0 + fine * 0.16 * (hash(vec2(floor(r / 2.2e-4), 3.0)) - 0.5) + 0.10 * (vno(vec2(r * 900.0, 1.7)) - 0.5) + 0.50 * gap - 0.16 * cover * fine * (1.0 - sharp);
      auS = mix(0.22, 0.42, flatz) + 0.07 * vis;
      vec3 Hn = normalize(vec3(0.53, -0.85, 0.0) * 0.55 + vec3(0.0, 0.0, 1.0));
      vec3 H1 = normalize(L1 + V), h1 = H1 - N * dot(N, H1), k1 = cross(N, h1); float kk = 0.35 + 0.65 * key;   /* 큰 빛 하나 + 방 안 다른 조명이 비친 가는 빛줄기 셋 → 어두운 쪽도 결이 살아 있음 */
      float w = 0.13 + 0.80 * auFan(Tw, H1, N, auS) * kk + 0.36 * auFan(Tw, H1, N, 0.08) * kk + 0.30 * auFan(Tw, Hn, N, 0.13)
        + 0.34 * auFan(Tw, N + h1 * 0.45 + k1 * 0.90, N, 0.16) * kk + 0.20 * auFan(Tw, N + h1 * 0.78 - k1 * 0.62, N, 0.09) * kk + 0.13 * auFan(Tw, N - h1 * 0.12 + k1, N, 0.07);
      w = mix(w, 0.26 + 0.40 * w, flatz * step(r, 0.1480)) * auR;
      vec3 Rw = normalize(mat3(uM) * vec3(cos(phi), sin(phi), 0.0)); float bx = clamp((r - 0.1468) / 0.0030, 0.0, 1.0), bn = (bx - 0.45) * 2.0;   /* 도톰한 테두리: 안쪽·바깥쪽 면이 서로 다른 빛을 받음 */
      if (r > 0.1468) { vec3 Nb = normalize(N + Rw * bn * 1.1); w = 0.12 + 0.95 * pow(max(dot(Nb, normalize(L1 + V)), 0.0), 9.0) * kk + 0.30 * pow(max(dot(Nb, Hn), 0.0), 14.0); w *= 1.0 - 0.55 * exp(-pow((bx - 0.03) / 0.09, 2.0)); }
      c = auTone(w, uVc.rgb) * (0.62 + 0.38 * sh) + c * 0.10;
    }
    vec2 cell = floor(vQ / 4e-4);                              // dust specks
    if (hash(cell) < uDust * 0.0016) c += 0.05 * (0.3 + key) * (1.0 - 0.7 * uLow) * (1.0 - smoothstep(0.0, 6e-5 + px, length(vQ / 4e-4 - cell - 0.5) * 4e-4));
    if (uToon > 1.5) { float w = px * 1.2; c = vec3(0.03); if (inside > 0.5 && vis < 0.025) c = vec3(0.35); /* 곡 사이 홈만 (처음 들어가는 홈·끝나고 도는 홈은 빼고) */ if (abs(r - 0.0505) < w || abs(r - 0.1492) < w) c = vec3(3.0); if (vQ.x > 0.0 && r < 0.1492 && abs(vQ.y) < fwidth(vQ.y) * 1.1) c = vec3(3.0); /* 라벨 끝 → 바늘 시작점 한 줄: 판이 도는 게 보이게 (형 2026-12-04) */ } /* 선만: 라벨 경계·판 끝(바늘 놓는 끝선)은 흰 원, 곡 사이 빈 홈은 옅은 원 — 어디에 바늘을 놓을지 보이게 (형 2026-12-01) */
  }
  if (uToon > 0.5 && uToon < 1.5) c = toonShade(vP, N, uVc.a > 0.5 && !bh ? va : vec3(0.012), 1.0); /* 일러스트: 판은 홈 반짝임 없이 고른 면. 그림·무늬 판은 그 그림 그대로 (형 12/12 '이미지 추가한 건 안 먹네') */
  if (uClear > 2.5 && uClear < 3.5) discard; if (uClear > 1.5 && uClear < 2.5) { o = vec4(clamp(vec3(uShSoft > 1.5 ? 0.62 : 0.16) + tone(c) * 1.6, 0.0, 1.0), 1.0); return; }   /* LP 2는 판을 덜 눌러 밑 기계가 비침 */   /* 곱하기(멀티플라이) 판: 밑에 비치는 것을 어둡게 누름, 홈 반사는 덜 눌러 결이 보임 (형 12/9) */
  bool pic = uVc.a > 0.5 && (!bh || r < 0.05); if (pic) gPic = 1.0;   /* 형 12/12 '무드 때에는 조명 때문에 그림이 묻힘': 색·그림 판은 조명이 회색 막으로 덮지 않고 그 그림 색을 비춤 (라벨과 같은 방식) */
  if (au && r >= 0.05 && uToon < 0.5) {   /* 무드: 스탠드·진공관 불빛도 금속 골에 부채꼴로 */
    vec3 El = lampLight(vP, N, V, vec3(0.0), vec3(1.0), 1.0), Ea = ampLight(vP, N, V, vec3(0.0), vec3(1.0), 1.0); float wl = 0.0, wa = 0.0;
    if (uLampL.w > 0.0) wl = auFan(Tw, normalize(normalize(uLampL.xyz - vP) + V), N, auS);
    if (uAmpL.w > 0.0) wa = auFan(Tw, normalize(normalize(uAmpL.xyz - vP) + V), N, auS);
    c = c * dimK() + uVc.rgb * auR * (El * (0.28 + 1.9 * wl) + Ea * (0.28 + 1.9 * wa)); }
  else if (pic || uToon > 0.5) c = c * dimK() + ampLight(vP, N, V, vec3(0.04), pic ? va : vec3(0.008), 0.28) + lampLight(vP, N, V, vec3(0.012), pic ? va : vec3(0.13), 0.55);
  else {   /* 형 12/13 'LP가 블랙인데 조명 효과 먹이다 보니 갈색이 되어버렸넹': 판 전체에 주황을 얹던 것(회색 판처럼 13% 되비침)을 없앰. 검은 판은 검게 두고, 홈이 빛 쪽으로 부채꼴로 반짝이는 줄만 — 낮 조명과 같은 홈 거울 계산을 스탠드·관 두 개에 */
    gPic = 1.0; vec3 El = lampLight(vP, N, V, vec3(0.0), vec3(1.0), 1.0), Ea = ampLight(vP, N, V, vec3(0.0), vec3(1.0), 1.0); float wl = 0.0, wa = 0.0, sg = 0.045 + 0.10 * gvi;
    if (uLampL.w > 0.0) { vec3 H = normalize(normalize(uLampL.xyz - vP) + V); float th = dot(Tw, H), s2 = sg + 0.05; wl = exp(-th * th / (2.0 * s2 * s2)); }
    if (uAmpL.w > 0.0) for (int k = 0; k < 2; k++) { vec3 H = normalize(normalize(uAmpL.xyz + vec3(k == 0 ? -0.061 : 0.061, 0.0, 0.0) - vP) + V); float th = dot(Tw, H); wa += 0.5 * exp(-th * th / (2.0 * sg * sg)); }
    float gk = mix(0.35, 0.55 + 0.45 * smoothstep(0.02, 0.35, gvi), gcv);   /* 곡 사이·가장자리 빈 곳은 덜 반짝임 */
    vec3 sp = El * (0.006 + uVcK.x * gk * wl) + Ea * (0.006 + uVcK.y * gk * wa); sp = mix(sp, vec3(dot(sp, vec3(0.30, 0.60, 0.10))) * vec3(1.08, 1.0, 0.92), 0.74);
    c = c * dimK() + sp; }
  c *= contactSh(vP, N);
  if (pic && !(au && r >= 0.05) && uDark > 0.001 && uToon < 0.5) {   /* 형 12/12 '흰색 판인데 갈색, 라벨과 다르네': 무드에서 그림 판도 라벨(종이)과 똑같이 빛을 받음. 홈은 결만 살짝 눌러 보이게 */
    vec3 gl0 = max(c0 - vec3(0.0016), vec3(0.0)); gAmb = 0.9; vec3 q = shade(vP, N, va, 0.6, 0.0, 1.0); gAmb = 0.0;
    float cv = r < 0.1492 ? cov0 : 0.0; q = q * (1.0 - 0.16 * cv) + gl0 * (1.0 - uDark) * 1.1;
    if (r > 0.05 && r < 0.1492 ) {   /* 형 12/18 '홈 반사를 살렸을 때 좋은 게 있을 것 같아서': 무드에서도 색·그림 판 홈이 검은 판처럼 부채꼴로 반짝임. */ vec3 El = lampLight(vP, N, V, vec3(0.0), vec3(1.0), 1.0), Ea = ampLight(vP, N, V, vec3(0.0), vec3(1.0), 1.0); float wl = 0.0, wa = 0.0, sg = 0.045 + 0.10 * gvi;
      if (uLampL.w > 0.0) { vec3 H = normalize(normalize(uLampL.xyz - vP) + V); float th = dot(Tw, H), s2 = sg + 0.05; wl = exp(-th * th / (2.0 * s2 * s2)); }
      if (uAmpL.w > 0.0) for (int k = 0; k < 2; k++) { vec3 H = normalize(normalize(uAmpL.xyz + vec3(k == 0 ? -0.061 : 0.061, 0.0, 0.0) - vP) + V); float th = dot(Tw, H); wa += 0.5 * exp(-th * th / (2.0 * sg * sg)); }
      float g2 = mix(0.35, 0.55 + 0.45 * smoothstep(0.02, 0.35, gvi), gcv); vec3 sp = El * (uVcK.x * g2 * wl) + Ea * (uVcK.y * g2 * wa); sp = mix(sp, vec3(dot(sp, vec3(0.30, 0.60, 0.10))) * vec3(1.08, 1.0, 0.92), 0.74);
      q = q * (1.0 - 0.22 * cv) + sp * 1.3; }
    c = mix(c, q, clamp(uDark / 0.9, 0.0, 1.0)); }
  c += gl6;
  if (uClear > 3.5) {   /* 투명 판 (형 12/19): 몸통은 맑게, 홈 자리는 아주 옅은 그늘로 결이 보이고 곡 사이는 더 맑음. 빛줄기는 그대로 얹음, 판 끝은 얇은 빛 테 */
    float rim = smoothstep(0.1478, 0.1500, r), e2 = 1.0 - abs(N.z); vec3 sp = tone(c) * 0.46; float a = 0.10 + 0.13 * gcv * (0.55 + 0.45 * smoothstep(0.0, 0.3, gvi)) + 0.10 * rim;
    o = vec4(sp + vec3(0.16) * rim + vec3(0.30) * e2 * rim, clamp(a + 0.5 * max(sp.r, max(sp.g, sp.b)), 0.0, 0.85));
    if (lbE) { o = mix(vec4(tone(pap), 1.0), o, smoothstep(0.0, 1.3, (r - 0.05) / pw)); } return; }
  if (lbE && uClear < 0.5 && uToon < 0.5 && !bh && !(uVc.a > 4.5 && uVc.a < 5.5 && uVc.r + uVc.g < 0.005)) {   /* 라벨 끝: 어떤 색 판이든 바깥 한 화소를 라벨 색과 섞음 */
    vec3 lc = tone(pap * (uMonoA.a > 0.2 && uMonoA.a < 0.35 ? (uMonoA.a - 0.2) * 10.0 : 1.0));
    o = vec4(mix(lc, tone(c), smoothstep(0.0, 1.3, (r - 0.05) / pw)), 1.0); return; }
  o = vec4(tone(c), uClear > 0.5 ? 0.62 : 1.0);   /* 투명 기기 (형 2026-12-09 '판도 투명'): 판 몸통만 비침, 종이 라벨은 그대로 */
}`;
