// 라디오 소리 (형 2026-11-30): 다이얼을 돌려 듣는 라디오 — 방송 사이에선 잡음, 방송에 가까울수록 또렷하게.
// 방송은 각 방송사가 웹에 공개한 실시간 주소 (국내 + 세계). 주파수는 눈금에 늘어놓는 자리 — 국내는 실제 FM 주파수.
export const STATIONS = [
  { f: 88.7, name: 'BR-Klassik', city: 'München', genre: 'Classical', url: 'https://dispatcher.rndfnk.com/br/brklassik/live/mp3/high' },
  { f: 90.3, name: 'Radio Swiss Jazz', city: 'Basel', genre: 'Jazz', url: 'https://stream.srg-ssr.ch/srgssr/rsj/aac/192' },
  { f: 91.9, name: 'Radio Classique', city: 'Paris', genre: 'Classical', url: 'https://radioclassique.ice.infomaniak.ch/radioclassique-high.mp3' },
  { f: 93.9, name: 'CBS 음악FM', city: 'Seoul', genre: 'Music', url: 'https://m-aac.cbs.co.kr/cbs939/_definst_/cbs939.stream/playlist.m3u8', hls: true },
  { f: 94.5, name: 'YTN 라디오', city: 'Seoul', genre: 'News', url: 'https://radiolive.ytn.co.kr/radio/_definst_/20211118_fmlive/playlist.m3u8', hls: true },
  { f: 96.4, name: 'Classic FM Calm', city: 'London', genre: 'Classical', url: 'https://media-ice.musicradio.com/ClassicFMCalmMP3' },
  { f: 98.1, name: 'CBS 표준FM', city: 'Seoul', genre: 'Talk', url: 'https://m-aac.cbs.co.kr/mweb_cbs981/_definst_/cbs981.stream/playlist.m3u8', hls: true },
  { f: 99.1, name: '국악방송', city: 'Seoul', genre: 'Gugak', url: 'https://mgugaklive.nowcdn.co.kr/gugakradio/gugakradio.stream/playlist.m3u8', hls: true }, /* OBS는 웹에서 안 열려 바꿈 (2026-11-30) */
  { f: 101.6, name: 'Radio Swiss Classic', city: 'Zürich', genre: 'Classical', url: 'https://stream.srg-ssr.ch/srgssr/rsc_de/aac/192' },
  { f: 103.3, name: 'Jazz Radio', city: 'Lyon', genre: 'Jazz', url: 'https://jazzradio.ice.infomaniak.ch/jazzradio-high.aac' },
  { f: 105.1, name: 'KEXP', city: 'Seattle', genre: 'Indie', url: 'https://kexp.streamguys1.com/kexp160.aac' },
  { f: 106.8, name: 'Radio Swiss Pop', city: 'Bern', genre: 'Pop', url: 'https://stream.srg-ssr.ch/srgssr/rsp/aac/96' },
];
export const BAND = [87.5, 108.0];
const canHls = () => { try { return !!document.createElement('audio').canPlayType('application/vnd.apple.mpegurl'); } catch (e) { return false; } };
const SAFARI = /^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent);

export class Tuner {
  constructor() {
    this.f = 93.9; this.on = false; this.vol = 0.6; this.cur = -1; this.ready = false; this.sig = 0;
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
  power(v) { this.on = v == null ? !this.on : !!v; if (this.on) this._init(); this._apply(true); return this.on; }
  setVol(v) { this.vol = Math.max(0, Math.min(1, v)); this._apply(); }
  tune(f) { this.f = Math.max(BAND[0], Math.min(BAND[1], f)); this._apply(); }
  nearest() { let k = -1, d = 9; this.list.forEach((s, i) => { const e = Math.abs(s.f - this.f); if (e < d) { d = e; k = i; } }); return { k, d }; }
  station() { const { k, d } = this.nearest(); return d < 0.25 ? this.list[k] : null; }
  _apply(force) {
    if (!this.ac) return;
    const { k, d } = this.nearest(), want = d < 0.45 ? k : -1, t = this.ac.currentTime;
    if (want !== this.cur || force) {                                          // 다른 방송 자리로 오면 그 방송을 받기 시작
      if (want !== this.cur) { this.cur = want; this.ready = false; this.failed = -2; }
      const s = want >= 0 ? this.list[want] : null, hlsSafari = s && s.hls && SAFARI;
      if (s && this.on) { const url = s.url; if (this.au.dataset.u !== url) { this.au.dataset.u = url; this.au.crossOrigin = hlsSafari ? null : 'anonymous'; this.au.src = url; } const p = this.au.play(); if (p && p.catch) p.catch(() => {}); }
      else { this.au.pause(); if (!this.on) { this.au.removeAttribute('src'); this.au.dataset.u = ''; this.au.load(); this.ready = false; } }
    }
    const sharp = Math.exp(-((d / 0.11) ** 2)), sig = want >= 0 && this.ready ? sharp : 0; this.sig = sig;
    const v = this.on ? this.vol * this.vol : 0;
    this.master.gain.setTargetAtTime(v, t, 0.03);
    this.sg.gain.setTargetAtTime(sig, t, 0.04);
    this.ng.gain.setTargetAtTime(this.on ? 0.16 * (1 - sig) + 0.006 : 0, t, 0.04);
    if (this.direct || (this.au.crossOrigin == null && this.cur >= 0)) this.au.volume = Math.min(1, v * sig);   // WebAudio에 못 붙인 경우(사파리 HLS): 요소 볼륨으로
  }
  tick() { if (this.ac && this.on) this._apply(); }
}
