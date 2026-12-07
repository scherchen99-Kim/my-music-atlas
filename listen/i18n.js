/* 화면 글자 번역 (형 2026-12-04: 해외 사람도 쓰게 — 설정 창 Language를 감상실 전체가 따라감)
   방법: 영어 원문과 똑같은 글자(글자·title·aria-label·placeholder·data-lab)만 사전대로 바꿈 → 음반 이름·연주자는 사전에 없으니 그대로.
   기기·보기 단추(LP, CD, FREE, ILLUST …)는 기기 표기처럼 영어 그대로 둠. 새로 생기는 글자는 MutationObserver로 따라 바꿈 */
const L = ['ko', 'ja', 'zh', 'es'];
/* 원문: [한국어, 日本語, 中文, Español] */
const D = {
  /* 상태·정보 */
  'STOPPED': ['정지', '停止中', '已停止', 'DETENIDO'],
  'PAUSED': ['일시정지', '一時停止', '已暂停', 'EN PAUSA'],
  'NOW PLAYING': ['지금 재생 중', '再生中', '正在播放', 'REPRODUCIENDO'],
  'LISTENING ROOM': ['감상실', 'リスニングルーム', '聆听室', 'SALA DE ESCUCHA'],
  'Nothing playing': ['재생 중인 곡 없음', '再生していません', '没有正在播放', 'Nada en reproducción'],
  'Listen on Vinyl ›': ['LP로 듣기 ›', 'レコードで聴く ›', '用黑胶聆听 ›', 'Escuchar en vinilo ›'],
  'Credits': ['출처', 'クレジット', '版权信息', 'Créditos'],
  'Demo albums can’t play through Roon. Playing on this device.': ['데모 앨범은 Roon으로 보낼 수 없어 이 기기에서 재생합니다.', 'デモアルバムは Roon では再生できないため、このデバイスで再生します。', '演示专辑无法通过 Roon 播放，将在本设备上播放。', 'Los álbumes demo no pueden sonar por Roon. Suenan en este dispositivo.'],
  'Analog Play Connect not found. Playing on this device.': ['Analog Play Connect를 찾지 못해 이 기기에서 재생합니다.', 'Analog Play Connect が見つからないため、このデバイスで再生します。', '未找到 Analog Play Connect，将在本设备上播放。', 'No se encontró Analog Play Connect. Suena en este dispositivo.'],
  'Rotate your phone': ['휴대폰을 돌려 주세요', 'スマートフォンを回転してください', '请旋转手机', 'Gira tu teléfono'],
  'My Videos': ['내 영상', 'マイビデオ', '我的视频', 'Mis vídeos'],
  'My Videos · Your files': ['내 영상 · 내 파일', 'マイビデオ · 自分のファイル', '我的视频 · 你的文件', 'Mis vídeos · Tus archivos'],
  'Your files': ['내 파일', '自分のファイル', '你的文件', 'Tus archivos'],
  'Play': ['재생', '再生', '播放', 'Reproducir'],
  'Choose videos': ['영상 고르기', 'ビデオを選ぶ', '选择视频', 'Elegir vídeos'],
  'Album cover label': ['앨범 표지 라벨', 'アルバムジャケットのレーベル', '专辑封面标签', 'Etiqueta con la portada'],
  'Vintage label · Black and silver': ['옛 라벨 · 검정과 은색', 'ヴィンテージレーベル · 黒と銀', '复古标签 · 黑与银', 'Etiqueta antigua · Negro y plata'],
  'Vintage label · Blue and gold': ['옛 라벨 · 파랑과 금색', 'ヴィンテージレーベル · 青と金', '复古标签 · 蓝与金', 'Etiqueta antigua · Azul y oro'],
  'Vintage label · Red': ['옛 라벨 · 빨강', 'ヴィンテージレーベル · 赤', '复古标签 · 红', 'Etiqueta antigua · Rojo'],
  'Label': ['라벨', 'レーベル', '标签', 'Etiqueta'],
  'Album cover': ['앨범 표지', 'アルバムジャケット', '专辑封面', 'Portada'],
  'Vintage labels': ['옛 라벨', 'ヴィンテージレーベル', '复古标签', 'Etiquetas antiguas'],
  'Black and silver': ['검정과 은색', '黒と銀', '黑与银', 'Negro y plata'],
  'Blue and gold': ['파랑과 금색', '青と金', '蓝与金', 'Azul y oro'],
  'Red': ['빨강', '赤', '红', 'Rojo'],
  'Album jacket on the floor': ['재킷을 바닥에', 'ジャケットを床に', '封套放在地上', 'Funda en el suelo'],
  'Record colour': ['판 색깔', 'レコードの色', '唱片颜色', 'Color del disco'],
  'Yellow': ['노랑', '黄', '黄色', 'Amarillo'],
  'More': ['더 보기', 'もっと見る', '更多', 'Más'],
  'Tuning': ['튜닝', 'チューニング', '调校', 'Ajustes'],
  'Dust cover': ['먼지 덮개', 'ダストカバー', '防尘罩', 'Tapa antipolvo'],
  'Swirl': ['소용돌이', 'スワール', '漩涡', 'Remolino'],
  'Spiral': ['나선', 'スパイラル', '螺旋', 'Espiral'],
  'Mimi': ['미미', 'ミミ', '咪咪', 'Mimi'],
  'Yellow band': ['노란 띠', '黄色い帯', '黄色带', 'Banda amarilla'],
  'Blue star': ['파란 별', '青い星', '蓝色星', 'Estrella azul'],
  'Red band': ['빨간 띠', '赤い帯', '红色带', 'Banda roja'],
  'Blue & red': ['파랑·빨강 줄', '青と赤の線', '蓝红线', 'Azul y rojo'],
  'Red ring': ['빨간 테', '赤い縁', '红色边', 'Aro rojo'],
  'Ear': ['귀 마크', '耳マーク', '耳朵标志', 'Oreja'],
  'Wings': ['날개', '翼', '翅膀', 'Alas'],
  'Quiet silver': ['조용한 은색', '静かな銀', '安静银色', 'Plata sobria'],
  'Disc print': ['디스크 인쇄', 'ディスク印刷', '碟面印刷', 'Impresión del disco'],
  'Silver': ['은색', 'シルバー', '银色', 'Plata'],
  'Gold': ['골드', 'ゴールド', '金色', 'Oro'],
  'Stabilizer': ['스테빌라이저', 'スタビライザー', '稳定器', 'Estabilizador'],
  'Brass': ['황동', '真鍮', '黄铜', 'Latón'],
  'Small magnetic': ['작은 자석형', '小型マグネット', '小型磁吸', 'Magnético pequeño'],
  'CD case': ['CD 케이스', 'CDケース', 'CD盒', 'Caja del CD'],
  'Jewel case': ['쥬얼케이스', 'ジュエルケース', '宝石盒', 'Caja jewel'],
  'Jewel case with obi': ['쥬얼케이스 + 띠', 'ジュエルケース + 帯', '宝石盒 + 侧标', 'Caja jewel con obi'],
  'Digipak': ['디지팩', 'デジパック', '纸盒', 'Digipak'],
  'Paper sleeve': ['종이 슬리브', '紙スリーブ', '纸套', 'Funda de papel'],
  'My photo': ['내 사진', 'マイフォト', '我的照片', 'Mi foto'],
  'Marble': ['마블', 'マーブル', '大理石纹', 'Mármol'],
  'Cartridge': ['카트리지', 'カートリッジ', '唱头', 'Cápsula'],
  'Standard': ['기본', '標準', '标准', 'Estándar'],
  'Black with brush': ['검정 · 솔', '黒 · ブラシ付き', '黑色 · 带刷', 'Negra con cepillo'],
  'Wood and gold': ['나무와 금색', '木と金', '木与金', 'Madera y oro'],
  'Save angle': ['이 각도 저장', 'この角度を保存', '保存此角度', 'Guardar ángulo'],
  'Tap the screen to choose videos': ['화면을 눌러 영상을 고르세요', '画面をタップしてビデオを選んでください', '轻点屏幕选择视频', 'Toca la pantalla para elegir vídeos'],
  'This video format can’t play here. Try MP4.': ['이 영상 형식은 여기서 재생되지 않습니다. MP4로 해 보세요.', 'この形式のビデオはここでは再生できません。MP4 をお試しください。', '此视频格式无法在这里播放，请试试 MP4。', 'Este formato de vídeo no se puede reproducir aquí. Prueba con MP4.'],
  'Tap the screen once': ['화면을 한 번 눌러 주세요', '画面を一度タップしてください', '请轻点屏幕一次', 'Toca la pantalla una vez'],
  'This browser does not support 3D (WebGL2).': ['이 브라우저는 3D(WebGL2)를 지원하지 않습니다.', 'このブラウザは 3D（WebGL2）に対応していません。', '此浏览器不支持 3D（WebGL2）。', 'Este navegador no admite 3D (WebGL2).'],
  'Playing on this iPhone: use the side buttons for volume. With Roon output, this knob works.': ['이 아이폰에서 재생 중: 볼륨은 옆 버튼으로 조절하세요. Roon으로 출력하면 이 손잡이로 조절됩니다.', 'この iPhone で再生中:音量は側面ボタンで調整します。Roon 出力ならこのつまみで調整できます。', '正在此 iPhone 上播放:请用侧边按钮调节音量。使用 Roon 输出时可用此旋钮调节。', 'Reproduciendo en este iPhone: usa los botones laterales para el volumen. Con salida Roon, este mando funciona.'],
  'With Roon output, this works. On this iPhone, use the side buttons.': ['Roon으로 출력하면 이걸로 조절됩니다. 이 아이폰에서는 옆 버튼을 쓰세요.', 'Roon 出力ならこれで調整できます。この iPhone では側面ボタンを使います。', '使用 Roon 输出时可用此调节。在此 iPhone 上请用侧边按钮。', 'Con salida Roon, esto funciona. En este iPhone, usa los botones laterales.'],
  'Streaming albums play only through Roon.': ['스트리밍 앨범은 Roon으로만 재생됩니다.', 'ストリーミングのアルバムは Roon でのみ再生されます。', '流媒体专辑只能通过 Roon 播放。', 'Los álbumes en streaming solo se reproducen a través de Roon.'],
  'Folder albums play through Analog Play Connect.': ['폴더 앨범은 Analog Play Connect로 재생됩니다.', 'フォルダのアルバムは Analog Play Connect で再生されます。', '文件夹专辑通过 Analog Play Connect 播放。', 'Los álbumes de carpetas se reproducen a través de Analog Play Connect.'],
  'Plays on': ['재생 위치', '再生先', '播放位置', 'Suena en'],
  'Choose where to play under DAC · Roon.': ['DAC · Roon에서 재생할 곳을 고르세요.', 'DAC · Roon で再生先を選んでください。', '请在 DAC · Roon 中选择播放位置。', 'Elige dónde reproducir en DAC · Roon.'],
  'Apple Music is coming soon.': ['Apple Music은 준비 중입니다.', 'Apple Music は準備中です。', 'Apple Music 即将推出。', 'Apple Music llegará pronto.'],
  'On iPhone, use the side buttons for volume': ['아이폰에서는 옆 버튼으로 볼륨을 조절하세요', 'iPhone では側面ボタンで音量を調整します', '在 iPhone 上请用侧边按钮调节音量', 'En iPhone, usa los botones laterales para el volumen'],
  'Load an album with the 3D button in album details': ['앨범 정보의 3D 버튼으로 앨범을 올려 주세요', 'アルバム詳細の 3D ボタンでアルバムを読み込んでください', '请在专辑详情中用 3D 按钮载入专辑', 'Carga un álbum con el botón 3D en los detalles del álbum'],
  'Slide VOLUME or pick a station': ['VOLUME을 밀거나 방송국을 고르세요', 'VOLUME を動かすか局を選んでください', '推动 VOLUME 或选择电台', 'Desliza VOLUME o elige una emisora'],
  'Press the red button or pick a channel': ['빨간 버튼을 누르거나 채널을 고르세요', '赤いボタンを押すかチャンネルを選んでください', '按红色按钮或选择频道', 'Pulsa el botón rojo o elige un canal'],
  'This channel is not available now': ['지금은 이 채널을 볼 수 없습니다', '現在このチャンネルは利用できません', '此频道暂时不可用', 'Este canal no está disponible ahora'],
  'Static · searching': ['잡음 · 찾는 중', 'ノイズ · 検索中', '杂音 · 搜索中', 'Estática · buscando'],
  /* Roon 연결 안내 */
  'For Roon users': ['Roon 사용자용', 'Roon ユーザー向け', '适用于 Roon 用户', 'Para usuarios de Roon'],
  'Get the connector app ↗': ['연결 프로그램 받기 ↗', '接続アプリを入手 ↗', '获取连接程序 ↗', 'Obtener la app de conexión ↗'],
  'The connector app is not running': ['연결 프로그램이 실행되고 있지 않습니다', '接続アプリが起動していません', '连接程序未运行', 'La app de conexión no está en ejecución'],
  "Open 'The Classical Atlas Roon' from Applications. If you don't have it, download and install it.": ["응용 프로그램에서 'The Classical Atlas Roon'을 여세요. 없으면 내려받아 설치하세요.", "アプリケーションから 'The Classical Atlas Roon' を開いてください。ない場合はダウンロードしてインストールしてください。", "请从“应用程序”打开 'The Classical Atlas Roon'。如果没有，请下载并安装。", "Abre 'The Classical Atlas Roon' desde Aplicaciones. Si no la tienes, descárgala e instálala."],
  'Allow access in Roon': ['Roon에서 접근을 허용하세요', 'Roon でアクセスを許可してください', '请在 Roon 中允许访问', 'Permite el acceso en Roon'],
  "In Roon → Settings → Extensions, click 'Enable' next to 'The Classical Atlas'.": ["Roon → 설정 → 확장 프로그램에서 'The Classical Atlas' 옆 'Enable'을 누르세요.", "Roon → 設定 → エクステンション で 'The Classical Atlas' の横の 'Enable' を押してください。", "在 Roon → 设置 → 扩展 中，点击 'The Classical Atlas' 旁的 'Enable'。", "En Roon → Ajustes → Extensiones, pulsa 'Enable' junto a 'The Classical Atlas'."],
  'Update the connector app': ['연결 프로그램을 업데이트하세요', '接続アプリを更新してください', '请更新连接程序', 'Actualiza la app de conexión'],
  'Download and reinstall once. Later updates are automatic.': ['한 번만 내려받아 다시 설치하세요. 이후 업데이트는 자동입니다.', '一度だけダウンロードして再インストールしてください。以後の更新は自動です。', '请下载并重新安装一次，之后会自动更新。', 'Descárgala y reinstálala una vez. Las siguientes actualizaciones son automáticas.'],
  'Choose where to play': ['재생할 곳을 고르세요', '再生先を選んでください', '请选择播放位置', 'Elige dónde reproducir'],
  'Open Settings › Output › DAC · Roon and choose where to play.': ['설정 › 출력 › DAC · Roon에서 재생할 곳을 고르세요.', '設定 › 出力 › DAC · Roon で再生先を選んでください。', '打开 设置 › 输出 › DAC · Roon，选择播放位置。', 'Abre Ajustes › Salida › DAC · Roon y elige dónde reproducir.'],
  'Choose a Roon zone': ['Roon 존을 고르세요', 'Roon ゾーンを選んでください', '请选择 Roon 区域', 'Elige una zona de Roon'],
  'Open Settings › Output › Roon and choose where to play.': ['설정 › 출력 › Roon에서 재생할 곳을 고르세요.', '設定 › 出力 › Roon で再生先を選んでください。', '请在 设置 › 输出 › Roon 中选择播放位置。', 'Abre Ajustes › Salida › Roon y elige dónde reproducir.'],
  'Album not found in Roon': ['Roon에서 앨범을 찾지 못했습니다', 'Roon でアルバムが見つかりません', '在 Roon 中未找到该专辑', 'No se encontró el álbum en Roon'],
  'The tonearm is back on its rest. Find and play this album in Roon directly.': ['톤암이 제자리로 돌아갔습니다. Roon에서 이 앨범을 직접 찾아 재생하세요.', 'トーンアームは元の位置に戻りました。Roon でこのアルバムを直接探して再生してください。', '唱臂已回到原位。请在 Roon 中直接查找并播放此专辑。', 'El brazo volvió a su soporte. Busca y reproduce este álbum directamente en Roon.'],
  'Playback stopped. Find and play this album in Roon directly.': ['재생이 멈췄습니다. Roon에서 이 앨범을 직접 찾아 재생하세요.', '再生を停止しました。Roon でこのアルバムを直接探して再生してください。', '播放已停止。请在 Roon 中直接查找并播放此专辑。', 'La reproducción se detuvo. Busca y reproduce este álbum directamente en Roon.'],
  'Analog Play Connect is not running.': ['Analog Play Connect가 꺼져 있습니다.', 'Analog Play Connect が起動していません。', 'Analog Play Connect 未运行。', 'Analog Play Connect no está en ejecución.'],
  'Download': ['받기', 'ダウンロード', '下载', 'Descargar'],
  'In Roon, open Settings → Extensions and enable Analog Play.': ['Roon 설정 → 확장에서 Analog Play를 켜 주세요.', 'Roon の設定 → 拡張機能で Analog Play を有効にしてください。', '请在 Roon 设置 → 扩展中启用 Analog Play。', 'En Roon, abre Ajustes → Extensiones y activa Analog Play.'],
  'Roon is not connected.': ['Roon이 연결되어 있지 않습니다.', 'Roon に接続されていません。', 'Roon 未连接。', 'Roon no está conectado.'],
  /* 앨범 고르기 */
  'Albums': ['앨범', 'アルバム', '专辑', 'Álbumes'],
  'Local': ['내 파일', 'ローカル', '本地', 'Local'],
  'Streaming': ['스트리밍', 'ストリーミング', '流媒体', 'Streaming'],
  'No Qobuz or TIDAL favorites in Roon.': ['Roon에 Qobuz·TIDAL 하트 앨범이 없습니다.', 'Roon に Qobuz・TIDAL のお気に入りアルバムがありません。', 'Roon 中没有 Qobuz 或 TIDAL 收藏专辑。', 'No hay álbumes favoritos de Qobuz o TIDAL en Roon.'],
  'Streaming needs Roon. Qobuz and TIDAL favorites come through Roon.': ['스트리밍은 Roon이 필요합니다. Qobuz·TIDAL 하트 앨범은 Roon을 통해 불러옵니다.', 'ストリーミングには Roon が必要です。Qobuz・TIDAL のお気に入りは Roon から読み込みます。', '流媒体需要 Roon。Qobuz 和 TIDAL 收藏通过 Roon 载入。', 'Streaming requiere Roon. Los favoritos de Qobuz y TIDAL llegan a través de Roon.'],
  'Demo': ['데모', 'デモ', '演示', 'Demo'],
  'Reload': ['새로고침', '再読み込み', '刷新', 'Recargar'],
  'Grid': ['격자', 'グリッド', '网格', 'Cuadrícula'],
  'Covers': ['표지', 'ジャケット', '封面', 'Portadas'],
  'List': ['목록', 'リスト', '列表', 'Lista'],
  'Sort': ['정렬', '並べ替え', '排序', 'Ordenar'],
  'Genre': ['장르', 'ジャンル', '流派', 'Género'],
  'All genres': ['모든 장르', 'すべてのジャンル', '全部流派', 'Todos los géneros'],
  'Recently added': ['최근 추가', '最近追加', '最近添加', 'Añadidos recientemente'],
  'Recently Added': ['최근 추가', '最近追加', '最近添加', 'Añadidos recientemente'],
  'Title A–Z': ['제목 가나다순', 'タイトル順', '按标题', 'Título A–Z'],
  'Artist A–Z': ['아티스트 가나다순', 'アーティスト順', '按艺术家', 'Artista A–Z'],
  'Search': ['검색', '検索', '搜索', 'Buscar'],
  'Search Roon': ['Roon 검색', 'Roon を検索', '搜索 Roon', 'Buscar en Roon'],
  'Search favorites and Roon': ['즐겨찾기와 Roon 검색', 'お気に入りと Roon を検索', '搜索收藏和 Roon', 'Buscar en favoritos y Roon'],
  'Recent hearts': ['최근 하트', '最近のお気に入り', '最近收藏', 'Favoritos recientes'],
  'Search library and Roon': ['라이브러리와 Roon 검색', 'ライブラリと Roon を検索', '搜索资料库和 Roon', 'Buscar en la biblioteca y Roon'],
  'No matches in your library.': ['라이브러리에 맞는 앨범이 없습니다.', 'ライブラリに一致するものがありません。', '资料库中没有匹配项。', 'Sin coincidencias en tu biblioteca.'],
  'Reading your Roon library… The first time takes a minute or two.': ['Roon 라이브러리를 읽는 중입니다. 처음 한 번은 1~2분 걸립니다.', 'Roon ライブラリを読み込み中… 初回は1〜2分かかります。', '正在读取 Roon 资料库… 首次需要一两分钟。', 'Leyendo tu biblioteca de Roon… La primera vez tarda uno o dos minutos.'],
  'Could not read the Roon library.': ['Roon 라이브러리를 읽지 못했습니다.', 'Roon ライブラリを読み込めませんでした。', '无法读取 Roon 资料库。', 'No se pudo leer la biblioteca de Roon.'],
  'No genre': ['장르 없음', 'ジャンルなし', '无流派', 'Sin género'],
  'In Roon': ['Roon에서', 'Roon 内', 'Roon 中', 'En Roon'],
  'No albums.': ['앨범이 없습니다.', 'アルバムがありません。', '没有专辑。', 'No hay álbumes.'],
  'No albums found.': ['앨범을 찾지 못했습니다.', 'アルバムが見つかりません。', '未找到专辑。', 'No se encontraron álbumes.'],
  'No matches in favorites.': ['즐겨찾기에 맞는 앨범이 없습니다.', 'お気に入りに一致するものがありません。', '收藏中没有匹配项。', 'Sin coincidencias en favoritos.'],
  'No music files yet.': ['아직 음악 파일이 없습니다.', 'まだ音楽ファイルがありません。', '还没有音乐文件。', 'Aún no hay archivos de música.'],
  'Could not read music files.': ['음악 파일을 읽지 못했습니다.', '音楽ファイルを読み込めませんでした。', '无法读取音乐文件。', 'No se pudieron leer los archivos de música.'],
  'Loading…': ['불러오는 중…', '読み込み中…', '加载中…', 'Cargando…'],
  'Tap anywhere to close': ['아무 곳이나 누르면 닫힙니다', 'どこかをタップすると閉じます', '点按任意处关闭', 'Toca en cualquier lugar para cerrar'],
  'Drag the tonearm onto the record to play. Lift it to stop.': ['톤암을 판 위로 끌어 놓으면 재생, 들면 정지', 'トーンアームをレコードの上へ動かすと再生、上げると停止', '把唱臂拖到唱片上播放，抬起停止', 'Arrastra el brazo sobre el disco para reproducir. Levántalo para parar.'],
  'First track · Pause · Stop': ['첫 곡 · 일시정지 · 정지', '最初の曲 · 一時停止 · 停止', '第一首 · 暂停 · 停止', 'Primera pista · Pausa · Parar'],
  'Volume': ['볼륨', '音量', '音量', 'Volumen'],
  'Pick an album': ['앨범 고르기', 'アルバムを選ぶ', '选择专辑', 'Elegir un álbum'],
  /* 아이폰 가로: 홈 화면 추가 안내 (2026-12-05) */
  'Add to Home Screen': ['홈 화면에 추가', 'ホーム画面に追加', '添加到主屏幕', 'Añadir a pantalla de inicio'],
  'Landscape opens full screen from the Home Screen icon.': ['홈 화면 아이콘으로 열면 가로가 전체 화면으로 나와요.', 'ホーム画面のアイコンから開くと横向きが全画面になります。', '从主屏幕图标打开，横屏即为全屏。', 'Desde el icono de inicio, el modo horizontal ocupa toda la pantalla.'],
  'Tap Share at the top right': ['오른쪽 위 공유 버튼 누르기', '右上の共有をタップ', '点按右上角的“共享”', 'Toca Compartir arriba a la derecha'],
  'Scroll down, choose Add to Home Screen': ['조금 내려서 홈 화면에 추가 고르기', '少し下にスクロールして「ホーム画面に追加」', '向下滑动，选择“添加到主屏幕”', 'Desliza hacia abajo y elige Añadir a pantalla de inicio'],
  'Open Analog Play from the Home Screen': ['홈 화면의 Analog Play로 열기', 'ホーム画面の Analog Play から開く', '从主屏幕打开 Analog Play', 'Abre Analog Play desde la pantalla de inicio'],
  'Not now': ['나중에', '後で', '以后再说', 'Ahora no'],
  /* 아이폰 투토리얼 (2026-12-04) */
  'Tap a dot to see what it does': ['점을 누르면 설명이 나와요', '点をタップすると説明が出ます', '点按圆点查看说明', 'Toca un punto para ver qué hace'],
  'Tap ? again to close': ['? 를 다시 누르면 닫혀요', 'もう一度 ? で閉じる', '再点 ? 关闭', 'Toca ? otra vez para cerrar'],
  'Now playing': ['지금 재생', '再生中', '正在播放', 'Sonando'],
  'Track and time': ['곡 이름과 시간', '曲名と時間', '曲目和时间', 'Pista y tiempo'],
  'Pick a player and model': ['기기와 모델 고르기', 'プレーヤーとモデルを選ぶ', '选择设备和型号', 'Elige reproductor y modelo'],
  'Camera angle. Drag to rotate, pinch to zoom.': ['보는 각도. 끌어서 돌리기, 두 손가락으로 확대', '視点。ドラッグで回転、ピンチで拡大', '视角。拖动旋转，双指缩放', 'Ángulo de cámara. Arrastra para girar, pellizca para ampliar.'],
  'Options': ['선택지', '選択肢', '选项', 'Opciones'],
  'Choices for the tile you picked': ['고른 칸의 선택지', '選んだ項目の選択肢', '所选项目的选项', 'Opciones de la casilla elegida'],
  'Drag': ['끌기', 'ドラッグ', '拖动', 'Arrastra'],
  'Turn the knob': ['노브를 돌리기', 'ノブを回す', '转动旋钮', 'Gira la perilla'],
  'Tap for the next channel. Drag to step.': ['누르면 다음 채널, 끌면 한 칸씩', 'タップで次のチャンネル、ドラッグで1つずつ', '点按换下一频道，拖动逐个切换', 'Toca para el siguiente canal. Arrastra para avanzar.'],
  'Settings · Language': ['설정 · 언어', '設定 · 言語', '设置 · 语言', 'Ajustes · Idioma'],
  'Switch the player': ['기기 바꾸기', '機器を切り替え', '切换设备', 'Cambiar de equipo'],
  'Camera angle': ['보는 각도', '視点', '视角', 'Ángulo de cámara'],
  'Drawing style': ['그림 스타일', '描画スタイル', '画面风格', 'Estilo de dibujo'],
  'Tap a track to play it': ['곡을 누르면 재생', '曲をタップすると再生', '点按曲目即可播放', 'Toca una pista para reproducirla'],
  'Tonearm': ['톤암', 'トーンアーム', '唱臂', 'Brazo'],
  'Drag it onto the record to play. Lift it to stop.': ['판 위로 끌어 놓으면 재생, 들면 정지', 'レコードの上に置くと再生、上げると停止', '拖到唱片上播放，抬起停止', 'Ponlo sobre el disco para reproducir. Levántalo para parar.'],
  'Buttons': ['버튼', 'ボタン', '按钮', 'Botones'],
  'Slide to change the volume': ['밀어서 소리 크기 조절', 'スライドで音量を調整', '推动调节音量', 'Desliza para cambiar el volumen'],
  'Tracks': ['곡 목록', '曲リスト', '曲目', 'Pistas'],
  'Settings': ['설정', '設定', '设置', 'Ajustes'],
  'Language · sources · sound': ['언어 · 음악 소스 · 소리', '言語 · ソース · サウンド', '语言 · 音源 · 声音', 'Idioma · fuentes · sonido'],
  'Change the camera angle': ['보는 각도 바꾸기', '視点を変える', '切换视角', 'Cambiar el ángulo'],
  '3D, illustration or lines': ['3D · 일러스트 · 선', '3D · イラスト · 線', '3D · 插画 · 线条', '3D, ilustración o líneas'],
  'Text': ['글자', '文字', '文字', 'Texto'],
  'Show or hide the text on screen': ['화면 글자 보이기 / 숨기기', '画面の文字を表示 / 非表示', '显示或隐藏屏幕文字', 'Mostrar u ocultar el texto'],
  'Camera angle. Drag to rotate, scroll to zoom, right-drag to move.': ['보는 각도. 끌면 회전, 스크롤은 확대, 오른쪽 끌기는 이동', '視点。ドラッグで回転、スクロールでズーム、右ドラッグで移動', '视角。拖动旋转，滚动缩放，右键拖动平移', 'Ángulo. Arrastra para girar, desplaza para ampliar, arrastra con el botón derecho para mover.'],
  'Change the body color': ['기기 색 바꾸기', '本体の色を変える', '更换机身颜色', 'Cambiar el color'],
  'Extra touches': ['추가 꾸미기', '追加の飾り', '额外装饰', 'Detalles extra'], /* 형 2026-12-06 */
  'Original: music only. Vinyl: adds needle and surface noise.': ['ORIGINAL: 음악만 · VINYL: 바늘·판 잡음을 더함', 'ORIGINAL: 音楽のみ · VINYL: 針音とノイズを加える', 'ORIGINAL: 仅音乐 · VINYL: 加入唱针与唱片噪声', 'Original: solo música. Vinyl: añade ruido de aguja y superficie.'],
  '◀◀ Previous · ▶❚❚ Play/Pause · ■ Stop · ▶▶ Next': ['◀◀\u00a0이전 · ▶❚❚\u00a0재생/일시정지 · ■\u00a0정지 · ▶▶\u00a0다음', '◀◀ 前へ · ▶❚❚ 再生/一時停止 · ■ 停止 · ▶▶ 次へ', '◀◀ 上一首 · ▶❚❚ 播放/暂停 · ■ 停止 · ▶▶ 下一首', '◀◀ Anterior · ▶❚❚ Reproducir/Pausa · ■ Parar · ▶▶ Siguiente'],
  'Drag right for louder, left for softer': ['오른쪽으로 끌면 크게, 왼쪽은 작게', '右へドラッグで大きく、左で小さく', '向右拖动变大，向左变小', 'Arrastra a la derecha para subir, a la izquierda para bajar'],
  'Power': ['전원', '電源', '电源', 'Encendido'], 'Turn on or off': ['켜기 / 끄기', 'オン / オフ', '开 / 关', 'Encender o apagar'],
  'Lid': ['뚜껑', 'ふた', '盖子', 'Tapa'], 'Tap to open or close': ['누르면 열고 닫기', 'タップで開閉', '点按开合', 'Toca para abrir o cerrar'],
  'Disc': ['디스크', 'ディスク', '光盘', 'Disco'], 'Tap to play or pause': ['누르면 재생 / 일시정지', 'タップで再生 / 一時停止', '点按播放 / 暂停', 'Toca para reproducir o pausar'],
  'Keys': ['누름쇠', 'キー', '按键', 'Teclas'], 'Eject · Rewind · Play · Fast-forward · Pause · Stop': ['꺼내기 · 되감기 · 재생 · 빨리감기 · 일시정지 · 정지', '取り出し · 巻き戻し · 再生 · 早送り · 一時停止 · 停止', '弹出 · 倒带 · 播放 · 快进 · 暂停 · 停止', 'Expulsar · Rebobinar · Reproducir · Avanzar · Pausa · Parar'],
  'Door': ['문', '扉', '仓门', 'Tapa'], 'Tap to open. Tap the tape to take it out.': ['누르면 열림 · 테이프를 누르면 꺼냄', 'タップで開く · テープをタップで取り出し', '点按打开 · 点按磁带取出', 'Toca para abrir. Toca la cinta para sacarla.'],
  'Slide right for louder, left for softer': ['오른쪽으로 밀면 크게, 왼쪽은 작게', '右へで大きく、左で小さく', '向右推变大，向左变小', 'Desliza a la derecha para subir, a la izquierda para bajar'],
  'Slide right to turn on and raise. Far left turns it off.': ['오른쪽으로 밀면 켜지고 커짐 · 맨 왼쪽은 꺼짐', '右へで電源オン・音量アップ · 左端でオフ', '向右推开机并调大 · 推到最左关机', 'Desliza a la derecha para encender y subir. Al extremo izquierdo se apaga.'],
  'Tuning': ['튜닝', 'チューニング', '调谐', 'Sintonía'], 'Swipe to find stations': ['밀어서 방송국 찾기', 'スワイプで選局', '滑动搜索电台', 'Desliza para buscar emisoras'],
  'Previous / next station': ['이전 / 다음 방송국', '前 / 次の局', '上一个 / 下一个电台', 'Emisora anterior / siguiente'],
  '⏻ Power · ■ Stop · ◀ ▶ Station': ['⏻ 전원 · ■ 정지 · ◀ ▶ 방송국', '⏻ 電源 · ■ 停止 · ◀ ▶ 局', '⏻ 电源 · ■ 停止 · ◀ ▶ 电台', '⏻ Encendido · ■ Parar · ◀ ▶ Emisora'],
  'Turn the knob or scroll': ['손잡이를 돌리거나 스크롤', 'つまみを回すかスクロール', '转动旋钮或滚动', 'Gira la perilla o desplaza'],
  'Channel': ['채널', 'チャンネル', '频道', 'Canal'], 'Tap for the next channel. Drag or scroll to step.': ['누르면 다음 채널 · 끌거나 스크롤해서 한 칸씩', 'タップで次のチャンネル · ドラッグかスクロールで1つずつ', '点按切到下一频道 · 拖动或滚动逐个切换', 'Toca para el siguiente canal. Arrastra o desplaza para avanzar.'],
  'Drag or scroll': ['끌거나 스크롤', 'ドラッグかスクロール', '拖动或滚动', 'Arrastra o desplaza'],
  'Red button: on / off': ['빨간 버튼: 켜기 / 끄기', '赤ボタン: オン / オフ', '红色按钮: 开 / 关', 'Botón rojo: encender / apagar'],
  'Next video': ['다음 영상', '次の動画', '下一个视频', 'Siguiente vídeo'], 'Silver button': ['은색 버튼', '銀色のボタン', '银色按钮', 'Botón plateado'],
  'Channels': ['채널 목록', 'チャンネル', '频道列表', 'Canales'], 'Tap a channel to watch': ['채널을 누르면 시청', 'チャンネルをタップで視聴', '点按频道观看', 'Toca un canal para verlo'],
  'Stations': ['방송국 목록', '放送局', '电台列表', 'Emisoras'], 'Tap a station to listen': ['방송국을 누르면 듣기', '局をタップで聴く', '点按电台收听', 'Toca una emisora para escucharla'],
  'How to use': ['사용법', '使い方', '使用方法', 'Cómo usar'],
  'Back to top': ['맨 위로', 'トップへ', '回到顶部', 'Volver arriba'],
  /* 장르 (기본 장르 나무) */
  'Classical': ['클래식', 'クラシック', '古典', 'Clásica'], 'Symphonies': ['교향곡', '交響曲', '交响曲', 'Sinfonías'], 'Orchestral': ['관현악', '管弦楽', '管弦乐', 'Orquestal'],
  'Concertos': ['협주곡', '協奏曲', '协奏曲', 'Conciertos'], 'Chamber': ['실내악', '室内楽', '室内乐', 'Cámara'], 'Solo': ['독주', '独奏', '独奏', 'Solo'], 'Vocal': ['성악', '声楽', '声乐', 'Vocal'],
  'Jazz': ['재즈', 'ジャズ', '爵士', 'Jazz'], 'Soundtrack': ['영화음악', 'サウンドトラック', '原声', 'Bandas sonoras'], 'Pop / Rock': ['팝 / 록', 'ポップ / ロック', '流行 / 摇滚', 'Pop / Rock'],
  'Korean': ['한국 음악', '韓国音楽', '韩国音乐', 'Coreana'], 'Electronic': ['전자음악', 'エレクトロニック', '电子', 'Electrónica'], 'World': ['월드', 'ワールド', '世界音乐', 'Música del mundo'],
  /* 창·단추 설명 */
  'Close': ['닫기', '閉じる', '关闭', 'Cerrar'], 'Home': ['처음으로', 'ホーム', '首页', 'Inicio'], 'Play': ['재생', '再生', '播放', 'Reproducir'], 'Next': ['다음', '次へ', '下一首', 'Siguiente'], 'Previous': ['이전', '前へ', '上一首', 'Anterior'],
  'Hide text': ['글자 숨기기', '文字を隠す', '隐藏文字', 'Ocultar texto'], 'Hide / show text': ['글자 숨기기 / 보이기', '文字の表示 / 非表示', '隐藏 / 显示文字', 'Ocultar / mostrar texto'],
  'Show cover large': ['표지 크게 보기', 'ジャケットを大きく表示', '放大显示封面', 'Ver portada grande'],
  'LP Turntable': ['LP 턴테이블', 'レコードプレーヤー', '黑胶唱机', 'Tocadiscos'], 'CD Player': ['CD 플레이어', 'CD プレーヤー', 'CD 播放机', 'Reproductor de CD'],
  'Cassette': ['카세트', 'カセット', '磁带', 'Casete'], 'Radio': ['라디오', 'ラジオ', '收音机', 'Radio'],
  'Modern': ['모던', 'モダン', '现代', 'Moderno'], 'Vintage (wood plinth)': ['빈티지(나무 받침)', 'ヴィンテージ（木製キャビネット）', '复古（木质底座）', 'Vintage (base de madera)'],
  'Solid wood · top-loading': ['원목 · 위로 넣기', '無垢材 · トップローディング', '实木 · 顶部装碟', 'Madera maciza · carga superior'],
  'Radio Cassette': ['라디오 카세트', 'ラジカセ', '收录机', 'Radiocasete'], 'Cassette Deck': ['카세트 데크', 'カセットデッキ', '卡座', 'Pletina de casete'],
  'Table Radio': ['탁상 라디오', '卓上ラジオ', '台式收音机', 'Radio de mesa'], 'Digital Radio': ['디지털 라디오', 'デジタルラジオ', '数字收音机', 'Radio digital'],
  '70s TV': ['70년대 TV', '70年代テレビ', '70年代电视', 'TV de los 70'], 'Retro Modern TV': ['레트로 모던 TV', 'レトロモダンテレビ', '复古现代电视', 'TV retro moderna'],
  'One model': ['모델 하나', '1モデル', '单一型号', 'Un modelo'], 'Model 1': ['모델 1', 'モデル 1', '型号 1', 'Modelo 1'], 'Model 2': ['모델 2', 'モデル 2', '型号 2', 'Modelo 2'],
  'Back to the starting view · drag to rotate freely': ['처음 화면으로 · 끌어서 자유롭게 돌리기', '最初の視点に戻る · ドラッグで自由に回転', '回到初始视角 · 拖动自由旋转', 'Volver a la vista inicial · arrastra para girar'],
  'Background': ['배경', '背景', '背景', 'Fondo'], 'Black': ['검정', '黒', '黑色', 'Negro'], 'Navy': ['네이비', 'ネイビー', '藏青', 'Azul marino'], 'Blue': ['파랑', '青', '蓝色', 'Azul'],
  'Green': ['초록', '緑', '绿色', 'Verde'], 'Orange': ['주황', 'オレンジ', '橙色', 'Naranja'], 'Purple': ['보라', '紫', '紫色', 'Morado'], 'White': ['흰색', '白', '白色', 'Blanco'],
  'Realistic': ['실사', 'リアル', '写实', 'Realista'], 'Illustration (fill + line)': ['일러스트(색 + 선)', 'イラスト（塗り + 線）', '插画（填色 + 线条）', 'Ilustración (relleno + línea)'], 'Lines only': ['선만', '線のみ', '仅线条', 'Solo líneas'],
  'Walnut': ['월넛', 'ウォルナット', '胡桃木', 'Nogal'], 'Cherry': ['체리', 'チェリー', '樱桃木', 'Cerezo'], 'Bubinga': ['부빙가', 'ブビンガ', '巴花木', 'Bubinga'], 'Cream': ['크림', 'クリーム', '奶油色', 'Crema'], 'Grey': ['회색', 'グレー', '灰色', 'Gris'],
  'Light Wood': ['밝은 나무', 'ライトウッド', '浅色木', 'Madera clara'], 'Matte White': ['무광 흰색', 'マットホワイト', '哑光白', 'Blanco mate'],
  'Music only': ['음악만', '音楽のみ', '仅音乐', 'Solo música'], "Mix in needle and surface noise (through this computer's speakers)": ['바늘·판 잡음 섞기(이 컴퓨터 스피커로)', '針音とレコードノイズを加える（このコンピュータのスピーカーで）', '混入唱针与唱片噪声（通过本机扬声器）', 'Añadir ruido de aguja y superficie (por los altavoces de este ordenador)'],
  /* 아래 칸 이름 (data-lab) */
  'Device': ['기기', '機器', '设备', 'Equipo'], 'View': ['보기', '視点', '视角', 'Vista'], 'Look': ['스타일', 'スタイル', '风格', 'Estilo'], 'Model': ['모델', 'モデル', '型号', 'Modelo'], 'Color': ['색상', 'カラー', '颜色', 'Color'], 'Sound': ['소리', 'サウンド', '声音', 'Sonido'],
  'COLOR': ['색상', 'カラー', '颜色', 'COLOR'], 'TUNING': ['튜닝', 'チューニング', '调校', 'AJUSTES'], 'Record, label and parts': ['판·라벨·부품 바꾸기', '盤・ラベル・パーツを変える', '更换唱片、标签和部件', 'Disco, etiqueta y piezas'], 'Full': ['전체', '全体', '全部', 'Completo'],
  /* 기기별 사용법 */
  "Drop the needle to play · lift to stop · Front buttons from left: track start · pause · stop · Right slider: volume · With VINYL, needle sounds play through this computer's speakers · In FREE, scroll to zoom, right-drag to move":
    ['바늘을 내리면 재생 · 들면 정지 · 앞 버튼 왼쪽부터: 곡 처음 · 일시정지 · 정지 · 오른쪽 슬라이더: 볼륨 · VINYL을 켜면 바늘 소리가 이 컴퓨터 스피커로 나옵니다 · FREE에서 스크롤은 확대, 오른쪽 끌기는 이동',
     '針を下ろすと再生 · 上げると停止 · 前面ボタン左から: 曲の頭 · 一時停止 · 停止 · 右のスライダー: 音量 · VINYL では針音がこのコンピュータのスピーカーから鳴ります · FREE ではスクロールでズーム、右ドラッグで移動',
     '放下唱针开始播放 · 抬起停止 · 前面按钮从左起: 回到曲首 · 暂停 · 停止 · 右侧推杆: 音量 · 开启 VINYL 时唱针声从本机扬声器播放 · 在 FREE 中滚动缩放，右键拖动平移',
     'Baja la aguja para reproducir · levántala para parar · Botones frontales desde la izquierda: inicio de pista · pausa · parar · Deslizador derecho: volumen · Con VINYL, el sonido de la aguja sale por los altavoces de este ordenador · En FREE, desplaza para ampliar y arrastra con el botón derecho para mover'],
  'Top buttons: ◀◀ previous · ▶❚❚ play/pause · ■ stop · ▶▶ next · Tap the disc to play/pause · Drag the front knob right for louder, left for softer':
    ['위 버튼: ◀◀ 이전 · ▶❚❚ 재생/일시정지 · ■ 정지 · ▶▶ 다음 · 디스크를 누르면 재생/일시정지 · 앞 손잡이를 오른쪽으로 끌면 크게, 왼쪽은 작게',
     '上のボタン: ◀◀ 前へ · ▶❚❚ 再生/一時停止 · ■ 停止 · ▶▶ 次へ · ディスクをタップで再生/一時停止 · 前面のつまみを右へドラッグで大きく、左で小さく',
     '顶部按钮: ◀◀ 上一首 · ▶❚❚ 播放/暂停 · ■ 停止 · ▶▶ 下一首 · 点按光盘播放/暂停 · 向右拖动前面旋钮音量变大，向左变小',
     'Botones superiores: ◀◀ anterior · ▶❚❚ reproducir/pausa · ■ parar · ▶▶ siguiente · Toca el disco para reproducir/pausar · Arrastra la perilla frontal a la derecha para subir, a la izquierda para bajar'],
  'Top buttons: ◀◀ previous · ▶❚❚ play/pause · ■ stop · ▶▶ next · Slider under the door: right for louder, left for softer · Door: tap to open, tap the tape to remove it, tap the empty door to insert and close':
    ['위 버튼: ◀◀ 이전 · ▶❚❚ 재생/일시정지 · ■ 정지 · ▶▶ 다음 · 문 아래 슬라이더: 오른쪽은 크게, 왼쪽은 작게 · 문: 누르면 열림, 테이프를 누르면 꺼냄, 빈 문을 누르면 넣고 닫음',
     '上のボタン: ◀◀ 前へ · ▶❚❚ 再生/一時停止 · ■ 停止 · ▶▶ 次へ · 扉の下のスライダー: 右で大きく、左で小さく · 扉: タップで開く、テープをタップで取り出し、空の扉をタップで入れて閉じる',
     '顶部按钮: ◀◀ 上一首 · ▶❚❚ 播放/暂停 · ■ 停止 · ▶▶ 下一首 · 仓门下方推杆: 向右变大，向左变小 · 仓门: 点按打开，点按磁带取出，点按空仓门放入并关闭',
     'Botones superiores: ◀◀ anterior · ▶❚❚ reproducir/pausa · ■ parar · ▶▶ siguiente · Deslizador bajo la tapa: derecha para subir, izquierda para bajar · Tapa: toca para abrir, toca la cinta para sacarla, toca la tapa vacía para meterla y cerrar'],
  'VOLUME slider: slide right to turn on and raise, far left turns off · TUNING wheel: swipe to find stations · ◀ ▶: previous/next station · Or pick a station from the list':
    ['VOLUME 슬라이더: 오른쪽으로 밀면 켜지고 커짐, 맨 왼쪽은 꺼짐 · TUNING 휠: 밀어서 방송국 찾기 · ◀ ▶: 이전/다음 방송국 · 또는 목록에서 방송국 선택',
     'VOLUME スライダー: 右へで電源オン・音量アップ、左端でオフ · TUNING ホイール: スワイプで選局 · ◀ ▶: 前/次の局 · またはリストから局を選択',
     'VOLUME 推杆: 向右推开机并调大，推到最左关机 · TUNING 拨轮: 滑动搜索电台 · ◀ ▶: 上一个/下一个电台 · 或从列表选择电台',
     'Deslizador VOLUME: a la derecha enciende y sube, al extremo izquierdo apaga · Rueda TUNING: desliza para buscar emisoras · ◀ ▶: emisora anterior/siguiente · O elige una emisora de la lista'],
  '⏻ power · ■ stop · ◀ ▶ previous/next station · Turn the big knob or scroll for volume · Or pick a station from the list':
    ['⏻ 전원 · ■ 정지 · ◀ ▶ 이전/다음 방송국 · 큰 손잡이를 돌리거나 스크롤해서 볼륨 · 또는 목록에서 방송국 선택',
     '⏻ 電源 · ■ 停止 · ◀ ▶ 前/次の局 · 大きなつまみを回すかスクロールで音量 · またはリストから局を選択',
     '⏻ 电源 · ■ 停止 · ◀ ▶ 上一个/下一个电台 · 转动大旋钮或滚动调节音量 · 或从列表选择电台',
     '⏻ encendido · ■ parar · ◀ ▶ emisora anterior/siguiente · Gira la perilla grande o desplaza para el volumen · O elige una emisora de la lista'],
  'Red button: on/off · Silver button: next video · Top dial: tap for next channel, drag or scroll to step · Bottom dial: drag or scroll for volume · Or pick a channel from the list':
    ['빨간 버튼: 켜기/끄기 · 은색 버튼: 다음 영상 · 위 다이얼: 누르면 다음 채널, 끌거나 스크롤해서 한 칸씩 · 아래 다이얼: 끌거나 스크롤해서 볼륨 · 또는 목록에서 채널 선택',
     '赤ボタン: 電源 · 銀ボタン: 次の動画 · 上のダイヤル: タップで次のチャンネル、ドラッグかスクロールで1つずつ · 下のダイヤル: ドラッグかスクロールで音量 · またはリストからチャンネルを選択',
     '红色按钮: 开/关 · 银色按钮: 下一个视频 · 上方旋钮: 点按切到下一频道，拖动或滚动逐个切换 · 下方旋钮: 拖动或滚动调节音量 · 或从列表选择频道',
     'Botón rojo: encender/apagar · Botón plateado: siguiente vídeo · Dial superior: toca para el siguiente canal, arrastra o desplaza para avanzar · Dial inferior: arrastra o desplaza para el volumen · O elige un canal de la lista']
};
/* 숫자가 들어간 글자 */
const P = [
  [/^([\d,]+) albums$/, ['$1장', '$1 枚', '$1 张专辑', '$1 álbumes']],
  [/^([\d,]+) tracks · (.+)$/, ['$1곡 · $2', '$1 曲 · $2', '$1 首 · $2', '$1 pistas · $2']],
  [/^Color: (.+)$/, ['색상: $1', 'カラー: $1', '颜色: $1', 'Color: $1']]
];
/* 음반 내용 칸은 건드리지 않음 */
const SKIP = '#h-al,#h-tt,#i-nt,#list,.lb-al,.al-row,.al-tx,#pp-t,#pp-al,script,style,svg,#st';

const ORIG = new WeakMap(); /* 바꾸기 전 영어 원문 — 다시 English로 돌릴 때 씀 */
const lang = () => (window.__apLang ? window.__apLang() : 'en');
/* 거꾸로 사전: 이미 번역된 글자를 앱이 기억해 뒀다가 다시 쓸 때(예: LP 사용법) 영어로 되돌려 다시 번역 */
const REV = {}; for (const k in D) for (const v of D[k]) if (v !== k && !(v in REV)) REV[v] = k;
const tr = (s, i) => { let k = s.trim(); if (!k) return null; if (!D[k] && REV[k]) { s = s.replace(k, REV[k]); k = REV[k]; if (i < 0) return s; } if (i < 0) return null; const d = D[k]; if (d) return s.replace(k, d[i]);
  for (const [re, out] of P) if (re.test(k)) return s.replace(k, k.replace(re, out[i]));
  const g = s.match(/^([\s\u00a0]*)(.+?)(\s\s+[\d,]+)$/); if (g && D[g[2]]) return g[1] + D[g[2]][i] + g[3]; /* 장르 칸: '이름  개수' */
  return null; };
const ATTR = ['title', 'aria-label', 'placeholder', 'data-lab'];
let busy = false;
function apply(root) { const i = L.indexOf(lang()); busy = true;
  try {
    const doText = (n) => { const p = n.parentElement; if (!p || p.closest(SKIP)) return; let o = ORIG.get(n); if (o == null || (n.nodeValue !== o.out)) { o = { en: n.nodeValue, out: n.nodeValue }; } const v = tr(o.en, i); const want = v == null ? o.en : v; if (n.nodeValue !== want) n.nodeValue = want; o.out = want; ORIG.set(n, o); };
    const doEl = (e) => { if (e.closest(SKIP)) return; let m = ORIG.get(e); if (!m) { m = {}; ORIG.set(e, m); }
      for (const a of ATTR) { if (!e.hasAttribute(a)) continue; const cur = e.getAttribute(a); let o = m[a]; if (!o || cur !== o.out) o = m[a] = { en: cur, out: cur }; const v = tr(o.en, i); const want = v == null ? o.en : v; if (cur !== want) e.setAttribute(a, want); o.out = want; } };
    if (root.nodeType === 3) return doText(root);
    if (root.nodeType !== 1) return;
    doEl(root); root.querySelectorAll('[title],[aria-label],[placeholder],[data-lab]').forEach(doEl);
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = tw.nextNode())) doText(n);
  } finally { busy = false; } }

const all = () => { html.lang = lang(); apply(document.body); };
const html = document.documentElement;
new MutationObserver((ms) => { if (busy) return; for (const m of ms) { if (m.type === 'characterData') apply(m.target); else if (m.type === 'attributes') apply(m.target); else m.addedNodes.forEach((x) => apply(x)); if (m.type === 'childList' && m.target.nodeType === 1 && !m.addedNodes.length) {} } })
  .observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR });
addEventListener('aplang', all);
if (document.readyState === 'loading') addEventListener('DOMContentLoaded', all); else all();
window.__i18n = { apply, tr, D, lang }; /* 점검용 */
