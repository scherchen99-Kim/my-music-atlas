/* 설정 창 (형 2026-12-04): 최대한 단순하게. 칸은 셋 — General(언어) / Sources(Roon · 음악 폴더 따로 한 챕터) / Sound
   범용 메뉴: 누구 것이든 같은 모양 — 기기 이름·폴더 경로·앨범 수 같은 개인 정보는 기본 화면에 안 보임. 폴더 목록은 Manage를 눌러야 펼침
   언어 (형 2026-12-04: 해외 사람도 쓰게): 값은 localStorage apLang, 바뀌면 window 'aplang' 이벤트 — 나머지 화면 글자는 다음 단계에서 이 값을 따라감 */
const Q = new URLSearchParams(location.search), O = location.origin;
const html = document.documentElement;

const LANGS = [['en', 'English'], ['ko', '한국어'], ['ja', '日本語'], ['zh', '中文'], ['es', 'Español']];
const T = {
  en: { devR: "Roon albums play in the Roon zone you choose under Roon.", zoneNh: "Roon and Local albums play in this zone.", pick: "Choose a zone. Nothing plays until you do.", out: "Output", rDev: "This device", rRoon: "Roon", dmac: "Demo albums play on this Mac. To use an external DAC, connect it by USB and choose it in System Settings › Sound › Output.", dwin: "Demo albums play on this PC. To use an external DAC, connect it by USB and choose it in Settings › System › Sound › Output.", dios: "Demo albums play on this iPhone. To use an external DAC, connect it to the USB-C or Lightning port, or choose AirPlay in Control Center.", dand: "Demo albums play on this phone. To use an external DAC, connect it to the USB-C port.", rIntro: "Play Roon albums on any Roon zone, such as a DAC in another room.", s1: "1. Install the Roon extension on the computer that runs Roon.", s1m: "1. On the computer that runs Roon, open this page and install the Roon extension. This phone finds it on the same home network.", macA: "Mac (Apple silicon)", macI: "Mac (Intel)", win: "Windows", blk: "If it is blocked — Mac: System Settings › Privacy & Security › Open Anyway. Windows: More info › Run anyway.", s2: "2. In Roon, open Settings › Extensions and enable “{x}”.", s3: "3. Press Check again, then choose a zone.", look: "Looking for Roon…", nf: "Roon extension not found.", again: "Check again", zone: "Zone", zoneN: "Roon albums play in this zone.", set: 'Settings', gen: 'General', lang: 'Language', src: 'Sources', snd: 'Sound', fx: 'Effects', lv: ['Off', 'Low', 'Mid', 'High'],
    con: 'Connected', ncon: 'Not connected', unav: 'Unavailable', roonHelp: 'In Roon, open Settings → Extensions and enable this app.',
    mf: 'Music folders', f1: ' folder', fN: ' folders', none: 'None', manage: 'Manage', done: 'Done', add: 'Add', remove: 'Remove', rmTip: 'Remove from library (files stay)',
    path: 'Folder path, e.g. /Volumes/Music', lib: 'Library', upd: 'Update', updating: 'Updating…', stop: 'Stop', loading: 'Loading…', home: 'Available when Analog Play runs on your home computer.', connect: 'Connect', close: 'Close' },
  ko: { devR: "Roon 앨범은 Roon에서 고른 존에서 재생됩니다.", zoneNh: "Roon·Local 앨범은 이 존에서 재생됩니다.", pick: "존을 고르세요. 고르기 전에는 재생되지 않습니다.", out: "출력", rDev: "이 기기", rRoon: "Roon", dmac: "데모 앨범은 이 Mac에서 재생됩니다. 외부 DAC를 쓰려면 USB로 연결한 뒤 시스템 설정 › 사운드 › 출력에서 고르세요.", dwin: "데모 앨범은 이 PC에서 재생됩니다. 외부 DAC를 쓰려면 USB로 연결한 뒤 설정 › 시스템 › 소리 › 출력에서 고르세요.", dios: "데모 앨범은 이 iPhone에서 재생됩니다. 외부 DAC를 쓰려면 USB-C·라이트닝 단자에 연결하거나, 제어 센터에서 AirPlay를 고르세요.", dand: "데모 앨범은 이 휴대폰에서 재생됩니다. 외부 DAC를 쓰려면 USB-C 단자에 연결하세요.", rIntro: "Roon 앨범을 Roon 존으로 재생합니다. 다른 방의 DAC도 됩니다.", s1: "1. Roon이 실행되는 컴퓨터에 Roon 확장 프로그램을 설치하세요.", s1m: "1. Roon이 실행되는 컴퓨터에서 이 페이지를 열고 Roon 확장 프로그램을 설치하세요. 같은 집 네트워크면 이 휴대폰이 찾습니다.", macA: "Mac (Apple 실리콘)", macI: "Mac (Intel)", win: "Windows", blk: "막히면 — Mac: 시스템 설정 › 개인정보 보호 및 보안 › 그래도 열기. Windows: 추가 정보 › 실행.", s2: "2. Roon에서 설정 › 확장 프로그램을 열고 “{x}”를 켜세요.", s3: "3. 다시 찾기를 누른 뒤 존을 고르세요.", look: "Roon 찾는 중…", nf: "Roon 확장 프로그램을 찾지 못했습니다.", again: "다시 찾기", zone: "존", zoneN: "Roon 앨범은 이 존에서 재생됩니다.", set: '설정', gen: '일반', lang: '언어', src: '음악 소스', snd: '소리', fx: '효과음', lv: ['끔', '작게', '보통', '크게'],
    con: '연결됨', ncon: '연결 안 됨', unav: '사용 불가', roonHelp: 'Roon에서 설정 → 확장 프로그램으로 가서 이 앱을 켜 주세요.',
    mf: '음악 폴더', f1: '개 폴더', fN: '개 폴더', none: '없음', manage: '관리', done: '완료', add: '추가', remove: '빼기', rmTip: '목록에서만 빠지고 파일은 그대로',
    path: '폴더 경로 예: /Volumes/Music', lib: '라이브러리', upd: '새로 읽기', updating: '읽는 중…', stop: '멈춤', loading: '불러오는 중…', home: '집 컴퓨터에서 Analog Play를 실행하면 쓸 수 있습니다.', connect: '연결', close: '닫기' },
  ja: { devR: "Roon のアルバムは Roon で選んだゾーンで再生されます。", zoneNh: "Roon と Local のアルバムはこのゾーンで再生されます。", pick: "ゾーンを選んでください。選ぶまで再生されません。", out: "出力", rDev: "このデバイス", rRoon: "Roon", dmac: "デモアルバムはこの Mac で再生されます。外部 DAC を使うには USB で接続し、システム設定 › サウンド › 出力 で選んでください。", dwin: "デモアルバムはこの PC で再生されます。外部 DAC を使うには USB で接続し、設定 › システム › サウンド › 出力 で選んでください。", dios: "デモアルバムはこの iPhone で再生されます。外部 DAC を使うには USB-C／Lightning 端子に接続するか、コントロールセンターで AirPlay を選んでください。", dand: "デモアルバムはこのスマートフォンで再生されます。外部 DAC を使うには USB-C 端子に接続してください。", rIntro: "Roon のアルバムを Roon ゾーンで再生します。別の部屋の DAC も使えます。", s1: "1. Roon が動いているコンピュータに Roon エクステンションをインストールしてください。", s1m: "1. Roon が動いているコンピュータでこのページを開き、Roon エクステンションをインストールしてください。同じ家のネットワークならこのスマートフォンから見つかります。", macA: "Mac (Apple シリコン)", macI: "Mac (Intel)", win: "Windows", blk: "ブロックされた場合 — Mac: システム設定 › プライバシーとセキュリティ › このまま開く。Windows: 詳細情報 › 実行。", s2: "2. Roon の 設定 › エクステンション で「{x}」を有効にしてください。", s3: "3. 再確認 を押して、ゾーンを選んでください。", look: "Roon を探しています…", nf: "Roon エクステンションが見つかりません。", again: "再確認", zone: "ゾーン", zoneN: "Roon のアルバムはこのゾーンで再生されます。", set: '設定', gen: '一般', lang: '言語', src: 'ソース', snd: 'サウンド', fx: '効果音', lv: ['オフ', '小', '中', '大'],
    con: '接続済み', ncon: '未接続', unav: '利用不可', roonHelp: 'Roon の 設定 → エクステンション でこのアプリを有効にしてください。',
    mf: '音楽フォルダ', f1: ' フォルダ', fN: ' フォルダ', none: 'なし', manage: '管理', done: '完了', add: '追加', remove: '削除', rmTip: 'ライブラリから外すだけ（ファイルは残ります）',
    path: 'フォルダのパス 例: /Volumes/Music', lib: 'ライブラリ', upd: '更新', updating: '更新中…', stop: '停止', loading: '読み込み中…', home: '自宅のコンピュータで Analog Play を実行すると使えます。', connect: '接続', close: '閉じる' },
  zh: { devR: "Roon 专辑在 Roon 中选择的区域播放。", zoneNh: "Roon 和 Local 专辑在此区域播放。", pick: "请选择区域。选择之前不会播放。", out: "输出", rDev: "本设备", rRoon: "Roon", dmac: "演示专辑在这台 Mac 上播放。要使用外置 DAC，请用 USB 连接，并在 系统设置 › 声音 › 输出 中选择。", dwin: "演示专辑在这台电脑上播放。要使用外置 DAC，请用 USB 连接，并在 设置 › 系统 › 声音 › 输出 中选择。", dios: "演示专辑在这台 iPhone 上播放。要使用外置 DAC，请连接到 USB-C 或闪电接口，或在控制中心选择 AirPlay。", dand: "演示专辑在这部手机上播放。要使用外置 DAC，请连接到 USB-C 接口。", rIntro: "在任意 Roon 区域播放 Roon 专辑，包括其他房间的 DAC。", s1: "1. 在运行 Roon 的电脑上安装 Roon 扩展。", s1m: "1. 在运行 Roon 的电脑上打开此页面并安装 Roon 扩展。在同一家庭网络中，这部手机即可找到它。", macA: "Mac (Apple 芯片)", macI: "Mac (Intel)", win: "Windows", blk: "如被阻止 — Mac：系统设置 › 隐私与安全性 › 仍要打开。Windows：更多信息 › 仍要运行。", s2: "2. 在 Roon 的 设置 › 扩展 中启用“{x}”。", s3: "3. 点击 重新查找，然后选择区域。", look: "正在查找 Roon…", nf: "未找到 Roon 扩展。", again: "重新查找", zone: "区域", zoneN: "Roon 专辑在此区域播放。", set: '设置', gen: '通用', lang: '语言', src: '音源', snd: '声音', fx: '音效', lv: ['关', '小', '中', '大'],
    con: '已连接', ncon: '未连接', unav: '不可用', roonHelp: '请在 Roon 的 设置 → 扩展 中启用此应用。',
    mf: '音乐文件夹', f1: ' 个文件夹', fN: ' 个文件夹', none: '无', manage: '管理', done: '完成', add: '添加', remove: '移除', rmTip: '仅从音乐库移除（文件保留）',
    path: '文件夹路径，例如 /Volumes/Music', lib: '音乐库', upd: '更新', updating: '更新中…', stop: '停止', loading: '加载中…', home: '在家中电脑上运行 Analog Play 后可用。', connect: '连接', close: '关闭' },
  es: { devR: "Los álbumes de Roon suenan en la zona que elijas en Roon.", zoneNh: "Los álbumes de Roon y Local suenan en esta zona.", pick: "Elige una zona. No se reproduce nada hasta que la elijas.", out: "Salida", rDev: "Este dispositivo", rRoon: "Roon", dmac: "Los álbumes demo suenan en este Mac. Para usar un DAC externo, conéctalo por USB y elígelo en Ajustes del Sistema › Sonido › Salida.", dwin: "Los álbumes demo suenan en este PC. Para usar un DAC externo, conéctalo por USB y elígelo en Configuración › Sistema › Sonido › Salida.", dios: "Los álbumes demo suenan en este iPhone. Para usar un DAC externo, conéctalo al puerto USB-C o Lightning, o elige AirPlay en el Centro de control.", dand: "Los álbumes demo suenan en este teléfono. Para usar un DAC externo, conéctalo al puerto USB-C.", rIntro: "Reproduce álbumes de Roon en cualquier zona de Roon, como un DAC en otra habitación.", s1: "1. Instala la extensión de Roon en el ordenador donde se ejecuta Roon.", s1m: "1. En el ordenador donde se ejecuta Roon, abre esta página e instala la extensión de Roon. Este teléfono la encuentra en la misma red de casa.", macA: "Mac (Apple silicon)", macI: "Mac (Intel)", win: "Windows", blk: "Si se bloquea — Mac: Ajustes del Sistema › Privacidad y seguridad › Abrir igualmente. Windows: Más información › Ejecutar de todas formas.", s2: "2. En Roon, abre Ajustes › Extensiones y activa «{x}».", s3: "3. Pulsa Buscar de nuevo y elige una zona.", look: "Buscando Roon…", nf: "No se encontró la extensión de Roon.", again: "Buscar de nuevo", zone: "Zona", zoneN: "Los álbumes de Roon suenan en esta zona.", set: 'Ajustes', gen: 'General', lang: 'Idioma', src: 'Fuentes', snd: 'Sonido', fx: 'Efectos', lv: ['No', 'Bajo', 'Medio', 'Alto'],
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

  /* 모양 (형 2026-12-05: 버튼 크기·정렬·중요도 구획): 칸마다 제목 + 테두리 상자 안 줄들, 오른쪽 조작은 높이 34로 통일, 설명은 상자 아래 한 줄. 순서 = 하는 차례(음악 소스 → 출력 → 소리 → 일반, 형 2026-12-05: 음악 불러오기를 먼저 정하고 출력) */
  const G = (rows) => '<div class="st-g">' + rows + '</div>', R = (l, r) => '<div class="st-row"><span>' + l + '</span>' + r + '</div>';
  const N = (x) => '<p class="st-note">' + x + '</p>', P = (x) => '<p class="st-p">' + x + '</p>', SEC = (h, b) => '<section><h3>' + h + '</h3>' + b + '</section>';
  const STEP = (x) => { const m = String(x).match(/^(\d)\.\s*([\s\S]*)$/); return '<div class="st-stp"><b>' + (m ? m[1] : '') + '</b><span>' + (m ? m[2] : x) + '</span></div>'; };

  const general = () => SEC(t().gen, G(R(t().lang, '<select class="st-sel" aria-label="Language">' + LANGS.map(([k, n]) => '<option value="' + k + '"' + (k === apLang() ? ' selected' : '') + '>' + n + '</option>').join('') + '</select>')));

  const sound = () => SEC(t().snd, G(R(t().fx, '<div class="st-seg">' + t().lv.map((x, i) => '<button data-sfx="' + i + '"' + (i === lv() ? ' class="on"' : '') + '>' + x + '</button>').join('') + '</div>')));

  /* 출력 (형 2026-12-05): 일반 사용자용 두 갈래 — [이 기기 | Roon] 단추.
     이 기기 = 그 기기 출력 그대로(외부 DAC는 기기 설정에서), Roon = 확장 프로그램 받기 → Roon에서 켜기 → 존 고르기.
     Roon 연결은: 집 컴퓨터에서 돌 때 = 이 서버(/rl), 공개 주소 = Analog Play Connect(127.0.0.1:8796, 휴대폰은 전용 중계소) — conn.js */
  const MOB = /iPhone|iPad|iPod|Android/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const OS = MOB ? (/Android/.test(navigator.userAgent) ? 'and' : 'ios') : /Win/.test(navigator.platform) ? 'win' : 'mac';
  const DL = 'https://github.com/scherchen99-Kim/analog-play-connect/releases/latest/download/AnalogPlayConnect-'; /* 독립 저장소 (형 2026-12-05) */
  const route = () => (localStorage.getItem('apOut') === 'roon' ? 'roon' : 'dev');
  let rc = null, rcBusy = false;
  const rcFind = async () => { rcBusy = true; draw(); /* 집 컴퓨터 = 이 서버 /rl, 공개 주소 = Analog Play Connect (conn.js) */
    const st = (b) => fetch(b + '/status', { cache: 'no-store' }).then((x) => x.json()).then((d) => (d && 'connected' in d ? { base: b, on: !!d.connected, zone: ('saved' in d ? d.saved : d.zone) || '', zones: (d.zones || []).map((z) => z.name), x: window.apHome ? 'Album Library' : 'Analog Play' } : null)).catch(() => null);
    const b = window.apHome ? O + '/rl' : await window.apConnFind();
    rc = b ? await st(b) : null; rcBusy = false; draw(); };
  const setZone = (v) => { if (!rc || !v) return; const u = rc.base + '/zone', b = { zone: v, transfer: false }; /* 다음 재생부터 — 듣던 곡은 옮기지 않음 */
    fetch(u, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }).then(() => { rc.zone = v; }).catch(() => {}).then(draw); };
  const output = () => { const L = t(), r = route();
    const seg = '<div class="st-seg st-route"><button data-out="dev"' + (r === 'dev' ? ' class="on"' : '') + '>' + L.rDev + '</button><button data-out="roon"' + (r === 'roon' ? ' class="on"' : '') + '>' + L.rRoon + '</button></div>';
    if (r === 'dev') return SEC(L.out, seg + G(P(L['d' + OS])) + N(L.devR));
    if (rcBusy) return SEC(L.out, seg + G(P(L.look)));
    if (rc && rc.on && rc.zones.length) return SEC(L.out, seg + G(R('Roon', '<i>' + L.con + '</i>') + R(L.zone, '<select class="st-sel st-zone" aria-label="' + L.zone + '">' + (rc.zones.includes(rc.zone) ? '' : '<option value="" selected>—</option>')
      + rc.zones.map((z) => '<option value="' + esc(z) + '"' + (z === rc.zone ? ' selected' : '') + '>' + esc(z) + '</option>').join('') + '</select>')) + N(!rc.zones.includes(rc.zone) ? L.pick : window.apHome ? L.zoneNh : L.zoneN));
    const x = rc ? rc.x : 'Analog Play', dl = !rc && !MOB;
    return SEC(L.out, seg + G(R('Roon', '<span class="st-r"><i>' + L.ncon + '</i><button class="st-b" data-act="rc">' + L.again + '</button></span>') + P(L.rIntro)
      + (rc ? '' : STEP(MOB ? L.s1m : L.s1) + (dl ? '<div class="st-dl"><a class="st-b" href="' + DL + 'Mac-AppleSilicon.dmg">' + L.macA + '</a><a class="st-b" href="' + DL + 'Mac-Intel.dmg">' + L.macI + '</a><a class="st-b" href="' + DL + 'Windows.exe">' + L.win + '</a></div>' : ''))
      + STEP(L.s2.replace('{x}', x)) + STEP(L.s3)) + (dl ? N(L.blk) : '')); };

  const library = () => { const L = t(); /* Roon 연결 상태는 출력 칸에만 (겹치지 않게) */
    if (err) return ''; /* 공개 주소(집 컴퓨터 서버 없음): 음악 소스 칸은 숨김 */
    if (!st) return SEC(L.src, G(P(L.loading)));
    const r = st.roon || {}, sc = st.scan || {}, fs = st.folders || [];
    return SEC(L.src, G(R(L.mf, '<span class="st-r"><i>' + (fs.length ? fs.length + (fs.length > 1 ? L.fN : L.f1) : L.none) + '</i><button class="st-b" data-act="fold">' + (fOpen ? L.done : fs.length ? L.manage : L.add) + '</button></span>')
      + (fOpen ? '<div class="st-fl">' + fs.map((f) => '<div class="st-f"><span>' + esc(f.path) + '</span>' + (rmP === f.path ? '<button class="st-b" data-rm="' + esc(f.path) + '">' + L.remove + '</button>' : '<button data-rm="' + esc(f.path) + '" aria-label="' + L.remove + '" title="' + L.rmTip + '">×</button>') + '</div>').join('')
        + '<form class="st-add"><input name="p" placeholder="' + L.path + '" autocomplete="off" spellcheck="false"><button class="st-b">' + L.add + '</button></form></div>' : '')
      + R(L.lib, '<span class="st-r"><i>' + (sc.running || r.building ? L.updating : '') + '</i>' + (sc.running ? '<button class="st-b" data-act="stop">' + L.stop + '</button>' : '<button class="st-b" data-act="scan">' + L.upd + '</button>') + '</span>'))
      + (msg ? N(esc(msg)) : ''));
  };

  const draw = () => { const y = pn.querySelector('.st-body') ? pn.querySelector('.st-body').scrollTop : 0; const f = pn.querySelector('.st-add input'), fv = f ? f.value : '', ff = f && document.activeElement === f;
    pn.innerHTML = '<div class="st-top"><b>' + t().set + '</b><button class="st-x" aria-label="' + t().close + '"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div class="st-body">' + library() + output() + sound() + general() + '</div>';
    pn.querySelector('.st-body').scrollTop = y; const g = pn.querySelector('.st-add input'); if (g) { g.value = fv; if (ff) g.focus(); } };

  const load = () => fetch(O + '/api/state', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : Promise.reject())).then((d) => { st = d; err = ''; }).catch(() => { err = 'off'; })
    .then(() => { draw(); clearTimeout(timer); if (pn.classList.contains('open') && !err) timer = setTimeout(load, st && (st.scan.running || st.roon.building) ? 1500 : 6000); });
  const open = () => { pn.classList.add('open'); html.classList.add('st-open'); msg = ''; rmP = ''; fOpen = false; draw(); load(); if (route() === 'roon') rcFind(); };
  const close = () => { pn.classList.remove('open'); html.classList.remove('st-open'); clearTimeout(timer); };
  const act = (p) => p.then(() => { msg = ''; }).catch((e) => { msg = e.message; }).then(load);

  btn.addEventListener('click', () => (pn.classList.contains('open') ? close() : open()));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && pn.classList.contains('open')) close(); });
  pn.addEventListener('change', (e) => { if (e.target.classList.contains('st-zone')) return setZone(e.target.value); if (!e.target.classList.contains('st-sel')) return; localStorage.setItem('apLang', e.target.value); html.lang = e.target.value; label(); draw(); dispatchEvent(new CustomEvent('aplang', { detail: e.target.value })); });
  pn.addEventListener('click', (e) => {
    if (e.target.closest('.st-x')) return close();
    const ob = e.target.closest('[data-out]'); if (ob) { localStorage.setItem('apOut', ob.dataset.out); if (ob.dataset.out === 'roon') rcFind(); else draw(); return; }
    const s = e.target.closest('[data-sfx]'); if (s) { localStorage.setItem('apSfx', s.dataset.sfx); draw(); return; }
    const rm = e.target.closest('[data-rm]'); if (rm) { if (rmP === rm.dataset.rm) { rmP = ''; act(post('/api/folders', { remove: rm.dataset.rm })); } else { rmP = rm.dataset.rm; draw(); } return; }
    const a = e.target.closest('[data-act]'); if (!a || a.disabled) return;
    if (a.dataset.act === 'rc') { rcFind(); return; }
    if (a.dataset.act === 'fold') { fOpen = !fOpen; rmP = ''; draw(); return; }
    if (a.dataset.act === 'scan') act(Promise.all([post('/api/scan'), st && st.roon && st.roon.state === 'paired' ? post('/api/roon/refresh').catch(() => {}) : null])); /* Update = 폴더 다시 읽기 + Roon 목록 새로 */
    else if (a.dataset.act === 'stop') act(post('/api/scan', { stop: true }));
  });
  pn.addEventListener('submit', (e) => { e.preventDefault(); const v = e.target.p.value.trim(); if (!v) return; act(post('/api/folders', { add: v }).then(() => { e.target.p.value = ''; })); });
}
