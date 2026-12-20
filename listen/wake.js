/* 라디오 자동 켜기 (형 2026-12-20 '알람소리 말고 매일 몇 시에 저절로 라디오가 켜지는 걸', '채널 선택도'):
   정한 시각에 이 화면이 열려 있으면 라디오로 가서 고른 채널을 켬. 앱이 닫혀 있으면 아이폰이 앱을 저절로 못 깨움 → 알림만 뜨고, 누르면 켜짐.
   저장: localStorage apWake = { on, t:'07:00', ch:'f:101.6' | 'disc' | 'am:방송번호' , n:이름 }. 켜는 일은 listen.js window.__apWakeGo */
import { STATIONS } from './radio/tuner.js?v=wh8';   /* listen.js와 같은 v */
const K = 'apWake', DEF = { on: false, t: '07:00', ch: 'f:101.6', n: '' };
const lang = () => { try { return localStorage.getItem('apLang') || (document.documentElement.lang || 'en').slice(0, 2); } catch (e) { return 'en'; } };
const TX = {
  en: { pg: 'Radio auto-on', on: 'Turn on every day', t: 'Time', ch: 'Channel', web: 'Keep the radio on screen and it turns on by itself at this time. Your computer or phone must stay awake.', app: 'Keep the iPhone on its charger with the radio on screen, and it turns on by itself at this time. If the app is closed, you get a notification instead — tap it to turn the radio on.', nt: 'Your radio is ready', nb: 'Tap to turn it on.', tap: 'Tap to turn on the radio' },
  ko: { pg: '라디오 자동 켜기', on: '매일 켜기', t: '시각', ch: '채널', web: '라디오 화면을 열어 두면 이 시각에 저절로 켜집니다. 컴퓨터나 휴대폰이 잠자기 상태가 아니어야 합니다.', app: '아이폰을 충전기에 꽂고 라디오 화면을 켜 두면 이 시각에 저절로 켜집니다. 앱을 닫아 두면 대신 알림이 뜨고, 누르면 켜집니다.', nt: '라디오를 켤 시간입니다', nb: '누르면 켜집니다.', tap: '화면을 누르면 라디오가 켜집니다' },
  ja: { pg: 'ラジオ自動オン', on: '毎日つける', t: '時刻', ch: 'チャンネル', web: 'ラジオの画面を開いておくと、この時刻に自動でつきます。パソコンやスマートフォンがスリープしていないことが必要です。', app: 'iPhoneを充電器につなぎ、ラジオの画面を開いておくと、この時刻に自動でつきます。アプリを閉じている場合は通知が届き、タップするとつきます。', nt: 'ラジオの時間です', nb: 'タップするとつきます。', tap: '画面をタップするとラジオがつきます' },
  zh: { pg: '收音机自动开启', on: '每天开启', t: '时间', ch: '频道', web: '保持收音机画面打开，到点会自动开启。电脑或手机不能进入睡眠。', app: '将 iPhone 接上充电器并保持收音机画面打开，到点会自动开启。如果应用已关闭，则会收到通知，点按即可开启。', nt: '收音机时间到了', nb: '点按即可开启。', tap: '点按屏幕开启收音机' },
  es: { pg: 'Encendido automático', on: 'Encender cada día', t: 'Hora', ch: 'Emisora', web: 'Deja la radio en pantalla y se encenderá sola a esta hora. El ordenador o el teléfono debe permanecer activo.', app: 'Deja el iPhone cargando con la radio en pantalla y se encenderá sola a esta hora. Si la app está cerrada, recibirás una notificación: tócala para encender la radio.', nt: 'Tu radio está lista', nb: 'Toca para encenderla.', tap: 'Toca para encender la radio' },
  ar: { pg: 'تشغيل الراديو تلقائيًا', on: 'تشغيل كل يوم', t: 'الوقت', ch: 'المحطة', web: 'اترك شاشة الراديو مفتوحة وسيعمل تلقائيًا في هذا الوقت. يجب ألا يدخل الكمبيوتر أو الهاتف في وضع السكون.', app: 'اترك iPhone على الشاحن مع شاشة الراديو مفتوحة وسيعمل تلقائيًا في هذا الوقت. إذا كان التطبيق مغلقًا فسيصلك إشعار، اضغط عليه لتشغيل الراديو.', nt: 'حان وقت الراديو', nb: 'اضغط لتشغيله.', tap: 'اضغط لتشغيل الراديو' } };
const L = () => TX[lang()] || TX.en;
const get = () => { try { const v = JSON.parse(localStorage.getItem(K) || 'null'); if (v && /^\d\d:\d\d$/.test(v.t || '')) return { ...DEF, ...v }; } catch (e) {} return { ...DEF }; };
const NAT = () => { try { return window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.apWake || null; } catch (e) { return null; } };
const native = (o) => { const h = NAT(); if (h) try { h.postMessage(o); } catch (e) {} };
const tell = (ask) => { const w = get(), x = L(); native({ k: 'set', on: !!w.on, t: w.t, title: x.nt, text: (w.n ? w.n + ' — ' : '') + x.nb, ask: !!ask }); };
const set = (o) => { const a = get(), w = { ...a, ...o }; try { localStorage.setItem(K, JSON.stringify(w)); if (o.t || o.on) localStorage.removeItem(K + 'Day'); } catch (e) {} if (w.on && !a.on && window.__apWakePrime) window.__apWakePrime(); tell(!!(w.on && !a.on)); keep(); dispatchEvent(new CustomEvent('apwake')); return w; };

/* 채널 목록: 우리 FM은 누구나, AP Radio·Apple Music 방송은 로그인한 사람만 */
let AM = null, amB = false;
const amOk = () => !!(window.apAM && window.apAM.on && !(window.apPro && !window.apPro.is));
const groups = () => { const g = [['FM', STATIONS.map((s) => ['f:' + s.f, s.name + ' · ' + s.f.toFixed(1)])]];
  if (amOk()) { if (!AM && !amB) { amB = true; window.apAM.stations().then((l) => { AM = l || []; }).catch(() => { AM = []; }).finally(() => { amB = false; dispatchEvent(new CustomEvent('apwakelist')); }); }
    g.unshift(['Apple Music', [['disc', 'AP Radio'], ...(AM || []).map((x) => ['am:' + x.id, x.title])]]); }
  const w = get(); if (!g.some((q) => q[1].some((c) => c[0] === w.ch))) g.push(['', [[w.ch, w.n || w.ch]]]);   /* 로그아웃해도 고른 채널은 그대로 보임 */
  return g; };
const nameOf = (ch) => { for (const q of groups()) for (const c of q[1]) if (c[0] === ch) return c[1].replace(/ · \d+\.\d$/, ''); return ''; };

/* 시각이 되면 한 번 */
const day = (d) => d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate();
const go = () => { const w = get(); dimOff(); touch = Date.now(); if (window.__apWakeGo) window.__apWakeGo(w.ch); };
const look = () => { const w = get(); if (!w.on) return; const d = new Date(), [h, m] = w.t.split(':').map(Number), late = (d - new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m)) / 1000;
  if (late < 0 || late > 90) return; const k = day(d) + ' ' + w.t; try { if (localStorage.getItem(K + 'Day') === k) return; localStorage.setItem(K + 'Day', k); } catch (e) { return; } if (window.__apWakeBusy && window.__apWakeBusy()) return; /* 이미 듣는 중이면 그대로 둠 */ go(); };
window.__apWakeTap = () => { const w = get(); try { localStorage.setItem(K + 'Day', day(new Date()) + ' ' + w.t); } catch (e) {} if (window.__apWakeBusy && window.__apWakeBusy()) return; go(); };   /* 알림을 눌러 들어옴 (앱) */

/* 화면이 안 꺼지게: 켬 + 라디오 화면 + 보이는 동안만. 앱은 충전 중일 때만 (앱 쪽에서 봄) */
let lock = null, lockB = false, last = null;
const radioUp = () => document.documentElement.classList.contains('deck-radio') || document.documentElement.classList.contains('deck-dab');
const keep = () => { const want = get().on && radioUp() && !document.hidden; if (NAT()) { if (want !== last) { last = want; native({ k: 'awake', on: want }); } return; }
  if (!navigator.wakeLock) return; if (want && !lock && !lockB) { lockB = true; navigator.wakeLock.request('screen').then((x) => { lock = x; x.addEventListener('release', () => { lock = null; }); }).catch(() => {}).finally(() => { lockB = false; }); } else if (!want && lock) { const x = lock; lock = null; x.release().catch(() => {}); } };

/* 밤에 켜 둔 휴대폰이 눈부시지 않게: 1분 동안 안 만지고 소리도 없으면 어둡게, 그림도 1초에 한 장. 만지면 바로 밝아짐 */
let dim = null, touch = Date.now();
const dimOff = () => { window.__apSleep = 0; if (dim) dim.style.opacity = '0'; };
const dimOn = () => { if (!dim) { dim = document.createElement('div'); dim.id = 'wk-dim'; dim.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;transition:opacity 1.2s;pointer-events:none;z-index:99999'; document.body.appendChild(dim); void dim.offsetWidth; } dim.style.opacity = '.8'; window.__apSleep = 1; };
for (const ev of ['pointerdown', 'keydown', 'touchstart']) addEventListener(ev, () => { touch = Date.now(); dimOff(); }, { passive: true, capture: true });
const night = () => { const d = new Date(), n = d.getHours() * 60 + d.getMinutes(), [h, m] = get().t.split(':').map(Number), w = h * 60 + m, left = (w - n + 1440) % 1440; return left > 0 && left <= 600 && (n >= 1260 || n < 540); };   /* 밤 9시~아침 9시, 켜질 때까지 10시간 안 */
setInterval(() => { look(); keep(); const on = get().on && document.documentElement.classList.contains('phone') && radioUp() && !document.querySelector('#st.open,.al-sheet.open') && night() && Date.now() - touch > 60000 && !(window.__apWakeBusy && window.__apWakeBusy()); if (on) { if (!window.__apSleep) dimOn(); } else if (window.__apSleep) dimOff(); }, 1000);
addEventListener('visibilitychange', () => { keep(); look(); });
addEventListener('aplang', () => { if (get().on) tell(false); });
setTimeout(() => { if (get().on) tell(false); native({ k: 'hello' }); }, 1500);   /* 알림을 눌러 켠 거면 앱이 __apWakeTap을 불러 줌 */
window.apWake = { get, set, groups, nameOf, L, NAT };
