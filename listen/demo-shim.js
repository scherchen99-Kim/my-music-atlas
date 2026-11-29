// 3D 감상실 데모 (형 2026-11-29): ?demo=1 이면 Roon·서버 없이 브라우저 안에서 무료 음원(CC0)을 재생.
// 감상실 코드는 그대로 두고, 감상실이 묻는 주소(/rl/now, /rl/control, /api/play …)에 이 파일이 대신 답함.
// 음원: The Open Goldberg Variations — Kimiko Ishizaka, CC0 1.0 (https://archive.org/details/OpenGoldbergVariations)
const Q = new URLSearchParams(location.search);
if (Q.get('demo') === '1') {
  const D = '/demo/audio/';
  const A = {
    id: 'demo', title: 'Goldberg Variations, BWV 988 (Open Goldberg Variations)', artist: 'Kimiko Ishizaka',
    cover: D + 'cover.png', year: 2012, format: 'MP3 · CC0',
    tracks: [
      { title: 'Aria', secs: 299, src: D + '01.mp3' },
      { title: 'Variatio 1 a 1 Clav.', secs: 115, src: D + '02.mp3' },
      { title: 'Variatio 2 a 1 Clav.', secs: 123, src: D + '03.mp3' },
      { title: 'Variatio 3 a 1 Clav. Canone all’Unisono', secs: 116, src: D + '04.mp3' },
    ],
  };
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
    if (p === '/api/album/demo') return J(A);
    if (p === '/api/albums') return J({ albums: [A] });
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
  addEventListener('DOMContentLoaded', () => { const c = document.querySelector('.credit'); if (c) c.insertAdjacentHTML('beforeend', ' · Music: <a href="https://archive.org/details/OpenGoldbergVariations" target="_blank" rel="noopener">Open Goldberg Variations</a>, Kimiko Ishizaka (CC0)'); });
}
