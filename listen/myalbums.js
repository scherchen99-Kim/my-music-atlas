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
