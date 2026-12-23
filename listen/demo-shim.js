const apTap = (p) => (window.apTap ? window.apTap(p) : p * p);
// 3D 감상실 데모 (형 2026-11-29): ?demo=1 이면 Roon·서버 없이 브라우저 안에서 무료 음원(CC0)을 재생.
// 감상실 코드는 그대로 두고, 감상실이 묻는 주소(/rl/now, /rl/control, /api/play …)에 이 파일이 대신 답함.
// 음원: The Open Goldberg Variations — Kimiko Ishizaka, CC0 1.0 (https://archive.org/details/OpenGoldbergVariations)
const Q = new URLSearchParams(location.search);
{ /* 데모 앨범 목록은 언제나 (형 2026-12-04: Roon·Local로 올린 뒤 Demo 칸이 비던 것) — 가로채기는 ?demo=1 일 때만 */
  const D = '/demo/audio/';
  const T = (dir, list) => list.map(([title, secs, n], i) => ({ title, secs, src: D + dir + String(n || i + 1).padStart(2, '0') + '.mp3' })); // n = 파일 번호 (중간 곡을 빼도 파일은 그대로)
  const ALBUMS = [ // 장르별 무료 음반 (형 2026-11-29) — 모두 Internet Archive, 권리는 lic에
    /* 형 2026-12-03: 샘플러(전체 잇기) 없앰 — 한 작품(3~4곡) = 독립 앨범 한 장, 악장은 모두 */
    { id: 'demo-grieg', genre: 'Orchestral', title: 'Grieg: Peer Gynt Suite No.1', artist: 'Czech National Symphony Orchestra', cover: D + 'grieg1/cover.jpg?v=2', year: 2012, lic: 'Public Domain', src: 'https://archive.org/details/MusopenCollectionAsFlac', art: 'Cover: illustration by Ari (ChatGPT)',
      tracks: T('grieg1/', [['I. Morning Mood', 229], ['II. Åse’s Death', 274], ['III. Anitra’s Dance', 240], ['IV. In the Hall of the Mountain King', 154]]) },
    { id: 'demo-dvorak12', genre: 'Strings', title: 'Dvořák: String Quartet No.12 “American”', artist: 'Musopen String Quartet', cover: D + 'dvorak12/cover.jpg?v=2', year: 2012, lic: 'Public Domain', src: 'https://archive.org/details/MusopenCollectionAsFlac', art: 'Cover: illustration by Ari (ChatGPT)',
      tracks: T('dvorak12/', [['I. Allegro ma non troppo', 476], ['II. Lento', 472], ['III. Molto vivace', 250], ['IV. Finale. Vivace ma non troppo', 352]]) },
    { id: 'demo-mozart40', genre: 'Orchestral', title: 'Mozart: Symphony No.40 in G minor, K.550', artist: 'Czech National Symphony Orchestra', cover: D + 'mozart40/cover.jpg?v=2', year: 2012, lic: 'Public Domain', src: 'https://archive.org/details/MusopenCollectionAsFlac', art: 'Cover: illustration by Ari (ChatGPT)',
      tracks: T('mozart40/', [['I. Molto allegro', 359], ['II. Andante', 456], ['III. Menuetto. Allegretto', 273], ['IV. Allegro assai', 285]]) },
    { id: 'demo-italian', genre: 'Orchestral', title: 'Mendelssohn: Symphony No.4 “Italian”', artist: 'Czech National Symphony Orchestra', cover: D + 'italian/cover.jpg?v=2', year: 2012, lic: 'Public Domain', src: 'https://archive.org/details/MusopenCollectionAsFlac', art: 'Cover: illustration by Ari (ChatGPT)',
      tracks: T('italian/', [['I. Allegro vivace', 463], ['II. Andante con moto', 348], ['III. Con moto moderato', 426], ['IV. Saltarello. Presto', 368]]) },
    { id: 'demo-goldberg', genre: 'Classical', title: 'Bach: Goldberg Variations, BWV 988', artist: 'Kimiko Ishizaka, piano', cover: D + 'cover-full.jpg', year: 2012, lic: 'CC0', src: 'https://archive.org/details/OpenGoldbergVariations',
      tracks: T('', [['Aria', 299], ['Variatio 1', 115], ['Variatio 2', 123], ['Variatio 3 · Canone all’Unisono', 116]]) },
    { id: 'demo-artfugue', genre: 'Classical', title: 'Bach: The Art of the Fugue, BWV 1080', artist: 'Kimiko Ishizaka, piano', cover: D + 'artfugue/cover.jpg', year: 2017, lic: 'CC0', src: 'https://archive.org/details/pandacd-715-js-bach-the-art-of-the-fugue-kunst-der-fuge-bwv-1080',
      tracks: T('artfugue/', [['Contrapunctus 1', 185], ['Contrapunctus 2', 156], ['Contrapunctus 3', 157], ['Contrapunctus 4', 283]]) },
    { id: 'demo-wtc1', genre: 'Classical', title: 'Bach: The Well-Tempered Clavier, Book 1', artist: 'Kimiko Ishizaka, piano', cover: D + 'wtc1/cover.jpg', year: 2015, lic: 'Public Domain', src: 'https://archive.org/details/bach-well-tempered-clavier-book-1',
      tracks: T('wtc1/', [['Prelude No.1 in C major, BWV 846', 163], ['Fugue No.1 in C major, BWV 846', 116], ['Prelude No.2 in C minor, BWV 847', 107], ['Fugue No.2 in C minor, BWV 847', 116]]) },
    { id: 'demo-chopin', genre: 'Classical', title: 'Chopin: La Passion', artist: 'Mugur G. Anghelache, piano', cover: D + 'chopin/cover.jpg', year: 2017, lic: 'CC BY 4.0', src: 'https://archive.org/details/pandacd-796-chopin-la-passion',
      tracks: T('chopin/', [['Nocturne in B-flat minor, Op.9 No.1', 347], ['Prelude in D-flat major, Op.28 No.15', 416], ['Nocturne in E-flat major, Op.9 No.2', 282], ['Waltz in C-sharp minor, Op.64 No.2', 266]]) },
    { id: 'demo-satie', genre: 'Classical', title: 'Satie: Je te veux', artist: 'Mugur G. Anghelache, piano', cover: D + 'satie/cover.jpg', year: 2018, lic: 'CC BY 4.0', src: 'https://archive.org/details/pandacd-797-erik-satie-je-te-veux',
      tracks: T('satie/', [['Je te veux', 327], ['Gymnopédie No.1', 222], ['Gymnopédie No.2', 168], ['Gymnopédie No.3', 160]]) },
    { id: 'demo-jazz', genre: 'Jazz', title: 'Teh Jazzes', artist: 'Kevin MacLeod', cover: D + 'jazz2/cover.jpg', year: 2017, lic: 'CC BY 4.0', src: 'https://archive.org/details/KevinMacLeod_2019-04_Discography',
      photo: { by: 'William P. Gottlieb, 52nd Street 1948 (Library of Congress, Public Domain)', src: 'https://commons.wikimedia.org/wiki/File:52nd_Street,_New_York,_by_Gottlieb,_1948.jpg' }, /* 표지 = 퍼블릭 도메인 사진 (정식 표지가 없는 음반) */
      tracks: T('jazz2/', [['Backbay Lounge', 267], ['Bossa Antigua', 283], ['Apero Hour', 283]]) },
    { id: 'demo-folk', genre: 'Acoustic', title: 'To Anywhere', artist: 'Zak Whitefield', cover: D + 'folk/cover.jpg', year: 2014, lic: 'Public Domain', src: 'https://archive.org/details/Hfr040-ZakWhitefield-ToAnywhere..',
      tracks: T('folk/', [['Companion', 205], ['Lullaby', 194], ['Paradise', 188, 4], ['Street Dreamers', 184, 5]]) },
    { id: 'demo-latin', genre: 'Latin', title: 'Roles y Oficios', artist: 'Orquesta de Perros', cover: D + 'latin/cover.jpg', year: '', lic: 'CC BY 3.0', src: 'https://archive.org/details/OrquestaDePerros-RolesYOficios',
      tracks: T('latin/', [['Los Polacos', 230], ['Las inéditas ventajas del puerta', 198], ['Fotocopias', 130]]) },
    /* 형 2026-12-03: 표지 있는 무료 음반 여섯 장 (1·3·4·5·9·10번) */
    { id: 'demo-endofline', genre: 'Jazz', title: 'End of Line', artist: 'Quantum Jazz', cover: D + 'endofline/cover.jpg', year: 2011, lic: 'CC BY-SA 3.0', src: 'https://archive.org/details/End_of_Line-11636',
      tracks: T('endofline/', [['If I Can’t Dance It’s Not My Revolution', 484], ['Jingle Jazz', 485], ['All About The Sun', 346], ['Passing Fields', 453]]) },
    { id: 'demo-stars', genre: 'Acoustic', title: 'Addressed to the Stars', artist: 'Josh Woodward', cover: D + 'stars/cover.jpg', year: 2016, lic: 'CC BY 4.0', src: 'https://archive.org/details/pandacd-706-addressed-to-the-stars',
      tracks: T('stars/', [['Release', 231], ['Knock', 174], ['After the Flames', 194], ['My Favorite Regret', 267]]) },
    { id: 'demo-golley', genre: 'Acoustic', title: 'Weaving the Pieces', artist: 'Sarah Golley', cover: D + 'golley/cover.jpg', year: 2016, lic: 'CC BY 3.0', src: 'https://archive.org/details/pandacd-4879-weaving-the-pieces',
      tracks: T('golley/', [['Structures of Us', 397], ['Have You None?', 116], ['Venom', 363], ['Autumn Aspirations', 326]]) },
    { id: 'demo-pianopaint', genre: 'Piano Solo', title: 'Piano Paintings', artist: 'Lena Selyanina, piano', cover: D + 'pianopaint/cover.jpg', year: 2009, lic: 'CC BY 3.0', src: 'https://archive.org/details/mt022',
      tracks: T('pianopaint/', [['Footsteps', 375], ['Spring', 452], ['Spirit of St. Louis', 198], ['An Empty Stage', 173]]) },
    { id: 'demo-sele', genre: 'Instrumental', title: 'Sele', artist: 'Jahzzar', cover: D + 'sele/cover.jpg', year: 2013, lic: 'CC BY-SA 3.0', src: 'https://archive.org/details/Jahzzar_Sele',
      tracks: T('sele/', [['Eve', 158], ['Family Tree', 157], ['Snowman', 141], ['Good Night', 84]]) },
  ];
  /* 장르별 묶음 (형 2026-12-03): 클래식 → 재즈 → … 순서, 묶음 안은 제목순(클래식은 작곡가 A→Z). 새 장르는 GROUPS에 추가, 없으면 맨 뒤 */
  { /* 형 12/13 '재즈·팝 섞은 묶음': 처음 데모 = 여러 음반에서 뽑은 10곡. 곡마다 자기 음반의 연주자·표지·앨범명 (음원은 기존 무료 음반 그대로) */
    const by = (id) => ALBUMS.find((x) => x.id === id), P = [['demo-jazz', 0], ['demo-stars', 0], ['demo-latin', 0], ['demo-endofline', 2], ['demo-golley', 1], ['demo-jazz', 1], ['demo-stars', 1], ['demo-folk', 0], ['demo-sele', 0], ['demo-jazz', 2]];
    const tr = P.map(([id, k]) => { const a = by(id), t = a && a.tracks[k]; return t && { ...t, artist: a.artist, album: a.title, cover: a.cover }; }).filter(Boolean);
    if (tr.length) ALBUMS.push({ id: 'demo-mix', genre: 'Mix', title: 'Analog Play Mix', artist: 'Various Artists', cover: tr[0].cover, year: '', lic: 'CC BY · Public Domain', src: '', mix: true, tracks: tr }); }
  /* 내 파일 (형 12/22): 이 기기에 담은 음악 — myfiles.js 가 IndexedDB에 넣은 것. 하나도 없으면 열지 않음 */
  if ((+localStorage.getItem('apFilesN') || 0) > 0) { try { const M = await import('./myfiles.js?v=mf5'); for (const x of await M.list()) ALBUMS.push({ id: x.id, genre: 'My files', title: x.title, artist: x.artist || 'My files', cover: x.cover ? URL.createObjectURL(x.cover) : '', year: x.year || '', lic: '', fmt: x.fmt || '', file: true, at: x.at || 0, src: '', tracks: x.tracks.map((t, i) => ({ title: t.title, secs: t.secs, src: t.blob ? URL.createObjectURL(t.blob) : 'apfile:' + i, ...(t.artist ? { artist: t.artist } : {}) })) }); /* 폴더 기억 앨범 = 원래 자리 파일, 틀 때 주소를 받음 (형 12/22 나스 기준) */ /* 형 12/22: 곡마다 다른 연주자(모음집)는 그 곡 연주자 */ } catch (e) {} }
  const GROUPS = ['My files', 'Mix', 'Classical', 'Jazz', 'Acoustic', 'Latin', 'Instrumental']; /* Mix 맨 앞 (형 12/13) */
  const groupOf = (g) => (['Strings', 'Orchestral', 'Piano'].includes(g) ? 'Classical' : g === 'Piano Solo' ? 'Instrumental' : g);
  const gi = (x) => { const n = GROUPS.indexOf(groupOf(x.genre)); return n < 0 ? GROUPS.length : n; };
  ALBUMS.sort((a, b) => gi(a) - gi(b) || a.title.localeCompare(b.title, 'en'));
  window.__demoAlbums = ALBUMS.map((x) => ({ id: x.id, title: x.title, artist: x.artist, cover: x.cover, genre: x.genre, group: groupOf(x.genre), n: x.tracks.length, at: x.at || 0 }));   /* 앨범 목록 판에서 씀 (형 2026-12-02) */
  if (Q.get('demo') === '1') {
  let PICK = null; try { PICK = ALBUMS.find((x) => x.id === localStorage.getItem('apDemoAlbum')) || null; } catch (e) {}   /* 목록에서 고른 앨범 (처음엔 첫 장) */
  PICK = PICK || ALBUMS.find((x) => x.id === 'demo-mix') || ALBUMS[0]; /* 형 12/13 '클래식 느낌 빼고 대중적으로': 처음 데모 = 재즈·팝 묶음 (첫 곡 Kevin MacLeod 라운지 재즈) */ window.__demoCur = PICK.id; window.__demoArtist = PICK.artist;
  /* 아이폰 윗줄용 작곡가 풀네임 + 작품 (형 2026-12-03). 앨범 제목이 작품이 아닌 두 장(쇼팽·사티)은 작곡가만 */
  const FULL = { Bach: 'Johann Sebastian Bach', Chopin: 'Frédéric Chopin', 'Dvořák': 'Antonín Dvořák', Grieg: 'Edvard Grieg', Mendelssohn: 'Felix Mendelssohn', Mozart: 'Wolfgang Amadeus Mozart', Satie: 'Erik Satie' };
  const hdr = () => { const m = PICK.title.match(/^([^:]+): (.+)$/), f = m && FULL[m[1]]; window.__demoWork = f ? f + (['demo-chopin', 'demo-satie'].includes(PICK.id) ? '' : ': ' + m[2]) : ''; window.__demoComposer = f || ''; window.__demoPiece = f && !['demo-chopin', 'demo-satie'].includes(PICK.id) ? m[2] : ''; /* 아이폰 세로 세 줄용: 작곡가 / 작품 (형 2026-12-06) */ }; hdr();
  let A = { id: 'demo', title: PICK.title, artist: PICK.artist, year: PICK.year || '', format: PICK.file ? PICK.fmt : 'MP3 · ' + PICK.lic, tracks: PICK.tracks.map((t) => ({ ...t, cover: t.cover || PICK.cover })) };
  /* 폴더 기억 앨범: 원래 자리 파일 주소 받기 (ask = 손님이 누른 순간만 허용을 물음) */ const fileFix = async (ask) => { try { if (!PICK.file || !PICK.tracks.some((t) => /^apfile:/.test(t.src || ''))) return true; const M = await import('./myfiles.js?v=mf5'), U = await M.urls(PICK.id, ask); if (!U) return 'perm'; if (!U.some(Boolean)) return 'miss'; PICK.tracks.forEach((t, k) => { if (U[k]) t.src = U[k]; }); A.tracks.forEach((t, k) => { if (U[k]) t.src = U[k]; }); return true; } catch (e) { return false; } }; fileFix(false);
  A.cover = A.tracks[0].cover; const coverReady = Promise.resolve(); // 표지는 곡마다 자기 음반 것 (형 2026-11-29: 하나씩 자기 순서 오면)
  const TOUCH = Q.get('phone') === '1' || matchMedia('(pointer: coarse)').matches;
  const au = new Audio(); au.preload = 'auto'; window.__demoAu = au; if (!TOUCH) import('./eqviz.js?v=eq4').catch(() => {}); /* 형 12/22 포커스 왼쪽 아래 이퀄라이저 */
  let idx = 0, stopped = true, want = false, vol = (() => { try { const v = localStorage.getItem('apVol'); return v != null && +v >= 0 && +v <= 100 ? +v : 60; } catch (e) { return 60; } })();   /* 형 2026-12-10 볼륨 기억 */ /* want: 형이 틀어 달라고 한 상태 — 이게 아니면 저절로 소리 내지 않음 (형 2026-11-30: 아무것도 안 했는데 2번 곡이 나옴) */ au.volume = apTap(vol / 100);
  /* 아이폰 관 음색 (형 12/22 '아이폰에서는 이퀄라이저 버튼으로 lp는 진공관 선택음향'): 소리 요소는 하나 그대로, 고른 관을 입힌 곡을 폰 안에서 만들어 같은 자리에서 바꿔 끼움. 만드는 1~3초 동안은 원음이 이어짐, 다음 곡도 미리 만들어 둠 (잠겨 있어도 이어지게) */
  const TB = {}, tKey = () => (TOUCH && window.__toneKey && window.__toneKey()) || ''; let tOn = '', tHold = null, tBusy = '', tBad = {};
  const toneSrc = (u) => { const k = tKey(), x = k && TB[u + '|' + k]; tHold = null; tOn = x ? k : ''; setTimeout(toneGo, 0); return x || u; };
  const toneSwap = (u, k) => { const t = tHold != null ? tHold : au.currentTime || 0, on = !au.paused; tOn = k; tHold = t; au.src = u; au.addEventListener('loadedmetadata', () => { if (tHold == null) return; try { au.currentTime = t; } catch (e) {} tHold = null; }, { once: true }); if (on) { const p = au.play(); if (p && p.catch) p.catch(() => {}); } };
  const toneMake = async (u, k) => { const id = u + '|' + k; if (TB[id] || tBad[id] || tBusy) return; tBusy = id; window.__toneWait = true; document.documentElement.classList.add('tonewait'); try { const M = await import('./tone-bake.js?v=eq1'), b = await M.bake(u, k, (q) => real(q, { cache: 'no-store' }) /* 재생 중인 파일과 같은 저장 칸을 기다리지 않게 */, () => tKey() !== k, A.tracks[idx].src === u); if (b) TB[id] = URL.createObjectURL(b); else if (tKey() === k) tBad[id] = 1; } catch (e) { tBad[id] = 1; } tBusy = ''; document.documentElement.classList.remove('tonewait'); toneGo(); };
  const toneGo = () => { if (!TOUCH || !A.tracks[idx]) return; const k = tKey(), u = A.tracks[idx].src, id = u + '|' + k, nx = A.tracks[idx + 1]; if (!k) { if (tOn) toneSwap(u, ''); } else if (TB[id]) { if (tOn !== k) toneSwap(TB[id], k); } else if (tOn && tOn !== k && tBad[id]) toneSwap(u, '');
    const keep = k ? [id, nx ? nx.src + '|' + k : ''] : []; for (const q in TB) if (!keep.includes(q) && TB[q] !== au.src) { URL.revokeObjectURL(TB[q]); delete TB[q]; }
    if (k && want) { if (!TB[id] && !tBad[id]) toneMake(u, k); else if (nx) toneMake(nx.src, k); } };
  let NEED = false, DWP = -1; const DW = {}; /* 형 12/22 '곡 시작 늦는 거 줄여': 우리 풀기가 필요한 앨범은 크롬 시도 건너뛰고, 다음 곡은 미리 풀어 둠 */
  const decWav = (i) => { const t = A.tracks[i]; if (!t) return Promise.resolve(null); if (DW[i]) return DW[i]; const u = t.orig || t.src; if (!/^blob:/.test(u || '')) return Promise.resolve(null); t.orig = u; return (DW[i] = fetch(u).then((r) => r.arrayBuffer()).then((ab) => new Promise((ok) => { const wk = new Worker(new URL('./flacdec.js?v=fd1', import.meta.url)); wk.onmessage = (e) => { ok(e.data); wk.terminate(); }; wk.onerror = () => { ok({ ok: false, err: 'worker' }); wk.terminate(); }; wk.postMessage(ab, [ab]); })).then((r) => { if (r && r.ok) { const w = URL.createObjectURL(new Blob([r.wav], { type: 'audio/wav' })); RES[w] = 1; return w; } RES[u + '#f'] = 'fd:' + (r && r.err || 'fail'); return null; }).catch(() => null)); };
  const decKeep = () => { for (const k of Object.keys(DW)) if (+k !== idx && +k !== idx + 1) { const P = DW[k]; delete DW[k]; P.then((w) => { if (w) setTimeout(() => URL.revokeObjectURL(w), 3000); }); } }; /* 메모리: 지금 곡·다음 곡만 남김 */
  let shown = '', seekNo = 0; const load = (i) => { seekNo++; /* 새로 걸면 기다리던 예전 위치 이동은 버림 */ idx = Math.max(0, Math.min(A.tracks.length - 1, i | 0)); if (/^apfile:/.test(A.tracks[idx].src || '')) { const my = idx; fileFix(true).then((ok) => { if (ok === true && my === idx) { load(my); if (want) au.play().catch(() => {}); } else if (want) fileSay(ok); }); return; } if (PICK.file && NEED) { const my = idx; DWP = my; au.pause(); decWav(my).then((w) => { if (my !== idx) return; DWP = -1; if (w) { au.src = w; if (want) { stopped = false; const q = au.play(); if (q && q.catch) q.catch(() => {}); } decWav(my + 1); decKeep(); } else { au.src = A.tracks[my].orig || A.tracks[my].src; if (want) play(); } }); } else au.src = toneSrc(A.tracks[idx].src); const cv = A.tracks[idx].cover; if (cv && cv !== shown && window.alSetCover) { shown = cv; window.alSetCover(cv); } if (A.tracks[idx].artist) window.__demoArtist = A.tracks[idx].artist; /* 묶음: 가수 줄은 곡마다 (형 12/13) */ };
  const atFrac = (f) => { tHold = null; const my = ++seekNo, go = () => { if (my !== seekNo) return; au.currentTime = (au.duration || A.tracks[idx].secs) * f; }; if (au.readyState >= 1) go(); else au.addEventListener('loadedmetadata', go, { once: true }); };
  // 소리 빛 (형 2026-11-30: 샘플이니 보여 주기 — 곡목 아래, 출처 줄 바로 위). 실제 소리를 나눠 낮은음→높은음 = 왼쪽→오른쪽
  let ac = null, an = null, fd = null;
  if (TOUCH) { window.__toneSet = toneGo; au.addEventListener('playing', toneGo); } /* 휴대폰: 소리 빛 장치 안 씀 — 아이폰에서 잠기면 소리가 통째로 안 남 (형 2026-11-30) */
  window.__toneCan = true; const glowOn = () => { if (TOUCH) return; if (ac) { if (ac.state === 'suspended') ac.resume(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); const src = ac.createMediaElementSource(au); an = ac.createAnalyser(); an.fftSize = 2048; an.smoothingTimeConstant = 0.8; window.__demoAn = an; src.connect(an); { /* 관 음색 (형 12/22 'LP는 진공관별 음색'): 소리 → 크기 되돌림 → 곡선(배음·눌림) → 필터 → 크기 맞춤. DIRECT 는 아무것도 안 거침 */
        let keep = [], cur = ''; const clr = () => { try { an.disconnect(); } catch (e) {} keep.forEach((n) => { try { n.disconnect(); } catch (e) {} }); keep = []; }, set = async () => { const k = (window.__toneKey && window.__toneKey()) || ''; if (k === cur) return; cur = k; if (!k) { clr(); an.connect(ac.destination); return; } if (k === '_') { clr(); const d = ac.createGain(); d.gain.value = 0.708; keep = [d]; an.connect(d); d.connect(ac.destination); return; }   /* DIRECT 비교용: 원음 −3dB (관 소리와 같은 여유) */ let T; try { T = k.slice(0, 3) === 'eq:' ? (() => { const q = JSON.parse(k.slice(3)); return { c: Array.from({ length: 33 }, (_, i) => (i - 16) / 12.8), f: q.f, g: q.g }; })() : (await import('./tube-tone.js?v=1')).TONE[k]; } catch (e) { cur = ''; return; }   /* CD·TAPE 이퀄라이저 = 곧은 곡선 + 필터 (형 12/22) */ if (cur !== k || !T) return; clr();
          const a = ac.createGain(), w = ac.createWaveShaper(), o = ac.createGain(), N = 1025, c = new Float32Array(N), P = (i) => (i < 0 ? 2 * T.c[0] - T.c[1] : i > 32 ? 2 * T.c[32] - T.c[31] : T.c[i]); for (let n = 0; n < N; n++) { const p = Math.min(31.9999, n / 32), i = p | 0, t = p - i, A = P(i - 1), B = P(i), C = P(i + 1), D = P(i + 2); c[n] = 0.5 * (2 * B + (C - A) * t + (2 * A - 5 * B + 4 * C - D) * t * t + (3 * B - A - 3 * C + D) * t * t * t); } w.curve = c; w.oversample = '4x';
          const F = T.f.map(([t, f, g, q]) => { const b = ac.createBiquadFilter(); b.type = { pk: 'peaking', ls: 'lowshelf', hs: 'highshelf', hp: 'highpass' }[t]; b.frequency.value = f; if (g != null) b.gain.value = g; b.Q.value = t === 'hp' ? -3 : q || 0.7; return b; });
          const vs = () => { const v = Math.max(0.0001, au.volume); a.gain.value = 0.8 / v; o.gain.value = v * T.g * 0.885; };   /* 0.8 × 0.885 = −3dB (형 12/22 HQPlayer처럼): 크기 맞춘 관 소리를 DIRECT와 같은 −3dB에 */ keep = [a, w, ...F, o]; an.connect(a); keep.reduce((p, n) => (p.connect(n), n)); o.connect(ac.destination); vs(); an.__vs = vs; };   /* 1.25배까지 그린 곡선이라 0.8 */
        an.connect(ac.destination); au.addEventListener('volumechange', () => { if (cur && an.__vs) an.__vs(); }); window.__toneSet = set; set(); setInterval(set, 1000); } fd = new Uint8Array(an.frequencyBinCount); const sp = ac.createChannelSplitter(2); src.connect(sp); const aL = ac.createAnalyser(), aR = ac.createAnalyser(); aL.fftSize = aR.fftSize = 1024; sp.connect(aL, 0); sp.connect(aR, 1); const bL = new Float32Array(1024), bR = new Float32Array(1024); /* 레벨 미터용 왼·오른쪽 소리 크기 (형 2026-12-01) — 실제 나오는 소리를 잼 */
      const rms = (an2, b) => { an2.getFloatTimeDomainData(b); let q = 0; for (let i = 0; i < b.length; i++) q += b[i] * b[i]; return Math.sqrt(q / b.length); }; window.__demoLevel = () => (au.paused ? null : [rms(aL, bL), rms(aR, bR)]); } catch (e) { ac = null; } };
  /* 아이폰 레벨 미터 (형 2026-12-04: CD 2 바늘 안 움직임): 소리 길은 건드리지 않고, 미리 재어 둔 그 곡의 크기(.lv, 50ms마다 왼·오른쪽)를 지금 재생 위치로 읽음 */
  if (TOUCH) { const LV = {}; window.__demoLevel = () => { if (au.paused || PICK.file) return null; const u = A.tracks[idx].src.replace(/\.mp3$/, '.lv'); if (LV[u] === undefined) { LV[u] = null; fetch(u).then((r) => (r.ok ? r.arrayBuffer() : null)).then((b) => { if (b) LV[u] = new Uint8Array(b); }).catch(() => {}); } const d = LV[u], i = Math.floor(au.currentTime * 20) * 2; if (!d || i + 1 >= d.length) return null; const g = (q) => (q ? Math.pow(10, (q / 4 - 63.75) / 20) * au.volume : 0); return [g(d[i]), g(d[i + 1])]; }; }
  /* 아이폰 (형 2026-12-02: LP 바늘을 끌어 놓으면 무음) — 끌기는 '누름'으로 안 쳐서 소리가 막힘. 처음 톡 누르는 순간 소리 길을 열어 두고, 막혔으면 다음 톡에 바로 이어서 재생 */
  let unlocked = false, pending = false, tip = null;
  const showTip = (on) => { if (!TOUCH) return; /* 안내는 소리가 실제로 막혔을 때만 (2026-12-02 시뮬레이터: 처음 한 번만 띄우니 두 번째 방문부터 바늘을 내려도 무음에 안내도 없었음). 한 번 톡 누르면 그 방문 동안은 다시 안 막힘, 4초 뒤 사라짐 */ if (on && !tip) { tip = document.createElement('div'); tip.textContent = 'Tap once for sound'; tip.style.cssText = 'position:fixed;left:50%;top:45%;transform:translateX(-50%);z-index:40;padding:5px 16px;border-radius:7px;background:rgba(20,20,22,.8);color:#fff;font-size:13px;pointer-events:none;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)'; document.body.appendChild(tip); } if (!on && tip) { tip.remove(); tip = null; } };
  const onTap = () => { if (tip) showTip(false); /* 톡 누르면 안내는 무조건 사라짐 (형 2026-12-02: 안 사라짐) */ if (pending) { pending = false; play(); return; } if (unlocked || !au.paused) return; unlocked = true; const m = au.muted; au.muted = true; const p = au.play(); if (p && p.then) p.then(() => { if (!want) au.pause(); au.muted = m; }).catch(() => { unlocked = false; au.muted = m; }); };
  if (TOUCH) { for (const t of ['touchend', 'pointerup', 'click']) addEventListener(t, onTap, true); }
  const fileSay = (why) => { const L = (() => { try { return localStorage.getItem('apLang') || 'en'; } catch (e) { return 'en'; } })(), T = why === 'miss' ? { ko: '폴더에서 곡을 찾지 못했습니다. 설정 › 음악 소스에서 다시 읽기를 눌러 주세요.', en: 'Songs not found in the folder. Open Settings › Music sources and choose Rescan.', ja: 'フォルダに曲が見つかりません。設定 › 音楽ソースで 再読み込み を押してください。', zh: '文件夹中找不到歌曲。请在 设置 › 音乐来源 中点 重新读取。', es: 'No se encontraron canciones en la carpeta. Abre Ajustes › Fuentes de música y elige Volver a leer.', ar: 'لم يتم العثور على الأغاني في المجلد. افتح الإعدادات › مصادر الموسيقى واختر إعادة القراءة.' } : { ko: '폴더를 열려면 허용이 필요합니다. 재생을 다시 누르고 허용을 고르세요.', en: 'Permission is needed to open the folder. Press play again and choose Allow.', ja: 'フォルダを開くには許可が必要です。もう一度再生を押して 許可 を選んでください。', zh: '需要允许才能打开文件夹。请再按一次播放并选择 允许。', es: 'Se necesita permiso para abrir la carpeta. Pulsa reproducir otra vez y elige Permitir.', ar: 'يلزم السماح لفتح المجلد. اضغط تشغيل مرة أخرى واختر سماح.' }; try { say(T[L] || T.en); } catch (e) {} }; const RES = {}; const fileRescue = async () => { const u = au.src || '', my = idx; if (!/^blob:/.test(u) || RES[u]) return false; RES[u] = 1; try { const bl0 = await (await fetch(u)).blob(), h4 = new Uint8Array(await bl0.slice(0, 4).arrayBuffer()), isF = (h4[0] === 0x66 && h4[1] === 0x4c && h4[2] === 0x61 && h4[3] === 0x43) || (h4[0] === 0x49 && h4[1] === 0x44 && h4[2] === 0x33); if (isF) { const w = await decWav(my); if (w) { if (my !== idx) return false; NEED = true; au.src = w; if (want) { stopped = false; const q = au.play(); if (q && q.catch) q.catch(() => {}); } decWav(my + 1); return true; } } /* 형 12/22: 우리 FLAC 풀기(flacdec.js, 비트 그대로) 먼저, 안 되면 Web Audio */ const ab = await bl0.arrayBuffer(), C = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 44100), b = await C.decodeAudioData(ab), ch = Math.min(2, b.numberOfChannels), n = b.length, sr = b.sampleRate, D = new DataView(new ArrayBuffer(44 + n * ch * 3)), S = (o, t) => { for (let i = 0; i < t.length; i++) D.setUint8(o + i, t.charCodeAt(i)); }; S(0, 'RIFF'); D.setUint32(4, 36 + n * ch * 3, true); S(8, 'WAVEfmt '); D.setUint32(16, 16, true); D.setUint16(20, 1, true); D.setUint16(22, ch, true); D.setUint32(24, sr, true); D.setUint32(28, sr * ch * 3, true); D.setUint16(32, ch * 3, true); D.setUint16(34, 24, true); S(36, 'data'); D.setUint32(40, n * ch * 3, true); const P = [...Array(ch)].map((_, c) => b.getChannelData(c)); let o = 44; for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) { let v = Math.round(Math.max(-1, Math.min(1, P[c][i])) * 8388607); if (v < 0) v += 16777216; D.setUint8(o, v & 255); D.setUint8(o + 1, (v >> 8) & 255); D.setUint8(o + 2, v >> 16); o += 3; } if (my !== idx) return false; const w = URL.createObjectURL(new Blob([D.buffer], { type: 'audio/wav' })); RES[w] = 1; A.tracks[idx].src = w; au.src = w; if (want) { stopped = false; const q = au.play(); if (q && q.catch) q.catch(() => {}); } return true; } catch (e) { RES[u] = 'wa:' + (e && (e.name || e.message) || 'fail'); return false; } }; /* 형 12/22 윈도우 크롬이 멀쩡한 FLAC(fLaC)을 거부 → 다른 길(Web Audio 풀기 → 24비트 WAV)로 틀기, 음질 그대로 */
  const fileErr = async (why) => { if (!PICK.file) return; const u0 = au.src || ''; if (/^blob:/.test(u0)) { if (!RES[u0]) { if (await fileRescue()) return; } else if (RES[u0] === 1) return; /* 이미 푸는 중·성공 — 겹친 오류 알림은 안 띄움 */ } const u = au.src || ''; const em = au.error && au.error.message ? String(au.error.message).slice(0, 90) : ''; if (em) why += ' · ' + em; if (typeof RES[u + '#f'] === 'string') why += ' · ' + RES[u + '#f']; if (typeof RES[u] === 'string') why += ' · ' + RES[u]; if (!/^blob:/.test(u)) why = 'no file'; else { try { const b = new Uint8Array(await (await fetch(u)).blob().then((x) => x.slice(0, 4).arrayBuffer())); why += ' · ' + ([...b].every((c) => c > 31 && c < 127) ? String.fromCharCode(...b) : [...b].map((c) => c.toString(16).padStart(2, '0')).join('')); } catch (e) { why += ' · unreadable'; } } const L = (() => { try { return localStorage.getItem('apLang') || (document.documentElement.lang || 'en').slice(0, 2); } catch (e) { return 'en'; } })(), t = A.tracks[idx] || {}, nm = String(t.title || ''), f = PICK.fmt || '', T = { ko: '이 곡을 재생하지 못했습니다', en: 'Could not play this track', ja: 'この曲を再生できませんでした', zh: '无法播放这首歌', es: 'No se pudo reproducir esta pista', ar: 'تعذّر تشغيل هذا المقطع' }; try { say((T[L] || T.en) + ' (' + [f, why].filter(Boolean).join(' · ') + ')' + (nm ? ' — ' + nm : '')); } catch (e) {} }; /* 형 12/22 '반반 재생 안 됨': 실패하면 이유를 화면에 — 형식·오류 이름 */ /* 형 12/22 '플레이 안 됨': 새로고침 뒤엔 폴더 허용을 다시 물어야 함 — 누른 순간에 묻고, 안 되면 이유 한 줄 */
  const play = () => { if (PICK.file && NEED && DWP === idx) { want = true; stopped = false; return; } if (/^apfile:/.test((A.tracks[idx] || {}).src || '')) { want = true; fileFix(true).then((ok) => { if (ok === true) { load(idx); play(); } else { want = false; fileSay(ok); } }); return; } stopped = false; want = true; au.muted = false; glowOn(); try { hushRoon(); } catch (e) {} /* 이어 듣기·다음 곡에서도 Roon은 멈춤 — 하나 틀면 다른 건 꺼짐 (형 2026-12-07) */ const p = au.play(); if (p && p.catch) p.then(() => { pending = false; showTip(false); }).catch((er) => { if (PICK.file && want && !(TOUCH && er && er.name === 'NotAllowedError')) fileErr(er && er.name); if (TOUCH && want) { pending = true; showTip(true); clearTimeout(window.__tipT); window.__tipT = setTimeout(() => showTip(false), 4000); } }); }; /* 다시 막혀도 안내는 4초 뒤 사라짐 */
  load(0);
  au.addEventListener('error', () => { if (!/^blob:/.test(au.src || '')) return; const c = au.error && au.error.code; fileErr(c === 4 ? 'format' : c === 3 ? 'decode' : c === 2 ? 'read' : 'error ' + c); });
  au.addEventListener('ended', () => { if (!want) { au.muted = false; load(0); return; } if (idx < A.tracks.length - 1) { load(idx + 1); play(); } else if (localStorage.getItem('apAfter') !== 'stop') nextAlbum(); else { stopped = true; load(0); } });
  /* 앨범이 끝나면 다음 데모 앨범 (형 2026-12-08 '앨범 끝나면 이어서') — 설정 '앨범이 끝나면: 멈춤'이면 예전처럼 멈춤 */
  const nextAlbum = () => { PICK = ALBUMS[(ALBUMS.indexOf(PICK) + 1) % ALBUMS.length]; try { localStorage.setItem('apDemoAlbum', PICK.id); } catch (e) {} window.__demoCur = PICK.id; window.__demoArtist = PICK.artist; hdr();
    A = { id: 'demo', title: PICK.title, artist: PICK.artist, year: PICK.year || '', format: PICK.file ? PICK.fmt : 'MP3 · ' + PICK.lic, tracks: PICK.tracks.map((t) => ({ ...t, cover: t.cover || PICK.cover })) }; A.cover = A.tracks[0].cover; shown = A.cover; load(0); play(); };
  const state = () => (stopped ? 'stopped' : au.paused ? 'paused' : 'playing');
  const SR = {}; /* 곡 표본율 → 포맷 표시 '16/44.1 MP3' (형 2026-12-06: 비트/해상도 형식) — 파일 앞부분만 읽어 MP3 머리에서 꺼냄 */
  const kz = (hz) => String(+(hz / 1000).toFixed(1));
  const rateOf = (u) => { if (SR[u] !== undefined) return SR[u]; SR[u] = 0;
    const get = (a) => real(u, { headers: { Range: 'bytes=' + a + '-' + (a + 4095) } }).then((r) => r.arrayBuffer().then((b) => ({ b: new Uint8Array(b), o: r.status === 206 ? a : 0 })));
    get(0).then((x) => { const b = x.b; if (b[0] === 73 && b[1] === 68 && b[2] === 51) { const o = 10 + ((b[6] & 127) << 21 | (b[7] & 127) << 14 | (b[8] & 127) << 7 | (b[9] & 127)); return x.o === 0 && b.length > o + 4 ? { b: b.subarray(o), o: 0 } : get(o).then((y) => (y.o ? y : { b: y.b.subarray(o), o: 0 })); } return x; })
      .then((x) => { const b = x.b; for (let i = 0; i < b.length - 3; i++) if (b[i] === 255 && (b[i + 1] & 224) === 224) { const v = (b[i + 1] >> 3) & 3, l = (b[i + 1] >> 1) & 3, s = (b[i + 2] >> 2) & 3, br = b[i + 2] >> 4; if (v !== 1 && l && s !== 3 && br && br !== 15) { SR[u] = [44100, 48000, 32000][s] / (v === 3 ? 1 : v === 2 ? 2 : 4); return; } } }).catch(() => {});
    return 0; };
  const fmtOf = () => { if (PICK.file) return PICK.fmt; const r = rateOf(A.tracks[idx].src); return r ? '16/' + kz(r) + ' MP3' : 'MP3'; };
  const now = () => ({ ok: true, zone: 'demo', selected: 'demo', state: state(), line1: A.tracks[idx].title, line2: A.tracks[idx].artist || A.artist, line3: A.title, trackAlbum: A.tracks[idx].album || '', /* 형 12/14 '데모 잘 나오다 톤암이 돌아감': 묶음(Mix)에서 곡마다 원래 앨범명을 line3로 보내 화면이 '다른 음반'으로 보고 톤암을 거치대로 보내던 것 → line3는 화면에 올린 앨범명, 곡의 원래 앨범은 trackAlbum */ format: fmtOf(),
    seek: tHold != null ? tHold : au.currentTime || 0, length: au.duration || A.tracks[idx].secs, volume: { type: 'number', value: vol, min: 0, max: 100, muted: false },
    can: { prev: true, next: true, pause: true, play: true } });
  if (window.__apNPon && window.__apNPon()) { addEventListener('apsysvol', (e) => { vol = Math.round(e.detail * 100); }); setTimeout(() => window.apSysVolQ(), 0); document.addEventListener('visibilitychange', () => { if (!document.hidden) window.apSysVolQ(); }); }   /* 폰 볼륨 → 손잡이 자리 */
  const J = (o) => Promise.resolve(new Response(JSON.stringify(o), { headers: { 'Content-Type': 'application/json' } }));
  const real = window.fetch.bind(window); window.apRealFetch = real; /* 데모 중에도 진짜 Roon 상태를 볼 수 있게 (형 2026-12-05) */
  /* 데모 곡도 DAC로 (형 2026-12-06): 출력이 'DAC · Roon'이고 재생할 곳이 이 컴퓨터 출력(Mac · …)이면 Analog Play Connect의 재생기로 보냄.
     Roon 존이면 Roon은 데모 파일을 못 트니 이 기기에서 재생하고 그 순간 한 줄 알림 */
  let ext = '', extAt = 0;   /* 지금 Connect로 트는 중이면 그 주소 */
  const say = (txt) => { let d = document.getElementById('dnote2'); if (!d) { d = document.createElement('div'); d.id = 'dnote2'; d.style.cssText = 'position:fixed;left:50%;top:45%;transform:translateX(-50%);z-index:40;max-width:86vw;text-align:center;padding:5px 16px;border-radius:7px;background:rgba(20,20,22,.8);color:#fff;font-size:13px;pointer-events:none;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)'; document.body.appendChild(d); }
    d.textContent = txt; d.style.display = ''; clearTimeout(say.t); say.t = setTimeout(() => { d.style.display = 'none'; }, 4500); };
  const route = async () => { if (window.apHome || PICK.file) return ''; /* 내 파일은 이 기기에서만 */ let out = ''; try { out = localStorage.getItem('apOut'); } catch (e) {} if (out !== 'roon') return '';
    const c = window.apConnBase() || await window.apConnFind(); const s = c ? await real(c + '/status', { cache: 'no-store' }).then((r) => r.json()).catch(() => null) : null;
    if (!s) { /* 형 12/14 '당연히 이 기기로 나오는 거 아닌가?' → 안내 뺌. 되살리기: say('Analog Play Connect not found. Playing on this device.'); */ return ''; }
    if (/^(Mac|PC|Computer) · /.test(String(('saved' in s ? s.saved : s.zone) || ''))) return c;
    /* 형 12/14 안내 뺌. 되살리기: say('Demo albums can’t play through Roon. Playing on this device.'); */ return ''; };
  const goExt = (c, i, f) => real(c + '/api/demoplay', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: PICK.id, title: A.title, artist: A.artist, index: i, fraction: f || 0,
    tracks: A.tracks.map((t) => ({ path: t.src.replace(D, ''), title: t.title, secs: t.secs })) }) }).then((r) => r.ok).catch(() => false);
  const hushRoon = async () => { /* 데모를 이 기기에서 틀면 Roon에서 나오던 음악은 멈춤 — 두 군데 소리가 섞이던 것 (형 2026-12-05) */
    try { const c = window.apHome ? location.origin + '/rl' : (window.apConnBase() || await window.apConnFind()); if (!c) return;
      const n = await real(c + '/now', { cache: 'no-store' }).then((r) => r.json());
      if (n && n.ok !== false && n.state === 'playing' && !/^demo:/.test(String(n.albumId || '')) && n.zone && n.zone !== 'demo') await real(c + '/control', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'pause', zone: n.zone }) });
    } catch (e) {} };
  const start = async (i, f) => { try { localStorage.setItem('apLast', 'demo'); } catch (e) {} /* 마지막으로 튼 것 = 데모 (다시 열 때 기준) */ const c = await route(); if (c && await goExt(c, i, f)) { ext = c; extAt = Date.now(); want = false; au.pause(); stopped = true; return; }
    ext = ''; hushRoon(); load(i); if ((f || 0) > 0.01) atFrac(f); play(); };
  const extNow = () => real(ext + '/now', { cache: 'no-store' }).then((r) => r.json()).then((n) => { if (n && n.albumId === 'demo:' + PICK.id && (n.state !== 'stopped' || Date.now() - extAt < 4000)) return J({ ...n, line2: (A.tracks[idx] && A.tracks[idx].artist) || A.artist, line3: (A.tracks[idx] && A.tracks[idx].album) || A.title });
    if (Date.now() - extAt > 4000) ext = ''; return J(now()); }).catch(() => J(now()));
  window.fetch = (u, opt = {}) => {
    let p = ''; try { p = new URL(String(u), location.href).pathname; } catch (e) {}
    let b = {}; try { b = opt.body ? JSON.parse(opt.body) : {}; } catch (e) {}
    if (p.startsWith('/api/album/demo')) return coverReady.then(() => J(A));
    if (p === '/api/albums' && /[?&]local=1/.test(String(u))) return real(u, opt);   /* 앨범 판 Local 칸: 진짜 목록 (형 2026-12-04) */
    if (p === '/api/albums') return coverReady.then(() => J({ albums: [A] }));
    if (p === '/rl/now') return ext ? extNow() : J(now());
    if (ext && (p === '/rl/control' || p === '/rl/seek' || p === '/rl/volume')) return real(ext + p.slice(3), opt);   /* Connect로 트는 중: 단추도 그쪽으로 */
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
    if (p === '/rl/seek') { const f = b.fraction || 0; if (f < 0.004) load(idx); else atFrac(f); /* 처음부터 = 곡을 새로 걸기: 위치 이동에 기대면 듣던 자리에서 나올 수 있음 (형 2026-12-04: LP 재생은 무조건 처음부터) */ return J({ ok: true }); }
    if (p === '/rl/volume') { vol = Math.max(0, Math.min(100, Number(b.value) || 0)); try { localStorage.setItem('apVol', String(Math.round(vol))); } catch (e) {} au.volume = apTap(vol / 100); if (window.__apNPon && window.__apNPon() && !ext) window.apSysVolSet(vol / 100); /* 앱: 손잡이 = 폰 소리 크기 (형 12/23) */ return J({ ok: true }); }
    if (p === '/api/play' || p === '/rl/tracks/play') return start(b.index || 0, b.fraction || 0).then(() => J({ ok: true }));
    if (p.startsWith('/rl/library/') || p === '/rl/search' || p === '/rl/play' || p === '/rl/status' || p === '/rl/zone') { if (window.apHome) return real(u, opt); /* 공개 주소: Analog Play Connect로 (형 2026-12-05) */
      const q = String(u).includes('?') ? String(u).slice(String(u).indexOf('?')) : ''; return (async () => { const c = window.apConnBase() || await window.apConnFind({ ask: 1 }); if (!c) throw new Error('no connect'); return real(c + p.slice(3) + q, opt); })(); }   /* 앨범 판의 Roon 칸 (형 2026-12-04): 진짜 Roon으로 — 집 연결이 없으면 실패해서 안내만 나옴 */
    if (p.startsWith('/rl/')) return J({ ok: false });
    return real(u, opt);
  };
  document.documentElement.classList.add('demo');
  addEventListener('DOMContentLoaded', () => { // 아이폰 사파리: 홈 화면에 추가하면 전체 화면 — 처음 한 번만 한 줄
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent); let seen = false; try { seen = !!localStorage.getItem('alA2HS'); } catch (e) {}
    if (!ios || navigator.standalone || seen || (window.__apNative || (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.apNow))) return; /* 형 2026-12-09: 설치한 앱 안에선 안 띄움 */
    const d = document.createElement('div'); d.className = 'a2hs'; d.innerHTML = '<span>Share → Add to Home Screen for full screen</span><button aria-label="Close">×</button>'; document.body.appendChild(d);
    d.querySelector('button').addEventListener('click', () => { d.remove(); try { localStorage.setItem('alA2HS', '1'); } catch (e) {} });
  });
  addEventListener('DOMContentLoaded', () => {
    const cv = document.createElement('canvas'); cv.className = 'glow'; (document.querySelector('.info .np') || document.body).appendChild(cv); /* NOW PLAYING 위 선 = 소리 빛의 바닥 선 (형 2026-12-03) */ const g = cv.getContext('2d');
    const COL = [[255, 80, 190], [190, 90, 255], [40, 170, 255], [80, 220, 255], [255, 255, 255], [150, 230, 200], [120, 120, 255], [200, 110, 255]]; // 분홍 → 보라 → 파랑 → 하늘 → 흰빛 → 민트 → 남보라
    const N = COL.length, lv = new Float32Array(N), SPD = {};
    const edges = Array.from({ length: N + 1 }, (_, i) => Math.round(40 * Math.pow(16000 / 40, i / N))); // 40Hz~16kHz를 귀에 맞게 고르게
    const frame = () => {
      const dpr = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
      if (w && (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr))) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      if (TOUCH) { const tn = document.querySelector('#pp .t-now'); if (tn) { if (cv.parentElement !== tn.parentElement) tn.parentElement.appendChild(cv); const y = (tn.offsetTop - 44) + 'px'; if (cv.style.top !== y) cv.style.top = y; } } /* 형 12/16 아이폰: 아래 곡명 칸 바로 위 (곡명 칸은 넘치면 잘려서 그 바깥 판에 붙임) */
      let spB = null; if (TOUCH && !au.paused && A && A.tracks && A.tracks[idx]) { const u = A.tracks[idx].src.replace(/\.mp3$/, '.sp'); if (SPD[u] === undefined) { SPD[u] = null; fetch(u).then((r) => (r.ok ? r.arrayBuffer() : null)).then((b) => { if (b) SPD[u] = new Uint8Array(b); }).catch(() => {}); } const d = SPD[u], o = Math.floor(au.currentTime * 20) * N; if (d && o + N <= d.length) spB = d.subarray(o, o + N); } /* 아이폰: 미리 잰 곡별 8칸 세기(.sp, tools/make_bands.mjs) — 소리 길은 안 건드림 */
      const RA = window.__radio, A2 = RA && RA.on && RA.an ? RA.an : an && !au.paused ? an : null, live = !!A2; if (live) { if (!fd || fd.length !== A2.frequencyBinCount) fd = new Uint8Array(A2.frequencyBinCount); A2.getByteFrequencyData(fd); } /* 라디오를 켜면 라디오 소리로 (형 2026-11-30) */
      const hz = A2 ? A2.context.sampleRate / A2.fftSize : 1;
      for (let i = 0; i < N; i++) {
        let v = 0;
        if (spB) v = Math.pow(spB[i] / 255, 1.6) * Math.min(1, au.volume * 2); else if (live) { const a = Math.max(1, Math.floor(edges[i] / hz)), b = Math.max(a + 1, Math.floor(edges[i + 1] / hz)); let m = 0; for (let k = a; k < b && k < fd.length; k++) m = Math.max(m, fd[k]); v = Math.pow(m / 255, 1.6); }
        lv[i] += (v - lv[i]) * (v > lv[i] ? 0.35 : 0.08);
      }
      if (TOUCH) window.__demoBass = spB ? Math.max(spB[0], spB[1], spB[2] * 0.7) / 255 : au.paused ? -1 : 0;   /* 이 곡의 저음(40~380Hz) 세기 — 배경이 음악에 맞춰 숨쉼 (listen.js beatBg) */
      if (TOUCH) { /* 형 12/21 '이퀄라이저바가 저기에 왜 있을까'·'아무런 감흥이 없어' → 시간 옆 작은 막대도 뺌. 아이폰엔 막대 없음 (소리 크기 계산은 움직이는 바탕이 씀) */ /* 형 12/16 '이퀄라이저가 선처럼 주욱 있어 화면 오류로 보여' → 작은 막대: 아이폰은 바닥 선·빛 대신 시간 왼쪽에 막대 4개 (글자색 따라감) */
        if (cv.style.display !== 'none') cv.style.display = 'none';
        requestAnimationFrame(frame); return; }
      const W = cv.width, H = cv.height, base = H - 2 * dpr; g.clearRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < N; i++) {
        const x = W * (0.1 + 0.8 * (i + 0.5) / N), r = W / N * 1.15, ht = (0.06 + 0.94 * lv[i]) * (base - 2), [R, G, B] = COL[i];
        g.save(); g.translate(x, base); g.scale(1, ht / r);
        const gr = g.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, `rgba(${R},${G},${B},${0.55 + 0.4 * lv[i]})`); gr.addColorStop(0.5, `rgba(${R},${G},${B},${0.18 + 0.2 * lv[i]})`); gr.addColorStop(1, `rgba(${R},${G},${B},0)`);
        g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, Math.PI, 2 * Math.PI); g.fill(); g.restore();
      }
      const ln = g.createLinearGradient(0, 0, W, 0); for (let i = 0; i < N; i++) { const [R, G, B] = COL[i], a = 0.6 + 0.4 * lv[i]; ln.addColorStop((i + 0.5) / N, `rgba(${Math.min(255, R + 60 * a)},${Math.min(255, G + 60 * a)},${Math.min(255, B + 60 * a)},${a})`); }
      
      g.fillStyle = ln; g.fillRect(0, base - 1 * dpr, W, 2 * dpr); g.globalCompositeOperation = 'source-over';
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
  addEventListener('DOMContentLoaded', () => { // 출처: 다섯 음반 모두 (CC BY는 표기가 조건)
    const c = document.querySelector('.credit'); if (c) { c.innerHTML = '<span class="cpy">© 2026 Analog Play. All rights reserved.</span> · <a href="/demo/credits.html" target="_blank" rel="noopener">Credits</a>'; return; } /* Copyright (형 2026-12-08 'B 문구') */ /* 형 2026-11-30: 출처는 새 창에 — 화면을 덮고 버튼을 가렸음 */ if (c) c.insertAdjacentHTML('beforeend', ' · Music: ' + ALBUMS.map((x) => '<a href="' + x.src + '" target="_blank" rel="noopener">' + x.artist + '</a> (' + x.lic + ')').join(', ') + ALBUMS.filter((x) => x.photo).map((x) => ' · Cover photo: <a href="' + x.photo.src + '" target="_blank" rel="noopener">' + x.photo.by + '</a>').join(''));
  });
}
}
