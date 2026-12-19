/* 형 12/18 '아이폰에서 열면 홈 화면에 저장하기부터 되어야 하지 않을까? 가로형에선 주소창 때문에 엉망'
   휴대폰 브라우저로 열면 첫 화면에서 맨 먼저 저장 안내. 홈 화면 아이콘·설치한 앱으로 열면 안 나옴.
   카톡 같은 앱 안 브라우저 → 사파리/크롬으로 열기 단추 · 갤럭시(안드로이드) → 설치 단추 하나 · 아이폰 → 그림 순서.
   '나중에' = 7일 쉼(localStorage apA2hsLater). 감상실에선 가로 안내(#a2l)의 글만 기기에 맞게 바꿈. 시험: ?a2hs=safari|kakao|android|inapp */
(() => {
  const UA = navigator.userAgent, HOME = /\/play\/home\//.test(location.pathname), force = (location.search.match(/[?&]a2hs=(\w+)/) || [])[1];
  const app = navigator.standalone || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || window.__apNative || (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.apNow);
  const AND = /Android/.test(UA), IOS = /iPhone|iPod/.test(UA), phone = (AND && /Mobile/.test(UA)) || IOS;
  const inapp = /KAKAOTALK|NAVER\(|Instagram|FBAN|FBAV|FB_IAB|Line\/|DaumApps|Twitter|TikTok|musical_ly/i.test(UA);
  window.__apBrowser = !app && phone;   /* 튜토리얼: 주소창이 있는 브라우저면 가로 단계 건너뜀 */
  if ((app || !phone) && !force) return;
  const kind = force || (inapp ? (/KAKAOTALK/i.test(UA) ? 'kakao' : 'inapp') : AND ? 'android' : 'safari'), and = AND || kind === 'android';
  const ver = +((UA.match(/Version\/(\d+)/) || [])[1] || 0), crios = /CriOS|FxiOS|EdgiOS/.test(UA);
  let ev = null; window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ev = e; draw(); });

  const LG = (() => { const A = ['en', 'ko', 'ja', 'zh', 'es', 'ar']; try { const v = localStorage.getItem('apLang'), b = (navigator.language || 'en').slice(0, 2); return A.includes(v) ? v : A.includes(b) ? b : 'en'; } catch (e) { return 'en'; } })();
  const t = (...a) => a[['en', 'ko', 'ja', 'zh', 'es', 'ar'].indexOf(LG)];
  const svg = (d) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>';
  const I = { share: svg('<path d="M12 3v12M8 7l4-4 4 4"/><path d="M8 10H6v10h12V10h-2"/>'), add: svg('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.500v7M8.500 12h7"/>'), lines: svg('<path d="M4 7h16M4 12h16M4 17h10"/>'), dots: svg('<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>'), vdots: svg('<path d="M12 5v.01M12 12v.01M12 19v.01" stroke-width="3"/>'), down: svg('<path d="M5 9l7 7 7-7"/>'), app: '<img src="' + (HOME ? '../icons/' : '../play/icons/') + 'apple-touch-icon.png?v=2" alt="">' };
  const ADD = t('Add to Home Screen', '홈 화면에 추가', 'ホーム画面に追加', '添加到主屏幕', 'Añadir a pantalla de inicio', 'إضافة إلى الشاشة الرئيسية');
  const OPEN = [I.app, t('Open Analog Play from the Home Screen', '홈 화면의 Analog Play로 열기', 'ホーム画面の Analog Play を開く', '从主屏幕打开 Analog Play', 'Abre Analog Play desde la pantalla de inicio', 'افتح Analog Play من الشاشة الرئيسية')];
  const CHOOSE = [I.add, t('Choose “' + ADD + '”', '“' + ADD + '” 고르기', '「' + ADD + '」を選ぶ', '选择“' + ADD + '”', 'Elige «' + ADD + '»', 'اختر «' + ADD + '»')];
  const steps = () => {
    if (and) return [[I.vdots, t('Open the browser menu', '브라우저 메뉴 열기', 'ブラウザのメニューを開く', '打开浏览器菜单', 'Abre el menú del navegador', 'افتح قائمة المتصفح')], CHOOSE, OPEN];
    const land = innerWidth > innerHeight, SH = t('Share', '공유', '共有', '共享', 'Compartir', 'مشاركة');
    if (land) return [[I.share, t('Tap Share at the top right', '오른쪽 위 공유 버튼 누르기', '右上の共有ボタンをタップ', '点按右上角的共享', 'Toca Compartir arriba a la derecha', 'المس زر المشاركة في الأعلى')], [I.down, t('Tap the down arrow', '아래 화살표(더 보기) 누르기', '下向き矢印をタップ', '点按向下箭头', 'Toca la flecha hacia abajo', 'المس السهم المتجه لأسفل')], CHOOSE];
    if (crios) return [[I.share, t('Tap Share in the address bar', '주소창의 공유 버튼 누르기', 'アドレスバーの共有をタップ', '点按地址栏中的共享', 'Toca Compartir en la barra', 'المس زر المشاركة في شريط العنوان')], CHOOSE, OPEN];
    if (ver >= 27) return [[I.lines, t('Tap the menu left of the address', '아래 주소 왼쪽 메뉴 누르기', '下のアドレス左のメニュー', '点按底部地址左侧菜单', 'Menú a la izquierda de la dirección', 'المس القائمة بجانب العنوان')], [I.share, t('Tap Share', '공유 누르기', '共有をタップ', '点按共享', 'Toca Compartir', 'المس «مشاركة»')], [I.down, t('Tap the down arrow', '아래 화살표(더 보기) 누르기', '下向き矢印をタップ', '点按向下箭头', 'Toca la flecha hacia abajo', 'المس السهم المتجه لأسفل')], CHOOSE];
    if (ver >= 26) return [[I.dots, t('Tap ··· next to the address', '아래 주소 옆 ··· 누르기', '下のアドレス横の ···', '点按底部地址旁的 ···', 'Toca ··· junto a la dirección', 'المس ··· بجانب العنوان')], [I.share, t('Tap Share', '공유 누르기', '共有をタップ', '点按共享', 'Toca Compartir', 'المس «مشاركة»')], CHOOSE];
    return [[I.share, t('Tap Share at the bottom', '아래 가운데 공유 버튼 누르기', '下の共有ボタンをタップ', '点按底部的共享', 'Toca Compartir abajo', 'المس زر المشاركة في الأسفل')], CHOOSE, OPEN];
  };
  const url = location.origin + '/play/home/';
  const out = () => {   /* 앱 안 브라우저 → 진짜 브라우저 */
    if (kind === 'kakao') { location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(url); return; }
    if (/Line\//.test(UA)) { location.href = url + '?openExternalBrowser=1'; return; }
    if (and) location.href = 'intent://' + url.replace(/^https?:\/\//, '') + '#Intent;scheme=https;package=com.android.chrome;end'; else location.href = 'x-safari-' + url;
  };
  const html = () => {
    const web = kind === 'kakao' || kind === 'inapp', BR = and ? 'Chrome' : 'Safari';
    const T = web ? t('Open in ' + BR, BR + '로 열어 주세요', BR + ' で開いてください', '请用 ' + BR + ' 打开', 'Ábrelo en ' + BR, 'افتحه في ' + BR) : t('Add to Home Screen first', '홈 화면에 먼저 저장하세요', 'まずホーム画面に追加', '请先添加到主屏幕', 'Primero añádelo a inicio', 'أضفه أولًا إلى الشاشة الرئيسية');
    const P = web ? t('You can add it to the Home Screen there.', '거기서 홈 화면에 저장할 수 있어요.', 'そこでホーム画面に追加できます。', '在那里可以添加到主屏幕。', 'Allí podrás añadirlo a inicio.', 'يمكنك هناك إضافته إلى الشاشة الرئيسية.') : t('Opens full screen, without the address bar.', '주소창 없이 전체 화면으로 열려요.', 'アドレスバーなしの全画面で開きます。', '全屏打开，没有地址栏。', 'Se abre a pantalla completa, sin barra.', 'يُفتح بملء الشاشة دون شريط العنوان.');
    const one = web ? t('Open in ' + BR, BR + '로 열기', BR + ' で開く', '用 ' + BR + ' 打开', 'Abrir en ' + BR, 'افتح في ' + BR) : ev ? ADD : '';
    const S = web ? [[and ? I.vdots : I.dots, t('If it does not open, use this app’s menu', '안 열리면 메뉴에서 다른 브라우저로 열기', '開かない時はこのアプリのメニューから', '如未打开，请使用此应用的菜单', 'Si no se abre, usa el menú de esta app', 'إن لم يُفتح، فاستخدم قائمة هذا التطبيق')]] : ev ? [] : steps();
    return I.app + '<b>' + T + '</b><p>' + P + '</p><ol>' + (one ? '<button type="button" class="a2l-go">' + one + '</button>' : '') + S.map((s) => '<li><i>' + s[0] + '</i><span>' + s[1] + '</span></li>').join('') + '</ol><button type="button" class="a2l-x">' + t('Not now', '나중에', '後で', '以后再说', 'Ahora no', 'ليس الآن') + '</button>';
  };
  const wire = (w, close) => { w.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('button'); if (!b) return; if (b.classList.contains('a2l-x')) close(); else if (b.classList.contains('a2l-go')) { if (ev) { const p = ev; p.prompt(); Promise.resolve(p.userChoice).then((r) => { ev = null; if (r && r.outcome === 'accepted') close(); else draw(); }, () => {}); } else out(); } }); };
  const css = document.createElement('style');
  css.textContent = (HOME ? '.a2l{position:fixed;inset:0;z-index:2147483100;display:flex;align-items:center;justify-content:center;background:#0b0b0d;color:#fff;font-family:Pretendard,-apple-system,system-ui,sans-serif;padding:calc(env(safe-area-inset-top) + 16px) 22px calc(env(safe-area-inset-bottom) + 16px);box-sizing:border-box;touch-action:manipulation;letter-spacing:0}.a2l-c{width:100%;max-width:340px;display:flex;flex-direction:column}.a2l-c>img{width:60px;height:60px;border-radius:14px}.a2l-c>b{font-size:22px;font-weight:700;line-height:1.25;margin-top:16px}.a2l-c>p{margin:6px 0 20px;font-size:15px;line-height:1.4;opacity:.65}.a2l-c ol{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px;counter-reset:a}.a2l-c li{display:flex;align-items:center;gap:12px;background:rgba(255,255,255,.09);border-radius:6px;padding:8px 14px;font-size:15px;line-height:1.3;counter-increment:a}.a2l-c li::before{content:counter(a);font-size:12px;opacity:.5;width:10px}.a2l-c li:only-of-type::before{display:none}.a2l-c li i{display:grid;place-items:center;width:32px;height:32px;flex:none;border-radius:5px;background:rgba(255,255,255,.13)}.a2l-c li i svg{width:21px;height:21px;fill:none;stroke:#fff;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}.a2l-c li i img{width:32px;height:32px;border-radius:6px}.a2l-x{align-self:center;margin-top:16px;background:none;border:0;color:#fff;opacity:.6;font:inherit;font-size:15px;padding:10px 16px}@media (orientation:landscape){.a2l-c{display:grid;grid-template-columns:auto 1fr;column-gap:28px;max-width:640px}.a2l-c>img,.a2l-c>b,.a2l-c>p{grid-column:1}.a2l-c>img{width:48px;height:48px}.a2l-c>b{font-size:18px;margin-top:8px;max-width:200px}.a2l-c>p{font-size:13px;margin-bottom:0;max-width:200px}.a2l-c ol{grid-column:2;grid-row:1/5;gap:6px}.a2l-c li{padding:4px 12px;font-size:14px}.a2l-x{grid-column:2;margin-top:2px;padding:6px}}' : '')
    + '.a2l-c{word-break:keep-all}.a2l-go{border:0;border-radius:6px;background:#fff;color:#000;font:600 16px/1.2 Pretendard,-apple-system,system-ui,sans-serif;padding:12px 16px}';
  if (LG === 'ar') css.textContent += '.a2l-c{direction:rtl}';
  document.head.appendChild(css);
  let w = null; const draw = () => { if (w && w.isConnected) w.querySelector('.a2l-c').innerHTML = html(); };
  if (HOME) {
    let later = 0; try { later = +localStorage.getItem('apA2hsLater') || 0; } catch (e) {} if (!force && Date.now() - later < 7 * 864e5) return;
    w = document.createElement('div'); w.id = 'a2l'; w.className = 'a2l'; w.innerHTML = '<div class="a2l-c">' + html() + '</div>'; document.body.appendChild(w);
    wire(w, () => { w.remove(); try { localStorage.setItem('apA2hsLater', String(Date.now())); sessionStorage.setItem('apA2hsOff', '1'); } catch (e) {} }); addEventListener('resize', draw);
  } else { let n = 0; const iv = setInterval(() => { const a = document.getElementById('a2l'); if (!a) { if (++n > 40) clearInterval(iv); return; } clearInterval(iv); w = a; const c = a.cloneNode(true); a.replaceWith(c); w = c; draw(); wire(w, () => { w.remove(); try { sessionStorage.setItem('apA2hsOff', '1'); } catch (e) {} }); addEventListener('resize', draw); }, 250); }
})();
