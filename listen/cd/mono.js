/* 한 색 모드 (형 2026-12-07 '메인 색 하나 고르면 전부 그 한 색의 명도 단계로'): 기기 부품 목록의 색을 그리기 직전에 바꿈.
   본체 = 고른 색, 윗판·앞판 = 조금 밝게, 나머지 = 원래 밝기 순서대로 같은 색의 밝은~어두운 단계. 원목(모드 7)은 칠한 면으로.
   Mo 는 listen.js monoOf() 가 만든 값 (body·plate·floor·map·glow) */
export function monoItems(items, Mo, floor, body = [], plate = [], keepEmis = false, bk = 1) {   /* bk: 조명이 어두운 장면은 본체를 조금 밝게 */
  for (let k = 0; k < items.length; k++) { const it = items[k]; if (!Array.isArray(it) || it.length < 6 || !it[0]) continue; if (it[5] === 9) continue;   /* 바닥 재킷·케이스 그림은 그대로 */
    if (Mo.keepBody && (body.includes(it[0]) || plate.includes(it[0]))) continue;   /* SET 뒤 사용자가 본체 색을 바꾸면 본체·앞판은 그 색 그대로 */
    if (it[0] !== floor && !body.includes(it[0]) && !plate.includes(it[0])) continue;   /* 형 2026-12-07 '다 바꾸면 모노톤, 중요 부분만': 바닥·본체만 칠하고 버튼·톤암·글자판 등은 원래 색 */
    const c = it[0] === floor ? Mo.floor : body.includes(it[0]) ? Mo.body.map((v) => Math.min(1, v * bk)) : plate.includes(it[0]) ? Mo.plate : Mo.map(it[2]);
    let e = it[6]; const em = e ? Math.max(e[0], e[1], e[2]) : 0;
    if (em > 0 && !keepEmis) e = em < 0.2 ? c.map((v) => v * 0.04) /* 몸체 은은한 빛 */ : Mo.glow(e); /* 표시등 */
    const n = it.slice(); n[2] = c; n[6] = e; if (n[5] === 7) n[5] = 0; items[k] = n; }
}
/* 형 12/19 '볼륨바 너무 시커멓다, 이런 색이면 투명도를 대폭 약하게': 색 있는 몸체에선 홈을 검정 대신 몸체 색이 비치는 옅은 그늘로. 검정·흰색·은색·나무 몸체는 그대로 */
export function softSlot(items, slot, bodies, k) { if (!slot) return; let c = null; for (const it of items) if (Array.isArray(it) && bodies.includes(it[0]) && it[5] !== 7) c = it[2]; if (!c) return; const hi = Math.max(c[0], c[1], c[2]), lo = Math.min(c[0], c[1], c[2]); if (hi < 0.06 || hi - lo < hi * 0.3) return; const K = window.__slotK || k || 0.22; for (const it of items) if (Array.isArray(it) && it[0] === slot) { it[2] = c.map((v) => v * K); it[3] = 0.95; } }
