/* 설정 창 (형 2026-12-04): 최대한 단순하게. 칸은 셋 — General(언어) / Sources(Roon · 음악 폴더 따로 한 챕터) / Sound
   범용 메뉴: 누구 것이든 같은 모양 — 기기 이름·폴더 경로·앨범 수 같은 개인 정보는 기본 화면에 안 보임. 폴더 목록은 Manage를 눌러야 펼침
   언어 (형 2026-12-04: 해외 사람도 쓰게): 값은 localStorage apLang, 바뀌면 window 'aplang' 이벤트 — 나머지 화면 글자는 다음 단계에서 이 값을 따라감 */
const Q = new URLSearchParams(location.search), O = location.origin;
const html = document.documentElement;

const LANGS = [['en', 'English'], ['ko', '한국어'], ['ja', '日本語'], ['zh', '中文'], ['es', 'Español']];
const T = {
  en: { set: 'Settings', gen: 'General', lang: 'Language', src: 'Sources', snd: 'Sound', fx: 'Effects', lv: ['Off', 'Low', 'Mid', 'High'],
    con: 'Connected', ncon: 'Not connected', unav: 'Unavailable', roonHelp: 'In Roon, open Settings → Extensions and enable this app.',
    mf: 'Music folders', f1: ' folder', fN: ' folders', none: 'None', manage: 'Manage', done: 'Done', add: 'Add', remove: 'Remove', rmTip: 'Remove from library (files stay)',
    path: 'Folder path, e.g. /Volumes/Music', lib: 'Library', upd: 'Update', updating: 'Updating…', stop: 'Stop', loading: 'Loading…', home: 'Available when Analog Play runs on your home computer.', connect: 'Connect', close: 'Close' },
  ko: { set: '설정', gen: '일반', lang: '언어', src: '음악 소스', snd: '소리', fx: '효과음', lv: ['끔', '작게', '보통', '크게'],
    con: '연결됨', ncon: '연결 안 됨', unav: '사용 불가', roonHelp: 'Roon에서 설정 → 확장 프로그램으로 가서 이 앱을 켜 주세요.',
    mf: '음악 폴더', f1: '개 폴더', fN: '개 폴더', none: '없음', manage: '관리', done: '완료', add: '추가', remove: '빼기', rmTip: '목록에서만 빠지고 파일은 그대로',
    path: '폴더 경로 예: /Volumes/Music', lib: '라이브러리', upd: '새로 읽기', updating: '읽는 중…', stop: '멈춤', loading: '불러오는 중…', home: '집 컴퓨터에서 Analog Play를 실행하면 쓸 수 있습니다.', connect: '연결', close: '닫기' },
  ja: { set: '設定', gen: '一般', lang: '言語', src: 'ソース', snd: 'サウンド', fx: '効果音', lv: ['オフ', '小', '中', '大'],
    con: '接続済み', ncon: '未接続', unav: '利用不可', roonHelp: 'Roon の 設定 → エクステンション でこのアプリを有効にしてください。',
    mf: '音楽フォルダ', f1: ' フォルダ', fN: ' フォルダ', none: 'なし', manage: '管理', done: '完了', add: '追加', remove: '削除', rmTip: 'ライブラリから外すだけ（ファイルは残ります）',
    path: 'フォルダのパス 例: /Volumes/Music', lib: 'ライブラリ', upd: '更新', updating: '更新中…', stop: '停止', loading: '読み込み中…', home: '自宅のコンピュータで Analog Play を実行すると使えます。', connect: '接続', close: '閉じる' },
  zh: { set: '设置', gen: '通用', lang: '语言', src: '音源', snd: '声音', fx: '音效', lv: ['关', '小', '中', '大'],
    con: '已连接', ncon: '未连接', unav: '不可用', roonHelp: '请在 Roon 的 设置 → 扩展 中启用此应用。',
    mf: '音乐文件夹', f1: ' 个文件夹', fN: ' 个文件夹', none: '无', manage: '管理', done: '完成', add: '添加', remove: '移除', rmTip: '仅从音乐库移除（文件保留）',
    path: '文件夹路径，例如 /Volumes/Music', lib: '音乐库', upd: '更新', updating: '更新中…', stop: '停止', loading: '加载中…', home: '在家中电脑上运行 Analog Play 后可用。', connect: '连接', close: '关闭' },
  es: { set: 'Ajustes', gen: 'General', lang: 'Idioma', src: 'Fuentes', snd: 'Sonido', fx: 'Efectos', lv: ['No', 'Bajo', 'Medio', 'Alto'],
    con: 'Conectado', ncon: 'No conectado', unav: 'No disponible', roonHelp: 'En Roon, abre Ajustes → Extensiones y activa esta app.',
    mf: 'Carpetas de música', f1: ' carpeta', fN: ' carpetas', none: 'Ninguna', manage: 'Gestionar', done: 'Listo', add: 'Añadir', remove: 'Quitar', rmTip: 'Quitar de la biblioteca (los archivos se conservan)',
    path: 'Ruta de la carpeta, p. ej. /Volumes/Music', lib: 'Biblioteca', upd: 'Actualizar', updating: 'Actualizando…', stop: 'Parar', loading: 'Cargando…', home: 'Disponible cuando Analog Play se ejecuta en el ordenador de casa.', connect: 'Conectar', close: 'Cerrar' }
};
/* 처음엔 브라우저 언어를 따라감, 없으면 영어 */
export const apLang = () => { const v = localStorage.getItem('apLang'); if (T[v]) return v; const b = (navigator.language || 'en').slice(0, 2); return T[b] ? b : 'en'; };
window.__apLang = apLang;

if (Q.get('mini') !== '1') {
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const post = (u, b) => fetch(O + u, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b || {}) }).then((r) => r.json().then((d) => (r.ok ? d : Promise.reject(new Error(d.error || 'Error')))));
  const t = () => T[apLang()];

  const btn = document.createElement('button'); btn.type = 'button'; btn.id = 'stbtn'; btn.className = 'stbtn';
  btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';
  const pn = document.createElement('div'); pn.id = 'st'; pn.className = 'st';
  document.body.append(btn, pn);
  const label = () => { btn.setAttribute('aria-label', t().set); btn.title = t().set; }; label();

  let st = null, err = '', msg = '', timer = 0, rmP = '', fOpen = false; /* rmP: 지울 폴더 — 두 번 눌러야 빠짐(팝업 대신) */
  const lv = () => { const v = localStorage.getItem('apSfx'); return v === null || !(+v >= 0 && +v <= 3) ? 2 : +v; };

  const general = () => '<section><h3>' + t().gen + '</h3><div class="st-row"><span>' + t().lang + '</span><select class="st-sel" aria-label="Language">'
    + LANGS.map(([k, n]) => '<option value="' + k + '"' + (k === apLang() ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></div></section>';

  const sound = () => '<section><h3>' + t().snd + '</h3><div class="st-row"><span>' + t().fx + '</span><div class="st-seg">'
    + t().lv.map((x, i) => '<button data-sfx="' + i + '"' + (i === lv() ? ' class="on"' : '') + '>' + x + '</button>').join('') + '</div></div></section>';

  const library = () => { const L = t();
    const sec = (body) => '<section' + (err ? ' class="st-off"' : '') + '><h3>' + L.src + '</h3>' + body + '</section>';
    if (err) return sec('<p class="st-note">' + L.home + '</p>'
      + '<div class="st-row"><span>Roon</span><button class="st-b" disabled>' + L.connect + '</button></div><div class="st-row"><span>' + L.mf + '</span><button class="st-b" disabled>' + L.add + '</button></div>');
    if (!st) return sec('<p class="st-note">' + L.loading + '</p>');
    const r = st.roon || {}, sc = st.scan || {}, fs = st.folders || [], on = r.state === 'paired';
    return sec('<div class="st-row"><span>Roon</span><i>' + (on ? L.con : r.state === 'unavailable' ? L.unav : L.ncon) + '</i></div>'
      + (on ? '' : '<p class="st-note">' + L.roonHelp + '</p>')
      + '<div class="st-row"><span>' + L.mf + '</span><span class="st-r"><i>' + (fs.length ? fs.length + (fs.length > 1 ? L.fN : L.f1) : L.none) + '</i><button class="st-b" data-act="fold">' + (fOpen ? L.done : fs.length ? L.manage : L.add) + '</button></span></div>'
      + (fOpen ? '<div class="st-fl">' + fs.map((f) => '<div class="st-f"><span>' + esc(f.path) + '</span>' + (rmP === f.path ? '<button class="st-b" data-rm="' + esc(f.path) + '">' + L.remove + '</button>' : '<button data-rm="' + esc(f.path) + '" aria-label="' + L.remove + '" title="' + L.rmTip + '">×</button>') + '</div>').join('')
        + '<form class="st-add"><input name="p" placeholder="' + L.path + '" autocomplete="off" spellcheck="false"><button class="st-b">' + L.add + '</button></form></div>' : '')
      + '<div class="st-row"><span>' + L.lib + '</span><span class="st-r"><i>' + (sc.running || r.building ? L.updating : '') + '</i>' + (sc.running ? '<button class="st-b" data-act="stop">' + L.stop + '</button>' : '<button class="st-b" data-act="scan">' + L.upd + '</button>') + '</span></div>'
      + (msg ? '<p class="st-note">' + esc(msg) + '</p>' : ''));
  };

  const draw = () => { const y = pn.querySelector('.st-body') ? pn.querySelector('.st-body').scrollTop : 0; const f = pn.querySelector('.st-add input'), fv = f ? f.value : '', ff = f && document.activeElement === f;
    pn.innerHTML = '<div class="st-top"><b>' + t().set + '</b><button class="st-x" aria-label="' + t().close + '"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div class="st-body">' + general() + library() + sound() + '</div>';
    pn.querySelector('.st-body').scrollTop = y; const g = pn.querySelector('.st-add input'); if (g) { g.value = fv; if (ff) g.focus(); } };

  const load = () => fetch(O + '/api/state', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : Promise.reject())).then((d) => { st = d; err = ''; }).catch(() => { err = 'off'; })
    .then(() => { draw(); clearTimeout(timer); if (pn.classList.contains('open') && !err) timer = setTimeout(load, st && (st.scan.running || st.roon.building) ? 1500 : 6000); });
  const open = () => { pn.classList.add('open'); html.classList.add('st-open'); msg = ''; rmP = ''; fOpen = false; draw(); load(); };
  const close = () => { pn.classList.remove('open'); html.classList.remove('st-open'); clearTimeout(timer); };
  const act = (p) => p.then(() => { msg = ''; }).catch((e) => { msg = e.message; }).then(load);

  btn.addEventListener('click', () => (pn.classList.contains('open') ? close() : open()));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && pn.classList.contains('open')) close(); });
  pn.addEventListener('change', (e) => { if (!e.target.classList.contains('st-sel')) return; localStorage.setItem('apLang', e.target.value); html.lang = e.target.value; label(); draw(); dispatchEvent(new CustomEvent('aplang', { detail: e.target.value })); });
  pn.addEventListener('click', (e) => {
    if (e.target.closest('.st-x')) return close();
    const s = e.target.closest('[data-sfx]'); if (s) { localStorage.setItem('apSfx', s.dataset.sfx); draw(); return; }
    const rm = e.target.closest('[data-rm]'); if (rm) { if (rmP === rm.dataset.rm) { rmP = ''; act(post('/api/folders', { remove: rm.dataset.rm })); } else { rmP = rm.dataset.rm; draw(); } return; }
    const a = e.target.closest('[data-act]'); if (!a || a.disabled) return;
    if (a.dataset.act === 'fold') { fOpen = !fOpen; rmP = ''; draw(); return; }
    if (a.dataset.act === 'scan') act(Promise.all([post('/api/scan'), st && st.roon && st.roon.state === 'paired' ? post('/api/roon/refresh').catch(() => {}) : null])); /* Update = 폴더 다시 읽기 + Roon 목록 새로 */
    else if (a.dataset.act === 'stop') act(post('/api/scan', { stop: true }));
  });
  pn.addEventListener('submit', (e) => { e.preventDefault(); const v = e.target.p.value.trim(); if (!v) return; act(post('/api/folders', { add: v }).then(() => { e.target.p.value = ''; })); });
}
