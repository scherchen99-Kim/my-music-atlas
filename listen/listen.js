// Album Library — Listening Room: vinyl's 3D deck (MIT, Guillermo Rauch) driven by Roon.
// The record's grooves are laid out from the album's track list (one band per track, a wider gap between),
// the needle follows Roon's playback, and dropping the needle plays from that spot.
import { Renderer } from './vinyl/render.js?v=1795915630';
import { setCover } from './vinyl/label.js';
import { TAU } from './vinyl/dsp.js';
import { R_DISC, R_LEADIN, R_PROGRAM, R_PROGRAM_MIN, R_LOCK, R_LABEL, TAB_PER_REV, W33, PIVOT_X, PIVOT_Y, ALPHA_REST,
  alphaForRadius, stylusXY, grooveRadius, thetaForRadius } from './vinyl/geometry.js';

const $ = (id) => document.getElementById(id), O = location.origin;
const Q = new URLSearchParams(location.search);
const norm = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9가-힣]+/g, '');
const fmt = (s) => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
// The Classical Atlas에서 열면(src=atlas): Roon 서버는 8794, 음반 정보·재생 시작은 부모 창(Atlas 상세창)이 맡음 (형 2026-11-28)
// 공개용(src=pub): 방문자 컴퓨터의 Roon 연결 프로그램(0.6.0+, 부모 창의 ATLAS_HB = 127.0.0.1:8795 또는 중계소)으로 (형 2026-11-29)
const PUB = Q.get('src') === 'pub', ATLAS = Q.get('src') === 'atlas' || PUB;
const RL = PUB ? (() => { try { return String(parent.ATLAS_HB || 'http://127.0.0.1:8795'); } catch (e) { return 'http://127.0.0.1:8795'; } })() : ATLAS ? 'http://' + (location.hostname || '127.0.0.1') + ':8794' : O + '/rl';
let pubOk = !PUB; // 공개용: 연결 프로그램 0.6.0+가 켜져 있어야 재생
// 메인 화면 칸(mini=1): 지금 Roon에서 나오는 음반을 작은 턴테이블로만 보여 줌 — 조작·소리 없음. now=1: 지금 나오는 음반으로 방을 엶 (형 2026-11-29)
const MINI = Q.get('mini') === '1', NOWM = MINI || Q.get('now') === '1';
if (MINI) document.documentElement.classList.add('mini');
// 아이폰 가로(phone=1, 형 2026-11-29): 화면 가득 턴테이블만 — 보기·색·소리 메뉴 없이 아날로그 조작만, 세로로 돌리면 부모 창이 닫음(음악은 계속)
const PHONE = Q.get('phone') === '1'; if (PHONE) document.documentElement.classList.add('phone');
if (PHONE && Q.get('rot') === '1') document.documentElement.classList.add('rot'); // 세로 고정 폰: 부모 창이 눕혀서 띄움 → 돌려서 닫을 수 없으니 × 보임
if (MINI && Q.get('lb') === '0') document.documentElement.classList.add('nolb'); // 노란 NOW PLAYING은 부모 창이 그림 (어두운 스킨에서도 노랗게)
const AP = () => { try { return parent !== window ? parent : null; } catch (e) { return null; } };
const post = (u, b) => fetch((u.startsWith('/rl/') ? RL + u.slice(3) : O + u), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }).then((r) => r.json()).catch(() => ({}));

const canvas = $('c');
let renderer;
try { renderer = new Renderer(canvas); } catch (e) { $('err').style.display = 'grid'; $('err').textContent = '이 브라우저는 3D(WebGL2)를 지원하지 않아요.'; throw e; }

// 고정 보기 (형 2026-11-28: 곡 찾기는 위에서 본 게 정확) — TOP / 오른쪽 45° / 왼쪽 45°
// k = 거리(작을수록 크게), y = 화면 위로 올림 — 형 2026-11-28 캡처 크기·위치로 고정
const VIEWS = { top: { az: 0, el: 1.55, k: 0.651, y: 0.07 }, r45: { az: -0.785, el: 0.62, k: 0.64, y: 0.12 }, l45: { az: 0.785, el: 0.62, k: 0.688, y: 0.13 }, front: { az: 0, el: 0.74, k: 0.67, y: 0.10 }, phone: { az: 0, el: 0.74, k: 0.8, y: 0.04 }, ph_top: { az: 0, el: 1.55, k: 0.86, y: -0.02 }, ph_r45: { az: -0.785, el: 0.62, k: 1.06, y: 0.07 }, ph_l45: { az: 0.785, el: 0.62, k: 1.02, y: 0.03 }, mini: { az: -0.35, el: 0.55, k: 0.6, y: 0.1 }, miniTop: { az: 0.5, el: 1.5, k: 0.36, y: 0.0 }, miniSide: { az: 0, el: 0.26, k: 0.58, y: 0.02 } }, FREE = { k: 0.7, y: 0.05 }; let freeK = 1; // FREE에서만 휠·손가락 확대, 오른쪽 버튼(또는 Shift)으로 끌면 이동 (형 2026-11-28: 재미로)
let view = PHONE ? 'phone' : (() => { try { const v = localStorage.getItem('alListenView'); return v === 'free' ? '' : VIEWS[v] ? v : 'front'; } catch (e) { return 'front'; } })(), camT = null;
const AZ0 = (VIEWS[view] || VIEWS.r45).az, EL0 = (VIEWS[view] || VIEWS.r45).el;
const S = { pan: [0, 0], az: AZ0, el: EL0, zoom: 0, zoomT: 0, thp: 0, al: ALPHA_REST, zt: 5e-3, motor: false };
let power = false; // START/STOP 버튼 = 모터 (형 2026-11-28): 켜면 판이 돌고, 끄면 천천히 멈춤 · 바늘이 판 위면 소리도 멈췄다가 다시 켜면 이어서
let now = null, nowAt = 0, album = null, rec = null, drag = null, hold = null, parked = false, lastState = ''; // parked: 바늘을 거치대에 올려 둠 // hold: 놓은 자리에 바늘을 붙잡아 둠 — 고른 곡이 실제로 나올 때까지

// ---------- album: who, which tracks, how long ----------
async function loadAlbum(id, title) {
  if (ATLAS) { // Atlas: 부모 창이 지금 상세창의 음반 정보를 줌 (메인 칸·now 모드는 지금 Roon에서 나오는 음반)
    let a = null;
    if (NOWM) { let n = null; try { n = await fetch(RL + '/now', { cache: 'no-store' }).then((r) => r.json()); } catch (e) {}
      if (n && n.ok && n.line3) { a = { kind: n.dac ? 'nas' : 'roon', title: n.line3, roonAlbum: n.line3, artist: String(n.line2 || '').split(' / ')[0], cover: n.image ? RL + '/img?key=' + n.image + '&s=600' : '', tracks: [] };
        if (PUB) a.tracks = (await pubTracks(n.line3)).map((t) => ({ title: t.title, secs: t.d }));
        else if (!n.dac) { try { const d = await fetch(RL + '/tracks', { cache: 'no-store' }).then((r) => r.json()); if (d && d.ok) a.tracks = (d.tracks || []).map((t) => ({ title: String(t.title || '').replace(/^\s*(?:\d+-)?\d+\.\s*/, ''), secs: 0 })); } catch (e) {} } }
      a = a || { title: '', tracks: [] }; if (PUB && a.tracks) a.tracks = a.tracks.map((t) => ({ title: t.title, secs: t.secs || t.d || 0 })); }
    else { try { a = AP() && AP().atlasListenInfo && AP().atlasListenInfo(); } catch (e) {} }
    a = a || { title: title || '', artist: '', tracks: [] };
    let tracks = (a.tracks || []).map((t) => ({ title: t.title || '', d: Number(t.secs) || 0 }));
    if (!tracks.length && PUB) tracks = await pubTracks(a.title);
    if (!tracks.length && !PUB && (a.query || a.title)) { // 코부즈(6개 카테고리): Roon에서 곡 목록만 받아 옴 (길이는 몰라서 고르게)
      try { const d = await fetch(RL + '/tracks?album=' + encodeURIComponent(a.roonAlbum || a.query || a.title) + '&artist=' + encodeURIComponent(a.roonArtist || ''), { cache: 'no-store' }).then((r) => r.json());
        if (d && d.ok) { tracks = (d.tracks || []).map((t) => ({ title: String(t.title || '').replace(/^\s*(?:\d+-)?\d+\.\s*/, ''), d: 0 })); if (d.album) a.roonAlbum = d.album; } } catch (e) {}
    }
    return { id: a.id || '', kind: a.kind || '', title: a.title || '', roonAlbum: a.roonAlbum || '', artist: a.artist || '', cover: a.cover || '', year: a.year || '', format: a.format || '', tracks };
  }
  let a = null;
  if (id) { try { a = await fetch(O + '/api/album/' + encodeURIComponent(id)).then((r) => r.json()); } catch (e) {} }
  if ((!a || !a.tracks) && title) {
    try { const all = (await fetch(O + '/api/albums').then((r) => r.json())).albums || []; const hit = all.find((x) => norm(x.title) === norm(title));
      if (hit) a = await fetch(O + '/api/album/' + encodeURIComponent(hit.id)).then((r) => r.json()); } catch (e) {}
  }
  if (!a) a = { id: id || '', title: title || '', artist: '', tracks: [] };
  return { id: a.id || id, title: a.title || title || '', artist: a.artist || '', cover: a.cover || '', year: a.year || '', format: a.format || '', tracks: (a.tracks || []).map((t) => ({ title: t.title || '', d: Number(t.secs) || 0 })) };
}
// Roon's own titles for the playing album (to know which track is on), kept by album name
const RLT = {};
async function roonTracks(name) {
  const k = norm(name); if (RLT[k] !== undefined) return RLT[k]; RLT[k] = null;
  try { const d = await fetch(RL + '/tracks', { cache: 'no-store' }).then((r) => r.json()); if (d && d.ok && norm(d.album) === k) RLT[k] = { album: d.album, artist: d.artist, titles: (d.tracks || []).map((t) => norm(String(t.title).replace(/^\s*(?:\d+-)?\d+\.\s*/, ''))) }; } catch (e) {}
  return RLT[k];
}

// ---------- the record: grooves laid out from the track list ----------
function makeRecord(tracks) {
  const n = Math.max(1, tracks.length), known = tracks.filter((t) => t.d > 0), avg = known.length ? known.reduce((s, t) => s + t.d, 0) / known.length : 240;
  const durs = (tracks.length ? tracks : [{ d: 240 }]).map((t) => t.d || avg), total = durs.reduce((s, d) => s + d, 0);
  const PR = 640, GAP = 3, GP = 3.2;                                   // programme revolutions, gap revolutions, gap pitch factor
  const revs = durs.map((d) => Math.max(12, d / total * PR)), gapRevs = (n - 1) * GAP;
  const pitch = (R_PROGRAM - R_PROGRAM_MIN) / (revs.reduce((s, r) => s + r, 0) + gapRevs * GP);
  const segs = [{ revs: 3, dr: (R_LEADIN - R_PROGRAM) / 3, kind: 'in' }];
  revs.forEach((r, i) => { segs.push({ revs: r, dr: pitch, kind: 'm', i }); if (i < n - 1) segs.push({ revs: GAP, dr: pitch * GP, kind: 'gap' }); });
  segs.push({ revs: 4, dr: (R_PROGRAM_MIN - R_LOCK) / 4, kind: 'out' }, { revs: 1.2, dr: 0, kind: 'lock' });
  const rTab = [], tr = [], vis = []; let r = R_LEADIN, rev = 0;
  for (const s of segs) {
    const k = Math.round(s.revs * TAB_PER_REV), th0 = rev * TAU;
    for (let j = 0; j < k; j++) { rTab.push(r); r -= s.dr / TAB_PER_REV; }
    rev += k / TAB_PER_REV;
    if (s.kind === 'm') tr[s.i] = { theta0: th0, theta1: rev * TAU };
    for (let q = Math.floor(th0 / TAU); q < Math.ceil(rev); q++) vis[q] = s.kind;
  }
  rTab.push(r);
  const cols = 256, rows = Math.ceil(rev) + 1, data = new Uint8Array(rows * cols);
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let q = 0; q < rows; q++) {
    const kind = vis[q] || 'out', base = kind === 'm' ? 110 + 70 * (0.5 + 0.5 * Math.sin(q / 23) * Math.sin(q / 7.3)) : kind === 'gap' ? 4 : 10;
    for (let c = 0; c < cols; c++) data[q * cols + c] = Math.max(0, Math.min(255, base + (kind === 'm' ? (rnd() - 0.5) * 70 : 0)));
  }
  const thetaEnd = (rTab.length - 1) * TAU / TAB_PER_REV;
  return { rec: { rTab: Float64Array.from(rTab), thetaEnd, warp: [], ecc: [0, 0], scratches: [], condition: { dust: 0.12 }, tracks: tracks.map((t) => ({ title: t.title })) }, vis: { data, cols, rows }, tr };
}
async function useAlbum(a) {
  album = a; const built = makeRecord(a.tracks); rec = built;
  const img = new Image(); img.crossOrigin = 'anonymous';
  img.onload = () => { setCover(img); renderer.setRecord(built.rec, built.vis); };
  img.onerror = () => { setCover(null); renderer.setRecord(built.rec, built.vis); };
  const cv = a.cover || '', far = ATLAS && /^https:/i.test(cv); // http 주소(8792·8794 자체 표지)는 그대로 // Atlas: 바깥 사이트 표지는 8794 중계로 (라벨에 그리려면)
  img.src = far ? RL + '/cover?u=' + encodeURIComponent(cv) : (ATLAS && cv ? cv + (cv.includes('?') ? '&' : '?') + 'lp=1' : cv); // 상세창이 CORS 없이 받아 둔 같은 그림(캐시)을 피하려고 주소를 살짝 바꿈 if (!cv) img.onerror();
  renderer.setRecord(built.rec, built.vis);
  $('h-al').textContent = a.artist || ''; $('h-tt').textContent = a.title || ''; $('i-cv').src = a.cover || '';
  const tot = a.tracks.reduce((s, t) => s + (t.d || 0), 0);
  $('i-meta').innerHTML = [a.year ? a.year : '', a.tracks.length ? a.tracks.length + ' tracks' + (tot ? ' · ' + fmt(tot) : '') : '', a.format || ''].filter(Boolean).join('<br>');
  $('list').innerHTML = a.tracks.map((t, i) => '<button data-i="' + i + '"><i>' + String(i + 1).padStart(2, '0') + '</i><span>' + String(t.title).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])) + '</span></button>').join('');
}

// ---------- playback state from Roon ----------
let alias = '', aliasWait = null, endSeen = 0; // Roon 쪽 음반 이름이 우리 이름과 다를 때, 우리가 튼 직후 바뀐 이름을 같은 음반으로 기억
function mine() { return !!(now && now.ok && album && (norm(now.line3) === norm(album.title) || (album.roonAlbum && norm(now.line3) === norm(album.roonAlbum)) || (alias && norm(now.line3) === alias))); }
function where() { // { idx, frac } of the playing track, or null
  if (!mine()) return null;
  const R = RLT[norm(now.line3)], l1 = norm(now.line1); let idx = -1;
  if (now.dac && now.nas && Number.isInteger(now.nas.track)) idx = now.nas.track; // NAS 파일 재생기: 곡 번호를 바로 알려 줌
  else if (R && R.titles) { idx = R.titles.findIndex((t) => t === l1); if (idx < 0) idx = R.titles.findIndex((t) => l1 && (t.includes(l1) || l1.includes(t))); } else roonTracks(now.line3);
  if (idx < 0) idx = album.tracks.findIndex((t) => norm(t.title) === l1); if (idx < 0) idx = 0;
  let pos = Number(now.seek) || 0; const len = Number(now.length) || 0; if (now.state === 'playing') pos += (Date.now() - nowAt) / 1000;
  return { idx, frac: len ? Math.min(1, pos / len) : 0, pos, len };
}
let miniBusy = false;
async function poll() {
  try { now = await fetch(RL + '/now', { cache: 'no-store' }).then((r) => r.json()); nowAt = Date.now(); } catch (e) {}
  // 오토 리턴 (형 2026-11-28): 마지막 곡이 끝나면 바늘이 들려 거치대로, 판은 천천히 멈춤 · Roon이 다른 음반을 이어 틀면 멈춤
  { const w = where(), last = album ? album.tracks.length - 1 : -1;
    if (w && w.idx === last && w.frac > 0.9) endSeen = Date.now();
    const ended = !w || w.idx !== last || now.state === 'stopped'; // 다른 음반·다른 곡으로 넘어갔거나 멈춤
    if (endSeen && !parked && !hold && !cue && Date.now() - endSeen < 15000 && ended) {
      endSeen = 0; parked = true; power = false;
      if (now && now.ok && now.state === 'playing') post('/rl/control', { action: 'pause', zone: now.selected || now.zone || '' });
    } }
  if (aliasWait && now && now.ok && now.line3) { if (Date.now() > aliasWait.until) aliasWait = null; else if (norm(now.line3) !== aliasWait.from) { alias = norm(now.line3); aliasWait = null; } }
  if (now && now.state === 'playing' && lastState && lastState !== 'playing') { if (mine()) power = true; if (parked && !hold) parked = false; } if (now) lastState = now.state;
  if (ATLAS) atlasPend();
  if (PUB && pubOk && album && mine() && !album.__q && now.state === 'playing') { album.__q = 1; pubTracks(album.title).then((t) => { if (t.length && t.length !== album.tracks.length) { album.tracks = t; useAlbum(album); } }); }
  if (MINI) { parked = !mine(); power = true; } // 메인 칸: 바늘은 판 위 그 자리, 판은 멈춤이어도 늘 돎 — 움직임이 있게 (형 2026-11-29)
  if (MINI && now && now.ok && album && norm(now.line3 || '') !== norm(album.title || '') && !miniBusy) { miniBusy = true; loadAlbum('', '').then(useAlbum).finally(() => { miniBusy = false; }); }
  setTimeout(poll, 1000);
}
function hud() {
  if (MINI) { const on = !!(album && album.title); $('m-lb').textContent = on ? 'NOW PLAYING' : 'LISTENING ROOM';
    $('m-tt').textContent = on ? album.title : '지금 나오는 음반이 없어요'; $('m-ar').textContent = on ? (album.artist || '') : '상세창의 3D 버튼으로 음반을 올려 보세요'; }
  const w = where();
  const ci = cue && cue.idx != null ? cue.idx : hold && hold.idx >= 0 ? hold.idx : w ? w.idx : -1; // 고른 곡으로 가는 동안엔 그 곡을 밝게
  document.querySelectorAll('#list button').forEach((b) => b.classList.toggle('cur', +b.dataset.i === ci));
  $('i-nt').textContent = w ? (album.tracks[w.idx] ? album.tracks[w.idx].title : now.line1) : (now && now.ok && now.line1 ? now.line1 : '');
  $('i-st').textContent = w ? (now.state === 'playing' ? 'NOW PLAYING' : now.state === 'paused' ? 'PAUSED' : 'STOPPED') : (now && now.ok && now.line3 ? 'NOW PLAYING · ' + now.line3 : '');
  $('i-bar').style.width = w ? (Math.min(1, w.frac) * 100).toFixed(1) + '%' : '0%';
  $('h-tm').innerHTML = w ? ('<span>TRACK ' + String(w.idx + 1).padStart(2, '0') + ' / ' + String(album.tracks.length).padStart(2, '0') + '</span><span>' + fmt(w.pos) + ' / ' + fmt(w.len) + '</span>') : ''; // 형 2026-11-28: 곡 번호와 시간을 양끝으로
}

// ---------- dropping the needle = play from there ----------
async function playAt(r) { endSeen = 0;
  if (!rec || !album) return;
  const zone = (now && (now.selected || now.zone)) || '';
  if (r > R_DISC || r < R_LABEL) { if (now && now.ok && now.state === 'playing') post('/rl/control', { action: 'pause', zone }); parked = true; hold = null; power = false; return; }  // 거치대에 올림: 그대로 둠
  parked = false; power = true; // 바늘을 판에 놓으면 모터도 켜짐
  const th = thetaForRadius(rec.rec.rTab, r); let idx = rec.tr.findIndex((t) => th < t.theta1); if (idx < 0) idx = rec.tr.length - 1;
  const t = rec.tr[idx]; let frac = Math.max(0, Math.min(0.97, (th - t.theta0) / (t.theta1 - t.theta0))); if (frac < 0.004) frac = 0; // 곡 첫머리면 정확히 처음부터
  hold = { idx, frac, until: Date.now() + 20000 }; // Roon이 실제로 그 위치를 알려 줄 때까지 바늘은 놓은 자리
  const w = where();
  if (PUB && !pubOk) { needNote(); return; }
  if (w && w.idx === idx) { await post('/rl/seek', { fraction: frac, zone }); post('/rl/control', { action: 'play', zone }); }
  else if (PUB && w) { if (!(await pubJump(idx, frac))) { aliasWait = null; atlasStart(idx, frac); } }
  else if (ATLAS && (!w || now.dac)) { aliasWait = w ? null : { from: norm(now && now.line3), until: Date.now() + 20000 }; atlasStart(idx, frac); } // Atlas: 부모 창의 재생(코부즈=Roon, NAS=파일 재생기) // 늘 재생 (바늘 들 때 멈췄을 수 있음)
  else if (w) { const m = RLT[norm(now.line3)] || { album: now.line3, artist: now.line2 }; await post('/rl/tracks/play', { index: idx, album: m.album, artist: m.artist, zone, fraction: frac }); }
  else { aliasWait = { from: norm(now && now.line3), until: Date.now() + 20000 }; await post('/api/play', { id: album.id, index: idx > 0 ? idx : null, zone, fraction: frac }); } // 음반 번호로 정확히 · 서버가 무음+위치 처리
}
// 바늘을 드는 순간 소리가 끊김 (형 2026-11-28: 최대한 아날로그처럼)
// 안 될 때는 원인별로 바로 할 일 한 줄만 (형 2026-11-29)
let needWhy = 'off';
function needNote() { const n = $('need'); if (!n) return;
  const M = { off: ['연결 프로그램이 꺼져 있어요', "응용 프로그램 폴더에서 'The Classical Atlas Roon'을 열어 주세요. 아직 없다면 받아서 설치해 주세요.", true],
    roon: ['Roon에서 허용이 필요해요', "Roon → 설정 → 확장에서 'The Classical Atlas' 옆 '허용(Enable)'을 눌러 주세요.", false],
    old: ['연결 프로그램을 새 버전으로', '받아서 한 번만 다시 설치해 주세요. 다음부터는 알아서 바뀌어요.', true] }[needWhy] || [];
  $('need-t').textContent = M[0] || 'Roon 사용자용'; $('need-s').textContent = M[1] || ''; $('need-a').hidden = !M[2]; n.hidden = false; }
if (PUB) (async () => { let h = null; try { const c = new AbortController(); setTimeout(() => c.abort(), 4000); h = await fetch(RL + '/hello', { cache: 'no-store', signal: c.signal }).then((r) => r.json()); } catch (e) {}
  pubOk = !!(h && h.connected && (h.features || []).includes('listen'));
  needWhy = !h || !h.app ? 'off' : !(h.features || []).includes('listen') ? 'old' : !h.connected ? 'roon' : '';
  if (!pubOk && !MINI) needNote(); })();
// ---------- 공개용: 곡 목록·곡 이동은 연결 프로그램의 재생 목록(queue)으로 ----------
const LTK = (t) => 'alLT:' + norm(t);
async function pubQueue() { try { const d = await fetch(RL + '/queue', { cache: 'no-store' }).then((r) => r.json()); return (d && d.ok && d.items) || []; } catch (e) { return []; } }
async function pubTracks(title) { // 이 음반이 지금 걸려 있으면 재생 목록에서, 아니면 전에 본 목록(이 브라우저에 기억)
  let saved = null; try { saved = JSON.parse(localStorage.getItem(LTK(title)) || 'null'); } catch (e) {}
  const q = (await pubQueue()).filter((i) => norm(i.album) === norm(title));
  if (q.length && (!saved || q.length >= saved.length)) { const t = q.map((i) => ({ title: i.title, d: Number(i.length) || 0 })); try { localStorage.setItem(LTK(title), JSON.stringify(t)); } catch (e) {} return t; }
  return saved || [];
}
async function pubJump(idx, frac) { // 재생 목록에서 그 곡을 찾아 그 곡부터 (못 찾으면 false)
  const want = album.tracks[idx] && norm(album.tracks[idx].title); if (!want) return false;
  const nth = album.tracks.slice(0, idx).filter((t) => norm(t.title) === want).length;
  const q = (await pubQueue()).filter((i) => norm(i.title) === want && norm(i.album) === norm(now.line3));
  const hit = q[Math.min(nth, q.length - 1)]; if (!hit) return false; // 재생 목록은 지금 곡부터라 앞 곡은 없음 → 못 찾으면 음반 처음부터
  await post('/rl/queue/play', { id: hit.id }); if (frac > 0.01) pend = { idx, frac, until: Date.now() + 15000, nas: true }; return true;
}
// Atlas: 음반 처음 재생은 부모 창에 맡기고, 곡·위치는 음반이 나오기 시작하면 맞춤
let pend = null;
function atlasStart(idx, frac) {
  try { AP() && AP().atlasListenStart && AP().atlasListenStart(idx); } catch (e) {}
  pend = { idx, frac, until: Date.now() + 25000, nas: album.kind === 'nas' };
}
function atlasPend() {
  if (!pend) return; if (Date.now() > pend.until) { pend = null; return; }
  const w = where(); if (!w || now.state !== 'playing') return;
  const zone = now.selected || now.zone || '', p = pend; pend = null;
  if (PUB && w.idx !== p.idx) { pubJump(p.idx, p.frac); return; }
  if (w.idx !== p.idx && !p.nas) { const m = RLT[norm(now.line3)] || { album: now.line3, artist: now.line2 }; post('/rl/tracks/play', { index: p.idx, album: m.album, artist: m.artist, zone, fraction: p.frac }); }
  else if (p.frac > 0.01) post('/rl/seek', { fraction: p.frac, zone });
}
function liftNeedle() { endSeen = 0; const zone = (now && (now.selected || now.zone)) || ''; if (now && now.ok && now.state === 'playing') { /* 어떤 음반이든 바늘 들면 끊김 */ post('/rl/control', { action: 'pause', zone }); now.state = 'paused'; } hold = { idx: -1, until: Date.now() + 30000 }; }
// 곡목을 누르면: 바늘이 들려 그 곡 홈으로 옮겨 가고, 내려앉는 순간에 소리 (형 2026-11-28 — 이 창에서만)
let cue = null;
function cueTo(r, idx) {
  if (cue && cue.raf) cancelAnimationFrame(cue.raf);
  const a0 = S.al, a1 = alphaForRadius(r), z0 = S.zt, t0 = performance.now(), LIFT = 350, MOVE = 400 + Math.abs(a1 - a0) * 2600, DROP = 450;
  hold = { idx: idx == null ? -1 : idx, until: Date.now() + 30000 };
  cue = { r, idx };
  const step = () => {
    const t = performance.now() - t0, e = (x) => x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
    if (t < LIFT) { S.zt = z0 + (5e-3 - z0) * e(t / LIFT); }
    else if (t < LIFT + MOVE) { S.zt = 5e-3; S.al = a0 + (a1 - a0) * e((t - LIFT) / MOVE); }
    else if (t < LIFT + MOVE + DROP) { S.al = a1; S.zt = 5e-3 * (1 - e((t - LIFT - MOVE) / DROP)); }
    else { S.al = a1; S.zt = 0; cue = null; playAt(r); return; }   // 바늘이 닿을 때 재생
    cue.raf = requestAnimationFrame(step);
  };
  cue.raf = requestAnimationFrame(step);
}
$('list').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || !rec) return; const t = rec.tr[+b.dataset.i]; if (!t) return;
  document.querySelectorAll('#list button').forEach((x) => x.classList.toggle('cur', x === b));
  liftNeedle(); parked = false; power = true;
  cueTo(grooveRadius(rec.rec.rTab, t.theta0 + 0.5), +b.dataset.i); });

// START/STOP 버튼 자리 (vinyl render.js buttons 첫 상자, 윗면 높이)
const onStart = (x, y) => { const p = renderer.pick(x, y, -0.018); return !!p && p[0] > -0.142 && p[0] < -0.094 && p[1] > -0.187 && p[1] < -0.155; };
// 둘째 버튼 = 곡 시작 (형 2026-11-28): 불 꺼진 상태에서 누르면 불이 켜지고 바늘이 첫 곡 시작점으로 가서 재생 · 불 켜진 상태에서 누르면 바늘이 거치대로 돌아감
const onCue = (x, y) => { const p = renderer.pick(x, y, -0.019); return !!p && p[0] > -0.091 && p[0] < -0.063 && p[1] > -0.189 && p[1] < -0.171; };
const needleOn = () => !parked && (!!cue || !!hold || !!where());
function cueButton() {
  if (!rec || !rec.tr[0]) return;
  if (needleOn()) { if (cue && cue.raf) cancelAnimationFrame(cue.raf); cue = null; liftNeedle(); playAt(1); return; } // 거치대로 (멈춤)
  liftNeedle(); parked = false; power = true;
  cueTo(grooveRadius(rec.rec.rTab, rec.tr[0].theta0 + 0.5), 0);
}
// 셋째 버튼 = 멈춤 (형 2026-11-28): 누르면 소리 멈추고 바늘이 거치대로, 돌아가는 동안 빨간불
const onStopBtn = (x, y) => { const p = renderer.pick(x, y, -0.019); return !!p && p[0] > -0.063 && p[0] < -0.035 && p[1] > -0.189 && p[1] < -0.171; };
let stopUntil = 0;
function stopButton() { if (cue && cue.raf) cancelAnimationFrame(cue.raf); cue = null; liftNeedle(); playAt(1); stopUntil = Date.now() + 700; }
// 오른쪽 슬라이더 = 볼륨 (형 2026-11-28, 원래는 피치): 뒤로 밀면 크게, 앞으로 당기면 작게 · Roon에서 바꾸면 손잡이도 따라옴
const FAD = { y0: -0.110, lo: -0.160, hi: -0.060, z: -0.013 };
let vol = null, volHoldTill = 0;   // vol: 0..1
const volInfo = () => (now && now.ok && now.volume && now.volume.type !== 'db' && now.volume.max > now.volume.min) ? now.volume : null;
const onFader = (x, y) => { const p = renderer.pick(x, y, FAD.z); const fy = FAD.y0 + (S.faderY || 0); return !!p && p[0] > 0.229 && p[0] < 0.259 && Math.abs(p[1] - fy) < 0.013; };
let volCur = null, volGoal = null, volLoop = null; // 소리는 손잡이를 따라가되 한 번에 확 뛰지 않게 (0.15초마다 최대 6씩)
function volPump() {
  const v = volInfo(); if (!v || volGoal == null) { volLoop = null; return; }
  if (volCur == null) volCur = v.value;
  if (volCur === volGoal) { volLoop = null; return; }
  volCur += Math.max(-6, Math.min(6, volGoal - volCur));
  post('/rl/volume', { value: volCur, zone: now.selected || now.zone || '' });
  volLoop = setTimeout(volPump, 150); volHoldTill = Date.now() + 1800;
}
function setVolFromY(py) {
  const v = volInfo(); if (!v) return;
  vol = Math.max(0, Math.min(1, (py - (FAD.lo + 0.008)) / (FAD.hi - FAD.lo - 0.016))); volHoldTill = Date.now() + 2500;
  volGoal = Math.round(v.min + vol * (v.max - v.min));
  if (!volLoop) { volCur = v.value; volPump(); }
}
function toggleMotor() {
  power = !power; const zone = (now && (now.selected || now.zone)) || '', w = where();
  if (!power) { if (now && now.ok && now.state === 'playing') { post('/rl/control', { action: 'pause', zone }); now.state = 'paused'; } hold = null; } // 판이 멈추면 소리도 멈춤, 바늘은 그 자리
  else if (w && !parked && !cue && S.zt < 1e-3 && now.state !== 'playing') setTimeout(() => { if (power && S.zt < 1e-3 && !parked) post('/rl/control', { action: 'play', zone }); }, 1200); // 판이 속도를 낸 뒤 이어서
}
// ---------- pointer: grab the arm, tap the record, or look around ----------
const armAngle = (p) => { const a = Math.atan2(p[1] - PIVOT_Y, p[0] - PIVOT_X); return a < 0 ? a + TAU : a; };
const touches = new Map();
canvas.addEventListener('pointerdown', (e) => {
  try { canvas.setPointerCapture(e.pointerId); } catch (x) {}
  touches.set(e.pointerId, [e.clientX, e.clientY]);
  if (!view && touches.size === 2) { const [a, b] = [...touches.values()]; drag = { type: 'pinch', d0: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, z0: freeK }; return; }
  if (onStart(e.clientX, e.clientY)) { drag = null; toggleMotor(); return; }
  if (onCue(e.clientX, e.clientY)) { drag = null; cueButton(); return; }
  if (onStopBtn(e.clientX, e.clientY)) { drag = null; stopButton(); return; }
  if (volInfo() && onFader(e.clientX, e.clientY)) { const p = renderer.pick(e.clientX, e.clientY, FAD.z); drag = { type: 'fader', off: p ? FAD.y0 + (S.faderY || 0) - p[1] : 0 }; canvas.style.cursor = 'grabbing'; return; }
  const pa = renderer.pick(e.clientX, e.clientY, 0.018), p = renderer.pick(e.clientX, e.clientY, 0);
  if (pa && renderer.armDistance(pa, S.al) < (e.pointerType === 'touch' ? 0.03 : 0.02)) { drag = { type: 'arm', off: S.al - armAngle(pa) }; liftNeedle(); }
  else if (p && Math.hypot(p[0], p[1]) < R_DISC) drag = { type: 'tap', p, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY };
  else drag = { type: !view && (e.button === 2 || e.shiftKey) ? 'pan' : 'orbit', x: e.clientX, y: e.clientY };
  canvas.style.cursor = 'grabbing';
});
canvas.addEventListener('pointermove', (e) => {
  if (touches.has(e.pointerId)) touches.set(e.pointerId, [e.clientX, e.clientY]);
  if (!drag) { canvas.style.cursor = onStart(e.clientX, e.clientY) || onCue(e.clientX, e.clientY) || onStopBtn(e.clientX, e.clientY) ? 'pointer' : volInfo() && onFader(e.clientX, e.clientY) ? 'ns-resize' : 'grab'; return; }
  if (drag.type === 'pinch') { const [a, b] = [...touches.values()]; if (b) freeK = Math.max(0.35, Math.min(1.8, drag.z0 * drag.d0 / (Math.hypot(a[0] - b[0], a[1] - b[1]) || 1))); return; }
  if (drag.type === 'fader') { const p = renderer.pick(e.clientX, e.clientY, FAD.z); if (p) setVolFromY(p[1] + drag.off); return; }
  if (drag.type === 'arm') { const pa = renderer.pick(e.clientX, e.clientY, 0.018); if (pa) { S.al = Math.max(alphaForRadius(0.05), Math.min(ALPHA_REST, armAngle(pa) + drag.off)); S.zt = 5e-3; } return; }
  if (drag.type === 'tap' && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 6) drag.type = 'orbit';
  if (drag.type === 'pan') { const p0 = renderer.pick(drag.x, drag.y, 0), p1 = renderer.pick(e.clientX, e.clientY, 0);
    if (p0 && p1) { S.pan[0] = Math.max(-0.35, Math.min(0.35, S.pan[0] - (p1[0] - p0[0]))); S.pan[1] = Math.max(-0.35, Math.min(0.35, S.pan[1] - (p1[1] - p0[1]))); }
    drag.x = e.clientX; drag.y = e.clientY; return; }
  if (drag.type === 'orbit' && view) { return; } // 형 2026-11-28: 턴테이블은 고정 (확대·이동 뺌)
  if (false) { // 보기 고정: 끌면 화면이 옮겨짐(지도처럼), 각도는 그대로 (형 2026-11-28)
    const p0 = renderer.pick(drag.x, drag.y, 0), p1 = renderer.pick(e.clientX, e.clientY, 0);
    if (p0 && p1) { S.pan[0] = Math.max(-0.35, Math.min(0.35, S.pan[0] - (p1[0] - p0[0]))); S.pan[1] = Math.max(-0.35, Math.min(0.35, S.pan[1] - (p1[1] - p0[1]))); }
    drag.x = e.clientX; drag.y = e.clientY; return; }
  if (drag.type === 'orbit') { S.az -= (e.clientX - drag.x) * 0.006; S.el = Math.max(0.02, Math.min(1.55, S.el + (e.clientY - drag.y) * 0.006)); drag.x = e.clientX; drag.y = e.clientY; }
});
const release = () => {
  if (!drag) return;
  if (drag.type === 'arm') { const [x, y] = stylusXY(S.al); playAt(Math.hypot(x, y)); }
  else if (drag.type === 'tap') { const r = Math.hypot(drag.p[0], drag.p[1]); if (r > R_LABEL + 0.002) { S.al = alphaForRadius(r); playAt(r); } }
  drag = null; canvas.style.cursor = 'grab';
};
for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, (e) => { touches.delete(e.pointerId); release(); });
canvas.addEventListener('wheel', (e) => { e.preventDefault(); if (view) return; freeK = Math.max(0.35, Math.min(1.8, freeK * Math.exp(e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)))); }, { passive: false });
canvas.addEventListener('dblclick', () => { if (!view) { freeK = 1; S.pan = [0, 0]; } }); // FREE: 두 번 누르면 원래대로
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
 // 두 번 누르면 원래 크기·자리
addEventListener('keydown', (e) => {
  if (e.code === 'Space') { e.preventDefault(); return; } // 이 방은 바늘로만 제어 (형 2026-11-28)
  else if (e.key === 'Escape') close();
});
// 이 방은 아날로그처럼 (형 2026-11-28): 닫으면 무조건 멈춤 · 다른 음반을 올리면 나오던 소리 멈추고 바늘은 거치대에서 대기
function stopAll(keep) { if (now && now.ok && now.state === 'playing') { const zone = now.selected || now.zone || ''; const body = JSON.stringify({ action: 'pause', zone });
  if (keep && navigator.sendBeacon) navigator.sendBeacon(O + '/rl/control', new Blob([body], { type: 'application/json' })); else fetch(O + '/rl/control', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {}); now.state = 'paused'; } }
function close() {
  if (ATLAS && AP()) { const pl = !PHONE && !!(now && now.ok && now.state === 'playing'); /* 아이폰은 닫아도 음악 그대로 */ try { AP().postMessage({ alListenClose: true, pause: pl, zone: (now && (now.selected || now.zone)) || '' }, O); } catch (e) {} return; } // Atlas: 멈춤은 부모 창이 보냄
  stopAll(true); if (parent !== window) parent.postMessage({ alListenClose: true }, O); else history.back();
}
addEventListener('pagehide', () => { if (!ATLAS) stopAll(true); });
$('close').addEventListener('click', close);
$('rot-x') && $('rot-x').addEventListener('click', () => { try { AP() && AP().postMessage({ alListenClose: true }, O); } catch (e) {} }); // 아이폰 세로 안내에서 닫기: 음악은 그대로
function setView(v) { if (PHONE) { const k = v === 'front' ? 'phone' : 'ph_' + v; if (!VIEWS[k]) return; view = k; camT = VIEWS[k]; document.querySelectorAll('#views button').forEach((b) => b.classList.toggle('on', b.dataset.v === v)); return; } // 아이폰 가로: 폰 화면에 맞춘 각도, 저장 안 함
  if (v === 'free') { view = ''; try { localStorage.setItem('alListenView', 'free'); } catch (e) {} document.querySelectorAll('#views button').forEach((b) => b.classList.toggle('on', b.dataset.v === 'free')); return; }
  if (!VIEWS[v]) return; view = v; camT = VIEWS[v]; S.zoomT = 0; S.pan = [0, 0]; freeK = 1; try { localStorage.setItem('alListenView', v); } catch (e) {}
  document.querySelectorAll('#views button').forEach((b) => b.classList.toggle('on', b.dataset.v === v)); }
$('views').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setView(b.dataset.v); });
document.querySelectorAll('#views button').forEach((b) => b.classList.toggle('on', b.dataset.v === (PHONE ? 'front' : (view || 'free'))));
// 기계 전환 (아이폰 가로, 형 2026-11-29): 상세창 전환 아이콘과 같은 값(atlasDeckMode)을 돌림 · 3D는 아직 LP만 있어서 나머지는 한 줄 안내
if (PHONE && $('dsw')) $('dsw').addEventListener('click', () => { const M = ['lp', 'cd', 'tape', 'cover'], N = { lp: 'LP', cd: 'CD', tape: '카세트' }; let m = 'lp'; try { m = localStorage.getItem('atlasDeckMode'); } catch (e) {} m = M[(M.indexOf(m) + 1) % M.length]; try { localStorage.setItem('atlasDeckMode', m); } catch (e) {}
  if (m === 'cover') { try { AP() && AP().postMessage({ alDeckCover: true }, O); } catch (e) {} return; } // 표지: 부모 창이 3D를 닫고 표지를 크게
  const n = $('dnote'); if (n) { n.textContent = m === 'lp' ? 'LP' : N[m] + ' 3D는 준비 중이에요 · 상세창 그림은 ' + N[m] + '로 바뀌어요'; n.classList.add('on'); clearTimeout(n.__t); n.__t = setTimeout(() => n.classList.remove('on'), 2600); } });

// 몸체 색 (형 2026-11-28): 검정 · 흰색 · 버건디 · 주황 — 보기 버튼 옆 동그라미
const SKINS = { black: null, white: { body: [0.50, 0.50, 0.49], plate: [0.60, 0.60, 0.585], metal: 0.0, rough: 0.5, coat: 0.35, amb: 0.4 },
  burgundy: { body: [0.045, 0.003, 0.010], plate: [0.085, 0.005, 0.018], metal: 0.0, rough: 0.5, coat: 0.35, amb: 0.4 },
  navy: { body: [0.004, 0.008, 0.024], plate: [0.006, 0.013, 0.040], metal: 0.0, rough: 0.5, coat: 0.35, amb: 0.4 },
  orange: { body: [0.50, 0.048, 0.003], plate: [0.80, 0.082, 0.004], metal: 0.0, rough: 0.5, coat: 0.35, amb: 0.4 } };
let skin = (() => { try { const k = localStorage.getItem('alListenSkin'); return k in SKINS ? k : 'black'; } catch (e) { return 'black'; } })();
function setSkin(k) { if (!(k in SKINS)) return; skin = k; try { localStorage.setItem('alListenSkin', k); } catch (e) {} document.querySelectorAll('#skins button').forEach((b) => b.classList.toggle('on', b.dataset.s === k)); }
$('skins').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setSkin(b.dataset.s); });
setSkin(skin);

// TOP 보기 (형 2026-11-28): 왼쪽 정보와 오른쪽 곡목의 윗선 = 턴테이블 윗변, 재생 정보 아랫선 = 턴테이블 아랫변
let alignKey = '';
function alignPanels(L, Rr, W, H) { if (MINI || PHONE) return; // 형 2026-11-28: 어느 보기든 TOP에서 맞춘 높이 그대로 고정
  const T = VIEWS.top, cam = innerWidth > 760 ? renderer.camera({ zoom: 0, az: T.az, el: T.el, pan: [0, 0], al: S.al, distK: T.k, shiftY: T.y, shift: (L - Rr) / W, aspEff: Math.max(0.5, (W - L - Rr) / H) }) : null, info = $('info'), list = $('list');
  let key = '';
  if (cam) {
    const m = cam.vp, H = innerHeight; let y0 = 1e9, y1 = -1e9;
    for (const x of [-0.185, 0.27]) for (const y of [-0.19, 0.19]) for (const z of [-0.022]) {   // TOP에서 본 몸체 윗면 모서리
      const cy = m[1] * x + m[5] * y + m[9] * z + m[13], cw = m[3] * x + m[7] * y + m[11] * z + m[15];
      const sy = (1 - cy / cw) / 2 * H; y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
    }
    key = Math.round(y0) + ',' + Math.round(H - y1);
    if (key !== alignKey) { info.style.top = Math.round(y0) + 'px'; info.style.bottom = Math.round(H - y1) + 'px'; list.style.top = Math.round(y0) + 'px'; list.style.bottom = Math.round(H - y1) + 'px'; }
  } else if (alignKey) { info.style.top = info.style.bottom = list.style.top = list.style.bottom = ''; }
  alignKey = key;
}

// 소리 (형 2026-11-28): ORIGINAL = 음악만 · VINYL = 바늘 닿는 툭, 떼는 틱, 판 잡음을 이 컴퓨터 스피커로 섞음
// 소리 기본값: Atlas는 ORIGINAL, Album Library는 VINYL (형 2026-11-29)
let sndMode = (() => { try { const v = localStorage.getItem('alListenSound'); return v === 'orig' || v === 'vinyl' ? v : (ATLAS ? 'orig' : 'vinyl'); } catch (e) { return ATLAS ? 'orig' : 'vinyl'; } })();
let AC = null, noiseG = null, wasDown = false;
function audio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return AC; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
  return AC; // 형 2026-11-28: 판 잡음(쉬-, 타닥)은 음악 감상에 방해돼서 뺌 — 툭·틱만 남김
  // 판 잡음 4초짜리 반복: 낮게 깔리는 쉬- 소리 + 가끔 탁탁 먼지 소리
  const sr = AC.sampleRate, len = sr * 4, buf = AC.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch); let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b0 = 0.99765 * b0 + w * 0.099; b1 = 0.963 * b1 + w * 0.2965; b2 = 0.57 * b2 + w * 1.0527; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.006; } // 쉬- 소리는 아주 작게 (형: 기본잡음 10% 수준)
    const pops = 70 + Math.floor(Math.random() * 30);   // LP 특유의 잔잔한 '타닥': 작고 짧은 알갱이 소리 위주, 가끔 조금 큰 것
    for (let k = 0; k < pops; k++) {
      const at = Math.floor(Math.random() * (len - 200)), big = Math.random() < 0.06, amp = (big ? 0.09 : 0.025) * (Math.random() * 0.7 + 0.3), n = big ? 40 + Math.floor(Math.random() * 40) : 6 + Math.floor(Math.random() * 14), sgn = Math.random() < 0.5 ? -1 : 1;
      for (let j = 0; j < n; j++) d[at + j] += sgn * amp * Math.exp(-j / (n / 4)) * (j < 1 ? 1 : (Math.random() * 2 - 1) * 0.6);
    }
  }
  const src = AC.createBufferSource(); src.buffer = buf; src.loop = true;
  const hp = AC.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 180;
  const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6000;
  noiseG = AC.createGain(); noiseG.gain.value = 0;
  src.connect(hp); hp.connect(lp); lp.connect(noiseG); noiseG.connect(AC.destination); src.start();
  return AC;
}
function blip(kind) { // drop = 바늘이 툭, lift = 떼는 틱
  const ac = audio(); if (!ac) return; const t = ac.currentTime;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(kind === 'drop' ? 95 : 160, t); o.frequency.exponentialRampToValueAtTime(kind === 'drop' ? 45 : 90, t + 0.08);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(kind === 'drop' ? 0.035 : 0.012, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + (kind === 'drop' ? 0.14 : 0.06));
  o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 0.2);
  const n = Math.floor(ac.sampleRate * 0.03), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (n / (kind === 'drop' ? 6 : 10)));
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g2 = ac.createGain();
  s.buffer = b; f.type = 'bandpass'; f.frequency.value = kind === 'drop' ? 2200 : 3800; f.Q.value = 0.8; g2.gain.value = kind === 'drop' ? 0.03 : 0.015;
  s.connect(f); f.connect(g2); g2.connect(ac.destination); s.start(t);
}
// 가끔 '탁' 튀는 소리 (형 2026-11-28): 바늘이 판 위에서 돌 때만, 불규칙하게 몇 초~십몇 초마다 하나
let nextPop = 0;
function pop() {
  const ac = audio(); if (!ac) return; const t = ac.currentTime, big = Math.random() < 0.25;
  const n = Math.floor(ac.sampleRate * (big ? 0.006 : 0.003)), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0), sg = Math.random() < 0.5 ? -1 : 1;
  for (let i = 0; i < n; i++) d[i] = (i === 0 ? sg : (Math.random() * 2 - 1) * 0.5) * Math.exp(-i / (n / 4));
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = b; f.type = 'highpass'; f.frequency.value = 900; g.gain.value = (big ? 0.05 : 0.025) * (0.6 + Math.random() * 0.4);
  s.connect(f); f.connect(g); g.connect(ac.destination); s.start(t);
  if (Math.random() < 0.3) setTimeout(() => { if (sndMode === 'vinyl') pop(); }, 1800 + Math.random() * 1800); // 한 바퀴쯤 뒤 같은 자국이 한 번 더
}
function setSnd(m) { sndMode = m === 'vinyl' ? 'vinyl' : 'orig'; try { localStorage.setItem('alListenSound', sndMode); } catch (e) {}
  document.querySelectorAll('#snd button').forEach((b) => b.classList.toggle('on', b.dataset.m === sndMode)); if (sndMode === 'vinyl') audio(); }
$('snd').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setSnd(b.dataset.m); });
document.querySelectorAll('#snd button').forEach((b) => b.classList.toggle('on', b.dataset.m === sndMode));
addEventListener('pointerdown', () => { if (sndMode === 'vinyl') audio(); }, { capture: true }); // 브라우저는 클릭이 있어야 소리를 낼 수 있음
function soundTick() { if (MINI) return;
  const [x, y] = stylusXY(S.al), onDisc = Math.hypot(x, y) < R_DISC && Math.hypot(x, y) > R_LABEL, down = onDisc && S.zt < 4e-4;
  if (sndMode === 'vinyl' && AC) {
    if (down && !wasDown) blip('drop'); else if (!down && wasDown) blip('lift');
    const nowMs = Date.now(); if (!down || (S.spd || 0) < 0.8) nextPop = 0; else if (!nextPop) nextPop = nowMs + 3000 + Math.random() * 9000; else if (nowMs > nextPop) { pop(); nextPop = nowMs + 3000 + Math.random() * 14000; }
    if (noiseG) noiseG.gain.setTargetAtTime(down ? 0.6 * Math.min(1, S.spd || 0) : 0, AC.currentTime, 0.05);
  } else if (noiseG && AC) noiseG.gain.setTargetAtTime(0, AC.currentTime, 0.05);
  wasDown = down;
}

// ---------- frame loop ----------
let last = performance.now(), frame = 0;
let miniPaused = false; if (MINI) addEventListener('message', (e) => { if (e.data && e.data.alMini) miniPaused = e.data.alMini === 'pause'; }); // 메인 칸이 화면 밖이면 그리기 쉼
let lastDraw = 0;
function tick() {
  requestAnimationFrame(tick);
  if (miniPaused) { last = performance.now(); return; }
  if (PHONE) { const n = performance.now(); if (n - lastDraw < 31) return; lastDraw = n; } // 아이폰: 초당 30장만 (120Hz 화면에서 너무 무거워 손가락이 늦게 따라옴)
  const t = performance.now(), dt = Math.min(0.1, (t - last) / 1000); last = t;
  S.zoom += (S.zoomT - S.zoom) * 0.12;
  { const v = volInfo(); if (v && !volLoop && Date.now() > volHoldTill && !(drag && drag.type === 'fader')) vol = (v.value - v.min) / (v.max - v.min);
    const ty = vol == null ? 0 : (FAD.lo + 0.008 + vol * (FAD.hi - FAD.lo - 0.016)) - FAD.y0; S.faderY = S.faderY == null ? ty : S.faderY + (ty - S.faderY) * Math.min(1, dt * 12); }
  { const f = VIEWS[view] || { k: FREE.k * freeK, y: FREE.y }; S.distK = S.distK == null ? f.k : S.distK + (f.k - S.distK) * 0.12; S.shiftY = S.shiftY == null ? f.y : S.shiftY + (f.y - S.shiftY) * 0.12; }
  if (camT) { S.az += (camT.az - S.az) * 0.12; S.el += (camT.el - S.el) * 0.12; if (Math.abs(camT.az - S.az) < 1e-3 && Math.abs(camT.el - S.el) < 1e-3) { S.az = camT.az; S.el = camT.el; camT = null; } }
  const w = where(), playing = !!w && now.state === 'playing';
  // 판 회전 (형 2026-11-28): 바늘을 들어도 계속 돌고, 거치대에 올리거나 멈춘 상태면 천천히 멈춤 · 재생하면 천천히 올라옴
  const spinOn = power;
  S.spd = S.spd == null ? (spinOn ? 1 : 0) : S.spd + ((spinOn ? 1 : 0) - S.spd) * Math.min(1, dt * (spinOn ? 1.6 : 0.45));
  S.motor = S.spd > 0.02; S.thp += W33 * S.spd * dt;
  if ((!drag || drag.type !== 'arm') && !cue) {
    let target = ALPHA_REST, down = false;
    if (parked) { S.al += (ALPHA_REST - S.al) * Math.min(1, dt * 3); S.zt += (5e-3 - S.zt) * Math.min(1, dt * 4); } else {
    if (hold && (Date.now() > hold.until || (w && w.idx === hold.idx && now.state === 'playing' && Date.now() - nowAt < 1500 && (!(hold.frac > 0.02) || Math.abs(w.frac - hold.frac) < 0.03)))) hold = null;
    if (w && rec && rec.tr[w.idx] && !hold) { const tr = rec.tr[w.idx]; target = alphaForRadius(grooveRadius(rec.rec.rTab, tr.theta0 + w.frac * (tr.theta1 - tr.theta0))); down = true; }
    else if (hold) { target = S.al; down = true; }
    S.al += (target - S.al) * Math.min(1, dt * 3); S.zt += ((down ? 0 : 5e-3) - S.zt) * Math.min(1, dt * 4); }
  }
  // 메인 칸 각도는 고정 (형 2026-11-29: 돌면 정신 사나움)
  const W = innerWidth, H = innerHeight, L = MINI ? innerWidth * 0.26 : !PHONE && innerWidth > 760 ? $('info').getBoundingClientRect().right + 20 : 0, Rr = MINI ? 0 : !PHONE && innerWidth > 760 ? W - $('list').getBoundingClientRect().left + 20 : 0;
  soundTick();
  alignPanels(L, Rr, W, H); // 그리기 전에: TOP 카메라로 잠깐 계산
  try { renderer.draw({ skin: SKINS[skin], faderY: S.faderY || 0, ledPitch: (where() && now.state === 'playing') ? 1 : 0.15, led33: needleOn(), led45: Date.now() < stopUntil || (parked && stopUntil > 0 && Math.abs(S.al - ALPHA_REST) > 0.003), distK: S.distK || 1, shiftY: S.shiftY || 0, pan: S.pan, thp: S.thp, al: S.al, zt: S.zt, zoom: S.zoom, az: S.az, el: S.el, motor: power, rpm: 33.3333, shift: (L - Rr) / W, aspEff: Math.max(0.5, (W - L - Rr) / H) }); } catch (e) { if (!frame) console.error(e); }
  if (frame++ % 15 === 0) hud();
}

(async () => {
  poll();
  const a = await loadAlbum(Q.get('id') || '', Q.get('t') || '');
  if (!a.cover && Q.get('cover')) a.cover = Q.get('cover');
  await useAlbum(a);
  for (let i = 0; i < 30 && !now; i++) await new Promise((r) => setTimeout(r, 100)); // 첫 재생 정보 기다림
  if (MINI) { view = VIEWS[Q.get('mv')] ? Q.get('mv') : 'miniSide'; S.az = VIEWS[view].az; S.el = VIEWS[view].el; camT = null; }
  if (!MINI && !NOWM && now && now.ok && now.state === 'playing' && !mine()) { if (!PHONE) stopAll(); // 아이폰: 나오던 음악은 바늘을 놓을 때까지 그대로
    parked = true; S.al = ALPHA_REST; S.zt = 5e-3; S.spd = 0; power = false; } // 다른 음반이 나오던 중이면 멈추고 바늘은 거치대
  if (MINI) { parked = !mine(); power = true; S.spd = 1; }
  else if (mine() && now.state === 'playing') power = true;
  else { parked = true; power = false; S.al = ALPHA_REST; S.zt = 5e-3; S.spd = 0; } // 형 2026-11-28: 열 때는 초기화 — 멈춰 있던 자리로 바늘이 저절로 가지 않고 거치대에서 시작
  tick();
})();
window.__listen = { S, VIEWS, renderer, get AC() { return AC; }, get noiseG() { return noiseG; }, get now() { return now; }, get rec() { return rec; }, where, playAt };
