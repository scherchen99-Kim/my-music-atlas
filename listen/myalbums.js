/* 내 앨범 (형 2026-12-11 '좋은 건 즐겨찾기뿐 아니라 간단한 메모하면서 내 앨범으로 보관'):
   - 하트 하나로 같이: 듣는 중 하트를 누르면 이 기기 보관함(localStorage apMyAlbums)에 담고, Apple Music으로 듣는 중이면 Apple 보관함·즐겨찾기에도 넣음(am-shim apAmFav).
   - 앨범 창 맨 앞 '내 앨범' 칸 = 3층 선반(장르별, 선반 앞 종이 스티커), 표지는 아랫변이 선반에 붙고 윗변만 안쪽으로 낮아지는 투시 + 두께.
   - 표지 한 번 누르면 정면으로 나오고 아래 카드에 정보·메모, 한 번 더 누르면 재생. 메모는 카드에서 쓰고 고침.
   - 저장되는 건 목록·메모 글자뿐 (음악 파일 아님). 되돌리려면 listen.js 의 apMy 줄들과 이 파일, index.html #my-css 지우기 */
const K = 'apMyAlbums';
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* 형 12/11 '같은 음반이 Apple·Roon 다른 길로 들어오면 하나만, 표기에 둘 다': 제목이 같고 연주자 이름이 하나라도 겹치면 같은 음반 → 한 칸에 들은 곳(also)만 덧붙임 */
const NT = new Map(); const nt = (t) => { t = String(t || ''); let v = NT.get(t); if (v == null) { v = nt0(t); if (NT.size > 5000) NT.clear(); NT.set(t, v); } return v; };
const nt0 = (t) => String(t || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[\(\[][^\)\]]*[\)\]]/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const toks = (t) => new Set(nt(t).split(' ').filter((w) => w.length > 3 && !['orchestra', 'various', 'artists', 'with'].includes(w)));
const srcs = (x) => [x].concat(x.also || []);
const same = (a, b) => { const K1 = srcs(a).map((y) => y.key); if (srcs(b).some((y) => K1.includes(y.key))) return true; const t = nt(a.title); if (!t || t !== nt(b.title)) return false; const A = toks(a.artist), B = toks(b.artist); if (!A.size || !B.size) return true; for (const w of A) if (B.has(w)) return true; return false; };
const merge = (d, x) => { srcs(x).forEach((y) => { if (!srcs(d).some((z) => z.key === y.key)) (d.also = d.also || []).push({ key: y.key, s: y.s, id: y.id || '', u: y.u || '', b: y.b || null }); });
  if (x.memo && x.memo !== d.memo) d.memo = d.memo ? d.memo + '\n' + x.memo : x.memo; d.g = d.g || x.g; d.f = d.f || x.f; d.comp = d.comp || x.comp; d.year = d.year || x.year; };
/* 형 12/11 '수백 장이면 어떤 오류?': 매번 전체 비교(수백×수백)하면 1.5초마다 화면이 멈칫 → 저장 글자가 그대로면 지난 결과 재사용, 합치기도 제목별로 묶어 한 번에 */
let cRaw = null, cVal = [];
const load = () => { let raw; try { raw = localStorage.getItem(K) || '[]'; } catch (e) { return []; }
  if (raw !== cRaw) { cRaw = raw; let v = []; try { v = JSON.parse(raw); if (!Array.isArray(v)) v = []; } catch (e) { v = []; }
    const out = [], byT = new Map(), byK = new Map(); let ch = false;
    v.forEach((x) => { if (!x || !x.key) { ch = true; return; } let d = null; for (const y of srcs(x)) if (byK.has(y.key)) { d = byK.get(y.key); break; }
      const t = nt(x.title); if (!d && t) d = (byT.get(t) || []).find((y) => same(y, x)) || null;
      if (d) { merge(d, x); ch = true; } else { out.push(x); if (t) { if (!byT.has(t)) byT.set(t, []); byT.get(t).push(x); } }
      srcs(d || x).forEach((y) => byK.set(y.key, d || x)); });
    cVal = out; if (ch) try { const s2 = JSON.stringify(out); localStorage.setItem(K, s2); cRaw = s2; } catch (e) {} }
  return JSON.parse(JSON.stringify(cVal)); };
const findE = (x) => (x ? load().find((y) => same(y, x)) : null);
const SRCN = { apple: 'Apple Music', roon: 'Roon', demo: 'Demo' };
const save = (L) => { try { localStorage.setItem(K, JSON.stringify(L)); } catch (e) {} };
const FLOORS = ['Classical', 'Jazz', 'Pop & Rock', 'K-Pop', 'R&B & Soul', 'Hip-Hop', 'Electronic', 'Latin', 'Country & Folk', 'World', 'Soundtrack', 'Other']; /* 형 12/11 '장르 10개 남짓, 설정에서 보이는 것 고르기' — 끈 장르는 기타 층으로 (앨범은 안 사라짐), 기타는 늘 켜짐 */
const offF = () => { try { return (localStorage.getItem('apMyFloorsOff') || '').split(',').filter((f) => f && f !== 'Other'); } catch (e) { return []; } };
const VIS = () => { const o = offF(); return FLOORS.filter((f) => !o.includes(f)); };
/* 형 12/11 '클래식 3장이 기타로 들어감': Roon처럼 장르가 안 오면 제목·연주자로 클래식 알아봄 */
const CLS = /symphon|concert|sonat|\bbwv\b|\bop\. ?\d|opus|\bk\. ?\d|\bkv ?\d|\bhob\.|philharm|orchest|quartet|quintet|ensemble|kammer|requiem|cantata|oratori|nocturne|[eé]tude|prelude|fugue|variations|overture|lieder|\b(mahler|bach|beethoven|mozart|chopin|brahms|schubert|schumann|haydn|handel|h[aä]ndel|vivaldi|tchaikovsky|rachmaninoff?|debussy|ravel|bruckner|sibelius|dvo[rř][aá]k|prokofiev|shostakovich|stravinsky|wagner|verdi|puccini|liszt|mendelssohn|elgar|bart[oó]k|scarlatti|telemann|monteverdi|purcell|grieg|faur[eé]|berlioz|jan[aá][cč]ek|messiaen|p[aä]rt|bernstein|karajan|nelsons|rattle|furtw[aä]ngler|gould|argerich|pollini|zimerman|richter|horowitz|rubinstein|kissin|lang lang|seong-jin|cho seong)\b/i;
const fl0 = (x) => (x.f === 'Pop' || x.f === 'Rock' ? 'Pop & Rock' : FLOORS.includes(x.f) ? x.f : floorOf(x.g, x.comp, (x.title || '') + ' ' + (x.artist || '')));
const fl = (x) => { const f = fl0(x); return offF().includes(f) ? 'Other' : f; };
const OST = /soundtrack|\bo\.?s\.?t\.?\b|original (motion picture|score|series|television|cast|game)|music from (and inspired by )?(the )?(motion picture|film|series|netflix)|\bfilm score/i;
const floorOf = (g, comp, tx) => { const s = String(g || '').toLowerCase(); if (/soundtrack|film score|original score|stage & screen|show\/musical|\bost\b/.test(s) || (tx && OST.test(tx))) return 'Soundtrack'; /* 영화·드라마 음악은 클래식·팝 판정보다 먼저 */ if (!/classical|opera|baroque|orchestral|chamber|choral|symphon|concerto|klassik|classique|jazz|blues|bebop|swing|bossa|r&b|soul|hip|rap|funk|rock|metal|punk|alternative|indie|grunge|pop|singer|folk|country|disco|dance|electronic|house|techno|reggae|latin|soundtrack/.test(s) && tx && CLS.test(tx)) return 'Classical';
  if (/classical|opera|baroque|orchestral|chamber|choral|symphon|concerto|klassik|classique/.test(s)) return 'Classical';
  if (/jazz|blues|bebop|swing|bossa/.test(s)) return 'Jazz';
  if (/k-?pop|korean|kpop/.test(s)) return 'K-Pop';
  if (/hip.?hop|rap\b|trap\b/.test(s)) return 'Hip-Hop';
  if (/r&b|soul|funk|gospel|motown|disco/.test(s)) return 'R&B & Soul';
  if (/latin|salsa|reggaeton|tango|flamenco|samba|mpb|cumbia|bachata|brazil/.test(s)) return 'Latin';
  if (/electronic|electronica|dance|house|techno|trance|ambient|edm|dubstep|drum/.test(s)) return 'Electronic';
  if (/country|folk|americana|bluegrass/.test(s)) return 'Country & Folk';
  if (/world|international|reggae|afro|african|celtic|j-pop|c-pop|anime|indian|arabic/.test(s)) return 'World';
  if (/rock|metal|punk|alternative|indie|grunge/.test(s)) return 'Pop & Rock';
  if (/pop|singer|songwriter/.test(s)) return 'Pop & Rock';
  return s ? 'Other' : comp ? 'Classical' : 'Other'; };
let sel = '', noteOpen = false, moveOpen = false, delArm = '';

/* 지금 듣는 앨범 */
const cur = () => { const Q = new URLSearchParams(location.search), A = window.__apAlbum || {};
  const title = (($('h-tt') && $('h-tt').textContent) || A.title || '').trim(); if (!title) return null;
  const artist = (($('h-al') && $('h-al').textContent) || A.artist || '').trim(), comp = (($('i-cp') && $('i-cp').textContent) || '').trim();
  let s = 'roon', id = '', u = '', b = null;
  if (Q.get('am') === '1') { s = 'apple'; id = (window.apAmFav && window.apAmFav.cur()) || String(Q.get('id') || '').replace(/^am-/, ''); }
  else if (Q.get('demo') === '1') { s = 'demo'; id = window.__demoCur || (() => { try { return localStorage.getItem('apDemoAlbum') || ''; } catch (e) { return ''; } })(); }
  else { try { const p = JSON.parse(localStorage.getItem('apRoonPend') || 'null'); if (p && p.title === title && p.u) { u = p.u; b = p.b; } } catch (e) {} }
  const img = ($('i-cv') && $('i-cv').getAttribute('src')) || A.cover || '';
  const key = s + ':' + (id || (title + '|' + artist).toLowerCase());
  return { key, s, id, u, b, title, artist, comp, year: A.year || '', img, g: s === 'demo' ? (A.group || 'Classical') : '', memo: '', at: Date.now() }; };

const has = (key) => load().some((x) => x.key === key);
const add = (x) => { const L = load(), d = L.find((y) => same(y, x)); if (d) merge(d, x); else L.unshift(x); save(L);
  if (x.s === 'apple' && x.id && window.apAmFav && window.apAmFav.genre) window.apAmFav.genre(x.id).then((g) => { if (!g) return; const M = load(), y = M.find((z) => same(z, x)); if (y && !y.g) { y.g = g; save(M); } }).catch(() => {}); };
const remove = (key) => save(load().filter((x) => x.key !== key));

/* 알림 한 줄 */
const toast = (t) => { let d = $('my-toast'); if (!d) { d = document.createElement('div'); d.id = 'my-toast'; d.className = 'aptoast'; document.body.appendChild(d); } d.textContent = t; d.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => d.classList.remove('on'), 2200); };

/* 하트 */
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z"/></svg>';
const mkHeart = () => { const b = document.createElement('button'); b.type = 'button'; b.className = 'amfav myfav'; b.hidden = true; b.setAttribute('aria-label', 'Add to My Albums'); b.innerHTML = HEART;
  b.addEventListener('click', async (e) => { e.stopPropagation(); e.preventDefault(); const x = cur(); if (!x) return;
    const old = findE(x); if (old) { if (old.memo && delArm !== x.key) { delArm = x.key; toast('This album has a note. Tap again to remove it.'); setTimeout(() => { if (delArm === x.key) delArm = ''; }, 3500); return; }
      delArm = ''; remove(old.key); paint(); toast('Removed from My Albums'); if (x.s === 'apple' && window.apAmFav && window.apAmFav.ok()) window.apAmFav.set(false).catch(() => {}); return; }
    add(x); paint(); toast('Saved to My Albums'); if (x.s === 'apple' && window.apAmFav && window.apAmFav.ok()) window.apAmFav.set(true).catch(() => {}); });
  return b; };
const paint = () => { const x = cur(), on = !!findE(x); const bc = document.documentElement.classList.contains('deck-radio') || document.documentElement.classList.contains('deck-tv'); /* 형 12/11 '라디오에서 하트는 기능이?': 방송은 앨범이 아니라 숨김 */ document.querySelectorAll('.myfav').forEach((b) => { b.hidden = !x || bc; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.setAttribute('aria-label', on ? 'In My Albums' : 'Add to My Albums'); }); };
const mount = () => { const ppNow = document.querySelector('#pp .t-now'); if (ppNow && !ppNow.querySelector('.myfav')) ppNow.appendChild(mkHeart()); const ht = $('h-tt'); if (ht && !document.querySelector('#info .myfav')) ht.insertAdjacentElement('afterend', mkHeart());
  const jt = document.querySelector('#jknp .t'); if (jt && !document.querySelector('#jknp .myfav')) jt.insertAdjacentElement('afterend', mkHeart()); /* 형 12/12 '듣다가 하트 누르려는데 누를 수가 없네': 바닥 재킷·무드에선 왼쪽 정보 칸(#info)이 숨으니 아래 곡명 옆에도 */ paint(); };
setInterval(mount, 1500); setTimeout(mount, 300);

/* 선반 */
const dateOf = (t) => { try { return new Date(t).toLocaleDateString(document.documentElement.lang || undefined, { month: 'short', day: 'numeric' }); } catch (e) { return ''; } };
const cardH = (x) => { if (!x) return '<p class="my-hint">Tap a cover to see it here.</p>';
  const F = fl(x); if (moveOpen) return '<div class="my-tx"><b>' + esc(x.title) + '</b><small>Move to</small><div class="my-mvs">' + VIS().map((f) => '<button type="button" class="my-stk' + (f === F ? ' on' : '') + '" data-myact="to" data-f="' + esc(f) + '">' + f + '</button>').join('') + '</div><div class="my-btns"><button type="button" data-myact="cancel">Cancel</button></div></div>';
  return '<button type="button" class="my-x" data-myact="close" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button><button type="button" class="my-stk my-mv" data-myact="move" aria-label="Move to another shelf">' + F + '</button><div class="my-tx"><b>' + esc(x.title) + '</b><i>' + esc([x.comp && x.comp !== x.artist ? x.comp : '', x.artist].filter(Boolean).join(' · ')) + '</i><small>' + esc([x.year, [...new Set(srcs(x).map((y) => SRCN[y.s] || ''))].filter(Boolean).join(' · '), dateOf(x.at)].filter(Boolean).join(' · ')) + '</small>'
    + (noteOpen ? '<textarea class="my-note" rows="3" maxlength="600" placeholder="Write a note">' + esc(x.memo) + '</textarea><div class="my-btns"><button type="button" class="p" data-myact="save">Save</button><button type="button" data-myact="cancel">Cancel</button></div>'
      : '<p class="my-memo' + (x.memo ? '' : ' no') + '">' + (x.memo ? esc(x.memo) : 'No note') + '</p><div class="my-btns"><button type="button" class="p" data-myact="play">Play</button><button type="button" data-myact="note">Note</button><button type="button" data-myact="del">Remove</button></div>') + '</div>'; };
const body = () => { align(false); const L = load(); if (!L.length) return '<p class="al-note my-empty">Tap ♡ while listening to keep an album here.</p>';
  if (!document.querySelector('.open .my-shelf') || !L.some((x) => x.key === sel)) { sel = ''; noteOpen = false; } /* 형 12/11 '처음엔 선택 없이 시작': 창을 새로 열면 아무것도 안 고른 상태 */
  const G = {}; L.forEach((x) => { const f = fl(x); (G[f] = G[f] || []).push(x); });
  const sf = fl(L.find((x) => x.key === sel) || {}); /* 형 12/11 '카드가 아래에 뜨면 안 보임, 그 자리에서': 고른 층 바로 아래에 펼침 */
  const cdv = (() => { try { return localStorage.getItem('apMyView') === 'cd'; } catch (e) { return false; } })(); /* 형 12/11 '비스듬한 것 말고 CD 모양도, 설정에서 둘 중 고르기' (Classical Atlas CD 보기) */
  return '<div class="my-shelf' + (cdv ? ' my-cdv' : '') + '">' + VIS().filter((f) => G[f]).map((f) => '<div class="my-fl" data-fl="' + esc(f) + '"><div class="my-row">' + G[f].map((x) => '<button type="button" class="my-it' + (x.key === sel ? ' sel' : '') + '" data-my="' + esc(x.key) + '" aria-label="' + esc(x.title) + '"><span class="my-bx"' + (x.img ? ' data-img="' + esc(x.img) + '"' : '') + '><span class="my-sd"></span></span><span class="my-lb"><b>' + esc(x.comp || x.artist || '') + '</b><i>' + esc(x.title || '') + '</i></span></button>').join('') + '</div><div class="my-board"><span class="my-stk">' + f + '</span></div>' + (sel && f === sf ? '<div class="my-card">' + cardH(L.find((x) => x.key === sel)) + '</div>' : '') + '</div>').join('') + '</div>'; };
/* 형 12/11 '잘려, 같은 칸에서 띄우자': 고른 표지를 그 줄 왼쪽 끝으로 밀고, 카드는 같은 층 표지 오른쪽에 겹쳐 띄움 */
/* 표지는 화면 가까이 올 때만 불러옴 — 수백 장 표지를 한꺼번에 받으면 아이폰 메모리가 넘쳐 앱이 새로 고쳐질 수 있음 */
let IO = null; const lazy = () => { if (!IO && 'IntersectionObserver' in window) IO = new IntersectionObserver((E) => E.forEach((e) => { if (!e.isIntersecting) return; const b = e.target, u = b.dataset.img; IO.unobserve(b); if (!u) return; const v = 'url("' + u.replace(/"/g, '%22') + '")'; b.style.backgroundImage = v; const sd = b.querySelector('.my-sd'); if (sd) sd.style.backgroundImage = v; }), { rootMargin: '300px' });
  document.querySelectorAll('.my-bx[data-img]:not([data-ob])').forEach((b) => { b.dataset.ob = '1'; if (IO) IO.observe(b); else b.style.backgroundImage = 'url("' + b.dataset.img.replace(/"/g, '%22') + '")'; }); };
const align = (smooth) => setTimeout(() => { lazy(); document.querySelectorAll('.my-it.sel').forEach((it) => { const row = it.parentNode, i = [...row.children].indexOf(it), w = row.querySelector('.my-it:not(.sel)'); const iw = w ? w.getBoundingClientRect().width : 34; row.scrollTo({ left: Math.max(0, it.closest('.my-cdv') ? it.offsetLeft - (row.clientWidth - it.offsetWidth) / 2 : i * iw - (row.clientWidth - 150) / 2), behavior: smooth ? 'smooth' : 'auto' }); /* 형 12/11 'CD 보기에서 고르면 엉뚱한 곳': CD는 칸 사이 간격이 있어 실제 자리로 가운데 맞춤 */ /* 형 12/11 '카드가 옆 앨범을 가림 → 칸 아래로': 고른 표지는 줄 가운데쯤, 카드는 그 층 선반 아래에 펼침 */ const fl = row.closest('.my-fl'); if (smooth && fl) { const r = fl.getBoundingClientRect(), L = fl.closest('.al-list,.lb-body'); if (L) { const lr = L.getBoundingClientRect(); if (r.top < lr.top || r.bottom + 10 > lr.bottom) L.scrollTo({ top: L.scrollTop + (r.bottom + 10 > lr.bottom ? Math.min(r.top - lr.top - 8, r.bottom - lr.bottom + 10) : r.top - lr.top - 8), behavior: 'smooth' }); } } }); }, smooth ? 30 : 60);
const refreshCard = () => { const x = load().find((y) => y.key === sel); document.querySelectorAll('.my-card').forEach((c) => { c.innerHTML = cardH(x); const t = c.querySelector('.my-note'); if (t) { t.addEventListener('keydown', (e) => e.stopPropagation()); t.focus(); } }); };

const unsel = () => { sel = ''; noteOpen = false; moveOpen = false; document.querySelectorAll('.my-it.sel').forEach((b) => b.classList.remove('sel')); document.querySelectorAll('.my-card').forEach((c) => c.remove()); };
/* 누르기: true면 처리함. play(x)는 listen.js가 줌 */
const tap = (e, redraw, play) => { const it = e.target.closest('.my-it'); const act = e.target.closest('[data-myact]');
  if (it) { const k = it.dataset.my; const x = load().find((y) => y.key === k); if (!x) return true;
    if (k === sel) { unsel(); return true; } /* 형 12/11 '한 번 더 누르거나 빈 곳 누르면 제자리': 재생은 카드의 재생 단추로 */
    sel = k; noteOpen = false; moveOpen = false; document.querySelectorAll('.my-it').forEach((b) => b.classList.toggle('sel', b.dataset.my === k)); { const fl = it.closest('.my-fl'), c = fl && fl.closest('.my-shelf') && fl.closest('.my-shelf').querySelector('.my-card'); if (fl && !c) { const d = document.createElement('div'); d.className = 'my-card'; fl.appendChild(d); } else if (fl && c && c.parentNode !== fl) fl.appendChild(c); } refreshCard(); align(true); return true; }
  if (act) { const a = act.dataset.myact, L = load(), x = L.find((y) => y.key === sel); if (!x) return true;
    if (a === 'play') { let p = ''; try { p = localStorage.getItem('apLast') || ''; } catch (e) {} const y = srcs(x).find((z) => z.s === p) || x; play(Object.assign({}, x, { s: y.s, id: y.id, u: y.u, b: y.b })); } /* 둘 다 있으면 지금 쓰는 쪽(Apple/Roon)으로 재생 */
    else if (a === 'note') { noteOpen = true; refreshCard(); }
    else if (a === 'cancel') { noteOpen = false; moveOpen = false; refreshCard(); }
    else if (a === 'close') unsel(); /* 형 12/11 '닫기가 없어서 재생을 눌러야 함' */
    else if (a === 'move') { moveOpen = true; noteOpen = false; refreshCard(); }
    else if (a === 'to') { x.f = act.dataset.f; save(L); moveOpen = false; redraw(); align(true); } /* 형 12/11 '잘못 들어가면 다른 칸으로 옮기기' */
    else if (a === 'save') { const t = act.closest('.my-card').querySelector('.my-note'); x.memo = t ? t.value.trim() : x.memo; save(L); noteOpen = false; refreshCard(); }
    else if (a === 'del') { if (delArm !== x.key) { delArm = x.key; act.textContent = 'Tap again'; setTimeout(() => { if (delArm === x.key) { delArm = ''; if (act.isConnected) act.textContent = 'Remove'; } }, 3000); return true; } delArm = ''; remove(x.key); sel = ''; paint(); redraw(); }
    return true; }
  if (e.target.closest('.my-shelf') && !e.target.closest('.my-card')) { if (sel) unsel(); return true; }
  return false; };

/* 표지 꾹 눌러 끌어서 다른 층으로 (형 12/11 '앨범 눌러서 아래로 이동은 힘들겠지?'):
   폰 = 꾹(0.38초) 누른 뒤 끌기, 그 전에 움직이면 그냥 옆으로 넘기기. 데스크탑 = 위아래로 끌기.
   끄는 동안 비어 있는 층도 얇게 보여 줘서 아무 층에나 놓을 수 있음. 놓으면 그 층에 고른 상태로 보임 */
let pend = null, dg = null, noClick = 0;
const dgBegin = (it, cx, cy) => { const x = load().find((y) => y.key === it.dataset.my), sh = it.closest('.my-shelf'); if (!x || !sh) return;
  const V = VIS(); V.forEach((f, i) => { if (sh.querySelector('.my-fl[data-fl="' + f + '"]')) return; const d = document.createElement('div'); d.className = 'my-fl my-fl-tmp'; d.dataset.fl = f; d.innerHTML = '<div class="my-row"></div><div class="my-board"><span class="my-stk">' + f + '</span></div>'; const nx = V.slice(i + 1).map((g) => sh.querySelector('.my-fl[data-fl="' + g + '"]')).find(Boolean); sh.insertBefore(d, nx || null); });
  const g = document.createElement('div'); g.className = 'my-ghost'; if (x.img) g.style.backgroundImage = 'url("' + x.img.replace(/"/g, '%22') + '")'; document.body.appendChild(g);
  if (sel) unsel(); it.classList.add('lift'); dg = { x, it, g, sh, f: '', bf: '' }; dgMove(cx, cy); };
const dgMove = (cx, cy) => { if (!dg) return; dg.g.style.left = cx + 'px'; dg.g.style.top = cy + 'px';
  const el = document.elementFromPoint(cx, cy), f = el && el.closest('.my-fl'); dg.f = f && dg.sh.contains(f) ? f.dataset.fl : ''; dg.sh.querySelectorAll('.my-fl').forEach((n) => n.classList.toggle('drop', n === f));
  /* 형 12/11 '좌우로 옮겨 자리 잡기': 손가락 위치의 표지 앞이 벌어지며 들어갈 자리를 보여 줌 */
  let bf = null; if (dg.f) { const row = f.querySelector('.my-row'), r = row.getBoundingClientRect(); if (cx < r.left + 34) row.scrollLeft -= 8; else if (cx > r.right - 34) row.scrollLeft += 8; bf = [...row.querySelectorAll('.my-it:not(.lift)')].find((n) => { const q = n.getBoundingClientRect(); return q.left + q.width / 2 > cx; }) || null; }
  dg.sh.querySelectorAll('.my-it.gap').forEach((n) => { if (n !== bf) n.classList.remove('gap'); }); if (bf) bf.classList.add('gap'); dg.bf = bf ? bf.dataset.my : '';
  const L = dg.sh.closest('.al-list,.lb-body'); if (L) { const r = L.getBoundingClientRect(); if (cy < r.top + 50) L.scrollTop -= 10; else if (cy > r.bottom - 50) L.scrollTop += 10; } };
const dgEnd = () => { if (!dg) return; const { x, it, g, sh, f, bf } = dg; dg = null; g.remove(); noClick = Date.now();
  if (!f) { it.classList.remove('lift'); sh.querySelectorAll('.my-fl-tmp').forEach((n) => n.remove()); sh.querySelectorAll('.drop,.gap').forEach((n) => n.classList.remove('drop', 'gap')); return; }
  const M = load(), i = M.findIndex((z) => z.key === x.key); if (i < 0) return; const y = M.splice(i, 1)[0]; if (f !== fl(y)) y.f = f;
  let at = bf ? M.findIndex((z) => z.key === bf) : -1; if (at < 0) { at = M.length; for (let k = M.length - 1; k >= 0; k--) if (fl(M[k]) === f) { at = k + 1; break; } } M.splice(at, 0, y); save(M);
  const SL = {}; sh.querySelectorAll('.my-fl').forEach((n) => { const r = n.querySelector('.my-row'); if (r) SL[n.dataset.fl] = r.scrollLeft; });
  const t = document.createElement('div'); t.innerHTML = body(); const nw = t.firstElementChild; if (!nw) return; sh.replaceWith(nw); nw.querySelectorAll('.my-fl').forEach((n) => { const r = n.querySelector('.my-row'); if (r && SL[n.dataset.fl] != null) r.scrollLeft = SL[n.dataset.fl]; });
  const ni = nw.querySelector('.my-it[data-my="' + CSS.escape(x.key) + '"]'); if (ni) { ni.classList.add('land'); setTimeout(() => ni.classList.remove('land'), 600); } };
document.addEventListener('touchstart', (e) => { const it = e.target.closest && e.target.closest('.my-it'); if (!it || e.touches.length !== 1) return; const t = e.touches[0]; clearTimeout(pend && pend.tm); pend = { sx: t.clientX, sy: t.clientY, cx: t.clientX, cy: t.clientY, tm: setTimeout(() => { if (pend) { dgBegin(it, pend.cx, pend.cy); pend = null; } }, 380) }; }, { passive: true });
document.addEventListener('touchmove', (e) => { const t = e.touches[0]; if (dg) { e.preventDefault(); dgMove(t.clientX, t.clientY); return; } if (pend) { pend.cx = t.clientX; pend.cy = t.clientY; if (Math.abs(t.clientX - pend.sx) + Math.abs(t.clientY - pend.sy) > 8) { clearTimeout(pend.tm); pend = null; } } }, { passive: false });
const tEnd = () => { if (pend) { clearTimeout(pend.tm); pend = null; } dgEnd(); }; document.addEventListener('touchend', tEnd); document.addEventListener('touchcancel', tEnd);
document.addEventListener('mousedown', (e) => { const it = e.button === 0 && e.target.closest && e.target.closest('.my-it'); if (it) pend = { it, sx: e.clientX, sy: e.clientY, m: 1 }; });
document.addEventListener('mousemove', (e) => { if (dg) { dgMove(e.clientX, e.clientY); return; } if (pend && pend.m && Math.abs(e.clientY - pend.sy) + Math.abs(e.clientX - pend.sx) > 10) { const it = pend.it; pend = null; dgBegin(it, e.clientX, e.clientY); } });
document.addEventListener('mouseup', () => { if (pend && pend.m) pend = null; dgEnd(); });
document.addEventListener('click', (e) => { if (Date.now() - noClick < 400 && e.target.closest && e.target.closest('.my-shelf')) { e.stopPropagation(); e.preventDefault(); } }, true);
document.addEventListener('contextmenu', (e) => { if (e.target.closest && e.target.closest('.my-it')) e.preventDefault(); });

window.apMy = { body, tap, has, paint, FLOORS };



/* 형 12/11 '저번엔 굴러왔잖아 — 재미 포인트' (Classical Atlas CD 보기처럼): CD 보기에서 줄을 옆으로 밀면 민 거리만큼 판이 구르고, 멈추면 가까운 바로 선 자리로 마저 굴러 섬 */
(() => { const D = 108 + 14; let tm = null;
  document.addEventListener('scroll', (e) => { const row = e.target; if (!row || !row.classList || !row.classList.contains('my-row') || !row.closest('.my-cdv')) return;
    const deg = -row.scrollLeft / (Math.PI * D) * 360; row.classList.add('rolling'); row.style.setProperty('--roll', deg.toFixed(1) + 'deg');
    clearTimeout(row._rt); row._rt = setTimeout(() => { row.classList.remove('rolling'); row.style.setProperty('--roll', (Math.round(deg / 360) * 360) + 'deg'); }, 140); }, { capture: true, passive: true });
})();

/* 형 12/11 '수백 장일 때 어디쯤인지 모름 → 볼륨바처럼 이동 수단': 층마다 선반 아래 얇은 막대. 밝은 칸 = 지금 보이는 자리, 누르거나 끌면 그 자리로 감 */
(() => { const put = (fl) => { const row = fl.querySelector('.my-row'), bd = fl.querySelector('.my-board'); if (!row || !bd) return; let sc = fl.querySelector('.my-scr');
    if (!sc) { sc = document.createElement('div'); sc.className = 'my-scr'; sc.innerHTML = '<i></i>'; bd.insertAdjacentElement('afterend', sc); }
    const W = row.scrollWidth, V = row.clientWidth, over = W > V + 4; sc.hidden = !over; if (!over) return;
    const f = V / W, p = row.scrollLeft / (W - V), th = sc.firstChild; th.style.width = Math.max(8, f * 100) + '%'; th.style.left = (p * (100 - Math.max(8, f * 100))) + '%'; };
  const all = () => document.querySelectorAll('.my-fl').forEach(put);
  document.addEventListener('scroll', (e) => { const r = e.target; if (r && r.classList && r.classList.contains('my-row')) { const fl = r.closest('.my-fl'); if (fl) put(fl); } }, true);
  setInterval(all, 800);
  let dr = null; const go = (e) => { const { sc, row } = dr, b = sc.getBoundingClientRect(), V = row.clientWidth, W = row.scrollWidth, f = V / W;
    const p = Math.max(0, Math.min(1, ((e.clientX - b.left) / b.width - f / 2) / (1 - f))); row.scrollLeft = p * (W - V); };
  document.addEventListener('pointerdown', (e) => { const sc = e.target.closest && e.target.closest('.my-scr'); if (!sc) return; const row = sc.closest('.my-fl').querySelector('.my-row'); dr = { sc, row }; e.preventDefault(); e.stopPropagation(); try { sc.setPointerCapture(e.pointerId); } catch (x) {} sc.classList.add('on'); go(e); }, true);
  document.addEventListener('pointermove', (e) => { if (dr) { e.preventDefault(); go(e); } }, true);
  const up = () => { if (dr) { dr.sc.classList.remove('on'); dr = null; } }; document.addEventListener('pointerup', up, true); document.addEventListener('pointercancel', up, true);
})();

/* ── 레코드 상자 (형 12/17 'A안': 한 줄 상자 넘기기, 장르는 상자 라벨 팝업, 누르면 꺼내 보고 한 번 더 누르면 뒷면 메모, 바탕은 우리 색, CD 모양 선택 없앰)
   아이폰 기본. 옛 선반으로 돌아가려면 localStorage apMyView = 'shelf' */
const crOn = () => { try { return document.documentElement.classList.contains('phone') && localStorage.getItem('apMyView') !== 'shelf'; } catch (e) { return false; } };
const ALLG = 'All';
let crMode = '', crBack = '';
/* 형 12/17 '이 상자 개념으로 Apple Music 등 다른 칸도 정리, 나무는 같고 스티커 색으로 구분': 칸(CS)마다 상자 상태 따로, 다른 칸 판은 재생·내 앨범 담기만 */
let CS = 'my', CX = null; const crSt = {};
const crAll = () => (CS === 'my' ? load() : (CX || []));
const gOf = (x) => (CS === 'my' ? fl(x) : x.f);
const crKeyG = () => (CS === 'my' ? 'apMyCrate' : 'apCrate_' + CS);
const STK = { All: '#f4efe6', Classical: '#b3262d', Jazz: '#1f4e9c', 'Pop & Rock': '#e8a317', 'K-Pop': '#e5559b', 'R&B & Soul': '#7b3fa0', 'Hip-Hop': '#161616', Electronic: '#14a090', Latin: '#ef6a2b', 'Country & Folk': '#4f8a3a', World: '#2a9fd6', Soundtrack: '#f2d03b', Other: '#ffffff' };
const stkS = (f) => { const c = STK[f] || '#ffffff', r = parseInt(c.slice(1, 3), 16), g = parseInt(c.slice(3, 5), 16), b = parseInt(c.slice(5, 7), 16), dk = (0.299 * r + 0.587 * g + 0.114 * b) < 150; return 'background:' + c + ';color:' + (dk ? '#fff' : '#000'); };
let crG = (() => { try { return localStorage.getItem('apMyCrate') || ''; } catch (e) { return ''; } })(), crI = 0, crF = 0, crOpen = '', crFlip = false, crEdit = false, crPop = false, crDel = false;
const crList = () => { const L = crAll(); if (crG === ALLG) return L; return L.filter((x) => gOf(x) === crG); };
const crGroups = () => { const L = crAll(), G = {}; L.forEach((x) => { const f = gOf(x); G[f] = (G[f] || 0) + 1; }); return { n: L.length, G }; };
const crFix = () => { const { G } = crGroups(); if (crG !== ALLG && !G[crG]) crG = (CS === 'my' ? VIS().find((f) => G[f]) : '') || ALLG; const n = crList().length; crI = Math.max(0, Math.min(crI, n)); crF = crI; /* 형 12/17 '맨 마지막도 앞으로 넘어가게': n = 다 넘긴 빈 상자 */ };
const fmtD = (t) => { try { return new Date(t).toLocaleDateString(document.documentElement.lang || undefined, { year: 'numeric', month: 'short', day: 'numeric' }); } catch (e) { return ''; } };
const crCss = () => { if ($('cr-css')) return; const s = document.createElement('style'); s.id = 'cr-css'; s.textContent = `
.cr-wrap{grid-column:1/-1;width:auto;position:relative;margin:2px -2px 0;border-radius:6px;background:#000;overflow:hidden;user-select:none;-webkit-user-select:none;color:#fff;transition:background .6s}
.cr-stage{position:relative;z-index:1;isolation:isolate;overflow:hidden;background:url(crate-wood.webp?v=1) 50% 100%/calc(340px * var(--crk,1)) calc(311px * var(--crk,1)) no-repeat;height:clamp(400px,calc(100dvh - 290px),560px);perspective:820px;perspective-origin:50% -30%;touch-action:none;cursor:grab}
.cr-in{position:absolute;left:50%;bottom:calc(40px * var(--crk,1));scale:var(--crk,1);transform-origin:0 0;width:0;height:0;transform-style:preserve-3d}
.cr-rec{position:absolute;left:-128px;bottom:0;width:256px;height:256px;transform-origin:50% 100%;transform-style:preserve-3d;transition:transform .38s cubic-bezier(.2,.8,.25,1),opacity .38s;will-change:transform}
.cr-wrap.drag .cr-rec{transition:none}.cr-rec.out{opacity:0!important;transition:opacity .12s}
.cr-cv{position:absolute;inset:0;background:#2a2a2e center/cover no-repeat;border-radius:2px;box-shadow:0 0 0 1px rgba(0,0,0,.35),0 -1px 0 rgba(255,255,255,.22) inset,0 -6px 10px -2px rgba(0,0,0,.55),0 -16px 26px -6px rgba(0,0,0,.4)} .cr-cv{clip-path:polygon(3% -44px,97% -44px,100% 0,100% 100%,0 100%,0 0)} .cr-rec.bk .cr-cv{box-shadow:0 0 0 1px rgba(0,0,0,.35),0 -1px 0 rgba(255,255,255,.22) inset} .cr-end .cr-ec{clip-path:inset(-44px 0 0 0)} /* 형 12/18 '앨범 그림자는 박스 바깥에선 없게': 옆으로 번지는 그림자는 자르고(위로 뒤 판에 지는 것만 남김), 맨 뒤 판은 바탕에 그림자 없음 */.cr-cv::before{content:'';position:absolute;inset:0;z-index:1;background:#000;opacity:var(--dk,0);border-radius:inherit;pointer-events:none;transition:opacity .38s}
.cr-end .cr-ec{position:absolute;inset:0;border-radius:3px;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;padding-top:26px;box-sizing:border-box;gap:4px;box-shadow:0 0 0 1px rgba(0,0,0,.25)}.cr-end .cr-et{position:absolute;left:50%;top:-26px;transform:translateX(-50%);padding:5px 16px 6px;border-radius:5px 5px 0 0;background:inherit;font-size:12px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;white-space:nowrap}.cr-end b{font-size:24px;font-weight:700;letter-spacing:.02em}.cr-end small{font-size:13px;opacity:.7}.cr-end small i{font-style:normal}.cr-eb{display:flex;gap:8px;margin-top:12px;opacity:0;transition:opacity .3s;pointer-events:none}.cr-end.f .cr-eb{opacity:1;pointer-events:auto}.cr-eb button{font:inherit;font-size:13px;padding:6px 12px;border-radius:5px;border:1px solid currentColor;background:none;color:inherit}.cr-eb button:first-child{background:rgba(0,0,0,.82);color:#fff;border-color:transparent}
.cr-cv.no{background:linear-gradient(135deg,#3a3a40,#1d1d22)}
.cr-rec::before{content:'';position:absolute;left:0;right:0;top:0;height:5px;background:var(--cv,linear-gradient(#e9e6df,#b9b5ad)) 50% 0/100% 8000% no-repeat;filter:brightness(.9);transform-origin:50% 0;transform:rotateX(90deg)}
.cr-rec.f .cr-cv::after{content:'';position:absolute;inset:0;background:linear-gradient(to bottom,rgba(255,255,255,.10),transparent 40%)}
.cr-box{position:absolute;left:50%;bottom:0;width:340px;margin-left:-170px;height:311px;pointer-events:none;z-index:2;background:url(crate-wood.webp?v=1) 0 0/100% 100% no-repeat;scale:var(--crk,1);transform-origin:50% 100%;clip-path:inset(69.4% 0 0 0)}.cr-box::before,.cr-box::after,.cr-sd{display:none!important}.cr-src{position:absolute;left:20px;top:230px;width:74px;font:600 16px/1.12 inherit;letter-spacing:0;color:rgba(0,0,0,.82);white-space:normal}.cr-cnt{position:absolute;right:13px;top:284px;font:500 9px/1 inherit;color:rgba(0,0,0,.6);letter-spacing:.02em}.cr-wrap>.cr-n{display:none!important} /* 형 12/17 'Apple·내 앨범 상자가 같아서 헷갈림': 앞판에 어느 칸 상자인지 낙인 */.cr-ic button.kp{width:auto;display:flex;align-items:center;gap:7px;padding:0 14px;font:inherit;font-size:13px}.cr-ic button.kp svg{width:18px;height:18px} /* 형 12/17 '상자 입체감은 아리에게': 아리 원목 상자 그림 — 뒤(stage 바탕) + 앞판만 잘라 판 앞에 */
.cr-box::before{content:'';position:absolute;inset:0;border-radius:2px;background:linear-gradient(180deg,rgba(255,255,255,.35),rgba(255,255,255,0) 7px),repeating-linear-gradient(178.6deg,rgba(150,105,60,0) 0 6px,rgba(150,105,60,.05) 7px,rgba(150,105,60,0) 9px 17px),repeating-linear-gradient(181.2deg,rgba(140,95,50,0) 0 13px,rgba(140,95,50,.045) 15px,rgba(140,95,50,0) 18px 31px),radial-gradient(120% 60% at 30% 40%,rgba(255,250,240,.25),transparent 60%),linear-gradient(180deg,#efdcbc,#e2c9a2);box-shadow:0 1px 0 rgba(255,255,255,.6) inset,0 -1px 0 rgba(120,80,40,.25) inset,0 14px 26px rgba(0,0,0,.28)}
.cr-box::after{content:'';position:absolute;left:50%;top:16px;width:64px;height:13px;margin-left:-32px;border-radius:2px;background:#2a1d12;box-shadow:0 2px 3px rgba(0,0,0,.6) inset,0 1px 0 rgba(255,255,255,.5)}
.cr-sd{position:absolute;bottom:-30px;width:330px;height:118px;transform-origin:50% 100%;background:repeating-linear-gradient(1.2deg,rgba(150,105,60,0) 0 8px,rgba(150,105,60,.05) 9px,rgba(150,105,60,0) 11px 23px),linear-gradient(90deg,#d9bd93,#ead5b2 70%,#f0dfc2);box-shadow:0 1px 0 rgba(255,255,255,.55) inset}
.cr-sd.l{left:-313px;transform:translateZ(-125px) rotateY(90deg)}
.cr-sd.r{left:-17px;transform:translateZ(-125px) rotateY(-90deg)}
.cr-lab{position:absolute;left:auto;right:11px;top:232px;bottom:auto;max-width:108px;transform:rotate(-.6deg);pointer-events:auto;display:flex;align-items:center;gap:8px;padding:6px 13px;border-radius:2px;border:0;box-shadow:0 1px 2px rgba(0,0,0,.25),0 0 0 1px rgba(0,0,0,.06) inset;background:#f4efe6;color:#000;font:600 12px/1.1 inherit;letter-spacing:.16em;text-transform:uppercase;white-space:nowrap;z-index:5}
.cr-lab i{font-style:normal;opacity:.55;letter-spacing:.04em}
.cr-lab svg{width:10px;height:10px;fill:none;stroke:currentColor;stroke-width:2.2;opacity:.75}.cr-pop button span{display:flex;align-items:center;gap:10px}.cr-pop button s{width:14px;height:10px;border-radius:2px;box-shadow:0 0 0 1px rgba(255,255,255,.25)}.cr-ic button.on svg{fill:currentColor}
.cr-info{padding:16px 18px 0;text-align:center;min-height:42px}
.cr-info b{display:block;font-size:15px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cr-info i{display:block;font-style:normal;font-size:12px;opacity:.6;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cr-bgb{position:absolute;right:12px;top:10px;z-index:6;width:20px;height:20px;padding:0;border:0;border-radius:50%;background:var(--c,#000);box-shadow:0 0 0 1.5px rgba(255,255,255,.75);cursor:pointer} .cr-bgb{display:none!important} /* 형 12/18 '바탕 꾸욱 누르면 바꿀 수 있게, 지금은 글자 가리는 애매한 위치': 단추 숨김, 상자 바탕 꾸욱 = 색 고르기 */ /* 형 12/18 사진: 색 단추가 제목과 겹침 → 세로는 오른쪽 위 + 제목 양옆 여백, 가로는 상자 칸 왼쪽 위 */ .cr-lt .cr-bgb{box-shadow:0 0 0 1.5px rgba(0,0,0,.6)} .cr-wrap.cr-lt{color:#000} .cr-lt .cr-scr::before{background:rgba(0,0,0,.22)} .cr-lt .cr-scr span{background:#000} .cr-pop .cr-bgs{display:flex;flex-wrap:wrap;justify-content:center;gap:9px;padding:18px 8px 20px} .cr-pop .cr-bgs button{width:30px;height:30px;padding:0;flex:none;border-radius:50%;background:var(--c)!important;box-shadow:0 0 0 1px rgba(255,255,255,.3)} .cr-pop .cr-bgs button.on{box-shadow:0 0 0 2px #1c1c1e,0 0 0 4px #fff}
.cr-scr{position:relative;height:22px;margin:4px 22px 10px;touch-action:none;cursor:pointer}
.cr-scr::before{content:'';position:absolute;left:0;right:0;top:10px;height:2px;border-radius:1px;background:rgba(255,255,255,.22)}
.cr-scr span{position:absolute;top:6px;width:10px;height:10px;margin-left:-5px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3)}
.cr-n{display:block;text-align:center;min-height:14px;padding-top:10px;font-size:12px;opacity:.6;letter-spacing:.04em}
.cr-pop{position:absolute;inset:0;z-index:20;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;animation:crF .2s}
.cr-pop>div{width:100%;max-height:78%;overflow:auto;background:#1c1c1e;border-radius:6px 6px 0 0;padding:8px 0 12px;box-shadow:0 -8px 24px rgba(0,0,0,.3)}
.cr-pop button{display:flex;justify-content:space-between;width:100%;padding:11px 20px;border:0;background:none;color:#fff;font:500 15px inherit;text-align:left}
.cr-pop button i{font-style:normal;opacity:.55;font-size:13px}
.cr-pop button.on{background:rgba(255,255,255,.14)}
.cr-lift{position:absolute;inset:0;z-index:15;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;padding-top:var(--lpt,64px);box-sizing:border-box;gap:14px;background:rgba(0,0,0,.55);animation:crF .35s}.cr-lift.bye{animation:crB .32s forwards}.cr-lift.bye .cr-card{animation:crDn .32s cubic-bezier(.5,0,.8,.4) forwards}.cr-lift .cr-btns,.cr-lift .cr-ic{animation:crF .5s .25s backwards}
.cr-card{position:relative;width:var(--cs,270px);height:var(--cs,270px);transform-style:preserve-3d;transition:transform .6s cubic-bezier(.3,.7,.2,1);animation:crUp .55s cubic-bezier(.3,.7,.3,1)}
.cr-card.b{transform:rotateY(180deg)}
.cr-card.ed{transform:none;transition:none}
.cr-fc,.cr-bk{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;border-radius:3px;box-shadow:0 16px 36px rgba(0,0,0,.45)}
.cr-fc{background:#2a2a2e center/cover no-repeat}
.cr-bk{transform:rotateY(180deg);background:#f3efe6;color:#000;padding:18px 18px 14px;box-sizing:border-box;display:flex;flex-direction:column;text-align:left;}
.cr-card.ed .cr-fc{display:none}.cr-card.ed .cr-bk{transform:none}
.cr-bk small{font:12px/1.2 'Noteworthy','Bradley Hand','Segoe Print',cursive;opacity:.55}
.cr-bk b{font-size:12px;font-weight:600;opacity:.8;margin:4px 0 10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cr-bk p,.cr-bk textarea{background:repeating-linear-gradient(transparent 0 25px,rgba(0,0,0,.12) 25px 26px) local}.cr-bk p{flex:1;margin:0;font:16px/26px 'Noteworthy','Bradley Hand','Segoe Print',cursive;overflow:auto;white-space:pre-wrap}
.cr-bk p.no{opacity:.4}
.cr-bk textarea{flex:1;width:100%;border:0;resize:none;font:16px/26px 'Noteworthy','Bradley Hand','Segoe Print',cursive;color:#000;padding:0;outline:none}
.cr-btns{display:flex;gap:8px}
.cr-btns button{min-width:72px;padding:6px 14px;border-radius:5px;border:1px solid rgba(255,255,255,.6);background:none;color:#fff;font:500 13px inherit}
.cr-btns button.p{background:#fff;color:#000;border-color:#fff}
.cr-btns button.w{opacity:.6;border-color:rgba(255,255,255,.35)}
.cr-x{position:absolute;right:6px;top:6px;width:44px;height:44px;border:0;background:none;padding:0;display:grid;place-items:center}
.cr-x svg{width:26px;height:26px;stroke:#fff;stroke-width:2;fill:none}
.cr-hint{position:absolute;left:0;right:0;top:12px;text-align:center;font-size:11px;opacity:.5;pointer-events:none}
.cr-wrap:has(.cr-lift) .cr-n{opacity:0}
.cr-ic{display:flex;gap:10px}
.cr-ic button{width:52px;height:40px;display:grid;place-items:center;border-radius:5px;border:1px solid rgba(255,255,255,.55);background:rgba(0,0,0,.18);color:#fff;padding:0}
.cr-ic button.p{background:#fff;border-color:#fff;color:#000}
.cr-ic svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.cr-ask{display:flex;flex-direction:column;align-items:center;gap:10px;max-width:300px}
.cr-ask>span{font-size:14px;opacity:.85}
.cr-mv{display:flex;flex-wrap:wrap;justify-content:center;gap:6px}
.cr-mv button{padding:7px 12px;border-radius:5px;border:1px solid rgba(255,255,255,.5);background:rgba(0,0,0,.22);color:#fff;font:500 14px inherit}.cr-mv button.on{opacity:.45;pointer-events:none}.cr-to{font-size:22px;font-weight:600;margin:-2px 0 2px}

@keyframes crF{from{opacity:0}}
@keyframes crUp{0%{transform:translateY(var(--from,190px)) scale(.97)}60%{transform:translateY(-14px) scale(1.01)}100%{transform:none}}@keyframes crDn{80%{opacity:1}to{transform:translateY(var(--from,190px)) scale(.97);opacity:0}}@keyframes crB{to{background:rgba(0,0,0,0)}}
html.phone .al-vw:empty{display:none}
@media (orientation:landscape){html.phone .cr-wrap{display:grid;grid-template-columns:minmax(0,1fr) 118px;grid-template-rows:auto auto 1fr;align-items:start}html.phone .cr-wrap>.cr-stage{grid-column:1;grid-row:1/4}html.phone .cr-wrap>.cr-info{grid-column:2;grid-row:1;text-align:left;padding:16px 12px 0 0;min-height:0}html.phone .cr-wrap>.cr-info b{white-space:normal;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;font-size:14px;line-height:1.3}html.phone .cr-wrap>.cr-info i{white-space:normal;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;margin-top:6px}html.phone .cr-wrap>.cr-n{grid-column:2;grid-row:2;text-align:left;padding:12px 0 0}html.phone .cr-wrap>.cr-scr{display:none}} /* 형 12/17 '가로는 앨범이 너무 작음: 키우고 글자는 옆에, 조정 막대는 빼자' */
html.phone .crtab .al-bar.crow{position:relative;gap:0;padding:0!important;margin:0!important;background:none!important;align-items:flex-end}html.phone .crtab .al-bar.crow>.al-src{flex:1 1 auto;display:flex!important;gap:2px!important;padding:0!important;margin:0!important;background:none!important;border-radius:0!important;overflow:visible!important;box-shadow:none!important}html.phone .crtab .al-bar.crow .al-src button{flex:1 1 0!important;min-width:0;height:42px;margin:0!important;padding:0 4px!important;border-radius:9px 9px 0 0!important;background:#444!important;color:rgba(255,255,255,.55)!important;box-shadow:none!important;opacity:1!important}html.phone .crtab .al-bar.crow .al-src button[data-src=apple]{background:var(--crt-apple,#000)!important;color:var(--crtf-apple,#fff)!important} html.phone .crtab .al-bar.crow .al-src button[data-src=apple]:not(.on)>*{opacity:var(--crto-apple,.55)} html.phone .crtab .al-bar.crow .al-src button[data-src=roon]{background:var(--crt-roon,#000)!important;color:var(--crtf-roon,#fff)!important} html.phone .crtab .al-bar.crow .al-src button[data-src=roon]:not(.on)>*{opacity:var(--crto-roon,.55)} html.phone .crtab .al-bar.crow .al-src button[data-src=my]{background:var(--crt-my,#000)!important;color:var(--crtf-my,#fff)!important} html.phone .crtab .al-bar.crow .al-src button[data-src=my]:not(.on)>*{opacity:var(--crto-my,.55)} html.phone .crtab .al-bar.crow .al-src button[data-src=demo]{background:var(--crt-demo,#000)!important;color:var(--crtf-demo,#fff)!important} html.phone .crtab .al-bar.crow .al-src button[data-src=demo]:not(.on)>*{opacity:var(--crto-demo,.55)} html.phone .crtab .al-bar.crow .al-src button[data-src=picks]{background:var(--crt-picks,#000)!important;color:var(--crtf-picks,#fff)!important} html.phone .crtab .al-bar.crow .al-src button[data-src=picks]:not(.on)>*{opacity:var(--crto-picks,.55)} /* 형 12/18 '색상 에러': 색 탭 위 흐린 아이콘이 바탕색에 물들어 보였음 → 색 탭은 아이콘 100%, 검정(안 정함) 탭만 흐리게. 안 정한 탭도 회색 말고 검정 */ html.phone .crtab:has(.al-src button.on[data-src=picks]){--crbg:var(--crt-picks,#000);--crfg:var(--crtf-picks,#fff)} .cr-bgpop.pk{position:fixed;z-index:9999} .al-sh>.al-grab,.al-sh>.al-bar{flex-shrink:0!important} /* 형 12/18 'Explore만 칸이 살짝 다르고 닫기 네모도 달라': 목록이 길면 손잡이가 눌려 1px로 찌그러졌음 */ html.crlt-picks.phone .crtab:has(.al-src button.on[data-src=picks]) :is(.pk-k button,.pk-e button,.dk-hd,.dk-hd *,.dk-gr,.dk-tx *,.dk-n){color:#000!important} html.crlt-picks.phone .crtab:has(.al-src button.on[data-src=picks]) :is(.pk-e button,.pk-k button.on){border-color:currentColor!important} html.crlt-picks.phone .crtab:has(.al-src button.on[data-src=picks]) .pk-k{border-color:rgba(0,0,0,.15)!important} /* 형 12/18: 밝은 색 Explore = 글자 검정(투명도는 그대로) */ /* 형 12/18 '중간 색 고르니 옆 것도 같이 바뀜': Explore 칸은 상자가 아니라 색 설정 없음 → 앞 칸 색을 물려받지 않고 늘 검정 */ html.phone .crtab .al-bar.crow .al-src button.on{background:var(--crbg,#000)!important;color:var(--crfg,#fff)!important;transition:background .6s}html.phone .crtab .al-bar.crow .al-src button>span{display:none}html.phone .crtab .al-bar.crow .al-src svg.si{width:19px;height:19px}html.phone .crtab .al-bar.crow .al-src svg.rw{width:44px}html.phone .crtab .al-bar.crow>.al-vw{display:none!important}html.phone .crtab .al-bar.crow .al-src button:is([data-src=demo],[data-src=my],[data-src=picks]) svg.si{width:24px;height:24px}html.phone .crtab .al-bar.crow .al-src button[data-src=my] svg.si path{fill:currentColor;stroke:none} /* 형 12/17 '데모·내 앨범 아이콘 애플 로고만큼, 하트는 채워서' */
html.phone .crtab .al-fr.in{position:relative;margin:0!important;padding:8px 10px 0!important;background:var(--crbg,#000);color:var(--crfg,#fff);transition:background .6s;display:flex;justify-content:flex-end;gap:2px;border-radius:0}html.phone .crtab .al-fr.in>*{flex:none!important;width:36px!important;height:34px!important;max-width:none;padding:0!important;border:0!important;border-radius:5px;background-color:transparent}
html.phone .al-fr.in>.al-find{color:transparent;cursor:pointer;background:transparent url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-opacity='.85' stroke-width='1.8' stroke-linecap='round'%3E%3Ccircle cx='10.5' cy='10.5' r='6'/%3E%3Cpath d='M15 15l5 5'/%3E%3C/svg%3E") no-repeat center/19px}html.phone .al-fr.in>.al-find::placeholder{color:transparent}
html.phone .al-fr.in>.al-find:not(:placeholder-shown){box-shadow:inset 0 0 0 1px rgba(255,255,255,.5)}
html.phone .al-fr.in>.al-find:focus{position:absolute;left:10px;right:10px;top:8px;bottom:0;width:auto!important;z-index:4;padding:0 14px 0 40px!important;color:#fff;background-color:#2a2a2d;background-position:12px center}html.phone .al-fr.in>.al-find:focus::placeholder{color:rgba(255,255,255,.45)}
html.phone .al-fr.in>.al-sort{color:transparent;text-indent:-999px;background:transparent url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-opacity='.85' stroke-width='1.8' stroke-linecap='round'%3E%3Cpath d='M4 7h16M7 12h10M10 17h4'/%3E%3C/svg%3E") no-repeat center/19px}
html.phone .al-fr.in>.al-rl{width:36px!important}html.phone .crtab .cr-wrap{margin:0!important;border-radius:0 0 6px 6px}html.phone .crtab .al-list{background:var(--crbg,#000)!important;transition:background .6s;border-radius:0 0 6px 6px;margin-top:0!important}html.phone .crtab:has(.al-fr.in) .cr-wrap .cr-info{padding-top:6px}.st-ck:has(input:disabled){opacity:1} /* 형 12/17 '선택 안 한 것 너무 약해, 보여야 선택하지' */ /* 형 12/17 샘플: 위 칸은 폴더 탭(지금 칸 = 검정 판과 이어짐), 바로 아래 찾기·정렬 아이콘 */html.phone .al-fr.in>.al-rl svg{width:18px;height:18px} /* 형 12/17 '위 두 줄을 한 줄로, 아이콘으로 세련되게': 상자 모드 아이폰 — 칸 이름 글자 숨김, 찾기·정렬·새로고침은 아이콘(찾기는 누르면 줄 전체로 펼침) */
html.phone .al-list:has(.cr-wrap){display:block!important;padding:0!important;scroll-snap-type:none!important;perspective:none!important;overflow:hidden!important}html.phone .al-list:has(.cr-wrap)~.al-top{display:none!important}
`; document.head.appendChild(s); };
const CHEV = '<svg viewBox="0 0 10 10"><path d="M2 3.5l3 3 3-3"/></svg>';
const crTf = (d) => { /* d: 0 = 맨 앞, + = 뒤에 서 있는 판, - = 앞으로 넘긴 판 */
  if (d >= 0) { const k = Math.min(d, 9); return { t: 'translate3d(0,' + (-k * 10) + 'px,' + (-k * 30) + 'px) rotateX(' + (6 + k * 0.6) + 'deg)', o: d > 8 ? Math.max(0, 9 - d) : 1 }; }
  const k = -d, s = Math.min(k, 1), e = Math.max(0, k - 1), y = s * 150 + e * 4.4, z = s * 26 + e * 9; return { t: 'translate3d(0,' + y.toFixed(1) + 'px,' + z.toFixed(1) + 'px) rotateX(' + (6 - s * 3 - e * 0.25).toFixed(2) + 'deg)', o: k > 10 ? Math.max(0, 11 - k) : 1 }; }; /* 형 12/17 '밑 빠진 독처럼 사라지지 말고 겹겹이 10장쯤, 윗면은 그 음반 색': 넘긴 판은 앞쪽에 몇 px씩 계단으로 쌓여 앞판 위로 윗부분이 보임 */
const crPaint = () => { const st = document.querySelector('.cr-in'); if (!st) return; const L = crList(), have = new Map(); st.querySelectorAll('.cr-rec').forEach((n) => have.set(n.dataset.k, n));
  const lo = Math.max(0, Math.floor(crF) - 11), hi = Math.min(L.length - 1, Math.floor(crF) + 9), keep = new Set();
  for (let i = hi; i >= lo; i--) { const x = L[i]; if (crOpen && x.key === crOpen) continue; /* 형 12/17 '위로 꺼냈으면 아래 것은 없어져야': 꺼낸 판은 상자에서 뺌 */ keep.add(x.key); let n = have.get(x.key);
    if (!n) { n = document.createElement('div'); n.className = 'cr-rec'; n.dataset.k = x.key; n.dataset.i = i; const u = x.img ? 'url("' + x.img.replace(/"/g, '%22') + '")' : ''; if (u) n.style.setProperty('--cv', u); n.innerHTML = '<span class="cr-cv' + (u ? '' : ' no') + '"' + (u ? ' style=\'background-image:' + u.replace(/'/g, '%27') + '\'' : '') + '></span>'; const T0 = crTf(i - crF + (i >= crF ? 1.5 : -1)); n.style.transform = x.key === crBack ? 'translate3d(0,-60px,0) rotateX(6deg)' : T0.t; n.style.opacity = x.key === crBack ? 1 : 0; if (x.key === crBack) crBack = ''; st.appendChild(n); n.getBoundingClientRect(); }
    n.dataset.i = i; n.style.setProperty('--dk', String(i > crF ? Math.min(0.5, (i - crF) * 0.07) : 0)); /* 형 12/17 '그림자로 입체감': 뒤 판일수록 조금씩 어둡게 + 앞 판이 뒤 판에 그림자 */ const T = crTf(i - crF); n.style.transform = T.t; n.style.opacity = T.o; n.style.zIndex = String(i < crF - 0.5 ? 600 + i : 500 - Math.round((i - crF) * 10)); n.classList.toggle('out', i === Math.round(crF) && !!crOpen); n.classList.toggle('f', Math.round(crF) === i); n.classList.toggle('bk', T.o > 0.02 && (i === hi || crTf(i + 1 - crF).o <= 0.02) && !(L.length <= Math.floor(crF) + 9));   /* 보이는 판 중 맨 뒤 = 바탕 위라 그림자 없음 */ }
  { const N = L.length, ok = N > 0 && N <= Math.floor(crF) + 9; let n = have.get('__end'); /* 형 12/17 '다 넘기면 빈 화면 → 의미 있는 것': 상자 맨 뒤 칸막이 카드 (장르 스티커 색) */
    if (ok) { keep.add('__end'); if (!n) { n = document.createElement('div'); n.className = 'cr-rec cr-end'; n.dataset.k = '__end'; n.style.opacity = 0; st.appendChild(n); } n.dataset.i = N; n.innerHTML = '<div class="cr-ec" style="' + stkS(crG) + '"><span class="cr-et">' + esc(crG) + '</span><b>' + esc(crG) + '</b><small><i>' + N + '</i> <span>albums</span></small><div class="cr-eb"><button type="button" data-cr="rnd">Random pick</button><button type="button" data-cr="first">Back to first</button></div></div>'; n.getBoundingClientRect(); const T = crTf(N - crF); n.style.transform = T.t; n.style.opacity = T.o; n.style.zIndex = String(500 - Math.round((N - crF) * 10)); n.classList.toggle('f', Math.round(crF) >= N); } }
  have.forEach((n, k) => { if (!keep.has(k)) { if (k === crOpen) { n.remove(); return; } n.style.opacity = 0; setTimeout(() => n.remove(), 400); } });
  const x = L[Math.round(crF)], inf = document.querySelector('.cr-info'); if (inf) inf.innerHTML = x ? '<b>' + esc(x.title) + '</b><i>' + esc([x.comp && x.comp !== x.artist ? x.comp : '', x.artist].filter(Boolean).join(' · ')) + '</i>' : '';
  const sp = document.querySelector('.cr-scr span'); if (sp) sp.style.left = (L.length > 1 ? Math.min(1, crF / (L.length - 1)) * 100 : 50) + '%'; const cn = document.querySelector('.cr-n'), ct = L.length && Math.round(crF) < L.length ? (Math.round(crF) + 1) + '/' + L.length : ''; if (cn) cn.textContent = ct; const cc = document.querySelector('.cr-cnt'); if (cc) cc.textContent = ct; };
const crLiftH = () => { const x = crAll().find((y) => y.key === crOpen); if (!x) return ''; const u = x.img ? 'background-image:url(&quot;' + esc(x.img) + '&quot;)' : '';
  return '<div class="cr-lift"><button type="button" class="cr-x" data-cr="close" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button><div class="cr-card' + (crEdit ? ' ed' : crFlip ? ' b' : '') + '" data-cr="flip"><div class="cr-fc" style="' + u + '"></div><div class="cr-bk"><small>' + esc(fmtD(x.at)) + '</small><b>' + esc(x.title) + '</b>' + (crEdit ? '<textarea maxlength="600" placeholder="Write a note">' + esc(x.memo) + '</textarea>' : '<p' + (x.memo ? '' : ' class="no"') + '>' + (x.memo ? esc(x.memo) : 'No note yet.') + '</p>') + '</div></div>'
    + crBtnsH(x) + '</div>'; };
const IC = { play: '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="none"/></svg>', note: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>', move: '<svg viewBox="0 0 24 24"><path d="M3 7.5h7l2 2h9v9.5H3z"/><path d="M10 14.5h6M13.5 12l2.5 2.5-2.5 2.5"/></svg>', del: '<svg viewBox="0 0 24 24"><path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5"/></svg>' };
const crBtnsH = (x) => { if (CS !== 'my') { const on = !!findE(toMy(x)); return '<div class="cr-ic"><button type="button" class="p" data-cr="play" aria-label="Play">' + IC.play + '</button><button type="button" data-cr="keep" class="kp' + (on ? ' on' : '') + '">' + HEART + '<span>' + (on ? 'In My Albums' : 'Add to My Albums') + '</span></button></div>'; /* 형 12/17 '하트가 무슨 뜻?': 글자 같이 */ } if (crEdit) return '<div class="cr-btns"><button type="button" class="p" data-cr="save">Save</button><button type="button" data-cr="cancel">Cancel</button></div>';
  if (crMode === 'del') return '<div class="cr-ask"><span>Remove this album?</span><div class="cr-btns"><button type="button" class="p" data-cr="delok">Remove</button><button type="button" data-cr="back">Cancel</button></div></div>';
  if (crMode.startsWith('to:')) { const f = crMode.slice(3); return '<div class="cr-ask"><span>Move this album here?</span><b class="cr-to">' + esc(f) + '</b><div class="cr-btns"><button type="button" class="p" data-cr="took" data-f="' + esc(f) + '">Move</button><button type="button" data-cr="move">Cancel</button></div></div>'; } /* 형 12/17 '어디로 옮기는지 한 번 더 물어봐야': 수백 장이면 잘못 옮긴 것 찾기 힘듦 */
  if (crMode === 'move') { const F = fl(x); return '<div class="cr-ask"><span>Move to</span><div class="cr-mv">' + VIS().map((f) => '<button type="button" data-cr="to" data-f="' + esc(f) + '"' + (f === F ? ' class="on"' : '') + '>' + esc(f) + '</button>').join('') + '</div><div class="cr-btns"><button type="button" data-cr="back">Cancel</button></div></div>'; }
  return '<div class="cr-ic"><button type="button" class="p" data-cr="play" aria-label="Play">' + IC.play + '</button><button type="button" data-cr="note" aria-label="Note">' + IC.note + '</button><button type="button" data-cr="move" aria-label="Move to">' + IC.move + '</button><button type="button" data-cr="del" aria-label="Remove">' + IC.del + '</button></div>'; }; /* 형 12/17 '아이콘으로: 재생 · 메모 · 이동(다른 장르로) · 삭제, 삭제는 한 번 더 물어보기' */
const crPopH = () => { const { n, G } = crGroups(); return '<div class="cr-pop" data-cr="popx"><div>' + [[ALLG, n]].concat(FLOORS.filter((f) => G[f]).map((f) => [f, G[f]])).map(([f, c]) => '<button type="button" data-cr="g" data-g="' + esc(f) + '"' + (f === crG ? ' class="on"' : '') + '><span><s style="' + stkS(f) + '"></s>' + esc(f) + '</span><i>' + c + '</i></button>').join('') + '</div></div>'; };
const crFit = () => { const st = document.querySelector('.cr-stage'), li = st && st.closest('.al-list'); if (!st || !li) return; st.style.height = ''; /* 전에 잰 높이를 지우고 다시 (돌린 뒤 작은 채로 남던 것) */ const w = st.closest('.cr-wrap'), lb = li.getBoundingClientRect(), sb = st.getBoundingClientRect(), below = w.getBoundingClientRect().bottom - sb.bottom, vb = Math.min(lb.bottom, innerHeight); const h = Math.round(Math.max(160, Math.min(560, vb - sb.top - below - 6))); let k = Math.min(1, h / 400, st.clientWidth / 348), hh = h; if (document.documentElement.classList.contains('phone') && innerWidth > innerHeight) { const room = Math.round(vb - sb.top - 6); k = Math.min(1, k * 1.5, st.clientWidth / 348, room / 400); hh = Math.max(h, Math.min(room, Math.round(k * 400))); }   /* 형 12/18 '보관함 앨범 사이즈 1.5배': 가로 폰은 상자 1.5배 — 폭·남은 높이 안에서만, 모자라면 아래 빈 곳까지 무대를 늘림 */ st.style.height = hh + 'px'; st.style.setProperty('--crk', String(k)); const H = Math.min(w.getBoundingClientRect().height, vb - w.getBoundingClientRect().top), lpt = H < 460 ? 46 : 64; w.style.setProperty('--lpt', lpt + 'px'); w.style.setProperty('--cs', Math.round(Math.max(130, Math.min(270, H - lpt - 16 - 40 - 14))) + 'px'); }; /* 형 12/17 가로: 꺼낸 판·단추도 남은 높이에 맞춤 */ /* 형 12/17 Apple Music 칸(검색 줄 있음)에서 상자 아래가 잘림: 남은 높이에 맞춰 무대 높이, 너무 낮으면 상자 전체를 줄임 */
try { crCss(); } catch (e) {} /* 윗줄 한 줄 CSS가 상자 없을 때(로그인 전 등)도 먹게 */
{ const re = () => [60, 350, 900].forEach((t) => setTimeout(() => { crFit(); crPaint(); }, t)); addEventListener('resize', re); addEventListener('orientationchange', re); } /* 형 12/17 '가로 갔다 오면 위치가 바뀜': 돌린 뒤 높이가 늦게 바뀌어서 몇 번 다시 잼 */
/* 형 12/18 '스트리밍별로 구분하고 싶어할 수도': 상자 바탕색 고르기 — 칸(Apple·Roon·내 앨범)마다 따로 저장, 기본 검정. 되돌리려면 CRBG~crBgSet 줄과 crBody 의 cr-bgb·style, 클릭의 bgpop/bgx/bg 지우기 */ const CRBG = [['#000000', 'Black'], ['#ff0000', 'Red'], ['#ff7d00', 'Orange'], ['#26cf1e', 'Green'], ['#0096ff', 'Blue'], ['#2700b9', 'Navy'], ['#cf00b3', 'Pink']];   /* 형 12/18 '약한 색 쓰지 말자, 우리 지정 컬러로': 메인 7색 그대로·같은 순서 (listen.js MONO_HEX), 크림 뺌 → 글자는 늘 흰색 */ let crBgPk = false; const crBgK = () => 'apCrBg_' + (crBgPk ? 'picks' : CS);   /* 형 12/18 '디스커버리도 색': Explore 칸 색 창이면 picks 저장 */ const crBgC = () => { try { const v = localStorage.getItem(crBgK()); return CRBG.some((x) => x[0] === v) ? v : '#000000'; } catch (e) { return '#000000'; } }; const crLt = (c) => (0.299 * parseInt(c.slice(1, 3), 16) + 0.587 * parseInt(c.slice(3, 5), 16) + 0.114 * parseInt(c.slice(5, 7), 16)) >= 150; const crBgPopH = () => { const c = crBgC(); return '<div class="cr-pop cr-bgpop" data-cr="bgx"><div class="cr-bgs">' + CRBG.map(([v, n]) => '<button type="button" data-cr="bg" data-c="' + v + '" aria-label="' + n + '" title="' + n + '" style="--c:' + v + '"' + (v === c ? ' class="on"' : '') + '></button>').join('') + '</div></div>'; }; const crVars = (v) => { const r = document.documentElement.style; r.setProperty('--crbg', v); r.setProperty('--crfg', crLt(v) ? '#000' : '#fff'); ['apple', 'roon', 'my', 'demo', 'picks'].forEach((k) => { let c = null; try { c = localStorage.getItem('apCrBg_' + k); } catch (e) {} if (c && c !== '#000000' && CRBG.some((x) => x[0] === c)) { r.setProperty('--crt-' + k, c); r.setProperty('--crtf-' + k, crLt(c) ? '#000' : '#fff'); r.setProperty('--crto-' + k, '1'); document.documentElement.classList.toggle('crlt-' + k, crLt(c)); } else { document.documentElement.classList.remove('crlt-' + k); r.removeProperty('--crt-' + k); r.removeProperty('--crtf-' + k); r.removeProperty('--crto-' + k); } }); };   /* 형 12/18 '선택 안 된 카드는 회색 말고 세팅한 색으로': 탭마다 그 칸 색 (안 정했거나 검정이면 예전 회색) */   /* 형 12/18 '위 카테고리 칸과 배경이 같이': 고른 탭·아이콘 줄·목록 판도 같은 색 */ { let ht = 0, hx = 0, hy = 0, eat = false; const stop = () => { if (ht) { clearTimeout(ht); ht = 0; } };
  document.addEventListener('pointerdown', (e) => { stop(); if (e.target.closest && !e.target.closest('.cr-bgpop') && e.target.closest('.crtab .al-list') && (document.querySelector('.crtab .al-src button.on') || {}).dataset?.src === 'picks' && !e.target.closest('[data-pk],button,a,input,select,textarea,img,.al-row')) { hx = e.clientX; hy = e.clientY; ht = setTimeout(() => { ht = 0; eat = true; crCss(); crBgPk = true; if (!document.querySelector('.cr-bgpop.pk')) { document.body.insertAdjacentHTML('beforeend', crBgPopH()); const o = document.body.lastElementChild; o.classList.add('pk'); o.addEventListener('click', (ev) => { ev.stopPropagation(); const b = ev.target.closest('[data-cr="bg"]'); if (b) crBgSet(b.dataset.c); if (b || ev.target === o) { o.remove(); crBgPk = false; } }); } try { navigator.vibrate && navigator.vibrate(10); } catch (x) {} }, 600); return; }   /* Explore 칸: 목록 빈 곳 꾸욱 = 색 창 */ const w = e.target.closest && e.target.closest('.cr-wrap'); if (!w || e.target.closest('.cr-rec,.cr-lab,button,.cr-scr,.cr-pop,.cr-lift,.cr-card,input,textarea,select')) return; hx = e.clientX; hy = e.clientY; ht = setTimeout(() => { ht = 0; eat = true; if (!w.querySelector('.cr-bgpop')) w.insertAdjacentHTML('beforeend', crBgPopH()); try { navigator.vibrate && navigator.vibrate(10); } catch (x) {} }, 600); }, true);
  document.addEventListener('pointermove', (e) => { if (ht && Math.hypot(e.clientX - hx, e.clientY - hy) > 10) stop(); }, true);
  ['pointerup', 'pointercancel'].forEach((t) => document.addEventListener(t, stop, true));
  document.addEventListener('click', (e) => { if (eat) { eat = false; if (e.target.closest && (e.target.closest('.cr-wrap') || e.target.closest('.crtab .al-list')) && !e.target.closest('.cr-bgpop')) { e.stopPropagation(); e.preventDefault(); } } }, true);
  document.addEventListener('contextmenu', (e) => { if (e.target.closest && e.target.closest('.cr-wrap')) e.preventDefault(); }, true); }   /* 상자 바탕 꾸욱(0.6초, 손가락 그대로) = 바탕색 창 — 판·라벨·단추 위는 제외 */
setTimeout(() => { try { crVars(crBgC()); } catch (e) {} }, 0);   /* 처음부터 Explore 칸을 열어도 칸 색이 보이게 */ const crBgSet = (v) => { try { localStorage.setItem(crBgK(), v); } catch (e) {} crVars(v); const w = document.querySelector('.cr-wrap'); if (!w) return; w.style.background = v; w.classList.toggle('cr-lt', crLt(v)); const b = w.querySelector('.cr-bgb'); if (b) b.style.setProperty('--c', v); };
const crBody = () => { crCss(); const L = crAll(); crVars(crBgC()); if (!L.length) return CS !== 'my' ? '' : '<p class="al-note my-empty">Tap ♡ while listening to keep an album here.</p>'; crFix();
  setTimeout(() => { crFit(); crPaint(); }, 0); const n = crList().length;
  const bgc = crBgC(); crVars(bgc); return '<div class="cr-wrap' + (crLt(bgc) ? ' cr-lt' : '') + '" style="background:' + bgc + '"><button type="button" class="cr-bgb" data-cr="bgpop" aria-label="Background" style="--c:' + bgc + '"></button><div class="cr-info"></div><div class="cr-stage"><div class="cr-in"><i class="cr-sd l"></i><i class="cr-sd r"></i></div><div class="cr-box"><span class="cr-src">' + ({ my: 'My Albums', apple: 'Apple Music', roon: 'Roon', demo: 'Demo' }[CS] || '') + '</span><span class="cr-cnt"></span><button type="button" class="cr-lab" data-cr="pop" style="' + stkS(crG) + '">' + esc(crG) + ' <i>' + n + '</i>' + CHEV + '</button></div></div><span class="cr-n"></span>' /* 형 12/17 '곡목 타이틀 위로, 아래에 숫자' */ + (n > 1 ? '<div class="cr-scr"><span></span></div>' : '') + (crOpen ? crLiftH() : '') + (crPop ? crPopH() : '') + '</div>'; };
const crRe = () => { const w = document.querySelector('.cr-wrap'); if (!w) return; const t = document.createElement('div'); t.innerHTML = crBody(); const nw = t.firstElementChild; if (nw) w.replaceWith(nw); else w.outerHTML = t.innerHTML; const ta = document.querySelector('.cr-bk textarea'); if (ta) { ta.addEventListener('keydown', (e) => e.stopPropagation()); setTimeout(() => ta.focus(), 50); } };
const crLiftRe = (bye) => { const w = document.querySelector('.cr-wrap'); if (!w) return; const old = w.querySelector('.cr-lift');
  const put = () => { if (old && old.isConnected) old.remove(); if (crOpen) { w.insertAdjacentHTML('beforeend', crLiftH()); { const c = w.querySelector('.cr-card'), f = w.querySelector('.cr-rec.f .cr-cv'); if (c && f) w.querySelector('.cr-lift').style.setProperty('--from', Math.round(f.getBoundingClientRect().top - c.getBoundingClientRect().top) + 'px'); } /* 상자 속 그 판 자리에서 위로 뽑혀 올라옴 */ if (old) { const c = w.querySelector('.cr-lift'); c.style.animation = 'none'; const cd = c.querySelector('.cr-card'); if (cd) cd.style.animation = 'none'; } const ta = w.querySelector('.cr-bk textarea'); if (ta) { ta.addEventListener('keydown', (e) => e.stopPropagation()); setTimeout(() => ta.focus(), 50); } } crPaint(); };
  if (bye && old) { old.classList.add('bye'); setTimeout(put, 320); crPaintSoon(); } else put(); };
const crBtnRe = () => { const w = document.querySelector('.cr-lift'), x = crAll().find((y) => y.key === crOpen); if (!w || !x) return; const o = w.querySelector('.cr-ic,.cr-ask,.cr-btns'); if (o) o.outerHTML = crBtnsH(x); };
const crPaintSoon = () => setTimeout(crPaint, 290); /* 꺼낸 판이 상자로 다 내려온 뒤 제자리에 */
const crPopRe = () => { const w = document.querySelector('.cr-wrap'); if (!w) return; const o = w.querySelector('.cr-pop'); if (o) o.remove(); if (crPop) w.insertAdjacentHTML('beforeend', crPopH()); };
const crGo = (i) => { const n = crList().length; crI = Math.max(0, Math.min(n, Math.round(i))); crF = crI; crPaint(); };
let crNo = 0;
const crTap = (e, redraw, play) => { if (e.target.closest('.cr-hid')) return false; if (Date.now() - crNo < 350) return true; const a = e.target.closest('[data-cr]'), rec = e.target.closest('.cr-rec');
  if (a) { const k = a.dataset.cr, L = CS === 'my' ? load() : crAll(), x = L.find((y) => y.key === crOpen);
    if (CS !== 'my' && x && (k === 'play' || k === 'keep' || k === 'flip')) { if (k === 'play') { const w = document.querySelector('.cr-wrap'), h = document.createElement('div'); h.className = 'cr-hid'; h.hidden = true; h.innerHTML = '<button type="button" class="al-row" ' + x.sel + '></button>'; w.appendChild(h); h.firstChild.click(); } else if (k === 'keep') { const y = toMy(x), o = findE(y); if (o) { remove(o.key); toast('Removed from My Albums'); } else { add(y); toast('Saved to My Albums'); } paint(); crBtnRe(); } return true; } /* 다른 칸: 재생은 그 칸의 원래 길로 (숨은 줄을 눌러 줌) */
    if (k === 'bgpop') { const w = document.querySelector('.cr-wrap'); if (w && !w.querySelector('.cr-bgpop')) w.insertAdjacentHTML('beforeend', crBgPopH()); } else if (k === 'bgx') { if (e.target === a) a.remove(); } else if (k === 'bg') { crBgSet(a.dataset.c); const o = document.querySelector('.cr-bgpop'); if (o) o.remove(); } else if (k === 'pop') { crPop = true; crPopRe(); } else if (k === 'popx') { if (e.target === a) { crPop = false; crPopRe(); } }
    else if (k === 'g') { crG = a.dataset.g; try { localStorage.setItem(crKeyG(), crG); } catch (er) {} crI = 0; crF = 0; crPop = false; crRe(); }
    else if (k === 'close') { crBack = crOpen; crOpen = ''; crFlip = false; crEdit = false; crMode = ''; crLiftRe(true); }
    else if (k === 'flip') { if (!crEdit && CS === 'my') { crFlip = !crFlip; a.classList.toggle('b', crFlip); } }
    else if (k === 'note') { crEdit = true; crMode = ''; crLiftRe(); } /* 메모 = 바로 뒷면에 쓰기 (뒤집어 보기는 판을 누름) */
    else if (k === 'move' || k === 'del') { crMode = k; crBtnRe(); } else if (k === 'back') { crMode = ''; crBtnRe(); }
    else if (k === 'to' && x) { if (a.dataset.f !== fl(x)) { crMode = 'to:' + a.dataset.f; crBtnRe(); } }
    else if (k === 'took' && x) { const f = a.dataset.f; if (f !== fl(x)) { x.f = f; save(L); crOpen = ''; crMode = ''; crFlip = false; toast('Moved'); crRe(); } else { crMode = ''; crBtnRe(); } }
    else if (k === 'delok' && x) { remove(x.key); crOpen = ''; crMode = ''; crFlip = false; paint(); toast('Removed from My Albums'); crRe(); }
    else if (k === 'first') { crGo(0); }
    else if (k === 'rnd') { const n = crList().length; if (n) { const i = Math.floor(Math.random() * n); crGo(i); setTimeout(() => { const L2 = crList(); if (!L2[i]) return; crOpen = L2[i].key; crFlip = false; crEdit = false; crMode = ''; crLiftRe(); }, 420); } }
    else if (k === 'cancel') { crEdit = false; crLiftRe(); }
    else if (k === 'save' && x) { const t = document.querySelector('.cr-bk textarea'); x.memo = t ? t.value.trim() : x.memo; save(L); crEdit = false; crFlip = true; crLiftRe(); }

    else if (k === 'play' && x) { let p = ''; try { p = localStorage.getItem('apLast') || ''; } catch (er) {} const y = srcs(x).find((z) => z.s === p) || x; play(Object.assign({}, x, { s: y.s, id: y.id, u: y.u, b: y.b })); }
    return true; }
  if (rec && rec.classList.contains('cr-end')) { if (Math.round(crF) < +rec.dataset.i) crGo(+rec.dataset.i); return true; }
  if (rec) { const i = +rec.dataset.i; if (i === Math.round(crF)) { crOpen = rec.dataset.k; crFlip = false; crEdit = false; crMode = ''; crLiftRe(); } else crGo(i); return true; }
  if (e.target.closest('.cr-wrap')) return true; return false; };
/* 끌기: 위아래(또는 옆으로) 밀면 판이 한 장씩 앞으로 넘어감, 손을 떼면 가까운 판에서 멈춤 */
(() => { let g = null; const S = 70;
  const pt = (e) => (e.touches ? e.touches[0] : e);
  const down = (e) => { const st = e.target.closest && e.target.closest('.cr-stage'), sc = e.target.closest && e.target.closest('.cr-scr'); if (!st && !sc) return; if (e.target.closest('.cr-lab')) return; const p = pt(e); g = { x: p.clientX, y: p.clientY, f0: crF, sc, mv: false }; if (sc) { g.mv = true; scr(p); } };
  const scr = (p) => { const b = g.sc.getBoundingClientRect(), n = crList().length; crF = Math.max(0, Math.min(n - 1, (p.clientX - b.left) / b.width * (n - 1))); document.querySelector('.cr-wrap').classList.add('drag'); crPaint(); };
  const move = (e) => { if (!g) return; const p = pt(e); if (g.sc) { e.preventDefault(); scr(p); return; } const dx = p.clientX - g.x, dy = p.clientY - g.y; if (!g.mv && Math.abs(dx) + Math.abs(dy) < 6) return; g.mv = true; e.preventDefault(); const d = Math.abs(dy) >= Math.abs(dx) ? dy : -dx, n = crList().length; crF = Math.max(-0.35, Math.min(n + 0.35, g.f0 + d / S)); const w = document.querySelector('.cr-wrap'); if (w) w.classList.add('drag'); crPaint(); };
  const up = () => { if (!g) return; const w = document.querySelector('.cr-wrap'); if (w) w.classList.remove('drag'); if (g.mv) { crNo = Date.now(); crGo(g.sc ? crF : crF + (crF - g.f0 > 0.15 ? 0.35 : crF - g.f0 < -0.15 ? -0.35 : 0)); } g = null; };
  document.addEventListener('touchstart', down, { passive: true }); document.addEventListener('touchmove', move, { passive: false }); document.addEventListener('touchend', up); document.addEventListener('touchcancel', up);
  document.addEventListener('mousedown', (e) => { if (e.button === 0) down(e); }); document.addEventListener('mousemove', move); document.addEventListener('mouseup', up);
  document.addEventListener('wheel', (e) => { if (!e.target.closest || !e.target.closest('.cr-stage')) return; e.preventDefault(); clearTimeout(g && g.wt); const n = crList().length; crF = Math.max(0, Math.min(n, crF + (e.deltaY || e.deltaX) / 120)); crPaint(); clearTimeout(crTap.wt); crTap.wt = setTimeout(() => crGo(crF), 160); }, { passive: false });
})();
const toMy = (x) => Object.assign({ key: x.my.s + ':' + (x.my.id || (x.title + '|' + x.artist).toLowerCase()), title: x.title, artist: x.artist, comp: '', year: '', img: x.img, g: x.g || '', memo: '', at: Date.now() }, x.my);
const crUse = (s, X) => { if (s !== CS) { crSt[CS] = { g: crG, i: crI }; CS = s; const t = crSt[s] || { g: (() => { try { return localStorage.getItem(crKeyG()) || ''; } catch (e) { return ''; } })(), i: 0 }; crG = t.g; crI = t.i; crF = crI; crOpen = ''; crPop = false; crMode = ''; crFlip = false; crEdit = false; } if (X) { X.forEach((x) => { if (!x.f) x.f = fl0({ g: x.g, comp: '', title: x.title, artist: x.artist }); }); CX = X; } };
{ const b0 = window.apMy.body, t0 = window.apMy.tap; window.apMy.body = () => (crOn() ? (crUse('my'), crBody()) : b0()); window.apMy.tap = (e, r, p) => (crOn() ? (crUse('my'), crTap(e, r, p)) : t0(e, r, p)); window.apMy.crate = crOn;
  window.apMy.crateOf = (s, X) => { crUse(s, X); return X.length ? crBody() : ''; }; window.apMy.ctap = (s, e) => (crOn() && CS === s && e.target.closest && e.target.closest('.cr-wrap') ? crTap(e, () => {}, null) : false); }
