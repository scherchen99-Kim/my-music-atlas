/* 걷는 사람 착시 (형 12/12 시험 '회전하니까 스톱모션처럼 사람이 걸어가게'): 판 둘레에 걷는 동작 12컷.
   판이 화면 한 장마다 정확히 30°씩 돌면, 같은 자리에 매번 다음 동작이 와서 걷는 것처럼 보임 (옛 페나키스토스코프 원리). */
export const WALK_N = 12;
export function drawWalk(x, S = 1024) {
  const C = S / 2, R0 = 198, R1 = 500;
  x.beginPath(); x.arc(C, C, R1, 0, Math.PI * 2); x.arc(C, C, R0, 0, Math.PI * 2, true); x.fillStyle = '#f4f4f2'; x.fill();   /* 흰 인쇄 바탕 */
  x.strokeStyle = x.fillStyle = '#111'; x.lineCap = x.lineJoin = 'round';
  const H = 215, base = 228;   /* 사람 키(px) · 발 닿는 반지름 */
  for (let k = 0; k < WALK_N; k++) {
    const ph = -k / WALK_N * Math.PI * 2, /* 판이 화면에서 시계 방향으로 돌아 한 자리엔 k-1 번이 옴 → 동작 순서를 거꾸로 그려야 앞으로 걸음 (12/12 빨강·파랑 표시로 확인) */ a = k / WALK_N * Math.PI * 2;
    x.save(); x.translate(C + Math.cos(a) * base, C + Math.sin(a) * base); x.rotate(a + Math.PI / 2);   /* 발은 안쪽, 머리는 바깥쪽 */
    x.beginPath(); x.moveTo(-70, 0); x.lineTo(70, 0); x.lineWidth = 4; x.stroke();   /* 땅 */
    const leg = H * 0.46, thigh = leg * 0.52, shin = leg * 0.5, hipY = -leg - 4 + Math.abs(Math.cos(ph)) * -5;   /* 걸을 때 몸이 살짝 오르내림 */
    const limb = (sx, sy, a1, a2, l1, l2, w) => { const kx = sx + Math.sin(a1) * l1, ky = sy + Math.cos(a1) * l1, fx = kx + Math.sin(a2) * l2, fy = ky + Math.cos(a2) * l2; x.lineWidth = w; x.beginPath(); x.moveTo(sx, sy); x.lineTo(kx, ky); x.lineTo(fx, fy); x.stroke(); return [fx, fy]; };
    for (const s of [0, Math.PI]) {   /* 두 다리: 반 박자 차이 */
      const p = ph + s, t = Math.sin(p) * 0.55, kn = 0.12 + Math.max(0, Math.cos(p)) * 0.9;   /* 앞으로 내딛는 다리만 무릎 굽힘, 땅 디딘 다리는 곧게 */
      const [fx, fy] = limb(0, hipY, t, t - kn, thigh, shin, 13); x.lineWidth = 11; x.beginPath(); x.moveTo(fx - 3, fy); x.lineTo(fx + 13, fy); x.stroke();   /* 발 (앞 = +x) */
    }
    const shY = hipY - H * 0.32; x.lineWidth = 16; x.beginPath(); x.moveTo(0, hipY); x.lineTo(4, shY); x.stroke();   /* 몸통 (살짝 앞으로) */
    for (const s of [Math.PI, 0]) { const p = ph + s, t = Math.sin(p) * 0.5; limb(4, shY + 4, t, t - 0.35, H * 0.19, H * 0.18, 10); }   /* 팔: 다리와 반대 */
    x.beginPath(); x.arc(7, shY - H * 0.11, H * 0.085, 0, Math.PI * 2); x.fill();   /* 머리 */
    x.restore();
  }
}

/* 피아노 건반 (형 12/12 '피아노 건반도 재미있을거 같고'): 한 옥타브(흰 7 · 검은 5 = 12음)를 판 둘레에 12번. k번째 컷은 k번째 반음이 눌림 → 돌면 반음계가 위로 계속 달려 올라감 */
export function drawPiano(x, S = 1024) {
  const C = S / 2, R0 = 198, R1 = 500;
  x.beginPath(); x.arc(C, C, R1, 0, Math.PI * 2); x.arc(C, C, R0, 0, Math.PI * 2, true); x.fillStyle = '#ecebe8'; x.fill();
  const WN = 7, KW = 25, KL = 150, BW = 15, BL = 92, rIn = 285;   /* 흰 건반 폭·길이, 검은 건반 폭·길이, 건반 앞(안쪽) 반지름 */
  const WHITE = [0, 2, 4, 5, 7, 9, 11], BLACK = { 1: 0, 3: 1, 6: 3, 8: 4, 10: 5 };   /* 반음 → 흰 건반 / 검은 건반이 걸치는 흰 건반 번호 */
  for (let k = 0; k < WALK_N; k++) {
    const a = k / WALK_N * Math.PI * 2, press = ((-k % 12) + 12) % 12;   /* 판이 시계 방향으로 한 칸씩 건너뛰면 한 자리엔 k-1 번이 옴 → 거꾸로 세어야 위로 올라감 */
    x.save(); x.translate(C + Math.cos(a) * rIn, C + Math.sin(a) * rIn); x.rotate(a + Math.PI / 2);   /* 아래(+y) = 중심 쪽 = 건반 앞 */
    const x0 = -WN * KW / 2;
    x.fillStyle = '#111'; x.fillRect(x0 - 5, -KL - 12, WN * KW + 10, 14);   /* 건반 뒤 검은 띠 */
    WHITE.forEach((n, i) => { const on = n === press, L = on ? KL - 6 : KL; x.fillStyle = on ? '#cfcac0' : '#fbfaf6'; x.fillRect(x0 + i * KW + 1, -KL, KW - 2, L); x.strokeStyle = '#222'; x.lineWidth = 1.5; x.strokeRect(x0 + i * KW + 1, -KL, KW - 2, L);
      if (on) { x.fillStyle = '#e0702a'; x.beginPath(); x.arc(x0 + i * KW + KW / 2, -KL - 26, 7, 0, Math.PI * 2); x.fill(); } });   /* 눌린 건반: 살짝 짧고 어둡게 + 위에 주황 점 (해머 펠트) */
    for (const n in BLACK) { const on = +n === press, cx = x0 + (BLACK[n] + 1) * KW; x.fillStyle = on ? '#555' : '#111'; x.fillRect(cx - BW / 2, -KL, BW, on ? BL - 6 : BL);
      if (on) { x.fillStyle = '#e0702a'; x.beginPath(); x.arc(cx, -KL - 26, 7, 0, Math.PI * 2); x.fill(); } }
    x.restore();
  }
}

/* 회전목마 (형 12/12): 아리가 그린 말 1마리(마젠타 바탕)를 오려 12번 복제. 기둥은 고정, 말만 기둥을 따라 위아래로 오르내리고 살짝 앞뒤로 기울어짐 */
export function keyHorse(img) {   /* 마젠타 바탕·아리 기둥(말 밖 부분) 지우기 → 투명 그림 */
  const W = img.naturalWidth, H = img.naturalHeight, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, W, H), p = d.data, mag = (i) => Math.min(p[i], p[i + 2]) - p[i + 1];
  let px0 = W, px1 = 0;   /* 기둥 세로줄 찾기: 맨 위 줄에서 마젠타가 아닌 칸 */
  for (let X = 0; X < W; X++) if (mag(X * 4) < 100) { px0 = Math.min(px0, X); px1 = Math.max(px1, X); }
  for (let Y = 0; Y < H; Y++) { const L = (Y * W + Math.max(0, px0 - 12)) * 4, R = (Y * W + Math.min(W - 1, px1 + 12)) * 4;
    if (mag(L) > 150 && mag(R) > 150) for (let X = px0 - 4; X <= px1 + 4; X++) p[(Y * W + X) * 4 + 3] = 0; }   /* 양옆이 바탕이면 그 줄의 기둥은 지움 (말을 지나는 부분만 남음) */
  for (let i = 0; i < p.length; i += 4) { const m = mag(i); if (m > 150) p[i + 3] = 0; else if (m > 50) { const a = 1 - (m - 50) / 100; p[i + 3] = Math.min(p[i + 3], 255 * a); p[i] = p[i + 2] = Math.min(p[i], p[i + 2], p[i + 1] + 40); } }   /* 가장자리 마젠타 번짐 빼기 */
  x.putImageData(d, 0, 0); c.poleX = (px0 + px1) / 2 / W; return c;
}
export function drawHorse(x, S = 1024, spr) {
  const C = S / 2, R0 = 198, R1 = 500;
  x.beginPath(); x.arc(C, C, R1, 0, Math.PI * 2); x.arc(C, C, R0, 0, Math.PI * 2, true); x.fillStyle = '#ecebe8'; x.fill();
  if (!spr) return;
  const w = 178, h = w * spr.height / spr.width, rMid = 352, amp = 34, PW = 6;   /* 말 폭(px) · 기둥 가운데 반지름 · 오르내림 폭 */
  for (let k = 0; k < WALK_N; k++) {
    const a = k / WALK_N * Math.PI * 2, ph = -k / WALK_N * Math.PI * 2, up = Math.sin(ph) * amp, tilt = Math.cos(ph) * 0.07;
    x.save(); x.translate(C + Math.cos(a) * rMid, C + Math.sin(a) * rMid); x.rotate(a + Math.PI / 2);   /* -y = 바깥(위) */
    x.fillStyle = '#b8902f'; x.fillRect(-PW / 2, -138, PW, 276); x.fillStyle = '#e8c766'; x.fillRect(-PW / 2 + 1, -138, 2, 276);   /* 금색 기둥 (고정) */
    x.save(); x.translate(0, -up); x.rotate(tilt); x.drawImage(spr, -spr.poleX * w, -h / 2, w, h); x.restore();
    x.restore();
  }
}

/* 바이올린 연주자 (형 12/12 '진행해'): 아리 몸(오른팔·활 없음, 마젠타 바탕) + 오른팔·활은 코드로 → 12컷이 정확히 같은 몸, 활만 고르게 왕복 */
export function keyMagenta(img) {
  const W = img.naturalWidth, H = img.naturalHeight, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, W, H), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const m = Math.min(p[i], p[i + 2]) - p[i + 1]; if (m > 150) p[i + 3] = 0; else if (m > 50) { p[i + 3] = Math.min(p[i + 3], 255 * (1 - (m - 50) / 100)); p[i] = p[i + 2] = Math.min(p[i], p[i + 2], p[i + 1] + 40); } }
  x.putImageData(d, 0, 0); return c;
}
export function violinist(x, spr, s) {   /* 그림 좌표 = 아리 그림 1254px 기준. s = 활 접점이 활 손잡이에서 떨어진 거리(px) */
  x.save(); x.drawImage(spr, 0, 0, 1254, 1254);
  const P = [702, 232], d = [-0.84, 0.54], L = 495, H = [P[0] + d[0] * s, P[1] + d[1] * s], T = [H[0] - d[0] * L, H[1] - d[1] * L];   /* 줄 위 접점 · 활 방향(손 쪽) · 활 길이 */
  x.lineCap = 'round'; x.strokeStyle = '#3a2416'; x.lineWidth = 6; x.beginPath(); x.moveTo(H[0], H[1]); x.lineTo(T[0], T[1]); x.stroke();   /* 활대 */
  x.strokeStyle = '#efe6d2'; x.lineWidth = 3; x.beginPath(); x.moveTo(H[0] + 5, H[1] + 7); x.lineTo(T[0] + 2, T[1] + 3); x.stroke();   /* 활털 */
  const S = [468, 292], a1 = 205, a2 = 200, dx = H[0] - S[0], dy = H[1] - S[1], D = Math.min(a1 + a2 - 1, Math.hypot(dx, dy));   /* 어깨 · 위팔 · 아래팔 길이 */
  const base = Math.atan2(dy, dx), off = Math.acos((a1 * a1 + D * D - a2 * a2) / (2 * a1 * D)), E1 = [S[0] + Math.cos(base + off) * a1, S[1] + Math.sin(base + off) * a1], E2 = [S[0] + Math.cos(base - off) * a1, S[1] + Math.sin(base - off) * a1], E = E1[1] > E2[1] ? E1 : E2;   /* 팔꿈치: 늘 아래로 굽힘 */
  const arm = (w, col) => { x.strokeStyle = col; x.lineJoin = 'round'; x.lineWidth = w; x.beginPath(); x.moveTo(S[0], S[1] - 4); x.lineTo(E[0], E[1]); x.stroke(); x.lineWidth = w * 0.82; x.beginPath(); x.moveTo(E[0], E[1]); x.lineTo(H[0], H[1]); x.stroke(); };
  arm(60, '#0d0c0a'); arm(52, '#2a2620'); x.save(); x.translate(-5, -5); arm(14, 'rgba(255,255,255,0.10)'); x.restore();   /* 연미복 소매: 테두리 · 천 · 위쪽 은은한 빛 */
  const cu = [H[0] + (E[0] - H[0]) * 0.16, H[1] + (E[1] - H[1]) * 0.16]; x.strokeStyle = '#f3ecdc'; x.lineWidth = 34; x.beginPath(); x.moveTo(cu[0], cu[1]); x.lineTo(H[0] + (E[0] - H[0]) * 0.07, H[1] + (E[1] - H[1]) * 0.07); x.stroke();   /* 흰 소맷부리 */
  x.fillStyle = '#e9c7a3'; x.beginPath(); x.arc(H[0], H[1], 21, 0, Math.PI * 2); x.fill(); x.strokeStyle = '#6b4a33'; x.lineWidth = 2; x.stroke();   /* 손 */
  x.restore();
}
export function drawViolin(x, S = 1024, spr) {
  const C = S / 2, R0 = 198, R1 = 500;
  x.beginPath(); x.arc(C, C, R1, 0, Math.PI * 2); x.arc(C, C, R0, 0, Math.PI * 2, true); x.fillStyle = '#e4e3df'; x.fill();
  if (!spr) return;
  const sc = 292 / 1150, w = 1254 * sc, foot = 1215 * sc, cx = 640 * sc;   /* 키 1150px → 판 위 292px · 발끝 · 몸 가운데 (아리 그림 좌표) */
  const one = document.createElement('canvas'); one.width = one.height = 1254; const o = one.getContext('2d');
  for (let k = 0; k < WALK_N; k++) {
    const a = k / WALK_N * Math.PI * 2, ph = -k / WALK_N * Math.PI * 2, st = 245 + 180 * Math.cos(ph);   /* 활: 12컷에 한 번 고르게 왕복 */
    o.clearRect(0, 0, 1254, 1254); violinist(o, spr, st);
    x.save(); x.translate(C + Math.cos(a) * (R0 + 6), C + Math.sin(a) * (R0 + 6)); x.rotate(a + Math.PI / 2);   /* 발은 안쪽, 머리는 바깥 */
    x.drawImage(one, -cx, -foot, w, w); x.restore();
  }
}

/* 네온 무늬 (형 12/12 제미나이 영상 '이런 느낌으로'): 검정 바탕 네온 고리. 판이 30°씩 건너뛸 때 고리마다 무늬 개수가 달라
   12배수 고리는 멈춰 보이고, 13·26 고리는 천천히 앞으로, 11·22 고리는 거꾸로 도는 것처럼 보임. 물결은 13결·11결을 겹쳐 서로 반대로 흘러 꿈틀거림 */
export function drawNeon(x, S = 1024) {
  const C = S / 2, TAU = Math.PI * 2, CY = '#2ff3e0', PK = '#ff3fb4', YE = '#e8ff3a', VI = '#9b6bff';
  x.fillStyle = '#050507'; x.fillRect(0, 0, S, S);
  const glow = (col, b = 10) => { x.shadowColor = col; x.shadowBlur = b; };
  const pol = (r, a) => [C + Math.cos(a) * r, C + Math.sin(a) * r];
  x.lineJoin = x.lineCap = 'round';
  /* 1 가장자리 점 60개 (멈춤) */
  for (let i = 0; i < 60; i++) { const [px, py] = pol(494, i / 60 * TAU); x.fillStyle = i % 2 ? CY : PK; glow(x.fillStyle, 6); x.beginPath(); x.arc(px, py, 3.2, 0, TAU); x.fill(); }
  /* 2 삼각형 26개 = 13대칭 (앞으로) */
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, col = i % 2 ? YE : CY, inw = i % 2;   /* 번갈아 바깥·안쪽을 향함 */
    const r0 = 438, r1 = 478, w = 0.085, p = inw ? [pol(r1, a - w), pol(r1, a + w), pol(r0, a)] : [pol(r0, a - w), pol(r0, a + w), pol(r1, a)];
    x.strokeStyle = col; glow(col, 12); x.lineWidth = 4; x.beginPath(); x.moveTo(...p[0]); x.lineTo(...p[1]); x.lineTo(...p[2]); x.closePath(); x.stroke(); }
  /* 3 점 22개 = 11대칭 (거꾸로) */
  for (let i = 0; i < 22; i++) { const [px, py] = pol(412, i / 22 * TAU); x.fillStyle = i % 2 ? PK : YE; glow(x.fillStyle, 10); x.beginPath(); x.arc(px, py, i % 2 ? 7 : 5, 0, TAU); x.fill(); }
  /* 4 물결 그물: 13결 3가닥 + 11결 3가닥 → 서로 반대로 흐름 */
  for (const [m, col] of [[13, CY], [11, VI]]) for (let j = 0; j < 3; j++) { x.strokeStyle = col; glow(col, 8); x.lineWidth = 2.2; x.beginPath();
    for (let t = 0; t <= 720; t++) { const a = t / 720 * TAU, r = 362 + 26 * Math.sin(m * a + j * TAU / 3); const [px, py] = pol(r, a); t ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); }
  /* 5 지그재그 24 (멈춤) */
  x.strokeStyle = PK; glow(PK, 10); x.lineWidth = 3; x.beginPath(); for (let i = 0; i <= 48; i++) { const [px, py] = pol(i % 2 ? 300 : 318, i / 48 * TAU); i ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke();
  /* 6 별 13꼭지 (앞으로) */
  x.strokeStyle = YE; glow(YE, 14); x.lineWidth = 4; x.beginPath(); for (let i = 0; i <= 26; i++) { const [px, py] = pol(i % 2 ? 228 : 278, i / 26 * TAU - Math.PI / 2); i ? x.lineTo(px, py) : x.moveTo(px, py); } x.closePath(); x.stroke();
  /* 7 안쪽 점 24 (멈춤) + 가는 원 둘 */
  for (let i = 0; i < 24; i++) { const [px, py] = pol(212, i / 24 * TAU); x.fillStyle = CY; glow(CY, 6); x.beginPath(); x.arc(px, py, 2.6, 0, TAU); x.fill(); }
  for (const [r, col] of [[426, VI], [204, PK]]) { x.strokeStyle = col; glow(col, 8); x.lineWidth = 1.6; x.beginPath(); x.arc(C, C, r, 0, TAU); x.stroke(); }
  x.shadowBlur = 0;
}

/* 태엽·행성 판 (형 12/12 제미나이 세 번째 영상 참고) — 1초 12장, 장마다 30° 돎(흐름 0)
   12결 = 멈춰 보임, 13결 = 앞으로 천천히, 톱니는 칸마다 조금씩 더 돌려 그려 제자리에서 도는 것처럼 */
export function drawClock(x, S = 1024) {
  const C = S / 2, TAU = Math.PI * 2, GD = '#e2c06a', GD2 = '#a8873a', SV = '#e9eaee', SV2 = '#9a9da6', WH = '#f4f2ec';
  const pol = (r, a) => [C + Math.cos(a) * r, C + Math.sin(a) * r];
  x.fillStyle = '#0b0b0d'; x.fillRect(0, 0, S, S); x.lineJoin = x.lineCap = 'round';
  const ring = (r, w, col) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.arc(C, C, r, 0, TAU); x.stroke(); };
  /* 1 가장자리 금 점 60 (멈춤) */
  for (let i = 0; i < 60; i++) { const [px, py] = pol(497, i / 60 * TAU); x.fillStyle = GD; x.beginPath(); x.arc(px, py, 3.4, 0, TAU); x.fill(); }
  /* 2 흰·금 삼각형 26 = 13결 (앞으로) */
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, inw = i % 2, r0 = 432, r1 = 484, w = 0.105, p = inw ? [pol(r1, a - w), pol(r1, a + w), pol(r0, a)] : [pol(r0, a - w), pol(r0, a + w), pol(r1, a)];
    x.strokeStyle = inw ? GD : WH; x.lineWidth = 6; x.beginPath(); x.moveTo(...p[0]); x.lineTo(...p[1]); x.lineTo(...p[2]); x.closePath(); x.stroke(); }
  ring(424, 9, WH); ring(300, 7, WH);
  /* 3 톱니 고리: 금 큰 톱니 12 + 은 작은 톱니 12, 칸마다 더 돌려 그림 → 서로 맞물려 반대로 도는 것처럼 */
  const gear = (cx, cy, R, n, rot, col, dk) => { const t = R * 0.2; x.fillStyle = col; x.beginPath();
    for (let k = 0; k < n * 4; k++) { const a = rot + k / (n * 4) * TAU, r = (k % 4 === 1 || k % 4 === 2) ? R : R - t; const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r; k ? x.lineTo(px, py) : x.moveTo(px, py); } x.closePath(); x.fill();
    x.fillStyle = '#0b0b0d'; x.beginPath(); x.arc(cx, cy, R * 0.62, 0, TAU); x.fill();
    x.strokeStyle = col; x.lineWidth = R * 0.12; for (let s = 0; s < 5; s++) { const a = rot + s / 5 * TAU; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * R * 0.64, cy + Math.sin(a) * R * 0.64); x.stroke(); }
    x.fillStyle = dk; x.beginPath(); x.arc(cx, cy, R * 0.2, 0, TAU); x.fill(); x.fillStyle = col; x.beginPath(); x.arc(cx, cy, R * 0.09, 0, TAU); x.fill(); };
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, [gx, gy] = pol(362, a); gear(gx, gy, 46, 10, a + i * (TAU / 10) * 0.3, GD, GD2); }
  for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU, [gx, gy] = pol(362, a); gear(gx, gy, 27, 7, a - i * (TAU / 7) * 0.45, SV, SV2); }
  /* 4 안쪽 금 점 48 (멈춤) + 궤도 */
  for (let i = 0; i < 48; i++) { const [px, py] = pol(286, i / 48 * TAU); x.fillStyle = GD; x.beginPath(); x.arc(px, py, 2.4, 0, TAU); x.fill(); }
  ring(236, 1.6, GD); ring(176, 1.6, GD);
  /* 5 행성 13 (궤도를 따라 앞으로) */
  for (let i = 0; i < 13; i++) { const [px, py] = pol(236, i / 13 * TAU), R = 13, g = x.createRadialGradient(px - R * 0.4, py - R * 0.4, 1, px, py, R);
    g.addColorStop(0, '#fff6df'); g.addColorStop(0.55, '#e8b76a'); g.addColorStop(1, '#8a5a26'); x.fillStyle = g; x.beginPath(); x.arc(px, py, R, 0, TAU); x.fill(); }
  /* 6 달 11 (안쪽 궤도, 거꾸로) */
  for (let i = 0; i < 11; i++) { const [px, py] = pol(176, i / 11 * TAU), R = 8, g = x.createRadialGradient(px - 3, py - 3, 1, px, py, R);
    g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#7f8fa8'); x.fillStyle = g; x.beginPath(); x.arc(px, py, R, 0, TAU); x.fill(); }
  /* 7 가운데 금 해 = 24 빛살 (멈춤) */
  x.fillStyle = GD; x.beginPath(); for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, r = i % 2 ? 46 : (i % 4 === 0 ? 132 : 92); const [px, py] = pol(r, a); i ? x.lineTo(px, py) : x.moveTo(px, py); } x.closePath(); x.fill();
  ring(58, 3, GD); x.fillStyle = '#0b0b0d'; x.beginPath(); x.arc(C, C, 40, 0, TAU); x.fill(); x.fillStyle = GD; x.beginPath(); x.arc(C, C, 30, 0, TAU); x.fill();
}
