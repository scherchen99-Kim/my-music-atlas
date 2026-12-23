// 라디오 소리 (형 2026-11-30): 다이얼을 돌려 듣는 라디오 — 방송 사이에선 잡음, 방송에 가까울수록 또렷하게.
// 방송은 각 방송사가 웹에 공개한 실시간 주소 (국내 + 세계). 주파수는 눈금에 늘어놓는 자리 — 국내는 실제 FM 주파수.
export const STATIONS = [
  { f: 89.1, name: 'BR-Klassik', city: 'München', genre: 'Classical', url: 'https://dispatcher.rndfnk.com/br/brklassik/live/mp3/high' },
  { f: 90.3, name: 'Radio Swiss Jazz', city: 'Basel', genre: 'Jazz', url: 'https://stream.srg-ssr.ch/srgssr/rsj/aac/192', icy: 0, meta: 'https://livestreaming-node-1.srg-ssr.ch/srgssr/rsj/aac/192' },
  { f: 93.1, name: 'KBS Classic FM', city: 'Seoul', genre: 'Classical', url: '', hls: true, kbs: '24' }, /* 형 12/11: 주소가 이틀마다 바뀜 → 틀 때 KBS에서 받아 옴 */
  { f: 93.9, name: 'CBS Music FM', city: 'Seoul', genre: 'Music', url: 'https://m-aac.cbs.co.kr/cbs939/_definst_/cbs939.stream/playlist.m3u8', hls: true },
  { f: 96.4, name: 'Classic FM Calm', city: 'London', genre: 'Classical', url: 'https://media-ice.musicradio.com/ClassicFMCalmMP3', icy: 0 },
  { f: 98.7, name: 'Radio Classique', city: 'Paris', genre: 'Classical', url: 'https://radioclassique.ice.infomaniak.ch/radioclassique-high.mp3', icy: 16000 },
  { f: 101.6, name: 'Radio Swiss Classic', city: 'Zürich', genre: 'Classical', url: 'https://stream.srg-ssr.ch/srgssr/rsc_de/aac/192', icy: 0, meta: 'https://livestreaming-node-2.srg-ssr.ch/srgssr/rsc_de/aac/192' },
  { f: 103.3, name: 'Jazz Radio', city: 'Lyon', genre: 'Jazz', url: 'https://jazzradio.ice.infomaniak.ch/jazzradio-high.aac', icy: 16000 },
  { f: 105.1, name: 'KEXP', city: 'Seattle', genre: 'Indie', url: 'https://kexp.streamguys1.com/kexp160.aac', kexp: true },
  { f: 106.8, name: 'Radio Swiss Pop', city: 'Bern', genre: 'Pop', url: 'https://stream.srg-ssr.ch/srgssr/rsp/aac/96', icy: 0, meta: 'https://livestreaming-node-3.srg-ssr.ch/srgssr/rsp/aac/96' },
];
export const BAND = [87.5, 108.0];
export const AP_F = 88.1; /* 형 12/16 'AP Radio인데 BR-Klassik로 나와': 눈금 맨 앞 = 우리 AP RADIO 자리, BR-Klassik는 88.7→89.1로 밂 */
const canHls = () => { try { return !!document.createElement('audio').canPlayType('application/vnd.apple.mpegurl'); } catch (e) { return false; } };
const SAFARI = /^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent);

export class Tuner {
  constructor() {
    this.f = 87.5; this.on = false; this.fade = /[?&]mut=1/.test(location.search) ? 0 : null; /* mut=1: 소리 없이 점검 */ this.vol = 0.5; /* 형 12/11: 처음엔 바늘 맨 앞·볼륨 중간 */ this.cur = -1; this.ready = false; this.sig = 0;
    this.list = STATIONS.filter((s) => !s.hls || canHls());                     // HLS를 못 트는 브라우저(파이어폭스)에선 그 방송 자리는 잡음만
  }
  // 소리 장치는 사용자가 누른 순간에 만듦 (브라우저 규칙)
  _init() {
    if (this.ac) { if (this.ac.state === 'suspended') this.ac.resume(); return; }
    const ac = this.ac = new (window.AudioContext || window.webkitAudioContext)();
    this.master = ac.createGain(); this.master.gain.value = 0; this.master.connect(ac.destination);
    this.an = ac.createAnalyser(); this.an.fftSize = 2048; this.an.smoothingTimeConstant = 0.8; this.master.connect(this.an);
    // 잡음: 흰 잡음을 FM 잡음처럼 (높은 쪽 쉭 + 가끔 툭툭)
    const n = ac.sampleRate * 2, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < 0.0004 ? 3 : 1);
    const src = ac.createBufferSource(); src.buffer = b; src.loop = true;
    const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 350; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7500;
    this.ng = ac.createGain(); this.ng.gain.value = 0; src.connect(hp); hp.connect(lp); lp.connect(this.ng); this.ng.connect(this.master); src.start();
    this.sg = ac.createGain(); this.sg.gain.value = 0; this.sg.connect(this.master);
    this.au = new Audio(); this.au.crossOrigin = 'anonymous'; this.au.preload = 'none';
    this.au.addEventListener('playing', () => { this.ready = true; }); this.au.addEventListener('waiting', () => { this.ready = false; });
    this.au.addEventListener('error', () => { this.ready = false; this.failed = this.cur; });
    this.direct = false;
    try { this.ac.createMediaElementSource(this.au).connect(this.sg); } catch (e) { this.direct = true; }
  }
  pause(v) { this.hold = v == null ? !this.hold : !!v; this._apply(true); return this.hold; }   // ■ 멈춤: 화면은 켜둔 채 소리만 (형 2026-11-30, 디지털 라디오)
  power(v) { this.hold = false; this.on = v == null ? !this.on : !!v; if (this.on) this._init(); this._apply(true); return this.on; }
  setVol(v) { this.vol = Math.max(0, Math.min(1, v)); this._apply(); }
  tune(f) { if (this.hold) { this.hold = false; this._apply(true); } this.f = Math.max(BAND[0], Math.min(BAND[1], f)); this._apply(); }
  nearest() { let k = -1, d = 9; this.list.forEach((s, i) => { const e = Math.abs(s.f - this.f); if (e < d) { d = e; k = i; } }); return { k, d }; }
  station() { const { k, d } = this.nearest(); return d < 0.3 ? this.list[k] : null; }
  next(dir, from) { const L = this.list.map((s) => s.f).sort((a, b) => a - b); return dir > 0 ? (L.find((f) => f > from + 0.05) ?? null) : ([...L].reverse().find((f) => f < from - 0.05) ?? null); } // 그 방향 다음 방송 (형 2026-11-30: 오른쪽으로 안 감)
  hlsBypass() { const s = this.list[this.cur]; return !!(s && s.hls && SAFARI && /iPhone|iPad|iPod/.test(navigator.userAgent)); } // 아이폰은 HLS 방송 소리가 볼륨 장치를 안 거침
  afc(range = 0.6) { const { k, d } = this.nearest(); return k >= 0 && d < range ? this.list[k].f : null; }   // AFC: 근처 방송 주파수 (손을 놓으면 그리로)
  _apply(force) {
    if (!this.ac) return;
    const { k, d } = this.nearest(), want = d < 0.45 ? k : -1, t = this.ac.currentTime;
    if (want !== this.cur || force) {                                          // 다른 방송 자리로 오면 그 방송을 받기 시작
      if (want !== this.cur) { this.cur = want; this.ready = false; this.failed = -2; }
      const s = want >= 0 ? this.list[want] : null, hlsSafari = s && s.hls && SAFARI;
      if (s && s.kbs && this.on && !this.hold && (!s.url || Date.now() - (s.at || 0) > 6 * 3600e3)) { if (!s.busy) { s.busy = true; fetch('https://cfpwwwapi.kbs.co.kr/api/v1/landing/live/channel_code/' + s.kbs).then((r) => r.json()).then((j) => { const u = j && j.channel_item && j.channel_item[0] && j.channel_item[0].service_url; if (u) { s.url = u; s.at = Date.now(); } }).catch(() => {}).finally(() => { s.busy = false; if (this.list[this.cur] === s) this._apply(true); }); } return; }
      if (s && this.on && !this.hold) { const url = s.url; if (this.au.dataset.u !== url) { this.au.dataset.u = url; this.au.crossOrigin = hlsSafari ? null : 'anonymous'; this.au.src = url; } const p = this.au.play(); if (p && p.catch) p.catch(() => {}); }
      else { this.au.pause(); if (!this.on) { this.au.removeAttribute('src'); this.au.dataset.u = ''; this.au.load(); this.ready = false; } }
    }
    const sharp = d < 0.15 ? 1 : Math.max(0, 1 - ((d - 0.15) / 0.30) ** 1.5), /* 형 2026-11-30: 찾기 어려움 → ±0.15MHz는 깨끗, 0.45까지 서서히 잡음 */ sig = want >= 0 && this.ready ? sharp : 0; this.sig = sig;
    const sys = !!(window.__apNPon && window.__apNPon()), v = this.on && !this.hold ? (sys ? 0.64 * (this.fade == null ? 1 : this.fade * this.fade) : this.vol * this.vol) : 0; /* 앱: 밀대 = 폰 소리 크기라 여기선 늘 같은 크기 (형 12/23 '아이폰 볼륨 조절하면 우리 볼륨도 자동으로'), fade = 기상 라디오가 서서히 커지는 것 */
    this.master.gain.setTargetAtTime(v, t, 0.03);
    this.sg.gain.setTargetAtTime(sig, t, 0.04);
    this.ng.gain.setTargetAtTime(this.on && !this.hold ? 0.012 * (1 - sig) : 0, t, 0.04); /* 형 2026-12-01: 귀에 거슬림 → 0.05에서 아주 작게 (방송 잡히기 전 기다리는 동안에도 나는 소리) */ /* 휠로 돌릴 땐 방송 사이 작은 잡음 (형 2026-11-30) */
    if (this.direct || (this.au.crossOrigin == null && this.cur >= 0)) this.au.volume = Math.min(1, v * sig);   // WebAudio에 못 붙인 경우(사파리 HLS): 요소 볼륨으로
  }
  tick() { if (this.ac && this.on) this._apply(); this._meta(); }
  // 곡 정보 (형 2026-11-30: 듣다가 제목 못 듣고 끝나면 찜찜) — 방송이 소리에 실어 보내는 제목(ICY)을 20초마다 따로 잠깐 받아 읽음. KEXP는 방송사 공개 목록.
  _meta() {
    const s = this.on && this.ready && this.sig > 0.5 ? this.list[this.cur] : null, now = Date.now();
    if (!s || !(s.icy != null || s.kexp)) { if (this.metaFor !== null) { this.metaFor = null; this.title = ''; } return; }
    if (this.metaFor === s && now - this.metaAt < 20000) return;
    if (this.metaFor !== s) this.title = '';
    this.metaFor = s; this.metaAt = now; const want = s;
    const done = (t) => { if (this.metaFor === want) this.title = (t || '').trim(); };
    if (s.kexp) { fetch('https://api.kexp.org/v2/plays/?limit=1').then((r) => r.json()).then((j) => { const p = j && j.results && j.results[0]; done(p && p.song ? [p.artist, p.song].filter(Boolean).join(' – ') : ''); }).catch(() => {}); return; }
    const ab = new AbortController(); setTimeout(() => ab.abort(), 8000);
    fetch(s.meta || s.url, { headers: { 'Icy-MetaData': '1' }, signal: ab.signal, cache: 'no-store' }).then(async (r) => {
      const mi = Number(r.headers.get('icy-metaint')) || s.icy; if (!mi || !r.body) { ab.abort(); return; }
      const rd = r.body.getReader(); let buf = new Uint8Array(0);
      while (buf.length < mi + 1 + 4080) { const { value, done: end } = await rd.read(); if (end) break; const nb = new Uint8Array(buf.length + value.length); nb.set(buf); nb.set(value, buf.length); buf = nb; if (buf.length > mi && buf.length >= mi + 1 + buf[mi] * 16) break; }
      ab.abort(); if (buf.length <= mi) return; const n = buf[mi] * 16; if (!n) return;
      const txt = new TextDecoder('utf-8').decode(buf.slice(mi + 1, mi + 1 + n)), m = txt.match(/StreamTitle='(.*?)';/);
      done(m ? m[1].replace(/\s*-\s*$/, '') : '');
    }).catch(() => {});
  }
}
