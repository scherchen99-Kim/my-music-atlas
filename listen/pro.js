/* 유료 구독 (형 2026-12-19 결정): 앱은 무료, 유료 = 구독 하나(첫 3일 무료). 무료 = LP 3 · CD 2 · TAPE 2 · RADIO 1 · TV 1 (기한 없음), 나머지 기기 · 기기 색 · 판/라벨 · Discovery = 유료.
   - 기본은 꺼짐. 켜지는 때: 아이폰 앱이 window.__apPaywall = 1 을 넣었을 때, 또는 시험 주소 ?pro=test (컴퓨터 시험용, 구매는 흉내).
   - 단추마다 자물쇠를 달지 않고 '지금 모습'을 봄: 유료로 바뀌면 그 모습을 잠깐 보여 주고 안내. 나중에 = 보던 무료 모습으로. 음악은 안 끊음.
   - 음악 연결(Apple Music · Roon)에는 잠금 없음 (애플 4.5.2). */
(() => {
  const MH = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.apPro, TEST = /[?&]pro=test/.test(location.search) || (() => { try { return sessionStorage.getItem('apProTest') === '1'; } catch (e) { return false; } })();
  if (TEST) try { sessionStorage.setItem('apProTest', '1'); } catch (e) {}
  const on = !!(window.__apPaywall && MH) || (TEST && /^(localhost|127\.0\.0\.1|192\.168\.)/.test(location.hostname));
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} return null; };
  const P = window.apPro = { on, is: !on || !!window.__apProIs || (TEST && ls('apProFake') === '1'), st: { ready: false, trial: false, items: [] } };
  P.free = (b) => { const d = b && b.dataset; return P.is || !d || (d.m ? d.m === 'vintage' : d.cm ? d.cm === '2' : d.tm ? d.tm === '2' : d.vm ? d.vm === '1' : d.d !== 'dab'); };   /* 모델 단추가 무료인가 */
  P.gate = () => false; P.boot = () => {}; P.open = () => {};
  if (!on) return;

  const LG = () => { const A = ['en', 'ko', 'ja', 'zh', 'es', 'ar']; const v = ls('apLang'), b = (navigator.language || 'en').slice(0, 2); return A.includes(v) ? v : A.includes(b) ? b : 'en'; };
  const t = (...a) => a[['en', 'ko', 'ja', 'zh', 'es', 'ar'].indexOf(LG())];
  P.name = 'Analog Play Plus';
  const W = {
    all: () => t('Every player, every finish, and Discovery.', '모든 기기와 꾸미기, 디스커버리까지 열립니다.', 'すべてのプレーヤーとカスタマイズ、Discovery。', '解锁全部设备、外观和 Discovery。', 'Todos los equipos, acabados y Discovery.', 'كل الأجهزة والتصاميم وDiscovery.'),
    tryB: () => t('Try free for 3 days', '3일 무료로 써 보기', '3日間無料で試す', '免费试用 3 天', 'Probar gratis 3 días', 'جرّب مجانًا 3 أيام'),
    sub: () => t('Subscribe', '구독하기', '登録する', '订阅', 'Suscribirse', 'اشترك'),
    later: () => t('Not now', '나중에', 'あとで', '以后再说', 'Ahora no', 'ليس الآن'),
    mo: () => t('Monthly', '월간', '月額', '按月', 'Mensual', 'شهري'), yr: () => t('Yearly', '연간', '年額', '按年', 'Anual', 'سنوي'),
    pm: (p) => t(p + ' / month', '월 ' + p, '月 ' + p, p + '/月', p + ' al mes', p + ' شهريًا'), py: (p) => t(p + ' / year', '연 ' + p, '年 ' + p, p + '/年', p + ' al año', p + ' سنويًا'),
    trT: (x) => t('3 days free, then ' + x + '. Renews automatically. Cancel anytime.', '3일 무료, 이후 ' + x + '. 자동으로 갱신되며 언제든 해지할 수 있습니다.', '3日間無料、その後 ' + x + '。自動更新、いつでも解約できます。', '免费 3 天，之后 ' + x + '。自动续订，可随时取消。', '3 días gratis, después ' + x + '. Se renueva automáticamente. Cancela cuando quieras.', '3 أيام مجانًا ثم ' + x + '. يتجدد تلقائيًا ويمكن الإلغاء في أي وقت.'),
    noT: (x) => t(x + '. Renews automatically. Cancel anytime.', x + '. 자동으로 갱신되며 언제든 해지할 수 있습니다.', x + '。自動更新、いつでも解約できます。', x + '。自动续订，可随时取消。', x + '. Se renueva automáticamente. Cancela cuando quieras.', x + '. يتجدد تلقائيًا ويمكن الإلغاء في أي وقت.'),
    rest: () => t('Restore', '구입 복원', '購入を復元', '恢复购买', 'Restaurar', 'استعادة'), tos: () => t('Terms', '이용 약관', '利用規約', '使用条款', 'Términos', 'الشروط'), pri: () => t('Privacy', '개인정보', 'プライバシー', '隐私', 'Privacidad', 'الخصوصية'),
    noP: () => t('Prices did not load. Check your connection.', '가격을 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.', '価格を読み込めませんでした。接続をご確認ください。', '无法加载价格，请检查网络。', 'No se cargaron los precios. Revisa tu conexión.', 'تعذّر تحميل الأسعار. تحقق من الاتصال.'), again: () => t('Try again', '다시 불러오기', '再読み込み', '重试', 'Reintentar', 'إعادة المحاولة'),
    none: () => t('No purchase to restore on this Apple Account.', '이 Apple 계정에는 복원할 구입이 없습니다.', 'このApple Accountに復元できる購入はありません。', '此 Apple 账户没有可恢复的购买。', 'No hay compras que restaurar en esta cuenta de Apple.', 'لا توجد مشتريات لاستعادتها في حساب Apple هذا.'),
    pend: () => t('Waiting for approval.', '승인을 기다리고 있습니다.', '承認待ちです。', '正在等待批准。', 'Esperando aprobación.', 'بانتظار الموافقة.') };
  /* 웹 결제가 생기면 결제 전에 보일 사양 한 줄 (형 12/21). 아이폰 앱에는 안 나옴 */
  W.req = () => t('Works in the latest Chrome or Edge on Windows and Mac. Try it free before you subscribe.', '윈도우·맥의 최신 Chrome 또는 Edge에서 이용할 수 있습니다. 구독하기 전에 무료로 먼저 확인해 보세요.', 'Windows・Macの最新のChromeまたはEdgeで利用できます。登録の前に無料でお試しください。', '可在 Windows 和 Mac 的最新版 Chrome 或 Edge 中使用。订阅前请先免费试用。', 'Funciona en la última versión de Chrome o Edge en Windows y Mac. Pruébalo gratis antes de suscribirte.', 'يعمل على أحدث إصدار من Chrome أو Edge على Windows وMac. جرّبه مجانًا قبل الاشتراك.');
  W.slow = () => t('3D may be slow on this computer. Check that it runs well for you before you subscribe.', '이 컴퓨터에서는 3D가 느릴 수 있습니다. 구독하기 전에 먼저 써 보고 결정해 주세요.', 'このコンピュータでは3Dが遅くなることがあります。登録の前に動作をご確認ください。', '在此电脑上 3D 可能较慢。订阅前请先确认运行效果。', 'El 3D puede ir lento en este equipo. Comprueba que funciona bien antes de suscribirte.', 'قد يكون العرض ثلاثي الأبعاد بطيئًا على هذا الحاسوب. تأكد من أنه يعمل جيدًا قبل الاشتراك.');
  W.fail = () => t('The purchase was not completed.', '구입이 완료되지 않았습니다.', '購入は完了していません。', '购买未完成。', 'La compra no se completó.', 'لم تكتمل عملية الشراء.');
  P.W = W;
  const send = (o) => { if (MH) { try { MH.postMessage(o); } catch (e) {} return; }   /* 아래는 컴퓨터 시험용 흉내 */
    setTimeout(() => { const base = { ready: true, trial: ls('apProUsed') !== '1', items: [{ id: 'monthly', per: 'month', price: '₩3,000' }, { id: 'yearly', per: 'year', price: '₩29,000' }] };
      if (o.op === 'buy') { ls('apProFake', '1'); ls('apProUsed', '1'); window.__apProSet({ ...base, pro: true, ev: 'bought' }); } else if (o.op === 'restore') window.__apProSet({ ...base, pro: P.is, ev: P.is ? 'restored' : 'none' }); else window.__apProSet({ ...base, pro: P.is }); }, 120); };
  P.send = send;

  let H = null, sh = null, last = null, plan = '', busy = false, note = '', what = '', back = null, shut = 0;
  const KEEP = 'apProKeep';
  const fam = (d) => (d === 'dab' ? 'radio' : d);
  const devFree = (s) => s.deck === 'lp' ? s.lp === 'vintage' : s.deck === 'cd' ? s.cd === 2 : s.deck === 'tape' ? s.tape === 2 : s.deck === 'tv' ? s.tv === 1 : s.deck === 'radio';
  const devName = (s) => { const n = { lp: { modern: 1, dj: 2, vintage: 3 }[s.lp] || '', cd: s.cd, tape: s.tape, tv: s.tv, radio: 1, dab: 2 }[s.deck]; return ({ lp: 'LP ', cd: 'CD ', tape: 'TAPE ', tv: 'TV ', radio: 'RADIO ', dab: 'RADIO ' }[s.deck] || '') + n; };
  const freeOf = (s) => ({ deck: fam(s.deck), lp: 'vintage', cd: 2, tape: 2, tv: 1 });
  const paidDec = () => H.dec.filter((d) => { try { return d.get() !== d.def; } catch (e) { return false; } });

  const css = document.createElement('style'); css.textContent = `
#prow{position:fixed;inset:0;z-index:9990;display:flex;align-items:flex-end;justify-content:center;background:linear-gradient(to top,rgba(0,0,0,.55),rgba(0,0,0,0) 62%);opacity:0;transition:opacity .28s;-webkit-tap-highlight-color:transparent}#prow.in{opacity:1}
#prow .ps{box-sizing:border-box;width:min(440px,calc(100vw - 24px));margin-bottom:calc(env(safe-area-inset-bottom) + 12px);max-height:calc(100dvh - env(safe-area-inset-bottom) - 24px);overflow-y:auto;background:#161618;color:#fff;border-radius:10px;padding:18px 18px 12px;transform:translateY(16px);transition:transform .28s;font-size:14px;line-height:1.45;text-align:start}#prow.in .ps{transform:none}
#prow .pw{font-size:12px;opacity:.6}#prow h2{margin:2px 0 4px;font-size:20px;font-weight:700;letter-spacing:0;color:#fff}#prow p{margin:0;opacity:.75}
#prow .pl{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:14px 0 10px}#prow button{font:inherit;color:#fff;background:none;border:0;padding:0;cursor:pointer}
#prow .pl button{border:1px solid rgba(255,255,255,.22);border-radius:6px;padding:9px 12px;text-align:start}#prow .pl button b{display:block;font-size:15px;font-weight:700}#prow .pl button span{font-size:12px;opacity:.6}#prow .pl button.on{border-color:#fff;box-shadow:inset 0 0 0 1px #fff}
#prow .go{width:100%;height:46px;border-radius:6px;background:#fff;color:#000;font-size:16px;font-weight:700}#prow .go:disabled{opacity:.45}
#prow .pt{font-size:12px;margin:8px 0 0;opacity:.75}#prow .pn{font-size:13px;margin:8px 0 0;opacity:1}
#prow .pf{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:8px}#prow .pf button{height:40px;font-size:12px;opacity:.6}#prow .pf button.lt{font-size:14px;opacity:1}
@media (orientation:landscape) and (max-height:480px){#prow{justify-content:flex-end;background:linear-gradient(to left,rgba(0,0,0,.6),rgba(0,0,0,0) 65%)}#prow .ps{width:min(360px,48vw);margin-inline-end:calc(env(safe-area-inset-right) + 12px);padding:14px 16px 8px}#prow .pl{margin:8px 0}#prow .go{height:40px}#prow .pf{margin-top:2px}}
.prk{position:absolute;top:4px;inset-inline-end:1px;width:13px;height:13px;border-radius:50%;background:#fff;display:grid;place-items:center;pointer-events:none}.prk svg{width:8px!important;height:8px!important;fill:#000!important;stroke:none!important}`;
  (document.head || document.documentElement).appendChild(css);
  P.lock = '<i class="prk"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 10h14v11H5z"/><path d="M7.500 10V7.500a4.500 4.500 0 0 1 9 0V10" style="fill:none;stroke:#000;stroke-width:2.600"/></svg></i>';

  const item = () => P.st.items.find((x) => x.id === plan) || P.st.items[0], per = (x) => (x.per === 'year' ? W.py : W.pm)(x.price);
  const draw = () => { if (!sh) return; const it = item(), q = sh.querySelector('.ps');
    q.innerHTML = '<div class="pw">' + P.name + '</div><h2></h2><p>' + W.all() + '</p>' + (it ? '<div class="pl">' + P.st.items.map((x) => '<button type="button" data-pl="' + x.id + '" class="' + (x === it ? 'on' : '') + '"><b>' + per(x) + '</b><span>' + (x.per === 'year' ? W.yr() : W.mo()) + '</span></button>').join('') + '</div>' : '')
      + (it ? '<button type="button" class="go" data-pa="buy"' + (busy ? ' disabled' : '') + '>' + (P.st.trial ? W.tryB() : W.sub()) + '</button><p class="pt">' + (P.st.trial ? W.trT : W.noT)(per(it)) + '</p>' : P.st.ready ? '<p class="pn">' + W.noP() + '</p><button type="button" class="go" data-pa="state" style="margin-top:10px">' + W.again() + '</button>' : '<button type="button" class="go" disabled style="margin-top:14px">…</button>')
      + (MH ? '' : '<p class="' + (ls('apFit') ? 'pn' : 'pt') + '">' + (ls('apFit') ? W.slow() : W.req()) + '</p>')
      + (note ? '<p class="pn" role="status">' + note + '</p>' : '') + '<div class="pf"><button type="button" class="lt" data-pa="later">' + W.later() + '</button><button type="button" data-pa="restore">' + W.rest() + '</button><button type="button" data-pa="tos">' + W.tos() + '</button><button type="button" data-pa="pri">' + W.pri() + '</button></div>';
    q.querySelector('h2').textContent = what || P.name; };
  const close = (undo) => { if (!sh) return; const e = sh; sh = null; note = ''; busy = false; shut = Date.now(); e.classList.remove('in'); setTimeout(() => e.remove(), 300); if (undo && back) { const b = back; back = null; b(); } else back = null; };
  P.open = (title, undo) => { if (P.is) return; if (sh) return; what = title || ''; back = undo || null; note = ''; sh = document.createElement('div'); sh.id = 'prow'; sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-label', P.name); if (LG() === 'ar') sh.dir = 'rtl'; sh.innerHTML = '<div class="ps"></div>'; document.body.appendChild(sh); draw(); if (!P.st.items.length) send({ op: 'state' });
    const at = Date.now(); requestAnimationFrame(() => requestAnimationFrame(() => sh && sh.classList.add('in')));
    for (const k of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'wheel']) sh.addEventListener(k, (e) => e.stopPropagation(), { passive: true });
    sh.addEventListener('click', (e) => { e.stopPropagation(); if (e.target === sh) { if (Date.now() - at > 900 && !busy) close(true); return; } const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.pl) { plan = b.dataset.pl; draw(); return; } const a = b.dataset.pa; if (a === 'later') { if (!busy) close(true); return; }
      if (a === 'buy') { if (busy) return; busy = true; note = ''; draw(); send({ op: 'buy', id: item().id }); } else if (a === 'restore') { if (busy) return; busy = true; note = ''; draw(); send({ op: 'restore' }); } else if (a === 'state') { P.st.ready = false; draw(); send({ op: 'state' }); } else if (a) send({ op: a }); }); };
  /* Discovery 처럼 누르는 순간 막을 것: 유료면 안내를 열고 true */
  P.gate = (title) => { if (P.is) return false; P.open(title); return true; };

  window.__apProSet = (o) => { const was = P.is; P.st = { ready: true, trial: !!o.trial, items: o.items || [] }; P.is = !!o.pro; busy = false;
    if (P.is) { close(false); if (!was) { restoreKeep(); document.documentElement.classList.add('pro-on'); dispatchEvent(new CustomEvent('appro')); } }
    else { note = o.ev === 'none' ? W.none() : o.ev === 'fail' ? W.fail() : o.ev === 'pending' ? W.pend() : ''; draw(); if (was) { last = null; settle(); dispatchEvent(new CustomEvent('appro')); } } };
  /* 구독이 끝난 사람: 쓰던 꾸미기는 적어 두고 무료 모습으로 조용히. 다시 구독하면 그대로 돌아옴 */
  const settle = () => { if (!H || P.is) return; const keep = {}; paidDec().forEach((d) => { keep[d.k] = d.get(); d.set(d.def); }); const s = H.dev(); if (!devFree(s)) { keep.dev = s; H.setDev(freeOf(s)); } if (Object.keys(keep).length) ls(KEEP, JSON.stringify({ ...(JSON.parse(ls(KEEP) || '{}')), ...keep })); last = H.dev(); };
  const restoreKeep = () => { if (!H) return; let k = {}; try { k = JSON.parse(ls(KEEP) || '{}'); } catch (e) {} ls(KEEP, null); H.dec.forEach((d) => { if (k[d.k] !== undefined) try { d.set(k[d.k]); } catch (e) {} }); };
  P.boot = (h) => { H = h; settle(); send({ op: 'state' });
    let t0 = 0; setInterval(() => { if (P.is || sh || Date.now() - shut < 700) { t0 = 0; return; } const s = H.dev(), dv = !devFree(s), dc = paidDec(); if (!dv && !dc.length) { last = s; t0 = 0; return; }
      if (!t0) { t0 = Date.now(); return; } if (Date.now() - t0 < 1300) return; t0 = 0;   /* 바뀐 모습을 먼저 보여 줌 */
      document.querySelectorAll('.lbpop').forEach((p) => p.remove()); try { if (window.__ppClose) window.__ppClose(); } catch (e) {}
      P.open(dv ? devName(s) : H.name(dc[0].k), () => { paidDec().forEach((d) => d.set(d.def)); const n = H.dev(); if (!devFree(n)) H.setDev(last && devFree(last) ? last : freeOf(n)); }); }, 250); };
})();
