/* CD 인쇄 6종 (형 2026-12-07): 실제 CD처럼 — 판은 거울(3D 반사 그대로), 색 잉크는 일부만, 앨범 이름·연주자를 크게.
   형 참고 사진 4장(노란 띠 / 빨간 띠+흰 인쇄 / 파랑·빨강 줄 / 파랑 L자)의 배치만 따름 — 음반사 이름·마크는 안 씀, 우리 표시는 작은 ANALOG PLAY.
   좌표는 1024 캔버스 기준. 인쇄되는 자리 = 반지름 195~500 (가운데 구멍·안쪽 거울 띠 바깥, 가장자리 거울 띠 안). 투명 = 거울. */
import { paperDisc } from '../vinyl/label.js?v=vl31';
export const INK_KEYS = ['paper', 'dg', 'philips', 'decca', 'emi', 'ecm', 'bluenote', 'orange'];
const S = 1024, C = S / 2, R0 = 198, R1 = 500;
const SANS = '"Helvetica Neue", Helvetica, Arial, sans-serif', SERIF = 'Georgia, "Times New Roman", serif', FUT = 'Futura, "Century Gothic", "Avenir Next", sans-serif';
const RIM = 'ALL RIGHTS RESERVED · UNAUTHORISED COPYING, HIRING, LENDING, PUBLIC PERFORMANCE AND BROADCASTING PROHIBITED · ';

function ring(x, r1, r2, col) { x.beginPath(); x.arc(C, C, r2, 0, Math.PI * 2); x.arc(C, C, r1, 0, Math.PI * 2, true); x.fillStyle = col; x.fill(); }
function clipRing(x, r1 = R0, r2 = R1) { x.beginPath(); x.arc(C, C, r2, 0, Math.PI * 2); x.arc(C, C, r1, 0, Math.PI * 2, true); x.clip(); }
/* 원을 따라 도는 작은 글자 (가장자리 저작권 문구) */
function arcText(x, s, r, size, col, start = -Math.PI / 2) {
  x.save(); x.font = size + 'px ' + SANS; x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle';
  let a = start; const full = Math.PI * 2;
  for (let n = 0; n < 3 && a < start + full - 0.05; n++) for (const ch of s) { const w = x.measureText(ch).width / r; if (a + w > start + full - 0.02) break; x.save(); x.translate(C + Math.cos(a + w / 2) * r, C + Math.sin(a + w / 2) * r); x.rotate(a + w / 2 + Math.PI / 2); x.fillText(ch, 0, 0); x.restore(); a += w; }
  x.restore();
}
/* 줄바꿈하며 크기를 줄여 넣기 — y는 첫 줄 가운데, 돌려주는 값은 다음 줄 자리 */
function fit(x, t, cx, y, maxW, size, min, font, lines, col, lh = 1.16, align = 'center') {
  t = String(t || '').trim(); if (!t) return y; let z = size, rows = [];
  for (; z >= min; z -= 2) { x.font = font.replace('#', z); rows = []; let cur = ''; for (const w of t.split(/\s+/)) { const tt = cur ? cur + ' ' + w : w; if (x.measureText(tt).width <= maxW || !cur) cur = tt; else { rows.push(cur); cur = w; } } if (cur) rows.push(cur); if (rows.length <= lines && rows.every((r) => x.measureText(r).width <= maxW)) break; }
  if (z < min) { z = min; x.font = font.replace('#', z); }
  if (rows.length > lines) { rows = rows.slice(0, lines); let l = rows[lines - 1]; while (l && x.measureText(l + '…').width > maxW) l = l.slice(0, -1); rows[lines - 1] = l.trimEnd() + '…'; }
  x.fillStyle = col; x.textAlign = align; x.textBaseline = 'middle';
  rows.forEach((r, i) => x.fillText(r, cx, y + i * z * lh)); return y + rows.length * z * lh;
}
function small(x, lines, cx, y, size, col, font = SANS, wt = '600', align = 'center') { x.font = wt + ' ' + size + 'px ' + font; x.fillStyle = col; x.textAlign = align; x.textBaseline = 'middle'; lines.forEach((l, i) => x.fillText(l, cx, y + i * size * 1.2)); }
function cdLogo(x, cx, y, col) { small(x, ['COMPACT', 'DISC'], cx, y, 22, col, SANS, '800'); small(x, ['DIGITAL AUDIO'], cx, y + 56, 15, col, SANS, '600'); }
/* 아래쪽 앨범 정보: 앨범 이름 굵게, 연주자 보통 — 구멍 아래 칸 (y 225~440) */
function info(x, T, A, col, o = {}) {
  const top = o.top || C + 248; const w1 = o.w || 600;
  const y = fit(x, T, o.cx || C, top, w1, o.size || 50, 30, (o.tw || 'bold') + ' #px ' + (o.font || SANS), o.lines || 2, col);
  fit(x, o.upper ? A.toUpperCase() : A, o.cx || C, y + 6, o.w2 || 520, o.asize || 36, 24, (o.aw || '') + ' #px ' + (o.font || SANS), 1, col);
}

export function drawInk(x, k, T = '', A = '', o_tracks = []) {
  x.save(); clipRing(x);
  if (k === 'paper') { paperDisc(x, T, A, o_tracks);   /* 화이트 라벨 (형 12/20) */
  } else if (k === 'dg') {   /* 노란 띠: 두꺼운 노란 테 + 위에 노란 상자, 나머지는 거울, 글자는 검정 */
    ring(x, 446, R1, '#f2c81c');
    arcText(x, RIM, 470, 15, 'rgba(40,30,0,.75)');
    x.fillStyle = '#f2c81c'; x.fillRect(C - 160, C - 420, 320, 118); x.strokeStyle = '#1a1a1a'; x.lineWidth = 2.5; x.strokeRect(C - 150, C - 410, 300, 98);
    small(x, ['Analog Play'], C, C - 378, 36, '#1a1a1a', SERIF, 'italic 600'); small(x, ['AUDIO RECORDING'], C, C - 336, 14, '#1a1a1a', SANS, '600');
    cdLogo(x, C - 315, C - 40, '#1a1a1a');
    x.strokeStyle = '#1a1a1a'; x.lineWidth = 2; x.strokeRect(C + 240, C - 62, 150, 92); small(x, ['STEREO', 'DDD'], C + 315, C - 36, 20, '#1a1a1a', SANS, '600');
    info(x, T, A, '#151515', { size: 50, w2: 480 });
  } else if (k === 'philips') {   /* 빨간 띠 + 아래 흰 인쇄: 위쪽은 거울 창, 아래는 무광 흰색 */
    x.fillStyle = '#f1f0ec'; x.fillRect(0, C - 205, S, S);
    x.save(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(C, C, R0 + 12, 0, Math.PI * 2); x.fill(); x.restore();
    x.fillStyle = '#b3182d'; x.fillRect(0, C - 330, S, 104); x.fillRect(0, C - 214, S, 7);
    small(x, ['ANALOG PLAY'], C - 170, C - 278, 46, '#ffffff', SANS, '800'); small(x, ['Classics'], C + 200, C - 280, 50, '#ffffff', SERIF, 'italic');
    ring(x, R0 + 12, R0 + 17, '#b3182d'); ring(x, 488, 494, '#b3182d');
    arcText(x, RIM, 470, 15, 'rgba(30,30,30,.8)');
    cdLogo(x, C + 320, C - 90, '#222'); small(x, ['℗ 2026'], C + 320, C + 10, 18, '#333', SANS, '500');
    info(x, T, A, '#151515', { size: 48, upper: true, aw: '500' });
  } else if (k === 'decca') {   /* 파랑·빨강 줄: 거울 위 가는 두 줄, 위 작은 파랑/빨강 상자, 아래 파란 글자 */
    ring(x, 482, 497, '#1f3c8f'); ring(x, 464, 474, '#d22b2b');
    x.fillStyle = '#1f3c8f'; x.fillRect(C - 110, C - 430, 220, 70); x.fillStyle = '#d22b2b'; x.fillRect(C - 110, C - 360, 220, 52);
    small(x, ['ANALOG'], C, C - 395, 38, '#ffffff', SANS, '700');
    small(x, ['COMPACT DISC', 'DIGITAL AUDIO', 'STEREO · DDD'], C - 330, C - 30, 17, '#1f3c8f', SANS, '700');
    small(x, ['ANALOG PLAY', 'MADE IN KOREA'], C + 330, C - 20, 17, '#1f3c8f', SANS, '700');
    info(x, A.toUpperCase(), T, '#1f3c8f', { size: 42, lines: 1, asize: 40, aw: 'bold', w2: 600 });
  } else if (k === 'emi') {   /* 빨간 테 (형 참고 사진 2026-12-07): 거울 + 가장자리 빨간 줄 + 위 빨간 네모, 아래 검정 글자 */
    ring(x, 474, 490, '#d3202c');
    arcText(x, RIM, 456, 15, 'rgba(25,25,25,.8)');
    x.fillStyle = '#d3202c'; x.fillRect(C - 92, C - 430, 184, 172);
    small(x, ['ANALOG'], C, C - 356, 44, '#ffffff', SANS, '800'); small(x, ['P L A Y'], C, C - 304, 26, '#ffffff', SANS, '500');
    cdLogo(x, C - 320, C - 70, '#1a1a1a'); small(x, ['STEREO', 'DDD'], C - 320, C + 30, 18, '#1a1a1a', SANS, '700');
    small(x, ['ANALOG PLAY', 'Digitally Remastered', '℗ 2026'], C + 255, C - 60, 18, '#1a1a1a', SANS, '500', 'left');
    info(x, T, A, '#141414', { size: 46, asize: 38, aw: 'bold' });
  } else if (k === 'ecm') {   /* 조용한 은색: 거울만, 가는 회색 글자 */
    small(x, ['A N A L O G   P L A Y'], C, C - 360, 24, '#141416', SANS, '600');
    x.fillStyle = '#141416'; x.fillRect(C - 80, C - 328, 160, 2.5);
    info(x, A.toUpperCase(), T, '#121214', { size: 32, lines: 1, tw: '600', asize: 46, aw: '400', w2: 620, top: C + 262 });
  } else if (k === 'bluenote') {   /* 파랑 L자 + 크림: 왼쪽·아래 파랑 칸에 흰 큰 글자, 크림 칸에 파란 대문자 */
    ring(x, R0 + 6, R1, '#ebe8d6');
    x.save(); clipRing(x, R0 + 6, R1); x.fillStyle = '#25418f'; x.fillRect(0, 0, C - 236, S); x.fillRect(0, C + 334, S, S); x.restore();
    x.fillStyle = '#ebe8d6'; x.font = '700 64px ' + FUT; x.textAlign = 'center'; x.textBaseline = 'middle';
    'ANALOG'.split('').forEach((ch, i) => x.fillText(ch, C - 330, C - 262 + i * 98));
    x.font = '700 82px ' + FUT; x.fillText('P L A Y', C, C + 410);
    x.save(); x.translate(C - 252, C); x.rotate(-Math.PI / 2); small(x, ['NOT LICENSED FOR BROADCASTING'], 0, 0, 14, '#25418f', FUT, '700'); x.restore();
    fit(x, T.toUpperCase(), C + 110, C - 330, 500, 46, 28, '500 #px ' + FUT, 2, '#25418f', 1.1);
    fit(x, A.toUpperCase(), C + 95, C + 262, 560, 38, 24, '500 #px ' + FUT, 2, '#25418f', 1.12);
  } else if (k === 'orange') {   /* 주황 전체 인쇄 (형 참고 사진 2026-12-07): 왼쪽 세로 큰 테두리 글자, 위 이름, 오른쪽 곡목 */
    ring(x, R0 + 6, R1, '#ef8f0c');
    x.save(); x.translate(C - 300, C); x.rotate(-Math.PI / 2); x.font = '700 150px ' + SANS; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 5; x.strokeStyle = '#fff8ea'; x.strokeText('ANALOG', 0, 0); x.restore();
    x.font = '300 60px ' + SANS; x.fillStyle = '#141414'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText('CD', C - 190, C - 390); x.font = '800 74px ' + SANS; x.fillText('Stereo', C - 100, C - 392);
    const y = fit(x, A, C - 190, C - 318, 480, 40, 26, 'bold #px ' + SANS, 1, '#141414', 1.15, 'left');
    fit(x, T, C - 190, y + 2, 480, 32, 22, '600 #px ' + SANS, 2, '#141414', 1.15, 'left');
    const tr = (o_tracks || []).filter(Boolean), n = Math.min(tr.length, 16);
    if (n) { x.font = '500 19px ' + SANS; x.fillStyle = '#1a1a1a'; x.textAlign = 'left'; const x0 = C + 150, y0 = C - 150, lh = 23;
      for (let i = 0; i < n; i++) { const yy = y0 + i * lh, hw = Math.sqrt(Math.max(0, 470 * 470 - (yy - C) * (yy - C))), mw = C + hw - x0 - 8; let t = String(i + 1).padStart(2, '0') + '. ' + tr[i]; while (t.length > 4 && x.measureText(t).width > mw) t = t.slice(0, -2) + '…'; if (i === 15 && tr.length > 16) t = '…'; x.fillText(t, x0, yy); } }
    small(x, ['ANALOG PLAY · STEREO · DDD'], C, C + 430, 16, '#141414', SANS, '700');
  }
  x.restore();
}
