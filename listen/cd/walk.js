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
