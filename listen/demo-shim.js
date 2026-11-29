// 3D 감상실 데모 (형 2026-11-29): ?demo=1 이면 Roon·서버 없이 브라우저 안에서 무료 음원(CC0)을 재생.
// 감상실 코드는 그대로 두고, 감상실이 묻는 주소(/rl/now, /rl/control, /api/play …)에 이 파일이 대신 답함.
// 음원: The Open Goldberg Variations — Kimiko Ishizaka, CC0 1.0 (https://archive.org/details/OpenGoldbergVariations)
const Q = new URLSearchParams(location.search);
if (Q.get('demo') === '1') {
  const D = '/demo/audio/';
  const T = (dir, list) => list.map(([title, secs], i) => ({ title, secs, src: D + dir + String(i + 1).padStart(2, '0') + '.mp3' }));
  const ALBUMS = [ // 장르별 무료 음반 (형 2026-11-29) — 모두 Internet Archive, 권리는 lic에
    { id: 'demo', genre: 'Classical', title: 'Goldberg Variations, BWV 988', artist: 'Kimiko Ishizaka', cover: D + 'cover-full.jpg', year: 2012, lic: 'CC0', src: 'https://archive.org/details/OpenGoldbergVariations',
      tracks: T('', [['Aria', 299], ['Variatio 1 a 1 Clav.', 115], ['Variatio 2 a 1 Clav.', 123], ['Variatio 3 a 1 Clav. Canone all’Unisono', 116]]) },
    { id: 'demo-jazz', genre: 'Jazz', title: 'Nfamoudou-Boudougou', artist: 'Breuss Arrizabalaga Quintet', cover: D + 'jazz/cover.jpg', year: 2003, lic: 'Public Domain', src: 'https://archive.org/details/hr038',
      tracks: T('jazz/', [['The Dark Side Of Frigiliana', 150], ['Tsurugi', 293], ['Zubaida', 361]]) },
    { id: 'demo-blue', genre: 'Blues · Piano', title: 'Vienna Blue', artist: 'Doc & Lena Selyanina', cover: D + 'blue/cover.jpg', year: 2009, lic: 'CC BY 3.0', src: 'https://archive.org/details/mt021',
      tracks: T('blue/', [['Vienna Blue', 352], ['Naughty Waltz', 322]]) },
    { id: 'demo-folk', genre: 'Acoustic', title: 'To Anywhere', artist: 'Zak Whitefield', cover: D + 'folk/cover.jpg', year: 2014, lic: 'Public Domain', src: 'https://archive.org/details/Hfr040-ZakWhitefield-ToAnywhere..',
      tracks: T('folk/', [['Companion', 205], ['Lullaby', 194], ['Moment', 184], ['Paradise', 188], ['Street Dreamers', 184]]) },
    { id: 'demo-latin', genre: 'Latin', title: 'Roles y Oficios', artist: 'Orquesta de Perros', cover: D + 'latin/cover.jpg', year: '', lic: 'CC BY 3.0', src: 'https://archive.org/details/OrquestaDePerros-RolesYOficios',
      tracks: T('latin/', [['Los Polacos', 230], ['Las inéditas ventajas del puerta', 198], ['Fotocopias', 130]]) },
  ];
  const A = ALBUMS.find((x) => x.id === Q.get('id')) || ALBUMS[0];
  A.format = 'MP3 · ' + A.lic;
  const au = new Audio(); au.preload = 'auto';
  let idx = 0, stopped = true, vol = 60; au.volume = vol / 100;
  const load = (i) => { idx = Math.max(0, Math.min(A.tracks.length - 1, i | 0)); au.src = A.tracks[idx].src; };
  const atFrac = (f) => { const go = () => { au.currentTime = (au.duration || A.tracks[idx].secs) * f; }; if (au.readyState >= 1) go(); else au.addEventListener('loadedmetadata', go, { once: true }); };
  const play = () => { stopped = false; const p = au.play(); if (p && p.catch) p.catch(() => {}); };
  load(0);
  au.addEventListener('ended', () => { if (idx < A.tracks.length - 1) { load(idx + 1); play(); } else { stopped = true; load(0); } });
  const state = () => (stopped ? 'stopped' : au.paused ? 'paused' : 'playing');
  const now = () => ({ ok: true, zone: 'demo', selected: 'demo', state: state(), line1: A.tracks[idx].title, line2: A.artist, line3: A.title,
    seek: au.currentTime || 0, length: au.duration || A.tracks[idx].secs, volume: { type: 'number', value: vol, min: 0, max: 100, muted: false },
    can: { prev: true, next: true, pause: true, play: true } });
  const J = (o) => Promise.resolve(new Response(JSON.stringify(o), { headers: { 'Content-Type': 'application/json' } }));
  const real = window.fetch.bind(window);
  window.fetch = (u, opt = {}) => {
    let p = ''; try { p = new URL(String(u), location.href).pathname; } catch (e) {}
    let b = {}; try { b = opt.body ? JSON.parse(opt.body) : {}; } catch (e) {}
    if (p.startsWith('/api/album/demo')) return J(A);
    if (p === '/api/albums') return J({ albums: ALBUMS });
    if (p === '/rl/now') return J(now());
    if (p === '/rl/tracks') return J({ ok: true, album: A.title, artist: A.artist, tracks: A.tracks.map((t) => ({ title: t.title })) });
    if (p === '/rl/control') {
      const a = b.action;
      if (a === 'pause') au.pause();
      else if (a === 'play') play();
      else if (a === 'playpause') { if (au.paused) play(); else au.pause(); }
      else if (a === 'stop') { au.pause(); stopped = true; }
      else if (a === 'next') { load(idx + 1); play(); }
      else if (a === 'previous') { load(idx - 1); play(); }
      return J({ ok: true });
    }
    if (p === '/rl/seek') { atFrac(b.fraction || 0); return J({ ok: true }); }
    if (p === '/rl/volume') { vol = Math.max(0, Math.min(100, Number(b.value) || 0)); au.volume = vol / 100; return J({ ok: true }); }
    if (p === '/api/play' || p === '/rl/tracks/play') { load(b.index || 0); if ((b.fraction || 0) > 0.01) atFrac(b.fraction); play(); return J({ ok: true }); }
    if (p.startsWith('/rl/')) return J({ ok: false });
    return real(u, opt);
  };
  addEventListener('DOMContentLoaded', () => {
    const c = document.querySelector('.credit'); if (c) c.insertAdjacentHTML('beforeend', ' · Music: <a href="' + A.src + '" target="_blank" rel="noopener">' + A.title + '</a>, ' + A.artist + ' (' + A.lic + ')');
    // 음반 고르는 표지 줄 (데모에서만): 누르면 그 음반으로 다시 엶 — 기기·색은 그대로 기억
    const st = document.createElement('style');
    st.textContent = '.demo-shelf{position:fixed;top:14px;left:50%;translate:-50% 0;z-index:30;display:flex;gap:10px;padding:8px 10px;border-radius:14px;background:rgba(0,0,0,.45);backdrop-filter:blur(8px)}'
      + '.demo-shelf a{display:flex;flex-direction:column;align-items:center;gap:5px;text-decoration:none;color:#fff;opacity:.55;transition:opacity .2s}.demo-shelf a:hover,.demo-shelf a.on{opacity:1}'
      + '.demo-shelf img{width:44px;height:44px;object-fit:cover;border-radius:4px;display:block}.demo-shelf a.on img{outline:2px solid rgba(255,255,255,.9);outline-offset:2px}'
      + '.demo-shelf span{font:600 9.5px/1 Pretendard,-apple-system,sans-serif;letter-spacing:.06em;text-transform:uppercase;white-space:nowrap}'
      + 'html.phone .demo-shelf{top:auto;bottom:10px;gap:6px;padding:6px}html.phone .demo-shelf img{width:34px;height:34px}html.phone .demo-shelf span{display:none}';
    document.head.append(st);
    const bar = document.createElement('nav'); bar.className = 'demo-shelf';
    bar.innerHTML = ALBUMS.map((x) => { const q = new URLSearchParams(location.search); q.set('id', x.id); return '<a href="?' + q + '"' + (x === A ? ' class="on"' : '') + ' title="' + x.title + ' — ' + x.artist + '"><img src="' + x.cover + '" alt=""><span>' + x.genre + '</span></a>'; }).join('');
    document.body.append(bar);
  });
}
