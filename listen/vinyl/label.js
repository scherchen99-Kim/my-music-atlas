// Album Library: the paper label at the centre of the record = the album cover (replaces vinyl's label.js).
const S = 1024, C = S / 2; /* 앨범 그림 원본 그대로 — 어둡게 누르기·테두리 그리기 없음 (형 2026-11-29) */
let cover = null;
export function setCover(img) { cover = img || null; }
export function drawLabel() {
  const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  x.fillStyle = '#3a3a3c'; x.fillRect(0, 0, S, S);
  if (cover) {
    const w = cover.naturalWidth || cover.width, h = cover.naturalHeight || cover.height, k = Math.max(S / w, S / h);
    x.save(); x.beginPath(); x.arc(C, C, C, 0, Math.PI * 2); x.clip();
    x.drawImage(cover, C - w * k / 2, C - h * k / 2, w * k, h * k); x.restore();
  }
  return c;
}
