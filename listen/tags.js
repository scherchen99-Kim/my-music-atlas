/* 음악 파일 속 정보 읽기 (형 12/22 '나스에서 내 파일 불러온 경험을 되살려서'): 파일 이름 말고 파일이 가진 자체 정보로.
   MP3(ID3v2) · FLAC(Vorbis 주석·그림·STREAMINFO) · M4A/ALAC(ilst) · WAV(LIST INFO·id3) · AIFF(ID3·COMM).
   돌려주는 것: { title, artist, album, albumArtist, composer, track, disc, year, genre, pic(Blob), rate, bits, ch, codec, secs(길이) } — 없는 건 빈 값. 어디에도 보내지 않음. */
const rd = async (f, a, n) => new Uint8Array(await f.slice(a, a + n).arrayBuffer());
const u32 = (b, i) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
const u32le = (b, i) => (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)) >>> 0;
const syn = (b, i) => ((b[i] & 127) << 21) | ((b[i + 1] & 127) << 14) | ((b[i + 2] & 127) << 7) | (b[i + 3] & 127);
const asc = (b, i, n) => String.fromCharCode(...b.subarray(i, i + n));
const U8 = new TextDecoder('utf-8'), L1 = new TextDecoder('latin1');
const dec = (b, enc) => { try { if (enc === 1 || enc === 2) { let le = enc === 1 ? true : false, s = 0; if (enc === 1 && b.length >= 2) { if (b[0] === 0xFF && b[1] === 0xFE) { le = true; s = 2; } else if (b[0] === 0xFE && b[1] === 0xFF) { le = false; s = 2; } } return new TextDecoder(le ? 'utf-16le' : 'utf-16be').decode(b.subarray(s)); } return (enc === 3 ? U8 : L1).decode(b); } catch (e) { return ''; } };
const tidy = (s) => String(s || '').replace(/\u0000+$/g, '').split('\u0000')[0].trim();
const num = (s) => { const m = String(s || '').match(/\d+/); return m ? +m[0] : 0; };
const mimeOf = (b) => b[0] === 0x89 && b[1] === 0x50 ? 'image/png' : 'image/jpeg';

/* ID3v2 (MP3 앞머리, WAV·AIFF 안의 id3 덩어리) */
function id3(b, o) {
  const T = {}; if (asc(b, 0, 3) !== 'ID3') return T; const v = b[3], fl = b[5], sz = syn(b, 6); let i = 10;
  if (fl & 0x40) i += v === 4 ? syn(b, 10) : u32(b, 10) + 4;   /* 덧붙은 머리 건너뜀 */
  const end = Math.min(b.length, 10 + sz);
  while (i + (v === 2 ? 6 : 10) <= end) {
    let id, n, h; if (v === 2) { id = asc(b, i, 3); n = (b[i + 3] << 16) | (b[i + 4] << 8) | b[i + 5]; h = 6; } else { id = asc(b, i, 4); n = v === 4 ? syn(b, i + 4) : u32(b, i + 4); h = 10; }
    if (!/^[A-Z0-9]{3,4}$/.test(id) || n <= 0) break; const d = b.subarray(i + h, i + h + n); i += h + n;
    const k = { TIT2: 'title', TT2: 'title', TPE1: 'artist', TP1: 'artist', TALB: 'album', TAL: 'album', TPE2: 'albumArtist', TP2: 'albumArtist', TCOM: 'composer', TCM: 'composer', TRCK: 'track', TRK: 'track', TPOS: 'disc', TPA: 'disc', TDRC: 'year', TYER: 'year', TYE: 'year', TCON: 'genre', TCO: 'genre' }[id];
    if (k && !T[k]) T[k] = tidy(dec(d.subarray(1), d[0]));
    else if ((id === 'APIC' || id === 'PIC') && !T.pic) { const e = d[0]; let j = 1; if (id === 'PIC') j = 4; else { while (j < d.length && d[j]) j++; j++; } const ptype = d[j]; j++; /* 설명 */ if (e === 1 || e === 2) { while (j + 1 < d.length && (d[j] || d[j + 1])) j += 2; j += 2; } else { while (j < d.length && d[j]) j++; j++; } if (ptype === 3 || ptype === 0 || !T.pic) T.pic = new Blob([d.slice(j)], { type: mimeOf(d.subarray(j)) }); }
  }
  T.genre = String(T.genre || '').replace(/^\((\d+)\)$/, '');
  return T;
}

/* FLAC: STREAMINFO(음질) · VORBIS_COMMENT · PICTURE */
async function flac(f) {
  const T = { codec: 'FLAC' }; let p = 4, last = false; const hd = await rd(f, 0, 4); if (asc(hd, 0, 4) !== 'fLaC') return T;
  while (!last && p < f.size) {
    const h = await rd(f, p, 4); last = !!(h[0] & 0x80); const t = h[0] & 0x7f, n = (h[1] << 16) | (h[2] << 8) | h[3]; p += 4;
    if (t === 0) { const b = await rd(f, p, 18); T.rate = (b[10] << 12) | (b[11] << 4) | (b[12] >> 4); T.ch = ((b[12] >> 1) & 7) + 1; T.bits = (((b[12] & 1) << 4) | (b[13] >> 4)) + 1; const tot = (b[13] & 0x0f) * 4294967296 + u32(b, 14); if (T.rate) T.secs = tot / T.rate; }
    else if (t === 4) { const b = await rd(f, p, n); let i = 0; const vl = u32le(b, i); i += 4 + vl; const c = u32le(b, i); i += 4;
      for (let k = 0; k < c && i < b.length; k++) { const l = u32le(b, i); i += 4; const s = U8.decode(b.subarray(i, i + l)); i += l; const e = s.indexOf('='); if (e < 0) continue; const key = s.slice(0, e).toUpperCase(), val = s.slice(e + 1).trim();
        const m = { TITLE: 'title', ARTIST: 'artist', ALBUM: 'album', ALBUMARTIST: 'albumArtist', 'ALBUM ARTIST': 'albumArtist', COMPOSER: 'composer', TRACKNUMBER: 'track', DISCNUMBER: 'disc', DATE: 'year', YEAR: 'year', GENRE: 'genre' }[key]; if (m && !T[m]) T[m] = val; } }
    else if (t === 6 && !T.pic && n < 30e6) { const b = await rd(f, p, n); let i = 0; const ptype = u32(b, i); i += 4; const ml = u32(b, i); i += 4 + ml; const dl = u32(b, i); i += 4 + dl + 16; const L = u32(b, i); i += 4; if (ptype === 3 || !T.pic) T.pic = new Blob([b.slice(i, i + L)], { type: mimeOf(b.subarray(i)) }); }
    p += n;
  }
  return T;
}

/* MP4 (M4A·ALAC·AAC): moov → udta → meta → ilst, 음질은 stsd */
async function mp4(f) {
  const T = {}; let p = 0, moov = null;
  while (p + 8 <= f.size) { const h = await rd(f, p, 16); let n = u32(h, 0), hl = 8; const ty = asc(h, 4, 4); if (n === 1) { n = u32(h, 8) * 4294967296 + u32(h, 12); hl = 16; } else if (n === 0) n = f.size - p; if (n < 8) break; if (ty === 'moov') { if (n < 64e6) moov = await rd(f, p + hl, n - hl); break; } p += n; }
  if (!moov) return T;
  const walk = (b, s, e, cb) => { let i = s; while (i + 8 <= e) { let n = u32(b, i); const ty = asc(b, i + 4, 4); if (n < 8 || i + n > e) n = e - i; cb(ty, i + 8, i + n); i += n; } };
  const find = (b, s, e, path) => { if (!path.length) return [s, e]; let r = null; walk(b, s, e, (ty, a, z) => { if (!r && ty === path[0]) r = find(b, ty === 'meta' ? a + 4 : a, z, path.slice(1)); }); return r; };
  const il = find(moov, 0, moov.length, ['udta', 'meta', 'ilst']);
  if (il) walk(moov, il[0], il[1], (ty, a, z) => { walk(moov, a, z, (t2, a2, z2) => { if (t2 !== 'data') return; const kind = u32(moov, a2) & 0xffffff, d = moov.subarray(a2 + 8, z2);
    const k = { '\u00a9nam': 'title', '\u00a9ART': 'artist', '\u00a9alb': 'album', aART: 'albumArtist', '\u00a9wrt': 'composer', '\u00a9day': 'year', '\u00a9gen': 'genre' }[ty];
    if (k && !T[k]) T[k] = U8.decode(d).trim();
    else if (ty === 'trkn' && d.length >= 4) { T.track = String((d[2] << 8) | d[3]); }
    else if (ty === 'disk' && d.length >= 4) { T.disc = String((d[2] << 8) | d[3]); }
    else if (ty === 'covr' && !T.pic) T.pic = new Blob([d.slice()], { type: kind === 14 ? 'image/png' : 'image/jpeg' }); }); });
  const mv = find(moov, 0, moov.length, ['mvhd']); if (mv) { const a = mv[0], v = moov[a]; const ts = v === 1 ? u32(moov, a + 20) : u32(moov, a + 12), du = v === 1 ? u32(moov, a + 24) * 4294967296 + u32(moov, a + 28) : u32(moov, a + 16); if (ts) T.secs = du / ts; }
  const sd = find(moov, 0, moov.length, ['trak', 'mdia', 'minf', 'stbl', 'stsd']);
  if (sd) { const e = sd[0] + 8; const fmt = asc(moov, e + 4, 4); T.codec = fmt === 'alac' ? 'ALAC' : fmt === 'mp4a' ? 'AAC' : fmt.toUpperCase(); T.ch = (moov[e + 24] << 8) | moov[e + 25]; T.bits = (moov[e + 26] << 8) | moov[e + 27]; T.rate = (moov[e + 32] << 8) | moov[e + 33];
    if (fmt === 'alac') { const q = e + 36; walk(moov, q, Math.min(moov.length, q + 64), (t3, a3) => { if (t3 === 'alac') { T.bits = moov[a3 + 4 + 5]; T.ch = moov[a3 + 4 + 9]; T.rate = u32(moov, a3 + 4 + 20); } }); }
    if (T.codec === 'AAC') T.bits = 0; }
  return T;
}

/* WAV (RIFF): fmt · LIST INFO · id3 */
async function wav(f) {
  const T = { codec: 'WAV' }; let p = 12;
  while (p + 8 <= f.size) { const h = await rd(f, p, 8), ty = asc(h, 0, 4), n = u32le(h, 4);
    if (ty === 'fmt ') { const b = await rd(f, p + 8, 16); T.ch = b[2] | (b[3] << 8); T.rate = u32le(b, 4); T.bits = b[14] | (b[15] << 8); }
    else if (ty === 'LIST' && n < 1e6) { const b = await rd(f, p + 8, n); if (asc(b, 0, 4) === 'INFO') { let i = 4; while (i + 8 <= b.length) { const k = asc(b, i, 4), l = u32le(b, i + 4); const v = tidy(L1.decode(b.subarray(i + 8, i + 8 + l))); const m = { INAM: 'title', IART: 'artist', IPRD: 'album', ICRD: 'year', IGNR: 'genre', ITRK: 'track', IPRT: 'track' }[k]; if (m && !T[m]) T[m] = v; i += 8 + l + (l & 1); } } }
    else if (ty === 'data' && T.rate && T.ch && T.bits) T.secs = n / (T.rate * T.ch * T.bits / 8);
    else if ((ty === 'id3 ' || ty === 'ID3 ') && n < 30e6) Object.assign(T, id3(await rd(f, p + 8, n)), { codec: 'WAV' });
    p += 8 + n + (n & 1); }
  return T;
}

/* AIFF: COMM(음질) · ID3 */
async function aiff(f) {
  const T = { codec: 'AIFF' }; let p = 12;
  while (p + 8 <= f.size) { const h = await rd(f, p, 8), ty = asc(h, 0, 4), n = u32(h, 4);
    if (ty === 'COMM') { const b = await rd(f, p + 8, 18); T.ch = (b[0] << 8) | b[1]; T.bits = (b[6] << 8) | b[7]; const ex = ((b[8] & 0x7f) << 8) | b[9], mt = u32(b, 10); T.rate = Math.round(mt * Math.pow(2, ex - 16383 - 31)); if (T.rate) T.secs = u32(b, 2) / T.rate; }
    else if ((ty === 'ID3 ' || ty === 'id3 ') && n < 30e6) Object.assign(T, id3(await rd(f, p + 8, n)), { codec: 'AIFF' });
    p += 8 + n + (n & 1); }
  return T;
}

/* MP3: ID3v2 앞머리 (+ 음질은 첫 프레임) */
async function mp3(f) {
  const h = await rd(f, 0, 10); let T = {}, start = 0;
  if (asc(h, 0, 3) === 'ID3') { const n = 10 + syn(h, 6); T = id3(await rd(f, 0, Math.min(n, 40e6))); start = n; }
  T.codec = 'MP3'; try { const b = await rd(f, start, 4096); for (let i = 0; i + 4 < b.length; i++) if (b[i] === 0xff && (b[i + 1] & 0xe0) === 0xe0) { const ver = (b[i + 1] >> 3) & 3, ri = (b[i + 2] >> 2) & 3, R = [[11025, 12000, 8000], [0, 0, 0], [22050, 24000, 16000], [44100, 48000, 32000]][ver]; if (R && R[ri]) { T.rate = R[ri]; T.ch = ((b[i + 3] >> 6) === 3) ? 1 : 2; const m1 = ver === 3, spf = m1 ? 1152 : 576, bi = b[i + 2] >> 4, kb = (m1 ? [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320] : [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160])[bi] || 0;
      const side = m1 ? (T.ch === 1 ? 17 : 32) : (T.ch === 1 ? 9 : 17), x = i + 4 + side, tag = asc(b, x, 4); if ((tag === 'Xing' || tag === 'Info') && (b[x + 7] & 1)) T.secs = u32(b, x + 8) * spf / T.rate; else if (kb) T.secs = (f.size - start - i) * 8 / (kb * 1000); } break; }   /* 길이: Xing 프레임 수, 없으면 비트레이트로 */ } catch (e) {}
  return T;
}

export async function readTags(f) {
  let T = {}; try {
    const h = await rd(f, 0, 12), a4 = asc(h, 0, 4), n = (f.name || '').toLowerCase();
    if (a4 === 'fLaC') T = await flac(f);
    else if (asc(h, 4, 4) === 'ftyp') T = await mp4(f);
    else if (a4 === 'RIFF' && asc(h, 8, 4) === 'WAVE') T = await wav(f);
    else if (a4 === 'FORM' && /AIF[FC]/.test(asc(h, 8, 4))) T = await aiff(f);
    else if (asc(h, 0, 3) === 'ID3' || /\.mp3$/.test(n)) T = await mp3(f);
  } catch (e) { T = T || {}; }
  for (const k of ['title', 'artist', 'album', 'albumArtist', 'composer', 'year', 'genre']) T[k] = tidy(T[k]);
  T.secs = Math.round(T.secs || 0); T.trackN = num(T.track); T.discN = num(T.disc); T.year = (String(T.year).match(/\d{4}/) || [''])[0];
  return T;
}
/* 음질 글자: FLAC 24/96, ALAC 16/44.1, MP3 */
export const qual = (t) => { const r = t.rate ? (t.rate % 1000 ? (t.rate / 1000).toFixed(1) : String(t.rate / 1000)) : ''; return [t.codec || '', t.bits && r ? t.bits + '/' + r : r && t.codec !== 'MP3' && t.codec !== 'AAC' ? r + 'kHz' : ''].filter(Boolean).join(' '); };
