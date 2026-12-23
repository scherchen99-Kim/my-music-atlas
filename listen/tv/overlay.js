// TV 화면 = 유튜브 공식 플레이어를 3D 브라운관 자리에 겹쳐 놓음 (형 2026-11-30).
// 영상을 떼어 3D에 그리는 건 유튜브 규칙상 막혀 있어서, 진짜 플레이어(iframe)를 화면 네 모서리에 맞춰 기울여 붙임.
// 위에 주사선·가장자리 어둡게·유리 반사를 얹어 브라운관 느낌. 짧은 영상(쇼츠·예고)은 틀 때 길이를 보고 건너뜀.
let apiP = null;
function loadApi() {
  if (apiP) return apiP;
  apiP = new Promise((res) => { if (window.YT && window.YT.Player) return res(window.YT); const prev = window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady = () => { if (prev) try { prev(); } catch (e) {} res(window.YT); };
    const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(s); });
  return apiP;
}
// 네 점(왼위·오위·오아래·왼아래, 화면 px)으로 W×H 상자를 비트는 CSS matrix3d
function quadMatrix(W, H, q) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  const den = dx1 * dy2 - dx2 * dy1; if (Math.abs(den) < 1e-9) return null;
  const g = (dx3 * dy2 - dx2 * dy3) / den, h = (dx1 * dy3 - dx3 * dy1) / den;
  const a = x1 - x0 + g * x1, b = x3 - x0 + h * x3, c = x0, d = y1 - y0 + g * y1, e = y3 - y0 + h * y3, f = y0;
  // 단위 사각형 → 네 점, 그 앞에 W×H → 단위 사각형
  const m = [a / W, d / W, 0, g / W, b / H, e / H, 0, h / H, 0, 0, 1, 0, c, f, 0, 1];
  return 'matrix3d(' + m.map((v) => +v.toFixed(10)).join(',') + ')';
}
export class TvOverlay {
  constructor(channels) {
    this.ch = channels; this.cur = -1; this.on = false; this.vol = 50; this.ready = false; this.title = ''; this.idx = 0;
    const wrap = this.wrap = document.createElement('div'); wrap.className = 'tvwrap';
    wrap.innerHTML = '<div class="tvvid"><div id="tvyt"></div><video class="tvfile" playsinline preload="auto"></video><div class="tvam"></div></div><button class="tvpick" type="button">Choose videos</button><div class="tvcrt"></div><div class="tvglare"></div><div class="tvcatch"></div>';
    const cv = document.getElementById('c'); if (cv) cv.after(wrap); else document.body.appendChild(wrap); /* 3D 바로 위, 정보 창들 아래 */ if (cv) { const ct = wrap.querySelector('.tvcatch'); ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'wheel'].forEach((t) => ct.addEventListener(t, (e) => { e.preventDefault(); cv.dispatchEvent(e.type === 'wheel' ? new WheelEvent(t, e) : new PointerEvent(t, e)); }, { passive: false })); } /* 영상을 눌러 틀어야 할 때(아이폰) 화면 전체가 유튜브 칸이 돼 기기를 못 돌림 → 가운데 재생 단추 자리만 유튜브, 나머지 손가락은 3D로 넘김 (형 2026-12-05: TV 2 FREE) */ this.W = 640; this.H = 522; /* 브라운관 비율(0.250×0.204)과 같게 */
    /* 내 영상 (형 2026-12-06): 사용자가 고른 그 기기 안의 영상 파일을 TV 화면에서 재생 — 어디로도 올리지 않음 */
    /* Apple Music 뮤직비디오 칸 (형 2026-12-08): 보관함 영상을 MusicKit이 이 칸 안에 띄움 */
    this.amBox = wrap.querySelector('.tvam'); this.amList = null; this.amNeed = ''; this._amTok = 0;
    wrap.addEventListener('click', () => { if (this._am() && this.needTap && this._m) { this._m.play().then(() => { this.needTap = false; this.wrap.classList.remove('tap'); }).catch(() => {}); } });
    this.files = []; const v = this.v = wrap.querySelector('.tvfile');
    const inp = this.inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'video/*,.mkv,.m4v,.mov,.mp4,.webm'; inp.multiple = true; inp.style.display = 'none'; document.body.appendChild(inp);
    inp.addEventListener('change', () => { const f = Array.from(inp.files || []).filter((x) => /^video\//.test(x.type) || /\.(mp4|m4v|mov|webm|mkv)$/i.test(x.name)); inp.value = ''; if (!f.length) return; this.files = f.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })); this.errs = 0; this.dead = false; if (this._file()) { this.on = true; this._fplay(0); } });
    const pb = this.pb = wrap.querySelector('.tvpick'); pb.addEventListener('click', (e) => { e.stopPropagation(); if (this._am()) { this.amSignIn(); return; } if (this._file() && this.needTap && this.files.length) { this.v.play().catch(() => {}); return; } this.pick(); }); /* 자동 재생이 막히면 같은 버튼이 'Play' */
    v.addEventListener('playing', () => { if (!this._file()) return; this.paused = false; this.playing = true; this.errs = 0; this.dead = false; this.needTap = false; this.wrap.classList.remove('tap', 'pick'); this.wrap.classList.add('play'); });
    v.addEventListener('pause', () => { if (this._file() && this.playing && !v.ended) this.paused = true; });
    v.addEventListener('ended', () => { if (this._file()) this._fplay(this.idx + 1); });
    v.addEventListener('error', () => { if (!this._file() || !v.getAttribute('src')) return; this.errs = (this.errs || 0) + 1; this.badFmt = true; if (this.errs >= this.files.length) { this.dead = true; this.playing = false; this.wrap.classList.remove('play'); this.wrap.classList.add('pick'); return; } this._fplay(this.idx + 1); }); /* 못 여는 형식(MKV 등)은 다음 파일로 */
  }
  _file() { const c = this.ch[this.cur]; return !!(c && c.file); }
  _am() { const c = this.ch[this.cur]; return !!(c && c.amv); }
  amSignIn() { const AM = window.apAM; if (!AM) return; Promise.resolve(AM.signIn()).then((ok) => { if (ok && this._am() && this.on) { this.amList = null; this._amplay(0); } }).catch(() => {}); } /* 누른 순간에 (애플 로그인 창) */
  amPlay(list, i) { clearInterval(this._wt); try { if (this._pl) this._pl.stopVideo(); } catch (e) {} this._fstop(); this.amList = list.slice(); this.errs = 0; this.dead = false; this._amplay(i); } /* 형 12/14 '우리 채널이랑 애플 채널 소리 동시에': 목록에서 애플 영상을 고를 때 유튜브·내 영상을 안 멈췄음 */ /* 목록 창에서 고른 영상부터 그 목록 차례로 */
  get amCur() { const it = this.amList && this.amList[this.idx]; return this._am() && it ? it.id : ''; }
  /* 채널 다이얼 (형 12/23 '채널 돌리면 가끔 화면 안 나옴, 꺼지기도 — 목록에서 고르면 정상'): 칸마다 바로 부르면 영상이 겹쳐 불려 서로 끊음 → 다이얼이 멈춘 뒤 마지막 것 하나만 */
  _amGo(k) { const n = this.amList && this.amList.length; if (!n) { this._amplay(k); return; } this.idx = ((k % n) + n) % n; ++this._amTok; clearInterval(this._aw); clearTimeout(this._gt); this.playing = false; this.paused = this._userP = false; this.needTap = false; this.dead = false; this.errs = 0; this.title = ''; this.wrap.classList.remove('play', 'tap'); this._gt = setTimeout(() => { if (this._am() && this.on) this._amplay(this.idx); }, 380); }
  /* 10초 안에 화면이 안 흐르면: 같은 영상 한 번 더 → 그래도 안 되면 다음 영상 (손님이 멈춘 것은 그대로) */
  _amWd(tok, re) { clearInterval(this._aw); let t0 = null, at = Date.now(); this._aw = setInterval(() => { if (tok !== this._amTok || !this._am() || !this.on) { clearInterval(this._aw); return; } if (this._userP || this.needTap || document.hidden) { at = Date.now(); return; } const m = this._m, it = m && m.nowPlayingItem, t = (it && it.type === 'musicVideo' && m.currentPlaybackTime) || 0; if (t > 0 && t0 != null && t > t0 + 0.05) { clearInterval(this._aw); return; } t0 = t; if (Date.now() - at < (window.__tvWd || 10000)) return; clearInterval(this._aw); this._amplay(re ? this.idx + 1 : this.idx, re ? 0 : 1); }, 500); }
  _amstop() { clearTimeout(this._gt); clearInterval(this._aw); this.amT = this.amA = ''; this._amTok++; this.wrap.classList.remove('amv'); this.amNeed = ''; try { window.apAM && window.apAM.stopVideo(); } catch (e) {} }
  _amWatch(m) { if (this._amW === m) return; this._amW = m; m.addEventListener('playbackStateDidChange', () => { if (!this._am() || !this.on) return; const P = (window.MusicKit && window.MusicKit.PlaybackStates) || {}, s = m.playbackState; const it = m.nowPlayingItem; if (it && it.type !== 'musicVideo') return;
      if (s === P.paused && this.playing) this.paused = true; if (s === P.playing) { this.paused = false; this.playing = true; this.needTap = false; this.wrap.classList.remove('tap'); this.wrap.classList.add('play'); }
      if ((s === P.ended || s === P.completed) && this.playing && Date.now() - this._amAt > 3000) this._amplay(this.idx + 1); }); } /* 끝나면 다음 영상 */
  async _amplay(k, re = 0) { clearTimeout(this._gt); clearInterval(this._aw); this._userP = false; const AM = window.apAM, tok = ++this._amTok; this.wrap.classList.add('amv'); this.wrap.classList.remove('file', 'pick', 'play', 'tap'); this.playing = false; this.paused = false; this.needTap = false; this.title = '';
    if (!AM) { this.dead = true; return; } let m; try { m = this._m = await AM.load(); } catch (e) { this.dead = true; return; } if (tok !== this._amTok) return;
    if (!m.isAuthorized) { this.amNeed = 'login'; this.pb.textContent = 'Sign in to Apple Music'; this.wrap.classList.add('pick'); return; }
    const TO = (p) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 10000))]); /* 첫 요청이 안 돌아오는 때가 있음 (12/8 시험) — 10초면 다음 길로 */
    if (!this.amList) { try { this.amList = (await TO(AM.videos())) || []; } catch (e) { this.amList = []; } if (!this.amList.length) try { this.amList = (await TO(AM.topVideos())) || []; } catch (e) {} if (tok !== this._amTok) return; } /* 보관함이 비면 인기 비디오 */
    const n = this.amList.length; if (!n) { this.amNeed = 'empty'; this.dead = true; return; } this.amNeed = '';
    this.idx = ((k % n) + n) % n; const it = this.amList[this.idx]; this._amWatch(m); this._amAt = Date.now();
    this._amWd(tok, re); try { await AM.playVideo(it.id, this.amBox, this.vol / 100); } catch (e) { if (tok !== this._amTok) return; if (e && e.name === 'NotAllowedError') { this.needTap = true; this.wrap.classList.add('tap'); return; } clearInterval(this._aw); this._gt = setTimeout(() => { if (tok !== this._amTok || !this.on) return; if (!re) { this._amplay(this.idx, 1); return; } /* 한 번은 같은 영상 다시 */ this.errs = (this.errs || 0) + 1; if (this.errs >= Math.min(n, 8)) { this.dead = true; return; } this._amplay(this.idx + 1); }, 600); return; }
    if (tok !== this._amTok) return; this.amT = it.title; this.amA = it.artist || ''; this.title = it.title + (it.artist ? ' · ' + it.artist : ''); this.playing = true; this.errs = 0; this.dead = false; this.wrap.classList.add('play'); }
  pick() { try { this.inp.click(); } catch (e) {} } /* 누른 순간에만 열림 (브라우저 규칙) */
  _fstop() { const v = this.v; try { v.pause(); } catch (e) {} if (v.getAttribute('src')) { v.removeAttribute('src'); v.load(); } if (this._url) { URL.revokeObjectURL(this._url); this._url = null; } }
  _fplay(k) { const n = this.files.length; this.wrap.classList.add('file'); if (!n) { this.pb.textContent = 'Choose videos'; this._fstop(); this.title = ''; this.playing = false; this.needTap = false; this.wrap.classList.remove('play', 'tap'); this.wrap.classList.add('pick'); return; }
    this.pb.textContent = 'Choose videos'; this.idx = ((k % n) + n) % n; const f = this.files[this.idx]; this._fstop(); this._url = URL.createObjectURL(f); this.title = f.name.replace(/\.[^.]+$/, ''); this.playing = false; this.paused = false; this.loadAt = Date.now(); this.wrap.classList.remove('play', 'pick', 'tap');
    const v = this.v; v.src = this._url; v.volume = tap(this.vol / 100); const pr = v.play(); if (pr && pr.catch) pr.catch((e) => { if (e && e.name === 'NotAllowedError') { this.needTap = true; this.pb.textContent = 'Play'; this.wrap.classList.add('pick'); } }); }
  async _player() {
    if (this.p) return this.p; const YT = await loadApi();
    return (this.p = new Promise((res) => { const pl = new YT.Player('tvyt', { width: 928, height: 522, playerVars: { controls: 0, rel: 0, modestbranding: 1, iv_load_policy: 3, playsinline: 1, disablekb: 1, fs: 0, autoplay: 1, cc_load_policy: 0 },
      events: { onReady: () => { this.ready = true; this._pl = pl; pl.setVolume(Math.round(tap(this.vol / 100) * 100)); res(pl); }, onStateChange: (e) => this._state(e), onError: () => this._skip() } }); }));
  }
  // 영상은 하나씩 직접 불러 틂 (형 2026-11-30: 재생목록은 막힌 영상에서 조용히 멈추고 이전 채널 영상이 남아 나옴)
  _state(e) { const YT = window.YT; if (!YT) return; const pl = e.target; let vd = null; try { vd = pl.getVideoData(); } catch (x) {}
    if (!vd || vd.video_id !== this.want) return;                                   // 지금 고른 영상이 아니면 무시 (이전 채널 영상)
    if (e.data === YT.PlayerState.PAUSED && this.playing) this.paused = true;
    if (e.data === YT.PlayerState.PLAYING) { this.paused = false; const d = pl.getDuration ? pl.getDuration() : 0, c = this.ch[this.cur]; if (c && d > 0 && d < (c.min || 100)) { this._play(this.idx + 1); return; } /* 짧은 영상 건너뜀 */
      this.title = vd.title || ''; this.noCC(pl); this.playing = true; this.errs = 0; this.dead = false; this.needTap = false; this.wrap.classList.remove('tap'); this.wrap.classList.add('play'); }
    if (e.data === YT.PlayerState.ENDED) this._play(this.idx + 1); }
  preload() { this._player(); } /* TV 고르는 순간 플레이어를 미리 만들어 둠 (형 2026-12-01: 아이폰 첫 재생이 멈춰 있던 것 — 누른 순간에 바로 재생을 걸어야 함) */
  async tune(i) { this.cur = i; this.errs = 0; this.dead = false; this.badFmt = false; const c = this.ch[i]; if (!c) return;
    if (c.amv) { clearInterval(this._wt); try { if (this._pl) this._pl.stopVideo(); } catch (e) {} this._fstop(); this._amplay(0); return; } /* Apple Music 영상 칸 */
    this._amstop();
    if (c.file) { clearInterval(this._wt); try { if (this._pl) this._pl.stopVideo(); } catch (e) {} this._fplay(0); return; } /* 내 영상 칸: 유튜브는 멈추고 파일 재생 */
    this._fstop(); this.wrap.classList.remove('file', 'pick'); const r0 = Math.floor(Math.random() * (c.videos.length || 1)); /* 형 12/16 '매번 같은 영상 말고 랜덤으로': 채널마다 시작 영상 무작위 */ if (this._pl) { this._play(r0); return; } /* 준비돼 있으면 누른 그 순간에 바로 */ const pl = await this._player(); if (this.cur !== i) return; this._play(r0); }
  _play(k) { if (this._file()) { this._fplay(k); return; } const pl = this._pl, c = this.ch[this.cur]; if (!pl || !c) return; this.idx = ((k % c.videos.length) + c.videos.length) % c.videos.length; this.want = c.videos[this.idx].id; this.loadAt = Date.now();
    this.title = ''; this.playing = false; this.paused = false; this.needTap = false; this.wrap.classList.remove('play', 'tap'); try { pl.stopVideo(); } catch (e) {} pl.loadVideoById(this.want); pl.setVolume(Math.round(tap(this.vol / 100) * 100)); this._watch(); }
  _skip() { const c = this.ch[this.cur]; this.errs = (this.errs || 0) + 1; if (!c || this.errs >= c.videos.length) { this.dead = true; clearInterval(this._wt); try { this._pl.stopVideo(); } catch (e) {} return; } this._play(this.idx + 1); }
  // 매초 확인: 막힌 영상(오류 코드·다른 영상이 남음)은 다음으로, 오류 없이 멈춰 있으면 자동 재생이 막힌 것 → 화면을 한 번 누르게
  _watch() { clearInterval(this._wt); this._wt = setInterval(() => { const pl = this._pl; if (!pl || !this.on || this.dead) { clearInterval(this._wt); return; } if (this.playing) return;
      let vd = null, st = -1; try { vd = pl.getVideoData(); st = pl.getPlayerState(); } catch (e) {} const dt = Date.now() - this.loadAt;
      if ((vd && vd.errorCode) || (dt > 3000 && (!vd || vd.video_id !== this.want))) { this._skip(); return; }
      if (dt > 3000 && (st === -1 || st === 5) && !this.needTap) { this.needTap = true; this.wrap.classList.add('tap'); } }, 1000); }
  prog() { if (this._am()) { const m = this._m; return this.playing && m && m.currentPlaybackDuration ? [m.currentPlaybackTime || 0, m.currentPlaybackDuration] : null; } if (this._file()) { const v = this.v; return this.playing && v.duration ? [v.currentTime, v.duration] : null; } const pl = this.ready && this.p && this._pl; if (!pl || !this.playing) return null; try { return [pl.getCurrentTime(), pl.getDuration()]; } catch (e) { return null; } }
  seek(t) { try { if (this._am()) { this._m && this._m.seekToTime(t); return; } if (this._file()) { this.v.currentTime = t; return; } const pl = this.ready && this.p && this._pl; if (pl) pl.seekTo(t, true); } catch (e) {} } /* 형 12/16 전체화면 시간 바 */
  noCC(pl) { const off = () => { try { pl.setOption('captions', 'track', {}); pl.unloadModule('captions'); pl.unloadModule('cc'); } catch (e) {} }; off(); setTimeout(off, 800); setTimeout(off, 2500); } /* 자막 선택 '없음' + 자막 기능 내림 (늦게 켜지는 경우까지) */ /* 유튜브 자동 자막 끔 (형 2026-11-30: 영상에 새긴 자막과 겹침) — 계정에서 '자막 항상 표시'여도 */
  /* TV 2 화면 터치 조작 (형 2026-12-04): 멈춤·다시 / 이전 영상 */
  async toggle() { if (this._am()) { const m = this._m; if (this.amNeed === 'login') { this.amSignIn(); return; } if (!m || !this.playing || this.dead) { this.dead = false; this.errs = 0; this._amplay(this.idx); return; } if (this.paused) { this.paused = this._userP = false; m.play().catch(() => {}); } else { this.paused = this._userP = true; m.pause(); } return; } if (this._file()) { const v = this.v; if (!this.files.length || this.dead) { this.pick(); return; } if (v.paused) { this.paused = false; v.play().catch(() => {}); } else { this.paused = true; v.pause(); } return; } await this._player(); const pl = this._pl; if (!this.want || this.dead) { this.dead = false; this.errs = 0; this._play(this.idx); return; } this.paused = !this.paused; try { if (this.paused) pl.pauseVideo(); else pl.playVideo(); } catch (e) {} }
  async prev() { if (this._am()) { this._amGo(this.idx - 1); return; } if (this._file()) { this._fplay(this.idx - 1); return; } await this._player(); this._play(this.idx - 1); }
  async next() { if (this._am()) { this._amGo(this.idx + 1); return; } if (this._file()) { this._fplay(this.idx + 1); return; } await this._player(); this._play(this.idx + 1); }
  async power(on) { this.on = on; this.paused = false; if (!on) { this.needTap = false; clearTimeout(this._tt); clearInterval(this._wt); this.wrap.classList.remove('play', 'tap'); this.playing = false; this._fstop(); this.wrap.classList.remove('pick'); if (this._am()) this._amstop(); const pl = this.p && await this.p; if (pl) pl.stopVideo(); } }
  async setVol(v) { this.vol = Math.round(Math.max(0, Math.min(1, v)) * 100); this.v.volume = tap(this.vol / 100); if (this._am() && this._m && this.playing) this._m.volume = window.__apNPon && window.__apNPon() ? this.vol / 100 : tap(this.vol / 100); const pl = this.p && await this.p; if (pl) pl.setVolume(Math.round(tap(this.vol / 100) * 100)); }
  // 매 장면: 화면 네 모서리(px)에 맞춰 붙이기, 뒤에서 보면 숨김
  place(q, show) {
    const s = this.wrap.style; if (!q || !show) { s.visibility = 'hidden'; return; }
    const area = (q[1][0] - q[0][0]) * (q[3][1] - q[0][1]) - (q[3][0] - q[0][0]) * (q[1][1] - q[0][1]); if (area <= 0) { s.visibility = 'hidden'; return; }
    const M = quadMatrix(this.W, this.H, q); if (!M) { s.visibility = 'hidden'; return; } s.visibility = 'visible'; s.transform = M;
  }
  hide() { this.wrap.style.visibility = 'hidden'; }
  clip(c) { if (this._clip === c) return; this._clip = c; this.wrap.style.clipPath = c; this.wrap.style.borderRadius = '0'; } /* 유리와 같은 모양으로 오려냄 */
}

/* 볼륨 커짐새: 손잡이 자리 → 소리 크기 (형 12/23, am-shim.js apTap 과 같음) */ function tap(p) { return window.apTap ? window.apTap(p) : p * p; }
