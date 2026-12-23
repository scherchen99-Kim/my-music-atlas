/* 형 2026-12-10 볼륨 기억 */ const apVol0 = () => { try { const v = localStorage.getItem('apVol'); return v != null && +v >= 0 && +v <= 100 ? +v / 100 : 0.6; } catch (e) { return 0.6; } };
/* Apple Music (형 2026-12-07): MusicKit JS로 감상실에서 Apple Music 앨범을 재생.
   - window.apAM: 앨범 판의 Apple Music 칸이 씀 (로그인 · 검색 · 내 보관함). 언제나 있음, MusicKit은 처음 쓸 때 불러옴
   - ?am=1 이면 감상실이 묻는 주소(/rl/now, /rl/control, /api/play …)에 이 파일이 대신 답함 — demo-shim과 같은 방식
   - 소리는 이 기기(브라우저)에서만. Roon으로는 못 보냄. Apple Music 곡에는 LP 잡음을 얹지 않음(listen.js의 AM)
   - 개발자 토큰 = am-token.json (공개용 토큰, 주소 제한 있음). 비밀 키(.p8)는 tools/musickit-token.js 로만 씀 */
{ /* 다시 들어오면 (형 2026-12-07: 원상복귀됨): 처음 화면은 데모 주소(demo=1)로 엶 → 마지막으로 고른 게 Apple Music이면 그 앨범 주소로 바꿈. demo-shim보다 먼저 읽혀야 함 */
  const q = new URLSearchParams(location.search); let last = '', id = '';
  try { last = localStorage.getItem('apLast') || ''; id = localStorage.getItem('apAmAlbum') || ''; } catch (e) {}
  const dk = q.get('deck') || (() => { try { return localStorage.getItem('alListenDeck') || ''; } catch (e) { return ''; } })(), bc = dk === 'radio' || dk === 'dab' || dk === 'tv';   /* RADIO·TV는 앨범을 안 틀어서 그대로 데모 — 메인에서 고르면 LP로 가던 것 (형 2026-12-07) */
  if (q.get('demo') === '1' && !bc && last === 'apple' && id && !q.get('mini') && !q.get('src') && !q.get('rp')) { q.delete('demo'); q.delete('now'); q.set('am', '1'); q.set('id', 'am-' + id); history.replaceState(null, '', location.pathname + '?' + q + location.hash); }
}
const Q = new URLSearchParams(location.search);
const real = window.fetch.bind(window); if (new URLSearchParams(location.search).get('am') === '1' && !window.apRealFetch) window.apRealFetch = real; /* 형 2026-12-08 '포즈 후 재생하면 2-3초 뒤 끊김': Roon 상태를 물을 때 이 가짜 응답(우리 Apple Music)이 대답해서 'Roon이 새로 켜짐'으로 보고 우리 소리를 껐음 → 진짜 fetch를 따로 둠 */
const TOKEN = new URL('am-token.json', import.meta.url).href;
const SDK = 'https://js-cdn.music.apple.com/musickit/v3/musickit.js';
let mk = null, mkP = null, devTok = '';
/* 아이폰 앱 안 (형 2026-12-07): 웹 로그인 창 대신 아이폰에 로그인된 Apple Music 계정으로 '허용'만 → 앱이 사용자 토큰을 넘겨줌 */
const NAU = () => window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.apAuth;
let tokBusy = 0; const natTok = (dev, ask) => new Promise((res) => { let done = false; const fin = (tok) => { if (done) return; done = true; tokBusy--; clearTimeout(t); res(tok || ''); }; tokBusy++; const t = setTimeout(() => fin(''), ask ? 120000 : 5000); window.__apMUTDone = (tok) => fin(tok); try { NAU().postMessage({ dev, ask }); } catch (e) { fin(''); } });
const useTok = (m, t) => { if (!t) return false; try { m.musicUserToken = t; } catch (e) {} /* 형 2026-12-09: MusicKit 3.2646 은 storekit 이 없어 허용 열쇠가 안 꽂히고 로그인 창이 떴음 → musicUserToken 에 직접 */ if (!m.isAuthorized) { try { m.storekit.userToken = t; } catch (e) {} } return !!m.isAuthorized; };
/* 아이폰 앱: Apple Music 소리는 앱 전용 재생기로 (형 12/22 고음질 '시작'). 웹 재생기(MusicKit JS)는 일반 음질이라 줄 세우기·재생·곡 이동·시간만 앱으로 보내고, 로그인·검색·영상은 웹 그대로. 앱이 이 기능을 모르면(옛 앱) 그대로 웹 */ const NPON = () => { try { return !!(window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.apAMN) && localStorage.getItem('apNoNative') !== '1'; } catch (e) { return false; } }; window.__apNPon = NPON; window.apSysVolSet = (v) => { try { window.webkit.messageHandlers.apAMN.postMessage({ op: 'vol', v: Math.max(0, Math.min(1, +v || 0)) }); return true; } catch (e) { return false; } }; window.apSysVolQ = () => { try { window.webkit.messageHandlers.apAMN.postMessage({ op: 'volq' }); } catch (e) {} }; const npWrap = (real) => { let web = false, S = { st: 'none', t: 0, d: 0, i: -1, n: 0, it: null }, vol = real.volume, rid = 0; const W = {}, L = { playbackStateDidChange: new Set(), nowPlayingItemDidChange: new Set(), playbackTimeDidChange: new Set() }; let busy = 0; const send = (o) => { const b = !/^vol/.test(o.op); if (b) busy++; const p = send0(o); if (b) p.then(() => { busy--; }, () => { busy--; }); return p; }; const send0 = (o) => new Promise((ok, no) => { const r = ++rid; W[r] = { ok, no }; setTimeout(() => { if (W[r]) { delete W[r]; ok(); } }, 15000); try { window.webkit.messageHandlers.apAMN.postMessage(Object.assign({ rid: r }, o)); } catch (e) { delete W[r]; no(e); } }); window.__apSysVol = (v) => { v = +v; if (!(v >= 0 && v <= 1)) return; vol = v; try { localStorage.setItem('apVol', String(Math.round(v * 100))); } catch (e) {} try { dispatchEvent(new CustomEvent('apsysvol', { detail: v })); } catch (e) {} }; /* 폰 옆 버튼 = 다이얼 (형 12/23) */ setTimeout(() => send({ op: 'volq' }).catch(() => {}), 0); document.addEventListener('visibilitychange', () => { if (!document.hidden) send({ op: 'volq' }).catch(() => {}); }); window.__apNPr = (r, e) => { const w = W[r]; if (!w) return; delete W[r]; e ? w.no(new Error(e)) : w.ok(); }; const fire = (k) => L[k].forEach((f) => { try { f({}); } catch (e) {} }); /* 형 12/23 '볼륨 누르니 멈추거나 소리가 안 남': 단추 '딸깍'은 웹 소리라 아이폰이 앱 음악을 끊음 → 앱 음악이 나오는 동안 웹 소리는 '섞이는 소리'로. 그래도 딸깍 직후 끊기면 바로 이어 틂 (우리가 멈춘 건 S가 먼저 paused라 해당 없음) */ let sesT = '', recAt = 0; const ses = (on) => { const t = on && !web ? 'ambient' : 'auto'; if (t === sesT) return; try { if (navigator.audioSession) { navigator.audioSession.type = t; sesT = t; } } catch (e) {} };
  window.__apNP = (o) => { const p = S; if (!web) { ses(o.st === 'playing' || o.st === 'seeking'); if (!busy && p.st === 'playing' && o.st === 'paused' && Date.now() - (window.__sfxAt || 0) < 2500 && Date.now() - recAt > 1500) { recAt = Date.now(); setTimeout(() => { if (!web && !busy && S.st === 'paused') send({ op: 'play' }).catch(() => {}); }, 200); } } if (!o.av && p.av && o.it && p.it && o.it.id === p.it.id) o.av = p.av; /* 멈춘 동안 값이 비면 같은 곡은 그대로 */ S = o; if (web) return; if (o.st !== p.st) fire('playbackStateDidChange'); if (o.i !== p.i || ((o.it && o.it.id) !== (p.it && p.it.id))) fire('nowPlayingItemDidChange'); if (o.t !== p.t) fire('playbackTimeDidChange'); }; const PSk = (n) => { const P = (window.MusicKit && window.MusicKit.PlaybackStates) || {}; return P[n] != null ? P[n] : n; }; const ST = { none: 'none', playing: 'playing', paused: 'paused', stopped: 'stopped', seeking: 'seeking' }; const go = (o) => { ses(true); if (S.st !== 'playing' && o.op === 'play') S = Object.assign({}, S, { st: 'playing' }); return send(o); };   const NATIVE = { setQueue: (q) => { if (q && (q.musicVideo || q.station)) { /* 형 12/23 '라디오는 재생 안 되고 죽어버림 · 채널 앞으로 누르니 죽음': 방송은 시간 값이 없어 앱 재생기가 튕김·굳음 → 방송은 웹 재생기로 (방송은 고음질이 아니라 잃는 것 없음) */ if (!web) send({ op: 'stop' }).catch(() => {}); web = true; ses(false); return real.setQueue(q); } try { real.stop(); } catch (e) {} const o = { op: 'q', start: q.startWith || 0, tag: q.album ? String(q.album) : '' }; if (q.album) o.album = String(q.album); else if (q.songs) o.songs = q.songs.map(String); else if (q.station) o.station = String(q.station); else { web = true; return real.setQueue(q); } const cat = (o.album && o.album.startsWith('l.')) ? real.api.music('/v1/me/library/albums/' + o.album + '/catalog').then((r) => { const c = (((r.data || {}).data || [])[0] || {}).id; if (c) o.album = String(c); }).catch(() => {}) : Promise.resolve(); /* 보관함 앨범 → 같은 카탈로그 앨범으로 (형 12/22 맥에서 보관함을 못 찾음, 카탈로그가 고음질도 확실) */ web = false; return cat.then(() => send(o)).catch(() => { web = true; ses(false); return real.setQueue(q); }); /* 앱 재생기가 못 찾으면 언제나 웹으로 (소리는 나게) */ }, play: () => go({ op: 'play' }), pause: () => { S = Object.assign({}, S, { st: 'paused' }); return send({ op: 'pause' }); }, stop: () => { S = Object.assign({}, S, { st: 'stopped' }); return send({ op: 'stop' }); }, skipToNextItem: () => send({ op: 'next' }), skipToPreviousItem: () => send({ op: 'prev' }), seekToTime: (t) => { S = Object.assign({}, S, { t: +t || 0 }); return send({ op: 'seek', t: +t || 0 }); }, changeToMediaAtIndex: (i) => go({ op: 'idx', i: +i || 0 }) };   const px = new Proxy(real, { get(o, k) { if (k === '__real') return real; if (k === '__native') return !web; if (k === '__av') return web ? '' : S.av || ''; if (k === '__adopt') return async (id) => { await send({ op: 'sync' }); return !web && !!id && S.tag === id && S.i >= 0 && S.n > 0 && (S.st === 'playing' || S.st === 'paused' || S.st === 'seeking'); }; if (k === 'addEventListener') return (n, f, x) => { if (L[n]) L[n].add(f); return real.addEventListener(n, f, x); }; if (k === 'removeEventListener') return (n, f, x) => { if (L[n]) L[n].delete(f); return real.removeEventListener(n, f, x); }; if (k === 'setQueue') return NATIVE.setQueue; if (k === 'volume') return vol; /* 앱에선 언제나 폰 소리 크기 */ if (web) { const v = o[k]; return typeof v === 'function' ? v.bind(o) : v; } if (NATIVE[k]) return NATIVE[k]; if (k === 'playbackState') return PSk(ST[S.st] || 'none'); if (k === 'isPlaying') return S.st === 'playing'; if (k === 'currentPlaybackTime') return S.t || 0; if (k === 'currentPlaybackDuration') return S.d || 0; if (k === 'nowPlayingItemIndex') return S.i; if (k === 'nowPlayingItem') return S.it || undefined; if (k === 'queue') return { length: S.n, items: [], isEmpty: !S.n }; const v = o[k]; return typeof v === 'function' ? v.bind(o) : v; }, set(o, k, v) { if (k === 'volume') { vol = v; try { real.volume = v; } catch (e) {} send({ op: 'vol', v: +v || 0 }).catch(() => {}); return true; } o[k] = v; return true; } }); /* 웹 재생기 쪽 사건(영상)은 web일 때만 진짜에서 옴 — 앱 재생 중엔 웹 사건을 막음 */ ['playbackStateDidChange', 'nowPlayingItemDidChange', 'playbackTimeDidChange'].forEach((n) => { const s = L[n]; L[n] = { add: (f) => { s.add(f); }, delete: (f) => s.delete(f), forEach: (g) => s.forEach(g), has: (f) => s.has(f) }; }); try { const gi = window.MusicKit.getInstance; window.MusicKit.getInstance = () => px; window.MusicKit.__getReal = gi; } catch (e) {} window.__apNPx = px; return px; };
const loadMK = () => mkP || (mkP = (async () => {
  const tk = await real(TOKEN, { cache: 'no-store' }).then((r) => r.json());
  if (!window.MusicKit) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = SDK; s.async = true; s.onload = ok; s.onerror = () => no(new Error('sdk')); document.head.appendChild(s); });
  if (!window.MusicKit || !window.MusicKit.configure) await new Promise((ok) => document.addEventListener('musickitloaded', ok, { once: true }));
  mk = await window.MusicKit.configure({ developerToken: tk.token, app: { name: 'Analog Play', build: '1' }, suppressErrorDialog: true /* Apple 기본 오류 창(영어 'The request is not allowed…') 끔 — 소리 막힘은 우리 'Tap once for sound' 안내로 (형 2026-12-08) */ }); try { const sv = +localStorage.getItem('apVol'); mk.volume = localStorage.getItem('apVol') != null && sv >= 0 && sv <= 100 ? sv / 100 : 0.6; } catch (e) {}   /* 형 2026-12-10 '볼륨 기억, 매번 풀로 떠서 깜짝': 마지막 볼륨으로 시작 (없으면 60) */ devTok = tk.token; if (NPON()) mk = npWrap(mk);
  if (NAU() && !mk.isAuthorized) useTok(mk, await natTok(tk.token, false));   /* 이미 허용했으면 묻지 않고 바로 */
  if (NAU() && !window.__apReTok) { window.__apReTok = 1; const re = async () => { if (mk && !mk.isAuthorized && devTok && !tokBusy) /* 로그인 묻는 중이면 겹치지 않게 */ useTok(mk, await natTok(devTok, false)); }; addEventListener('online', re); document.addEventListener('visibilitychange', () => { if (!document.hidden) re(); }); setInterval(() => { if (mk && !mk.isAuthorized) re(); }, 15000); }   /* 형 2026-12-12 '와이파이 → LTE 가면 로그인 해제': 처음에 열쇠를 못 받았으면 망이 돌아올 때·앱이 앞으로 올 때·15초마다 다시 받음 */
  return mk;
})().catch((e) => { mkP = null; throw e; }));
/* 나라 (카탈로그): 로그인했으면 그 사람 계정 나라, 아니면 브라우저 언어의 나라 */
const sf = () => (mk && mk.isAuthorized && mk.storefrontId) || ((navigator.language || '').split('-')[1] || 'us').toLowerCase();
const art = (a, n) => (a && a.url ? a.url.replace('{w}', n).replace('{h}', n) : '');
/* 재생 줄 세우기 (형 12/19 'AP 라디오인데 왜 이상한 음악이'): 방송을 빨리 넘기면 먼저 누른 방송의 준비가 늦게 끝나 나중 것을 덮어씀 → 하나가 끝난 뒤 다음을 하고, 그 사이 새로 누른 게 있으면 옛것은 건너뜀 */
let vSeq = -1, pSeq = 0, pTail = Promise.resolve(), discUp = false;
const chain = (fn) => { const r = pTail.then(fn); pTail = Promise.race([r.then(() => {}, () => {}), new Promise((k) => setTimeout(k, 5000))]); return r; };
const playQ = (id, vol, q, after) => { const n = ++pSeq; stOn = id; qGone = true; discUp = false; const live = () => { if (n !== pSeq) throw new Error('replaced'); };
  return loadMK().then((m) => chain(async () => { live(); if (vol != null && !NPON()) m.volume = vol; /* 앱에선 m.volume = 폰 소리 크기 → 틀 때마다 폰 볼륨이 바뀌지 않게 (12/23) */ else if (NPON()) window.apSysVolQ && window.apSysVolQ();
    for (let k = 0; ; k++) { try { await m.setQueue(q); break; } catch (e) { live(); const bad = q.songs && k < 6 ? (String((e && e.message) || '').match(/\d{6,}/g) || []) : [], left = bad.length ? q.songs.filter((x) => !bad.includes(String(x))) : []; if (!left.length || left.length === q.songs.length) throw e; if (bad.includes(String(q.songs[0]))) after = null; /* 첫 곡이 빠졌으면 다음 곡은 처음부터 */ q = Object.assign({}, q, { songs: left }); } }   /* 형 12/19 'AP 라디오 안 나와': 그 나라 Apple에 없는 곡이 하나라도 있으면 줄 전체를 거절함(NOT_FOUND) → 그 곡만 빼고 다시 */
    live(); await m.play(); live(); if (after) await after(m); return m; })).catch((e) => { if (n === pSeq && stOn === id) { stOn = ''; try { mk && mk.stop(); } catch (x) {} /* 못 틀었으면 먼저 나오던 방송도 멈춤 — 이름과 다른 소리가 남지 않게 */ } throw e; }); };
/* 이 나라에서 들을 수 있는 곡 번호만 (순서 그대로) */
const songOk = new Map();
const availSongs = async (ids) => { const m = await loadMK(), ask = ids.filter((x) => !songOk.has(x)); for (let i = 0; i < ask.length; i += 200) { const k = ask.slice(i, i + 200), r = await m.api.music('/v1/catalog/' + sf() + '/songs', { ids: k.join(','), 'fields[songs]': 'playParams' }), got = new Set(((r.data || {}).data || []).filter((x) => x.attributes && x.attributes.playParams).map((x) => String(x.id))); k.forEach((x) => songOk.set(x, got.has(String(x)))); } return ids.filter((x) => songOk.get(x)); };
let stOn = '', qGone = false, reQ = null;   /* 형 12/16 '0:00에서 재생 안 됨': 라디오·TV가 Apple Music 줄을 방송·영상으로 바꿔 놓으면 앨범 줄이 사라짐 → 표시해 두고 앨범으로 돌아올 때 다시 세움 */ const vart = (a) => (a && a.url ? a.url.replace('{w}', 320).replace('{h}', 180).replace('{c}', 'bb').replace('{f}', 'jpg') : ''); /* 영상 표지 16:9 */
const row = (x) => ({ title: x.attributes.name || '', artist: x.attributes.artistName || '', img: art(x.attributes.artwork, 320), am: x.id, added: x.attributes.dateAdded || '', g: (x.attributes.genreNames || []).find((n) => n !== 'Music') || '' }); /* 정렬용: 보관함에 넣은 날·장르 (형 2026-12-07) */
/* 글자 언어 (형 2026-12-08 '언어를 영어로 맞췄는데 연주자가 한국어'): Apple은 계정 나라 언어로 이름을 줌 → 앱 언어에 맞는 표기를 그 나라가 지원하면 l= 로 요청 */
let ltP = null, ltFor = '';
const lt = async (m) => { const want = 'en' /* 형 2026-12-08: 앨범·연주자 이름은 화면 언어와 상관없이 언제나 영어 — 기기마다 달라 보이거나 다른 나라 사람에게 한글이 나오지 않게 */, key = sf() + '|' + want; if (ltP && ltFor === key) return ltP; ltFor = key; ltP = m.api.music('/v1/storefronts/' + sf()).then((r) => { const T = ((((r.data || {}).data || [])[0] || {}).attributes || {}).supportedLanguageTags || []; return T.find((t) => t.toLowerCase().startsWith(want)) || ''; }).catch(() => ''); return ltP; };
const LQ = async (m, q) => { const l = await lt(m); return l ? Object.assign({}, q, { l }) : q; };
window.apAM = {
  load: loadMK,
  get on() { return !!(mk && mk.isAuthorized); },
  /* 로그인 — 꼭 사용자가 누른 순간에 부를 것 (애플 로그인 창) */
  signIn: async () => { const m = await loadMK(); const W = (ok) => { try { if (ok) localStorage.setItem('apAmIn', '1'); } catch (e) {} return ok; }; if (NAU() && useTok(m, await natTok(devTok, true))) return W(true); await m.authorize(); return W(m.isAuthorized); },   /* apAmIn: 로그인한 적 있음 → 불러오는 동안 로그인 단추 숨김 (형 12/13) */
  signOut: async () => { try { localStorage.removeItem('apAmIn'); } catch (e) {} const m = await loadMK(); await m.unauthorize(); },
  search: async (term) => { const m = await loadMK(); const r = await m.api.music('/v1/catalog/' + sf() + '/search', await LQ(m, { term, types: 'albums', limit: 25 })); return ((((r.data || {}).results || {}).albums || {}).data || []).map(row); },
  /* 앨범 번호 여러 개 → 표지 (내 앨범에서 Roon 표지를 못 받을 때, 형 12/23). 로그인 없이도 됨 */
  arts: async (ids) => { const m = await loadMK(), o = {}; for (let i = 0; i < ids.length; i += 100) { const r = await m.api.music('/v1/catalog/' + sf() + '/albums', { ids: ids.slice(i, i + 100).join(',') }); ((r.data || {}).data || []).forEach((x) => { o[x.id] = art((x.attributes || {}).artwork, 600); }); } return o; },
  /* 최근 재생 (형 2026-12-08): Apple 계정의 최근 들은 앨범 — 아이폰 음악 앱에서 들은 것 포함. 최대 50개 */
  recentL: null,
  recent: async () => { const m = await loadMK(); if (!m.isAuthorized) return null; const out = []; for (let off = 0; off < 50; off += 10) { const r = await m.api.music('/v1/me/recent/played', await LQ(m, { limit: 10, offset: off })); const d = (r.data || {}).data || []; d.filter((x) => x.type === 'albums' || x.type === 'library-albums').forEach((x) => { const a = x.attributes || {}; const t = String(a.name || '').toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, ''), ar = String(a.artistName || '').toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, ''); if (t && !out.some((e) => e.t === t && e.a === ar)) out.push({ t, a: ar }); }); if (d.length < 10) break; } window.apAM.recentL = out; return out; },
  /* 뮤직비디오 (형 2026-12-08 'TV로 영상 연결'): 보관함의 뮤직비디오 목록, 그리고 우리 칸(box) 안에서 재생 — 구독자 로그인 필요 */
  videos: async () => { const m = await loadMK(); if (!m.isAuthorized) return null; const out = []; let off = 0;
    for (let i = 0; i < 10; i++) { const r = await m.api.music('/v1/me/library/music-videos', await LQ(m, { limit: 100, offset: off })); const d = (r.data || {}).data || []; d.forEach((x) => { const a = x.attributes || {}, pp = a.playParams || {}; out.push({ id: pp.catalogId || pp.id || x.id, title: a.name || '', artist: a.artistName || '', img: vart(a.artwork), rd: a.releaseDate || '', da: a.dateAdded || '' }); }); if (d.length < 100) break; off += 100; } out.sort((p, q) => (q.rd || q.da || '').localeCompare(p.rd || p.da || '')); return out; },   /* 형 12/18 '시작 영상은 최신 영상이 먼저 (맨날 옛날 흑백)': 내 보관함 뮤직비디오를 발매일 최신순 */
  /* 인기 비디오 (형 2026-12-08 캡처 'Apple Music 비디오 목록'): 그 나라 인기 뮤직비디오 순위 — 로그인 없이도 목록은 보임, 재생은 구독자만 */
  topVideos: async () => { const m = await loadMK(); const r = await m.api.music('/v1/catalog/' + sf() + '/charts', await LQ(m, { types: 'music-videos', limit: 50 })); const c = ((((r.data || {}).results || {})['music-videos']) || [])[0]; return ((c && c.data) || []).map((x) => { const a = x.attributes || {}; return { id: x.id, title: a.name || '', artist: a.artistName || '', img: vart(a.artwork) }; }); },
  /* TV 채널 (형 2026-12-08 'AI로 채널 짜기'): 정해 둔 영상 번호들을 그 나라 카탈로그에서 불러옴 — 그 나라에 없는 영상은 저절로 빠짐, 순서는 그대로 */
  videosByIds: async (ids) => { const m = await loadMK(), out = {}; for (let i = 0; i < ids.length; i += 25) { try { const r = await m.api.music('/v1/catalog/' + sf() + '/music-videos', await LQ(m, { ids: ids.slice(i, i + 25).join(',') })); ((r.data || {}).data || []).forEach((x) => { const a = x.attributes || {}; out[x.id] = { id: x.id, title: a.name || '', artist: a.artistName || '', img: vart(a.artwork) }; }); } catch (e) {} } return ids.map((k) => out[k]).filter(Boolean); },
  playVideo: (id, box, vol) => { const n = vSeq = ++pSeq, live = () => { if (n !== pSeq) throw new Error('replaced'); }; stOn = ''; qGone = true; return loadMK().then((m) => chain(async () => { live(); try { m.videoContainerElement = box; } catch (e) {} if (vol != null && !NPON()) m.volume = vol; else if (NPON()) window.apSysVolQ && window.apSysVolQ(); await m.setQueue({ musicVideo: id }); live(); await m.play(); live(); return m; })); }, /* 형 12/23: 하나가 끝난 뒤 다음, 그 사이 새로 고른 게 있으면 건너뜀 (방송과 같은 줄) */
  /* Apple Music 라디오 (형 2026-12-08 '애플도 라디오 있네'): 실시간 방송국(Apple Music 1·Hits·Country…) — 구독자만 */
  stations: async () => { const m = await loadMK(); const r = await m.api.music('/v1/catalog/' + sf() + '/stations', await LQ(m, { 'filter[featured]': 'apple-music-live-radio' })); return (((r.data || {}).data) || []).map((x) => { const a = x.attributes || {}; return { id: x.id, title: a.name || '', sub: (a.editorialNotes && (a.editorialNotes.short || a.editorialNotes.tagline)) || '', img: a.artwork && a.artwork.url ? a.artwork.url.replace('{w}', 200).replace('{h}', 200).replace('{c}', 'bb').replace('{f}', 'jpg') : '' }; }); },
  playStation: (id, vol) => playQ(id, vol, { station: id }),   /* stOn 먼저: 트는 동안 화면이 '안 나옴'으로 보지 않게 */
  /* 형 12/11 'AP Radio = 우리 Discovery 채널만': 편성표 곡들을 구독자 Apple Music으로 — 시계 기준 자리(t초)부터, 다 끝나면 window.__discNext()로 다음 편성 */
  playSongs: async (ids, t, vol) => { const m = await playQ('disc', vol, { songs: ids, startWith: 0 }, async (k) => { if (t > 1) { try { await k.seekToTime(t); } catch (e) {} } }); if (stOn === 'disc') discUp = true;
    if (!m.__discEnd) { m.__discEnd = true; m.addEventListener('playbackStateDidChange', () => { const P = (window.MusicKit && window.MusicKit.PlaybackStates) || {}; if (stOn === 'disc' && discUp && [P.ended, P.completed].includes(m.playbackState) && window.__discNext) window.__discNext(); }); } if (!m.__discWd) { let wT = -1, wAt = 0, wTry = 0, wId = ''; m.__discWd = setInterval(() => { const P = (window.MusicKit && window.MusicKit.PlaybackStates) || {}, s = m.playbackState, t = m.currentPlaybackTime || 0, d = m.currentPlaybackDuration || 0, it = m.nowPlayingItem, id = String((it && it.playParams && (it.playParams.catalogId || it.playParams.id)) || (it && it.id) || '');
      /* 형 12/22 'AP 라디오 다음 곡이 안 나와': 앨범엔 멈춤 감시가 있는데 AP 라디오엔 없었음 → 5초 넘게 시간이 안 가면 다시 재생 → 다음 곡 → 그 곡은 빼고 지금 시각 편성으로 다시 */
      const stuck = stOn === 'disc' && discUp && (s !== P.paused || !it || t < 0.5 || (d && d - t < 2.5)); if (!stuck || Math.abs(t - wT) > 0.2 || id !== wId) { wT = t; wAt = Date.now(); wTry = 0; wId = id; return; }
      const dt = Date.now() - wAt; if (dt < 5000) return;
      if (wTry === 0) { wTry = 1; Promise.resolve(m.play()).catch(() => {}); return; }
      if (wTry === 1 && dt > 10000) { wTry = 2; if (m.queue && m.nowPlayingItemIndex < (m.queue.length || 0) - 1) { Promise.resolve(m.skipToNextItem()).then(() => m.play()).catch(() => {}); return; } }
      if (wTry >= 1 && wTry < 3 && dt > 16000) { wTry = 3; if (id && d && d - t > 2.5) (window.__discBad = window.__discBad || new Set()).add(id); if (window.__discNext) window.__discNext(); } }, 1000); } return m; },
  availSongs,
  stopStation: () => { ++pSeq; /* 준비 중이던 방송도 취소 */ if (!stOn) { if (qGone && reQ) reQ(); return; } stOn = ''; try { mk && mk.stop(); } catch (e) {} if (qGone && reQ) reQ(); },   /* 형 12/16 '또 재생 안 됨': 방송이 이미 멈춘 뒤라도 앨범 줄은 다시 세움 */
  requeue: () => { if (qGone && reQ && !stOn) reQ(); },   /* LP·CD·TAPE로 돌아오면 미리 앨범 줄을 다시 세움 — 바늘 놓는 순간엔 이미 준비돼 있게 */   /* 우리가 튼 방송일 때만 */
  get stationOn() { return stOn; },
  stopVideo: () => { if (pSeq === vSeq) ++pSeq; /* 부르는 중이던 영상도 취소 */ try { if (mk && mk.nowPlayingItem && mk.nowPlayingItem.type === 'musicVideo') mk.stop(); } catch (e) {} if (qGone && reQ) reQ(); },   /* 영상일 때만 — 음악은 건드리지 않음 */
  library: async () => { const m = await loadMK(); if (!m.isAuthorized) return null; const out = []; let off = 0;
    for (let i = 0; i < 40; i++) { /* 정렬하려면 보관함 전체 (100장씩, 최대 4,000장) */ let r; for (let k = 0; ; k++) { try { r = await m.api.music('/v1/me/library/albums', await LQ(m, { limit: 100, offset: off })); break; } catch (e) { if (k >= 2) throw e; await new Promise((ok) => setTimeout(ok, 800)); } } /* 형 2026-12-09: 100장 묶음 하나가 실패해도 전체가 오류 나지 않게 그 묶음만 다시 */ const d = (r.data || {}).data || []; out.push(...d.map(row)); if (d.length < 100) break; off += 100; } return out; },
};
if (Q.get('am') === '1') {
  const J = (o) => Promise.resolve(new Response(JSON.stringify(o), { headers: { 'Content-Type': 'application/json' } }));
  let AID = decodeURIComponent(String(Q.get('id') || '').replace(/^am-/, ''));   /* 카탈로그 id 또는 보관함 id(l.…) */
  try { if (AID) localStorage.setItem('apAmAlbum', AID); } catch (e) {}
  let A = null, want = false, cont = false; /* cont: 앨범이 끝나 '비슷한 곡' 방송으로 이어 트는 중 (형 2026-12-08) */
  const getA = (AID) => (async () => { const m = await loadMK(); const lib = AID.startsWith('l.');
    const r = await m.api.music(lib ? '/v1/me/library/albums/' + AID : '/v1/catalog/' + sf() + '/albums/' + AID, await LQ(m, lib ? { include: 'tracks' } : {}));
    const x = ((r.data || {}).data || [])[0]; if (!x) throw new Error('album');
    const T = (((x.relationships || {}).tracks || {}).data || []).filter((t) => t.type !== 'music-videos' && t.type !== 'library-music-videos');
    A = { id: 'am-' + AID, kind: 'apple', title: x.attributes.name || '', artist: x.attributes.artistName || '', cover: art(x.attributes.artwork, 1000), year: String(x.attributes.releaseDate || '').slice(0, 4), format: 'Apple Music', label: x.attributes.recordLabel || '', genres: x.attributes.genreNames || [],
      tracks: T.map((t) => ({ title: t.attributes.name || '', comp: t.attributes.composerName || '', secs: Math.round((t.attributes.durationInMillis || 0) / 1000) })) };
    if (lib) fillComp(m, A, T, AID); return A; })();
  /* 보관함 음반은 Apple이 작곡가를 안 줌 → '가수·곡·앨범' 순서가 돼 작곡가와 연주자가 뒤바뀐 듯 보였음 (형 12/20 Sibelius). 카탈로그의 같은 곡에서 채움 — 클래식만 (가요는 작사·작곡가가 위로 올라오면 안 됨). 기다리지 않고 뒤에서 채워 재생은 안 늦어짐 */
  const isCl = (a) => !!(a && a.composerName && (a.workName || (a.genreNames || []).some((g) => /classic|클래식|クラシック|古典|clásica|كلاسيك/i.test(g)))), nk = (x) => String(x || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  async function fillComp(m, alb, T, AID) { try { const id = T.map((t) => ((t.attributes || {}).playParams || {}).catalogId || ''), by = {}, need = [...new Set(id.filter((x, i) => x && !alb.tracks[i].comp))];
      for (let i = 0; i < need.length; i += 100) { const r = await m.api.music('/v1/catalog/' + sf() + '/songs', await LQ(m, { ids: need.slice(i, i + 100).join(',') })); ((r.data || {}).data || []).forEach((x) => { by[x.id] = x.attributes; }); }
      alb.tracks.forEach((t, i) => { const c = by[id[i]]; if (!t.comp && isCl(c)) t.comp = c.composerName; });
      if (alb.tracks.some((t, i) => !t.comp && !by[id[i]])) { const r = await m.api.music('/v1/me/library/albums/' + AID + '/catalog', await LQ(m, { include: 'tracks' })), x = ((r.data || {}).data || [])[0], n = {}; (((((x || {}).relationships || {}).tracks || {}).data) || []).forEach((q) => { n[nk(q.attributes.name)] = q.attributes; }); alb.tracks.forEach((t) => { const c = n[nk(t.title)]; if (!t.comp && isCl(c)) t.comp = c.composerName; }); } /* 곡 번호가 안 맞는 나라·옛 음반: 앨범째 찾아 곡명으로 */
    } catch (e) {} }
  let albumP = getA(AID); /* 이어 듣기로 다음 앨범을 틀면 바뀜 (형 2026-12-09) */
  albumP.catch(() => {});
  /* 이 기기에서 틀면 Roon에서 나오던 음악은 멈춤 (데모와 같음) */
  const hushRoon = async () => { try { const c = window.apHome ? location.origin + '/rl' : (window.apConnBase() || await window.apConnFind()); if (!c) return;
    const n = await real(c + '/now', { cache: 'no-store' }).then((r) => r.json());
    if (n && n.ok !== false && n.state === 'playing' && n.zone && n.zone !== 'demo') await real(c + '/control', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'pause', zone: n.zone }) });
  } catch (e) {} };
  const say = (txt) => { let d = document.getElementById('dnote2'); if (!d) { d = document.createElement('div'); d.id = 'dnote2'; d.style.cssText = 'position:fixed;left:50%;top:45%;transform:translateX(-50%);z-index:40;max-width:86vw;text-align:center;padding:5px 16px;border-radius:7px;background:rgba(20,20,22,.8);color:#fff;font-size:13px;pointer-events:none;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)'; document.body.appendChild(d); }
    d.textContent = txt; d.style.display = ''; clearTimeout(say.t); say.t = setTimeout(() => { d.style.display = 'none'; }, 4500); };
  let queued = false, qP = null;
  /* 곡 줄은 미리 세워 둠 (형 2026-12-07 아이폰 무음): 누른 순간 바로 재생해야 아이폰이 막지 않음 — 누른 뒤 앨범을 받아 오면 늦음 */
  const qChk = () => { if (qGone) { qGone = false; queued = false; qP = null; } }; reQ = () => { qChk(); setTimeout(() => { if (!stOn && !qGone && !(mk && mk.isPlaying)) prep(); }, 800); };   /* 다른 영상·방송이 바로 이어 틀어지면(qGone 다시 켜짐) 건드리지 않음 */
  /* 듣던 자리 기억 (앱 재생기만): 5초마다·화면을 떠날 때. 방금 고른 앨범(20초 안)은 처음부터, 12시간 지나면 처음부터 */
  const PK = 'apAmPos', posGet = () => { try { const p = JSON.parse(localStorage.getItem(PK) || 'null'), pk = +sessionStorage.getItem('apPick') || 0; return p && p.id === AID && Date.now() - p.at < 432e5 && Date.now() - pk > 20000 && (p.i > 0 || p.t > 3) ? p : null; } catch (e) { return null; } };
  const posPut = () => { try { if (!mk || !mk.__native || cont || stOn || !queued || !mk.nowPlayingItem || mk.nowPlayingItemIndex < 0) return; localStorage.setItem(PK, JSON.stringify({ id: AID, i: mk.nowPlayingItemIndex, t: Math.round((mk.currentPlaybackTime || 0) * 10) / 10, at: Date.now() })); } catch (e) {} };
  setInterval(() => { if (mk && mk.isPlaying) posPut(); }, 5000); document.addEventListener('visibilitychange', () => { if (document.hidden) posPut(); }); addEventListener('pagehide', posPut);
  const prep = () => { if (qP) return qP; const n0 = pSeq; return (qP = albumP.then(() => loadMK()).then((m) => { watchEnd(m); return chain(() => { if (n0 !== pSeq) throw new Error('replaced'); /* 그 사이 방송을 틀었으면 앨범 줄로 덮지 않음 */ stOn = '';
    /* 형 12/23 'B면 3번쯤 듣다가 다른 앱 쓰고 들어오니 멈추고 처음으로': 아이폰이 뒤에서 화면만 껐다 다시 띄우면, 앨범을 새로 넣으면서 나오던 음악을 끊었음 → 같은 앨범이 이미 걸려 있으면 그대로 이어받고, 앱이 통째로 꺼졌던 거면 듣던 곡·시간 자리에 세워 둠 */
    if (!m.__native || !m.__adopt) return m.setQueue({ album: AID, startWith: 0 });
    return m.__adopt(AID).catch(() => false).then((ok) => { if (ok) { if (m.isPlaying) want = true; return; } const p = posGet(); if (!p) return m.setQueue({ album: AID, startWith: 0 }); return Promise.resolve(m.setQueue({ album: AID, startWith: p.i })).then(() => (p.t > 3 ? m.seekToTime(p.t) : 0)).catch(() => m.setQueue({ album: AID, startWith: 0 })); }); }); }).then(() => { queued = true; }).catch(() => { qP = null; })); };
  /* 곡이 끝나면 다음 곡 (형 2026-12-07 '다음 트랙 안 넘어감'): MusicKit이 곡 끝에서 '정지'로 서 버림 → 틀던 중(want)이면 직접 다음 곡.
     사용자가 멈춘 건 want=false라 그대로 둠. 마지막 곡이면 멈춤.
     아이폰 화면 꺼짐 (형 '화면 다시 켜면 재생'): 소리가 멈추면 아이폰이 페이지를 재움 → 소리 나는 동안(끝 1초 전) 미리 넘김.
     한 곡 건너뜀 (형 '1악장 다음 3악장'): 미리 넘김 + 예비가 둘 다 넘겨서 두 칸 감 → 곡마다(id) 한 번만, 넘긴 뒤 5초는 아무것도 안 함,
     넘길 곳은 '지금 곡+1'이 아니라 결정한 순간의 번호+1 로 못 박음 */
  /* 앨범이 끝나면 마지막 곡의 '비슷한 곡' 방송(ra.곡번호)으로 이어서 (형 2026-12-08) — 구독자만, 안 되면 예전처럼 멈춤 */
  /* 형 2026-12-09 '비슷한 곡이 아니라 비슷한 앨범으로 — 비슷한 곡이면 이 앨범 곡만 나옴': 앨범이 끝나면 Apple의 '비슷한 앨범' 하나를 처음부터 끝까지.
     최근에 튼 앨범(apContSeen 30개)은 건너뜀. 비슷한 앨범이 없으면 같은 가수의 다른 앨범, 그것도 없으면 멈춤 */
  const nextAlbum = async (m, sid) => { { let L = []; try { L = JSON.parse(localStorage.getItem('apDkLoop') || '[]'); } catch (e) {} const i = L.indexOf(String(AID)); if (i >= 0 && L.length > 1) return L[(i + 1) % L.length]; } /* 형 12/11: 디스커버리 음반이면 이번 주 목록 다음 음반 — 비슷한 앨범 안 씀 */
    let seen = []; try { seen = JSON.parse(localStorage.getItem('apContSeen') || '[]'); } catch (e) {}
    const s1 = await m.api.music('/v1/catalog/' + sf() + '/songs/' + sid, { include: 'albums,artists' }), song = ((s1.data || {}).data || [])[0] || {}, rel = song.relationships || {}, cur = (((rel.albums || {}).data || [])[0] || {}).id || '', art0 = (((rel.artists || {}).data || [])[0] || {}).id || '';
    const skip = new Set([cur, AID].concat(seen)), ok = (x) => x && x.id && !skip.has(x.id) && !(x.attributes && x.attributes.isSingle);
    let pick = null;
    if (cur) { try { const r = await m.api.music('/v1/catalog/' + sf() + '/albums/' + cur, { views: 'related-albums' }); const v = ((((r.data || {}).data || [])[0] || {}).views || {})['related-albums']; pick = ((v && v.data) || []).find(ok) || null; } catch (e) {} }
    if (!pick && art0) { try { const r = await m.api.music('/v1/catalog/' + sf() + '/artists/' + art0 + '/albums', { limit: 25 }); pick = ((r.data || {}).data || []).find(ok) || null; } catch (e) {} }
    if (!pick) return '';
    try { localStorage.setItem('apContSeen', JSON.stringify([pick.id].concat(cur ? [cur] : [], seen).slice(0, 30))); } catch (e) {}
    return pick.id; };
  const goCont = (m, it0) => { const it = it0 || m.nowPlayingItem, pp = (it && it.attributes && it.attributes.playParams) || {}, sid = pp.catalogId || (it && /^\d+$/.test(String(it.id)) ? it.id : ''); if (!sid || !m.isAuthorized) { want = false; return; }
    stOn = ''; nextAlbum(m, sid).then((rid) => { if (!rid) throw new Error('none'); AID = rid; albumP = getA(rid); return albumP.then(() => m.setQueue({ album: rid, startWith: 0 })); })
      .then(() => { queued = true; qP = Promise.resolve(); try { localStorage.setItem('apAmAlbum', AID); const u = new URL(location.href); u.searchParams.set('id', 'am-' + AID); history.replaceState(history.state, '', u); } catch (e) {} return m.play(); })
      .catch(() => { want = false; }); };
  let endWatch = false;
  const watchEnd = (m) => { if (endWatch) return; endWatch = true; const P = (window.MusicKit && window.MusicKit.PlaybackStates) || {};
    const done = new Set(); let busyTill = 0, lastT = 0, lastD = 0, lastId = null;
    const curId = () => { const it = m.nowPlayingItem; return it ? String(it.id || '') + '#' + m.nowPlayingItemIndex : null; };
    const adv = (i, id) => { const n = (m.queue && m.queue.length) || 0; if (Date.now() < busyTill || done.has(id)) return; done.add(id);
      if (cont) { busyTill = Date.now() + 5000; Promise.resolve(m.skipToNextItem()).then(() => { if (!m.isPlaying && want) return m.play(); }).catch(() => {}); return; } /* 이어 듣기 중: 방송 다음 곡 */
      if (i < 0 || i >= n - 1) { if (i >= 0 && want && localStorage.getItem('apAfter') !== 'stop') { goCont(m); return; } want = false; return; } busyTill = Date.now() + 5000;
      Promise.resolve(m.changeToMediaAtIndex(i + 1)).then(() => { if (!m.isPlaying && want) return m.play(); }).catch(() => {}); };
    /* 앱 전용 재생기 (형 12/23 '갭리스 문제, 자연스럽지 않고 잠깐씩 끊어짐'): 재생기가 줄에 선 곡을 끊김 없이 스스로 이어 틂 → 끝나기 1초 전에 우리가 넘기던 것(웹 재생기용)은 안 함. 우리는 앨범 마지막 곡이 끝났을 때만 다음 앨범으로 */
    /* 컴퓨터 브라우저 (형 12/23 '컴퓨터에서도 갭리스 수정 방법이 있죠?'): 웹 재생기는 곡 끝에서 서 버려 우리가 넘겨야 하지만, 1초 일찍 넘겨 끝을 자르던 것 → 소리 요소의 진짜 남은 시간을 보고 끝나는 순간(0.04초 전)에. 휴대폰 브라우저·숨은 창은 잠들 수 있어 예전처럼 1초 전 */
    const exact = () => !TOUCH && !document.hidden, left = () => { for (const e of document.querySelectorAll('audio,video')) if (!e.paused && !e.ended && isFinite(e.duration) && e.duration > 5 && Math.abs(e.duration - (m.currentPlaybackDuration || 0)) < 3) return e.duration - e.currentTime; return (m.currentPlaybackDuration || 0) - (m.currentPlaybackTime || 0); };
    let aimT = 0; const aim = (id) => { if (aimT) return; const go = () => { aimT = 0; if (!want || !m.isPlaying || curId() !== id) return; const L = left(); if (L > 2) return; /* 그 사이 앞으로 옮김 */ if (L > 0.06) { aimT = setTimeout(go, Math.max(8, (L - 0.04) * 1000)); return; } adv(m.nowPlayingItemIndex, id); }; go(); };
    let nat = null; const natEnd = () => { const x = nat; nat = null; if (!x || !want || cont || x.i !== x.n - 1 || x.d < 5 || x.t < x.d - 3) return; if (localStorage.getItem('apAfter') !== 'stop') goCont(m, x.it); else want = false; };
    m.addEventListener('nowPlayingItemDidChange', () => { lastT = 0; lastD = 0; lastId = curId(); });
    m.addEventListener('playbackTimeDidChange', () => { if (m.__native) { if (m.isPlaying && m.nowPlayingItemIndex >= 0) nat = { i: m.nowPlayingItemIndex, n: (m.queue && m.queue.length) || 0, t: m.currentPlaybackTime || 0, d: m.currentPlaybackDuration || 0, it: m.nowPlayingItem }; return; } const id = curId(); if (id !== lastId) { lastId = id; lastT = 0; lastD = 0; }
      const t = m.currentPlaybackTime || 0, d = m.currentPlaybackDuration || 0; lastT = t; if (d) lastD = d;
      if (want && m.isPlaying && d > 5 && t > 3 && d - t <= (exact() ? 1.6 : 1.0)) { if (exact()) aim(id); else adv(m.nowPlayingItemIndex, id); } });
    m.addEventListener('playbackStateDidChange', () => { if (m.__native) { if (!m.isPlaying && m.playbackState !== P.seeking && m.playbackState !== P.loading) natEnd(); return; } const s = m.playbackState; if (!want || ![P.ended, P.completed, P.stopped].includes(s)) return;
      const id = curId(); if (id !== lastId) return;   /* 다른 곡 시간으로 판단하지 않음 */
      if (s === P.stopped && (!lastD || lastT < lastD - 2.5)) return;   /* 곡 중간 정지는 끝난 게 아님 */
      adv(m.nowPlayingItemIndex, id); });
    /* 형 12/17 '이 자리에서 계속 멈춰 있고 LP 판은 계속 돎' (Apple Music, 10:13/10:32): 곡이 불러오는 중(waiting·stalled·loading)에 걸리면 우리는 '재생 중'으로 보고 시간은 그대로 → 5초 넘게 시간이 안 가면 다시 재생, 10초 넘으면 끝 무렵이면 다음 곡·아니면 그 자리 다시 이어 붙임, 그동안은 '멈춤'으로 보여 판도 멈춤 */
    let stT = -1, stAt = 0, stTry = 0; setInterval(() => { const s = m.playbackState, t = m.currentPlaybackTime || 0, d = m.currentPlaybackDuration || 0;
      if (!want || pending || s === P.paused || !m.nowPlayingItem) { stT = -1; stAt = 0; stTry = 0; window.__amStuck = false; return; }
      if (Math.abs(t - stT) > 0.2) { stT = t; stAt = Date.now(); stTry = 0; window.__amStuck = false; return; }
      const dt = Date.now() - stAt; if (dt < 5000) return; window.__amStuck = true;
      if (m.__native) { if (dt > 5000 + stTry * 12000) { stTry++; Promise.resolve(m.play()).catch(() => {}); } return; }   /* 앱 재생기: 자리 옮기기·곡 다시 열기는 받아 둔 소리를 버려 더 안 이어짐 → 가볍게 '재생'만, 포기하지 않고 12초마다 (형 12/23) */
      if (stTry === 0) { stTry = 1; Promise.resolve(m.play()).catch(() => {}); return; }
      if (stTry === 1 && dt > 9000) { stTry = 2; Promise.resolve(m.seekToTime(t + 0.5)).then(() => m.play()).catch(() => {}); return; }   /* 형 12/17 '바늘 들어서 옮겼을 때': 옮긴 자리에서 걸리면 그 자리 다시 이어 붙임이 먼저 */
      if (stTry === 2 && dt > 15000) { stTry = 3; Promise.resolve(m.changeToMediaAtIndex(m.nowPlayingItemIndex)).then(() => m.seekToTime(t)).then(() => m.play()).catch(() => {}); return; }
      if (stTry === 3 && dt > 24000) { stTry = 4; if (d && d - t < 30) adv(m.nowPlayingItemIndex, curId()); } }, 1000); };   /* 그래도 안 되고 곡 끝 무렵이면 다음 곡 */
  prep();
  /* 아이폰: 바늘을 끌어 놓는 건 '누름'으로 안 쳐서 소리가 막힘 → 데모처럼 한 줄 안내, 다음 톡에 바로 재생 */
  const TOUCH = Q.get('phone') === '1' || matchMedia('(pointer: coarse)').matches;
  let pending = null, tip = null;
  const showTip = (on) => { if (!on) { if (tip) tip.style.display = 'none'; return; } if (!tip) { tip = document.createElement('div'); tip.textContent = 'Tap once for sound'; tip.style.cssText = 'position:fixed;left:50%;top:45%;transform:translateX(-50%);z-index:40;padding:5px 16px;border-radius:7px;background:rgba(20,20,22,.8);color:#fff;font-size:13px;pointer-events:none;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)'; document.body.appendChild(tip); } tip.style.display = ''; clearTimeout(showTip.t); showTip.t = setTimeout(() => showTip(false), 4000); };
  const seekF = (f, i) => { if ((f || 0) <= 0.01) return; const t0 = Date.now(), my = (seekF.n = (seekF.n || 0) + 1); let lastTry = 0;   /* 형 2026-12-10 '1분30초에 바늘 놓았는데 처음부터': 0.6초 한 번만 옮기던 것 — 곡이 실제로 흐를 때까지 기다렸다가 그 자리에 닿을 때까지 다시 옮김 (최대 8초) */
    const tick = () => { if (my !== seekF.n || !mk || Date.now() - t0 > 8000) return; if (mk.nowPlayingItemIndex !== i) return void setTimeout(tick, 250); const d = mk.currentPlaybackDuration || 0, cur = mk.currentPlaybackTime || 0; if (!d || !mk.isPlaying) return void setTimeout(tick, 250); const t = d * f; if (Math.abs(cur - t) < 2.5) return; if (Date.now() - lastTry > 1200) { lastTry = Date.now(); mk.seekToTime(t).catch(() => {}); } setTimeout(tick, 250); }; setTimeout(tick, 150); };
  /* 앱 전용 재생기는 '누름'이 필요 없음 → 안내 대신 조용히 다시 틂 (형 12/23: 늦게 시작한 것뿐인데 안내가 뜨고, 다음에 누른 볼륨이 곡을 다시 틀었음) */
  let reTry = 0; const blocked = (i, f) => { if (mk && mk.__native) { pending = null; if (Date.now() - reTry < 4000) return; reTry = Date.now(); setTimeout(() => { if (want && mk && mk.__native && !mk.isPlaying) Promise.resolve(mk.play()).catch(() => {}); }, 700); return; } pending = { i, f }; showTip(true); };
  const go = (i, f) => { /* 누른 순간 그대로 (await 없이) */ const p = mk.nowPlayingItemIndex === i && mk.nowPlayingItem ? mk.play() : mk.changeToMediaAtIndex(i); Promise.resolve(p).then(() => { pending = null; seekF(f, i); if (want && !mk.isPlaying) return mk.play(); }).catch((e) => { if (TOUCH && want) blocked(i, f); });
    if (!TOUCH) setTimeout(() => { if (want && !pending && mk && !mk.isPlaying && state() === 'stopped') mk.play().catch(() => {}); }, 3000); /* 형 2026-12-09 '애플 재생 안 됨': 곡을 바꿨는데 0:00 '정지'로 서 있으면 한 번 더 재생 */ };
  const onTap = () => { if (!pending || !mk || !queued) return; const x = pending; pending = null; showTip(false); go(x.i, x.f); };
  if (TOUCH) for (const t of ['touchend', 'click']) addEventListener(t, onTap, true);
  const start = async (i, f) => { try { localStorage.setItem('apLast', 'apple'); } catch (e) {}
    try { if (localStorage.getItem('apOut') === 'roon') { localStorage.setItem('apOut', 'dev'); dispatchEvent(new CustomEvent('apout')); } } catch (e) {} /* Apple Music은 Roon으로 못 보냄 → 출력을 '이 기기'로 바꿔 둠 (형 2026-12-07). Roon 곡을 틀면 다시 'DAC · Roon'으로 저절로 */
    want = true; hushRoon(); i = i || 0; qChk();
    if (cont && mk) { mk.play().catch(() => { if (TOUCH) blocked(0, 0); }); return; } /* 이어 듣기 중엔 지금 방송 곡을 그대로 */
    if (!mk || !queued) { await prep(); if (!queued) return; if (TOUCH) { blocked(i, f); return; } } /* 아직 준비 안 됐으면: 아이폰은 다음 톡에 */
    go(i, f);
    if (TOUCH) setTimeout(() => { if (want && !pending && !mk.isPlaying && state() !== 'playing') blocked(i, f); }, 2500); /* 조용히 막힌 경우도 */ };
  const idx = () => (mk && mk.nowPlayingItemIndex >= 0 ? mk.nowPlayingItemIndex : 0);
  const PS = () => (window.MusicKit && window.MusicKit.PlaybackStates) || {};
  const state = () => { if (!mk || !mk.nowPlayingItem) return 'stopped'; const s = mk.playbackState, P = PS();
    if (window.__amStuck) return 'paused'; /* 걸려서 시간이 안 가면 판도 멈춤 (형 12/17) */ if (mk.isPlaying || (want && !pending && [P.loading, P.seeking, P.waiting, P.stalled].includes(s))) return 'playing'; /* 아이폰이 막아 '한 번 누르기'를 기다리는 중엔 재생 아님 (형 2026-12-08) */ if (s === P.paused) return 'paused'; return 'stopped'; };
  /* 지금 나오는 음질 (앱에서만 알 수 있음, 웹은 이름만) — 형 12/23 */ const amFmt = () => { const q = { atmos: 'Dolby Atmos', dolby: 'Dolby Audio', hires: 'Hi-Res Lossless', lossless: 'Lossless', aac: 'AAC', spatial: 'Spatial Audio' }[mk && mk.__native ? mk.__av : '']; return 'Apple Music' + (q ? ' · ' + q : ''); };
  const now = () => { const t = A && A.tracks[idx()], it = mk && mk.nowPlayingItem;
    if (cont && it) { const a = it.attributes || {}; return { ok: true, zone: 'apple', selected: 'apple', state: state(), line1: a.name || it.title || '', line2: a.artistName || '', line3: a.albumName || '', cover: art(a.artwork, 600), format: amFmt(), seek: mk.currentPlaybackTime || 0, length: mk.currentPlaybackDuration || 0,
      volume: { type: 'number', value: Math.round((mk.volume ?? apVol0()) * 100), min: 0, max: 100, muted: false }, can: { prev: false, next: true, pause: true, play: true } }; } /* 이어 듣기: 지금 곡 그대로 */
    return { ok: true, zone: 'apple', selected: 'apple', state: state(), aidx: mk && mk.nowPlayingItem ? idx() : undefined, composer: (t && t.comp) || '', /* 형 2026-12-10: 작곡가 */ /* 형 2026-12-09 '같은 이름 곡(City of Stars 둘)': 곡 번호를 바로 */ line1: (t && t.title) || (it && it.title) || '', line2: A ? A.artist : '', line3: A ? A.title : '', format: mk && !mk.isAuthorized ? 'Apple Music · Preview' : amFmt(),
      seek: (mk && mk.currentPlaybackTime) || 0, length: (mk && mk.currentPlaybackDuration) || (t && t.secs) || 0,
      volume: { type: 'number', value: Math.round(((mk && mk.volume) ?? apVol0()) * 100), min: 0, max: 100, muted: false }, can: { prev: true, next: true, pause: true, play: true } }; };
  window.fetch = (u, opt = {}) => {
    let p = ''; try { p = new URL(String(u), location.href).pathname; } catch (e) {}
    let b = {}; try { b = opt.body ? JSON.parse(opt.body) : {}; } catch (e) {}
    if (/\/api\/album\/am-/.test(p)) return albumP.then((a) => J(a)).catch(() => J({ id: 'am-' + AID, title: '', artist: '', tracks: [] }));
    if (p === '/rl/now') return J(now());
    if (p === '/rl/tracks' && cont) { const n = now(); return J({ ok: true, album: n.line3, artist: n.line2, tracks: [{ title: n.line1 }] }); }
    if (p === '/rl/tracks') return albumP.then((a) => J({ ok: true, album: a.title, artist: a.artist, tracks: a.tracks.map((t) => ({ title: t.title })) })).catch(() => J({ ok: false }));
    if (p === '/rl/control') { const a = b.action; if (!mk) return J({ ok: false }); if (a !== 'play') seekF.n = (seekF.n || 0) + 1;
      if (a === 'pause') { want = false; pending = null; mk.pause(); }
      else if (a === 'play') { want = true; hushRoon(); qChk(); /* 첫 곡에 바늘을 놓으면 여기로 옴 — Roon도 멈춰야 두 군데서 안 남 (형 2026-12-07) */ if (queued) mk.play().catch(() => { if (TOUCH) blocked(idx(), 0); }); else return start(0, 0).then(() => J({ ok: true })); }
      else if (a === 'playpause') { if (mk.isPlaying) { want = false; mk.pause(); } else { want = true; hushRoon(); mk.play().catch(() => { if (TOUCH) blocked(idx(), 0); }); } }
      else if (a === 'stop') { want = false; pending = null; mk.stop(); }
      else if (a === 'next') mk.skipToNextItem().catch(() => {});
      else if (a === 'previous') mk.skipToPreviousItem().catch(() => {});
      return J({ ok: true }); }
    if (p === '/rl/seek') { seekF.n = (seekF.n || 0) + 1; /* 앞서 기다리던 자리 옮기기 취소 */ if (mk) { const d = mk.currentPlaybackDuration || 0; mk.seekToTime(d * (b.fraction || 0)).catch(() => {}); } return J({ ok: true }); }
    if (p === '/rl/volume') { { const v = Math.max(0, Math.min(100, Number(b.value) || 0)); if (mk) mk.volume = v / 100; try { localStorage.setItem('apVol', String(Math.round(v))); } catch (e) {} } return J({ ok: true }); }
    if (p === '/api/play' || p === '/rl/tracks/play') return start(b.index || 0, b.fraction || 0).then(() => J({ ok: true })).catch(() => J({ ok: false }));
    if (p.startsWith('/rl/library/') || p === '/rl/search' || p === '/rl/play' || p === '/rl/status' || p === '/rl/zone') { if (window.apHome) return real(u, opt); /* 앨범 판의 Roon 칸은 진짜 Roon으로 */
      const q = String(u).includes('?') ? String(u).slice(String(u).indexOf('?')) : ''; return (async () => { const c = window.apConnBase() || await window.apConnFind({ ask: 1 }); if (!c) throw new Error('no connect'); return real(c + p.slice(3) + q, opt); })(); }
    if (p.startsWith('/rl/')) return J({ ok: false });
    return real(u, opt);
  };
  document.documentElement.classList.add('am');
  /* 앨범 하트 (형 2026-12-09 '듣다 보니 좋은데 앨범 즐겨찾기'): 누르면 그 앨범을 Apple Music 보관함에 넣고 즐겨찾기(★)도 붙임. 다시 누르면 즐겨찾기만 뺌(보관함은 Apple이 빼기를 못 하게 해서 그대로).
     이어 듣기 중엔 지금 나오는 곡의 앨범. 로그인했을 때만 보임. 아이폰=곡 정보 오른쪽 위, 데스크탑=곡 제목 옆. 되돌리려면 이 묶음과 index.html 의 #amfav 줄 지우기 */
  { const API = 'https://api.music.apple.com';
    const call = async (path, method, body) => { const m = await loadMK(); const r = await real(API + path, { method: method || 'GET', headers: Object.assign({ Authorization: 'Bearer ' + m.developerToken, 'Music-User-Token': m.musicUserToken || '' }, body ? { 'Content-Type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined }); if (r.status === 404) return null; if (!r.ok) throw new Error('am ' + r.status); return r.status === 204 || r.status === 202 ? {} : r.json().catch(() => ({})); };
    const songAlb = {}; const curAlbum = async () => { if (!cont) return AID; const it = mk && mk.nowPlayingItem; const sid = it && it.id; if (!sid) return ''; if (songAlb[sid] === undefined) { songAlb[sid] = ''; try { const r = await call('/v1/catalog/' + sf() + '/songs/' + encodeURIComponent(sid) + '?include=albums'); const x = ((r || {}).data || [])[0]; songAlb[sid] = ((((x || {}).relationships || {}).albums || {}).data || [])[0] ? x.relationships.albums.data[0].id : ''; } catch (e) { delete songAlb[sid]; } } return songAlb[sid] || ''; };
    const kind = (id) => (String(id).startsWith('l.') ? 'library-albums' : 'albums');
    const getFav = async (id) => { const r = await call('/v1/me/ratings/' + kind(id) + '/' + encodeURIComponent(id)); const x = ((r || {}).data || [])[0]; return !!(x && x.attributes && x.attributes.value === 1); };
    const setFav = async (id, on) => { if (on) { if (kind(id) === 'albums') { const r = await call('/v1/me/library?ids[albums]=' + encodeURIComponent(id), 'POST'); if (r === null) throw new Error('am add 404'); try { localStorage.removeItem('apAmLib'); } catch (e) {} } /* 형 2026-12-09 '안 들어온 듯': 404도 실패로 보고, 저장해 둔 보관함 목록을 지워 다음에 새로 받게 */ await call('/v1/me/ratings/' + kind(id) + '/' + encodeURIComponent(id), 'PUT', { type: 'rating', attributes: { value: 1 } }); } else await call('/v1/me/ratings/' + kind(id) + '/' + encodeURIComponent(id), 'DELETE'); };
    let cur = '', fav = false, busy = false;
    const paint = () => document.querySelectorAll('.amfav:not(.myfav)').forEach((b) => { b.hidden = !(mk && mk.isAuthorized && cur); b.classList.toggle('on', fav); b.setAttribute('aria-pressed', fav ? 'true' : 'false'); });
    const tick = async () => { if (busy) return; if (!(mk && mk.isAuthorized)) { cur = ''; paint(); return; } let id = ''; try { id = await curAlbum(); } catch (e) {} if (id !== cur) { cur = id; fav = false; paint(); if (id) try { const f = await getFav(id); if (cur === id) { fav = f; paint(); } } catch (e) {} } };
    const mount = () => { const ppNow = document.querySelector('#pp .t-now'); if (ppNow && !ppNow.querySelector('.amfav')) { const b = mk0(); ppNow.appendChild(b); } const ht = document.getElementById('h-tt'); if (ht && !document.querySelector('#info .amfav')) ht.insertAdjacentElement('afterend', mk0()); };
    const mk0 = () => { const b = document.createElement('button'); b.type = 'button'; b.className = 'amfav'; b.hidden = true; b.setAttribute('aria-label', 'Favorite album'); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z"/></svg>';
      b.addEventListener('click', async (e) => { e.stopPropagation(); e.preventDefault(); if (busy || !cur) return; const id = cur, to = !fav; busy = true; fav = to; paint(); try { await setFav(id, to); } catch (err) { if (cur === id) fav = !to; paint(); } busy = false; }); return b; };
    /* 형 2026-12-11 '하트 하나로 같이': 하트 단추는 myalbums.js(내 앨범)가 그림 — 여기선 Apple 쪽 넣기·빼기만 빌려줌. 예전 단추로 되돌리려면 아래 mount() 다시 부르기 */
    window.apAmFav = { cur: () => cur, ok: () => !!(mk && mk.isAuthorized && cur), set: async (on) => { if (!cur) return; fav = on; await setFav(cur, on); },
      favs: async (ids) => { const out = []; for (let i = 0; i < ids.length; i += 50) { const part = ids.slice(i, i + 50); try { const r = await call('/v1/me/ratings/library-albums?ids=' + part.map(encodeURIComponent).join(',')); ((r || {}).data || []).forEach((x) => { if (x.attributes && x.attributes.value === 1) out.push(x.id); }); } catch (e) {} } return out; }, /* 하트(즐겨찾기) 붙은 보관함 앨범 id들 — 내 앨범 시험 채우기용 */
      genre: async (id) => { const r = await call('/v1/' + (kind(id) === 'albums' ? 'catalog/' + sf() + '/albums/' : 'me/library/albums/') + encodeURIComponent(id)); const x = ((r || {}).data || [])[0]; const g = ((x && x.attributes && x.attributes.genreNames) || []).filter((n) => n !== 'Music'); return g[0] || ''; } };
    setInterval(() => { tick(); }, 2000); }
}
