// Album Library: the paper label at the centre of the record = the album cover (replaces vinyl's label.js).
const S = 1024, C = S / 2; /* 앨범 그림 원본 그대로 — 어둡게 누르기·테두리 그리기 없음 (형 2026-11-29) */
let cover = null, vint = null, info = { title: '', artist: '' };
/* 앨범 표지를 못 받을 때 라벨 = 우리 로고 (형 2026-12-07 '라벨이 비면 허전, 로고라도') — 미리 받아 둠 */
const LOGO = new Image(); LOGO.src = new URL('../labels/ap-logo.png?v=1', import.meta.url).href;
export function setCover(img) { cover = img || null; }
/* 옛 LP 라벨 (형 2026-12-06): 아리가 그린 1950~60년대 라벨 그림 + 비워 둔 자리에 앨범 이름·연주자를 그 시절 인쇄처럼 */
export function setVintage(v) { vint = v || null; }
const SIDE_MARK = false; /* 형 2026-12-12 '라벨 A·B는 작고 돌아서 안 보임': 라벨엔 안 씀, 면은 곡 정보 줄에 'SIDE A' — 되살리려면 true */ let side = '', noSide = false; let sideT = []; export function setSide(v, t) { side = v || ''; sideT = t || []; } export function setNoSide(v) { noSide = !!v; }   /* 착시 판엔 A·B 표시 없음 (형 12/12) */   /* LP A·B면 (형 2026-12-09): 라벨에 면 글자 */
function sideMark(x, out) { if (!side || noSide || !SIDE_MARK) return; const r = S * (out ? 0.05 : 0.043), cx = out ? C + C * 0.8 : C + C * 0.62, cy = out ? C : C + C * 0.47; /* 형 2026-12-09 'A·B는 보통 아래나 오른쪽': 앨범 표지 라벨 = 오른쪽 가장자리, AP·옛 라벨 = 오른쪽 아래 빈자리(P 다리 오른쪽) */ x.save(); x.fillStyle = 'rgba(0,0,0,.62)'; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#fff'; x.font = '700 ' + Math.round(r * 1.25) + 'px ' + COND; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(side, cx, cy + r * 0.06); x.restore(); } /* 라벨 가운데 위, 바깥 가장자리 쪽 (형 2026-12-09) */
export function setLabelInfo(o) { info = { title: (o && o.title) || '', artist: (o && o.artist) || '' }; }
const SERIF = 'Georgia, "Times New Roman", serif', SANS = '"Futura", "Century Gothic", "Avenir Next", sans-serif', COND = '"Helvetica Neue", Arial, sans-serif';
function wrap(x, s, maxW, lines, force) {   /* 단어 단위 줄바꿈 — 다 안 들어가면 null (force면 마지막 줄 …) */
  const words = s.split(/\s+/), out = []; let cur = '', used = 0;
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (x.measureText(t).width <= maxW || !cur) { cur = t; used++; } else { out.push(cur); if (out.length >= lines) { cur = ''; break; } cur = w; used++; } }
  if (cur && out.length < lines) out.push(cur);
  if (used >= words.length && out.length <= lines && out.every((t) => x.measureText(t).width <= maxW)) return out;
  if (!force) return null;
  const r = out.slice(0, lines); let last = r[r.length - 1] || '';
  while (last && x.measureText(last + '…').width > maxW) last = last.slice(0, -1);
  r[r.length - 1] = last.trimEnd() + '…'; return r; }
/* 글자 크기를 size→min 으로 줄여 가며 lines 줄 안에 넣고, y(중심)부터 그림. 마지막 줄 아래 위치를 돌려줌 */
function put(x, s, y, maxW, size, min, style, lines, color, lh = 1.2, F = SERIF, cx = C) {
  s = String(s || '').trim(); if (!s) return y;
  let rows = null, z = size;
  const cut = lines > 1 && /:\s/.test(s) ? [s.slice(0, s.indexOf(':') + 1), s.slice(s.indexOf(':') + 1).trim()] : null;   /* '작곡가: 작품'은 쌍점 뒤에서 줄바꿈 */
  for (; z >= min; z -= 2) { x.font = style + ' ' + z + 'px ' + F; if (cut && cut.every((t) => x.measureText(t).width <= maxW)) { rows = cut; break; } rows = wrap(x, s, maxW, lines); if (rows) break; }
  if (!rows) { z = min; x.font = style + ' ' + z + 'px ' + F; rows = wrap(x, s, maxW, lines, true); }
  x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle';
  rows.forEach((t, i) => x.fillText(t, cx, y + i * z * lh)); return y + (rows.length - 1) * z * lh + z * 0.6; }
/* 형 12/14 '아래 둘레 글자가 바깥 원이랑 안 맞아': 아리 그림의 아래 둘레 글자는 지우고, 라벨 원과 같은 중심의 원을 따라 코드로 씀. R·cap = 그림(1254px) 기준 글자 가운데 반지름·대문자 높이 */
const RIM = { black: { R: 566, cap: 30, s: 'LET THE NEEDLE FIND THE MUSIC \u00b7 PLAY IT SLOW, PLAY IT OFTEN \u00b7 ANALOG PLAY', col: 'rgba(239,234,222,.94)', span: 168, ls: 0.1 },
  red: { R: 540, cap: 38, s: 'NEEDLE DOWN \u00b7 ANALOG PLAY \u00b7 MADE IN KITCHEN', col: 'rgba(241,228,200,.95)', span: 122 } };
const RIMF = '"Gill Sans", "Gill Sans MT", "Futura", "Avenir Next", sans-serif';
function rimText(x, k) { const o = RIM[k]; if (!o || !vint || !vint.c) return; const sc = C / vint.c[2], R = o.R * sc; let fs = o.cap * sc / 0.7;
  const ls = () => fs * (o.ls || 0.16), w = () => { let t = 0; for (const ch of o.s) t += x.measureText(ch).width + ls(); return t - ls(); };
  x.font = '600 ' + fs + 'px ' + RIMF; while (w() / R > o.span * Math.PI / 180 && fs > 10) { fs -= 0.5; x.font = '600 ' + fs + 'px ' + RIMF; }
  x.save(); x.fillStyle = o.col; x.textAlign = 'center'; x.textBaseline = 'middle'; let a = Math.PI / 2 + w() / R / 2;
  for (const ch of o.s) { const cw = x.measureText(ch).width; a -= cw / 2 / R; x.save(); x.translate(C + R * Math.cos(a), C + R * Math.sin(a)); x.rotate(a - Math.PI / 2); x.fillText(ch, 0, 0); x.restore(); a -= (cw / 2 + ls()) / R; }
  x.restore(); }
function vintText(x, k) {   /* 형 2026-12-06: 글자 크게 — 3D에서 무슨 곡인지 보이게 */
  const T = info.title, A = info.artist;
  if (k === 'black') {   /* 검정·은색 띠: 띠 아래 검정 칸 — 흰 대문자 세리프 */
    const y = put(x, T.toUpperCase(), S * 0.585, S * 0.66, 62, 32, 'bold', 3, '#f1efe9', 1.12);
    put(x, A.toUpperCase(), y + 26, S * 0.56, 44, 26, '', 2, 'rgba(241,239,233,.92)', 1.15);
  } else if (k === 'blue') {   /* 파랑·금: 띠 아래 파랑 칸 — 금색 세리프 */
    const y = put(x, T, S * 0.665, S * 0.74, 64, 32, 'bold', 2, '#d8b35c', 1.12);
    put(x, A, y + 22, S * 0.6, 46, 26, 'italic', 2, '#d8b35c', 1.15);
  } else if (k === 'dg') {   /* 노랑 튤립: 아래 노랑 칸 — 빨간 글씨, 둥근 고딕 */
    const y = put(x, T, S * 0.62, S * 0.76, 62, 32, 'bold', 3, '#b8322a', 1.12, SANS);
    put(x, A, y + 24, S * 0.62, 46, 26, '', 2, '#b8322a', 1.15, SANS);
  } else if (k === 'impulse') {   /* 주황·회색: 가운데 주황 원 — 위 연주자, 아래 앨범 이름, 검정 굵은 대문자 */
    put(x, A.toUpperCase(), S * 0.27, S * 0.50, 52, 28, 'bold', 2, '#1a1a1a', 1.1, COND);
    put(x, T.toUpperCase(), S * 0.60, S * 0.62, 50, 26, 'bold', 3, '#1a1a1a', 1.1, COND);
  } else if (k === 'bluenote') {   /* 파랑·흰색: 흰 칸 — 위 앨범 이름, 아래 연주자, 파란 대문자 */
    /* 12/16 새 그림: 위 파랑 칸, 아래 크림 칸 — 구멍 아래 가운데 */
    const y = put(x, T.toUpperCase(), S * 0.615, S * 0.70, 56, 28, '600', 2, '#1f3f9e', 1.1, SANS);
    put(x, A.toUpperCase(), y + 24, S * 0.60, 42, 24, '500', 2, '#1f3f9e', 1.15, SANS);
  } else if (k === 'hmv') {   /* 크림·금: STEREOPHONIC 아래 빈칸 — 진한 자주 세리프 */
    const y = put(x, T, S * 0.535, S * 0.74, 60, 30, 'bold', 3, '#7a1622', 1.1);
    put(x, A, y + 22, S * 0.64, 44, 26, 'italic', 2, '#7a1622', 1.15);
  } else if (k === 'rca') {   /* 검정·은색: Living SOUND 아래 — 은색 세리프 */
    const y = put(x, T, S * 0.585, S * 0.74, 60, 30, 'bold', 3, '#dedcd6', 1.1);
    put(x, A.toUpperCase(), y + 24, S * 0.62, 42, 24, '', 2, 'rgba(222,220,214,.92)', 1.15);
  } else if (k === 'verve') {   /* 검정·은색 T: 기둥 왼쪽 앨범 이름, 오른쪽 연주자 */
    /* 12/16 새 그림: T 없음 — 구멍 아래 가운데, 은색 */
    const y = put(x, T.toUpperCase(), S * 0.615, S * 0.66, 52, 26, '600', 2, '#e4e2dc', 1.1, SERIF);
    put(x, A.toUpperCase(), y + 24, S * 0.58, 40, 22, '', 2, 'rgba(228,226,220,.9)', 1.15, SERIF);
  } else if (k === 'red') {   /* 빨강: 가운데 원 — 위엔 앨범 이름, 아래(가운데 축 피해서) 연주자, 흰 글씨 */
    put(x, T, S * 0.255, S * 0.56, 62, 30, 'bold', 3, '#f6f1e8', 1.1);
    put(x, A.toUpperCase(), S * 0.62, S * 0.52, 46, 26, '', 2, 'rgba(246,241,232,.95)', 1.15);
  }
}
/* 화이트 라벨 (형 2026-12-20 핀터레스트 'A Night in Kyoto' 라벨 사진): 아이보리 종이에 지금 듣는 앨범을 활자로 찍음 — 위 연주자(좁고 굵은 글씨) + 기울임 한 줄, 왼쪽 33RPM, 오른쪽 면, 아래 앨범 이름과 이 면의 곡목. 검정 한 색, 차이는 투명도로만. 그림 파일 없이 모두 코드 */
const INK = (a) => 'rgba(8,8,8,' + a + ')', MONO = '"SF Mono", Menlo, Consolas, "Courier New", monospace', SQ = 0.80;
function arcText(x, s, R, mid, fs, col, ls) { x.save(); x.font = '600 ' + fs + 'px ' + COND; x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle'; let w = 0; for (const ch of s) w += x.measureText(ch).width + ls; let a = mid - (w - ls) / R / 2;
  for (const ch of s) { const cw = x.measureText(ch).width; a += cw / 2 / R; x.save(); x.translate(C + R * Math.cos(a), C + R * Math.sin(a)); x.rotate(a + Math.PI / 2); x.fillText(ch, 0, 0); x.restore(); a += (cw / 2 + ls) / R; } x.restore(); }
function cond(x, s, y, maxW, size, min, lines, up) {   /* 좁고 굵은 글씨: 가로로 눌러 그림 (한글·일본어도 같은 모양). up = y가 마지막 줄 (위로 쌓임). 쓴 높이를 돌려줌 */
  s = String(s || '').trim(); if (!s) return 0; let z = size, rows = null; const F = '"Helvetica Neue", "Apple SD Gothic Neo", "Hiragino Sans", "PingFang SC", Arial, sans-serif', mw = maxW / SQ;
  for (let n = 1; n <= lines && !rows; n++) for (z = size; z >= (n < lines ? Math.max(min, size * 0.66) : min); z -= 2) { x.font = '800 ' + z + 'px ' + F; rows = wrap(x, s, mw, n); if (rows) break; }
  if (!rows) { z = min; x.font = '800 ' + z + 'px ' + F; rows = wrap(x, s, mw, lines, true); while (rows.some((t) => x.measureText(t).width > mw * 1.01)) rows = rows.map((t) => x.measureText(t).width > mw * 1.01 ? t.replace(/…$/, '').slice(0, -1) + '…' : t); }
  x.fillStyle = INK(1); x.textAlign = 'center'; x.textBaseline = 'middle'; const lh = z * 0.98, y0 = up ? y - (rows.length - 1) * lh : y;
  rows.forEach((t, i) => { x.save(); x.translate(C, y0 + i * lh); x.scale(SQ, 1); x.fillText(t, 0, 0); x.restore(); }); return { h: (rows.length - 1) * lh, z }; }
function paperLabel(x, col) {
  x.save(); x.beginPath(); x.arc(C, C, C, 0, Math.PI * 2); x.clip(); x.fillStyle = col || '#b8b19b' /* 3D 조명에서 밝아지므로 한 톤 낮춰 아이보리로 보이게 */; x.fillRect(0, 0, S, S);
  const ring = (r, a, w) => { x.beginPath(); x.arc(C, C, r, 0, Math.PI * 2); x.strokeStyle = INK(a); x.lineWidth = w; x.stroke(); };
  ring(S * 0.447, 0.07, 5); ring(S * 0.4435, 0.05, 2); for (const r of [0.070, 0.107, 0.140, 0.163]) ring(S * r, 0.13, 2);   /* 눌린 자국 */
  arcText(x, 'PLAY IT SLOW, PLAY IT OFTEN', S * 0.468, -Math.PI * 0.78, 25, INK(0.85), 3); arcText(x, 'PLAY IT SLOW, PLAY IT OFTEN', S * 0.468, Math.PI * 0.22, 25, INK(0.85), 3);
  const T = info.title, A = info.artist, Y = S * 0.205;
  const h = cond(x, (A || T).toUpperCase(), Y, S * 0.56, 104, 44, 2, false); const yy = Y + (h ? h.h + h.z * 0.5 : 0) + 34;
  x.textAlign = 'center'; x.textBaseline = 'middle'; if (yy < S * 0.325) { x.font = 'italic 700 50px ' + SERIF; x.fillStyle = INK(0.95); x.fillText('Analog Play.', C, yy); }
  const two = (cx, a, b) => { x.fillStyle = INK(0.95); x.font = '700 43px ' + MONO; x.fillText(a, cx, C - 14); x.fillStyle = INK(0.78); x.font = '600 26px ' + MONO; x.fillText(b, cx, C + 26); };
  two(S * 0.188, '33RPM', 'STEREO'); two(S * 0.812, side ? 'SIDE ' + side : 'SIDE A', 'LONG PLAY');
  const ty = S * 0.700, t = cond(x, T, ty, S * 0.68, 74, 38, 2, false); let y = ty + (t ? t.h + t.z * 0.5 : 0) + 30;
  const L = sideT.filter(Boolean).map((s, i) => (side || 'A') + (i + 1) + ' ' + String(s).trim()), fs = 31, lh = 37, F2 = '"Helvetica Neue", "Apple SD Gothic Neo", "Hiragino Sans", "PingFang SC", Arial, sans-serif';
  const half = (v) => Math.sqrt(Math.max(0, Math.pow(S * 0.425, 2) - Math.pow(v + lh / 2 - C, 2))) * 2 * 0.94; x.font = '500 ' + fs + 'px ' + F2; x.fillStyle = INK(0.92);   /* 원 안에 들어가는 폭 */
  let i = 0; while (i < L.length && y < S * 0.885) { const mw = Math.min(S * 0.70, half(y)), last = y + lh >= S * 0.885; let r = L[i++]; while (i < L.length && x.measureText(r + '   ' + L[i]).width <= mw) r += '   ' + L[i++];   /* 짧은 곡은 한 줄에 나란히 */
    if (last && i < L.length) r += ' …'; while (r.length > 3 && x.measureText(r).width > mw) r = r.replace(/ ?…$/, '').slice(0, -1).trimEnd() + '…'; x.fillText(r, C, y); y += lh; }
  x.restore(); }
/* 흰 LP 판 (형 12/20 '이건 라벨이 아니고 LP판이야'): 같은 글자를 판 전체에 크게. 라벨 자리까지 한 장 */
export const paperKey = () => JSON.stringify([info.title, info.artist, side, sideT]);
export function paperLP() { const c = document.createElement('canvas'); c.width = c.height = 2048; const x = c.getContext('2d'); x.fillStyle = '#e5dfc9'; x.fillRect(0, 0, 2048, 2048); x.scale(2, 2); paperLabel(x, '#e5dfc9'); return c; }
/* 같은 글자 디자인의 CD 인쇄 (형 12/20 '마지막 글자디자인은 CD 라벨에도 적용'): 흰 인쇄면(가운데 구멍 둘레·가장자리는 거울 그대로), 구멍이 넓어 글자는 위아래로 더 벌림. CD엔 면이 없어 곡 번호만 */
export function paperDisc(x, T, A, tracks) {
  x.fillStyle = '#cfcab8'; x.fillRect(0, 0, S, S); const ring = (r, a, w) => { x.beginPath(); x.arc(C, C, r, 0, Math.PI * 2); x.strokeStyle = INK(a); x.lineWidth = w; x.stroke(); };
  ring(S * 0.452, 0.08, 4); ring(S * 0.206, 0.16, 2); ring(S * 0.222, 0.10, 2);
  arcText(x, 'PLAY IT SLOW, PLAY IT OFTEN', S * 0.470, -Math.PI * 0.86, 21, INK(0.85), 3); arcText(x, 'PLAY IT SLOW, PLAY IT OFTEN', S * 0.470, Math.PI * 0.14, 21, INK(0.85), 3);
  const L0 = (tracks || []).filter(Boolean), Y = S * 0.172; cond(x, (A || T).toUpperCase(), Y, S * 0.56, 88, 40, 2, false);
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'italic 700 40px ' + SERIF; x.fillStyle = INK(0.95); x.fillText('Analog Play.', C, S * 0.095);   /* 누름쇠에 가리지 않게 연주자 위로 */
  const two = (cx, a, b) => { x.fillStyle = INK(0.95); x.font = '700 35px ' + MONO; x.fillText(a, cx, C - 13); x.fillStyle = INK(0.78); x.font = '600 22px ' + MONO; x.fillText(b, cx, C + 24); };
  two(S * 0.165, 'STEREO', 'DIGITAL'); two(S * 0.835, L0.length ? L0.length + (L0.length > 1 ? ' TRACKS' : ' TRACK') : 'AUDIO', 'PLAY ALL');
  const ty = S * 0.752, t = cond(x, T, ty, S * 0.62, 66, 34, 2, false); let y = ty + (t ? t.h + t.z * 0.5 : 0) + 26, i = 0;
  const L = L0.map((s, n) => (n + 1) + ' ' + String(s).trim()), fs = 26, lh = 31, end = S * 0.925; x.font = '500 ' + fs + 'px "Helvetica Neue", "Apple SD Gothic Neo", "Hiragino Sans", "PingFang SC", Arial, sans-serif'; x.fillStyle = INK(0.92);
  while (i < L.length && y < end) { const mw = Math.min(S * 0.64, Math.sqrt(Math.max(0, Math.pow(S * 0.445, 2) - Math.pow(y + lh / 2 - C, 2))) * 2 * 0.92), last = y + lh >= end; let r = L[i++]; while (i < L.length && x.measureText(r + '   ' + L[i]).width <= mw) r += '   ' + L[i++];
    if (last && i < L.length) r += ' …'; while (r.length > 3 && x.measureText(r).width > mw) r = r.replace(/ ?…$/, '').slice(0, -1).trimEnd() + '…'; x.fillText(r, C, y); y += lh; } }
export function drawLabel() {
  const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  x.fillStyle = '#3a3a3c'; x.fillRect(0, 0, S, S);
  if (vint && vint.k === 'paper') { paperLabel(x); return c; }
  if (vint && vint.img) {   /* 그림 속 라벨 원(cx, cy, r)을 라벨 자리 전체에 맞춤 */
    const [cx, cy, r] = vint.c; x.save(); x.beginPath(); x.arc(C, C, C, 0, Math.PI * 2); x.clip();
    x.drawImage(vint.img, cx - r, cy - r, 2 * r, 2 * r, 0, 0, S, S); rimText(x, vint.k); vintText(x, vint.k); x.restore(); if (!String(vint.k).startsWith('zoe-') && vint.k !== 'vortex') sideMark(x); /* 착시 라벨엔 A·B 표시 없음 (형 12/12 '여기선 빼자') */ return c;
  }
  if (cover) {
    const w = cover.naturalWidth || cover.width, h = cover.naturalHeight || cover.height, k = Math.max(S / w, S / h);
    x.save(); x.beginPath(); x.arc(C, C, C, 0, Math.PI * 2); x.clip();
    x.drawImage(cover, C - w * k / 2, C - h * k / 2, w * k, h * k); x.restore();
  } else if (LOGO.complete && LOGO.naturalWidth) {
    x.save(); x.beginPath(); x.arc(C, C, C, 0, Math.PI * 2); x.clip(); x.drawImage(LOGO, 0, 0, S, S); x.restore();
  }
  sideMark(x, !!cover); return c;
}
