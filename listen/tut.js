/* 형 12/16 첫 방문 튜토리얼 — 아이폰 기준, 처음 한 번, 따라 해야 넘어감(강제).
   첫 화면(play/home) 3단계 → 감상실 LP 2 여섯 단계. 상태는 localStorage apTut ('H1'…'L6', 'done').
   다시 보려면: localStorage.removeItem('apTut') 후 첫 화면 새로 열기. 끄려면 localStorage.setItem('apTut','done'). */
(() => {
  const K = 'apTut', HOME = /\/play\/home\//.test(location.pathname), LISTEN = /\/listen\//.test(location.pathname);
  const get = () => { try { return localStorage.getItem(K) || ''; } catch (e) { return 'done'; } }, set = (v) => { try { localStorage.setItem(K, v); } catch (e) {} };
  if (get() === 'done' || (!HOME && !LISTEN)) return;
  const small = (Math.min(screen.width, screen.height) < 600 && navigator.maxTouchPoints > 0) || /iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  if (HOME && !small) return;
  if (LISTEN && !/[?&]phone=1/.test(location.search)) return;
  if (LISTEN && !/^L/.test(get())) return;   /* 감상실은 첫 화면에서 LP 2로 들어온 뒤에만 */

  const LG = (() => { const A = ['en', 'ko', 'ja', 'zh', 'es']; try { const v = localStorage.getItem('apLang'), b = (navigator.language || 'en').slice(0, 2); return A.includes(v) ? v : A.includes(b) ? b : 'en'; } catch (e) { return 'en'; } })();
  const TX = {
    H1: ['Swipe the cards left or right', '카드를 좌우로 밀어 보세요', 'カードを左右にスワイプ', '左右滑动卡片', 'Desliza las tarjetas'],
    H2: ['Tap TURNTABLE 2', 'TURNTABLE 2를 누르세요', 'TURNTABLE 2 をタップ', '点按 TURNTABLE 2', 'Toca TURNTABLE 2'],
    H3: ['Tap to enter', '눌러서 들어가세요', 'タップして入る', '点按进入', 'Toca para entrar'],
    L1a: ['Tap the album icon', '음반 아이콘을 누르세요', 'アルバムアイコンをタップ', '点按专辑图标', 'Toca el icono de álbumes'],
    L1b: ['Tap Demo', '데모를 누르세요', 'デモをタップ', '点按演示', 'Toca Demo'],
    L1c: ['Choose Analog Play Mix', 'Analog Play Mix를 고르세요', 'Analog Play Mix を選ぶ', '选择 Analog Play Mix', 'Elige Analog Play Mix'],
    L2: ['Drag the needle to the outer edge of the record', '바늘을 잡아 판 맨 바깥에 놓으세요', '針をレコードの一番外側へ', '把唱针拖到唱片最外圈', 'Lleva la aguja al borde del disco'],
    L3: ['Tap STOP ↩. The needle goes back', 'STOP ↩ 버튼을 누르세요. 바늘이 제자리로 갑니다', 'STOP ↩ をタップ。針が戻ります', '点按 STOP ↩，唱针归位', 'Toca STOP ↩. La aguja vuelve'],
    L4a: ['Press and hold the player', '기기를 꾸욱 누르세요', 'プレーヤーを長押し', '长按播放器', 'Mantén pulsado el tocadiscos'],
    L4b: ['Tap 1 for LP 1', '1을 누르세요 (LP 1)', '1 をタップ (LP 1)', '点按 1 (LP 1)', 'Toca 1 (LP 1)'],
    L5a: ['Press and hold the background', '바탕을 꾸욱 누르세요', '背景を長押し', '长按背景', 'Mantén pulsado el fondo'],
    L5b: ['Choose the rainbow', '무지개를 고르세요', '虹色を選ぶ', '选择彩虹', 'Elige el arcoíris'],
    L6: ['Tap PLAY', 'PLAY를 누르세요', 'PLAY をタップ', '点按 PLAY', 'Toca PLAY'],
    X1: ['Drag the player to rotate it', '기기를 손가락으로 돌려 보세요', 'プレーヤーをドラッグして回す', '拖动旋转播放器', 'Arrastra para girar el tocadiscos'],
    X1b: ['Tap Fix to reset the view', '고정 아이콘을 누르면 처음 각도로 돌아와요', '固定アイコンで元の角度に', '点按固定图标恢复原角度', 'Toca Fijar para volver al inicio'], /* 형 12/17 집 모양 → 고정 모양 */
    X2: ['Tap the heart to add to My Albums', '하트를 누르면 내 앨범에 담겨요', 'ハートでマイアルバムに追加', '点按爱心加入我的专辑', 'Toca el corazón para guardar en Mis álbumes'],
    X3a: ['Press and hold the label', '라벨을 꾸욱 누르세요', 'ラベルを長押し', '长按唱片标签', 'Mantén pulsada la etiqueta'],
    X3b: ['Pick a label', '마음에 드는 라벨을 고르세요', '好きなラベルを選ぶ', '选择一个标签', 'Elige una etiqueta'],
    MORE: ['Learn more', '더 알아보기', 'もっと見る', '了解更多', 'Saber más'],
    MOREt: ['Rotate · Favorites · Labels', '회전 · 즐겨찾기 · 라벨', '回転 · お気に入り · ラベル', '旋转 · 收藏 · 标签', 'Girar · Favoritos · Etiquetas'],
    CLOSE: ['Close', '닫기', '閉じる', '关闭', 'Cerrar'],
    END: ['Done. Enjoy your music', '끝! 이제 자유롭게 들어 보세요', '完了。音楽をお楽しみください', '完成，尽情聆听吧', 'Listo. Disfruta la música'],
  };
  const tx = (k) => TX[k][['en', 'ko', 'ja', 'zh', 'es'].indexOf(LG)] || TX[k][0];
  const NUM = { H1: [1, 3], H2: [2, 3], H3: [3, 3], L1a: [1, 6], L1b: [1, 6], L1c: [1, 6], L2: [2, 6], L3: [3, 6], L4a: [4, 6], L4b: [4, 6], L5a: [5, 6], L5b: [5, 6], L6: [6, 6], X1: [1, 3], X1b: [1, 3], X2: [2, 3], X3a: [3, 3], X3b: [3, 3] };

  /* 화면 */
  const css = document.createElement('style');
  css.textContent = '#aptut{position:fixed;inset:0;z-index:2147483000;pointer-events:none}#aptut .tb{position:fixed;background:transparent;pointer-events:auto;touch-action:none}'
    + '#aptut .tr{position:fixed;border:2px solid #fff;pointer-events:none;box-sizing:border-box;box-shadow:0 0 0 200vmax rgba(0,0,0,.58)}#aptut .tr.nb{border-color:transparent}#aptut .tr::after{content:"";position:absolute;inset:-2px;border-radius:inherit;animation:tutp 1.4s ease-in-out infinite}#aptut .tr.nb::after{display:none}@keyframes tutp{0%,100%{box-shadow:0 0 0 0 rgba(255,255,255,.55)}50%{box-shadow:0 0 0 8px rgba(255,255,255,0)}}#aptut .tr.full{box-shadow:0 0 0 200vmax rgba(0,0,0,.58);border:0;width:0!important;height:0!important}'
    + '#aptut .tx{position:fixed;left:0;right:0;margin:0 auto;width:max-content;max-width:calc(100vw - 40px);background:#111;color:#fff;border-radius:6px;padding:8px 13px;font:600 15px/1.35 -apple-system,system-ui,sans-serif;text-align:center;pointer-events:none;box-shadow:0 4px 18px rgba(0,0,0,.35)}'
    + '#aptut .tx.ask{pointer-events:auto}#aptut .tx .bt{display:flex;gap:8px;justify-content:center;margin-top:9px}#aptut .tx .bt button{font:600 13px/1 -apple-system,system-ui,sans-serif;padding:7px 13px;border-radius:5px;border:1px solid rgba(255,255,255,.35);background:transparent;color:#fff}#aptut .tx .bt button.pr{background:#fff;color:#000;border-color:#fff}'
    + '#aptut .tx i{display:block;font-style:normal;font-weight:500;font-size:11px;opacity:.55;margin-top:2px;letter-spacing:.04em}';
  document.head.appendChild(css);
  const root = document.createElement('div'); root.id = 'aptut'; root.style.display = 'none';
  const B = [0, 1, 2, 3].map(() => { const d = document.createElement('div'); d.className = 'tb'; root.appendChild(d); return d; });
  const ring = document.createElement('div'); ring.className = 'tr'; root.appendChild(ring);
  const box = document.createElement('div'); box.className = 'tx'; root.appendChild(box);
  const eat = (e) => { e.preventDefault(); e.stopPropagation(); };
  B.forEach((d) => ['pointerdown', 'pointerup', 'pointermove', 'click', 'touchstart', 'touchmove', 'touchend', 'mousedown', 'mouseup', 'contextmenu'].forEach((t) => d.addEventListener(t, eat, { passive: false })));
  const sp = document.createElement('div'); sp.style.cssText = 'position:fixed;top:0;left:0;width:0;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom);visibility:hidden;pointer-events:none'; const safeTop = () => { if (!sp.isConnected) document.body.appendChild(sp); return parseFloat(getComputedStyle(sp).paddingTop) || 0; }, safeBot = () => { if (!sp.isConnected) document.body.appendChild(sp); return parseFloat(getComputedStyle(sp).paddingBottom) || 0; };
  const mount = () => { if (!root.isConnected) document.body.appendChild(root); };

  const vis = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return null; const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) return null; return r; };
  const R = (r, p = 6) => r && { l: r.left - p, t: r.top - p, r: r.right + p, b: r.bottom + p, rad: 8 };
  const C = (pt, rr = 30) => pt && { l: pt[0] - rr, t: pt[1] - rr, r: pt[0] + rr, b: pt[1] + rr, rad: rr };
  const q = (s) => document.querySelector(s);

  let step = '', t0 = 0, mem = {};
  const go = (s) => { step = s; t0 = performance.now(); mem = {}; if (/^[HL]/.test(s)) set(s); if (S[s] && S[s].in) try { S[s].in(); } catch (e) {} };

  /* 첫 화면 */
  const cardsOk = () => { try { return Array.isArray(cards) && cards.length > 1; } catch (e) { return false; } };
  const cR = (c) => { const rs = [...c.querySelectorAll('.face,.sp')].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 1); if (!rs.length) return { width: 0 }; const l = Math.min(...rs.map((r) => r.left)), t = Math.min(...rs.map((r) => r.top)), r = Math.max(...rs.map((x) => x.right)), b = Math.max(...rs.map((x) => x.bottom)); return { left: l, top: t, right: r, bottom: b, width: r - l, height: b - t }; };
  const band = () => { const rs = cards.map(cR).filter((r) => r.width > 2 && r.right > 0 && r.left < innerWidth); if (!rs.length) return null; return { l: 0, t: Math.max(0, Math.min(...rs.map((r) => r.top)) - 10), r: innerWidth, b: Math.min(innerHeight, Math.max(...rs.map((r) => r.bottom)) + 10), rad: 0 }; };
  const shown = () => { try { return shownCard(); } catch (e) { return null; } };
  const P = () => { try { return pos; } catch (e) { return 0; } };
  window.__tutOk = (card) => { const s = get(); if (!/^H/.test(s)) return true; const ok = card === cards[1]; if (ok) set('L1a'); return ok; };

  /* 감상실 */
  const T = () => window.__apTut, st = () => { try { return T().st(); } catch (e) { return {}; } };
  const demoRow = () => [...document.querySelectorAll('.al-row')].find((r) => /Analog Play Mix/.test(r.textContent || ''));

  const S = {
    H1: { hole: band, in: () => { mem.p0 = P(); }, done: () => Math.abs(P() - mem.p0) >= 0.9 },
    H2: { hole: band, done: () => { const s = shown(); return s === cards[1] && (s.f || 0) > 0.5; } },
    H3: { hole: () => { const r = cR(cards[1]); return r.width > 2 ? R(r, 4) : null; }, done: () => { const s = shown(); if (s !== cards[1]) { go('H2'); } return false; } },
    L1a: { hole: () => R(vis(q('.albtn')), 2), in: () => { try { dispatchEvent(new Event('apsrc')); } catch (e) {} try { if (window.__setDjFin) window.__setDjFin('silver'); } catch (e) {} }   /* 튜토리얼 LP 2는 흰색 — 4단계에서 LP 1(검정)으로 바뀌는 게 보이게 (형 12/16) */ /* 데모 칸을 꺼 둔 사람: 이미 열린 음반 창 칸 줄을 다시 그림 */, done: () => !!vis(q('[data-src="demo"]')) },
    L1b: { hole: () => R(vis(q('[data-src="demo"]')), 4), in: () => { const b = q('[data-src="demo"]'); mem.h = (e) => { if (e.target.closest && e.target.closest('[data-src="demo"]')) mem.ok = true; }; document.addEventListener('click', mem.h, true); }, done: () => { if (mem.ok) { document.removeEventListener('click', mem.h, true); return !!demoRow(); } if (!vis(q('[data-src="demo"]'))) go('L1a'); return false; } },
    L1c: { hole: () => R(vis(demoRow()), 2), in: () => { mem.h = (e) => { const r = demoRow(); if (r && e.target.closest && e.target.closest('.al-row') === r) set('L2'); }; document.addEventListener('click', mem.h, true); }, done: () => { if (!vis(q('[data-src="demo"]')) && get() !== 'L2') go('L1a'); return false; } },
    L2: { hole: () => { const b = T().deckBox(); return b && { l: Math.max(0, b[0]), t: Math.max(90, b[1]), r: Math.min(innerWidth, b[2]), b: Math.min(innerHeight - 90, b[3]), rad: 10 }; }, done: () => { const s = st(), n = performance.now(); if (s.drag === 'arm') mem.inArm = true; else if (mem.inArm) { mem.inArm = false; mem.armEnd = n; } return !!mem.armEnd && n - mem.armEnd < 8000 && s.playing && !s.parked; } },   /* 바늘을 손으로 놓아 재생될 때만 (PLAY 단추로는 안 넘어감) */
    L3: { hole: () => C(T().btn('ret'), 26), done: () => { const s = st(); return s.parked && !s.playing; } },
    L4a: { hole: () => { if (!mem.pt || performance.now() - (mem.ptAt || 0) > 1500) { mem.pt = T().bodyPt(); mem.ptAt = performance.now(); } return C(mem.pt, 30); }, in: () => { try { window.__ppClose && window.__ppClose(); } catch (e) {} }, done: () => !!vis(q('#pp-row [data-o="md:0"]')) },
    L4b: { hole: () => R(vis(q('#pp-row [data-o="md:0"]')), 4), done: () => { if (st().model === 'modern') return true; if (!vis(q('#pp-row [data-o="md:0"]'))) go('L4a'); return false; } },
    L5a: { hole: () => { if (!mem.pt || performance.now() - (mem.ptAt || 0) > 1500) { mem.pt = T().bgPt(); mem.ptAt = performance.now(); } return C(mem.pt, 34); }, in: () => { try { window.__ppClose && window.__ppClose(); } catch (e) {} }, done: () => !!vis(q('[data-mk="cycle"]')) },
    L5b: { hole: () => R(vis(q('[data-mk="cycle"]')), 4), done: () => { if (st().mono === 'cycle') return true; if (!vis(q('[data-mk="cycle"]'))) go('L5a'); return false; } },
    L6: { hole: () => C(T().btn('play'), 26), in: () => { document.querySelectorAll('.lbpop,.pp-what').forEach((p) => p.remove()); try { window.__ppClose && window.__ppClose(); } catch (e) {} }, done: () => st().playing },
    /* 형 12/16 '더 알아보기' 누른 사람만: 회전(→집 아이콘으로 원래대로) · 즐겨찾기 · 라벨 */
    X1: { hole: () => ({ l: 0, t: 80, r: innerWidth, b: innerHeight - 110, rad: 0 }), done: () => { const b = q('#pp-back'); return !!(b && b.classList.contains('on') && vis(b)); } },
    X1b: { hole: () => R(vis(q('#pp-back')), 2), done: () => { const b = q('#pp-back'); return !b || !b.classList.contains('on'); } },
    X2: { hole: () => R(favEl(), 6), in: () => { mem.h = (e) => { if (e.target.closest && e.target.closest('.myfav') === favEl.el) mem.ok = true; }; document.addEventListener('click', mem.h, true); }, done: () => { if (!favEl()) return true; if (mem.ok) { document.removeEventListener('click', mem.h, true); return true; } return false; } },
    X3a: { hole: () => { const l = T().labelPt(); return l && C([l[0], l[1]], Math.max(26, l[2])); }, in: () => { document.querySelectorAll('.lbpop,.pp-what').forEach((p) => p.remove()); try { window.__ppClose && window.__ppClose(); } catch (e) {} }, done: () => !!vis(q('#lbpop')) },
    X3b: { hole: () => R(vis(q('#lbpop')), 4), in: () => { mem.h = (e) => { if (e.target.closest && e.target.closest('#lbpop [data-lbk]')) mem.ok = true; }; document.addEventListener('click', mem.h, true); }, done: () => { if (mem.ok) { document.removeEventListener('click', mem.h, true); return true; } if (!vis(q('#lbpop'))) go('X3a'); return false; } },
  };
  const favEl = () => { const e = [...document.querySelectorAll('.myfav')].find((b) => !b.hidden && vis(b)); favEl.el = e || null; return e ? vis(e) : null; };
  const ORDER = ['H1', 'H2', 'H3', 'L1a', 'L1b', 'L1c', 'L2', 'L3', 'L4a', 'L4b', 'L5a', 'L5b', 'L6', 'ASK', 'X1', 'X1b', 'X2', 'X3a', 'X3b', 'END'];

  const place = (h) => {
    const W = innerWidth, H = innerHeight;
    if (!h) { B[0].style.cssText = 'left:0;top:0;width:' + W + 'px;height:' + H + 'px'; B[1].style.cssText = B[2].style.cssText = B[3].style.cssText = 'display:none'; ring.className = 'tr full'; ring.style.display = ''; ring.style.left = (W / 2) + 'px'; ring.style.top = (H / 2) + 'px'; return; }
    const l = Math.max(0, h.l), t = Math.max(0, h.t), r = Math.min(W, h.r), b = Math.min(H, h.b);
    B[0].style.cssText = 'left:0;top:0;width:' + W + 'px;height:' + t + 'px';
    B[1].style.cssText = 'left:0;top:' + b + 'px;width:' + W + 'px;height:' + Math.max(0, H - b) + 'px';
    B[2].style.cssText = 'left:0;top:' + t + 'px;width:' + l + 'px;height:' + Math.max(0, b - t) + 'px';
    B[3].style.cssText = 'left:' + r + 'px;top:' + t + 'px;width:' + Math.max(0, W - r) + 'px;height:' + Math.max(0, b - t) + 'px';
    ring.style.display = ''; ring.className = h.rad === 0 ? 'tr nb' : 'tr'; ring.style.left = l + 'px'; ring.style.top = t + 'px'; ring.style.width = (r - l) + 'px'; ring.style.height = (b - t) + 'px'; ring.style.borderRadius = h.rad + 'px';
    const cy = (t + b) / 2, bh = box.offsetHeight || 40;
    const sT = safeTop() + 8, sB = H - safeBot() - 8, upOk = t - bh - 14 >= sT, dnOk = b + 14 + bh <= sB;   /* 형 12/16 '바늘 설명 안 보임': 위가 좁으면 상태 줄(앱의 흐린 막) 밑으로 들어가 안 보였음 → 위·아래 중 들어가는 쪽, 둘 다 안 되면 구멍 안 위쪽 */
    const up = Math.max(sT, t - bh - 34); box.style.top = ((cy > H * 0.5 ? upOk : !dnOk && upOk) ? up : dnOk ? b + 14 : upOk ? up : Math.max(sT, t + 12)) + 'px';
  };

  const busy = () => !!(vis(q('#a2l')) || vis(q('.a2hs')));   /* 홈 화면 추가 안내가 떠 있으면 잠시 쉼 */
  const ready = () => HOME ? cardsOk() && !document.documentElement.classList.contains('intro') && cards.some((c) => cR(c).width > 2) : !!(T() && T().btn('ret') && document.documentElement.classList.contains('phone'));

  const tick = () => {
    if (!step) { if (!ready()) return; let s = get(); if (HOME) s = 'H1'; if (!S[s]) s = HOME ? 'H1' : 'L1a'; mount(); go(s); }
    if (busy()) { root.style.display = 'none'; return; }
    root.style.display = '';
    if (step === 'ASK') return;
    if (step === 'END') { if (performance.now() - t0 > 2800) { root.remove(); set('done'); step = 'Z'; } return; }
    if (step === 'Z') return;
    const n = NUM[step]; box.innerHTML = '<b>' + tx(step) + '</b>' + (n ? '<i>' + n[0] + ' / ' + n[1] + '</i>' : '');
    let h = null; try { h = S[step].hole(); } catch (e) {} place(h);
    let d = false; try { d = performance.now() - t0 > 250 && S[step].done(); } catch (e) {}
    if (d) { const i = ORDER.indexOf(step), nx = ORDER[i + 1]; if (nx === 'END') { go('END'); box.className = 'tx'; box.innerHTML = '<b>' + tx('END') + '</b>'; place(null); B.forEach((x) => (x.style.display = 'none')); box.style.top = Math.round(innerHeight * 0.42) + 'px'; }
      else if (nx === 'ASK') { set('done'); go('ASK'); box.className = 'tx ask'; box.innerHTML = '<b>' + tx('END') + '</b><i>' + tx('MOREt') + '</i><span class="bt"><button type="button" class="pr" data-k="more">' + tx('MORE') + '</button><button type="button" data-k="close">' + tx('CLOSE') + '</button></span>'; place(null); B.forEach((x) => (x.style.display = 'none')); box.style.top = Math.round(innerHeight * 0.40) + 'px'; }
      else go(nx); }
  };
  box.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('button[data-k]'); if (!b || step !== 'ASK') return; e.stopPropagation(); box.className = 'tx'; if (b.dataset.k === 'more') go('X1'); else { root.remove(); step = 'Z'; } });   /* 끝 화면: 더 알아보기(회전·즐겨찾기·라벨) 또는 닫기 — 본 튜토리얼은 이미 done */
  setInterval(tick, 40);
})();
