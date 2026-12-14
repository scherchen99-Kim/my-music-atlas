/* LP 판 잡음 만들기 (형 12/14 'LP 잡음이 인상에 남아' → 코드로 진짜처럼). 녹음 파일 없이 숫자로 만듦.
   실제 판 잡음의 재료:
   1) 쉬- : 판 홈을 긁는 고른 잡음 (핑크 잡음, 아주 낮은 소리·아주 높은 소리는 깎음)
   2) 타닥 : 먼지·정전기 알갱이. 짧고 작은 게 촘촘히, 크기는 들쭉날쭉(대부분 작고 가끔 큼)
   3) 틱 : 판 흠집 하나가 한 바퀴(33⅓회전 = 1.8초)마다 같은 자리에서 다시 남
   4) 우르릉 : 모터·판 휨의 아주 낮은 울림
   5) 바늘·카트리지가 고음을 살짝 둥글게 깎음
   genCrackle(sr, secs, lv) → [왼쪽, 오른쪽] Float32Array. lv: { hiss, rumble, rate, crk, tick, big } */
export function genCrackle(sr, secs, lv, seed) {
  let s = (seed >>> 0) || 12345;
  const R = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  const G = () => { let u = 0; for (let i = 0; i < 6; i++) u += R(); return (u - 3) * 1.41; };   /* 정규분포 비슷 */
  const N = Math.floor(sr * secs), L = new Float32Array(N), Rr = new Float32Array(N), ch = [L, Rr];
  /* 1) 쉬- */
  for (const d of ch) {
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, hp = 0, lp = 0, prev = 0;
    const aH = Math.exp(-2 * Math.PI * 250 / sr), aL = Math.exp(-2 * Math.PI * 8000 / sr);
    for (let i = 0; i < N; i++) {
      const w = R() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852; b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
      const p = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
      hp = aH * (hp + p - prev); prev = p; lp = (1 - aL) * hp + aL * lp;
      d[i] = lp * 0.010 * lv.hiss;
    }
  }
  /* 4) 우르릉 */
  { let a = 0; const k = Math.exp(-2 * Math.PI * 35 / sr); for (let i = 0; i < N; i++) { a = (1 - k) * (R() * 2 - 1) + k * a; const v = a * 0.012 * lv.rumble; L[i] += v; Rr[i] += v; } }
  /* 2) 타닥 */
  const add = (at, len, amp, pan, tau) => { const sg = R() < 0.5 ? -1 : 1; for (let j = 0; j < len && at + j < N; j++) { const e = Math.exp(-j / tau), v = (j === 0 ? sg * 1.6 : G() * 0.6) * e * amp; L[at + j] += v * (pan < 0 ? 1 : 1 - pan); Rr[at + j] += v * (pan > 0 ? 1 : 1 + pan); } };
  const n = Math.round(lv.rate * secs);
  for (let k = 0; k < n; k++) { const at = Math.floor(R() * (N - 400)), amp = Math.min(0.25, Math.exp(-5.2 + G() * 0.9)) * lv.crk, len = 3 + Math.floor(R() * 21); add(at, len, amp, (R() * 2 - 1) * 0.7, len / 3.5); }
  /* 3) 한 바퀴마다 같은 흠집 */
  if (lv.tick > 0) { const per = 1.8, ph = R() * per; for (let t = ph; t < secs - 0.01; t += per) add(Math.floor((t + G() * 0.003) * sr), 40, 0.10 * lv.tick, 0.08, 7); }
  /* 가끔 큰 탁 */
  const nb = Math.round(lv.big * secs); for (let k = 0; k < nb; k++) { const len = 60 + Math.floor(R() * 100); add(Math.floor(R() * (N - 800)), len, 0.10, (R() * 2 - 1) * 0.3, len / 5); }
  /* 5) 바늘이 고음을 살짝 둥글게 */
  for (const d of ch) { let y = 0; const a = Math.exp(-2 * Math.PI * 7000 / sr); for (let i = 0; i < N; i++) { y = (1 - a) * d[i] + a * y; d[i] = y; } }
  /* 반복 이음매: 앞뒤 0.25초를 겹쳐 섞어서 끊김 없이 돌게 */
  const X = Math.floor(sr * 0.25); for (const d of ch) for (let i = 0; i < X; i++) { const f = i / X; d[i] = d[i] * f + d[N - X + i] * (1 - f); }
  return [L.subarray(0, N - X), Rr.subarray(0, N - X)];
}
/* 형 12/14 '쏴 하는 소리만 없어도 될 것 같은데': 쏴(바탕 잡음) 없앰 — 타닥 소리만 */
export const CRACKLE_SOFT = { hiss: 0, rumble: 0.5, rate: 5, crk: 0.7, tick: 0.25, big: 0.02 };   /* 형 12/14 "튀는 소리 너무 많음": 타닥 18→5번/초, 크기 0.7, 큰 튐·한 바퀴 틱 줄임 */
export const CRACKLE_CLASSIC = { hiss: 0, rumble: 1.3, rate: 45, crk: 1.6, tick: 1.0, big: 0.15 };
