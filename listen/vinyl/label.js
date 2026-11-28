// Album Library: the paper label at the centre of the record = the album cover (replaces vinyl's label.js).
// The disc shader lights the label strongly, so the texture is darkened the same way vinyl's own label is.
const S = 1024, C = S / 2, DARKEN = 0.42;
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
  // pressing ring and edge, like a real label
  x.lineWidth = 6; x.strokeStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.arc(C, C, 505, 0, Math.PI * 2); x.stroke();
  x.lineWidth = 3; x.strokeStyle = 'rgba(0,0,0,.28)'; x.beginPath(); x.arc(C, C, 158, 0, Math.PI * 2); x.stroke();
  x.globalCompositeOperation = 'multiply'; x.fillStyle = `rgb(${DARKEN * 255},${DARKEN * 255},${DARKEN * 255})`; x.fillRect(0, 0, S, S);
  return c;
}
