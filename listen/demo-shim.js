// 3D 감상실 데모 (형 2026-11-29): ?demo=1 이면 Roon·서버 없이 브라우저 안에서 무료 음원(CC0)을 재생.
// 감상실 코드는 그대로 두고, 감상실이 묻는 주소(/rl/now, /rl/control, /api/play …)에 이 파일이 대신 답함.
// 음원: The Open Goldberg Variations — Kimiko Ishizaka, CC0 1.0 (https://archive.org/details/OpenGoldbergVariations)
const Q = new URLSearchParams(location.search);
if (Q.get('demo') === '1') {
  const D = '/demo/audio/';
  const T = (dir, list) => list.map(([title, secs, n], i) => ({ title, secs, src: D + dir + String(n || i + 1).padStart(2, '0') + '.mp3' })); // n = 파일 번호 (중간 곡을 빼도 파일은 그대로)
  const ALBUMS = [ // 장르별 무료 음반 (형 2026-11-29) — 모두 Internet Archive, 권리는 lic에
    { id: 'demo', genre: 'Classical', title: 'Goldberg Variations, BWV 988', artist: 'Kimiko Ishizaka', cover: D + 'cover-full.jpg', year: 2012, lic: 'CC0', src: 'https://archive.org/details/OpenGoldbergVariations',
      tracks: T('', [['J.S. Bach: Goldberg Variations, BWV 988 – Aria', 299], ['J.S. Bach: Goldberg Variations, BWV 988 – Variatio 1', 115], ['J.S. Bach: Goldberg Variations, BWV 988 – Variatio 2', 123], ['J.S. Bach: Goldberg Variations, BWV 988 – Variatio 3 · Canone all’Unisono', 116]]) }, /* 형 2026-11-30: 작곡가·작품명 붙임 (그리그·드보르자크와 같은 꼴) */
    { id: 'demo-jazz', genre: 'Jazz', title: 'Teh Jazzes', artist: 'Kevin MacLeod', cover: D + 'jazz2/cover.jpg', year: 2017, lic: 'CC BY 4.0', src: 'https://archive.org/details/KevinMacLeod_2019-04_Discography',
      photo: { by: 'William P. Gottlieb, 52nd Street 1948 (Library of Congress, Public Domain)', src: 'https://commons.wikimedia.org/wiki/File:52nd_Street,_New_York,_by_Gottlieb,_1948.jpg' }, /* 표지 = 퍼블릭 도메인 사진 (정식 표지가 없는 음반) */
      tracks: T('jazz2/', [['Backbay Lounge', 267], ['Bossa Antigua', 283], ['Apero Hour', 283]]) },
    { id: 'demo-blue', genre: 'Blues · Piano', title: 'Vienna Blue', artist: 'Doc & Lena Selyanina', cover: D + 'blue/cover.jpg', year: 2009, lic: 'CC BY 3.0', src: 'https://archive.org/details/mt021',
      tracks: T('blue/', [['Vienna Blue', 352]]) }, /* 형 2026-11-30: 9·11·13·16번 삭제 */ /* 형 2026-11-30: 다시 살림 (피아노곡, 문제 아니었음) */
    { id: 'demo-grieg', genre: 'Orchestral', title: 'Peer Gynt Suite No.1', artist: 'Musopen', cover: D + 'grieg/cover.jpg', year: '', lic: 'Public Domain', src: 'https://archive.org/details/MusopenCollectionAsFlac', art: '표지: 아리',
      tracks: T('grieg/', [['Grieg: Peer Gynt Suite No.1 – Morning Mood', 229]]) },
    { id: 'demo-strings', genre: 'Strings', title: 'String Quartets', artist: 'Musopen', cover: D + 'strings/cover.jpg', year: '', lic: 'Public Domain', src: 'https://archive.org/details/MusopenCollectionAsFlac',
      art: '표지: 아리(ChatGPT)가 그린 그림', /* 이 녹음 모음엔 정식 표지가 없어 새로 그림 (형 2026-11-29) */
      tracks: T('strings/', [['Dvořák: String Quartet No.12 “American” – II. Lento', 471]]) },
    { id: 'demo-folk', genre: 'Acoustic', title: 'To Anywhere', artist: 'Zak Whitefield', cover: D + 'folk/cover.jpg', year: 2014, lic: 'Public Domain', src: 'https://archive.org/details/Hfr040-ZakWhitefield-ToAnywhere..',
      tracks: T('folk/', [['Companion', 205], ['Lullaby', 194], ['Paradise', 188, 4], ['Street Dreamers', 184, 5]]) },
    { id: 'demo-latin', genre: 'Latin', title: 'Roles y Oficios', artist: 'Orquesta de Perros', cover: D + 'latin/cover.jpg', year: '', lic: 'CC BY 3.0', src: 'https://archive.org/details/OrquestaDePerros-RolesYOficios',
      tracks: T('latin/', [['Los Polacos', 230], ['Las inéditas ventajas del puerta', 198], ['Fotocopias', 130]]) },
  ];
  // 한 장의 컴필레이션 음반으로 이어 붙임 (형 2026-11-29: 장르별로 따로 보여 주지 말고 주욱 이어지게)
  const A = { id: 'demo', title: 'Free Music Sampler', artist: 'Various Artists', year: '', format: 'MP3 · CC0 / Public Domain / CC BY 3.0',
    tracks: ALBUMS.flatMap((x) => x.tracks.map((t) => ({ ...t, title: t.title + ' · ' + x.artist, cover: x.cover }))) };
  A.cover = A.tracks[0].cover; const coverReady = Promise.resolve(); // 표지는 곡마다 자기 음반 것 (형 2026-11-29: 하나씩 자기 순서 오면)
  const au = new Audio(); au.preload = 'auto';
  let idx = 0, stopped = true, vol = 60; au.volume = vol / 100;
  let shown = ''; const load = (i) => { idx = Math.max(0, Math.min(A.tracks.length - 1, i | 0)); au.src = A.tracks[idx].src; const cv = A.tracks[idx].cover; if (cv && cv !== shown && window.alSetCover) { shown = cv; window.alSetCover(cv); } };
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
    if (p.startsWith('/api/album/demo')) return coverReady.then(() => J(A));
    if (p === '/api/albums') return coverReady.then(() => J({ albums: [A] }));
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
  document.documentElement.classList.add('demo');
  addEventListener('DOMContentLoaded', () => { // 출처: 다섯 음반 모두 (CC BY는 표기가 조건)
    const c = document.querySelector('.credit'); if (c) c.insertAdjacentHTML('beforeend', ' · Music: ' + ALBUMS.map((x) => '<a href="' + x.src + '" target="_blank" rel="noopener">' + x.artist + '</a> (' + x.lic + ')').join(', ') + ALBUMS.filter((x) => x.photo).map((x) => ' · Cover photo: <a href="' + x.photo.src + '" target="_blank" rel="noopener">' + x.photo.by + '</a>').join(''));
  });
}
