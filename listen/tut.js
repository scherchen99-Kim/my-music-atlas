/* 형 12/16 첫 방문 튜토리얼 — 아이폰 기준, 처음 한 번, 따라 해야 넘어감(강제).
   형 12/18 순서 다시: 첫 화면 2단계(밀기 → 누르면 바로 들어감) → 감상실 5단계(CD 1 돌려 보기 → 기기 아이콘으로 LP 1 → 바늘 → 단추 → 가로 낮·밤) → 끝.
   형 12/18 '처음엔 각 기기의 1번으로 들어가는데 LP 2에서 LP 1 이동은 말이 안 됨, CD를 눌러서 기기 변경해서 LP로'.
   더 알아보기 = 앨범 · 바탕 · 라벨 · 내 앨범. 단계 사이엔 안내가 사라졌다 나오는 쉼(REST). 상태는 localStorage apTut ('H1'…'L7c', 'done').
   다시 보려면: localStorage.removeItem('apTut') 후 첫 화면 새로 열기. 끄려면 localStorage.setItem('apTut','done'). */
(() => {
  const K = 'apTut', HOME = /\/play\/home\//.test(location.pathname), LISTEN = /\/listen\//.test(location.pathname);
  const get = () => { try { return localStorage.getItem(K) || ''; } catch (e) { return 'done'; } }, set = (v) => { try { localStorage.setItem(K, v); } catch (e) {} };
  if (HOME && /[?&]tut=1/.test(location.search)) try { localStorage.removeItem(K); } catch (e) {}   /* 시험용: 첫 화면 주소에 ?tut=1 → 처음부터 다시 */
  const XK = 'apTutX', X0 = (() => { try { const v = LISTEN ? sessionStorage.getItem(XK) || '' : ''; sessionStorage.removeItem(XK); return v; } catch (e) { return ''; } })();   /* 더 알아보기에서 음반을 고르면 화면이 새로 열림 → 이어 갈 단계 */
  if ((get() === 'done' && !X0) || (!HOME && !LISTEN)) return;
  const small = (Math.min(screen.width, screen.height) < 600 && navigator.maxTouchPoints > 0) || /iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  if (HOME && !small) return;
  if (LISTEN && !/[?&]phone=1/.test(location.search)) return;
  if (LISTEN && !X0 && !/^[LX]/.test(get())) return;   /* 감상실은 첫 화면에서 LP 2로 들어온 뒤에만 */

  const LG = (() => { const A = ['en', 'ko', 'ja', 'zh', 'es', 'ar']; try { const v = localStorage.getItem('apLang'), b = (navigator.language || 'en').slice(0, 2); return A.includes(v) ? v : A.includes(b) ? b : 'en'; } catch (e) { return 'en'; } })();
  const TX = {
    H1: ['Swipe the cards left or right', '카드를 좌우로 밀어 보세요', 'カードを左右にスワイプ', '左右滑动卡片', 'Desliza las tarjetas', "مرّر البطاقات يمينًا أو يسارًا"],
    H2: ['Tap CD PLAYER 1', 'CD PLAYER 1을 누르세요', 'CD PLAYER 1 をタップ', '点按 CD PLAYER 1', 'Toca CD PLAYER 1', "المس CD PLAYER 1"],
    H2F: ['Tap CD PLAYER', 'CD PLAYER를 누르세요', 'CD PLAYER をタップ', '点按 CD PLAYER', 'Toca CD PLAYER', "المس CD PLAYER"],
    Da: ['Tap the player icon to switch', '기기 아이콘을 누르면 기기가 바뀌어요', 'プレーヤーアイコンで切り替え', '点按设备图标切换设备', 'Toca el icono para cambiar de equipo', "المس أيقونة الجهاز للتبديل"],
    Db: ['Once more for the turntable', '한 번 더 누르면 턴테이블이에요', 'もう一度でターンテーブル', '再按一次就是唱机', 'Una vez más: el tocadiscos', "مرة أخرى لمشغّل الأسطوانات"],
    L1a: ['Tap the album icon', '음반 아이콘을 누르세요', 'アルバムアイコンをタップ', '点按专辑图标', 'Toca el icono de álbumes', "المس أيقونة الألبومات"],
    L1b: ['Tap Demo', '데모를 누르세요', 'デモをタップ', '点按演示', 'Toca Demo', "المس «تجريبي»"],
    L1c: ['Tap this album', '이 음반을 누르세요', 'このアルバムをタップ', '点按这张专辑', 'Toca este álbum', "المس هذا الألبوم"],   /* 12/19 음반 창이 격자·목록·상자 셋이라 '맨 앞'은 상자에만 맞음 */
    L1d: ['Tap ▶ to put this album on', '▶를 누르면 이 음반이 올라가요', '▶ をタップするとこのアルバムに', '点按 ▶ 换上这张专辑', 'Toca ▶ para poner este álbum', "المس ▶ لوضع هذا الألبوم"],
    L2: ['Drag the needle to the outer edge of the record', '바늘을 잡아 판 맨 바깥에 놓으세요', '針をレコードの一番外側へ', '把唱针拖到唱片最外圈', 'Lleva la aguja al borde del disco', "اسحب الإبرة إلى الحافة الخارجية للأسطوانة"],
    L3: ['Tap STOP ↩. The needle goes back', 'STOP ↩ 버튼을 누르세요. 바늘이 제자리로 갑니다', 'STOP ↩ をタップ。針が戻ります', '点按 STOP ↩，唱针归位', 'Toca STOP ↩. La aguja vuelve', "المس STOP ↩. تعود الإبرة"],
    L5a: ['Press and hold the background', '바탕을 꾸욱 누르세요', '背景を長押し', '长按背景', 'Mantén pulsado el fondo', "اضغط مطولًا على الخلفية"],
    L5b: ['Pick a background', '마음에 드는 바탕을 고르세요', '好きな背景を選ぶ', '选择喜欢的背景', 'Elige un fondo', "اختر خلفية"],
    L6: ['Tap PLAY', 'PLAY를 누르세요', 'PLAY をタップ', '点按 PLAY', 'Toca PLAY', "المس PLAY"],
    L7a: ['Turn your phone sideways', '휴대폰을 가로로 돌려 보세요', 'スマホを横に向けて', '把手机横过来', 'Gira el teléfono en horizontal', "أدر هاتفك أفقيًا"],
    L7as: ['The mood room opens', '무드 방이 열려요', 'ムードルームが開きます', '进入氛围房间', 'Se abre la sala de ambiente', "تُفتح غرفة الأجواء"],
    L7b: ['Tap the background to show the icons', '바탕을 한 번 누르면 아이콘이 나와요', '背景をタップするとアイコンが出ます', '点一下背景显示图标', 'Toca el fondo para ver los iconos', "المس الخلفية لإظهار الأيقونات"],
    L7c: ['Tap to switch day and night', '누르면 낮과 밤이 바뀌어요', 'タップで昼と夜を切り替え', '点按切换白天和夜晚', 'Toca para cambiar día y noche', "المس للتبديل بين النهار والليل"],
    L7d: ['Turn it upright to go back', '세로로 돌리면 원래대로 돌아와요', '縦に戻すと元の画面に', '竖起手机即可返回', 'Ponlo en vertical para volver', "أعده عموديًا للرجوع"],
    UP: ['Turn your phone upright', '휴대폰을 세로로 돌려 주세요', 'スマホを縦に向けて', '请把手机竖起来', 'Pon el teléfono en vertical', "أدر هاتفك عموديًا"],
    SKIP: ['Skip', '건너뛰기', 'スキップ', '跳过', 'Omitir', "تخطٍّ"],
    X1: ['Drag the player to rotate it', '기기를 손가락으로 돌려 보세요', 'プレーヤーをドラッグして回す', '拖动旋转播放器', 'Arrastra para girar el tocadiscos', "اسحب الجهاز لتدويره"],
    X1b: ['Tap this icon to reset the view', '이 아이콘을 누르면 처음 각도로 돌아와요', 'このアイコンで元の角度に', '点按此图标恢复原角度', 'Toca este icono para volver al inicio', "المس هذه الأيقونة لإعادة الزاوية"], /* 형 12/17 집 모양 → 고정 모양 */
    X2: ['Tap the heart to add to My Albums', '하트를 누르면 내 앨범에 담겨요', 'ハートでマイアルバムに追加', '点按爱心加入我的专辑', 'Toca el corazón para guardar en Mis álbumes', "المس القلب للإضافة إلى ألبوماتي"],
    X3a: ['Press and hold the label', '라벨을 꾸욱 누르세요', 'ラベルを長押し', '长按唱片标签', 'Mantén pulsada la etiqueta', "اضغط مطولًا على الملصق"],
    X3b: ['Pick a label', '마음에 드는 라벨을 고르세요', '好きなラベルを選ぶ', '选择一个标签', 'Elige una etiqueta', "اختر ملصقًا"],
    MORE: ['Learn more', '더 알아보기', 'もっと見る', '了解更多', 'Saber más', "اعرف المزيد"],
    MOREt: ['Albums · Background · Label · My Albums', '앨범 · 바탕 · 라벨 · 내 앨범', 'アルバム · 背景 · ラベル · マイアルバム', '专辑 · 背景 · 标签 · 我的专辑', 'Álbumes · Fondo · Etiqueta · Mis álbumes', "الألبومات · الخلفية · الملصق · ألبوماتي"],
    CLOSE: ['Close', '닫기', '閉じる', '关闭', 'Cerrar', "إغلاق"],
    END: ['Done. Enjoy your music', '끝! 이제 자유롭게 들어 보세요', '完了。音楽をお楽しみください', '完成，尽情聆听吧', 'Listo. Disfruta la música', "انتهينا. استمتع بموسيقاك"],
  };
  if (window.__apFive) TX.H2 = TX.H2F;
  if (window.__apDisc) { TX.H1 = ['Roll the discs left or right', '원판을 좌우로 굴려 보세요', 'ディスクを左右に転がしてみて', '左右滚动圆盘', 'Haz rodar los discos', "دحرج الأقراص يمينًا أو يسارًا"]; TX.H2 = ['Tap CD', 'CD를 누르세요', 'CD をタップ', '点按 CD', 'Toca CD', "المس CD"]; }   /* 첫 화면이 원판으로 바뀜 (형 12/19) */
  const tx = (k) => TX[k][['en', 'ko', 'ja', 'zh', 'es', 'ar'].indexOf(LG)] || TX[k][0];
  const NUM = { H1: [1, 2], H2: [2, 2], X1: [1, 5], X1b: [1, 5], Da: [2, 5], Db: [2, 5], L2: [3, 5], L3: [4, 5], L6: [4, 5], L7a: [5, 5], L7b: [5, 5], L7c: [5, 5], L1a: [1, 4], L1b: [1, 4], L1c: [1, 4], L1d: [1, 4], L5a: [2, 4], L5b: [2, 4], X3a: [3, 4], X3b: [3, 4], X2: [4, 4] };
  const MAIN = ['X1', 'X1b', 'Da', 'Db', 'L2', 'L3', 'L6', 'L7a', 'L7b', 'L7c'], BR = window.__apBrowser && !/^(192\.168\.|localhost$)/.test(location.hostname);   /* BR = 주소창 있는 브라우저: 가로 단계 건너뜀 (집 시험 주소에선 형이 볼 수 있게 나옴) */
  /* 형 12/18 '숨 쉴 틈 없이 진행하니까 복잡하게만 느껴져': 한 단계를 마치면 안내가 사라지고 결과를 보는 시간(ms) */
  const REST = { H1: 900, X1: 500, X1b: 1600, Da: 1400, Db: 2400, L2: 4000, L3: 2200, L6: 4000, L7a: 2800, L7b: 400, L7c: 2400, L1a: 600, L1b: 600, L1c: 600, L1d: 3500, L5a: 350, L5b: 2600, X3a: 350, X3b: 2600, X2: 2000 };

  /* 화면 */
  const css = document.createElement('style');
  css.textContent = 'html.tuth .snav{display:none!important}#aptut{transition:opacity .45s}#aptut.rs{opacity:0}#aptut{position:fixed;inset:0;z-index:2147483000;pointer-events:none}#aptut .tb{position:fixed;background:transparent;pointer-events:auto;touch-action:none}'
    + '#aptut .tr{position:fixed;border:2px solid #fff;pointer-events:none;box-sizing:border-box;box-shadow:0 0 0 200vmax rgba(0,0,0,.58)}#aptut .tr.nb{border-color:transparent}#aptut .tr::after{content:"";position:absolute;inset:-2px;border-radius:inherit;animation:tutp 1.4s ease-in-out infinite}#aptut .tr.nb::after{display:none}@keyframes tutp{0%,100%{box-shadow:0 0 0 0 rgba(255,255,255,.55)}50%{box-shadow:0 0 0 8px rgba(255,255,255,0)}}#aptut .tr.full{box-shadow:0 0 0 200vmax rgba(0,0,0,.58);border:0;width:0!important;height:0!important}'
    + '#aptut .tx{position:fixed;left:0;right:0;margin:0 auto;width:max-content;max-width:calc(100vw - 40px);background:#111;color:#fff;border-radius:6px;padding:8px 13px;font:600 15px/1.35 -apple-system,system-ui,sans-serif;text-align:center;pointer-events:none;box-shadow:0 4px 18px rgba(0,0,0,.35)}'
    + '#aptut .tx.ask{pointer-events:auto}#aptut .tx .bt{display:flex;gap:8px;justify-content:center;margin-top:9px}#aptut .tx .bt button{font:600 13px/1 -apple-system,system-ui,sans-serif;padding:7px 13px;border-radius:5px;border:1px solid rgba(255,255,255,.35);background:transparent;color:#fff}#aptut .tx .bt button.pr{background:#fff;color:#000;border-color:#fff}'
    + '#aptut .tx .ph{display:block;width:44px;height:44px;margin:2px auto 8px;fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;animation:tutr 2.4s ease-in-out infinite}@keyframes tutr{0%,25%{transform:rotate(0)}60%,100%{transform:rotate(-90deg)}}#aptut .tx i{display:block;font-style:normal;font-weight:500;font-size:11px;opacity:.55;margin-top:2px;letter-spacing:.04em}';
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

  let step = '', t0 = 0, mem = {}, hAt = 0;
  const go = (s) => { step = s; t0 = performance.now(); mem = {}; if (/^H/.test(s) || MAIN.includes(s)) set(s); try { window.__apTut && (window.__apTut.step = s); sessionStorage.removeItem(XK); } catch (e) {} if (S[s] && S[s].in) try { S[s].in(); } catch (e) {} };

  /* 첫 화면 */
  const cardsOk = () => { try { return Array.isArray(cards) && cards.length > 1; } catch (e) { return false; } };
  const cR = (c) => { const rs = [...c.querySelectorAll('.face,.sp')].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 1); if (!rs.length) return { width: 0 }; const l = Math.min(...rs.map((r) => r.left)), t = Math.min(...rs.map((r) => r.top)), r = Math.max(...rs.map((x) => x.right)), b = Math.max(...rs.map((x) => x.bottom)); return { left: l, top: t, right: r, bottom: b, width: r - l, height: b - t }; };
  const band = () => { if (window.__apBand) return window.__apBand(); const rs = cards.map(cR).filter((r) => r.width > 2 && r.right > 0 && r.left < innerWidth); if (!rs.length) return null; return { l: 0, t: Math.max(0, Math.min(...rs.map((r) => r.top)) - 10), r: innerWidth, b: Math.min(innerHeight, Math.max(...rs.map((r) => r.bottom)) + 10), rad: 0 }; };
  const shown = () => { try { return shownCard(); } catch (e) { return null; } };
  const P = () => { try { return pos; } catch (e) { return 0; } };
  /* 튜토리얼이 들어갈 카드 = CD 1 (첫 화면 5종 시안은 두 바퀴라 두 장) */
  const FIVE = !!window.__apFive, isGo = (c) => !!c && (FIVE ? cards.indexOf(c) % 5 === 1 : c === cards[3]);
  window.__tutOk = (card) => { const s = get(); if (!/^H/.test(s)) return true; const ok = isGo(card); if (ok) set('X1'); return ok; };

  /* 감상실 */
  const T = () => window.__apTut, st = () => { try { return T().st(); } catch (e) { return {}; } };
  /* 12/18 '데모를 누르세요'에서 막히던 것: 음반 창이 상자로 바뀌어 옛 목록 줄(.al-row)이 없음 → 상자 맨 앞 음반(없으면 옛 줄) */
  const demoRow = () => q('.cr-rec.f[data-k^="demo:"]') || [...document.querySelectorAll('.al-row')].find((r) => /Analog Play Mix/.test(r.textContent || '') && vis(r));
  const demoOn = () => { const b = q('[data-src="demo"]'); return !!(b && b.classList.contains('on') && vis(demoRow())); }, playB = () => q('.cr-lift [data-cr="play"]');

  const land = () => innerWidth > innerHeight, hc = (c) => document.documentElement.classList.contains(c), say = (h) => { if (say.h !== h) { say.h = h; box.innerHTML = h; } };   /* 같은 글자면 다시 안 그림 (건너뛰기 단추가 눌리게) */
  const PH = '<svg class="ph" viewBox="0 0 48 48"><rect x="14" y="5" width="20" height="38" rx="4"/><path d="M22 38h4"/></svg>';

  const S = {
    H1: { hole: band, in: () => { mem.p0 = P(); mem.s0 = window.__apSwiped || 0; }, done: () => window.__apSwiped != null ? window.__apSwiped - mem.s0 >= 0.9 && sx === null : Math.abs(P() - mem.p0) >= 0.9 },   /* 회오리는 저절로 흐르니 손님이 민 만큼만 셈 */
    H2: { hole: band, in: () => { mem.cdAt = performance.now(); window.__apHold = true; /* 누를 동안 회오리 멈춤 */ }, done: () => { try { if (FIVE && !mem.cd && performance.now() - mem.cdAt > 500 && !gone && sx === null && Math.abs(P() - Math.round(P())) < 0.01) { mem.cd = 1; let d = (((1 - Math.round(P())) % 5) + 5) % 5; if (d > 2) d -= 5; if (Math.abs(d) > (window.__apBand ? 0 : 1)) stepBy(d); } } catch (e) {} return false; } },   /* 형 12/18 5종: CD가 화면 끝에 걸려 있으면 가운데로 데려옴 (끝에 있으면 화살표에 가려 못 누름) */
      /* 누르면 판이 돌아 나오며 바로 감상실로 (형 12/18: '눌러서 들어가세요' 단계 뺌) */
    L1a: { hole: () => R(vis(q('.albtn')), 2), in: () => { try { dispatchEvent(new Event('apsrc')); } catch (e) {}  /* 데모 칸을 꺼 둔 사람: 이미 열린 음반 창 칸 줄을 다시 그림 */ }, done: () => !!vis(q('[data-src="demo"]')) },
    L1b: { hole: () => R(vis(q('[data-src="demo"]')), 4), done: () => { if (demoOn()) return true; if (!vis(q('[data-src="demo"]'))) go('L1a'); return false; } },
    L1c: { hole: () => R(vis(demoRow()), 2), in: () => { mem.h = (e) => { const r = demoRow(); if (r && r.matches('.al-row') && e.target.closest && e.target.closest('.al-row') === r) { document.removeEventListener('click', mem.h, true); mem.ok = true; try { sessionStorage.setItem(XK, 'L5a'); } catch (x) {} rest = { n: 'L5a', t: performance.now() + REST.L1d }; } }; document.addEventListener('click', mem.h, true); }, done: () => { if (vis(playB())) return true; if (!vis(q('[data-src="demo"]'))) go('L1a'); else if (!demoOn() && !vis(demoRow())) go('L1b'); return false; } },
    L1d: { hole: () => R(vis(playB()), 4), in: () => { const m = mem; m.h = (e) => { if (e.target.closest && e.target.closest('[data-cr="play"]')) { m.ok = true; try { sessionStorage.setItem(XK, 'L5a'); } catch (x) {} /* 음반을 고르면 화면을 새로 여니 먼저 적어 둠 */ document.removeEventListener('click', m.h, true); } }; document.addEventListener('click', m.h, true); }, done: () => { if (mem.ok) return true; if (!vis(playB())) go('L1c'); return false; } },
    L2: { hole: () => { const b = T().deckBox(); return b && { l: Math.max(0, b[0]), t: Math.max(142, b[1]) /* 12/19 안내 글이 위 아이콘 줄을 덮지 않게 그 아래로 */, r: Math.min(innerWidth, b[2]), b: Math.min(innerHeight - 90, b[3]), rad: 10 }; }, done: () => { const s = st(), n = performance.now(); if (s.drag === 'arm') mem.inArm = true; else if (mem.inArm) { mem.inArm = false; mem.armEnd = n; } return !!mem.armEnd && n - mem.armEnd < 8000 && s.playing && !s.parked; } },   /* 바늘을 손으로 놓아 재생될 때만 (PLAY 단추로는 안 넘어감) */
    L3: { hole: () => C(T().btn('ret'), 26), done: () => { const s = st(); return s.parked && !s.playing; } },
    L5a: { hole: () => { if (!mem.pt || performance.now() - (mem.ptAt || 0) > 1500) { mem.pt = T().bgPt(); mem.ptAt = performance.now(); } return C(mem.pt, 34); }, in: () => { try { window.__ppClose && window.__ppClose(); } catch (e) {} }, done: () => !!vis(q('.lbpop [data-mk=""]')) },
    L5b: { hole: () => { const b = q('.lbpop [data-mk=""]'); return b && R(vis(b.closest('.lbpop') || b.parentElement), 4); }, in: () => { const m = mem; m.h = (e) => { if (e.target.closest && e.target.closest('[data-mk],[data-bg],[data-mot]')) { m.ok = true; document.removeEventListener('click', m.h, true); } }; document.addEventListener('click', m.h, true); }, done: () => { if (mem.ok) return true; if (!vis(q('.lbpop [data-mk=""]'))) go('L5a'); return false; } },
    L6: { hole: () => C(T().btn('play'), 26), in: () => { document.querySelectorAll('.lbpop,.pp-what').forEach((p) => p.remove()); try { window.__ppClose && window.__ppClose(); } catch (e) {} }, done: () => st().playing },
    /* 형 12/18 '가로로 돌려서 활용도 하나 넣어주고, 무드 소개가 없어서': 가로 = 무드 방 → 바탕 톡(아이콘) → 낮·밤 → 세로 */
    L7a: { hole: () => null, wait: 1, done: () => land() && hc('phmood') && hc('phclean') },
    L7b: { hole: () => ({ l: 0, t: 0, r: innerWidth, b: innerHeight, rad: 0 }), done: () => { if (!land()) { go('L7a'); return false; } return hc('phmood') && !hc('phclean'); } },
    L7c: { hole: () => R(vis(q('#dnbtn')), 2), in: () => { const m = mem; m.h = (e) => { if (e.target.closest && e.target.closest('#dnbtn')) { m.ok = performance.now(); document.removeEventListener('click', m.h, true); } }; document.addEventListener('click', m.h, true); }, done: () => { if (mem.ok) return performance.now() - mem.ok > 1600; if (!land()) go('L7a'); else if (hc('phclean')) go('L7b'); return false; } },
    /* 형 12/16 '더 알아보기' 누른 사람만: 회전(→집 아이콘으로 원래대로) · 즐겨찾기 · 라벨 */
    X1: { hole: () => ({ l: 0, t: 80, r: innerWidth, b: innerHeight - 152, rad: 0 }) /* 12/19 안내 글이 아래 곡 정보와 겹쳐 올림 */, done: () => { const b = q('#pp-back'), n = performance.now(); if (st().drag || !mem.last) mem.last = n; return !!(b && b.classList.contains('on') && vis(b)) && n - mem.last > 1500; } },   /* 실컷 돌려 보게: 손을 떼고 1.5초 지나야 다음 */
    Da: { hole: () => R(vis(q('#dvbtn')), 2), done: () => st().deck !== 'cd' },   /* CD → TAPE → LP 차례로 바뀜 */
    Db: { hole: () => R(vis(q('#dvbtn')), 2), done: () => st().deck === 'lp' },
    X1b: { hole: () => R(vis(q('#pp-back')), 2), done: () => { const b = q('#pp-back'); return !b || !b.classList.contains('on'); } },
    X2: { hole: () => R(favEl(), 6), in: () => { document.querySelectorAll('.lbpop').forEach((p) => p.remove()); mem.h = (e) => { if (e.target.closest && e.target.closest('.myfav') === favEl.el) mem.ok = true; }; document.addEventListener('click', mem.h, true); }, done: () => { if (!favEl()) return true; if (mem.ok) { document.removeEventListener('click', mem.h, true); return true; } return false; } },
    X3a: { hole: () => { const l = T().labelPt(); return l && C([l[0], l[1]], Math.max(26, l[2])); }, in: () => { document.querySelectorAll('.lbpop,.pp-what').forEach((p) => p.remove()); try { window.__ppClose && window.__ppClose(); } catch (e) {} }, done: () => !!vis(q('#lbpop')) },
    X3b: { hole: () => R(vis(q('#lbpop')), 4), in: () => { mem.h = (e) => { if (e.target.closest && e.target.closest('#lbpop [data-lbk],#lbpop [data-rg]')) mem.ok = true; }; document.addEventListener('click', mem.h, true); }, done: () => { if (mem.ok) { document.removeEventListener('click', mem.h, true); return true; } if (!vis(q('#lbpop'))) go('X3a'); return false; } },
  };
  const favEl = () => { const e = [...document.querySelectorAll('.myfav')].find((b) => !b.hidden && vis(b)); favEl.el = e || null; return e ? vis(e) : null; };
  const ORDER = ['H1', 'H2', ...MAIN, 'ASK', 'L1a', 'L1b', 'L1c', 'L1d', 'L5a', 'L5b', 'X3a', 'X3b', 'X2', 'END'];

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
  const ready = () => HOME ? cardsOk() && !document.documentElement.classList.contains('intro') && cards.some((c) => cR(c).width > 2) : !!(T() && st().deck && document.documentElement.classList.contains('phone'));

  const askDraw = () => { const l = land(), k = (l ? 'l' : 'p') + innerWidth; box.className = 'tx ask'; say('<b>' + tx('END') + '</b><i>' + tx(l ? 'L7d' : 'MOREt') + '</i><span class="bt"><button type="button" class="pr" data-k="more">' + tx('MORE') + '</button><button type="button" data-k="close">' + tx('CLOSE') + '</button></span>'); if (mem.k === k) return; mem.k = k; place(null); B.forEach((x) => (x.style.display = 'none')); box.style.top = Math.round(innerHeight / 2 - box.offsetHeight / 2) + 'px'; };
  const ask = () => { const t = T(); set('done'); go('ASK'); if (t) { t.lock = false; t.step = ''; } askDraw(); };
  let rest = null;
  const next = (nx) => { if (nx === 'END') { go('END'); box.className = 'tx'; say('<b>' + tx('END') + '</b>'); place(null); B.forEach((x) => (x.style.display = 'none')); box.style.top = Math.round(innerHeight * 0.42) + 'px'; } else if (nx === 'ASK') ask(); else go(nx); };
  const tick = () => {
    if (!step) { if (!ready()) return; let s = get(); if (HOME) { s = 'H1'; set(s); } else if (X0 && S[X0]) s = X0; else if (!MAIN.includes(s)) s = 'X1'; else if (MAIN.indexOf(s) > 3 && st().deck !== 'lp') s = 'Da'; mount(); step = '-'; root.classList.add('rs'); rest = { n: s, t: performance.now() + (HOME ? 900 : X0 ? 3500 : 2200) }; }   /* 들어오자마자 말하지 않고 기기부터 보여 줌 */
    if (busy()) { root.style.display = 'none'; return; }
    root.style.display = '';
    if (rest) { root.classList.add('rs'); if (HOME) B.forEach((x) => (x.style.display = 'none')); else { place(null); if (T()) T().lock = true; } if (performance.now() < rest.t) return; const n = rest.n; rest = null; next(n); }
    root.classList.remove('rs');
    if (step === 'ASK') { askDraw(); return; }
    if (step === 'END') { if (T()) { T().lock = false; T().step = ''; } if (performance.now() - t0 > 2800) { root.remove(); set('done'); step = 'Z'; } return; }
    if (step === 'Z') return;
    if (HOME) document.documentElement.classList.add('tuth');   /* 첫 화면 안내 중엔 양옆 화살표 숨김: 카드 위에 겹쳐 카드 대신 눌림 */
    const n = NUM[step] && (BR && MAIN.includes(step) ? [NUM[step][0], 4] : NUM[step]), num = n ? '<i>' + n[0] + ' / ' + n[1] + '</i>' : '', L7 = /^L7/.test(step), t = T && T(); if (LISTEN && t) { t.step = step; t.lock = !/^X1/.test(step); }
    const mid = () => { place(null); box.style.top = Math.round(innerHeight / 2 - box.offsetHeight / 2) + 'px'; };
    if (LISTEN && !L7 && land()) { hAt = performance.now(); box.className = 'tx'; say(PH + '<b>' + tx('UP') + '</b>'); mid(); return; }   /* 안내 중에 폰이 눕혀지면 자리가 다 틀어짐 → 세로로 세울 때까지 기다림 */
    if (S[step].wait) { hAt = performance.now(); const a = step === 'L7a'; box.className = 'tx ask'; say((a ? PH : '') + '<b>' + tx(step) + '</b>' + (a ? '<i>' + tx('L7as') + '</i>' : '') + num + (a && performance.now() - t0 > 5000 ? '<span class="bt"><button type="button" data-k="skip">' + tx('SKIP') + '</button></span>' : '')); mid(); if (S[step].clear) ring.style.display = 'none'; }   /* 세로 고정을 켜 둔 폰은 안 돌아가니 5초 뒤 건너뛰기 */
    else { box.className = 'tx'; say('<b>' + tx(step) + '</b>' + num); }
    let h = null; try { h = S[step].hole(); } catch (e) {} if (!S[step].wait) place(h); { const n2 = performance.now(); if (h) hAt = n2; else if (document.hidden) hAt = n2; else if (n2 - Math.max(hAt, t0) > 8000) { root.remove(); document.documentElement.classList.remove('tuth'); set('done'); step = 'Z'; if (T()) T().lock = false; return; } }   /* 누를 자리가 8초 넘게 없으면 손님을 가두지 않고 끝냄 */
    let d = false; try { d = performance.now() - t0 > 250 && S[step].done(); } catch (e) {}
    if (d) { let nx = ORDER[ORDER.indexOf(step) + 1]; if (nx === 'L7a' && BR) nx = 'ASK'; if (nx === 'L1b' && demoOn()) nx = 'L1c'; /* 데모가 이미 열려 있으면 바로 음반으로 */ rest = { n: nx, t: performance.now() + (REST[step] || 500) }; }
  };
  box.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('button[data-k]'); if (b && b.dataset.k === 'skip' && step === 'L7a') { e.stopPropagation(); ask(); return; } if (!b || step !== 'ASK') return; e.stopPropagation(); say.h = ''; box.className = 'tx'; if (b.dataset.k === 'more') go('L1a'); else { root.remove(); step = 'Z'; } });   /* 끝 화면: 더 알아보기(앨범·바탕·라벨·내 앨범) 또는 닫기 — 본 튜토리얼은 이미 done */
  setInterval(tick, 40);
})();
