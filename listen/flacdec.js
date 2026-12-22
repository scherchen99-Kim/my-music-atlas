/* 우리 FLAC 풀기 (형 2026-12-22): 윈도우 크롬이 멀쩡한 FLAC을 거부(DEMUXER_ERROR_COULD_NOT_OPEN)해서 직접 풂.
   받는 것: ArrayBuffer(파일 그대로). 돌려주는 것: { ok, wav(ArrayBuffer), sr, ch, bps } — 원래 비트 그대로(비트 퍼펙트) WAV.
   이상한 메타데이터가 있어도 첫 프레임 표시(0xFFF8/9 + CRC-8)를 찾아 시작함. */
'use strict';
const CRC8 = new Uint8Array(256);
for (let i = 0; i < 256; i++) { let c = i; for (let j = 0; j < 8; j++) c = c & 0x80 ? ((c << 1) ^ 0x07) & 255 : (c << 1) & 255; CRC8[i] = c; }
const P2 = []; for (let i = 0; i <= 53; i++) P2.push(Math.pow(2, i));

function decode(buf) {
  const d = new Uint8Array(buf), L = d.length;
  let p = 0, b = 0; /* 바이트·비트 자리 */
  const bits = (n) => { let v = 0; while (n > 0) { const av = 8 - b, t = n < av ? n : av; v = v * P2[t] + ((d[p] >> (av - t)) & ((1 << t) - 1)); b += t; n -= t; if (b === 8) { b = 0; p++; } } return v; };
  const sbits = (n) => { if (!n) return 0; const v = bits(n); return v >= P2[n - 1] ? v - P2[n] : v; };
  const unary = () => { let q = 0; for (;;) { if (p >= L) throw new Error('eof'); const x = (d[p] << b) & 255; if (x) { const z = Math.clz32(x) - 24; q += z; b += z + 1; if (b >= 8) { b -= 8; p++; } return q; } q += 8 - b; p++; b = 0; } };
  /* ID3 앞머리 건너뛰기 */
  let s = 0;
  while (d[s] === 0x49 && d[s + 1] === 0x44 && d[s + 2] === 0x33) { const z = ((d[s + 6] & 127) << 21) | ((d[s + 7] & 127) << 14) | ((d[s + 8] & 127) << 7) | (d[s + 9] & 127); s += 10 + z + (d[s + 5] & 0x10 ? 10 : 0); }
  if (!(d[s] === 0x66 && d[s + 1] === 0x4c && d[s + 2] === 0x61 && d[s + 3] === 0x43)) throw new Error('not flac');
  let sr0 = 0, ch0 = 0, bps0 = 0, tot = 0, q = s + 4, first = 0;
  /* 메타데이터: STREAMINFO 읽고 블록 길이대로 건너뜀. 길이가 이상하면 표시 찾기로 */
  for (let k = 0; k < 4096 && q + 4 <= L; k++) { const h = d[q], ln = (d[q + 1] << 16) | (d[q + 2] << 8) | d[q + 3]; if ((h & 127) === 0 && ln >= 34) { const o = q + 4; sr0 = (d[o + 10] << 12) | (d[o + 11] << 4) | (d[o + 12] >> 4); ch0 = ((d[o + 12] >> 1) & 7) + 1; bps0 = (((d[o + 12] & 1) << 4) | (d[o + 13] >> 4)) + 1; tot = (d[o + 13] & 15) * P2[32] + ((d[o + 14] << 24) >>> 0) + (d[o + 15] << 16) + (d[o + 16] << 8) + d[o + 17]; } q += 4 + ln; if (h & 128) { first = q; break; } }
  const hdrOk = (o) => { if (o + 6 > L || d[o] !== 0xff || (d[o + 1] & 0xfe) !== 0xf8) return 0; /* 머리 끝까지 재서 CRC-8 확인 */ let e = o + 4; const x = d[e]; let n = 1; if (x >= 0x80) { if (x < 0xc0) return 0; n = Math.clz32(~(x << 24)); if (n > 7) return 0; } e += n; const bs = d[o + 2] >> 4, rc = d[o + 2] & 15; if (bs === 0 || rc === 15) return 0; if (bs === 6) e += 1; else if (bs === 7) e += 2; if (rc === 12) e += 1; else if (rc === 13 || rc === 14) e += 2; if (e >= L) return 0; let c = 0; for (let i = o; i < e; i++) c = CRC8[c ^ d[i]]; return c === d[e] ? e + 1 : 0; };
  const seek = (from) => { for (let o = from; o < L - 6; o++) if (d[o] === 0xff && hdrOk(o)) return o; return -1; };
  p = first && hdrOk(first) ? first : seek(s + 4); b = 0;
  if (p < 0) throw new Error('no frames');
  let cap = tot > 0 ? tot : 1 << 20, n = 0, OUT = null, CH = 0, BPS = 0, SR = 0;
  const grow = (need) => { if (need <= cap) return; let c = cap; while (c < need) c *= 2; OUT = OUT.map((a) => { const z = new Int32Array(c); z.set(a.subarray(0, n)); return z; }); cap = c; };
  const BSZ = [0, 192, 576, 1152, 2304, 4608, 0, 0, 256, 512, 1024, 2048, 4096, 8192, 16384, 32768];
  const RATE = [0, 88200, 176400, 192000, 8000, 16000, 22050, 24000, 32000, 44100, 48000, 96000];
  const SS = [0, 8, 12, 0, 16, 20, 24, 32];
  let res = new Float64Array(65536);
  while (p < L - 6) {
    const f0 = p;
    try {
      if (!hdrOk(p)) throw new Error('sync');
      p += 2; const bsc = d[p] >> 4, rc = d[p] & 15; p++; const ca = d[p] >> 4, ssc = (d[p] >> 1) & 7; p++;
      { const x = d[p]; let k = 1; if (x >= 0x80) k = Math.clz32(~(x << 24)); p += k; }
      let bs = BSZ[bsc]; if (bsc === 6) { bs = d[p] + 1; p++; } else if (bsc === 7) { bs = (d[p] << 8 | d[p + 1]) + 1; p += 2; }
      let sr = rc === 0 ? sr0 : RATE[rc] || 0; if (rc === 12) { sr = d[p] * 1000; p++; } else if (rc === 13) { sr = d[p] << 8 | d[p + 1]; p += 2; } else if (rc === 14) { sr = (d[p] << 8 | d[p + 1]) * 10; p += 2; }
      p++; /* CRC-8 */ b = 0;
      const bps = ssc === 0 ? bps0 : SS[ssc]; const nch = ca < 8 ? ca + 1 : 2;
      if (!bps || !sr || bs < 1) throw new Error('hdr');
      if (!OUT) { CH = nch; BPS = bps; SR = sr; OUT = [...Array(CH)].map(() => new Int32Array(cap)); }
      if (nch !== CH) throw new Error('ch');
      grow(n + bs); if (res.length < bs) res = new Float64Array(bs);
      const tmp = [];
      for (let c = 0; c < nch; c++) {
        let sb = bps; if ((ca === 8 && c === 1) || (ca === 9 && c === 0) || (ca === 10 && c === 1)) sb++;
        if (bits(1)) throw new Error('pad'); const ty = bits(6); let w = 0; if (bits(1)) { w = unary() + 1; sb -= w; }
        const o = new Float64Array(bs);
        if (ty === 0) { const v = sbits(sb); o.fill(v); }
        else if (ty === 1) { for (let i = 0; i < bs; i++) o[i] = sbits(sb); }
        else {
          let ord, co = null, sh = 0;
          if (ty >= 8 && ty <= 12) ord = ty - 8; else if (ty >= 32) ord = ty - 31; else throw new Error('type');
          for (let i = 0; i < ord; i++) o[i] = sbits(sb);
          if (ty >= 32) { const pr = bits(4) + 1; if (pr === 16) throw new Error('prec'); sh = sbits(5); co = new Float64Array(ord); for (let i = 0; i < ord; i++) co[i] = sbits(pr); }
          /* 나머지 값 (rice) */
          const meth = bits(2); if (meth > 1) throw new Error('meth'); const pb = meth ? 5 : 4, esc = meth ? 31 : 15, po = bits(4), np = 1 << po; let i = ord;
          for (let pt = 0; pt < np; pt++) { const cnt = (bs >> po) - (pt === 0 ? ord : 0); const k = bits(pb); const end = i + cnt; if (cnt < 0 || end > bs) throw new Error('part');
            if (k === esc) { const rb = bits(5); for (; i < end; i++) res[i] = sbits(rb); }
            else if (k === 0) { for (; i < end; i++) { const u = unary(); res[i] = u & 1 ? -(u + 1) / 2 : u / 2; } }
            else { const pk = P2[k]; for (; i < end; i++) { const u = unary() * pk + bits(k); res[i] = u % 2 ? -(u + 1) / 2 : u / 2; } } }
          if (ty < 32) {
            if (ord === 0) for (let j = 0; j < bs; j++) o[j] = res[j];
            else if (ord === 1) for (let j = 1; j < bs; j++) o[j] = res[j] + o[j - 1];
            else if (ord === 2) for (let j = 2; j < bs; j++) o[j] = res[j] + 2 * o[j - 1] - o[j - 2];
            else if (ord === 3) for (let j = 3; j < bs; j++) o[j] = res[j] + 3 * o[j - 1] - 3 * o[j - 2] + o[j - 3];
            else for (let j = 4; j < bs; j++) o[j] = res[j] + 4 * o[j - 1] - 6 * o[j - 2] + 4 * o[j - 3] - o[j - 4];
          } else {
            const dv = sh >= 0 ? P2[sh] : 1;
            for (let j = ord; j < bs; j++) { let sum = 0; for (let t = 0; t < ord; t++) sum += co[t] * o[j - 1 - t]; o[j] = res[j] + Math.floor(sum / dv); }
          }
        }
        if (w) { const m = P2[w]; for (let i = 0; i < bs; i++) o[i] *= m; }
        tmp.push(o);
      }
      if (b) { b = 0; p++; } p += 2; /* CRC-16 */
      /* 채널 되돌리기 */
      if (ca === 8) { const a = tmp[0], s1 = tmp[1]; for (let i = 0; i < bs; i++) s1[i] = a[i] - s1[i]; }
      else if (ca === 9) { const s0 = tmp[0], r = tmp[1]; for (let i = 0; i < bs; i++) s0[i] = s0[i] + r[i]; }
      else if (ca === 10) { const m = tmp[0], sd = tmp[1]; for (let i = 0; i < bs; i++) { const sv = sd[i], mv = m[i] * 2 + (sv % 2 !== 0 ? 1 : 0); m[i] = (mv + sv) / 2; sd[i] = (mv - sv) / 2; } }
      for (let c = 0; c < CH; c++) OUT[c].set(tmp[c], n);
      n += bs;
    } catch (e) { if (e && e.message === 'eof') break; const o = seek(f0 + 1); if (o < 0) break; p = o; b = 0; }
  }
  if (!n) throw new Error('empty');
  /* WAV: 원래 비트 수 그대로 (8비트는 부호 없는 값) */
  const by = Math.ceil(BPS / 8), sz = n * CH * by, v = new DataView(new ArrayBuffer(44 + sz)), u8 = new Uint8Array(v.buffer);
  const S = (o, t) => { for (let i = 0; i < t.length; i++) u8[o + i] = t.charCodeAt(i); };
  S(0, 'RIFF'); v.setUint32(4, 36 + sz, true); S(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, CH, true); v.setUint32(24, SR, true); v.setUint32(28, SR * CH * by, true); v.setUint16(32, CH * by, true); v.setUint16(34, by * 8, true); S(36, 'data'); v.setUint32(40, sz, true);
  const up = by * 8 - BPS; let o = 44;
  for (let i = 0; i < n; i++) for (let c = 0; c < CH; c++) { let x = OUT[c][i] * (1 << up); if (by === 1) { u8[o++] = (x + 128) & 255; continue; } for (let k = 0; k < by; k++) { u8[o++] = x & 255; x >>= 8; } }
  return { wav: v.buffer, sr: SR, ch: CH, bps: BPS, n };
}

if (typeof self !== 'undefined' && typeof window === 'undefined' && typeof self.postMessage === 'function') {
  self.onmessage = (e) => { try { const r = decode(e.data); self.postMessage({ ok: true, ...r }, [r.wav]); } catch (er) { self.postMessage({ ok: false, err: String(er && er.message || er) }); } };
}
if (typeof module !== 'undefined') module.exports = { decode };
