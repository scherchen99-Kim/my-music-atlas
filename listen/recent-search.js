/* 형 2026-12-10 '검색에 최근 검색 기록 남게, 오타는 제외(영어 치려다 한글로 친 것 등)'
   - 남기는 때: 검색어를 친 뒤 그 결과에서 앨범을 눌렀을 때만 → 결과가 없는 오타는 안 남음
   - 한글 낱자(ㅑㅣㅣ 같은 자판 잘못)가 섞인 말, 한 글자는 안 남김
   - 보이는 때: 검색칸을 눌렀는데 비어 있으면 칸 아래에 최근 검색어(최대 8개), 누르면 그 말로 다시 찾기, ×로 하나씩 지움
   - 앨범 창(.al-find)·보관함 창(.lb-find) 둘 다 */
(() => {
  const KEY = 'apRecentQ', MAX = 8, SEL = '.al-find, .lb-find', LIST = '.al-list, .lb-grid, .lb-rs';
  const get = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []; } catch (e) { return []; } };
  const put = (a) => { try { localStorage.setItem(KEY, JSON.stringify(a.slice(0, MAX))); } catch (e) {} };
  const ok = (q) => q.length >= 2 && !/[ㄱ-ㅎㅏ-ㅣ]/.test(q);
  const save = (q) => { q = (q || '').trim(); if (!ok(q)) return; const a = get().filter((x) => x.toLowerCase() !== q.toLowerCase()); a.unshift(q); put(a); };
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let box = null, cur = null;
  const hide = () => { if (box) { box.remove(); box = null; } };
  const show = (inp) => { hide(); cur = inp; if (inp.value.trim()) return; const a = get(); if (!a.length) return;
    box = document.createElement('div'); box.className = 'rq';
    box.innerHTML = '<div class="rq-h">Recent searches</div>' + a.map((q) => '<div class="rq-i" data-q="' + esc(q) + '"><span>' + esc(q) + '</span><button type="button" class="rq-x" aria-label="Remove">×</button></div>').join('');
    const row = inp.closest('.al-fr') || inp; row.insertAdjacentElement('afterend', box); };
  document.addEventListener('focusin', (e) => { const t = e.target; if (t && t.matches && t.matches(SEL)) show(t); });
  document.addEventListener('input', (e) => { const t = e.target; if (t && t.matches && t.matches(SEL)) { if (t.value.trim()) hide(); else show(t); } });
  document.addEventListener('focusout', (e) => { const t = e.target; if (t && t.matches && t.matches(SEL)) setTimeout(() => { if (document.activeElement !== t) hide(); }, 150); });
  /* 최근 검색어 누르기·지우기: 입력칸 초점이 안 빠지게 pointerdown에서 처리 */
  document.addEventListener('pointerdown', (e) => { if (!box || !box.contains(e.target)) return; e.preventDefault(); const it = e.target.closest('.rq-i'); if (!it) return; const q = it.dataset.q;
    if (e.target.closest('.rq-x')) { put(get().filter((x) => x !== q)); if (cur) show(cur); return; }
    if (cur) { cur.value = q; hide(); cur.dispatchEvent(new Event('input', { bubbles: true })); } }, true);
  /* 결과에서 앨범을 누르면 그 검색어를 남김 */
  document.addEventListener('click', (e) => { const L = e.target.closest && e.target.closest(LIST); if (!L || e.target.closest('.lb-note')) return; const pane = L.closest('.lbpop, #al, #lb, [class]') || document;
    const inp = (pane.querySelector && pane.querySelector(SEL)) || document.querySelector(SEL); if (inp && inp.value.trim()) save(inp.value); }, true);
})();
