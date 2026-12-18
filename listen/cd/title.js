/* CD 등 글자: '작곡가: 제목'만 — 작품 번호·리마스터 같은 꼬리는 뺌 (형 12/19) */
export const trimEnd2 = (t) => { let p; do { p = t; t = t.replace(/[\s,.:;&+\-–—\/(]+$/, '').replace(/\s+(?:and|y|et|und|the|a|of|in|for|from|by|with|on|to|Nos?|Vol|Op|Opp)$/i, ''); } while (t !== p); return t; };
export function spineTitle(T) {
  let t = String(T || '').replace(/\s+:\s*/, ': ').trim(); for (let p = ''; p !== t;) { p = t; const q = t.replace(/\s*[([][^()[\]]*[)\]]\s*$/, ''); if (q) t = q; }
  t = t.replace(/(\S)\s+[([][^()[\]]*[)\]]/g, '$1');   /* 중간 괄호도 통째로 */
  const i = t.indexOf(': '); if (i > 0) { const w = t.slice(i + 2), m = w.search(/[\s,]+(?:Opp?|Opus|BWV|KV?|RV|HWV|WoO|Hob|D|S|Sz|TWV|SWV)\.?\s*(?:\d|post|[IVX]+:)/); if (m > 2) t = trimEnd2(t.slice(0, i + 2) + w.slice(0, m)); }
  return t;
}
/* 자리에 맞을 때까지 줄임 — 말줄임표 없음. 제목은 둘째 곡부터, 연주자(names)는 사람·악단 이름 단위로 먼저 빼고, 그래도 넘치면 낱말 단위 (형 12/19 '카세트 케이스랑 테이프 글자도 … 없이 딱 끊어줘') */
export function cutTo(text, ok, names) {
  let s = String(text || '').trim();
  if (names) while (!ok(s) && /[,;&/]/.test(s)) s = s.replace(/\s*[,;&/][^,;&/]*$/, '');
  else if (!ok(s)) s = s.split(/\s+[-–—/|]\s+|\s*;\s*/)[0];
  while (!ok(s) && /\s/.test(s)) s = trimEnd2(s.replace(/\s+\S+$/, ''));
  while (!ok(s) && s.length > 1) s = s.slice(0, -1);
  return s;
}
export const cutFit = (ctx, text, max, names) => cutTo(text, (s) => ctx.measureText(s).width <= max, names);
