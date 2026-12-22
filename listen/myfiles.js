/* 내 파일 (형 12/22 '바로 내 파일 불러올 수 있게 음악 소스에서 칸'). 어디에도 올리지 않음. 재생은 데모 재생기(demo-shim) 그대로 → EQ·진공관 소리 적용.
   형 12/22 '나스 기준으로 (10TB를 복사한다고??)': 크롬·엣지(윈도우·맥) = 폴더를 기억만 하고 곡은 원래 자리에서 읽음 — 복사 없음.
     브라우저 안에는 목록(태그 정보)과 작게 줄인 표지만. 다시 살피면 새로 생기거나 바뀐 파일만 읽음(경로·크기·수정 시각).
   그 밖의 브라우저(사파리·아이폰) = 고른 파일을 기기 안(IndexedDB)에 담는 예전 방식. */
const DB = 'apFiles', ST = 'albums';
const open = () => new Promise((ok, no) => { const r = indexedDB.open(DB, 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [[ST, 'id'], ['roots', 'id'], ['files', 'key']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tx = async (m, f, st = ST) => { const d = await open(); return new Promise((ok, no) => { const t = d.transaction(st, m), s = t.objectStore(st), r = f(s); t.oncomplete = () => { d.close(); ok(r && 'result' in r ? r.result : undefined); }; t.onerror = () => { d.close(); no(t.error); }; t.onabort = () => { d.close(); no(t.error); }; }); };
const all = (st) => tx('readonly', (s) => s.getAll(), st).then((a) => a || []).catch(() => []);
export const list = () => all(ST).then((a) => a.sort((x, y) => (y.at || 0) - (x.at || 0)));
const cnt = async () => { const n = (await list()).length; try { localStorage.setItem('apFilesN', String(n)); } catch (e) {} return n; };
export const del = async (id) => { await tx('readwrite', (s) => s.delete(id)); return cnt(); };
const AUD = /\.(mp3|m4a|aac|flac|wav|aif|aiff|ogg|opus|alac)$/i, IMG = /\.(jpe?g|png|webp)$/i;
const nat = (a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
const base = (n) => n.replace(/^.*\//, '').replace(/\.[^.]+$/, '');
const clean = (n) => base(n).replace(/^\s*(\d{1,2}[-.]\s*)?\d{1,3}\s*[-._)]\s*/, '').replace(/_/g, ' ').trim() || base(n);
const extOf = (n) => (n.match(/\.([^.]+)$/) || ['', ''])[1].toUpperCase();
const secsOf = (f) => new Promise((ok) => { const a = new Audio(), u = URL.createObjectURL(f); let d = false; const end = (v) => { if (d) return; d = true; URL.revokeObjectURL(u); a.removeAttribute('src'); ok(v); }; a.preload = 'metadata'; a.onloadedmetadata = () => end(isFinite(a.duration) ? Math.round(a.duration) : 0); a.onerror = () => end(-1); setTimeout(() => end(0), 6000); a.src = u; });
const plain = (title) => new Promise((ok) => { const c = document.createElement('canvas'); c.width = c.height = 600; const g = c.getContext('2d'); g.fillStyle = '#1d2b53'; g.fillRect(0, 0, 600, 600); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '600 40px -apple-system, Segoe UI, sans-serif';
  const w = String(title).split(/\s+/), L = []; let s = ''; for (const x of w) { if (g.measureText(s + ' ' + x).width > 480 && s) { L.push(s); s = x; } else s = s ? s + ' ' + x : x; } if (s) L.push(s); L.slice(0, 5).forEach((l, i, A) => g.fillText(l, 300, 300 - (A.length - 1) * 26 + i * 52)); c.toBlob((b) => ok(b), 'image/jpeg', 0.9); }); /* 표지 없는 앨범: 남색 바탕 + 흰 제목 */
/* 표지는 600px로 줄여 담음 (큰 라이브러리: 수천 장 × 몇 MB 그대로는 무거움) */
const shrink = async (b) => { if (!b) return null; try { const im = await createImageBitmap(b), k = Math.min(1, 600 / Math.max(im.width, im.height)); if (k >= 1 && b.size < 400e3) { im.close && im.close(); return b; } const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); im.close && im.close(); return await new Promise((ok) => c.toBlob((x) => ok(x || b), 'image/jpeg', 0.86)); } catch (e) { return b.size < 2e6 ? b : null; } };
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };

/* 곡들 → 앨범 묶음 (두 방식 공통). 나스에서 익힌 원칙:
   자체 정보(태그) 기준 — 앨범 이름 + 앨범 연주자. 폴더가 다르면 따로 (CD1·CD2 폴더는 합치지 않음). 태그 없는 곡은 폴더 = 한 장.
   순서 = 디스크 → 곡 번호 → 파일 이름. 모음집 = Various Artists + 곡마다 연주자. */
const groupKey = (dir, t) => dir + '\u0001' + (t.album ? t.album.toLowerCase() + '\u0001' + (t.albumArtist || '').toLowerCase() : dir ? '' : '\u0002');
/* 태그 없는 곡: 같은 폴더에 앨범이 하나뿐이면 그 앨범으로 (나스 rip 습관: 몇 곡만 태그가 빠짐) */
const keysOf = (X) => { const one = new Map(); for (const x of X) if (x.t.album) { const k = groupKey(x.dir, x.t), s = one.get(x.dir); if (s === undefined) one.set(x.dir, k); else if (s !== k) one.set(x.dir, null); } return X.map((x) => (!x.t.album && one.get(x.dir)) || groupKey(x.dir, x.t)); };
const build = (dir, T, qual) => { T.sort((a, b) => (a.t.discN || 1) - (b.t.discN || 1) || (a.t.trackN || 999) - (b.t.trackN || 999) || nat(a.name, b.name));
  const t0 = T[0].t, aa = (T.find((x) => x.t.albumArtist) || { t: {} }).t.albumArtist || '';
  const c = {}; T.forEach((x) => { if (x.t.artist) c[x.t.artist] = (c[x.t.artist] || 0) + 1; }); const top = Object.keys(c).sort((a, b) => c[b] - c[a]);
  const artist = aa || (top.length > 1 && c[top[0]] < T.length * 0.6 ? 'Various Artists' : top[0]) || 'My files';
  const title = t0.album || (dir ? dir.replace(/^.*\//, '') : T.length === 1 ? (t0.title || clean(T[0].name)) : 'My files');
  const discs = new Set(T.map((x) => x.t.discN || 1)).size > 1;
  const tracks = T.map((x) => ({ title: x.t.title || clean(x.name), secs: x.secs || x.t.secs || 0, ext: extOf(x.name), q: qual(x.t), n: x.t.trackN || 0, d: discs ? x.t.discN || 1 : 0, ta: x.t.artist || '', ...(x.t.artist && x.t.artist !== artist ? { artist: x.t.artist } : {}), ...(x.t.composer ? { composer: x.t.composer } : {}), ...x.ref }));
  return { dir, akey: t0.album ? t0.album.toLowerCase() + '\u0001' + aa.toLowerCase() : '', title, artist, year: (T.find((x) => x.t.year) || { t: {} }).t.year || '', genre: (T.find((x) => x.t.genre) || { t: {} }).t.genre || '', fmt: [...new Set(tracks.map((x) => x.q || x.ext))].join(' · '), tracks }; };

/* ── 폴더 기억 방식 (크롬·엣지) ── */
export const canRoot = () => typeof window.showDirectoryPicker === 'function';
const SKIP = /^(\$|\.|System Volume Information$|RECYCLER$|@eaDir$|#recycle$)/i;   /* 휴지통·시스템·나스 썸네일 폴더 */
export const addRoot = async (prog, rid) => {
  let h; if (rid) { const r0 = (await all('roots')).find((x) => x.id === rid); if (!r0 || !await perm(r0, true)) return null; h = r0.h; } /* 다시 읽기: 기억한 폴더 그대로 (형 12/22) */ else { try { h = await window.showDirectoryPicker({ id: 'apmusic', mode: 'read' }); } catch (e) { return null; } }
  const { readTags, qual } = await import('./tags.js?v=tg2');
  const roots = await all('roots'); let root = null; for (const r of roots) { try { if (r.h && await r.h.isSameEntry(h)) { root = r; break; } } catch (e) {} }
  if (!root) root = { id: 'r' + Date.now().toString(36), name: h.name }; root.h = h; root.at = Date.now(); await tx('readwrite', (s) => s.put(root), 'roots');
  /* 1) 폴더 훑기: 음악 파일·그림 목록만 (읽지 않음) */
  const aud = [], imgs = new Map(), DS = new Set(); /* 형 12/22 '앨범 단위로, 읽다가 겁나서 끊겠다': 진행은 곡 말고 앨범(곡 든 폴더) 수 */
  const walk = async (d, p) => { for await (const [n, e] of d.entries()) { if (SKIP.test(n)) continue; const q = p ? p + '/' + n : n;
    if (e.kind === 'directory') await walk(e, q); else if (AUD.test(n)) { aud.push({ path: q, dir: p, name: n, e }); if (!DS.has(p)) { DS.add(p); if (prog) prog(DS.size, 0); } } else if (IMG.test(n)) { if (!imgs.has(p)) imgs.set(p, []); imgs.get(p).push({ name: n, e }); } } };
  await walk(h, '');
  /* 2) 정보 읽기: 바뀐 파일만 */
  const old = new Map((await all('files')).filter((x) => x.root === root.id).map((x) => [x.path, x])), now = [], pics = new Map(); let i = 0, buf = [];
  const flush = async () => { if (!buf.length) return; const b = buf; buf = []; await tx('readwrite', (s) => { b.forEach((x) => s.put(x)); }, 'files'); };
  let pd = null, dn = 0; for (const a of aud) { i++; if (a.dir !== pd) { pd = a.dir; dn++; if (prog) prog(Math.min(dn, DS.size), DS.size); }
    let f; try { f = await a.e.getFile(); } catch (e) { continue; }
    const o = old.get(a.path); let t;
    if (o && o.size === f.size && o.mt === f.lastModified) t = o.t;
    else { t = await readTags(f); const k = groupKey(a.dir, t); if (t.pic && !pics.has(k)) pics.set(k, t.pic); delete t.pic; buf.push({ key: root.id + '|' + a.path, root: root.id, path: a.path, dir: a.dir, name: a.name, size: f.size, mt: f.lastModified, t }); if (buf.length >= 200) await flush(); }
    now.push({ path: a.path, dir: a.dir, name: a.name, t }); old.delete(a.path); }
  await flush(); if (old.size) await tx('readwrite', (s) => { for (const o of old.values()) s.delete(o.key); }, 'files');   /* 없어진 파일 */
  /* 3) 앨범 묶기 — 앨범 번호는 폴더+앨범으로 정해져 다시 살펴도 같음 (마지막 들은 앨범 유지) */
  const G = new Map(), KS = keysOf(now); now.forEach((x, j) => { const k = KS[j]; if (!G.has(k)) G.set(k, []); G.get(k).push({ name: x.name, t: x.t, ref: { path: x.path } }); });
  const prev = new Map((await list()).filter((x) => x.root === root.id).map((x) => [x.id, x])), out = [];
  for (const [k, T] of G) { const id = 'f' + root.id + '-' + hash(k), A = build(T[0].ref.path.includes('/') ? T[0].ref.path.slice(0, T[0].ref.path.lastIndexOf('/')) : '', T, qual), p0 = prev.get(id);
    let cover = pics.has(k) ? await shrink(pics.get(k)) : p0 && p0.cover;
    if (!cover) { const im = imgs.get(A.dir) || [], c = im.find((x) => /^(cover|folder|front|album)/i.test(x.name)) || im[0]; if (c) try { cover = await shrink(await c.e.getFile()); } catch (e) {} }
    if (!cover) cover = await plain(A.title);
    const x = { ...A, id, root: root.id, at: p0 ? p0.at : Date.now(), cover }; out.push(x); prev.delete(id); }
  await tx('readwrite', (s) => { out.forEach((x) => s.put(x)); for (const id of prev.keys()) s.delete(id); });
  await cnt(); return { root, albums: out, files: now.length };
};
/* 허용 확인 — ask = 손님이 누른 순간에만 물을 수 있음 (브라우저 규칙). 크롬은 '방문할 때마다 허용'을 고를 수 있음 */
const perm = async (r, ask) => { try { let p = await r.h.queryPermission({ mode: 'read' }); if (p !== 'granted' && ask) p = await r.h.requestPermission({ mode: 'read' }); return p === 'granted'; } catch (e) { return false; } };
/* 앨범 곡들의 재생 주소 (원래 자리 파일). 허용 안 되면 null */
export const urls = async (id, ask) => { const a = (await list()).find((x) => x.id === id); if (!a || !a.root) return null; const r = (await all('roots')).find((x) => x.id === a.root); if (!r || !await perm(r, ask)) return null;
  const dc = new Map([['', r.h]]); const dirH = async (p) => { if (dc.has(p)) return dc.get(p); const i = p.lastIndexOf('/'), up = await dirH(i < 0 ? '' : p.slice(0, i)), d = await up.getDirectoryHandle(i < 0 ? p : p.slice(i + 1)); dc.set(p, d); return d; };
  const out = []; for (const t of a.tracks) { try { const i = t.path.lastIndexOf('/'), d = await dirH(i < 0 ? '' : t.path.slice(0, i)), f = await (await d.getFileHandle(t.path.slice(i + 1))).getFile(); out.push(URL.createObjectURL(f)); } catch (e) { out.push(''); } }
  return out; };
export const roots = () => all('roots');
/* 폴더 빼기: 그 폴더에서 읽은 앨범·기록만 지움 (원래 파일은 그대로) */
export const delRoot = async (rid) => { const A = (await list()).filter((x) => x.root === rid), F = (await all('files')).filter((x) => x.root === rid);
  await tx('readwrite', (s) => { A.forEach((x) => s.delete(x.id)); }); await tx('readwrite', (s) => { F.forEach((x) => s.delete(x.key)); }, 'files'); await tx('readwrite', (s) => s.delete(rid), 'roots'); return cnt(); };

/* ── 담기 방식 (사파리·아이폰): 고른 파일 → 앨범, 기기 안에 담음 ── */
export const add = async (files, prog) => { const { readTags, qual } = await import('./tags.js?v=tg2'); const F = [...files], isA = (f) => AUD.test(f.name) || /^audio\//.test(f.type);
  const dirOf = (f) => { const p = f.webkitRelativePath || ''; return p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : ''; };
  const imgs = new Map(); for (const f of F) if (IMG.test(f.name)) { const d = dirOf(f); if (!imgs.has(d)) imgs.set(d, []); imgs.get(d).push(f); }
  const A = F.filter(isA), G = new Map(); let done = 0;
  const X = [], DT = new Set(A.map(dirOf)).size; let pd = null; for (const f of A) { const t = await readTags(f), s = t.secs || await secsOf(f); if (dirOf(f) !== pd) { pd = dirOf(f); done++; if (prog) prog(Math.min(done, DT), DT); } /* 진행 = 앨범(폴더) 수 */ if (s < 0) continue; X.push({ f, t, s, dir: dirOf(f) }); }
  const KS = keysOf(X); X.forEach(({ f, t, s, dir: d }, j) => { const k = KS[j]; if (!G.has(k)) G.set(k, { dir: d, pic: null, T: [] }); const g = G.get(k); if (t.pic && !g.pic) g.pic = t.pic; delete t.pic; g.T.push({ name: f.name, t, secs: s, ref: { blob: f } }); });
  const old = await list(), out = [];
  for (const g of G.values()) { const B = build(g.dir, g.T, qual), im = imgs.get(g.dir) || [];
    const same = old.find((o) => !o.root && (o.dir || '') === g.dir && (B.akey ? o.akey === B.akey : !o.akey && (o.title || '').toLowerCase() === B.title.toLowerCase() && (o.artist || '').toLowerCase() === B.artist.toLowerCase()));   /* 같은 앨범을 나눠 골라도 한 장 */
    if (same) { const has = new Set(same.tracks.map((x) => x.title + '|' + x.secs)); const nw = B.tracks.filter((x) => !has.has(x.title + '|' + x.secs)); if (!nw.length) continue;
      same.tracks = [...same.tracks, ...nw].sort((a, b) => (a.d || 1) - (b.d || 1) || (a.n || 999) - (b.n || 999)); same.fmt = [...new Set(same.tracks.map((x) => x.q || x.ext))].join(' · ');
      if (!B.akey.split('\u0001')[1] && same.tracks.some((x) => 'ta' in x)) { const c2 = {}; same.tracks.forEach((x) => { if (x.ta) c2[x.ta] = (c2[x.ta] || 0) + 1; }); const t2 = Object.keys(c2).sort((a, b) => c2[b] - c2[a]); same.artist = (t2.length > 1 && c2[t2[0]] < same.tracks.length * 0.6 ? 'Various Artists' : t2[0]) || same.artist; same.tracks.forEach((x) => { if (x.ta && x.ta !== same.artist) x.artist = x.ta; else delete x.artist; }); }
      same.at = Date.now(); await tx('readwrite', (st) => st.put(same)); out.push(same); continue; }
    const cv = await shrink(g.pic || im.find((f) => /^(cover|folder|front|album)/i.test(f.name)) || im[0]);
    const x = { ...B, id: 'file-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at: Date.now(), cover: cv || await plain(B.title) };
    await tx('readwrite', (st) => st.put(x)); out.push(x); }
  await cnt(); return out; };
/* 고르기 창 — dir = 폴더째 (데스크탑) */
export const pick = (dir) => new Promise((ok) => { const i = document.createElement('input'); i.type = 'file'; i.multiple = true; if (dir) i.webkitdirectory = true; else i.accept = 'audio/*,.mp3,.m4a,.aac,.flac,.wav,.aif,.aiff,.ogg,.opus';
  i.style.cssText = 'position:fixed;left:-9999px;opacity:0'; document.body.appendChild(i); setTimeout(() => i.remove(), 600000); i.onchange = () => { ok(i.files ? [...i.files] : []); i.remove(); }; i.click(); }); /* 아이폰: 화면에 붙은 칸이어야 고른 뒤 신호가 옴 (12/08 사진 고르기와 같음) */
/* 앨범 틀기: 폴더 기억 앨범은 누른 순간 허용부터 받아 둠 (새로 고친 뒤엔 물을 수 없어서) */
export const play = async (id) => { try { const a = (await list()).find((x) => x.id === id); if (a && a.root) { const r = (await all('roots')).find((x) => x.id === a.root); if (r) await perm(r, true); } } catch (e) {}
  try { sessionStorage.setItem('apPick', String(Date.now())); localStorage.setItem('apLast', 'demo'); localStorage.setItem('apDemoAlbum', id); const u = new URL(location.href); u.searchParams.set('demo', '1'); ['am', 'id', 'now', 'rp'].forEach((k) => u.searchParams.delete(k)); history.replaceState(null, '', u); } catch (e) {} setTimeout(() => location.reload(), 120); };
window.apFiles = { list, add, del, pick, play, canRoot, addRoot, urls, roots, delRoot };
