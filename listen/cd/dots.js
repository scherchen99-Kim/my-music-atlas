/* 디지털 세트 (CD 4 · LP 4)가 같이 쓰는 글자와 단추 기호 (형 2026-12-20 'CD랑 세트로 디지털') */
/* LED 글자: 5×7 점 */
const DOT = { 0: '01110100011000110001100011000101110', 1: '00100011000010000100001000010001110', 2: '01110100010000100010001000100011111', 3: '11111000100010000010000011000101110', 4: '00010001100101010010111110001000010', 5: '11111100001111000001000011000101110', 6: '00110010001000011110100011000101110', 7: '11111000010001000100010000100001000', 8: '01110100011000101110100011000101110', 9: '01110100011000101111000010001001100', '-': '00000000000000011111000000000000000', V: '10001100011000110001100010101000100', O: '01110100011000110001100011000101110', L: '10000100001000010000100001000011111' };
/* 표시할 값 → 글자: 재생 중 = 곡 번호 · 지난 시간, 멈춤 = 곡 수 · 전체 시간 */
export const dispText = (d) => d && d.vol != null ? ['VOL', String(d.vol)] : [d && !d.msg ? String(d.track || d.tracks || 0).padStart(2, '0') : '', !d ? '' : d.msg ? '--:--' : String(d.time || d.total || '0:00')];
export function drawLed(c, n, t) {
  const x = c.getContext('2d'), W = c.width, H = c.height; x.clearRect(0, 0, W, H);
  const S = 25, R = 10.2, GAP = 5, wd = (ch) => ch === ':' ? 1 : 5, len = (q) => [...q].reduce((a, ch) => a + wd(ch) + 1, -1), tw = ((n ? len(n) + GAP : 0) + len(t)) * S, y0 = H / 2 - 3 * S; let cx = (W - tw) / 2 + S / 2;
  const put = (q) => { const P = []; for (const ch of q) { if (ch === ':') P.push([cx, y0 + 2 * S], [cx, y0 + 4 * S]); else { const b = DOT[ch]; if (b) for (let i = 0; i < 35; i++) if (b[i] === '1') P.push([cx + (i % 5) * S, y0 + Math.floor(i / 5) * S]); } cx += (wd(ch) + 1) * S; }
    for (const [a, b] of P) { const g = x.createRadialGradient(a, b, R * 0.6, a, b, S * 1.5); g.addColorStop(0, 'rgba(255,255,255,0.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(a - S * 1.5, b - S * 1.5, S * 3, S * 3); }   /* 둘레로 은은하게 번짐 */
    x.fillStyle = '#fff'; x.beginPath(); for (const [a, b] of P) { x.moveTo(a + R, b); x.arc(a, b, R, 0, 2 * Math.PI); } x.fill(); };
  if (n) { put(n); cx += (GAP - 1) * S; } put(t); }
/* 단추 기호 여섯 (넷 + 볼륨 − +): [평소, 손 닿았을 때(둥글게 번지는 빛)] */
export const touchIcons = () => ['prev', 'pp', 'stop', 'next', 'minus', 'plus'].map((k) => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), h = 92, q = 128; x.fillStyle = '#fff'; x.beginPath();
  const tri = (x0, d, w) => { x.moveTo(x0, q - h / 2); x.lineTo(x0 + d * w, q); x.lineTo(x0, q + h / 2); x.closePath(); };
  if (k === 'minus' || k === 'plus') { const l = h * 0.96, b = h * 0.17; x.rect(q - l / 2, q - b / 2, l, b); if (k === 'plus') { x.rect(q - b / 2, q - l / 2, b, (l - b) / 2); x.rect(q - b / 2, q + b / 2, b, (l - b) / 2); } } else if (k === 'stop') { const s = h * 0.82; x.rect(q - s / 2, q - s / 2, s, s); } else if (k === 'pp') { const w = h * 0.74, b = h * 0.17, g = h * 0.17, sp = h * 0.2, x0 = q - (w + sp + b * 2 + g) / 2; tri(x0, 1, w); x.rect(x0 + w + sp, q - h / 2, b, h); x.rect(x0 + w + sp + b + g, q - h / 2, b, h); }
  else { const d = k === 'next' ? 1 : -1, w = h * 0.74, b = h * 0.15; tri(q - d * (w + b) / 2, d, w); x.rect(d > 0 ? q + (w + b) / 2 - b : q - (w + b) / 2, q - h / 2, b, h); } x.fill();
  const t = document.createElement('canvas'); t.width = t.height = 256; const y = t.getContext('2d'); { const g = y.createRadialGradient(q, q, 0, q, q, 126); g.addColorStop(0, 'rgba(255,255,255,0.42)'); g.addColorStop(0.6, 'rgba(255,255,255,0.20)'); g.addColorStop(1, 'rgba(255,255,255,0)'); y.fillStyle = g; y.fillRect(0, 0, 256, 256); } y.drawImage(c, 0, 0); return [c, t]; });
