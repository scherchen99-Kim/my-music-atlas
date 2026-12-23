/* 내 앨범 맞추기 (형 2026-12-19 '아이폰과 맥이 저절로 맞춰지게'): 가입 없이 짧은 코드로 기기를 묶고, 내 앨범 목록을 서로 같게.
   - 목록은 이 기기에서 잠가(AES-GCM) 보냄. 열쇠(apSync.k)는 묶인 기기에만 있고 서버(connect/sync)는 내용을 못 봄.
   - 합치기: 지난번 맞춘 모습(apSyncBase)과 견줘 어느 쪽이 더하고 지우고 고쳤는지 앎. 같은 앨범을 양쪽에서 고치면 메모는 둘 다 남김.
   - 맞추는 때: 켤 때 · 화면으로 돌아올 때 · 찜/메모가 바뀐 뒤 1.5초 · 보는 동안 5분마다.
   되돌리려면 myalbums.js 의 import './sync.js' 와 settings.js 의 syncH 줄 지우기 */
const K = 'apMyAlbums', SK = 'apSync', BK = 'apSyncBase', C = globalThis.crypto && crypto.subtle, te = new TextEncoder(), td = new TextDecoder();
const URL0 = (() => { try { const u = localStorage.getItem('apSyncUrl'); if (u && location.hostname === 'localhost') return u; } catch (e) {} return 'https://analog-play-sync.classicalatlas.workers.dev'; })();
const get = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }, put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); }, un64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const hex = (u) => [...u].map((x) => x.toString(16).padStart(2, '0')).join('');
const pipe = async (u, T) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(T)).arrayBuffer());
const aes = (raw) => C.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
const lock = async (key, text) => { let u = te.encode(text), f = 0; if (globalThis.CompressionStream) { u = await pipe(u, new CompressionStream('gzip')); f = 1; } const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await C.encrypt({ name: 'AES-GCM', iv }, key, u)), o = new Uint8Array(13 + c.length); o[0] = f; o.set(iv, 1); o.set(c, 13); return b64(o); };
const unlock = async (key, s) => { const o = un64(s); let u = new Uint8Array(await C.decrypt({ name: 'AES-GCM', iv: o.subarray(1, 13) }, key, o.subarray(13))); if (o[0] === 1) u = await pipe(u, new DecompressionStream('gzip')); return td.decode(u); };
const derive = async (sec) => { const k = await C.importKey('raw', sec, 'HKDF', false, ['deriveBits']), b = (i) => C.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: te.encode('analogplay-sync-1'), info: te.encode(i) }, k, 256).then((x) => new Uint8Array(x)); return { id: hex(await b('id')), key: await aes(await b('key')) }; };
const ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', clean = (s) => String(s || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
const codeKey = async (code) => { const k = await C.importKey('raw', te.encode(code), 'PBKDF2', false, ['deriveBits']), b = new Uint8Array(await C.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('analogplay-pair-1'), iterations: 200000 }, k, 512)); return { id: hex(b.subarray(0, 32)), key: await aes(b.subarray(32)) }; };
const call = async (path, method, body) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 15000); try { const r = await fetch(URL0 + path, { method, cache: 'no-store', signal: c.signal, ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) }); return { s: r.status, j: await r.json().catch(() => ({})) }; } finally { clearTimeout(t); } };

/* 한 앨범의 지문: 칸 순서와 상관없이 */
const canon = (v) => (Array.isArray(v) ? '[' + v.map(canon).join() + ']' : v && typeof v === 'object' ? '{' + Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => JSON.stringify(k) + ':' + canon(v[k])).join() + '}' : JSON.stringify(v));
const hash = (x) => { const s = canon(x); let a = 0x811c9dc5, b = 5381; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = (Math.imul(b, 33) + c) | 0; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
const keys = (x) => [x.key].concat((x.also || []).map((y) => y && y.key)).filter(Boolean);
const both = (l, r) => { const o = Object.assign({}, l, r), S = new Map(); [r, l].forEach((x) => [{ s: x.s, id: x.id, u: x.u, b: x.b, key: x.key }].concat(x.also || []).forEach((y) => { if (y && y.key && y.key !== o.key && !S.has(y.key)) S.set(y.key, y); })); if (S.size) o.also = [...S.values()]; const a = (l.memo || '').trim(), b = (r.memo || '').trim(); o.memo = (!a || b.includes(a) ? b : !b || a.includes(b) ? a : b + '\n' + a).slice(0, 1200); return o; };
/* L 이 기기 · R 서버 · B 지난번 맞춘 모습 {h:{열쇠:지문}, o:[순서]} */
export const merge3 = (L, R, B) => { let H = (B && B.h) || {}; if (!L.length && Object.keys(H).length > 3) H = {}; /* 이 기기 저장소가 통째로 비워진 경우(브라우저가 지움): 지운 걸로 보지 않고 되살림 */
  const at = new Map(); R.forEach((r) => keys(r).forEach((k) => { if (!at.has(k)) at.set(k, r); })); const used = new Set(), out = new Map();
  for (const l of L) { let r = null; for (const k of keys(l)) if (at.has(k) && !used.has(at.get(k))) { r = at.get(k); break; } const hl = hash(l);
    if (r) { used.add(r); const hr = hash(r); out.set(r.key, hl === hr ? l : l.key === r.key && H[l.key] === hl ? r : l.key === r.key && H[r.key] === hr ? l : both(l, r)); }
    else if (H[l.key] !== hl) out.set(l.key, l); }
  for (const r of R) if (!used.has(r) && H[r.key] !== hash(r) && !out.has(r.key)) out.set(r.key, r);
  const lo = L.map((x) => x.key), bo = ((B && B.o) || []), same = bo.length && lo.filter((k) => bo.includes(k)).join('|') === bo.filter((k) => lo.includes(k)).join('|'), ord = same || !bo.length ? R.map((x) => x.key) : lo, seen = new Set(), res = [];
  ord.forEach((k) => { if (out.has(k) && !seen.has(k)) { seen.add(k); res.push(out.get(k)); } }); const rest = [...out.values()].filter((x) => !seen.has(x.key)).sort((a, b) => (b.at || 0) - (a.at || 0)); return dedupe(rest.concat(res)); };
/* 형 12/22 '겹치면 35장?': 한쪽은 Apple, 한쪽은 Roon으로 담은 같은 앨범(이름·연주자 같음)도 한 칸으로 — 앞 칸을 남기고 다른 쪽은 also 로 */
const ntt = (t) => String(t || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[\(\[][^\)\]]*[\)\]]/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const dedupe = (M) => { const seen = new Map(), out = []; for (const x of M) { const t = ntt(x.title); if (!t) { out.push(x); continue; } const k = t + '|' + ntt(x.artist), i = seen.get(k); if (i == null) { seen.set(k, out.length); out.push(x); } else out[i] = both(x, out[i]); } return out; };
const base = (L) => { const h = {}; L.forEach((x) => { h[x.key] = hash(x); }); return { h, o: L.map((x) => x.key) }; };

const st = { busy: false, err: '', t: 0, joined: false }; const tell = () => dispatchEvent(new CustomEvent('apsync'));
let dK = null, dR = null, again = false;
const der = async () => { const s = get(SK); if (!s) return null; if (dK !== s.k) { dR = await derive(un64(s.k)); dK = s.k; } return dR; };
const run1 = async (force) => { const d = await der(); if (!d) return false; let q = await call('/s/' + d.id, 'GET'), mine = get(SK); if (!mine) return false;
  for (let i = 0; i < 5; i++) { let v = 0, R = [];
    if (q.s === 200 || (q.s === 409 && q.j.d)) { v = q.j.v; R = JSON.parse(await unlock(d.key, q.j.d)); } else if (q.s === 404 || (q.s === 409 && q.j.v === 0)) { if (mine.v > 0) { localStorage.removeItem(SK); localStorage.removeItem(BK); st.joined = false; st.err = 'gone'; return false; } } else throw new Error('net');
    if (!Array.isArray(R)) throw new Error('bad'); const cur0 = get(SK); if (!cur0 || cur0.k !== mine.k) return false; /* 그사이 껐음 */
    if (mine.v > 0 && v > mine.v) st.joined = true;
    const raw = localStorage.getItem(K) || '[]'; let L = []; try { L = JSON.parse(raw); if (!Array.isArray(L)) L = []; } catch (e) {} L = L.filter((x) => x && x.key); const LO = L.filter((x) => x.mf); L = L.filter((x) => !x.mf); /* 한 번에 넣은 내 파일은 이 기기에만 (다른 기기엔 그 파일이 없음) */
    const M = merge3(L, R, get(BK)), ms = JSON.stringify(M); if (canon(M) !== canon(L)) { localStorage.setItem(K, LO.length ? JSON.stringify(M.concat(LO)) : ms); dispatchEvent(new CustomEvent('apmysync')); }
    if (!force && q.s === 200 && canon(M) === canon(R)) { put(BK, base(M)); put(SK, Object.assign(mine, { v })); return true; }
    const w = await call('/s/' + d.id, 'PUT', { v, d: await lock(d.key, ms) }); if (!get(SK)) return false;
    if (w.s === 200) { put(BK, base(M)); mine.v = w.j.v; put(SK, mine); return true; } if (w.s !== 409) throw new Error(w.s === 413 ? 'big' : 'net'); q = w; }
  throw new Error('net'); };
const run = async (force) => { if (!C || !get(SK)) return false; if (st.busy) { again = true; return false; } st.busy = true; st.err = ''; tell(); let ok = false; const go = () => run1(force);
  try { ok = await (navigator.locks ? navigator.locks.request('apsync', go) : go()); if (ok) st.t = Date.now(); } catch (e) { st.err = e && e.message === 'big' ? 'big' : 'net'; } st.busy = false; tell(); if (again) { again = false; soon(); } return ok; };
let tm = 0; const soon = () => { clearTimeout(tm); tm = setTimeout(() => run(), 1500); };
const wait = async () => { for (let i = 0; i < 80 && st.busy; i++) await new Promise((r) => setTimeout(r, 200)); };

const LIVE = true; /* 형 12/22 Apple로 로그인: 서버(analog-play-sync) 켜짐, 웹 Services ID app.analogplay.web 등록 완료 */ /* 형 12/22: 아이폰 앱은 Apple로 로그인 바로 됨, 웹은 Services ID 설정 뒤 켬 */   /* 맞추기 서버를 아직 안 올림 → 공개 사이트·앱(앱은 127.0.0.1:48800)에선 메뉴를 숨김, 작업용 8800에서만 보임. 서버를 올리면 true로 */
/* 형 12/22 '일반인은 코드 어렵다 → Apple로 로그인': Apple 확인표(id_token)를 서버에 보내 그 계정 전용 열쇠를 받음. 같은 계정이면 어느 기기든 같은 열쇠 = 같은 목록 */
const APPLEJS = 'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js'; let aj = null;
const appleLoad = () => aj || (aj = new Promise((ok, no) => { if (window.AppleID) return ok(); const s = document.createElement('script'); s.src = APPLEJS; s.onload = () => ok(); s.onerror = () => { aj = null; no(new Error('net')); }; document.head.appendChild(s); }));
const appleTok = () => new Promise((ok, no) => { if (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.apApple) { window.__apAppleTok = (t, e) => { window.__apAppleTok = null; t ? ok(t) : no(new Error(e === 'cancel' ? 'cancel' : 'auth')); }; window.webkit.messageHandlers.apApple.postMessage(1); return; } /* 아이폰 앱: 앱이 직접 Apple 창을 띄움 */
  if (!window.AppleID) return no(new Error('net')); try { window.AppleID.auth.init({ clientId: 'app.analogplay.web', scope: '', redirectURI: location.origin + '/listen/', usePopup: true }); } catch (e) {} window.AppleID.auth.signIn().then((r) => { const t = r && r.authorization && r.authorization.id_token; t ? ok(t) : no(new Error('auth')); }, (e) => no(new Error(e && /cancel/i.test(e.error || '') ? 'cancel' : 'auth'))); });
export const sync = { ok: !!C && LIVE, st, on: () => !!get(SK), run, apple: () => !!(get(SK) || {}).apple, appleLoad,
  async appleIn() { const t = await appleTok(), w = await call('/a', 'POST', { t }); if (w.s === 429) throw new Error('slow'); if (w.s !== 200 || !w.j.k) throw new Error(w.s === 401 ? 'auth' : 'net');
    const cur = get(SK); if (!cur || cur.k !== w.j.k) { localStorage.removeItem(BK); put(SK, { k: w.j.k, v: 0, apple: 1 }); } await wait(); await run(true); tell(); return true; },
  /* 코드 만들기: 처음이면 열쇠부터 만들고 목록을 올린 뒤, 코드로 잠근 열쇠를 10분짜리 쪽지로 */
  async code() { const neu = !get(SK); if (neu) { put(SK, { k: b64(crypto.getRandomValues(new Uint8Array(16))), v: 0 }); localStorage.removeItem(BK); } await wait(); if (!(await run())) { if (neu && !(get(SK) || {}).v) localStorage.removeItem(SK); tell(); throw new Error('net'); }
    const r = crypto.getRandomValues(new Uint32Array(8)); let c = ''; r.forEach((n) => { c += ABC[n % ABC.length]; }); const p = await codeKey(c), w = await call('/p/' + p.id, 'PUT', { d: await lock(p.key, get(SK).k) }); if (w.s !== 200) throw new Error(w.s === 429 ? 'slow' : 'net'); st.joined = false; return c.slice(0, 4) + '-' + c.slice(4); },
  async join(s) { const c = clean(s); if (c.length !== 8) throw new Error('code'); const p = await codeKey(c), w = await call('/p/' + p.id, 'POST'); if (w.s === 429) throw new Error('slow'); if (w.s === 404) throw new Error('code'); if (w.s !== 200) throw new Error('net'); let k; try { k = await unlock(p.key, w.j.d); } catch (e) { throw new Error('code'); }
    localStorage.removeItem(BK); put(SK, { k, v: 0 }); await wait(); await run(true); tell(); return true; },
  async off(all) { const d = await der(); if (all && d) { const w = await call('/s/' + d.id, 'DELETE'); if (w.s !== 200) throw new Error('net'); } localStorage.removeItem(SK); localStorage.removeItem(BK); st.err = ''; st.t = 0; tell(); } };
if (C) { setTimeout(() => run(), 2500); addEventListener('apmysave', soon); document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (Date.now() - st.t > 5000) run(); } else if (tm) { clearTimeout(tm); tm = 0; } }); setInterval(() => { if (!document.hidden) run(); }, 300000); }
window.apSync = sync;
