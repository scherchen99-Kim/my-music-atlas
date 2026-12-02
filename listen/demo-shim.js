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
    { id: 'demo-grieg', genre: 'Orchestral', title: 'Peer Gynt Suite No.1', artist: 'Musopen', cover: D + 'grieg/cover.jpg', year: '', lic: 'Public Domain', src: 'https://archive.org/details/MusopenCollectionAsFlac', art: 'Cover: Ari',
      tracks: T('grieg/', [['Grieg: Peer Gynt Suite No.1 – Morning Mood', 229]]) },
    { id: 'demo-strings', genre: 'Strings', title: 'String Quartets', artist: 'Musopen', cover: D + 'strings/cover.jpg', year: '', lic: 'Public Domain', src: 'https://archive.org/details/MusopenCollectionAsFlac',
      art: 'Cover: illustration by Ari (ChatGPT)', /* 이 녹음 모음엔 정식 표지가 없어 새로 그림 (형 2026-11-29) */
      tracks: T('strings/', [['Dvořák: String Quartet No.12 “American” – II. Lento', 471]]) },
    { id: 'demo-folk', genre: 'Acoustic', title: 'To Anywhere', artist: 'Zak Whitefield', cover: D + 'folk/cover.jpg', year: 2014, lic: 'Public Domain', src: 'https://archive.org/details/Hfr040-ZakWhitefield-ToAnywhere..',
      tracks: T('folk/', [['Companion', 205], ['Lullaby', 194], ['Paradise', 188, 4], ['Street Dreamers', 184, 5]]) },
    { id: 'demo-latin', genre: 'Latin', title: 'Roles y Oficios', artist: 'Orquesta de Perros', cover: D + 'latin/cover.jpg', year: '', lic: 'CC BY 3.0', src: 'https://archive.org/details/OrquestaDePerros-RolesYOficios',
      tracks: T('latin/', [['Los Polacos', 230], ['Las inéditas ventajas del puerta', 198], ['Fotocopias', 130]]) },
  ];
  // 한 장의 컴필레이션 음반으로 이어 붙임 (형 2026-11-29: 장르별로 따로 보여 주지 말고 주욱 이어지게)
  window.__demoAlbums = ALBUMS.map((x) => ({ id: x.id, title: x.title, artist: x.artist, cover: x.cover, genre: x.genre, n: x.tracks.length }));   /* 앨범 목록 판에서 씀 (형 2026-12-02) */
  let PICK = null; try { PICK = ALBUMS.find((x) => x.id === localStorage.getItem('apDemoAlbum')) || null; } catch (e) {}   /* 목록에서 고른 앨범 한 장만 (없으면 전체 샘플러) */
  const A = PICK ? { id: 'demo', title: PICK.title, artist: PICK.artist, year: PICK.year || '', format: 'MP3 · ' + PICK.lic, tracks: PICK.tracks.map((t) => ({ ...t, cover: PICK.cover })) }
    : { id: 'demo', title: 'Free Music Sampler', artist: 'Various Artists', year: '', format: 'MP3 · CC0 / Public Domain / CC BY 3.0',
    tracks: ALBUMS.flatMap((x) => x.tracks.map((t) => ({ ...t, title: t.title + ' · ' + x.artist, cover: x.cover }))) };
  A.cover = A.tracks[0].cover; const coverReady = Promise.resolve(); // 표지는 곡마다 자기 음반 것 (형 2026-11-29: 하나씩 자기 순서 오면)
  const au = new Audio(); au.preload = 'auto';
  let idx = 0, stopped = true, want = false, vol = 60; /* want: 형이 틀어 달라고 한 상태 — 이게 아니면 저절로 소리 내지 않음 (형 2026-11-30: 아무것도 안 했는데 2번 곡이 나옴) */ au.volume = vol / 100;
  let shown = ''; const load = (i) => { idx = Math.max(0, Math.min(A.tracks.length - 1, i | 0)); au.src = A.tracks[idx].src; const cv = A.tracks[idx].cover; if (cv && cv !== shown && window.alSetCover) { shown = cv; window.alSetCover(cv); } };
  const atFrac = (f) => { const go = () => { au.currentTime = (au.duration || A.tracks[idx].secs) * f; }; if (au.readyState >= 1) go(); else au.addEventListener('loadedmetadata', go, { once: true }); };
  // 소리 빛 (형 2026-11-30: 샘플이니 보여 주기 — 곡목 아래, 출처 줄 바로 위). 실제 소리를 나눠 낮은음→높은음 = 왼쪽→오른쪽
  let ac = null, an = null, fd = null;
  const TOUCH = Q.get('phone') === '1' || matchMedia('(pointer: coarse)').matches; /* 휴대폰: 소리 빛 장치 안 씀 — 아이폰에서 잠기면 소리가 통째로 안 남 (형 2026-11-30) */
  const glowOn = () => { if (TOUCH) return; if (ac) { if (ac.state === 'suspended') ac.resume(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); const src = ac.createMediaElementSource(au); an = ac.createAnalyser(); an.fftSize = 2048; an.smoothingTimeConstant = 0.8; src.connect(an); an.connect(ac.destination); fd = new Uint8Array(an.frequencyBinCount); const sp = ac.createChannelSplitter(2); src.connect(sp); const aL = ac.createAnalyser(), aR = ac.createAnalyser(); aL.fftSize = aR.fftSize = 1024; sp.connect(aL, 0); sp.connect(aR, 1); const bL = new Float32Array(1024), bR = new Float32Array(1024); /* 레벨 미터용 왼·오른쪽 소리 크기 (형 2026-12-01) — 실제 나오는 소리를 잼 */
      const rms = (an2, b) => { an2.getFloatTimeDomainData(b); let q = 0; for (let i = 0; i < b.length; i++) q += b[i] * b[i]; return Math.sqrt(q / b.length); }; window.__demoLevel = () => (au.paused ? null : [rms(aL, bL), rms(aR, bR)]); } catch (e) { ac = null; } };
  /* 아이폰 (형 2026-12-02: LP 바늘을 끌어 놓으면 무음) — 끌기는 '누름'으로 안 쳐서 소리가 막힘. 처음 톡 누르는 순간 소리 길을 열어 두고, 막혔으면 다음 톡에 바로 이어서 재생 */
  let unlocked = false, pending = false, tip = null;
  const showTip = (on) => { if (!TOUCH) return; /* 안내는 소리가 실제로 막혔을 때만 (2026-12-02 시뮬레이터: 처음 한 번만 띄우니 두 번째 방문부터 바늘을 내려도 무음에 안내도 없었음). 한 번 톡 누르면 그 방문 동안은 다시 안 막힘, 4초 뒤 사라짐 */ if (on && !tip) { tip = document.createElement('div'); tip.textContent = 'Tap once for sound'; tip.style.cssText = 'position:fixed;left:50%;top:45%;transform:translateX(-50%);z-index:40;padding:10px 16px;border-radius:14px;background:rgba(20,20,22,.8);color:#fff;font-size:13px;pointer-events:none;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)'; document.body.appendChild(tip); } if (!on && tip) { tip.remove(); tip = null; } };
  const onTap = () => { if (tip) showTip(false); /* 톡 누르면 안내는 무조건 사라짐 (형 2026-12-02: 안 사라짐) */ if (pending) { pending = false; play(); return; } if (unlocked || !au.paused) return; unlocked = true; const m = au.muted; au.muted = true; const p = au.play(); if (p && p.then) p.then(() => { if (!want) au.pause(); au.muted = m; }).catch(() => { unlocked = false; au.muted = m; }); };
  if (TOUCH) { for (const t of ['touchend', 'pointerup', 'click']) addEventListener(t, onTap, true); }
  const play = () => { stopped = false; want = true; au.muted = false; glowOn(); const p = au.play(); if (p && p.catch) p.then(() => { pending = false; showTip(false); }).catch(() => { if (TOUCH && want) { pending = true; showTip(true); clearTimeout(window.__tipT); window.__tipT = setTimeout(() => showTip(false), 4000); } }); }; /* 다시 막혀도 안내는 4초 뒤 사라짐 */
  load(0);
  au.addEventListener('ended', () => { if (!want) { au.muted = false; load(0); return; } if (idx < A.tracks.length - 1) { load(idx + 1); play(); } else { stopped = true; load(0); } });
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
      if (a === 'pause') { au.pause(); want = false; }
      else if (a === 'play') play();
      else if (a === 'playpause') { if (au.paused) play(); else { au.pause(); want = false; } }
      else if (a === 'stop') { au.pause(); stopped = true; want = false; }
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
  addEventListener('DOMContentLoaded', () => { // 아이폰 사파리: 홈 화면에 추가하면 전체 화면 — 처음 한 번만 한 줄
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent); let seen = false; try { seen = !!localStorage.getItem('alA2HS'); } catch (e) {}
    if (!ios || navigator.standalone || seen) return;
    const d = document.createElement('div'); d.className = 'a2hs'; d.innerHTML = '<span>Share → Add to Home Screen for full screen</span><button aria-label="Close">×</button>'; document.body.appendChild(d);
    d.querySelector('button').addEventListener('click', () => { d.remove(); try { localStorage.setItem('alA2HS', '1'); } catch (e) {} });
  });
  addEventListener('DOMContentLoaded', () => {
    const cv = document.createElement('canvas'); cv.className = 'glow'; const cr = document.querySelector('.credit'); (cr ? cr.parentNode : document.body).insertBefore(cv, cr); const g = cv.getContext('2d');
    const COL = [[255, 80, 190], [190, 90, 255], [40, 170, 255], [80, 220, 255], [255, 255, 255], [150, 230, 200], [120, 120, 255], [200, 110, 255]]; // 분홍 → 보라 → 파랑 → 하늘 → 흰빛 → 민트 → 남보라
    const N = COL.length, lv = new Float32Array(N);
    const edges = Array.from({ length: N + 1 }, (_, i) => Math.round(40 * Math.pow(16000 / 40, i / N))); // 40Hz~16kHz를 귀에 맞게 고르게
    const frame = () => {
      const dpr = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
      if (w && (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr))) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      const RA = window.__radio, A2 = RA && RA.on && RA.an ? RA.an : an && !au.paused ? an : null, live = !!A2; if (live) { if (!fd || fd.length !== A2.frequencyBinCount) fd = new Uint8Array(A2.frequencyBinCount); A2.getByteFrequencyData(fd); } /* 라디오를 켜면 라디오 소리로 (형 2026-11-30) */
      const hz = A2 ? A2.context.sampleRate / A2.fftSize : 1;
      for (let i = 0; i < N; i++) {
        let v = 0;
        if (live) { const a = Math.max(1, Math.floor(edges[i] / hz)), b = Math.max(a + 1, Math.floor(edges[i + 1] / hz)); let m = 0; for (let k = a; k < b && k < fd.length; k++) m = Math.max(m, fd[k]); v = Math.pow(m / 255, 1.6); }
        lv[i] += (v - lv[i]) * (v > lv[i] ? 0.35 : 0.08);
      }
      const W = cv.width, H = cv.height, base = H - 2 * dpr; g.clearRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < N; i++) {
        const x = (i + 0.5) / N * W, r = W / N * 1.25, ht = (0.06 + 0.94 * lv[i]) * (base - 2), [R, G, B] = COL[i];
        g.save(); g.translate(x, base); g.scale(1, ht / r);
        const gr = g.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, `rgba(${R},${G},${B},${0.55 + 0.4 * lv[i]})`); gr.addColorStop(0.5, `rgba(${R},${G},${B},${0.18 + 0.2 * lv[i]})`); gr.addColorStop(1, `rgba(${R},${G},${B},0)`);
        g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, Math.PI, 2 * Math.PI); g.fill(); g.restore();
      }
      const ln = g.createLinearGradient(0, 0, W, 0); for (let i = 0; i < N; i++) { const [R, G, B] = COL[i], a = 0.25 + 0.75 * lv[i]; ln.addColorStop((i + 0.5) / N, `rgba(${Math.min(255, R + 60 * a)},${Math.min(255, G + 60 * a)},${Math.min(255, B + 60 * a)},${a})`); }
      ln.addColorStop(0, 'rgba(255,255,255,0)'); ln.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = ln; g.fillRect(0, base - 1 * dpr, W, 2 * dpr); g.globalCompositeOperation = 'source-over';
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
  addEventListener('DOMContentLoaded', () => { // 출처: 다섯 음반 모두 (CC BY는 표기가 조건)
    const c = document.querySelector('.credit'); if (c) { c.innerHTML = '<a href="/demo/credits.html" target="_blank" rel="noopener">Credits</a>'; return; } /* 형 2026-11-30: 출처는 새 창에 — 화면을 덮고 버튼을 가렸음 */ if (c) c.insertAdjacentHTML('beforeend', ' · Music: ' + ALBUMS.map((x) => '<a href="' + x.src + '" target="_blank" rel="noopener">' + x.artist + '</a> (' + x.lic + ')').join(', ') + ALBUMS.filter((x) => x.photo).map((x) => ' · Cover photo: <a href="' + x.photo.src + '" target="_blank" rel="noopener">' + x.photo.by + '</a>').join(''));
  });
}
