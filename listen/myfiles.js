/* 내 파일 (형 12/22 '바로 내 파일 불러올 수 있게 음악 소스에서 칸'): 고른 음악 파일을 이 기기 브라우저 안(IndexedDB)에만 담음 — 어디에도 올리지 않음.
   재생은 데모 재생기(demo-shim)가 그대로 → EQ·진공관 소리가 적용됨. 폴더 하나 = 앨범 한 장, 폴더 없이 고르면 고른 묶음 = 한 장 */
const DB = 'apFiles', ST = 'albums';
const open = () => new Promise((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => { r.result.createObjectStore(ST, { keyPath: 'id' }); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tx = async (m, f) => { const d = await open(); return new Promise((ok, no) => { const t = d.transaction(ST, m), s = t.objectStore(ST), r = f(s); t.oncomplete = () => { d.close(); ok(r && 'result' in r ? r.result : undefined); }; t.onerror = () => { d.close(); no(t.error); }; t.onabort = () => { d.close(); no(t.error); }; }); };
export const list = () => tx('readonly', (s) => s.getAll()).then((a) => (a || []).sort((x, y) => (y.at || 0) - (x.at || 0))).catch(() => []);
const cnt = async () => { const n = (await list()).length; try { localStorage.setItem('apFilesN', String(n)); } catch (e) {} return n; };
export const del = async (id) => { await tx('readwrite', (s) => s.delete(id)); return cnt(); };
const AUD = /\.(mp3|m4a|aac|flac|wav|aif|aiff|ogg|opus|alac)$/i, IMG = /\.(jpe?g|png|webp)$/i;
const nat = (a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
const base = (n) => n.replace(/^.*\//, '').replace(/\.[^.]+$/, '');
const clean = (n) => base(n).replace(/^\s*(\d{1,2}[-.]\s*)?\d{1,3}\s*[-._)]\s*/, '').replace(/_/g, ' ').trim() || base(n);
const secsOf = (f) => new Promise((ok) => { const a = new Audio(), u = URL.createObjectURL(f); let d = false; const end = (v) => { if (d) return; d = true; URL.revokeObjectURL(u); a.removeAttribute('src'); ok(v); }; a.preload = 'metadata'; a.onloadedmetadata = () => end(isFinite(a.duration) ? Math.round(a.duration) : 0); a.onerror = () => end(-1); setTimeout(() => end(0), 6000); a.src = u; });
const plain = (title) => new Promise((ok) => { const c = document.createElement('canvas'); c.width = c.height = 600; const g = c.getContext('2d'); g.fillStyle = '#1d2b53'; g.fillRect(0, 0, 600, 600); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '600 40px -apple-system, Segoe UI, sans-serif';
  const w = String(title).split(/\s+/), L = []; let s = ''; for (const x of w) { if (g.measureText(s + ' ' + x).width > 480 && s) { L.push(s); s = x; } else s = s ? s + ' ' + x : x; } if (s) L.push(s); L.slice(0, 5).forEach((l, i, A) => g.fillText(l, 300, 300 - (A.length - 1) * 26 + i * 52)); c.toBlob((b) => ok(b), 'image/jpeg', 0.9); }); /* 표지 없는 폴더: 남색 바탕 + 흰 제목 */
/* 고른 파일 → 앨범들. prog(n, all) 로 진행 알림 */
export const add = async (files, prog) => { const F = [...files], G = new Map();
  for (const f of F) { const p = f.webkitRelativePath || f.name, dir = p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : ''; if (!G.has(dir)) G.set(dir, []); G.get(dir).push(f); }
  const out = [], aud = F.filter((f) => AUD.test(f.name) || /^audio\//.test(f.type)).length; let done = 0;
  for (const [dir, fs] of G) { const A = fs.filter((f) => AUD.test(f.name) || /^audio\//.test(f.type)).sort((a, b) => nat(a.name, b.name)); if (!A.length) continue;
    const im = fs.filter((f) => IMG.test(f.name)), cv = im.find((f) => /^(cover|folder|front|album)/i.test(f.name)) || im[0];
    const title = dir ? dir.replace(/^.*\//, '') : A.length === 1 ? clean(A[0].name) : 'My files';
    const T = []; for (const f of A) { const s = await secsOf(f); done++; if (prog) prog(done, aud); if (s < 0) continue; T.push({ title: clean(f.name), secs: s || 0, blob: f, ext: (f.name.match(/\.([^.]+)$/) || ['', ''])[1].toUpperCase() }); }
    if (!T.length) continue;
    const ex = [...new Set(T.map((t) => t.ext))].join(' · ');
    const x = { id: 'file-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at: Date.now(), title, artist: 'My files', fmt: ex, cover: cv || await plain(title), tracks: T };
    await tx('readwrite', (s) => s.put(x)); out.push(x); }
  await cnt(); return out; };
/* 고르기 창 — dir = 폴더째 (데스크탑) */
export const pick = (dir) => new Promise((ok) => { const i = document.createElement('input'); i.type = 'file'; i.multiple = true; if (dir) i.webkitdirectory = true; else i.accept = 'audio/*,.mp3,.m4a,.aac,.flac,.wav,.aif,.aiff,.ogg,.opus';
  i.style.cssText = 'position:fixed;left:-9999px;opacity:0'; document.body.appendChild(i); setTimeout(() => i.remove(), 600000); i.onchange = () => { ok(i.files ? [...i.files] : []); i.remove(); }; i.click(); }); /* 아이폰: 화면에 붙은 칸이어야 고른 뒤 신호가 옴 (12/08 사진 고르기와 같음) */
export const play = (id) => { try { sessionStorage.setItem('apPick', String(Date.now())); localStorage.setItem('apLast', 'demo'); localStorage.setItem('apDemoAlbum', id); const u = new URL(location.href); u.searchParams.set('demo', '1'); ['am', 'id', 'now', 'rp'].forEach((k) => u.searchParams.delete(k)); history.replaceState(null, '', u); } catch (e) {} setTimeout(() => location.reload(), 120); };
window.apFiles = { list, add, del, pick, play };
